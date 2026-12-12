import {
  Inbox, CheckSquare, Briefcase, Folder, Layers, Circle, FileQuestion, BookOpen, LayoutGrid,
  GraduationCap, BookMarked, Monitor, Key, MapPin, FileSignature, GitBranch, AlertOctagon,
  Workflow, History, Stamp, User, ShoppingBag, Globe, Filter, Timer, Building2, Receipt, SlidersHorizontal, Tag,
} from 'lucide-react';
import { ownRecords } from './tenancy.js';
import { runStatusOf } from './runstatus.js';
import { statusMeta } from '../ds/tokens.js';

/**
 * One search index across every record that has a card, used by both the top
 * bar and ⌘K. Kept in one place so the two never drift — in v1 they were
 * separate code paths that happened to agree.
 *
 * WHAT A RESULT DOES (audit 2026-11-27, R3 and R11). Search is the one route to
 * a record whose cost does not grow with depth, and it used to open the right
 * record for 201 of the 517 it indexed, because every result was a route this
 * file guessed at. A result no longer carries a route for a record:
 *
 *   card: [kind, id]   a RECORD — `openCard(kind, id)` over the page the user is
 *                      on. `kind` is a key of CARD_KINDS (src/cards/registry.js).
 *   to:   [section…]   a PLACE — a sidebar module, a module's menu, a category
 *                      or sub-category in the catalog tree, a workflow's canvas.
 *                      Only these navigate.
 *
 * A result has exactly one of the two. test/search.js holds every indexed
 * record to that, and to being found first by its own name and by its key.
 *
 * RANKING. An exact match on a name or a key comes first, then starts-with,
 * then contains, then every word of the query starting a word of the name, and
 * last a mention in a description, a summary or a tag. Enter opens the first
 * row, so the order is the behaviour: "CRM Migration" used to open a ticket
 * that mentions the project.
 *
 * This file imports nothing that touches `window`, so it runs under plain bun.
 */

/** How many rows a search surface draws. The rest are counted, not listed. */
export const SEARCH_LIMIT = 40;

/* Match tiers, best first. */
export const TIER = { exact: 0, starts: 1, contains: 2, words: 3, mention: 4 };

/* Within a tier, the order kinds are listed in. Places you can go to by name
 * sit first: typing a module's own name means going there. */
const KIND_ORDER = [
  'module', 'menu',
  'ticket', 'task', 'approval', 'change', 'problem', 'project',
  'catalogitem', 'category', 'subcategory', 'serviceitem',
  'knowledge', 'form', 'portalform', 'course', 'curriculum', 'person',
  'asset', 'assetmodel', 'location', 'contract',
  'queue', 'rule', 'policy', 'sla', 'workflow', 'run',
  'company', 'proposal', 'field',
];
const ORDER = Object.fromEntries(KIND_ORDER.map((k, i) => [k, i]));

/**
 * The menus inside a module — the second segment of the address, fixed in
 * docs/playbooks/phase3-build.md §6. A menu is a place, so "Go to" offers it
 * once its module is in the sidebar; that is how Knowledge, Forms, Learning,
 * Approvals and the Service Catalog stay findable by name after they stop being
 * sidebar items (R5). `aka` is the name a menu had when it was a module.
 * `when: 'multiCompany'` marks a menu that only exists with that layer on:
 * Release is about client companies, and in the single-company build its
 * address is replaced by Products — offering it would land people there.
 */
