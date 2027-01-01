/**
 * Automation seed — five production-shaped workflows for Northwind Systems.
 *
 * SHAPE (the contract with src/views/Automations.jsx)
 * --------------------------------------------------
 *   automation := {
 *     id, name, description, active, ownerId, audience, tags,
 *     createdAt, updatedAt,
 *     stats:  { runs7d, errors7d, avgMs, lastRunAt },
 *     sample: the item that "Test workflow" runs with — a snapshot of a REAL
 *             record where one exists (its `id` comes from ./ids.js, so a test
 *             run can link to the record it ran on), plus `__now` so date
 *             operators in the condition engine resolve against the demo clock
 *             rather than the wall clock,
 *     nodes:  [ { id, type, name, x, y, config, disabled?, demo? } ],
 *     connections: [ { id, from, fromPort, to, toPort } ],
 *   }
 *
 * `demo` is the only non-production field: it lets the seed pin the item count,
 * duration and outcome a node produces in a test run, so the demo run is
 * believable AND deterministic instead of random. One node — the PagerDuty HTTP
 * call in BREACH_ESCALATE — is pinned to `outcome: 'error'` on purpose, because
 * a workflow canvas that can only ever show green never shows you what a failed
 * branch looks like.
 *
 * Node positions are laid out left-to-right on the canvas grid (18px dots, the
 * editor snaps to 10). Sticky notes are nodes of type `util.sticky`, exactly as
 * they are in n8n, so they move, copy and delete with everything else.
 *
 * Cross-domain ids come from ./ids.js. Never spell another domain's id here.
 */

import { AUTO, Q, USR, SF, POL, CRS, CUR, SLA, ORG, TKT, LIC } from './ids.js';

/* ==================================================================== *
 * 1. TRIAGE — the flow every support team writes first.
 *
 * A ticket lands, and the question is only ever "does this one jump the
 * queue?". VIP contacts and Enterprise-plan organisations do; everything else
 * goes to General for human triage, and the false branch says so out loud
 * rather than leaving the ticket unrouted.
 * ==================================================================== */

const TRIAGE = {
  id: AUTO.TRIAGE,
  name: 'Triage — VIP and Enterprise fast path',
  description: 'Every inbound customer ticket is checked for VIP contact or Enterprise plan. Matches are raised to urgent, pinned to Customer Support and paged to the on-call lead. Everything else lands in General for human triage.',
  active: true,
  ownerId: USR.LISA,
  audience: 'external',
  tags: ['support', 'routing', 'sla'],
  createdAt: '2026-03-04T10:12:00',
  updatedAt: '2026-08-14T16:20:00',
  stats: { runs7d: 214, errors7d: 2, avgMs: 940, lastRunAt: '2026-08-16T08:41:12' },
  sample: {
    __now: '2026-08-16T09:00:00',
    ticket: {
      id: TKT.HALCYON_IMPORT,
      key: 'TKT-4805',
      title: 'Bulk catalog import stalls at 40% for files over 20,000 rows',
      description: 'The import stops at about 40% with no error. Splitting the file in three works.',
      priority: 'medium',
      status: 'open',
      source: 'portal',
      queueId: Q.SUPPORT,
      labels: ['import', 'enterprise'],
    },
    requester: { name: 'Mei Tanaka', email: 'mei.t@halcyonclinical.example', vip: false, isExternal: true, department: 'Customer' },
    org: { id: ORG.HALCYON, name: 'Halcyon Clinical', plan: 'Enterprise', slaId: SLA.ENTERPRISE },
  },
  nodes: [
    {
      id: 'tri-note',
      type: 'util.sticky',
      name: 'Note',
      x: 40, y: 60, w: 300, h: 104,
      config: {
        hue: 'amber',
        text: 'Runs AFTER form routing. A ticket already has a queue when it gets here — this flow only overrides it for the fast path.',
      },
    },
    {
      id: 'tri-trigger',
      type: 'trigger.ticketCreated',
      name: 'Ticket Created',
      x: 60, y: 220,
      config: { queueId: Q.SUPPORT, sources: ['portal', 'email', 'chat'], audience: 'external' },
      demo: { items: 1, ms: 14 },
    },
    {
      id: 'tri-if',
      type: 'logic.if',
      name: 'VIP or Enterprise?',
      x: 340, y: 220,
      config: {
        conditions: {
          match: 'any',
          rows: [
            { field: 'requester.vip', op: 'is_true' },
            { field: 'org.plan', op: 'is', value: 'Enterprise' },
          ],
        },
      },
      demo: { ms: 26 },
    },
    {
      id: 'tri-priority',
      type: 'action.setPriority',
      name: 'Raise to urgent',
      x: 640, y: 120,
      config: { priority: 'urgent', reason: 'VIP / Enterprise fast path — {{ $json.org.name }}' },
      demo: { ms: 118 },
    },
    {
      id: 'tri-queue',
      type: 'action.assignQueue',
      name: 'Pin to Customer Support',
      x: 920, y: 120,
      config: { queueId: Q.SUPPORT, assigneeId: USR.LISA, note: 'Assigned to the team lead so it is never left in the pool.' },
      demo: { ms: 96 },
    },
    {
      id: 'tri-notify',
      type: 'action.notify',
      name: 'Page the on-call lead',
      x: 1200, y: 120,
      config: {
        channel: 'slack',
        target: '#support-escalations',
        message: 'Urgent {{ $json.org.plan }} ticket {{ $json.ticket.key }} — {{ $json.ticket.title }}',
      },
      demo: { ms: 402 },
    },
    {
      id: 'tri-general',
      type: 'action.assignQueue',
      name: 'Assign to General',
      x: 640, y: 330,
      config: { queueId: Q.GENERAL, note: 'Human triage within one business hour.' },
      demo: { ms: 88 },
    },
  ],
  connections: [
    { id: 'tri-c1', from: 'tri-trigger', fromPort: 'main', to: 'tri-if', toPort: 'main' },
    { id: 'tri-c2', from: 'tri-if', fromPort: 'true', to: 'tri-priority', toPort: 'main' },
    { id: 'tri-c3', from: 'tri-priority', fromPort: 'main', to: 'tri-queue', toPort: 'main' },
    { id: 'tri-c4', from: 'tri-queue', fromPort: 'main', to: 'tri-notify', toPort: 'main' },
    { id: 'tri-c5', from: 'tri-if', fromPort: 'false', to: 'tri-general', toPort: 'main' },
  ],
};

/* ==================================================================== *
 * 2. ONBOARDING — the flow that proves the three products are one product.
 *
 * A People Ops intake form starts an approval, fans out provisioning work by
 * department, runs facilities and payroll in parallel, and finishes by
 * enrolling the new starter in the curriculum that teaches their job function.
 * Service management, work management and training in one graph.
 * ==================================================================== */

