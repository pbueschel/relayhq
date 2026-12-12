/**
 * The delete table (W17.10.12.0) — what a delete leaves behind.
 *
 * Run by test/engines.js (so CI runs it), or alone: bun test/deletes.js
 *
 * For every kind of record the app can delete, from a freshly seeded store:
 * delete the record of that kind that the seed references most, through the
 * SAME function the card's delete calls (src/lib/deleteRecord.js), then assert
 *   (a) no collection still holds the id — in a value, a list or a map key —
 *       outside the logs listed in HISTORY below, and
 *   (b) every reader still works: every module page and the card of every
 *       record the delete touched render without throwing, and the engines
 *       that read those collections (renewal day, search, rules) run.
 *
 * The id scan is deliberately dumb: any string equal to the id, anywhere. Ids
 * carry a prefix (`kb-`, `queue-`, `ast-`), so a hit is a reference.
 *
 * `deleteTable(plan)` takes the planner so the same table can be run against
 * an older delete path for comparison.
 */

const SRC = new URL('../src/', import.meta.url).pathname;

/* What is allowed to keep naming a deleted record: logs, which say what happened.
 * Declared here, not imported from the helper, so the helper cannot widen it unseen. */
const HISTORY_COLLECTIONS = new Set(['activity', 'automationRuns', 'syncRuns', 'identityChanges', 'lessonRecords']);
const HISTORY_FIELDS = new Set(['history', 'revisions', 'audit', 'endedRecord']);

