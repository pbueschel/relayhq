/**
 * The approval engine.
 *
 * v1 modelled approvals but never ran them — a workflow was a list of labels.
 * This actually executes: a policy resolves to concrete approvers, the request
 * advances stage by stage, and each decision is recorded with who, when and why.
 *
 * ---------------------------------------------------------------------------
 * MODEL
 *
 *   ApprovalPolicy {
 *     id, name, description,
 *     appliesWhen: <condition group>      // from lib/conditions.js
 *     stages: [ Stage ]                   // run in order
 *     onReject: 'stop' | 'continue'
 *   }
 *
 *   Stage {
 *     id, name,
 *     approvers: [ ApproverSpec ],
 *     rule: 'all' | 'any' | 'quorum',     // unanimous / first-response / N-of-M
 *     quorum: number,                     // when rule === 'quorum'
 *     dueInHours: number,                 // escalation clock
 *     onTimeout: 'escalate' | 'auto_approve' | 'auto_reject' | 'wait'
 *     escalateTo: ApproverSpec
 *   }
 *
 *   ApproverSpec — how a stage names who decides. Static ids are the easy case;
 *   the interesting ones are dynamic and resolved against the request:
 *     { kind: 'user',    userId }
 *     { kind: 'queue',   queueId }         // anyone in the queue
 *     { kind: 'manager' }                  // the requester's manager
 *     { kind: 'manager_of_manager' }       // skip-level, for large amounts
 *     { kind: 'department_head', department }
 *     { kind: 'role',    role }
 *
 *   ApprovalRequest — the running instance:
 *     { id, policyId, subject, targetType, targetId, context,
 *       state: 'awaiting'|'approved'|'rejected'|'expired'|'cancelled',
 *       stages: [ { ...stage, decisions: [Decision], state } ],
 *       currentStage: number, createdAt, resolvedAt }
 *
 *   Decision { approverId, verdict: 'approved'|'rejected', comment, at }
 *
 *   Skip { personId, status, stageIndex, at }   // on stage.skipped (W17.3)
 *     Somebody the policy named who is not active — suspended or
 *     deprovisioned. They are never put on a stage; the stage keeps a record of
 *     who was left out and why, so the card can say so in words.
 * ---------------------------------------------------------------------------
 */

import { evaluate, explain } from './conditions.js';
import { isActive, statusOf } from './people.js';
import { ROLE_LABEL } from './roles.js';

export const APPROVER_KINDS = [
  { kind: 'user',              label: 'A specific person' },
  { kind: 'queue',             label: 'Anyone in a queue' },
  { kind: 'manager',           label: "The requester's manager" },
  { kind: 'manager_of_manager',label: "The requester's skip-level manager" },
  { kind: 'department_head',   label: 'A department head' },
  { kind: 'role',              label: 'Anyone with a role' },
];

export const STAGE_RULES = [
  { rule: 'all',    label: 'Everyone must approve',  hint: 'Unanimous. Any rejection fails the stage.' },
  { rule: 'any',    label: 'Any one approves',       hint: 'First decision wins.' },
  { rule: 'quorum', label: 'A quorum approves',      hint: 'N of M must approve.' },
];

export const TIMEOUT_ACTIONS = [
  { value: 'escalate',     label: 'Escalate to someone else' },
  { value: 'auto_approve', label: 'Approve automatically' },
  { value: 'auto_reject',  label: 'Reject automatically' },
  { value: 'wait',         label: 'Keep waiting' },
];

/* ------------------------------------------------------------------ *
 * Resolving approvers
 * ------------------------------------------------------------------ */

/**
 * Turn an ApproverSpec into concrete person ids, given the request context.
 * Returns [] when it cannot resolve — the caller must treat that as a problem
 * rather than as "nobody needs to approve", which is how approval steps get
 * silently skipped in real systems.
 *
 * NOBODY WHO HAS LEFT IS EVER RETURNED (W17.3). A suspended or deprovisioned
 * person is left out; `resolveApproversDetailed` says who was left out and why,
 * for the callers that record it.
 *
 * @param spec  ApproverSpec
 * @param ctx   { requesterId, directory, queues, ... }
 */
export function resolveApprovers(spec, ctx) {
  return resolveApproversDetailed(spec, ctx).ids;
}

/**
 * `resolveApprovers`, plus the people the spec named who are not active:
 * `{ ids, skipped: [{ personId, status }] }`. Someone who is not in the
 * directory at all is neither — that is a configuration fault, not a leaver.
 */