const ONBOARDING = {
  id: AUTO.ONBOARDING,
  name: 'New hire onboarding',
  description: 'New Hire form → hiring-manager approval → department-specific provisioning tasks, facilities and payroll in parallel, then automatic enrollment in the role curriculum with a 14-day due date.',
  active: true,
  ownerId: USR.PATTI,
  audience: 'internal',
  tags: ['people-ops', 'provisioning', 'training'],
  createdAt: '2026-01-19T09:40:00',
  updatedAt: '2026-08-11T11:05:00',
  stats: { runs7d: 6, errors7d: 0, avgMs: 3120, lastRunAt: '2026-08-14T13:02:44' },
  sample: {
    __now: '2026-08-16T09:00:00',
    // No ticket key: Sam joined on 4 August and the request that brought him in
    // is not in the seed, so the sample names the person and not a record.
    ticket: { title: 'New hire — Sam Whitfield (Support Specialist)', status: 'open', subformId: SF.NEW_HIRE, queueId: Q.PEOPLE, labels: ['onboarding'] },
    requester: { name: 'Lisa Park', email: 'lisa.p@northwind.example', department: 'Support', vip: false, isExternal: false },
    answers: { startDate: '2026-08-04', amount: 2450, quantity: 1, accessLevel: 'write' },
    hire: { name: 'Sam Whitfield', title: 'Support Specialist', department: 'Support', manager: 'Lisa Park', site: 'Austin' },
  },
  nodes: [
    {
      id: 'onb-note',
      type: 'util.sticky',
      name: 'Note',
      x: 40, y: 100, w: 300, h: 112,
      config: {
        hue: 'violet',
        text: 'Approval is blocking on purpose. Nothing is provisioned and no license is bought until the hiring manager has said yes.',
      },
    },
    {
      id: 'onb-note-2',
      type: 'util.sticky',
      name: 'Note',
      x: 1440, y: 130, w: 280, h: 96,
      config: {
        hue: 'indigo',
        text: 'Enrollment is the training platform doing service management’s job: day one, the curriculum is already waiting.',
      },
    },
    {
      id: 'onb-form',
      type: 'trigger.ticketCreated',
      name: 'Form Submitted — New Hire',
      x: 60, y: 300,
      config: { subformId: SF.NEW_HIRE, queueId: Q.PEOPLE, sources: ['portal'], audience: 'internal' },
      demo: { items: 1, ms: 18 },
    },
    {
      id: 'onb-approval',
      type: 'action.startApproval',
      name: 'Hiring manager approval',
      x: 330, y: 300,
      config: { policyId: POL.NEW_HIRE, waitForDecision: true, dueDays: 2, note: 'Approve start date, seat and equipment budget.' },
      demo: { ms: 640 },
    },
    {
      id: 'onb-switch',
      type: 'logic.switch',
      name: 'Route by department',
      x: 620, y: 290,
      config: {
        field: 'requester.department',
        fallback: true,
        cases: [
          { id: 'eng', label: 'Product', value: 'Product' },
          { id: 'sales', label: 'Sales', value: 'Sales' },
          { id: 'support', label: 'Support', value: 'Support' },
        ],
      },
      demo: { ms: 22 },
    },
    {
      id: 'onb-eng',
      type: 'action.createTask',
      name: 'Build engineering laptop',
      x: 900, y: 120,
      config: { title: 'Build engineering laptop + repo access for {{ $json.hire.name }}', queueId: Q.IT, assigneeId: USR.EMMA, dueDays: 5, priority: 'high' },
      demo: { ms: 140 },
    },
    {
      id: 'onb-sales',
      type: 'action.createTask',
      name: 'Build sales laptop + CRM seat',
      x: 900, y: 232,
      config: { title: 'Build sales laptop and provision CRM seat for {{ $json.hire.name }}', queueId: Q.IT, assigneeId: USR.EMMA, dueDays: 5, priority: 'high' },
      demo: { ms: 132 },
    },
    {
      id: 'onb-support',
      type: 'action.createTask',
      name: 'Build support workstation',
      x: 900, y: 344,
      config: { title: 'Build support workstation + Storefront sandbox for {{ $json.hire.name }}', queueId: Q.IT, assigneeId: USR.DEVON, dueDays: 5, priority: 'high' },
      demo: { ms: 138 },
    },
    {
      id: 'onb-other',
      type: 'action.createTask',
      name: 'Standard workstation build',
      x: 900, y: 456,
      config: { title: 'Standard workstation build for {{ $json.hire.name }}', queueId: Q.IT, assigneeId: USR.EMMA, dueDays: 5, priority: 'medium' },
      demo: { ms: 128 },
    },
    {
      id: 'onb-facilities',
      type: 'action.createTask',
      name: 'Desk, badge and parking',
      x: 1180, y: 280,
      config: { title: 'Desk, badge and parking at {{ $json.hire.site }}', queueId: Q.FACILITIES, assigneeId: USR.LINDA, dueDays: 7, priority: 'medium' },
      demo: { ms: 152 },
    },
    {
      id: 'onb-people',
      type: 'action.createTask',
      name: 'Welcome pack and payroll',
      x: 1180, y: 540,
      config: { title: 'Welcome pack, payroll and benefits enrollment for {{ $json.hire.name }}', queueId: Q.PEOPLE, assigneeId: USR.PATTI, dueDays: 3, priority: 'high' },
      demo: { ms: 146 },
    },
    {
      id: 'onb-merge',
      type: 'logic.merge',
      name: 'Wait for both tracks',
      x: 1460, y: 400,
      config: { mode: 'append' },
      demo: { ms: 12 },
    },
    {
      id: 'onb-course',
      type: 'action.enrollCourse',
      name: 'Enroll in role curriculum',
      x: 1720, y: 400,
      config: { courseId: CRS.SUPPORT_FOUNDATIONS, curriculumId: CUR.SUPPORT_AGENT, dueDays: 14, notify: true },
      demo: { ms: 288 },
    },
  ],
  connections: [
    { id: 'onb-c1', from: 'onb-form', fromPort: 'main', to: 'onb-approval', toPort: 'main' },
    { id: 'onb-c2', from: 'onb-approval', fromPort: 'main', to: 'onb-switch', toPort: 'main' },
    { id: 'onb-c3', from: 'onb-switch', fromPort: 'eng', to: 'onb-eng', toPort: 'main' },
    { id: 'onb-c4', from: 'onb-switch', fromPort: 'sales', to: 'onb-sales', toPort: 'main' },
    { id: 'onb-c5', from: 'onb-switch', fromPort: 'support', to: 'onb-support', toPort: 'main' },
    { id: 'onb-c6', from: 'onb-switch', fromPort: 'fallback', to: 'onb-other', toPort: 'main' },
    { id: 'onb-c7', from: 'onb-eng', fromPort: 'main', to: 'onb-facilities', toPort: 'main' },
    { id: 'onb-c8', from: 'onb-sales', fromPort: 'main', to: 'onb-facilities', toPort: 'main' },
    { id: 'onb-c9', from: 'onb-support', fromPort: 'main', to: 'onb-facilities', toPort: 'main' },
    { id: 'onb-c10', from: 'onb-other', fromPort: 'main', to: 'onb-facilities', toPort: 'main' },
    { id: 'onb-c11', from: 'onb-approval', fromPort: 'main', to: 'onb-people', toPort: 'main' },
    { id: 'onb-c12', from: 'onb-facilities', fromPort: 'main', to: 'onb-merge', toPort: 'a' },
    { id: 'onb-c13', from: 'onb-people', fromPort: 'main', to: 'onb-merge', toPort: 'b' },
    { id: 'onb-c14', from: 'onb-merge', fromPort: 'main', to: 'onb-course', toPort: 'main' },
  ],
};

