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

/** Attribution for a value the record arrived with rather than a rule setting it. */
export const FROM_RECORD = 'the submitted record';

/**
 * Run the enabled rules whose trigger matches `event`, in order, and apply their
 * actions. Later rules overwrite earlier ones, which is why order is editable —
 * so the outcome records WHICH rule set each field.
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
        case 'assign_user':  outcome.assigneeId = { value: action.userId, by: rule.name }; break;
        case 'add_label':
          if (!outcome.labels.some((l) => l.label === action.label)) {
            outcome.labels.push({ label: action.label, by: rule.name });
          }
          break;
        case 'start_approval': outcome.approvals.push({ policyId: action.policyId, by: rule.name }); break;
        case 'create_task': outcome.tasks.push({ title: action.title, assigneeId: action.assigneeId, by: rule.name }); break;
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
    asked: {
      approvals: outcome?.approvals || [],
      tasks: outcome?.tasks || [],
      notifications: outcome?.notifications || [],
      automations: outcome?.automations || [],
    },
  };
}
