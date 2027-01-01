/**
 * RelayHQ smoke gate.  Run: bun test/smoke.js
 *
 * Three jobs:
 *   1. The seed loads and is referentially intact — no id pointing at nothing.
 *   2. The design system's invariants hold (every entity hue exists, etc).
 *   3. CONTENT GUARDS that stop known bug classes creeping back in. The big one
 *      is interpolated Tailwind colour classes, which compile to nothing and
 *      shipped broken in v1.
 *
 * Real-browser rendering is a separate gate — see test/render-check.js.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RECORD_MODULES, EXTRA_PROBES, EXCEPTIONS, KNOWN_VIOLATIONS, MAX_CLICKS } from './record-rule.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'src');

let pass = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; return; }
  failures.push(name + (extra ? '  → ' + extra : ''));
}

/* ------------------------------------------------------------------ *
 * Walk sources
 * ------------------------------------------------------------------ */

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (['.js', '.jsx'].includes(extname(full))) out.push(full);
  }
  return out;
}

const files = walk(SRC).map(f => ({ path: f, rel: relative(ROOT, f), text: readFileSync(f, 'utf8') }));
ok('source files found', files.length > 10, `${files.length} files`);

/* ------------------------------------------------------------------ *
 * GUARD — search opens the record it names.
 *
 * Global search opened the right record for 201 of the 517 it indexed while
 * every gate was green (audit 2026-11-27): nothing ran the index against the
 * store. test/search.js does — every record that has a card is found by its
 * name and its key, and its result opens that card. It is imported here so the
 * declared gate command covers it; run it alone for the full list.
 * ------------------------------------------------------------------ */
{
  const { result } = await import('./search.js');
  ok(`search gate (bun test/search.js): ${result.pass} checks`, result.failures.length === 0,
    `${result.failures.length} failed — ${result.failures.slice(0, 3).join(' | ')}`);
}

/* ------------------------------------------------------------------ *
 * GUARD 1 — no interpolated Tailwind colour classes.
 *
 * `bg-${hue}-500` is invisible to Tailwind's scanner and renders unstyled.
 * v1 shipped exactly this in the asset editor. accents.js exists so nobody
 * needs to do it; this guard makes sure nobody does it anyway.
 * ------------------------------------------------------------------ */