/* Each kind with a delete, and how to pick its record. `pick` narrows the candidates. */
export const TABLE = [
  { kind: 'knowledge',       collection: 'knowledge' },
  { kind: 'form',            collection: 'subforms' },
  { kind: 'portalform',      collection: 'forms' },
  { kind: 'queue',           collection: 'queues', pick: q => !q.isDefault,
    /* Routed work falls back to the default queue; it is never left unrouted. */
    check: (seed, next, rec) => {
      const dflt = next.queues.find(q => q.isDefault)?.id;
      const was = seed.tickets.filter(t => t.queueId === rec.id).map(t => t.id);
      return was.filter(id => next.tickets.find(t => t.id === id)?.queueId !== dflt).map(id => `${id} not moved to ${dflt}`);
    } },
  { kind: 'queue',           collection: 'queues', pick: q => q.isDefault, label: 'queue (default)', refuse: true },
  { kind: 'policy',          collection: 'approvalPolicies' },
  { kind: 'sla',             collection: 'slaPolicies' },
  { kind: 'catalogitem',     tree: 'catalog', pick: n => n.type === 'product' },
  { kind: 'serviceitem',     collection: 'serviceItems' },
  { kind: 'servicecategory', collection: 'serviceCategories' },
  { kind: 'course',          collection: 'courses',
    check: (seed, next, rec) => next.enrollments.some(e => e.courseId === rec.id) ? ['its enrollments stayed'] : [] },
  { kind: 'curriculum',      collection: 'curricula' },
  { kind: 'workflow',        collection: 'automations',
    check: (seed, next, rec) => next.automationRuns.some(r => r.automationId === rec.id) ? ['its runs stayed'] : [] },
  { kind: 'project',         collection: 'projects',
    check: (seed, next, rec) => next.tasks.some(t => t.projectId === rec.id) ? ['its tasks stayed'] : [] },
  { kind: 'task',            collection: 'tasks' },
  { kind: 'change',          collection: 'changes' },
  { kind: 'problem',         collection: 'problems' },
  { kind: 'asset',           collection: 'assets', pick: a => a.kind === 'hardware', label: 'asset (unit)' },
  { kind: 'asset',           collection: 'assets', pick: a => a.kind === 'software', label: 'asset (license)',
    check: (seed, next, rec) => next.contracts.some(c => (c.licenseIds || []).includes(rec.id)) ? ['an agreement still covers it'] : [] },
  { kind: 'contract',        collection: 'contracts',
    /* Give it an open renewal task, as deciding a renewal does; the delete must close it. */
    prepare: (seed, rec) => ({ ...seed,
      tasks: [...seed.tasks, { id: 'tsk-test-renewal', projectId: null, parentId: null, title: `Renew ${rec.name}`, status: 'todo', completedAt: null,
        links: [{ type: 'contract', id: rec.id }], dependencies: [], checklists: [], fields: {}, tags: ['renewal'], watcherIds: [] }],
      contracts: seed.contracts.map(c => c.id === rec.id ? { ...c, renewal: { decision: 'renew', taskId: 'tsk-test-renewal' } } : c) }),
    check: (seed, next, rec) => {
      const out = [];
      const task = next.tasks.find(t => t.id === 'tsk-test-renewal');
      if (!task || !task.completedAt) out.push('its open renewal task was not closed');
      if (next.assets.some(a => a.contractId === rec.id)) out.push('a unit is still covered');
      return out;
    } },
  { kind: 'location',        collection: 'locations',
    check: (seed, next, rec) => {
      const out = [];
      const units = seed.assets.filter(a => a.locationId === rec.id).map(a => a.id);
      if (units.some(id => next.assets.find(a => a.id === id)?.locationId != null)) out.push('a unit kept the location');
      if (units.some(id => !next.assets.some(a => a.id === id))) out.push('a unit went with it');
      if (next.locations.some(l => l.parentId === rec.id)) out.push('a child location kept it as parent');
      return out;
    } },
  { kind: 'location',        collection: 'locations', pick: l => l.parentId == null, label: 'location (region)',
    check: (seed, next, rec) => {
      const kids = seed.locations.filter(l => l.parentId === rec.id).map(l => l.id);
      return kids.filter(id => { const l = next.locations.find(x => x.id === id); return !l || l.parentId != null; }).map(id => `${id} not left without a parent`);
    } },
  { kind: 'assetmodel',      collection: 'assetModels', pick: (m, s) => (s.assets || []).some(a => a.modelId === m.id), label: 'assetmodel (in use)', refuse: true },
  { kind: 'assetmodel',      collection: 'assetModels', pick: (m, s) => !(s.assets || []).some(a => a.modelId === m.id), label: 'assetmodel (unused)' },
  /* W17.10.12.2: a time entry belongs to nothing else; only it goes, and its ticket's other entries stay. */
  { kind: 'timeentry',       collection: 'timeEntries',
    check: (seed, next, rec) => {
      const out = [];
      const others = seed.timeEntries.filter(e => e.id !== rec.id).map(e => e.id);
      if (others.some(id => !next.timeEntries.some(e => e.id === id))) out.push('another entry went with it');
      if (!next.tickets.some(t => t.id === rec.ticketId)) out.push('its ticket went with it');
      return out;
    } },
  /* W17.10.12.3 — lists of choices. Their ids are plain words ("hardware" is a label and a
   * kind of asset), so the dumb whole-store scan would report false hits: each row names
   * the record itself and scans only the fields that carry the word (`listRefs`). */
  { kind: 'ticketlabel', label: 'ticketlabel', record: s => wordRecord(s, 'ticketlabel', 'webhooks'), refs: listRefs('ticketlabel'),
    check: (seed, next, rec) => {
      const was = seed.tickets.filter(t => (t.labels || []).includes(rec.id)).map(t => t.id);
      return was.filter(id => !next.tickets.some(t => t.id === id)).map(id => `${id} went with the label`);
    } },
  { kind: 'ticketlabel', label: 'ticketlabel (a rule tests it)', record: s => wordRecord(s, 'ticketlabel', 'vip'), refs: listRefs('ticketlabel'), refuse: true },
  { kind: 'tasktag', label: 'tasktag', record: s => wordRecord(s, 'tasktag', 'security'), refs: listRefs('tasktag') },
  /* A department entered here: added on Configuration and given to someone nobody syncs. */
  { kind: 'department', label: 'department (entered here)', refs: listRefs('department'),
    prepare: (seed) => {
      const manual = seed.directory.find(p => !p.idpId);
      const set = (p) => (p.id === manual.id ? { ...p, department: 'Legal' } : p);
      return { ...seed, directory: seed.directory.map(set), agents: seed.agents.map(set),
        currentUser: seed.currentUser?.id === manual.id ? set(seed.currentUser) : seed.currentUser,
        settings: { ...seed.settings, lists: { department: ['Legal'] } } };
    },
    record: s => wordRecord(s, 'department', 'Legal'),
    check: (seed, next) => ((next.settings?.lists?.department || []).includes('Legal') ? ['the added list kept it'] : []) },
  { kind: 'department', label: 'department (the directory supplies it)', record: s => wordRecord(s, 'department', 'Support'), refs: listRefs('department'), refuse: true },
  { kind: 'jobfunction', label: 'jobfunction', record: s => s.jobFunctions.find(j => j.id === 'marketing'), collection: 'jobFunctions', refs: listRefs('jobfunction') },
  { kind: 'jobfunction', label: 'jobfunction (courses built for it)', record: s => s.jobFunctions.find(j => j.id === 'support-agent'), collection: 'jobFunctions', refs: listRefs('jobfunction'), refuse: true },
];

