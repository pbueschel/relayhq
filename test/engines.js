/**
 * Engine tests — conditions and approvals.  Run: bun test/engines.js
 *
 * These two modules decide who has to approve what and why a rule fired. They
 * are pure functions with no UI, so they are cheap to test and expensive to get
 * wrong silently. Everything below asserts behaviour a user would notice.
 */

import {
  evaluate, evaluateRow, explain, summarize, countRows,
  operatorsFor, defaultRowFor, readPath,
} from '../src/lib/conditions.js';
import {
  resolveApprovers, describeApprover, matchingPolicies, startApproval,
  canDecide, decide, stageOutcome, progress, isOverdue, applyTimeout, cancelApproval,
  eligibleApprovers, resolveApproversDetailed, skipInactive, skippedApprovers, hasNobodyToDecide,
} from '../src/lib/approvals.js';
import { runRules, ticketPatchFrom, ruleTrace, notAssignedLines, createTicket, keptLines, FROM_RECORD } from '../src/lib/rules.js';
import { isActive, offerable, statusLabel } from '../src/lib/people.js';
import { runStatusOf, skippedSomeone } from '../src/lib/runstatus.js';
import { STATUS } from '../src/ds/tokens.js';
import { raiseServiceRequest } from '../src/lib/servicerequest.js';
import {
  applyEndedAgreements, applyEndedAgreement, releasePlan, releaseWords, supportGroupOf, supportGroupsFor,
  auditRecordsFor, needsExtraction, exitTicketDraft, missingExitAnswers, isDue, RETENTION_KEY,
  applyRenewedAgreements, applyRenewalDay, renewalPlan, renewalWords, isRenewalDue, renewalLinesFor,
} from '../src/lib/renewals.js';

let pass = 0;
const failures = [];
const ok = (name, cond, extra) => {
  if (cond) { pass++; return; }
  failures.push(name + (extra !== undefined ? `  → got ${JSON.stringify(extra)}` : ''));
};

/* ================================================================== *
 * conditions
 * ================================================================== */

const ctx = {
  ticket: { title: 'Production down — checkout failing', priority: 'urgent', labels: ['billing', 'p1'], status: 'open' },
  requester: { department: 'Sales', vip: true, isExternal: true },
  org: { plan: 'Enterprise' },
  answers: { amount: 1200, accessLevel: 'admin', startDate: '2026-09-01' },
  change: { changeType: 'normal', affectsProduction: true },
  __now: '2026-08-16T09:00:00Z',
};

ok('readPath walks dots', readPath(ctx, 'org.plan') === 'Enterprise');
ok('readPath survives a missing branch', readPath(ctx, 'nope.deep.path') === undefined);

ok('is', evaluateRow({ field: 'org.plan', op: 'is', value: 'Enterprise' }, ctx));
ok('is is case-insensitive', evaluateRow({ field: 'org.plan', op: 'is', value: 'enterprise' }, ctx));
ok('is_not', evaluateRow({ field: 'org.plan', op: 'is_not', value: 'Starter' }, ctx));
ok('contains', evaluateRow({ field: 'ticket.title', op: 'contains', value: 'production down' }, ctx));
ok('not_contains', evaluateRow({ field: 'ticket.title', op: 'not_contains', value: 'refund' }, ctx));
ok('starts_with', evaluateRow({ field: 'ticket.title', op: 'starts_with', value: 'Production' }, ctx));
ok('is_empty on a missing field', evaluateRow({ field: 'ticket.assignee', op: 'is_empty' }, ctx));
ok('is_not_empty on a present field', evaluateRow({ field: 'ticket.title', op: 'is_not_empty' }, ctx));

ok('is_one_of', evaluateRow({ field: 'ticket.priority', op: 'is_one_of', value: ['high', 'urgent'] }, ctx));
ok('is_none_of', evaluateRow({ field: 'ticket.priority', op: 'is_none_of', value: ['low', 'medium'] }, ctx));

ok('gt', evaluateRow({ field: 'answers.amount', op: 'gt', value: 500 }, ctx));
ok('gt is false at the boundary', !evaluateRow({ field: 'answers.amount', op: 'gt', value: 1200 }, ctx));
ok('gte is true at the boundary', evaluateRow({ field: 'answers.amount', op: 'gte', value: 1200 }, ctx));
ok('lt', evaluateRow({ field: 'answers.amount', op: 'lt', value: 5000 }, ctx));
ok('between', evaluateRow({ field: 'answers.amount', op: 'between', value: [1000, 2000] }, ctx));
ok('between excludes outside', !evaluateRow({ field: 'answers.amount', op: 'between', value: [1, 999] }, ctx));

ok('is_true', evaluateRow({ field: 'requester.vip', op: 'is_true' }, ctx));
ok('is_false on a true field', !evaluateRow({ field: 'requester.vip', op: 'is_false' }, ctx));
// A missing boolean must not read as false — that silently skips approval steps.
ok('is_true on a missing field is false', !evaluateRow({ field: 'requester.nope', op: 'is_true' }, ctx));
ok('is_false on a missing field is also false', !evaluateRow({ field: 'requester.nope', op: 'is_false' }, ctx));

ok('includes on a list', evaluateRow({ field: 'ticket.labels', op: 'includes', value: 'billing' }, ctx));
ok('not_includes on a list', evaluateRow({ field: 'ticket.labels', op: 'not_includes', value: 'refund' }, ctx));

ok('before', evaluateRow({ field: 'answers.startDate', op: 'before', value: '2026-10-01' }, ctx));
ok('after', evaluateRow({ field: 'answers.startDate', op: 'after', value: '2026-08-01' }, ctx));
ok('date op with a junk value is false',
  !evaluateRow({ field: 'answers.startDate', op: 'before', value: 'not-a-date' }, ctx));

ok('an unknown operator is false, never a throw',
  evaluateRow({ field: 'org.plan', op: 'wat', value: 1 }, ctx) === false);

// groups
const allGroup = {
  match: 'all',
  rows: [
    { field: 'answers.amount', op: 'gt', value: 500 },
    { field: 'org.plan', op: 'is', value: 'Enterprise' },
  ],
};
ok('all group matches when both match', evaluate(allGroup, ctx));

const anyGroup = {
  match: 'any',
  rows: [
    { field: 'org.plan', op: 'is', value: 'Starter' },
    { field: 'requester.vip', op: 'is_true' },
  ],
};
ok('any group matches on one', evaluate(anyGroup, ctx));

const nested = {
  match: 'all',
  rows: [
    { field: 'answers.amount', op: 'gt', value: 500 },
    { match: 'any', rows: [
      { field: 'org.plan', op: 'is', value: 'Starter' },
      { field: 'requester.vip', op: 'is_true' },
    ] },
  ],
};
ok('nested group evaluates', evaluate(nested, ctx));
ok('nested group fails when the inner any fails', !evaluate({
  match: 'all',
  rows: [
    { field: 'answers.amount', op: 'gt', value: 500 },
    { match: 'any', rows: [
      { field: 'org.plan', op: 'is', value: 'Starter' },
      { field: 'requester.vip', op: 'is_false' },
    ] },
  ],
}, ctx));

// An empty condition means "always" — a policy with no conditions must apply,
// not silently never apply.
ok('an empty group matches everything', evaluate({ match: 'all', rows: [] }, ctx));
ok('a null group matches everything', evaluate(null, ctx));

ok('countRows counts leaves through nesting', countRows(nested) === 3, countRows(nested));
ok('summarize is human-readable', /Amount requested/.test(summarize(allGroup)), summarize(allGroup));
ok('summarize of an empty group reads "Always"', summarize({ match: 'all', rows: [] }) === 'Always');

const trace = explain(nested, ctx);
ok('explain returns a tree', trace.kind === 'group' && trace.rows.length === 2);
ok('explain marks the overall verdict', trace.matched === true);
ok('explain records the ACTUAL value', trace.rows[0].actual === 1200, trace.rows[0].actual);
ok('explain labels the row', /Amount requested/.test(trace.rows[0].label), trace.rows[0].label);
ok('explain recurses into groups', trace.rows[1].kind === 'group' && trace.rows[1].rows.length === 2);

ok('operatorsFor(number) offers comparison', operatorsFor('number').some(o => o.op === 'gte'));
ok('operatorsFor(text) does NOT offer comparison', !operatorsFor('text').some(o => o.op === 'gte'));
ok('defaultRowFor builds a usable row', (() => {
  const r = defaultRowFor('answers.amount');
  return r.field === 'answers.amount' && typeof r.op === 'string';
})());

/* ================================================================== *
 * approvals
 * ================================================================== */

const directory = [
  { id: 'u-sam', name: 'Sam', department: 'Support', managerId: 'u-lisa', role: 'agent' },
  { id: 'u-lisa', name: 'Lisa', department: 'Support', managerId: 'u-alex', role: 'manager' },
  { id: 'u-alex', name: 'Alex', department: 'Operations', managerId: null, role: 'admin' },
  { id: 'u-mgarcia', name: 'Michael', department: 'Finance', managerId: 'u-alex', role: 'manager' },
  { id: 'u-emma', name: 'Emma', department: 'IT', managerId: 'u-alex', role: 'agent' },
];
const queues = [{ id: 'q-it', name: 'IT Support', memberIds: ['u-emma', 'u-alex'] }];
const actx = { requesterId: 'u-sam', directory, queues, answers: { amount: 1200 } };

ok('resolve a named user', resolveApprovers({ kind: 'user', userId: 'u-lisa' }, actx).join() === 'u-lisa');
ok('a named user who does not exist resolves to nobody',
  resolveApprovers({ kind: 'user', userId: 'u-ghost' }, actx).length === 0);
ok("resolve the requester's manager",
  resolveApprovers({ kind: 'manager' }, actx).join() === 'u-lisa');
ok('resolve the skip-level manager',
  resolveApprovers({ kind: 'manager_of_manager' }, actx).join() === 'u-alex');
ok('skip-level from the top resolves to nobody',
  resolveApprovers({ kind: 'manager_of_manager' }, { ...actx, requesterId: 'u-lisa' }).join() === '');
ok('resolve a queue to its members',
  resolveApprovers({ kind: 'queue', queueId: 'q-it' }, actx).join() === 'u-emma,u-alex');
ok('resolve a department head',
  resolveApprovers({ kind: 'department_head', department: 'Finance' }, actx).join() === 'u-mgarcia');
ok('resolve a role', resolveApprovers({ kind: 'role', role: 'manager' }, actx).length === 2);
ok('an unknown approver kind resolves to nobody, not everybody',
  resolveApprovers({ kind: 'nonsense' }, actx).length === 0);
ok('describeApprover names a dynamic approver',
  describeApprover({ kind: 'manager' }, actx) === "Requester's manager");

const policy = {
  id: 'pol-spend', name: 'Spend over $500', enabled: true,
  appliesWhen: { match: 'all', rows: [{ field: 'answers.amount', op: 'gt', value: 500 }] },
  stages: [
    { id: 's1', name: 'Manager', approvers: [{ kind: 'manager' }], rule: 'all', dueInHours: 24, onTimeout: 'escalate', escalateTo: { kind: 'manager_of_manager' } },
    { id: 's2', name: 'Finance', approvers: [{ kind: 'department_head', department: 'Finance' }], rule: 'all', dueInHours: 48, onTimeout: 'wait' },
  ],
};

ok('a policy matches its context', matchingPolicies([policy], actx).length === 1);
ok('a policy does not match a smaller amount',
  matchingPolicies([policy], { ...actx, answers: { amount: 100 } }).length === 0);
ok('a disabled policy never matches',
  matchingPolicies([{ ...policy, enabled: false }], actx).length === 0);

let req = startApproval(policy, actx, {
  id: 'apr-1', subject: 'Adobe CC licence', targetType: 'ticket', targetId: 'tkt-1',
  now: '2026-08-16T09:00:00.000Z',
});

ok('a new request is awaiting', req.state === 'awaiting');
ok('it starts at stage 0', req.currentStage === 0);
ok('stage 1 resolved the manager', req.stages[0].approverIds.join() === 'u-lisa');
ok('stage 1 is awaiting, stage 2 pending',
  req.stages[0].state === 'awaiting' && req.stages[1].state === 'pending');
ok('approvers were frozen onto the request', Array.isArray(req.stages[0].approverIds));
ok('a due time was set from dueInHours', !!req.stages[0].dueAt);
ok('no stage is unresolved in this policy', req.stages.every(s => !s.unresolved));

ok('the resolved approver can decide', canDecide(req, 'u-lisa'));
ok('someone else cannot decide', !canDecide(req, 'u-emma'));
ok('a later-stage approver cannot decide yet', !canDecide(req, 'u-mgarcia'));

const before = req;
req = decide(req, { approverId: 'u-lisa', verdict: 'approved', comment: 'ok', now: '2026-08-16T10:00:00.000Z' });
ok('decide does not mutate the original', before.stages[0].decisions.length === 0);
ok('the decision was recorded', req.stages[0].decisions.length === 1);
ok('it advanced to stage 2', req.currentStage === 1, req.currentStage);
ok('it is still awaiting overall', req.state === 'awaiting');
ok('stage 1 is marked approved', req.stages[0].state === 'approved');
ok('stage 2 became awaiting', req.stages[1].state === 'awaiting');
ok('the same person cannot decide twice', !canDecide(req, 'u-lisa'));

const p = progress(req);
ok('progress reports stage 2 of 2', p.stageNumber === 2 && p.totalStages === 2, p);

req = decide(req, { approverId: 'u-mgarcia', verdict: 'approved', now: '2026-08-16T11:00:00.000Z' });
ok('the request is approved once every stage passes', req.state === 'approved', req.state);
ok('resolvedAt was stamped', !!req.resolvedAt);
ok('an approved request accepts no further decisions', !canDecide(req, 'u-mgarcia'));

// rejection stops by default
let rej = startApproval(policy, actx, { id: 'apr-2', subject: 'x', targetType: 'ticket', targetId: 't', now: '2026-08-16T09:00:00.000Z' });
rej = decide(rej, { approverId: 'u-lisa', verdict: 'rejected', comment: 'too much', now: '2026-08-16T10:00:00.000Z' });
ok('a rejection stops the request', rej.state === 'rejected');
ok('it did not advance past the rejecting stage', rej.currentStage === 0);

