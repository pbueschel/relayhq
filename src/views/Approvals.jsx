import React, {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
} from 'react';
import {
  Stamp, Check, X, Clock, ChevronDown, ChevronRight, Users, UserPlus, Zap,
  Inbox, GitBranch, AlertOctagon, CircleCheck, CircleX, CircleDot, Hourglass,
  Timer, Sparkles, CornerDownRight, Layers, MessageSquare,
  Briefcase, CheckSquare, Monitor, BookMarked, BookOpen, FileQuestion,
  Info, Scale, CheckCheck, Ban, UserCheck, TriangleAlert, ArrowRight, Undo2,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES, entityHue, tint, statusMeta, CONTROL_H, CONTROL_R,
  Button, Chip, ChipGroup, StatusPill, Avatar, AvatarStack,
  EmptyState, Card, GroupLabel, ListRow, Banner, Divider,
  Input, SearchInput,
  Modal, Menu, MenuItem, MenuLabel, MenuDivider,
  PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes, useDismiss,
} from '@/ds';
import { useStore, setCollection, patchIn, NOW } from '@/store/store.js';
import {
  canDecide, decide, progress, isOverdue, applyTimeout, startApproval,
  matchingPolicies, describeApprover, resolveApprovers, STAGE_RULES, TIMEOUT_ACTIONS,
  skipInactive, hasNobodyToDecide,
} from '@/lib/approvals.js';
import { PERSON_STATUS_META, offerable } from '@/lib/people.js';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { explain, summarize, countRows } from '@/lib/conditions.js';
import { openCard } from '@/lib/router.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { USR, Q, CAT, SF, POL } from '@/store/seed/ids.js';

/**
 * Approvals — the Approvals menu of My Workspace, and the approval card.
 *
 * THERE IS ONE INBOX (decided 2026-08-23, finished 2026-11-27, audit R5). This
 * file used to be a module of its own with a sidebar item, and My Workspace
 * also had an Approvals lens — the same seven requests in two inboxes with two
 * defaults and one card only this module could show. Now:
 *
 *   · `ApprovalsPanel` is the page My Workspace draws under its Approvals menu
 *     (`#/workspace/approvals`). Everything the module did is here: acting-as,
 *     the timeout sweep, the five views, the five filters.
 *   · `ApprovalCard` is the record. The card frame mounts it over whatever
 *     page asked — a desk row, a ticket's linked item, a change, a search hit.
 *   · the default export only forwards an old `#/approvals…` address.
 *
 * v1 modelled an approval as a list of names. This runs the engine in
 * `@/lib/approvals.js`: a request is a stage ladder, each stage resolves to
 * concrete people, a decision is recorded with who/when/why, and the request
 * visibly advances. Nothing here is a mock-up of a workflow — every button
 * calls the same pure functions the automation runtime calls.
 *
 * Defensive by design: the approvals collection is seeded by the service
 * module, so every record is normalised before use and every cross-reference
 * (policy, target record, approver) is allowed to be missing.
 */

/* ================================================================== *
 * Time
 * ================================================================== */

/**
 * The tint the acting-as control wears off its default. An approval policy IS
 * a business rule that happens to need a human, so it borrows the `rules`
 * family — TINT has no `approvals` entry, and falling through to its default
 * would hand the control the catalog purple→amber pair.
 *
 * Approvals has no create action: requests are raised by policy, never by hand.
 * The "run the timeout policy now" buttons are secondary controls inside a
 * warning banner — they stay red, which is the colour of the consequence they
 * carry.
 */
const TINT_KEY = 'rules';

const HOUR = 3600 * 1000;
const iso = (ms) => new Date(ms).toISOString();

function ms(value) {
  if (!value) return null;
  const d = new Date(value);
  const n = d.getTime();
  return Number.isNaN(n) ? null : n;
}

/** "40m" / "6h" / "3d" — magnitude only; callers supply the direction. */
function span(deltaMs) {
  const mins = Math.max(1, Math.round(Math.abs(deltaMs) / 60000));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs}h`;
  return `${Math.round(hrs / 24)}d`;
}

function ago(value, now) {
  const at = ms(value);
  if (at == null) return '—';
  return `${span(now - at)} ago`;
}

function stamp(value) {
  const at = ms(value);
  if (at == null) return '—';
  return new Date(at).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

/* ================================================================== *
 * Normalising whatever the service seed handed us
 * ================================================================== */

function normalizeStage(stage, i) {
  const s = stage || {};
  return {
    ...s,
    index: i,
    id: s.id || `stage-${i}`,
    name: s.name || `Stage ${i + 1}`,
    rule: s.rule || 'all',
    approvers: Array.isArray(s.approvers) ? s.approvers : [],
    approverIds: Array.isArray(s.approverIds) ? s.approverIds.filter(Boolean) : [],
    decisions: Array.isArray(s.decisions) ? s.decisions.filter(Boolean) : [],
    delegations: Array.isArray(s.delegations) ? s.delegations : [],
    state: s.state || (i === 0 ? 'awaiting' : 'pending'),
  };
}

function normalizeRequest(req) {
  const r = req || {};
  const stages = (Array.isArray(r.stages) ? r.stages : []).map(normalizeStage);
  const last = Math.max(0, stages.length - 1);
  const raw = Number(r.currentStage);
  return {
    ...r,
    subject: r.subject || 'Untitled approval request',
    stages,
    currentStage: Number.isFinite(raw) ? Math.min(Math.max(0, raw), last) : 0,
    state: r.state || 'awaiting',
    context: r.context || {},
  };
}

/** How many approvals a stage needs before it clears. */
function stageNeed(stage) {
  const total = stage.approverIds.length;
  if (stage.rule === 'any') return Math.min(1, total || 1);
  if (stage.rule === 'quorum') return Math.max(1, Math.min(Number(stage.quorum) || 1, total || 1));
  return total;
}

function stageRuleLabel(stage) {
  if (stage.rule === 'quorum') return `${stageNeed(stage)} of ${stage.approverIds.length || '—'} must approve`;
  return STAGE_RULES.find(r => r.rule === stage.rule)?.label || 'Everyone must approve';
}

function timeoutLabel(stage) {
  return TIMEOUT_ACTIONS.find(a => a.value === stage.onTimeout)?.label || 'Keep waiting';
}

function decisionOf(stage, personId) {
  return stage.decisions.find(d => d.approverId === personId) || null;
}

function stageTally(stage) {
  const approved = stage.decisions.filter(d => d.verdict === 'approved').length;
  const rejected = stage.decisions.filter(d => d.verdict === 'rejected').length;
  return { approved, rejected, need: stageNeed(stage), total: stage.approverIds.length };
}

/** Hue for a stage node, given where the request stands. */
function stageHue(stage, isCurrent, requestState) {
  if (stage.state === 'approved') return 'emerald';
  if (stage.state === 'rejected') return 'red';
  if (!isCurrent) return 'gray';
  if (requestState === 'cancelled') return 'gray';
  return 'amber';
}

/* ================================================================== *
 * Targets — an approval always hangs off some other record
 *
 * `kind` names the entity in the ENTITIES registry, which is where the chip's
 * hue AND its glyph come from — a reader who has learned "amber folder = course"
 * elsewhere in the app must see the same thing here.
 *
 * `card` is the kind the card frame opens (src/cards/registry.js). This table
 * used to carry `to: [section, sub]` — a route into another module — and was
 * one of five kind→route tables the 2026-11-27 audit found disagreeing. The
 * record a request hangs off now opens as its card over the page you are on.
 * ================================================================== */

const TARGETS = {
  ticket:       { kind: 'ticket',       icon: Inbox,          collection: 'tickets',   card: 'ticket' },
  incident:     { kind: 'incident',     icon: Inbox,          collection: 'tickets',   card: 'ticket' },
  conversation: { kind: 'conversation', icon: MessageSquare,  collection: 'tickets',   card: 'ticket' },
  change:       { kind: 'change',       icon: GitBranch,      collection: 'changes',   card: 'change' },
  problem:      { kind: 'problem',      icon: AlertOctagon,   collection: 'problems',  card: 'problem' },
  task:         { kind: 'task',         icon: CheckSquare,    collection: 'tasks',     card: 'task' },
  project:      { kind: 'project',      icon: Briefcase,      collection: 'projects',  card: 'project' },
  asset:        { kind: 'hardware',     icon: Monitor,        collection: 'assets',    card: 'asset' },
  course:       { kind: 'course',       icon: BookMarked,     collection: 'courses',   card: 'course' },
  knowledge:    { kind: 'article',      icon: BookOpen,       collection: 'knowledge', card: 'knowledge' },
  subform:      { kind: 'subform',      icon: FileQuestion,   collection: 'subforms',  card: 'form' },
};

function targetMeta(type) {
  return TARGETS[type] || { kind: 'approval', icon: Stamp, collection: null, card: null };
}

/* ================================================================== *
 * The five views of the inbox
 *
 * These were the old module's lens bar. The menu row belongs to My Workspace
 * now, so they are one control in the filter row (`ViewPick`, "Show · …").
 * The values are unchanged because old `#/approvals/<lens>` links carry them.
 * ================================================================== */

const LENSES = [
  { value: 'mine',     label: 'Awaiting me', icon: UserCheck,   accent: 'amber' },
  { value: 'open',     label: 'All open',    icon: Hourglass,   accent: 'blue' },
  { value: 'approved', label: 'Approved',    icon: CircleCheck, accent: 'emerald' },
  { value: 'rejected', label: 'Rejected',    icon: CircleX,     accent: 'red' },
  { value: 'all',      label: 'Everything',  icon: Layers,      accent: 'purple' },
];
const LENS_VALUES = LENSES.map(l => l.value);

const GROUPS = [
  { key: 'overdue',  label: 'Overdue' },
  { key: 'you',      label: 'Waiting on you' },
  { key: 'flight',   label: 'Waiting on other approvers' },
  { key: 'resolved', label: 'Resolved' },
];

function groupOf(request, actingId, now, directory) {
  if (request.state !== 'awaiting') return 'resolved';
  if (isOverdue(request, now)) return 'overdue';
  if (canDecide(request, actingId, directory)) return 'you';
  return 'flight';
}

function inLens(request, lens, actingId, directory) {
  switch (lens) {
    case 'mine':     return canDecide(request, actingId, directory);
    case 'open':     return request.state === 'awaiting';
    case 'approved': return request.state === 'approved';
    case 'rejected': return request.state === 'rejected' || request.state === 'expired';
    default:         return true;
  }
}

/* ================================================================== *
 * Filters
 *
 * All multi-select: "awaiting OR expired" and "waiting on me OR on my team"
 * are the two questions an approver actually asks, and neither can be spelled
 * with a single-select control. An empty selection matches everything, so the
 * tray starts as a no-op rather than as a hidden default.
 * ================================================================== */