/* W17.10.12.3: an identity provider. Its people stay, entered here, with the same roles;
 * the sync log keeps its lines (a log, so it may keep naming the provider). */
TABLE.push({ kind: 'idp', collection: 'identityProviders',
  check: (seed, next, rec) => {
    const out = [];
    const synced = seed.directory.filter(p => p.idpId === rec.id);
    if (!synced.length) out.push('the seed has nobody synced from it');
    for (const p of synced) {
      const now = next.directory.find(x => x.id === p.id);
      if (!now) { out.push(`${p.id} went with it`); continue; }
      if (now.source !== 'manual') out.push(`${p.id} is not entered here (source ${now.source})`);
      if (now.role !== p.role) out.push(`${p.id} changed role`);
    }
    if ((next.syncRuns || []).length !== (seed.syncRuns || []).length) out.push('the sync log lost lines');
    if (next.currentUser?.idpId === rec.id) out.push('the signed-in copy still names it');
    return out;
  } });

/* W17.10.12.3: a company. One with something that belongs to it is refused; one with
 * nothing (as "Add a company" makes it, plus a catalog copy of its own) goes, copy and all. */
TABLE.push(
  { kind: 'company', collection: 'organizations', label: 'company (in use)', pick: (o, s) => o.id !== s.settings.selfOrgId, refuse: true },
  { kind: 'company', collection: 'organizations', label: 'company (the operator)', pick: (o, s) => o.id === s.settings.selfOrgId, refuse: true },
  { kind: 'company', collection: 'organizations', label: 'company (nothing belongs to it)',
    record: s => s.organizations.find(o => o.id === 'org-bare'),
    prepare: (seed) => ({ ...seed,
      organizations: [...seed.organizations, { id: 'org-bare', name: 'Bare Co', abbr: 'BC', parentId: seed.settings.selfOrgId, plan: 'Starter', seats: 5, csm: null, domain: 'bare.example', grants: null }],
      childNodes: [...(seed.childNodes || []), { id: 'cn-bare', orgId: 'org-bare', kind: 'catalog', nodeId: null, parentNodeId: null }] }),
    check: (seed, next) => ((next.childNodes || []).some(r => r.orgId === 'org-bare') ? ['its catalog copy stayed'] : []) },
);

/* W17.10.16: a company whose only contact moved to another company deletes; one
 * with no contacts left but an enrollment that still names it is refused (the
 * hole the audit found: enrollments were not counted). */
const { moveContactIn } = await import('../src/lib/identity.js');
const bareOrg = (seed, id, name) => ({ id, name, abbr: 'XX', parentId: seed.settings.selfOrgId, plan: 'Starter', seats: 5, csm: null, domain: `${id}.example`, grants: null });
TABLE.push(
  { kind: 'company', collection: 'organizations', label: 'company (its one contact moved away)',
    record: s => s.organizations.find(o => o.id === 'org-moved'),
    prepare: (seed) => {
      const to = seed.organizations.find(o => o.id !== seed.settings.selfOrgId);
      const s = { ...seed,
        organizations: [...seed.organizations, bareOrg(seed, 'org-moved', 'Moved Co')],
        contacts: [...seed.contacts, { id: 'con-moved', name: 'Pat Mover', email: 'pat@moved.example', orgId: 'org-moved', title: 'Buyer' }] };
      return moveContactIn(s, 'con-moved', to.id, { now: '2026-08-16T10:00:00', byId: 'usr-admin', actId: 'act-moved' });
    },
    check: (seed, next) => {
      const c = next.contacts.find(x => x.id === 'con-moved');
      return !c ? ['the moved contact went with the company'] : (c.orgId === 'org-moved' ? ['the contact never moved'] : []);
    } },
  { kind: 'company', collection: 'organizations', label: 'company (no contacts, an enrollment)', refuse: true,
    record: s => s.organizations.find(o => o.id === 'org-enrolled'),
    prepare: (seed) => ({ ...seed,
      organizations: [...seed.organizations, bareOrg(seed, 'org-enrolled', 'Enrolled Co')],
      enrollments: [...seed.enrollments, { ...seed.enrollments[0], id: 'enr-enrolled', orgId: 'org-enrolled' }] }) },
);