export function resolveApproversDetailed(spec, ctx) {
  const named = namedBySpec(spec, ctx);
  const dir = ctx?.directory || [];
  const ids = [];
  const skipped = [];
  for (const id of dedupe(named)) {
    const p = dir.find(x => x.id === id);
    if (isActive(p)) ids.push(id);
    else skipped.push({ personId: id, status: statusOf(p) });
  }
  return { ids, skipped };
}

/** Everyone a spec names who exists in the directory, active or not. */
function namedBySpec(spec, ctx) {
  const dir = ctx?.directory || [];
  const person = (id) => dir.find(p => p.id === id) || null;

  switch (spec?.kind) {
    case 'user':
      return person(spec.userId) ? [spec.userId] : [];

    case 'queue': {
      const q = (ctx.queues || []).find(x => x.id === spec.queueId);
      return (q?.memberIds || []).filter(id => person(id));
    }

    case 'manager': {
      const me = person(ctx.requesterId);
      return me?.managerId && person(me.managerId) ? [me.managerId] : [];
    }

    case 'manager_of_manager': {
      const me = person(ctx.requesterId);
      const mgr = me?.managerId ? person(me.managerId) : null;
      return mgr?.managerId && person(mgr.managerId) ? [mgr.managerId] : [];
    }

    case 'department_head': {
      const dept = spec.department || person(ctx.requesterId)?.department;
      return dir.filter(p => p.department === dept && p.role === 'manager').map(p => p.id);
    }

    case 'role':
      return dir.filter(p => p.role === spec.role).map(p => p.id);

    default:
      return [];
  }
}

/**
 * The people on a stage who may actually decide.
 *
 * The requester is removed, always. Self-approval is the one hole a dynamic
 * approver opens on its own: `manager` resolves to the requester when a
 * manager orders for their own team, `queue` resolves to them when they are a
 * member of the queue that reviews the request, `role` and `department_head`
 * resolve to them whenever the policy names a hat they happen to wear. None of
 * those is a configuration mistake — each is the right rule for everybody
 * except the one person asking.
 *
 * Applied at RESOLUTION time so a new request never freezes the requester onto
 * a stage, and again at DECISION time so a request authored before this rule —
 * every seeded one — cannot be self-approved either.
 *
 * Pass the live `directory` and anyone no longer active is removed too (W17.3):
 * approvers are frozen onto a request when it starts, and somebody can leave
 * between then and their turn. Without a directory the status is unknown and
 * nobody is removed for it.
 */
export function eligibleApprovers(stage, requesterId, directory = null) {
  let ids = stage?.approverIds || [];
  if (requesterId) ids = ids.filter(id => id !== requesterId);
  if (directory) ids = ids.filter(id => isActive(directory.find(p => p.id === id)));
  return ids;
}

/** Human-readable description of an approver spec, for the policy editor. */
export function describeApprover(spec, ctx = {}) {
  const dir = ctx.directory || [];
  const name = (id) => dir.find(p => p.id === id)?.name || id;
  switch (spec?.kind) {
    case 'user': return name(spec.userId);
    case 'queue': return `Anyone in ${(ctx.queues || []).find(q => q.id === spec.queueId)?.name || 'queue'}`;
    case 'manager': return "Requester's manager";
    case 'manager_of_manager': return "Requester's skip-level manager";
    case 'department_head': return `${spec.department || "Requester's"} department head`;
    case 'role': return `Anyone with role “${ROLE_LABEL[spec.role] || spec.role}”`;
    default: return 'Unresolved approver';
  }
}

/* ------------------------------------------------------------------ *
 * Starting a request
 * ------------------------------------------------------------------ */

/** Which policies apply to this context, in declaration order. */
export function matchingPolicies(policies, ctx) {
  return (policies || []).filter(p => p.enabled !== false && evaluate(p.appliesWhen, ctx));
}

/** Explain why each policy did or did not match — powers the rule tester. */
export function explainPolicies(policies, ctx) {
  return (policies || []).map(p => ({
    policy: p,
    matched: p.enabled !== false && evaluate(p.appliesWhen, ctx),
    enabled: p.enabled !== false,
    trace: explain(p.appliesWhen, ctx),
  }));
}