// stage rules
ok('rule=all is pending until everyone approves', stageOutcome({
  rule: 'all', approverIds: ['a', 'b'], decisions: [{ approverId: 'a', verdict: 'approved' }],
}) === 'pending');
ok('rule=all approves when everyone approves', stageOutcome({
  rule: 'all', approverIds: ['a', 'b'],
  decisions: [{ approverId: 'a', verdict: 'approved' }, { approverId: 'b', verdict: 'approved' }],
}) === 'approved');
ok('rule=any approves on the first approval', stageOutcome({
  rule: 'any', approverIds: ['a', 'b', 'c'], decisions: [{ approverId: 'a', verdict: 'approved' }],
}) === 'approved');
ok('rule=any rejects only when everyone rejects', stageOutcome({
  rule: 'any', approverIds: ['a', 'b'], decisions: [{ approverId: 'a', verdict: 'rejected' }],
}) === 'pending');
ok('rule=quorum approves at the threshold', stageOutcome({
  rule: 'quorum', quorum: 2, approverIds: ['a', 'b', 'c'],
  decisions: [{ approverId: 'a', verdict: 'approved' }, { approverId: 'b', verdict: 'approved' }],
}) === 'approved');
ok('rule=quorum rejects once the quorum is unreachable', stageOutcome({
  rule: 'quorum', quorum: 3, approverIds: ['a', 'b', 'c'],
  decisions: [{ approverId: 'a', verdict: 'rejected' }],
}) === 'rejected');
ok('rule=quorum still pending while reachable', stageOutcome({
  rule: 'quorum', quorum: 2, approverIds: ['a', 'b', 'c'],
  decisions: [{ approverId: 'a', verdict: 'rejected' }],
}) === 'pending');

// a stage that resolves to nobody must be FLAGGED, never silently skipped
const orphan = startApproval({
  id: 'pol-x', name: 'Orphan', enabled: true, appliesWhen: null,
  stages: [{ id: 's', name: 'Nobody', approvers: [{ kind: 'user', userId: 'u-ghost' }], rule: 'all' }],
}, actx, { id: 'apr-3', subject: 'x', targetType: 'ticket', targetId: 't', now: '2026-08-16T09:00:00.000Z' });
ok('an unresolvable stage is flagged', orphan.stages[0].unresolved === true);
ok('an unresolvable stage does not auto-approve the request', orphan.state === 'awaiting');

// timeouts
const late = '2026-08-18T09:00:00.000Z';
let timed = startApproval(policy, actx, { id: 'apr-4', subject: 'x', targetType: 'ticket', targetId: 't', now: '2026-08-16T09:00:00.000Z' });
ok('not overdue immediately', !isOverdue(timed, '2026-08-16T10:00:00.000Z'));
ok('overdue after the due time', isOverdue(timed, late));
timed = applyTimeout(timed, actx, late);
ok('escalation added the skip-level approver', timed.stages[0].approverIds.includes('u-alex'));
ok('escalation is marked', timed.stages[0].escalated === true);
ok('escalation reset the clock', new Date(timed.stages[0].dueAt) > new Date(late));

let autoApp = startApproval({
  ...policy,
  stages: [{ id: 's1', name: 'M', approvers: [{ kind: 'manager' }], rule: 'all', dueInHours: 1, onTimeout: 'auto_approve' }],
}, actx, { id: 'apr-5', subject: 'x', targetType: 'ticket', targetId: 't', now: '2026-08-16T09:00:00.000Z' });
autoApp = applyTimeout(autoApp, actx, late);
ok('auto_approve resolves the request', autoApp.state === 'approved', autoApp.state);
ok('the auto-approved stage is marked as timed out', autoApp.stages[0].timedOut === true);

/* ------------------------------------------------------------------ *
 * SELF-APPROVAL
 *
 * The hole this section exists for: canDecide() used to check stage membership
 * and prior decision only, so a requester who was also on the stage could sign
 * off their own request — and under rule 'any', alone. Two seeded requests are
 * shaped exactly like that (apr-1, a CAB quorum Priya sits on for her own
 * change; apr-6, an emergency change Mike raised and is on-call for).
 * ------------------------------------------------------------------ */

// Michael raises the request himself and is also a named approver on it.
const selfPolicy = {
  id: 'pol-self', name: 'Self', enabled: true, appliesWhen: null,
  stages: [{
    id: 's1', name: 'Finance', rule: 'any', dueInHours: 24, onTimeout: 'wait',
    approvers: [{ kind: 'user', userId: 'u-mgarcia' }, { kind: 'user', userId: 'u-lisa' }],
  }],
};
const selfCtx = { ...actx, requesterId: 'u-mgarcia' };
const selfReq = startApproval(selfPolicy, selfCtx, {
  id: 'apr-self', subject: 'x', targetType: 'ticket', targetId: 't', now: '2026-08-16T09:00:00.000Z',
});

ok('the requester is not frozen onto a stage they resolved into',
  !selfReq.stages[0].approverIds.includes('u-mgarcia'), selfReq.stages[0].approverIds);
ok('the other approver survives', selfReq.stages[0].approverIds.join() === 'u-lisa');
ok('the requester cannot approve their own request', !canDecide(selfReq, 'u-mgarcia'));
ok('somebody else still can', canDecide(selfReq, 'u-lisa'));
ok('decide() from the requester is a no-op',
  decide(selfReq, { approverId: 'u-mgarcia', verdict: 'approved', now: '2026-08-16T10:00:00.000Z' })
    .stages[0].decisions.length === 0);

// A request AUTHORED with the requester in approverIds — every seeded one, and
// anything written before this rule existed — must be blocked at decision time.
const legacy = {
  id: 'apr-legacy', requesterId: 'u-mgarcia', state: 'awaiting', currentStage: 0,
  stages: [{
    id: 's1', name: 'On-call', rule: 'any',
    approverIds: ['u-mgarcia', 'u-lisa'], decisions: [],
    state: 'awaiting',
  }],
};
ok('a legacy request cannot be self-approved either', !canDecide(legacy, 'u-mgarcia'));
ok('a legacy request is still decidable by everyone else', canDecide(legacy, 'u-lisa'));
ok('eligibleApprovers drops the requester',
  eligibleApprovers(legacy.stages[0], 'u-mgarcia').join() === 'u-lisa');
ok('eligibleApprovers without a requester is a pass-through',
  eligibleApprovers(legacy.stages[0], null).length === 2);

// rule=all over a stage the requester is on must need one fewer approval, or
// the stage waits forever on a decision nobody is allowed to make.
const deadlock = { rule: 'all', approverIds: ['u-mgarcia', 'u-lisa'], decisions: [{ approverId: 'u-lisa', verdict: 'approved' }] };
ok('rule=all still pending when the requester is not excluded', stageOutcome(deadlock) === 'pending');
ok('rule=all approves once the requester is excluded',
  stageOutcome(deadlock, 'u-mgarcia') === 'approved', stageOutcome(deadlock, 'u-mgarcia'));
let legacyAll = {
  ...legacy, id: 'apr-legacy-all',
  stages: [{ ...legacy.stages[0], rule: 'all' }],
};
legacyAll = decide(legacyAll, { approverId: 'u-lisa', verdict: 'approved', now: '2026-08-16T10:00:00.000Z' });
ok('a stage the requester sits on does not deadlock', legacyAll.state === 'approved', legacyAll.state);
ok('progress counts only the people who may decide',
  progress({ ...legacy, stages: [{ ...legacy.stages[0], rule: 'all' }] }).need === 1);

// A stage whose ONLY approver resolves to the requester: flagged, not skipped.
const onlySelf = startApproval({
  id: 'pol-only-self', name: 'Own manager', enabled: true, appliesWhen: null,
  stages: [{ id: 's1', name: 'Department head', rule: 'all', dueInHours: 4, onTimeout: 'escalate',
             approvers: [{ kind: 'department_head', department: 'Finance' }],
             escalateTo: { kind: 'role', role: 'manager' } }],
}, selfCtx, { id: 'apr-only-self', subject: 'x', targetType: 'ticket', targetId: 't', now: '2026-08-16T09:00:00.000Z' });

ok('a stage that resolves only to the requester is flagged unresolved',
  onlySelf.stages[0].unresolved === true);
ok('and is flagged as self-approval specifically, not as "nobody"',
  onlySelf.stages[0].selfApprovalOnly === true);
ok('resolving to nobody is NOT flagged as self-approval',
  orphan.stages[0].selfApprovalOnly === false);
ok('a self-only stage does not auto-approve the request', onlySelf.state === 'awaiting');
ok('the requester still cannot decide it', !canDecide(onlySelf, 'u-mgarcia'));

// ...and its way out is the timeout it already had, which must not escalate
// back to the requester either.
const escalated = applyTimeout(onlySelf, selfCtx, late);
ok('a self-only stage escalates out on its timeout', escalated.stages[0].approverIds.includes('u-lisa'),
  escalated.stages[0].approverIds);
ok('escalation never lands on the requester',
  !escalated.stages[0].approverIds.includes('u-mgarcia'));

// cancellation
let cancelled = startApproval(policy, actx, { id: 'apr-6', subject: 'x', targetType: 'ticket', targetId: 't', now: '2026-08-16T09:00:00.000Z' });
cancelled = cancelApproval(cancelled, { reason: 'withdrawn', now: late });
ok('cancel sets the state', cancelled.state === 'cancelled');
ok('a cancelled request accepts no decisions', !canDecide(cancelled, 'u-lisa'));

/* ================================================================== *
 * rule executor
 *
 * It lives in lib/ so a write path can run the same rules the tester does.
 * These assert the executor's contract, not any one rule's content.
 * ================================================================== */

const execRules = [
  { id: 'r-vip', name: 'VIP', enabled: true, trigger: 'on_create',
    conditions: { match: 'all', rows: [{ field: 'requester.vip', op: 'is_true' }] },
    actions: [{ type: 'set_priority', priority: 'urgent' }, { type: 'add_label', label: 'vip' }] },
  { id: 'r-spend', name: 'Spend', enabled: true, trigger: 'on_create',
    conditions: { match: 'all', rows: [{ field: 'answers.amount', op: 'gt', value: 500 }] },
    actions: [{ type: 'start_approval', policyId: 'pol-spend' }, { type: 'assign_queue', queueId: 'q-it' }] },
  { id: 'r-off', name: 'Offboarding', enabled: true, trigger: 'on_status_change',
    conditions: null, actions: [{ type: 'add_label', label: 'never' }] },
  { id: 'r-dead', name: 'Dead', enabled: false, trigger: 'on_create',
    conditions: null, actions: [{ type: 'set_priority', priority: 'low' }] },
];

const run = runRules(execRules, ctx, 'on_create');
ok('every rule is reported, fired or not', run.results.length === 4);
ok('a matching rule fires', run.results[0].state === 'fired');
ok('a rule on another trigger is reported, never run', run.results[2].state === 'other_trigger');
ok('a disabled rule is reported as disabled', run.results[3].state === 'disabled');
ok('a fired rule carries its trace', run.results[0].trace.kind === 'group');
ok('the outcome names which rule set the priority', run.outcome.priority.by === 'VIP', run.outcome.priority);
ok('the outcome keeps the labels the record arrived with',
  run.outcome.labels.some(l => l.label === 'billing' && l.by === FROM_RECORD));
ok('an added label is attributed to its rule',
  run.outcome.labels.some(l => l.label === 'vip' && l.by === 'VIP'));
ok('start_approval is collected, not executed', run.outcome.approvals.length === 1
  && run.outcome.approvals[0].policyId === 'pol-spend');
ok('a rule that did not match leaves nothing behind',
  runRules(execRules, { ...ctx, requester: { vip: false }, answers: {} }, 'on_create')
    .outcome.priority.by === FROM_RECORD);
ok('no rules at all is not a crash', runRules([], ctx, 'on_create').outcome.labels.length === 2);

/* answers.* rules are unreachable for a ticket with no answers key — which is
 * every seeded one — and reachable the moment a portal submission carries one. */
ok('an answers.* rule cannot fire on a record with no answers',
  runRules(execRules, { ticket: { priority: 'low' }, requester: {} }, 'on_create')
    .outcome.approvals.length === 0);
ok('the same rule fires once answers are present',
  runRules(execRules, { ticket: { priority: 'low' }, requester: {}, answers: { amount: 6400 } }, 'on_create')
    .outcome.approvals.length === 1);

const patch = ticketPatchFrom(run.outcome, { labels: ['billing', 'p1'] });
ok('the patch carries only what a rule changed', patch.priority === 'urgent' && patch.queueId === 'q-it');
ok('the patch merges labels onto the record, never replaces them',
  patch.labels.join() === 'billing,p1,vip', patch.labels);
ok('a run that changed nothing produces an empty patch',
  Object.keys(ticketPatchFrom(runRules([], ctx, 'on_create').outcome, {})).length === 0);
ok('assigneeId is absent when no rule assigned anybody', !('assigneeId' in patch));

/* ================================================================== *
 * people — is this person active? (W17.1)
 * ================================================================== */

ok('a person with no status is active', isActive({ id: 'p1' }) && isActive({ id: 'p1', status: undefined }));
ok('an active person is active', isActive({ status: 'active' }));
ok('suspended and deprovisioned are not active',
  !isActive({ status: 'suspended' }) && !isActive({ status: 'deprovisioned' }));
ok('an unknown status reads as active, as Users always treated it', isActive({ status: 'on-leave' }));
ok('no person at all is not a crash', isActive(null) === true && isActive(undefined) === true);

const roster = [
  { id: 'a', status: 'active' }, { id: 'b', status: 'deprovisioned' }, { id: 'c' },
  { id: 'd', status: 'suspended' }, { id: 'e', status: 'active' },
];
const ids = (list) => list.map(p => p.id).join();
ok('offerable leaves out anyone not active', ids(offerable(roster)) === 'a,c,e', ids(offerable(roster)));
ok('offerable keeps the person already stored, even when not active',
  ids(offerable(roster, ['d'])) === 'a,c,d,e', ids(offerable(roster, ['d'])));
ok('offerable keeps every kept id and preserves the list order',
  ids(offerable(roster, ['d', 'b'])) === 'a,b,c,d,e', ids(offerable(roster, ['d', 'b'])));