/* ==================================================================== *
 * 3. RENEWAL_ALERT — the asset flow. A weekly cron, a date filter, and a loop
 * that opens one renewal review per contract instead of one giant task.
 * ==================================================================== */

const RENEWAL_ALERT = {
  id: AUTO.RENEWAL_ALERT,
  name: 'License and contract renewal alerts',
  description: 'Every Monday morning, finds software licenses and contracts renewing inside 60 days, opens a procurement review per asset, emails the owner, and posts a digest of the week’s renewals.',
  active: true,
  ownerId: USR.JAMES,
  audience: 'internal',
  tags: ['assets', 'procurement', 'finance'],
  createdAt: '2025-11-02T15:30:00',
  updatedAt: '2026-07-28T09:15:00',
  stats: { runs7d: 1, errors7d: 0, avgMs: 5210, lastRunAt: '2026-08-10T07:00:09' },
  sample: {
    __now: '2026-08-16T09:00:00',
    asset: {
      id: LIC.ADOBE_CC,
      name: 'Creative Cloud All Apps — 12 seats',
      kind: 'software',
      cost: 8640,
      renewalDate: '2026-10-09',
      ownerName: 'Mike Chen',
      vendor: 'Adobe',
    },
    org: { name: 'Northwind Systems', plan: 'Enterprise' },
  },
  nodes: [
    {
      id: 'ren-note',
      type: 'util.sticky',
      name: 'Note',
      x: 40, y: 70, w: 300, h: 96,
      config: {
        hue: 'lime',
        text: '60 days is the notice period in most of our vendor contracts. Shorten it here and Finance loses its negotiating window.',
      },
    },
    {
      id: 'ren-cron',
      type: 'trigger.schedule',
      name: 'Every Monday 07:00',
      x: 60, y: 240,
      config: { cron: '0 7 * * 1', timezone: 'America/Chicago' },
      demo: { items: 1, ms: 8 },
    },
    {
      id: 'ren-filter',
      type: 'logic.filter',
      name: 'Renewal due within 60 days',
      x: 330, y: 240,
      config: {
        conditions: {
          match: 'all',
          rows: [
            { field: 'asset.renewalDate', op: 'within_days', value: 60 },
            { field: 'asset.cost', op: 'gte', value: 1000 },
          ],
        },
      },
      demo: { items: 1, ms: 210 },
    },
    {
      id: 'ren-loop',
      type: 'logic.loop',
      name: 'For each renewing asset',
      x: 600, y: 240,
      config: { batchSize: 1 },
      demo: { items: 1, ms: 34 },
    },
    {
      id: 'ren-task',
      type: 'action.createTask',
      name: 'Open renewal review',
      x: 880, y: 150,
      config: { title: 'Renewal review — {{ $json.asset.name }} ({{ $json.asset.vendor }})', queueId: Q.PROCUREMENT, assigneeId: USR.JAMES, dueDays: 14, priority: 'medium' },
      demo: { items: 1, ms: 480 },
    },
    {
      id: 'ren-notify',
      type: 'action.notify',
      name: 'Email the asset owner',
      x: 1160, y: 150,
      config: {
        channel: 'email',
        target: '{{ $json.asset.ownerName }}',
        subject: '{{ $json.asset.name }} renews on {{ $json.asset.renewalDate }}',
        message: 'Procurement has opened a review. Reply on the task if the seat count should change before we renew.',
      },
      demo: { items: 1, ms: 163 },
    },
    {
      id: 'ren-digest',
      type: 'action.notify',
      name: 'Post the weekly digest',
      x: 880, y: 370,
      config: { channel: 'slack', target: '#procurement', message: '{{ $json.count }} renewals inside 60 days this week. Total annualized value {{ $json.totalValue }}.' },
      demo: { items: 1, ms: 316 },
    },
  ],
  connections: [
    { id: 'ren-c1', from: 'ren-cron', fromPort: 'main', to: 'ren-filter', toPort: 'main' },
    { id: 'ren-c2', from: 'ren-filter', fromPort: 'main', to: 'ren-loop', toPort: 'main' },
    { id: 'ren-c3', from: 'ren-loop', fromPort: 'loop', to: 'ren-task', toPort: 'main' },
    { id: 'ren-c4', from: 'ren-task', fromPort: 'main', to: 'ren-notify', toPort: 'main' },
    { id: 'ren-c5', from: 'ren-notify', fromPort: 'main', to: 'ren-loop', toPort: 'main' },
    { id: 'ren-c6', from: 'ren-loop', fromPort: 'done', to: 'ren-digest', toPort: 'main' },
  ],
};

/* ==================================================================== *
 * 4. CSAT_FOLLOWUP — resolve, wait a day, ask, and act on the answer.
 * The false branch is a No-Op on purpose: a good score needs no work, and
 * saying that on the canvas is better than leaving a dangling output.
 * ==================================================================== */