/* W17.10.12.3: a proposal — a draft goes (its comments with it); a sent one is refused. */
TABLE.push(
  { kind: 'proposal', collection: 'proposals', label: 'proposal (draft)', pick: p => p.status === 'draft' },
  { kind: 'proposal', collection: 'proposals', label: 'proposal (sent)', pick: p => p.status !== 'draft', refuse: true },
);

/* A word on the managed list, as the delete helper names it. */
function wordRecord(state, kind, word) {
  return { id: word, name: word, kind };
}

/** For a list of choices: every carrying field (and the added list, and the signed-in copy) that still holds the id. */
function listRefs(kind) {
  return (state, ids) => {
    const hits = [];
    const lists = {
      ticketlabel: [['tickets', 'labels']], tasktag: [['tasks', 'tags']],
      department: [['directory', 'department'], ['agents', 'department'], ['contacts', 'department']],
      jobfunction: [['directory', 'jobFunction'], ['agents', 'jobFunction'], ['contacts', 'jobFunction'], ['courses', 'jobFunction'], ['curricula', 'jobFunction']],
    }[kind];
    for (const [coll, field] of lists) {
      for (const r of state[coll] || []) {
        const v = r[field];
        if ((Array.isArray(v) ? v : [v]).some(x => ids.has(x))) hits.push(`${coll}.${r.id}.${field}`);
      }
    }
    const cu = state.currentUser;
    if (cu && lists.some(([, f]) => ids.has(cu[f]))) hits.push('currentUser');
    for (const w of state.settings?.lists?.[kind] || []) if (ids.has(w)) hits.push(`settings.lists.${kind}`);
    if (kind === 'jobfunction' && (state.jobFunctions || []).some(j => ids.has(j.id))) hits.push('jobFunctions (the record)');
    return hits;
  };
}

function treeIds(nodes, out = []) {
  for (const n of nodes || []) { out.push(n); treeIds(n.children, out); }
  return out;
}

