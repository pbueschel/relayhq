/**
 * People seed.
 *
 * RelayHQ runs in two modes at once, so there are two people models:
 *   AGENTS + DIRECTORY — the staff and the internal corporate directory. This
 *     is what an internal ITSM deployment resolves "requester's manager" from.
 *   CONTACTS + ORGANIZATIONS — external customers and the companies they
 *     belong to. An external customer-service deployment has no corporate
 *     directory, so contact/org records carry that weight instead.
 *
 * The demo company is Northwind Systems, a mid-size SaaS company that runs
 * RelayHQ for both its own employees and its customers.
 *
 * A PERSON IS A RECORD (2026-11-28), and a record says where it came from.
 * Every row below is stamped by `provenance()` with a `status` and a `source`
 * — entered by hand, bulk-imported, or synced from an identity provider — plus
 * the import or the provider it points at. The table that decides it is at the
 * foot of this file; the provider and the imports themselves are in identity.js.
 */

import { IDP, IMP } from './ids.js';

/* ------------------------------------------------------------------ *
 * WHERE EACH PERSON'S RECORD CAME FROM
 *
 * Phil, 2026-11-28: a person's card shows "the information that has been
 * manually/bulk imported or synced over from an IDP". So every person carries:
 *
 *   status      'active' | 'suspended' | 'deprovisioned'
 *   source      'manual' | 'import' | 'idp' — who keeps the record NOW
 *   createdAt   when the record first existed here
 *   createdById who typed it in, when it was entered by hand
 *   importId    the bulk import it arrived in (kept after a directory takes over)
 *   idpId       the identity provider it is synced from
 *   externalId  that provider's own id for the person
 *   linkedAt    when the provider first claimed the record
 *   syncedAt    the last sync that confirmed it
 *
 * THE HISTORY THESE ROWS TELL, so the three sources are not decoration. The
 * desk opened in 2021 with a roster file: fifteen people, one import. Priya
 * Raman was typed in a year later. In March 2026 the staff directory was
 * connected, and the first sync MATCHED the thirteen roster people who work in
 * RelayHQ — agents, the admin, the managers — by email and took them over: they
 * keep `importId` as their origin and gain an `idpId` as their keeper. Sarah
 * Johnson and Tom Alvarez raise requests but are not in a group the directory
 * provisions, so they are still exactly as the roster left them. Sam Whitfield
 * joined after the connection and was CREATED by a sync; he has no import.
 *
 * Customers have no directory behind them. Four contacts were typed in by the
 * person who brought their company on; two arrived in a file of customers'
 * administrators.
 *
 * This sits ABOVE the rosters because they are stamped as the module loads.
 * ------------------------------------------------------------------ */

/** The day the directory was connected and the first sync matched people by email. */
export const DIRECTORY_LINKED_AT = '2026-03-02T10:15:00';
/** The day a sync created Sam Whitfield — the one seeded person the directory made. */
export const SAM_CREATED_AT = '2026-07-27T06:00:00';
/** The last scheduled sync before the demo clock. Every synced person was confirmed by it. */
export const LAST_SYNC_AT = '2026-08-16T06:00:00';

/** The staff directory's own id for each person it provisions. */
const EXTERNAL_ID = {
  'usr-admin': 'nwd-00102', 'usr-emma': 'nwd-00104', 'usr-james': 'nwd-00109',
  'usr-patti': 'nwd-00277', 'usr-mike': 'nwd-00118', 'usr-lisa': 'nwd-00131',
  'usr-devon': 'nwd-00163', 'usr-nadia': 'nwd-00164', 'usr-sam': 'nwd-00412',
  'usr-michael': 'nwd-00170', 'usr-linda': 'nwd-00214', 'usr-robert': 'nwd-00172',
  'usr-david': 'nwd-00121', 'usr-jen': 'nwd-00119',
};

