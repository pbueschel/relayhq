/**
 * The record rule, as data.  Read by test/smoke.js and test/card-check.js.
 *
 * Phil's standing rule (2026-08-25, restated 2026-10-26): every module shows its
 * items as a LIST, and an item opens as a POP-UP CARD over that list — the card
 * the agent workspace established for tickets. Everything about a record is
 * reachable in three clicks or fewer from the module's list.
 *
 * The 08-27 build broke this in Knowledge, Learning and Forms because the rule
 * lived only in prose. It lives here now, and two gates read it:
 *   - smoke asserts every sidebar module is named below, exactly once, so a new
 *     module cannot ship without someone deciding which side of the rule it is on;
 *   - card-check drives Chrome down each CLICK PATH and fails unless a card
 *     (`[role=dialog]`) opens within three clicks with the list still behind it.
 *
 * To add an exception, Phil grants it — record the date and his reason. An
 * exception is a module whose primary job is not "look at one record".
 */

export const MAX_CLICKS = 3;

/**
 * Modules held to the rule. `path` is the click path from the list to a card:
 * each entry is the leading text of the element to click. The card must be open
 * after the LAST click, and the hash's first segment must not change — leaving
 * the module means a page replaced the list.
 */
export const RECORD_MODULES = {
  workspace:      { list: '#/workspace',         path: ['Quarterly access review export'] },
  projects:       { list: '#/projects',          path: ['Retire legacy API keys'] },
  changes:        { list: '#/changes',           path: ['CHG-1046'] },
  problems:       { list: '#/problems',          path: ['PRB-202'] },
  companies:      { list: '#/companies',         path: ['Halcyon Clinical'] },
  proposals:      { list: '#/proposals',         path: ['PRO-1001'] },
  library:        { list: '#/library/knowledge', path: ['Reset your Northwind password'] },
  rules:          { list: '#/rules',             path: ['IT Support'] },
  assets:         { list: '#/assets',            path: ['NW-LT-0142'] },
  portal:         { list: '#/portal',            path: ['TKT-4823'] },
  users:          { list: '#/users',             path: ['Sarah Johnson'] },
  /* Configuration (W17.12): a module's custom fields are a list; a field opens as its card. */
  configuration:  { list: '#/configuration',     path: ['Customer tier'] },
};

/**
 * Extra probes inside a module — a second menu, a nested record — held to the
 * same rule. Keyed `module:what`.
 *
 * Since phase 3 (2026-11-28) Approvals is a menu of My Workspace, Knowledge,
 * Learning and Forms are menus of Library, and Service Catalog is the Services
 * menu of Products & Services — so what were modules here are probes now. The
 * Products & Services TREE is the exception Phil granted; its Services menu is
 * an ordinary list and is held.
 */
export const EXTRA_PROBES = {
  'workspace:approval':   { list: '#/workspace/approvals', path: ['TKT-4814'] },
  'library:request-form': { list: '#/library/forms',       path: ['Report a sign-in problem'] },
  'library:portal':       { list: '#/library/forms',       path: ['Portals', 'Employee Help Center'] },
  'library:course':       { list: '#/library/courses',     path: ['Support Foundations'] },
  'library:curriculum':   { list: '#/library/curricula',   path: ['Support Specialist'] },
  'catalog:service':      { list: '#/catalog/services',    path: ['New laptop'] },
  'library:learner':      { list: '#/library/learners',    path: ['Sam Whitfield'] },
  'rules:rule':           { list: '#/rules',               path: ['Rules', 'Escalate VIP customers on arrival'] },
  'rules:policy':         { list: '#/rules',               path: ['Approval policies', 'Spend over $500'] },
  'rules:sla':            { list: '#/rules',               path: ['SLA', 'Enterprise — 24×7'] },
  'automations:run':      { list: '#/automations',         path: ['TKT-4805 created'] },
  'portal:request':       { list: '#/portal',              path: ['Cannot sign in to the reporting console'] },   // P3: requests are listed on the home page; no tab
  'portal:course':        { list: '#/portal',              path: ['Academy', 'Change management at Northwind'] },
  'configuration:field':  { list: '#/configuration/assets', path: ['Business criticality'] },
  /* W17.10.12: Assets › Models is a list; a model opens as its card. */
  'assets:model':         { list: '#/assets/models',       path: ['Apple MacBook Pro 14'] },
};

/** Granted by Phil. Never add one without his say-so. */
export const EXCEPTIONS = {
  catalog: {
    granted: '2026-10-26',
    why: 'Products & Services is a tree editor: the hierarchy beside the node is the feature.',
  },
  automations: {
    granted: '2026-10-26',
    why: 'A workflow is a canvas; it cannot be read or edited inside a card.',
  },
  design: {
    granted: '2026-10-26',
    why: 'The living styleguide has no records.',
  },
};

/**
 * Probes that break the rule TODAY, each tied to the work item that fixes it.
 * card-check expects these to FAIL; when one starts passing, the gate fails
 * until it is removed from this list — so a fix cannot land without the ratchet
 * tightening. Never add to this list to get a new screen past the gate.
 */
export const KNOWN_VIOLATIONS = {};
