/**
 * Search gate.  Run: bun test/search.js
 *
 * The 2026-11-27 audit found that global search opened the right record for 201
 * of the 517 it indexed, with every other gate green — because nothing ever ran
 * the index against the store. This does. It holds every indexed record to:
 *
 *   1. a result is a CARD for a record and a ROUTE only for a place;
 *   2. the card names a kind in the registry and a record that exists;
 *   3. everything that has a card is in the index — nothing is left unfindable;
 *   4. a record is found by its own name and by its key, ahead of anything that
 *      merely mentions it;
 *   5. single-company mode finds no company, no proposal and no client-owned
 *      estate, and multi-company mode finds all of them.
 *
 * Pure functions over the seed: no browser. What a result does in Chrome is
 * replayed from test/nav/search.json (scripts/search-map.js writes that map and
 * checks the replay against it).
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildSeed } from '../src/store/seed/index.js';
import { searchAll, searchIndex, placeEntries, MODULE_MENUS, TIER } from '../src/lib/search.js';
import { CARD_KINDS, findRecord } from '../src/cards/registry.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

let pass = 0;
const failures = [];
const ok = (name, cond, extra) => {
  if (cond) { pass++; return; }
  failures.push(name + (extra !== undefined && extra !== '' ? `  → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''));
};

const single = buildSeed();
const multi = { ...buildSeed(), settings: { ...single.settings, multiCompany: true } };
ok('the seed ships in single-company mode', single.settings.multiCompany === false);

const selfOrgId = single.settings.selfOrgId;
const catalogItems = (state) => {
  const out = [];
  const walk = (nodes) => { for (const n of nodes || []) { if (n.type === 'item') out.push(n); walk(n.children); } };
  walk(state.catalog);
  return out;
};
const catalogBranches = (state) => {
  const out = [];
  const walk = (nodes) => { for (const n of nodes || []) { if (n.type !== 'item') out.push(n); walk(n.children); } };
  walk(state.catalog);
  return out;
};
/* Everybody: staff in the directory (and any agent missing from it) and every customer contact. */
const peopleOf = (state) => {
  const seen = new Set();
  return [...state.directory, ...state.agents, ...state.contacts].filter(p => !seen.has(p.id) && seen.add(p.id));
};