export const MODULE_MENUS = {
  workspace: [
    { value: 'tickets', label: 'Tickets' }, { value: 'tasks', label: 'Tasks' },
    { value: 'approvals', label: 'Approvals' }, { value: 'learning', label: 'Learning' },
    { value: 'time', label: 'Time' },
  ],
  assets: [
    { value: 'hardware', label: 'Hardware' }, { value: 'models', label: 'Models' }, { value: 'software', label: 'Software' },
    { value: 'locations', label: 'Locations' }, { value: 'contracts', label: 'Contracts' },
    { value: 'compliance', label: 'Compliance' },
  ],
  catalog: [
    { value: 'products', label: 'Products' },
    { value: 'services', label: 'Services', aka: ['Service Catalog'] },
    { value: 'release', label: 'Release', when: 'multiCompany' },
  ],
  library: [
    { value: 'knowledge', label: 'Knowledge' }, { value: 'forms', label: 'Forms' },
    { value: 'courses', label: 'Courses', aka: ['Learning'] },
    { value: 'curricula', label: 'Curricula' }, { value: 'learners', label: 'Learners' },
  ],
  rules: [
    { value: 'queues', label: 'Queues' }, { value: 'routing', label: 'Routing' },
    { value: 'rules', label: 'Rules' }, { value: 'approvals', label: 'Approval policies' },
    { value: 'sla', label: 'SLA' },
  ],
  /* Users (2026-11-28). "Internal users" and "External users" are found as
   * typed because a menu is also matched with its module's name after it. */
  users: [
    { value: 'internal', label: 'Internal' }, { value: 'external', label: 'External' },
    { value: 'sync', label: 'Identity sync', aka: ['SAML', 'SCIM'] },
  ],
  /* Configuration (W17.12): one menu per sidebar item, in sidebar order. Found as
   * "Changes configuration", "Assets configuration" and so on. */
  configuration: [
    { value: 'workspace', label: 'My Workspace' }, { value: 'projects', label: 'Projects' },
    { value: 'changes', label: 'Changes' }, { value: 'problems', label: 'Problems' },
    { value: 'assets', label: 'Assets', aka: ['Agreement record retention'] },
    { value: 'companies', label: 'Companies', when: 'multiCompany' },
    { value: 'proposals', label: 'Proposals', when: 'multiCompany' },
    { value: 'catalog', label: 'Products & Services' }, { value: 'library', label: 'Library' },
    { value: 'rules', label: 'Business Rules' }, { value: 'automations', label: 'Automations' },
    { value: 'users', label: 'Users' },
  ],
};

/* ------------------------------------------------------------------ *
 * Text
 * ------------------------------------------------------------------ */

/** Lower-case, and typed the way a keyboard types it: "Enterprise — 24×7" is found by "enterprise - 24x7". */
export function fold(value) {
  return String(value ?? '').toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')          // accents
    .replace(/[\u2010-\u2015\u2212]/g, '-')                   // dashes and the minus sign
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')   // curly quotes
    .replace(/\u00d7/g, 'x')                                     // the multiplication sign in 24×7
    .replace(/\s+/g, ' ').trim();
}

/** The words of a string, each led by a space, so `includes(' ' + w)` asks "does a word start with w". */
const wordsOf = (folded) => ' ' + folded.replace(/[^a-z0-9]+/g, ' ').trim();

const dots = (...parts) => parts.flat().filter(Boolean).join(' · ');
const trailOf = (parts) => parts.filter(Boolean).join(' › ');
const human = (value) => {
  const s = String(value || '').replace(/_/g, ' ');
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};
const mapById = (list) => new Map((list || []).map(x => [x.id, x]));

/**
 * One entry. `names` and `keys` are what a record is found BY — an exact match
 * on either is the best result there is. A key is one a person reads off the
 * record: TKT-4801, PRB-201, an asset tag, a serial number, an e-mail address.
 * `text` is what merely mentions the query: it is found, and always listed
 * below a name or a key.
 *
 * The record's own id (`rid`) is matched WHOLE and never in part. Pasted from
 * an address it finds its record; but ids are prefixed slugs (`cat-i-…`,
 * `queue-…`, `form-…`), and matching them by prefix would answer "cat" with
 * all 268 catalog nodes ahead of anything actually named for a cat.
 */
function entry({ kind, label, icon, accent, hue, rid, title, subtitle, names = [], keys = [], text = [], card, to }) {
  const shown = title || String(rid);
  /* The title is always matched, so what a row says is what finds it again. */
  const match = [...new Set([shown, ...names, ...keys].map(fold).filter(Boolean))];
  return {
    kind, label, icon, accent, hue,
    id: `${kind}:${rid}`,
    title: shown,
    subtitle: subtitle || null,
    card: card || null,
    to: to || null,
    _match: match,
    _words: match.map(wordsOf),
    _text: text.map(fold).filter(Boolean),
    _rid: fold(rid),
  };
}

/* ------------------------------------------------------------------ *
 * Places you go to: the sidebar, and the menus inside its modules
 * ------------------------------------------------------------------ */

/**
 * "Go to" entries for the modules a build shows. The caller derives `navItems`
 * from `navGroups()` and `TOP_ITEMS` in App.jsx — never a copy of that list, so
 * this follows the sidebar as modules fold into one another — and says whether
 * the multi-company layer is on, which a few menus depend on.
 */
