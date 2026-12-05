/**
 * The business-rule executor.
 *
 * WHY THIS IS A LIBRARY AND NOT A VIEW: it used to live inside
 * `BusinessRules.jsx`, where its only caller was the rule tester — so eleven
 * enabled rules had never touched a real record. A write path has to run the
 * same pass, and a view importing another view to get at it would have made the
 * tester the source of truth for production behaviour. One executor, one
 * spelling, imported by both.
 *
 * It is PURE: it reads rules and a context and returns what WOULD change. The
 * caller decides what to write, which is what keeps the tester a preview and
 * the portal a write.
 */

import { evaluate, explain } from './conditions.js';
import { isActive, statusOf, PERSON_STATUS_META } from './people.js';

/** Attribution for a value the record arrived with rather than a rule setting it. */
export const FROM_RECORD = 'the submitted record';

/**
 * Run the enabled rules whose trigger matches `event`, in order, and apply their
 * actions. Later rules overwrite earlier ones, which is why order is editable —
 * so the outcome records WHICH rule set each field.
 *
 * NOTHING IS ASSIGNED TO A LEAVER (W17.3). When `ctx.directory` holds the person
 * an `assign_user` or `create_task` names and they are not active, the action
 * assigns nobody: `assign_user` leaves the assignee as it was, `create_task`
 * keeps the task with an empty assignee, and `outcome.notAssigned` records who
 * was passed over, why, and by which rule — `notAssignedLines` turns that into
 * lines for the record's timeline.
 */
export function runRules(rules, ctx, event) {
  const results = [];
  const outcome = {
    priority: { value: ctx?.ticket?.priority ?? null, by: FROM_RECORD },
    queueId: { value: ctx?.ticket?.queueId ?? null, by: null },
    assigneeId: { value: null, by: null },
    labels: (ctx?.ticket?.labels || []).map((label) => ({ label, by: FROM_RECORD })),
    approvals: [],
    tasks: [],
    notifications: [],
    automations: [],
    notAssigned: [],
  };
  const dir = ctx?.directory || null;
  /* The person an action names, when the directory knows them and they have left. */
  const leaver = (id) => {
    if (!id || !dir) return null;
    const p = dir.find((x) => x.id === id);
    return p && !isActive(p) ? p : null;
  };

  for (const rule of rules) {
    if (!rule.enabled) { results.push({ rule, state: 'disabled' }); continue; }
    if (rule.trigger !== event) { results.push({ rule, state: 'other_trigger' }); continue; }
    const trace = explain(rule.conditions, ctx);
    const matched = evaluate(rule.conditions, ctx);
    results.push({ rule, state: matched ? 'fired' : 'skipped', trace });
    if (!matched) continue;

    for (const action of rule.actions || []) {
      switch (action.type) {
        case 'set_priority': outcome.priority = { value: action.priority, by: rule.name }; break;
        case 'assign_queue': outcome.queueId = { value: action.queueId, by: rule.name }; break;
        case 'assign_user': {
          const gone = leaver(action.userId);
          if (gone) {
            outcome.notAssigned.push({ action: 'assign_user', personId: gone.id, name: gone.name || gone.id, status: statusOf(gone), by: rule.name });
            break;
          }
          outcome.assigneeId = { value: action.userId, by: rule.name };
          break;
        }
        case 'add_label':
          if (!outcome.labels.some((l) => l.label === action.label)) {
            outcome.labels.push({ label: action.label, by: rule.name });
          }
          break;
        case 'start_approval': outcome.approvals.push({ policyId: action.policyId, by: rule.name }); break;
        case 'create_task': {
          const gone = leaver(action.assigneeId);
          if (gone) {
            outcome.notAssigned.push({ action: 'create_task', personId: gone.id, name: gone.name || gone.id, status: statusOf(gone), title: action.title, by: rule.name });
          }
          outcome.tasks.push({ title: action.title, assigneeId: gone ? null : action.assigneeId, by: rule.name });
          break;
        }
        case 'notify': outcome.notifications.push({ target: action.target, message: action.message, by: rule.name }); break;
        case 'run_automation': outcome.automations.push({ automationId: action.automationId, by: rule.name }); break;
        default: break;
      }
    }
  }
  return { results, outcome };
}