/** People typed in, one at a time: when, and by whom. */
const ENTERED_BY_HAND = {
  'usr-priya': { at: '2022-07-25', byId: 'usr-emma' },
  'con-1': { at: '2023-04-11', byId: 'usr-lisa' },
  'con-3': { at: '2024-09-02', byId: 'usr-devon' },
  'con-4': { at: '2022-01-20', byId: 'usr-lisa' },
  'con-6': { at: '2026-02-14', byId: 'usr-admin' },
};

/** People who arrived in a file. The import rows themselves are in identity.js. */
const ROSTER = { importId: IMP.STAFF_ROSTER, at: '2021-09-06' };
const ADMINS = { importId: IMP.CUSTOMER_ADMINS, at: '2025-10-07' };
const IMPORTED_IN = {
  'usr-admin': ROSTER, 'usr-emma': ROSTER, 'usr-james': ROSTER, 'usr-patti': ROSTER,
  'usr-mike': ROSTER, 'usr-lisa': ROSTER, 'usr-devon': ROSTER, 'usr-nadia': ROSTER,
  'usr-michael': ROSTER, 'usr-linda': ROSTER, 'usr-robert': ROSTER, 'usr-david': ROSTER,
  'usr-jen': ROSTER, 'usr-sarah': ROSTER, 'usr-tom': ROSTER,
  'con-2': ADMINS, 'con-5': ADMINS,
};

/** Work numbers on record for staff. Most have none — it is a field RelayHQ keeps. */
const STAFF_PHONE = { 'usr-priya': '+1 (512) 555-0143', 'usr-tom': '+1 (415) 555-0107' };

/** Stamp one person with their status and where their record came from. */
function provenance(person) {
  const id = person.id;
  const externalId = EXTERNAL_ID[id] || null;
  const hand = ENTERED_BY_HAND[id] || null;
  const file = IMPORTED_IN[id] || null;
  const linkedAt = !externalId ? null : (file ? DIRECTORY_LINKED_AT : SAM_CREATED_AT);
  return {
    ...person,
    phone: person.phone ?? STAFF_PHONE[id] ?? null,
    status: 'active',
    source: externalId ? 'idp' : file ? 'import' : 'manual',
    createdAt: file?.at || hand?.at || (linkedAt ? linkedAt.slice(0, 10) : null),
    createdById: hand?.byId || null,
    importId: file?.importId || null,
    idpId: externalId ? IDP.NORTHWIND : null,
    externalId,
    linkedAt,
    syncedAt: externalId ? LAST_SYNC_AT : null,
    notes: '',
  };
}

export const CURRENT_USER = provenance({
  id: 'usr-admin',
  name: 'Alex Rivera',
  email: 'alex.rivera@northwind.example',
  title: 'Service Operations Lead',
  department: 'Operations',
  role: 'admin',
});