export function placeEntries(navItems, multiCompany = false) {
  const out = [];
  for (const m of navItems || []) {
    out.push(entry({
      kind: 'module', label: 'Go to', icon: m.icon, hue: m.accent, rid: m.id,
      title: m.label, names: [m.label], to: [m.id],
    }));
  }
  for (const m of navItems || []) {
    for (const item of MODULE_MENUS[m.id] || []) {
      if (item.when === 'multiCompany' && !multiCompany) continue;
      out.push(entry({
        kind: 'menu', label: 'Go to', icon: m.icon, hue: m.accent, rid: `${m.id}/${item.value}`,
        title: item.label, subtitle: trailOf([m.label, item.label]),
        /* Menu first, module second: "assets contracts" still finds it by its
         * words, but typing the module's name does not rank its five menus as
         * if each of them started with it. */
        names: [item.label, `${item.label} ${m.label}`, ...(item.aka || [])],
        to: [m.id, item.value],
      }));
    }
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Records
 * ------------------------------------------------------------------ */

function walkCatalog(nodes, trail, visit) {
  for (const n of nodes || []) {
    visit(n, trail);
    if (n.children) walkCatalog(n.children, [...trail, n.name], visit);
  }
}

/**
 * How one asset is named. The estate is two entities: a unit is named by its
 * tag and its model, a licence by its product and its vendor, and neither
 * carries a `name` — which is why all 60 used to be listed with a blank title.
 */
function assetNames(asset, models) {
  if (asset.kind === 'software') {
    const title = dots(asset.product, asset.vendor);
    return { title, names: [asset.product, title] };
  }
  const model = models.get(asset.modelId) || null;
  const full = model ? `${model.manufacturer} ${model.name}` : null;
  const title = dots(asset.assetTag, full);
  return { title, names: [model?.name, full, title] };
}

function recordEntries(state) {
  const out = [];
  const add = (spec) => out.push(entry(spec));

  const multi = state.settings?.multiCompany === true;
  const selfOrgId = state.settings?.selfOrgId;
  const own = (list) => ownRecords(list, multi, selfOrgId);

  const directory = mapById(state.directory);
  const contacts = mapById(state.contacts);
  const orgs = mapById(state.organizations);
  const queues = mapById(state.queues);
  const projects = mapById(state.projects);
  const locations = mapById(state.locations);
  const models = mapById(state.assetModels);
  const automations = mapById(state.automations);
  const serviceCategories = mapById(state.serviceCategories);
  const person = (id) => directory.get(id) || contacts.get(id) || null;

  /* Tickets are never filtered by company: a customer is a requester, and their
   * ticket belongs on the desk (src/lib/tenancy.js). */
  for (const tk of state.tickets || []) {
    const requester = person(tk.contactId) || person(tk.requesterId);
    const queue = queues.get(tk.queueId);
    add({ kind: 'ticket', label: 'Ticket', icon: Inbox, accent: 'ticket', rid: tk.id,
      title: tk.title, subtitle: dots(tk.key, requester?.name, queue?.name),
      names: [tk.title], keys: [tk.key],
      text: [requester?.name, queue?.name, orgs.get(tk.orgId)?.name],
      card: ['ticket', tk.id] });
  }
  for (const ts of state.tasks || []) {
    const project = projects.get(ts.projectId);
    add({ kind: 'task', label: ts.projectId ? 'Project task' : 'Task', icon: CheckSquare,
      accent: ts.projectId ? 'projectTask' : 'task', rid: ts.id,
      title: ts.title, subtitle: dots(project ? project.name : 'Personal task', human(ts.status)),
      names: [ts.title],
      card: ['task', ts.id] });
  }
  for (const ap of state.approvals || []) {
    add({ kind: 'approval', label: 'Approval', icon: Stamp, accent: 'approval', rid: ap.id,
      title: ap.subject || ap.id, subtitle: dots(human(ap.state), ap.policyName),
      names: [ap.subject], text: [ap.policyName],
      card: ['approval', ap.id] });
  }
  for (const ch of state.changes || []) {
    add({ kind: 'change', label: 'Change', icon: GitBranch, accent: 'change', rid: ch.id,
      title: ch.title, subtitle: dots(ch.key, human(ch.changeType), human(ch.status)),
      names: [ch.title], keys: [ch.key],
      card: ['change', ch.id] });
  }
  for (const pb of state.problems || []) {
    add({ kind: 'problem', label: 'Problem', icon: AlertOctagon, accent: 'problem', rid: pb.id,
      title: pb.title, subtitle: dots(pb.key, human(pb.status)),
      names: [pb.title], keys: [pb.key],
      card: ['problem', pb.id] });
  }
  for (const p of state.projects || []) {
    add({ kind: 'project', label: 'Project', icon: Briefcase, accent: 'project', rid: p.id,
      title: p.name, subtitle: dots(p.key, p.description),
      names: [p.name], keys: [p.key], text: [p.description],
      card: ['project', p.id] });
  }

  /* The catalog tree. An ITEM is a record and opens its card. A category or a
   * sub-category is a place in the tree, so it navigates there. Every node
   * shows its path: 41 of them are called "Not listed". */
  walkCatalog(state.catalog, [], (node, trail) => {
    if (node.type === 'item') {
      add({ kind: 'catalogitem', label: 'Catalog item', icon: Circle, accent: 'item', rid: node.id,
        title: node.name, subtitle: trailOf(trail),
        names: [node.name], text: [node.description],
        card: ['catalogitem', node.id] });
      return;
    }
    const sub = node.type === 'subcategory';
    add({ kind: sub ? 'subcategory' : 'category', label: sub ? 'Sub-category' : 'Category',
      icon: sub ? Layers : Folder, accent: sub ? 'subcategory' : 'product', rid: node.id,
      title: node.name, subtitle: trailOf(['Products & Services', ...trail]),
      names: [node.name], text: [node.description],
      to: ['catalog', 'products', node.id] });
  });

  /* The service catalog is a SECOND catalog — orderable things, not help
   * topics — so its items are their own kind with their own card. */
  for (const si of state.serviceItems || []) {
    add({ kind: 'serviceitem', label: 'Service', icon: ShoppingBag, accent: 'product', rid: si.id,
      title: si.name, subtitle: dots(serviceCategories.get(si.categoryId)?.name, si.shortDescription),
      names: [si.name], text: [si.shortDescription],
      card: ['serviceitem', si.id] });
  }

  for (const kb of state.knowledge || []) {
    const guide = kb.format === 'guide';
    add({ kind: 'knowledge', label: guide ? 'Guide' : 'Article', icon: guide ? LayoutGrid : BookOpen,
      accent: guide ? 'guide' : 'article', rid: kb.id,
      title: kb.title, subtitle: dots(kb.status && kb.status !== 'published' ? human(kb.status) : null, kb.summary),
      names: [kb.title], text: [kb.summary, ...(kb.tags || [])],
      card: ['knowledge', kb.id] });
  }
  /* Request forms — the form atom a catalog item carries. Not indexed at all
   * before; the five portals below were the only "forms" search knew. */
  for (const f of state.subforms || []) {
    add({ kind: 'form', label: 'Request form', icon: FileQuestion, accent: 'subform', rid: f.id,
      title: f.name, subtitle: f.description,
      names: [f.name], text: [f.description],
      card: ['form', f.id] });
  }
  for (const f of state.forms || []) {
    add({ kind: 'portalform', label: 'Portal', icon: Globe, accent: 'form', rid: f.id,
      title: f.name, subtitle: dots(f.published === false ? 'Unpublished' : null, f.description),
      names: [f.name], text: [f.description, f.headline, f.slug],
      card: ['portalform', f.id] });
  }
  for (const c of state.courses || []) {
    add({ kind: 'course', label: 'Course', icon: BookMarked, accent: 'course', rid: c.id,
      title: c.title, subtitle: dots(c.status && c.status !== 'published' ? human(c.status) : null, c.summary),
      names: [c.title], text: [c.summary],
      card: ['course', c.id] });
  }
  for (const c of state.curricula || []) {
    add({ kind: 'curriculum', label: 'Curriculum', icon: GraduationCap, accent: 'curriculum', rid: c.id,
      title: c.name || c.title, subtitle: c.summary,
      names: [c.name || c.title], text: [c.summary],
      card: ['curriculum', c.id] });
  }

  /* People. A person is a record (Phil, 2026-11-28): every member of staff and
   * every customer contact is found by name and by e-mail, and opens the person
   * card. One row per person — a learner is not a second row, the person card
   * is where their learning is reached. Before this only someone who happened
   * to be enrolled in a course could be found at all. */
  const listed = new Set();
  for (const p of [...(state.directory || []), ...(state.agents || []), ...(state.contacts || [])]) {
    if (!p || !p.id || listed.has(p.id)) continue;
    listed.add(p.id);
    const external = contacts.has(p.id);
    const belongsTo = external ? orgs.get(p.orgId)?.name : p.department;
    add({ kind: 'person', label: external ? 'External user' : 'Internal user', icon: User, accent: 'contact', rid: p.id,
      title: p.name, subtitle: dots(p.title, belongsTo),
      names: [p.name], keys: [p.email], text: [p.title, belongsTo],
      card: ['person', p.id] });
  }

  /* The estate. In single-company mode a client's own units and contracts are
   * not shown anywhere, so they are not found here either. */
  for (const a of own(state.assets)) {
    const software = a.kind === 'software';
    const { title, names } = assetNames(a, models);
    const holder = software ? null : (person(a.assignedToId)?.name || locations.get(a.locationId)?.name);
    add({ kind: 'asset', label: software ? 'Software' : 'Hardware', icon: software ? Key : Monitor,
      accent: software ? 'software' : 'hardware', rid: a.id,
      title: title || a.id,
      subtitle: software
        ? dots(human(a.status), a.seatsOwned ? `${a.seatsOwned} seats` : null)
        : dots(human(a.status), holder, a.serial),
      names, keys: [a.assetTag, a.serial], text: [a.vendor, holder],
      card: ['asset', a.id] });
  }
  /* The kinds of hardware (W17.10.12). A model is a catalog of what is bought, not a possession, so it is not company-scoped. */
  for (const m of state.assetModels || []) {
    add({ kind: 'assetmodel', label: 'Asset model', icon: Tag, accent: 'hardware', rid: m.id,
      title: [m.manufacturer, m.name].filter(Boolean).join(' ') || m.id, subtitle: dots(human(m.category)),
      names: [m.name, [m.manufacturer, m.name].filter(Boolean).join(' ')], text: [m.manufacturer],
      card: ['assetmodel', m.id] });
  }
  for (const l of state.locations || []) {
    add({ kind: 'location', label: 'Location', icon: MapPin, accent: 'location', rid: l.id,
      title: l.name, subtitle: dots(human(l.type), l.address),
      names: [l.name], text: [l.address],
      card: ['location', l.id] });
  }
  for (const c of own(state.contracts)) {
    add({ kind: 'contract', label: 'Contract', icon: FileSignature, accent: 'contract', rid: c.id,
      title: c.name || c.id, subtitle: dots(c.vendor, human(c.type), human(c.status)),
      names: [c.name], text: [c.vendor],
      card: ['contract', c.id] });
  }

  /* Business rules — four kinds of record, none of which could be found. */
  for (const q of state.queues || []) {
    add({ kind: 'queue', label: 'Queue', icon: Inbox, accent: 'queue', rid: q.id,
      title: q.name, subtitle: q.description,
      names: [q.name], keys: [q.inbox], text: [q.description],
      card: ['queue', q.id] });
  }
  for (const r of state.rules || []) {
    add({ kind: 'rule', label: 'Business rule', icon: Filter, accent: 'rule', rid: r.id,
      title: r.name, subtitle: dots(r.enabled === false ? 'Off' : null, r.description),
      names: [r.name], text: [r.description],
      card: ['rule', r.id] });
  }
  for (const p of state.approvalPolicies || []) {
    add({ kind: 'policy', label: 'Approval policy', icon: Stamp, accent: 'approval', rid: p.id,
      title: p.name, subtitle: dots(p.enabled === false ? 'Off' : null, p.description),
      names: [p.name], text: [p.description],
      card: ['policy', p.id] });
  }
  for (const s of state.slaPolicies || []) {
    add({ kind: 'sla', label: 'SLA', icon: Timer, accent: 'rule', rid: s.id,
      title: s.name, subtitle: s.description,
      names: [s.name], text: [s.description],
      card: ['sla', s.id] });
  }

  /* A workflow is edited on a canvas, and the canvas is a page (a granted
   * exception) — so a workflow is a place. Its runs are records. */
  for (const au of state.automations || []) {
    add({ kind: 'workflow', label: 'Workflow', icon: Workflow, accent: 'automation', rid: au.id,
      title: au.name, subtitle: dots(au.active === false ? 'Off' : null, au.description),
      names: [au.name], text: [au.description, ...(au.tags || [])],
      to: ['automations', 'flow', au.id] });
  }
  for (const run of state.automationRuns || []) {
    add({ kind: 'run', label: 'Automation run', icon: History, accent: 'automation', rid: run.id,
      title: dots(run.id, automations.get(run.automationId)?.name),
      subtitle: dots(statusMeta(runStatusOf(run)).label, run.trigger),
      card: ['run', run.id] });
  }

  /* The multi-company layer. Off in the evaluation build: no company and no
   * proposal is found, exactly as neither has a sidebar item. */
  if (multi) {
    for (const o of state.organizations || []) {
      add({ kind: 'company', label: 'Company', icon: Building2, hue: 'emerald', rid: o.id,
        title: o.name, subtitle: dots(o.parentId ? 'Client' : 'Operator', o.plan, o.domain),
        names: [o.name], keys: [o.domain],
        card: ['company', o.id] });
    }
    for (const p of state.proposals || []) {
      add({ kind: 'proposal', label: 'Proposal', icon: Receipt, hue: 'green', rid: p.id,
        title: p.title || p.key, subtitle: dots(p.key, human(p.status), orgs.get(p.orgId)?.name),
        names: [p.title], keys: [p.key], text: [orgs.get(p.orgId)?.name],
        card: ['proposal', p.id] });
    }
  }

  /* Custom fields (W17.12): each definition opens its card. Found by its name and its key. */
  const FIELD_TYPE = { text: 'Text', longtext: 'Long text', number: 'Number', date: 'Date', choice: 'Single choice',
    multichoice: 'Multiple choice', yesno: 'Yes / no', person: 'Person' };
  for (const fd of state.fieldDefs || []) {
    add({ kind: 'field', label: 'Custom field', icon: SlidersHorizontal, hue: 'slate', rid: fd.id,
      title: fd.name, subtitle: dots(FIELD_TYPE[fd.type], fd.archived && 'Archived'),
      names: [fd.name], keys: [fd.key], text: [fd.help],
      card: ['field', fd.id] });
  }

  return out;
}

/* The store replaces its root object on every change, so one index per root is
 * exact — and typing does not rebuild it on each key. */
let cached = { state: null, entries: [] };

/** Every record search can open, plus the catalog's categories and the workflows. */
export function searchIndex(state) {
  if (cached.state !== state) cached = { state, entries: recordEntries(state || {}) };
  return cached.entries;
}

/* ------------------------------------------------------------------ *
 * Ranking
 * ------------------------------------------------------------------ */

function rank(e, q, qWords) {
  if (e._rid === q) return { tier: TIER.exact, at: 0 };
  let tier = Infinity;
  let at = 0;
  for (const s of e._match) {
    if (s === q) return { tier: TIER.exact, at: 0 };
    if (s.startsWith(q)) { tier = TIER.starts; at = 0; continue; }
    if (tier <= TIER.contains) continue;
    const i = s.indexOf(q);
    if (i !== -1) { tier = TIER.contains; at = i; }
  }
  if (tier !== Infinity) return { tier, at };
  if (qWords.length > 1 && e._words.some(w => qWords.every(x => w.includes(' ' + x)))) return { tier: TIER.words, at: 0 };
  if (e._text.some(s => s.includes(q))) return { tier: TIER.mention, at: 0 };
  return null;
}

/**
 * Everything that matches, best first.
 * @param {object} state  the store's root
 * @param {string} raw    what was typed
 * @param {{ places?: object[] }} [options]  "Go to" entries from `placeEntries()`
 */
export function searchAll(state, raw, { places = [] } = {}) {
  const q = fold(raw);
  if (!q) return [];
  const qWords = wordsOf(q).trim().split(' ').filter(Boolean);
  const out = [];
  for (const e of [...places, ...searchIndex(state)]) {
    const hit = rank(e, q, qWords);
    if (hit) out.push({ ...e, tier: hit.tier, _at: hit.at, _own: (e._match[0] || '').includes(q) ? 0 : 1 });
  }
  /* Within a tier and a kind: a hit on the title itself before a hit on a key
   * or a former name, then the earliest hit, then the shortest title. */
  return out.sort((a, b) =>
    a.tier - b.tier
    || (ORDER[a.kind] ?? 99) - (ORDER[b.kind] ?? 99)
    || a._own - b._own
    || a._at - b._at
    || a.title.length - b.title.length
    || a.title.localeCompare(b.title)
    || a.id.localeCompare(b.id));
}
