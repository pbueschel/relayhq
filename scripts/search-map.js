/**
 * The search replay map.
 *
 *   bun scripts/search-map.js                      regenerate test/nav/search.json from the seed
 *   bun scripts/search-map.js --check <out.json>   hold a nav-replay result to the map
 *
 * WHY THE MAP IS GENERATED. Each probe types a record's name or key into search
 * and presses Enter, so the map is full of seed names and ids. Written by hand
 * they drift the first time the seed moves; generated, every probe is checked
 * against the index before it is written — the map cannot claim a result that
 * `searchAll()` does not give.
 *
 * WHY THERE IS A CHECK. `nav-replay --strict` passes a probe when its
 * `expect_text` is on screen. For a search probe that text is the PAGE BENEATH
 * (it proves the page did not change, and it holds whether or not the record's
 * card has been built yet). What it cannot say is which card opened. So every
 * probe also carries `expect_hash`, and `--check` holds the replay's final
 * address and dialog count to it:
 *
 *   bun scripts/nav-replay.js --strict --out /tmp/search.json --shots /tmp/shots test/nav/search.json
 *   bun scripts/search-map.js --check /tmp/search.json
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed } from '../src/store/seed/index.js';
import { searchAll, placeEntries } from '../src/lib/search.js';
import { CARD_KINDS } from '../src/cards/registry.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAP = join(ROOT, 'test/nav/search.json');

/* ------------------------------------------------------------------ *
 * --check: hold a replay to the map
 * ------------------------------------------------------------------ */

const checkAt = process.argv.indexOf('--check');
if (checkAt !== -1) {
  const file = process.argv[checkAt + 1];
  if (!file) { console.error('usage: bun scripts/search-map.js --check <nav-replay --out file>'); process.exit(2); }
  const map = JSON.parse(readFileSync(MAP, 'utf8')).destinations;
  const ran = new Map(JSON.parse(readFileSync(file, 'utf8')).results.map(r => [r.id, r]));
  const bad = [];
  const failed = new Set();
  const fail = (p, why) => { bad.push(`${p.id}: ${why}`); failed.add(p.id); };
  const built = new Set();
  const owed = new Set();
  for (const p of map) {
    const r = ran.get(p.id);
    if (!r) { fail(p, 'not in the replay'); continue; }
    if (r.verdict !== 'reached' && r.verdict !== 'clicked-through') { fail(p, `${r.verdict}${r.why ? ' — ' + r.why : ''}`); continue; }
    if (r.errors) fail(p, `page errors ${JSON.stringify(r.errors)}`);
    const hash = r.final?.hash;
    if (p.expect_hash && hash !== p.expect_hash) fail(p, `address is ${hash}, expected ${p.expect_hash}`);
    if (p.expect_dialogs != null && r.final?.dialogs !== p.expect_dialogs) fail(p, `${r.final?.dialogs} dialogs open, expected ${p.expect_dialogs}`);
    if (p.kind === 'record' && r.leftModule) fail(p, 'left the module it started in');
    /* What the rows say, read back from the page by the probe's `eval`. */
    if (p.expect_rows) {
      const shown = Array.isArray(r.evalResult) ? r.evalResult : [];
      for (const want of p.expect_rows) {
        if (!shown.some(row => row.includes(want))) fail(p, `no row reads "${want}" — rows: ${JSON.stringify(shown).slice(0, 300)}`);
      }
    }
    if (p.expect_follows_sidebar) {
      const { rows: listed = [], sidebar = [] } = r.evalResult || {};
      if (!sidebar.length || JSON.stringify(listed.slice(0, sidebar.length)) !== JSON.stringify(sidebar)) {
        fail(p, `"Go to" does not follow the sidebar — ${JSON.stringify(listed)} vs ${JSON.stringify(sidebar)}`);
      }
      if (listed.length <= sidebar.length) fail(p, '"Go to" lists nothing beyond the sidebar (the portal and the styleguide are missing)');
    }
    /* The host's stand-in for a card that is not built yet names itself in its
     * title — that is owed, not wrong. A card that opened and could not find the
     * record ("No such …") is wrong: search named a record its card does not know. */
    if (p.card) {
      const title = r.final?.dialogTitle || '';
      if (/^no such /i.test(title) || /could not be shown/i.test(title)) fail(p, `the card opened and said "${title}"`);
      else (/cannot be opened here yet/i.test(title) ? owed : built).add(p.card.split(':')[0]);
    }
  }
  for (const k of built) owed.delete(k);
  console.log(`search replay: ${map.length - failed.size} of ${map.length} probes hold — address, dialog count, and what the rows say`);
  console.log(`  cards opened end to end: ${[...built].sort().join(', ') || 'none'}`);
  console.log(`  address right, card not built yet ("cannot be opened here yet"): ${[...owed].sort().join(', ') || 'none'}`);
  if (bad.length) { console.error(`\n${bad.length} FAILED:\n` + bad.map(b => '  FAIL  ' + b).join('\n')); process.exit(1); }
  process.exit(0);
}