const CSAT_FOLLOWUP = {
  id: AUTO.CSAT_FOLLOWUP,
  name: 'CSAT follow-up on low scores',
  description: 'A day after a ticket is resolved the requester gets a satisfaction survey. Scores of 3 or below open a coaching review for the team lead and post the verbatim back on the ticket; anything higher ends quietly.',
  active: true,
  ownerId: USR.LISA,
  audience: 'external',
  tags: ['support', 'quality', 'csat'],
  createdAt: '2026-02-11T14:05:00',
  updatedAt: '2026-08-09T10:44:00',
  stats: { runs7d: 96, errors7d: 1, avgMs: 1480, lastRunAt: '2026-08-15T18:12:03' },
  sample: {
    __now: '2026-08-16T09:00:00',
    ticket: { id: TKT.FERNBROOK_STRIPE, key: 'TKT-4806', title: 'How do I connect Stripe to my storefront?', status: 'resolved', queueId: Q.SUPPORT, resolvedBy: 'Nadia Haddad', labels: ['self-serve', 'deflectable'] },
    requester: { name: 'Cole Brennan', email: 'cole@fernbrook.example', vip: false, isExternal: true },
    org: { id: ORG.FERNBROOK, name: 'Fernbrook Studios', plan: 'Starter', slaId: SLA.STARTER },
    // A test value, not Cole's answer: it is here so a test run takes the low-score branch.
    answers: { csatScore: 2, csatComment: 'Sample reply — used to test the low-score branch.' },
  },
  nodes: [
    {
      id: 'csat-note',
      type: 'util.sticky',
      name: 'Note',
      x: 40, y: 80, w: 290, h: 96,
      config: {
        hue: 'rose',
        text: 'One day is deliberate. Same-day surveys measure the last message, not whether the fix held.',
      },
    },
    {
      id: 'csat-resolved',
      type: 'trigger.ticketUpdated',
      name: 'Ticket resolved',
      x: 60, y: 240,
      config: { field: 'ticket.status', to: 'resolved', queueId: Q.SUPPORT },
      demo: { items: 1, ms: 11 },
    },
    {
      id: 'csat-wait',
      type: 'logic.wait',
      name: 'Wait 1 day',
      x: 320, y: 240,
      config: { amount: 1, unit: 'days' },
      demo: { ms: 6 },
    },
    {
      id: 'csat-survey',
      type: 'action.notify',
      name: 'Send the CSAT survey',
      x: 580, y: 240,
      config: {
        channel: 'email',
        target: '{{ $json.requester.email }}',
        subject: 'How did we do with {{ $json.ticket.key }}?',
        message: 'One question, five seconds: how satisfied are you with how we handled “{{ $json.ticket.title }}”?',
      },
      demo: { ms: 560 },
    },
    {
      id: 'csat-if',
      type: 'logic.if',
      name: 'Score 3 or lower?',
      x: 840, y: 240,
      config: {
        conditions: {
          match: 'all',
          rows: [
            { field: 'answers.csatScore', op: 'lte', value: 3 },
          ],
        },
      },
      demo: { ms: 18 },
    },
    {
      id: 'csat-task',
      type: 'action.createTask',
      name: 'Coaching review with the specialist',
      x: 1120, y: 140,
      config: { title: 'CSAT {{ $json.answers.csatScore }}/5 on {{ $json.ticket.key }} — review with {{ $json.ticket.resolvedBy }}', queueId: Q.SUPPORT, assigneeId: USR.LISA, dueDays: 3, priority: 'high' },
      demo: { ms: 164 },
    },
    {
      id: 'csat-comment',
      type: 'action.postComment',
      name: 'Log the verbatim on the ticket',
      x: 1400, y: 140,
      config: { visibility: 'internal', body: 'CSAT {{ $json.answers.csatScore }}/5 — “{{ $json.answers.csatComment }}”' },
      demo: { ms: 92 },
    },
    {
      id: 'csat-noop',
      type: 'util.noop',
      name: 'No follow-up needed',
      x: 1120, y: 350,
      config: {},
      demo: { ms: 4 },
    },
  ],
  connections: [
    { id: 'csat-c1', from: 'csat-resolved', fromPort: 'main', to: 'csat-wait', toPort: 'main' },
    { id: 'csat-c2', from: 'csat-wait', fromPort: 'main', to: 'csat-survey', toPort: 'main' },
    { id: 'csat-c3', from: 'csat-survey', fromPort: 'main', to: 'csat-if', toPort: 'main' },
    { id: 'csat-c4', from: 'csat-if', fromPort: 'true', to: 'csat-task', toPort: 'main' },
    { id: 'csat-c5', from: 'csat-task', fromPort: 'main', to: 'csat-comment', toPort: 'main' },
    { id: 'csat-c6', from: 'csat-if', fromPort: 'false', to: 'csat-noop', toPort: 'main' },
  ],
};

/* ==================================================================== *
 * 5. BREACH_ESCALATE — the 15-minute sweep.
 *
 * This is the flow that carries the demo's deliberate failure: the PagerDuty
 * HTTP node is rate-limited, so the branch goes red while the approval branch
 * beside it still completes. That is the honest picture of a partial run.
 * ==================================================================== */

const BREACH_ESCALATE = {
  id: AUTO.BREACH_ESCALATE,
  name: 'SLA breach escalation sweep',
  description: 'Every 15 minutes, computes time-to-breach for open tickets, and for anything inside 30 minutes raises priority, alerts the queue, pages the duty engineer and starts an out-of-hours override approval.',
  active: true,
  ownerId: USR.ADMIN,
  audience: 'both',
  tags: ['sla', 'escalation', 'on-call'],
  createdAt: '2025-09-30T08:00:00',
  updatedAt: '2026-08-15T07:31:00',
  stats: { runs7d: 672, errors7d: 9, avgMs: 2260, lastRunAt: '2026-08-16T08:45:00' },
  sample: {
    __now: '2026-08-16T09:00:00',
    ticket: { id: TKT.LUMEN_CHECKOUT_502, key: 'TKT-4801', title: 'Checkout returns 502 during Saturday peak traffic', status: 'in_progress', priority: 'urgent', queueId: Q.ENGINEERING, labels: ['vip', 'possible-incident', 'checkout'] },
    requester: { name: 'Dana Whitmore', email: 'dana.w@lumenretail.example', vip: true, isExternal: true },
    org: { id: ORG.LUMEN, name: 'Lumen Retail Group', plan: 'Enterprise', slaId: SLA.ENTERPRISE },
    // The resolution target passed at 02:18, so at the 08:45 sweep it is 387 minutes over.
    sla: { policyId: SLA.ENTERPRISE, target: 'Resolution', minutesToBreach: -387, state: 'breached' },
  },
  nodes: [
    {
      id: 'brc-note',
      type: 'util.sticky',
      name: 'Note',
      x: 40, y: 90, w: 300, h: 104,
      config: {
        hue: 'red',
        text: 'The sweep is idempotent — a ticket already labeled escalated is filtered out, so a long breach does not page every 15 minutes.',
      },
    },
    {
      id: 'brc-cron',
      type: 'trigger.schedule',
      name: 'Every 15 minutes',
      x: 60, y: 260,
      config: { cron: '*/15 * * * *', timezone: 'America/Chicago' },
      demo: { items: 1, ms: 7 },
    },
    {
      id: 'brc-code',
      type: 'util.code',
      name: 'Compute time to breach',
      x: 320, y: 260,
      config: {
        language: 'javascript',
        code: 'for (const item of items) {\n  const due = new Date(item.json.sla.dueAt);\n  item.json.sla.minutesToBreach = Math.round((due - $now) / 60000);\n}\nreturn items;',
      },
      demo: { items: 46, ms: 88 },
    },
    {
      id: 'brc-filter',
      type: 'logic.filter',
      name: 'SLA at risk (under 30 min)',
      x: 580, y: 260,
      config: {
        conditions: {
          match: 'all',
          rows: [
            { field: 'ticket.status', op: 'is_one_of', value: ['open', 'in_progress', 'pending'] },
            { field: 'sla.minutesToBreach', op: 'lte', value: 30 },
            { field: 'ticket.labels', op: 'not_includes', value: 'escalated' },
          ],
        },
      },
      demo: { items: 3, ms: 132 },
    },
    {
      id: 'brc-notify',
      type: 'action.notify',
      name: 'Alert the queue channel',
      x: 850, y: 150,
      config: {
        channel: 'slack',
        target: '#sla-watch',
        message: '{{ $json.ticket.key }} breaches in {{ $json.sla.minutesToBreach }} min — {{ $json.org.name }} ({{ $json.org.plan }})',
      },
      demo: { items: 3, ms: 388 },
    },
    {
      id: 'brc-approval',
      type: 'action.startApproval',
      name: 'Out-of-hours override',
      x: 850, y: 380,
      config: { policyId: POL.EMERGENCY_CHANGE, waitForDecision: false, dueDays: 1, note: 'Authorize an out-of-hours engineering callout for this breach.' },
      demo: { items: 3, ms: 522 },
    },
    {
      id: 'brc-priority',
      type: 'action.setPriority',
      name: 'Raise to urgent',
      x: 1120, y: 60,
      config: { priority: 'urgent', reason: 'SLA breach in under 30 minutes' },
      demo: { items: 3, ms: 104 },
    },
    {
      id: 'brc-page',
      type: 'action.http',
      name: 'Page duty engineer (PagerDuty)',
      x: 1120, y: 190,
      config: {
        method: 'POST',
        url: 'https://events.pagerduty.com/v2/enqueue',
        body: '{ "routing_key": "{{ $env.PAGERDUTY_KEY }}", "event_action": "trigger", "payload": { "summary": "{{ $json.ticket.key }} SLA breach imminent" } }',
      },
      // The demo's deliberate failure — see the file header.
      demo: { items: 0, ms: 1240, outcome: 'error', error: 'PagerDuty returned 429 Too Many Requests (rate limit: 120/min)' },
    },
    {
      id: 'brc-comment',
      type: 'action.postComment',
      name: 'Log the escalation',
      x: 1120, y: 380,
      config: { visibility: 'internal', body: 'Escalated automatically — {{ $json.sla.minutesToBreach }} minutes to breach on the {{ $json.org.plan }} target.' },
      demo: { items: 3, ms: 96 },
    },
  ],
  connections: [
    { id: 'brc-c1', from: 'brc-cron', fromPort: 'main', to: 'brc-code', toPort: 'main' },
    { id: 'brc-c2', from: 'brc-code', fromPort: 'main', to: 'brc-filter', toPort: 'main' },
    { id: 'brc-c3', from: 'brc-filter', fromPort: 'main', to: 'brc-notify', toPort: 'main' },
    { id: 'brc-c4', from: 'brc-filter', fromPort: 'main', to: 'brc-approval', toPort: 'main' },
    { id: 'brc-c5', from: 'brc-notify', fromPort: 'main', to: 'brc-priority', toPort: 'main' },
    { id: 'brc-c6', from: 'brc-notify', fromPort: 'main', to: 'brc-page', toPort: 'main' },
    { id: 'brc-c7', from: 'brc-approval', fromPort: 'main', to: 'brc-comment', toPort: 'main' },
  ],
};