/** Staff who can be assigned work. */
const AGENT_ROWS = [
  { id: 'usr-admin',  name: 'Alex Rivera',     email: 'alex.rivera@northwind.example',  title: 'Service Operations Lead', department: 'Operations', role: 'admin',   jobFunction: 'service-ops' },
  { id: 'usr-emma',   name: 'Emma Williams',   email: 'emma.w@northwind.example',       title: 'IT Manager',              department: 'IT',         role: 'agent',   jobFunction: 'it-support' },
  { id: 'usr-james',  name: 'James Brown',     email: 'james.b@northwind.example',      title: 'Procurement Specialist',  department: 'Operations', role: 'agent',   jobFunction: 'procurement' },
  { id: 'usr-patti',  name: 'Patricia Davis',  email: 'patricia.d@northwind.example',   title: 'HR Director',             department: 'People',     role: 'agent',   jobFunction: 'people-ops' },
  { id: 'usr-mike',   name: 'Mike Chen',       email: 'mike.c@northwind.example',       title: 'Design Team Lead',        department: 'Product',    role: 'agent',   jobFunction: 'product' },
  { id: 'usr-lisa',   name: 'Lisa Park',       email: 'lisa.p@northwind.example',       title: 'Support Team Lead',       department: 'Support',    role: 'agent',   jobFunction: 'support-agent' },
  { id: 'usr-devon',  name: 'Devon Okafor',    email: 'devon.o@northwind.example',      title: 'Support Specialist',      department: 'Support',    role: 'agent',   jobFunction: 'support-agent' },
  { id: 'usr-nadia',  name: 'Nadia Haddad',    email: 'nadia.h@northwind.example',      title: 'Support Specialist',      department: 'Support',    role: 'agent',   jobFunction: 'support-agent' },
  { id: 'usr-sam',    name: 'Sam Whitfield',   email: 'sam.w@northwind.example',        title: 'Support Specialist (new)', department: 'Support',    role: 'agent',   jobFunction: 'support-agent' },
  { id: 'usr-michael',name: 'Michael Garcia',  email: 'michael.g@northwind.example',    title: 'Finance Manager',         department: 'Finance',    role: 'agent',   jobFunction: 'finance' },
  { id: 'usr-linda',  name: 'Linda Martinez',  email: 'linda.m@northwind.example',      title: 'Facilities Lead',         department: 'Operations', role: 'agent',   jobFunction: 'facilities' },
  { id: 'usr-robert', name: 'Robert Smith',    email: 'robert.s@northwind.example',     title: 'VP Sales',                department: 'Sales',      role: 'manager', jobFunction: 'sales' },
  { id: 'usr-david',  name: 'David Wong',      email: 'david.w@northwind.example',      title: 'VP Marketing',            department: 'Marketing',  role: 'manager', jobFunction: 'marketing' },
  { id: 'usr-jen',    name: 'Jennifer Lopez',  email: 'jennifer.l@northwind.example',   title: 'Creative Director',       department: 'Product',    role: 'manager', jobFunction: 'product' },
];

/* `agents` and `directory` hold the SAME person twice (test/smoke.js asserts the
 * overlap), so both are stamped by the same function and cannot disagree. */
export const AGENTS = AGENT_ROWS.map(provenance);

/** Reporting lines. A lookup so the roster above stays readable. */
const MANAGERS = {
  'usr-emma': 'usr-admin',
  'usr-james': 'usr-admin',
  'usr-lisa': 'usr-admin',
  'usr-devon': 'usr-lisa',
  'usr-nadia': 'usr-lisa',
  'usr-sam': 'usr-lisa',
  'usr-mike': 'usr-jen',
  'usr-sarah': 'usr-david',
  'usr-tom': 'usr-robert',
  'usr-priya': 'usr-jen',
  'usr-linda': 'usr-admin',
  'usr-michael': 'usr-admin',
  'usr-patti': 'usr-admin',
};

const LOCATION_OF = {
  'usr-admin': 'loc-chi', 'usr-emma': 'loc-chi', 'usr-james': 'loc-chi',
  'usr-lisa': 'loc-aus', 'usr-devon': 'loc-aus', 'usr-nadia': 'loc-remote',
  'usr-sam': 'loc-aus', 'usr-mike': 'loc-nyc', 'usr-jen': 'loc-nyc',
  'usr-sarah': 'loc-nyc', 'usr-robert': 'loc-chi', 'usr-david': 'loc-nyc',
  'usr-tom': 'loc-remote', 'usr-priya': 'loc-aus', 'usr-patti': 'loc-chi',
  'usr-michael': 'loc-chi', 'usr-linda': 'loc-chi',
};

/**
 * The internal directory, including the manager chain.
 * `managerId` is what an approval step of type "requester's manager" resolves
 * against — the single most common dynamic approver in every ITSM product.
 */
export const DIRECTORY = [
  ...AGENT_ROWS.map(a => ({ ...a, kind: 'employee' })),
  { id: 'usr-sarah', name: 'Sarah Johnson', email: 'sarah.j@northwind.example', title: 'Senior Marketing Manager', department: 'Marketing', kind: 'employee', jobFunction: 'marketing' },
  { id: 'usr-tom',   name: 'Tom Alvarez',   email: 'tom.a@northwind.example',   title: 'Account Executive',        department: 'Sales',     kind: 'employee', jobFunction: 'sales' },
  { id: 'usr-priya', name: 'Priya Raman',   email: 'priya.r@northwind.example', title: 'Engineer',                 department: 'Product',   kind: 'employee', jobFunction: 'product' },
].map(p => provenance({
  ...p,
  managerId: MANAGERS[p.id] || null,
  locationId: LOCATION_OF[p.id] || 'loc-chi',
}));