ok('a kept id that matches nobody adds nobody', ids(offerable(roster, ['zz', null, undefined])) === 'a,c,e');
ok('offerable of nothing is an empty list', offerable(undefined).length === 0 && offerable(null, ['a']).length === 0);
ok('offerable does not change the list it was given', roster.length === 5 && ids(roster) === 'a,b,c,d,e');
ok('statusLabel is empty for an active person and Users\' words otherwise',
  statusLabel({}) === '' && statusLabel({ status: 'active' }) === ''
  && statusLabel({ status: 'suspended' }) === 'Suspended' && statusLabel({ status: 'deprovisioned' }) === 'Deprovisioned');

/* ================================================================== *
 * leavers — nothing assigns to a person who is not active (W17.3)
 *
 * Each case sets a status itself on a copy of the directory above; the seed
 * is never touched.
 * ================================================================== */

const withStatus = (id, status) => directory.map(p => (p.id === id ? { ...p, status } : p));
const T0 = '2026-08-16T09:00:00.000Z';

// resolution: a leaver is left out and named
{
  const dir = withStatus('u-alex', 'deprovisioned');
  const c = { ...actx, directory: dir };
  ok('resolveApprovers leaves out a deprovisioned queue member',
    resolveApprovers({ kind: 'queue', queueId: 'q-it' }, c).join() === 'u-emma',
    resolveApprovers({ kind: 'queue', queueId: 'q-it' }, c));
  const d = resolveApproversDetailed({ kind: 'queue', queueId: 'q-it' }, c);
  ok('resolveApproversDetailed names who was left out and why',
    d.skipped.length === 1 && d.skipped[0].personId === 'u-alex' && d.skipped[0].status === 'deprovisioned', d);
  ok('a suspended named user resolves to nobody',
    resolveApprovers({ kind: 'user', userId: 'u-lisa' }, { ...actx, directory: withStatus('u-lisa', 'suspended') }).length === 0);
  ok('an active person with no status still resolves',
    resolveApprovers({ kind: 'user', userId: 'u-lisa' }, actx).join() === 'u-lisa');
}

// startApproval: an inactive approver is skipped and the skip is recorded
{
  const dir = withStatus('u-alex', 'deprovisioned');
  const queuePolicy = {
    id: 'pol-q', name: 'Queue', enabled: true, appliesWhen: null,
    stages: [{ id: 's1', name: 'IT provisioning', approvers: [{ kind: 'queue', queueId: 'q-it' }], rule: 'all', dueInHours: 24, onTimeout: 'wait' }],
  };
  const r = startApproval(queuePolicy, { ...actx, directory: dir }, { id: 'apr-leaver', subject: 'x', targetType: 'ticket', targetId: 't', now: T0 });
  ok('an inactive approver is not put on the stage', r.stages[0].approverIds.join() === 'u-emma', r.stages[0].approverIds);
  ok('the stage records who was skipped, why and at which step',
    r.stages[0].skipped.length === 1 && r.stages[0].skipped[0].personId === 'u-alex'
    && r.stages[0].skipped[0].status === 'deprovisioned' && r.stages[0].skipped[0].stageIndex === 0, r.stages[0].skipped);
  ok('a stage with someone left is not flagged unresolved', r.stages[0].unresolved === false);
  ok('skippedApprovers reads the record back with the stage name',
    skippedApprovers(r).map(x => `${x.personId}@${x.stageName}`).join() === 'u-alex@IT provisioning');
  ok('the active approver alone decides the stage under rule=all',
    decide(r, { approverId: 'u-emma', verdict: 'approved', now: T0, directory: dir }).state === 'approved');
}

// a step with nobody left waits: never auto-approved, never passed over
{
  const dir = withStatus('u-lisa', 'deprovisioned');
  const c = { ...actx, directory: dir };
  const r = startApproval({
    ...policy,
    stages: [{ id: 's1', name: 'Manager', approvers: [{ kind: 'manager' }], rule: 'all', dueInHours: 1, onTimeout: 'auto_approve' },
             policy.stages[1]],
  }, c, { id: 'apr-nobody', subject: 'x', targetType: 'ticket', targetId: 't', now: T0 });
  ok('a step whose only approver left is unresolved', r.stages[0].unresolved === true && r.stages[0].approverIds.length === 0);
  ok('...and records the leaver', r.stages[0].skipped[0]?.personId === 'u-lisa');
  ok('...and is not taken for self-approval', r.stages[0].selfApprovalOnly === false);
  ok('the request waits on that step', r.state === 'awaiting' && r.currentStage === 0);
  ok('hasNobodyToDecide says so', hasNobodyToDecide(r, dir) === true);
  ok('hasNobodyToDecide is false while someone can decide', hasNobodyToDecide(req, null) === false);
  const after = applyTimeout(r, c, late);
  ok('its timeout does not auto-approve a step emptied by leavers', after === r && after.state === 'awaiting' && after.currentStage === 0,
    { state: after.state, stage: after.currentStage });
  ok('nobody can decide it', !directory.some(p => canDecide(r, p.id, dir)));
}

// canDecide against the live directory: someone who left after the request started
{
  const r = startApproval(policy, actx, { id: 'apr-later', subject: 'x', targetType: 'ticket', targetId: 't', now: T0 });
  const dir = withStatus('u-lisa', 'suspended');
  ok('canDecide is true for an active approver', canDecide(r, 'u-lisa', directory));
  ok('canDecide is false for an approver suspended since the request started', !canDecide(r, 'u-lisa', dir));
  ok('canDecide without a directory keeps its old answer', canDecide(r, 'u-lisa'));
  ok('decide() from a person who left is a no-op',
    decide(r, { approverId: 'u-lisa', verdict: 'approved', now: T0, directory: dir }) === r);
  ok('eligibleApprovers drops the leaver given the directory',
    eligibleApprovers(r.stages[0], 'u-sam', dir).length === 0 && eligibleApprovers(r.stages[0], 'u-sam').join() === 'u-lisa');

  const moved = skipInactive(r, dir, T0);
  ok('skipInactive moves the leaver off the stage', moved.stages[0].approverIds.length === 0 && moved !== r);
  ok('skipInactive records them as suspended at step 0',
    moved.stages[0].skipped.map(x => `${x.personId}:${x.status}:${x.stageIndex}`).join() === 'u-lisa:suspended:0');
  ok('skipInactive leaves the original alone', r.stages[0].approverIds.join() === 'u-lisa');
  ok('skipInactive returns the same request when nobody left', skipInactive(r, directory, T0) === r);
  ok('skippedApprovers sees a later leaver from the live directory',
    skippedApprovers(r, dir).map(x => x.personId).join() === 'u-lisa' && skippedApprovers(r).length === 0);
  ok('the card state: nobody left to decide', hasNobodyToDecide(r, dir));
}

// a leaver on a later stage is taken off when that stage opens
{
  const r = startApproval(policy, actx, { id: 'apr-next', subject: 'x', targetType: 'ticket', targetId: 't', now: T0 });
  const dir = withStatus('u-mgarcia', 'deprovisioned');
  const next = decide(r, { approverId: 'u-lisa', verdict: 'approved', now: T0, directory: dir });
  ok('the request moves to the stage the leaver was on', next.currentStage === 1 && next.state === 'awaiting');
  ok('that stage waits with nobody, recorded', next.stages[1].approverIds.length === 0
    && next.stages[1].skipped[0]?.personId === 'u-mgarcia' && next.stages[1].unresolved === true);
  ok('a decision already given by someone who left later still stands',
    skipInactive({ ...r, stages: [{ ...r.stages[0], decisions: [{ approverId: 'u-lisa', verdict: 'approved', at: T0 }] }, r.stages[1]] },
      withStatus('u-lisa', 'deprovisioned'), T0).stages[0].approverIds.join() === 'u-lisa');
}

// escalation never adds a leaver; it records them
{
  const dir = withStatus('u-alex', 'deprovisioned');
  const c = { ...actx, directory: dir };
  const r = startApproval(policy, c, { id: 'apr-esc', subject: 'x', targetType: 'ticket', targetId: 't', now: T0 });
  const e = applyTimeout(r, c, late);
  ok('escalation to a deprovisioned skip-level adds nobody', !e.stages[0].approverIds.includes('u-alex'), e.stages[0].approverIds);
  ok('...and records the skip at that step', e.stages[0].skipped.some(x => x.personId === 'u-alex' && x.stageIndex === 0));
}

// rules: assign_user and create_task naming someone not active
{
  const leaverRules = [
    { id: 'r-a1', name: 'Route to Emma', enabled: true, trigger: 'on_create', conditions: null,
      actions: [{ type: 'assign_user', userId: 'u-emma' }] },
    { id: 'r-a2', name: 'Route to Lisa', enabled: true, trigger: 'on_create', conditions: null,
      actions: [{ type: 'assign_user', userId: 'u-lisa' }, { type: 'create_task', title: 'Reset access', assigneeId: 'u-lisa' }] },
  ];
  const dir = withStatus('u-lisa', 'deprovisioned');
  const only = runRules([leaverRules[1]], { ...ctx, directory: dir }, 'on_create');
  ok('assign_user to a leaver leaves the assignee empty', only.outcome.assigneeId.value === null && only.outcome.assigneeId.by === null);
  ok('...and the patch assigns nobody', !('assigneeId' in ticketPatchFrom(only.outcome, {})));
  ok('create_task for a leaver keeps the task with an empty assignee',
    only.outcome.tasks.length === 1 && only.outcome.tasks[0].assigneeId === null && only.outcome.tasks[0].title === 'Reset access');
  ok('both are recorded with who, why and which rule',
    only.outcome.notAssigned.map(x => `${x.action}:${x.personId}:${x.status}:${x.by}`).join()
      === 'assign_user:u-lisa:deprovisioned:Route to Lisa,create_task:u-lisa:deprovisioned:Route to Lisa', only.outcome.notAssigned);
  const both = runRules(leaverRules, { ...ctx, directory: dir }, 'on_create');
  ok('a leaver named by a later rule does not erase an earlier assignment',
    both.outcome.assigneeId.value === 'u-emma' && both.outcome.assigneeId.by === 'Route to Emma');
  const lines = notAssignedLines(only.outcome, { targetType: 'ticket', targetId: 'tkt-9', targetLabel: 'TKT-9 · x', at: T0, actorId: null });
  ok('each skip becomes a timeline line in the activity shape',
    lines.length === 2 && lines.every(l => l.targetType === 'ticket' && l.targetId === 'tkt-9' && l.at === T0 && typeof l.verb === 'string'));
  ok('the line says who was not assigned and why',
    lines[0].detail.startsWith('Lisa was not assigned') && lines[0].detail.includes('deprovisioned')
    && lines[1].detail.includes('“Reset access”'), lines.map(l => l.detail));
  ok('the record carries the skips in its rule trace',
    ruleTrace(only.results, only.outcome, 'on_create', T0).notAssigned.length === 2);
  const active = runRules([leaverRules[1]], { ...ctx, directory }, 'on_create');
  ok('an active person is assigned as before',
    active.outcome.assigneeId.value === 'u-lisa' && active.outcome.tasks[0].assigneeId === 'u-lisa' && active.outcome.notAssigned.length === 0);
  ok('without a directory the rule assigns as it always did',
    runRules([leaverRules[1]], ctx, 'on_create').outcome.assigneeId.value === 'u-lisa');
}