/** Every state a request can rest in. Labels and hues come from the DS map. */
const REQUEST_STATES = ['awaiting', 'approved', 'rejected', 'expired', 'cancelled'];

const WAITING_ON = [
  { value: 'me',     label: 'Me' },
  { value: 'team',   label: 'My team' },
  { value: 'others', label: 'Someone else' },
];

/** The rule the request is running RIGHT NOW — the one that decides what clears. */
function currentRule(request) {
  return request.stages[request.currentStage]?.rule || 'all';
}

/**
 * Who a request is waiting on, seen from the acting person's chair.
 *
 * A request that has resolved is waiting on nobody, so it lands in no bucket at
 * all rather than in "others" — "waiting on" names a live obligation, and a
 * closed request that answered to this filter would be a lie about the queue.
 * A request can be in several buckets at once: a stage with three outstanding
 * approvers is waiting on me AND on someone else.
 */
function waitingBuckets(request, meId, people, directory) {
  if (request.state !== 'awaiting' || !request.stages.length) return [];
  const stage = request.stages[request.currentStage];
  if (!stage) return [];
  const decided = new Set((stage.decisions || []).map(d => d.approverId));
  const pending = (stage.approverIds || []).filter(id => !decided.has(id));
  const myDept = people.get(meId)?.department || null;
  const out = new Set();
  if (canDecide(request, meId, directory)) out.add('me');
  for (const id of pending) {
    if (id === meId) continue;
    const dept = people.get(id)?.department || null;
    if (myDept && dept === myDept) out.add('team');
    else out.add('others');
  }
  return [...out];
}

/* ================================================================== *
 * Demo bootstrap
 *
 * The approvals collection belongs to the service module. If that seed shipped
 * without any running requests there is nothing for this screen to decide, so
 * — and ONLY then — we start requests from the instance's own approval
 * policies using the real `startApproval()`. A banner says so; this is never a
 * silent default. Every context below is evaluated against `appliesWhen`, so a
 * bootstrapped request is one a real submission would have produced.
 * ================================================================== */

function ctxFor(over) {
  return {
    ticket: { title: '', priority: 'medium', status: 'open', source: 'portal', labels: [], ...(over.ticket || {}) },
    requester: { department: 'Operations', isExternal: false, vip: false, ...(over.requester || {}) },
    org: { plan: 'Enterprise', ...(over.org || {}) },
    answers: { amount: 0, quantity: 1, accessLevel: 'read', startDate: null, ...(over.answers || {}) },
    change: { changeType: 'normal', risk: 'low', impact: 'low', affectsProduction: false, ...(over.change || {}) },
    asset: { kind: 'hardware', cost: 0, renewalDate: null, ...(over.asset || {}) },
    requesterId: over.requesterId,
  };
}

export const CANDIDATES = [
  {
    subject: 'MacBook Pro 16" replacement for Priya Raman',
    targetType: 'ticket', agoHours: 5, requesterId: USR.PRIYA,
    ctx: {
      ticket: { title: 'Laptop replacement — swollen battery', priority: 'high', queueId: Q.PROCUREMENT, subformId: SF.NEW_HARDWARE, catalogItemId: CAT.I_NEW_LAPTOP },
      requester: { department: 'Product' },
      answers: { amount: 3199, quantity: 1 },
      asset: { kind: 'hardware', cost: 3199 },
    },
    script: [],
  },
  {
    subject: 'Figma Organization — 12 additional seats',
    targetType: 'ticket', agoHours: 31, requesterId: USR.MIKE,
    ctx: {
      ticket: { title: 'Design tooling seats for the new squad', priority: 'medium', queueId: Q.PROCUREMENT, subformId: SF.SOFTWARE_REQUEST, catalogItemId: CAT.I_SOFTWARE_REQ },
      requester: { department: 'Product' },
      answers: { amount: 5400, quantity: 12 },
      asset: { kind: 'software', cost: 5400 },
    },
    script: [
      { verdict: 'approved', hoursAgo: 26, comment: 'Squad headcount is confirmed through Q4 — seats are budgeted.' },
    ],
  },
  {
    subject: 'Admin access to the billing schema for Devon Okafor',
    targetType: 'ticket', agoHours: 54, requesterId: USR.DEVON,
    ctx: {
      ticket: { title: 'Elevated database access for refund tooling', priority: 'high', queueId: Q.IT, subformId: SF.REQUEST_ACCESS, catalogItemId: CAT.I_CANNOT_SIGN_IN },
      requester: { department: 'Support' },
      answers: { amount: 0, accessLevel: 'admin' },
    },
    script: [],
  },
  {
    subject: 'New hire kit — Rosa Alvarez, Support Agent, starts 1 Sep',
    targetType: 'ticket', agoHours: 21, requesterId: USR.PATTI, prefer: POL.NEW_HIRE,
    ctx: {
      ticket: { title: 'Onboarding: Rosa Alvarez', priority: 'medium', queueId: Q.PEOPLE, subformId: SF.NEW_HIRE },
      requester: { department: 'People' },
      answers: { amount: 2640, quantity: 1, startDate: '2026-09-01' },
    },
    script: [
      { verdict: 'approved', hoursAgo: 18, comment: 'Requisition SUP-114 is open and signed. Kit spec matches the standard support build.' },
    ],
  },
  {
    subject: 'Emergency patch — session token leak in the Storefront API',
    targetType: 'change', agoHours: 2, requesterId: USR.EMMA,
    ctx: {
      ticket: { title: 'CHG — rotate storefront session signing key', priority: 'urgent', queueId: Q.ENGINEERING },
      requester: { department: 'IT' },
      change: { changeType: 'emergency', risk: 'high', impact: 'high', affectsProduction: true },
      answers: { amount: 0 },
    },
    script: [],
  },
  {
    subject: 'Elk Grove mail cluster — memory upgrade to 128 GB',
    targetType: 'change', agoHours: 28, requesterId: USR.EMMA, prefer: POL.NORMAL_CHANGE,
    ctx: {
      ticket: { title: 'CHG — mail cluster memory upgrade', priority: 'medium', queueId: Q.IT },
      requester: { department: 'IT' },
      change: { changeType: 'normal', risk: 'moderate', impact: 'medium', affectsProduction: true },
      answers: { amount: 4200 },
      asset: { kind: 'hardware', cost: 4200 },
    },
    script: [
      { verdict: 'approved', hoursAgo: 24, comment: 'Window is outside the Lumen Retail cutover. Rollback is a card swap — fine.' },
      { verdict: 'approved', hoursAgo: 20, comment: 'Change record has a tested back-out plan. No objection from service ops.' },
    ],
  },
  {
    subject: 'Offboarding — Tom Alvarez, last day 21 Aug',
    targetType: 'ticket', agoHours: 74, requesterId: USR.PATTI,
    ctx: {
      ticket: { title: 'Offboarding: Tom Alvarez (Sales)', priority: 'high', queueId: Q.PEOPLE, subformId: SF.OFFBOARDING },
      requester: { department: 'People' },
      answers: { amount: 0, accessLevel: 'admin' },
    },
    script: [
      { verdict: 'approved', hoursAgo: 70, allowSelf: true, comment: 'Confirmed with Robert — accounts disabled at 17:00 on the 21st.' },
      { verdict: 'approved', hoursAgo: 66, allowSelf: true, comment: 'Laptop and YubiKey collection scheduled with the Chicago front desk.' },
      { verdict: 'approved', hoursAgo: 61, allowSelf: true, comment: 'Final expenses cleared. Nothing outstanding.' },
      { verdict: 'approved', hoursAgo: 55, allowSelf: true, comment: 'SSO, VPN and the Salesforce seat are revoked. Mailbox is on a 30-day hold.' },
      { verdict: 'approved', hoursAgo: 52, allowSelf: true, comment: 'Laptop wiped and back in stock. Access revocation verified against the audit log.' },
    ],
  },
  {
    subject: 'Zendesk migration services — statement of work',
    targetType: 'ticket', agoHours: 46, requesterId: USR.LISA,
    ctx: {
      ticket: { title: 'Professional services for the support platform migration', priority: 'medium', queueId: Q.PROCUREMENT, subformId: SF.SOFTWARE_REQUEST },
      requester: { department: 'Support' },
      answers: { amount: 18500, quantity: 1 },
      asset: { kind: 'software', cost: 18500 },
    },
    script: [
      { verdict: 'rejected', hoursAgo: 40, allowSelf: true, comment: 'Not at this number. The migration scope overlaps work Priya has already automated — re-scope and resubmit under 10k.' },
    ],
  },
  {
    subject: 'Sit-stand desks and monitor arms for the Austin support pod',
    targetType: 'ticket', agoHours: 8, requesterId: USR.LINDA,
    ctx: {
      ticket: { title: 'Austin pod ergonomics refresh', priority: 'low', queueId: Q.FACILITIES, subformId: SF.FACILITIES_ISSUE },
      requester: { department: 'Operations' },
      answers: { amount: 740, quantity: 4 },
      asset: { kind: 'hardware', cost: 740 },
    },
    script: [],
  },
  {
    subject: 'Goodwill credit for Parkway Logistics — 3 days of degraded sync',
    targetType: 'ticket', agoHours: 16, requesterId: USR.DEVON,
    ctx: {
      ticket: { title: 'Service credit request — Parkway Logistics', priority: 'high', queueId: Q.SUPPORT, subformId: SF.BILLING_QUESTION, catalogItemId: CAT.I_BILLING },
      requester: { department: 'Support' },
      org: { plan: 'Business' },
      answers: { amount: 1250, quantity: 1 },
    },
    script: [
      { verdict: 'approved', hoursAgo: 12, comment: 'Outage is confirmed in the incident record. A credit is the right call — Beatriz has been patient.' },
    ],
  },
  {
    subject: 'AWS reserved instances — 12 month renewal',
    targetType: 'ticket', agoHours: 98, requesterId: USR.EMMA,
    ctx: {
      ticket: { title: 'Infrastructure commitment renewal', priority: 'high', queueId: Q.FINANCE, subformId: SF.LICENSE_RENEWAL },
      requester: { department: 'IT' },
      answers: { amount: 42000, quantity: 1 },
      asset: { kind: 'software', cost: 42000, renewalDate: '2026-09-30' },
    },
    script: [
      { verdict: 'approved', hoursAgo: 90, comment: 'Modelled against last year — the reservation still beats on-demand by 34%.' },
    ],
  },
  {
    subject: 'Author access to the customer academy for Sam Whitfield',
    targetType: 'course', agoHours: 4, requesterId: USR.SAM, prefer: POL.ACCESS_GRANT,
    ctx: {
      ticket: { title: 'Academy authoring rights so Sam can publish lesson revisions', priority: 'medium', queueId: Q.SUPPORT, subformId: SF.REQUEST_ACCESS },
      requester: { department: 'Support' },
      answers: { amount: 0, accessLevel: 'write' },
    },
    script: [],
  },
];