/**
 * Instantiate a policy into a running ApprovalRequest.
 * Approvers are resolved AT CREATION and frozen onto the request, so a later
 * reorg cannot silently change who was asked.
 */
export function startApproval(policy, ctx, { id, subject, targetType, targetId, now }) {
  const at = now || new Date().toISOString();
  const stages = (policy.stages || []).map((stage, i) => {
    const found = (stage.approvers || []).map(spec => resolveApproversDetailed(spec, ctx));
    const resolved = dedupe(found.flatMap(f => f.ids));
    const approverIds = eligibleApprovers({ approverIds: resolved }, ctx.requesterId);
    // Who the policy named but who is not active — recorded, never silent.
    const skipped = dedupeBy(found.flatMap(f => f.skipped), x => x.personId)
      .filter(x => x.personId !== ctx.requesterId && !resolved.includes(x.personId))
      .map(x => ({ ...x, stageIndex: i, at }));
    return {
      ...stage,
      index: i,
      approverIds,
      skipped,
      // A stage that resolved to nobody is a configuration fault. Surfaced,
      // never silently skipped. When skipping leavers is what emptied it, it
      // waits the same way — `skipped` says who is missing.
      unresolved: approverIds.length === 0,
      // ...and a stage that resolved ONLY to the requester is a different
      // fault with a different fix — the policy names a role the requester
      // holds and needs a fallback approver, not a different lookup. It waits,
      // visibly, until its timeout escalates it or somebody edits the policy;
      // auto-approving it would be the self-approval this exists to stop.
      selfApprovalOnly: approverIds.length === 0 && resolved.length > 0,
      decisions: [],
      state: i === 0 ? 'awaiting' : 'pending',
      startedAt: i === 0 ? at : null,
      dueAt: i === 0 ? addHours(at, stage.dueInHours) : null,
    };
  });

  return {
    id,
    policyId: policy.id,
    policyName: policy.name,
    subject,
    targetType,
    targetId,
    requesterId: ctx.requesterId,
    context: ctx,
    stages,
    currentStage: 0,
    state: stages.length ? 'awaiting' : 'approved',
    createdAt: at,
    resolvedAt: stages.length ? null : at,
  };
}

/* ------------------------------------------------------------------ *
 * Deciding
 * ------------------------------------------------------------------ */

/**
 * Can this person act on the request right now?
 *
 * Pass the live `directory` and a person who is no longer active cannot act,
 * even if they were frozen onto the stage before they left (W17.3).
 */
export function canDecide(request, userId, directory = null) {
  if (!request || request.state !== 'awaiting') return false;
  const stage = request.stages[request.currentStage];
  if (!stage) return false;
  // Nobody approves their own request, however they got onto the stage.
  if (!eligibleApprovers(stage, request.requesterId, directory).includes(userId)) return false;
  return !stage.decisions.some(d => d.approverId === userId);
}

/**
 * Record a decision and advance. Pure: returns a NEW request, never mutates.
 *
 * @param verdict 'approved' | 'rejected'
 */
export function decide(request, { approverId, verdict, comment, now, directory = null }) {
  if (!canDecide(request, approverId, directory)) return request;
  const at = now || new Date().toISOString();

  // Leavers come off the stage first, so the stage's verdict is counted over
  // the people who can still give one.
  if (directory) request = skipInactive(request, directory, at);
  const stages = request.stages.map(s => ({ ...s, decisions: [...s.decisions] }));
  const stage = stages[request.currentStage];
  stage.decisions.push({ approverId, verdict, comment: comment || '', at });

  const outcome = stageOutcome(stage, request.requesterId);
  if (outcome === 'pending') {
    return { ...request, stages };
  }

  stage.state = outcome;
  stage.resolvedAt = at;

  if (outcome === 'rejected') {
    // Default is stop-on-reject, which is what every product does unless told
    // otherwise; 'continue' exists for advisory approvers.
    if ((request.onReject || 'stop') === 'stop') {
      return { ...request, stages, state: 'rejected', resolvedAt: at };
    }
  }

  return advance({ ...request, stages }, at, directory);
}

/**
 * Has the current stage reached a verdict?
 *
 * `requesterId` is optional so the function stays callable on a bare stage,
 * but pass it wherever you have it: a stage of three that includes the
 * requester needs two approvals under `all`, not three, and counting the
 * third is how a stage waits forever on a decision nobody is allowed to make.
 */
