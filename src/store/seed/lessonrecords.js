/**
 * Lesson records seed — every read of a knowledge atom the demo can account for.
 *
 * ============================================================================
 * WHY THIS FILE EXISTS
 * ============================================================================
 * Rule 0 says an atom is authored once and serves deflection, agent enablement
 * and training at the same time. The seed proved the first half of that — 29 of
 * 31 atoms are referenced by both a catalog item and a course module — and
 * proved none of the second half, because nothing recorded that anybody had
 * READ one. A customer read the guide that answered their question and it
 * counted toward nothing.
 *
 * A `LessonRecord` (see src/store/schema.js) is the event: who read which atom,
 * when, and on which surface. It carries the atom's ID, never its content, so
 * recording a read can never become a way of copying an atom.
 *
 * THE THREE SOURCES, AND WHERE EACH ONE COMES FROM
 *
 *   'course'        DERIVED, not authored. Every entry in an enrollment's
 *                   `completedLessonIds` is a read that already happened —
 *                   the enrollment says so. Authoring these by hand would let
 *                   the two drift, so they are computed from ENROLLMENTS at
 *                   build time and a lesson removed from a course cannot leave
 *                   a read behind it.
 *
 *   'deflection'    AUTHORED. The help center's `views` counters are anonymous
 *                   aggregates — 12,480 people opened the storefront guide.
 *                   These are the reads the product can put a NAME against,
 *                   which is what a rollup needs, so they are a deliberate
 *                   subset tied to the tickets and accounts the seed already
 *                   tells a story about: a contact reading the invoice article
 *                   the day before they query a charge, a leaver reading the
 *                   return-equipment guide. `views` stays the aggregate;
 *                   these are the attributed reads inside it.
 *
 *   'agent_context' AUTHORED. An agent opening the atom the ticket's catalog
 *                   address points at, while working it. Every one below sits
 *                   a few minutes BEFORE the reply that quotes it — Nadia
 *                   reading "Connect a payment provider" at 11:08 and citing
 *                   it to Cole at 11:15 is the enablement half of Rule 0
 *                   happening in the record.
 *
 * The same atom appears under more than one source on purpose. `kb-screen-flicker`
 * is read by Emma from a ticket, by Tom in the help center and by Priya as a
 * lesson — one atom, three surfaces, three records, no copies.
 *
 * THE DEMO CLOCK IS 2026-08-16T09:00 (see `NOW` in store.js), and every
 * timestamp here is a local ISO string with no zone, matching service.js — a
 * `Z` suffix would shift the seed by the viewer's offset.
 *
 * Cross-domain ids come from ./ids.js — never spelled as literals.
 */

import { KB, USR, CON } from './ids.js';
import { ENROLLMENTS } from './learning.js';

/* The anchor the seed is authored against. An enrollment still in progress has
 * no completion date, so its reads are spread up to here rather than to a wall
 * clock that would put them in the demo's future. */
const ANCHOR = '2026-08-16T09:00:00';

/* `id` is filled in at the bottom, once the whole set is in date order, so a
 * record's number says where it sits in the demo's history. */
function rec(knowledgeId, personId, source, courseId, at) {
  return { id: null, knowledgeId, personId, source, courseId, at };
}

/* ------------------------------------------------------------------ *
 * 'course' — derived from the enrollments, never authored twice.
 *
 * A study window runs 09:15 on the day work started to 16:45 on the day it
 * finished, and the lessons are spaced evenly inside it, so the reads sit in
 * the order the course lists them and inside the dates the enrollment claims.
 *
 * The even spread alone puts lessons at 01:00 in the morning, which no learner
 * did. Each mark therefore keeps its DATE and has its time of day compressed
 * into the working day. The compression is monotonic, so it cannot reorder two
 * lessons that landed on the same date.
 * ------------------------------------------------------------------ */

const DAY_OPENS = 9 * 60 + 15;
const DAY_CLOSES = 16 * 60 + 45;

function stamp(d) {
  const p = (n) => String(n).padStart(2, '0');
  const fraction = (d.getHours() * 60 + d.getMinutes()) / 1440;
  const minutes = Math.round(DAY_OPENS + fraction * (DAY_CLOSES - DAY_OPENS));
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
    + `T${p(Math.floor(minutes / 60))}:${p(minutes % 60)}:00`;
}

function studyWindow(enrollment) {
  const start = new Date(`${enrollment.startedAt}T09:15:00`);
  const end = enrollment.completedAt
    ? new Date(`${enrollment.completedAt}T16:45:00`)
    : new Date(ANCHOR);
  /* A same-day course would otherwise get a zero-width window and stamp every
   * lesson on the same minute. Give it the working day it plainly took. */
  return end > start ? { start, end } : { start, end: new Date(`${enrollment.startedAt}T16:45:00`) };
}