/** Replay scripted decisions through the real engine so history is genuine. */
function runScript(request, steps, protectId, nowMs) {
  let r = request;
  for (const step of steps || []) {
    if (r.state !== 'awaiting') break;
    const stage = r.stages[r.currentStage];
    if (!stage) break;
    const taken = new Set(stage.decisions.map(d => d.approverId));
    const who = stage.approverIds.find(id => !taken.has(id) && (step.allowSelf || id !== protectId));
    if (!who) break;
    r = decide(r, {
      approverId: who,
      verdict: step.verdict,
      comment: step.comment,
      now: iso(nowMs - (step.hoursAgo || 0) * HOUR),
    });
  }
  return r;
}

export function bootstrapRequests(policies, directory, queues, records, nowMs) {
  const out = [];
  let n = 0;
  for (const cand of CANDIDATES) {
    const base = ctxFor({ ...cand.ctx, requesterId: cand.requesterId });
    const resolveCtx = { ...base, directory, queues };
    const matched = matchingPolicies(policies, resolveCtx);
    if (!matched.length) continue;
    // A submission can match several policies (a $4,200 change trips both the
    // spend threshold and the CAB). `prefer` names which ladder this demo
    // record should run; declaration order decides otherwise, as in the engine.
    const policy = matched.find(p => p.id === cand.prefer) || matched[0];
    const createdAt = iso(nowMs - cand.agoHours * HOUR);
    const pool = records[targetMeta(cand.targetType).collection] || [];
    const target = pool.length ? pool[n % pool.length] : null;
    n += 1;

    let req = startApproval(policy, resolveCtx, {
      id: `apr-demo-${n}`,
      subject: cand.subject,
      targetType: cand.targetType,
      targetId: target?.id || null,
      now: createdAt,
    });
    // Do not persist the whole directory onto every request — the engine only
    // needs it at resolve time, and the trace reads the business context.
    req = { ...req, context: base, bootstrapped: true };
    req = runScript(req, cand.script, USR.ADMIN, nowMs);
    out.push(req);
  }
  return out;
}

/* ================================================================== *
 * ViewPick — one choice from a short list, as a filter-row control
 *
 * The module's menu is the header's centred control and the ONLY thing that
 * changes which list is showing (audit R4). A choice about how the SAME list
 * is read — which of the inbox's five views, how the desk is grouped — is not
 * a second menu; it lives in the filter row beside the filters it behaves like.
 *
 * It prints its VALUE ("Show · Awaiting me"), never a bare category, which is
 * the rule every filter pill follows. The panel is `fixed` for the reason
 * MultiSelectFilter's is: the filter row scrolls, and a scrolling box clips an
 * absolute child in both axes.
 * ================================================================== */