export const AUTOMATIONS = [TRIAGE, ONBOARDING, RENEWAL_ALERT, CSAT_FOLLOWUP, BREACH_ESCALATE];


/* ==================================================================== *
 * RUN HISTORY
 *
 * Twelve runs: eleven across the last week of the demo clock (2026-08-16) and
 * one from the week before. Mixed outcomes, real node timings, real item
 * counts — because a run list where everything succeeded teaches nobody how to
 * read one.
 *
 * SHAPE (the contract with RunCard in src/views/Automations.jsx)
 * --------------------------------------------------------------
 *   run := {
 *     id, automationId, status ('success' | 'error' | 'waiting'), mode
 *     ('trigger' | 'schedule' | 'manual'), trigger (the sentence that says what
 *     started it), startedAt, durationMs, items, error?,
 *     records: [ { kind, id } ]   the records this run acted on — card kinds
 *                                 from src/cards/registry.js, ids from ./ids.js,
 *     steps:   [ { nodeId, name, type, status, ms, items, branch?, error?, note?,
 *                  input, output, refs } ],
 *   }
 *
 * EVERY STEP THAT RAN STORES WHAT IT WAS HANDED AND WHAT IT RETURNED. A run used
 * to keep a name, a status and a duration per step and nothing else, so opening
 * a past step could only show the node's settings as they are today — not what
 * happened. `input` is the item as it reached the node; `output` is what the
 * node returned. `type` and `refs` (the queue, policy, course or form the node
 * named when it ran) are stored on the step too, so a run still reads true after
 * the workflow has been edited.
 *
 * A RUN NAMES ONLY RECORDS THAT EXIST. The trigger sentences used to quote
 * ticket keys no ticket carried ("TIC-4821"). Where a run acted on one record it
 * now points at the real one; where it swept a batch it says how many and names
 * none. The ids and the times of the runs the activity log already cites
 * (activity.js: run-8720, -8731, -8749, -8762, -8774, -8788, -8829, -8836) are
 * unchanged.
 * ==================================================================== */

/** The records a node names in its settings — what `refs` freezes on a step. */
const NAMED_BY_NODE = [
  ['queueId', 'queue'],
  ['policyId', 'policy'],
  ['courseId', 'course'],
  ['curriculumId', 'curriculum'],
  ['subformId', 'form'],
];

function refsOf(node) {
  return NAMED_BY_NODE
    .filter(([key]) => node.config && node.config[key])
    .map(([key, kind]) => ({ kind, id: node.config[key] }));
}