// createTicket — the one helper every person-created ticket goes through (W17.15)
{
  const routeRules = [
    { id: 'r-route', name: 'VIP to Support', enabled: true, trigger: 'on_create',
      conditions: { match: 'all', rows: [{ field: 'requester.vip', op: 'is_true' }] },
      actions: [
        { type: 'set_priority', priority: 'urgent' },
        { type: 'assign_queue', queueId: 'q-support' },
        { type: 'assign_user', userId: 'u-lisa' },
        { type: 'add_label', label: 'vip' },
      ] },
  ];
  const draft = (extra = {}) => ({
    id: 'tkt-new', key: 'TKT-9001', title: 'Card reader offline', status: 'open', priority: 'medium',
    queueId: 'q-general', assigneeId: null, labels: ['from-desk'], ...extra,
  });
  const vipCtx = { requester: { vip: true, isExternal: true }, org: { plan: 'Enterprise' }, answers: {}, directory };
  const writes = [];
  const write = { addTo: (k, r) => { writes.push([k, r]); return r; }, uid: (p) => `${p}-${writes.length}` };

  const filled = createTicket({ draft: draft(), rules: routeRules, ctx: vipCtx, chosen: {}, now: T0, write });
  ok('createTicket fills what the creator left empty: queue, assignee, priority',
    filled.ticket.queueId === 'q-support' && filled.ticket.assigneeId === 'u-lisa' && filled.ticket.priority === 'urgent', filled.ticket);
  ok('...merges the rule\'s label onto the labels the ticket came with',
    filled.ticket.labels.join() === 'from-desk,vip', filled.ticket.labels);
  ok('...stamps the rule trace on the record, naming the rule that routed it',
    filled.ticket.ruleRun.event === 'on_create' && filled.ticket.ruleRun.queueBy === 'VIP to Support'
    && filled.ticket.ruleRun.assigneeBy === 'VIP to Support' && filled.ticket.ruleRun.fired.length === 1
    && filled.ticket.ruleRun.kept.length === 0, filled.ticket.ruleRun);
  ok('...and writes the ticket to the store, once', writes.filter(([k]) => k === 'tickets').length === 1
    && writes[0][1] === filled.ticket);

  const handQueue = createTicket({
    draft: draft({ queueId: 'q-it' }), rules: routeRules, ctx: vipCtx, chosen: { queueId: true }, now: T0,
  });
  ok('a group chosen by hand is kept; the rule still fills the empty assignee',
    handQueue.ticket.queueId === 'q-it' && handQueue.ticket.assigneeId === 'u-lisa', handQueue.ticket);
  ok('...and the trace says it kept the choice, and which rule asked for what',
    handQueue.ticket.ruleRun.queueBy === null && handQueue.ticket.ruleRun.kept.length === 1
    && handQueue.ticket.ruleRun.kept[0].field === 'queueId' && handQueue.ticket.ruleRun.kept[0].value === 'q-it'
    && handQueue.ticket.ruleRun.kept[0].ruleValue === 'q-support' && handQueue.ticket.ruleRun.kept[0].by === 'VIP to Support',
    handQueue.ticket.ruleRun);

  const handAssignee = createTicket({
    draft: draft({ assigneeId: 'u-emma' }), rules: routeRules, ctx: vipCtx, chosen: { assigneeId: true }, now: T0,
  });
  ok('an assignee chosen by hand is kept',
    handAssignee.ticket.assigneeId === 'u-emma' && handAssignee.ticket.ruleRun.assigneeBy === null
    && handAssignee.ticket.ruleRun.kept.some(k => k.field === 'assigneeId' && k.value === 'u-emma' && k.ruleValue === 'u-lisa'),
    handAssignee.ticket);
  ok('...while every other action applies as on the portal',
    handAssignee.ticket.priority === 'urgent' && handAssignee.ticket.queueId === 'q-support'
    && handAssignee.ticket.labels.includes('vip'), handAssignee.ticket);
  {
    const kw = [];
    const named = { queues: [{ id: 'q-it', name: 'IT Support' }, { id: 'q-support', name: 'Customer Support' }],
      directory: [{ id: 'u-emma', name: 'Emma' }, { id: 'u-lisa', name: 'Lisa' }] };
    createTicket({ draft: draft({ queueId: 'q-it', assigneeId: 'u-emma' }), rules: routeRules, ctx: { ...vipCtx, ...named },
      chosen: { queueId: true, assigneeId: true }, now: T0,
      write: { addTo: (k, r) => { kw.push([k, r]); return r; }, uid: (p) => `${p}-${kw.length}` } });
    const lines = kw.filter(([k]) => k === 'activity').map(([, r]) => r);
    ok('a kept choice writes one history line per field, in the activity shape, after the ticket',
      kw[0][0] === 'tickets' && lines.length === 2 && lines.every(l => l.targetType === 'ticket' && l.targetId === 'tkt-new' && l.at === T0 && l.id), lines);
    ok('...naming the rule, what it asked for and the group kept',
      lines.some(l => l.detail === 'Rule “VIP to Support” would have sent this to Customer Support; IT Support, set when the ticket was created, was kept.'), lines.map(l => l.detail));
    ok('...and the assignee kept',
      lines.some(l => l.detail === 'Rule “VIP to Support” would have assigned this to Lisa; Emma, set when the ticket was created, was kept.'), lines.map(l => l.detail));
    ok('no kept choice, no line', keptLines([], { targetType: 'ticket' }).length === 0);
    const linesFor = (extra, chosen, rules = routeRules) => {
      const w = [];
      createTicket({ draft: draft(extra), rules, ctx: { ...vipCtx, ...named }, chosen, now: T0,
        write: { addTo: (k, r) => { w.push([k, r]); return r; }, uid: (p) => `${p}-${w.length}` } });
      return w.filter(([k]) => k === 'activity').length;
    };
    ok('no line when the rule asked for the group the person chose',
      linesFor({ queueId: 'q-support', assigneeId: 'u-lisa' }, { queueId: true, assigneeId: true }) === 0);
    ok('no line when no rule touched the chosen field',
      linesFor({ queueId: 'q-it' }, { queueId: true }, [{ ...routeRules[0], actions: [{ type: 'add_label', label: 'x' }] }]) === 0);
  }
  ok('a field marked chosen but left empty is filled by the rule',
    createTicket({ draft: draft(), rules: routeRules, ctx: vipCtx, chosen: { assigneeId: true }, now: T0 })
      .ticket.assigneeId === 'u-lisa');
  ok('chosen covers the assignee and the group only — a hand-picked priority still yields to a rule',
    createTicket({ draft: draft({ priority: 'low' }), rules: routeRules, ctx: vipCtx, chosen: { priority: true }, now: T0 })
      .ticket.priority === 'urgent');

  const quiet = createTicket({ draft: draft(), rules: routeRules, ctx: { ...vipCtx, requester: { vip: false } }, now: T0 });
  ok('a pass that fired nothing leaves the record exactly as submitted',
    ['queueId', 'assigneeId', 'priority'].every(f => quiet.ticket[f] === draft()[f])
    && quiet.ticket.labels.join() === 'from-desk' && quiet.ticket.ruleRun.fired.length === 0);

  const leaverWrites = [];
  const lw = { addTo: (k, r) => { leaverWrites.push([k, r]); return r; }, uid: (p) => `${p}-${leaverWrites.length}` };
  const named = createTicket({
    draft: draft(), rules: routeRules, ctx: { ...vipCtx, directory: withStatus('u-lisa', 'deprovisioned') }, now: T0, write: lw,
  });
  const activity = leaverWrites.filter(([k]) => k === 'activity').map(([, r]) => r);
  ok('a rule naming a leaver leaves the assignee empty on the created ticket',
    named.ticket.assigneeId === null && named.ticket.ruleRun.notAssigned.length === 1, named.ticket);
  ok('...and writes one history line on the ticket naming them and why',
    activity.length === 1 && activity[0].targetType === 'ticket' && activity[0].targetId === 'tkt-new'
    && activity[0].targetLabel === 'TKT-9001 · Card reader offline' && typeof activity[0].id === 'string'
    && activity[0].detail.startsWith('Lisa was not assigned this record: deprovisioned.'), activity);
  ok('...written after the ticket it is about',
    leaverWrites[0][0] === 'tickets' && leaverWrites[1][0] === 'activity');
  ok('without a writer createTicket writes nothing and still returns the ticket',
    createTicket({ draft: draft(), rules: routeRules, ctx: vipCtx, now: T0 }).ticket.queueId === 'q-support');

  /* The desk's New service request goes through the same helper (W17.15). */
  const srRules = [{ id: 'r-dept', name: 'Sales to IT', enabled: true, trigger: 'on_create',
    conditions: { match: 'all', rows: [{ field: 'requester.department', op: 'is', value: 'Sales' }] },
    actions: [{ type: 'assign_queue', queueId: 'q-it' }, { type: 'add_label', label: 'sales' }, { type: 'assign_user', userId: 'u-lisa' }] }];
  const srStore = { queues: [{ id: 'q-general', isDefault: true }, { id: 'q-proc' }, { id: 'q-it' }], rules: srRules, directory: withStatus('u-lisa', 'deprovisioned') };
  const srWrites = [];
  const sr = raiseServiceRequest({
    subform: null, serviceItem: { id: 'svc-x', name: 'Laptop', fulfilmentQueueId: 'q-proc' },
    answers: { quantity: 1 }, requester: { id: 'u-sam', department: 'Sales' }, store: srStore, now: T0,
    key: 'TKT-9100', ids: { ticketId: 'tkt-sr' },
    write: { addTo: (k, r) => { srWrites.push([k, r]); return r; }, uid: (p) => `${p}-${srWrites.length}` },
  });
  ok('a desk service request runs the rules: the item\'s group is not a hand choice, so a rule moves it',
    sr.ticket.queueId === 'q-it' && sr.ticket.labels.includes('sales') && sr.ticket.ruleRun.queueBy === 'Sales to IT'
    && sr.queue.id === 'q-it', sr.ticket);
  ok('...writes the ticket once through the helper, then the leaver line',
    srWrites.map(([k]) => k).join() === 'tickets,activity' && srWrites[0][1].id === 'tkt-sr'
    && srWrites[1][1].detail.startsWith('Lisa was not assigned this record: deprovisioned.'), srWrites.map(([k]) => k));
  ok('without rules in the store a service request lands where its item sends it',
    raiseServiceRequest({ serviceItem: { id: 'svc-x', name: 'Laptop', fulfilmentQueueId: 'q-proc' }, store: { ...srStore, rules: [] },
      requester: { id: 'u-sam', department: 'Sales' }, now: T0, key: 'TKT-9101', ids: { ticketId: 'tkt-sr2' } }).ticket.queueId === 'q-proc');
}

/* ================================================================== *
 * renewals — the end day (W17.11, R4 C), with a clock argument
 * ================================================================== */
{
  const lic = (id, extra = {}) => ({
    id, kind: 'software', product: `Product ${id}`, vendor: 'Vendor', seatsOwned: 60, status: 'deployed',
    contractId: 'c-end', supportQueueId: null,
    allocations: [
      { id: 'a1', type: 'person', personId: 'u-1', locationId: null, seats: 1, since: '2024-01-01' },
      { id: 'a2', type: 'location', personId: null, locationId: 'loc-1', seats: 17, since: '2024-02-01' },
    ],
    ...extra,
  });
  const unit = (id, extra = {}) => ({
    id, kind: 'hardware', assetTag: id.toUpperCase(), modelId: 'm-1', contractId: 'c-end', status: 'deployed',
    assignmentType: 'person', assignedToId: 'u-2', locationId: 'loc-1', history: [{ id: 'h1' }], supportQueueId: null, ...extra,
  });
  const contract = (extra = {}) => ({
    id: 'c-end', name: 'Sales Cloud', vendor: 'Salesforce', endDate: '2026-10-31', status: 'active',
    licenseIds: ['l-1'], assetIds: ['u-a', 'u-b'],
    renewal: { decision: 'end', at: '2026-08-16', byId: 'u-owner', taskId: 't-1' },
    ...extra,
  });
  const state = (extra = {}) => ({
    contracts: [contract(extra.contract), { id: 'c-other', name: 'Other', endDate: '2026-01-01', status: 'active', licenseIds: [], assetIds: [] }],
    assets: [lic('l-1'), unit('u-a'), unit('u-b', { contractId: 'c-elsewhere' }), lic('l-untouched', { contractId: null })],
    settings: extra.settings || {},
  });
  const before = new Date('2026-10-31T09:00:00Z');
  const after = new Date('2026-11-01T09:00:00Z');

  const s0 = state();
  ok('before the end day nothing is applied (same object back)', applyEndedAgreements(s0, { now: before }) === s0);
  ok('the day itself is not past it', !isDue(s0.contracts[0], before) && isDue(s0.contracts[0], after));

  const plan = releasePlan(s0.contracts[0], s0.assets);
  ok('before the day, the plan counts what will be released', plan.seats === 18 && plan.licenses.length === 1 && plan.units.length === 2, plan);
  ok('...in the card’s words', releaseWords({ ...plan, units: [] }) === '18 seats released, license retired', releaseWords(plan));

  const s1 = applyEndedAgreements(s0, { now: after });
  const l1 = s1.assets.find(a => a.id === 'l-1');
  ok('every seat on a covered license is released', l1.allocations.length === 0);
  ok('the license is retired on the end day', l1.status === 'retired' && l1.retiredOn === '2026-10-31', l1);
  const ua = s1.assets.find(a => a.id === 'u-a');
  const ua0 = s0.assets.find(a => a.id === 'u-a');
  ok('a covered unit loses its cover', ua.contractId === null);
  ok('...and nothing else', JSON.stringify({ ...ua, contractId: 'c-end' }) === JSON.stringify(ua0), ua);
  ok('a unit whose own cover is another agreement keeps it', s1.assets.find(a => a.id === 'u-b').contractId === 'c-elsewhere');
  ok('a license the agreement does not cover is untouched', s1.assets.find(a => a.id === 'l-untouched') === s0.assets.find(a => a.id === 'l-untouched'));
  ok('the input state is not mutated', s0.assets[0].allocations.length === 2 && s0.contracts[0].status === 'active');

  const c1 = s1.contracts.find(c => c.id === 'c-end');
  const rec = c1.endRecord;
  ok('the agreement is marked ended', c1.status === 'ended');
  ok('one audit record: who held what, released when, under which decision',
    rec && rec.releasedOn === '2026-10-31' && rec.decision.decision === 'end' && rec.decision.byId === 'u-owner'
      && rec.licenses[0].holders.map(h => `${h.type}:${h.personId || h.locationId}:${h.seats}:${h.since}`).join()
        === 'person:u-1:1:2024-01-01,location:loc-1:17:2024-02-01', rec);
  ok('the record names each unit and whether its cover went',
    rec.units.map(u => `${u.id}:${u.coverRemoved}`).join() === 'u-a:true,u-b:false', rec.units);
  ok('the license and each unit find the record', ['l-1', 'u-a', 'u-b'].every(id => auditRecordsFor(id, s1.contracts).length === 1)
    && auditRecordsFor('l-untouched', s1.contracts).length === 0);

  const s2 = applyEndedAgreements(s1, { now: new Date('2027-03-01T09:00:00Z') });
  ok('running it twice changes nothing (same object back)', s2 === s1);
  ok('...and the record is still the one written on the day', s2.contracts[0].endRecord === rec);
  ok('applying the one agreement again changes nothing', applyEndedAgreement(s1, 'c-end', { now: after }) === s1);

  ok('a renewing decision is never ended',
    applyEndedAgreements(state({ contract: { renewal: { decision: 'renew_changes' } } }), { now: after }).contracts[0].status === 'active');
  ok('the decisions before round three still end it',
    ['notice', 'lapse'].every(d => applyEndedAgreements(state({ contract: { renewal: { decision: d } } }), { now: after }).contracts[0].status === 'ended'));
  ok('an agreement with no decision is left alone', applyEndedAgreements(state({ contract: { renewal: null } }), { now: after }).contracts[0].status === 'active');

  /* Retention — Configuration › Assets › "Keep the record of an ended agreement". */
  const late = new Date('2030-01-01T09:00:00Z');
  const forever = applyEndedAgreements(s1, { now: late });
  ok('by default the record is kept forever', forever === s1 && forever.contracts[0].endRecord === rec);
  ok('...the setting read from the state when no argument is given',
    applyEndedAgreements({ ...s1, settings: { [RETENTION_KEY]: null } }, { now: late }).contracts[0].endRecord === rec);
  const kept2 = applyEndedAgreements({ ...s1, settings: { [RETENTION_KEY]: 5 } }, { now: late });
  ok('a record younger than the setting is kept', kept2.contracts[0].endRecord === rec);
  const gone = applyEndedAgreements({ ...s1, settings: { [RETENTION_KEY]: 2 } }, { now: late });
  ok('a record older than the setting is removed, and the day it went is kept',
    gone.contracts[0].endRecord === null && gone.contracts[0].endRecordRemovedOn === '2030-01-01' && gone.contracts[0].status === 'ended', gone.contracts[0]);
  ok('...and running it again changes nothing', applyEndedAgreements(gone, { now: late }) === gone);
  ok('the retention argument wins over the stored setting',
    applyEndedAgreements({ ...s1, settings: { [RETENTION_KEY]: 2 } }, { now: late, keepYears: null }).contracts[0].endRecord === rec);

  /* The support group (R2 A) — a unit inherits its model's unless it names its own. */
  const models = [{ id: 'm-1', supportQueueId: 'q-it' }, { id: 'm-2', supportQueueId: null }];
  ok('a unit uses its model’s group', supportGroupOf(unit('x'), models).id === 'q-it' && supportGroupOf(unit('x'), models).from === 'model');
  ok('a unit’s own group wins', supportGroupOf(unit('x', { supportQueueId: 'q-eng' }), models).from === 'unit');
  ok('a license has only its own', supportGroupOf(lic('y'), models).id === null && supportGroupOf(lic('y', { supportQueueId: 'q-proc' }), models).from === 'license');
  const mixed = { ...s0, assets: [lic('l-1', { supportQueueId: 'q-proc' }), unit('u-a'), unit('u-b', { supportQueueId: 'q-proc' })] };
  ok('the groups an agreement’s cover names: licenses first, each once',
    supportGroupsFor(mixed.contracts[0], mixed.assets, models).join() === 'q-proc,q-it');
  ok('none named, none offered', supportGroupsFor(s0.contracts[0], [lic('l-1')], models).length === 0);

  /* The exit form and the ticket draft (R3 A) — nothing is created here. */
  const form = { fields: [
    { id: 'exit-data', type: 'select', label: 'Does data need to be extracted?', required: true, options: ['Yes', 'No', 'Not sure'] },
    { id: 'exit-what', type: 'textarea', label: 'What data?', showIf: { fieldId: 'exit-data', op: 'is_not', value: 'No' } },
  ] };
  ok('the first question is required', missingExitAnswers(form, {}).length === 1 && missingExitAnswers(form, { 'exit-data': 'No' }).length === 0);
  ok('Yes and Not sure open a ticket; No does not',
    needsExtraction(form, { 'exit-data': 'Yes' }) && needsExtraction(form, { 'exit-data': 'Not sure' }) && !needsExtraction(form, { 'exit-data': 'No' }));
  const draft = exitTicketDraft({
    contract: s0.contracts[0], form, answers: { 'exit-data': 'Yes', 'exit-what': 'Opportunity history' },
    plan, groups: ['q-proc', 'q-it'], licenses: [lic('l-1')], taskId: 't-1',
  });
  ok('the draft names the first group and offers them all', draft.queueId === 'q-proc' && draft.queueIds.join() === 'q-proc,q-it' && draft.requireQueue);
  ok('the draft links the license, the agreement and the owner’s task',
    draft.links.map(l => `${l.type}:${l.id}`).join() === 'asset:l-1,contract:c-end,task:t-1', draft.links);
  ok('the description is written from the answers',
    draft.title === 'Extract our data from Salesforce' && draft.description.includes('What data? Opportunity history')
      && draft.description.includes('On Oct 31, 2026: 18 seats released'), draft);
  const none = exitTicketDraft({ contract: s0.contracts[0], form, answers: { 'exit-data': 'Not sure' }, plan, groups: [], licenses: [], taskId: null });
  ok('with no group named, it starts with none and still requires one', none.queueId === null && none.requireQueue && none.title.startsWith('Check whether'));
}

