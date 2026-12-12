import React, { useEffect, useMemo, useState } from 'react';
import {
  GitBranch, ShieldCheck, Siren, Plus, Scale, Stamp, CalendarCheck, Hammer,
  ClipboardCheck, CircleCheck, CircleX, TriangleAlert, Undo2, Snowflake,
  CalendarDays, List, Columns3, ChevronLeft, ChevronRight, Clock, Link2,
  Ban, CornerDownRight, Package, Server, User, Check, X, ArrowRight,
  Info, FlaskConical, RotateCcw, Inbox, OctagonAlert, CircleAlert, Boxes,
  Gauge, Route, MessageSquareText, MapPin, Monitor, Key, ShieldAlert,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES, statusMeta,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill,
  Avatar, EmptyState, Card, Section, GroupLabel, ListRow, Banner, Divider,
  Field, Input, Textarea, NoteField, Select, TileGroup,
  Modal,
  SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, patchIn, addTo, uid, NOW, nowISO } from '@/store/store.js';
import { deleteRecord, deleteImpact, usedInLine } from '@/lib/deleteRecord.js';
import { startApproval, decide, canDecide, progress, describeApprover } from '@/lib/approvals.js';
import { navigate, openCard } from '@/lib/router.js';
import { useMultiCompany, ownRecords } from '@/lib/tenancy.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
import { offerable } from '@/lib/people.js';
import { CustomFieldSlot, useCloseBlock, CloseBlockedLine } from '@/components/CustomFieldSlot.jsx';
import { POL, USR } from '@/store/seed/ids.js';
import {
  joinDots, CardStrip, LifecycleTrack, StripNote, Blocked, PeoplePicker,
  CardBlock, useEditing, useReveal, EditButton, STOP_EDITING, ReadText, RecordRow, RowPerson, LinkChip, InlinePicker, RecordFooter,
} from '@/service/recordCard.jsx';
import { nextChangeKey, defaultChangeWindow, changeBase } from '@/service/changeRecord.js';

/**
 * Change management — ITIL-shaped change enablement.
 *
 * The module exists to answer four questions about every change, in this order:
 *   1. What kind of change is this?      → three types with genuinely different journeys
 *   2. How dangerous is it?              → a questionnaire that DERIVES risk, shown working
 *   3. Who said yes?                     → a real approval run through @/lib/approvals.js
 *   4. When can it safely happen?        → a calendar with freeze windows and conflict detection
 *
 * `state.changes` is authored in src/store/seed/service.js by another module,
 * and THAT FILE OWNS THE FIELD NAMES. This view adapts to them in `normalize()`
 * rather than inventing its own: `ownerId`/`implementerId` are the people,
 * `affectedCatalogItemIds`/`affectedServices`/`affectedLocationIds` are what a
 * change touches, `linkedTicketIds`/`linkedProblemIds` are its links, `pir` is
 * the post-implementation review, and `riskAnswers` carries the eight keys the
 * seed documents. Everything is read defensively — a change with no risk
 * answers, no window and no links still renders, and the UI says what is
 * missing.
 *
 * ADDRESS (2026-11-27): `#/changes/<list|board|calendar>` names the page and
 * `?card=change:<id>` the record. A change opens as its card over whichever of
 * the three drawings the reader is on, through the shared card host — this
 * module mounts no record modal of its own, and nothing it names (a problem, a
 * ticket, an approval, an asset, a catalog item, another change) is shown by
 * navigating away: each opens with `openCard` in the same frame.
 */

const HUE = ENTITIES.change.hue;   // orange — the registered change hue
const MODULE = 'changes';          // signature gradient key: header tile + primary action

/* ==================================================================== *
 * Lifecycle
 *
 * The canonical ITIL-ish track. Types skip specific states rather than having
 * their own private lists, so the stepper can always draw the same seven
 * columns and mark the skipped ones — which is how the reader learns that a
 * standard change never sees the CAB.
 * ==================================================================== */

const LIFECYCLE = [
  { key: 'new',       label: 'New',       icon: Plus,           blurb: 'Logged, not yet assessed' },
  { key: 'assess',    label: 'Assess',    icon: Scale,          blurb: 'Risk, impact and planning' },
  { key: 'authorize', label: 'Authorize', icon: Stamp,          blurb: 'Approval decision' },
  { key: 'scheduled', label: 'Scheduled', icon: CalendarCheck,  blurb: 'Booked into a window' },
  { key: 'implement', label: 'Implement', icon: Hammer,         blurb: 'Being executed' },
  { key: 'review',    label: 'Review',    icon: ClipboardCheck, blurb: 'Post-implementation review' },
  { key: 'closed',    label: 'Closed',    icon: CircleCheck,    blurb: 'Outcome recorded' },
];

const LIFECYCLE_KEYS = LIFECYCLE.map(s => s.key);

const CHANGE_TYPES = {
  standard: {
    key: 'standard', label: 'Standard', hue: 'emerald', icon: ShieldCheck,
    tagline: 'Pre-approved from a template',
    skips: ['authorize'],
    approval: 'none',
  },
  normal: {
    key: 'normal', label: 'Normal', hue: 'orange', icon: GitBranch,
    tagline: 'Full assessment and CAB approval',
    skips: [],
    approval: 'cab',
  },
  emergency: {
    key: 'emergency', label: 'Emergency', hue: 'red', icon: Siren,
    tagline: 'Expedited, reviewed afterwards',
    skips: ['scheduled'],
    approval: 'oncall',
  },
};

const TYPE_KEYS = Object.keys(CHANGE_TYPES);

function typeMeta(key) {
  return CHANGE_TYPES[key] || CHANGE_TYPES.normal;
}

/** The states this change type actually passes through. */
function pathFor(typeKey) {
  const skips = typeMeta(typeKey).skips;
  return LIFECYCLE_KEYS.filter(k => !skips.includes(k));
}

function nextStateOf(change) {
  const path = pathFor(change.changeType);
  const i = path.indexOf(change.status);
  if (i < 0 || i === path.length - 1) return null;
  return path[i + 1];
}

/** Verb for a specific transition — never a generic "Advance". */
function transitionLabel(change, next) {
  const type = change.changeType;
  if (next === 'assess') return 'Start assessment';
  if (next === 'authorize') return type === 'emergency' ? 'Request on-call authorization' : 'Submit to CAB';
  if (next === 'scheduled') return 'Book the window';
  if (next === 'implement') return 'Begin implementation';
  if (next === 'review') return 'Finish implementation';
  if (next === 'closed') return 'Close change';
  return 'Advance';
}

/* ==================================================================== *
 * Risk assessment
 *
 * The point of this block: risk is DERIVED and the derivation is shown. A
 * dropdown labelled "risk: high" tells a reader nothing about why, and is the
 * first thing an auditor challenges.
 *
 * The question ids ARE the eight `riskAnswers` keys the seed authors on every
 * change (src/store/seed/service.js). That is deliberate: a questionnaire whose
 * keys did not match the stored record would score every seeded change as
 * unanswered, and the derived value would be a fiction.
 * ==================================================================== */

const RISK_QUESTIONS = [
  {
    id: 'affectsProduction', prompt: 'Does this touch production?', kind: 'yesno', risky: 'yes', weight: 3,
    notes: { yes: 'Production is inside the blast radius', no: 'Confined to non-production' },
  },
  {
    id: 'hasBackout', prompt: 'Is there a tested backout?', kind: 'yesno', risky: 'no', weight: 5,
    notes: { yes: 'A rehearsed way back exists', no: 'No proven way back' },
  },
  {
    id: 'customerFacing', prompt: 'Is the failure customer-facing?', kind: 'yesno', risky: 'yes', weight: 2,
    notes: { yes: 'Customers see it if it goes wrong', no: 'Staff-facing only' },
  },
  {
    id: 'testedInStaging', prompt: 'Has it been rehearsed in staging?', kind: 'yesno', risky: 'no', weight: 2,
    notes: { yes: 'Proven against a staging replica', no: 'The production run is the first run' },
  },
  {
    id: 'previouslyExecuted', prompt: 'Has this exact change been performed before?', kind: 'yesno', risky: 'no', weight: 1,
    notes: { yes: 'Done before without incident', no: 'First time in this environment' },
  },
  {
    id: 'requiresDowntime', prompt: 'Does it require downtime?', kind: 'yesno', risky: 'yes', weight: 2,
    notes: { yes: 'The service is unavailable for part of the window', no: 'No planned interruption' },
  },
  {
    id: 'securityImpact', prompt: 'Does it move a security control?', kind: 'yesno', risky: 'yes', weight: 1,
    notes: { yes: 'Certificates, access or a control change', no: 'No security control is touched' },
  },
  {
    id: 'peopleAffected', prompt: 'Who is affected if it goes wrong?', kind: 'scale', weight: 1,
    options: [
      { value: 'few',  label: 'A few people',      points: 0, note: 'A handful of users' },
      { value: 'some', label: 'One team or site',  points: 1, note: 'A single team, office or customer tenant' },
      { value: 'many', label: 'Everyone',          points: 3, note: 'Every user, or every tenant on the platform' },
    ],
  },
];

const RISK_MAX = RISK_QUESTIONS.reduce(
  (sum, q) => sum + (q.kind === 'scale' ? Math.max(...q.options.map(o => o.points)) : q.weight), 0,
);

const RISK_BANDS = [
  { key: 'low',      label: 'Low',      hue: 'emerald', min: 0, max: 4 },
  { key: 'moderate', label: 'Moderate', hue: 'amber',   min: 5, max: 9 },
  { key: 'high',     label: 'High',     hue: 'red',     min: 10, max: RISK_MAX },
];

function bandFor(points) {
  return RISK_BANDS.find(b => points >= b.min && points <= b.max) || RISK_BANDS[RISK_BANDS.length - 1];
}

function riskMeta(key) {
  return RISK_BANDS.find(b => b.key === key) || RISK_BANDS[1];
}

/** Score whatever has been answered, and say how complete it is. */
function assessRisk(answers = {}) {
  const rows = RISK_QUESTIONS.map(q => {
    const answer = answers[q.id];
    if (answer == null || answer === '') return { q, answer: null, points: 0, note: null };
    if (q.kind === 'scale') {
      const opt = q.options.find(o => o.value === answer);
      return { q, answer, points: opt ? opt.points : 0, note: opt?.note || null, label: opt?.label || String(answer) };
    }
    const yes = answer === 'yes' || answer === true;
    const norm = yes ? 'yes' : 'no';
    return {
      q, answer: norm, label: yes ? 'Yes' : 'No',
      points: norm === q.risky ? q.weight : 0,
      note: q.notes?.[norm] || null,
    };
  });
  const answered = rows.filter(r => r.answer != null).length;
  const points = rows.reduce((s, r) => s + r.points, 0);
  return {
    rows, points, max: RISK_MAX, answered, total: RISK_QUESTIONS.length,
    complete: answered === RISK_QUESTIONS.length,
    band: bandFor(points),
  };
}

/* ------------------------------------------------------------------ *
 * Impact + the risk × impact matrix
 * ------------------------------------------------------------------ */

const IMPACT = {
  high:     { key: 'high',     label: 'Extensive',   hue: 'red',     blurb: 'A whole service, or every customer' },
  moderate: { key: 'moderate', label: 'Significant', hue: 'amber',   blurb: 'A site, a team or one customer tenant' },
  low:      { key: 'low',      label: 'Minor',       hue: 'emerald', blurb: 'A few users, easily worked around' },
};

const SCALE_KEYS = ['high', 'moderate', 'low'];
const RANK = { low: 1, moderate: 2, high: 3 };

const MATRIX_CELLS = {
  2: { label: 'Routine',  hue: 'emerald', guidance: 'Standard-change candidate.' },
  3: { label: 'Low',      hue: 'lime',    guidance: 'Normal change, delegated authority from the service owner.' },
  4: { label: 'Moderate', hue: 'amber',   guidance: 'Normal change with a full CAB review.' },
  5: { label: 'High',     hue: 'orange',  guidance: 'Full CAB plus the service owner.' },
  6: { label: 'Critical', hue: 'red',     guidance: 'Full CAB, an executive sponsor and a standby engineer.' },
};

function matrixCell(risk, impact) {
  const sum = (RANK[risk] || 2) + (RANK[impact] || 2);
  return MATRIX_CELLS[sum] || MATRIX_CELLS[4];
}

function normScale(value, fallback) {
  const v = String(value || '').toLowerCase().replace(/[\s-]/g, '_');
  if (['high', 'critical', 'severe', 'major', 'extensive', 'widespread'].includes(v)) return 'high';
  if (['moderate', 'medium', 'significant', 'partial'].includes(v)) return 'moderate';
  if (['low', 'minor', 'minimal', 'localized', 'localised', 'limited'].includes(v)) return 'low';
  return fallback;
}

/**
 * Impact is not stored on a seeded change, but the blast-radius answer already
 * says who hurts. Read it rather than defaulting every record to "Significant",
 * which would make the matrix a single column and teach a reader nothing.
 */
function impactFromBlast(peopleAffected) {
  if (peopleAffected === 'many') return 'high';
  if (peopleAffected === 'few') return 'low';
  return 'moderate';
}

/* ==================================================================== *
 * Planning fields — the four documents a change cannot leave assessment
 * without. Named here so the gate, the editor and the blocker message all
 * read from one list.
 * ==================================================================== */

const PLANS = [
  { id: 'implementationPlan', label: 'Implementation plan', icon: Route,         hint: 'Ordered steps, who runs them, and how long each takes.' },
  { id: 'backoutPlan',        label: 'Backout plan',        icon: Undo2,         hint: 'How the system is returned to its current state, and the last moment that is still possible.' },
  { id: 'testPlan',           label: 'Test plan',           icon: FlaskConical,  hint: 'What is checked after implementation to prove it worked.' },
  { id: 'justification',      label: 'Justification',       icon: MessageSquareText, hint: 'Why this is worth the risk, and what happens if it is not done.' },
];

function planningGaps(change) {
  return PLANS.filter(p => !String(change[p.id] || '').trim());
}

/**
 * The planning documents that stand between a change and its authorisation.
 *
 * A normal change needs all four. An EMERGENCY change is paged on its
 * justification alone — "expedited, reviewed afterwards" is what the type
 * means, and the rest is owed to the retrospective review. That used to be true
 * only by accident: the footer demanded all four plus the risk assessment,
 * while a second, ungated "Page the on-call authority" button in the panel let
 * anyone skip the lot. One button now, with the rule the type actually has.
 */
function authorisationGaps(change) {
  const gaps = planningGaps(change);
  return change.changeType === 'emergency' ? gaps.filter(g => g.id === 'justification') : gaps;
}

/* ==================================================================== *
 * Post-implementation review
 * ==================================================================== */

const OUTCOMES = {
  successful:             { key: 'successful',             label: 'Successful',              hue: 'emerald', icon: CircleCheck,   blurb: 'Delivered inside the window with nothing unexpected' },
  successful_with_issues: { key: 'successful_with_issues', label: 'Successful with issues',  hue: 'amber',   icon: TriangleAlert, blurb: 'Delivered, but something went wrong on the way' },
  failed:                 { key: 'failed',                 label: 'Failed',                  hue: 'red',     icon: CircleX,       blurb: 'Did not achieve its objective' },
  backed_out:             { key: 'backed_out',             label: 'Backed out',              hue: 'orange',  icon: RotateCcw,     blurb: 'Rolled back using the backout plan' },
};

function normOutcome(value) {
  if (!value) return null;
  const v = String(value).toLowerCase().replace(/[\s-]/g, '_');
  return OUTCOMES[v] ? v : null;
}

/* ==================================================================== *
 * Typed links
 * ==================================================================== */

