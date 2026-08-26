/**
 * WHICH COMPANY EACH RECORD BELONGS TO — the policy, in one readable place.
 *
 * Every record in the nine record collections carries exactly one `orgId`, and
 * none carries two. Before this change only `tickets` had the field, and only
 * 11 of 23 rows: the other 12 were Northwind's own and expressed that by having
 * no company at all, which is why `isExternal` had to be a stored flag.
 *
 * WHY A STAMPING PASS RATHER THAN 200 HAND-EDITS. The assignment is a POLICY,
 * not 200 independent facts: 52 assets, 53 tasks, 13 vendor contracts and 5
 * problems all belong to Northwind for the same reason, and writing
 * `orgId: ORG.NORTHWIND` on each of them 123 times hides that reason in the
 * noise. The exceptions are few, they are named below with their argument, and
 * a reader can check the whole rule in one screen. The records that come out of
 * `buildSeed()` carry the field for real — nothing is derived at read time.
 *
 * TWO RULINGS THAT LOOK ARBITRARY AND ARE NOT:
 *
 * 1. THE ENGAGEMENT IS THE CLIENT'S, THE LABOUR IS NOT. `prj-mobile-release` is
 *    Halcyon Clinical's engagement — Halcyon wrote the brief and countersigns
 *    the close — so the project row carries `org-halcyon`. Its 12 work items,
 *    their estimates and the hours tracked against them are Northwind's labour
 *    and carry `org-northwind`. A client sees the engagement it commissioned
 *    and not the timesheet behind it. `tasks` therefore has no exceptions at
 *    all, which is the ruling, not an oversight.
 *
 * 2. THE ESTATE IS NORTHWIND'S, ALL 52 OF IT. Every seeded asset is assigned to
 *    a Northwind employee at a Northwind site under a Northwind contract. Three
 *    of the four children hold an Estate grant anyway, and Halcyon's desk reads
 *    `Estate 0` — a granted record type with nothing in it yet is a real state
 *    and the honest one to draw. Inventing client-owned hardware to make the
 *    tab look busier would be the fabrication, not the restraint.
 *
 * A time entry has no `orgId` of its own. It reaches its company through
 * `ticketId → ticket.orgId`, so the number a client is billed and the ticket it
 * was billed against can never disagree.
 */

import { ORG, PRJ, CTR_SOLD } from './ids.js';

/** The operator. The one `organizations` row with `parentId: null`. */
export const SELF_ORG_ID = ORG.NORTHWIND;

/**
 * The record collections that must carry an `orgId`. Named here rather than
 * inferred so adding a tenth collection is a decision somebody makes on
 * purpose — test/smoke.js walks this same list.
 */
export const ORG_SCOPED_COLLECTIONS = [
  'tickets', 'projects', 'assets', 'tasks', 'problems',
  'changes', 'approvals', 'contracts', 'enrollments',
];

/**
 * The exceptions — every record that belongs to a CHILD company. Everything in
 * the nine collections that is not named here is Northwind's own.
 *
 * `approvals` and `enrollments` are absent on purpose: both derive their
 * company from the record they hang off (an approval from its target, an
 * enrolment from its learner), so hard-coding them here would let the two
 * answers drift.
 */
const CLIENT_OWNED = {
  projects: {
    /* Ruling 1 above. The brief is Owen Fitzgerald's, versioned v1 → v2 and
     * read-only from Northwind's side; the milestones are what Halcyon sees. */
    [PRJ.MOBILE_RELEASE]: ORG.HALCYON,
  },
  contracts: {
    /* The three agreements Northwind SOLD, as opposed to the thirteen it
     * bought. No `direction` field is needed: a contract whose company is a
     * child is one that was sold, exactly as `isExternal` derives. */
    [CTR_SOLD.HALCYON_PREMIUM]:   ORG.HALCYON,
    [CTR_SOLD.LUMEN_PREMIUM]:     ORG.LUMEN,
    [CTR_SOLD.FERNBROOK_PREMIUM]: ORG.FERNBROOK,
  },
};

/**
 * Resolve the company for one record.
 *
 * Order: a company already on the record wins (the 11 seeded customer tickets),
 * then the named exception, then a derivation from the record this one hangs
 * off, then the operator.
 */
function orgFor(key, record, index) {
  if (record.orgId) return record.orgId;

  const named = CLIENT_OWNED[key]?.[record.id];
  if (named) return named;

  /* An approval belongs to whatever it is deciding. A change approval about a
   * Northwind release is Northwind's; a service-request approval follows its
   * ticket. */
  if (key === 'approvals') {
    const target = index[record.targetType === 'change' ? 'changes' : 'tickets']?.get(record.targetId);
    if (target?.orgId) return target.orgId;
    return SELF_ORG_ID;
  }

  /* An enrolment belongs to the learner's company. Eight of the 37 are
   * contacts at the four children, all of them inside the external academy —
   * which is the whole reason `audience` governs content and a grant governs
   * records, and Learning is not a fifth grant row. */
  if (key === 'enrollments') {
    if (record.learnerKind === 'contact') {
      const contact = index.contacts?.get(record.learnerId);
      if (contact?.orgId) return contact.orgId;
    }
    return SELF_ORG_ID;
  }

  return SELF_ORG_ID;
}

/**
 * Stamp `orgId` onto every record in the nine collections. Mutates nothing:
 * each collection is replaced with a new array of new records, so the seed
 * modules stay immutable.
 *
 * Order matters — `tickets` and `changes` are stamped before `approvals`
 * because an approval reads its target's company.
 */
export function stampOrgIds(state) {
  const index = {
    contacts: new Map((state.contacts || []).map(c => [c.id, c])),
    tickets: new Map(),
    changes: new Map(),
  };

  /* `approvals` last: it reads the two maps the earlier passes fill. */
  const order = [...ORG_SCOPED_COLLECTIONS.filter(k => k !== 'approvals'), 'approvals'];

  for (const key of order) {
    const rows = state[key];
    if (!Array.isArray(rows)) continue;
    state[key] = rows.map(record => {
      const stamped = { ...record, orgId: orgFor(key, record, index) };
      if (index[key]) index[key].set(stamped.id, stamped);
      return stamped;
    });
  }

  return state;
}