/* ================================================================== *
 * renewals — the renewal day: a Renew decision takes effect (W17.11)
 * ================================================================== */
{
  const lic = (id, extra = {}) => ({
    id, kind: 'software', product: `Product ${id}`, seatsOwned: 60, status: 'deployed', contractId: 'c-r',
    renewalDate: '2026-10-31',
    allocations: [{ id: 'a1', type: 'location', locationId: 'loc-1', seats: 18 }], ...extra,
  });
  const base = (renewal, extra = {}) => ({
    contracts: [{
      id: 'c-r', name: 'Sales Cloud', vendor: 'Salesforce', startDate: '2023-11-01', endDate: '2026-10-31',
      status: 'active', licenseIds: ['l-r'], assetIds: ['u-r'], renewal, ...extra,
    }],
    assets: [lic('l-r'), { id: 'u-r', kind: 'hardware', assetTag: 'U-R', contractId: 'c-r' }],
    settings: {},
  });
  const before = new Date('2026-10-31T09:00:00Z');
  const after = new Date('2026-11-01T09:00:00Z');
  const changes = { decision: 'renew_changes', at: '2026-08-16', byId: 'u-owner', taskId: 't-1',
    terms: { endDate: '2027-10-31', from: '2026-11-01', seats: { 'l-r': 20 } } };

  const s0 = base(changes);
  ok('before the renewal day nothing changes', applyRenewedAgreements(s0, { now: before }) === s0 && !isRenewalDue(s0.contracts[0], before));
  ok('before the day, the card can say what will happen',
    renewalWords(renewalPlan(s0.contracts[0], s0.assets)) === 'renews to Oct 31, 2027, 20 seats', renewalWords(renewalPlan(s0.contracts[0], s0.assets)));

  const s1 = applyRenewedAgreements(s0, { now: after });
  const c1 = s1.contracts[0];
  const l1 = s1.assets.find(a => a.id === 'l-r');
  ok('with changes: the term moves to the recorded end date', c1.startDate === '2026-11-01' && c1.endDate === '2027-10-31', c1);
  ok('...each seated license takes its new count', l1.seatsOwned === 20);
  ok('...and its renewal date follows the agreement', l1.renewalDate === '2027-10-31');
  ok('nobody is released when the new count is below the seats held', l1.allocations.length === 1 && l1.allocations[0].seats === 18);
  ok('the unit is untouched', s1.assets.find(a => a.id === 'u-r') === s0.assets.find(a => a.id === 'u-r'));
  ok('the decision is used up and the agreement stays in force', c1.renewal === null && c1.status === 'active');
  const line = (c1.renewalLog || [])[0];
  ok('one log line: who decided, old terms, new terms, when applied',
    c1.renewalLog.length === 1 && line.byId === 'u-owner' && line.at === '2026-08-16' && line.decision === 'renew_changes'
      && line.old.endDate === '2026-10-31' && line.new.endDate === '2027-10-31' && line.appliedOn === '2026-11-01'
      && line.seats[0].from === 60 && line.seats[0].to === 20 && line.seats[0].held === 18, line);
  ok('the license finds the line', renewalLinesFor('l-r', s1.contracts).length === 1);
  ok('running it twice changes nothing', applyRenewedAgreements(s1, { now: new Date('2027-03-01T09:00:00Z') }) === s1);
  ok('...nor does the whole start-up pass', applyRenewalDay(s1, { now: new Date('2027-03-01T09:00:00Z') }) === s1);

  const asIs = applyRenewedAgreements(base({ decision: 'renew', at: '2026-08-16', byId: 'u-owner' }), { now: after });
  ok('as it is: the same term again (three years)', asIs.contracts[0].endDate === '2029-10-31' && asIs.contracts[0].startDate === '2026-11-01', asIs.contracts[0]);
  ok('...and the seat count stays', asIs.assets.find(a => a.id === 'l-r').seatsOwned === 60);
  ok('an ending decision is not renewed', applyRenewedAgreements(base({ decision: 'end' }), { now: after }).contracts[0].endDate === '2026-10-31');
  ok('no decision, no renewal', applyRenewedAgreements(base(null), { now: after }).contracts[0].endDate === '2026-10-31');
  const both = applyRenewalDay(base(changes), { now: after });
  ok('the start-up pass renews rather than ends a renewing agreement', both.contracts[0].status === 'active' && both.contracts[0].endDate === '2027-10-31');
}

/* ================================================================== *
 * automation runs — a run that skipped someone does not read "Success" (W17.16)
 * ================================================================== */

{
  const okStep = { nodeId: 'n1', status: 'success' };
  const skipStep = { nodeId: 'n2', status: 'success', notAssigned: [{ personId: 'u-x', name: 'Devon Okafor', status: 'deprovisioned' }] };
  const errStep = { nodeId: 'n3', status: 'error' };
  const heldStep = { nodeId: 'n4', status: 'waiting' };
  ok('no skips → Success', runStatusOf({ steps: [okStep, okStep] }) === 'success');
  ok('a skip → Completed with skips', runStatusOf({ steps: [okStep, skipStep] }) === 'skipped_some');
  ok('a skip and an error → Error', runStatusOf({ steps: [skipStep, errStep] }) === 'error');
  ok('a skip and a held step → Waiting', runStatusOf({ steps: [skipStep, heldStep] }) === 'waiting');
  ok('a playing run → Running, skip or not', runStatusOf({ playing: true, steps: [skipStep] }) === 'running');
  ok('a stored run with a skip reads the same, whatever it was saved as',
    runStatusOf({ status: 'success', steps: [okStep, skipStep] }) === 'skipped_some');
  ok('a stored error stays Error', runStatusOf({ status: 'error', steps: [okStep] }) === 'error');
  ok('a stored run with no steps keeps its status', runStatusOf({ status: 'waiting' }) === 'waiting' && runStatusOf({}) === 'success');
  ok('an empty notAssigned is not a skip', !skippedSomeone({ notAssigned: [] }) && skippedSomeone(skipStep));
  ok('the token says "Completed with skips", amber, a finished state',
    STATUS.skipped_some?.label === 'Completed with skips' && STATUS.skipped_some.hue === 'amber' && STATUS.skipped_some.group === 'done',
    STATUS.skipped_some);
}

/* ================================================================== *
 * A portal's uploaded picture and logo (W17.10.10). The browser half —
 * decoding and drawing on a canvas — cannot run here; these are the decisions
 * it makes, which are pure: which files, what size, and whether it fits.
 * ================================================================== */
{
  const IMG = await import('../src/lib/imageUpload.js');
  const { picture, logo } = IMG.IMAGE_KINDS;
  ok('a picture wider than 1920 px is scaled to 1920 wide, aspect kept',
    JSON.stringify(IMG.fitWithin(4000, 3000, picture.maxWidth, picture.maxHeight)) === JSON.stringify({ width: 1920, height: 1440 }));
  ok('a picture already narrower than 1920 px is never scaled up',
    JSON.stringify(IMG.fitWithin(800, 600, picture.maxWidth, picture.maxHeight)) === JSON.stringify({ width: 800, height: 600 }));
  ok('a logo fits inside 256 × 256 whichever side is longer',
    JSON.stringify(IMG.fitWithin(1000, 400, logo.maxWidth, logo.maxHeight)) === JSON.stringify({ width: 256, height: 102 })
    && JSON.stringify(IMG.fitWithin(300, 900, logo.maxWidth, logo.maxHeight)) === JSON.stringify({ width: 85, height: 256 }));
  ok('a zero-size image yields zero, not NaN', JSON.stringify(IMG.fitWithin(0, 10, 100)) === JSON.stringify({ width: 0, height: 0 }));
  ok('a picture is JPEG at 0.8, a logo PNG (so transparency survives)',
    picture.type === 'image/jpeg' && picture.quality === 0.8 && logo.type === 'image/png');
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(400 * 1024);
  const fits = 'data:image/jpeg;base64,' + 'A'.repeat(300 * 1024);
  ok('a picture over ~400 KB after encoding is refused with a sentence that says the limit',
    /400 KB/.test(IMG.sizeProblem(big, 'picture') || '') && IMG.sizeProblem(fits, 'picture') === null);
  ok('a logo over ~60 KB is refused; a small one is kept',
    /60 KB/.test(IMG.sizeProblem('data:image/png;base64,' + 'A'.repeat(61 * 1024), 'logo') || '')
    && IMG.sizeProblem('data:image/png;base64,' + 'A'.repeat(10 * 1024), 'logo') === null);
  ok('PNG, JPEG and WebP are accepted; a GIF or a PDF is refused in words',
    ['image/png', 'image/jpeg', 'image/webp'].every(type => IMG.typeProblem({ type }) === null)
    && /PNG, JPEG or WebP/.test(IMG.typeProblem({ type: 'image/gif' }) || '')
    && /PNG, JPEG or WebP/.test(IMG.typeProblem({ type: 'application/pdf' }) || '')
    && IMG.typeProblem(null) === 'No file was chosen.');
}

/* ================================================================== *
 * deletes (W17.10.12.0) — a delete leaves no id behind, and every page
 * and card still renders. The table lives in test/deletes.js; it runs
 * here so CI, which runs this file, runs it too.
 * ================================================================== */

{
  const { deleteTable } = await import('./deletes.js');
  const { planDelete } = await import('../src/lib/deleteRecord.js');
  const { rows } = await deleteTable(planDelete);
  for (const r of rows) {
    ok(`delete ${r.label} (${r.id}) leaves no reference behind`, r.left.length === 0, r.left.slice(0, 4));
    ok(`delete ${r.label} (${r.id}): every page and card still renders`, r.readers.length === 0, r.readers.slice(0, 4));
  }
  ok('the delete table covers at least 24 cases', rows.length >= 24, rows.length);
  const { bareRecordsRender } = await import('./deletes.js');
  const bare = await bareRecordsRender();
  ok('records as the "New …" cards write them, and the five draft cards, render on every Assets page and card', bare.length === 0, bare.slice(0, 4));
}

/* ================================================================== *
 * time entries (W17.10.12.2) — every total that counted an entry is
 * right after it is edited and after it is deleted: the ticket's Time
 * line, the Time desk's company row, and the agreement's hours drawn
 * this month. The edit is the card's own write (applyTimeEdit); the
 * delete is the helper's (planDelete). Runs after the delete table,
 * which gives the views the browser globals they import under.
 * ================================================================== */