/* ------------------------------------------------------------------ *
 * Generate
 * ------------------------------------------------------------------ */

const seed = buildSeed();

/* The sidebar, read from App.jsx — the map follows it rather than copying it. */
const app = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8');
const NAV = [...app.matchAll(/\{ id: '(\w+)',\s*label: '([^']+)'/g)]
  .map(m => ({ id: m[1], label: m[2] }))
  .filter(i => !['companies', 'proposals'].includes(i.id));   // hidden in the single-company build
const places = placeEntries(NAV);
const find = (q) => searchAll(seed, q, { places });

/* Pages to search FROM, each with a text that is on that page and nowhere in a
 * card: it is what proves the page beneath is still the page. The menu labels
 * are the ones fixed in the audit's target map, so they outlive the phase 3
 * rebuild; the Library's is a knowledge atom's title, because its menu is not
 * drawn until the Knowledge panel exists. */
const PAGE = {
  design:    { start: '#/design',            beneath: 'RelayHQ Design System' },
  workspace: { start: '#/workspace/tickets', beneath: 'Everything' },
  assets:    { start: '#/assets/hardware',   beneath: 'Compliance' },
  changes:   { start: '#/changes/list',      beneath: 'Calendar' },
  rules:     { start: '#/rules/queues',      beneath: 'Approval policies' },
  library:   { start: '#/library/knowledge', beneath: 'Set up multi-factor authentication' },
};

const WHAT_IS_OPEN = "({ hash: location.hash, dialogs: document.querySelectorAll('[role=dialog]').length, "
  + "card: (document.querySelector('[role=dialog] h2') || {}).innerText || null })";
const ROWS = "[...document.querySelectorAll('[role=option]')].slice(0, 12).map(b => b.innerText.replace(/\\n/g, ' | '))";

const out = [];
const problems = [];

/** Type into the top bar, press Enter, and a record's card is open over the same page. */
function record(id, name, query, card, page, extra = {}) {
  const [kind, rid] = card.split(':');
  const first = find(query)[0];
  const got = first ? (first.card ? first.card.join(':') : 'to ' + first.to.join('/')) : 'nothing';
  if (got !== card) problems.push(`${id}: "${query}" opens ${got}, not ${card}`);
  if (!CARD_KINDS[kind]) problems.push(`${id}: ${kind} is not a card kind`);
  out.push({
    id, module: 'search', name, kind: 'record',
    start: page.start,
    path: extra.path || ['aria:Global search', `type:${query}`, 'key:Enter'],
    clicks: extra.clicks ?? 1, lands_in: 'card',
    expect_text: page.beneath,
    expect_hash: `${extra.from || page.start}?card=${kind}:${rid}`,
    expect_dialogs: 1,
    card,
    requires: ['typing', 'keyboard'], probe: true,
    eval: WHAT_IS_OPEN,
    ...(extra.hold_ms ? { hold_ms: extra.hold_ms } : {}),
    notes: extra.notes || `openCard('${kind}', '${rid}') over ${page.start}. Until ${CARD_KINDS[kind]?.name} is built the host says "cannot be opened here yet"; the address is the same either way.`,
  });
}

/** A place: the result navigates. */
function place(id, name, query, to, start, expectText, extra = {}) {
  const first = find(query)[0];
  const got = first ? (first.to ? first.to.join('/') : 'card ' + first.card.join(':')) : 'nothing';
  if (got !== to) problems.push(`${id}: "${query}" goes to ${got}, not ${to}`);
  out.push({
    id, module: 'search', name, kind: 'view',
    start,
    path: extra.path || ['aria:Global search', `type:${query}`, 'key:Enter'],
    clicks: extra.clicks ?? 1, lands_in: 'other-module',
    ...(expectText ? { expect_text: expectText } : {}),
    expect_hash: `#/${to}`,
    expect_dialogs: 0,
    requires: ['typing', 'keyboard'], probe: true,
    eval: WHAT_IS_OPEN,
    notes: extra.notes || 'A place, not a record: the result navigates.',
  });
}

/** Type and look at the rows — nothing is opened. `expectRows` is checked against the rows read back from the page. */
function rows(id, name, query, expectText, page, notes, expectRows) {
  if (!find(query).length && !/No matches/.test(expectText)) problems.push(`${id}: "${query}" finds nothing`);
  out.push({
    id, module: 'search', name, kind: 'view',
    start: page.start,
    path: ['aria:Global search', `type:${query}`],
    clicks: 1, lands_in: 'menu',
    expect_text: expectText,
    expect_hash: page.start,
    expect_dialogs: 0,
    ...(expectRows ? { expect_rows: expectRows } : {}),
    requires: ['typing'], probe: true,
    eval: ROWS,
    notes,
  });
}

const by = (collection, id) => seed[collection].find(r => r.id === id);
const model = (id) => seed.assetModels.find(m => m.id === id);

/* ---- one record of every kind, by name — and by key where it has one ---- */

record('search.name.ticket', 'Ticket by title', by('tickets', 'tkt-4801').title, 'ticket:tkt-4801', PAGE.assets);
record('search.key.ticket', 'Ticket by key', by('tickets', 'tkt-4801').key, 'ticket:tkt-4801', PAGE.assets);
record('search.name.task', 'Task by title', by('tasks', 'tsk-me-02').title, 'task:tsk-me-02', PAGE.assets);
record('search.name.approval', 'Approval by subject', by('approvals', 'apr-2').subject, 'approval:apr-2', PAGE.assets);
record('search.name.change', 'Change by title', by('changes', 'chg-1046').title, 'change:chg-1046', PAGE.workspace);
record('search.key.change', 'Change by key', by('changes', 'chg-1046').key, 'change:chg-1046', PAGE.workspace);
record('search.name.problem', 'Problem by title', by('problems', 'prb-checkout-502').title, 'problem:prb-checkout-502', PAGE.assets);
record('search.key.problem', 'Problem by the key printed on it — PRB-201 used to find nothing', by('problems', 'prb-checkout-502').key, 'problem:prb-checkout-502', PAGE.assets);
record('search.name.project', 'Project by name', by('projects', 'prj-office-move').name, 'project:prj-office-move', PAGE.changes);
record('search.key.project', 'Project by key', by('projects', 'prj-office-move').key, 'project:prj-office-move', PAGE.changes);
{
  const unit = by('assets', 'ast-lt-0142');
  const m = model(unit.modelId);
  record('search.name.asset', 'Hardware by the title its row prints — tag and model', `${unit.assetTag} · ${m.manufacturer} ${m.name}`, 'asset:ast-lt-0142', PAGE.workspace);
  record('search.key.asset-tag', 'Hardware by asset tag', unit.assetTag, 'asset:ast-lt-0142', PAGE.workspace);
  record('search.key.asset-serial', 'Hardware by serial number', unit.serial, 'asset:ast-lt-0142', PAGE.workspace);
  record('search.name.licence', 'Software licence by product — "Microsoft 365" used to find no asset', by('assets', 'lic-ms365-e3').product, 'asset:lic-ms365-e3', PAGE.workspace);
}
record('search.name.location', 'Location by name', by('locations', 'loc-aus').name, 'location:loc-aus', PAGE.workspace);
record('search.name.contract', 'Contract by name — contracts were not indexed', by('contracts', 'ctr-applecare').name, 'contract:ctr-applecare', PAGE.workspace);
record('search.name.catalogitem', 'Catalog item by name — used to land on "No such company"', 'VPN will not connect', 'catalogitem:cat-i-vpn-not-connecting', PAGE.design);
record('search.name.serviceitem', 'Service item by name — used to land on the list', by('serviceItems', 'svc-new-laptop').name, 'serviceitem:svc-new-laptop', PAGE.design);
record('search.name.knowledge', 'Knowledge atom by title', by('knowledge', 'kb-reset-password').title, 'knowledge:kb-reset-password', PAGE.assets);
record('search.name.form', 'Request form by name — the 38 were not indexed', by('subforms', 'sf-report-signin').name, 'form:sf-report-signin', PAGE.assets);
record('search.name.portalform', 'Portal by name — used to land on the list', by('forms', 'form-employee-help').name, 'portalform:form-employee-help', PAGE.assets);
record('search.name.course', 'Course by title', by('courses', 'crs-change-management').title, 'course:crs-change-management', PAGE.assets);
record('search.name.curriculum', 'Curriculum by name — curricula were not indexed', by('curricula', 'cur-customer-admin').name, 'curriculum:cur-customer-admin', PAGE.assets);
/* A person is a record (2026-11-28): everybody is found and opens the person card. */
record('search.name.person', 'A member of staff by name', by('directory', 'usr-sam').name, 'person:usr-sam', PAGE.assets);
record('search.key.person', 'A person by e-mail address', by('directory', 'usr-sam').email, 'person:usr-sam', PAGE.assets);
record('search.name.person-unenrolled', 'Staff with no enrolment are found too — "Sarah Johnson" used to find nothing', by('directory', 'usr-sarah').name, 'person:usr-sarah', PAGE.assets);
record('search.name.contact', 'A customer contact opens their person card — used to land on My Workspace with nothing open', by('contacts', 'con-1').name, 'person:con-1', PAGE.assets);
record('search.click.person', 'Pressing a person\'s name in the results opens their card over the page', by('contacts', 'con-2').name, 'person:con-2', PAGE.design, {
  path: ['aria:Global search', `type:${by('contacts', 'con-2').name}`, by('contacts', 'con-2').name], clicks: 2,
});
record('search.name.queue', 'Queue by name — queues were not indexed', by('queues', 'queue-support').name, 'queue:queue-support', PAGE.assets);
record('search.name.rule', 'Business rule by name', by('rules', 'rule-laptop-repair-loaner').name, 'rule:rule-laptop-repair-loaner', PAGE.assets);
record('search.name.policy', 'Approval policy by name', by('approvalPolicies', 'pol-access-grant').name, 'policy:pol-access-grant', PAGE.assets);
record('search.name.sla', 'SLA by name', by('slaPolicies', 'sla-internal').name, 'sla:sla-internal', PAGE.assets);
record('search.key.run', 'Automation run by id', 'run-8841', 'run:run-8841', PAGE.assets);

/* ---- over the page you are on: the same search from other modules ---- */

record('search.over.rules', 'A ticket opens over Business Rules', 'TKT-4813', 'ticket:tkt-4813', PAGE.rules);
record('search.over.library', 'A change opens over the Library', 'CHG-1041', 'change:chg-1041', PAGE.library);
record('search.over.changes', 'A knowledge atom opens over Changes', by('knowledge', 'kb-change-process').title, 'knowledge:kb-change-process', PAGE.changes);

/* ---- ranking: the audit's three wrong answers ---- */

record('search.rank.project-over-ticket', '"CRM Migration" + Enter opens the project, not the ticket that mentions it', 'CRM Migration', 'project:prj-crm-migration', PAGE.assets);
record('search.rank.location-over-task', '"Chicago HQ" + Enter opens the location, not a task', 'Chicago HQ', 'location:loc-chi', PAGE.design);
record('search.rank.change-over-approval', '"CHG-1045" + Enter opens the change, not its approval', 'CHG-1045', 'change:chg-1045', PAGE.assets);
record('search.rank.typed-plainly', 'A name is found as a keyboard types it: "enterprise - 24x7"', 'enterprise - 24x7', 'sla:sla-enterprise', PAGE.assets);

/* ---- the mouse, and the palette ---- */

record('search.click.row', 'Clicking a result row with the mouse opens the card', 'Chicago HQ', 'location:loc-chi', PAGE.design, {
  path: ['aria:Global search', 'type:Chicago HQ', 'Chicago HQ'], clicks: 2,
});
record('search.palette.record', '⌘K to a record, keyboard only', 'PRB-201', 'problem:prb-checkout-502', PAGE.assets, {
  path: ['key:Meta+k', 'type:PRB-201', 'key:Enter'], clicks: 0,
});
{
  /* A search made while a card is open: the new card replaces it, on the same page. */
  const page = { start: '#/assets/hardware?card=problem:prb-checkout-502', beneath: PAGE.assets.beneath };
  record('search.palette.over-a-card', '⌘K while a card is open swaps the card and keeps the page', 'CHG-1046', 'change:chg-1046', page, {
    path: ['key:Meta+k', 'type:CHG-1046', 'key:Enter'], clicks: 0, from: PAGE.assets.start,
    notes: 'One card on screen: the palette closes, the change replaces the problem, the path is still #/assets/hardware.',
  });
  record('search.palette.click-over-a-card', '⌘K over a card, result picked with a held press', 'CHG-1046', 'change:chg-1046', page, {
    path: ['key:Meta+k', 'type:CHG-1046', by('changes', 'chg-1046').title], clicks: 1, from: PAGE.assets.start, hold_ms: 120,
    notes: 'A 120 ms press inside the palette must not be read as a press outside the card beneath it (the fault class of audit faults 3 and 5).',
  });
}

/* ---- places: the only results that navigate ---- */

place('search.place.workflow', 'A workflow opens its canvas — used to land on the list', 'SLA breach escalation sweep',
  'automations/flow/auto-breach-escalate', PAGE.assets.start, 'SLA breach escalation sweep');
place('search.place.category', 'A catalog category is a place in the tree', 'Devices & Hardware',
  'catalog/products/cat-p-devices', PAGE.assets.start, null, {
    notes: 'No expect_text on purpose: #/catalog/products/<nodeId> is the address fixed in the playbook, and until the Products & Services rebuild reads it the page says "No such company". The address is what this probe holds.',
  });
place('search.place.subcategory', 'A sub-category is a place in the tree', 'Laptops & desktops',
  'catalog/products/cat-s-computers', PAGE.assets.start, null, {
    notes: 'As search.place.category.',
  });
place('search.place.module', 'The top bar goes to a module by name', 'Design System', 'design', PAGE.assets.start, 'RelayHQ Design System');
/* Automations has no menu, so its address is the bare module whatever the rebuild does. */
place('search.palette.module', '⌘K "Go to" a module', 'Automations', 'automations', PAGE.assets.start, 'SLA breach escalation sweep', {
  path: ['key:Meta+k', 'type:Automations', 'key:Enter'], clicks: 0,
});
place('search.palette.menu', '⌘K "Go to" a menu inside a module', 'Contracts', 'assets/contracts', PAGE.workspace.start,
  by('contracts', 'ctr-applecare').name, { path: ['key:Meta+k', 'type:Contracts', 'key:Enter'], clicks: 0 });

/* ---- what the rows say ---- */

out.push({
  id: 'search.palette.go-to', module: 'search', name: 'The empty palette is the sidebar, as a "Go to" list', kind: 'view',
  start: PAGE.workspace.start, path: ['⌘K'], clicks: 1, lands_in: 'menu',
  expect_text: 'Go to', expect_hash: PAGE.workspace.start, expect_dialogs: 1,
  expect_follows_sidebar: true,
  requires: [], probe: true,
  eval: "({ rows: [...document.querySelectorAll('[role=dialog] [role=option]')].map(b => b.innerText.split('\\n')[0]), sidebar: [...document.querySelectorAll('nav[aria-label=Main] button[title]')].map(b => b.title).filter(t => !/sidebar|mode/i.test(t)) })",
  notes: 'The rows are the sidebar items in order, then Customer Portal and Design System. The replayer reports the palette as a card because it is role=dialog.',
});
rows('search.rows.kind', 'Every row says what kind it is — one name, an article and a course', 'Writing to customers',
  by('knowledge', 'kb-writing-to-customers').summary.slice(0, 40), PAGE.design,
  'Two records share this name. The rows read "… | Article" and "… | Course". expect_text is the article\'s summary, which the styleguide does not print.',
  ['Writing to customers | ', ' | Article', ' | Course']);
rows('search.rows.path', 'A name that is not unique shows its path — 41 nodes are called "Not listed"', 'Not listed',
  'Devices & Hardware › Laptops & desktops', PAGE.design, 'Each "Not listed" row carries the branch it sits on.',
  ['Not listed | Devices & Hardware › Laptops & desktops | Catalog item']);
rows('search.rows.asset-title', 'An asset row is titled by tag and model — all 60 used to be blank', 'NW-LT-0142',
  'NW-LT-0142 · Apple MacBook Pro 16" (M3 Max)', PAGE.design, 'Searched from the styleguide, so the title on screen is the result row.',
  ['NW-LT-0142 · Apple MacBook Pro 16" (M3 Max) | ', ' | Hardware']);
rows('search.rows.person', 'A person is one row, labelled Internal or External with their title and organisation', 'Dana Whitmore',
  'IT Director · Lumen Retail Group', PAGE.design, 'One row for the person — no second "learner" row — then the tickets that mention them.',
  ['Dana Whitmore | IT Director · Lumen Retail Group | External user']);
rows('search.rows.limit', 'A broad search lists the best rows and counts the rest', 'a', 'keep typing to narrow it down', PAGE.design,
  'One letter matches most of the store; the list is capped and says so.');
rows('search.rows.none', 'Nothing matches', 'zzqx', 'No matches for', PAGE.design, 'The empty state.');
rows('search.rows.single-company', 'Single-company build: a proposal key finds nothing', 'PRO-1001', 'No matches for', PAGE.design,
  'Companies and proposals are indexed only when multi-company is on. test/search.js proves the ?mc=1 half; the replayer cannot start from ?mc=1 without misreading the start module.');

if (problems.length) {
  console.error('search-map: the index does not do what the map would claim — nothing written:\n' + problems.map(p => '  ' + p).join('\n'));
  process.exit(1);
}

const kinds = new Set(out.filter(p => p.card).map(p => p.card.split(':')[0]));
/* Not replayed, each for a stated reason — anything else missing is a gap, and fails the write. */
const NOT_REPLAYED = {
  learner: 'a learner is found as the person they are',
  company: 'multi-company only — test/search.js',
  proposal: 'multi-company only — test/search.js',
};
const unprobed = Object.keys(CARD_KINDS).filter(k => !kinds.has(k));
const gap = unprobed.filter(k => !NOT_REPLAYED[k]);
if (gap.length) { console.error(`search-map: no probe for card kind ${gap.join(', ')} — add one or say why not`); process.exit(1); }

mkdirSync(join(ROOT, 'test/nav'), { recursive: true });
writeFileSync(MAP, JSON.stringify({
  cluster: 'search',
  generated_by: 'bun scripts/search-map.js — do not edit by hand',
  how_to_run: 'bun scripts/nav-replay.js --strict --out <file> --shots <dir> test/nav/search.json && bun scripts/search-map.js --check <file>',
  destinations: out,
}, null, 1) + '\n');
console.log(`search-map: wrote ${out.length} probes to test/nav/search.json — ${kinds.size} of ${Object.keys(CARD_KINDS).length} card kinds`
  + (unprobed.length ? ` (not replayed: ${unprobed.map(k => `${k} — ${NOT_REPLAYED[k]}`).join('; ')})` : ''));