/** The records each kind of card can open in this mode — worked out from the store, not from the index. */
function expected(state) {
  const mc = state.settings.multiCompany === true;
  const own = (list) => (mc ? list : list.filter(r => !r.orgId || r.orgId === selfOrgId));
  const out = {};
  for (const [kind, def] of Object.entries(CARD_KINDS)) {
    if (kind === 'catalogitem') out[kind] = catalogItems(state);
    else if (kind === 'person') out[kind] = peopleOf(state);
    /* A learner is a person. Search lists the person, once — never a second row for their learning. */
    else if (kind === 'learner') out[kind] = [];
    else if (kind === 'company' || kind === 'proposal') out[kind] = mc ? state[def.collection] : [];
    else if (kind === 'asset' || kind === 'contract') out[kind] = own(state[def.collection]);
    else out[kind] = state[def.collection] || [];
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * 1–3. Shape, existence, coverage — in both modes
 * ------------------------------------------------------------------ */

const totals = {};
for (const [mode, state] of [['single-company', single], ['multi-company', multi]]) {
  const index = searchIndex(state);
  const want = expected(state);

  const ids = index.map(e => e.id);
  ok(`${mode}: every result id is unique`, new Set(ids).size === ids.length,
    ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 5));

  /* A record opens a card; only a place carries a route. */
  const both = index.filter(e => !!e.card === !!e.to);
  ok(`${mode}: every result is a card or a route, never both and never neither`, both.length === 0, both.slice(0, 5).map(e => e.id));

  const unknownKind = index.filter(e => e.card && !CARD_KINDS[e.card[0]]);
  ok(`${mode}: every card names a kind in the registry`, unknownKind.length === 0, unknownKind.slice(0, 5).map(e => e.id));

  /* …and a record the registry itself can find — the lookup the card frame uses
   * for its back link, so search and the frame cannot disagree about what exists. */
  const lost = index.filter(e => e.card && CARD_KINDS[e.card[0]] && !findRecord(state, e.card[0], e.card[1]));
  ok(`${mode}: the registry finds the record behind every card result`, lost.length === 0, lost.slice(0, 5).map(e => e.id));

  /* The only routes a result may carry: a place in the catalog tree, a workflow's canvas. */
  const branchIds = new Set(catalogBranches(state).map(n => n.id));
  const flowIds = new Set(state.automations.map(a => a.id));
  const badRoute = index.filter(e => e.to && !(
    (e.to.length === 3 && e.to[0] === 'catalog' && e.to[1] === 'products' && branchIds.has(e.to[2]))
    || (e.to.length === 3 && e.to[0] === 'automations' && e.to[1] === 'flow' && flowIds.has(e.to[2]))
  ));
  ok(`${mode}: a route is only ever a catalog category or a workflow canvas`, badRoute.length === 0,
    badRoute.slice(0, 5).map(e => `${e.id} → ${e.to.join('/')}`));
  ok(`${mode}: every category and sub-category is a place in the tree`,
    index.filter(e => e.kind === 'category' || e.kind === 'subcategory').length === branchIds.size);
  ok(`${mode}: every workflow opens its canvas`, index.filter(e => e.kind === 'workflow').length === flowIds.size);

  /* Coverage and existence, kind by kind, against the store. */
  let records = 0;
  let right = 0;
  for (const kind of Object.keys(CARD_KINDS)) {
    const have = index.filter(e => e.card && e.card[0] === kind);
    const wantIds = new Set(want[kind].map(r => r.id));
    const haveIds = new Set(have.map(e => e.card[1]));
    const missing = [...wantIds].filter(id => !haveIds.has(id));
    const extra = [...haveIds].filter(id => !wantIds.has(id));
    ok(`${mode}: every ${CARD_KINDS[kind].noun} can be found (${wantIds.size})`, missing.length === 0, missing.slice(0, 5));
    ok(`${mode}: no ${CARD_KINDS[kind].noun} result points at a record that is not there`, extra.length === 0, extra.slice(0, 5));
    ok(`${mode}: a ${CARD_KINDS[kind].noun} result is filed under its own kind`, have.every(e => e.kind === kind));
    records += have.length;
    right += have.filter(e => wantIds.has(e.card[1])).length;
  }
  totals[mode] = { records, right, places: index.filter(e => e.to).length };
  ok(`${mode}: every indexed record opens the right record`, records === right && records > 500, `${right} of ${records}`);

  /* No row is blank — the 60 assets used to be listed with no title at all. */
  const blank = index.filter(e => !e.title || !String(e.title).trim() || /undefined|null/.test(e.title));
  ok(`${mode}: every result has a title`, blank.length === 0, blank.slice(0, 5).map(e => e.id));
  ok(`${mode}: every result says what kind it is`, index.every(e => e.label && e.icon && (e.accent || e.hue)));

  /* A name that is not unique shows its path: two rows of one kind never read the same. */
  const seen = new Map();
  const twins = [];
  for (const e of index) {
    const k = `${e.label}|${e.title}|${e.subtitle || ''}`;
    if (seen.has(k)) twins.push(`${seen.get(k)} = ${e.id}`); else seen.set(k, e.id);
  }
  ok(`${mode}: two results of one kind never read identically`, twins.length === 0, twins.slice(0, 5));
}

const notListed = searchAll(single, 'Not listed').filter(r => r.tier === TIER.exact);
ok('"Not listed" is 41 catalog nodes, each shown with its path',
  notListed.length === 41 && notListed.every(r => r.subtitle) && new Set(notListed.map(r => `${r.label}|${r.subtitle}`)).size === 41,
  `${notListed.length} exact, ${new Set(notListed.map(r => `${r.label}|${r.subtitle}`)).size} distinct paths`);

/* ------------------------------------------------------------------ *
 * 4. Found by its own name, and by its key
 * ------------------------------------------------------------------ */

for (const [mode, state] of [['single-company', single], ['multi-company', multi]]) {
  const index = searchIndex(state);
  const titleCount = new Map();
  for (const e of index) titleCount.set(e.title.toLowerCase(), (titleCount.get(e.title.toLowerCase()) || 0) + 1);

  const notExact = [];
  const notFirst = [];
  for (const e of index) {
    const results = searchAll(state, e.title);
    const me = results.find(r => r.id === e.id);
    if (!me || me.tier !== TIER.exact) notExact.push(e.id);
    /* Enter opens the first row. Where the name belongs to one thing only, that row is it. */
    if (titleCount.get(e.title.toLowerCase()) === 1 && results[0]?.tier === TIER.exact
      && results.filter(r => r.tier === TIER.exact).length === 1 && results[0].id !== e.id) notFirst.push(e.id);
    if (results[0]?.tier !== TIER.exact) notFirst.push(`${e.id} (first row is not an exact match)`);
  }
  ok(`${mode}: every result is an exact match for its own name`, notExact.length === 0, notExact.slice(0, 5));
  ok(`${mode}: typing a name and pressing Enter opens something of that name`, notFirst.length === 0, notFirst.slice(0, 5));

  /* Sorted: a better tier never sits below a worse one. */
  const unsorted = ['a', 'vpn', 'new', 'crm', 'support', 'chicago', '48', 'not listed']
    .filter(q => searchAll(state, q).some((r, i, all) => i > 0 && all[i - 1].tier > r.tier));
  ok(`${mode}: results are ordered exact, starts-with, contains, words, mention`, unsorted.length === 0, unsorted);
}

const first = (state, q, opts) => searchAll(state, q, opts)[0] || {};
const opens = (r) => (r.card ? `card ${r.card.join(':')}` : r.to ? `to ${r.to.join('/')}` : 'nothing');
const expectFirst = (name, state, q, want, opts) => ok(name, opens(first(state, q, opts)) === want, opens(first(state, q, opts)));

/* The key printed on a record finds that record first — and so does its id. */
const KEYED = [
  ['ticket', 'tickets', r => r.key], ['change', 'changes', r => r.key], ['problem', 'problems', r => r.key],
  ['project', 'projects', r => r.key], ['proposal', 'proposals', r => r.key],
  ['asset', 'assets', r => r.assetTag], ['asset', 'assets', r => r.serial],
  ['queue', 'queues', r => r.inbox],
];
for (const [kind, collection, keyOf] of KEYED) {
  const wrong = [];
  let n = 0;
  for (const r of multi[collection]) {
    const key = keyOf(r);
    if (!key) continue;
    n++;
    const first = searchAll(multi, key)[0];
    if (!first || first.tier !== TIER.exact || !first.card || first.card[0] !== kind || first.card[1] !== r.id) {
      wrong.push(`${key} → ${first ? first.id : 'nothing'}`);
    }
  }
  ok(`every ${CARD_KINDS[kind].noun} is found first by its key (${n})`, n > 0 && wrong.length === 0, wrong.slice(0, 5));
}
{
  const wrong = [];
  for (const e of searchIndex(multi).filter(x => x.card)) {
    const first = searchAll(multi, e.card[1])[0];
    if (!first || first.id !== e.id) wrong.push(`${e.card[1]} → ${first ? first.id : 'nothing'}`);
  }
  ok('every record is found first by its id', wrong.length === 0, wrong.slice(0, 5));
}
/* …but an id is matched whole. Ids are prefixed slugs, and matching them in
 * part would answer "cat" with all 268 catalog nodes and "form" with every portal. */
{
  const byIdOnly = (q) => searchAll(single, q).filter(r => !`${r.title} ${r.subtitle || ''}`.toLowerCase().includes(q) && r.tier < TIER.mention);
  for (const q of ['cat-', 'queue-', 'form-', 'kb-', 'usr-', 'sf-']) {
    ok(`an id prefix ("${q}") finds nothing by itself`, byIdOnly(q).length === 0, byIdOnly(q).slice(0, 3).map(r => r.id));
  }
  ok('a portal\'s address word does not outrank the things named for it',
    first(single, 'support').kind !== 'portalform' && first(single, 'help').tier !== TIER.exact,
    `${first(single, 'support').id} / ${first(single, 'help').id}`);
}

/* The cases the audit named. */

expectFirst('"CRM Migration" opens the project, not the ticket that mentions it', single, 'CRM Migration', 'card project:prj-crm-migration');
expectFirst('"Chicago HQ" opens the location, not a task', single, 'Chicago HQ', 'card location:loc-chi');
expectFirst('"CHG-1045" opens the change, not its approval', single, 'CHG-1045', 'card change:chg-1045');
ok('"CHG-1045" lists the approval second', opens(searchAll(single, 'CHG-1045')[1] || {}) === 'card approval:apr-1');
expectFirst('"PRB-201" finds the problem by the key printed on it', single, 'PRB-201', 'card problem:prb-checkout-502');
expectFirst('a key is found however it is cased', single, 'tkt-4801', 'card ticket:tkt-4801');
expectFirst('"NW-LT-0142" opens the unit', single, 'NW-LT-0142', 'card asset:ast-lt-0142');
ok('an asset is titled by its tag and its model', first(single, 'NW-LT-0142').title === 'NW-LT-0142 · Apple MacBook Pro 16" (M3 Max)', first(single, 'NW-LT-0142').title);
ok('"MacBook" finds units, by the model that names them',
  searchAll(single, 'MacBook').filter(r => r.kind === 'asset').length >= 4, searchAll(single, 'MacBook').filter(r => r.kind === 'asset').length);
expectFirst('"Microsoft 365 E3" opens the licence', single, 'Microsoft 365 E3', 'card asset:lic-ms365-e3');
expectFirst('a request form is found', single, 'Report a sign-in problem', 'card form:sf-report-signin');
expectFirst('"Tier 1"-style queue names are found', single, 'Customer Support', 'card queue:queue-support');
expectFirst('a name is found as a keyboard types it', single, 'enterprise - 24x7', 'card sla:sla-enterprise');
expectFirst('a catalog ITEM opens its card', single, 'VPN will not connect', 'card catalogitem:cat-i-vpn-not-connecting');
expectFirst('a catalog CATEGORY is a place in the tree', single, 'Devices & Hardware', 'to catalog/products/cat-p-devices');
expectFirst('a sub-category is a place in the tree', single, 'Laptops & desktops', 'to catalog/products/cat-s-computers');
expectFirst('a workflow opens its canvas', single, 'SLA breach escalation sweep', 'to automations/flow/auto-breach-escalate');
expectFirst('a service item opens its card', single, 'New laptop', 'card serviceitem:svc-new-laptop');
expectFirst('a portal opens its card', single, 'Employee Help Centre', 'card portalform:form-employee-help');
ok('a record that merely mentions the words sorts below the one named for them',
  searchAll(single, 'CRM Migration').slice(1).every(r => r.tier > TIER.exact));

/* ------------------------------------------------------------------ *
 * 5. Single-company mode, and people
 * ------------------------------------------------------------------ */

ok('single-company: no company and no proposal is found',
  !searchIndex(single).some(e => e.kind === 'company' || e.kind === 'proposal'));
ok('single-company: "Lumen Retail Group" opens no company',
  !searchAll(single, 'Lumen Retail Group').some(r => r.kind === 'company'));
ok('single-company: "PRO-1001" finds nothing', searchAll(single, 'PRO-1001').length === 0, searchAll(single, 'PRO-1001').map(r => r.id));
ok('single-company: a client-owned unit is not found',
  multi.assets.some(a => a.orgId !== selfOrgId)
  && multi.assets.filter(a => a.orgId !== selfOrgId).every(a => !searchIndex(single).some(e => e.card && e.card[0] === 'asset' && e.card[1] === a.id)));
ok('single-company: a customer ticket is still found — a customer is a requester',
  single.tickets.filter(t => t.orgId !== selfOrgId).length > 0
  && single.tickets.every(t => searchIndex(single).some(e => e.card && e.card[0] === 'ticket' && e.card[1] === t.id)));
expectFirst('multi-company: a company is found by name', multi, 'Lumen Retail Group', 'card company:org-lumen');
expectFirst('multi-company: a proposal is found by key', multi, 'PRO-1001', 'card proposal:pro-1001');
ok('multi-company: all 60 units and 16 contracts are found',
  searchIndex(multi).filter(e => e.kind === 'asset').length === multi.assets.length
  && searchIndex(multi).filter(e => e.kind === 'contract').length === multi.contracts.length);

/* A person is a record (Phil, 2026-11-28): everybody is found, by name and by
 * e-mail, and opens the person card. It replaces "only someone with a learner
 * card can be found", which left 8 of 17 staff unfindable. */
{
  const people = peopleOf(single);
  ok('every member of staff and every customer contact is indexed',
    people.length === single.directory.length + single.contacts.length && people.length >= 20, people.length);
  const wrongName = [];
  const wrongMail = [];
  for (const p of people) {
    const byName = searchAll(single, p.name)[0];
    if (!byName || byName.kind !== 'person' || byName.card[0] !== 'person' || byName.card[1] !== p.id) wrongName.push(`${p.name} → ${byName ? byName.id : 'nothing'}`);
    const byMail = searchAll(single, p.email)[0];
    if (!byMail || byMail.card?.[0] !== 'person' || byMail.card[1] !== p.id || byMail.tier !== TIER.exact) wrongMail.push(`${p.email} → ${byMail ? byMail.id : 'nothing'}`);
  }
  ok(`a person's name + Enter opens the person card (${people.length})`, wrongName.length === 0, wrongName.slice(0, 5));
  ok(`a person is found first by their e-mail address (${people.length})`, wrongMail.length === 0, wrongMail.slice(0, 5));

  const rows = searchIndex(single).filter(e => e.kind === 'person');
  ok('a person is ONE row — no learner row beside it',
    !searchIndex(single).some(e => e.kind === 'learner' || (e.card && e.card[0] === 'learner'))
    && new Set(rows.map(e => e.card[1])).size === rows.length);
  ok('staff are labelled Internal, with their title and department',
    single.directory.every(p => { const r = rows.find(e => e.card[1] === p.id); return r && r.label === 'Internal user' && (!p.title || r.subtitle.includes(p.title)); }));
  ok('customer contacts are labelled External, with their title and organisation',
    single.contacts.every(c => {
      const r = rows.find(e => e.card[1] === c.id);
      const org = single.organizations.find(o => o.id === c.orgId);
      return r && r.label === 'External user' && (!org || r.subtitle.includes(org.name));
    }));
  expectFirst('a customer contact opens their person card, not an address nothing reads', single, 'Dana Whitmore', 'card person:con-1');
  expectFirst('"Sarah Johnson" — staff with no enrolment — is found now', single, 'Sarah Johnson', 'card person:usr-sarah');

  const stranger = { id: 'con-zz', name: 'Zed Nolearner', email: 'zed@nowhere.example', orgId: 'org-lumen', title: 'Buyer' };
  const state = { ...single, contacts: [...single.contacts, stranger] };
  expectFirst('a contact with no enrolment is found like anybody else', state, 'Zed Nolearner', 'card person:con-zz');
  ok('single-company: customer contacts are still found — a customer is a person the desk serves',
    single.contacts.every(c => rows.some(e => e.card[1] === c.id)));
}
ok('no result anywhere routes to a contact', !searchIndex(multi).some(e => e.to && e.to.includes('contacts')));

/* ------------------------------------------------------------------ *
 * "Go to" — the sidebar, as the caller derives it
 * ------------------------------------------------------------------ */

const NAV_NOW = [
  { id: 'workspace', label: 'My Workspace', accent: 'teal' }, { id: 'knowledge', label: 'Knowledge', accent: 'blue' },
  { id: 'assets', label: 'Assets', accent: 'cyan' }, { id: 'portal', label: 'Customer Portal', accent: 'purple' },
];
const NAV_USERS = [
  { id: 'workspace', label: 'My Workspace', accent: 'teal' }, { id: 'users', label: 'Users', accent: 'slate' },
];
const NAV_FOLDED = [
  { id: 'workspace', label: 'My Workspace', accent: 'teal' }, { id: 'catalog', label: 'Products & Services', accent: 'amber' },
  { id: 'library', label: 'Library', accent: 'blue' }, { id: 'rules', label: 'Business Rules', accent: 'rose' },
];
{
  const now = placeEntries(NAV_NOW);
  const folded = placeEntries(NAV_FOLDED);
  ok('"Go to" lists a module per sidebar item, in sidebar order',
    now.filter(e => e.kind === 'module').map(e => e.to.join('/')).join(' ') === NAV_NOW.map(i => i.id).join(' '));
  ok('a menu is offered only for a module the sidebar shows',
    !now.some(e => e.kind === 'menu' && (e.to[0] === 'library' || e.to[0] === 'catalog' || e.to[0] === 'rules'))
    && now.some(e => e.kind === 'menu' && e.to.join('/') === 'assets/contracts'));
  ok('every menu address is #/module/menu', [...now, ...folded].filter(e => e.kind === 'menu')
    .every(e => e.to.length === 2 && (MODULE_MENUS[e.to[0]] || []).some(m => m.value === e.to[1])));
  expectFirst('"Knowledge" goes to the module while it is a sidebar item', single, 'Knowledge', 'to knowledge', { places: now });
  expectFirst('"Knowledge" goes to Library › Knowledge once it is not', single, 'Knowledge', 'to library/knowledge', { places: folded });
  expectFirst('"Service Catalog" is still found after it becomes a menu', single, 'Service Catalog', 'to catalog/services', { places: folded });
  expectFirst('"Approvals" goes to the Workspace menu', single, 'Approvals', 'to workspace/approvals', { places: folded });
  expectFirst('"Forms" goes to Library › Forms', single, 'Forms', 'to library/forms', { places: folded });
  expectFirst('"SLA" goes to Business Rules › SLA', single, 'SLA', 'to rules/sla', { places: folded });
  expectFirst('a module\'s own name goes to the module', single, 'Assets', 'to assets', { places: now });
  expectFirst('a module and a menu typed together find the menu', single, 'assets contracts', 'to assets/contracts', { places: now });
  /* Release is about client companies: single-company replaces its address with Products. */
  ok('single-company: "Go to" does not offer Release', !folded.some(e => e.to.join('/') === 'catalog/release'));
  ok('multi-company: "Go to" offers Release', placeEntries(NAV_FOLDED, true).some(e => e.to.join('/') === 'catalog/release'));

  /* Users — Internal · External · Identity sync, once the module is in the sidebar. */
  const users = placeEntries(NAV_USERS);
  expectFirst('"Users" goes to the module', single, 'Users', 'to users', { places: users });
  expectFirst('"Identity sync" goes to Users › Identity sync', single, 'Identity sync', 'to users/sync', { places: users });
  expectFirst('"External users" goes to Users › External', single, 'External users', 'to users/external', { places: users });
  expectFirst('"Internal users" goes to Users › Internal', single, 'Internal users', 'to users/internal', { places: users });
  expectFirst('"SCIM" goes to Identity sync', single, 'SCIM', 'to users/sync', { places: users });
  ok('the Users menus are not offered before Users is in the sidebar', !folded.some(e => e.to[0] === 'users'));
  ok('single-company: "Release" typed does not go to the catalog',
    !searchAll(single, 'Release', { places: folded }).some(r => r.to && r.to.join('/') === 'catalog/release'));
  ok('a module\'s menus do not rank as if each started with the module\'s name',
    searchAll(single, 'as', { places: now }).filter(r => r.kind === 'menu' && r.tier <= TIER.starts).length === 0,
    searchAll(single, 'as', { places: now }).filter(r => r.kind === 'menu' && r.tier <= TIER.starts).map(r => r.id));
}

/* ------------------------------------------------------------------ *
 * The two surfaces — content guards
 * ------------------------------------------------------------------ */

const src = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const shared = src('src/components/SearchResults.jsx');
ok('"Go to" is derived from the sidebar in App.jsx, not copied',
  /const multiCompany = isMultiCompany\(\)/.test(shared) && /navGroups\(multiCompany\)/.test(shared) && /TOP_ITEMS\], multiCompany\)/.test(shared));