{
  const { buildSeed } = await import('../src/store/seed/index.js');
  const { planDelete } = await import('../src/lib/deleteRecord.js');
  const { NOW } = await import('../src/store/store.js');
  const W = await import('../src/views/Workspace.jsx');
  const seed = buildSeed();
  const TICKET = 'tkt-4809';
  const ticket = seed.tickets.find(t => t.id === TICKET);
  const [first, second] = W.entriesFor(seed, TICKET);
  const line = (s) => W.timeTotals(W.entriesFor(s, TICKET));
  const desk = (s) => W.timeTotals(W.companyEntries(s, ticket.orgId).entries);
  const drawn = (s) => W.coverageFor(s, ticket.orgId, NOW).used;
  const before = { line: line(seed), desk: desk(seed), drawn: drawn(seed) };
  ok('time: the seed ticket has two chargeable entries this month (the fixture this block assumes)',
    !!first && !!second && first.billable && second.billable && before.line.logged === first.minutes + second.minutes
    && first.at.slice(0, 7) === NOW.toISOString().slice(0, 7), JSON.stringify(before.line));

  /* Edit: 90m chargeable → 60m not chargeable. */
  const edited = W.applyTimeEdit(seed, first.id, { minutes: 60, note: 'Rebuilt the export (shorter)', billable: false, reason: '' },
    { at: '2026-08-16T09:30:00', byId: 'usr-test', actId: 'act-test', who: 'Test', changes: ['1h 30m → 1h', 'now not chargeable'] });
  const e1 = edited.timeEntries.find(e => e.id === first.id);
  ok('time edit: the entry carries the new duration, note and flag', e1.minutes === 60 && e1.note === 'Rebuilt the export (shorter)' && e1.billable === false);
  ok('time edit: one activity line names what changed', edited.activity.length === seed.activity.length + 1
    && /changed a time entry: 1h 30m → 1h · now not chargeable/.test(edited.activity.at(-1).detail));
  const afterEdit = { line: line(edited), desk: desk(edited), drawn: drawn(edited) };
  ok('time edit: the ticket\'s Time line', afterEdit.line.logged === before.line.logged - first.minutes + 60
    && afterEdit.line.chargeable === before.line.chargeable - first.minutes && afterEdit.line.count === 2, JSON.stringify(afterEdit.line));
  ok('time edit: the Time desk\'s company row', afterEdit.desk.logged === before.desk.logged - first.minutes + 60
    && afterEdit.desk.chargeable === before.desk.chargeable - first.minutes, JSON.stringify(afterEdit.desk));
  ok('time edit: the agreement\'s hours drawn this month', afterEdit.drawn === before.drawn - first.minutes, `${before.drawn} → ${afterEdit.drawn}`);

  /* Delete the other one. */
  const gone = planDelete(edited, 'timeentry', second.id);
  ok('time delete: the helper removes only that entry', !gone.summary.refused && !gone.state.timeEntries.some(e => e.id === second.id)
    && gone.state.timeEntries.length === edited.timeEntries.length - 1);
  const afterDelete = { line: line(gone.state), desk: desk(gone.state), drawn: drawn(gone.state) };
  ok('time delete: the ticket\'s Time line', afterDelete.line.count === 1 && afterDelete.line.logged === 60 && afterDelete.line.chargeable === 0, JSON.stringify(afterDelete.line));
  ok('time delete: the Time desk\'s company row', afterDelete.desk.logged === afterEdit.desk.logged - second.minutes
    && afterDelete.desk.chargeable === afterEdit.desk.chargeable - second.minutes, JSON.stringify(afterDelete.desk));
  ok('time delete: the agreement\'s hours drawn this month', afterDelete.drawn === afterEdit.drawn - second.minutes, `${afterEdit.drawn} → ${afterDelete.drawn}`);
}

/* ================================================================== *
 * a person's role (W17.10.12.2, W17.10.15) — changed only by an
 * Administrator on the person card and written to the sync log; a
 * directory never sets one: a sync leaves every role alone whatever
 * groups it carries, and everybody it creates is a Requester.
 * src/lib/identity.js.
 * ================================================================== */