const LINK_TYPES = {
  caused_by:  { key: 'caused_by',  label: 'Caused by',  hue: 'fuchsia', icon: CornerDownRight, hint: 'The problem or incident that made this change necessary' },
  resolves:   { key: 'resolves',   label: 'Resolves',   hue: 'emerald', icon: CircleCheck,     hint: 'The record this change closes out' },
  related:    { key: 'related',    label: 'Related to', hue: 'slate',   icon: Link2,           hint: 'Context worth reading, no dependency' },
  blocked_by: { key: 'blocked_by', label: 'Blocked by', hue: 'red',     icon: Ban,             hint: 'This cannot proceed until that record moves' },
};

function linkMeta(type) {
  const v = String(type || '').toLowerCase().replace(/[\s-]/g, '_');
  return LINK_TYPES[v] || { key: v || 'related', label: type || 'Linked', hue: 'gray', icon: Link2, hint: '' };
}

/* ==================================================================== *
 * Blackout / freeze windows
 *
 * Northwind's published change calendar. These are dates when change is
 * forbidden regardless of how well it is planned — the single most common
 * reason a well-formed change gets rejected in a real CAB.
 * ==================================================================== */

const FREEZE_WINDOWS = [
  {
    id: 'frz-halcyon-golive', name: 'Halcyon Clinical go-live freeze', start: '2026-08-22', end: '2026-08-31', hue: 'red',
    scope: 'All customer-facing services',
    reason: 'Halcyon Clinical cutover and hypercare.',
  },
  {
    id: 'frz-storefront-4', name: 'Storefront 4.0 stabilization', start: '2026-09-14', end: '2026-09-21', hue: 'amber',
    scope: 'Storefront platform and payments',
    reason: 'Hypercare after the 4.0 release. Emergency defect fixes only.',
  },
  {
    id: 'frz-fy-close', name: 'FY27 financial close', start: '2026-09-28', end: '2026-10-02', hue: 'amber',
    scope: 'Billing, invoicing and finance integrations',
    reason: 'Year-end close. Changes touching billing data are deferred.',
  },
  {
    id: 'frz-retail-peak', name: 'Retail peak code freeze', start: '2026-11-20', end: '2026-12-27', hue: 'red',
    scope: 'Storefront, checkout and payments',
    reason: 'Peak retail trading. Emergency change only, with the freeze owner on the call.',
  },
];

/* ==================================================================== *
 * Approval policies
 *
 * The CAB is a real approval run through @/lib/approvals.js against
 * POL.NORMAL_CHANGE. Business Rules owns those policy records; if the policy
 * has not been configured there yet, RelayHQ falls back to the built-in board
 * definition below — and SAYS SO in the panel rather than quietly inventing
 * approvers.
 * ==================================================================== */

const FALLBACK_CAB_POLICY = {
  id: POL.NORMAL_CHANGE,
  name: 'Normal change — Change Advisory Board',
  description: 'The CAB sits Tuesday and Thursday at 10:00 CT. Three of the five members must approve before a window can be booked.',
  onReject: 'stop',
  stages: [{
    id: 'stage-cab',
    name: 'Change Advisory Board',
    rule: 'quorum',
    quorum: 3,
    dueInHours: 48,
    onTimeout: 'escalate',
    escalateTo: { kind: 'user', userId: USR.ADMIN },
    approvers: [
      { kind: 'user', userId: USR.ADMIN },
      { kind: 'user', userId: USR.EMMA },
      { kind: 'user', userId: USR.LISA },
      { kind: 'user', userId: USR.MICHAEL },
      { kind: 'user', userId: USR.JEN },
    ],
  }],
};

const FALLBACK_EMERGENCY_POLICY = {
  id: POL.EMERGENCY_CHANGE,
  name: 'Emergency change — on-call change authority',
  description: 'One on-call authority can authorize immediately, 24/7. The CAB reviews the record retrospectively at the next sitting.',
  onReject: 'stop',
  stages: [{
    id: 'stage-oncall',
    name: 'On-call change authority',
    rule: 'any',
    dueInHours: 2,
    onTimeout: 'escalate',
    escalateTo: { kind: 'user', userId: USR.ADMIN },
    approvers: [
      { kind: 'user', userId: USR.ADMIN },
      { kind: 'user', userId: USR.EMMA },
    ],
  }],
};

function policyFor(change, policies) {
  const meta = typeMeta(change.changeType);
  if (meta.approval === 'none') return null;
  const wanted = meta.approval === 'oncall' ? POL.EMERGENCY_CHANGE : POL.NORMAL_CHANGE;
  const found = (policies || []).find(p => p.id === wanted);
  if (found && Array.isArray(found.stages) && found.stages.length) return found;
  return meta.approval === 'oncall' ? FALLBACK_EMERGENCY_POLICY : FALLBACK_CAB_POLICY;
}

function policyIsFallback(policy) {
  return policy === FALLBACK_CAB_POLICY || policy === FALLBACK_EMERGENCY_POLICY;
}

/**
 * An approval request seeded by another module may not have been produced by
 * startApproval(). Normalise the parts this view reads so a half-shaped record
 * degrades into "no stages recorded" rather than a blank screen.
 */
function safeStages(approval) {
  return (approval?.stages || []).map(s => ({
    ...s,
    approverIds: Array.isArray(s.approverIds) ? s.approverIds : [],
    decisions: Array.isArray(s.decisions) ? s.decisions : [],
  }));
}

function safeProgress(approval) {
  const stages = safeStages(approval);
  if (!stages.length) return { stageNumber: 0, totalStages: 0, approvals: 0, need: 0 };
  return progress({ ...approval, stages, currentStage: approval.currentStage || 0 });
}

function stageQuorum(stage) {
  const total = stage.approverIds.length;
  if (stage.rule === 'any') return 1;
  if (stage.rule === 'quorum') return Math.max(1, Math.min(stage.quorum || 1, total));
  return total;
}

/* ==================================================================== *
 * Standard change templates — the pre-approved catalogue. Choosing one fills
 * the plans from the approved procedure, which is exactly what makes a
 * standard change standard.
 * ==================================================================== */

const STANDARD_TEMPLATES = [
  {
    id: 'std-tls-rotate', name: 'Rotate an expiring TLS certificate', hours: 1,
    impact: 'low',
    implementationPlan: '1. Issue the replacement certificate from the internal CA.\n2. Stage it on the load balancer pair (lb-01, lb-02) without cutting over.\n3. Cut lb-02 over, verify, then lb-01.\n4. Confirm the old certificate is no longer served.',
    backoutPlan: 'Re-point the listener at the previous certificate, which stays installed for 14 days. Rollback takes under two minutes and is proven on every rotation.',
    testPlan: 'openssl s_client against both nodes, synthetic checkout transaction, and the external uptime monitor for 15 minutes.',
    justification: 'The current certificate expires within 30 days. An expired certificate takes the storefront offline for every tenant.',
    riskAnswers: {
      affectsProduction: true, hasBackout: true, customerFacing: true, testedInStaging: true,
      previouslyExecuted: true, requiresDowntime: false, securityImpact: true, peopleAffected: 'some',
    },
  },
  {
    id: 'std-patch-baseline', name: 'Apply the approved OS patch baseline', hours: 3,
    impact: 'moderate',
    implementationPlan: '1. Drain one node at a time from the pool.\n2. Apply the monthly baseline already validated in staging.\n3. Reboot, wait for health checks, return to the pool.\n4. Repeat across the remaining nodes.',
    backoutPlan: 'Restore the pre-patch snapshot taken at drain time. Snapshots are kept for 7 days; restore is 12 minutes per node.',
    testPlan: 'Node health endpoint, pool member count, and a synthetic transaction after each node returns.',
    justification: 'Monthly security baseline. Skipping a cycle puts the platform outside the agreed patch SLA with Halcyon Clinical.',
    riskAnswers: {
      affectsProduction: true, hasBackout: true, customerFacing: false, testedInStaging: true,
      previouslyExecuted: true, requiresDowntime: true, securityImpact: true, peopleAffected: 'some',
    },
  },
  {
    id: 'std-add-web-node', name: 'Add a node to the Storefront web tier', hours: 2,
    impact: 'low',
    implementationPlan: '1. Build the node from the current image.\n2. Register it with configuration management and wait for convergence.\n3. Add it to the pool at 10% weight, then 100% after 20 minutes clean.',
    backoutPlan: 'Remove the node from the pool. No customer-visible state lives on it, so removal is immediate.',
    testPlan: 'Pool health, error rate and p95 latency compared with the preceding hour.',
    justification: 'Capacity headroom ahead of the retail peak. Running the tier above 70% utilization leaves no room for a node loss.',
    riskAnswers: {
      affectsProduction: true, hasBackout: true, customerFacing: true, testedInStaging: true,
      previouslyExecuted: true, requiresDowntime: false, securityImpact: false, peopleAffected: 'few',
    },
  },
  {
    id: 'std-read-replica', name: 'Provision a reporting read replica', hours: 4,
    impact: 'low',
    implementationPlan: '1. Provision the replica from the latest snapshot.\n2. Start replication and wait for lag under 5 seconds.\n3. Point the reporting connection string at the replica.',
    backoutPlan: 'Point reporting back at the primary and destroy the replica. Reporting queries fall back to the primary with no data loss.',
    testPlan: 'Replication lag, a row-count reconciliation against the primary, and three representative reports.',
    justification: 'Reporting queries are contending with transactional load during business hours.',
    riskAnswers: {
      affectsProduction: true, hasBackout: true, customerFacing: false, testedInStaging: true,
      previouslyExecuted: true, requiresDowntime: false, securityImpact: false, peopleAffected: 'some',
    },
  },
  {
    id: 'std-saas-connector', name: 'Deploy an approved SaaS connector', hours: 2,
    impact: 'low',
    implementationPlan: '1. Create the integration user with the least-privilege role from the approved matrix.\n2. Install the connector in the sandbox tenant and verify.\n3. Promote to production and enable for one pilot group.',
    backoutPlan: 'Disable the connector and revoke the integration user. No data is migrated during deployment.',
    testPlan: 'Round-trip one record in each direction, then confirm the audit log records both.',
    justification: 'Requested through the catalog and already on the approved connector list.',
    riskAnswers: {
      affectsProduction: true, hasBackout: true, customerFacing: false, testedInStaging: true,
      previouslyExecuted: true, requiresDowntime: false, securityImpact: true, peopleAffected: 'some',
    },
  },
];

/** Northwind's published maintenance windows, used to flag out-of-window work. */
const MAINTENANCE_WINDOWS = [
  { days: [2, 4], label: 'Tue & Thu 22:00–02:00 CT', startHour: 22, endHour: 2 },
  { days: [6],    label: 'Sat 20:00–04:00 CT',       startHour: 20, endHour: 4 },
];

function insideMaintenanceWindow(start) {
  const d = toDate(start);
  if (!d) return null;
  const day = d.getDay();
  const hour = d.getHours();
  return MAINTENANCE_WINDOWS.some(w =>
    w.days.includes(day) && (hour >= w.startHour || hour < w.endHour));
}

/* ==================================================================== *
 * Dates
 * ==================================================================== */

function toDate(value) {
  if (!value) return null;
  /* A date with no time is a CALENDAR day, not an instant. `new Date('2026-08-22')`
   * reads it as midnight UTC, which is the evening of the 21st anywhere west of
   * Greenwich — so every freeze window was drawn, and enforced, a day early. */
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtDate(value) {
  const d = toDate(value);
  return d ? d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : '—';
}

function fmtTime(value) {
  const d = toDate(value);
  return d ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—';
}

function fmtDateTime(value) {
  const d = toDate(value);
  return d ? `${fmtDate(d)}, ${fmtTime(d)}` : '—';
}

function hoursBetween(a, b) {
  const s = toDate(a); const e = toDate(b);
  if (!s || !e) return null;
  return Math.round(((e - s) / 36e5) * 10) / 10;
}

function fmtWindow(change) {
  const s = toDate(change.plannedStart);
  const e = toDate(change.plannedEnd);
  if (!s) return 'No window booked';
  const dur = hoursBetween(s, e);
  return `${fmtDateTime(s)}${e ? ` → ${fmtTime(e)}` : ''}${dur != null ? ` · ${dur}h` : ''}`;
}

function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  const as = toDate(aStart); const ae = toDate(aEnd) || toDate(aStart);
  const bs = toDate(bStart); const be = toDate(bEnd) || toDate(bStart);
  if (!as || !bs) return false;
  return as <= (be || bs) && bs <= (ae || as);
}

function dayKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfDay(value) {
  const d = toDate(value);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function endOfDay(value) {
  const d = toDate(value);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
}

function addDays(value, n) {
  const d = startOfDay(value);
  if (!d) return null;
  d.setDate(d.getDate() + n);
  return d;
}

/** Weeks run Sunday-first, matching the change calendar's own grid. */
function startOfWeek(value) {
  const d = startOfDay(value);
  if (!d) return null;
  d.setDate(d.getDate() - d.getDay());
  return d;
}

/** datetime-local needs a local, not ISO, string. */
function toLocalInput(value) {
  const d = toDate(value);
  if (!d) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/* ==================================================================== *
 * Normalising a stored change
 * ==================================================================== */

function firstArray(...candidates) {
  for (const v of candidates) if (Array.isArray(v)) return v;
  return [];
}

/**
 * Links are stored on the seed as two id arrays with the relationship implied
 * by which array they sit in. Give them their type explicitly, so the panel can
 * say what the relationship IS — which is the only thing that makes the link
 * readable six months later.
 */
function normalizeLinks(c) {
  if (Array.isArray(c.links)) return c.links.filter(l => l && l.id);
  return [
    ...(c.linkedProblemIds || []).map(id => ({ type: 'caused_by', id })),
    ...(c.linkedTicketIds || []).map(id => ({ type: 'resolves', id })),
  ];
}

/** A seeded PIR records success as a boolean; the review panel speaks outcomes. */
function outcomeFromPir(pir) {
  if (!pir || !pir.completed) return null;
  return pir.successful ? 'successful' : 'failed';
}

function normalize(raw) {
  const c = raw || {};
  const changeType = CHANGE_TYPES[c.changeType] ? c.changeType : 'normal';
  const status = [...LIFECYCLE_KEYS, 'cancelled'].includes(c.status) ? c.status : 'new';
  const riskAnswers = c.riskAnswers && typeof c.riskAnswers === 'object' ? c.riskAnswers : {};
  const pir = c.pir && typeof c.pir === 'object' ? c.pir : null;
  return {
    ...c,
    id: c.id,
    key: c.key || 'CHG-????',
    title: c.title || 'Untitled change',
    titleText: c.title || '',          // what the title FIELD holds; `title` is what is read
    description: c.description || '',
    changeType,
    status,
    impact: normScale(c.impact, impactFromBlast(riskAnswers.peopleAffected)),
    storedRisk: normScale(c.risk, null),
    riskAnswers,
    implementationPlan: c.implementationPlan || '',
    backoutPlan: c.backoutPlan || '',
    testPlan: c.testPlan || '',
    justification: c.justification || '',
    // People: the seed names an owner and an implementer.
    requestedById: c.requestedById || c.ownerId || null,
    assigneeId: c.assigneeId !== undefined ? (c.assigneeId || null) : (c.implementerId || null),
    // What it touches. Catalog items are the services conflict detection knows
    // by id; `affectedServices` are the free-text component names the seed also
    // carries, and they are compared too so a shared component still collides.
    // The seed's names are `affectedCatalogItemIds` and `assetIds`, and they are
    // the names the customer portal and the estate read. This view once wrote
    // its own (`affectedProductIds`, `affectedAssetIds`) and read ONLY its own
    // for assets — so the eleven laptops seeded on CHG-1048 never showed here,
    // and an asset attached here never showed on the asset. Both are read, the
    // legacy name first so an edit made under it is not lost; every write goes
    // to the seed's name (see `setServices` / `setAssets`).
    affectedProductIds: firstArray(c.affectedProductIds, c.affectedCatalogItemIds),
    affectedAssetIds: firstArray(c.affectedAssetIds, c.assetIds),
    affectedServices: firstArray(c.affectedServices),
    affectedLocationIds: firstArray(c.affectedLocationIds),
    links: normalizeLinks(c),
    outcome: normOutcome(c.outcome) || outcomeFromPir(pir),
    reviewNotes: c.reviewNotes || pir?.notes || '',
    followUps: firstArray(c.followUps, pir?.followUps),
  };
}

/** The risk value the rest of the UI should use, and where it came from. */
function effectiveRisk(change) {
  const scored = assessRisk(change.riskAnswers);
  if (scored.complete) return { key: scored.band.key, source: 'derived', scored };
  if (scored.answered > 0) return { key: scored.band.key, source: 'partial', scored };
  if (change.storedRisk) return { key: change.storedRisk, source: 'stored', scored };
  return { key: 'moderate', source: 'default', scored };
}

/* ==================================================================== *
 * Conflict + freeze detection
 * ==================================================================== */

function freezeClashes(change) {
  if (!change.plannedStart) return [];
  return FREEZE_WINDOWS.filter(f =>
    rangesOverlap(change.plannedStart, change.plannedEnd, startOfDay(f.start), endOfDay(f.end)));
}

/**
 * Two changes conflict when their windows overlap AND they touch the same
 * service or asset. Overlap alone is normal — the whole point of a calendar is
 * that several teams work at once.
 */
function conflictsFor(change, all) {
  const out = [];
  if (!change.plannedStart) return out;
  for (const raw of all) {
    if (!raw || raw.id === change.id) continue;
    const other = normalize(raw);
    if (other.status === 'cancelled' || other.status === 'closed') continue;
    if (!other.plannedStart) continue;
    if (!rangesOverlap(change.plannedStart, change.plannedEnd, other.plannedStart, other.plannedEnd)) continue;
    const products = change.affectedProductIds.filter(id => other.affectedProductIds.includes(id));
    const assets = change.affectedAssetIds.filter(id => other.affectedAssetIds.includes(id));
    const services = change.affectedServices.filter(s => other.affectedServices.includes(s));
    if (!products.length && !assets.length && !services.length) continue;
    out.push({ other, products, assets, services });
  }
  return out;
}

/* ==================================================================== *
 * The Window filter
 *
 * "When is it happening, and is it allowed to?" is one question, so it is one
 * filter. A change can be BOTH next week and inside a freeze, which is exactly
 * the combination worth finding, so the bucket function returns every bucket a
 * change belongs to rather than picking one.
 * ==================================================================== */

const WINDOW_BUCKETS = [
  { value: 'this_week',   label: 'This week' },
  { value: 'next_week',   label: 'Next week' },
  { value: 'freeze',      label: 'In a freeze' },
  { value: 'unscheduled', label: 'Unscheduled' },
];

function windowBuckets(entry) {
  const out = [];
  const start = toDate(entry.change.plannedStart);
  if (!start) {
    out.push('unscheduled');
  } else {
    const thisWeek = startOfWeek(NOW);
    const nextWeek = addDays(thisWeek, 7);
    const weekAfter = addDays(thisWeek, 14);
    if (start >= thisWeek && start < nextWeek) out.push('this_week');
    else if (start >= nextWeek && start < weekAfter) out.push('next_week');
  }
  if (entry.freezes.length) out.push('freeze');
  return out;
}

/* ==================================================================== *
 * Advance gating
 * ==================================================================== */

function blockersFor(change, { approval, freezes }) {
  const next = nextStateOf(change);
  const out = [];
  if (!next) return out;

  if (change.status === 'assess') {
    const gaps = authorisationGaps(change);
    if (gaps.length) {
      out.push({
        text: `Planning is incomplete — ${gaps.map(g => g.label.toLowerCase()).join(', ')} ${gaps.length === 1 ? 'is' : 'are'} empty.`,
        fix: gaps.length === 1 ? 'Fill it in below.' : 'Fill them in below.',
      });
    }
    const scored = assessRisk(change.riskAnswers);
    if (!scored.complete && change.changeType !== 'emergency') {
      out.push({
        text: `Risk assessment is incomplete — ${scored.answered} of ${scored.total} questions answered.`,
        fix: 'Answer the questions below.',
      });
    }
  }

  if (change.status === 'authorize') {
    if (!approval) {
      out.push({ text: 'No approval has been raised yet.', fix: 'Raise it in the approval block below.' });
    } else if (approval.state === 'awaiting') {
      const p = safeProgress(approval);
      out.push({
        text: `Approval is still running — ${p.approvals} of ${p.need} approvals on stage ${p.stageNumber} of ${p.totalStages}.`,
      });
    } else if (approval.state === 'rejected') {
      out.push({ text: 'The board rejected this change.', fix: 'Revise the plan and raise a new change, or cancel this one.' });
    }
  }

  if (next === 'implement') {
    if (!change.plannedStart || !change.plannedEnd) {
      out.push({ text: 'No implementation window is booked.', fix: 'Set a planned start and end.' });
    }
    if (freezes.length && change.changeType !== 'emergency') {
      out.push({
        text: `The window falls inside the ${freezes.map(f => f.name).join(' and ')}.`,
        fix: 'Move the window, or raise it as an emergency change.',
      });
    }
  }

  if (next === 'closed' && !change.outcome) {
    out.push({ text: 'No post-implementation review has been recorded.', fix: 'Record the outcome below.' });
  }

  return out;
}

/* ==================================================================== *
 * Lookups against collections other modules own
 * ==================================================================== */

function flattenCatalog(nodes, out = [], trail = []) {
  for (const n of nodes || []) {
    out.push({ ...n, path: trail.join(' › ') });
    if (n.children) flattenCatalog(n.children, out, [...trail, n.name]);
  }
  return out;
}

/**
 * The catalog is what a change points at when it names a service. A change
 * records the LEAF — the item — because that is the granularity the rest of the
 * app routes and deflects on, so `items` is what the picker offers and `all` is
 * what a stored id is resolved against.
 */
function useCatalogServices() {
  const catalog = useStore(s => s.catalog || []);
  return useMemo(() => {
    const all = flattenCatalog(catalog);
    return { all, items: all.filter(n => n.type === 'item') };
  }, [catalog]);
}

function nameOfService(id, services) {
  return services.all.find(n => n.id === id)?.name || id;
}

const ITEM_HUE = ENTITIES.item.hue;
const HARDWARE_HUE = ENTITIES.hardware.hue;
const SOFTWARE_HUE = ENTITIES.software.hue;
const LOCATION_HUE = ENTITIES.location.hue;

/**
 * How an estate record is named. A hardware unit is identified by its tag and
 * its model, a licence by its product and its vendor — neither carries a `name`,
 * so reading one printed the raw id (`ast-lt-0171`) at the reader.
 */
function assetView(asset, models) {
  if (!asset) return null;
  const software = asset.kind === 'software';
  const model = software ? null : (models || []).find(m => m.id === asset.modelId) || null;
  const name = (software ? asset.product : asset.assetTag) || asset.name || asset.id;
  const detail = software ? asset.vendor : (model ? `${model.manufacturer} ${model.name}` : null);
  return {
    label: software ? 'Software' : 'Hardware',
    hue: software ? SOFTWARE_HUE : HARDWARE_HUE,
    icon: software ? Key : Monitor,
    name,                                   // what identifies it: the tag, or the product
    detail,                                 // what it is: the model, or the vendor
    title: joinDots([name, detail]),        // both, where there is one line to say it in
  };
}

function nameOfAsset(id, assets, models) {
  return assetView(assets.find(x => x.id === id), models)?.title || id;
}

function personName(id, directory) {
  return directory.find(p => p.id === id)?.name || (id ? String(id) : 'Unassigned');
}

/**
 * Resolve a typed link's target across the collections it might live in.
 *
 * `kind` is the card kind (src/cards/registry.js): the row opens that record's
 * card over the page the reader is on. There is no route here any more — this
 * was one of five kind→route tables the audit found disagreeing with each other,
 * and the one that sent a reader to another module with no way back.
 */
function resolveLink(link, { tickets, problems, changes }) {
  const t = tickets.find(x => x.id === link.id);
  if (t) return { kind: 'ticket', noun: 'Ticket', hue: ENTITIES.ticket.hue, icon: Inbox, label: t.title || t.subject || t.id, ref: t.key || t.id, status: t.status };
  const p = problems.find(x => x.id === link.id);
  if (p) return { kind: 'problem', noun: 'Problem', hue: ENTITIES.problem.hue, icon: OctagonAlert, label: p.title || p.id, ref: p.key || p.id, status: p.status };
  const c = changes.find(x => x.id === link.id);
  if (c) return { kind: 'change', noun: 'Change', hue: HUE, icon: GitBranch, label: c.title || c.id, ref: c.key || c.id, status: c.status };
  return { kind: null, noun: 'Record', hue: 'gray', icon: Link2, label: link.id, ref: link.id, status: null };
}

/**
 * THE ONE WRITER. Every edit made on the card goes through it, so `updatedAt`
 * is true and is stamped on the demo clock — the card used to write the wall
 * clock, nine days after the clock everything else is measured against.
 */
function patchChange(id, fields) {
  patchIn('changes', id, { ...fields, updatedAt: nowISO() });
}

/* ==================================================================== *
 * THE VIEW
 * ==================================================================== */

/* THE MENU. List · Board · Calendar are three drawings of one register, and the
 * one in the address is the page: `#/changes/board`. */
const VIEWS = [
  { value: 'list',     label: 'List',     icon: List,         accent: HUE },
  { value: 'board',    label: 'Board',    icon: Columns3,     accent: HUE },
  { value: 'calendar', label: 'Calendar', icon: CalendarDays, accent: HUE },
];

const VIEW_KEYS = VIEWS.map(v => v.value);

/** The lifecycle states a change can be filtered to, including the withdrawn one. */
const STATUS_OPTIONS = [
  ...LIFECYCLE.map(s => ({ key: s.key, label: s.label })),
  { key: 'cancelled', label: 'Canceled' },
];

/**
 * An address written before 2026-11-27 named the record in the PATH:
 * `#/changes/list/chg-1046`, `#/changes/detail/chg-1046`, and — the shape global
 * search emitted, which this module used to ignore, so the result opened
 * nothing — `#/changes/chg-1046`. The second segment is only ever the menu now,
 * so all three are read once, here, and replaced by the page plus the card.
 */
function legacyChangeId(route) {
  if (route?.id) return route.id;
  const sub = route?.sub;
  if (!sub || sub === 'detail' || VIEW_KEYS.includes(sub)) return null;
  return sub;
}

export default function Changes({ route }) {
  const multiCompany = useMultiCompany();
  const selfOrgId = useStore(s => s.settings?.selfOrgId || null);
  const stored = useStore(s => s.changes || []);
  /* Single-company mode shows the operator's own register. Every seeded change
   * is Northwind's, so this hides nothing today; it is the rule, kept. */
  const rawChanges = useMemo(() => ownRecords(stored, multiCompany, selfOrgId), [stored, multiCompany, selfOrgId]);
  const [creating, setCreating] = useState(false);

  /* One header state: the multi-select filter values and the in-page query.
   * There is no tray flag any more — the filter bar is always on screen, so a
   * filter can never be on while its control is hidden. */
  const [filters, setFilters] = useState({});
  const [search, setSearch] = useState('');

  const view = VIEW_KEYS.includes(route?.sub) ? route.sub : 'list';

  const legacyId = legacyChangeId(route);
  useEffect(() => {
    if (!legacyId) return;
    // `replace`, not a push: the old address must not sit in history, or Back
    // from the card would bounce straight forward into it again.
    window.location.replace(`#/changes/${view}?card=change:${encodeURIComponent(legacyId)}`);
  }, [legacyId, view]);

  const changes = useMemo(() => rawChanges.map(normalize), [rawChanges]);

  /* Risk, conflicts and freezes are resolved ONCE, here, against the whole
   * register. Computing them per view meant the calendar and the list could
   * disagree about whether a change conflicts, and a filtered view would have
   * detected conflicts only against the changes that survived the filter. */
  const enriched = useMemo(() => changes.map(c => ({
    change: c,
    risk: effectiveRisk(c).key,
    conflicts: conflictsFor(c, changes),
    freezes: freezeClashes(c),
  })), [changes]);

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return enriched.filter(e => {
      const c = e.change;
      if (!passes(filters.type, c.changeType)) return false;
      if (!passes(filters.status, c.status)) return false;
      if (!passes(filters.risk, e.risk)) return false;
      if (!passes(filters.window, windowBuckets(e))) return false;
      // Search layers ON TOP of the filters rather than replacing them.
      if (needle) {
        const hay = `${c.key} ${c.title} ${c.description}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [enriched, filters, search]);

  /* Counts are computed over the WHOLE register, not the filtered view, so an
   * option says how many changes exist rather than how many survive the filters
   * already set — the latter reads as options vanishing as you work. */
  const FILTER_DEFS = useMemo(() => {
    const byType = optionCounts(enriched, e => e.change.changeType);
    const byStatus = optionCounts(enriched, e => e.change.status);
    const byRisk = optionCounts(enriched, e => e.risk);
    const byWindow = optionCounts(enriched, windowBuckets);
    return [
      {
        id: 'type', label: 'Type', icon: GitBranch,
        options: TYPE_KEYS.map(k => ({ value: k, label: CHANGE_TYPES[k].label, count: byType.get(k) || 0 })),
      },
      {
        id: 'status', label: 'Status', icon: Route,
        options: STATUS_OPTIONS.map(s => ({ value: s.key, label: s.label, count: byStatus.get(s.key) || 0 })),
      },
      {
        id: 'risk', label: 'Risk', icon: Gauge,
        options: RISK_BANDS.slice().reverse().map(b => ({ value: b.key, label: b.label, count: byRisk.get(b.key) || 0 })),
      },
      {
        id: 'window', label: 'Window', icon: CalendarDays,
        options: WINDOW_BUCKETS.map(b => ({ value: b.value, label: b.label, count: byWindow.get(b.value) || 0 })),
      },
    ];
  }, [enriched]);

  const clearFilters = () => { setFilters({}); setSearch(''); };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={GitBranch}
        module={MODULE}
        accent={HUE}
        title="Change Management"
        /* The subtitle always tells the truth about what is on screen: the
         * resting label when nothing narrows the register, "9 of 24 shown"
         * when something does. */
        subtitle={subsetLabel(
          shown.length,
          enriched.length,
          `${enriched.length} changes`,
        )}
        /* The menu is centred in row 1, between the module identity and the
         * primary action, so it holds still while the subtitle beneath the
         * title changes length. It is the only thing that changes the page, and
         * it is drawn with the control every module's menu is drawn with. */
        nav={<SubTabs inline items={VIEWS} value={view} onChange={(v) => navigate('changes', v)} />}
        primary={<Button variant="grad" module={MODULE} icon={Plus} onClick={() => setCreating(true)}>New change</Button>}
        filterBar={
          <FilterBar
            accent={HUE}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch
                value={search}
                onChange={setSearch}
                /* Names its own scope, so it can never be mistaken for the global
                 * field in the bar above. */
                scope={`${enriched.length} changes`}
                accent={HUE}
              />
            }
          />
        }
      />

      {/* THE RECORD IS A POP-UP CARD OVER THIS PAGE, and this module does not
        * mount it: every row, board card and calendar chip calls
        * `openCard('change', id)`, which puts `?card=change:<id>` on the address,
        * and the card host in the app shell mounts `ChangeCard` over whichever
        * of the three drawings is showing. Closing it is a return, not a
        * navigation — the page beneath never moved. */}
      {view === 'list' && (
        <ListView
          entries={shown}
          total={enriched.length}
          onNew={() => setCreating(true)}
          onClear={clearFilters}
          freezeFilter={(filters.window || []).includes('freeze')}
        />
      )}
      {view === 'board' && <BoardView entries={shown} />}
      {view === 'calendar' && <CalendarView entries={shown} />}

      <NewChangeModal open={creating} onClose={() => setCreating(false)} existing={stored} orgId={selfOrgId} />
    </div>
  );
}

/** A conflict names another change, so the chip that says so opens it. */
function ConflictChip({ other, short }) {
  return (
    <LinkChip accent="red" icon={TriangleAlert} label={`Open ${other.key}, the conflicting change`}
      onOpen={() => openCard('change', other.id)}>
      {short ? other.key : `Conflict · ${other.key}`}
    </LinkChip>
  );
}

/* ==================================================================== *
 * LIST
 * ==================================================================== */

function ListView({ entries, total, onNew, onClear, freezeFilter }) {
  const { t } = useTheme();

  const grouped = useMemo(() => {
    const order = [...LIFECYCLE_KEYS, 'cancelled'];
    const map = new Map(order.map(k => [k, []]));
    for (const e of entries) {
      if (!map.has(e.change.status)) map.set(e.change.status, []);
      map.get(e.change.status).push(e);
    }
    return order.filter(k => map.get(k)?.length).map(k => [k, map.get(k)]);
  }, [entries]);

  return (
    <PageBody>
      <div className="space-y-3">
        {freezeFilter && (
          <Banner accent="red" icon={Snowflake} title="Showing changes booked inside a freeze" />
        )}

        {!total && (
          <EmptyState
            icon={GitBranch}
            title="No changes have been raised"
            action={<Button variant="grad" module={MODULE} icon={Plus} onClick={onNew}>Raise the first change</Button>}
          />
        )}

        {!!total && !entries.length && (
          <EmptyState icon={Route} title="Nothing matches these filters"
            action={<Button variant="soft" accent={HUE} icon={RotateCcw} onClick={onClear}>Clear filters</Button>} />
        )}

        {grouped.map(([state, rows]) => (
          <Section key={state} className="space-y-2">
            <div className="flex items-center gap-2">
              <GroupLabel>{statusMeta(state).label}</GroupLabel>
              <span className={cx('text-[11px] tabular-nums', t.textMuted)}>{rows.length}</span>
              <Divider className="flex-1" />
            </div>
            <div className={DENSITY.rowGap}>
              {rows.map(e => <ChangeRow key={e.change.id} entry={e} />)}
            </div>
          </Section>
        ))}
      </div>
    </PageBody>
  );
}

function ChangeRow({ entry }) {
  const { change: c, conflicts, freezes } = entry;
  const type = typeMeta(c.changeType);
  const risk = effectiveRisk(c);
  const rm = riskMeta(risk.key);
  const directory = useStore(s => s.directory || []);
  const frozen = freezes.length > 0 && c.changeType !== 'emergency' && !['closed', 'cancelled'].includes(c.status);
  const alert = conflicts.length > 0 || frozen;

  return (
    <ListRow
      accent={HUE}
      icon={type.icon}
      title={`${c.key} · ${c.title}`}
      subtitle={fmtWindow(c)}
      alert={alert}
      onClick={() => openCard('change', c.id)}
      meta={
        <>
          {conflicts.length > 0 && <ConflictChip other={conflicts[0].other} />}
          {!conflicts.length && frozen && (
            <Chip accent="red" icon={Snowflake} title={`Inside the ${freezes.map(f => f.name).join(', ')}`}>Freeze</Chip>
          )}
          <Chip accent={type.hue} icon={type.icon}>{type.label}</Chip>
          <Chip accent={rm.hue} icon={Gauge}>{rm.label} risk</Chip>
          <StatusPill status={c.status} />
          <Avatar name={personName(c.assigneeId, directory)} size="sm" />
          <PersonStatusMark id={c.assigneeId} />
        </>
      }
    />
  );
}

/* ==================================================================== *
 * BOARD
 * ==================================================================== */

function BoardView({ entries }) {
  const { t } = useTheme();
  const columns = useMemo(() => {
    const cols = LIFECYCLE.map(s => ({ ...s, items: entries.filter(e => e.change.status === s.key) }));
    const cancelled = entries.filter(e => e.change.status === 'cancelled');
    if (cancelled.length) cols.push({ key: 'cancelled', label: 'Canceled', icon: Ban, blurb: 'Withdrawn before implementation', items: cancelled });
    return cols;
  }, [entries]);

  return (
    <PageBody width="max-w-none">
      <div className="space-y-3">
        <div className="flex gap-3 overflow-x-auto pb-2">
          {columns.map(col => (
            <div key={col.key} className="w-64 flex-shrink-0">
              <div className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg mb-2', t.bgSubtle)}>
                <col.icon size={ICON.base} className={t.textMuted} />
                <span className={cx('text-sm font-medium flex-1 truncate', t.text)}>{col.label}</span>
                <span className={cx('text-xs tabular-nums', t.textMuted)}>{col.items.length}</span>
              </div>
              <div className="space-y-2">
                {col.items.map(e => <BoardCard key={e.change.id} entry={e} />)}
                {!col.items.length && (
                  <div className={cx('rounded-lg border border-dashed px-3 py-4 text-center text-[11px]', t.borderLight, t.textMuted)}>
                    {col.blurb}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageBody>
  );
}

function BoardCard({ entry }) {
  const { t, a } = useTheme();
  const { change: c, conflicts } = entry;
  const type = typeMeta(c.changeType);
  const rm = riskMeta(entry.risk);
  const directory = useStore(s => s.directory || []);
  const cAcc = a(HUE);
  const open = () => openCard('change', c.id);

  return (
    <Card
      role="button"
      tabIndex={0}
      className={cx(DENSITY.rowPad, 'cursor-pointer transition-colors', conflicts.length && a('red').borderStrong)}
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className={cx('w-1 h-4 rounded-full', cAcc.rail)} />
        <span className={cx('text-[11px] font-mono', t.textMuted)}>{c.key}</span>
        <span className="flex-1" />
        <type.icon size={ICON.sm} className={a(type.hue).fg} />
      </div>
      <p className={cx('text-sm font-medium leading-snug line-clamp-2', t.text)}>{c.title}</p>
      <p className={cx('text-[11px] mt-1 truncate', t.textMuted)}>{fmtWindow(c)}</p>
      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
        <Chip accent={rm.hue} icon={Gauge}>{rm.label}</Chip>
        <Chip accent={IMPACT[c.impact].hue}>{IMPACT[c.impact].label}</Chip>
        {!!conflicts.length && <ConflictChip other={conflicts[0].other} short />}
        <span className="flex-1" />
        <Avatar name={personName(c.assigneeId, directory)} size="sm" />
        <PersonStatusMark id={c.assigneeId} />
      </div>
    </Card>
  );
}

/* ==================================================================== *
 * CALENDAR
 * ==================================================================== */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function monthWeeks(anchor) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const cursor = new Date(first);
  cursor.setDate(1 - first.getDay());
  const weeks = [];
  for (let w = 0; w < 6; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      days.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(days);
  }
  return weeks.filter(week => week.some(d => d.getMonth() === anchor.getMonth()));
}

function CalendarView({ entries }) {
  const { t, a } = useTheme();
  const [anchor, setAnchor] = useState(() => new Date(NOW.getFullYear(), NOW.getMonth(), 1));

  const weeks = useMemo(() => monthWeeks(anchor), [anchor]);
  const monthLabel = anchor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const bookable = useMemo(
    () => entries.filter(e => e.change.plannedStart && e.change.status !== 'cancelled'),
    [entries],
  );

  const scheduled = useMemo(() => bookable.map(e => e.change), [bookable]);

  const monthFreezes = useMemo(() => {
    const from = weeks[0]?.[0];
    const to = weeks[weeks.length - 1]?.[6];
    if (!from || !to) return [];
    return FREEZE_WINDOWS.filter(f => rangesOverlap(startOfDay(f.start), endOfDay(f.end), from, endOfDay(to)));
  }, [weeks]);

  /* Conflicts were resolved against the WHOLE register when the entries were
   * built, so filtering the calendar down never hides the fact that a change
   * collides with one that is currently filtered out. */
  const conflictIndex = useMemo(() => {
    const map = new Map();
    for (const e of bookable) {
      if (e.conflicts.length) map.set(e.change.id, e.conflicts);
    }
    return map;
  }, [bookable]);

  const shift = (delta) => setAnchor(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));

  return (
    <PageBody width="max-w-6xl">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1">
            <IconButton icon={ChevronLeft} label="Previous month" onClick={() => shift(-1)} />
            <h3 className={cx('text-base font-semibold w-44 text-center', t.text)}>{monthLabel}</h3>
            <IconButton icon={ChevronRight} label="Next month" onClick={() => shift(1)} />
            <Button variant="outline" size="sm" className="ml-2"
              onClick={() => setAnchor(new Date(NOW.getFullYear(), NOW.getMonth(), 1))}>Today</Button>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className={cx('flex items-center gap-1.5 text-[11px]', t.textSecondary)}>
              <span className={cx('w-3 h-3 rounded', a('red').softStrong)} /> Freeze window
            </span>
            <span className={cx('flex items-center gap-1.5 text-[11px]', t.textSecondary)}>
              <span className={cx('w-3 h-3 rounded', a(HUE).softStrong)} /> Scheduled change
            </span>
            <span className={cx('flex items-center gap-1.5 text-[11px]', t.textSecondary)}>
              <TriangleAlert size={ICON.sm} className={a('red').fg} /> Conflict
            </span>
          </div>
        </div>

        {conflictIndex.size > 0 && (
          <Banner accent="red" icon={TriangleAlert} title={`${conflictIndex.size} change${conflictIndex.size === 1 ? '' : 's'} on this calendar has a conflict`} />
        )}

        <Card className="p-2 overflow-x-auto">
          <div className="min-w-[46rem]">
            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS.map(d => (
                <div key={d} className={cx('text-xs font-medium text-center py-1', t.textMuted)}>{d}</div>
              ))}
            </div>
            {weeks.map((week, wi) => (
              <CalendarWeek
                key={wi}
                week={week}
                anchor={anchor}
                changes={scheduled}
                conflictIndex={conflictIndex}
              />
            ))}
          </div>
        </Card>

        <Section title="Blackout and freeze windows">
          <div className={DENSITY.rowGap}>
            {FREEZE_WINDOWS.map(f => {
              const visible = monthFreezes.some(x => x.id === f.id);
              return (
                <Card key={f.id} className={cx(DENSITY.rowPad, 'flex items-start gap-3', !visible && 'opacity-60')}>
                  <IconTile icon={Snowflake} accent={f.hue} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={cx('text-sm font-medium', t.text)}>{f.name}</p>
                      <Chip accent={f.hue}>{fmtDate(f.start)} – {fmtDate(f.end)}</Chip>
                      <Chip accent="slate" icon={Boxes}>{f.scope}</Chip>
                      {visible && <Chip accent={HUE} icon={CalendarDays}>on this month</Chip>}
                    </div>
                    <p className={cx('text-xs mt-1 leading-relaxed', t.textSecondary)}>{f.reason}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </Section>
      </div>
    </PageBody>
  );
}

function CalendarWeek({ week, anchor, changes, conflictIndex }) {
  const { a } = useTheme();
  const weekStart = week[0];
  const weekEnd = endOfDay(week[6]);

  // Freeze ribbons drawn as shaded ranges across the columns they cover.
  const ribbons = FREEZE_WINDOWS
    .map(f => {
      const fs = startOfDay(f.start);
      const fe = endOfDay(f.end);
      if (!rangesOverlap(fs, fe, weekStart, weekEnd)) return null;
      const startCol = Math.max(0, week.findIndex(d => dayKey(d) === dayKey(fs) || d >= fs));
      let endCol = 6;
      for (let i = 6; i >= 0; i--) {
        if (week[i] <= fe) { endCol = i; break; }
      }
      return { freeze: f, startCol, span: Math.max(1, endCol - startCol + 1) };
    })
    .filter(Boolean);

  return (
    <div className="mb-1">
      {!!ribbons.length && (
        <div className="grid grid-cols-7 gap-1 mb-1">
          {ribbons.map(r => {
            const c = a(r.freeze.hue);
            return (
              <div
                key={r.freeze.id}
                title={`${r.freeze.name} — ${r.freeze.scope}. ${r.freeze.reason}`}
                style={{ gridColumn: `${r.startCol + 1} / span ${r.span}` }}
                className={cx('flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium truncate',
                  c.softStrong, c.fgOnSoft, c.border)}
              >
                <Snowflake size={ICON.xs} className="flex-shrink-0" />
                <span className="truncate">{r.freeze.name}</span>
              </div>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-7 gap-1">
        {week.map(day => (
          <CalendarDay
            key={dayKey(day)}
            day={day}
            inMonth={day.getMonth() === anchor.getMonth()}
            frozen={FREEZE_WINDOWS.filter(f => rangesOverlap(startOfDay(f.start), endOfDay(f.end), day, endOfDay(day)))}
            changes={changes.filter(c => rangesOverlap(c.plannedStart, c.plannedEnd, day, endOfDay(day)))}
            conflictIndex={conflictIndex}
          />
        ))}
      </div>
    </div>
  );
}

const DAY_LIMIT = 3;

function CalendarDay({ day, inMonth, frozen, changes, conflictIndex }) {
  const { t, a } = useTheme();
  /* A crowded day used to end in a plain "+2 more" that opened nothing — the
   * changes it counted could not be reached from the calendar at all. */
  const [all, setAll] = useState(false);
  const isToday = dayKey(day) === dayKey(NOW);
  const freeze = frozen[0];
  const fc = freeze ? a(freeze.hue) : null;
  const shown = all ? changes : changes.slice(0, DAY_LIMIT);
  const rest = changes.length - shown.length;

  return (
    <div className={cx('rounded-lg border min-h-24 p-1 flex flex-col gap-1',
      freeze ? cx(fc.soft, fc.border) : cx(t.bgCard, t.borderLight),
      !inMonth && 'opacity-45')}>
      <div className="flex items-center justify-between">
        <span className={cx('text-[11px] font-medium tabular-nums px-1 rounded',
          isToday ? cx(a(HUE).solid, 'text-white') : t.textMuted)}>{day.getDate()}</span>
        {freeze && <Snowflake size={ICON.xs} className={fc.fg} />}
      </div>
      {shown.map(c => {
        const conflicted = conflictIndex.has(c.id);
        const type = typeMeta(c.changeType);
        const cc = a(conflicted ? 'red' : type.hue);
        return (
          <button
            key={c.id}
            onClick={() => openCard('change', c.id)}
            title={`${c.key} · ${c.title}\n${fmtWindow(c)}${conflicted ? '\nConflicts with ' + conflictIndex.get(c.id).map(x => x.other.key).join(', ') : ''}`}
            className={cx('flex items-center gap-1 px-1 py-0.5 rounded text-[10px] font-medium text-left truncate border cursor-pointer',
              cc.soft, cc.fgOnSoft, conflicted ? cc.borderStrong : 'border-transparent')}
          >
            {conflicted ? <TriangleAlert size={ICON.xs} className="flex-shrink-0" /> : <type.icon size={ICON.xs} className="flex-shrink-0" />}
            <span className="truncate">{c.key} {c.title}</span>
          </button>
        );
      })}
      {rest > 0 && (
        <button onClick={() => setAll(true)} className={cx('text-[10px] px-1 text-left underline cursor-pointer', t.textSecondary)}>
          +{rest} more
        </button>
      )}
      {all && changes.length > DAY_LIMIT && (
        <button onClick={() => setAll(false)} className={cx('text-[10px] px-1 text-left underline cursor-pointer', t.textSecondary)}>
          Show fewer
        </button>
      )}
    </div>
  );
}

/* ==================================================================== *
 * THE CHANGE IS A POP-UP CARD. Never a three-panel page.
 *
 * It was once a full-page takeover with a `@3xl` three-column body, then a card
 * of ten stacked panels in which what the change TOUCHES — affected services
 * and assets, linked records, people — came eighth, ninth and tenth, each
 * edited a different way, two of them through a second dialog on top of the
 * card. A real mouse press inside one of those dialogs closed the card beneath
 * it, and a CAB vote was lost that way (audit 2026-11-27, fault 3).
 *
 * It is now the ticket card's anatomy, read first:
 *
 *   header             the title; then key · type · who raised it · the window
 *   WHERE IT STANDS    state, type, risk, conflicts; the lifecycle, read only;
 *                      who it is with and the control that changes that;
 *                      what blocks the next move, said before the click
 *   WHAT IS CHANGING   the description
 *   AFFECTED           services, assets and sites — rows that open their cards
 *   LINKED RECORDS     the problem behind it, the tickets it resolves, other
 *                      changes, and its approval run — rows that open their cards
 *   WINDOW             when, the freeze it lands in, the changes it collides with
 *   RISK ASSESSMENT    the score and how it was reached
 *   PLANNING           the four documents
 *   WHO SIGNS IT       the board, the on-call authority or the pre-approval —
 *                      and the vote is cast here, in the card
 *   REVIEW             what happened, once there is anything to say
 *   footer             Delete · Close · the ONE decision: the lifecycle move
 *
 * EVERYTHING IS WRITTEN IN PLACE. A block opens its own fields; a picker is a
 * panel inside its block; cancelling asks its reason in the strip; delete is
 * confirmed in the footer. No dialog is ever stacked on this card.
 *
 * ONE PLACE PER ACTION. "Submit to the CAB" used to exist twice — disabled in
 * the footer, never disabled in the CAB panel, where it also sent a scheduled
 * or closed change back to Authorize. "Close change" existed twice too. Both
 * are the footer's now.
 * ==================================================================== */

export function ChangeCard({ id, onClose }) {
  const raw = useStore(s => (s.changes || []).find(c => c.id === id || c.key === id) || null);
  if (!raw) return <CardMissing kind="change" id={id} />;
  return <ChangeCardBody raw={raw} onClose={onClose} />;
}

function ChangeCardBody({ raw, onClose }) {
  const { t } = useTheme();
  const all = useStore(s => s.changes || []);
  const directory = useStore(s => s.directory || []);
  const approvals = useStore(s => s.approvals || []);
  const policies = useStore(s => s.approvalPolicies || []);
  const queues = useStore(s => s.queues || []);
  const currentUser = useStore(s => s.currentUser);
  const [cancelling, setCancelling] = useState(false);

  const c = useMemo(() => normalize(raw), [raw]);
  const type = typeMeta(c.changeType);
  const approval = c.approvalId ? approvals.find(x => x.id === c.approvalId) || null : null;
  const conflicts = useMemo(() => conflictsFor(c, all), [c, all]);
  const freezes = useMemo(() => freezeClashes(c), [c]);
  const next = nextStateOf(c);
  /* A required custom field that is empty stops the close (W17.12, F6). W17.17: it is
   * not one of the blockers that disable the footer's move — Close change stays
   * enabled, a press changes nothing, and the strip's shared line names the field.
   * Canceling does not check (F2). */
  const closeCheck = useCloseBlock('change', raw);
  const blockers = blockersFor(c, { approval, freezes });
  const terminal = ['closed', 'cancelled'].includes(c.status);
  const policy = policyFor(c, policies);
  const risk = effectiveRisk(c);
  const rm = riskMeta(risk.key);
  const requester = personName(c.requestedById, directory);
  const frozen = freezes.length > 0 && c.changeType !== 'emergency' && !terminal;

  function submitForApproval() {
    if (!policy) return;
    const ctx = {
      requesterId: c.requestedById || currentUser?.id,
      directory,
      queues,
      changeType: c.changeType,
      risk: risk.key,
      impact: c.impact,
      title: c.title,
    };
    const request = startApproval(policy, ctx, {
      id: uid('apr'),
      subject: `${c.key} · ${c.title}`,
      targetType: 'change',
      targetId: c.id,
      now: nowISO(),
    });
    addTo('approvals', request);
    patchChange(c.id, { approvalId: request.id, status: 'authorize' });
  }

  function advance() {
    if (!next || blockers.length) return;
    if (next === 'closed' && !closeCheck.tryClose()) return;
    if (next === 'authorize') { submitForApproval(); return; }
    const patch = { status: next };
    if (next === 'implement') patch.actualStart = nowISO();
    if (next === 'review') patch.actualEnd = nowISO();
    if (next === 'closed') patch.actualEnd = c.actualEnd || nowISO();
    patchChange(c.id, patch);
  }

  /* The lifecycle as the track draws it. Types skip states rather than owning
   * private lists, so the same seven are always drawn and the skipped one is
   * marked — which is how a reader learns a standard change never sees the CAB. */
  const path = pathFor(c.changeType);
  const at = path.indexOf(c.status);
  const steps = LIFECYCLE.map(step => {
    const skipped = type.skips.includes(step.key);
    const pos = path.indexOf(step.key);
    const state = skipped ? 'skipped'
      : c.status === 'cancelled' ? 'todo'
        : step.key === c.status ? 'active'
          : at >= 0 && pos >= 0 && pos < at ? 'done' : 'todo';
    return {
      key: step.key, label: step.label, icon: step.icon, state,
      hint: skipped ? `${type.label} changes skip ${step.label}` : step.blurb,
    };
  });

  /* The block that is blocking the footer opens ready to write; every other
   * block reads. The reader is told what is in the way, and it is open. */
  const assessing = c.status === 'assess';
  const openPlanning = assessing && authorisationGaps(c).length > 0;
  const openRisk = assessing && !risk.scored.complete && c.changeType !== 'emergency';
  const openReview = c.status === 'review' && !c.outcome;

  return (
    <Modal
      record
      open
      size="modalXl"
      accent={HUE}
      icon={type.icon}
      onClose={onClose}
      title={c.title}
      /* Identity in one line, in the header that never scrolls away. Nothing
         below may say any of it again. It used to read as a breadcrumb —
         "Changes › Normal change › CHG-1046" — none of whose parts could be
         pressed, and one of which was not a place. */
      subtitle={<>{c.key} · {type.label} change · raised by <PersonLink key={c.requestedById} id={c.requestedById} name={requester} />{' '}<PersonStatusMark id={c.requestedById} /> · {fmtWindow(c)}</>}
      bodyClassName="p-0"
      footer={
        <RecordFooter
          kind="change"
          name={c.key}
          cascadeNote={() => ['The risk assessment, plans, approval link and post-implementation review go with it.', usedInLine(deleteImpact('change', c.id))].filter(Boolean).join(' ')}
          onDelete={() => { deleteRecord('change', c.id); onClose(); }}
          note={blockers.length > 0 && !terminal && next
            ? `${blockers.length} ${blockers.length === 1 ? 'thing blocks' : 'things block'} the next step — named at the top`
            : c.updatedAt ? `Updated ${fmtDateTime(c.updatedAt)}` : null}
          onClose={onClose}
          primary={!terminal && next && (
            /* ONE DECISION IN THE FOOTER — the lifecycle move, disabled with its
               reasons named in the strip. */
            <Button variant="grad" module={MODULE} icon={ArrowRight} disabled={blockers.length > 0} onClick={advance}>
              {transitionLabel(c, next)}
            </Button>
          )}
        />
      }
    >
      <div className="@container">
        {/* ---------- WHERE IT STANDS ---------- */}
        <CardStrip>
          <div className="flex items-center gap-2 flex-wrap">
            <StatusPill status={c.status} />
            <Chip accent={type.hue} icon={type.icon}>{type.label}</Chip>
            <Chip accent={rm.hue} icon={Gauge}>{rm.label} risk</Chip>
            {conflicts.map(x => <ConflictChip key={x.other.id} other={x.other} />)}
            {frozen && <Chip accent="red" icon={Snowflake}>Inside a freeze</Chip>}
          </div>

          <LifecycleTrack steps={steps} accent={HUE} label="Change lifecycle" />

          {/* WHO IT IS WITH, and the one control that changes that. It was the
              last block of the card; on a problem it was the first row. */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cx('text-xs', t.textMuted)}>Requested by</span>
            <Avatar name={requester} size="sm" />
            <PersonLink key={c.requestedById} id={c.requestedById} name={requester} className="text-xs" />
            <PersonStatusMark id={c.requestedById} />
            <Divider vertical className="h-4" />
            <span className={cx('text-xs', t.textMuted)}>Implementer</span>
            {c.assigneeId
              ? <><Avatar name={personName(c.assigneeId, directory)} size="sm" /><PersonLink key={c.assigneeId} id={c.assigneeId} name={personName(c.assigneeId, directory)} className="text-xs" /><PersonStatusMark id={c.assigneeId} /></>
              : <Chip accent="amber" icon={CircleAlert}>Nobody is named</Chip>}
            {/* Implementers come from the DIRECTORY, not the agent roster: the
                people who run changes are engineers, and half of them never
                take a ticket. Only active people are offered (W17.2); the one
                already named stays in the list so opening the card changes nothing. */}
            <PeoplePicker
              label="Implementer"
              pillLabel={c.assigneeId ? 'Reassign' : 'Assign'}
              people={offerable(directory, [c.assigneeId])}
              value={c.assigneeId}
              noneLabel="Nobody yet"
              noneHint="The change has no implementer"
              onChange={(v) => patchChange(c.id, { assigneeId: v })}
            />
            {!terminal && (
              <span className="ml-auto">
                <Button variant="outline" size="sm" icon={Ban} aria-expanded={cancelling}
                  onClick={() => setCancelling(v => !v)}>Cancel change</Button>
              </span>
            )}
          </div>

          {cancelling && !terminal && <CancelForm change={c} onDone={() => setCancelling(false)} />}

          <ChangeFields change={c} section="strip" />

          {c.status === 'cancelled' && (
            <StripNote accent="gray" icon={Ban} title="This change was canceled">
              <p>{c.cancelReason || 'No reason was recorded.'}</p>
            </StripNote>
          )}

          {!terminal && next && <Blocked label={transitionLabel(c, next)} blockers={blockers} />}
          {!terminal && next === 'closed' && <CloseBlockedLine block={closeCheck} />}
        </CardStrip>

        {/* ---------- WHAT IT IS, AND WHAT IT TOUCHES ---------- */}
        <DescriptionBlock change={c} />
        <AffectedBlock change={c} />
        <LinksBlock change={c} approval={approval} />

        {/* ---------- WHEN, HOW RISKY, HOW ---------- */}
        <WindowBlock change={c} conflicts={conflicts} freezes={freezes} />
        <RiskBlock change={c} startOpen={openRisk} />
        <PlanningBlock change={c} startOpen={openPlanning} />

        {/* ---------- WHO SIGNS IT ---------- */}
        {type.approval === 'none'
          ? <StandardBlock change={c} />
          : <AuthorityBlock change={c} approval={approval} policy={policy} onRaise={submitForApproval} />}

        {/* ---------- WHAT HAPPENED ---------- */}
        <ReviewBlock change={c} startOpen={openReview} />

        {/* ---------- WHAT PEOPLE SAID — last in the scroll (W17.9) ---------- */}
        <CardBlock title="Comments">
          <CommentThread kind="change" id={c.id} accent={HUE} />
        </CardBlock>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * Custom fields (W17.12) — the fields Configuration placed in one section
 * of this card, after its built-in facts. `section` is an id from
 * src/config/sections/changes.js; `editing` is the block's own switch where
 * it has one, otherwise the slot offers its own "Fill in" for empty fields.
 * ------------------------------------------------------------------ */

function ChangeFields({ change: c, section, editing }) {
  return (
    <CustomFieldSlot kind="change" record={c} sectionId={section} editing={editing} accent={HUE}
      onChange={(patch) => patchChange(c.id, patch)} />
  );
}

/* ------------------------------------------------------------------ *
 * Cancel — asked in the strip, where the button is
 * ------------------------------------------------------------------ */

function CancelForm({ change: c, onDone }) {
  const { t, a } = useTheme();
  const [reason, setReason] = useState('');
  return (
    <div className={cx('rounded-xl border p-3 space-y-2', a('red').border, t.bgCard)}>
      <p className={cx('text-sm font-medium', t.text)}>Why is it being canceled?</p>
      <Textarea accent="red" rows={2} value={reason} autoFocus
        aria-label="Why is it being canceled"
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. Superseded by CHG-1051, which does the same work inside the September window." />
      <div className="flex items-center gap-2 flex-wrap">
        <span className={cx('text-xs flex-1 min-w-0', t.textMuted)}>
          Canceling keeps the assessment, the plans and any votes already cast.
        </span>
        <Button variant="outline" size="sm" onClick={onDone}>Keep it open</Button>
        <Button variant="solid" accent="red" size="sm" icon={Ban} disabled={!reason.trim()}
          onClick={() => { patchChange(c.id, { status: 'cancelled', cancelReason: reason.trim() }); onDone(); }}>
          Cancel the change
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * What is changing
 * ------------------------------------------------------------------ */

function DescriptionBlock({ change: c }) {
  const [editing, setEditing] = useState(false);
  const raised = fmtDate(c.createdAt);
  return (
    <CardBlock
      title="What is changing"
      note={raised === '—' ? null : `raised ${raised}`}
      action={<EditButton editing={editing} label="Edit the description" accent={HUE} onToggle={() => setEditing(v => !v)} />}
    >
      {editing ? (
        <div className="space-y-2">
          <Input accent={HUE} aria-label="Change title" value={c.titleText} placeholder="Title"
            onChange={(e) => patchChange(c.id, { title: e.target.value })} />
          <Textarea
            accent={HUE}
            rows={4}
            aria-label="Description"
            value={c.description}
            placeholder="Describe the change in the words a board member who does not work on this system would use."
            onChange={(e) => patchChange(c.id, { description: e.target.value })}
          />
        </div>
      ) : (
        <ReadText value={c.description} empty="No description has been written yet." />
      )}
      <ChangeFields change={c} section="what-is-changing" editing={editing} />
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * Affected — what the change touches. Every one of them is a record
 * somewhere else, so every one of them is a link.
 * ------------------------------------------------------------------ */

function AffectedBlock({ change: c }) {
  const { t } = useTheme();
  const catalog = useCatalogServices();
  const assets = useStore(s => s.assets || []);
  const models = useStore(s => s.assetModels || []);
  const locations = useStore(s => s.locations || []);
  const directory = useStore(s => s.directory || []);
  const [picking, setPicking] = useState(null);     // 'service' | 'asset'

  /* Written under the seed's names, which the customer portal and the estate
   * read; the legacy name is cleared so the two can never disagree. */
  const setServices = (ids) => patchChange(c.id, { affectedCatalogItemIds: ids, affectedProductIds: undefined });
  const setAssets = (ids) => patchChange(c.id, { assetIds: ids, affectedAssetIds: undefined });

  const serviceRows = useMemo(() => catalog.items
    .filter(n => !c.affectedProductIds.includes(n.id))
    .map(n => ({
      id: n.id, icon: Package, accent: ITEM_HUE, title: n.name, subtitle: n.path,
      search: `${n.name} ${n.path}`.toLowerCase(),
    })), [catalog, c.affectedProductIds]);

  const assetRows = useMemo(() => assets
    .filter(x => !c.affectedAssetIds.includes(x.id))
    .map(x => {
      const v = assetView(x, models);
      const holder = personName(x.assignedToId, directory);
      return {
        id: x.id, icon: v.icon, accent: v.hue, title: v.title,
        subtitle: joinDots([v.label, x.assignedToId ? holder : null]),
        search: `${v.title} ${v.label} ${x.assignedToId ? holder : ''} ${x.serial || ''}`.toLowerCase(),
      };
    }), [assets, models, directory, c.affectedAssetIds]);

  const touched = c.affectedProductIds.length + c.affectedServices.length;
  const nothing = !c.affectedProductIds.length && !c.affectedAssetIds.length && !c.affectedLocationIds.length;

  return (
    <CardBlock
      title="Affected"
      note={`${touched} service${touched === 1 ? '' : 's'} · ${c.affectedAssetIds.length} asset${c.affectedAssetIds.length === 1 ? '' : 's'}`}
      action={
        <>
          <Button variant="soft" accent={ITEM_HUE} size="sm" icon={Plus} aria-expanded={picking === 'service'}
            onClick={() => setPicking(p => (p === 'service' ? null : 'service'))}>Add a service</Button>
          <Button variant="soft" accent={HARDWARE_HUE} size="sm" icon={Plus} aria-expanded={picking === 'asset'}
            onClick={() => setPicking(p => (p === 'asset' ? null : 'asset'))}>Add an asset</Button>
        </>
      }
    >
      {picking === 'service' && (
        <InlinePicker accent={ITEM_HUE} verb="Add" title="Add an affected service" hint="A catalog item this change touches"
          placeholder="Search the catalog…" rows={serviceRows}
          empty="Every catalog item is already on this change."
          onPick={(id) => setServices([...c.affectedProductIds, id])}
          onClose={() => setPicking(null)} />
      )}
      {picking === 'asset' && (
        <InlinePicker accent={HARDWARE_HUE} verb="Add" title="Add an affected asset" hint="A unit or license this change touches"
          placeholder="Search the estate…" rows={assetRows}
          empty="Every asset is already on this change."
          onPick={(id) => setAssets([...c.affectedAssetIds, id])}
          onClose={() => setPicking(null)} />
      )}

      {!nothing && (
        <div className="grid gap-1.5 @2xl:grid-cols-2">
          {c.affectedProductIds.map(id => {
            const node = catalog.all.find(n => n.id === id);
            return (
              <RecordRow key={id} accent={ITEM_HUE} icon={Package} missing={!node}
                title={node ? node.name : id}
                subtitle={node ? joinDots(['Catalog item', node.path]) : 'Catalog item is not in this workspace'}
                onOpen={() => openCard('catalogitem', id)}
                removeLabel="Remove service"
                onRemove={() => setServices(c.affectedProductIds.filter(x => x !== id))} />
            );
          })}
          {c.affectedAssetIds.map(id => {
            const asset = assets.find(x => x.id === id);
            const v = assetView(asset, models);
            return (
              <RecordRow key={id} accent={v?.hue} icon={v?.icon} missing={!asset}
                title={v ? v.name : id}
                subtitle={v
                  ? <>{v.detail || v.label}{asset.assignedToId && <> · <RowPerson id={asset.assignedToId} name={personName(asset.assignedToId, directory)} />{' '}<PersonStatusMark id={asset.assignedToId} /></>}</>
                  : 'Asset is not in this workspace'}
                meta={asset?.status ? <StatusPill status={asset.status} /> : null}
                onOpen={() => openCard('asset', id)}
                removeLabel="Remove asset"
                onRemove={() => setAssets(c.affectedAssetIds.filter(x => x !== id))} />
            );
          })}
          {c.affectedLocationIds.map(id => {
            const loc = locations.find(l => l.id === id);
            return (
              <RecordRow key={id} accent={LOCATION_HUE} icon={MapPin} missing={!loc}
                title={loc ? loc.name : id}
                subtitle={loc ? joinDots(['Location', loc.type]) : 'Location is not in this workspace'}
                onOpen={() => openCard('location', id)} />
            );
          })}
        </div>
      )}

      {!!c.affectedServices.length && (
        <div className="flex items-baseline gap-2 flex-wrap">
          <GroupLabel className="flex-shrink-0">Components</GroupLabel>
          <ChipGroup items={c.affectedServices} max={6} accent="slate" icon={Server} />
        </div>
      )}

      {(!c.affectedProductIds.length || !c.affectedAssetIds.length) && (
        <p className={cx('text-xs', t.textMuted)}>
          {joinDots([
            !c.affectedProductIds.length ? 'No catalog service recorded.' : null,
            !c.affectedAssetIds.length ? 'No asset recorded.' : null,
          ])}
        </p>
      )}
      <ChangeFields change={c} section="affected" />
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * Linked records — typed links, and the approval run
 * ------------------------------------------------------------------ */

/** How far an approval run has got, in one line. */
function approvalProgress(approval) {
  const p = safeProgress(approval);
  if (!p.totalStages) return 'No stages recorded';
  return `${p.approvals} of ${p.need} approvals · stage ${p.stageNumber} of ${p.totalStages}`;
}

function LinksBlock({ change: c, approval }) {
  const { t } = useTheme();
  const tickets = useStore(s => s.tickets || []);
  const problems = useStore(s => s.problems || []);
  const changes = useStore(s => s.changes || []);
  const [adding, setAdding] = useState(false);
  const [linkType, setLinkType] = useState('caused_by');

  /* A seeded change carries its links as two id arrays and the customer portal
   * reads those arrays, so they are rewritten with the typed list — one fact,
   * kept in step in both shapes rather than left to drift. */
  function writeLinks(links) {
    patchChange(c.id, {
      links,
      linkedProblemIds: links.filter(l => problems.some(p => p.id === l.id)).map(l => l.id),
      linkedTicketIds: links.filter(l => tickets.some(x => x.id === l.id)).map(l => l.id),
    });
  }

  /* A change can be linked to another change. The picker used to offer problems
   * and tickets only. */
  const candidates = useMemo(() => {
    const linked = new Set(c.links.map(l => l.id));
    return [
      ...problems.map(p => ({ id: p.id, icon: OctagonAlert, accent: ENTITIES.problem.hue, title: p.title || p.id, subtitle: joinDots(['Problem', p.key]) })),
      ...tickets.map(x => ({ id: x.id, icon: Inbox, accent: ENTITIES.ticket.hue, title: x.subject || x.title || x.id, subtitle: joinDots(['Ticket', x.key]) })),
      ...changes.filter(x => x.id !== c.id).map(x => ({ id: x.id, icon: GitBranch, accent: HUE, title: x.title || x.id, subtitle: joinDots(['Change', x.key]) })),
    ]
      .filter(r => !linked.has(r.id))
      .map(r => ({ ...r, search: `${r.title} ${r.subtitle}`.toLowerCase() }));
  }, [problems, tickets, changes, c.id, c.links]);

  const count = c.links.length;

  return (
    <CardBlock
      title="Linked records"
      note={joinDots([
        count ? `${count} typed link${count === 1 ? '' : 's'}` : 'Nothing linked yet',
        approval ? 'its approval' : null,
      ])}
      action={
        <Button variant="soft" accent="slate" size="sm" icon={Link2} aria-expanded={adding}
          onClick={() => setAdding(v => !v)}>Link a record</Button>
      }
    >
      {adding && (
        <InlinePicker accent="slate" verb="Link" title="Link a record" hint={linkMeta(linkType).hint}
          placeholder="Search problems, tickets and changes…" rows={candidates}
          empty="Every record is already linked."
          onPick={(id) => writeLinks([...c.links, { type: linkType, id }])}
          onClose={() => setAdding(false)}>
          <Field label="Link type">
            <TileGroup
              columns={4} value={linkType} onChange={setLinkType}
              options={Object.values(LINK_TYPES).map(l => ({ value: l.key, label: l.label, icon: l.icon, accent: l.hue }))}
            />
          </Field>
        </InlinePicker>
      )}

      {(count > 0 || approval) && (
        <div className={DENSITY.rowGap}>
          {c.links.map((link, i) => {
            const lm = linkMeta(link.type);
            const target = resolveLink(link, { tickets, problems, changes });
            return (
              <RecordRow
                key={`${link.type}-${link.id}-${i}`}
                accent={target.hue}
                icon={target.icon}
                missing={!target.kind}
                title={target.label}
                subtitle={target.kind ? joinDots([target.noun, target.ref]) : 'Linked record is not in this workspace'}
                meta={
                  <>
                    <Chip accent={lm.hue} icon={lm.icon}>{lm.label}</Chip>
                    {target.status && <StatusPill status={target.status} />}
                  </>
                }
                onOpen={() => openCard(target.kind, link.id)}
                removeLabel="Remove link"
                onRemove={() => writeLinks(c.links.filter((l, idx) => idx !== i))}
              />
            );
          })}

          {/* THE APPROVAL IS A LINKED RECORD TOO. A normal change reached it from
              a button in the CAB panel; an emergency change only from a menu in
              the footer that opened downward out of the card and was clipped to
              a sliver. It is a row here for both, and it opens in this frame. */}
          {approval && (
            <RecordRow
              accent={ENTITIES.approval.hue}
              icon={Stamp}
              title={`Approval · ${approval.policyName || 'approval run'}`}
              subtitle={approvalProgress(approval)}
              meta={<StatusPill status={approval.state} />}
              onOpen={() => openCard('approval', approval.id)}
            />
          )}
        </div>
      )}

      {!count && !adding && (
        <p className={cx('text-xs', t.textMuted)}>
          Link the problem that caused this change and the tickets it resolves.
        </p>
      )}
      <ChangeFields change={c} section="linked-records" />
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * Window — when, the freeze it lands in, the changes it collides with
 * ------------------------------------------------------------------ */

function WindowBlock({ change: c, conflicts, freezes }) {
  const { t } = useTheme();
  const [editing, setEditing] = useState(false);
  const inWindow = insideMaintenanceWindow(c.plannedStart);

  return (
    <CardBlock
      title="Window"
      note={fmtWindow(c)}
      action={<EditButton editing={editing} label="Reschedule" accent={HUE} onToggle={() => setEditing(v => !v)} />}
    >
      {editing && (
        <div className="grid gap-3 @2xl:grid-cols-2">
          <Field label="Planned start">
            <Input accent={HUE} type="datetime-local" aria-label="Planned start" value={toLocalInput(c.plannedStart)}
              onChange={(e) => patchChange(c.id, { plannedStart: fromLocalInput(e.target.value) })} />
          </Field>
          <Field label="Planned end">
            <Input accent={HUE} type="datetime-local" aria-label="Planned end" value={toLocalInput(c.plannedEnd)}
              onChange={(e) => patchChange(c.id, { plannedEnd: fromLocalInput(e.target.value) })} />
          </Field>
        </div>
      )}

      {c.plannedStart && inWindow === false && c.changeType !== 'emergency' && (
        <Banner accent="amber" icon={Clock} title="Outside the approved maintenance windows">
          Approved windows are {MAINTENANCE_WINDOWS.map(w => w.label).join(' and ')}.
        </Banner>
      )}

      {!!freezes.length && (
        <Banner accent="red" icon={Snowflake}
          title={`Inside ${freezes.length === 1 ? 'a freeze window' : `${freezes.length} freeze windows`}`}>
          {freezes.map(f => (
            <span key={f.id} className="block mt-1">
              <strong className={t.text}>{f.name}</strong> ({fmtDate(f.start)} – {fmtDate(f.end)}, {f.scope}). {f.reason}
            </span>
          ))}
          {c.changeType === 'emergency'
            ? <span className="block mt-1">Emergency change is permitted inside a freeze, but the freeze owner must be on the call.</span>
            : <span className="block mt-1">Move the window, or raise the work as an emergency change.</span>}
        </Banner>
      )}

      {!!conflicts.length && (
        <Banner accent="red" icon={TriangleAlert}
          title={`Conflicts with ${conflicts.length} other change${conflicts.length === 1 ? '' : 's'}`}>
          {conflicts.map(({ other, products, assets, services }) => (
            <ConflictLine key={other.id} other={other} products={products} assets={assets} services={services} />
          ))}
        </Banner>
      )}

      <p className={cx('text-xs', t.textMuted)}>
        <strong className={t.textSecondary}>Actual:</strong> {fmtDateTime(c.actualStart)} → {fmtDateTime(c.actualEnd)}
      </p>
      <ChangeFields change={c} section="window" editing={editing} />
    </CardBlock>
  );
}

function ConflictLine({ other, products, assets, services }) {
  const { t } = useTheme();
  const catalog = useCatalogServices();
  const assetRecords = useStore(s => s.assets || []);
  const models = useStore(s => s.assetModels || []);
  const shared = [
    ...products.map(id => nameOfService(id, catalog)),
    ...assets.map(id => nameOfAsset(id, assetRecords, models)),
    ...(services || []),
  ];
  return (
    <span className="block mt-1.5">
      {/* The other change opens in this frame, and the frame offers one step
          back to this one. It used to swap the card's content with no way back. */}
      <button className={cx('font-medium underline text-left cursor-pointer', t.text)} onClick={() => openCard('change', other.id)}>
        {other.key} · {other.title}
      </button>
      <span className="block">
        Its window ({fmtWindow(other)}) overlaps this one, and both touch{' '}
        <strong className={t.text}>{shared.join(', ')}</strong>.
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ *
 * Risk + impact
 *
 * READ: the score, the verdict, and the table that shows how it was reached —
 * which is the whole reason risk is not a dropdown. WRITE: the questionnaire.
 * It was the tallest block on the card, eight groups of tiles open on arrival,
 * and it pushed everything the change touches far below the fold.
 * ------------------------------------------------------------------ */

function RiskBlock({ change: c, startOpen }) {
  const { t, a } = useTheme();
  const [editing, setEditing] = useEditing(startOpen);
  const risk = effectiveRisk(c);
  const scored = risk.scored;
  const rm = riskMeta(risk.key);
  const im = IMPACT[c.impact];
  const cell = matrixCell(risk.key, c.impact);

  function answer(qid, value) {
    const answers = { ...c.riskAnswers, [qid]: value };
    patchChange(c.id, { riskAnswers: answers, risk: bandFor(assessRisk(answers).points).key });
  }

  return (
    <CardBlock
      title="Risk assessment"
      note={`${scored.answered} of ${scored.total} questions answered · ${scored.points} of ${scored.max} risk points`}
      action={
        <EditButton editing={editing} accent={HUE} onToggle={() => setEditing(v => !v)}
          label={scored.answered ? 'Edit answers' : 'Answer the questions'} />
      }
    >
      {risk.source === 'stored' && (
        <Banner accent="amber" icon={CircleAlert} title="This risk value was carried in, not derived">
          The questionnaire has not been answered — showing the stored value <strong>{rm.label}</strong>.
        </Banner>
      )}
      {risk.source === 'derived' && c.storedRisk && c.storedRisk !== risk.key && (
        <Banner accent="amber" icon={CircleAlert} title="The derived value disagrees with the one on the record">
          The record was raised as <strong>{riskMeta(c.storedRisk).label}</strong>; the answers below score
          <strong> {rm.label}</strong>.
        </Banner>
      )}
      {risk.source === 'partial' && (
        <Banner accent="amber" icon={CircleAlert} title="Provisional score">
          {scored.answered} of {scored.total} questions answered.
        </Banner>
      )}

      <Banner accent={cell.hue} icon={Scale} title={`${cell.label} — ${rm.label} risk × ${im.label} impact`}>
        {cell.guidance}
      </Banner>

      {editing && (
        <div className="space-y-3">
          {RISK_QUESTIONS.map(q => (
            <Field key={q.id} label={q.prompt}>
              {q.kind === 'yesno' ? (
                <TileGroup
                  columns={2}
                  value={c.riskAnswers[q.id] === true ? 'yes' : c.riskAnswers[q.id] === false ? 'no' : c.riskAnswers[q.id]}
                  onChange={(v) => answer(q.id, v)}
                  options={[
                    { value: 'yes', label: 'Yes', icon: Check, accent: q.risky === 'yes' ? 'red' : 'emerald', hint: q.notes.yes },
                    { value: 'no', label: 'No', icon: X, accent: q.risky === 'no' ? 'red' : 'emerald', hint: q.notes.no },
                  ]}
                />
              ) : (
                <TileGroup
                  columns={4}
                  value={c.riskAnswers[q.id]}
                  onChange={(v) => answer(q.id, v)}
                  options={q.options.map(o => ({
                    value: o.value, label: o.label, hint: `+${o.points}`,
                    accent: o.points >= 3 ? 'red' : o.points === 2 ? 'orange' : o.points === 1 ? 'amber' : 'emerald',
                  }))}
                />
              )}
            </Field>
          ))}

          <div className="grid gap-4 @2xl:grid-cols-2">
            <div>
              <GroupLabel>Impact if it goes wrong</GroupLabel>
              <div className="mt-2">
                <TileGroup
                  columns={3}
                  value={c.impact}
                  onChange={(v) => patchChange(c.id, { impact: v })}
                  options={SCALE_KEYS.map(k => ({
                    value: k, label: IMPACT[k].label, hint: IMPACT[k].blurb, accent: IMPACT[k].hue, icon: Boxes,
                  }))}
                />
              </div>
            </div>
            <div>
              <GroupLabel>Risk × impact</GroupLabel>
              <RiskMatrix risk={risk.key} impact={c.impact} />
            </div>
          </div>
          <Divider />
        </div>
      )}

      {/* The derivation — shown reading and writing alike. */}
      <div>
        <GroupLabel>How that risk value was reached</GroupLabel>
        <div className={cx('mt-2 rounded-lg border overflow-hidden', t.borderLight)}>
          {scored.rows.map((r, i) => (
            <div key={r.q.id} className={cx('flex items-center gap-2 px-3 py-1.5 text-xs',
              i > 0 && 'border-t', t.borderLight)}>
              <span className={cx('flex-1 min-w-0 truncate', r.answer == null ? t.textMuted : t.textSecondary)}>
                {r.q.prompt}
              </span>
              {r.answer == null
                ? <Chip accent="gray">Unanswered</Chip>
                : <Chip accent={r.points > 0 ? 'red' : 'emerald'} title={r.note || ''}>{r.label}</Chip>}
              <span className={cx('w-10 text-right font-mono tabular-nums',
                r.points > 0 ? a('red').fg : t.textMuted)}>
                {r.points > 0 ? `+${r.points}` : '0'}
              </span>
            </div>
          ))}
          <div className={cx('flex items-center gap-2 px-3 py-2 border-t', t.borderLight, t.bgSubtle)}>
            <span className={cx('flex-1 text-xs font-medium', t.text)}>Total</span>
            <span className={cx('font-mono tabular-nums text-sm font-semibold', t.text)}>
              {scored.points} / {scored.max}
            </span>
          </div>
        </div>

        {/* Band ladder */}
        <div className="mt-3">
          <div className="flex gap-1">
            {RISK_BANDS.map(b => {
              const acc = a(b.hue);
              const active = b.key === scored.band.key;
              return (
                <div key={b.key}
                  style={{ flexGrow: b.max - b.min + 1 }}
                  className={cx('rounded px-2 py-1 text-[10px] font-medium text-center border',
                    active ? cx(acc.softStrong, acc.borderStrong, acc.fgOnSoft) : cx(t.bgSubtle, 'border-transparent', t.textMuted))}>
                  {b.label} · {b.min}–{b.max}
                </div>
              );
            })}
          </div>
          <p className={cx('text-[11px] mt-1.5', t.textSecondary)}>
            {scored.points} points lands in <strong className={a(scored.band.hue).fg}>{scored.band.label}</strong>.
          </p>
        </div>
      </div>
      <ChangeFields change={c} section="risk-assessment" editing={editing} />
    </CardBlock>
  );
}

function RiskMatrix({ risk, impact }) {
  const { t, a } = useTheme();
  return (
    <div className="mt-2">
      <div className="grid grid-cols-4 gap-1 text-[10px]">
        <div />
        {SCALE_KEYS.slice().reverse().map(k => (
          <div key={k} className={cx('text-center font-medium py-0.5', t.textMuted)}>
            {IMPACT[k].label}
          </div>
        ))}
        {SCALE_KEYS.map(rk => (
          <React.Fragment key={rk}>
            <div className={cx('flex items-center justify-end pr-1 font-medium', t.textMuted)}>
              {riskMeta(rk).label}
            </div>
            {SCALE_KEYS.slice().reverse().map(ik => {
              const cell = matrixCell(rk, ik);
              const acc = a(cell.hue);
              const here = rk === risk && ik === impact;
              return (
                <div key={ik}
                  title={`${riskMeta(rk).label} risk × ${IMPACT[ik].label} impact — ${cell.label}. ${cell.guidance}`}
                  className={cx('rounded h-9 flex items-center justify-center font-medium border-2',
                    acc.softStrong, acc.fgOnSoft,
                    here ? acc.borderStrong : 'border-transparent', here ? '' : 'opacity-50')}>
                  {here ? cell.label : ''}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <p className={cx('text-[10px] mt-1 text-right', t.textMuted)}>impact →</p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Planning — the four documents a change cannot leave assessment without
 * ------------------------------------------------------------------ */

function PlanningBlock({ change: c, startOpen }) {
  const { t, a } = useTheme();
  const [editing, setEditing] = useEditing(startOpen);
  const gaps = planningGaps(c);
  const blocking = authorisationGaps(c);
  const emergency = c.changeType === 'emergency';
  const early = ['new', 'assess'].includes(c.status);
  const owed = (plan) => (emergency && plan.id !== 'justification'
    ? 'Owed to the retrospective review'
    : 'Required before authorization');

  return (
    <CardBlock
      title="Planning"
      note={gaps.length
        ? `${gaps.length} of ${PLANS.length} documents still empty`
        : 'All four planning documents are complete'}
      action={<EditButton editing={editing} label="Edit the plans" doneLabel={STOP_EDITING} accent={HUE} onToggle={() => setEditing(v => !v)} />}
    >
      {!!blocking.length && early && (
        <Banner accent="amber" icon={ShieldAlert} title="These block the change leaving assessment">
          {blocking.map(g => g.label).join(', ')}.
        </Banner>
      )}
      {emergency && early && gaps.length > blocking.length && (
        <p className={cx('text-xs', t.textMuted)}>
          An emergency change is paged on its justification. The other documents are owed to the retrospective review.
        </p>
      )}
      {PLANS.map(p => {
        const empty = !String(c[p.id] || '').trim();
        /* The history sits under the note, outside the read/edit switch (W17.9). */
        return (
          <div key={p.id}>
            {editing ? (
              <Field label={p.label} hint={p.hint} required error={empty ? owed(p) : undefined}>
                {/* Written, then SAVED — never committed a keystroke at a time. These
                    are the documents the footer's decision is gated on, and half a
                    sentence used to be enough to open the gate. */}
                <NoteField
                  accent={HUE}
                  rows={p.id === 'justification' ? 2 : 4}
                  aria-label={p.label}
                  value={c[p.id]}
                  placeholder={p.hint}
                  saveLabel={`Save ${p.label.toLowerCase()}`}
                  onSave={(text) => patchChange(c.id, { [p.id]: text })}
                  history={{ kind: 'change', id: c.id, field: p.id }}
                />
              </Field>
            ) : (
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <p.icon size={ICON.sm} className={empty ? a('amber').fg : t.textMuted} />
                  <GroupLabel>{p.label}</GroupLabel>
                </div>
                <ReadText value={c[p.id]} empty={`Empty — ${owed(p).toLowerCase()}.`} />
              </div>
            )}
            <NoteHistory kind="change" id={c.id} field={p.id} className="mt-1" />
          </div>
        );
      })}
      <ChangeFields change={c} section="planning" editing={editing} />
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * Who signs it — the CAB for a normal change, the on-call authority for an
 * emergency one. One block, because it is one job: a real approval run through
 * @/lib/approvals.js, with every member's decision on a row.
 *
 * THE VOTE IS CAST IN THE CARD. It opened a dialog on top of the card, and a
 * real mouse press on Approve dismissed the card underneath before the click
 * landed: held for 120 ms, as a person holds it, the vote was not recorded.
 * ------------------------------------------------------------------ */

function AuthorityBlock({ change: c, approval, policy, onRaise }) {
  const { t, a } = useTheme();
  const directory = useStore(s => s.directory || []);
  const queues = useStore(s => s.queues || []);
  const currentUser = useStore(s => s.currentUser);
  const configured = useStore(s => (s.approvalPolicies || []).some(p => p.id === (approval?.policyId || policy?.id)));
  const [voting, setVoting] = useState(null);       // the approver whose decision is being recorded

  const oncall = typeMeta(c.changeType).approval === 'oncall';
  const hue = oncall ? 'red' : 'amber';
  const title = oncall ? 'On-call authorization' : 'Change Advisory Board';
  const policyId = approval?.policyId || policy?.id;
  const policyName = approval?.policyName || policy?.name || (oncall ? 'Emergency change authority' : 'Normal change approval');

  /* "Fix the policy in Business Rules" used to be a sentence with nowhere to
   * go. The policy is a record, so its name is a link to its card. */
  const policyLink = configured ? (
    <button aria-label={`Open the policy ${policyName}`} className={cx('font-medium underline text-left cursor-pointer', t.text)}
      onClick={() => openCard('policy', policyId)}>
      {policyName}
    </button>
  ) : <strong className={t.text}>{policyName}</strong>;

  if (!approval) {
    const stuck = c.status === 'authorize';
    const before = ['new', 'assess'].includes(c.status);
    return (
      <CardBlock
        title={title}
        note="No approval raised yet"
        /* Raised from the footer, as part of the lifecycle move. The button is
           only HERE when the change is already waiting at Authorize with
           nothing to wait for — the one state the footer cannot repair. It
           used to sit here always, ungated, and on a scheduled or closed
           change it sent the record back to Authorize. */
        action={stuck && (
          <Button variant="soft" accent={hue} size="sm" icon={oncall ? Siren : Stamp} onClick={onRaise}>
            {oncall ? 'Page the on-call authority' : 'Raise the approval'}
          </Button>
        )}
      >
        <div className={cx('text-xs leading-relaxed', t.textSecondary)}>
          <p>Governed by {policyLink}.{policy?.description ? ` ${policy.description}` : ''}</p>
          {policyIsFallback(policy) && (
            <p className="mt-1">
              <code>{policy.id}</code> is not configured in Business Rules — using the built-in definition.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {/* A spec may name a queue or a role rather than a person, so let the
              approvals engine describe it — `spec.userId` is often undefined. */}
          {(policy?.stages?.[0]?.approvers || []).map((spec, i) => (
            <React.Fragment key={i}>
              <Chip accent={hue} icon={User}>
                {spec.kind === 'user' && spec.userId
                  ? <PersonLink key={spec.userId} id={spec.userId} name={describeApprover(spec, { directory, queues })} />
                  : describeApprover(spec, { directory, queues })}
              </Chip>
              {spec.kind === 'user' && spec.userId && <PersonStatusMark id={spec.userId} />}
            </React.Fragment>
          ))}
        </div>
        <p className={cx('text-xs', t.textMuted)}>
          {before
            ? `“${transitionLabel(c, 'authorize')}” in the footer raises it, once the assessment is complete.`
            : stuck ? 'This change is waiting for an approval that was never raised.'
              : 'No approval run is recorded on this change.'}
        </p>
        <ChangeFields change={c} section="authority" />
      </CardBlock>
    );
  }

  const p = safeProgress(approval);
  const stages = safeStages(approval);
  const stateHue = approval.state === 'approved' ? 'emerald' : approval.state === 'rejected' ? 'red' : hue;

  return (
    <CardBlock
      title={title}
      note={`${policyName} · stage ${p.stageNumber} of ${p.totalStages}`}
      action={
        <>
          <StatusPill status={approval.state} />
          <Button variant="soft" accent={ENTITIES.approval.hue} size="sm" icon={Stamp}
            onClick={() => openCard('approval', approval.id)}>Open the approval</Button>
        </>
      }
    >
      {configured && (
        <p className={cx('text-xs', t.textSecondary)}>Governed by {policyLink}.</p>
      )}
      {!configured && (
        <Banner accent="blue" icon={Info}>
          <code>{policyId}</code> is not configured in Business Rules — using the built-in definition.
        </Banner>
      )}

      {!stages.length && (
        <Banner accent="red" icon={ShieldAlert} title="This approval has no stages" />
      )}

      {stages.map((stage, si) => {
        const need = stageQuorum(stage);
        const yes = stage.decisions.filter(d => d.verdict === 'approved').length;
        const current = si === (approval.currentStage || 0);
        return (
          <div key={stage.id || si} className={cx('rounded-lg border overflow-hidden', t.borderLight, current && a(stateHue).border)}>
            <div className={cx('flex items-center gap-2 px-3 py-2 border-b', t.borderLight, t.bgSubtle)}>
              <Stamp size={ICON.base} className={t.textMuted} />
              <span className={cx('text-sm font-medium flex-1 truncate', t.text)}>{stage.name}</span>
              <Chip accent={yes >= need ? 'emerald' : hue}>
                {stage.rule === 'any' ? 'any one authorizes' : `quorum ${yes} of ${need}`}
              </Chip>
              <StatusPill status={stage.state === 'pending' ? 'todo' : stage.state} />
            </div>

            {stage.unresolved && (
              <div className="p-3">
                <Banner accent="red" icon={ShieldAlert} title="This stage resolved to nobody">
                  The approver specification matched no one in the directory.{' '}
                  {configured
                    ? <button className={cx('underline font-medium cursor-pointer', t.text)} onClick={() => openCard('policy', policyId)}>Fix the policy</button>
                    : 'Configure the policy in Business Rules.'}
                </Banner>
              </div>
            )}

            <div className={cx('divide-y', t.divideSoft)}>
              {stage.approverIds.map(id => {
                const d = stage.decisions.find(x => x.approverId === id);
                const isMe = id === currentUser?.id;
                const open = current && approval.state === 'awaiting' && !d;
                /* The engine refuses a vote from whoever raised the change. The
                   row used to offer the button anyway, and pressing it did nothing.
                   The live directory is passed (W17.3): a member suspended or
                   deprovisioned after the run started can no longer vote. */
                const may = open && canDecide(approval, id, directory);
                const own = !d && id === approval.requesterId;
                const name = personName(id, directory);
                return (
                  <div key={id}>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <Avatar name={name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className={cx('text-xs font-medium truncate', t.text)}>
                          <PersonLink key={id} id={id} name={name} />{isMe && ' (you)'}{' '}<PersonStatusMark id={id} />
                        </p>
                        {d?.comment && <p className={cx('text-[11px] truncate', t.textMuted)}>“{d.comment}”</p>}
                        {!d && current && (
                          <p className={cx('text-[11px]', t.textMuted)}>
                            {own ? 'Raised this change — cannot vote on it' : open ? 'Awaiting decision' : 'Did not vote'}
                          </p>
                        )}
                      </div>
                      {d && (
                        <>
                          <span className={cx('text-[11px]', t.textMuted)}>{fmtDate(d.at)}</span>
                          <Chip accent={d.verdict === 'approved' ? 'emerald' : 'red'} icon={d.verdict === 'approved' ? Check : X}>
                            {d.verdict === 'approved' ? (oncall ? 'Authorized' : 'Approved') : (oncall ? 'Refused' : 'Rejected')}
                          </Chip>
                        </>
                      )}
                      {may && voting !== id && (
                        <Button variant={isMe ? 'soft' : 'ghost'} size="xs" accent={isMe ? 'emerald' : 'gray'} icon={Stamp}
                          onClick={() => setVoting(id)}>
                          {isMe ? 'Cast your vote' : 'Record vote'}
                        </Button>
                      )}
                    </div>
                    {may && voting === id && (
                      <VoteForm approval={approval} approverId={id} name={name} onBehalf={!isMe}
                        signedInAs={currentUser?.name} onDone={() => setVoting(null)} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {approval.state === 'approved' && !oncall && (
        <Banner accent="emerald" icon={CircleCheck} title="The board authorized this change">
          {c.status === 'authorize'
            ? <>Press <strong>{transitionLabel(c, 'scheduled')}</strong> to book the window.</>
            : 'Its window is booked.'}
        </Banner>
      )}
      {approval.state === 'approved' && oncall && (
        <Banner accent="amber" icon={ClipboardCheck} title="Retrospective CAB review is now owed">
          Record the outcome at close.
        </Banner>
      )}
      {approval.state === 'rejected' && (
        <Banner accent="red" icon={CircleX} title={oncall ? 'The on-call authority refused this change' : 'The board rejected this change'}>
          Revise the plan and raise a replacement, or cancel this record.
        </Banner>
      )}
      <ChangeFields change={c} section="authority" />
    </CardBlock>
  );
}

/** One decision, recorded on the member's own row. */
function VoteForm({ approval, approverId, name, onBehalf, signedInAs, onDone }) {
  const { t } = useTheme();
  const directory = useStore(s => s.directory || []);
  const [comment, setComment] = useState('');
  const reveal = useReveal();

  /* The live directory goes with the vote (W17.3), so a member who left since
   * the run started is skipped and the record says so. */
  function cast(verdict) {
    patchIn('approvals', approval.id, (prev) =>
      decide(prev, { approverId, verdict, comment, now: nowISO(), directory }));
    onDone();
  }

  return (
    <div ref={reveal} className={cx('px-3 py-2.5 space-y-2 border-t', t.borderLight, t.bgSubtle)}>
      <p className={cx('text-xs font-medium', t.text)}>Record {name}'s decision</p>
      {onBehalf && (
        <p className={cx('text-[11px]', t.textSecondary)}>
          Recording on behalf of a board member — you are signed in as {signedInAs || 'this user'}.
        </p>
      )}
      <Input accent="amber" aria-label="Comment on the decision" value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="One sentence is enough — e.g. Backout is rehearsed and the window is outside the retail peak." />
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onDone}>Not now</Button>
        <Button variant="soft" accent="red" size="sm" icon={X} onClick={() => cast('rejected')}>Reject</Button>
        <Button variant="solid" accent="emerald" size="sm" icon={Check} onClick={() => cast('approved')}>Approve</Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Standard — deliberately NO approval stage
 * ------------------------------------------------------------------ */

function StandardBlock({ change: c }) {
  const { t } = useTheme();
  const template = STANDARD_TEMPLATES.find(x => x.id === c.templateId) || null;
  return (
    <CardBlock title="Pre-approved" note="No CAB stage">
      {template ? (
        <div className={cx('rounded-lg border px-3 py-2', t.borderLight)}>
          <div className="flex items-center gap-1.5">
            <ShieldCheck size={ICON.sm} className={t.textMuted} />
            <GroupLabel>Template</GroupLabel>
          </div>
          <p className={cx('text-sm font-medium mt-0.5', t.text)}>{template.name}</p>
          <p className={cx('text-xs mt-0.5', t.textSecondary)}>
            Editing the plans here does not change the template.
          </p>
        </div>
      ) : (
        <p className={cx('text-xs', t.textSecondary)}>
          No template is recorded on this change.
        </p>
      )}
      <ChangeFields change={c} section="authority" />
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * Post-implementation review
 * ------------------------------------------------------------------ */

function ReviewBlock({ change: c, startOpen }) {
  const { t } = useTheme();
  const [editing, setEditing] = useEditing(startOpen);
  const reviewable = ['implement', 'review', 'closed'].includes(c.status);
  if (!reviewable) return null;

  const closed = c.status === 'closed';
  const outcome = c.outcome ? OUTCOMES[c.outcome] : null;

  return (
    <CardBlock
      title="Post-implementation review"
      note={closed ? `Closed ${fmtDateTime(c.actualEnd || c.plannedEnd)}` : 'Recorded at close'}
      action={
        <>
          {outcome && <Chip accent={outcome.hue} icon={outcome.icon}>{outcome.label}</Chip>}
          <EditButton editing={editing} accent={HUE} doneLabel={STOP_EDITING} onToggle={() => setEditing(v => !v)}
            label={outcome ? 'Edit the review' : 'Record the review'} />
        </>
      }
    >
      {c.changeType === 'emergency' && (
        <Banner accent="amber" icon={Siren} title="This review goes to the CAB retrospectively" />
      )}

      {editing ? (
        <>
          <Field label="Outcome">
            <TileGroup
              columns={4}
              value={c.outcome || ''}
              onChange={(v) => patchChange(c.id, { outcome: v })}
              options={Object.values(OUTCOMES).map(o => ({
                value: o.key, label: o.label, icon: o.icon, accent: o.hue, hint: o.blurb,
              }))}
            />
          </Field>
          <Field label="Review notes" hint="What actually happened, what was learned, and whether the backout was needed.">
            <NoteField
              accent={HUE} rows={3} value={c.reviewNotes}
              aria-label="Review notes"
              placeholder="e.g. Completed 40 minutes inside the window. Replica lag spiked to 90s during cutover; reporting was stale for six minutes. No backout required."
              saveLabel="Save review notes"
              onSave={(text) => patchChange(c.id, { reviewNotes: text })}
              history={{ kind: 'change', id: c.id, field: 'reviewNotes' }}
            />
          </Field>
        </>
      ) : (
        <ReadText value={c.reviewNotes}
          empty={outcome ? 'No review notes were written.' : 'No outcome has been recorded yet.'} />
      )}
      <NoteHistory kind="change" id={c.id} field="reviewNotes" className="mt-1" />

      {!!c.followUps.length && (
        <div>
          <GroupLabel>Follow-ups this review produced</GroupLabel>
          <ul className={cx('mt-1.5 space-y-1 text-xs', t.textSecondary)}>
            {c.followUps.map((f, i) => (
              <li key={i} className="flex items-start gap-2">
                <CornerDownRight size={ICON.sm} className={cx(t.textMuted, 'flex-shrink-0 mt-0.5')} />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={cx('grid grid-cols-2 gap-2 text-xs', t.textSecondary)}>
        <div><GroupLabel>Actual start</GroupLabel><p className={cx('mt-0.5', t.text)}>{fmtDateTime(c.actualStart)}</p></div>
        <div><GroupLabel>Actual end</GroupLabel><p className={cx('mt-0.5', t.text)}>{fmtDateTime(c.actualEnd)}</p></div>
      </div>

      {/* Closing is the footer's decision, and only the footer's. */}
      {c.status === 'review' && !c.outcome && (
        <p className={cx('text-[11px]', t.textMuted)}>Pick an outcome first.</p>
      )}
      <ChangeFields change={c} section="post-implementation-review" editing={editing} />
    </CardBlock>
  );
}

/* ==================================================================== *
 * New change — raised from the page, so it is a dialog over the page. It
 * never sits on a card.
 * ==================================================================== */

function NewChangeModal({ open, onClose, existing, orgId }) {
  const { t } = useTheme();
  const currentUser = useStore(s => s.currentUser);
  const directory = useStore(s => s.directory || []);
  const catalog = useCatalogServices();

  const [type, setType] = useState('normal');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState(STANDARD_TEMPLATES[0].id);
  const [assigneeId, setAssigneeId] = useState('');
  const [justification, setJustification] = useState('');
  const [productIds, setProductIds] = useState([]);
  const [win, setWin] = useState(() => defaultChangeWindow());

  useEffect(() => {
    if (!open) return;
    setType('normal'); setTitle(''); setDescription('');
    setTemplateId(STANDARD_TEMPLATES[0].id);
    setAssigneeId(''); setJustification(''); setProductIds([]);
    setWin(defaultChangeWindow());
  }, [open]);

  const template = STANDARD_TEMPLATES.find(x => x.id === templateId) || STANDARD_TEMPLATES[0];
  const meta = typeMeta(type);
  const ready = title.trim() && (type !== 'emergency' || justification.trim());

  function create() {
    if (!ready) return;
    const base = {
      ...changeBase({
        existing,
        title: title.trim(),
        description: description.trim(),
        changeType: type,
        requestedById: currentUser?.id || USR.ADMIN,
        assigneeId: assigneeId || null,
        orgId,
      }),
      affectedCatalogItemIds: productIds,
    };

    if (type === 'standard') {
      // A standard change inherits the approved procedure and its pre-approval:
      // it is created already scheduled, with no CAB stage in its path.
      const end = new Date(new Date(win.start).getTime() + template.hours * 36e5).toISOString();
      addTo('changes', {
        ...base,
        status: 'scheduled',
        templateId: template.id,
        impact: template.impact,
        risk: bandFor(assessRisk(template.riskAnswers).points).key,
        riskAnswers: { ...template.riskAnswers },
        implementationPlan: template.implementationPlan,
        backoutPlan: template.backoutPlan,
        testPlan: template.testPlan,
        justification: justification.trim() || template.justification,
        plannedStart: win.start,
        plannedEnd: end,
      });
    } else if (type === 'emergency') {
      addTo('changes', {
        ...base,
        status: 'assess',
        impact: 'high',
        risk: 'high',
        riskAnswers: {},
        implementationPlan: '',
        backoutPlan: '',
        testPlan: '',
        justification: justification.trim(),
        plannedStart: nowISO(),
        plannedEnd: new Date(new Date(nowISO()).getTime() + 2 * 36e5).toISOString(),
      });
    } else {
      addTo('changes', {
        ...base,
        status: 'new',
        impact: 'moderate',
        risk: null,
        riskAnswers: {},
        implementationPlan: '',
        backoutPlan: '',
        testPlan: '',
        justification: justification.trim(),
        plannedStart: win.start,
        plannedEnd: win.end,
      });
    }

    onClose();
    /* The new record opens as its card over the page it was raised from. It
     * used to drop the reader on the List whichever drawing they were in. */
    openCard('change', base.id);
  }

  return (
    <Modal
      open={open} onClose={onClose} accent={HUE} size="modalLg" icon={GitBranch}
      title="Raise a change"
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>{nextChangeKey(existing)} · {meta.label}</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module={MODULE} icon={Check} disabled={!ready} onClick={create}>
              {type === 'standard' ? 'Book it' : type === 'emergency' ? 'Raise emergency change' : 'Raise change'}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Change type">
          <TileGroup
            columns={3} value={type} onChange={setType}
            options={TYPE_KEYS.map(k => ({
              value: k, label: CHANGE_TYPES[k].label, icon: CHANGE_TYPES[k].icon,
              accent: CHANGE_TYPES[k].hue, hint: CHANGE_TYPES[k].tagline,
            }))}
          />
        </Field>

        <Field label="Title" required>
          <Input accent={HUE} value={title} aria-label="Title" onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Fail over the primary billing database to the Elk Grove replica" />
        </Field>

        {type === 'standard' && (
          <Field label="Approved template" required>
            <Select accent={HUE} value={templateId} aria-label="Approved template" onChange={(e) => setTemplateId(e.target.value)}
              options={STANDARD_TEMPLATES.map(x => ({ value: x.id, label: `${x.name} · ${x.hours}h` }))} />
          </Field>
        )}

        <Field label="Description">
          <Textarea accent={HUE} rows={3} value={description} aria-label="Description" onChange={(e) => setDescription(e.target.value)}
            placeholder="What is being changed, on what, and what a reader needs to know to judge it." />
        </Field>

        <Field
          label="Justification"
          required={type === 'emergency'}
          hint={type === 'emergency'
            ? 'Required when the change is raised.'
            : 'Can be filled in during assessment.'}
        >
          <Textarea accent={HUE} rows={2} value={justification} aria-label="Justification" onChange={(e) => setJustification(e.target.value)}
            placeholder={type === 'emergency'
              ? 'e.g. Primary billing node is failing writes; every tenant checkout is erroring.'
              : 'e.g. Storage is at 86% and will exhaust before the next quarterly window.'} />
        </Field>

        <div className="grid sm:grid-cols-2 gap-3">
          <Field label={type === 'emergency' ? 'Work starts' : 'Planned start'}>
            <Input accent={HUE} type="datetime-local" aria-label="Planned start" value={toLocalInput(win.start)}
              onChange={(e) => setWin(w => ({ ...w, start: fromLocalInput(e.target.value) }))} />
          </Field>
          <Field label={type === 'standard' ? `Planned end (${template.hours}h from start)` : 'Planned end'}>
            <Input accent={HUE} type="datetime-local" aria-label="Planned end"
              value={toLocalInput(type === 'standard'
                ? new Date(new Date(win.start).getTime() + template.hours * 36e5).toISOString()
                : win.end)}
              disabled={type === 'standard'}
              onChange={(e) => setWin(w => ({ ...w, end: fromLocalInput(e.target.value) }))} />
          </Field>
        </div>

        <Field label="Implementer">
          <Select accent={HUE} value={assigneeId} placeholder="Assign later" aria-label="Implementer"
            onChange={(e) => setAssigneeId(e.target.value)}
            options={offerable(directory, [assigneeId]).map(p => ({ value: p.id, label: `${p.name} · ${p.title}` }))} />
        </Field>

        <Field label="Affected services">
          {catalog.items.length ? (
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-auto">
              {catalog.items.map(p => {
                const on = productIds.includes(p.id);
                return (
                  <button key={p.id} aria-pressed={on}
                    onClick={() => setProductIds(ids => on ? ids.filter(x => x !== p.id) : [...ids, p.id])}>
                    <Chip accent={on ? ITEM_HUE : 'gray'} icon={on ? Check : Package} title={p.path}>{p.name}</Chip>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className={cx('text-xs', t.textMuted)}>No catalog services are configured yet.</p>
          )}
        </Field>

        {!!FREEZE_WINDOWS.filter(f => rangesOverlap(win.start, win.end, startOfDay(f.start), endOfDay(f.end))).length && (
          <Banner accent="red" icon={Snowflake} title="That window is inside a freeze">
            {FREEZE_WINDOWS
              .filter(f => rangesOverlap(win.start, win.end, startOfDay(f.start), endOfDay(f.end)))
              .map(f => `${f.name} (${fmtDate(f.start)} – ${fmtDate(f.end)})`).join('; ')}.
            {type === 'emergency' ? ' Permitted for emergency change, with the freeze owner on the call.' : ' Pick another window, or raise this as an emergency change.'}
          </Banner>
        )}
      </div>
    </Modal>
  );
}