export function ViewPick({ label, items = [], value, onChange, accent = 'amber' }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const btnRef = useRef(null);
  const [pos, setPos] = useState(null);

  const place = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const W = 240; // w-60
    setPos({
      left: Math.round(Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - W - 8))),
      top: Math.round(r.bottom + 6),
    });
  }, []);

  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return undefined;
    const on = () => place();
    window.addEventListener('resize', on);
    window.addEventListener('scroll', on, true);
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('scroll', on, true);
    };
  }, [open, place]);

  const current = items.find(i => i.value === value) || items[0] || null;
  const Mark = current?.icon || null;

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        ref={btnRef}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cx('flex items-center gap-1.5 px-2.5 border transition-colors',
          CONTROL_H, CONTROL_R, t.bgInput, t.borderLight, t.textSecondary)}
      >
        {Mark && <Mark size={ICON.base} className={cx('flex-shrink-0', c.fg)} />}
        <span className="text-xs whitespace-nowrap">{`${label} · ${current?.label || ''}`}</span>
        {current?.count != null && (
          <span className={cx('text-[10px] tabular-nums px-1.5 rounded-full flex-shrink-0', c.soft, c.fgOnSoft)}>
            {current.count}
          </span>
        )}
        <ChevronDown size={ICON.sm} className={cx('flex-shrink-0', t.textMuted, open && 'rotate-180')} />
      </button>

      {open && pos && (
        <div
          role="menu"
          style={{ left: pos.left, top: pos.top }}
          className={cx('fixed w-60 rounded-xl border shadow-2xl overflow-hidden z-50', t.modal, t.borderLight)}
        >
          <div className={cx('px-3 py-2 border-b', t.borderLight)}>
            <span className={cx('text-[10px] font-semibold uppercase tracking-wider', t.textMuted)}>{label}</span>
          </div>
          <div className="py-0.5">
            {items.map((item) => {
              const on = item.value === current?.value;
              const ic = a(item.accent || accent);
              const Icon = item.icon;
              return (
                <button
                  key={item.value}
                  role="menuitemradio"
                  aria-checked={on}
                  title={`${label}: ${item.label}`}
                  onClick={() => { onChange(item.value); setOpen(false); }}
                  className={cx('w-full flex items-center gap-2.5 px-3 py-1.5 text-left transition-colors',
                    on ? ic.soft : t.bgHover)}
                >
                  {Icon && <Icon size={ICON.base} className={cx('flex-shrink-0', on ? ic.fg : t.textMuted)} />}
                  <span className={cx('text-xs flex-1 truncate', t.text)}>{item.label}</span>
                  {item.count != null && (
                    <span className={cx('text-[10px] tabular-nums flex-shrink-0', t.textMuted)}>{item.count}</span>
                  )}
                  {on && <Check size={ICON.sm} className={cx('flex-shrink-0', ic.fg)} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================================================== *
 * Whose chair — one answer for the inbox and for the card
 *
 * The demo has to sit in more than one approver's chair, so the inbox carries
 * an acting-as switch. It was component state in the old module, which worked
 * while the module mounted its own card. The card frame mounts the card now,
 * outside this panel, so the chair is held here where both can read it — a
 * card that recorded your decision under a different name than the list you
 * opened it from would be the worst kind of quiet fault.
 *
 * The chair belongs to the inbox: the panel hands it back when it unmounts, so
 * an approval opened from a ticket or a change is always decided as yourself.
 * ================================================================== */

let actingAs = null;
const actingListeners = new Set();

function subscribeActing(listener) {
  actingListeners.add(listener);
  return () => actingListeners.delete(listener);
}
function readActing() { return actingAs; }
function setActingAs(id) {
  const next = id || null;
  if (next === actingAs) return;
  actingAs = next;
  for (const l of Array.from(actingListeners)) l();
}
function useActingAs() {
  return useSyncExternalStore(subscribeActing, readActing, readActing);
}

/* An old `#/approvals/<lens>` address names a view the new address has no
 * segment for. The forwarder below leaves it here and the panel picks it up. */
let arrivingView = null;

/* ================================================================== *
 * The three things that change a request, and what each one did
 *
 * Module scope, because the inbox rows, the card and a desk row all have to
 * run the SAME write and report it the same way. Each returns the description
 * the banner prints, or null when the engine changed nothing.
 * ================================================================== */

// The demo clock, not the wall clock. Every seeded due time, decision and
// "N hours ago" is authored relative to NOW; reading Date.now() here made the
// inbox drift a little further out of step every day it was opened — three of
// the four in-flight requests were rendering as overdue instead of one.
const stampNow = () => NOW.toISOString();

function peopleMap(directory) {
  const map = new Map();
  for (const p of directory || []) map.set(p.id, p);
  return map;
}

function recordDecision(request, { meId, verdict, comment, people, directory }) {
  const next = decide(request, { approverId: meId, verdict, comment, now: stampNow(), directory: directory || null });
  if (next === request) return null;
  patchIn('approvals', request.id, next);
  // A decision does not always move the request. On an "any one approves"
  // stage a single rejection leaves the stage open — saying "advanced" there
  // would be a lie, so the three outcomes are reported separately.
  const advanced = next.currentStage !== request.currentStage;
  return {
    id: request.id,
    kind: next.state !== 'awaiting' ? next.state : advanced ? 'advanced' : 'recorded',
    verdict,
    fromStage: request.stages[request.currentStage]?.name,
    toStage: next.stages[next.currentStage]?.name,
    toIndex: next.currentStage,
    by: people.get(meId)?.name || meId,
  };
}

function runTimeout(request, { directory, queues }) {
  const before = request.stages[request.currentStage];
  const ctx = { ...(request.context || {}), directory: directory || [], queues: queues || [] };
  const escalationTargets = before?.escalateTo ? resolveApprovers(before.escalateTo, ctx) : [];
  const next = applyTimeout(request, ctx, stampNow());
  if (next === request) return null;
  patchIn('approvals', request.id, next);
  const after = next.stages[next.currentStage];
  const sameStage = next.currentStage === request.currentStage;
  return {
    id: request.id,
    kind: next.state !== 'awaiting' ? next.state : sameStage ? 'escalated' : 'advanced',
    fromStage: before?.name,
    toStage: after?.name,
    toIndex: next.currentStage,
    timeout: true,
    escalateTo: before?.escalateTo ? describeApprover(before.escalateTo, ctx) : null,
    resolvedCount: escalationTargets.length,
    added: (after?.approverIds || []).filter(id => !(before?.approverIds || []).includes(id)),
  };
}

function recordDelegation(request, { meId, toId, people }) {
  const at = stampNow();
  const idx = request.currentStage;
  const stages = request.stages.map((s, i) => (i !== idx ? s : {
    ...s,
    approverIds: s.approverIds.includes(toId) ? s.approverIds : [...s.approverIds, toId],
    delegations: [...(s.delegations || []), { fromId: meId, toId, at }],
  }));
  patchIn('approvals', request.id, { stages });
  return {
    id: request.id, kind: 'delegated', toIndex: idx,
    by: people.get(meId)?.name || meId, to: people.get(toId)?.name || toId,
  };
}

/**
 * Decide a request from somewhere that is not the inbox — a row on the desk.
 * The same write, the same report; the caller shows it with `ApprovalNotice`.
 */
export function decideApproval(rawRequest, { approverId, verdict, comment = '', directory }) {
  return recordDecision(normalizeRequest(rawRequest), {
    meId: approverId, verdict, comment, people: peopleMap(directory), directory,
  });
}

/** What a decision made from a list did, said where the row was. */
export function ApprovalNotice({ flash }) {
  const approvals = useStore(s => s.approvals);
  const directory = useStore(s => s.directory);
  const people = useMemo(() => peopleMap(directory), [directory]);
  if (!flash?.id) return null;
  const raw = (approvals || []).find(r => r.id === flash.id) || null;
  if (!raw) return null;
  return <FlashBanner flash={flash} request={normalizeRequest(raw)} people={people} named />;
}

/* ================================================================== *
 * The panel — My Workspace › Approvals
 * ================================================================== */

/**
 * `identity` is My Workspace's own tile and title, `menu` its centred menu and
 * `primary` its New button — the header stays the module's, and this panel
 * supplies what is the inbox's: the subtitle, the acting-as switch, the filter
 * row and the list.
 */
export function ApprovalsPanel({ identity, menu, primary }) {
  const { t, a } = useTheme();

  const approvals = useStore(s => s.approvals);
  const policies = useStore(s => s.approvalPolicies);
  const directory = useStore(s => s.directory);
  const queues = useStore(s => s.queues);
  const currentUser = useStore(s => s.currentUser);
  const tickets = useStore(s => s.tickets);
  const changes = useStore(s => s.changes);
  const courses = useStore(s => s.courses);

  const actingId = useActingAs();
  /* The chair is this panel's. Leaving the inbox gives it back. */
  useEffect(() => () => setActingAs(null), []);

  const [query, setQuery] = useState('');
  const [flash, setFlash] = useState(null);
  const bootstrapped = useRef(false);

  /* One header state: the filter values and the in-page query. The filter bar
   * is always on screen, so there is no state in which a filter is active
   * while its control is hidden.
   *
   * THE FIVE VIEWS ARE A FILTER. They were the old module's lens bar; the menu
   * row is My Workspace's now, so the view is one more value in this state
   * (`show`), drawn by `ViewPick` in the filter row. That is not bookkeeping:
   * it is why "Clear all" is on screen from the first paint, exactly as it is
   * on the desk with its "Assigned to me" default — the inbox opens narrowed to
   * "Awaiting me" and says so, and one press shows every request there is. */
  const [filters, setFilters] = useState(() => ({
    show: LENS_VALUES.includes(arrivingView) ? (arrivingView === 'all' ? [] : [arrivingView]) : ['mine'],
  }));
  useEffect(() => { arrivingView = null; }, []);
  const view = filters.show?.[0] || 'all';
  const setView = (next) => setFilters(f => ({ ...f, show: next === 'all' ? [] : [next] }));
  /* The view is a way of reading the inbox, so an inbox that is empty under it
   * is "your queue is clear", not "nothing matches". Only the other five count
   * as the reason a list is empty. */
  const activeFilters = Object.entries(filters).reduce((n, [k, v]) => n + (k === 'show' ? 0 : (v?.length || 0)), 0);
  const clearFilters = () => { setFilters({}); setQuery(''); };

  const meId = actingId || currentUser?.id || USR.ADMIN;
  const now = NOW.getTime();

  /* --- bootstrap (only when the service seed carried no running requests) --- */
  useEffect(() => {
    if (bootstrapped.current) return;
    if ((approvals || []).length > 0) return;
    if (!(policies || []).length) return;
    bootstrapped.current = true;
    const built = bootstrapRequests(
      policies, directory || [], queues || [],
      { tickets: tickets || [], changes: changes || [], courses: courses || [] },
      NOW.getTime(),
    );
    if (built.length) setCollection('approvals', built);
  }, [approvals, policies, directory, queues, tickets, changes, courses]);

  const people = useMemo(() => peopleMap(directory), [directory]);
  const all = useMemo(() => (approvals || []).map(normalizeRequest), [approvals]);

  /* The resting subtitle counts the WHOLE inbox, never the filtered view — a
   * headline number that moves when you filter is a number you cannot trust.
   * The view control carries the per-view counts, which do follow the filters. */
  const counts = useMemo(() => ({
    mine: all.filter(r => canDecide(r, meId, directory)).length,
    open: all.filter(r => r.state === 'awaiting').length,
  }), [all, meId, directory]);

  const overdue = useMemo(() => all.filter(r => isOverdue(r, now)), [all, now]);
  const unresolved = useMemo(
    () => all.filter(r => r.state === 'awaiting' && r.stages.some(s => s.approverIds.length === 0)),
    [all],
  );

  const targetTypes = useMemo(() => {
    const set = new Set(all.map(r => r.targetType).filter(Boolean));
    return Array.from(set);
  }, [all]);

  /* Everything except the view — so the view counts reflect the other filters
   * and the scoped search names the set it is actually searching. */
  const preView = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(r => {
      if (!passes(filters.state, r.state)) return false;
      if (!passes(filters.policy, r.policyId || null)) return false;
      if (!passes(filters.rule, currentRule(r))) return false;
      if (!passes(filters.waiting, waitingBuckets(r, meId, people, directory))) return false;
      if (!passes(filters.target, r.targetType || null)) return false;
      if (!q) return true;
      // Search layers ON TOP of the filters rather than replacing them.
      const hay = [
        r.subject, r.policyName, r.targetType,
        people.get(r.requesterId)?.name,
        ...r.stages.map(s => s.name),
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [all, filters, meId, query, people, directory]);

  const visible = useMemo(
    () => preView.filter(r => inLens(r, view, meId, directory)),
    [preView, view, meId, directory],
  );

  const grouped = useMemo(() => {
    const buckets = new Map(GROUPS.map(g => [g.key, []]));
    for (const r of visible) buckets.get(groupOf(r, meId, now, directory))?.push(r);
    for (const [key, list] of buckets) {
      list.sort((x, y) => {
        if (key === 'resolved') return (ms(y.resolvedAt) || 0) - (ms(x.resolvedAt) || 0);
        const dx = ms(x.stages[x.currentStage]?.dueAt) ?? Infinity;
        const dy = ms(y.stages[y.currentStage]?.dueAt) ?? Infinity;
        return dx - dy;
      });
    }
    return GROUPS.map(g => ({ ...g, items: buckets.get(g.key) || [] })).filter(g => g.items.length);
  }, [visible, meId, now, directory]);

  const flashRequest = flash?.id ? all.find(r => r.id === flash.id) || null : null;

  /* --- mutations ------------------------------------------------- */

  const onDecide = (request, verdict, comment) => {
    const said = recordDecision(request, { meId, verdict, comment, people, directory });
    if (said) setFlash(said);
  };

  const sweepOverdue = () => {
    for (const r of overdue) {
      const ctx = { ...(r.context || {}), directory: directory || [], queues: queues || [] };
      const next = applyTimeout(r, ctx, stampNow());
      if (next !== r) patchIn('approvals', r.id, next);
    }
    setFlash({ id: null, kind: 'swept', count: overdue.length });
  };

  const viewItems = useMemo(
    () => LENSES.map(l => ({ ...l, count: preView.filter(r => inLens(r, l.value, meId, directory)).length })),
    [preView, meId, directory],
  );
  const actingPerson = people.get(meId) || currentUser;
  const impersonating = !!currentUser && meId !== currentUser.id;

  /* Counts are computed over the WHOLE inbox, not the filtered view, so an
   * option tells you how many requests exist rather than how many survive the
   * filters already set — the latter reads as options vanishing as you work. */
  const FILTER_DEFS = useMemo(() => {
    const byState = optionCounts(all, r => r.state);
    const byPolicy = optionCounts(all, r => r.policyId || null);
    const byRule = optionCounts(all, r => currentRule(r));
    const byWaiting = optionCounts(all, r => waitingBuckets(r, meId, people, directory));
    const byTarget = optionCounts(all, r => r.targetType || null);

    return [
      {
        id: 'state', label: 'State', icon: CircleDot,
        options: REQUEST_STATES.map(s => ({
          value: s,
          label: statusMeta(s).label,
          dot: a(statusMeta(s).hue).dot,
          count: byState.get(s) || 0,
        })),
      },
      {
        id: 'policy', label: 'Policy', icon: Scale,
        options: (policies || []).map(p => ({ value: p.id, label: p.name, count: byPolicy.get(p.id) || 0 })),
      },
      {
        id: 'rule', label: 'Stage rule', icon: Users,
        options: STAGE_RULES.map(r => ({ value: r.rule, label: r.label, count: byRule.get(r.rule) || 0 })),
      },
      {
        id: 'waiting', label: 'Waiting on', icon: UserCheck,
        options: WAITING_ON.map(w => ({ value: w.value, label: w.label, count: byWaiting.get(w.value) || 0 })),
      },
      {
        id: 'target', label: 'Hangs off', icon: Layers,
        options: targetTypes.map(tt => ({
          value: tt,
          label: ENTITIES[targetMeta(tt).kind]?.label || tt,
          count: byTarget.get(tt) || 0,
        })),
      },
    ];
  }, [all, policies, targetTypes, meId, people, directory, a]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        {...identity}
        /* The subtitle always tells the truth about what is on screen: the
         * resting line when nothing narrows the inbox, "2 of 7 shown" when
         * something does — and the inbox opens on "Awaiting me", so it says so
         * from the first paint. */
        subtitle={subsetLabel(
          visible.length,
          all.length,
          `${counts.open} running · ${counts.mine} waiting on ${impersonating ? actingPerson?.name?.split(' ')[0] : 'you'}`,
        )}
        actions={
          <ActingAsControl
            people={directory || []}
            requests={all}
            actingId={meId}
            currentUser={currentUser}
            onPick={(id) => setActingAs(id === currentUser?.id ? null : id)}
          />
        }
        /* ONE MENU ROW. The centred control is My Workspace's menu, handed in. */
        nav={menu}
        primary={primary}
        filterBar={
          <FilterBar
            accent="amber"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <>
                <ScopedSearch
                  value={query}
                  onChange={setQuery}
                  /* Names its own scope so it can never be mistaken for the global
                     field in the bar above. */
                  scope={`${viewItems.find(l => l.value === view)?.count ?? all.length} approvals`}
                  accent="amber"
                />
                <ViewPick label="Show" items={viewItems} value={view} onChange={setView} accent="amber" />
              </>
            }
          />
        }
      />

      <PageBody>
        <div className="space-y-4">
          <div className="space-y-2">
            {impersonating && (
              <Banner accent="violet" icon={Users} title={`Viewing this inbox as ${actingPerson?.name}`} />
            )}

            {overdue.length > 0 && (
              <Banner accent="red" icon={Timer} title={`${overdue.length} request${overdue.length === 1 ? '' : 's'} past the stage due time`}>
                <Button size="xs" variant="solid" accent="red" icon={Zap} onClick={sweepOverdue}>
                  Run timeout policy on all {overdue.length}
                </Button>
              </Banner>
            )}

            {unresolved.length > 0 && (
              <Banner accent="orange" icon={TriangleAlert} title="A stage resolved to nobody">
                {unresolved.length} open request{unresolved.length === 1 ? ' has' : 's have'} a stage with no approver.
                Delegate someone in to unblock them.
              </Banner>
            )}

            {/* Deciding from a row can make it leave the current view. Say where
                it went rather than letting it vanish. */}
            {flash?.id && flashRequest && <FlashBanner flash={flash} request={flashRequest} people={people} named />}

            {flash?.kind === 'swept' && (
              <Banner accent="amber" icon={Sparkles} title="Timeout sweep complete">
                Applied each stage's own timeout action to {flash.count} overdue request{flash.count === 1 ? '' : 's'}.
              </Banner>
            )}
          </div>

          {grouped.length === 0 ? (
            <EmptyState
              icon={Stamp}
              title={emptyTitle(view, all.length, !!query.trim() || activeFilters > 0)}
              hint={emptyHint(view, all.length, policies?.length || 0, !!query.trim() || activeFilters > 0)}
              action={
                (query.trim() || activeFilters > 0)
                  ? <Button variant="soft" accent="amber" icon={Undo2} onClick={clearFilters}>Clear filters</Button>
                  : view !== 'all'
                    ? <Button variant="soft" accent="amber" icon={Layers} onClick={() => setView('all')}>Show everything</Button>
                    : null
              }
            />
          ) : (
            <div className="space-y-5">
              {grouped.map(group => (
                <div key={group.key}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <GroupLabel>{group.label}</GroupLabel>
                    <span className={cx('text-[11px] tabular-nums px-1.5 rounded-full', t.bgSubtle, t.textMuted)}>
                      {group.items.length}
                    </span>
                    <Divider className="flex-1" />
                  </div>
                  <div className={DENSITY.rowGap}>
                    {group.items.map(r => (
                      <RequestRow
                        key={r.id}
                        request={r}
                        people={people}
                        meId={meId}
                        now={now}
                        onOpen={() => openCard('approval', r.id)}
                        onDecide={onDecide}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PageBody>
    </div>
  );
}

function emptyTitle(lens, total, filtered) {
  if (filtered) return 'Nothing matches those filters';
  if (!total) return 'No approval requests yet';
  if (lens === 'mine') return 'Your approval queue is clear';
  if (lens === 'open') return 'Nothing is in flight';
  if (lens === 'approved') return 'Nothing has been approved yet';
  if (lens === 'rejected') return 'Nothing has been rejected';
  return 'Nothing here';
}

function emptyHint(lens, total, policyCount, filtered) {
  if (!total) {
    return policyCount
      ? ''
      : 'No approval policies are configured. Add one in Business Rules.';
  }
  if (filtered) return 'Clear a filter to bring requests back.';
  if (lens === 'mine') return '';
  return 'Try another lens.';
}

/* ================================================================== *
 * Acting-as — the demo needs to sit in more than one approver's chair
 * ================================================================== */

function ActingAsControl({ people, requests, actingId, currentUser, onPick }) {
  const { t, dark } = useTheme();
  const [open, setOpen] = useState(false);

  const withPending = useMemo(() => {
    const ids = new Set();
    for (const r of requests) {
      if (r.state !== 'awaiting') continue;
      for (const id of r.stages[r.currentStage]?.approverIds || []) ids.add(id);
    }
    return ids;
  }, [requests]);

  const acting = people.find(p => p.id === actingId) || currentUser;
  // Only people who can still be given work (W17.2); whoever's chair you are
  // in now stays listed so the switch never hides where you are.
  const candidates = offerable(people, [actingId]).filter(p => withPending.has(p.id));
  // Whose inbox you are in is this screen's top-level switch. Off its default it
  // wears the module's gradient tint — the same "you are somewhere other than
  // home" treatment v1 gave an active nav item.
  const impersonating = !!currentUser && actingId !== currentUser.id;

  return (
    <div className="relative">
      {/* One band, one control height: the chair-switcher condenses to a single
          line rather than stacking a label over a name at twice the height. */}
      <button
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-label={`Acting as ${acting?.name || 'unknown'}`}
        title={`Acting as ${acting?.name || 'unknown'}`}
        /* THE NAME AND THE CHEVRON GIVE WAY BEFORE THE ROW DOES. This control
         * shares band 1 right with My Workspace's New button now, and that
         * track is 150px wide below 1440 — the two together have to fit it or
         * they spill onto the menu. Narrow, it is the avatar alone; the tint,
         * the banner under the header and the label still say whose chair. */
        className={cx('flex items-center gap-1.5 px-[2px] min-[1440px]:pl-1 min-[1440px]:pr-2 rounded-lg border transition-colors flex-shrink-0', CONTROL_H,
          impersonating ? tint(TINT_KEY, dark) : cx(t.bgCard, t.borderLight, t.bgHover))}
      >
        <Avatar name={acting?.name} size="md" />
        <span className={cx('text-xs font-medium truncate max-w-[6rem] hidden min-[1440px]:block', t.text)}>
          {(acting?.name || 'Unknown').split(' ')[0]}
        </span>
        <ChevronDown size={ICON.sm} className={cx('flex-shrink-0 hidden min-[1440px]:block', t.textMuted)} />
      </button>
      <Menu open={open} onClose={() => setOpen(false)} align="right" width="w-72">
        <MenuLabel>Approvers with a pending decision</MenuLabel>
        {candidates.length === 0 && (
          <p className={cx('px-3 py-2 text-xs', t.textMuted)}>Nobody has a pending decision right now.</p>
        )}
        {candidates.map(p => (
          <MenuItem
            key={p.id}
            icon={UserCheck}
            accent="amber"
            label={p.name}
            hint={`${p.title || 'Employee'} · ${requests.filter(r => canDecide(r, p.id, people)).length} awaiting`}
            selected={p.id === actingId}
            onClick={() => { onPick(p.id); setOpen(false); }}
          />
        ))}
        <MenuDivider />
        <MenuItem
          icon={Undo2}
          label={`Back to ${currentUser?.name || 'me'}`}
          hint="Your own inbox"
          selected={actingId === currentUser?.id}
          onClick={() => { onPick(currentUser?.id); setOpen(false); }}
        />
      </Menu>
    </div>
  );
}

/* ================================================================== *
 * List row
 * ================================================================== */

function RequestRow({ request, people, meId, now, onOpen, onDecide }) {
  const { t } = useTheme();
  const directory = useStore(s => s.directory);
  const stage = request.stages[request.currentStage];
  const p = progress(request, directory);
  const late = isOverdue(request, now);
  const mine = canDecide(request, meId, directory);
  const requester = people.get(request.requesterId);
  const approverNames = (stage?.approverIds || []).map(id => people.get(id)?.name || id);

  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };

  return (
    <ListRow
      accent={late ? 'red' : 'amber'}
      icon={late ? Timer : Stamp}
      alert={late}
      onClick={onOpen}
      title={request.subject}
      meta={
        <>
          {requester && <Avatar name={requester.name} size="sm" />}
          {request.state === 'awaiting'
            ? <AvatarStack names={approverNames} max={3} size="sm" />
            : <StatusPill status={request.state} />}
          {mine ? (
            <>
              {/* ListRow opens on Enter and Space from anywhere inside it, so a
                  key pressed ON a button has to stop here or it opens the card
                  instead of deciding. */}
              <Button size="xs" variant="solid" accent="emerald" icon={Check} onKeyDown={(e) => e.stopPropagation()}
                onClick={stop(() => onDecide(request, 'approved', ''))}>Approve</Button>
              <Button size="xs" variant="soft" accent="red" icon={X} onKeyDown={(e) => e.stopPropagation()}
                onClick={stop(() => onDecide(request, 'rejected', ''))}>Reject</Button>
            </>
          ) : (
            <ChevronRight size={ICON.base} className={t.textMuted} />
          )}
        </>
      }
    >
      <div className="flex items-center gap-1.5 flex-wrap mt-1">
        <TargetChip request={request} />
        <PolicyChip request={request} />
        <StageDots request={request} />
        <span className={cx('text-[11px]', t.textMuted)}>
          Stage {p.stageNumber} of {p.totalStages}
          {request.state === 'awaiting' && ` · ${p.approvals} of ${p.need} approved`}
          {stage?.name ? ` · ${stage.name}` : ''}
        </span>
        <DueChip request={request} now={now} />
      </div>
    </ListRow>
  );
}

/** Pipeline pips — how far along the ladder this request is, at a glance. */
function StageDots({ request }) {
  const { t, a } = useTheme();
  return (
    <span className="inline-flex items-center gap-0.5" title={request.stages.map(s => `${s.name}: ${s.state}`).join(' → ')}>
      {request.stages.map((s, i) => {
        const isCurrent = i === request.currentStage && request.state === 'awaiting';
        const c = a(stageHue(s, i === request.currentStage, request.state));
        return (
          <span
            key={s.id}
            className={cx('h-1.5 rounded-full', isCurrent ? 'w-4' : 'w-2.5',
              s.state === 'pending' && !isCurrent ? t.rule : c.dot)}
          />
        );
      })}
    </span>
  );
}

function DueChip({ request, now }) {
  const { t } = useTheme();
  if (request.state !== 'awaiting') {
    return (
      <span className={cx('text-[11px]', t.textMuted)}>
        {request.state === 'approved' ? 'Approved' : request.state === 'rejected' ? 'Rejected' : 'Closed'} {ago(request.resolvedAt, now)}
      </span>
    );
  }
  const due = ms(request.stages[request.currentStage]?.dueAt);
  if (due == null) return <Chip accent="slate" icon={Clock}>No stage clock</Chip>;
  const late = due < now;
  return (
    <Chip accent={late ? 'red' : 'gray'} icon={late ? TriangleAlert : Clock}
      title={`Stage due ${stamp(request.stages[request.currentStage]?.dueAt)}`}>
      {late ? `Overdue by ${span(now - due)}` : `Due in ${span(due - now)}`}
    </Chip>
  );
}

/**
 * The record a request hangs off, as a chip on a list row. It is a link: the
 * record opens as its own card over the inbox, and Close comes back here. It
 * used to navigate to the record's module and leave the reader there.
 */
function TargetChip({ request }) {
  const meta = targetMeta(request.targetType);
  const pool = useStore(s => (meta.collection ? s[meta.collection] : null));
  const record = meta.collection && request.targetId
    ? (pool || []).find(r => r.id === request.targetId) || null
    : null;
  const label = record?.reference || record?.title || record?.name
    || (request.targetId ? request.targetId : ENTITIES[meta.kind]?.label || request.targetType || 'record');

  if (!record || !meta.card) {
    return (
      <Chip accent={entityHue(meta.kind)} icon={meta.icon}
        title={request.targetId ? 'Linked record is not in this instance' : 'No linked record'}>
        {ENTITIES[meta.kind]?.label || request.targetType || 'Record'}
      </Chip>
    );
  }
  return (
    <button
      onClick={(e) => { e.stopPropagation(); openCard(meta.card, record.id); }}
      onKeyDown={(e) => e.stopPropagation()}
      className="inline-flex min-w-0 max-w-full"
      title={`Open ${label}`}
    >
      <Chip accent={entityHue(meta.kind)} icon={meta.icon} className="hover:underline">
        {label}
      </Chip>
    </button>
  );
}

/** The policy that raised the request. A link when the policy is still on file. */
function PolicyChip({ request }) {
  const policies = useStore(s => s.approvalPolicies);
  const label = request.policyName || request.policyId || 'No policy on record';
  const known = !!request.policyId && (policies || []).some(p => p.id === request.policyId);
  if (!known) {
    return <Chip accent="slate" icon={Scale} title={`Policy: ${label}`}>{label}</Chip>;
  }
  return (
    <button
      onClick={(e) => { e.stopPropagation(); openCard('policy', request.policyId); }}
      onKeyDown={(e) => e.stopPropagation()}
      className="inline-flex min-w-0 max-w-full"
      title={`Open the policy: ${label}`}
    >
      <Chip accent="slate" icon={Scale} className="hover:underline">{label}</Chip>
    </button>
  );
}

/**
 * WHAT THIS DECIDES — the record the request hangs off, as a row in the card.
 *
 * An approver's first question is "approve what?", and the answer is another
 * record. It is on the card on arrival and it opens in the frame, so reading
 * the ticket behind a spend request costs one click and the back link returns.
 */
function TargetRow({ request }) {
  const { t } = useTheme();
  const meta = targetMeta(request.targetType);
  const pool = useStore(s => (meta.collection ? s[meta.collection] : null));
  const record = meta.collection && request.targetId
    ? (pool || []).find(r => r.id === request.targetId) || null
    : null;
  const noun = ENTITIES[meta.kind]?.label || request.targetType || 'Record';

  if (!record) {
    return (
      <p className={cx('text-xs', t.textMuted)}>
        {request.targetId
          ? `The ${noun.toLowerCase()} this request hangs off is not in this workspace.`
          : 'This request hangs off no record.'}
      </p>
    );
  }
  return (
    <ListRow
      accent={entityHue(meta.kind)}
      icon={meta.icon}
      title={record.title || record.name || record.subject || record.reference || record.id}
      subtitle={[noun, record.key || null].filter(Boolean).join(' · ')}
      onClick={meta.card ? () => openCard(meta.card, record.id) : undefined}
      meta={record.status ? <StatusPill status={record.status} /> : null}
    />
  );
}

/* ================================================================== *
 * The approval card
 *
 * The ticket card's anatomy (docs/playbooks/phase3-build.md §1): a tinted
 * header that identifies the request, a strip that says where it stands, a
 * read-first body in stacked blocks — what it decides, the stage ladder, why
 * the policy applied — and a footer that holds THE DECISION.
 *
 * The decision used to be a panel at the bottom of the scroll, under a ladder
 * that grows with every stage, and Delegate opened a second dialog on top of
 * the card — the one nested dialog in the cluster, and the one that a real
 * mouse press could not complete (audit fault 5). Both are in the footer now,
 * which never scrolls: a comment, Delegate as a picker that opens in the card,
 * Reject and Approve.
 * ================================================================== */

export function ApprovalCard({ id, onClose }) {
  const approvals = useStore(s => s.approvals);
  const raw = (approvals || []).find(r => r.id === id) || null;
  if (!raw) return <CardMissing kind="approval" id={id} />;
  return <ApprovalRecord key={raw.id} raw={raw} onClose={onClose} />;
}

function ApprovalRecord({ raw, onClose }) {
  const { t } = useTheme();
  const policies = useStore(s => s.approvalPolicies);
  const directory = useStore(s => s.directory);
  const queues = useStore(s => s.queues);
  const currentUser = useStore(s => s.currentUser);
  const actingId = useActingAs();

  /* THE CARD READS THE REQUEST AS IT STANDS TODAY (W17.3). Approvers were
   * frozen on when it started; anyone suspended or deprovisioned since is taken
   * off the stages still to run and listed as skipped, so the counts, the
   * approver lines and who may decide all agree. A decision made here writes
   * that view, which is how the skip is kept on the record. */
  const request = useMemo(
    () => skipInactive(normalizeRequest(raw), directory || [], stampNow()),
    [raw, directory],
  );
  const people = useMemo(() => peopleMap(directory), [directory]);
  const policy = (policies || []).find(p => p.id === request.policyId) || null;
  const nobodyLeft = hasNobodyToDecide(request, directory || []);
  const meId = actingId || currentUser?.id || USR.ADMIN;
  const now = NOW.getTime();

  const [comment, setComment] = useState('');
  const [openStages, setOpenStages] = useState({});
  const [showTrace, setShowTrace] = useState(true);
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    if (flash?.toIndex != null) setOpenStages(o => ({ ...o, [flash.toIndex]: true }));
  }, [flash]);

  const p = progress(request, directory || []);
  const mine = canDecide(request, meId, directory || []);
  const late = isOverdue(request, now);
  const stage = request.stages[request.currentStage];
  const requester = people.get(request.requesterId);
  const actor = people.get(meId) || currentUser;

  const submit = (verdict) => {
    const said = recordDecision(request, { meId, verdict, comment: comment.trim(), people, directory: directory || [] });
    if (said) setFlash(said);
    setComment('');
  };
  const timeout = () => {
    const said = runTimeout(request, { directory, queues });
    if (said) setFlash(said);
  };
  const delegate = (toId) => setFlash(recordDelegation(request, { meId, toId, people }));

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={late ? 'red' : 'amber'}
      size="modalLg"
      icon={Stamp}
      title={request.subject}
      /* Identity, once: the policy that raised it, when, and who asked. Nothing
         below reprints any of it. */
      subtitle={<>
        {`${request.policyName || request.policyId || 'No policy on record'} · raised ${ago(request.createdAt, now)} by `}
        <PersonLink id={request.requesterId} name={requester?.name || 'unknown requester'} />
        <PersonStatusMark person={requester} className="ml-1" />
      </>}
      bodyClassName="p-0"
      footer={
        <DecisionFooter
          request={request}
          mine={mine}
          actor={actor}
          meId={meId}
          people={people}
          directory={directory || []}
          comment={comment}
          setComment={setComment}
          onSubmit={submit}
          onDelegate={delegate}
          onClose={onClose}
        />
      }
    >
      {/* ---------- WHERE IT STANDS ---------- */}
      <div className={cx('px-5 py-2.5 border-b flex items-center gap-2 flex-wrap', t.border, t.bgSubtle)}>
        <StatusPill status={request.state} />
        <StageDots request={request} />
        <span className={cx('text-xs', t.textSecondary)}>
          Stage {p.stageNumber} of {p.totalStages}
          {request.state === 'awaiting' && ` · ${p.approvals} of ${p.need} approved`}
          {stage?.name ? ` · ${stage.name}` : ''}
        </span>
        <DueChip request={request} now={now} />
        <span className="ml-auto flex items-center gap-1.5 min-w-0">
          <span className={cx('text-xs', t.textMuted)}>Raised by</span>
          <Avatar name={requester?.name || request.requesterId || 'Unknown'} size="md" />
        </span>
      </div>

      <div className={cx(DENSITY.modalBodyPad, 'space-y-4')}>
        <FlashBanner flash={flash} request={request} people={people} />

        {late && (
          <Banner accent="red" icon={Timer} title={`This stage is ${span(now - (ms(stage?.dueAt) || now))} past due`}>
            <div className="flex flex-wrap items-center gap-2">
              <span>
                On timeout this stage will <strong className={t.text}>{timeoutLabel(stage || {}).toLowerCase()}</strong>
                {stage?.onTimeout === 'escalate' && stage?.escalateTo
                  ? ` — to ${describeApprover(stage.escalateTo, { directory, queues })}`
                  : ''}.
              </span>
              <Button size="xs" variant="solid" accent="red" icon={Zap} onClick={timeout}>
                Run timeout policy now
              </Button>
            </div>
          </Banner>
        )}

        {nobodyLeft && (
          <Banner accent="orange" icon={TriangleAlert} title="Nobody is left to decide this stage">
            Everyone it named has left, so it waits rather than approving itself.
            {' '}Delegate someone in, or change the policy, to move it on.
          </Banner>
        )}

        {!nobodyLeft && stage && stage.approverIds.length === 0 && request.state === 'awaiting' && (
          <Banner accent="orange" icon={TriangleAlert} title="This stage resolved to nobody">
            {(stage.approvers || []).map(sp => describeApprover(sp, { directory, queues })).join(', ') || 'The approver spec'}
            {' '}matched no one in the directory. Delegate someone in to unblock it.
          </Banner>
        )}

        {/* ---------- WHAT IT DECIDES ---------- */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <GroupLabel>What this decides</GroupLabel>
            <Divider className="flex-1" />
          </div>
          <TargetRow request={request} />
        </div>

        {/* ---------- THE LADDER ---------- */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <GroupLabel>Stage ladder</GroupLabel>
            <span className={cx('text-[11px]', t.textMuted)}>
              {request.stages.length} stage{request.stages.length === 1 ? '' : 's'} · on rejection this policy {(request.onReject || 'stop') === 'stop' ? 'stops' : 'keeps going'}
            </span>
          </div>
          <StageLadder
            request={request}
            people={people}
            directory={directory}
            queues={queues}
            meId={meId}
            now={now}
            flash={flash}
            openStages={openStages}
            onToggle={(i) => setOpenStages(o => ({ ...o, [i]: !(o[i] ?? (i === request.currentStage)) }))}
          />
        </div>

        {/* ---------- WHY IT EXISTS ---------- */}
        <div>
          <div
            role="button"
            tabIndex={0}
            aria-expanded={showTrace}
            onClick={() => setShowTrace(v => !v)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowTrace(v => !v); } }}
            className={cx('w-full flex items-center gap-2 mb-2 cursor-pointer', t.textSecondary)}
          >
            {showTrace ? <ChevronDown size={ICON.base} /> : <ChevronRight size={ICON.base} />}
            <GroupLabel>Why this approval exists</GroupLabel>
            <Divider className="flex-1" />
          </div>
          {showTrace && <PolicyTrace policy={policy} request={request} />}
        </div>

        {/* ---------- COMMENTS (W17.9) — last in the scroll ---------- */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <GroupLabel>Comments</GroupLabel>
            <Divider className="flex-1" />
          </div>
          <CommentThread kind="approval" id={request.id} accent="amber" />
        </div>
      </div>
    </Modal>
  );
}

/**
 * The demo moment: make the advance legible rather than a silent re-render.
 *
 * `named` is for a LIST. A decision taken from a row can move that row out of
 * the view being read, so the banner names the request it is about and offers
 * the card — the row never just vanishes. Inside the card the request is the
 * card, and naming it again would be the title twice.
 */
function flashParts(flash, request, people) {
  if (flash.kind === 'delegated') {
    return { accent: 'violet', icon: UserPlus, title: `${flash.to} was delegated into this stage`, body: null };
  }
  if (flash.kind === 'recorded') {
    const stage = request.stages[request.currentStage];
    const tally = stageTally(stage || { decisions: [], approverIds: [], rule: 'all' });
    return {
      accent: flash.verdict === 'approved' ? 'emerald' : 'amber',
      icon: CheckCheck,
      title: `${flash.by}'s ${flash.verdict === 'approved' ? 'approval' : 'rejection'} is recorded — the stage is still open`,
      body: `“${flash.fromStage}” has ${tally.approved} of ${tally.need} approval${tally.need === 1 ? '' : 's'}.`,
    };
  }
  if (flash.kind === 'escalated') {
    const names = (flash.added || []).map(id => people.get(id)?.name || id);
    return {
      accent: names.length ? 'amber' : 'orange',
      icon: Zap,
      title: 'Timeout policy applied',
      body: names.length
        ? `${names.join(', ')} ${names.length === 1 ? 'was' : 'were'} added as an escalation approver. The stage clock has been reset.`
        : flash.resolvedCount
          ? `The escalation target (${flash.escalateTo}) was already on this stage. The stage clock has been reset.`
          : `The escalation target (${flash.escalateTo || 'none configured'}) resolved to nobody. The stage clock has been reset.`,
    };
  }
  if (flash.kind === 'advanced') {
    const waiting = (request.stages[flash.toIndex]?.approverIds || []).map(id => people.get(id)?.name || id).join(', ') || 'nobody';
    return {
      accent: 'emerald',
      icon: ArrowRight,
      title: `“${flash.fromStage}” cleared — now at “${flash.toStage}”`,
      body: `Stage ${flash.toIndex + 1} of ${request.stages.length} is waiting on ${waiting}.`,
    };
  }
  if (flash.kind === 'approved') return { accent: 'emerald', icon: CircleCheck, title: 'Fully approved', body: null };
  if (flash.kind === 'rejected') return { accent: 'red', icon: CircleX, title: 'Rejected', body: null };
  return null;
}

function FlashBanner({ flash, request, people, named = false }) {
  const { t } = useTheme();
  const parts = flash ? flashParts(flash, request, people) : null;
  if (!parts) return null;
  return (
    <Banner accent={parts.accent} icon={parts.icon} title={parts.title}>
      {parts.body}
      {named && (
        <span className="flex items-center gap-2 mt-1 min-w-0">
          <span className={cx('truncate', t.text)}>{request.subject}</span>
          <Button size="xs" variant="outline" onClick={() => openCard('approval', request.id)}>Open it</Button>
        </span>
      )}
    </Banner>
  );
}

/* ------------------------------------------------------------------ *
 * Ladder
 * ------------------------------------------------------------------ */

function StageLadder({ request, people, directory, queues, meId, now, flash, openStages, onToggle }) {
  return (
    <div>
      {request.stages.map((stage, i) => (
        <StageCard
          key={stage.id}
          stage={stage}
          index={i}
          isLast={i === request.stages.length - 1}
          request={request}
          people={people}
          directory={directory}
          queues={queues}
          meId={meId}
          now={now}
          justArrived={flash?.toIndex === i && (flash?.kind === 'advanced' || flash?.kind === 'escalated' || flash?.kind === 'delegated')}
          open={openStages[i] ?? (i === request.currentStage)}
          onToggle={() => onToggle(i)}
        />
      ))}
    </div>
  );
}

function StageCard({ stage, index, isLast, request, people, directory, queues, meId, now, justArrived, open, onToggle }) {
  const { t, a } = useTheme();
  const isCurrent = index === request.currentStage && request.state === 'awaiting';
  const hue = stageHue(stage, index === request.currentStage, request.state);
  const c = a(hue);
  const tally = stageTally(stage);
  const specs = (stage.approvers || []).map(sp => describeApprover(sp, { directory, queues }));
  const skips = stage.skipped || [];

  return (
    <div className="flex gap-3">
      {/* rail: node + connector, drawn like a pipeline */}
      <div className="flex flex-col items-center flex-shrink-0 w-7">
        <span className={cx('w-7 h-7 rounded-full flex items-center justify-center border-2 flex-shrink-0',
          stage.state === 'approved' ? cx(c.solid, 'border-transparent', 'text-white')
            : stage.state === 'rejected' ? cx(c.solid, 'border-transparent', 'text-white')
            : isCurrent ? cx(c.softStrong, c.borderStrong, c.fg)
            : cx(t.bgSubtle, 'border-transparent', t.textMuted))}>
          {stage.state === 'approved' ? <Check size={ICON.base} />
            : stage.state === 'rejected' ? <X size={ICON.base} />
            : <span className="text-[11px] font-semibold tabular-nums">{index + 1}</span>}
        </span>
        {!isLast && <span className={cx('w-px flex-1 min-h-6', stage.state === 'approved' ? c.dot : t.rule)} />}
      </div>

      <div className="flex-1 min-w-0 pb-3">
        <div className={cx('rounded-xl border transition-colors',
          isCurrent ? cx(c.soft, c.borderStrong, 'border-2') : cx(t.bgCard, t.borderLight),
          justArrived && 'shadow-lg')}>
          <button onClick={onToggle} className="w-full flex items-center gap-2 px-3 py-2 text-left">
            {open ? <ChevronDown size={ICON.base} className={t.textMuted} /> : <ChevronRight size={ICON.base} className={t.textMuted} />}
            <span className="flex-1 min-w-0">
              <span className={cx('text-sm font-medium block truncate', t.text)}>{stage.name}</span>
              <span className={cx('text-[11px] block truncate', t.textMuted)}>
                {stageRuleLabel(stage)}
                {stage.state === 'awaiting' && ` · ${tally.approved} of ${tally.need} approved`}
                {stage.timedOut && ' · resolved by timeout'}
                {stage.escalated && ' · escalated'}
              </span>
            </span>
            {justArrived && <Chip accent="emerald" icon={Sparkles}>now open</Chip>}
            {stage.state === 'awaiting' && stage.dueAt && (
              <Chip accent={ms(stage.dueAt) < now ? 'red' : 'gray'} icon={Clock}>
                {ms(stage.dueAt) < now ? `overdue ${span(now - ms(stage.dueAt))}` : `due in ${span(ms(stage.dueAt) - now)}`}
              </Chip>
            )}
            <StatusPill status={stage.state === 'pending' ? 'todo' : stage.state} />
          </button>

          {/* Who this stage passed over, in words, open or folded — a skip is
              the thing a reader most needs to see on a stage not yet reached. */}
          {skips.length > 0 && (
            <div className={cx('px-3 pb-2 space-y-1', !open && 'pt-0')}>
              {skips.map(x => <SkipLine key={x.personId} skip={x} people={people} />)}
            </div>
          )}

          {open && (
            <div className={cx('border-t px-3 py-2.5 space-y-2', t.borderLight)}>
              {specs.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cx('text-[11px]', t.textMuted)}>Policy asks for</span>
                  <ChipGroup items={specs} accent="slate" icon={Users} max={3} />
                </div>
              )}

              {stage.approverIds.length === 0 ? (
                <p className={cx('text-xs flex items-center gap-1.5', t.textMuted)}>
                  <TriangleAlert size={ICON.sm} />
                  {skips.length ? ' Nobody is left to decide this stage.' : ' No approver resolved for this stage.'}
                </p>
              ) : (
                <div className="space-y-1">
                  {stage.approverIds.map(id => (
                    <ApproverLine
                      key={id}
                      person={people.get(id)}
                      personId={id}
                      decision={decisionOf(stage, id)}
                      isMe={id === meId}
                      active={isCurrent}
                      delegatedBy={(stage.delegations || []).find(d => d.toId === id)}
                      people={people}
                      now={now}
                    />
                  ))}
                </div>
              )}

              {stage.state === 'awaiting' && stage.startedAt && (
                <p className={cx('text-[11px]', t.textMuted)}>
                  Opened {ago(stage.startedAt, now)} · on timeout: {timeoutLabel(stage).toLowerCase()}
                  {stage.onTimeout === 'escalate' && stage.escalateTo
                    ? ` to ${describeApprover(stage.escalateTo, { directory, queues })}`
                    : ''}
                </p>
              )}
              {stage.resolvedAt && (
                <p className={cx('text-[11px]', t.textMuted)}>
                  {stage.state === 'approved' ? 'Cleared' : 'Failed'} {ago(stage.resolvedAt, now)} · {stamp(stage.resolvedAt)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** "Devon Okafor was skipped: deprovisioned" — one approver the stage left out, and why. */
function SkipLine({ skip, people }) {
  const { t } = useTheme();
  const person = people.get(skip.personId);
  const name = person?.name || skip.personId;
  const why = (PERSON_STATUS_META[skip.status]?.label || skip.status || 'not active').toLowerCase();
  return (
    <p className={cx('text-xs flex items-center gap-1.5 flex-wrap', t.textSecondary)}>
      <Ban size={ICON.sm} className={t.textMuted} />
      <span>
        <PersonLink id={skip.personId} name={name} className="font-medium" /> was skipped: {why}
      </span>
    </p>
  );
}

function ApproverLine({ person, personId, decision, isMe, active, delegatedBy, people, now }) {
  const { t, a } = useTheme();
  const verdictHue = decision ? (decision.verdict === 'approved' ? 'emerald' : 'red') : active ? 'amber' : 'gray';
  const c = a(verdictHue);
  const name = person?.name || personId;

  return (
    <div className={cx('flex items-start gap-2.5 rounded-lg px-2 py-1.5', decision ? c.soft : t.bgSubtle)}>
      <Avatar name={name} size="md" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* An approver is a person with a card (playbook §9). The line also
              carries their verdict, so this is "who decided" as well. */}
          <PersonLink id={personId} name={name} className="text-sm font-medium truncate" />
          {/* Someone who decided and has left since: their verdict stands, and
              the line says they are no longer active. */}
          <PersonStatusMark person={person} />
          {isMe && <Chip accent="violet">you</Chip>}
          <span className={cx('text-[11px] truncate', t.textMuted)}>{person?.title || 'Not in directory'}</span>
          {delegatedBy && (
            <Chip accent="violet" icon={CornerDownRight} title={`Delegated by ${people.get(delegatedBy.fromId)?.name || delegatedBy.fromId}`}>
              delegated by <PersonLink id={delegatedBy.fromId} name={people.get(delegatedBy.fromId)?.name?.split(' ')[0] || 'someone'} />
            </Chip>
          )}
        </div>
        {decision?.comment && (
          <p className={cx('text-xs mt-0.5 leading-relaxed', t.textSecondary)}>“{decision.comment}”</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
        <span className={cx('inline-flex items-center gap-1 text-[11px] font-medium', c.fg)}>
          {decision
            ? (decision.verdict === 'approved' ? <CircleCheck size={ICON.sm} /> : <CircleX size={ICON.sm} />)
            : active ? <Hourglass size={ICON.sm} /> : <CircleDot size={ICON.sm} />}
          {decision ? (decision.verdict === 'approved' ? 'Approved' : 'Rejected') : active ? 'Waiting' : 'Not yet asked'}
        </span>
        {decision?.at && (
          <span className={cx('text-[10px]', t.textMuted)} title={stamp(decision.at)}>{ago(decision.at, now)}</span>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Why this applied — the live explain() trace
 * ------------------------------------------------------------------ */

function PolicyTrace({ policy, request }) {
  const { t } = useTheme();
  const ctx = request.context || {};
  const trace = useMemo(() => (policy ? explain(policy.appliesWhen, ctx) : null), [policy, ctx]);

  if (!policy) {
    return (
      <Banner accent="slate" icon={Info} title="The policy behind this request is not in this instance">
        The request records it as <strong className={t.text}>{request.policyName || request.policyId || 'unknown'}</strong>.
      </Banner>
    );
  }

  const rowCount = countRows(policy.appliesWhen);

  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-2')}>
      <div className="flex items-start gap-2">
        <Scale size={ICON.md} className={t.textMuted} />
        <div className="min-w-0">
          {/* The policy is a record with a card of its own. It was a name nothing
              could follow — the only way to Business Rules was the sidebar. */}
          <button onClick={() => openCard('policy', policy.id)} title={`Open the policy: ${policy.name}`}
            className={cx('text-sm text-left hover:underline', t.text)}>
            {policy.name}
          </button>
          <p className={cx('text-xs', t.textSecondary)}>{policy.description || summarize(policy.appliesWhen)}</p>
        </div>
      </div>
      <div className={cx('rounded-lg border p-2', t.bgSubtle, t.borderLight)}>
        {rowCount === 0
          ? <p className={cx('text-xs', t.textMuted)}>This policy has no conditions.</p>
          : <TraceNode node={trace} />}
      </div>
    </Card>
  );
}

function TraceNode({ node }) {
  const { t, a } = useTheme();
  if (!node) return null;
  const c = a(node.matched ? 'emerald' : 'red');

  if (node.kind === 'group') {
    return (
      <div className={cx('min-w-0', node.depth > 0 && 'mt-1')}>
        <div className="flex items-center gap-1.5">
          <span className={cx('text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded', c.soft, c.fgOnSoft)}>
            {node.match === 'any' ? 'any of' : 'all of'}
          </span>
          {node.matched
            ? <CircleCheck size={ICON.sm} className={c.fg} />
            : <CircleX size={ICON.sm} className={c.fg} />}
        </div>
        <div className={cx('mt-1 pl-2 border-l space-y-1', t.borderLight)}>
          {(node.rows || []).map((child, i) => <TraceNode key={i} node={child} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-1.5 min-w-0">
      {node.matched
        ? <CircleCheck size={ICON.sm} className={cx(c.fg, 'mt-0.5 flex-shrink-0')} />
        : <CircleX size={ICON.sm} className={cx(c.fg, 'mt-0.5 flex-shrink-0')} />}
      <span className="min-w-0">
        <span className={cx('text-xs', t.text)}>{node.label}</span>
        <span className={cx('text-[11px] ml-1.5', t.textMuted)}>
          (actual: {formatActual(node.actual)})
        </span>
      </span>
    </div>
  );
}

function formatActual(v) {
  if (v == null) return 'not set';
  if (Array.isArray(v)) return v.length ? v.join(', ') : 'empty';
  if (typeof v === 'object') return JSON.stringify(v);
  if (v === '') return 'empty';
  return String(v);
}

/* ------------------------------------------------------------------ *
 * Deciding — the card's footer
 * ------------------------------------------------------------------ */

/**
 * Why the decision is not this person's to make, in one sentence. Gate by state
 * rather than showing a disabled Approve button — and always say why, because
 * "the button is missing" is not an explanation.
 */
function standingSentence(request, meId, people) {
  const stage = request.stages[request.currentStage];
  const mineAlready = stage ? decisionOf(stage, meId) : null;

  if (request.state !== 'awaiting') {
    const last = request.stages.flatMap(s => s.decisions).slice(-1)[0];
    return {
      hue: request.state === 'approved' ? 'emerald' : 'slate',
      icon: request.state === 'approved' ? CircleCheck : Ban,
      text: `This request is ${request.state} · resolved ${stamp(request.resolvedAt)}`
        + (last ? ` · last decision by ${people.get(last.approverId)?.name || last.approverId}` : ''),
    };
  }
  if (mineAlready) {
    return {
      hue: mineAlready.verdict === 'approved' ? 'emerald' : 'red',
      icon: CheckCheck,
      text: `You already ${mineAlready.verdict} this stage · it still needs ${stageNeed(stage)} of its ${stage.approverIds.length} approvers`,
    };
  }
  const waiting = (stage?.approverIds || []).map(id => people.get(id)?.name || id).join(', ') || 'nobody';
  return {
    hue: 'slate',
    icon: Users,
    text: `“${stage?.name || 'This stage'}” is not yours to decide · waiting on ${waiting}`,
  };
}

/**
 * THE DECISION, in the one part of the card that never scrolls.
 *
 * When it is yours: a comment, Delegate, Reject, Approve — in that order, so
 * the reason is written before the verdict it explains. When it is not, the
 * same footer says why in a sentence and still offers Delegate, because
 * handing a stuck stage to someone who can decide is how it gets unstuck.
 */
function DecisionFooter({ request, mine, actor, meId, people, directory, comment, setComment, onSubmit, onDelegate, onClose }) {
  const { t, a } = useTheme();
  const open = request.state === 'awaiting';

  if (!mine) {
    const why = standingSentence(request, meId, people);
    const Mark = why.icon;
    return (
      <div className="w-full flex items-center gap-2 min-w-0">
        <Mark size={ICON.md} className={cx('flex-shrink-0', a(why.hue).fg)} />
        <span className={cx('flex-1 min-w-0 text-xs truncate', t.textSecondary)} title={why.text}>{why.text}</span>
        {open && <DelegatePicker request={request} directory={directory} meId={meId} onPick={onDelegate} />}
        <Button variant="outline" onClick={onClose}>Close</Button>
      </div>
    );
  }

  return (
    <div className="w-full flex items-center gap-2 min-w-0">
      <span className="flex-shrink-0" title={`Deciding as ${actor?.name || meId}`}>
        <Avatar name={actor?.name || meId} size="md" />
      </span>
      <Input
        accent="amber"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        aria-label={`Comment as ${actor?.name || meId}`}
        title="Optional. The requester sees it as the reason on a rejection."
        placeholder={`Comment as ${String(actor?.name || meId).split(' ')[0]} (optional)`}
        className="flex-1 min-w-0"
      />
      <DelegatePicker request={request} directory={directory} meId={meId} onPick={onDelegate} />
      <Button variant="soft" accent="red" icon={X} className="flex-shrink-0" onClick={() => onSubmit('rejected')}>Reject</Button>
      <Button variant="solid" accent="emerald" icon={Check} className="flex-shrink-0" onClick={() => onSubmit('approved')}>Approve</Button>
    </div>
  );
}

/**
 * Delegate — a people picker that opens IN the card.
 *
 * It was a second dialog. Dialogs are portalled to <body>, so a press on a
 * person in it was a press outside the approval card, which closed on
 * mousedown and took the picker with it before the click landed (audit
 * 2026-11-27, fault 5). The dismiss stack has since made a second dialog safe;
 * this simply does not need one. The menu opens upward because its trigger is
 * in the footer, where a downward menu would fall outside the card.
 */
function DelegatePicker({ request, directory, meId, onPick }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const stage = request.stages[request.currentStage];
  const already = new Set(stage?.approverIds || []);
  const q = query.trim().toLowerCase();
  // A delegate is new work for someone, so only people who can be given it (W17.2).
  const people = offerable(directory || [])
    .filter(p => !already.has(p.id))
    .filter(p => !q || `${p.name} ${p.title || ''} ${p.department || ''}`.toLowerCase().includes(q));

  const close = () => { setOpen(false); setQuery(''); };

  return (
    <div className="relative flex-shrink-0">
      <Button variant="outline" icon={UserPlus} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(o => !o)}>
        Delegate
      </Button>
      <Menu open={open} onClose={close} side="top" align="right" width="w-80">
        <MenuLabel>{`Delegate “${stage?.name || 'this stage'}” to`}</MenuLabel>
        <div className="px-2 pb-1.5">
          <SearchInput value={query} onChange={setQuery} placeholder="Search the directory…" accent="violet" />
        </div>
        <div className="max-h-56 overflow-auto">
          {people.length === 0 && (
            <p className={cx('text-xs text-center px-3 py-4', t.textMuted)}>
              {q ? `Nobody matches “${query}”.` : 'Everyone in the directory is already on this stage.'}
            </p>
          )}
          {people.map(p => (
            <MenuItem
              key={p.id}
              icon={UserPlus}
              accent="violet"
              label={`${p.name}${p.id === meId ? ' (you)' : ''}`}
              hint={`${p.title || 'Employee'} · ${p.department || '—'}`}
              onClick={() => { onPick(p.id); close(); }}
            />
          ))}
        </div>
      </Menu>
    </div>
  );
}

/* ================================================================== *
 * The old address
 *
 * `#/approvals`, `#/approvals/<lens>`, `#/approvals/<lens>/<id>`,
 * `#/approvals/request/<id>` and `#/approvals/<id>` were all in use — the last
 * three by search, Changes, the activity feed and the desk itself, for one and
 * the same card. They all land on the one inbox now, with the card open when
 * the address named a request. `replace`, so Back does not walk into the old
 * address and bounce forward again.
 * ================================================================== */

export default function Approvals({ route }) {
  const sub = route?.sub || null;
  const third = route?.id || null;
  const carried = route?.params?.card || null;

  useEffect(() => {
    const names = LENS_VALUES.includes(sub) || sub === 'request';
    const id = third || (names ? null : sub) || null;
    if (LENS_VALUES.includes(sub)) arrivingView = sub;
    const card = id ? `approval:${id}` : carried;
    window.location.replace(`#/workspace/approvals${card ? `?card=${card}` : ''}`);
  }, [sub, third, carried]);

  return null;
}