{
  const { buildSeed } = await import('../src/store/seed/index.js');
  const ID = await import('../src/lib/identity.js');
  const seed = buildSeed();
  const synced = seed.directory.find(p => p.idpId && p.externalId && p.role === 'agent' && p.status !== 'deprovisioned');
  const other = seed.directory.find(p => p.idpId && p.externalId && p.id !== synced?.id && (p.role || 'employee') === 'agent' && p.status !== 'deprovisioned');
  const manual = seed.directory.find(p => !p.idpId && (p.role || 'employee') === 'employee');
  ok('role: the seed has two synced agents and one requester kept by hand (the fixture this block assumes)', !!synced && !!other && !!manual);
  const opts = (n) => ({ now: `2026-08-16T10:0${n}:00`, byId: 'usr-admin', runId: `syn-test-${n}` });

  ok('role: the mapping helpers are gone (W17.10.15)',
    ['roleOrigin', 'mappingRoleIn', 'roleForGroups', 'mappedRoleGuess'].every(k => !(k in ID)), Object.keys(ID).filter(k => /role/i.test(k)).join(', '));

  const s1 = ID.setRoleIn(seed, synced.id, 'manager', opts(1));
  const p1 = s1.directory.find(p => p.id === synced.id);
  ok('role change: the role changes, with who and when, and no source or mapping is stored',
    p1.role === 'manager' && p1.roleSetById === 'usr-admin' && p1.roleSetAt === opts(1).now
    && !('roleSource' in p1) && !('roleMapped' in p1) && !('roleGroup' in p1),
    JSON.stringify(p1));
  ok('role change: every copy of the person agrees', (s1.agents.find(p => p.id === synced.id) || {}).role === 'manager');
  const run1 = s1.syncRuns.at(-1);
  ok('role change: one line in the sync log, worded without "by hand" or "mapping"',
    s1.syncRuns.length === seed.syncRuns.length + 1 && run1.trigger === 'role' && run1.byId === 'usr-admin' && run1.entries[0].personId === synced.id
    && run1.entries[0].detail === 'Role: Specialist → Manager', JSON.stringify(run1));
  ok('role change: choosing the role it already has changes nothing', ID.setRoleIn(s1, synced.id, 'manager', opts(2)) === s1);

  /* W17.10.15 — THE ATTACK PHIL NAMED: somebody with rights in the directory puts
   * themselves (and a new account) in an administrators group. A sync takes the
   * other fields and leaves every role exactly where it was. */
  const ADMIN_GROUPS = ['relayhq-admins', 'administrators', 'Domain Admins'];
  const upd = (p, n) => ({ id: `idc-test-${n}`, providerId: p.idpId, kind: 'update', externalId: p.externalId, personId: p.id,
    changedAt: '2026-08-16T10:30:00', state: 'waiting', attributes: { title: `Title ${n}` }, groups: ADMIN_GROUPS });
  const joiner = { id: 'idc-test-new', providerId: synced.idpId, kind: 'create', externalId: 'nwd-99999', personId: 'usr-test-new',
    changedAt: '2026-08-16T10:30:00', state: 'waiting', groups: ADMIN_GROUPS,
    attributes: { userName: 'mallory@northwind.example', displayName: 'Mallory Test', title: 'Analyst', active: true } };
  const withChanges = { ...s1, identityChanges: [...(s1.identityChanges || []).map(c => ({ ...c, state: c.state === 'waiting' ? 'applied' : c.state })), upd(synced, 1), upd(other, 2), joiner] };
  const plan = ID.planSync(withChanges, synced.idpId);
  const { state: s2, run } = ID.applySync(withChanges, synced.idpId, { now: '2026-08-16T10:31:00', byId: 'usr-admin', runId: 'syn-test-sync' });
  const p2 = s2.directory.find(p => p.id === synced.id);
  const o2 = s2.directory.find(p => p.id === other.id);
  const n2 = s2.directory.find(p => p.id === 'usr-test-new');
  ok('a sync carrying an administrators group leaves a role an Administrator set alone, and takes the rest',
    p2.role === 'manager' && p2.title === 'Title 1', JSON.stringify({ role: p2.role, title: p2.title }));
  ok('…and leaves a role nobody changed here alone too', o2.role === 'agent' && o2.title === 'Title 2', JSON.stringify({ role: o2.role, title: o2.title }));
  ok('a person a sync creates from an administrators group is a Requester, and is not offered work',
    !!n2 && (n2.role || 'employee') === 'employee' && !s2.agents.some(p => p.id === n2.id) && !('roleGroup' in n2), JSON.stringify(n2));
  const said = JSON.stringify({ plan: plan.map(s => ({ changes: s.changes, ignored: s.ignored, role: s.role })), run });
  ok('the preview and the log say nothing about roles', !/role|Administrator|relayhq-admins/i.test(said), said.slice(0, 400));

  const s4 = ID.setRoleIn(seed, manual.id, 'agent', opts(4));
  ok('a person nobody syncs: the role changes and they can now be assigned work',
    s4.directory.find(p => p.id === manual.id).role === 'agent' && s4.agents.some(p => p.id === manual.id));
  const s5 = ID.setRoleIn(s4, manual.id, 'employee', opts(5));
  ok('…and a requester again is no longer offered work', !s5.agents.some(p => p.id === manual.id));

  /* Who may change it: an administrator gets the dropdown; anyone else reads plain text.
   * A server render of the person card (no effects, no clicks) over each signed-in person. */
  const React = (await import('react')).default;
  const { renderToString } = await import('react-dom/server');
  const { ThemeProvider } = await import('../src/ds/ThemeContext.jsx');
  const store = await import('../src/store/store.js');
  const { PersonCard } = await import('../src/views/Users.jsx');
  const cardAs = (me) => {
    store.initStore({ ...seed, currentUser: { ...seed.currentUser, id: me.id, name: me.name, role: me.role } });
    return renderToString(React.createElement(ThemeProvider, null, React.createElement(PersonCard, { id: synced.id, onClose: () => {} })));
  };
  const admin = seed.directory.find(p => p.role === 'admin');
  const asAdmin = cardAs(admin);
  const asAgent = cardAs(other);
  ok('role: an administrator sees the role as a dropdown, and no group it came from',
    /aria-label="Role: Specialist — change"/.test(asAdmin) && !asAdmin.includes('From service-desk'));
  ok('role: an approval step that asks for a role names it as Users does, never by its stored value',
    describeApprover({ kind: 'role', role: 'agent' }) === 'Anyone with role “Specialist”', describeApprover({ kind: 'role', role: 'agent' }));
  ok('role: a specialist sees the role as plain text, not a disabled control',
    !/aria-label="Role: /.test(asAgent) && !asAgent.includes('From service-desk') && asAgent.includes('>Specialist<'));
  store.initStore(seed);
}

/* ================================================================== *
 * lists of choices (W17.10.12.3) — rename rewrites every record that
 * carries the word and every rule that tests for it, in one write; a
 * name already on the list is refused; a word a directory supplies is
 * refused; the pickers offer the added words. src/lib/choiceLists.js.
 * ================================================================== */

{
  const { buildSeed } = await import('../src/store/seed/index.js');
  const L = await import('../src/lib/choiceLists.js');
  const seed = buildSeed();

  const was = seed.tickets.filter(t => (t.labels || []).includes('vip')).map(t => t.id);
  const r = L.renameEntryIn(seed, 'ticketlabel', 'vip', 'vip-customer');
  ok('lists: renaming a label rewrites every ticket that carries it', !r.refused
    && was.every(id => r.state.tickets.find(t => t.id === id).labels.includes('vip-customer'))
    && !r.state.tickets.some(t => (t.labels || []).includes('vip')), JSON.stringify(r.refused));
  ok('lists: …and says how many', r.carried === `${was.length} tickets`, r.carried);
  const vipRule = r.state.rules.find(x => x.name === 'Escalate VIP customers on arrival');
  ok('lists: …and the rule that adds it adds the new name', JSON.stringify(vipRule).includes('"vip-customer"') && !JSON.stringify(vipRule).includes('"vip"'));
  ok('lists: …and the old name is no longer on the list', !L.listNames(r.state, 'ticketlabel').includes('vip') && L.listNames(r.state, 'ticketlabel').includes('vip-customer'));
  ok('lists: a rename to a name already on the list is refused in words',
    /already on the list/.test(L.renameEntryIn(seed, 'ticketlabel', 'vip', 'Billing').refused || ''));
  ok('lists: a department the directory supplies is not renamed, and the directory is named',
    /Northwind directory supplies this department/.test(L.renameEntryIn(seed, 'department', 'Support', 'Customer care').refused || ''));

  const added = L.addEntryIn(seed, 'department', 'Legal');
  ok('lists: a department added here is on the list though nobody carries it', L.listNames(added.state, 'department').includes('Legal'));
  ok('lists: adding a name already on the list is refused', /already on the list/.test(L.addEntryIn(seed, 'tasktag', 'Security').refused || ''));
  const manual = seed.directory.find(p => !p.idpId);
  const given = { ...added.state, directory: added.state.directory.map(p => (p.id === manual.id ? { ...p, department: 'Legal' } : p)) };
  const ren = L.renameEntryIn(given, 'department', 'Legal', 'Legal and Compliance');
  ok('lists: a department entered here renames on the person and in the added list',
    !ren.refused && ren.state.directory.find(p => p.id === manual.id).department === 'Legal and Compliance'
    && ren.state.settings.lists.department.includes('Legal and Compliance'), JSON.stringify(ren.refused));

  const jf = L.renameEntryIn(seed, 'jobfunction', 'marketing', 'Brand and demand');
  ok('lists: a job function renames once, by label; the people who carry it keep its id',
    jf.state.jobFunctions.find(j => j.id === 'marketing').label === 'Brand and demand'
    && jf.state.directory.filter(p => p.jobFunction === 'marketing').length === seed.directory.filter(p => p.jobFunction === 'marketing').length);

  /* The pickers: the ticket card offers a label added on Configuration. A server render of
   * the label menu needs a click, so the offered list is read the way the card builds it. */
  const withLabel = L.addEntryIn(seed, 'ticketlabel', 'needs-triage').state;
  ok('lists: a label added on Configuration is in the stored added list the ticket and task cards read',
    (withLabel.settings.lists.ticketlabel || []).includes('needs-triage'));
}

/* ================================================================== *
 * removing an identity provider (W17.10.12.3) — its people stay, entered
 * here, roles as they were, locks lifted; the person card and the Users
 * list and Identity sync still render. src/lib/deleteRecord.js ('idp').
 * ================================================================== */

{
  const { buildSeed } = await import('../src/store/seed/index.js');
  const { planDelete } = await import('../src/lib/deleteRecord.js');
  const ID = await import('../src/lib/identity.js');
  const seed = buildSeed();
  const idp = seed.identityProviders[0];
  const synced = seed.directory.filter(p => p.idpId === idp.id);
  const { state: next, summary } = planDelete(seed, 'idp', idp.id);
  ok('idp: the provider is gone', !next.identityProviders.some(p => p.id === idp.id) && !summary.refused);
  ok('idp: everyone it synced is kept, as a person entered here',
    synced.every(p => { const n = next.directory.find(x => x.id === p.id); return n && n.source === 'manual' && n.idpId == null; }), `${synced.length} synced`);
  ok('idp: their roles are as they were', synced.every(p => next.directory.find(x => x.id === p.id).role === p.role));
  const one = next.directory.find(x => x.id === synced[0].id);
  ok('idp: the directory no longer locks their fields', ID.managerOfField(next, one, 'department') === null && ID.managerOfField(next, one, 'name') === null);
  ok('idp: the sync log keeps its lines', next.syncRuns.length === seed.syncRuns.length);

  const React = (await import('react')).default;
  const { renderToString } = await import('react-dom/server');
  const { ThemeProvider } = await import('../src/ds/ThemeContext.jsx');
  const store = await import('../src/store/store.js');
  const U = await import('../src/views/Users.jsx');
  store.initStore(next);
  const render = (el) => { try { return renderToString(React.createElement(ThemeProvider, null, el)); } catch (e) { return `THREW ${e.message}`; } };
  const card = render(React.createElement(U.PersonCard, { id: one.id, onClose: () => {} }));
  ok('idp: the person card renders afterwards, with no directory lock', card.length > 2000 && !card.startsWith('THREW') && !card.includes(`Managed by ${idp.name}`), card.slice(0, 120));
  ok('idp: the card says nothing about the removed directory giving the role (W17.10.15)', !card.includes(`Kept from ${idp.name}`));
  for (const sub of ['internal', 'sync']) {
    const page = render(React.createElement(U.default, { route: { section: 'users', sub, id: null, segments: ['users', sub], params: {}, href: '' } }));
    ok(`idp: Users › ${sub} renders afterwards`, page.length > 2000 && !page.startsWith('THREW'), page.slice(0, 120));
  }
  store.initStore(seed);
}

/* ==================================================================
 * W17.10.16 (K2) — a contact moves to another company. One write: the
 * contact's orgId and an activity line naming from and to. Their past tickets,
 * enrollments and approvals keep the company they were raised under. A company
 * then empty deletes; the refusal counts enrollments and says the truth about
 * what cannot move. src/lib/identity.js `moveContactIn`, src/lib/deleteRecord.js.
 * ================================================================== */

{
  const { buildSeed } = await import('../src/store/seed/index.js');
  const ID = await import('../src/lib/identity.js');
  const DR = await import('../src/lib/deleteRecord.js');
  const seed = buildSeed();
  const self = seed.settings.selfOrgId;
  const contact = seed.contacts.find(c => c.orgId !== self && seed.tickets.some(t => t.requesterId === c.id || t.contactId === c.id));
  const to = seed.organizations.find(o => o.id !== self && o.id !== contact?.orgId);
  ok('move: the seed has a contact who raised a ticket, and another company (the fixture)', !!contact && !!to);
  const fromOrg = seed.organizations.find(o => o.id === contact.orgId);
  const opts = { now: '2026-08-16T10:00:00', byId: 'usr-admin', actId: 'act-move-test' };
  const next = ID.moveContactIn(seed, contact.id, to.id, opts);
  const moved = next.contacts.find(c => c.id === contact.id);
  ok('move: the contact\'s company changes, with who and when', moved.orgId === to.id && moved.editedById === 'usr-admin' && moved.editedAt === opts.now, JSON.stringify(moved));
  const line = next.activity.at(-1);
  ok('move: one activity line, naming from and to and where past requests stay',
    next.activity.length === seed.activity.length + 1 && line.id === 'act-move-test' && line.verb === 'moved' && line.targetId === contact.id
    && line.detail === `Moved from ${fromOrg.name} to ${to.name}. Past requests stay with ${fromOrg.name}.`, JSON.stringify(line));
  const theirs = (s, coll, field) => (s[coll] || []).filter(r => r[field] === contact.id).map(r => `${r.id}:${r.orgId}`).join(',');
  ok('move: their tickets keep pointing at them and keep the company they were raised under',
    theirs(next, 'tickets', 'contactId') === theirs(seed, 'tickets', 'contactId') && theirs(seed, 'tickets', 'contactId').length > 0);
  ok('move: their enrollments keep the company they were raised under', theirs(next, 'enrollments', 'learnerId') === theirs(seed, 'enrollments', 'learnerId'));
  ok('move: approvals are untouched', next.approvals === seed.approvals);
  ok('move: nothing else in the store changed',
    Object.keys(seed).filter(k => !['contacts', 'activity'].includes(k) && next[k] !== seed[k]).length === 0,
    Object.keys(seed).filter(k => !['contacts', 'activity'].includes(k) && next[k] !== seed[k]).join(', '));
  ok('move: to the company they are already at changes nothing', ID.moveContactIn(seed, contact.id, contact.orgId, opts) === seed);
  ok('move: to the operator is refused (no change)', ID.moveContactIn(seed, contact.id, self, opts) === seed);
  ok('move: to an unknown company changes nothing', ID.moveContactIn(seed, contact.id, 'org-nope', opts) === seed);

  /* The refusal, before and after: tickets stay, so a seeded company is kept, and says so. */
  const why = DR.refusal(next, 'company', fromOrg.id);
  ok('move: the old company is still refused, because its tickets stay with it',
    !!why && why.includes('stay with the company they were raised under, so it is kept') && !why.includes('Move or delete'), why);

  /* A company whose contacts all moved and that has nothing else deletes. */
  const bare = { id: 'org-k2', name: 'K2 Co', abbr: 'K2', parentId: self, plan: 'Starter', seats: 5, csm: null, domain: 'k2.example', grants: null };
  const withOne = { ...seed, organizations: [...seed.organizations, bare], contacts: [...seed.contacts, { id: 'con-k2', name: 'Kay Two', orgId: 'org-k2', title: 'Buyer' }] };
  const before = DR.refusal(withOne, 'company', 'org-k2');
  ok('move: a company with one contact is refused, and the sentence says to move or delete it', before === '1 contact belongs to it. Move or delete it first.', before);
  const emptied = ID.moveContactIn(withOne, 'con-k2', to.id, opts);
  ok('move: once its contact has moved, the company deletes', DR.refusal(emptied, 'company', 'org-k2') === null);
  const gone = DR.planDelete(emptied, 'company', 'org-k2');
  ok('move: …and the delete removes it and keeps the contact', !gone.state.organizations.some(o => o.id === 'org-k2') && gone.state.contacts.some(c => c.id === 'con-k2' && c.orgId === to.id));

  /* The audit's hole: enrollments were not counted. */
  const enrolledOnly = { ...seed, organizations: [...seed.organizations, bare], enrollments: [...seed.enrollments, { ...seed.enrollments[0], id: 'enr-k2', orgId: 'org-k2' }] };
  const eWhy = DR.refusal(enrolledOnly, 'company', 'org-k2');
  ok('companyHolds: a company with an enrollment and no contacts is refused, naming the enrollment',
    eWhy === '1 enrollment belongs to it. Enrollments stay with the company they were raised under, so it is kept.', eWhy);
}

/* ================================================================== *
 * Saved demo data from before the W21.1 merge (D40). A browser that saved
 * at schema 7 holds picsum.photos slide addresses and the role-mapping
 * fields W17.10.15 removed; loadPersisted must refuse that blob so
 * main.jsx falls back to the new seed. A blob at the current version loads.
 * ================================================================== */
{
  const { loadPersisted, SCHEMA_VERSION } = await import('../src/store/store.js');
  const { readFileSync } = await import('node:fs');
  const { buildSeed } = await import('../src/store/seed/index.js');
  const seed = JSON.parse(JSON.stringify(buildSeed()));
  const held = {};
  const prior = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: k => (k in held ? held[k] : null),
    setItem: (k, v) => { held[k] = String(v); },
    removeItem: k => { delete held[k]; },
  };
  try {
    const old = { people: [{ id: 'p1', roleSource: 'mapped', roleMapped: 'agent' }],
      knowledge: [{ id: 'k1', slides: [{ image: 'https://picsum.photos/seed/x/800/450' }] }] };
    held['relayhq.demo.v1'] = JSON.stringify({ v: 7, state: old });
    ok('schema: the version moved past 7 at the W21.1 merge', SCHEMA_VERSION >= 8, SCHEMA_VERSION);
    ok('schema: a blob saved at v7 (picsum slides, mapped roles) is refused, so the new seed loads',
      loadPersisted() === null);
    held['relayhq.demo.v1'] = JSON.stringify({ v: SCHEMA_VERSION, state: { marker: 1 } });
    const now = loadPersisted();
    ok('schema: a blob saved at the current version still loads', now && now.marker === 1, now);

    /* W21.7: v9 only ADDED hardwareImports, so a v8 blob is migrated, not dropped. */
    ok('schema: the version moved past 8 for the hardware import (W21.7)', SCHEMA_VERSION >= 9, SCHEMA_VERSION);
    held['relayhq.demo.v1'] = JSON.stringify({ v: 8, state: { marker: 8, assets: [{ id: 'ast-kept' }] } });
    const v8 = loadPersisted();
    ok('schema: a blob saved at v8 still loads, keeping its edits', v8 && v8.marker === 8 && v8.assets?.[0]?.id === 'ast-kept', v8);
    ok('schema: …and gains an empty hardwareImports collection', Array.isArray(v8?.hardwareImports) && v8.hardwareImports.length === 0, v8?.hardwareImports);

    /* W23.1: v10 only changed WORDS (staff are Specialists), so a v9 blob is migrated. The fixture is
     * every old text, where it sat and what it became; each is put back into a copy of the seed. */
    ok('schema: the version moved past 9 when staff became Specialists (W23.1)', SCHEMA_VERSION >= 10, SCHEMA_VERSION);
    const words = JSON.parse(readFileSync(new URL('./fixtures/staff-words-v9.json', import.meta.url), 'utf8'));
    /* Every [holder, key] an address reaches. */
    const spots = (root, at) => at.split('/').reduce((list, step) => list.flatMap(([o, k]) => {
      const v = o[k];
      if (!v || typeof v !== 'object') return [];
      if (!Array.isArray(v)) return step in v ? [[v, step]] : [];
      return v.map((x, i) => [v, i]).filter(([, i]) => step === '*' || v[i]?.id === step);
    }), [[{ root }, 'root']]);
    const load9 = (state) => { held['relayhq.demo.v1'] = JSON.stringify({ v: 9, state }); return loadPersisted(); };
    let planted = 0;
    const missed = [];
    for (const w of words) for (const at of w.at) {
      const s9 = JSON.parse(JSON.stringify(seed));
      const spot = spots(s9, at)[0];
      if (!spot) { missed.push(`${at}: no such place in the seed`); continue; }
      spot[0][spot[1]] = w.old; planted += 1;
      const got = spots(load9(s9), at)[0];
      if (got[0][got[1]] !== w.now) missed.push(`${at}: ${JSON.stringify(got[0][got[1]]).slice(0, 80)}`);
    }
    ok(`schema: each of the ${planted} old staff words in a v9 blob becomes the new one`, planted > 80 && missed.length === 0, missed.slice(0, 4).join(' | '));
    ok('schema: a v9 blob with none of them comes through unchanged', JSON.stringify(load9(seed)) === JSON.stringify(seed));
    /* What the person wrote is theirs, even where it says "agent". */
    const mine = JSON.parse(JSON.stringify(seed));
    const set = (coll, id, patch) => Object.assign(mine[coll].find(r => r.id === id), patch);
    const sla = words.find(w => w.at[0] === 'knowledge/kb-sla-explained/body').old;
    set('directory', 'usr-devon', { title: 'Senior Support Agent' });
    set('directory', 'usr-emma', { title: 'Support Agent' });
    set('knowledge', 'kb-sla-explained', { body: sla + '<p>Ask an agent.</p>' });
    mine.tickets.push({ ...mine.tickets[0], id: 'tkt-mine', title: 'Support Agent', description: 'The next agent should call.' });
    const kept = load9(mine);
    ok('schema: text the person edited or wrote in a v9 blob is not rewritten', JSON.stringify(kept) === JSON.stringify(mine));
    /* An option's text is its stored value, so what points at the renamed option moves with it. */
    const form9 = JSON.parse(JSON.stringify(seed));
    const hire = form9.subforms.find(f => f.id === 'sf-new-hire');
    hire.fields.find(f => f.id === 'nh-function').options[0] = 'Support Agent';
    hire.fields.push({ id: 'my-desk', type: 'text', label: 'Desk', showIf: { fieldId: 'nh-function', op: 'eq', value: 'Support Agent' } });
    hire.fields.push({ id: 'my-own', type: 'text', label: 'Own', showIf: { fieldId: 'my-select', op: 'eq', value: 'Support Agent' } });
    form9.tickets.push({ ...form9.tickets[0], id: 'tkt-hire', answers: { 'nh-function': 'Support Agent', 'nh-notes': 'Support Agent' } });
    const form10 = load9(form9);
    const field = id => form10.subforms.find(f => f.id === 'sf-new-hire').fields.find(f => f.id === id);
    const answers = form10.tickets.find(r => r.id === 'tkt-hire').answers;
    ok('schema: a condition and an answer that hold the renamed option follow it; a person\'s own do not',
      field('nh-function').options.includes(field('my-desk').showIf.value) && field('my-own').showIf.value === 'Support Agent'
      && answers['nh-function'] === 'Support Specialist' && answers['nh-notes'] === 'Support Agent', JSON.stringify([field('my-desk'), field('my-own'), answers]));
    ok('schema: …and no id, role or job function moved',
      kept.directory.find(p => p.id === 'usr-sam').role === 'agent' && kept.jobFunctions.some(j => j.id === 'support-agent') && kept.curricula.some(c => c.id === 'cur-support-agent'));
  } finally {
    globalThis.localStorage = prior;
  }
}

