/**
 * The card registry — one card per kind of record, openable from anywhere.
 *
 * `openCard(kind, id)` (src/lib/router.js) puts `?card=kind:id` on the current
 * page; `CardHost` looks the kind up HERE and mounts its card over that page.
 * This table replaces the five kind→route tables the 2026-11-27 audit found
 * disagreeing with each other (search, the activity feed, Approvals, Workspace
 * links, Changes links).
 *
 * THE CONTRACT A CARD KEEPS (docs/playbooks/phase3-build.md):
 *   export function TicketCard({ id, onClose }) — a named export of its view file
 *   - it finds its own record in the store from `id`, and renders <CardMissing>
 *     when there is none;
 *   - its outer <Modal> is marked `record`, so the frame can show the back link;
 *   - anything it names that has a card opens with openCard(kind, id) — never
 *     with navigate() to another module.
 *
 * A kind is listed here BEFORE its card is built, so callers can be written
 * first. Until the export exists the host says so instead of failing.
 */

const view = {
  workspace: () => import('@/views/Workspace.jsx'),
  approvals: () => import('@/views/Approvals.jsx'),
  projects: () => import('@/views/Projects.jsx'),
  changes: () => import('@/views/Changes.jsx'),
  problems: () => import('@/views/Problems.jsx'),
  assets: () => import('@/views/Assets.jsx'),
  catalog: () => import('@/views/Catalog.jsx'),
  services: () => import('@/views/ServiceCatalog.jsx'),
  knowledge: () => import('@/views/Knowledge.jsx'),
  forms: () => import('@/views/Forms.jsx'),
  learning: () => import('@/views/Learning.jsx'),
  rules: () => import('@/views/BusinessRules.jsx'),
  automations: () => import('@/views/Automations.jsx'),
  companies: () => import('@/views/Companies.jsx'),
  users: () => import('@/views/Users.jsx'),
  proposals: () => import('@/views/Proposals.jsx'),
  configuration: () => import('@/views/Configuration.jsx'),
};

/* Two kinds of record do not live in a flat collection, so they say how to be found. */
const findCatalogNode = (state, id) => {
  const walk = (nodes) => {
    for (const n of nodes || []) {
      if (n.id === id) return n;
      const hit = walk(n.children);
      if (hit) return hit;
    }
    return null;
  };
  return walk(state.catalog);
};
const findPerson = (state, id) =>
  [...(state.directory || []), ...(state.agents || []), ...(state.contacts || [])].find(p => p.id === id)
  || (state.currentUser?.id === id ? state.currentUser : null);

/* kind → { file, name (the named export), collection (where its record lives) or find(state, id), noun, title(record) } */
export const CARD_KINDS = {
  ticket:      { file: view.workspace,   name: 'TicketCard',      collection: 'tickets',          noun: 'ticket',          title: r => r.key || r.id },
  task:        { file: view.projects,    name: 'TaskCard',        collection: 'tasks',            noun: 'task',            title: r => r.title },
  approval:    { file: view.approvals,   name: 'ApprovalCard',    collection: 'approvals',        noun: 'approval',        title: r => r.subject || r.id },
  project:     { file: view.projects,    name: 'ProjectCard',     collection: 'projects',         noun: 'project',         title: r => r.name },
  change:      { file: view.changes,     name: 'ChangeCard',      collection: 'changes',          noun: 'change',          title: r => r.key || r.id },
  problem:     { file: view.problems,    name: 'ProblemCard',     collection: 'problems',         noun: 'problem',         title: r => r.key || r.id },
  asset:       { file: view.assets,      name: 'AssetCard',       collection: 'assets',           noun: 'asset',           title: r => r.assetTag || r.product || r.name || r.id },
  location:    { file: view.assets,      name: 'LocationCard',    collection: 'locations',        noun: 'location',        title: r => r.name },
  contract:    { file: view.assets,      name: 'ContractCard',    collection: 'contracts',        noun: 'contract',        title: r => r.name || r.id },
  /* The kind of hardware a unit is (W17.10.12) — Assets › Models. */
  assetmodel:  { file: view.assets,      name: 'AssetModelCard',  collection: 'assetModels',      noun: 'asset model',     title: r => r.name },
  catalogitem: { file: view.catalog,     name: 'CatalogItemCard', find: findCatalogNode,          noun: 'catalog item',    title: r => r.name },
  serviceitem: { file: view.services,    name: 'ServiceItemCard', collection: 'serviceItems',     noun: 'service',         title: r => r.name },
  knowledge:   { file: view.knowledge,   name: 'KnowledgeCard',   collection: 'knowledge',        noun: 'knowledge atom',  title: r => r.title },
  form:        { file: view.forms,       name: 'RequestFormCard', collection: 'subforms',         noun: 'request form',    title: r => r.name },
  portalform:  { file: view.forms,       name: 'PortalFormCard',  collection: 'forms',            noun: 'portal',          title: r => r.name },
  course:      { file: view.learning,    name: 'CourseCard',      collection: 'courses',          noun: 'course',          title: r => r.title },
  curriculum:  { file: view.learning,    name: 'CurriculumCard',  collection: 'curricula',        noun: 'curriculum',      title: r => r.title || r.name },
  person:      { file: view.users,       name: 'PersonCard',      find: findPerson,               noun: 'person',          title: r => r.name },
  learner:     { file: view.learning,    name: 'LearnerCard',     find: findPerson,               noun: 'learner',         title: r => r.name },
  queue:       { file: view.rules,       name: 'QueueCard',       collection: 'queues',           noun: 'queue',           title: r => r.name },
  rule:        { file: view.rules,       name: 'RuleCard',        collection: 'rules',            noun: 'rule',            title: r => r.name },
  policy:      { file: view.rules,       name: 'PolicyCard',      collection: 'approvalPolicies', noun: 'approval policy', title: r => r.name },
  sla:         { file: view.rules,       name: 'SlaCard',         collection: 'slaPolicies',      noun: 'SLA',             title: r => r.name },
  run:         { file: view.automations, name: 'RunCard',         collection: 'automationRuns',   noun: 'automation run',  title: r => `Run ${String(r.id).replace(/^run-/, '')}` },
  company:     { file: view.companies,   name: 'CompanyCard',     collection: 'organizations',    noun: 'company',         title: r => r.name },
  /* A custom field's definition (W17.12) — opened from Configuration, three clicks from the nav bar. */
  field:       { file: view.configuration, name: 'FieldCard',     collection: 'fieldDefs',        noun: 'custom field',    title: r => r.name },
  proposal:    { file: view.proposals,   name: 'ProposalCard',    collection: 'proposals',        noun: 'proposal',        title: r => r.key || r.id },
};

/** Resolve a kind to its card component, or null while the card is not built. */
export async function loadCard(kind) {
  const def = CARD_KINDS[kind];
  if (!def) return null;
  const mod = await def.file();
  return mod[def.name] || null;
}

/** Find a record of a kind by id (or key) — for search, links and titles. */
export function findRecord(state, kind, id) {
  const def = CARD_KINDS[kind];
  if (!def) return null;
  if (def.find) return def.find(state, id);
  return def.collection ? (state[def.collection] || []).find(r => r.id === id || r.key === id) || null : null;
}

/** A short name for a record — what the frame's back link and search say. */
export function cardTitle(state, kind, id) {
  const def = CARD_KINDS[kind];
  if (!def) return id;
  const rec = def.find ? def.find(state, id)
    : def.collection ? (state[def.collection] || []).find(r => r.id === id || r.key === id) : null;
  if (!rec) return id;
  try { return String(def.title(rec) || id); } catch { return id; }
}