export function stageOutcome(stage, requesterId = null, directory = null) {
  const decisions = requesterId
    ? stage.decisions.filter(d => d.approverId !== requesterId)
    : stage.decisions;
  const approvals = decisions.filter(d => d.verdict === 'approved').length;
  const rejections = decisions.filter(d => d.verdict === 'rejected').length;
  const total = eligibleApprovers(stage, requesterId, directory).length;

  switch (stage.rule) {
    case 'any':
      if (approvals >= 1) return 'approved';
      if (rejections >= total && total > 0) return 'rejected';
      return 'pending';
    case 'quorum': {
      const need = Math.max(1, Math.min(stage.quorum || 1, total));
      if (approvals >= need) return 'approved';
      // Once enough people have rejected that the quorum is unreachable, stop.
      if (total - rejections < need) return 'rejected';
      return 'pending';
    }
    case 'all':
    default:
      if (rejections >= 1) return 'rejected';
      if (approvals >= total && total > 0) return 'approved';
      return 'pending';
  }
}

/** Move to the next pending stage, or resolve the request. */
function advance(request, at, directory = null) {
  const stages = request.stages.map(s => ({ ...s }));
  let idx = request.currentStage + 1;
  while (idx < stages.length) {
    const s = stages[idx];
    s.state = 'awaiting';
    s.startedAt = at;
    s.dueAt = addHours(at, s.dueInHours);
    const next = { ...request, stages, currentStage: idx, state: 'awaiting' };
    // Somebody named on this stage may have left since the request started.
    return directory ? skipInactive(next, directory, at) : next;
  }
  return { ...request, stages, currentStage: stages.length - 1, state: 'approved', resolvedAt: at };
}

/** Cancel a running request (the requester withdrew, the target was deleted). */
export function cancelApproval(request, { reason, now }) {
  if (!request || request.state !== 'awaiting') return request;
  return { ...request, state: 'cancelled', cancelReason: reason || '', resolvedAt: now || new Date().toISOString() };
}

/* ------------------------------------------------------------------ *
 * Time
 * ------------------------------------------------------------------ */

function addHours(iso, hours) {
  if (!hours) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(d.getHours() + Number(hours));
  return d.toISOString();
}

/** Is the current stage past its due time? */
export function isOverdue(request, now) {
  if (!request || request.state !== 'awaiting') return false;
  const stage = request.stages[request.currentStage];
  if (!stage?.dueAt) return false;
  return new Date(stage.dueAt).getTime() < new Date(now || Date.now()).getTime();
}

/**
 * Apply the timeout policy to an overdue request. Called by the automation
 * runtime's scheduled tick, and by the Approvals view so the demo can show it
 * happening without waiting real hours.
 */
export function applyTimeout(request, ctx, now) {
  if (!isOverdue(request, now)) return request;
  const at = now || new Date().toISOString();
  const directory = ctx?.directory || null;
  const original = request;
  if (directory) request = skipInactive(request, directory, at);
  const stages = request.stages.map(s => ({ ...s, decisions: [...s.decisions] }));
  const stage = stages[request.currentStage];

  switch (stage.onTimeout) {
    case 'auto_approve':
      // A stage emptied by leavers does not approve itself on the clock — that
      // would be the leaver's step skipped. It waits, and says so (W17.3).
      // Returned untouched, so a caller that writes on change writes nothing.
      if (eligibleApprovers(stage, request.requesterId, directory).length === 0 && (stage.skipped || []).length) {
        return original;
      }
      stage.state = 'approved';
      stage.timedOut = true;
      stage.resolvedAt = at;
      return advance({ ...request, stages }, at, directory);
    case 'auto_reject':
      stage.state = 'rejected';
      stage.timedOut = true;
      stage.resolvedAt = at;
      return { ...request, stages, state: 'rejected', resolvedAt: at };
    case 'escalate': {
      const found = resolveApproversDetailed(stage.escalateTo, ctx);
      const extra = found.ids
        .filter(id => id !== request.requesterId && !stage.approverIds.includes(id));
      // An escalation target who has left is recorded, not added.
      const known = new Set((stage.skipped || []).map(x => x.personId));
      const left = found.skipped
        .filter(x => x.personId !== request.requesterId && !known.has(x.personId))
        .map(x => ({ ...x, stageIndex: request.currentStage, at }));
      if (left.length) stage.skipped = [...(stage.skipped || []), ...left];
      stage.approverIds = [...stage.approverIds, ...extra];
      stage.escalated = true;
      stage.dueAt = addHours(at, stage.dueInHours);
      return { ...request, stages };
    }
    default:
      return original;
  }
}