const COURSE_READS = ENROLLMENTS.flatMap((e) => {
  const lessons = e.completedLessonIds || [];
  if (!lessons.length || !e.startedAt) return [];
  const { start, end } = studyWindow(e);
  const step = (end.getTime() - start.getTime()) / (lessons.length + 1);
  return lessons.map((knowledgeId, i) =>
    rec(knowledgeId, e.learnerId, 'course', e.courseId,
      stamp(new Date(start.getTime() + step * (i + 1)))));
});

/* ------------------------------------------------------------------ *
 * 'deflection' — reads in the help center and the Academy's public side.
 *
 * Ordered by date. Each one is anchored to something the rest of the seed
 * already says: the ticket it precedes, the course the reader is enrolled on,
 * or the account event behind it. Contacts (`con-`) and staff (`usr-`) both
 * appear, because the help center serves both audiences from one atom.
 * ------------------------------------------------------------------ */

const DEFLECTION_READS = [
  /* Ravi at Lumen, two weeks before the Safari session ticket. */
  rec(KB.RESET_PASSWORD, CON.RAVI, 'deflection', null, '2026-08-03T08:40:00'),
  /* Sarah, the week her MFA moved to a new phone. */
  rec(KB.MFA_SETUP, USR.SARAH, 'deflection', null, '2026-08-04T10:05:00'),
  rec(KB.ACCOUNT_LOCKED, USR.SARAH, 'deflection', null, '2026-08-04T10:19:00'),
  /* Michael, chasing a quarantined vendor invoice. */
  rec(KB.SPAM_QUARANTINE, USR.MICHAEL, 'deflection', null, '2026-08-05T14:22:00'),
  /* Sarah reads the thresholds before raising the sponsorship deposit. */
  rec(KB.APPROVAL_THRESHOLDS, USR.SARAH, 'deflection', null, '2026-08-06T08:52:00'),
  /* Mike, three days before the new-hire request. */
  rec(KB.ONBOARDING_CHECKLIST, USR.MIKE, 'deflection', null, '2026-08-08T11:14:00'),
  rec(KB.LAPTOP_SETUP, USR.MIKE, 'deflection', null, '2026-08-08T11:31:00'),
  /* Cole at Fernbrook, the morning he signed up — this is the read that did
   * NOT deflect: he opened the setup guide and still raised TKT-4806. */
  rec(KB.STOREFRONT_SETUP, CON.COLE, 'deflection', null, '2026-08-11T09:41:00'),
  /* And the one that did, an hour after Nadia pointed him at it. */
  rec(KB.CONNECT_PAYMENTS, CON.COLE, 'deflection', null, '2026-08-11T12:20:00'),
  rec(KB.ONBOARDING_CHECKLIST, USR.PATTI, 'deflection', null, '2026-08-11T09:22:00'),
  /* Bea at Parkway, the day before the duplicate charge. */
  rec(KB.INVOICE_QUESTIONS, CON.BEA, 'deflection', null, '2026-08-12T15:48:00'),
  /* Mei at Halcyon, working through the admin console. */
  rec(KB.ACCOUNT_LOCKED, CON.MEI, 'deflection', null, '2026-08-12T09:30:00'),
  rec(KB.MFA_SETUP, CON.MEI, 'deflection', null, '2026-08-12T09:44:00'),
  /* Tom reads the flicker article after Emma's reply names it. */
  rec(KB.SCREEN_FLICKER, USR.TOM, 'deflection', null, '2026-08-13T11:52:00'),
  /* Robert, the day the projector ticket closed and again for the leaver. */
  rec(KB.EMAIL_ON_PHONE, USR.ROBERT, 'deflection', null, '2026-08-13T16:05:00'),
  rec(KB.RETURN_EQUIPMENT, USR.ROBERT, 'deflection', null, '2026-08-14T09:12:00'),
  /* Priya, before asking Procurement for eight Figma seats. */
  rec(KB.LICENSE_POLICY, USR.PRIYA, 'deflection', null, '2026-08-15T13:36:00'),
  rec(KB.CHANGE_PROCESS, USR.PRIYA, 'deflection', null, '2026-08-10T07:58:00'),
  /* Dana at Lumen, during the Saturday checkout outage. */
  rec(KB.SLA_EXPLAINED, CON.DANA, 'deflection', null, '2026-08-15T22:26:00'),
  /* Owen at Halcyon, the night his team rotated the production keys. */
  rec(KB.API_KEYS, CON.OWEN, 'deflection', null, '2026-08-15T23:11:00'),
  rec(KB.SLA_EXPLAINED, CON.OWEN, 'deflection', null, '2026-08-16T07:14:00'),
  /* Ravi, reading the same key article from the store-systems side. */
  rec(KB.API_KEYS, CON.RAVI, 'deflection', null, '2026-08-16T06:48:00'),
  /* Devon, before asking for the Austin monitors. */
  rec(KB.REQUEST_MONITOR, USR.DEVON, 'deflection', null, '2026-08-15T18:12:00'),
  /* Jen, the morning of the Adobe renewal request. */
  rec(KB.LICENSE_POLICY, USR.JEN, 'deflection', null, '2026-08-16T07:18:00'),
  rec(KB.INSTALL_SOFTWARE, USR.JEN, 'deflection', null, '2026-08-14T13:40:00'),
  /* Tom, before asking for admin on the Salesforce sandbox. */
  rec(KB.SSO_EXPLAINED, USR.TOM, 'deflection', null, '2026-08-15T08:34:00'),
  /* Cole again, when the trial invoice arrived. */
  rec(KB.INVOICE_QUESTIONS, CON.COLE, 'deflection', null, '2026-08-16T06:55:00'),
  /* David, after the marketing floor lost its signature block. */
  rec(KB.EMAIL_ON_PHONE, USR.DAVID, 'deflection', null, '2026-08-13T08:26:00'),
  /* Sam, in his second week, reading round the queue rather than asking. */
  rec(KB.USING_MACROS, USR.SAM, 'deflection', null, '2026-08-07T14:15:00'),
  rec(KB.ESCALATION_PATHS, USR.SAM, 'deflection', null, '2026-08-14T15:02:00'),
];

