/**
 * Identity seed — the directory connection, what is waiting at it, what past
 * syncs did, and the bulk imports people arrived in.
 *
 * Phil, 2026-11-28: "a page in administration for users… with a card showing
 * the information that has been manually/bulk imported or synced over from an
 * IDP. Inside of this menu, there will need to be a SAML/SCIM identity sync
 * functionality."
 *
 * THERE IS NO BACKEND IN THIS PROTOTYPE, AND NOTHING HERE PRETENDS OTHERWISE.
 * No request leaves the browser. What these four collections settle is the
 * MODEL, before infrastructure makes it real:
 *
 *   identityProviders  the connection as a record you can read and configure:
 *                      the SAML half (how staff sign in) and the SCIM half (how
 *                      their records arrive), the attribute mapping, and WHICH
 *                      SIDE OWNS EACH FIELD. A field the provider owns is
 *                      managed — it is locked on the person's card, and an
 *                      import cannot overwrite it.
 *   identityChanges    changes "waiting at the identity provider". A real SCIM
 *                      provider pushes these as they happen; here three are
 *                      seeded — a joiner, a title change, a leaver — and "Sync
 *                      now" applies them to the store and writes the log.
 *   syncRuns           the log: one row per sync, naming who was created,
 *                      updated, deactivated or linked.
 *   peopleImports      one row per bulk import, so an imported person can say
 *                      which file they arrived in and when.
 *
 * The provider is called "Northwind directory" on purpose. It is not a real
 * vendor and carries no vendor's name or mark.
 */

import { IDP, IMP, USR, CON, ORG } from './ids.js';
import { DIRECTORY_LINKED_AT, SAM_CREATED_AT, LAST_SYNC_AT } from './people.js';

/* ------------------------------------------------------------------ *
 * The vocabulary — exported so the view never invents a fourth source, a
 * fourth status or a fifth role.
 * ------------------------------------------------------------------ */

/** Who keeps a person's record now. */
export const PERSON_SOURCES = ['manual', 'import', 'idp'];

/** Where a person stands. `deprovisioned` is what a leaver becomes: the record
 *  stays, because tickets, units and history point at it. */
export const PERSON_STATUSES = ['active', 'suspended', 'deprovisioned'];

/** What a person may do here. `employee` raises requests and is who a directory
 *  user becomes when none of their groups is mapped. */
export const PERSON_ROLES = ['admin', 'agent', 'manager', 'employee'];

/**
 * The fields of a person an attribute can be mapped onto. `label` is what the
 * card calls the field, so the mapping table and the card cannot disagree about
 * what "Manager" means.
 */
export const PERSON_FIELDS = [
  { field: 'name',       label: 'Name' },
  { field: 'email',      label: 'Email' },
  { field: 'title',      label: 'Title' },
  { field: 'department', label: 'Department' },
  { field: 'managerId',  label: 'Manager' },
  { field: 'status',     label: 'Status' },
  { field: 'phone',      label: 'Phone' },
  { field: 'locationId', label: 'Location' },
];

/* ------------------------------------------------------------------ *
 * The provider
 * ------------------------------------------------------------------ */