/* ================================================================== *
 * Hardware import (W21.7). The plan says, per row, add or skip and every
 * problem in words; apply writes exactly the planned units, the import
 * record and a source stamp per supplied field — and nothing when no row
 * is good. Tags, serials and notes below are made up.
 * ================================================================== */
{
  const { buildSeed } = await import('../src/store/seed/index.js');
  const HW = await import('../src/lib/hardwareImport.js');
  const ID = await import('../src/lib/identity.js');
  const seed = buildSeed();
  const plan = (csv) => HW.planHardwareImport(seed, HW.parseHardwareCsv(csv));
  const head = 'asset_tag,model,serial,status,location,assigned_to,purchase_date,purchase_price';
  const existing = seed.assets.find(a => a.kind === 'hardware' && a.serial);
  const lat = seed.assetModels.find(m => m.name === 'Latitude 7440');
  const someone = seed.directory.find(p => p.status === 'active' && p.email);
  const leaver = seed.directory.find(p => p.status === 'deprovisioned' || p.status === 'suspended');

  /* A good file. */
  const good = plan([head,
    `ZZ-T-0001,Latitude 7440,ZZSN-1,,Chicago HQ,${someone.email},2026-07-01,1749.00`,
    'ZZ-T-0002,Dell Latitude 7440,ZZSN-2,In Stock,,,7/15/2026,"$1,749.50"',
  ].join('\n'));
  ok('hw plan: a good file adds every row', good.counts.add === 2 && good.counts.skip === 0, good.counts);
  const g1 = good.rows[0].unit;
  ok('hw plan: the model is matched by name, the site by name, the person by email',
    g1.modelId === lat.id && g1.locationId === seed.locations.find(l => l.name === 'Chicago HQ').id && g1.assignedToId === someone.id && g1.assignmentType === 'person', g1);
  ok('hw plan: an empty status with a person is Deployed; without one it is the stated status',
    g1.status === 'deployed' && good.rows[1].unit.status === 'in_stock');
  ok('hw plan: "Manufacturer Name" matches a model too', good.rows[1].unit.modelId === lat.id);
  ok('hw plan: an American date and a price with $ and a thousands comma are read',
    good.rows[1].unit.purchaseDate === '2026-07-15' && good.rows[1].unit.cost === 1749.5, good.rows[1].unit);
  ok('hw plan: vendor and warranty come from the model when the file leaves them empty, and are not stamped',
    g1.vendor === lat.defaults.vendor && g1.warrantyExpires === '2029-07-01'
    && !good.rows[0].supplied.includes('vendor') && !good.rows[0].supplied.includes('warrantyExpires'), [g1.vendor, g1.warrantyExpires, good.rows[0].supplied]);

  /* Each kind of row problem, one per row. */
  const bad = plan([head,
    ',Latitude 7440,,,,,,',
    'ZZ-B-0002,,,,,,,',
    'ZZ-B-0003,Surface Laptop 9,,,,,,',
    `${existing.assetTag},Latitude 7440,,,,,,`,
    `ZZ-B-0005,Latitude 7440,${existing.serial},,,,,`,
    'ZZ-B-0006,Latitude 7440,,,,nobody@nowhere.example,,',
    'ZZ-B-0007,Latitude 7440,,Retired,,,,',
    'ZZ-B-0008,Latitude 7440,,Deployed,,,,',
    `ZZ-B-0009,Latitude 7440,,In Stock,,${someone.email},,`,
    'ZZ-B-0010,Latitude 7440,,,Atlantis,,,',
    'ZZ-B-0011,Latitude 7440,,,,,2026-02-30,',
    'ZZ-B-0012,Latitude 7440,,,,,,about 1100',
    leaver ? `ZZ-B-0013,Latitude 7440,,,,${leaver.email},,` : 'ZZ-B-0013,Latitude 7440,,,,nobody2@nowhere.example,,',
  ].join('\n'));
  const why = (i) => bad.rows[i].problems.map(p => `${p.column}: ${p.text}`).join(' | ');
  const has = (i, column, words) => bad.rows[i].verdict === 'skip' && bad.rows[i].problems.some(p => p.column === column && p.text.includes(words));
  ok('hw plan: every bad row is skipped', bad.counts.add === 0 && bad.counts.skip === 13, bad.counts);
  ok('hw plan: an empty asset tag says so', has(0, 'asset_tag', 'The asset tag is empty'), why(0));
  ok('hw plan: an empty model says so', has(1, 'model', 'The model is empty'), why(1));
  ok('hw plan: an unknown model is a problem, not a new model', has(2, 'model', 'There is no model called “Surface Laptop 9”')
    && seed.assetModels.every(m => m.name !== 'Surface Laptop 9'), why(2));
  ok('hw plan: a tag already here is never an overwrite', has(3, 'asset_tag', `Asset tag ${existing.assetTag} is already on a unit here. This import only adds new units`), why(3));
  ok('hw plan: a serial already here names the unit that has it', has(4, 'serial', `is already on unit ${existing.assetTag}`), why(4));
  ok('hw plan: an unknown email says what to do', has(5, 'assigned_to', 'No one here has the email nobody@nowhere.example'), why(5));
  ok('hw plan: a status this import cannot use lists the ones it can', has(6, 'status', 'Write In Stock, Deployed, In Repair or In Transit'), why(6));
  ok('hw plan: Deployed with nobody assigned is a problem', has(7, 'status', 'The status is Deployed but assigned_to is empty'), why(7));
  ok('hw plan: assigned but In Stock is a problem', has(8, 'status', 'but its status is In Stock'), why(8));
  ok('hw plan: an unknown site says so', has(9, 'location', 'There is no site called “Atlantis”'), why(9));
  ok('hw plan: a date that does not exist is a problem', has(10, 'purchase_date', '“2026-02-30” is not a date'), why(10));
  ok('hw plan: a price that is not a number is a problem', has(11, 'purchase_price', '“about 1100” is not a price'), why(11));
  ok('hw plan: someone no longer active cannot be handed a unit', leaver ? has(12, 'assigned_to', 'is no longer active') : has(12, 'assigned_to', 'No one here has the email'), why(12));

  /* Duplicates inside the file. */
  const dup = plan([head, 'ZZ-D-0001,Latitude 7440,ZZSN-D1,,,,,', 'zz-d-0001,Latitude 7440,ZZSN-D2,,,,,', 'ZZ-D-0003,Latitude 7440,zzsn-d1,,,,,'].join('\n'));
  ok('hw plan: a tag repeated in the file skips the later row and names the earlier one (case ignored)',
    dup.rows[0].verdict === 'add' && dup.rows[1].problems.some(p => p.column === 'asset_tag' && p.text.includes('also on row 2 of this file')), dup.rows[1].problems);
  ok('hw plan: a serial repeated in the file does the same', dup.rows[2].problems.some(p => p.column === 'serial' && p.text.includes('also on row 2 of this file')), dup.rows[2].problems);

  /* Several problems on one row are all listed. */
  const many = plan([head, ',Nope,,,Atlantis,,yesterday,free'].join('\n'));
  ok('hw plan: every problem on a row is listed, not only the first', many.rows[0].problems.length === 5, many.rows[0].problems.map(p => p.column));

  /* What the reader accepts. */
  const quoted = HW.parseHardwareCsv('﻿Asset Tag,MODEL,Serial Number,Notes\r\n"ZZ-Q-0001","Latitude 7440",  ZZSN-Q1  ,"Desk 4, second floor\nby the window ""north"""\r\n');
  ok('hw parse: a byte-order mark, headings in any case and the spellings people type are read', quoted.error === null && quoted.columns.join() === 'asset_tag,model,serial,notes', quoted);
  ok('hw parse: a quoted cell keeps its comma, its line break and its quotes; spaces are trimmed',
    quoted.rows.length === 1 && quoted.rows[0].cells.notes === 'Desk 4, second floor\nby the window "north"' && quoted.rows[0].cells.serial === 'ZZSN-Q1', quoted.rows);
  const q = HW.planHardwareImport(seed, quoted);
  ok('hw plan: …and that row adds a unit', q.counts.add === 1 && q.rows[0].unit.notes.includes('second floor'), q.rows[0].problems);
  const empty = HW.parseHardwareCsv('');
  ok('hw parse: an empty file is no rows and no error', empty.rows.length === 0 && empty.error === null);
  ok('hw plan: …and plans nothing', HW.planHardwareImport(seed, empty).rows.length === 0);
  const onlyHead = HW.parseHardwareCsv(`${head}\n`);
  ok('hw parse: a file with only a header is no rows and no error', onlyHead.rows.length === 0 && onlyHead.error === null && onlyHead.columns.length === 8, onlyHead);
  const noHead = HW.parseHardwareCsv('ZZ-1,Latitude 7440\nZZ-2,Latitude 7440');
  ok('hw parse: rows with no header are refused, in words', noHead.rows.length === 0 && /The first row has to name the columns, and two of them must be asset_tag and model/.test(noHead.error || ''), noHead.error);
  ok('hw parse: an unknown heading is listed as not imported', HW.parseHardwareCsv('asset_tag,model,colour\nZZ,Latitude 7440,red').unknown.join() === 'colour');
  ok('hw template: the template\'s first row is every column, in order, and it parses',
    HW.hardwareTemplate().split('\n')[0] === HW.HARDWARE_IMPORT_COLUMNS.map(c => c.key).join(',') && HW.parseHardwareCsv(HW.hardwareTemplate()).error === null);
  ok('hw columns: required follows the New unit card — asset tag and model only',
    HW.HARDWARE_IMPORT_COLUMNS.filter(c => c.required).map(c => c.key).join() === 'asset_tag,model');

  /* Apply: a file with good and bad rows. */
  let n = 0;
  const makeId = (p) => `${p}-t${++n}`;
  const mixed = plan([head, `ZZ-A-0001,Latitude 7440,ZZSN-A1,,Chicago HQ,${someone.email},2026-07-01,1749`, 'ZZ-A-0002,Latitude 7440,,,,,,', 'ZZ-A-0003,Nope,,,,,,'].join('\n'));
  const opts = { name: 'under-test.csv', now: '2026-08-16T10:00:00.000Z', byId: 'usr-admin', importId: 'himp-under-test', orgId: 'org-zz', makeId };
  const applied = HW.applyHardwareImport(seed, mixed, opts);
  const added = applied.state.assets.filter(a => a.importId === 'himp-under-test');
  ok('hw apply: writes exactly the planned units', added.length === 2 && applied.state.assets.length === seed.assets.length + 2
    && added.map(a => a.assetTag).join() === 'ZZ-A-0001,ZZ-A-0002', added.map(a => a.assetTag));
  ok('hw apply: …each a hardware unit of the admin\'s company, marked as imported',
    added.every(a => a.kind === 'hardware' && a.orgId === 'org-zz' && a.source === 'import'));
  const a1 = added[0];
  ok('hw apply: a stamp for each value the file supplied, and only those',
    Object.keys(a1.fieldSources).sort().join() === ['assetTag', 'modelId', 'serial', 'locationId', 'assignedToId', 'purchaseDate', 'cost'].sort().join()
    && a1.fieldSources.serial.source === 'import' && a1.fieldSources.serial.importId === 'himp-under-test' && a1.fieldSources.cost.at === opts.now,
    a1.fieldSources);
  /* The row in the W21.7 picture: status empty, assigned_to given. Seven columns filled, seven
   * stamps — status (worked out as Deployed) and assignmentType (worked out from assigned_to) none. */
  {
    const pic = HW.planHardwareImport(seed, HW.parseHardwareCsv([head,
      `EX-LT-0301,Latitude 7440,EXSN-0301,,Chicago HQ,${someone.email},2026-07-01,1749.00`].join('\n')));
    const u = HW.applyHardwareImport(seed, pic, { ...opts, importId: 'himp-pic' }).state.assets.find(a => a.importId === 'himp-pic');
    const keys = Object.keys(u?.fieldSources || {}).sort();
    ok('hw apply: the picture\'s row (7 columns filled, status empty) carries exactly 7 stamps, none for status or assignmentType',
      keys.length === 7 && !keys.includes('status') && !keys.includes('assignmentType')
      && u.status === 'deployed' && u.assignmentType === 'person', keys);
  }
  ok('hw apply: a row with only tag and model stamps only those two', Object.keys(added[1].fieldSources).sort().join() === 'assetTag,modelId', added[1].fieldSources);
  ok('hw apply: the custody trail opens with the import, and an assigned unit is checked out to the person',
    a1.history.length === 2 && a1.history[0].action === 'received' && a1.history[0].note.includes('under-test.csv')
    && a1.history[1].action === 'checkout' && a1.history[1].toId === someone.id, a1.history);
  const rec = applied.record;
  ok('hw apply: the import record names the file, when, who and how many',
    applied.state.hardwareImports.length === (seed.hardwareImports || []).length + 1
    && rec.id === 'himp-under-test' && rec.name === 'under-test.csv' && rec.at === opts.now && rec.byId === 'usr-admin'
    && rec.rows === 3 && rec.createdIds.join() === added.map(a => a.id).join() && rec.skipped.length === 1 && rec.skipped[0].row === 4, rec);
  ok('hw apply: the seed is not mutated', seed.assets.every(a => a.importId !== 'himp-under-test') && (seed.hardwareImports || []).length === 0);
  ok('hw apply: importOf finds a unit\'s import', HW.importOf(applied.state, a1)?.name === 'under-test.csv');
  const again = HW.planHardwareImport(applied.state, HW.parseHardwareCsv([head, 'ZZ-A-0001,Latitude 7440,,,,,,'].join('\n')));
  ok('hw apply: importing the same file again adds nothing — the tag is now here', again.counts.add === 0);
  const DRh = await import('../src/lib/deleteRecord.js');
  const unimported = DRh.planDelete(applied.state, 'asset', added[1].id);
  ok('hw delete: deleting an imported unit (nothing points at it) takes it out of its import\'s list and leaves the record',
    !unimported.summary.refused && unimported.state.hardwareImports.find(i => i.id === 'himp-under-test')?.createdIds.join() === a1.id
    && !unimported.state.assets.some(a => a.id === added[1].id), unimported.summary);

  /* Apply: nothing good means nothing written. */
  const allBad = HW.applyHardwareImport(seed, bad, { ...opts, importId: 'himp-none' });
  ok('hw apply: when every row has a problem nothing is written, not even the record',
    allBad.state === seed && allBad.record === null);

  /* Shared reader: the people import still reads the same way. */
  const people = ID.parseCsv('﻿Name,E-mail,Shoe size\n"Doe, Jane",jane@x.example,9');
  ok('shared csv: the people import reads through the same parser, unchanged',
    people.error === null && people.rows[0].cells.name === 'Doe, Jane' && people.unknown.join() === 'Shoe size', people);
  ok('shared csv: the people import still refuses a file without name and email',
    ID.parseCsv('first,last\nA,B').error === 'The first row has to name the columns, and two of them must be name and email.');
}

/* ================================================================== */

if (failures.length) {
  console.error(`\n${failures.length} FAILED:\n`);
  for (const f of failures) console.error('  FAIL  ' + f);
  console.error(`\n${pass} passed, ${failures.length} failed\n`);
  process.exit(1);
}
console.log(`engines: ${pass} passed`);