/**
 * The record patch a run implies — ONLY the fields a rule actually changed.
 *
 * A run that fired nothing returns `{}`, so a write path can apply the patch
 * unconditionally without a rule pass silently re-stamping fields the requester
 * chose. Labels MERGE onto whatever the record already carried; every other
 * action is last-writer-wins, which is what makes rule order meaningful.
 */
export function ticketPatchFrom(outcome, ticket = {}) {
  const patch = {};
  if (!outcome) return patch;
  if (outcome.priority?.by && outcome.priority.by !== FROM_RECORD) patch.priority = outcome.priority.value;
  if (outcome.queueId?.by) patch.queueId = outcome.queueId.value;
  if (outcome.assigneeId?.by) patch.assigneeId = outcome.assigneeId.value;

  const existing = ticket.labels || [];
  const added = (outcome.labels || [])
    .filter((l) => l.by !== FROM_RECORD && !existing.includes(l.label))
    .map((l) => l.label);
  if (added.length) patch.labels = [...existing, ...added];
  return patch;
}

/**
 * The part of a rule pass a RECORD should carry.
 *
 * The acceptance criterion is that the record carries the `explain()` trace that
 * produced its queue — not the whole rule, which is a live configuration record
 * that will be edited long after this ticket is filed. So the trace is frozen
 * with the rule's id and the name it had at the time, exactly the way an
 * approval freezes the facts it was raised with.
 */
export function ruleTrace(results, outcome, event, now) {
  return {
    event,
    at: now,
    fired: (results || [])
      .filter((r) => r.state === 'fired')
      .map((r) => ({ ruleId: r.rule.id, ruleName: r.rule.name, trace: r.trace })),
    queueBy: outcome?.queueId?.by || null,
    priorityBy: outcome?.priority?.by || null,
    assigneeBy: outcome?.assigneeId?.by || null,
    /* What the rules asked for that this write path does not perform. Named on
     * the record rather than dropped, so the gap is readable instead of
     * invisible. */
    /* Who a rule named but was not given the work, because they had left. */
    notAssigned: outcome?.notAssigned || [],
    asked: {
      approvals: outcome?.approvals || [],
      tasks: outcome?.tasks || [],
      notifications: outcome?.notifications || [],
      automations: outcome?.automations || [],
    },
  };
}

/**
 * The record's timeline lines for every person a rule pass did not assign.
 *
 * Same shape as an entry in the `activity` log — the stream a record's history
 * panel reads, filtered by target — minus the `id`, which the writer mints:
 * `{ at, actorId, verb, targetType, targetId, targetLabel, detail }`.
 *
 * @param outcome  `runRules(...).outcome`
 * @param record   `{ targetType, targetId, targetLabel, at, actorId }`
 */
export function notAssignedLines(outcome, { targetType, targetId, targetLabel, at, actorId = null } = {}) {
  return (outcome?.notAssigned || []).map((x) => ({
    at,
    actorId,
    verb: 'updated',
    targetType,
    targetId,
    targetLabel,
    detail: notAssignedSentence(x),
  }));
}

/** "Rule “VIP”: Devon Okafor was not assigned this task (Reset access): deprovisioned." */
export function notAssignedSentence(x) {
  const why = (PERSON_STATUS_META[x.status]?.label || x.status || 'not active').toLowerCase();
  const what = x.action === 'create_task'
    ? `the task${x.title ? ` “${x.title}”` : ''}`
    : 'this record';
  return `${x.name} was not assigned ${what}: ${why}. Rule “${x.by}” named them; it is left unassigned.`;
}