/* ------------------------------------------------------------------ *
 * 'agent_context' — an agent reading the atom the ticket points at.
 *
 * Each read sits minutes before the reply that uses it, so the desk's own
 * timeline shows the enablement working rather than asserting it.
 * ------------------------------------------------------------------ */

const AGENT_CONTEXT_READS = [
  /* TKT-4811 — Devon on the Safari session fault. */
  rec(KB.SSO_EXPLAINED, USR.DEVON, 'agent_context', null, '2026-08-01T10:12:00'),
  /* TKT-4821 — Michael checking the $5,000 threshold before answering Sarah. */
  rec(KB.APPROVAL_THRESHOLDS, USR.MICHAEL, 'agent_context', null, '2026-08-06T10:31:00'),
  /* TKT-4819 — Alex, before pointing Sam at the macro library. */
  rec(KB.USING_MACROS, USR.ADMIN, 'agent_context', null, '2026-08-07T14:02:00'),
  /* TKT-4806 — Nadia reads the guide, then quotes it to Cole at 11:15. */
  rec(KB.CONNECT_PAYMENTS, USR.NADIA, 'agent_context', null, '2026-08-11T11:08:00'),
  /* TKT-4813 — Emma reads the flicker article, then gives Tom the 60Hz
   * workaround at 11:40. Same atom Tom reads for himself an hour later. */
  rec(KB.SCREEN_FLICKER, USR.EMMA, 'agent_context', null, '2026-08-13T11:32:00'),
  /* TKT-4809 — Alex on the quarterly access export. */
  rec(KB.API_KEYS, USR.ADMIN, 'agent_context', null, '2026-08-13T09:22:00'),
  /* TKT-4802 — Devon working the register sync against the setup guide. */
  rec(KB.STOREFRONT_SETUP, USR.DEVON, 'agent_context', null, '2026-08-14T10:04:00'),
  /* TKT-4820 — Patti, on the leaver's equipment recovery. */
  rec(KB.RETURN_EQUIPMENT, USR.PATTI, 'agent_context', null, '2026-08-14T09:54:00'),
  /* TKT-4822 — Emma on the sandbox access request. */
  rec(KB.APPROVAL_THRESHOLDS, USR.EMMA, 'agent_context', null, '2026-08-15T09:12:00'),
  /* TKT-4803 — Nadia reading the invoice article before replying to Bea. */
  rec(KB.INVOICE_QUESTIONS, USR.NADIA, 'agent_context', null, '2026-08-15T14:55:00'),
  /* TKT-4808 — Mike on the exhausted shipment retries. The atom is still a
   * draft; the workspace is where a draft earns its publication. */
  rec(KB.WEBHOOK_SETUP, USR.MIKE, 'agent_context', null, '2026-08-15T16:41:00'),
  /* TKT-4801 — Alex on the checkout outage, reading what Lumen was promised. */
  rec(KB.SLA_EXPLAINED, USR.ADMIN, 'agent_context', null, '2026-08-15T22:35:00'),
  /* TKT-4804 — Priya on the rotated keys. */
  rec(KB.API_KEYS, USR.PRIYA, 'agent_context', null, '2026-08-16T07:48:00'),
  /* TKT-4812 — Emma on the reporting-console sign-in. */
  rec(KB.MFA_SETUP, USR.EMMA, 'agent_context', null, '2026-08-16T08:12:00'),
  /* TKT-4814 / TKT-4817 — James on both licensing requests. */
  rec(KB.LICENSE_POLICY, USR.JAMES, 'agent_context', null, '2026-08-16T06:02:00'),
  /* TKT-4805 — Sam's first ticket, against the import guide that is still a
   * draft. This is the gap the Academy is meant to catch. */
  rec(KB.IMPORT_CATALOG, USR.SAM, 'agent_context', null, '2026-08-16T08:47:00'),
];

export const LESSON_RECORDS = [
  ...COURSE_READS,
  ...DEFLECTION_READS,
  ...AGENT_CONTEXT_READS,
].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));

LESSON_RECORDS.forEach((r, i) => { r.id = `lrec-${i + 1}`; });