/** Look up a directory record. */
export function personById(id) {
  return DIRECTORY.find(p => p.id === id) || null;
}

/** Resolve the manager of a person — the dynamic approver every ITSM tool has. */
export function managerOf(id) {
  const p = personById(id);
  return p?.managerId ? personById(p.managerId) : null;
}

/* ------------------------------------------------------------------ *
 * External customers
 * ------------------------------------------------------------------ */

/**
 * ============================================================================
 * A COMPANY IS AN `organizations` ROW WITH A NULLABLE `parentId`
 * ============================================================================
 * There is no `tenants` collection and no partition key. The pattern is the one
 * `locations` already ships as a working tree: one flat collection, a nullable
 * `parentId`, and the hierarchy read off it.
 *
 * NORTHWIND SYSTEMS IS A REAL ROW. It is the operator — the company this
 * instance IS — and it is the only row with `parentId: null`.
 * `settings.selfOrgId` points at it. The other four are its children, and
 * children never see each other. The UI word is **company**, never *tenant*.
 *
 * Because Northwind is a row, `orgId` can be required on every record: an
 * internal ticket is not a ticket with no company, it is one of Northwind's
 * own. `isExternal` therefore stops being a stored flag and becomes derivable
 * as `orgId !== settings.selfOrgId` (see `isExternalOrg()` in store.js). The
 * flag is still stamped on the 11 seeded customer tickets because four call
 * sites read it; the derivation is what new code should use.
 *
 * `plan: null` on the operator is load-bearing. `resolveSlaPolicy()` looks for
 * an SLA policy whose `appliesTo.plan` matches the org's plan; with no plan
 * there is no match, so backfilling `orgId` onto the 12 internal tickets
 * cannot move them off the internal clock. Measured before and after: 6
 * breaching, 1 at risk, 3 paused, 5 stopped, 8 within target.
 *
 * ---------------------------------------------------------------------------
 * GRANTS LIVE ON THE CHILD'S OWN ROW, BECAUSE THE GRANT IS THE CHILD'S CONSENT
 * ---------------------------------------------------------------------------
 * Four record types — Tickets · Projects · Estate · Catalog — each at one of
 * four rungs:
 *
 *     none   the child does not know the record type exists here
 *     count  the child sees how many, and no rows
 *     read   the child sees the rows
 *     work   the child can act on them
 *
 * Every cell is stamped with the contact who granted it and the date, so the
 * screen can say who agreed to this and when rather than asserting a
 * permission from nowhere. The stamping contact is always one of that
 * company's own contacts — a guard in test/smoke.js enforces it.
 *
 * The operator's row carries `grants: null`. Northwind does not grant itself
 * access to its own records, and a full set of `work` rungs stamped by nobody
 * would be a lie in the shape of a fact.
 *
 * `abbr` and `hue` are FIELDS, not a hash. Run on the real names, the shared
 * `avatarGradient()` collides two of these five companies on one colour and
 * gets three monograms wrong, and a hash that collides is worse than an absent
 * colour. Hues are hand-assigned, unique across siblings, and drawn from a ramp
 * that excludes the four entity-rail hues (rose · amber · violet · cyan).
 */

/** The four rungs, lowest to highest. Exported so a view never invents a fifth. */
export const GRANT_LEVELS = ['none', 'count', 'read', 'work'];

/** The four record types a grant covers, in the order every screen draws them. */
export const GRANT_TYPES = ['tickets', 'projects', 'estate', 'catalog'];

/** One grant cell. `by` is a contact at the granting company; `at` is a date. */
const grant = (level, by, at) => ({ level, by, at });