ok('a record result opens a card', /openCard\(result\.card\[0\], result\.card\[1\]\)/.test(shared));
for (const rel of ['src/components/TopBar.jsx', 'src/components/CommandPalette.jsx']) {
  const text = src(rel);
  ok(`${rel} runs the shared search`, /runSearch\(/.test(text) && /openResult\(/.test(text));
  ok(`${rel} never navigates to a result itself`, !/navigate\(\.\.\./.test(text));
}
ok('search.js builds no route for a record', !/to: \['(workspace|approvals|changes|problems|projects|servicecatalog|knowledge|learning|forms|assets)'/.test(src('src/lib/search.js')));

/* ------------------------------------------------------------------ *
 * Report — printed when run directly; test/smoke.js imports `result`, so the
 * declared gate command covers search without a second command to remember.
 * ------------------------------------------------------------------ */

const s = totals['single-company'];
const m = totals['multi-company'];
export const result = {
  pass,
  failures,
  summary: `opens the right record for ${s.right} of ${s.records} indexed (single-company), ${m.right} of ${m.records} (multi-company); ${s.places} catalog and workflow places navigate`,
};

if (import.meta.main) {
  if (failures.length) {
    console.error(`\n${failures.length} FAILED:\n`);
    for (const f of failures) console.error('  FAIL  ' + f);
    console.error(`\n${pass} passed, ${failures.length} failed\n`);
    process.exit(1);
  }
  console.log(`search: ${pass} passed — ${result.summary}`);
}