export const IDENTITY_PROVIDERS = [
  {
    id: IDP.NORTHWIND,
    name: 'Northwind directory',
    /* Whose people it provisions. One provider for staff is built; where a
     * customer's own directory would connect is shown on the page and not built. */
    audience: 'internal',
    orgId: ORG.NORTHWIND,
    status: 'connected',
    connectedAt: '2026-03-02',
    connectedById: USR.EMMA,

    /* ---- SAML: how staff sign in ---- */
    saml: {
      enabled: true,
      /* What RelayHQ gives the provider. */
      spEntityId: 'https://northwind.relayhq.example/saml/metadata',
      acsUrl: 'https://northwind.relayhq.example/saml/acs',
      /* What the provider gives RelayHQ. */
      metadataUrl: 'https://directory.northwind.example/apps/relayhq/metadata.xml',
      metadataReadAt: '2026-03-02T09:40:00',
      idpEntityId: 'https://directory.northwind.example/idp',
      ssoUrl: 'https://directory.northwind.example/idp/sso',
      /* The signing certificate is inside the demo clock's 60-day warning on
       * purpose: an expiring certificate is the SAML failure every admin meets,
       * and the page has to be able to say so. */
      certificate: {
        subject: 'CN=Northwind directory SAML signing',
        fingerprint: '4F:9A:21:C7:5E:0B:D8:63:A2:17:9C:44:E0:3B:7D:91:58:06:CF:2A:B4:6E:13:F5:8D:70:29:AC:E1:5B:94:07',
        issuedAt: '2024-10-02',
        expiresAt: '2026-10-02',
      },
      /* Which attribute of the assertion is the user's id. It has to be the same
       * value SCIM sends as `externalId`, or a sign-in cannot find its person. */
      userIdAttribute: 'nameid',
      requireSso: true,
    },

    /* ---- SCIM: how their records arrive ---- */
    scim: {
      enabled: true,
      baseUrl: 'https://northwind.relayhq.example/scim/v2',
      /* The token itself is never stored — only its last four characters and
       * when it was issued, which is all a masked field needs. */
      token: { last4: 'k7Qd', issuedAt: '2026-03-02T09:52:00', issuedById: USR.EMMA },
      /* IdP attribute → RelayHQ field, and WHICH SIDE OWNS IT.
       *   idp      the provider's value wins on every sync; the field is locked
       *            on the person's card and an import cannot change it
       *   relayhq  taken once, when the provider creates the person; after that
       *            it is edited here and a sync leaves it alone */
      mapping: [
        { id: 'map-email',   attribute: 'userName',                 field: 'email',      owner: 'idp' },
        { id: 'map-name',    attribute: 'displayName',              field: 'name',       owner: 'idp' },
        { id: 'map-title',   attribute: 'title',                    field: 'title',      owner: 'idp' },
        { id: 'map-dept',    attribute: 'enterprise.department',    field: 'department', owner: 'idp' },
        { id: 'map-manager', attribute: 'enterprise.manager',       field: 'managerId',  owner: 'idp' },
        { id: 'map-active',  attribute: 'active',                   field: 'status',     owner: 'idp' },
        { id: 'map-phone',   attribute: 'phoneNumbers[work].value', field: 'phone',      owner: 'relayhq' },
        { id: 'map-site',    attribute: 'addresses[work].locality', field: 'locationId', owner: 'relayhq' },
        /* A custom person field (round three, W17.12 F5): `custom.` + the field's
         * canonical name, so the value lands in `person.custom.cost_center`. The
         * owner switch works as it does for the rows above. */
        { id: 'map-cost-center', attribute: 'enterprise.costCenter', field: 'custom.cost_center', owner: 'idp' },
      ],
      /* Directory group → RelayHQ role. Somebody in none of these is a requester. */
      groups: [
        { id: 'grp-admins',   group: 'relayhq-admins',  role: 'admin' },
        { id: 'grp-desk',     group: 'service-desk',    role: 'agent' },
        { id: 'grp-managers', group: 'people-managers', role: 'manager' },
      ],
      defaultRole: 'employee',
      lastSyncAt: LAST_SYNC_AT,
    },

    notes: '',
  },
];

/* ------------------------------------------------------------------ *
 * Waiting at the identity provider
 *
 * Three changes the directory has made and RelayHQ has not yet taken. The two
 * people it names in the seed's own story already: TKT-4815 is Aisha Rahman's
 * onboarding (she starts 1 September, reporting to Mike Chen), so her account
 * has been created ahead of her first day.
 *
 * `attributes` are in the PROVIDER'S vocabulary and go through the mapping
 * above — a manager is the manager's external id, a site is a locality — so
 * changing the mapping on the page changes what a sync does.
 *
 * `personId` on the joiner is the id the new record will be given, fixed here
 * so a link to her card is the same on every run of the demo.
 * ------------------------------------------------------------------ */