export const ORGANIZATIONS = [
  /* The operator. Row 5 in the fixture, first here because it is the root. */
  {
    id: 'org-northwind', name: 'Northwind Systems', domain: 'northwind.example',
    parentId: null,
    abbr: 'NW', hue: 'slate',
    plan: null, seats: null, csm: null, since: null, healthScore: null,
    grants: null,
    /* The operator authors the catalog; it does not hold anybody else's. */
    catalogHeld: null,
  },
  {
    id: 'org-lumen', name: 'Lumen Retail Group', domain: 'lumenretail.example',
    parentId: 'org-northwind',
    abbr: 'LR', hue: 'blue',
    plan: 'Enterprise', seats: 420, csm: 'usr-lisa', since: '2023-04-11', healthScore: 'good',
    /* Dana Whitmore signed the original four on the day Lumen came on; she
     * raised Estate to `work` in February when her team took over the store
     * hardware refresh. */
    grants: {
      tickets:  grant('work', 'con-1', '2023-04-11'),
      projects: grant('read', 'con-1', '2023-04-11'),
      estate:   grant('work', 'con-1', '2026-02-02'),
      catalog:  grant('read', 'con-1', '2023-04-11'),
    },
    /* WHAT A CHILD HOLDS OF THE PARENT'S CATALOG, and it lives on the child's
     * own row for the same reason the grant does: it is the child's consent
     * and the child's state, not a fact the operator keeps about it.
     *
     * Lumen is on `require`, and that is not a preference — a `read` grant
     * cannot author an override, so there is nothing for Lumen to decline. It
     * therefore took v4 at the instant it was published. */
    catalogHeld: {
      productId: 'cat-p-storefront',
      version: 4,
      mode: 'require',
      pushedAt: '2026-06-02',
      pushedById: 'usr-lisa',
      takenAt: '2026-08-15T16:20:00',
      takenById: 'usr-lisa',
    },
  },
  {
    id: 'org-parkway', name: 'Parkway Logistics', domain: 'parkwaylog.example',
    parentId: 'org-northwind',
    abbr: 'PL', hue: 'orange',
    plan: 'Business', seats: 85, csm: 'usr-devon', since: '2024-09-02', healthScore: 'at_risk',
    /* The narrowest set in the fixture, and the only `count` cell: Parkway is
     * told how many assets Northwind manages for it and sees none of the rows. */
    grants: {
      tickets:  grant('read',  'con-3', '2024-09-02'),
      projects: grant('none',  'con-3', '2024-09-02'),
      estate:   grant('count', 'con-3', '2024-09-02'),
      catalog:  grant('none',  'con-3', '2024-09-02'),
    },
    /* Beatriz Salas has not granted Catalog & config, so Parkway has no tree
     * of its own and cannot be a destination for a push. */
    catalogHeld: null,
  },
  {
    id: 'org-halcyon', name: 'Halcyon Clinical', domain: 'halcyonclinical.example',
    parentId: 'org-northwind',
    abbr: 'HC', hue: 'emerald',
    plan: 'Enterprise', seats: 1200, csm: 'usr-lisa', since: '2022-01-20', healthScore: 'good',
    /* The widest set: Owen Fitzgerald runs his own catalog placements and his
     * own engagement. Estate stayed at `read` when it was added in 2024 —
     * Halcyon looks at the estate Northwind manages and does not touch it. */
    grants: {
      tickets:  grant('work', 'con-4', '2022-01-20'),
      projects: grant('work', 'con-4', '2022-01-20'),
      estate:   grant('read', 'con-4', '2024-03-04'),
      catalog:  grant('work', 'con-4', '2022-01-20'),
    },
    /* Halcyon is on `suggest`, which is what a `work` grant buys: it decides
     * each field Northwind changed under one it had already changed itself.
     * It is still on v3 at the demo clock because v4 carried exactly one such
     * field and nobody has answered it yet. */
    catalogHeld: {
      productId: 'cat-p-storefront',
      version: 3,
      mode: 'suggest',
      pushedAt: '2026-06-02',
      pushedById: 'usr-lisa',
      takenAt: '2026-06-02',
      takenById: 'usr-admin',
    },
  },
  {
    id: 'org-fernbrook', name: 'Fernbrook Studios', domain: 'fernbrook.example',
    parentId: 'org-northwind',
    abbr: 'FS', hue: 'purple',
    plan: 'Starter', seats: 12, csm: null, since: '2026-02-14', healthScore: 'new',
    /* One rung, granted on the day Cole Brennan signed up. A Starter company
     * that has been open six months is what a brand-new client desk looks like. */
    grants: {
      tickets:  grant('work', 'con-6', '2026-02-14'),
      projects: grant('none', 'con-6', '2026-02-14'),
      estate:   grant('none', 'con-6', '2026-02-14'),
      catalog:  grant('none', 'con-6', '2026-02-14'),
    },
    /* No catalog grant and no tree. Fernbrook's two tickets address
     * Northwind's own nodes directly, which is the working fallback. */
    catalogHeld: null,
  },
];