/** Every place a set of ids is named, outside the logs. */
export function referencesTo(state, ids) {
  const hits = [];
  const walk = (v, path) => {
    if (typeof v === 'string') { if (ids.has(v)) hits.push(`${path} = ${v}`); return; }
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${path}[${i}]`)); return; }
    if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) {
        if (HISTORY_FIELDS.has(k)) continue;
        if (ids.has(k)) hits.push(`${path}.{${k}}`);
        walk(v[k], `${path}.${k}`);
      }
    }
  };
  for (const key of Object.keys(state)) {
    if (HISTORY_COLLECTIONS.has(key) || key === 'settings') continue;
    walk(state[key], key);
  }
  return hits;
}

/** The top-level records that name any of the ids — { collection, id }. */
export function referrers(state, ids) {
  const out = [];
  for (const key of Object.keys(state)) {
    if (HISTORY_COLLECTIONS.has(key) || !Array.isArray(state[key])) continue;
    state[key].forEach((rec, i) => {
      const one = { [key]: [rec] };
      if (referencesTo(one, ids).length) out.push({ collection: key, id: key === 'catalog' ? null : rec?.id });
    });
  }
  return out;
}

function candidates(state, row) {
  const all = row.tree ? treeIds(state[row.tree]) : (state[row.collection] || []);
  return all.filter(r => !row.pick || row.pick(r, state));
}

/** The candidate the seed references most — the delete with the most to clean. */
export function pickRecord(state, row) {
  let best = null;
  let bestN = -1;
  for (const r of candidates(state, row)) {
    const ids = new Set([r.id]);
    if (row.tree) for (const n of treeIds(r.children)) ids.add(n.id);
    const n = referencesTo(state, ids).length;
    if (n > bestN) { best = r; bestN = n; }
  }
  return { record: best, refs: bestN };
}

/** The ids a delete of this record must leave nowhere: it, its key, and a tree node's descendants. */
function goneIds(row, record) {
  const ids = new Set([record.id]);
  if (record.key) ids.add(record.key);
  if (row.tree) for (const n of treeIds(record.children)) ids.add(n.id);
  return ids;
}

/* ------------------------------------------------------------------ *
 * (b) the readers — server-render the app's pages and cards over a state
 * ------------------------------------------------------------------ */

let renderer = null;
async function loadRenderer() {
  if (renderer) return renderer;
  /* The views expect a browser. Enough of one for a render pass; no effect runs on the server. */
  const noop = () => {};
  globalThis.window ??= { location: { hash: '' }, addEventListener: noop, removeEventListener: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }) };
  globalThis.document ??= { body: { style: {} }, documentElement: { classList: { toggle: noop, add: noop, remove: noop }, style: {} },
    addEventListener: noop, removeEventListener: noop };
  globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
  /* A portal needs a DOM; on the server the card renders in place. */
  require('react-dom').createPortal = (children) => children;

  const React = (await import('react')).default;
  const { renderToString } = await import('react-dom/server');
  const { ThemeProvider } = await import(SRC + 'ds/ThemeContext.jsx');
  const store = await import(SRC + 'store/store.js');
  const { CARD_KINDS } = await import(SRC + 'cards/registry.js');
  const { applyRenewalDay } = await import(SRC + 'lib/renewals.js');
  const { searchIndex, searchAll } = await import(SRC + 'lib/search.js');
  const { runRules } = await import(SRC + 'lib/rules.js');

  const PAGES = ['Workspace', 'Projects', 'Changes', 'Problems', 'Catalog', 'Library',
    'Users', 'Configuration', 'BusinessRules', 'Automations', 'Assets', 'Portal',
    /* W17.10.12.3: the multi-company pages, where a company and a proposal are deleted. */
    'Companies', 'Proposals'];
  const SECTION = { ServiceCatalog: 'servicecatalog', BusinessRules: 'rules' };
  const pages = [];
  for (const name of PAGES) {
    const mod = await import(SRC + `views/${name}.jsx`);
    pages.push({ name, View: mod.default, mod });
  }
  /* Approvals and Service Catalog are forwarders now (to workspace/approvals and catalog/services). Library's menus each render a different list; the Assets tabs likewise. */
  const SUBS = { Library: ['knowledge', 'forms', 'courses', 'curricula', 'learners'], Assets: ['hardware', 'software', 'locations', 'contracts', 'compliance', 'models'],
    Workspace: [null, 'tickets', 'approvals'], Catalog: ['products', 'services'], Projects: [null], Changes: [null], Problems: [null],
    /* W17.10.12.3: Identity sync too, where a removed provider's people and log are read. */
    Users: ['internal', 'external', 'sync'] };

  const collectionKind = {};
  for (const [kind, def] of Object.entries(CARD_KINDS)) if (def.collection && !collectionKind[def.collection]) collectionKind[def.collection] = kind;
  collectionKind.directory = collectionKind.agents = collectionKind.contacts = 'person';

  const html = (el, what) => {
    const out = renderToString(React.createElement(ThemeProvider, null, el));
    /* A render that comes back empty proves nothing; count it as a failure. */
    if (out.length < 200) throw new Error(`rendered ${out.length} characters`);
    if (process.env.DELETES_DEBUG) console.log('render', what, out.length);
    return out;
  };

  /* Lazy pages resolve on their first render; warm them so every pass renders the real list. */
  for (const p of pages) for (const sub of SUBS[p.name] || [null]) {
    try { renderToString(React.createElement(ThemeProvider, null, React.createElement(p.View, { route: { section: SECTION[p.name] || p.name.toLowerCase(), sub, id: null, segments: [], params: {}, href: '' } }))); } catch { /* the table reports it */ }
  }
  await new Promise(r => setTimeout(r, 50));

  renderer = {
    /** Render everything that reads `state`; returns the failures as strings. */
    async check(state, changed) {
      const fails = [];
      const tryIt = (what, fn) => { try { fn(); } catch (e) { fails.push(`${what}: ${String(e?.message || e).split('\n')[0]}`); } };
      tryIt('renewal day', () => applyRenewalDay(state, { now: store.NOW }));
      tryIt('search', () => { searchIndex(state); searchAll(state, 'a'); });
      tryIt('rules', () => { for (const tk of state.tickets || []) runRules(state.rules || [], { ticket: tk }, 'ticket.created'); });
      store.initStore(state);
      for (const p of pages) {
        for (const sub of SUBS[p.name] || [null]) {
          const section = SECTION[p.name] || p.name.toLowerCase();
          tryIt(`page ${section}/${sub || ''}`, () => html(React.createElement(p.View, { route: { section, sub, id: null, segments: [section, sub].filter(Boolean), params: {}, href: '' } }), `${section}/${sub || ''}`));
        }
      }
      const seen = new Set();
      for (const { collection, id } of changed) {
        const kind = collection === 'catalog' ? 'catalogitem' : collectionKind[collection];
        if (!kind || id == null || seen.has(`${kind}:${id}`)) continue;
        seen.add(`${kind}:${id}`);
        const Card = await (async () => { try { const { loadCard } = await import(SRC + 'cards/registry.js'); return await loadCard(kind); } catch { return null; } })();
        if (!Card) continue;
        tryIt(`card ${kind}:${id}`, () => html(React.createElement(Card, { id, onClose: () => {} }), `${kind}:${id}`));
      }
      return fails;
    },
  };
  return renderer;
}

/* ------------------------------------------------------------------ *
 * The table
 * ------------------------------------------------------------------ */

/**
 * @param {(state, kind, id) => { state, summary? }} plan — the delete path under test
 * @returns {{ rows: {label, id, refs, left: string[], readers: string[], refused}[] }}
 */
export async function deleteTable(plan, { render = true } = {}) {
  const { buildSeed } = await import(SRC + 'store/seed/index.js');
  const { applyRenewalDay } = await import(SRC + 'lib/renewals.js');
  const { NOW } = await import(SRC + 'store/store.js');
  const rows = [];
  const r = render ? await loadRenderer() : null;
  for (const row of TABLE) {
    const base = applyRenewalDay(buildSeed(), { now: NOW });
    const label = row.label || row.kind;
    let seed;
    let record;
    let refs;
    if (row.record) {
      /* A row that names its record (the lists of choices): prepared first, then picked. */
      seed = row.prepare ? row.prepare(base) : base;
      record = row.record(seed) || null;
      refs = record ? (row.refs || referencesTo)(seed, new Set([record.id])).length : 0;
    } else {
      const got = pickRecord(base, row);
      refs = got.refs;
      seed = got.record && row.prepare ? row.prepare(base, got.record) : base;
      record = got.record && (row.tree ? got.record : (seed[row.collection] || []).find(x => x.id === got.record.id));
    }
    if (!record) { rows.push({ label, id: null, refs: 0, left: ['no record of this kind in the seed'], readers: [], refused: null }); continue; }
    const out = plan(seed, row.kind, record.id);
    const next = out.state;
    const refused = out.summary?.refused || null;
    const scan = row.refs || referencesTo;
    const left = refused ? [] : scan(next, goneIds(row, record));
    const stillThere = row.tree
      ? treeIds(next[row.tree]).some(n => n.id === record.id)
      : row.collection ? (next[row.collection] || []).some(x => x.id === record.id) : false;
    if (!refused && stillThere) left.unshift('the record itself was not removed');
    if (row.refuse && !refused) left.unshift('this delete must be refused and was not');
    if (!row.refuse && refused) left.unshift(`refused: ${refused}`);
    if (refused && next !== seed) left.unshift('a refused delete changed the store');
    if (!refused && row.check) left.push(...row.check(seed, next, record));
    /* The cards to render: every record that named it in the seed, and whatever the delete says it touched. */
    const changed = [...referrers(seed, goneIds(row, record)), ...(out.summary?.changed || [])];
    const readers = r ? await r.check(next, changed) : [];
    rows.push({ label, id: record.id, refs, left, readers, refused });
  }
  return { rows };
}

/**
 * RECORDS AS THE "NEW …" CARDS WRITE THEM (W17.10.12) — the fewest fields a
 * draft can be created with: an agreement with no dates, a unit with no
 * location, a license with no vendor. Every Assets page and card, and every
 * draft card, must render over them. An agreement with no end date used to
 * throw in `addDays`.
 */
export async function bareRecordsRender() {
  await loadRenderer();
  const React = (await import('react')).default;
  const { renderToString } = await import('react-dom/server');
  const { ThemeProvider } = await import(SRC + 'ds/ThemeContext.jsx');
  const { buildSeed } = await import(SRC + 'store/seed/index.js');
  const store = await import(SRC + 'store/store.js');
  const A = await import(SRC + 'views/Assets.jsx');
  const s = buildSeed();
  const org = s.settings.selfOrgId;
  s.contracts = [...s.contracts, { id: 'ctr-bare', name: 'Bare', vendor: 'V', type: 'support', startDate: null, endDate: null, value: null,
    currency: 'USD', autoRenew: false, noticeDays: 0, ownerId: null, status: 'active', assetIds: [], licenseIds: [], notes: '', custom: {}, orgId: org }];
  s.assets = [...s.assets,
    { kind: 'hardware', id: 'ast-bare', assetTag: 'BARE-1', serial: null, modelId: 'mdl-lat7450', status: 'in_stock', assignmentType: null,
      assignedToId: null, locationId: null, managedById: null, supportQueueId: null, notes: '', catalogItemIds: [], contractId: null,
      dependsOnIds: null, purchaseDate: null, cost: null, vendor: null, warrantyExpires: null, poNumber: null, custom: {}, orgId: org,
      history: [{ id: 'hev-bare', at: '2026-08-16', action: 'received', byId: null, toType: null, toId: null, note: 'Received.' }] },
    { kind: 'software', id: 'lic-bare', product: 'Bare', vendor: null, version: null, status: 'deployed', licenseModel: 'per_seat',
      contractType: 'subscription', seatsOwned: 3, costPerSeat: null, renewalDate: null, managedById: null, supportQueueId: null,
      contractId: null, catalogItemIds: [], allocations: [], notes: '', custom: {}, orgId: org }];
  s.locations = [...s.locations, { id: 'loc-bare', name: 'Bare', type: 'office', parentId: null, address: null, timezone: null, siteLeadId: null, seats: null, notes: '' }];
  s.assetModels = [...s.assetModels, { id: 'mdl-bare', name: 'Bare', manufacturer: null, category: 'laptop', managedById: null, supportQueueId: null, eol: null, defaults: { warrantyMonths: null }, notes: '' }];
  store.initStore(s);
  const fails = [];
  const r = (el, what) => {
    try {
      const out = renderToString(React.createElement(ThemeProvider, null, el));
      if (out.length < 200) fails.push(`${what}: rendered ${out.length} characters`);
    } catch (e) { fails.push(`${what}: ${String(e?.message || e).split('\n')[0]}`); }
  };
  const close = () => {};
  for (const sub of ['hardware', 'models', 'software', 'locations', 'contracts', 'compliance']) {
    r(React.createElement(A.default, { route: { section: 'assets', sub, id: null, segments: [], params: {}, href: '' } }), `page assets/${sub}`);
  }
  for (const [Card, id] of [[A.ContractCard, 'ctr-bare'], [A.AssetCard, 'ast-bare'], [A.AssetCard, 'lic-bare'], [A.LocationCard, 'loc-bare'],
    [A.AssetModelCard, 'mdl-bare'], [A.AssetModelCard, 'mdl-mbp14'],
    [A.AssetCard, 'new-unit'], [A.AssetCard, 'new-license'], [A.LocationCard, 'new'], [A.ContractCard, 'new'], [A.AssetModelCard, 'new']]) {
    r(React.createElement(Card, { id, onClose: close }), `card ${id}`);
  }
  return fails;
}

/** One line per row, for a report file. */
export function tableText(rows) {
  return rows.map(x => `${x.left.length || x.readers.length ? 'FAIL' : 'ok  '}  ${x.label.padEnd(20)} ${String(x.id).padEnd(26)} refs ${String(x.refs).padStart(3)}  left ${String(x.left.length).padStart(3)}  readers ${x.readers.length}`
    + (x.refused ? `  refused: ${x.refused}` : '')
    + (x.left.length ? `\n        left: ${x.left.slice(0, 6).join(' | ')}${x.left.length > 6 ? ` | … ${x.left.length - 6} more` : ''}` : '')
    + (x.readers.length ? `\n        readers: ${x.readers.slice(0, 4).join(' | ')}` : '')).join('\n');
}

/* Run alone. */
if (import.meta.main) {
  const { planDelete } = await import(SRC + 'lib/deleteRecord.js');
  const { rows } = await deleteTable(planDelete);
  console.log(tableText(rows));
  const bad = rows.filter(x => x.left.length || x.readers.length);
  console.log(bad.length ? `\ndeletes: ${bad.length} of ${rows.length} kinds FAILED` : `\ndeletes: ${rows.length} kinds clean`);
  process.exit(bad.length ? 1 : 0);
}