/** The joiner's id. Not in `directory` until a sync creates her. */
export const JOINER_ID = 'usr-aisha';

export const IDENTITY_CHANGES = [
  {
    id: 'idc-joiner',
    providerId: IDP.NORTHWIND,
    kind: 'create',
    externalId: 'nwd-00431',
    personId: JOINER_ID,
    changedAt: '2026-08-14T15:20:00',
    state: 'waiting',
    attributes: {
      userName: 'aisha.r@northwind.example',
      displayName: 'Aisha Rahman',
      title: 'Product Designer',
      'enterprise.department': 'Product',
      'enterprise.manager': 'nwd-00118',          // Mike Chen
      active: true,
      'addresses[work].locality': 'New York',
      'enterprise.costCenter': 'CC-300 Product',
    },
    groups: [],
    jobFunction: 'product',
  },
  {
    id: 'idc-title',
    providerId: IDP.NORTHWIND,
    kind: 'update',
    externalId: 'nwd-00412',                      // Sam Whitfield
    personId: USR.SAM,
    changedAt: '2026-08-15T11:05:00',
    state: 'waiting',
    attributes: { title: 'Support Agent', 'enterprise.costCenter': 'CC-400 Support' },
  },
  {
    id: 'idc-leaver',
    providerId: IDP.NORTHWIND,
    kind: 'deactivate',
    externalId: 'nwd-00163',                      // Devon Okafor
    personId: USR.DEVON,
    changedAt: '2026-08-15T17:30:00',
    state: 'waiting',
    attributes: { active: false },
  },
];

/* ------------------------------------------------------------------ *
 * The sync log — sample history, so the log is not empty before the first
 * "Sync now". Each entry names a person; the page links every one.
 * ------------------------------------------------------------------ */

const LINKED_BY_FIRST_SYNC = [
  USR.ADMIN, USR.EMMA, USR.JAMES, USR.PATTI, USR.MIKE, USR.LISA, USR.DEVON,
  USR.NADIA, USR.MICHAEL, USR.LINDA, USR.ROBERT, USR.DAVID, USR.JEN,
];

export const SYNC_RUNS = [
  {
    id: 'syn-first',
    providerId: IDP.NORTHWIND,
    at: DIRECTORY_LINKED_AT,
    trigger: 'first',
    byId: USR.EMMA,
    entries: LINKED_BY_FIRST_SYNC.map(personId => ({
      kind: 'linked', personId, detail: 'Matched by email to a person the opening roster created',
    })),
  },
  {
    id: 'syn-joiner',
    providerId: IDP.NORTHWIND,
    at: SAM_CREATED_AT,
    trigger: 'scheduled',
    byId: null,
    entries: [
      { kind: 'created', personId: USR.SAM, detail: 'Support Agent (new) · Support · reports to Lisa Park · role Agent from service-desk' },
    ],
  },
  {
    id: 'syn-latest',
    providerId: IDP.NORTHWIND,
    at: LAST_SYNC_AT,
    trigger: 'scheduled',
    byId: null,
    entries: [],
  },
];

/* ------------------------------------------------------------------ *
 * Bulk imports
 * ------------------------------------------------------------------ */

export const PEOPLE_IMPORTS = [
  {
    id: IMP.STAFF_ROSTER,
    name: 'opening-roster.csv',
    audience: 'internal',
    at: '2021-09-06T10:30:00',
    byId: USR.ADMIN,
    rows: 15,
    createdIds: [...LINKED_BY_FIRST_SYNC, USR.SARAH, USR.TOM],
    updatedIds: [],
    skipped: [],
  },
  {
    id: IMP.CUSTOMER_ADMINS,
    name: 'customer-admins.csv',
    audience: 'external',
    at: '2025-10-07T15:05:00',
    byId: USR.LISA,
    rows: 3,
    createdIds: [CON.RAVI, CON.MEI],
    updatedIds: [],
    skipped: [{ row: 3, name: 'Dana Whitmore', reason: 'Already a contact, and nothing in the file differs' }],
  },
];