function isPlain(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** What the item looks like once a node's return value has been laid over it. */
function overlay(base, patch) {
  const out = { ...base };
  for (const [k, v] of Object.entries(patch || {})) {
    out[k] = isPlain(v) && isPlain(out[k]) ? overlay(out[k], v) : v;
  }
  return out;
}

/**
 * Build one stored run. `rows` are the steps in the order they ran, written as
 * [nodeId, status, ms, items, returned, extra]. The builder fills in the node's
 * name and type, and works out each step's INPUT from the graph: the item as it
 * left whichever upstream nodes had already run. The first step has nothing
 * upstream, so it is handed `event` — the thing that fired the run.
 */
function run(automation, head, event, rows) {
  const nodes = new Map(automation.nodes.map(n => [n.id, n]));
  const left = new Map();   // nodeId → the item as it left that node
  const steps = rows.map(([nodeId, status, ms, items, returned, extra]) => {
    const node = nodes.get(nodeId);
    const step = { nodeId, name: node.name, type: node.type, status, ms, items, ...(extra || {}) };
    // Skipped and not-yet-reached steps were never handed anything.
    if (status === 'skipped' || status === 'pending') return step;
    const upstream = automation.connections
      .filter(c => c.to === nodeId && left.has(c.from))
      .map(c => left.get(c.from));
    step.input = upstream.length ? upstream.reduce(overlay, {}) : event;
    step.refs = refsOf(node);
    if (status === 'success') {
      step.output = returned || {};
      // A trigger's return value IS the item; every later node lays its own over it.
      left.set(nodeId, upstream.length ? overlay(step.input, step.output) : step.output);
    } else if (status === 'error') {
      step.output = { error: step.error };
    }
    return step;
  });
  return { automationId: automation.id, records: [], ...head, steps };
}

const NOT_TAKEN = { note: 'Branch not taken on this run.' };
const AFTER_ERROR = { note: 'Never ran — an upstream node errored.' };
const NOT_REACHED = { note: 'Not reached yet — an upstream step is still waiting.' };
const NOT_IN_PARTIAL = { note: 'Not part of this partial run.' };

/* The items the single-record runs carried. Each is what the trigger handed on. */

const ITEM_4805 = {
  ticket: { key: 'TKT-4805', title: 'Bulk catalog import stalls at 40% for files over 20,000 rows', priority: 'medium', queue: 'Customer Support', assignee: null },
  requester: { name: 'Mei Tanaka', vip: false },
  org: { name: 'Halcyon Clinical', plan: 'Enterprise' },
};

const ITEM_4803 = {
  ticket: { key: 'TKT-4803', title: 'Duplicate charge on August invoice INV-20418', priority: 'medium', queue: 'Customer Support', assignee: null },
  requester: { name: 'Beatriz Salas', vip: false },
  org: { name: 'Parkway Logistics', plan: 'Business' },
};

const ITEM_4806 = {
  ticket: { key: 'TKT-4806', title: 'How do I connect Stripe to my storefront?', status: 'resolved', queue: 'Customer Support', resolvedBy: 'Nadia Haddad' },
  requester: { name: 'Cole Brennan', email: 'cole@fernbrook.example' },
  org: { name: 'Fernbrook Studios', plan: 'Starter' },
};

const ITEM_4815 = {
  ticket: { key: 'TKT-4815', title: 'New hire: Aisha Rahman starts 1 September — full onboarding', queue: 'People Ops' },
  requester: { name: 'Mike Chen', department: 'Product' },
  answers: { startDate: '2026-09-01', role: 'Product Designer', location: 'New York' },
  hire: { name: 'Aisha Rahman', title: 'Product Designer', site: 'New York' },
};

const ITEM_SAM = {
  ticket: { title: 'New hire — Sam Whitfield (Support Specialist)', queue: 'People Ops' },
  requester: { name: 'Lisa Park', department: 'Support' },
  hire: { name: 'Sam Whitfield', title: 'Support Specialist', startDate: '2026-08-04', site: 'Austin' },
};

export const AUTOMATION_RUNS = [
  /* ---- Triage: the Halcyon import ticket, 72 seconds after it was raised.
   *      Lisa handed it on to Sam three minutes later (activity.js, 08:44). ---- */
  run(TRIAGE, {
    id: 'run-8841',
    status: 'success',
    mode: 'trigger',
    trigger: 'TKT-4805 created — Halcyon Clinical (Enterprise)',
    startedAt: '2026-08-16T08:41:12',
    durationMs: 758,
    items: 1,
    records: [{ kind: 'ticket', id: TKT.HALCYON_IMPORT }],
  }, { event: 'ticket.created', ticket: 'TKT-4805', queue: 'Customer Support', channel: 'portal' }, [
    ['tri-trigger', 'success', 14, 1, ITEM_4805],
    ['tri-if', 'success', 26, 1, { matched: true, because: 'org.plan is Enterprise' }, { branch: 'true' }],
    ['tri-priority', 'success', 118, 1, { ticket: { priority: 'urgent' }, reason: 'VIP / Enterprise fast path — Halcyon Clinical' }],
    ['tri-queue', 'success', 96, 1, { ticket: { queue: 'Customer Support', assignee: 'Lisa Park' }, note: 'Assigned to the team lead so it is never left in the pool.' }],
    ['tri-notify', 'success', 504, 1, { notification: { channel: 'slack', to: '#support-escalations', message: 'Urgent Enterprise ticket TKT-4805 — Bulk catalog import stalls at 40% for files over 20,000 rows', delivered: true } }],
    ['tri-general', 'skipped', 0, 0, null, NOT_TAKEN],
  ]),

  /* ---- The sweep that carries the demo's deliberate failure. One ticket was
   *      past its target; the PagerDuty leg was rate-limited while the approval
   *      branch beside it still completed. ---- */
  run(BREACH_ESCALATE, {
    id: 'run-8836',
    status: 'error',
    mode: 'schedule',
    trigger: 'Schedule — 08:45 sweep',
    startedAt: '2026-08-16T08:45:00',
    durationMs: 2477,
    items: 1,
    error: 'PagerDuty returned 429 Too Many Requests',
    records: [{ kind: 'ticket', id: TKT.LUMEN_CHECKOUT_502 }],
  }, { event: 'schedule', cron: '*/15 * * * *', timezone: 'America/Chicago' }, [
    ['brc-cron', 'success', 7, 1, { firedAt: '2026-08-16T08:45:00' }],
    ['brc-code', 'success', 88, 46, { openTickets: 46, computed: 'sla.minutesToBreach' }],
    ['brc-filter', 'success', 132, 1, {
      kept: 1,
      dropped: 45,
      ticket: { key: 'TKT-4801', title: 'Checkout returns 502 during Saturday peak traffic', priority: 'urgent' },
      org: { name: 'Lumen Retail Group', plan: 'Enterprise' },
      sla: { target: 'Resolution', minutesToBreach: -387, state: 'breached' },
    }],
    ['brc-notify', 'success', 388, 1, { notification: { channel: 'slack', to: '#sla-watch', message: 'TKT-4801 breaches in -387 min — Lumen Retail Group (Enterprise)', delivered: true } }],
    ['brc-approval', 'success', 522, 1, { approval: { policy: 'Emergency change — on-call', state: 'awaiting', dueInDays: 1 } }],
    ['brc-priority', 'success', 104, 1, { ticket: { priority: 'urgent' }, changed: false, reason: 'SLA breach in under 30 minutes' }],
    ['brc-page', 'error', 1240, 0, null, { error: 'PagerDuty returned 429 Too Many Requests (rate limit: 120/min)' }],
    ['brc-comment', 'success', 96, 1, { comment: { visibility: 'internal', body: 'Escalated automatically — -387 minutes to breach on the Enterprise target.' } }],
  ]),

  /* ---- A day's worth of resolved tickets coming off the one-day wait together. ---- */
  run(CSAT_FOLLOWUP, {
    id: 'run-8829',
    status: 'success',
    mode: 'trigger',
    trigger: 'Nine resolved tickets came off their one-day wait',
    startedAt: '2026-08-15T18:12:03',
    durationMs: 1462,
    items: 9,
  }, { event: 'ticket.updated', field: 'status', to: 'resolved', tickets: 9 }, [
    ['csat-resolved', 'success', 11, 9, { tickets: 9, queue: 'Customer Support', resolvedOn: '2026-08-14' }],
    ['csat-wait', 'success', 6, 9, { waited: '1 day' }],
    ['csat-survey', 'success', 560, 9, { notification: { channel: 'email', sent: 9, delivered: 9 }, replies: 2 }],
    ['csat-if', 'success', 18, 2, { scored: 2, threeOrLower: 1, higher: 1 }],
    ['csat-task', 'success', 164, 1, { task: { title: 'CSAT 2/5 — coaching review with the resolving specialist', queue: 'Customer Support', assignee: 'Lisa Park', dueInDays: 3, priority: 'high' } }],
    ['csat-comment', 'success', 92, 1, { comment: { visibility: 'internal', body: 'CSAT 2/5 — the customer waited too long for the second reply.' } }],
    ['csat-noop', 'success', 4, 1, { noop: true }],
  ]),

  /* ---- Triage's other branch: Business plan, no VIP, so it goes to General.
   *      Nadia picked it up from there ninety minutes later. ---- */
  run(TRIAGE, {
    id: 'run-8815',
    status: 'success',
    mode: 'trigger',
    trigger: 'TKT-4803 created — Parkway Logistics (Business)',
    startedAt: '2026-08-15T13:30:41',
    durationMs: 125,
    items: 1,
    records: [{ kind: 'ticket', id: TKT.PARKWAY_DUP_CHARGE }],
  }, { event: 'ticket.created', ticket: 'TKT-4803', queue: 'Customer Support', channel: 'portal' }, [
    ['tri-trigger', 'success', 13, 1, ITEM_4803],
    ['tri-if', 'success', 24, 1, { matched: false, because: 'not a VIP contact, and org.plan is Business' }, { branch: 'false' }],
    ['tri-general', 'success', 88, 1, { ticket: { queue: 'General' }, note: 'Human triage within one business hour.' }],
    ['tri-priority', 'skipped', 0, 0, null, NOT_TAKEN],
    ['tri-queue', 'skipped', 0, 0, null, NOT_TAKEN],
    ['tri-notify', 'skipped', 0, 0, null, NOT_TAKEN],
  ]),

  /* ---- A partial run. Patricia started the Facilities step by hand so the
   *      desk and badge would be ready, while the hiring-manager approval that
   *      holds the other track was still undecided. The merge is still waiting. ---- */
  run(ONBOARDING, {
    id: 'run-8788',
    status: 'waiting',
    mode: 'manual',
    trigger: 'Partial run from “Desk, badge and parking” — Patricia Davis',
    startedAt: '2026-08-14T13:02:44',
    durationMs: 152,
    items: 1,
    records: [{ kind: 'ticket', id: TKT.NW_NEW_HIRE }],
  }, ITEM_4815, [
    ['onb-facilities', 'success', 152, 1, { task: { title: 'Desk, badge and parking at New York', queue: 'Facilities', assignee: 'Linda Martinez', dueInDays: 7, priority: 'medium' } }],
    ['onb-merge', 'waiting', 0, 0, null, { note: 'Waiting for the other track — “Welcome pack and payroll” has not run. It sits behind the hiring-manager approval.' }],
    ['onb-course', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-form', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
    ['onb-approval', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
    ['onb-switch', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
    ['onb-eng', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
    ['onb-sales', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
    ['onb-support', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
    ['onb-other', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
    ['onb-people', 'skipped', 0, 0, null, NOT_IN_PARTIAL],
  ]),

  /* ---- A clean sweep: 41 open tickets, nothing inside the warning band. ---- */
  run(BREACH_ESCALATE, {
    id: 'run-8774',
    status: 'success',
    mode: 'schedule',
    trigger: 'Schedule — 09:15 sweep',
    startedAt: '2026-08-13T09:15:00',
    durationMs: 204,
    items: 0,
  }, { event: 'schedule', cron: '*/15 * * * *', timezone: 'America/Chicago' }, [
    ['brc-cron', 'success', 6, 1, { firedAt: '2026-08-13T09:15:00' }],
    ['brc-code', 'success', 79, 41, { openTickets: 41, computed: 'sla.minutesToBreach' }],
    ['brc-filter', 'success', 119, 0, { kept: 0, dropped: 41 }],
    ['brc-notify', 'skipped', 0, 0, null, { note: 'Nothing was inside the warning band.' }],
    ['brc-approval', 'skipped', 0, 0, null, { note: 'Nothing was inside the warning band.' }],
    ['brc-priority', 'skipped', 0, 0, null, { note: 'Nothing was inside the warning band.' }],
    ['brc-page', 'skipped', 0, 0, null, { note: 'Nothing was inside the warning band.' }],
    ['brc-comment', 'skipped', 0, 0, null, { note: 'Nothing was inside the warning band.' }],
  ]),

  /* ---- Six tickets that arrived overnight, routed in one batch. Both outputs
   *      of the IF fired; the page for the two fast-path tickets timed out. ---- */
  run(TRIAGE, {
    id: 'run-8762',
    status: 'error',
    mode: 'trigger',
    trigger: 'Six tickets created overnight, routed in one batch',
    startedAt: '2026-08-12T22:04:31',
    durationMs: 1904,
    items: 6,
    error: 'Slack webhook timed out',
  }, { event: 'ticket.created', tickets: 6, queue: 'Customer Support' }, [
    ['tri-trigger', 'success', 15, 6, { tickets: 6, queue: 'Customer Support' }],
    ['tri-if', 'success', 27, 6, { matched: 2, notMatched: 4 }],
    ['tri-priority', 'success', 121, 2, { raisedToUrgent: 2, reason: 'VIP / Enterprise fast path' }],
    ['tri-queue', 'success', 99, 2, { pinned: 2, queue: 'Customer Support', assignee: 'Lisa Park' }],
    ['tri-notify', 'error', 1642, 0, null, { error: 'Slack webhook timed out after 1500ms — message queued for retry' }],
    ['tri-general', 'success', 88, 4, { movedToGeneral: 4, note: 'Human triage within one business hour.' }],
  ]),

  /* ---- The survey for the Fernbrook ticket Nadia resolved bounced. ---- */
  run(CSAT_FOLLOWUP, {
    id: 'run-8802',
    status: 'error',
    mode: 'trigger',
    trigger: 'TKT-4806 resolved — Fernbrook Studios (Starter)',
    startedAt: '2026-08-11T11:44:20',
    durationMs: 812,
    items: 1,
    error: 'Mail relay rejected the recipient address',
    records: [{ kind: 'ticket', id: TKT.FERNBROOK_STRIPE }],
  }, { event: 'ticket.updated', ticket: 'TKT-4806', field: 'status', to: 'resolved' }, [
    ['csat-resolved', 'success', 10, 1, ITEM_4806],
    ['csat-wait', 'success', 5, 1, { waited: '1 day', resumedAt: '2026-08-12T11:44:20' }],
    ['csat-survey', 'error', 797, 0, null, { error: 'SMTP 550 — recipient mailbox unavailable (the address on the contact record bounced)' }],
    ['csat-if', 'skipped', 0, 0, null, AFTER_ERROR],
    ['csat-task', 'skipped', 0, 0, null, AFTER_ERROR],
    ['csat-comment', 'skipped', 0, 0, null, AFTER_ERROR],
    ['csat-noop', 'skipped', 0, 0, null, AFTER_ERROR],
  ]),

  /* ---- The real onboarding in the seed, and it is stuck where it should be:
   *      the approval is blocking and the hiring manager has not decided. ---- */
  run(ONBOARDING, {
    id: 'run-8749',
    status: 'waiting',
    mode: 'trigger',
    trigger: 'TKT-4815 submitted — New hire: Aisha Rahman',
    startedAt: '2026-08-11T10:26:09',
    durationMs: 21,
    items: 1,
    records: [{ kind: 'ticket', id: TKT.NW_NEW_HIRE }],
  }, { event: 'form.submitted', form: 'New hire', ticket: 'TKT-4815' }, [
    ['onb-form', 'success', 21, 1, ITEM_4815],
    ['onb-approval', 'waiting', 0, 1, null, { note: 'Waiting for the hiring manager. This approval is blocking: nothing is provisioned until it is decided.' }],
    ['onb-switch', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-eng', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-sales', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-support', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-other', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-facilities', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-people', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-merge', 'pending', 0, 0, null, NOT_REACHED],
    ['onb-course', 'pending', 0, 0, null, NOT_REACHED],
  ]),

  /* ---- The weekly renewal check. Fourteen licences, one inside 60 days. ---- */
  run(RENEWAL_ALERT, {
    id: 'run-8731',
    status: 'success',
    mode: 'schedule',
    trigger: 'Schedule — Monday 07:00 CT',
    startedAt: '2026-08-10T07:00:09',
    durationMs: 1211,
    items: 1,
    records: [{ kind: 'asset', id: LIC.ADOBE_CC }],
  }, { event: 'schedule', cron: '0 7 * * 1', timezone: 'America/Chicago' }, [
    ['ren-cron', 'success', 8, 1, { firedAt: '2026-08-10T07:00:09' }],
    ['ren-filter', 'success', 210, 1, {
      checked: 14,
      kept: 1,
      asset: { name: 'Creative Cloud All Apps', vendor: 'Adobe', seats: 12, cost: 8640, renewalDate: '2026-10-09', ownerName: 'Mike Chen' },
    }],
    ['ren-loop', 'success', 34, 1, { batch: 1, of: 1 }],
    ['ren-task', 'success', 480, 1, { task: { title: 'Renewal review — Creative Cloud All Apps (Adobe)', queue: 'Procurement', assignee: 'James Brown', dueInDays: 14, priority: 'medium' } }],
    ['ren-notify', 'success', 163, 1, { notification: { channel: 'email', to: 'Mike Chen', subject: 'Creative Cloud All Apps renews on 2026-10-09', delivered: true } }],
    ['ren-digest', 'success', 316, 1, { notification: { channel: 'slack', to: '#procurement', message: '1 renewal inside 60 days this week. Total annualized value 8640.', delivered: true } }],
  ]),

  /* ---- The one run in the seed that goes end to end across all three
   *      products: a request form, an approval, three provisioning tasks, and
   *      the training platform enrolling the new starter in his curriculum.
   *      It is Sam Whitfield's — the learner the demo follows — and the five
   *      enrolments it ends with are in learning.js, dated the same morning.
   *      The request itself is older than anything the ticket seed keeps, so
   *      the run names the person and no ticket. ---- */
  run(ONBOARDING, {
    id: 'run-8655',
    status: 'success',
    mode: 'trigger',
    trigger: 'New hire form submitted — Sam Whitfield (Support Specialist)',
    startedAt: '2026-08-04T08:02:11',
    durationMs: 3196,
    items: 1,
  }, { event: 'form.submitted', form: 'New hire' }, [
    ['onb-form', 'success', 18, 1, ITEM_SAM],
    ['onb-approval', 'success', 640, 1, { approval: { policy: 'New hire onboarding', decision: 'approved' } }],
    ['onb-switch', 'success', 22, 1, { routedOn: 'requester.department', value: 'Support' }, { branch: 'support' }],
    ['onb-support', 'success', 138, 1, { task: { title: 'Build support workstation + Storefront sandbox for Sam Whitfield', queue: 'IT Support', assignee: 'Devon Okafor', dueInDays: 5, priority: 'high' } }],
    ['onb-people', 'success', 146, 1, { task: { title: 'Welcome pack, payroll and benefits enrollment for Sam Whitfield', queue: 'People Ops', assignee: 'Patricia Davis', dueInDays: 3, priority: 'high' } }],
    ['onb-facilities', 'success', 152, 1, { task: { title: 'Desk, badge and parking at Austin', queue: 'Facilities', assignee: 'Linda Martinez', dueInDays: 7, priority: 'medium' } }],
    ['onb-merge', 'success', 12, 2, { merged: 2, mode: 'append' }],
    ['onb-course', 'success', 288, 1, { enrollment: { learner: 'Sam Whitfield', curriculum: 'Support Specialist', courses: 5, status: 'enrolled' } }],
    ['onb-eng', 'skipped', 0, 0, null, NOT_TAKEN],
    ['onb-sales', 'skipped', 0, 0, null, NOT_TAKEN],
    ['onb-other', 'skipped', 0, 0, null, NOT_TAKEN],
  ]),

  /* ---- Run by hand on a Sunday: two Enterprise tickets were inside the band. ---- */
  run(BREACH_ESCALATE, {
    id: 'run-8720',
    status: 'success',
    mode: 'manual',
    trigger: 'Manual run — Alex Rivera',
    startedAt: '2026-08-09T15:48:52',
    durationMs: 1188,
    items: 2,
  }, { event: 'manual', startedBy: 'Alex Rivera' }, [
    ['brc-cron', 'success', 5, 1, { firedAt: '2026-08-09T15:48:52' }],
    ['brc-code', 'success', 91, 39, { openTickets: 39, computed: 'sla.minutesToBreach' }],
    ['brc-filter', 'success', 128, 2, { kept: 2, dropped: 37, plans: ['Enterprise', 'Enterprise'] }],
    ['brc-notify', 'success', 371, 2, { notification: { channel: 'slack', to: '#sla-watch', sent: 2, delivered: 2 } }],
    ['brc-approval', 'success', 498, 2, { approvals: { policy: 'Emergency change — on-call', started: 2, state: 'awaiting' } }],
    ['brc-priority', 'success', 95, 2, { raisedToUrgent: 2, reason: 'SLA breach in under 30 minutes' }],
    ['brc-page', 'success', 540, 2, { response: { status: 202, service: 'PagerDuty' }, paged: 'weekend on-call lead' }],
    ['brc-comment', 'success', 88, 2, { comments: 2, visibility: 'internal' }],
  ]),
];