const INTERPOLATED_CLASS = /\b(bg|text|border|ring|from|to|via|fill|stroke|divide|outline|shadow|accent|decoration|placeholder)-\$\{/;

/* The same bug wearing a different hat: a Tailwind VARIANT prefix concatenated
 * onto a class value at runtime — `'hover:' + t.text`, `'group-hover:' + c.fg`.
 * The scanner cannot see the result either, so the state silently never renders.
 * This escaped the check above twice, once in a view and once in the design
 * system itself, where a ViewSwitcher hover colour had never worked. */
const CONCATENATED_VARIANT = /['"`](?:group-)?(?:hover|focus|active|disabled|checked|peer-\w+|group-\w+|dark|sm|md|lg|xl):['"`]?\s*\+/;
for (const f of files) {
  if (f.rel.endsWith('scripts/gen-accents.js')) continue;
  const hits = f.text.split('\n')
    .map((line, i) => ({ line, n: i + 1 }))
    .filter(({ line }) => INTERPOLATED_CLASS.test(line) || CONCATENATED_VARIANT.test(line))
    // The guard's own regexes and the doc comments explaining them are allowed.
    .filter(({ line }) => !/eslint|GUARD|never interpolate|do not interpolate|assembled at runtime|NOT `/i.test(line))
    .filter(({ line }) => !/^\s*(\/\/|\*|\/\*)/.test(line));
  ok(`no runtime-built colour class in ${f.rel}`, hits.length === 0,
    hits.map(h => `line ${h.n}: ${h.line.trim().slice(0, 90)}`).join(' | '));
}

/* ------------------------------------------------------------------ *
 * GUARD 2 — views must not hardcode greys; they theme through `t`. `night` is
 * the dark ramp declared in src/index.css (W17.10.14): tokens.js only.
 * ------------------------------------------------------------------ */

const RAW_GREY = /["'`\s](?:bg|text|border)-(?:gray|slate|zinc|neutral|stone|night)-\d{2,3}\b/;
for (const f of files) {
  // tokens.js and accents.js are where greys are ALLOWED to be spelled out.
  if (/src\/ds\/(tokens|accents)\.js$/.test(f.rel)) continue;
  const hits = f.text.split('\n')
    .map((line, i) => ({ line, n: i + 1 }))
    .filter(({ line }) => RAW_GREY.test(line) && !/^\s*(\/\/|\*)/.test(line));
  ok(`no hardcoded grey in ${f.rel}`, hits.length === 0,
    hits.slice(0, 3).map(h => `line ${h.n}: ${h.line.trim().slice(0, 80)}`).join(' | '));
}

/* ------------------------------------------------------------------ *
 * GUARD 2b — controls are RAISED or a WELL, never a 1px outline (W22.1).
 *
 * Phil, 2026-12-28: "lets go ahead and implement them throughout the platform."
 * The retired recipe was a border colour on a control over a card or input
 * fill — `border` + `t.borderLight` — written by hand in each view. This finds
 * it on any control's opening tag, and the same thing as a segmented track. The
 * surfaces are `t.press` / `t.raised` / `t.field` / `t.well` (src/ds/tokens.js);
 * the shadows under them belong to tokens.js, so a view may not name one.
 *
 * What it does not judge: a selected option's accent border, a divider
 * (`border-b`), a card, a checkbox (a span), and the two LIST ROWS below, which
 * are buttons only because the whole row opens its record. (Other rows are a
 * `<div role="button">`, because they hold links of their own; a div is a row.)
 * ------------------------------------------------------------------ */
{
  const OUTLINED_ROWS = [
    ['src/views/Projects.jsx', "openCard(link.type, link.id)"],
    ['src/views/Projects.jsx', "openCard('task', task.id)"],
  ];
  const HELD = /src\/views\/Landing\.jsx$/;   // the pitch page: its own layout, held
  /** Every opening tag that is a control, whole: braces and quotes balanced, so `=>` does not end it. */
  const controlTags = (text) => {
    const out = [];
    for (const m of text.matchAll(/<(button|input|select|textarea|span|div)\b/g)) {
      let depth = 0, quote = null, i = m.index;
      for (; i < text.length; i++) {
        const ch = text[i];
        if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
        else if (depth === 0 && ch === '"') quote = ch;
        else if (depth === 0 && ch === '>') break;
      }
      const tag = text.slice(m.index, i + 1);
      const isControl = !/^<(span|div)/.test(tag) || (/^<span/.test(tag) && /role="button"/.test(tag));
      out.push({ tag, isControl, line: text.slice(0, m.index).split('\n').length });
    }
    return out;
  };
  const outlined = ({ tag, isControl }) => isControl && !/readOnly/.test(tag)
    && /['"\s]border(-2|-dashed)?['"\s]/.test(tag) && /\brounded|CONTROL_R/.test(tag)
    && /\bt\.(border|borderLight|floatBorder|portalInput)\b/.test(tag);
  const outlinedTrack = ({ tag }) => /\binline-flex\b/.test(tag) && /\bp-(0\.5|1|px|\[3px\])\b/.test(tag)
    && /\brounded/.test(tag) && /\bt\.(bgSubtle|bgInput|bgCard)\b/.test(tag);
  /* A bare input — no surface of its own, and a placeholder, so it reads as a field — must sit in a
   * box that is one: the nearest div or span opened before it carries t.field, t.well or t.raised. */
  const BARE_FIELD_OK = ['src/components/CommandPalette.jsx'];   // the palette's head is its field
  const bareFields = (text) => {
    const tags = controlTags(text);
    return tags.filter((x, i) => /^<(input|textarea)/.test(x.tag) && /\bbg-transparent\b/.test(x.tag) && /\bplaceholder=/.test(x.tag)
      && !/\bt\.(field|well|raised)\b/.test(tags.slice(0, i).findLast(y => /^<(div|span)/.test(y.tag))?.tag || ''));
  };
  const oldLook = (text) => controlTags(text).filter(x => outlined(x) || outlinedTrack(x));

  /* The guard on itself: it must know the recipe it exists to stop, and must not flag its replacement. */
  ok('the outlined-control guard recognises the retired recipe, a hand-built track, and nothing in the new one',
    oldLook("<button onClick={() => go()} className={cx('px-2 rounded-lg border', t.bgInput, t.borderLight)}>").length === 1
    && oldLook("<div className={cx('inline-flex gap-0.5 p-0.5 rounded-lg', t.bgSubtle)}>").length === 1
    && oldLook("<button className={cx('px-2 rounded-lg border', t.press)}><div className={cx('inline-flex p-0.5 rounded-lg', t.well)}>").length === 0);

  ok('the bare-field guard finds an input with no well round it, and passes one inside a well',
    bareFields("<div className=\"flex\"><input placeholder=\"Add…\" className={cx('bg-transparent', t.text)} />").length === 1
    && bareFields("<div className={cx('flex border', t.field)}><input placeholder=\"Add…\" className={cx('bg-transparent', t.text)} />").length === 0);

  for (const f of files) {
    if (HELD.test(f.rel)) continue;
    if (!BARE_FIELD_OK.includes(f.rel)) {
      const bare = bareFields(f.text);
      ok(`no typed-in field without a well in ${f.rel} (use t.field on its box)`, bare.length === 0, bare.map(h => `line ${h.line}`).join(', '));
    }
    const hits = oldLook(f.text).filter(x => !OUTLINED_ROWS.some(([rel, mark]) => f.rel === rel && x.tag.includes(mark)));
    ok(`no outlined control in ${f.rel} (use t.press, t.raised, t.field or t.well)`, hits.length === 0,
      hits.slice(0, 3).map(h => `line ${h.line}: ${h.tag.replace(/\s+/g, ' ').slice(0, 110)}`).join(' | '));
    if (!f.rel.startsWith('src/ds/')) {
      ok(`no control shadow named outside the design system in ${f.rel}`, !/\bshadow-(raised|well|primary)\b|\bsoft-(ctl|well|primary|drop)\b/.test(f.text));
    }
  }
  for (const [rel, mark] of OUTLINED_ROWS) {
    ok(`the outlined-row exception still names a row: ${rel} › ${mark}`, files.some(f => f.rel === rel && f.text.includes(mark)));
  }
}

/* ------------------------------------------------------------------ *
 * GUARD 3 — no <form> elements. A stray form submit navigates away and on
 * GitHub Pages that means a blank page.
 * ------------------------------------------------------------------ */

for (const f of files) {
  // Only JSX, not the doc comments that explain the rule.
  const codeLines = f.text.split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l));
  ok(`no <form> element in ${f.rel}`, !/<form[\s>]/.test(codeLines.join('\n')));
}

/* ------------------------------------------------------------------ *
 * GUARD 4 — no component defined inside another component's body.
 *
 * An inner component is a NEW function identity on every parent render, so
 * React unmounts and remounts its whole subtree — losing focus, scroll and
 * local state. v1 was built entirely this way and it was the app's performance
 * ceiling. Components belong at module scope.
 *
 * Heuristic: an INDENTED declaration of a CamelCase name bound to a function.
 * `const Icon = item.icon` (aliasing an existing component) is not matched,
 * because the binding must be a function literal.
 * ------------------------------------------------------------------ */

const NESTED_COMPONENT =
  /^\s+(?:const\s+([A-Z][a-z]\w*)\s*=\s*(?:\(|function|React\.memo|memo\()|function\s+([A-Z][a-z]\w*)\s*\()/;

for (const f of files) {
  const hits = f.text.split('\n')
    .map((line, i) => ({ line, n: i + 1 }))
    .filter(({ line }) => NESTED_COMPONENT.test(line));
  ok(`no nested component definition in ${f.rel}`, hits.length === 0,
    hits.slice(0, 3).map(h => `line ${h.n}: ${h.line.trim().slice(0, 70)}`).join(' | '));
}

/* ------------------------------------------------------------------ *
 * Design system invariants
 * ------------------------------------------------------------------ */

const { ACCENTS, ACCENT_HUES } = await import('../src/ds/accents.js');
const tokens = await import('../src/ds/tokens.js');

ok('accent map covers every declared hue', ACCENT_HUES.every(h => ACCENTS[h]));
ok('every accent answers every role', ACCENT_HUES.every(h => {
  const roles = Object.keys(ACCENTS[h]);
  return roles.length >= 10 && roles.every(r => ACCENTS[h][r].light && ACCENTS[h][r].dark);
}));

const entityHues = Object.entries(tokens.ENTITIES);
ok('entity registry is populated', entityHues.length >= 20, `${entityHues.length} entities`);
for (const [kind, meta] of entityHues) {
  ok(`entity ${kind} uses a real hue`, ACCENT_HUES.includes(meta.hue), meta.hue);
  ok(`entity ${kind} has a label`, !!meta.label);
}

for (const [key, meta] of Object.entries(tokens.STATUS)) {
  ok(`status ${key} uses a real hue`, ACCENT_HUES.includes(meta.hue), meta.hue);
  ok(`status ${key} has a group`, ['open', 'active', 'done', 'closed'].includes(meta.group), meta.group);
}

for (const [key, meta] of Object.entries(tokens.PRIORITY)) {
  ok(`priority ${key} uses a real hue`, ACCENT_HUES.includes(meta.hue));
}

// The thesis is encoded in the colour map: a lesson is a knowledge atom.
ok('lesson shares the knowledge hue (author-once thesis)',
  tokens.ENTITIES.lesson.hue === tokens.ENTITIES.article.hue,
  `${tokens.ENTITIES.lesson.hue} vs ${tokens.ENTITIES.article.hue}`);

ok('theme() answers both modes', !!tokens.theme(true).bg && !!tokens.theme(false).bg);
ok('light and dark differ', tokens.theme(true).bg !== tokens.theme(false).bg);

ok('avatarGradient is deterministic',
  tokens.avatarGradient('Alex Rivera') === tokens.avatarGradient('Alex Rivera'));
ok('initials handles one and two names',
  tokens.initials('Alex Rivera') === 'AR' && tokens.initials('Cher') === 'CH');

/* ------------------------------------------------------------------ *
 * Seed integrity
 * ------------------------------------------------------------------ */

const { buildSeed } = await import('../src/store/seed/index.js');
const { STATE_KEYS } = await import('../src/store/schema.js');
const seed = buildSeed();

for (const key of STATE_KEYS) {
  ok(`seed defines ${key}`, seed[key] !== undefined);
}

/* Ids must be unique WITHIN a collection. Across collections an id may legitimately
 * repeat: `directory` is a superset of `agents` — the same person, one record. */
const dupes = [];
for (const key of STATE_KEYS) {
  if (!Array.isArray(seed[key])) continue;
  const seen = new Set();
  for (const r of seed[key]) {
    if (!r || !r.id) continue;
    if (seen.has(r.id)) dupes.push(`${key}:${r.id}`);
    seen.add(r.id);
  }
}
ok('no duplicate ids within a collection', dupes.length === 0, dupes.slice(0, 5).join(', '));

/* The one cross-collection overlap we DO assert, because code relies on it. */
const agentIds = new Set((seed.agents || []).map(a => a.id));
const dirIds = new Set((seed.directory || []).map(p => p.id));
ok('every agent is in the directory',
  [...agentIds].every(id => dirIds.has(id)),
  [...agentIds].filter(id => !dirIds.has(id)).join(', '));

/* Referential integrity — every id that points somewhere must land. */
const knowledgeIds = new Set((seed.knowledge || []).map(k => k.id));
const subformIds = new Set((seed.subforms || []).map(s => s.id));
const queueIds = new Set((seed.queues || []).map(q => q.id));
const personIds = new Set((seed.directory || []).map(p => p.id));
const locationIds = new Set((seed.locations || []).map(l => l.id));

/* `parent` is handed to the visitor as well as the trail, because two guards
 * below compare a node against the branch it hangs off rather than against the
 * path that reached it. */
function walkCatalog(nodes, fn, trail = [], parent = null) {
  for (const n of nodes || []) {
    fn(n, trail, parent);
    if (n.children) walkCatalog(n.children, fn, [...trail, n.name], n);
  }
}

const catalogProblems = [];
walkCatalog(seed.catalog, (n, trail) => {
  const where = [...trail, n.name].join(' › ');
  if (!['product', 'subcategory', 'item'].includes(n.type)) catalogProblems.push(`${where}: bad type ${n.type}`);
  if (n.type === 'item' && n.children) catalogProblems.push(`${where}: item has children (items are leaves)`);
  for (const id of n.knowledgeIds || []) if (!knowledgeIds.has(id)) catalogProblems.push(`${where}: dangling knowledgeId ${id}`);
  for (const id of n.subformIds || []) if (!subformIds.has(id)) catalogProblems.push(`${where}: dangling subformId ${id}`);
});
ok('catalog is well formed and its references resolve', catalogProblems.length === 0,
  catalogProblems.slice(0, 5).join(' | '));

/* `catalogItemIds` must resolve to ITEMS, not products or subcategories.
 *
 * A product id here is not dangling — it exists — so a plain existence check
 * passes while the link is silently invisible everywhere that matches on items.
 * That is exactly the bug this catches: 34 asset links pointed at products and
 * nothing rendered them. The field name is the contract; enforce it. */
const catalogItemIds = new Set();
const catalogNodeIds = new Set();
walkCatalog(seed.catalog, (n) => {
  catalogNodeIds.add(n.id);
  if (n.type === 'item') catalogItemIds.add(n.id);
});

const wrongLevel = [];
for (const a of seed.assets || []) {
  for (const id of a.catalogItemIds || []) {
    if (catalogItemIds.has(id)) continue;
    wrongLevel.push(`${a.id} → ${id}${catalogNodeIds.has(id) ? ' (a product/subcategory, not an item)' : ' (dangling)'}`);
  }
}
ok('every asset catalogItemIds entry resolves to a catalog ITEM',
  wrongLevel.length === 0, wrongLevel.slice(0, 5).join(' | '));

const refProblems = [];
for (const sf of seed.subforms || []) {
  if (sf.routing?.queueId && !queueIds.has(sf.routing.queueId)) refProblems.push(`subform ${sf.id}: dangling queue ${sf.routing.queueId}`);
  if (!Array.isArray(sf.fields)) refProblems.push(`subform ${sf.id}: no fields array`);
}
for (const a of seed.assets || []) {
  if (a.locationId && !locationIds.has(a.locationId)) refProblems.push(`asset ${a.id}: dangling location ${a.locationId}`);
  if (a.assignedToId && !personIds.has(a.assignedToId)) refProblems.push(`asset ${a.id}: dangling person ${a.assignedToId}`);
}
for (const c of seed.courses || []) {
  for (const m of c.modules || []) {
    for (const l of m.lessonIds || []) {
      if (!knowledgeIds.has(l)) refProblems.push(`course ${c.id}: dangling lesson ${l}`);
    }
  }
}
ok('cross-collection references resolve', refProblems.length === 0, refProblems.slice(0, 6).join(' | '));

/**
 * Whether an identity-provider mapping row may point at `field` (m-users, round three F5):
 * a built-in person field, or `custom.<key>` naming a field that is defined, not archived,
 * and placed on `person`. Module scope so the m-users block at the end can test the rule itself.
 */
function personMappingTargetOk(state, field, builtIns) {
  const customKey = String(field || '').startsWith('custom.') ? field.slice(7) : null;
  if (!customKey) return builtIns.has(field);
  const def = (state.fieldDefs || []).find(d => d.key === customKey);
  return !!def && !def.archived && (state.fieldPlacements || []).some(p => p.fieldId === def.id && p.kind === 'person');
}

/* W17.10.16 (L3): the demo's department list must show at least one row that can
 * be renamed and deleted — a department no directory supplies. Every department a
 * synced person carries is locked, so without one the list is all locks. */
{
  const CL = await import('../src/lib/choiceLists.js');
  const depts = CL.listEntries(seed, 'department');
  const free = depts.filter(d => !CL.directorySupplying(seed, 'department', d.id));
  ok('at least one seeded department is not supplied by a directory, so the list has a row that edits',
    free.length > 0 && free.every(d => !CL.deleteRefusal(seed, 'department', d.id)),
    `${depts.length} departments, none free: ${depts.map(d => d.name).join(', ')}`);
}

/* ------------------------------------------------------------------ *
 * GUARD — a person is a record, and a record says where it came from.
 *
 * Users (2026-11-28). Phil: "a card showing the information that has been
 * manually/bulk imported or synced over from an IDP… there will need to be a
 * SAML/SCIM identity sync functionality."
 *
 * Three ways this rots, each one a card that states a source it cannot stand
 * behind: a person pointing at an import or a provider that is not there; the
 * two copies of one member of staff (`agents`, `directory`) disagreeing about
 * who keeps them; and a sync or an import that writes something other than the
 * plan it showed. The rules are pure functions in src/lib/identity.js so all of
 * it runs here, without a browser. THERE IS NO BACKEND: the last guards hold
 * the module to saying so.
 * ------------------------------------------------------------------ */
{
  const IDSEED = await import('../src/store/seed/identity.js');
  const ID = await import('../src/lib/identity.js');
  const { PERSON_SOURCES, PERSON_STATUSES, PERSON_ROLES, PERSON_FIELDS, JOINER_ID } = IDSEED;

  const everyone = [...(seed.directory || []), ...(seed.contacts || [])];
  const providerById = new Map((seed.identityProviders || []).map(x => [x.id, x]));
  const importById = new Map((seed.peopleImports || []).map(x => [x.id, x]));
  const everyoneIds = new Set(everyone.map(x => x.id));

  const origin = [];
  for (const who of everyone) {
    if (!PERSON_STATUSES.includes(who.status)) origin.push(`${who.id}: status ${who.status}`);
    if (!PERSON_SOURCES.includes(who.source)) origin.push(`${who.id}: source ${who.source}`);
    if ((seed.directory || []).includes(who) && !PERSON_ROLES.includes(who.role || 'employee')) origin.push(`${who.id}: role ${who.role}, not one of the four`);
    if (!who.createdAt) origin.push(`${who.id}: no createdAt`);
    if (who.source === 'idp' && (!providerById.has(who.idpId) || !who.externalId || !who.linkedAt || !who.syncedAt)) {
      origin.push(`${who.id}: synced, with no provider, id or dates behind it`);
    }
    if (who.source !== 'idp' && (who.idpId || who.externalId)) origin.push(`${who.id}: not synced, yet carries a directory id`);
    if (who.source === 'import' && !importById.has(who.importId)) origin.push(`${who.id}: imported from ${who.importId}, which is not an import`);
    if (who.importId && !(importById.get(who.importId)?.createdIds || []).includes(who.id)) origin.push(`${who.id}: its import does not list it`);
    if (who.source === 'manual' && !dirIds.has(who.createdById)) origin.push(`${who.id}: entered by hand by ${who.createdById}, who is nobody`);
    if (who.managerId && !dirIds.has(who.managerId)) origin.push(`${who.id}: dangling manager ${who.managerId}`);
  }
  ok('every person carries a status and a source, and the source resolves', origin.length === 0, origin.slice(0, 5).join(' | '));
  ok('all three sources are in the sample, for staff or for customers',
    PERSON_SOURCES.every(src => everyone.some(who => who.source === src)));

  const twice = (seed.agents || []).filter((agent) => {
    const row = (seed.directory || []).find(x => x.id === agent.id);
    return !row || ['status', 'source', 'idpId', 'externalId', 'importId', 'linkedAt', 'syncedAt'].some(k => agent[k] !== row[k]);
  });
  ok('an agent and their directory row agree about where the person came from', twice.length === 0, twice.map(x => x.id).join(', '));
  ok('the signed-in user carries the same origin as their directory row',
    ['status', 'source', 'idpId', 'externalId'].every(k => seed.currentUser[k] === (seed.directory || []).find(x => x.id === seed.currentUser.id)?.[k]));

  const externalIds = everyone.map(x => x.externalId).filter(Boolean);
  ok('no two people share a directory id', new Set(externalIds).size === externalIds.length);

  const importProblems = [];
  for (const imp of seed.peopleImports || []) {
    if (!dirIds.has(imp.byId)) importProblems.push(`${imp.id}: run by ${imp.byId}`);
    for (const id of [...imp.createdIds, ...imp.updatedIds]) {
      if (!everyoneIds.has(id)) importProblems.push(`${imp.id}: lists ${id}, who is nobody`);
    }
    for (const id of imp.createdIds) {
      const who = everyone.find(x => x.id === id);
      if (who && who.importId !== imp.id) importProblems.push(`${imp.id}: claims ${id}, who points elsewhere`);
      if (who && ID.isContact(who) !== (imp.audience === 'external')) importProblems.push(`${imp.id}: ${id} is the wrong kind of person for this import`);
    }
    if (imp.rows !== imp.createdIds.length + imp.updatedIds.length + imp.skipped.length) importProblems.push(`${imp.id}: its rows do not add up`);
  }
  ok('every bulk import names real people who point back at it', importProblems.length === 0, importProblems.slice(0, 5).join(' | '));

  const fieldNames = new Set(PERSON_FIELDS.map(f => f.field));
  const providerProblems = [];
  for (const prov of seed.identityProviders || []) {
    const rows = prov.scim?.mapping || [];
    for (const m of rows) {
      if (!personMappingTargetOk(seed, m.field, fieldNames)) providerProblems.push(`${prov.id}: maps onto ${m.field}, which is not a person field`);
      if (!['idp', 'relayhq'].includes(m.owner)) providerProblems.push(`${prov.id}: ${m.field} is owned by ${m.owner}`);
    }
    if (new Set(rows.map(m => m.field)).size !== rows.length) providerProblems.push(`${prov.id}: a field is mapped twice`);
    if (new Set(rows.map(m => m.attribute)).size !== rows.length) providerProblems.push(`${prov.id}: an attribute is mapped twice`);
    if (!dirIds.has(prov.connectedById)) providerProblems.push(`${prov.id}: connected by ${prov.connectedById}`);
    /* A masked field needs the tail and the date. The token itself has no business in a seed. */
    const kept = Object.keys(prov.scim?.token || {}).sort().join();
    if (kept !== 'issuedAt,issuedById,last4' || String(prov.scim.token.last4).length !== 4) providerProblems.push(`${prov.id}: the token stores ${kept}`);
    for (const key of ['spEntityId', 'acsUrl', 'metadataUrl', 'idpEntityId', 'ssoUrl']) {
      if (!/^https:\/\/[a-z0-9.-]+\.example\//.test(prov.saml?.[key] || '')) providerProblems.push(`${prov.id}: saml.${key} is not on a reserved .example host`);
    }
    if (!/^https:\/\/[a-z0-9.-]+\.example\//.test(prov.scim?.baseUrl || '')) providerProblems.push(`${prov.id}: scim.baseUrl is not on a reserved .example host`);
  }
  ok('the identity provider maps real fields and stores no token', providerProblems.length === 0, providerProblems.slice(0, 5).join(' | '));

  /* W17.10.15 — a directory never sets a role. Phil, 2026-12-12: "Role and Perm
   * assignments stay in our platform only." Somebody with rights in the directory
   * must not be able to make themselves an Administrator here, so no provider in
   * the seed carries a group → role mapping, a default role, or an attribute
   * mapped onto the role. */
  const roleMappings = [];
  for (const prov of seed.identityProviders || []) {
    const scim = prov.scim || {};
    if ('defaultRole' in scim) roleMappings.push(`${prov.id}: scim.defaultRole`);
    if ('groups' in scim) roleMappings.push(`${prov.id}: scim.groups`);
    for (const [k, v] of Object.entries(scim)) if (/role/i.test(k)) roleMappings.push(`${prov.id}: scim.${k}`);
    for (const m of scim.mapping || []) if (/role/i.test(m.field || '')) roleMappings.push(`${prov.id}: ${m.attribute} is mapped onto ${m.field}`);
    if (/"role"\s*:/.test(JSON.stringify(prov))) roleMappings.push(`${prov.id}: a "role" key somewhere in the record`);
  }
  ok('no identity provider carries a role mapping or a default role (W17.10.15)', roleMappings.length === 0, roleMappings.join(' | '));

  const waitingProblems = [];
  for (const ch of seed.identityChanges || []) {
    const prov = providerById.get(ch.providerId);
    if (!prov) { waitingProblems.push(`${ch.id}: provider ${ch.providerId}`); continue; }
    for (const attribute of Object.keys(ch.attributes || {})) {
      if (!(prov.scim.mapping || []).some(m => m.attribute === attribute)) waitingProblems.push(`${ch.id}: ${attribute} is not in the mapping`);
    }
    const who = (seed.directory || []).find(x => x.id === ch.personId);
    if (ch.kind === 'create') {
      if (who) waitingProblems.push(`${ch.id}: the joiner is already in the directory`);
      if (ID.personByEmail(seed, ch.attributes.userName)) waitingProblems.push(`${ch.id}: the joiner's email is taken`);
      if (externalIds.includes(ch.externalId)) waitingProblems.push(`${ch.id}: the joiner's directory id is taken`);
    } else if (!who || who.externalId !== ch.externalId || who.idpId !== ch.providerId) {
      waitingProblems.push(`${ch.id}: ${ch.personId} is not the synced person with id ${ch.externalId}`);
    }
  }
  ok('every change waiting at the provider can be applied to this seed', waitingProblems.length === 0, waitingProblems.slice(0, 5).join(' | '));
  ok('a joiner, a change and a leaver are waiting',
    ['create', 'update', 'deactivate'].every(k => (seed.identityChanges || []).some(ch => ch.kind === k && ch.state === 'waiting')));

  const logProblems = (seed.syncRuns || []).flatMap(run => [
    ...(providerById.has(run.providerId) ? [] : [`${run.id}: provider`]),
    ...(run.byId && !dirIds.has(run.byId) ? [`${run.id}: by ${run.byId}`] : []),
    ...run.entries.filter(e => !dirIds.has(e.personId)).map(e => `${run.id}: ${e.personId}`),
  ]);
  ok('every line of the sync log names a real person', logProblems.length === 0, logProblems.slice(0, 5).join(' | '));

  /* ---- what a sync does ---- */
  const PROVIDER = (seed.identityProviders || [])[0]?.id;
  const opts = { now: '2026-08-16T09:05:00.000Z', byId: 'usr-admin', runId: 'syn-under-test' };
  const { state: synced, run } = ID.applySync(seed, PROVIDER, opts);
  const leaver = (seed.identityChanges || []).find(ch => ch.kind === 'deactivate')?.personId;
  const mover = (seed.identityChanges || []).find(ch => ch.kind === 'update')?.personId;
  const inDir = (st, id) => (st.directory || []).find(x => x.id === id);

  ok('a sync creates the joiner, updates the mover and deactivates the leaver — three people, and no fourth',
    run.entries.map(e => e.kind).join() === 'created,updated,deactivated'
    && synced.directory.length === seed.directory.length + 1
    && synced.directory.filter((x, i) => i < seed.directory.length && JSON.stringify({ ...x, syncedAt: 0 }) !== JSON.stringify({ ...seed.directory[i], syncedAt: 0 })).length === 2,
    run.entries.map(e => `${e.kind} ${e.personId}`).join(', '));
  const joiner = inDir(synced, JOINER_ID);
  ok('the joiner arrives synced, with her manager and her site read through the mapping',
    !!joiner && joiner.source === 'idp' && joiner.idpId === PROVIDER && !!joiner.externalId
    && dirIds.has(joiner.managerId) && locationIds.has(joiner.locationId) && joiner.status === 'active',
    JSON.stringify(joiner));
  ok('the mover takes the directory’s title, in `agents` as well as `directory`',
    inDir(synced, mover).title !== inDir(seed, mover).title
    && (synced.agents || []).find(x => x.id === mover).title === inDir(synced, mover).title);
  ok('the leaver is deprovisioned, and the record is kept',
    inDir(synced, leaver).status === 'deprovisioned' && inDir(synced, leaver).statusBy === PROVIDER
    && (synced.agents || []).find(x => x.id === leaver).status === 'deprovisioned');
  ok('DEPROVISIONING MOVES NOTHING — every unit, ticket, task and queue still names the leaver',
    ['assets', 'tickets', 'tasks', 'queues', 'enrollments', 'approvals', 'organizations'].every(k => synced[k] === seed[k])
    && ID.stillAttached(synced, leaver).total > 0
    && run.entries.find(e => e.kind === 'deactivated').still.length === ID.stillAttached(synced, leaver).total,
    ID.stillAttached(synced, leaver).parts.join(' · '));
  ok('a sync writes its log and takes the changes off the waiting list',
    synced.syncRuns.length === seed.syncRuns.length + 1 && ID.waitingChanges(synced, PROVIDER).length === 0
    && synced.identityProviders[0].scim.lastSyncAt === opts.now);
  const again = ID.applySync(synced, PROVIDER, { ...opts, runId: 'syn-again' });
  ok('a second sync finds nothing waiting and changes nobody',
    again.run.entries.length === 0 && again.state.directory.length === synced.directory.length);
  ok('a sync does not mutate the state it was given',
    inDir(seed, leaver).status === 'active' && !inDir(seed, JOINER_ID) && seed.identityChanges.every(ch => ch.state === 'waiting'));

  /* ---- who owns a field ---- */
  const keepTitle = {
    ...seed,
    identityProviders: seed.identityProviders.map(x => ({
      ...x, scim: { ...x.scim, mapping: x.scim.mapping.map(m => (m.field === 'title' ? { ...m, owner: 'relayhq' } : m)) },
    })),
  };
  ok('a field the provider owns is managed on the card; one RelayHQ keeps is not',
    ID.managerOfField(seed, inDir(seed, mover), 'title')?.id === PROVIDER
    && ID.managerOfField(seed, inDir(seed, mover), 'phone') === null
    && ID.managerOfField(keepTitle, inDir(seed, mover), 'title') === null
    && everyone.filter(x => x.source !== 'idp').every(x => ID.managerOfField(seed, x, 'title') === null));
  ok('a sync does not overwrite a field RelayHQ keeps, and says so',
    ID.planSync(keepTitle, PROVIDER).find(st => st.change.kind === 'update').action === 'skip'
    && inDir(ID.applySync(keepTitle, PROVIDER, opts).state, mover).title === inDir(seed, mover).title);
  const typedFirst = {
    ...seed,
    directory: [...seed.directory, { id: 'usr-typed-first', name: 'A. Rahman', email: 'AISHA.R@northwind.example', kind: 'employee', status: 'active', source: 'manual', title: 'Designer' }],
  };
  const taken = ID.applySync(typedFirst, PROVIDER, opts);
  ok('somebody typed in before the directory sent them is taken over by email, not made twice',
    taken.state.directory.length === typedFirst.directory.length && !inDir(taken.state, JOINER_ID)
    && inDir(taken.state, 'usr-typed-first').source === 'idp' && inDir(taken.state, 'usr-typed-first').name === 'Aisha Rahman'
    && taken.run.entries[0].kind === 'linked');

  /* ---- what an import does ---- */
  const staffEmail = (id) => inDir(seed, id).email;
  const unsynced = (seed.directory || []).find(x => x.source === 'import');
  const hand = (seed.directory || []).find(x => x.source === 'manual');
  const managed = inDir(seed, mover);
  const customer = (seed.contacts || [])[0];
  const csv = [
    'Name,E-mail,Job Title,Department,Manager Email,Location,Phone,Shoe size',
    `"Kobayashi, Hana",hana.k@northwind.example,Payroll Analyst,Finance,${staffEmail('usr-michael')},Chicago HQ,`,
    `${unsynced.name},${unsynced.email},A new title,,,,`,
    `${managed.name},${managed.email},A title the directory does not agree with,,,,`,
    `${hand.name},${hand.email},${hand.title},,,,`,
    ',nobody@northwind.example,Analyst,,,,',
    'No Email,,Analyst,,,,',
    'Bad Email,not-an-address,Analyst,,,,',
    'Hana Again,HANA.K@northwind.example,Analyst,,,,',
    `${customer.name},${customer.email},Buyer,,,,`,
    'Lost Manager,lost.m@northwind.example,Analyst,Finance,ghost@northwind.example,Atlantis,',
  ].join('\r\n');
  const parsed = ID.parseCsv(csv);
  const plan = ID.planImport(seed, parsed, 'internal');
  const verdict = (line) => plan.rows.find(r => r.line === line);
  ok('an import reads headings people actually type, a quoted cell, and names the column it ignored',
    parsed.error === null && parsed.rows.length === 10 && parsed.rows[0].cells.name === 'Kobayashi, Hana'
    && parsed.unknown.join() === 'Shoe size' && ID.parseCsv('name\temail\nA B\ta@b.example').rows[0].cells.email === 'a@b.example'
    && !!ID.parseCsv('first,last\nA,B').error);
  ok('an import previews create, update and skip — and every skip says why',
    plan.counts.create === 2 && plan.counts.update === 1 && plan.counts.skip === 7
    && verdict(2).verdict === 'create' && verdict(3).verdict === 'update' && verdict(11).verdict === 'create'
    && plan.rows.filter(r => r.verdict === 'skip').every(r => !!r.reason),
    plan.rows.map(r => `${r.line}:${r.verdict}`).join(' '));
  ok('an import cannot overwrite a field the directory owns',
    verdict(4).verdict === 'skip' && /owns Title/.test(verdict(4).reason) && verdict(4).ignored.length === 1);
  ok('an empty cell never erases a value, and an identical row is skipped',
    verdict(3).changes.length === 1 && verdict(3).changes[0].field === 'title' && verdict(5).verdict === 'skip');
  ok('a customer is not imported as staff, and a repeated email is taken once',
    /customer contact/.test(verdict(10).reason) && /Same email as row 2/.test(verdict(9).reason));
  ok('a manager or a site that is not here is left out and noted, not invented',
    verdict(11).notes.length === 2 && verdict(11).fields.managerId === undefined && verdict(11).fields.locationId === undefined);
  let minted = 0;
  const imported = ID.applyImport(seed, plan, {
    audience: 'internal', name: 'under-test.csv', now: opts.now, byId: 'usr-admin', importId: 'imp-under-test',
    makeId: (prefix) => `${prefix}-minted-${++minted}`,
  });
  const fresh = inDir(imported.state, 'usr-minted-1');
  ok('applying an import writes the plan it showed, and marks who it created as imported',
    imported.state.directory.length === seed.directory.length + 2
    && fresh.source === 'import' && fresh.importId === 'imp-under-test' && fresh.managerId === 'usr-michael' && locationIds.has(fresh.locationId)
    && inDir(imported.state, unsynced.id).title === 'A new title' && inDir(imported.state, unsynced.id).source === 'import'
    && inDir(imported.state, unsynced.id).lastImportId === 'imp-under-test'
    && inDir(imported.state, managed.id).title === managed.title
    && imported.record.createdIds.length === 2 && imported.record.updatedIds.length === 1 && imported.record.skipped.length === 7
    && imported.record.rows === 10);
  const contactsPlan = ID.planImport(seed, ID.parseCsv([
    'name,email,organisation,title',
    `New Contact,new.c@${seed.organizations.find(o => o.id === customer.orgId).domain},,Buyer`,
    'Nowhere Person,n.p@nowhere.example,Nowhere Ltd,Buyer',
    `${inDir(seed, 'usr-lisa').name},${staffEmail('usr-lisa')},,Lead`,
  ].join('\n')), 'external');
  ok('a contact’s organisation is read from the file or the email domain, and never invented',
    contactsPlan.rows[0].verdict === 'create' && contactsPlan.rows[0].fields.orgId === customer.orgId
    && contactsPlan.rows[1].verdict === 'skip' && /Nowhere Ltd/.test(contactsPlan.rows[1].reason)
    && contactsPlan.rows[2].verdict === 'skip' && /member of staff/.test(contactsPlan.rows[2].reason));
  ok('no import ever names the operator as a customer organisation',
    ID.planImport(seed, ID.parseCsv(`name,email,organisation\nX Y,x.y@elsewhere.example,${seed.organizations.find(o => o.id === seed.settings.selfOrgId).name}`), 'external').rows[0].verdict === 'skip');

  /* ---- a person typed in ---- */
  ok('a draft needs a name, a real email nobody has, and — for a customer — an organisation',
    !!ID.draftProblem(seed, { name: '', email: 'a@b.example' }, false)
    && !!ID.draftProblem(seed, { name: 'A', email: 'nope' }, false)
    && !!ID.draftProblem(seed, { name: 'A', email: hand.email.toUpperCase() }, false)
    && !!ID.draftProblem(seed, { name: 'A', email: 'a@b.example' }, true)
    && ID.draftProblem(seed, { name: 'A', email: 'a@b.example', orgId: customer.orgId }, true) === null);
  const typed = ID.personFromDraft({ name: ' A B ', email: 'a@b.example' }, { external: false, id: 'usr-x', now: opts.now, byId: 'usr-admin' });
  ok('a person typed in is marked as entered by hand, by whom and when',
    typed.source === 'manual' && typed.createdById === 'usr-admin' && typed.createdAt === '2026-08-16' && typed.status === 'active' && typed.name === 'A B');

  /* ---- the files themselves ---- */
  const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const usersFile = files.find(f => f.rel === 'src/views/Users.jsx');
  const rulesFile = files.find(f => f.rel === 'src/lib/identity.js');
  const seedFile = files.find(f => f.rel === 'src/store/seed/identity.js');
  const usersSrc = strip(usersFile?.text || '');
  ok('Users.jsx exports PersonCard, marked for the frame, and answers for a missing person',
    /export function PersonCard\(\{ id, onClose \}\)/.test(usersSrc)
    && (usersSrc.match(/<Modal\s+record\b/g) || []).length === 2 && /<CardMissing kind="person"/.test(usersSrc),
    'the registry mounts PersonCard by name; the record and the draft are the two frames marked `record`');
  ok('Users.jsx opens people with openCard', /openCard\('person', /.test(usersSrc));
  const usersMoves = [...usersSrc.matchAll(/navigate\(([^)]*)\)/g)].map(m => m[1].split(',')[0].trim());
  ok('every navigate() in Users.jsx stays in Users', usersMoves.length > 0 && usersMoves.every(arg => arg === "'users'"), usersMoves.join(' '));
  ok('the person card’s note is submitted, never saved as it is typed',
    /<NoteField/.test(usersSrc) && !/notes: e\.target\.value/.test(usersSrc));
  ok('other people named in Users are links to their card', /<PersonLink id=\{person\.managerId\}/.test(usersSrc));
  ok('a customer’s organisation is a link only when the multi-company layer is on',
    /if \(multiCompany\) \{[\s\S]{0,400}kind="company"/.test(usersSrc)
    && [...usersSrc.matchAll(/kind="company"/g)].length === [...usersSrc.matchAll(/multiCompany\s*(\?|\) \{)[\s\S]{0,400}?kind="company"/g)].length);
  const network = /\bfetch\s*\(|XMLHttpRequest|new WebSocket|sendBeacon|EventSource|import\(\s*['"]https?:/;
  ok('NOTHING IN USERS REACHES A NETWORK — a sync is the rules applied to the store',
    !network.test(usersSrc) && !network.test(strip(rulesFile?.text || '')),
    'src/views/Users.jsx and src/lib/identity.js must not open a connection');
  ok('the identity sync page says it is a prototype and that nothing is contacted',
    /nothing on this page contacts an identity provider/.test(usersFile?.text || '') && /No request was sent anywhere/.test(usersFile?.text || ''));
  ok('a copy control reports success only when the clipboard took it',
    /await navigator\.clipboard\.writeText\(value\); setState\('copied'\)/.test(usersSrc) && /catch \{ setState\('failed'\); \}/.test(usersSrc));
  const vendors = /\b(okta|entra|azure ?ad|active directory|onelogin|ping ?identity|pingfederate|jumpcloud|auth0|google workspace|workday|bamboohr)\b/i;
  ok('the sample identity provider is not a real vendor',
    [usersFile, rulesFile, seedFile].every(f => f && !vendors.test(f.text)));
}

/* ------------------------------------------------------------------ *
 * THE COMPANY DIMENSION.
 *
 * A company is an `organizations` row with a nullable `parentId` — no
 * `tenants` collection, no partition key. Northwind Systems is a REAL ROW, the
 * one with no parent, and `settings.selfOrgId` points at it.
 *
 * Every one of these guards defends a specific way the model can rot into the
 * thing it replaced: two roots is two operators, a grandchild is a hierarchy
 * nobody designed screens for, a record with no company is the `isExternal`
 * flag coming back, and a grant with no signatory is a permission asserted from
 * nowhere.
 * ------------------------------------------------------------------ */

const { ORG_SCOPED_COLLECTIONS } = await import('../src/store/seed/companies.js');
const orgRows = seed.organizations || [];
const orgIds = new Set(orgRows.map(o => o.id));

ok('settings.selfOrgId resolves to a company',
  !!seed.settings?.selfOrgId && orgIds.has(seed.settings.selfOrgId),
  `selfOrgId = ${seed.settings?.selfOrgId}`);

const roots = orgRows.filter(o => o.parentId == null);
ok('exactly one company has no parent',
  roots.length === 1,
  `${roots.length} roots: ${roots.map(o => o.id).join(', ')}`);

ok('the company with no parent IS the operator',
  roots.length === 1 && roots[0].id === seed.settings?.selfOrgId,
  `root ${roots[0]?.id} vs selfOrgId ${seed.settings?.selfOrgId}`);

/* THE DEPTH GUARD. Children never see each other and no child has a child, so
 * every non-root company hangs directly off the operator. A grandchild would
 * make "what can this company see" a recursive question, and nothing in the
 * design answers it. */
const grandchildren = orgRows.filter(o => o.parentId != null && o.parentId !== roots[0]?.id);
ok('no company has a child of its own — the tree is exactly one deep',
  grandchildren.length === 0,
  grandchildren.map(o => `${o.id} → ${o.parentId}`).join(', '));

const danglingParents = orgRows.filter(o => o.parentId != null && !orgIds.has(o.parentId));
ok('every parentId resolves', danglingParents.length === 0,
  danglingParents.map(o => `${o.id} → ${o.parentId}`).join(', '));

/* THE OPERATOR HAS NO PLAN, and that is load-bearing rather than cosmetic.
 * `resolveSlaPolicy()` matches an SLA policy on `org.plan`, so the moment the
 * operator's own row carries one, backfilling `orgId` onto the twelve internal
 * tickets moves them off the internal clock and every seeded SLA outcome
 * changes. Measured before and after the backfill: 6 breaching, 1 at risk,
 * 3 paused, 5 stopped, 8 within target. */
ok('the operator carries no plan, so an internal ticket cannot take a customer clock',
  roots[0] && roots[0].plan == null,
  `plan = ${JSON.stringify(roots[0]?.plan)}`);

/* IDENTITY IS A FIELD, NOT A HASH. Run on the real names the shared gradient
 * helper collides two of these five companies on one colour and gets three
 * monograms wrong, so `abbr` and `hue` are hand-assigned and guarded unique. */
const identityProblems = [];
const hueSeen = new Map();
for (const o of orgRows) {
  if (!o.abbr) identityProblems.push(`${o.id}: no abbr`);
  if (!o.hue) identityProblems.push(`${o.id}: no hue`);
  else if (!ACCENT_HUES.includes(o.hue)) identityProblems.push(`${o.id}: hue ${o.hue} is not an accent`);
  const key = `${o.parentId || 'root'}:${o.hue}`;
  if (hueSeen.has(key)) identityProblems.push(`${o.id} and ${hueSeen.get(key)} share hue ${o.hue}`);
  hueSeen.set(key, o.id);
}
ok('every company carries a hand-assigned monogram and a hue unique among its siblings',
  identityProblems.length === 0, identityProblems.slice(0, 5).join(' | '));

/* THE GRANT IS THE CHILD'S CONSENT, so it lives on the child's own row and it
 * is stamped with somebody who could actually give it. Four record types, four
 * rungs, a contact AT THAT COMPANY and a date. */
const GRANT_TYPES = ['tickets', 'projects', 'estate', 'catalog'];
const GRANT_LEVELS = ['none', 'count', 'read', 'work'];
const contactsByOrg = new Map();
for (const c of seed.contacts || []) {
  if (!contactsByOrg.has(c.orgId)) contactsByOrg.set(c.orgId, new Set());
  contactsByOrg.get(c.orgId).add(c.id);
}
const grantProblems = [];
for (const o of orgRows) {
  if (o.parentId == null) {
    /* The operator does not grant itself access to its own records. A full set
     * of `work` rungs stamped by nobody would be a lie in the shape of a fact. */
    if (o.grants != null) grantProblems.push(`${o.id}: the operator carries grants`);
    continue;
  }
  if (!o.grants) { grantProblems.push(`${o.id}: no grants`); continue; }
  for (const type of GRANT_TYPES) {
    const cell = o.grants[type];
    if (!cell) { grantProblems.push(`${o.id}.${type}: missing`); continue; }
    if (!GRANT_LEVELS.includes(cell.level)) grantProblems.push(`${o.id}.${type}: rung ${cell.level}`);
    if (!cell.by) grantProblems.push(`${o.id}.${type}: nobody granted it`);
    else if (!(contactsByOrg.get(o.id) || new Set()).has(cell.by)) {
      grantProblems.push(`${o.id}.${type}: granted by ${cell.by}, who is not at ${o.id}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}/.test(cell.at || '')) grantProblems.push(`${o.id}.${type}: no date`);
  }
  const extra = Object.keys(o.grants).filter(k => !GRANT_TYPES.includes(k));
  if (extra.length) grantProblems.push(`${o.id}: unknown grant row ${extra.join(', ')}`);
}
ok('every client grant names a rung, the contact who agreed to it and the date',
  grantProblems.length === 0, grantProblems.slice(0, 6).join(' | '));

/* EVERY RECORD LANDS IN EXACTLY ONE COMPANY. This is the guard that lets
 * `isExternal` be derived instead of stored: a record with no company is the
 * old flag coming back in a new spelling. */
const orgScopeProblems = [];
for (const key of ORG_SCOPED_COLLECTIONS) {
  const rows = seed[key];
  if (!Array.isArray(rows)) { orgScopeProblems.push(`${key}: not a collection`); continue; }
  for (const r of rows) {
    if (!r.orgId) orgScopeProblems.push(`${key}:${r.id} has no company`);
    else if (typeof r.orgId !== 'string') orgScopeProblems.push(`${key}:${r.id} carries more than one company`);
    else if (!orgIds.has(r.orgId)) orgScopeProblems.push(`${key}:${r.id} → ${r.orgId} (dangling)`);
  }
}
ok('every record in the nine record collections carries one company that resolves',
  orgScopeProblems.length === 0, orgScopeProblems.slice(0, 6).join(' | '));

/* The stored flag and the derivation must agree while both exist. A ticket
 * flagged external whose company is the operator's own is the exact
 * contradiction this model was built to remove. */
const flagDrift = (seed.tickets || []).filter(
  tk => !!tk.isExternal !== (tk.orgId !== seed.settings?.selfOrgId));
ok('no ticket\'s isExternal flag disagrees with its company',
  flagDrift.length === 0, flagDrift.slice(0, 5).map(t => t.key).join(', '));

/* A PROPOSAL LINE REFERENCES A SERVICE ITEM. It never copies one — Rule 0
 * applied to money. `priceAtSend` is the term of the offer, so it may differ
 * from the item's current price, but the item itself has to be there. */
const serviceItemIds = new Set((seed.serviceItems || []).map(i => i.id));
const contactIds = new Set((seed.contacts || []).map(c => c.id));
const proposalProblems = [];
for (const p of seed.proposals || []) {
  if (!orgIds.has(p.orgId)) proposalProblems.push(`${p.id}: dangling company ${p.orgId}`);
  if (!['draft', 'sent', 'accepted', 'declined'].includes(p.status)) proposalProblems.push(`${p.id}: status ${p.status}`);
  if (!contactIds.has(p.contactId)) proposalProblems.push(`${p.id}: dangling contact ${p.contactId}`);
  if (!personIds.has(p.ownerId)) proposalProblems.push(`${p.id}: dangling owner ${p.ownerId}`);
  if (!Array.isArray(p.lines) || p.lines.length === 0) proposalProblems.push(`${p.id}: no lines`);
  let once = 0, monthly = 0;
  for (const line of p.lines || []) {
    if (!serviceItemIds.has(line.serviceItemId)) {
      proposalProblems.push(`${p.id}: dangling service item ${line.serviceItemId}`);
      continue;
    }
    if (line.recurrence === 'monthly') monthly += line.priceAtSend * line.qty;
    else if (line.recurrence == null) once += line.priceAtSend * line.qty;
  }
  /* The totals are STORED, because they are what the document said. So they
   * have to be checked, or a stored total drifts from the lines it claims. */
  if (once !== p.subtotal) proposalProblems.push(`${p.id}: subtotal ${p.subtotal} but lines make ${once}`);
  if (monthly !== p.recurringTotal) proposalProblems.push(`${p.id}: recurring ${p.recurringTotal} but lines make ${monthly}`);
}
ok('every proposal line resolves to a service item and every total matches its lines',
  proposalProblems.length === 0, proposalProblems.slice(0, 6).join(' | '));

/* A TIME ENTRY REACHES ITS COMPANY THROUGH ITS TICKET, which is why it has no
 * `orgId` of its own: the hours a client is shown and the ticket they were
 * booked against can never disagree if there is only one answer. */
const ticketIds = new Set((seed.tickets || []).map(t => t.id));
const contractIds = new Set((seed.contracts || []).map(c => c.id));
const timeProblems = [];
for (const e of seed.timeEntries || []) {
  if (!ticketIds.has(e.ticketId)) timeProblems.push(`${e.id}: dangling ticket ${e.ticketId}`);
  if (!personIds.has(e.personId)) timeProblems.push(`${e.id}: dangling person ${e.personId}`);
  if (!(Number.isFinite(e.minutes) && e.minutes > 0)) timeProblems.push(`${e.id}: minutes ${e.minutes}`);
  if (typeof e.billable !== 'boolean') timeProblems.push(`${e.id}: billable is not a boolean`);
  if (e.contractId && !contractIds.has(e.contractId)) timeProblems.push(`${e.id}: dangling contract ${e.contractId}`);
  if (e.orgId) timeProblems.push(`${e.id}: carries its own company — it must derive through its ticket`);
}
ok('every time entry books against a real ticket, person and agreement',
  timeProblems.length === 0, timeProblems.slice(0, 6).join(' | '));
ok('the seed carries enough tracked time for a roll-up to be real',
  (seed.timeEntries || []).length >= 12, `${(seed.timeEntries || []).length} entries`);

/* ------------------------------------------------------------------ *
 * RULE 0 — the author-once invariant.
 *
 * The product thesis is that ONE authored knowledge atom serves deflection,
 * agent enablement and training simultaneously. That is only true if the seed
 * actually demonstrates it — a demo where every course lesson is its own
 * private article proves nothing, and the architecture would be pointless.
 *
 * So this is asserted, not hoped for. If a future change makes lessons private
 * copies again, this fails before it ships.
 * ------------------------------------------------------------------ */

const inCatalog = new Map();
walkCatalog(seed.catalog, (n, trail) => {
  for (const id of n.knowledgeIds || []) {
    if (!inCatalog.has(id)) inCatalog.set(id, []);
    inCatalog.get(id).push([...trail, n.name].join(' › '));
  }
});

const inCourses = new Map();
for (const c of seed.courses || []) {
  for (const m of c.modules || []) {
    // A lesson may be a bare knowledge id or a placement object carrying one.
    for (const l of m.lessonIds || m.lessons || []) {
      const id = typeof l === 'string' ? l : l?.knowledgeId;
      if (!id) continue;
      if (!inCourses.has(id)) inCourses.set(id, []);
      inCourses.get(id).push(c.id);
    }
  }
}

const dualPurpose = (seed.knowledge || []).filter(k => inCatalog.has(k.id) && inCourses.has(k.id));
const orphaned = (seed.knowledge || []).filter(k => !inCatalog.has(k.id) && !inCourses.has(k.id));

ok('knowledge atoms exist', (seed.knowledge || []).length >= 20, `${(seed.knowledge || []).length}`);
ok('most atoms serve BOTH deflection and training (the author-once thesis)',
  dualPurpose.length >= Math.floor((seed.knowledge || []).length * 0.5),
  `${dualPurpose.length} of ${(seed.knowledge || []).length} dual-purpose`);
ok('no knowledge atom is orphaned', orphaned.length === 0,
  orphaned.slice(0, 5).map(k => k.id).join(', '));

/* An atom reused across MORE THAN ONE catalog location is the specific thing
 * the nested v1 model made impossible. Assert at least a few exist. */
const multiPlaced = [...inCatalog.entries()].filter(([, places]) => places.length > 1);
ok('some atoms appear under more than one catalog item (impossible in v1)',
  multiPlaced.length >= 3, `${multiPlaced.length} multi-placed`);

/* ------------------------------------------------------------------ *
 * A DECLARED APPROVAL MUST ACTUALLY FIRE.
 *
 * A service item carrying `approvalPolicyId` is a promise that ordering it
 * needs a sign-off. Nothing enforced that promise, and 13 of 14 items were
 * quietly ordering with no approval at all — two separate causes, both
 * invisible: three intakes were forked copies of canonical subforms so
 * policies keying on the original id never matched, and spend policies tested
 * a MONTHLY figure against an annual threshold.
 *
 * A silently-skipped approval is the worst failure this product can have, so
 * it is asserted rather than trusted. This is the service-catalog counterpart
 * to Rule 0.
 * ------------------------------------------------------------------ */

const { matchingPolicies } = await import('../src/lib/approvals.js');
const { serviceRequestContext } = await import('../src/lib/servicerequest.js');

const deadApprovals = [];
for (const item of seed.serviceItems || []) {
  if (!item.approvalPolicyId) continue;

  const form = (seed.subforms || []).find(f => f.id === item.subformId);
  // Answer the form the way an ordinary requester would, so the context the
  // policy sees is the one the portal will actually build.
  const answers = { quantity: 1 };
  for (const f of form?.fields || []) {
    if (f.type === 'select' && f.options?.length) answers[f.id] = f.options[0];
    if (/level/i.test(f.id) || /level/i.test(f.label || '')) answers.accessLevel = 'admin';
  }

  const ctx = serviceRequestContext(item, answers,
    { id: 'usr-sam', department: 'Support' },
    { directory: seed.directory, queues: seed.queues });

  const matched = matchingPolicies(seed.approvalPolicies, ctx);
  if (!matched.some(p => p.id === item.approvalPolicyId)) {
    deadApprovals.push(`${item.id} declares ${item.approvalPolicyId} but it never matches`);
  }
}
ok('every service item that declares an approval actually triggers it',
  deadApprovals.length === 0, deadApprovals.slice(0, 6).join(' | '));

/* Every referenced policy, queue and subform on a service item must resolve. */
const policyIds = new Set((seed.approvalPolicies || []).map(p => p.id));
const svcCategoryIds = new Set((seed.serviceCategories || []).map(c => c.id));
const svcProblems = [];
for (const item of seed.serviceItems || []) {
  if (!svcCategoryIds.has(item.categoryId)) svcProblems.push(`${item.id}: dangling category ${item.categoryId}`);
  if (!subformIds.has(item.subformId)) svcProblems.push(`${item.id}: dangling subform ${item.subformId}`);
  if (!queueIds.has(item.fulfilmentQueueId)) svcProblems.push(`${item.id}: dangling queue ${item.fulfilmentQueueId}`);
  if (item.approvalPolicyId && !policyIds.has(item.approvalPolicyId)) svcProblems.push(`${item.id}: dangling policy ${item.approvalPolicyId}`);
  for (const k of item.knowledgeIds || []) {
    if (!knowledgeIds.has(k)) svcProblems.push(`${item.id}: dangling knowledge ${k}`);
  }
}
ok('service item references resolve', svcProblems.length === 0, svcProblems.slice(0, 6).join(' | '));

/* Guides must carry alt text — an image-only how-to with no alt is unusable
 * with a screen reader, and this product's pitch is visual instruction. */
const altProblems = [];
for (const k of seed.knowledge || []) {
  if (k.format !== 'guide') continue;
  for (const s of k.slides || []) {
    if (s.type === 'image' && !s.alt) altProblems.push(`${k.id}/${s.id}`);
  }
}
ok('every image slide has alt text', altProblems.length === 0, altProblems.slice(0, 5).join(', '));

/* ------------------------------------------------------------------ *
 * GUARD — the module header's shape is fixed, and every module shares it.
 *
 * The header used to be a single `flex-wrap` row carrying identity, the primary
 * action and every control at once, so it changed height with the window (56px
 * / 103px / 141px on Workspace) and — worse — changed height when you typed,
 * because `subsetLabel()` swaps a long subtitle for a short one and `truncate`
 * implies nowrap, so flexbox breaks against the full string.
 *
 * Neither gate could see any of that: smoke asserted nothing about the header,
 * and render-check drives a single 800x600 viewport, permanently BELOW the
 * reflow threshold, so the wrapped state was the only state it ever saw.
 *
 * These guards are cheap and they close the specific ways it can come back.
 * ------------------------------------------------------------------ */

/* These guards look for the ABSENCE of things, so they have to read code rather
 * than prose — a comment explaining why the header must not wrap contains the
 * word it is banning, and would fail the check it documents. */
const stripComments = (text) => text
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

const dsHeader = files.find(f => f.rel.endsWith('src/ds/header.jsx'));
ok('ds/header.jsx found', !!dsHeader);

if (dsHeader) {
  const code = stripComments(dsHeader.text);
  /* A floor is what let the row grow. Fixed heights, or the shape is not fixed. */
  ok('module header rows have fixed heights, not minimums',
    !/min-h-\[/.test(code),
    'min-h- in header.jsx — a minimum height is what allowed the band to grow');

  /* flex-wrap in the header IS the reflow. */
  ok('module header never wraps',
    !/flex-wrap/.test(code),
    'flex-wrap in header.jsx — the band must shrink by scrolling, never by wrapping');

  /* A flex spacer centres against whatever flanks it, so the centred control
   * would slide every time the subtitle changed length. Equal grid tracks do not.
   *
   * This used to pin the track list as one literal string, which asserted more
   * than it meant: the invariant is that the two SIDES are equal and that row 1
   * is a grid, not that the centre track is spelled `auto`. And `auto` was
   * actively wrong — it sizes to the view control's max-content and never
   * yields, so at 1024 both `1fr` sides collapsed to zero and band 1 left lost
   * its scope control entirely while width-check stayed green (that gate
   * measures the header's height and control-row count, not what a track
   * squeezed out of it). So the guard now asserts the three things it actually
   * means, INCLUDING that the centre can shrink. */
  const row1 = /grid-cols-\[([^\]]+)\]/.exec(code);
  const tracks = row1 ? row1[1].split('_') : [];
  ok('module header row 1 is a three-column grid, not a flex row with spacers',
    tracks.length === 3, row1 ? row1[1] : 'no grid-cols track list in header.jsx');
  ok('module header centres its nav between IDENTICAL side tracks',
    !!tracks[0] && tracks[0] === tracks[2],
    `sides: ${tracks[0]} / ${tracks[2]} — unequal sides slide the centred control`);
  /* MEASURED, not guessed. With `auto` in the centre and no floor on the sides,
   * #/workspace at 1024 sized its columns 19 / 690 / 19: the scope control was
   * clipped to a sliver and the primary action was squeezed to nothing, while
   * width-check stayed green because it measures the header's HEIGHT and its
   * control-row count. With a floor on each side and a shrinkable centre the
   * same header measures 150 / 428 / 150 — scope readable, LensBar scrolling,
   * primary intact — and 1440 is byte-for-byte what it was (227 / 690 / 227). */
  ok('the centred view control can shrink, so band 1 keeps its sides at 1024px',
    tracks[1] !== 'auto' && /^minmax\(0,/.test(tracks[1] || ''),
    `centre track is ${tracks[1]} — a bare \`auto\` sizes to max-content and starves the sides`);
  ok('band 1 sides carry a floor, so neither the scope control nor the primary is squeezed out',
    /^minmax\((\d+)px,/.test(tracks[0] || '') && Number(/^minmax\((\d+)px,/.exec(tracks[0])[1]) >= 120,
    `side track is ${tracks[0]} — a 0 minimum lets the centre take the whole row`);

  /* The filter bar scrolls, which clips absolutely-positioned children in both
   * axes. The filter menus must therefore be fixed, or they get sliced off. */
  ok('filter menus escape the filter bar\'s scroll clip',
    /className=\{cx\('fixed w-60/.test(code),
    'MultiSelectFilter panel must be `fixed`; an `absolute` panel is clipped by overflow-x-auto');
}

/* The legacy props and the components that fed them are gone. A view still
 * passing `tools` or `tray` renders a header with NO CONTROLS AT ALL rather
 * than an error, which is exactly the half-migrated state that would ship
 * green — so it has to fail here instead. */
const LEGACY_HEADER = /\b(tools|tray)=\{/;
for (const f of files) {
  if (!f.rel.startsWith('src/views/') && !f.rel.startsWith('src/components/')) continue;
  const m = stripComments(f.text).match(LEGACY_HEADER);
  ok(`no legacy header props in ${f.rel}`, !m, m && m[0]);
}
for (const f of files) {
  const m = stripComments(f.text).match(/\bFilter(Toggle|Tray)\b/);
  ok(`no FilterToggle/FilterTray in ${f.rel}`, !m, m && m[0]);
}

/* Every module opens with the same component. plan.md has declared this an
 * acceptance criterion since W8.2 and nothing has ever checked it. */
/* Library.jsx is only a menu: it mounts one panel, and the panel draws the page.
 * So the header rule is held where the header is — every file it takes a panel
 * from is a view file, and is checked by this same loop. */
const VIEW_EXCEPTIONS = new Set(['src/views/Landing.jsx', 'src/views/Portal.jsx', 'src/views/Library.jsx']);
{
  const lib = files.find(f => f.rel === 'src/views/Library.jsx');
  const sources = [...lib.text.matchAll(/import\('@\/views\/(\w+)\.jsx'\)/g)].map(m => `src/views/${m[1]}.jsx`);
  ok('Library.jsx takes its panels from view files', sources.length >= 3 && sources.every(r => files.some(f => f.rel === r)), sources.join(' '));
  ok('Library.jsx draws no page of its own', !/<(PageBody|ModuleHeader|PageHeader)\b/.test(lib.text));
}
for (const f of files) {
  if (!f.rel.startsWith('src/views/')) continue;
  if (VIEW_EXCEPTIONS.has(f.rel)) continue;
  ok(`${f.rel} uses ModuleHeader`, /<ModuleHeader/.test(f.text),
    'every module view opens with the shared header');
}

/* ------------------------------------------------------------------ *
 * GUARD — the landing pitch keeps its three promises (plan.md W8.10;
 * CLAUDE.md "Landing-page shots").
 *
 * 1. ITS PICTURES ARE CAPTURES. Hand-built markup that looked like the app
 *    drifted from it for three design passes before anyone noticed. So every
 *    picture is a shot in scripts/gen-shots.js, the two lists are the same
 *    list, and the page draws no other image.
 * 2. ITS FIGURES ARE COUNTED. A number typed into a sentence is right on the
 *    day it is typed. The walkthrough's sentences may hold a quantity only as
 *    `${n.…}` — a digit inside a quoted string is a figure nobody computed.
 * 3. IT RESPECTS REDUCED MOTION, and keeps the half of the headline that
 *    test/render-check.js asserts on.
 * ------------------------------------------------------------------ */
{
  const landing = stripComments(files.find(f => f.rel === 'src/views/Landing.jsx')?.text || '');
  const genShots = readFileSync(join(ROOT, 'scripts', 'gen-shots.js'), 'utf8');
  ok('Landing.jsx and scripts/gen-shots.js found', landing.length > 0 && genShots.length > 0);

  const shown = [...landing.matchAll(/\{\s*name:\s*'([a-z-]+)'\s*,\s*label:\s*'[^']*'\s*,\s*alt:\s*'([^']*)'/g)];
  const shownIds = [...new Set(shown.map(m => m[1]))].sort();
  const taken = [...new Set([...genShots.matchAll(/\{\s*id:\s*'([a-z-]+)',\s*route:/g)].map(m => m[1]))].sort();
  ok('the landing page shows captures', shownIds.length >= 3, `${shownIds.length} shots named`);
  ok('every picture on the landing page is a shot gen-shots takes', shownIds.every(id => taken.includes(id)),
    `not taken: ${shownIds.filter(id => !taken.includes(id)).join(', ')}`);
  ok('gen-shots takes no shot the landing page does not show', taken.every(id => shownIds.includes(id)),
    `not shown: ${taken.filter(id => !shownIds.includes(id)).join(', ')}`);
  ok('every landing shot says what it is a picture of', shown.every(m => m[2].trim().length >= 12),
    shown.filter(m => m[2].trim().length < 12).map(m => m[1]).join(', '));
  ok('the landing page draws no image but a shot', (landing.match(/<img\b/g) || []).length === 1,
    'one <img>, inside ShotImage — anything else is a hand-built picture');

  const typed = [];
  for (const block of landing.matchAll(/points=\{\[([\s\S]*?)\]\}/g)) {
    for (const lit of block[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/\d/.test(lit[1])) typed.push(lit[1].slice(0, 60));
  }
  for (const m of landing.matchAll(/\bbody="([^"]*)"/g)) if (/\d/.test(m[1])) typed.push(m[1].slice(0, 60));
  ok('no figure on the landing walkthrough is typed', typed.length === 0, typed.join(' | '));
  ok('the landing walkthrough has steps to check', (landing.match(/points=\{\[/g) || []).length >= 5);

  ok('the landing headline honours reduced motion', /const reduced = usePrefersReducedMotion\(\)/.test(landing)
    && /reduced \? 'Everything'/.test(landing));
  ok('the landing headline still says what render-check looks for', /Service Management/.test(landing));
}

/* THE LIBRARY'S TWO ATOMS ARE CARDS (audit 2026-11-27 R5/R7; plan.md W15.2, W15.4).
 *
 * Knowledge and Forms shipped as full pages in the 08-27 build because the
 * record rule was prose. They are cards now — the two most reused in the
 * product — and these are the ways they would quietly stop being that: an
 * export the card registry names going missing, a record drawn as a page again,
 * a link that leaves the module instead of opening a card, a card the frame
 * cannot give a back link to. `navigate('portal')` is the one exit they keep:
 * "Preview in portal" exists to go there. */
{
  const srcOf = (name) => stripComments(files.find(f => f.rel === `src/views/${name}`)?.text || '');
  const knowledgeSrc = srcOf('Knowledge.jsx');
  for (const [name, src, panel, cards] of [
    ['Knowledge.jsx', knowledgeSrc, 'KnowledgePanel', ['KnowledgeCard']],
    ['Forms.jsx', srcOf('Forms.jsx'), 'FormsPanel', ['RequestFormCard', 'PortalFormCard']],
  ]) {
    for (const n of [panel, ...cards]) {
      ok(`${name} exports ${n}`, new RegExp(`export function ${n}\\(`).test(src));
    }
    ok(`${name} draws no record as a page`, !/<(PageHeader|Breadcrumbs)\b/.test(src));
    const away = [...src.matchAll(/navigate\('([a-z]+)'/g)].map(m => m[1]).filter(sec => sec !== 'portal');
    ok(`${name} opens records as cards, never by leaving for another module`, away.length === 0, away.join(' '));
    ok(`${name} marks each record card for the frame's back link`,
      (src.match(/<Modal\s+record\b/g) || []).length === cards.length);
  }
  /* W9.5: prerequisites belong to a lesson's placement in a course. The atom's
   * own field was read by no gate, so the atom card must not offer it again. */
  ok('the atom card offers no prerequisites control',
    !/Prerequisites/.test(knowledgeSrc) && !/prerequisiteIds:\s*\[\s*\.\.\./.test(knowledgeSrc));
  /* decisions 2026-08-23: the shipped guide carousel is reused, not redrawn. */
  ok('the atom card reads a guide in the portal\'s own carousel',
    /m\.CarouselViewer/.test(knowledgeSrc) && /export function CarouselViewer\(/.test(srcOf('Portal.jsx')));
}

/* ------------------------------------------------------------------ *
 * GUARD — a frozen approval can answer its own policy.
 *
 * An approval freezes the facts it was raised with. If the policy's conditions
 * later start reading a different field, the frozen record can no longer answer
 * them, and the "why this approval exists" panel renders a RED FAILING rule on
 * an approval that is legitimately running — the screen contradicting itself.
 *
 * That is exactly what happened when `annualCost()` moved the spend policies
 * from `answers.amount` to `answers.annualAmount` and the two seeded spend
 * approvals kept the old key.
 * ------------------------------------------------------------------ */

const condFields = (where) => [
  ...(where?.rows || []).map(r => r.field),
  ...(where?.groups || []).flatMap(condFields),
].filter(Boolean);

for (const ap of seed.approvals || []) {
  const pol = (seed.approvalPolicies || []).find(p => p.id === ap.policyId);
  if (!pol) continue;
  const answers = ap.context?.answers || {};
  const unresolved = [...new Set(condFields(pol.appliesWhen))]
    .filter(f => f.startsWith('answers.'))
    .filter(f => answers[f.slice('answers.'.length)] === undefined);
  ok(`approval ${ap.id} can answer ${pol.id}`, unresolved.length === 0, unresolved.join(', '));
}

/* ------------------------------------------------------------------ *
 * GUARD — an automation run can be read, and names only what exists.
 *
 * A run is a record with a card (`RunCard`). Two things made the old ones
 * unreadable, and nothing checked either. A step stored a name, a status and a
 * duration and no data, so opening one could only show the node's settings.
 * And every trigger sentence quoted a ticket no ticket carried — "TIC-4821
 * created" — so the record a run acted on could never be opened: eleven runs,
 * seven invented keys, in a seed whose tickets are TKT-48xx.
 * ------------------------------------------------------------------ */
{
  const { findRecord } = await import('../src/cards/registry.js');
  const exists = (kind, id) => !!findRecord(seed, kind, id);
  const KEY = /\b[A-Z]{2,4}-\d{3,}\b/g;
  const keysInSeed = new Set(['tickets', 'changes', 'problems', 'proposals']
    .flatMap(c => (seed[c] || []).map(r => r.key)).filter(Boolean));
  const runProblems = [];
  for (const r of seed.automationRuns || []) {
    const flow = (seed.automations || []).find(a => a.id === r.automationId);
    if (!flow) { runProblems.push(`${r.id}: its workflow ${r.automationId} does not exist`); continue; }
    for (const rec of r.records || []) {
      if (!exists(rec.kind, rec.id)) runProblems.push(`${r.id}: acted on ${rec.kind} ${rec.id}, which does not exist`);
    }
    for (const key of String(r.trigger || '').match(KEY) || []) {
      if (!keysInSeed.has(key)) runProblems.push(`${r.id}: its trigger names ${key}, which no record carries`);
    }
    const nodeIds = new Set(flow.nodes.map(n => n.id));
    for (const s of r.steps || []) {
      if (!nodeIds.has(s.nodeId)) runProblems.push(`${r.id}: step ${s.nodeId} is not a node of ${flow.id}`);
      if (!s.type) runProblems.push(`${r.id}/${s.nodeId}: no node type stored`);
      const handed = ['success', 'error', 'waiting'].includes(s.status);
      if (handed && (s.input === undefined || s.input === null)) runProblems.push(`${r.id}/${s.nodeId}: ran with no stored input`);
      if (s.status === 'success' && (s.output === undefined || s.output === null)) runProblems.push(`${r.id}/${s.nodeId}: succeeded with no stored output`);
      for (const ref of s.refs || []) {
        if (!exists(ref.kind, ref.id)) runProblems.push(`${r.id}/${s.nodeId}: names ${ref.kind} ${ref.id}, which does not exist`);
      }
    }
  }
  ok('every seeded automation run resolves, and every step that ran stores what it was handed and what it returned',
    (seed.automationRuns || []).length >= 10 && runProblems.length === 0, runProblems.slice(0, 4).join(' | '));

  /* The sample a workflow is tested with is a snapshot of a real record where it
   * names one, so a test run can link to it. */
  const sampleProblems = [];
  for (const a of seed.automations || []) {
    const tk = a.sample?.ticket;
    if (tk?.key) {
      const real = (seed.tickets || []).find(x => x.id === tk.id);
      if (!real || real.key !== tk.key) sampleProblems.push(`${a.id}: sample ticket ${tk.key} is not a ticket in the seed`);
    }
    if (a.sample?.asset?.id && !exists('asset', a.sample.asset.id)) sampleProblems.push(`${a.id}: sample asset ${a.sample.asset.id} does not exist`);
  }
  ok('a workflow sample that names a record names a real one', sampleProblems.length === 0, sampleProblems.join(' | '));

  /* ONE NAME FOR ONE THING, and a run is a card. */
  const autoSrc = stripComments(files.find(f => f.rel === 'src/views/Automations.jsx')?.text || '');
  ok('Automations.jsx exports RunCard, marked as a record card',
    /export function RunCard\(\{ id, onClose \}\)/.test(autoSrc) && /<Modal\s+record\b/.test(autoSrc));
  ok('a run row opens the run card, on the landing and under the canvas alike',
    /openCard\('run', run\.id\)/.test(autoSrc) && !/function PastRunSteps\(/.test(autoSrc),
    'RunLine must call openCard; the second pane of steps under the canvas is gone');
  const strayNames = autoSrc.match(/(New|Create|Delete|Duplicate) automation|kind="automation"|Recent executions|label: 'Disabled'|>Add a node<|>Node</g);
  ok('Automations says workflow, run, Paused and Add node — never a second name for the same thing',
    !strayNames, strayNames && strayNames.join(', '));
}

/* ------------------------------------------------------------------ *
 * GUARD — every intake declares what it raises, and can be fulfilled.
 *
 * The Incident / Service Request split used to be inferred at render time from
 * `ticket.serviceItemId`, which is set only when the portal drill stands on a
 * service frame. The same subform therefore had two identities depending on
 * which door the requester walked through. The designator now lives on the
 * subform, so it has to be present on ALL of them — both the 18 in forms.js and
 * the 20 the service catalog contributes.
 * ------------------------------------------------------------------ */

const RAISES = ['incident', 'service_request'];
const modelIds = new Set((seed.assetModels || []).map(m => m.id));
const licenceIds = new Set((seed.assets || []).filter(a => a.kind === 'software').map(a => a.id));

for (const sf of seed.subforms || []) {
  ok(`subform ${sf.id} declares what it raises`, RAISES.includes(sf.raises), String(sf.raises));

  /* An incident is a fault report — there is nothing to provision, so a
   * fulfilment target on one is a modelling mistake, not a harmless extra. */
  if (sf.raises === 'incident') {
    ok(`incident ${sf.id} has no fulfilment target`, !sf.fulfils, JSON.stringify(sf.fulfils));
  }

  if (sf.fulfils) {
    const f = sf.fulfils;
    ok(`${sf.id} fulfils a known kind`, f.kind === 'hardware' || f.kind === 'software', f.kind);
    if (f.kind === 'hardware') {
      ok(`${sf.id} points at a real asset model`, modelIds.has(f.modelId), f.modelId);
      ok(`${sf.id} hardware target carries no licence`, !f.licenceId, f.licenceId);
    }
    if (f.kind === 'software') {
      ok(`${sf.id} points at a real licence`, licenceIds.has(f.licenceId), f.licenceId);
      ok(`${sf.id} software target carries no model`, !f.modelId, f.modelId);
    }
  }
}

/* Every service item's intake must agree with the item: you cannot list a
 * fault report in a catalog of things to order. */
for (const item of seed.serviceItems || []) {
  const sf = (seed.subforms || []).find(f => f.id === item.subformId);
  if (!sf) continue;
  ok(`service item ${item.id} is ordered through a request intake`,
    sf.raises === 'service_request', `${sf.id} raises ${sf.raises}`);
}

/* ------------------------------------------------------------------ *
 * GUARD — one leaf, one parent, one breadcrumb.
 *
 * The catalog briefly allowed an item to sit on two shelves. It reads well as a
 * data model and fails as a UI: the portal builds its trail by walking DOWN from
 * a product and keys the result by item id, so the last walk wins and an item
 * opened under Network & Security could announce itself as "Devices & Hardware
 * › …". A breadcrumb that lies about where you are is worse than the duplication
 * it was avoiding.
 *
 * When a symptom genuinely belongs in two places the LEAF is copied and linked
 * with `copyOf`. That is not a Rule 0 breach: Rule 0 governs knowledge and
 * subforms, and both copies still reference the same atoms by id.
 * ------------------------------------------------------------------ */

const placements = new Map();
const walkPlacements = (nodes, trail = []) => {
  for (const n of nodes || []) {
    if (n.type === 'item') {
      if (!placements.has(n.id)) placements.set(n.id, []);
      placements.get(n.id).push(trail.map(t => t.name).join(' > '));
    }
    if (n.children) walkPlacements(n.children, [...trail, n]);
  }
};
walkPlacements(seed.catalog);

for (const [id, trails] of placements) {
  ok(`catalog item ${id} has one breadcrumb`, trails.length === 1, trails.join('  |  '));
}

/* A copy must point at a real original, and must not point at itself. */
const itemById = new Map([...placements.keys()].map(id => [id, true]));
const allItems = [];
const collectItems = (nodes) => {
  for (const n of nodes || []) {
    if (n.type === 'item') allItems.push(n);
    if (n.children) collectItems(n.children);
  }
};
collectItems(seed.catalog);
for (const it of allItems) {
  if (!it.copyOf) continue;
  ok(`${it.id} copyOf points at a real item`, itemById.has(it.copyOf), it.copyOf);
  ok(`${it.id} copyOf is not itself`, it.copyOf !== it.id);
}

/* ------------------------------------------------------------------ *
 * GUARD — an undeclared audience is a leak, not a default.
 *
 * Three sites read this field and all three answered differently when it was
 * missing: the portal's `audienceMatch` returned true, so the node was visible
 * to EVERYONE including external customers, while the catalog editor and its
 * filter both rendered it as Internal. Whichever an author trusted, one of the
 * other two was wrong, and the one that was wrong leaked. 37 items and 26 of
 * 35 subcategories were undeclared and nothing here asserted anything.
 *
 * So the field is mandatory rather than defaulted, and the failure direction is
 * hidden: a node that does not say who it is for does not ship.
 * ------------------------------------------------------------------ */

const AUDIENCES = ['internal', 'external', 'both'];
const undeclared = [];
walkCatalog(seed.catalog, (n, trail) => {
  if (!AUDIENCES.includes(n.audience)) {
    undeclared.push(`${[...trail, n.name].join(' › ')} (${n.id}) = ${String(n.audience)}`);
  }
});
ok('every catalog node declares an explicit audience',
  undeclared.length === 0,
  `${undeclared.length} undeclared — ${undeclared.slice(0, 5).join(' | ')}`);

/* A child cannot be broader than the branch it hangs off: an `external` item
 * under an `internal` product is reachable from no published form, so it reads
 * as authored-and-live while being invisible everywhere. */
const widerThanParent = [];
const CAN_SEE = { internal: ['internal', 'both'], external: ['external', 'both'], both: AUDIENCES };
walkCatalog(seed.catalog, (n, trail, parent) => {
  if (!parent || !AUDIENCES.includes(parent.audience) || !AUDIENCES.includes(n.audience)) return;
  if (!CAN_SEE[parent.audience].includes(n.audience)) {
    widerThanParent.push(`${n.id} is ${n.audience} under ${parent.id} (${parent.audience})`);
  }
});
ok('no catalog node is broader than its parent', widerThanParent.length === 0,
  widerThanParent.slice(0, 5).join(' | '));

/* ------------------------------------------------------------------ *
 * GUARD — W9.7: every root product is reachable from a published form.
 *
 * A product nobody's form lists is authored, browsable in the catalog editor
 * and reachable by no requester at all. This is the unwritten half of W9.0's
 * acceptance criteria: `productIds` appeared nowhere in this file, so dropping
 * a product from every form was a silent change.
 * ------------------------------------------------------------------ */

const rootProducts = (seed.catalog || []).filter(p => p.type === 'product');
const publishedForms = (seed.forms || []).filter(f => f.published);
ok('at least one form is published', publishedForms.length > 0, `${publishedForms.length}`);

const reachable = new Set(publishedForms.flatMap(f => f.productIds || []));
for (const p of rootProducts) {
  ok(`root product ${p.id} is reachable from a published form`, reachable.has(p.id),
    `${p.name} appears in no published form's productIds`);
}

/* And the reverse: a form scoped to something that is not a root product shows
 * a door that opens on nothing. */
const rootProductIds = new Set(rootProducts.map(p => p.id));
for (const f of seed.forms || []) {
  const stray = (f.productIds || []).filter(id => !rootProductIds.has(id));
  ok(`form ${f.id} scopes to real root products`, stray.length === 0, stray.join(', '));
}

/* ------------------------------------------------------------------ *
 * GUARD — a resolved ticket says WHEN it was resolved.
 *
 * `slaFor` had no resolution stamp to read, so it substituted `updatedAt` for
 * the moment the clock stopped. One internal note added to a ticket that was
 * resolved comfortably inside its target moves `updatedAt` to today and flips
 * the historical verdict from met to breached — the record rewriting its own
 * past because somebody commented on it.
 * ------------------------------------------------------------------ */

const DONE_GROUPS = ['done', 'closed'];
for (const t of seed.tickets || []) {
  const group = tokens.STATUS[t.status]?.group;
  ok(`ticket ${t.key || t.id} has a known status`, !!group, String(t.status));
  if (DONE_GROUPS.includes(group)) {
    ok(`done ticket ${t.key || t.id} carries resolvedAt`, !!t.resolvedAt, String(t.resolvedAt));
    if (t.resolvedAt) {
      ok(`ticket ${t.key || t.id} was resolved after it was raised`,
        Date.parse(t.resolvedAt) >= Date.parse(t.createdAt),
        `${t.resolvedAt} vs created ${t.createdAt}`);
    }
  } else {
    /* The mirror case, and the one a resolve action gets wrong: reopening a
     * ticket has to clear the stamp, or it stays "resolved" to the clock. */
    ok(`open ticket ${t.key || t.id} carries no resolvedAt`, !t.resolvedAt, String(t.resolvedAt));
  }
}

/* ------------------------------------------------------------------ *
 * GUARD — Projects: the project is the menu, and there is ONE task card.
 *
 * Phil approved this shape on 2026-11-27 (audit R2, R3, R4): nav item → the
 * project → a task → the card. Before it, a project opened as a second page
 * with its own header, a task inside a project did not open at all, My
 * Workspace mounted a different task card for the same record, and settings
 * sat behind an unlabelled gear. Each line below is one way that comes back.
 * ------------------------------------------------------------------ */
{
  const prj = files.find(f => f.rel === 'src/views/Projects.jsx');
  ok('Projects.jsx was found for the menu guards', !!prj);
  const code = stripComments(prj?.text || '');
  const body = (name) => {
    const at = code.indexOf(`function ${name}(`);
    return at < 0 ? '' : code.slice(at, code.indexOf('\nfunction ', at + 1) > 0 ? code.indexOf('\nfunction ', at + 1) : code.length);
  };

  /* The two cards the registry promises, with the contract's signature. */
  for (const card of ['TaskCard', 'ProjectCard']) {
    ok(`Projects.jsx exports ${card} as a card`, new RegExp(`export function ${card}\\(\\{ id, onClose \\}\\)`).test(code));
    ok(`${card} marks its frame as a record and answers for a missing one`,
      /<Modal\s+record\b/.test(body(card)) && /<CardMissing /.test(body(card)));
  }

  /* The page mounts no record of its own, and the page that replaced the list is gone. */
  for (const gone of ['function TaskModal(', 'function ProjectSettingsModal(', 'function ProjectWorkspace(', 'function ProjectsLanding(']) {
    ok(`Projects.jsx does not restore ${gone.replace('function ', '').replace('(', '')}`, !code.includes(gone),
      'a record opens through openCard(); a project is a menu choice, not a second page');
  }
  ok('Projects.jsx opens records with openCard', /openCard\('task', /.test(code) && /openCard\('project', /.test(code));

  /* navigate() only ever changes this module's own menu: #/projects/<all|projectId>.
   * A third path segment is how the drawing and the task used to be addressed. */
  const moves = [...code.matchAll(/navigate\(([^)]*)\)/g)].map(m => m[1].split(',').map(x => x.trim()));
  ok('Projects.jsx navigates', moves.length > 0);
  ok('every navigate() in Projects.jsx stays in Projects', moves.every(args => args[0] === "'projects'"),
    moves.filter(args => args[0] !== "'projects'").map(args => args.join(', ')).join(' | '));
  ok('the second address segment is only ever the menu', moves.every(args => args.length < 3 || args[2] === 'null'),
    moves.filter(args => args.length >= 3 && args[2] !== 'null').map(args => args.join(', ')).join(' | '));

  /* One menu row: the header's centred control. The drawings are a view control
   * in the filter row, so the header's `nav` must not be a ViewSwitcher again. */
  ok('the Projects menu is the header\'s centred control', /nav=\{\s*<div[^>]*>\s*<SubTabs inline items=\{menu\}/.test(code),
    'nav must carry the menu (All · each project · the personal list)');
  ok('the drawings are a view control inside the filter row',
    /<FilterBar[\s\S]*?<ViewSwitcher items=\{drawings\}[\s\S]*?<\/FilterBar>/.test(code));

  /* A board card is a control: focusable, and opened by a click or a key. */
  ok('a board card is a real button', /const Tag = preview \? 'div' : 'button'/.test(body('BoardCard')) && /onClick=\{preview \? undefined : onOpen\}/.test(body('BoardCard')),
    'it was a <div> that opened on pointer-up — unreachable by keyboard');

  /* ROUND TWO (Phil, 2026-11-28). Notes are submitted, never saved as they are
   * typed: the one write of a task's notes and of a project's description is a
   * NoteField's onSave. And a person's name is a link to their card. */
  ok('Projects.jsx submits prose through the shared NoteField', /<NoteField\b/.test(code) && !/<SlashEditor\b/.test(code));
  for (const [what, write] of [['a task\'s notes', /(.{0,40})patchTask\(task\.id, \{ description:/g], ['a project\'s description', /(.{0,40})patchProject\(\{ description:/g]]) {
    const writes = [...code.matchAll(write)];
    ok(`${what} are written by Save note and nowhere else`,
      writes.length === 1 && /onSave=\{\(text\) => \{ $/.test(writes[0][1]),
      writes.map(m => m[0].trim()).join(' | ') || 'no write found');
  }
  const links = code.match(/<PersonLink\b[^>]*>/g) || [];
  ok('Projects.jsx prints a person as a link to their card', links.length >= 6,
    'assignee, owner, members, who raised it, watchers, a group that is a person');

  /* Single-company mode: the company drawing and the company filter are behind the flag. */
  ok('Projects.jsx reads single-company mode', /useMultiCompany\(\)/.test(code));
  ok('the By-company drawing and the Company filter are multi-company only',
    /const companyLayer = multiCompany && isAll;/.test(code)
      && /companyLayer \? \[\.\.\.VIEWS, COMPANY_VIEW\] : VIEWS/.test(code)
      && /if \(companyLayer\) \{/.test(code));
}

/* ------------------------------------------------------------------ *
 * GUARD — a record that names an asset names a real one.
 *
 * `LINK_META` had no `asset` entry and no record pointed at a unit, so a ticket
 * titled "MacBook Pro screen flickers when docked" could not reach the machine,
 * its warranty or its cover. Now that both can, the references have to land —
 * an `assetId` that resolves to nothing renders as a raw id at the reader.
 * ------------------------------------------------------------------ */

const assetIds = new Set((seed.assets || []).map(a => a.id));
const assetRefProblems = [];
for (const t of seed.tickets || []) {
  for (const l of t.links || []) {
    if (l.type === 'asset' && !assetIds.has(l.id)) assetRefProblems.push(`${t.key || t.id} → ${l.id}`);
  }
}
for (const c of seed.changes || []) {
  ok(`change ${c.key || c.id} declares the units it touches`, Array.isArray(c.assetIds),
    'assetIds must be present, even when empty — an absent key and "touches nothing" are different claims');
  for (const id of c.assetIds || []) {
    if (!assetIds.has(id)) assetRefProblems.push(`${c.key || c.id} → ${id}`);
  }
}
ok('every asset reference on a ticket or change resolves',
  assetRefProblems.length === 0, assetRefProblems.slice(0, 6).join(' | '));

/* ------------------------------------------------------------------ *
 * GUARD — the assessment is reachable, and a certificate has something to
 * gate on.
 *
 * Completion used to close on the lessons alone and mint a score of 100 nobody
 * had earned, so a course could hand out its certificate with every module quiz
 * untouched. The player now requires the quizzes — which only means anything if
 * a certificated course actually carries questions, and if the prerequisites
 * that gate the run can be satisfied from inside the course itself.
 *
 * The prerequisite that gates is the PLACEMENT's (`course.lessonPrereqs`), not
 * the atom's `prerequisiteIds`: the same atom is required reading in one course
 * and free-standing in another, and a key on the atom cannot say that.
 * ------------------------------------------------------------------ */

for (const c of seed.courses || []) {
  const ids = (c.modules || []).flatMap(m => m.lessonIds || []);
  const questions = (c.modules || [])
    .filter(m => m.quiz)
    .reduce((n, m) => n + (m.quiz.questions || []).length, 0);

  if (c.certificate) {
    ok(`course ${c.id} certifies against a real assessment`, questions > 0,
      'a certificate issued off lesson ticks alone is worse than no certificate');
  }

  for (const [lessonId, prereqs] of Object.entries(c.lessonPrereqs || {})) {
    ok(`${c.id} gates a lesson it actually carries`, ids.includes(lessonId), lessonId);
    for (const p of prereqs || []) {
      /* A prerequisite the course does not carry can never be satisfied from
       * inside it, and the lesson behind it is unreachable. */
      ok(`${c.id} prerequisite ${p} is a lesson of this course`, ids.includes(p), `gating ${lessonId}`);
      if (c.sequencing === 'linear' && ids.includes(p) && ids.includes(lessonId)) {
        ok(`${c.id} prerequisite ${p} comes before ${lessonId}`,
          ids.indexOf(p) < ids.indexOf(lessonId),
          'a sequenced course cannot reach a prerequisite that sits after the lesson it gates');
      }
    }
  }
}

/* ------------------------------------------------------------------ *
 * GUARD — reading an atom is recorded, and the record can be trusted.
 *
 * `LessonRecord` is what makes Rule 0 measurable rather than merely asserted:
 * one atom, read on three surfaces, counted three ways without ever being
 * copied. `grep -rn "LessonRecord" src/` used to return nothing at all, so a
 * customer read the guide that answered their question and it counted toward
 * neither deflection nor the course the atom is a lesson in.
 * ------------------------------------------------------------------ */

const SOURCES = ['course', 'deflection', 'agent_context'];
const courseIds = new Set((seed.courses || []).map(c => c.id));
const readerIds = new Set([
  ...(seed.directory || []).map(p => p.id),
  ...(seed.contacts || []).map(c => c.id),
]);

const records = seed.lessonRecords || [];
ok('lesson records exist', records.length >= 50, `${records.length}`);

const lrProblems = [];
for (const r of records) {
  if (!knowledgeIds.has(r.knowledgeId)) lrProblems.push(`${r.id}: dangling atom ${r.knowledgeId}`);
  if (!SOURCES.includes(r.source)) lrProblems.push(`${r.id}: unknown source ${r.source}`);
  /* An external reader counts. A reader nobody can name does not. */
  if (!readerIds.has(r.personId)) lrProblems.push(`${r.id}: unknown reader ${r.personId}`);
  if (Number.isNaN(Date.parse(r.at))) lrProblems.push(`${r.id}: unreadable timestamp ${r.at}`);
  /* Attributing a deflection read to a course would credit progress against a
   * course the reader never opened, which is the exact lie the source field
   * exists to prevent. */
  if (r.source === 'course') {
    if (!courseIds.has(r.courseId)) lrProblems.push(`${r.id}: course read points at ${r.courseId}`);
  } else if (r.courseId !== null) {
    lrProblems.push(`${r.id}: ${r.source} read carries courseId ${r.courseId}`);
  }
}
ok('every lesson record resolves and declares a known source',
  lrProblems.length === 0, lrProblems.slice(0, 6).join(' | '));

/* All three surfaces must actually appear, or the rollup this exists to feed
 * has only one thing it can ever say. */
for (const source of SOURCES) {
  ok(`lesson records include ${source} reads`,
    records.some(r => r.source === source));
}
ok('external readers are recorded too',
  records.some(r => r.personId.startsWith('con-')),
  'a customer reading a guide in the help centre is progress, and has to count');

/* The 'course' half is derived from the enrolments rather than authored, so a
 * completed lesson and its read cannot drift apart. Assert the derivation, not
 * the numbers: every completed lesson has exactly one read behind it. */
const courseReadKey = (personId, courseId, knowledgeId) => `${personId}|${courseId}|${knowledgeId}`;
const courseReads = new Set(records.filter(r => r.source === 'course')
  .map(r => courseReadKey(r.personId, r.courseId, r.knowledgeId)));
const missingReads = [];
for (const e of seed.enrollments || []) {
  for (const lessonId of e.completedLessonIds || []) {
    if (!courseReads.has(courseReadKey(e.learnerId, e.courseId, lessonId))) {
      missingReads.push(`${e.id}/${lessonId}`);
    }
  }
}
ok('every completed lesson has a lesson record behind it',
  missingReads.length === 0, missingReads.slice(0, 6).join(', '));

/* ------------------------------------------------------------------ *
 * GUARD — one clock.
 *
 * The store shipped two: views rendered day-counts against the pinned demo
 * clock and wrote records with the wall clock, so a ticket raised in the portal
 * was stamped nine days after the clock measuring it and rendered as created
 * "in 9 days" with an SLA that had not started.
 * ------------------------------------------------------------------ */

const { NOW, nowISO } = await import('../src/store/store.js');
const drift = Math.abs(Date.parse(nowISO()) - NOW.getTime());
ok('nowISO() writes on the demo clock, not the wall clock', drift < 60_000,
  `${Math.round(drift / 86400000)} days from NOW — a record written in the demo must land on the demo's timeline`);

/* ------------------------------------------------------------------ *
 * GUARD — every link a record carries has a reader in the workspace.
 *
 * `LinkedItems` used to draw an unrecognised link type with the ticket icon,
 * the "Ticket" label and the rose accent, then navigate somewhere that resolved
 * nothing — a dead row wearing a live record's clothes. The runtime now fails
 * that row visibly, and this catches it a gate earlier: seed a link type nobody
 * has taught the workspace to open and the build says so.
 * ------------------------------------------------------------------ */

const workspaceSrc = files.find(f => f.rel.endsWith('src/views/Workspace.jsx'))?.text || '';
ok('Workspace.jsx was found for the link guards', workspaceSrc.length > 0);

const linkMetaBlock = workspaceSrc.slice(
  workspaceSrc.indexOf('const LINK_META = {'),
  workspaceSrc.indexOf('};', workspaceSrc.indexOf('const LINK_META = {')),
);
const linkTypes = new Set([...linkMetaBlock.matchAll(/^\s{2}(\w+):/gm)].map(m => m[1]));
ok('LINK_META reads assets', linkTypes.has('asset'), [...linkTypes].join(', '));

const seededLinkTypes = new Set([
  ...(seed.tickets || []).flatMap(t => (t.links || []).map(l => l.type)),
  ...(seed.tasks || []).flatMap(t => (t.links || []).map(l => l.type)),
]);
for (const type of seededLinkTypes) {
  ok(`link type "${type}" has a LINK_META entry`, linkTypes.has(type),
    `a seeded link nothing can open renders as a dead row`);
}

/* And the fallback that made the impersonation possible must stay gone. */
ok('an unknown link type is not drawn as a ticket',
  !/LINK_META\[link\.type\]\s*\|\|\s*LINK_META\.ticket/.test(workspaceSrc),
  'LinkedItems fell back to the ticket entry');

/* ------------------------------------------------------------------ *
 * GUARD — the clock stops on `resolvedAt`, never on `updatedAt`.
 *
 * The seed half of this is enforced above. This is the read half: `slaFor`
 * substituting `updatedAt` is what let one later comment rewrite a historical
 * verdict, so the substitution must not come back.
 * ------------------------------------------------------------------ */

ok('slaFor stops the clock on resolvedAt', /stopped\s*\?\s*parseDate\(ticket\.resolvedAt\)/.test(workspaceSrc));
ok('slaFor does not stop the clock on updatedAt',
  !/stopped\s*\?\s*parseDate\(ticket\.updatedAt\)/.test(workspaceSrc));

/* ------------------------------------------------------------------ *
 * GUARD — the agent can reach the ticket's catalog address.
 *
 * `ticket.catalogItemId` points at the item whose `knowledgeIds` are the atoms
 * that answer it — the same atoms the help centre deflects with and the course
 * teaches from. `grep knowledgeIds src/views/Workspace.jsx` returned nothing,
 * so the agent side opened none of them. Referenced by id, never copied.
 * ------------------------------------------------------------------ */

ok('the workspace reads the ticket catalog address', /catalogItemId/.test(workspaceSrc));
ok('the workspace reads the atoms that address reaches', /knowledgeIds/.test(workspaceSrc));

const catalogNodes = [];
(function collect(nodes) {
  for (const n of nodes || []) { catalogNodes.push(n); collect(n.children); }
})(seed.catalog);
const catalogById = new Map(catalogNodes.map(n => [n.id, n]));
const addressed = (seed.tickets || []).filter(t => t.catalogItemId);
ok('tickets carry a catalog address', addressed.length >= 10, `${addressed.length} of ${(seed.tickets || []).length}`);
for (const t of addressed) {
  const node = catalogById.get(t.catalogItemId);
  ok(`ticket ${t.key || t.id} addresses a real catalog item`, !!node, t.catalogItemId);
  if (node) {
    ok(`ticket ${t.key || t.id}'s catalog item carries an answer`, (node.knowledgeIds || []).length > 0,
      `${node.name} has no knowledgeIds — the agent opens an empty section`);
  }
}

/* ------------------------------------------------------------------ *
 * GUARD — the desk can filter to the breaching work.
 *
 * Six tickets breach and nothing gathered them, so there was no triage bench.
 * The filter is derived from `slaFor`, so it cannot drift from the panel.
 * ------------------------------------------------------------------ */

ok('the workspace offers an SLA filter', /id: 'sla'/.test(workspaceSrc));
ok('the SLA filter separates a stopped clock from a met one',
  /if \(sla\.stopped\) return 'stopped'/.test(workspaceSrc));

/* ------------------------------------------------------------------ *
 * GUARDS — the portal's counts, its gates, its clock and its executors.
 *
 * Every one of these closes a defect the journey pass found, and every one of
 * them is the ABSENCE of something, so they read code rather than prose.
 * ------------------------------------------------------------------ */

const portalSrc = files.find(f => f.rel.endsWith('src/views/Portal.jsx'))?.text || '';
ok('Portal.jsx found', !!portalSrc);

/* A COUNT AND THE LIST UNDER IT RUN THE SAME GATES.
 *
 * nodeStats() counted `knowledgeIds.length` raw while the list it labelled
 * filtered by publishedAtom() and audienceMatch(), so a row promised "2 answers"
 * and opened one, or none — 22 nodes overstated on the internal help centre and
 * 7 of them delivered nothing. The gates are an ARGUMENT now, so a call with one
 * argument is the bug coming back. */
for (const f of files) {
  const m = stripComments(f.text).match(/nodeStats\(\s*[A-Za-z_$][\w$.?]*\s*\)/);
  ok(`nodeStats is never called without its gates in ${f.rel}`, !m, m && m[0]);
}

/* AN UNDECLARED AUDIENCE IS HIDDEN, NOT SHOWN. The runtime half of the same
 * leak the seed guards above close: this line returned `true`, which made a
 * record that never said who it was for visible to every audience including
 * external customers. */
ok('the portal fails an undeclared audience toward hidden',
  /!recordAudience\)\s*return false/.test(portalSrc),
  'audienceMatch must return false for a record with no audience');

/* THE DRILL FILTERS CHILDREN, NOT ONLY ROOTS. All four published forms set
 * `productIds`, which BYPASSED the root audience filter, and every level below
 * the root was rendered unfiltered — so adding `cat-p-devices` to the storefront
 * support form would have published 32 internal items to customers. */
ok('the portal prunes the catalog tree at every level',
  /function visibleTree\(/.test(portalSrc) && /visibleTree\(scoped, form\?\.audience\)/.test(portalSrc),
  'products must be a tree pruned by audience, not roots filtered by productIds');

/* THE ACADEMY APPLIES THE HELP CENTRE'S TWO GATES. It applied neither, so the
 * customer being TRAINED on a fix read a draft in full while the customer
 * REPORTING that fault got a blank card. */
ok('the academy gates a lesson the same way the help drill does',
  /readable=\{readableAtom\(k, audience\)\}/.test(portalSrc),
  'CourseScreen must pass every lesson through readableAtom()');

/* READING IS RECORDED. A customer read the guide that answered their question
 * and nothing counted it, in either direction — deflection or the course the
 * same atom is a lesson in. */
ok('the portal records a read as a LessonRecord',
  /addTo\('lessonRecords'/.test(portalSrc));
ok('the portal records both the deflection read and the course read',
  /recordRead\(id, 'deflection'\)/.test(portalSrc) && /recordRead\(id, 'course', course\.id\)/.test(portalSrc));

/* ...AND IT IS NOT ANNOUNCED. docs/decisions.md, 2026-08-23: the reader arrived
 * holding a problem, so the portal drops the view count, the objective and the
 * "also a lesson in" banner. The record is written silently. */
ok('the portal never announces a read to the reader',
  !/also a lesson in|counts toward|progress so far/i.test(stripComments(portalSrc)),
  'no reader-facing string may mention lessons or progress');

/* THE CLOCK STARTS AT INTAKE, and it is the demo's clock. */
ok('a portal submission derives its SLA policy',
  /slaPolicyId: slaPolicy\?\.id \|\| null/.test(portalSrc),
  'submit() wrote slaPolicyId: null — the clock a customer was promised never started');
ok('the portal writes on the demo clock, not the wall clock',
  !/new Date\(\)\.toISOString\(\)/.test(stripComments(portalSrc)),
  'a record stamped with new Date() lands nine days off the clock that measures it');

/* THE RULE PASS RUNS ON EVERY TICKET A PERSON CREATES, and the record says
 * which rule classified it. W17.15: one helper, createTicket() in
 * src/lib/rules.js, creates the ticket and runs `on_create`; the portal, the
 * desk's New ticket form and the pre-filled ticket all call it, and no view
 * calls runRules itself except the rule tester, which previews and writes
 * nothing. A second caller would be a second set of routing semantics. */
const rulesLibSrc = files.find(f => f.rel.endsWith('src/lib/rules.js'))?.text || '';
const deskSrc = files.find(f => f.rel.endsWith('src/views/Workspace.jsx'))?.text || '';
ok('a portal submission runs the rule pass through createTicket',
  /createTicket\(\{\s*draft, rules: st\.rules \|\| \[\], ctx: ruleCtx/.test(portalSrc));
ok('the desk\'s New ticket form (and the pre-filled ticket) run the rule pass through createTicket',
  /createTicket\(\{\s*draft,\s*rules: rules \|\| \[\]/.test(stripComments(deskSrc))
  && /export function PrefilledTicketModal[\s\S]{0,400}<NewRecordModal kind="ticket"/.test(deskSrc));
ok('createTicket runs on_create and stamps the trace that produced its queue',
  /export function createTicket\(/.test(rulesLibSrc)
  && /runRules\(rules \|\| \[\], ruleCtx, 'on_create'\)/.test(rulesLibSrc)
  && /ruleRun: \{ \.\.\.trace, kept \}/.test(rulesLibSrc));
/* EVERY DOOR, INCLUDING THE NEXT ONE. A ticket a person creates anywhere —
 * the desk's New service request and Assets' Buy seats were found after the
 * first three — reaches the store only through createTicket's writer. So no
 * file but rules.js writes to `tickets` with addTo, a file that mints a ticket
 * id must hand it to createTicket (directly, or through raiseServiceRequest,
 * which calls it), and nothing but the rule tester calls runRules itself. */
ok('the shared service-request builder runs the rules through createTicket',
  /createTicket\(\{/.test(stripComments(files.find(f => f.rel.endsWith('src/lib/servicerequest.js'))?.text || '')));
/* Files that may put a ticket in the store without createTicket, each for a
 * stated reason. Add one only with the lead: a new entry is a door the routing
 * rules do not see.
 *   src/lib/rules.js — createTicket itself, the one writer.
 *   src/store/       — the store's own verbs (addTo, setCollection), the seed
 *                      and a reset: records loaded, not created.
 *   Automation- and rule-created tickets are out of scope for W17.15, but none
 *   exists today (no automation or rule action creates a ticket), so nothing
 *   is listed for them; when one is built it is listed here with its file. */
const TICKET_WRITERS_ALLOWED = ['src/lib/rules.js'];
const TICKET_WRITERS_ALLOWED_DIRS = ['src/store/'];
for (const f of files) {
  if (!f.rel.startsWith('src/') || TICKET_WRITERS_ALLOWED_DIRS.some(d => f.rel.startsWith(d))
    || TICKET_WRITERS_ALLOWED.some(a => f.rel.endsWith(a))) continue;
  const code = stripComments(f.text);
  ok(`no ticket is put in the store around createTicket by another route: ${f.rel}`,
    !/setCollection\(\s*['"]tickets['"]/.test(code) && !/\btickets:\s*\[\s*\.\.\./.test(code),
    'write a new ticket with createTicket({ ..., write: { addTo, uid } }) so the routing rules run on it');
  ok(`no new ticket runs the rules outside createTicket: ${f.rel}`,
    !/\brunRules\(/.test(code) || f.rel.endsWith('src/views/BusinessRules.jsx'),
    'call createTicket from src/lib/rules.js; only the rule tester calls runRules directly');
  ok(`no new ticket is written around createTicket: ${f.rel}`,
    !/addTo\(\s*['"]tickets['"]/.test(code),
    'write a new ticket with createTicket({ ..., write: { addTo, uid } }) so the routing rules run on it');
  ok(`a ticket minted in ${f.rel} goes through createTicket`,
    !/uid\(\s*['"]tkt['"]\s*\)/.test(code) || /\bcreateTicket\(|\braiseServiceRequest\(/.test(code),
    'a file that builds a new ticket must create it with createTicket');
}

/* ONE EXECUTOR AND ONE RESOLUTION ORDER, both in lib/ where two callers can
 * reach them. A view importing another view to run rules is what made the
 * TESTER the source of truth for production behaviour. */
for (const f of files) {
  if (!f.rel.startsWith('src/views/')) continue;
  const code = stripComments(f.text);
  ok(`no second rule executor in ${f.rel}`, !/function runRules\(/.test(code));
  ok(`no second SLA resolution order in ${f.rel}`,
    !/\.find\(\s*\w+\s*=>\s*\w+\.appliesTo\?\.kind === 'internal'/.test(code),
    'the order lives in src/lib/sla.js — record, then plan, then internal');
}

/* THE PORTAL HAS AN IDENTITY. The requester was hardcoded, so a Starter
 * founder's ticket was filed against an Enterprise org and got an Enterprise
 * clock — which made every plan-derived behaviour undemonstrable. */
ok('the portal requester is chosen, not hardcoded',
  /const \[personId, setPersonId\] = useState\(null\)/.test(portalSrc));

/* THE PORTAL SLICE CARRIES WHAT A CUSTOMER HAS TO BE TOLD. */
for (const key of ['problems', 'changes', 'slaPolicies', 'enrollments', 'lessonRecords']) {
  ok(`the portal slice carries ${key}`,
    new RegExp(`${key}: s\\.${key}`).test(portalSrc),
    'a screen cannot render a record the slice does not select');
}

/* ------------------------------------------------------------------ *
 * GUARDS — the portal after phase 3 (audit 2026-11-27, R9).
 *
 * Each of these is something the audit found by looking, and that nothing
 * would have noticed coming back.
 * ------------------------------------------------------------------ */

const portalCode = stripComments(portalSrc);

/* EVERY STEP HAS AN ADDRESS. The tab, the drill and every open record were
 * component state, so Back from inside a card left the portal and nothing
 * below the brand could be sent as a link. The card is read off the address
 * now; a `stack` held in state is that bug coming back. */
ok('the portal reads its card off the address',
  /function stackFromAddress\(/.test(portalSrc) && /const CARD_KEYS = \[/.test(portalSrc)
    && !/\[stack, setStack\]/.test(portalCode) && !/\[tab, setTab\]/.test(portalCode),
  'the drill position and the tab live in the hash, not in useState');

/* "PREVIEW IN PORTAL" LANDS ON WHAT WAS ASKED FOR (plan.md W9.9). The admin
 * side sends ?form= and ?subform=; the portal read neither. */
ok('the portal honours ?form= and ?subform=',
  /function resolvePortal\(/.test(portalSrc)
    && /formParam: q\.form, subformParam: q\.subform/.test(portalSrc));

/* ONE CARD. A request and an approval opened in the admin app's dialog and a
 * course replaced the page: four ways of moving in one module. */
ok('every record in the portal opens in the contained card',
  !/<Modal\b/.test(portalCode) && /function RequestCard\(/.test(portalSrc)
    && /function ApprovalCard\(/.test(portalSrc) && /function AcademyCard\(/.test(portalSrc),
  'the portal has one card; <Modal> in Portal.jsx is a second kind of dialog');

/* THE TRAIL CAN STEP UP ONE LEVEL. The card handed its trail to the shared
 * <Breadcrumbs>, which draws the last crumb it is given as the current page —
 * so the parent level was the one level the trail could not reach. */
ok('the card trail has no dead crumb', !/<Breadcrumbs\b/.test(portalCode) && /function CardTrail\(/.test(portalSrc),
  'every crumb the card prints is above the current level, so every one is a control');

/* THE WAY BACK TO THE APP IS LABELLED AND NEVER COVERED. It was a log-out glyph
 * with no words, underneath the overlay whenever a card was open. */
ok('the way back to the app is labelled', /Back to RelayHQ/.test(portalCode) && !/icon=\{LogOut\}/.test(portalCode));
ok('a card starts below the preview strip, so it never covers the way back',
  /STRIP\.below/.test(portalCode) && !/'fixed inset-0 /.test(portalCode),
  'an overlay on `inset-0` covers the strip the exit lives on');

/* NO ITEM IS A DEAD END (plan.md W9.1). 47 of the 197 items an employee could
 * reach had neither an answer nor a request form. Every portal form now names
 * a general request, and the portal offers it on any item with no form of its
 * own. Asserted over the seed, through the gates the portal runs, so a form
 * switched off or pointed at the wrong audience fails here rather than on a
 * customer. */
{
  const sfById = new Map((seed.subforms || []).map(f => [f.id, f]));
  const fits = (rec, aud) => !aud || aud === 'both' || (!!rec && (rec.audience === aud || rec.audience === 'both'));
  const usable = (sf, aud) => !!sf && sf.enabled !== false && fits(sf, aud);
  const stranded = [];
  for (const f of seed.forms || []) {
    const general = sfById.get(f.fallbackSubformId);
    ok(`form ${f.id} names a general request it is allowed to offer`, usable(general, f.audience),
      `fallbackSubformId: ${f.fallbackSubformId}`);
    ok(`form ${f.id}'s general request is a fault report`, general?.raises === 'incident', String(general?.raises));
    const scoped = (seed.catalog || []).filter(n => !(f.productIds || []).length || f.productIds.includes(n.id));
    const visit = (nodes) => {
      for (const n of nodes || []) {
        if (!fits(n, f.audience) || !n.audience) continue;
        if (n.type === 'item') {
          const own = (n.subformIds || []).some(id => usable(sfById.get(id), f.audience));
          if (!own && !usable(general, f.audience)) stranded.push(`${f.id} › ${n.id}`);
        }
        visit(n.children);
      }
    };
    visit(scoped);
  }
  ok('no item a portal shows is left with nothing to do', stranded.length === 0,
    `${stranded.length} stranded: ${stranded.slice(0, 5).join(', ')}`);
  const general = (seed.subforms || []).filter(sf => sf.routing?.byItem);
  ok('a form that routes by its item still names where it lands when the item says nothing',
    general.length > 0 && general.every(sf => queueIds.has(sf.routing.queueId)),
    general.map(sf => `${sf.id} → ${sf.routing?.queueId}`).join(', '));
  ok('the portal routes a by-item form through the item it was raised on',
    /intake\.routing\?\.byItem \? neighbourQueueId\(leafHelp, bySf, form\.audience\)/.test(portalSrc),
    'submit() must ask the item before it falls back to the form’s own queue');
}

/* ------------------------------------------------------------------ *
 * GUARDS — the seams between the modules that were rebuilt in parallel.
 *
 * Each of these is a fact that no single file can keep true on its own, which
 * is exactly the kind that survives one agent's own review and fails once the
 * work is joined.
 * ------------------------------------------------------------------ */

/* ONE COUNT OF WHAT A LEARNER HAS READ.
 *
 * `Learning` moved progress onto a credit model — a lesson read in the help
 * centre counts — and `Workspace.learningItem()` went on counting
 * `completedLessonIds` alone. Twelve of the 37 seeded enrolments then reported
 * two different figures depending on which module the reader stood in:
 * `enr-cole-launch` read "0 of 4 lessons · 0%" on the desk and "3 of 4 · 75%"
 * in Learning, for one record nobody had touched. The derivation is
 * '@/lib/reads.js' now, and a second copy of it in a view is that bug coming
 * back. */
for (const f of files) {
  if (!f.rel.startsWith('src/views/')) continue;
  const code = stripComments(f.text);
  ok(`no second read-credit derivation in ${f.rel}`,
    !/function creditOf\(/.test(code) && !/function readsBy\(/.test(code),
    'the credit order lives in src/lib/reads.js — marked lessons ∪ every recorded read');
}
ok('the desk counts a training row the same way Learning does',
  /creditOf\(enrollment, course, reads\)/.test(workspaceSrc),
  'learningItem() must credit every surface, not completedLessonIds alone');

/* A LESSON IS OPENED AS THE ATOM, IN PLACE (audit 2026-11-27, R8; plan W15.3).
 *
 * Learning was the audit's worst fit because it kept a second way of showing a
 * knowledge atom: a lesson pane that printed the atom's settings, and a player
 * that drew its slides and body — the lesson's words were the fifth click, and
 * its "Library" button left the module to reach the real record. Both are gone.
 * A lesson row opens the atom's own card by reference, the read is recorded
 * against the atom where it is opened, and nothing in this file changes the
 * page to show a record. Each of those is one edit away from coming back. */
{
  const learningSrc = stripComments(files.find(f => f.rel === 'src/views/Learning.jsx')?.text || '');
  ok('Learning.jsx was found for the lesson guards', learningSrc.length > 0);
  ok('a lesson row opens the atom\'s own card, by reference',
    /go\('knowledge', step\.lessonId\)/.test(learningSrc) && /openCard\(kind, id\)/.test(learningSrc),
    'the lesson IS the knowledge atom — open its card, never a pane or a player');
  ok('Learning.jsx never draws an atom\'s content itself',
    !/dangerouslySetInnerHTML|\.slides\b|\batom\.body\b/.test(learningSrc),
    'a second renderer for an atom is a copy waiting to drift — KnowledgeCard shows the lesson');
  ok('Learning.jsx never changes the page to show a record',
    !/\bnavigate\(/.test(learningSrc),
    'every record here opens with openCard(); the only page changes are the Library menu and the old-address redirect');
  ok('a course read is recorded against the atom, on the course surface',
    /addTo\('lessonRecords', \{[\s\S]{0,120}knowledgeId: lessonId,[\s\S]{0,120}source: 'course',[\s\S]{0,60}courseId: course\.id/.test(learningSrc),
    'completion must sit behind a LessonRecord carrying the atom id — never a copy of the atom');
  for (const name of ['CourseCard', 'CurriculumCard', 'LearnerCard', 'CoursesPanel', 'CurriculaPanel', 'LearnersPanel']) {
    ok(`Learning.jsx exports ${name}`, new RegExp(`export function ${name}\\(`).test(learningSrc),
      'src/cards/registry.js and src/views/Library.jsx mount these by name');
  }
}

/* THE ACADEMY LISTS THE COURSES OF WHOEVER IS SIGNED IN (phase 3, R9).
 *
 * It listed courses whose audience was `external` on every portal, so an
 * employee was offered one customer course and seven of the nine published
 * courses could not be reached from the portal at all. A course now runs the
 * same published-and-audience gate an answer does — and then the older rule
 * still applies on top: a course this portal cannot open a single lesson of is
 * not offered, because a card promising four lessons and delivering none is
 * the count disagreeing with the list.
 *
 * Until 2026-11-27 this block asserted the old definition ("external courses,
 * minus the ones with no readable lesson") and that the seed still held a
 * course the lesson rule alone would drop. The audience gate now removes that
 * course first, so what the seed has to keep live is the audience gate itself:
 * a published course that an internal portal must NOT offer. */
ok('the academy gates a course by published status and audience',
  /\.filter\(c => readableAtom\(c, form\?\.audience\)\)/.test(portalSrc),
  'academyCourses must run a course through the same gate an answer runs');
ok('the academy offers only courses this portal can open',
  /\.filter\(c => lessonIdsOf\(c\)\.some\(id => readableAtom\(byKb\.get\(id\), form\?\.audience\)\)\)/
    .test(portalSrc),
  'academyCourses must drop a course with no readable lesson for this audience');

{
  const kbById = new Map((seed.knowledge || []).map(k => [k.id, k]));
  const lessonsOf = (c) => (c.modules || []).flatMap(m => m.lessonIds || []);
  const shownTo = (rec, aud) => !!rec && rec.status === 'published'
    && (!aud || aud === 'both' || (!!rec.audience && (rec.audience === aud || rec.audience === 'both')));
  const offered = (f) => (seed.courses || [])
    .filter(c => shownTo(c, f.audience))
    .filter(c => lessonsOf(c).some(id => shownTo(kbById.get(id), f.audience)));
  const live = (seed.forms || []).filter(f => f.published !== false);
  const publishedCourses = (seed.courses || []).filter(c => c.status === 'published');

  for (const f of live) {
    ok(`the academy has something to offer on ${f.id}`, offered(f).length > 0,
      'a portal audience with no course at all has no Academy tab');
  }
  /* The finding this closes, as a number: every published staff course is
   * reachable from an employee portal, and none of them was. */
  const staffCourses = publishedCourses.filter(c => c.audience === 'internal');
  const employeePortal = live.find(f => f.audience === 'internal');
  ok('an employee is offered every published staff course',
    !!employeePortal && staffCourses.length >= 5
      && staffCourses.every(c => offered(employeePortal).includes(c)),
    `${employeePortal ? offered(employeePortal).length : 0} offered of ${staffCourses.length} staff courses`);
  ok('every published course is offered on some portal',
    publishedCourses.every(c => live.some(f => offered(f).includes(c))),
    publishedCourses.filter(c => !live.some(f => offered(f).includes(c))).map(c => c.id).join(', '));
  const withheld = live.some(f => publishedCourses.some(c => !shownTo(c, f.audience)));
  ok('a course some portal must not offer still exists in the seed', withheld,
    'the audience gate above defends a case the seed no longer has — check it is still the right gate');
}

/* A TICKET SAYS WHETHER IT HAS BEEN RESOLVED, WHEREVER IT IS BUILT.
 *
 * The SLA stops its clock on `resolvedAt` and nowhere else, so an absent key
 * and "not resolved yet" are different claims. Four paths build a ticket — the
 * portal, the desk, the shared service-request builder and the seat purchase in
 * Assets — and only the desk wrote the field. Every ticket builder is spelled
 * with `firstResponseAt`, which is what identifies one here. */
for (const f of files) {
  if (f.rel.startsWith('src/store/seed/')) continue;
  if (!/firstResponseAt:/.test(f.text)) continue;
  ok(`the ticket built in ${f.rel} declares resolvedAt`, /resolvedAt:/.test(f.text),
    'the SLA reads this field; an absent key is not the same claim as null');
}

/* AND IT SAYS WHICH COMPANY IT BELONGS TO.
 *
 * Every record lands in exactly one company, which is what lets `isExternal` be
 * derived rather than stored. All four ticket builders wrote `orgId: null` for
 * a staff request, because "internal" used to mean "no company at all" — so a
 * ticket raised during the demo fell out of every company-scoped count on the
 * desk. A staff request is not a ticket with no company; it is one of the
 * operator's own. */
for (const f of files) {
  if (f.rel.startsWith('src/store/seed/')) continue;
  if (!/firstResponseAt:/.test(f.text)) continue;
  const code = stripComments(f.text);
  ok(`the ticket built in ${f.rel} stamps a company`,
    /\borgId:/.test(code) && !/\borgId:\s*null\s*,/.test(code),
    'a staff request belongs to the operator — write selfOrgId(), not null');
}

/* The shared service-request builder is pure: it reads the store it is handed.
 * The company can only reach it through that slice. */
ok('the workspace slice carries settings, so a raised request can name its company',
  /\bsettings:\s*s\.settings/.test(workspaceSrc),
  'raiseServiceRequest() reads store.settings.selfOrgId and nothing else');

/* ------------------------------------------------------------------ *
 * THE CROSS-COMPANY DESK AND THE TIME BAND
 *
 * Each of these is a fact the workspace cannot keep true on its own once
 * somebody edits it in six months, and each one failed for real at least once
 * while it was being built.
 * ------------------------------------------------------------------ */

const wsCode = stripComments(workspaceSrc);

/* A screen cannot render a record the slice does not select. Both of these
 * were added for the Time lens and the card's time band. */
for (const key of ['timeEntries', 'contracts', 'organizations', 'settings']) {
  ok(`the workspace slice carries ${key}`,
    new RegExp(`\\b${key}:\\s*s\\.${key}`).test(wsCode),
    'the Time lens and the company column read these');
}

/* EVERY ROW NAMES ITS COMPANY. The four builders normalise four record types
 * into one row model; a builder that forgets `orgId` puts a row on a
 * cross-company desk with no company on it, which reads as the operator's. */
for (const [fn, field] of [
  ['ticketItem', 'ticket.orgId'],
  ['taskItem', 'task.orgId'],
  ['approvalItem', 'request.orgId'],
  ['learningItem', 'enrollment.orgId'],
]) {
  const start = wsCode.indexOf(`function ${fn}(`);
  const body = start >= 0 ? wsCode.slice(start, wsCode.indexOf('\nfunction ', start + 1)) : '';
  ok(`${fn}() stamps the company on the row`, body.includes(`orgId: ${field}`),
    'a row with no company on a cross-company desk reads as ours');
}

/* THE GRANT IS ENFORCED, NOT DECORATED. The desk resolves what it may do from
 * the child's own grant row rather than from `isExternal`, and the ticket card
 * gates its writes on the answer. */
ok('the desk resolves access from the grant', /accessFor\(data, item\.orgId, item\.kind\)/.test(wsCode));
ok('the ticket card gates its writes on the grant',
  /const canWork = GRANT_RANK\[access\.level\] >= GRANT_RANK\.work/.test(wsCode),
  'a card that draws a Read chip and still writes is a card that lies');

/* A TIME ENTRY HAS NO COMPANY OF ITS OWN. It reaches one through
 * `ticketId → ticket.orgId`, so the hours a client is shown and the ticket they
 * were booked against can never disagree. The writer must not invent a second
 * tenancy field. */
const writeStart = wsCode.indexOf("addTo('timeEntries'");
ok('the workspace writes time entries', writeStart > 0);
const writeBlock = wsCode.slice(writeStart, writeStart + 600);
for (const field of ['ticketId', 'personId', 'minutes', 'at', 'note', 'billable', 'contractId']) {
  ok(`a logged entry carries ${field}`, new RegExp(`\\b${field}:`).test(writeBlock),
    'an entry without an actor, a day and a note is a number nobody can defend');
}
ok('a logged entry carries no company of its own', !/\borgId:/.test(writeBlock),
  'an entry reaches its company through its ticket — a second field is a second thing to get wrong');

/* EVERY TASK BUILDER STAMPS A COMPANY TOO. The desk draws a company column on
 * every row now, so a task written live during a demo with no company renders
 * as belonging to nobody and falls out of every company-scoped count — the same
 * defect the four ticket builders had before the backfill. */
for (const m of wsCode.matchAll(/addTo\('tasks',\s*\{/g)) {
  const block = wsCode.slice(m.index, m.index + 500);
  ok('a task built in src/views/Workspace.jsx stamps a company',
    /\borgId:/.test(block),
    'write settings.selfOrgId, not nothing');
}

/* THE AUDIT SHIPS WITH THE FEATURE. Changing whether an hour is chargeable is
 * a money decision; if nothing records who did it and when, the "who and when"
 * on the screen is decoration. */
ok('the workspace writes to the activity log', /addTo\('activity'/.test(wsCode),
  'the billable-flag change and the log-time action both have to leave a trace');

/* COVERAGE IS DERIVED, NEVER STORED. Stamp it on an entry and deleting one
 * entry silently makes every later entry's stamp wrong. */
ok('coverage is computed over the period', /function coverageFor\(/.test(wsCode));
ok('coverage is not stamped on an entry',
  !/coverage:/.test(writeBlock) && !/includedAtLog/.test(wsCode),
  'same shape as "drift is derived, never stored"');

/* THE READINESS STRIP IS EXACTLY FIVE DERIVED COUNTS, on both of its bases. */
for (const fn of ['ticketStripTiles', 'timeStripTiles']) {
  const start = wsCode.indexOf(`function ${fn}(`);
  const body = start >= 0 ? wsCode.slice(start, wsCode.indexOf('\nfunction ', start + 1)) : '';
  const tiles = (body.match(/\{ id: '/g) || []).length;
  ok(`${fn}() returns exactly five tiles`, tiles === 5, `${tiles} tiles`);
}

/* BAND 2 IS SIX PILLS IN ONE ORDER — and the two that are NOT here are the
 * point of the guard (Phil, 2026-08-26).
 *
 * `company` is gone because company is already the scope control in band 1 LEFT.
 * The same word twice on one header is clutter, not information; one control
 * owns scope.
 *
 * `access` is gone because it was a filter with one honest answer. A row is on
 * this desk BECAUSE a grant admitted it, so filtering by the grant that admitted
 * it tells the reader nothing. The rung still renders on a redacted row, where
 * it is a fact about that row rather than a question put to the reader.
 *
 * If either name reappears in this list, the header has drifted back toward the
 * version Phil rejected, and this guard is how we find out. */
const defsStart = wsCode.indexOf('const FILTER_DEFS = useMemo(');
const defsBody = wsCode.slice(defsStart, wsCode.indexOf('  }, [onTime', defsStart));
const workPills = defsBody.slice(defsBody.indexOf('const byQueue'));
const pillOrder = [...workPills.matchAll(/id: '(\w+)', label:/g)].map(m => m[1]);
ok('the ticket desk carries the six pills in priority order',
  pillOrder.join(' ') === 'queue status priority sla assignment due',
  pillOrder.join(' '));
ok('band 2 does not duplicate the band 1 scope control',
  !pillOrder.includes('company'), pillOrder.join(' '));
ok('band 2 asks no question whose only answer is the grant',
  !pillOrder.includes('access'), pillOrder.join(' '));

/* THE RECORD IS A POP-UP CARD. The ticket card is a Modal and the stacked
 * panes it replaced do not come back under new names. */
ok('the ticket record is a pop-up card', /size="modalXl"/.test(wsCode));
for (const gone of ['function PartyRow', 'function MetaTabs', 'function SlaPanel']) {
  ok(`the ticket card does not restore ${gone.replace('function ', '')}`,
    !wsCode.includes(gone),
    'those three were a three-pane record stacked vertically inside a modal');
}

/* THE CHANGE RECORD IS A POP-UP CARD TOO, and this is the guard that keeps it
 * one. Changes.jsx held the last three-panel record page in the app: an early
 * `if (selectedId) return <ChangeDetail …>` that REPLACED the register, whose
 * body was a `@3xl:grid-cols-3` split — two columns of substance and a right
 * rail of schedule, affected items, links and people. Phil's standing rule
 * (CLAUDE.md, 2026-08-25) rejects that shape for any record, and a change IS a
 * record. Three things have to stay true for it to remain a card:
 *   1. the component is a card, not a page — no PageHeader inside it
 *   2. it renders as a Modal
 *   3. the register still renders behind it, so closing is a return
 */
const changesSrc = files.find(f => f.rel.endsWith('src/views/Changes.jsx'))?.text || '';
ok('Changes.jsx was found for the card guard', changesSrc.length > 0);
ok('the change record is a pop-up card, not a page',
  changesSrc.includes('function ChangeCard(') && !changesSrc.includes('function ChangeDetail('),
  'ChangeDetail was the full-page record takeover');
ok('the change card renders as a Modal', /<Modal\s[\s\S]{0,400}?size="modalXl"/.test(changesSrc));
ok('Changes.jsx no longer builds a three-column record body',
  !stripComments(changesSrc).includes('@3xl:grid-cols-3'),
  'that grid was the two-columns-plus-right-rail record page');
ok('the change register renders behind its card',
  !/if \(selectedId\) \{\s*\n\s*return selected/.test(changesSrc),
  'an early return on selectedId replaces the list instead of opening a card over it');

/* CHANGES AND PROBLEMS ARE SIBLINGS, AND THE CARD IS THE WHOLE RECORD (phase 3,
 * 2026-11-27). The audit found these two files doing one job differently in
 * thirteen places, and three of the change card's five dialogs able to dismiss
 * the card beneath them — a CAB vote was lost that way to a real mouse press.
 * What keeps that from coming back:
 *   1. each file exports its card for the shared host and mounts none itself
 *   2. nothing in either file navigates to another module to show a record
 *   3. nothing is stacked on the card: one Modal for the card, one for the
 *      create dialog (which opens from the page), no confirm dialog, no Menu
 *      hanging out of the footer
 *   4. both cards are built from the same parts, so they cannot drift again
 *   5. the Problems menu is in the address, not in local state
 */
const problemsSrc = files.find(f => f.rel.endsWith('src/views/Problems.jsx'))?.text || '';
ok('Problems.jsx was found for the card guard', problemsSrc.length > 0);
for (const [rel, src, card, own] of [
  ['Changes.jsx', changesSrc, 'ChangeCard', 'changes'],
  ['Problems.jsx', problemsSrc, 'ProblemCard', 'problems'],
]) {
  const code = stripComments(src);
  ok(`${rel} exports ${card} for the card host`, code.includes(`export function ${card}({ id, onClose })`));
  ok(`${rel} marks its card's Modal as the record`, /<Modal\s+record\b/.test(code));
  ok(`${rel} says so when the record is not there`, code.includes('<CardMissing'));
  ok(`${rel} mounts no record card of its own`, !new RegExp(`<${card}\\b`).test(code),
    'the card host in the app shell mounts it from ?card=');
  const elsewhere = [...code.matchAll(/\bnavigate\(\s*'([\w-]+)'/g)].map(m => m[1]).filter(s => s !== own);
  ok(`${rel} never navigates to another module`, elsewhere.length === 0, elsewhere.join(', '));
  ok(`${rel} opens records with openCard`, (code.match(/\bopenCard\(/g) || []).length >= 4);
  ok(`${rel} stacks no dialog on its card`,
    (code.match(/<Modal\b/g) || []).length === 2 && !/<ConfirmDelete\b/.test(code) && !/<Menu\b/.test(code),
    'one Modal is the card, one is the create dialog; pickers, the vote, cancel and delete are in the card');
  ok(`${rel} hides no control behind a hover`, !/group-hover:opacity|\bactions=\{/.test(code),
    'following or unlinking a record was an icon that existed only under a hovering mouse');
  ok(`${rel} builds its card from the shared parts`,
    ['CardStrip', 'LifecycleTrack', 'CardBlock', 'RecordRow', 'RecordFooter'].every(part => new RegExp(`<${part}\\b`).test(code)));
}
ok('the Problems menu is read from the address',
  !/useState\(\s*'open'\s*\)/.test(problemsSrc) && /navigate\('problems', v\)/.test(problemsSrc),
  'the lens was local state: a reload fell back to Open, and Open hides a resolved problem');
ok('the lifecycle on a card is drawn, not pressed',
  (() => {
    const parts = files.find(f => f.rel.endsWith('src/service/recordCard.jsx'))?.text || '';
    const at = parts.indexOf('export function LifecycleTrack(');
    const body = at < 0 ? '' : parts.slice(at, parts.indexOf('\nexport function ', at + 10));
    return body.length > 0 && !/<button|onClick/.test(body);
  })(),
  'a problem could jump to any state by pressing its ladder while a change could not be pressed at all');

/* EVERY MODULE IS ON ONE SIDE OF THE RECORD RULE.
 *
 * The 08-27 build let Knowledge, Learning and Forms ship as full pages because
 * the rule was prose. test/record-rule.js names every sidebar module as either
 * held to list → card (and card-check drives Chrome down its click path) or an
 * exception Phil granted. A module named in neither has had no decision. */
const appSrc = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8');
const navGroups = appSrc.slice(appSrc.indexOf('export const NAV_GROUPS'));
/* Since 2026-11-27 (audit R5) the portal and the styleguide open from the top bar
 * and are not sidebar items — but they are still destinations someone has to
 * have decided about, so TOP_ITEMS counts beside NAV_GROUPS. */
const topItems = appSrc.slice(appSrc.indexOf('export const TOP_ITEMS'));
const navIds = [
  ...[...navGroups.slice(0, navGroups.indexOf('\n];')).matchAll(/\{ id: '(\w+)'/g)].map(m => m[1]),
  ...[...topItems.slice(0, topItems.indexOf('\n];')).matchAll(/\{ id: '(\w+)'/g)].map(m => m[1]),
];
ok('the modules were found for the record rule', navIds.length >= 9 && navIds.includes('portal'), navIds.join(' '));
for (const id of navIds) {
  const held = id in RECORD_MODULES, exempt = id in EXCEPTIONS;
  ok(`${id} is on exactly one side of the record rule`, held !== exempt,
    held && exempt ? 'both held and exempt' : 'neither held nor exempt — decide, and ask Phil before exempting');
}
for (const id of [...Object.keys(RECORD_MODULES), ...Object.keys(EXCEPTIONS)]) {
  ok(`record rule names a real module: ${id}`, navIds.includes(id));
}
for (const [id, e] of Object.entries(EXCEPTIONS)) {
  ok(`the ${id} exception records when and why it was granted`,
    /^\d{4}-\d{2}-\d{2}$/.test(e.granted || '') && (e.why || '').length > 20);
}
for (const [name, spec] of Object.entries({ ...RECORD_MODULES, ...EXTRA_PROBES })) {
  ok(`${name} reaches its card within ${MAX_CLICKS} clicks`, spec.path.length >= 1 && spec.path.length <= MAX_CLICKS,
    `${spec.path.length} clicks`);
}
for (const [name, item] of Object.entries(KNOWN_VIOLATIONS)) {
  ok(`known violation ${name} is tied to a work item`, /^W\d+\.\d+$/.test(item), item);
}

/* ASSETS LEAVES ITS OWN MODULE.
 *
 * Every one of its 18 navigations pointed back at `assets`, so the estate was a
 * cul-de-sac: the ticket about a machine, the change that touches it and the
 * catalog item it answers for were all reachable data with nowhere to go. */
const assetsSrc = files.find(f => f.rel.endsWith('src/views/Assets.jsx'))?.text || '';
ok('Assets.jsx was found for the outbound-edge guard', assetsSrc.length > 0);

/* …AND IT LEAVES IN PLACE (2026-11-27, audit R2 and R4).
 *
 * The guard above used to be satisfied by a `navigate()` to another module —
 * which is exactly what Phil ruled out: the ticket about a machine opened in
 * Workspace, and Close landed on a list the reader had never opened. The exit
 * is now a CARD over the page the reader is on, so the same promise is held
 * more strictly: the estate still reaches the ticket, the change and the
 * catalog item by name; it reaches them with `openCard`; every kind it opens
 * is one the registry knows; and no `navigate()` in the file leaves the module
 * at all — not to another module, and not to another tab to show a record,
 * which is what the id segment in `navigate('assets', tab, id)` was. */
const assetsCode = stripComments(assetsSrc);
const assetsNav = [...assetsCode.matchAll(/navigate\(([^)]*)\)/g)].map(m => m[1].trim());
ok('Assets.jsx changes page only with its own menu',
  assetsNav.length > 0 && assetsNav.every(args => /^'assets',\s*\w+$/.test(args)),
  `navigate(${assetsNav.filter(args => !/^'assets',\s*\w+$/.test(args)).join(') · navigate(')}) — a record opens with openCard, never by navigating`);
const assetsKinds = [...new Set([...assetsCode.matchAll(/openCard\('([a-z]+)'/g)].map(m => m[1]))];
const ESTATE_KINDS = ['asset', 'location', 'contract'];
ok('the estate can be left', assetsKinds.some(kind => !ESTATE_KINDS.includes(kind)),
  'every openCard() in Assets.jsx opens an estate record — the module is a cul-de-sac again');
for (const kind of ['ticket', 'change', 'catalogitem']) {
  ok(`an estate card opens its ${kind} as a card`, assetsKinds.includes(kind),
    `no openCard('${kind}', …) in Assets.jsx — that record is named and cannot be followed`);
}
const registrySrc = files.find(f => f.rel.endsWith('src/cards/registry.js'))?.text || '';
const registryKinds = [...registrySrc.matchAll(/^\s{2}(\w+):\s+\{ file:/gm)].map(m => m[1]);
ok('the card registry was found for the estate guard', registryKinds.length >= 20, `${registryKinds.length} kinds`);
ok('every card Assets.jsx opens is a kind the registry knows',
  assetsKinds.every(kind => registryKinds.includes(kind)),
  assetsKinds.filter(kind => !registryKinds.includes(kind)).join(' '));

/* THE ESTATE'S OWN CARDS KEEP THE FRAME'S CONTRACT (docs/playbooks/phase3-build.md §1).
 *
 * `src/cards/registry.js` names four exports from this file. A card that is
 * not exported shows "cannot be opened here yet" from every other module, and
 * a card whose Modal is not marked `record` silently loses the one-step back
 * link — neither fails a build. Dialogs opened from a card must NOT carry the
 * mark, so the count is exact: the unit, the licence, the site, the agreement,
 * the asset model (W17.10.12), and the one draft frame the five "New …" cards
 * share (`DraftCard`). */
for (const name of ['AssetCard', 'LocationCard', 'ContractCard', 'AssetModelCard']) {
  ok(`Assets.jsx exports ${name}({ id, onClose })`,
    new RegExp(`export function ${name}\\(\\{ id, onClose \\}\\)`).test(assetsCode));
}
/* W17.10.12.3: the draft frame moved to src/service/recordCard.jsx (`DraftCard`), where the
 * identity provider's draft in Users shares it. It is still counted, exactly: five frames here,
 * plus the shared one, which must itself be a record Modal, and which the five drafts use. */
const assetsModals = assetsCode.match(/<Modal\b/g) || [];
const assetsRecordModals = assetsCode.match(/<Modal\s+record\b/g) || [];
const sharedParts = stripComments(files.find(f => f.rel.endsWith('src/service/recordCard.jsx'))?.text || '');
const draftAt = sharedParts.indexOf('export function DraftCard(');
const draftBody = draftAt < 0 ? '' : sharedParts.slice(draftAt, sharedParts.indexOf('\nfunction ', draftAt + 10));
ok('every estate card is a record in the card frame, and nothing else is',
  assetsRecordModals.length === 5 && assetsModals.length === 5
    && /<Modal\s+record\b/.test(draftBody) && (draftBody.match(/<Modal\b/g) || []).length === 1
    && (assetsCode.match(/<DraftCard\b/g) || []).length === 5,
  `${assetsRecordModals.length} of ${assetsModals.length} Modals carry \`record\`, ${(assetsCode.match(/<DraftCard\b/g) || []).length} drafts use the shared frame — expected the unit, the licence, the site, the agreement and the model here, and the five drafts in recordCard's DraftCard`);
ok('a missing estate record says so instead of drawing an empty card',
  (assetsCode.match(/<CardMissing kind="(asset|location|contract|assetmodel)"/g) || []).length === 4);

/* SINGLE-COMPANY MODE IS DRAWN IN ONE PLACE (playbook §4).
 *
 * The page and all three cards read the estate through `useEstate()`, which is
 * where `ownRecords` scopes units, licences and agreements to the operator. A
 * component that reads `s.assets` or `s.contracts` straight from the store
 * shows a client's records in the single-company build, and nothing else would
 * notice. `GrantLine` is the one reader allowed past it: it counts a client's
 * whole estate, and only renders in the multi-company build. */
ok('the estate is scoped by ownRecords', /ownRecords\(allAssets,/.test(assetsCode) && /ownRecords\(allContracts,/.test(assetsCode));
const rawEstateReads = [...assetsCode.matchAll(/useStore\(s => s\.(assets|contracts)\)/g)].length;
ok('only useEstate() and GrantLine read the estate collections from the store', rawEstateReads === 3,
  `${rawEstateReads} direct reads of s.assets / s.contracts — a list that bypasses useEstate() ignores single-company mode`);

/* A RENEWAL DECISION RAISES A TASK, AND THE SEAT PURCHASE STAYS A TICKET.
 *
 * Phil, 2026-11-28 (AS1): "I like it raising a task instead of a ticket". The
 * two acts sit a screen apart in one file and build near-identical records, so
 * the easy regression is to "tidy" them back onto one builder. Each is held to
 * its own collection; the task carries the operator's company like every other
 * task; and changing the answer must patch the task it already raised rather
 * than add a second one. */
const decideBlock = assetsCode.slice(assetsCode.indexOf('function decideRenewal('), assetsCode.indexOf('function renewalDue('));
ok('decideRenewal was found for the renewal guard', decideBlock.length > 400, `${decideBlock.length} characters`);
ok('a renewal decision raises a task, not a ticket',
  /addTo\('tasks',/.test(decideBlock) && !/addTo\('tickets',/.test(decideBlock) && !/estateTicket\(/.test(decideBlock));
ok('re-deciding a renewal updates the task it already raised', /patchIn\('tasks', existing\.id/.test(decideBlock));
ok('the renewal task is stamped with the operator\'s company', /\borgId:\s*selfOrgId\(\)/.test(decideBlock),
  'a task with no company falls out of every company-scoped count — write selfOrgId(), not nothing');
ok('the agreement card opens the task it raised as a card', assetsKinds.includes('task'));
const buyBlock = assetsCode.slice(assetsCode.indexOf('function buySeats('), assetsCode.indexOf('function LicenceCard('));
ok('the seat purchase is still a ticket',
  buyBlock.length > 200 && /estateTicket\(/.test(buyBlock)
  /* W17.15: written through createTicket, so the routing rules run on it. */
  && /createTicket\(\{\s*draft: ticket/.test(buyBlock) && /write: \{ addTo, uid \}/.test(buyBlock)
  && !/addTo\('tasks',/.test(buyBlock));

/* A PERSON THE ESTATE NAMES IS A LINK TO THAT PERSON (X5, playbook §9).
 *
 * `personName()` returns a string, and a string in JSX is a name that goes
 * nowhere. It is still needed where a string is what the code wants — an
 * avatar's name, the search haystack, a movement's fallback note — so the
 * guard is on the one shape that prints it: a JSX child. */
ok('Assets.jsx prints people through PersonLink',
  /import \{ PersonLink \} from '@\/components\/PersonLink\.jsx'/.test(assetsCode) && /<PersonLink\b/.test(assetsCode));
const printedNames = [...assetsCode.matchAll(/(?:^|>)[ \t]*\{personName\(/gm)].length;
ok('no person is printed as plain text from an id in Assets.jsx', printedNames === 0,
  `${printedNames} JSX children print personName() directly — render <Who> (PersonLink) so the name opens the person`);

/* EVERY MOVEMENT THE MODAL OFFERS ACTUALLY WRITES ONE.
 *
 * Seven movements were drawn in the history and two could be performed, so 42
 * of the 76 seeded events had no producer. `received` was the one exception
 * until W17.10.12 gave it a writer: stock arrives by CREATING a unit, and the
 * new-unit card writes it. So every label is held now, `received` included. */
/* The value can be a ternary — a move off a holder is a `transfer` and a move
 * off nobody is a `checkout` — so every quoted token on an `action:` is
 * collected, not just a bare literal. */
const movementActions = new Set(
  [...stripComments(assetsSrc).matchAll(/action: ([^,\n]+)/g)]
    .flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(q => q[1])),
);
const actionBlock = assetsSrc.slice(
  assetsSrc.indexOf('const ACTION = {'),
  assetsSrc.indexOf('};', assetsSrc.indexOf('const ACTION = {')),
);
for (const m of actionBlock.matchAll(/^\s{2}(\w+):/gm)) {
  const key = m[1];
  ok(`the movement "${key}" has a writer`, movementActions.has(key),
    'a label in the history that nothing can produce is a drawn act, not a real one');
}

/* ------------------------------------------------------------------ *
 * THE ESTATE READ THROUGH IMPACT.
 *
 * A configuration item is an `assets` row read through `dependsOnIds`, not a
 * second collection — so the field carries the whole weight and these are the
 * guards that make it trustworthy. A dangling edge is worse than no edge: the
 * impact count would silently drop it, and an impact count that quietly
 * under-reports is exactly the failure a CMDB exists to prevent.
 * ------------------------------------------------------------------ */

const assetById = new Map((seed.assets || []).map(a => [a.id, a]));
const badEdges = [];
for (const a of seed.assets || []) {
  if (a.dependsOnIds == null) continue;
  if (!Array.isArray(a.dependsOnIds)) { badEdges.push(`${a.id}: dependsOnIds is not an array`); continue; }
  for (const id of a.dependsOnIds) {
    if (id === a.id) badEdges.push(`${a.id}: depends on itself`);
    else if (!assetById.has(id)) badEdges.push(`${a.id} → ${id} (dangling)`);
  }
}
ok('every dependency an asset records resolves to another asset',
  badEdges.length === 0, badEdges.slice(0, 5).join(' | '));

/* No unit may sit in its own blast radius. A cycle makes "what stops if this
 * one does" unanswerable, and the traversal that answers it would loop. */
const cycles = [];
for (const a of seed.assets || []) {
  const seen = new Set();
  const queue = [...(a.dependsOnIds || [])];
  while (queue.length) {
    const next = queue.shift();
    if (next === a.id) { cycles.push(a.id); break; }
    if (seen.has(next)) continue;
    seen.add(next);
    for (const up of assetById.get(next)?.dependsOnIds || []) queue.push(up);
  }
}
ok('the dependency graph has no cycles', cycles.length === 0, [...new Set(cycles)].join(', '));

/* THE ESTATE IS PER-COMPANY, AND THE RUNGS ARE EXERCISED AGAINST REAL ROWS.
 *
 * Every asset belonged to Northwind until the client kit landed, which meant
 * three of the four Estate grants governed an empty set — a grant that has
 * never had a record behind it has never been tested. */
const estateOwners = new Map();
for (const a of seed.assets || []) estateOwners.set(a.orgId, (estateOwners.get(a.orgId) || 0) + 1);
ok('more than one company owns part of the estate', estateOwners.size > 1,
  `${estateOwners.size} companies own assets`);

const selfIdForEstate = seed.settings?.selfOrgId;
const estateRungsInUse = new Set();
for (const [orgId, count] of estateOwners) {
  if (!orgId || orgId === selfIdForEstate || count === 0) continue;
  const org = (seed.organizations || []).find(o => o.id === orgId);
  estateRungsInUse.add(org?.grants?.estate?.level || 'none');
}
ok('the Estate grant is exercised at more than one rung against real rows',
  estateRungsInUse.size > 1, [...estateRungsInUse].join(', '));

/* A client's kit is still OUR responsibility: `orgId` says whose it is and
 * `managedById` says who looks after it, and collapsing the two is how a
 * managed estate loses track of who to call. */
const unmanagedClientKit = (seed.assets || []).filter(
  a => a.orgId && a.orgId !== selfIdForEstate && a.kind === 'hardware' && !a.managedById,
).map(a => a.id);
ok('every client-owned unit still names the person responsible for it',
  unmanagedClientKit.length === 0, unmanagedClientKit.join(', '));

/* ------------------------------------------------------------------ *
 * The portal never announces that an atom is also a lesson.
 *
 * Standing decision, docs/decisions.md 2026-08-23: the reader arrived holding
 * a problem, so the portal drops the view count, the objective and the "also a
 * lesson in" banner. Reading is recorded as LessonRecord{ source: 'deflection' }
 * and is NOT surfaced.
 *
 * The decision was broken in the seed rather than in a view: a subcategory
 * description read "Every atom here is also a lesson in the Support Agent (now Support Specialist)
 * curriculum", and Portal.jsx renders node.description verbatim on three
 * surfaces. A rule that lives only in a view can be undone by a string, so it
 * is asserted over the strings a portal reader can actually see.
 * ------------------------------------------------------------------ */

const LESSON_TELL = /\b(also a lesson|counts toward|counts towards|part of a course|earns? (?:you )?credit)\b/i;

function portalStrings() {
  const out = [];
  walkCatalog(seed.catalog, (n, trail) => {
    const at = [...trail, n.name].join(' › ');
    if (n.name) out.push([`catalog node name · ${at}`, n.name]);
    if (n.description) out.push([`catalog node description · ${at}`, n.description]);
  });
  for (const k of seed.knowledge || []) {
    if (k.summary) out.push([`atom summary · ${k.id}`, k.summary]);
  }
  for (const sf of seed.subforms || []) {
    if (sf.description) out.push([`subform description · ${sf.id}`, sf.description]);
    if (sf.confirmation) out.push([`subform confirmation · ${sf.id}`, sf.confirmation]);
  }
  for (const si of seed.serviceItems || []) {
    if (si.description) out.push([`service item description · ${si.id}`, si.description]);
    if (si.shortDescription) out.push([`service item shortDescription · ${si.id}`, si.shortDescription]);
  }
  return out;
}

for (const [where, str] of portalStrings()) {
  ok(`no lesson announcement on a portal-visible string — ${where}`, !LESSON_TELL.test(str), JSON.stringify(str).slice(0, 160));
}

/* ------------------------------------------------------------------ *
 * The portal does not speak the model's vocabulary to a requester.
 *
 * W11.4 removed 629 explainer strings on the principle that a rendered string
 * reports a state or names the next action. The other half of that principle
 * is WHOSE words it uses. A person raising a request has no idea what an
 * "intake", a "subform", an "atom" or a "catalog node" is — those are authoring
 * words, and Portal.jsx:3066 shipped "Pick the intake that fits" to a requester
 * for months because nothing looked.
 *
 * Scoped to titles and labels in the portal, because that is the surface a
 * non-employee reads. Prop names, variables, comments and internal collections
 * are untouched — this asserts over rendered copy only.
 * ------------------------------------------------------------------ */

const MODEL_WORDS = /\b(intake|subform|atom|catalog node|knowledge id|audience|deflect(?:ion)?|placement|dead end|entity|slug|seed)\b/i;

for (const f of files) {
  if (f.rel !== 'src/views/Portal.jsx') continue;
  const bad = [];
  const re = /\b(?:title|label|hint|placeholder|heading|subtitle)=(?:"([^"]{2,})"|'([^']{2,})')/g;
  let m;
  const body = stripComments(f.text);
  while ((m = re.exec(body))) {
    const str = m[1] || m[2];
    if (MODEL_WORDS.test(str)) bad.push(str);
  }
  ok('the portal speaks no model vocabulary to a requester', bad.length === 0, bad.join(' | ').slice(0, 200));
}

/* ------------------------------------------------------------------ *
 * `divide-y` must carry a divide-* colour, never a border-* one.
 *
 * The same bug as the interpolated colour class, wearing a third hat.
 * Tailwind v4's preflight is `border: 0 solid` — width and style, NO colour —
 * and `.divide-y > :not(:last-child)` sets border width and style only. So a
 * `border-stone-200` class on the PARENT does not colour the children's
 * dividers (border-color does not inherit); the divider falls back to
 * `currentColor` and renders in the TEXT colour, near-black.
 *
 * 22 call sites across 8 views shipped that way and the lines read as heavy
 * rules instead of hairlines. Phil spotted it by eye on the live site.
 * ------------------------------------------------------------------ */

for (const f of files) {
  if (!f.rel.startsWith('src/views/') && !f.rel.startsWith('src/ds/')) continue;
  const bad = [];
  for (const line of stripComments(f.text).split('\n')) {
    if (!/\bdivide-[xy]\b/.test(line)) continue;
    if (/t\.divide(Soft)?\b|\bdivide-(stone|gray|slate|neutral|transparent|current)/.test(line)) continue;
    bad.push(line.trim().slice(0, 110));
  }
  ok(`divide-y carries a divide colour in ${f.rel}`, bad.length === 0, bad.join(' ⏎ ').slice(0, 220));
}

/* ------------------------------------------------------------------ *
 * PUSH-DOWN AND INHERITANCE
 *
 * A child company's catalog is a DERIVATION, never a copy. The parent's tree
 * plus the handful of fields the child overrode resolve into the tree the child
 * reads, and the five provenance tags partition that tree — every row counted
 * once, in exactly one tag.
 *
 * RULE 0 IS THE POINT OF THIS BLOCK. What pushes down is the PLACEMENT. The
 * last four guards drive the real writers over the real seed and assert that
 * `knowledge` and `subforms` are the same size afterwards — because a guard
 * that only reads the seed cannot catch a push that copies an atom, and that is
 * the one failure this whole design exists to prevent.
 * ------------------------------------------------------------------ */

const INH = await import('../src/lib/inheritance.js');
const PUSH = await import('../src/lib/pushdown.js');
const storeMod = await import('../src/store/store.js');

const orgById = new Map((seed.organizations || []).map(o => [o.id, o]));
const catalogNodeById = new Map();
walkCatalog(seed.catalog, (n) => catalogNodeById.set(n.id, n));

const storefront = (seed.catalog || []).find(p => p.id === 'cat-p-storefront');
ok('the storefront product carries a version', !!storefront?.version, String(storefront?.version));

/* A release is a LOG, not a snapshot: every revision names the value it moved
 * from, which is what lets a child still on the previous version read the
 * previous value without anybody storing it twice. */
const revisionProblems = [];
walkCatalog(seed.catalog, (n, trail) => {
  for (const r of n.revisions || []) {
    const at = [...trail, n.name].join(' › ');
    if (!Number.isInteger(r.version)) revisionProblems.push(`${at}: revision with no version`);
    if (!INH.FIELD_ORDER.includes(r.field)) revisionProblems.push(`${at}: revision on unknown field ${r.field}`);
    if (r.to === undefined) revisionProblems.push(`${at}: revision with no new value`);
    if (r.from === undefined) revisionProblems.push(`${at}: revision on ${r.field} does not record what it moved FROM — a child a version behind cannot read through`);
    if (!r.at || !r.byId) revisionProblems.push(`${at}: revision with no stamp`);
  }
});
ok('every catalog revision records a version, a field, both values and a stamp',
  revisionProblems.length === 0, revisionProblems.slice(0, 4).join(' | '));

ok('v4 is 7 field changes across 6 nodes plus 1 new item',
  INH.revisionsSince(storefront, 3).length === 7 && INH.arrivalsSince(storefront, 3).length === 1,
  `${INH.revisionsSince(storefront, 3).length} revisions, ${INH.arrivalsSince(storefront, 3).length} arrivals`);

/* ---- the child's stored rows ---- */

const cnProblems = [];
for (const row of seed.childNodes || []) {
  const at = row.id;
  if (!['catalog', 'service', 'course'].includes(row.kind)) cnProblems.push(`${at}: unknown kind ${row.kind}`);
  if (!orgById.has(row.orgId)) cnProblems.push(`${at}: unknown company ${row.orgId}`);
  if (row.local) {
    if (row.nodeId) cnProblems.push(`${at}: a local row names a parent node`);
    if (!catalogNodeById.has(row.parentNodeId)) cnProblems.push(`${at}: local row hangs off an unknown node`);
    if (row.inheritedFrom || row.inheritedVersion) cnProblems.push(`${at}: a local row claims lineage it does not have`);
  } else {
    if (!catalogNodeById.has(row.nodeId)) cnProblems.push(`${at}: stands for an unknown node ${row.nodeId}`);
    if (!orgById.has(row.inheritedFrom)) cnProblems.push(`${at}: inheritedFrom does not resolve`);
    if (!Number.isInteger(row.inheritedVersion)) cnProblems.push(`${at}: no inheritedVersion`);
  }
  for (const [field, o] of Object.entries(row.overrides || {})) {
    if (!INH.OVERRIDABLE_FIELDS.includes(field)) cnProblems.push(`${at}: overrides ${field}, which is not overridable`);
    if (!o || o.value === undefined) cnProblems.push(`${at}: ${field} override stores no value`);
    if (!o?.at || !o?.byId) cnProblems.push(`${at}: ${field} override carries no who-and-when`);
  }
  if (row.hidden && (!row.hiddenAt || !row.hiddenById)) cnProblems.push(`${at}: hidden with no stamp`);
}
ok('every child node row resolves and every override names a field, a value and a stamp',
  cnProblems.length === 0, cnProblems.slice(0, 4).join(' | '));

/* A child row must never carry an atom's CONTENT. It may cite one by id, and
 * that is the whole of Rule 0 expressed as a shape. */
const ATOM_CONTENT = ['body', 'slides', 'fields', 'summary', 'objective', 'title'];
const contentLeak = [];
for (const row of seed.childNodes || []) {
  for (const key of ATOM_CONTENT) {
    if (key in row) contentLeak.push(`${row.id} carries ${key}`);
    if (row.overrides && key in row.overrides) contentLeak.push(`${row.id}.overrides carries ${key}`);
  }
  for (const field of ['knowledgeIds', 'subformIds']) {
    for (const id of row.overrides?.[field]?.value || []) {
      const pool = field === 'knowledgeIds' ? knowledgeIds : subformIds;
      if (!pool.has(id)) contentLeak.push(`${row.id}.${field} → ${id} does not resolve`);
    }
  }
}
ok('no child node row stores an atom — it cites one, and the citation resolves',
  contentLeak.length === 0, contentLeak.slice(0, 4).join(' | '));

/* A company that holds a tree must have granted Catalog & config, and a
 * company that has not must hold nothing. */
const holdProblems = [];
for (const o of seed.organizations || []) {
  const level = o.grants?.catalog?.level || (o.parentId === null ? 'work' : 'none');
  const rows = INH.rowsFor(seed.childNodes, o.id);
  if (o.catalogHeld) {
    if (!['read', 'work'].includes(level)) holdProblems.push(`${o.name} holds a catalog without granting one`);
    if (!catalogNodeById.has(o.catalogHeld.productId)) holdProblems.push(`${o.name} holds an unknown product`);
    if (!['suggest', 'require'].includes(o.catalogHeld.mode)) holdProblems.push(`${o.name} has no push mode`);
  } else if (rows.length) {
    holdProblems.push(`${o.name} stores ${rows.length} rows over a tree it does not hold`);
  }
  /* A read grant cannot author an override, so it cannot be on `suggest` —
   * there would be nothing for it to decline. */
  if (level === 'read' && o.catalogHeld?.mode === 'suggest') {
    holdProblems.push(`${o.name} is on suggest with only a read grant`);
  }
}
ok('a company holds a catalog only where it granted one, and a read grant is on require',
  holdProblems.length === 0, holdProblems.join(' | '));

/* ---- resolution ---- */

const halcyon = orgById.get('org-halcyon');
const halcyonRows = INH.rowsFor(seed.childNodes, 'org-halcyon');
const heldNow = halcyon.catalogHeld.version;
const treeNow = INH.resolveTree(storefront, halcyonRows, heldNow);
const treeNext = INH.resolveTree(storefront, halcyonRows, 4);
const countsNow = INH.provenanceCounts(treeNow);
const flatNow = INH.flattenTree(treeNow);

ok('the five provenance tags partition the resolved tree',
  Object.values(countsNow).reduce((a, b) => a + b, 0) === flatNow.length,
  `${Object.values(countsNow).reduce((a, b) => a + b, 0)} tagged vs ${flatNow.length} rows`);

ok('a customised node keeps the parent’s id, so its address cannot move',
  flatNow.some(f => f.node.id === 'cat-i-import-catalog' && f.node.prov.tag === 'modified'
    && f.trail.map(n => n.name).join(' › ') === 'Northwind Storefront › Getting started'),
  flatNow.find(f => f.node.id === 'cat-i-import-catalog')?.trail.map(n => n.name).join(' › '));

ok('Halcyon resolves 36 rows at v3 out of 4 stored ones',
  flatNow.length === 36 && halcyonRows.length === 4,
  `${flatNow.length} resolved from ${halcyonRows.length} stored`);

ok('taking v4 moves Halcyon to 37 rows and 33 inherited, with nothing stored',
  INH.flattenTree(treeNext).length === 37 && INH.provenanceCounts(treeNext).inherited === 33,
  JSON.stringify(INH.provenanceCounts(treeNext)));

ok('Lumen resolves the whole tree out of ZERO stored rows',
  INH.rowsFor(seed.childNodes, 'org-lumen').length === 0
  && INH.flattenTree(INH.resolveTree(storefront, [], 4)).length === 36,
  `${INH.rowsFor(seed.childNodes, 'org-lumen').length} stored`);

/* An un-overridden field reads THROUGH, at the version the child holds — which
 * is the difference between "behind by 1" meaning something and being a label. */
const importNode = catalogNodeById.get('cat-i-import-catalog');
ok('an un-overridden field reads the parent value as of the version held',
  INH.valueAtVersion(importNode, 'knowledgeIds', 3).length === 2
  && INH.valueAtVersion(importNode, 'knowledgeIds', 4).length === 1,
  `v3 ${INH.valueAtVersion(importNode, 'knowledgeIds', 3).length} · v4 ${INH.valueAtVersion(importNode, 'knowledgeIds', 4).length}`);

ok('a node overrides only fields it stores, and stores only 3 of 11 on the busiest one',
  INH.readsThroughCount(halcyonRows.find(r => r.nodeId === 'cat-i-import-catalog')) === 8,
  String(INH.readsThroughCount(halcyonRows.find(r => r.nodeId === 'cat-i-import-catalog'))));

/* ---- the preview, before anything is written ---- */

const hcPreview = INH.previewPush({ product: storefront, rows: halcyonRows, heldVersion: 3, toVersion: 4, mode: 'suggest' });
ok('the release reaches Halcyon as 6 merges, 1 decision and 1 arrival',
  hcPreview.merges.length === 6 && hcPreview.decisions.length === 1 && hcPreview.arrivals.length === 1,
  `${hcPreview.merges.length}/${hcPreview.decisions.length}/${hcPreview.arrivals.length}`);

ok('the same release reaches a company with no overrides as 7 merges and 0 decisions',
  (() => {
    const p = INH.previewPush({ product: storefront, rows: [], heldVersion: 3, toVersion: 4, mode: 'require' });
    return p.merges.length === 7 && p.decisions.length === 0;
  })(), 'the override record is what turns 7 decisions into 1');

ok('under require the conflict is a deletion, not a question',
  (() => {
    const p = INH.previewPush({ product: storefront, rows: halcyonRows, heldVersion: 3, toVersion: 4, mode: 'require' });
    return p.decisions.length === 0 && p.deletions.length === 1;
  })(), 'a require push must never report that nothing happened');

const inhSrc = readFileSync(join(ROOT, 'src/lib/inheritance.js'), 'utf8');
ok('a push reports zero atoms copied, and the zero is hard-coded rather than passed in',
  hcPreview.atomsCopied === 0
  && /atomsCopied: 0,/.test(inhSrc)
  && !/previewPush\(\{[^}]*atomsCopied/.test(inhSrc),
  'atomsCopied is a fact about the algorithm, not an argument a caller supplies');

/* ---- the writers, driven for real ---- */

const live = buildSeed();
storeMod.initStore(live);
const st = () => storeMod.getState();
const atomsBefore = [st().knowledge.length, st().subforms.length];
const parentBefore = INH.flattenTree(st().catalog.find(p => p.id === 'cat-p-storefront')).length;
const activityBefore = st().activity.length;

PUSH.publishRelease({
  orgs: [st().organizations.find(o => o.id === 'org-halcyon')],
  product: st().catalog.find(p => p.id === 'cat-p-storefront'),
  toVersion: 4,
  modes: { 'org-halcyon': 'suggest' },
  childNodes: st().childNodes,
  actorId: 'usr-admin',
});
ok('a suggest push does NOT move a company that has a decision waiting',
  st().organizations.find(o => o.id === 'org-halcyon').catalogHeld.version === 3,
  'the version is the record that the question was answered');

PUSH.takeRelease({
  org: st().organizations.find(o => o.id === 'org-halcyon'),
  product: st().catalog.find(p => p.id === 'cat-p-storefront'),
  toVersion: 4,
  choices: { 'cat-i-import-catalog::description': 'child' },
  rows: INH.rowsFor(st().childNodes, 'org-halcyon'),
  actorId: 'usr-admin',
});
ok('answering the decision moves the company onto the release',
  st().organizations.find(o => o.id === 'org-halcyon').catalogHeld.version === 4);

const takenTree = INH.resolveTree(
  st().catalog.find(p => p.id === 'cat-p-storefront'),
  INH.rowsFor(st().childNodes, 'org-halcyon'), 4,
);
ok('after taking the release the child reads 37 rows, still out of 4 stored ones',
  INH.flattenTree(takenTree).length === 37 && INH.rowsFor(st().childNodes, 'org-halcyon').length === 4,
  `${INH.flattenTree(takenTree).length} resolved from ${INH.rowsFor(st().childNodes, 'org-halcyon').length} stored`);

/* Reverting DELETES A KEY. It does not write the parent's value into the child,
 * which is why it is safe and why the tally moves 3 → 2. */
const busiest = INH.rowsFor(st().childNodes, 'org-halcyon').find(r => r.nodeId === 'cat-i-import-catalog');
PUSH.revertField(busiest, 'name', 'usr-admin', 'Halcyon Clinical', 'Clinical catalog import failed or dropped rows');
const reverted = INH.rowsFor(st().childNodes, 'org-halcyon').find(r => r.nodeId === 'cat-i-import-catalog');
ok('reverting stops STORING a field rather than writing the parent’s value into the child',
  INH.overriddenFields(reverted).length === 2 && reverted.overrides.name === undefined,
  `${INH.overriddenFields(reverted).length} still stored`);

ok('THE LIBRARY DID NOT GROW — a push moves placements and never an atom',
  st().knowledge.length === atomsBefore[0] && st().subforms.length === atomsBefore[1],
  `${atomsBefore[0]}/${atomsBefore[1]} before, ${st().knowledge.length}/${st().subforms.length} after`);

ok('the parent’s own tree is untouched by everything a child did to its copy',
  INH.flattenTree(st().catalog.find(p => p.id === 'cat-p-storefront')).length === parentBefore,
  `${parentBefore} before, ${INH.flattenTree(st().catalog.find(p => p.id === 'cat-p-storefront')).length} after`);

ok('every act wrote its own audit line',
  st().activity.length - activityBefore === 3,
  `${st().activity.length - activityBefore} entries for 3 acts`);

/* Six consumers read `activity`; a grant's "who and when" that nothing writes
 * is decoration, so the writer ships in the same file as the act. */
ok('the push-down writers write to the activity log',
  /addTo\('activity'/.test(readFileSync(join(ROOT, 'src/lib/pushdown.js'), 'utf8')),
  'src/lib/pushdown.js');

ok('the push-down writers never write to knowledge or subforms',
  !/addTo\('(knowledge|subforms)'|patchIn\('(knowledge|subforms)'|removeFrom\('(knowledge|subforms)'/
    .test(readFileSync(join(ROOT, 'src/lib/pushdown.js'), 'utf8')),
  'Rule 0, asserted over the only file that could break it');

/* ------------------------------------------------------------------ *
 * GUARD — one answer to "is this person active?" (W17.1, round three).
 *
 * `isActive`, `offerable` and `statusLabel` live in src/lib/people.js. A second
 * definition of "active" — a view comparing a status to 'suspended' or
 * 'deprovisioned' on its own — is how one picker hides a leaver while the next
 * offers them. Only people.js, identity.js (the sync's own rules) and the store
 * may name those statuses in a comparison.
 * ------------------------------------------------------------------ */
{
  const ALLOWED = (rel) => rel === 'src/lib/people.js' || rel === 'src/lib/identity.js' || rel.startsWith('src/store/');
  const STATUS_COMPARE = /(?:[!=]==?|\bcase)\s*['"`](?:suspended|deprovisioned)['"`]|['"`](?:suspended|deprovisioned)['"`]\s*[!=]==?/;
  const hits = [];
  for (const f of files) {
    if (ALLOWED(f.rel)) continue;
    f.text.split('\n').forEach((line, i) => { if (STATUS_COMPARE.test(line)) hits.push(`${f.rel}:${i + 1}`); });
  }
  ok("a person's status is compared to 'suspended'/'deprovisioned' only in src/lib/people.js, identity.js and src/store/",
    hits.length === 0, hits.join(' '));
  const peopleSrc = files.find(f => f.rel === 'src/lib/people.js')?.text || '';
  ok('src/lib/people.js exports isActive, offerable and statusLabel',
    /export function isActive\(/.test(peopleSrc) && /export function offerable\(/.test(peopleSrc) && /export function statusLabel\(/.test(peopleSrc));
  const usersText = files.find(f => f.rel === 'src/views/Users.jsx')?.text || '';
  ok('Users.jsx takes its status logic from src/lib/people.js, not a local copy',
    /from '@\/lib\/people\.js'/.test(usersText) && !/const statusOf\s*=/.test(usersText) && !/function statusOf\(/.test(usersText));
}

/* ------------------------------------------------------------------ *
 * NOTES AND COMMENTS ARE TWO THINGS (round three, W17.9)
 *
 * A comment is never edited — only an Administrator removes one, and the
 * removal empties its body in the store. A note keeps a version per Save. A
 * ticket has no comment thread. These are the parts a module cannot get
 * wrong by itself, because they live in the shared files.
 * ------------------------------------------------------------------ */

{
  const read = (rel) => files.find(f => f.rel.endsWith(rel))?.text || '';
  const code = (rel) => stripComments(read(rel));
  ok('comments and noteVersions are state collections', STATE_KEYS.includes('comments') && STATE_KEYS.includes('noteVersions'));
  ok('the seed starts both empty arrays', Array.isArray(seed.comments) && seed.comments.length === 0
    && Array.isArray(seed.noteVersions) && seed.noteVersions.length === 0);

  /* Nothing in src/ deletes a comment, and the only write to one is the removal,
   * which empties the body — so no code path can change what somebody said. */
  const commentWrites = [];
  for (const f of files) {
    if (!f.rel.startsWith('src/')) continue;
    const c = stripComments(f.text);
    for (const m of c.matchAll(/(addTo|patchIn|removeFrom|setCollection)\(\s*'comments'[^\n]*/g)) commentWrites.push({ rel: f.rel, call: m[1], line: m[0] });
  }
  ok('no code removes a comment row', !commentWrites.some(w => w.call === 'removeFrom' || w.call === 'setCollection'),
    commentWrites.map(w => `${w.rel}: ${w.line.slice(0, 80)}`).join(' | '));
  ok('comments are written only by CommentThread', commentWrites.every(w => w.rel.endsWith('src/components/CommentThread.jsx')),
    commentWrites.map(w => w.rel).join(', '));
  const thread = code('src/components/CommentThread.jsx');
  const patches = [...thread.matchAll(/patchIn\(\s*'comments'/g)].length;
  ok('CommentThread patches a comment in one place, the removal', patches === 1, `${patches} patchIn calls`);
  ok('the removal empties the body and records who and when',
    /body:\s*''\s*,\s*removedBy:/.test(thread) && /removedAt:\s*nowISO\(\)/.test(thread));
  ok('Remove is offered only to an Administrator', /isAdministrator\(/.test(thread) && /canRemove\s*&&/.test(thread));
  ok('CommentThread has no edit control', !/>\s*Edit\b|aria-label="Edit|label="Edit/.test(thread));
  ok('removing asks first, without confirm()', !/\bconfirm\(/.test(thread) && /Remove comment/.test(thread));

  const roles = await import('../src/lib/roles.js');
  ok('isAdministrator is role admin', roles.isAdministrator(seed.currentUser)
    && !roles.isAdministrator(seed.directory.find(p => p.role === 'agent'))
    && !roles.isAdministrator(seed.contacts[0]) && !roles.isAdministrator(null));

  const forms = code('src/ds/forms.jsx');
  const commitBody = (forms.match(/const commit = \(\) => \{([\s\S]*?)\n  \};/) || [])[1] || '';
  ok('NoteField records a version only after onSave returned',
    commitBody.indexOf('onSave(draft)') > -1 && commitBody.indexOf('recordNoteVersion(') > commitBody.indexOf('onSave(draft)')
      && /catch[\s\S]*?return;[\s\S]*recordNoteVersion\(/.test(commitBody));
  ok('a note version carries kind, id, field, author, time and text',
    /addTo\('noteVersions',\s*\{[\s\S]*?on:\s*\{\s*kind,\s*id,\s*field\s*\}[\s\S]*?authorId[\s\S]*?at:\s*nowISO\(\)[\s\S]*?text/.test(forms));

  /* A ticket's replies and internal notes are its notes (Phil, 12-04). */
  ok('the ticket card has no comment thread', !/CommentThread/.test(code('src/views/Workspace.jsx')));
  ok('the problem card carries the thread and the history',
    /<CommentThread kind="problem"/.test(code('src/views/Problems.jsx')) && /<NoteHistory kind="problem"/.test(code('src/views/Problems.jsx'))
      && /history=\{\{ kind: 'problem'/.test(code('src/views/Problems.jsx')));
}

/* ------------------------------------------------------------------ *
 * Round three, W17.4 — a light pop-up on a person's name
 *
 * One anchored-panel implementation, in the design system: Projects' private
 * FloatMenu/usePopup were promoted, so a third copy must not appear. The pop-up
 * is never a dialog (the replayer reads the topmost role=dialog as "the card"),
 * PersonLink keeps the props its 61 call sites pass, and its press opens the
 * pop-up — whose "Open full profile" is what opens the card.
 * ------------------------------------------------------------------ */

{
  const read = (rel) => files.find(f => f.rel.endsWith(rel))?.text || '';
  const code = (rel) => stripComments(read(rel));
  const overlays = code('src/ds/overlays.jsx');
  const defines = (name) => files.filter(f => f.rel.startsWith('src/')
    && new RegExp(`function ${name}\\s*\\(`).test(stripComments(f.text))).map(f => f.rel);
  ok('Popover, FloatMenu and usePopup are exported by the design system',
    /export function Popover\(/.test(overlays) && /export function FloatMenu\(/.test(overlays) && /export function usePopup\(/.test(overlays));
  for (const name of ['FloatMenu', 'usePopup', 'Popover']) {
    const where = defines(name);
    ok(`${name} is defined once, in src/ds/overlays.jsx`, where.length === 1 && where[0].endsWith('src/ds/overlays.jsx'), where.join(', '));
  }
  const popBody = (overlays.match(/export function Popover\([\s\S]*?\n}\n/) || [''])[0];
  ok('Popover is role="group", marked data-relayhq-popover, never a dialog',
    /role="group"/.test(popBody) && /data-relayhq-popover/.test(popBody) && !/role="dialog"/.test(popBody) && /aria-label=\{label\}/.test(popBody));
  ok('Popover is portalled and fixed above every modal', /createPortal\(/.test(popBody) && /'fixed /.test(popBody) && /LAYOUT\.zPortal/.test(popBody));
  ok('Popover dismisses through useDismiss', /useDismiss\(open,/.test(popBody));

  const link = code('src/components/PersonLink.jsx');
  ok('PersonLink keeps its props: { id, name, className, children }', /export function PersonLink\(\{ id, name, className, children \}\)/.test(link));
  ok('PersonLink opens the pop-up, not the card', /<PersonPopover\b/.test(link) && !/openCard\(/.test(link));
  ok('PersonLink still keeps the press from the row around it',
    /onClick=\{\(e\) => \{ e\.stopPropagation\(\);/.test(link) && /onKeyDown=\{\(e\) => \{\s*e\.stopPropagation\(\);/.test(link));
  const pop = code('src/components/PersonPopover.jsx');
  ok('the pop-up shows title, department or organization, email, phone and the status mark',
    /person\.title/.test(pop) && /person\.department/.test(pop) && /organizations/.test(pop) && /person\.email/.test(pop)
      && /person\.phone/.test(pop) && /<PersonStatusMark\b/.test(pop));
  ok('"Open full profile" closes the pop-up and opens the person card',
    /Open full profile/.test(pop) && /onClose\(\);\s*openCard\('person', person\.id\)/.test(pop));

  const prj = code('src/views/Projects.jsx');
  ok('Projects uses the promoted FloatMenu/usePopup', /FloatMenu, usePopup/.test(prj) && /<FloatMenu\b/.test(prj));
  ok('the styleguide shows Popover', /<Popover\b/.test(code('src/views/DesignSystem.jsx')) && /title="Popover and FloatMenu"/.test(read('src/views/DesignSystem.jsx')));

  /* Every map that presses a name to reach the person card also asserts the pop-up on its own. */
  const navDir = join(ROOT, 'test/nav');
  const maps = readdirSync(navDir).filter(f => f.endsWith('.json'));
  const withPop = maps.filter(f => /"expect_popover_text"/.test(readFileSync(join(navDir, f), 'utf8')));
  const viaProfile = maps.filter(f => /"Open full profile"/.test(readFileSync(join(navDir, f), 'utf8')));
  ok('every map that opens a person card through the pop-up also asserts the pop-up itself',
    viaProfile.length >= 8 && viaProfile.every(f => withPop.includes(f)), `profile: ${viaProfile.join(',')} · popover: ${withPop.join(',')}`);
}

/* ------------------------------------------------------------------ *
 * GUARD — custom fields (round three, W17.12).
 *
 * A field is defined once and placed by kind and section; values live on the
 * record under the field's key. So: every placement names a field that exists,
 * a kind that can carry one this round and a section its card declares; every
 * key is unique; a seeded value sits under a defined key; and `canClose` stops
 * staff — never the portal — while a required field is empty.
 * ------------------------------------------------------------------ */
{
  const F = await import('../src/lib/fields.js');
  const FLD_TIER = (st) => st.fieldDefs.find(d => d.name === 'Customer tier').id;
  const { sectionsOf, MODULE_SECTIONS } = await import('../src/config/sections/index.js');
  const defs = seed.fieldDefs || [];
  const defIds = new Set(defs.map(d => d.id));
  ok('three example custom fields are seeded', ['Cost center', 'Business criticality', 'Customer tier']
    .every(n => defs.some(d => d.name === n && d.type === 'choice' && d.choices.length >= 3)));
  ok('custom field keys are unique', new Set(defs.map(d => d.key)).size === defs.length);
  ok('every custom field type is one of the eight', defs.every(d => F.FIELD_TYPES.some(x => x.value === d.type)));
  const badPlacements = (seed.fieldPlacements || []).filter(p => !defIds.has(p.fieldId) || !F.canCarry(p.kind)
    || !sectionsOf(p.kind).some(s => s.id === p.sectionId));
  ok('every placement names a field, a carrying kind and a section its card declares', badPlacements.length === 0,
    badPlacements.map(p => p.id).join(', '));
  ok('every carrying kind has its sections declared', Object.keys(F.CARRYING_KINDS).every(k => sectionsOf(k).length > 0));
  const sectionIdsUnique = Object.values(MODULE_SECTIONS).flatMap(byKind => Object.entries(byKind))
    .filter(([, secs]) => new Set(secs.map(s => s.id)).size !== secs.length).map(([k]) => k);
  ok('section ids are unique within each card', sectionIdsUnique.length === 0, sectionIdsUnique.join(', '));

  /* W17.10.3 — a portal's home page look: the three fields hold only the values
   * src/lib/portalLook.js allows, and the card declares the section that edits them. */
  const LOOK = await import('../src/lib/portalLook.js');
  const backgrounds = LOOK.HOME_BACKGROUNDS.map(b => b.value);
  const badBackground = (seed.forms || []).filter(f => f.homeBackground != null && !backgrounds.includes(f.homeBackground));
  ok('every portal homeBackground is wash, plain or tint', badBackground.length === 0, badBackground.map(f => f.id).join(', '));
  const badHue = (seed.forms || []).filter(f => f.brandHue != null && !LOOK.PORTAL_HUES.includes(f.brandHue));
  ok('every portal brandHue is in the eight-hue palette', badHue.length === 0, badHue.map(f => f.id).join(', '));
  ok('the portal palette is eight hues the accent map defines',
    LOOK.PORTAL_HUES.length === 8 && LOOK.PORTAL_HUES.every(h => ACCENT_HUES.includes(h)));
  const badSubhead = (seed.forms || []).filter(f => f.showSubhead != null && typeof f.showSubhead !== 'boolean');
  ok('every portal showSubhead, when set, is true or false', badSubhead.length === 0, badSubhead.map(f => f.id).join(', '));
  ok('the portal card declares its Home page section (home-page)', sectionsOf('portalform').some(s => s.id === 'home-page'));

  /* W17.10.10 — pictures and logos are uploaded, never seeded: a data URL in the seed
   * would ship megabytes to every visitor and fill localStorage on first save. */
  const seedDataUrls = Object.entries(seed).filter(([, v]) => /data:[a-z]+\/[a-z0-9.+-]+;base64,/i.test(JSON.stringify(v) || '')).map(([k]) => k);
  ok('no seed collection carries a data URL', seedDataUrls.length === 0, seedDataUrls.join(', '));
  ok('homeBackground allows image (Picture)', backgrounds.includes('image'));
  ok('a portal set to image with no picture falls back to the default wash',
    LOOK.portalLook({ homeBackground: 'image' }).background === 'wash'
    && LOOK.portalLook({ homeBackground: 'image', homeImage: '' }).background === 'wash'
    && LOOK.portalLook({ homeBackground: 'image', homeImage: 'data:image/jpeg;base64,AAAA' }).background === 'image');
  ok('a logo is read from brandLogo, and only when it is set',
    LOOK.portalLook({ brandLogo: 'data:image/png;base64,AAAA' }).logo === 'data:image/png;base64,AAAA' && LOOK.portalLook({}).logo === null);
  const keys = new Set(defs.map(d => d.key));
  const strayValues = ['tickets', 'changes', 'assets', 'contracts', 'tasks', 'directory', 'contacts', 'organizations']
    .flatMap(c => (seed[c] || []).filter(r => r.custom && Object.keys(r.custom).some(k => !keys.has(k))).map(r => r.id));
  ok('every seeded custom value sits under a defined key', strayValues.length === 0, strayValues.join(', '));
  ok('the seeded values are there (people, tickets, units, licenses, agreements, companies)',
    F.usage(seed, defs.find(d => d.name === 'Cost center')).person > 0
    && F.usage(seed, defs.find(d => d.name === 'Business criticality')).license > 0
    && F.usage(seed, defs.find(d => d.name === 'Business criticality')).contract > 0
    && F.usage(seed, defs.find(d => d.name === 'Customer tier')).company > 0);

  /* canClose: required stops staff, never the portal; archived never stops anyone. */
  const cc = defs.find(d => d.name === 'Cost center');
  const req = { ...seed, ...F.withPatchedField(seed, cc.id, { required: true }) };
  const bare = seed.tickets.find(tk => !tk.custom);
  const filled = seed.tickets.find(tk => tk.custom?.cost_center);
  ok('canClose: a required empty field stops staff and names the field',
    !F.canClose('ticket', bare, { state: req }).ok && F.canClose('ticket', bare, { state: req }).missing[0] === 'Cost center');
  ok('canClose: a filled required field does not stop anyone', F.canClose('ticket', filled, { state: req }).ok);
  ok('canClose: never applies to a portal requester', F.canClose('ticket', bare, { state: req, portal: true }).ok);
  ok('canClose: an archived required field stops nobody',
    F.canClose('ticket', bare, { state: { ...req, ...F.withPatchedField(req, cc.id, { archived: true }) } }).ok);
  ok('canClose: a software asset is asked as a license',
    F.placementKind('asset', seed.assets.find(a => a.kind === 'software')) === 'license');
  /* Two names (Phil, 2026-12-05): a canonical name the value is stored under, unique across the
   * instance and fixed once a record holds a value; a display name that may repeat across kinds of
   * record but never twice on one kind. The store side refuses — it throws before returning
   * anything to write — so no screen can get past it. */
  const refused = (fn) => { try { fn(); return null; } catch (e) { return e.message; } };
  const add = (st, kind, field) => F.withAddedField(st, { kind, sectionId: F.CARRYING_KINDS[kind] && sectionsOf(kind)[0].id, field, ids: { fieldId: 'fld-n', placementId: 'fpl-n' } });
  ok('the suggested canonical name is <sidebar item>_<card kind>_<display name>',
    F.suggestKey(seed, 'workspace', 'ticket', 'Data owner') === 'workspace_ticket_data_owner');
  ok('a canonical name in use cannot change', refused(() => F.withPatchedField(seed, cc.id, { key: 'renamed' }))
    === 'The canonical name cannot change: records hold values under it');
  ok('a canonical name is unique, archived fields included, and well-formed',
    refused(() => add(seed, 'change', { name: 'Anything', key: 'cost_center', type: 'text' })) === 'Another field already uses the canonical name cost_center'
    && refused(() => add(seed, 'change', { name: 'Anything', key: 'Has Spaces', type: 'text' })) === 'A canonical name is lower-case letters, digits and underscores, starting with a letter'
    && refused(() => add(seed, 'change', { name: 'Anything', key: '', type: 'text' })) === 'A field needs a canonical name');
  ok('a field not yet holding values can take a new canonical name',
    (() => { const st = { ...seed, ...add(seed, 'change', { name: 'Fresh', key: 'changes_change_fresh', type: 'text' }) };
      return F.withPatchedField(st, 'fld-n', { key: 'changes_change_renamed' }).fieldDefs.find(d => d.id === 'fld-n').key === 'changes_change_renamed'; })());
  ok('an empty or blank display name is refused', refused(() => F.withPatchedField(seed, cc.id, { name: '   ' })) === 'A field needs a name'
    && refused(() => add(seed, 'change', { name: ' ', key: 'x_y', type: 'text' })) === 'A field needs a name');
  ok('a display name already on the same kind of card is refused, whatever its case or spaces',
    refused(() => F.withPatchedField(seed, cc.id, { name: '  customer TIER ' })) === 'Another field on tickets is already called Customer tier'
    && refused(() => add(seed, 'ticket', { name: 'Customer Tier', key: 'workspace_ticket_tier', type: 'text' })) === 'Another field on tickets is already called Customer tier');
  ok('the same display name on another kind of record is a separate field with its own canonical name',
    (() => { const st = { ...seed, ...add(seed, 'change', { name: 'Cost center', key: 'changes_change_cost_center', type: 'text' }) };
      return st.fieldDefs.filter(d => d.name === 'Cost center').map(d => d.key).sort().join('|') === 'changes_change_cost_center|cost_center'; })());
  ok('a renamed display name is stored trimmed, and a field may keep its own name',
    F.withPatchedField(seed, cc.id, { name: ' Cost center code ' }).fieldDefs.find(d => d.id === cc.id).name === 'Cost center code'
    && !refused(() => F.withPatchedField(seed, cc.id, { name: 'cost center' })));
  ok('placing an existing field where its display name is already taken is refused',
    (() => { const st = { ...seed, ...add(seed, 'change', { name: 'Customer tier', key: 'changes_change_tier', type: 'text' }) };
      return refused(() => F.withAddedField(st, { kind: 'change', sectionId: 'strip', field: { fieldId: FLD_TIER(st) }, ids: { placementId: 'p2' } }))
        === 'Another field on changes is already called Customer tier'; })());
  const archivedTier = { ...seed, ...F.withPatchedField(seed, FLD_TIER(seed), { archived: true }) };
  ok('an archived field\'s display name is free to use', F.nameProblem(archivedTier, 'Customer tier', null, ['ticket']) === null);

  /* Add, then move within and between sections: the order is a dense 0…n in each. */
  let s2 = { ...seed, ...F.withAddedField(seed, { kind: 'change', sectionId: 'window', position: 0,
    field: { name: 'Change window', type: 'date' }, ids: { fieldId: 'fld-t1', placementId: 'fpl-t1' } }) };
  s2 = { ...s2, ...F.withAddedField(s2, { kind: 'change', sectionId: 'window', position: 0,
    field: { fieldId: cc.id }, ids: { placementId: 'fpl-t2' } }) };
  const order = (st, sec) => F.fieldsIn(st, 'change', sec).map(x => x.def.name);
  ok('an added field takes the position it was given', order(s2, 'window').join('|') === 'Cost center|Change window');
  s2 = { ...s2, ...F.withMovedPlacement(s2, 'fpl-t2', 'window', 1) };
  ok('Move down swaps two fields in a section', order(s2, 'window').join('|') === 'Change window|Cost center');
  s2 = { ...s2, ...F.withMovedPlacement(s2, 'fpl-t2', 'planning', 0) };
  ok('a field moves between sections and both renumber',
    order(s2, 'window').join('|') === 'Change window' && order(s2, 'planning').join('|') === 'Cost center'
    && s2.fieldPlacements.filter(p => p.kind === 'change').every(p => p.order === 0));

  /* Only Configuration and the lib write the two collections; the slot only writes `custom`. */
  const writers = files.filter(f => /fieldDefs|fieldPlacements/.test(f.text) && /\bupdate\(|setCollection\(|patchIn\(|addTo\(/.test(f.text)
    && /(fieldDefs|fieldPlacements)['"]?\s*[,:]/.test(f.text)).map(f => f.rel)
    .filter(r => !['src/views/Configuration.jsx', 'src/lib/fields.js', 'src/store/seed/index.js', 'src/store/seed/fields.js', 'src/store/schema.js'].includes(r));
  ok('only Configuration (through src/lib/fields.js) writes field definitions and placements', writers.length === 0, writers.join(', '));
  /* W17.10.11 (Phil, 2026-12-11, H2) replaced "Configuration is under Administration, after Users":
   * Configuration and Administration are now two areas of their own, each one entry in the main
   * sidebar after Content and each its own left-side menu. Configuration holds Business Rules,
   * Automations and the cards-and-fields page; Administration holds Users. */
  {
    const app = readFileSync(join(SRC, 'App.jsx'), 'utf8');
    ok('Configuration and Administration are the sidebar\'s two areas, after Content, in that order',
      /label: 'Content'[\s\S]*?area: 'configuration'[\s\S]*?area: 'administration'/.test(app));
    ok('the Configuration area holds Business Rules, Automations and the cards-and-fields page; Administration holds Users',
      /area: 'configuration',[\s\S]*?items: \[\s*\{ id: 'rules'[\s\S]*?\{ id: 'automations'[\s\S]*?\{ id: 'configuration'[\s\S]*?area: 'administration',[\s\S]*?items: \[\s*\{ id: 'users'/.test(app));
    /* W21.2: the rest of W17.10.11's acceptance, held in the source. */
    const menuSrc = app.slice(app.indexOf('function areaMenu('), app.indexOf('const AREA_HOME'));
    ok('Configuration\'s left-side menu is Portals, Business Rules, Automations, then Cards and fields per module',
      /label: 'Portals'[\s\S]*?label: 'Business Rules'[\s\S]*?label: 'Automations'[\s\S]*?heading: 'Cards and fields'[\s\S]*?configurationEntries\(multiCompany\)/.test(menuSrc));
    ok('Administration\'s left-side menu is Internal people, External people, Identity sync',
      /label: 'Internal people'[\s\S]*?label: 'External people'[\s\S]*?label: 'Identity sync'/.test(menuSrc));
    ok('an area menu carries a Back row and the area\'s name as its heading',
      /function AreaMenu\b[\s\S]*?aria-label="Back to the main menu"[\s\S]*?<h2\b[\s\S]*?\{group\.entry\.label\}/.test(app));
    ok('the area menus change no address: they navigate to configuration, rules, automations and users only',
      [...menuSrc.matchAll(/go: \['(\w+)'/g)].every(m => ['configuration', 'rules', 'automations', 'users'].includes(m[1]))
        && /AREA_HOME = \{ configuration: \['configuration', 'portals'\], administration: \['users', 'internal'\] \}/.test(app));
    ok('the Configuration and Users headers carry no tab strip (the area menu is the menu)',
      !/<SubTabs inline value=\{sub\}/.test(readFileSync(join(SRC, 'views/Configuration.jsx'), 'utf8'))
        && /const menu = null;/.test(readFileSync(join(SRC, 'views/Users.jsx'), 'utf8')));
  }
  ok('the change card carries a slot in every section its sections file declares',
    sectionsOf('change').every(s => new RegExp(`section="${s.id}"`).test(readFileSync(join(SRC, 'views/Changes.jsx'), 'utf8'))));
}

/* ------------------------------------------------------------------ *
 * GUARD — American English everywhere a user reads (round three, W17.13).
 *
 * Phil, 2026-12-04: "We need to use the american english spelling for this
 * tool." The words below are checked against STRING LITERALS and JSX TEXT in
 * src/ — never against identifiers, object keys, imports or comments, because
 * renaming a store key (the `licences` collection, a `'cancelled'` status) is
 * a data migration nobody asked for. A string that is one lower-case token with
 * no spaces (`'cancelled'`, `'licence-id'`) is read as a key or an id, not text.
 *
 * EVERY file the scanner reads (all of src/) is held to it (r3-spelling,
 * 2026-12-05; this replaced the opt-in AMERICAN_ENFORCED list). Two escape
 * hatches, both meant to stay short:
 *   AMERICAN_EXEMPT — whole files. Starts EMPTY; prefer an AMERICAN_ALLOW entry.
 *   AMERICAN_ALLOW  — one exact string in one file, with the reason it must stay
 *                     British (input matching, never text we show). An entry
 *                     that no longer matches anything fails the gate, so the
 *                     list cannot quietly go stale.
 * Adding to either list to get green is weakening a guard: fix the text.
 * ------------------------------------------------------------------ */
const AMERICAN_EXEMPT = [];
const AMERICAN_ALLOW = [
  /* none yet. Shape: { file: 'src/…', text: '<the exact string, trimmed>', reason: '…' } */
];
/* British forms only — every alternative must be a word American English spells
 * differently. Words that are -ise in American too (advise, revise, supervise,
 * exercise, promise, otherwise, precise, expertise, enterprise, franchise,
 * compromise, premise, surprise, devise, disguise, rise, wise, noise, raise,
 * praise, concise, likewise, merchandise, paradise, improvise, televise,
 * comprise, despise, arise, advertise, chastise) are never listed, and
 * "analyses" is left out because it is also the American plural of analysis. */
const IZE_STEMS = [
  'organ', 'author', 'recogn', 'custom', 'priorit', 'anonym', 'pseudonym', 'summar', 'categor', 'standard',
  'minim', 'maxim', 'optim', 'final', 'normal', 'synchron', 'util', 'apolog', 'emphas', 'special',
  'initial', 'real', 'annual', 'stabil', 'visual', 'central', 'decentral', 'capital', 'character', 'critic',
  'digit', 'energ', 'familiar', 'formal', 'general', 'harmon', 'hospital', 'ideal', 'item', 'legal',
  'local', 'memor', 'mobil', 'modern', 'monet', 'neutral', 'personal', 'penal', 'popular', 'rational',
  'revital', 'sanit', 'social', 'steril', 'subsid', 'symbol', 'synthes', 'theor', 'token', 'vapor',
  'global', 'container', 'virtual', 'operational', 'contextual', 'conceptual', 'parameter', 'parametr',
  'serial', 'deserial', 'incentiv', 'jeopard', 'marginal', 'material', 'monopol', 'patron', 'polar',
  'privat', 'public', 'random', 'sympath', 'empath', 'trivial', 'victim', 'agon', 'antagon', 'civil',
  'colon', 'computer', 'crystall', 'dramat', 'equal', 'evangel', 'external', 'internal', 'fantas',
  'fertil', 'galvan', 'glamor', 'homogen', 'human', 'immun', 'italic', 'legitim', 'liberal', 'magnet',
  'metabol', 'moistur', 'oxid', 'pasteur', 'plagiar', 'pressur', 'regular', 'scrutin', 'sensit',
  'stigmat', 'systemat', 'terror', 'union', 'urban', 'vandal', 'western', 'winter', 'econom',
  'hypothes', 'mesmer', 'national', 'compartmental', 'commercial', 'industrial', 'democrat', 'motor',
];
const BRITISH = new RegExp('\\b(' + [
  /* -ise / -isation where American writes -ize / -ization (un-, re-, de-, dis-, pre-, de-prior- forms too) */
  `(?:un|re|de|dis|pre|over|under)?(?:${IZE_STEMS.join('|')})is(?:e|es|ed|er|ers|ing|ation|ations|able)`,
  '(?!improvis)[a-z]+isations?',
  /* -yse */
  '(?:analys|paralys|catalys|dialys|hydrolys|electrolys)(?:e|ed|er|ers|ing)', 'paralyses', 'catalyses',
  /* -our */
  '(?:un|dis|mis)?(?:colour|behaviour|favour|honour|labour|neighbour|flavour|endeavour|rumour|harbour|humour|vapour|savour|valour|vigour|armour|odour|splendour|parlour|clamour|tumour|candour|rancour|ardour|demeanour|fervour|rigour|saviour)(?:s|ed|ing|ful|fully|ite|ites|able|ably|less|er|ers|hood|hoods|al|ally|y|ist|ists)?',
  /* -re */
  '(?:epi)?centr(?:e|es|ed|ing)', '(?:kilo|centi|milli)?metres?', 'theatres?', 'fibres?', 'fibreglass', 'calibres?',
  '(?:milli)?litres?', 'sabres?', 'spectres?', 'sombre', 'lustre', 'meagre', 'sceptres?', 'mitres?',
  'manoeuvr(?:e|es|ed|ing|able)',
  /* doubled l */
  'cancelled', 'cancelling', 'labelled', 'labelling', 'modelled', 'modelling', 'modellers?', 'travelled',
  'travelling', 'travellers?', 'fuelled', 'fuelling', 'signalled', 'signalling', 'levelled', 'levelling',
  'dialled', 'dialling', 'counselled', 'counselling', 'counsellors?', 'marvelled', 'marvellous',
  'channelled', 'channelling', 'tunnelled', 'tunnelling', 'totalled', 'totalling', 'equalled', 'equalling',
  'panelled', 'panelling', 'pencilled', 'quarrelled', 'rivalled', 'shovelled', 'woollen', 'portalled',
  'jewellery', 'jewellers?', 'enrol', 'enrols', 'enrolments?', 'fulfil', 'fulfils', 'fulfilments?',
  'skilful', 'skilfully', 'wilful', 'wilfully', 'instalments?', 'distil', 'distils', 'instil', 'instils',
  'enthral', 'enthrals', 'appal', 'appals',
  /* -ence nouns, -ogue, -mme */
  'licences?', 'licenced', 'defences?', 'offences?', 'pretences?', 'practis(?:e|es|ed|ing)',
  'catalogues?', 'catalogued', 'analogues?', 'programmes?',
  /* single words */
  'grey(?:s|ed|ing|er|est|ish|ness|scale)?', 'cheques?', 'chequebooks?', 'tyres?', 'kerbs?', 'ageing',
  'judgements?', 'acknowledgements?', 'whilst', 'amongst', 'learnt', 'spelt', 'per cent', 'aluminium',
  'storeys?', 'plough(?:s|ed|ing)?', 'sceptic(?:s|al|ally|ism)?', 'paediatric(?:s|ian|ians)?', 'mums?',
  'aeroplanes?', 'artefacts?', 'mould(?:s|ed|ing|y)?', 'smoulder(?:s|ed|ing)?', 'draught(?:s|y)?',
  'cos(?:y|ier|iest)', 'pyjamas', 'sulphur', 'anaesthe[a-z]*', 'orthopaedic[a-z]*', 'encyclopaedi[a-z]*',
  'oestrogen', 'haem[a-z]+', 'leukaemia', 'foetus(?:es)?', 'diarrhoea', 'gaols?', 'specialit(?:y|ies)',
  'yoghurts?', 'moustaches?', 'omelettes?',
].join('|') + ')\\b', 'i');
/** String literals and JSX text in one source, each with its line. Comments are skipped. */
function userText(src) {
  const out = [];
  let i = 0, line = 1;
  const n = src.length;
  const code = [];                       // code with strings and comments blanked, newlines kept
  let lastSig = '';                      // the last significant code character, to tell a regex from division
  const push = (text, startLine, kind, before) => out.push({ text, line: startLine, kind, before });
  while (i < n) {
    const ch = src[i], nx = src[i + 1];
    if (ch === '\n') { line++; code.push('\n'); i++; continue; }
    if (ch === '/' && nx === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (ch === '/' && nx === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { line++; code.push('\n'); } i++; } i += 2; continue; }
    if (ch === '/' && (lastSig === '' || '(,=:[!&|?{};+-*%>~^'.includes(lastSig))) {
      // a regex literal: skip it, classes included
      i++; let cls = false;
      while (i < n && src[i] !== '\n') { if (src[i] === '\\') { i += 2; continue; } if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; else if (src[i] === '/' && !cls) break; i++; }
      if (src[i] === '/') { i++; while (/[a-z]/.test(src[i] || '')) i++; }
      lastSig = ')'; code.push(' ');
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const startLine = line, q = ch;
      const before = code.join('').slice(-40);
      let text = '';
      i++;
      while (i < n && src[i] !== q) {
        if (src[i] === '\\') { text += src[i + 1] || ''; i += 2; continue; }
        if (q !== '`' && src[i] === '\n') break;                   // an apostrophe in JSX text, not a string
        if (q === '`' && src[i] === '$' && src[i + 1] === '{') {   // skip the expression, nested braces counted
          let depth = 1; i += 2;
          while (i < n && depth) { if (src[i] === '{') depth++; else if (src[i] === '}') depth--; else if (src[i] === '\n') { line++; code.push('\n'); } i++; }
          text += ' ';
          continue;
        }
        if (src[i] === '\n') { line++; code.push('\n'); }
        text += src[i];
        i++;
      }
      i++;
      push(text, startLine, 'string', before);
      code.push(' ');
      lastSig = ')';
      continue;
    }
    code.push(ch);
    if (!/\s/.test(ch)) lastSig = ch;
    i++;
  }
  /* JSX text: what sits between a tag's `>` and the next `<` or `{`, in code with strings blanked. */
  const blank = code.join('');
  const re = /(?<![=\-])>([^<>{}]*[A-Za-z][^<>{}]*)(?=[<{])/g;
  let m;
  while ((m = re.exec(blank))) {
    const startLine = blank.slice(0, m.index).split('\n').length;
    push(m[1], startLine, 'jsx', '');
  }
  return out;
}

/** True for a string that is a key, an id, a path or an import — not words a person reads. */
const notUserText = (s) => /^[a-z0-9_.,\-/@:#]*$/.test(s.text.trim())
  || /\b(from|import)\s*\(?\s*$/.test(s.before);

{
  const hits = [];
  const allowUsed = new Set();
  for (const f of files) {
    if (AMERICAN_EXEMPT.includes(f.rel)) continue;
    for (const s of userText(f.text)) {
      if (s.kind === 'string' && notUserText(s)) continue;
      const m = s.text.match(BRITISH);
      if (!m) continue;
      const allowed = AMERICAN_ALLOW.findIndex(a => a.file === f.rel && a.text === s.text.trim());
      if (allowed >= 0) { allowUsed.add(allowed); continue; }
      hits.push({ rel: f.rel, line: s.line, word: m[0], text: s.text.trim().replace(/\s+/g, ' ').slice(0, 70) });
    }
  }
  console.log(`\nAmerican spelling (W17.13): ${hits.length} British spelling${hits.length === 1 ? '' : 's'} in text a user reads, in ${new Set(hits.map(h => h.rel)).size} files`);
  for (const h of hits) console.log(`  ${h.rel}:${h.line}  "${h.word}"  — ${h.text}`);
  ok(`American spelling in every one of the ${files.length - AMERICAN_EXEMPT.length} files in src/ (${AMERICAN_EXEMPT.length} exempt, ${AMERICAN_ALLOW.length} allowed strings)`,
    hits.length === 0, hits.map(h => `${h.rel}:${h.line} "${h.word}"`).join(', '));
  ok('every file exempt from American spelling exists', AMERICAN_EXEMPT.every(r => files.some(f => f.rel === r)),
    AMERICAN_EXEMPT.filter(r => !files.some(f => f.rel === r)).join(', '));
  ok('every American-spelling allow-list entry names a file, an exact string and a reason, and still matches',
    AMERICAN_ALLOW.every((a, i) => a.file && a.text && a.reason && allowUsed.has(i)),
    AMERICAN_ALLOW.filter((a, i) => !(a.file && a.text && a.reason && allowUsed.has(i))).map(a => `${a.file} "${a.text}"`).join(', '));
  /* The guard must see what it claims to: a planted string, JSX text and a template are caught;
   * a key, an id, an import and a comment are not. */
  const probe = userText(`import x from './licences.js';\n// a colour comment\nconst a = { organisation: 1, status: 'cancelled' };\nconst b = 'The colour of it';\nconst c = \`Your \${n} licences\`;\nconst d = <p>Pick a favourite</p>;\nconst e = /['"]/.test(z) ? 'Grey area' : 'ok';`)
    .filter(s => !(s.kind === 'string' && notUserText(s))).filter(s => BRITISH.test(s.text)).map(s => s.line).sort((x, y) => x - y);
  ok('the American-spelling scanner sees strings, templates and JSX text, and skips keys, ids, imports and comments',
    probe.join(',') === '4,5,6,7', `caught lines ${probe.join(',')}`);
  /* One British sentence per family (r3-spelling) — each must be caught. */
  const families = {
    'ise': 'Please authorise and prioritise it', 'ise-un': 'An unrecognised node type', 'ise-generic': 'Pool utilisation is high',
    'isation-any': 'A tokenisation step', 'yse': 'We analysed the trend', 'our': 'A behavioural change, in your favour',
    're': 'The data centre has a fibre link', 're-unit': 'Twelve kilometres away', 'manoeuvre': 'A manoeuvring window',
    'll': 'Orders awaiting fulfilment', 'll-verb': 'The travelling team modelled it', 'll-enrol': 'Your enrolment is open',
    'll-skill': 'A skilful instalment', 'ence': 'A licence offence in our defence', 'ogue': 'An analogue programme',
    'grey': 'A greyed-out row', 'cheque': 'Pay by cheque', 'ageing': 'An ageing report', 'judgement': 'Use your judgement',
    'acknowledgement': 'An automatic acknowledgement email', 'whilst': 'Whilst you wait', 'amongst': 'Amongst them',
    'learnt': 'Lessons learnt', 'per cent': 'Ten per cent off', 'aluminium': 'Aluminium chassis', 'storey': 'A ten-storey block',
    'plough': 'Plough on', 'sceptical': 'A sceptical buyer', 'paediatric': 'Paediatric ward', 'mum': 'Ask your mum',
    'tyre': 'A flat tyre', 'kerb': 'Kerb side', 'jewellery': 'Jewellery stock', 'counsellor': 'A counsellor',
  };
  const missed = Object.entries(families).filter(([, t]) => !BRITISH.test(t)).map(([k]) => k);
  ok('the American-spelling word list catches one British sentence from every family', missed.length === 0, missed.join(', '));
  /* …and never an American spelling, nor a word that is -ise / -ll in American too. */
  const american = ['Please advise, revise and supervise the exercise', 'A promise, otherwise precise expertise',
    'Enterprise franchise compromise premise surprise', 'Devise a disguise; prices rise, the wise make noise',
    'Raise, praise, concise, likewise, merchandise, paradise', 'Improvise, televise, comprise, despise, arise, advertise',
    'An improvisation; the analyses show it', 'Authorize, organize, recognize, customize, prioritize, analyze',
    'License, center, catalog, color, behavior, favorite, program, gray, canceled, labeled, enrollment, fulfillment',
    'Controlled, compelled, cancellation, installed, dialogue, glamour, acre, genre, queue', 'Greyhound', 'Kilometers'];
  const wrong = american.filter(t => BRITISH.test(t)).map(t => `"${t}" (${t.match(BRITISH)[0]})`);
  ok('the American-spelling word list passes American spellings and words that are -ise in American too', wrong.length === 0, wrong.join(', '));
}

/* ------------------------------------------------------------------ *
 * m-users (round three, 2026-12-05) — F5: the attribute mapping can point a
 * directory attribute at a custom person field, with the owner switch. Values
 * are read and written by canonical name (`person.custom[key]`), never by
 * display name.
 * ------------------------------------------------------------------ */
{
  const ID = await import('../src/lib/identity.js');
  const P = (seed.identityProviders || [])[0];
  const opts = { now: '2026-08-16T09:05:00.000Z', byId: 'usr-admin', runId: 'syn-m-users' };
  const row = (P?.scim?.mapping || []).find(m => ID.customKeyOf(m.field));
  const key = row ? ID.customKeyOf(row.field) : null;
  const def = (seed.fieldDefs || []).find(d => d.key === key);
  ok('m-users F5: the sample directory maps one attribute onto a custom person field, by canonical name',
    !!row && row.attribute === 'enterprise.costCenter' && !!def && def.name === 'Cost center'
    && ID.personCustomFields(seed).some(d => d.id === def.id), JSON.stringify(row));
  const joinerChange = (seed.identityChanges || []).find(c => c.kind === 'create');
  const sent = joinerChange?.attributes?.[row?.attribute];
  const { state: synced, run } = ID.applySync(seed, P.id, opts);
  const joiner = (synced.directory || []).find(x => x.id === joinerChange?.personId);
  ok('m-users F5: Sync now fills the custom field on the person it creates, under its canonical name',
    !!sent && joiner?.custom?.[key] === sent && !(def.name in (joiner?.custom || {}))
    && run.entries[0].detail.includes(`${def.name} ${sent}`), JSON.stringify(joiner?.custom));
  ok('m-users F5: a custom field the directory owns is managed on the card, like a built-in one',
    ID.managerOfField(synced, joiner, row.field)?.id === P.id);
  const flip = (st, owner) => ({ ...st, identityProviders: st.identityProviders.map(x => (x.id !== P.id ? x
    : { ...x, scim: { ...x.scim, mapping: x.scim.mapping.map(m => (m.id === row.id ? { ...m, owner } : m)) } })) });
  ok('m-users F5: handing the field to RelayHQ unlocks it', ID.managerOfField(flip(synced, 'relayhq'), joiner, row.field) === null);
  /* A person the directory already has: a different value arrives as an update when the directory
   * owns the field, and is left alone (and said so) when RelayHQ keeps it. Other custom values survive. */
  const mover = (seed.identityChanges || []).find(c => c.kind === 'update');
  const other = def.choices.find(c => c !== (seed.directory.find(x => x.id === mover.personId)?.custom || {})[key]);
  const drift = (st) => ({ ...st,
    directory: st.directory.map(x => (x.id === mover.personId ? { ...x, custom: { ...(x.custom || {}), kept_elsewhere: 'stay' } } : x)),
    identityChanges: st.identityChanges.map(c => (c.id === mover.id ? { ...c, attributes: { ...c.attributes, [row.attribute]: other } } : c)) });
  const owned = ID.applySync(drift(seed), P.id, opts).state.directory.find(x => x.id === mover.personId);
  const kept = ID.applySync(drift(flip(seed, 'relayhq')), P.id, opts);
  const keptPerson = kept.state.directory.find(x => x.id === mover.personId);
  ok('m-users F5: an owned custom field takes the directory\'s value; the person\'s other custom values are kept',
    owned.custom[key] === other && owned.custom.kept_elsewhere === 'stay', JSON.stringify(owned.custom));
  ok('m-users F5: a custom field RelayHQ keeps is not overwritten by a sync, and the log says so',
    keptPerson.custom[key] !== other && kept.run.entries.some(e => (e.ignored || []).some(x => x.label === def.name)),
    JSON.stringify(keptPerson.custom));
  /* The mapping guard's own strictness: built-in names pass, and a custom target that is not
   * defined, is archived, or is not placed on person is reported. */
  const builtIns = new Set((await import('../src/store/seed/identity.js')).PERSON_FIELDS.map(f => f.field));
  const tierKey = (seed.fieldDefs || []).find(d => d.name === 'Customer tier')?.key;
  const archivedSeed = { ...seed, fieldDefs: seed.fieldDefs.map(d => (d.key === key ? { ...d, archived: true } : d)) };
  ok('m-users F5: the mapping guard accepts a built-in field and the placed custom field, and nothing looser',
    personMappingTargetOk(seed, 'title', builtIns) && personMappingTargetOk(seed, row.field, builtIns)
    && !personMappingTargetOk(seed, 'shoeSize', builtIns)
    && !personMappingTargetOk(seed, 'custom.no_such_field', builtIns)
    && !!tierKey && !personMappingTargetOk(seed, `custom.${tierKey}`, builtIns)
    && !personMappingTargetOk(archivedSeed, row.field, builtIns)
    && !personMappingTargetOk(seed, 'custom.', builtIns));
  ok('m-users F5: a value that is not one of the field\'s choices is not written, and noted',
    (() => { const bad = { ...seed, identityChanges: seed.identityChanges.map(c => (c.id === joinerChange.id ? { ...c, attributes: { ...c.attributes, [row.attribute]: 'CC-999 Nowhere' } } : c)) };
      const r = ID.applySync(bad, P.id, opts); const j = r.state.directory.find(x => x.id === joinerChange.personId);
      return !(j.custom || {})[key] && (r.run.entries[0].notes || []).some(n => n.includes('CC-999 Nowhere')); })());
}

/* ------------------------------------------------------------------ *
 * m-workspace (round three, module pass) — the ticket and approval cards
 * ------------------------------------------------------------------ */
{
  const { sectionsOf } = await import('../src/config/sections/index.js');
  const ws = readFileSync(join(SRC, 'views/Workspace.jsx'), 'utf8');
  const ap = readFileSync(join(SRC, 'views/Approvals.jsx'), 'utf8');
  ok('the ticket card carries a custom-field slot in every section its sections file declares',
    sectionsOf('ticket').every(s => new RegExp(`<CustomFieldSlot kind="ticket"[^>]*sectionId="${s.id}"`).test(ws)),
    sectionsOf('ticket').filter(s => !new RegExp(`<CustomFieldSlot kind="ticket"[^>]*sectionId="${s.id}"`).test(ws)).map(s => s.id).join(', '));
  ok('the ticket card asks canClose before it resolves', /useCloseBlock\('ticket', ticket\)/.test(ws) && /closeCheck\.tryClose\(\)/.test(ws));
  /* W17.17 (Phil F3, 12-07): a close blocked by an empty required custom field looks the same on
   * every card — the action stays enabled and in its menu, a press is refused, and ONE shared line
   * (CloseBlockedLine) names the field. So no card disables, filters or relabels on the check, and
   * the sentence is written only by that component. */
  {
    const cards = { 'views/Workspace.jsx': 'ticket', 'views/Projects.jsx': 'task', 'views/Assets.jsx': 'asset', 'views/Changes.jsx': 'change' };
    const bad = [];
    for (const [file, kind] of Object.entries(cards)) {
      const src = readFileSync(join(SRC, file), 'utf8');
      if (!new RegExp(`useCloseBlock\\('${kind}'`).test(src)) bad.push(`${file}: no useCloseBlock('${kind}')`);
      if (!/<CloseBlockedLine block=\{closeCheck\}/.test(src)) bad.push(`${file}: no <CloseBlockedLine>`);
      if (/useCanClose\(/.test(src)) bad.push(`${file}: useCanClose (use useCloseBlock)`);
      if (/missingSentence\(/.test(src)) bad.push(`${file}: writes missingSentence itself`);
      if (/disabled=\{[^}]*(closeCheck|blockedClose|retireBlocked)/.test(src)) bad.push(`${file}: disables on the required-field check`);
      if (/Not yet —/.test(src)) bad.push(`${file}: relabels "Not yet —"`);
      if (/\.filter\([^)]*closeCheck/.test(src)) bad.push(`${file}: filters a menu on the check`);
    }
    if (!/useCloseBlock\('contract'/.test(readFileSync(join(SRC, 'views/Assets.jsx'), 'utf8'))) bad.push('Assets.jsx: the agreement does not use useCloseBlock');
    ok('a blocked close is the same on every card: enabled, refused on press, one shared line (W17.17)', bad.length === 0, bad.join(' | '));
  }
  ok('a ticket has no comment thread (its replies and internal notes are its notes)', !/<CommentThread/.test(ws));
  ok('the approval card has a comment thread', /<CommentThread kind="approval"/.test(ap));
  /* W17.3: without the live directory, someone suspended after a request
   * started still counts as its approver. Every call passes a third argument. */
  const twoArgs = (src) => [...src.matchAll(/\b(canDecide|pendingFor)\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)]
    .filter(m => m[2].trim() && m[2].split(',').length < 3).map(m => m[0]);   // `canDecide()` in prose is not a call
  ok('every canDecide/pendingFor call in Workspace and Approvals passes the live directory',
    twoArgs(ws).length === 0 && twoArgs(ap).length === 0, [...twoArgs(ws), ...twoArgs(ap)].join(' | '));
  ok('recordDecision passes the directory to decide()', /decide\(request, \{[^}]*directory/.test(ap));
  /* A rule's skipped assignment is said on the ticket card, from `activity` (one source), in the
   * exact shape notAssignedSentence() writes — so the card's matcher and the engine cannot drift. */
  const { notAssignedSentence } = await import('../src/lib/rules.js');
  const notAssignedRe = new RegExp(ws.match(/const NOT_ASSIGNED = \/(.+)\/;/)?.[1] || '^$');
  ok('the ticket card shows a rule\'s skipped assignment, read from activity and not from ruleRun',
    /<SkippedAssignments ticketId=\{ticket\.id\}/.test(ws) && !/ruleRun/.test(ws)
    && ['assign_user', 'create_task'].every(action => notAssignedRe.test(notAssignedSentence({ name: 'Devon Okafor', status: 'deprovisioned', by: 'VIP', action, title: 'Reset' }))));
  /* W17.15: a choice kept against a rule is said in the same place, in keptSentence()'s shape. */
  const { keptSentence } = await import('../src/lib/rules.js');
  const keptRe = new RegExp(ws.match(/const KEPT = \/(.+)\/;/)?.[1] || '^$');
  ok('the ticket card shows a kept choice, in the exact shape keptSentence() writes',
    /KEPT\.test\(/.test(ws) && ['queueId', 'assigneeId'].every(field => keptRe.test(keptSentence(
      { field, value: 'x', ruleValue: 'y', by: 'Production down' },
      { queues: [{ id: 'x', name: 'IT Support' }, { id: 'y', name: 'Engineering' }], directory: [] }))));
}

/* ------------------------------------------------------------------ *
 * The Chrome lock (r3/escape, 2026-12-05). The old lock was `mkdir` then `write owner`; a poller
 * that read the lock in between took it as stale and deleted it, and two Chromes ran at once
 * (20 runs of 20 overlapped in a race test of eight takers). The lock now lives in one module both
 * takers import. Proved here on a throwaway lock path with real processes: six take it at once and
 * no two hold it together; the same with a lock left behind by a dead process; and a lock whose
 * owner cannot be read is held, never reclaimed.
 * ------------------------------------------------------------------ */
{
  const { spawn } = await import('node:child_process');
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const corePath = join(ROOT, 'scripts/chrome-lock-core.js');
  const core = await import(corePath);
  const worker = `const m = await import(${JSON.stringify(corePath)}); const [lock, log] = process.argv.slice(-2);
    if (!await m.acquireLock({ path: lock, pollMs: 5, maxMs: 20000 })) process.exit(3);
    const a = performance.timeOrigin + performance.now(); await new Promise(r => setTimeout(r, 40));
    const b = performance.timeOrigin + performance.now(); m.releaseLock(lock);
    (await import('node:fs')).appendFileSync(log, a + ' ' + b + '\\n');`;
  const race = async (stale) => {
    const dir = mkdtempSync(join(tmpdir(), 'relayhq-lock-smoke-'));
    const lock = join(dir, 'l.lock'), log = join(dir, 'log');
    try {
      if (stale) {
        const d = spawn('bun', ['-e', '0']); await new Promise(res => d.on('exit', res));
        mkdirSync(lock); writeFileSync(join(lock, 'owner'), String(d.pid));
      }
      const kids = Array.from({ length: 6 }, () => spawn('bun', ['-e', worker, lock, log], { stdio: ['ignore', 'ignore', 'inherit'] }));
      const codes = await Promise.all(kids.map(k => new Promise(res => k.on('exit', res))));
      const rows = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map(l => l.split(' ').map(Number)).sort((x, y) => x[0] - y[0]) : [];
      const overlaps = rows.filter((r, i) => i && r[0] < rows[i - 1][1]).length;
      return { done: rows.length, codes: [...new Set(codes)].join(','), overlaps, left: existsSync(lock) };
    } finally { rmSync(dir, { recursive: true, force: true }); }
  };
  const r1 = await race(false);
  ok('six processes taking the Chrome lock at once never hold it together', r1.done === 6 && r1.overlaps === 0 && !r1.left, JSON.stringify(r1));
  const r2 = await race(true);
  ok('a lock left by a dead process is reclaimed, by one taker at a time', r2.done === 6 && r2.overlaps === 0 && !r2.left, JSON.stringify(r2));
  {
    const dir = mkdtempSync(join(tmpdir(), 'relayhq-lock-smoke-'));
    const lock = join(dir, 'l.lock');
    mkdirSync(lock);   // a lock with no readable owner
    const got = await core.acquireLock({ path: lock, pollMs: 20, maxMs: 150 });
    ok('a lock whose owner cannot be read is held, not reclaimed', got === false && existsSync(lock));
    rmSync(dir, { recursive: true, force: true });
  }
  const navReplay = readFileSync(join(ROOT, 'scripts/nav-replay.js'), 'utf8');
  const chromeLock = readFileSync(join(ROOT, 'scripts/chrome-lock.js'), 'utf8');
  ok('nav-replay.js and chrome-lock.js take the lock only through scripts/chrome-lock-core.js',
    [navReplay, chromeLock].every(s => /from '\.\/chrome-lock-core\.js'/.test(s) && !/relayhq-chrome\.lock/.test(s)));
}

/* ------------------------------------------------------------------ *
 * GUARD — staff are Specialists; "Agent" means software (W23.1).
 *
 * Phil, 2027-01-01: support staff are called Specialist, so that "Agent" can only ever mean a
 * software agent. Nothing a person can read may call a member of staff an agent: strings, templates
 * and JSX text in src/, the seed's tags, README, index.html and the slide pictures.
 *
 * WRITING ABOUT SOFTWARE AGENTS? Allow it here, in one line: `in` is a file or a folder whose every
 * "agent" is software (src/agents/ is already open); `phrase` is wording that can only mean software,
 * wherever it stands, or only inside `in` when both are given.
 * ------------------------------------------------------------------ */
const AGENT_ALLOW = [
  { in: 'src/agents/', ahead: true, why: 'the software-agents feature (E23): an agent there is software' },
  { in: 'src/store/seed/agents.js', ahead: true, why: 'the software agents\' own seed (E23)' },
  { phrase: /\b(?:software|AI) agents?\b/gi, ahead: true, why: 'says it is software' },
  { phrase: /\bendpoint agent\b/gi, in: 'src/store/seed/assets.js', why: 'the security program installed on a device' },
  { in: 'src/store/staffWords.js', why: 'the old words themselves, looked for in a saved copy so they can be replaced' },
];
{
  const AGENT = /\bagents?\b/i;
  const within = (rel, a) => !a.in || rel === a.in || (a.in.endsWith('/') && rel.startsWith(a.in));
  const used = new Set();
  /** The offending words of a text, or null. */
  const callsStaffAgent = (rel, text) => {
    let left = text;
    AGENT_ALLOW.forEach((a, i) => {
      if (!AGENT.test(left) || !within(rel, a)) return;
      const next = a.phrase ? left.replace(a.phrase, ' ') : '';
      if (next !== left) { used.add(i); left = next; }
    });
    const m = left.match(AGENT);
    return m ? left.slice(Math.max(0, m.index - 30), m.index + 30).trim().replace(/\s+/g, ' ') : null;
  };
  const scan = (rel, text) => userText(text)
    .filter(s => !(s.kind === 'string' && notUserText(s)))
    .map(s => ({ line: s.line, words: callsStaffAgent(rel, s.text) })).filter(h => h.words);

  const hits = files.flatMap(f => scan(f.rel, f.text).map(h => `${f.rel}:${h.line} "${h.words}"`));
  const svgs = readdirSync(join(ROOT, 'public/slides')).filter(f => f.endsWith('.svg')).map(f => `public/slides/${f}`);
  for (const rel of ['README.md', 'index.html', ...svgs]) {
    const words = callsStaffAgent(rel, readFileSync(join(ROOT, rel), 'utf8'));
    if (words) hits.push(`${rel} "${words}"`);
  }
  /* A tag is one lower-case word, so the scanner takes it for an id. People read tags. */
  for (const [coll, rows] of Object.entries(seed)) {
    if (!Array.isArray(rows)) continue;
    for (const r of rows) for (const tag of [...(r?.tags || []), ...(r?.labels || [])]) {
      if (/(^|[^a-z])agents?([^a-z]|$)/i.test(String(tag))) hits.push(`${coll}/${r.id} tag "${tag}"`);
    }
  }
  ok('no text a user can read calls staff an agent (W23.1): write "specialist", or allow it in AGENT_ALLOW if it is software',
    hits.length === 0, `${hits.length}: ${hits.slice(0, 12).join(' | ')}`);

  const { ROLE_LABEL } = await import('../src/lib/roles.js');
  ok('the stored role \'agent\' is shown as Specialist', ROLE_LABEL.agent === 'Specialist', ROLE_LABEL.agent);
  const badAllow = AGENT_ALLOW.filter((a, i) => !a.why || !(a.in || a.phrase) || !(a.ahead || used.has(i)));
  ok('every AGENT_ALLOW entry has a reason and still matches something (or is marked `ahead`)', badAllow.length === 0,
    badAllow.map(a => a.in || String(a.phrase)).join(', '));
  /* It sees what it claims to, and lets software through. */
  const probe = (src, rel = 'src/views/X.jsx') => scan(rel, src).map(h => h.line).join(',');
  const planted = `const a = { role: 'agent' };\n// the agent\nconst b = 'Opened by an agent';\nconst c = \`\${k} on the agent’s desk\`;\nconst d = <p>Support Agent</p>;\nconst e = 'Ask a software agent';`;
  ok('the staff-words scanner catches strings, templates and JSX text, and skips stored values, comments and software agents',
    probe(planted) === '3,4,5', `caught lines ${probe(planted)}`);
  ok('…and everything under src/agents/ may say agent', probe(planted, 'src/agents/Agent.jsx') === '');
}

/* ------------------------------------------------------------------ *
 * GUARD — a Chrome gate only counts if the machine stayed awake (W17.20).
 *
 * 12-07 to 12-09: two full replays were void from a lid-close sleep on battery, and one map
 * "failed" 116 of 119 with the display off — each printed as an ordinary failure. scripts/awake.js
 * holds caffeinate for the run and reads `pmset -g log` for its window; a Sleep line or "Display is
 * turned off" inside it makes the run VOID (exit 4). The parser is pure and is tested here on real
 * lines recorded from this Mac's power log on 2026-12-08 (test/fixtures/pmset-2026-12-08.txt):
 * a display-off 14:55:08 then 'Clamshell Sleep' 14:55:13; display on 15:24:59, off 15:45:13, on
 * 15:58:53, off 16:05:47, 'Clamshell Sleep' 16:05:52. No Mac had to sleep to prove the void branch.
 * ------------------------------------------------------------------ */
{
  const awake = await import(join(ROOT, 'scripts/awake.js'));
  const log = readFileSync(join(ROOT, 'test/fixtures/pmset-2026-12-08.txt'), 'utf8');
  const at = (hms) => Date.parse(`2026-12-08T${hms}-06:00`);
  const kinds = (r) => r.events.map(e => e.kind).join(',');

  ok('the power-log time is read with its offset (15:45:13 -0600 is 21:45:13 UTC)',
    awake.powerLogEvents(log, at('15:45:00'), at('15:46:00')).events[0]?.at === Date.UTC(2026, 11, 8, 21, 45, 13));
  const clamshell = awake.powerLogEvents(log, at('14:50:00'), at('15:00:00'));
  ok('a window with a lid-close sleep is void, and names it',
    clamshell.checked && clamshell.events.some(e => e.kind === 'sleep' && e.why === 'Clamshell Sleep' && e.time === '14:55:13')
      && /the system slept at 14:55:13 \('Clamshell Sleep'\)/.test(awake.voidLine('replay', clamshell.events)), clamshell.events);
  const dark = awake.powerLogEvents(log, at('15:40:00'), at('16:00:00'));
  ok('a window with the display off is void, and says from when to when',
    dark.checked && kinds(dark) === 'display-off'
      && awake.voidLine('replay', dark.events) === 'replay: VOID — the display was off 15:45:13–15:58:53 during this run; nothing here counts. Rerun with the lid open and the display on.',
    awake.voidLine('replay', dark.events));
  const cleanWin = awake.powerLogEvents(log, at('14:32:00'), at('14:54:00'));
  ok('a clean window (display on, no sleep) finds nothing', cleanWin.checked && cleanWin.events.length === 0, cleanWin);
  const edge = awake.powerLogEvents(log, at('15:59:00'), at('16:05:46') + 999);
  ok('a display-off and a sleep just after the window find nothing', edge.checked && edge.events.length === 0, edge);
  const after = awake.powerLogEvents(log, at('14:55:14'), at('14:58:00'));
  ok('a sleep just before the window is not counted, but a display already off at the start is',
    after.checked && kinds(after) === 'display-off' && after.events[0].time === null
      && /the display was off from before the run began–the end of the run/.test(awake.describeEvents(after.events)), after.events);
  const many = awake.powerLogEvents(log, at('15:04:00'), at('15:20:00'));
  // 15:04–15:20 is inside the 14:55:08–15:24:59 display-off as well as eleven-plus maintenance sleeps.
  ok('many sleeps are summarised, not listed one by one',
    /^the display was off from before the run began–the end of the run; the system slept at 15:05:14 \('Maintenance Sleep'\); the system slept at 15:08:46 \('Maintenance Sleep'\); \d+ more sleeps$/.test(awake.describeEvents(many.events)),
    awake.describeEvents(many.events));
  for (const [what, text] of [['an empty log', ''], ['an unreadable log', undefined], ['a log with only its header', 'PM ASL data store: /var/log/powermanagement\n']]) {
    const r = awake.powerLogEvents(text, at('14:50:00'), at('15:00:00'));
    ok(`${what} is "could not check", never a pass`, r.checked === false && !r.events && typeof r.why === 'string', r);
  }
  ok('the void exit code is 4, apart from 0 ok, 1 fail, 2 infrastructure, 3 timed out, 130 interrupted',
    awake.VOID_EXIT === 4 && ![0, 1, 2, 3, 130].includes(awake.VOID_EXIT));

  // The tools that drive Chrome keep the machine awake and check their window. nav-replay,
  // nav-check and chrome-lock import scripts/awake.js. render-check, width-check, card-check and
  // gen-shots are run THROUGH chrome-lock (CLAUDE.md) and are listed here by name; any other file
  // in scripts/ or test/ that starts a headless Chrome fails this guard until it imports awake.js
  // or is added to that list on purpose. The guard cannot see a command typed without chrome-lock.
  const src = (p) => readFileSync(join(ROOT, p), 'utf8');
  const importsAwake = (p) => /from '\.{1,2}\/(scripts\/)?awake\.js'/.test(src(p));
  const holders = ['scripts/nav-replay.js', 'test/nav-check.js', 'scripts/chrome-lock.js'];
  ok('nav-replay, nav-check and chrome-lock import scripts/awake.js', holders.every(importsAwake), holders.filter(p => !importsAwake(p)));
  ok('nav-replay and chrome-lock decide their exit through finishRun; nav-check knows the void code',
    /process\.exit\(finishRun\('replay'/.test(src('scripts/nav-replay.js')) && /finishRun\('chrome-lock'/.test(src('scripts/chrome-lock.js'))
      && /status === VOID_EXIT/.test(src('test/nav-check.js')));
  const viaLock = ['test/render-check.js', 'test/width-check.js', 'test/card-check.js', 'scripts/gen-shots.js'];
  const chromeDrivers = ['scripts', 'test'].flatMap(d => readdirSync(join(ROOT, d)).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`))
    .filter(p => p !== 'test/smoke.js' && /--headless|remote-debugging-port/.test(src(p)));
  const unguarded = chromeDrivers.filter(p => !importsAwake(p) && !viaLock.includes(p));
  ok('every script that starts a headless Chrome holds the machine awake, or is a named chrome-lock gate', unguarded.length === 0, unguarded);
  ok('the named chrome-lock gates all still exist and still drive Chrome', viaLock.every(p => chromeDrivers.includes(p)), viaLock.filter(p => !chromeDrivers.includes(p)));
}

/* ------------------------------------------------------------------ *
 * GUARD — the build that ships is the build that was checked (W17.14).
 *
 * CI built with `bun-version: latest` (1.4.5 on 2026-12-05) while every local
 * gate ran on 1.3.6: same source, same bundle size, a different file hash — so
 * the bundle that shipped was not the one the gates had passed. One file,
 * `.bun-version`, now names the version; every setup-bun step in the workflow
 * reads it, none says `latest`, and the bun running these gates is that version.
 * ------------------------------------------------------------------ */
{
  const { existsSync } = await import('node:fs');
  const pinPath = join(ROOT, '.bun-version');
  const pinned = existsSync(pinPath) ? readFileSync(pinPath, 'utf8').trim() : '';
  ok('.bun-version exists and names one exact bun version', /^\d+\.\d+\.\d+$/.test(pinned), JSON.stringify(pinned));
  const wf = readFileSync(join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
  ok('deploy.yml never installs `bun-version: latest`', !/bun-version:\s*['"]?latest/.test(wf));
  // Each setup-bun step: its `uses:` line up to the next step (`- `) or the next job.
  const steps = [...wf.matchAll(/uses:\s*oven-sh\/setup-bun@[^\n]*\n((?:(?!\s*- |\S)[^\n]*\n)*)/g)].map(m => m[1]);
  ok('deploy.yml has the two setup-bun steps (build, nav-replay)', steps.length === 2, `${steps.length} found`);
  ok('every setup-bun step reads .bun-version and names no version of its own',
    steps.length > 0 && steps.every(s => /^\s*bun-version-file:\s*['"]?\.bun-version['"]?\s*$/m.test(s) && !/^\s*bun-version:/m.test(s)),
    steps.map(s => JSON.stringify(s.trim())).join(' | '));
  ok(`the running bun is the pinned version (.bun-version ${pinned})`, Bun.version === pinned,
    `running ${Bun.version} — install ${pinned}, or change .bun-version on purpose`);
}

/* ------------------------------------------------------------------ *
 * GUARD — Vite runs under Bun, everywhere (W17.19).
 *
 * Vite emits its preload helper via `preload.toString()`, which differs by
 * runtime. The pinned bun alone did not make CI's bundle match: Vite's bin says
 * `#!/usr/bin/env node`, GitHub's runner has a node, so `bun run build` and
 * `bunx vite` ran Vite under Node there and under Bun here (no node on this Mac)
 * — index-oFkJ9X-M.js shipped, index-CfbnzHLM.js was checked. `--bun` forces
 * Bun as Vite's runtime. Every vite call in package.json and deploy.yml has it.
 * ------------------------------------------------------------------ */
{
  // A vite *command* word — not @vitejs, vite.config, @tailwindcss/vite, or `vite:` keys.
  const VITE_CMD = /(?<![\w@./-])vite(?![\w./:-])/g;
  const hasVite = (cmd) => new RegExp(VITE_CMD.source).test(cmd);
  const bareVite = (cmd) => [...cmd.matchAll(VITE_CMD)]
    .filter(m => !/(?:bun|bunx|bun x)\s+--bun\s+$/.test(cmd.slice(0, m.index)))
    .length;
  const WHY = 'CI\'s runner has a node, Vite\'s bin asks for it, and a Node-run Vite emits a different preload '
    + 'helper (preload.toString() differs by runtime), so the shipped bundle stops matching the local one — write `bun --bun vite` / `bunx --bun vite`';
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const pkgVite = Object.entries(pkg.scripts || {}).filter(([, c]) => hasVite(c));
  ok('package.json has vite scripts to guard (build at least)', pkgVite.some(([n]) => n === 'build'), pkgVite.map(([n]) => n).join(','));
  const pkgBad = pkgVite.filter(([, c]) => bareVite(c) > 0);
  ok('every package.json script runs vite under Bun (`bun --bun vite`)', pkgBad.length === 0,
    pkgBad.map(([n, c]) => `${n}: ${JSON.stringify(c)}`).join(' | ') + ' — ' + WHY);
  const wfLines = readFileSync(join(ROOT, '.github/workflows/deploy.yml'), 'utf8')
    .split('\n').filter(l => !/^\s*#/.test(l)).map(l => l.replace(/\s#.*$/, ''));
  const wfVite = wfLines.filter(hasVite);
  ok('deploy.yml has a vite call to guard (the v2 build)', wfVite.length > 0, `${wfVite.length} found`);
  const wfBad = wfVite.filter(l => bareVite(l) > 0);
  ok('every vite call in deploy.yml runs under Bun (`bunx --bun vite`)', wfBad.length === 0,
    wfBad.map(l => JSON.stringify(l.trim())).join(' | ') + ' — ' + WHY);
}

/* ------------------------------------------------------------------ *
 * GUARD — no picture comes from someone else's server (D40).
 *
 * Every seeded slide pointed at a third-party photo service: the guides showed
 * stock photos that had nothing to do with their steps, and the pictures
 * depended on a server this product does not run. Image slides now name a
 * local placeholder drawn by scripts/gen-slide-placeholders.js. No source or
 * seed file may name an http(s) image host again, and every slide picture the
 * seed names must exist under public/.
 * ------------------------------------------------------------------ */
{
  const IMAGE_HOST = /https?:\/\/[^\s'"`)]*(picsum\.photos|unsplash\.com|placehold|loremflickr|dummyimage|via\.placeholder|\.(?:png|jpe?g|gif|webp|avif|svg)(?:[?#'"`\s)]|$))/i;
  const hosts = files.filter(f => IMAGE_HOST.test(f.text)).map(f => f.rel);
  ok('no source or seed file names an http(s) image host (D40)', hosts.length === 0, hosts.join(', '));
  const { existsSync } = await import('node:fs');
  const slideUrls = (seed.knowledge || []).flatMap(k => (k.slides || []).filter(sl => sl.type === 'image' && sl.url).map(sl => ({ id: k.id, url: sl.url })));
  const remote = slideUrls.filter(x => /^https?:/i.test(x.url));
  ok(`every seeded image slide is a local picture (${slideUrls.length} slides)`, remote.length === 0, remote.slice(0, 3).map(x => `${x.id}: ${x.url}`).join(' | '));
  const missing = slideUrls.filter(x => !/^https?:/i.test(x.url) && !existsSync(join(ROOT, 'public', x.url)));
  ok('every seeded slide picture exists under public/ (bun scripts/gen-slide-placeholders.js)', missing.length === 0,
    missing.slice(0, 3).map(x => `${x.id}: ${x.url}`).join(' | '));
}

/* ------------------------------------------------------------------ *
 * Report
 * ------------------------------------------------------------------ */

if (failures.length) {
  console.error(`\n${failures.length} FAILED:\n`);
  for (const f of failures) console.error('  FAIL  ' + f);
  console.error(`\n${pass} passed, ${failures.length} failed\n`);
  process.exit(1);
}
console.log(`smoke: ${pass} passed`);