/** The operator's own row — the one company with no parent. */
export const SELF_ORG_ID = 'org-northwind';

/** Direct children of a company. Children never see each other. */
export function childrenOf(parentId) {
  return ORGANIZATIONS.filter(o => o.parentId === parentId);
}

const CONTACT_ROWS = [
  { id: 'con-1', name: 'Dana Whitmore',  email: 'dana.w@lumenretail.example',   orgId: 'org-lumen',    title: 'IT Director',        phone: '+1 (312) 555-0148', vip: true,  timezone: 'CST' },
  { id: 'con-2', name: 'Ravi Menon',     email: 'ravi.m@lumenretail.example',   orgId: 'org-lumen',    title: 'Store Systems Lead', phone: '+1 (312) 555-0192', vip: false, timezone: 'CST' },
  { id: 'con-3', name: 'Beatriz Salas',  email: 'bea.s@parkwaylog.example',     orgId: 'org-parkway',  title: 'Operations Manager', phone: '+1 (214) 555-0110', vip: false, timezone: 'CST' },
  { id: 'con-4', name: 'Owen Fitzgerald',email: 'owen.f@halcyonclinical.example',   orgId: 'org-halcyon',    title: 'VP Technology',      phone: '+1 (617) 555-0177', vip: true,  timezone: 'EST' },
  { id: 'con-5', name: 'Mei Tanaka',     email: 'mei.t@halcyonclinical.example',    orgId: 'org-halcyon',    title: 'Clinical Systems',   phone: '+1 (617) 555-0133', vip: false, timezone: 'EST' },
  { id: 'con-6', name: 'Cole Brennan',   email: 'cole@fernbrook.example',       orgId: 'org-fernbrook',title: 'Founder',            phone: '+1 (503) 555-0125', vip: false, timezone: 'PST' },
];

export const CONTACTS = CONTACT_ROWS.map(provenance);

export function contactById(id) {
  return CONTACTS.find(c => c.id === id) || null;
}

export function orgById(id) {
  return ORGANIZATIONS.find(o => o.id === id) || null;
}

/**
 * Job functions — the unit a training curriculum targets.
 * "Teach a job function completely" is the training thesis, so job function is
 * a first-class concept rather than a free-text field.
 */
export const JOB_FUNCTIONS = [
  { id: 'support-agent', label: 'Support Specialist', description: 'Front-line customer support for Northwind products' },
  { id: 'it-support',    label: 'IT Support',       description: 'Internal helpdesk and endpoint support' },
  { id: 'procurement',   label: 'Procurement',      description: 'Purchasing, vendors and license renewals' },
  { id: 'people-ops',    label: 'People Ops',       description: 'Onboarding, offboarding and HR requests' },
  { id: 'facilities',    label: 'Facilities',       description: 'Sites, access and workplace requests' },
  { id: 'service-ops',   label: 'Service Ops',      description: 'Runs the service desk itself' },
  { id: 'finance',       label: 'Finance',          description: 'Budget, expense and cost approvals' },
  { id: 'product',       label: 'Product',          description: 'Product and design' },
  { id: 'sales',         label: 'Sales',            description: 'Revenue' },
  { id: 'marketing',     label: 'Marketing',        description: 'Demand and brand' },
  { id: 'customer',      label: 'Customer',         description: 'External customer learners' },
];