/* ------------------------------------------------------------------ *
 * Reading
 * ------------------------------------------------------------------ */

/** Requests this person can act on right now. */
export function pendingFor(requests, userId, directory = null) {
  return (requests || []).filter(r => canDecide(r, userId, directory));
}

/* ------------------------------------------------------------------ *
 * Leavers (W17.3)
 *
 * Approvers are frozen onto a request when it starts, so a person who is
 * suspended or deprovisioned afterwards is still on the stage. They are never
 * asked: `skipInactive` takes them off every stage that has not finished and
 * records each one on that stage's `skipped` list. A stage left with nobody
 * does not approve and is not passed over — it waits, and the card says it has
 * nobody to decide it.
 * ------------------------------------------------------------------ */

/**
 * A new request with every not-active, not-yet-decided approver moved off the
 * stages still to run and onto their `skipped` record. Pure; returns the same
 * object when nothing changed, so a caller can tell whether to write.
 */
export function skipInactive(request, directory, now) {
  if (!request || request.state !== 'awaiting' || !directory) return request;
  const at = now || new Date().toISOString();
  let changed = false;
  const stages = request.stages.map((s, i) => {
    if (i < request.currentStage || (s.state !== 'awaiting' && s.state !== 'pending')) return s;
    const decided = new Set((s.decisions || []).map(d => d.approverId));
    const out = [];
    for (const id of s.approverIds || []) {
      if (decided.has(id) || id === request.requesterId) continue;
      const p = directory.find(x => x.id === id);
      if (p && !isActive(p)) out.push({ personId: id, status: statusOf(p), stageIndex: i, at });
    }
    if (!out.length) return s;
    changed = true;
    const gone = new Set(out.map(x => x.personId));
    const approverIds = s.approverIds.filter(id => !gone.has(id));
    return {
      ...s,
      approverIds,
      skipped: [...(s.skipped || []), ...out],
      unresolved: eligibleApprovers({ approverIds }, request.requesterId).length === 0,
    };
  });
  return changed ? { ...request, stages } : request;
}

/**
 * Everyone skipped on this request, stage by stage: what each stage recorded,
 * plus — given the live `directory` — anyone frozen onto a stage still to run
 * who has left since. `[{ personId, status, stageIndex, stageName, at }]`.
 */
export function skippedApprovers(request, directory = null) {
  if (!request) return [];
  const live = directory ? skipInactive(request, directory, null) : request;
  const out = [];
  (live.stages || []).forEach((s, i) => {
    for (const x of s.skipped || []) {
      out.push({ ...x, stageIndex: x.stageIndex ?? i, stageName: s.name });
    }
  });
  return dedupeBy(out, x => `${x.stageIndex}:${x.personId}`);
}

/**
 * True when the current stage is waiting with nobody able to decide it because
 * the people it named have left — the state the card spells out.
 */
export function hasNobodyToDecide(request, directory = null) {
  if (!request || request.state !== 'awaiting') return false;
  const stage = request.stages?.[request.currentStage];
  if (!stage) return false;
  const skippedHere = skippedApprovers(request, directory).some(x => x.stageIndex === request.currentStage);
  return skippedHere && eligibleApprovers(stage, request.requesterId, directory).length === 0;
}

/** Progress summary for a request — "Stage 2 of 3 · 1 of 2 approved". */
export function progress(request, directory = null) {
  const total = request.stages.length;
  const stage = request.stages[request.currentStage];
  // Same denominator canDecide() and stageOutcome() use, or the bar promises
  // an approval the engine will never wait for.
  const eligible = eligibleApprovers(stage, request.requesterId, directory);
  const approvals = stage
    ? stage.decisions.filter(d => d.verdict === 'approved' && d.approverId !== request.requesterId).length
    : 0;
  const need = !stage ? 0
    : stage.rule === 'any' ? 1
    : stage.rule === 'quorum' ? Math.max(1, Math.min(stage.quorum || 1, eligible.length))
    : eligible.length;
  return { stageNumber: request.currentStage + 1, totalStages: total, approvals, need };
}

export function dedupe(list) {
  return Array.from(new Set(list));
}

function dedupeBy(list, key) {
  const seen = new Set();
  return list.filter(x => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
}
