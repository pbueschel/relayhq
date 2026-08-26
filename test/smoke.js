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
 * GUARD 2 — views must not hardcode greys; they theme through `t`.
 * ------------------------------------------------------------------ */

const RAW_GREY = /["'`\s](?:bg|text|border)-(?:gray|slate|zinc|neutral|stone)-\d{2,3}\b/;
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
   * would slide every time the subtitle changed length. Equal grid tracks do not. */
  ok('module header centres its nav with equal grid tracks',
    /grid-cols-\[minmax\(0,1fr\)_auto_minmax\(0,1fr\)\]/.test(code),
    'row 1 must be a three-column grid, not a flex row with spacers');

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
const VIEW_EXCEPTIONS = new Set(['src/views/Landing.jsx', 'src/views/Portal.jsx']);
for (const f of files) {
  if (!f.rel.startsWith('src/views/')) continue;
  if (VIEW_EXCEPTIONS.has(f.rel)) continue;
  ok(`${f.rel} uses ModuleHeader`, /<ModuleHeader/.test(f.text),
    'every module view opens with the shared header');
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

/* THE RULE PASS RUNS ON A REAL SUBMISSION, and the record says which rule
 * classified it. */
ok('a portal submission runs the rule pass',
  /runRules\(st\.rules \|\| \[\], ruleCtx, 'on_create'\)/.test(portalSrc));
ok('the record carries the trace that produced its queue',
  /ruleRun: ruleTrace\(/.test(portalSrc));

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

/* THE ACADEMY DOES NOT OFFER A COURSE IT CANNOT OPEN A LESSON OF.
 *
 * The help drill's gates were extended to Academy lessons, and the Academy's
 * own course list was not gated with them — so on an internal portal
 * `crs-customer-onboarding` drew four consecutive inert rows reading "Not
 * available in this portal": a card promising four lessons and delivering none.
 * The seed still contains that case, which is what keeps this guard live. */
ok('the academy offers only courses this portal can open',
  /\.filter\(c => lessonIdsOf\(c\)\.some\(id => readableAtom\(byKb\.get\(id\), form\?\.audience\)\)\)/
    .test(portalSrc),
  'academyCourses must drop a course with no readable lesson for this audience');

{
  const kbById = new Map((seed.knowledge || []).map(k => [k.id, k]));
  const lessonsOf = (c) => (c.modules || []).flatMap(m => m.lessonIds || []);
  const readableFor = (k, aud) => !!k && k.status === 'published'
    && (!aud || aud === 'both' || (!!k.audience && (k.audience === aud || k.audience === 'both')));
  const academy = (seed.courses || []).filter(c => c.audience === 'external' && c.status !== 'draft');
  const fullyGated = (seed.forms || []).some(f => academy.some(
    c => !lessonsOf(c).some(id => readableFor(kbById.get(id), f.audience))));
  ok('a fully gated academy course still exists in the seed', fullyGated,
    'the guard above defends a case the seed no longer has — check it is still the right gate');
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

/* ASSETS LEAVES ITS OWN MODULE.
 *
 * Every one of its 18 navigations pointed back at `assets`, so the estate was a
 * cul-de-sac: the ticket about a machine, the change that touches it and the
 * catalog item it answers for were all reachable data with nowhere to go. */
const assetsSrc = files.find(f => f.rel.endsWith('src/views/Assets.jsx'))?.text || '';
ok('Assets.jsx was found for the outbound-edge guard', assetsSrc.length > 0);
const assetsOut = [...new Set(
  [...stripComments(assetsSrc).matchAll(/navigate\('([a-z]+)'/g)].map(m => m[1]),
)].filter(sec => sec !== 'assets');
ok('the estate can be left', assetsOut.length > 0,
  'every navigate() in Assets.jsx targets assets — the module is a cul-de-sac again');

/* EVERY MOVEMENT THE MODAL OFFERS ACTUALLY WRITES ONE.
 *
 * Seven movements were drawn in the history and two could be performed, so 42
 * of the 76 seeded events had no producer. `received` is the one exception and
 * it is deliberate: stock arrives by CREATING an asset and there is no
 * create-asset screen for the act to hang on. */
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
  if (key === 'received') continue;
  ok(`the movement "${key}" has a writer`, movementActions.has(key),
    'a label in the history that nothing can produce is a drawn act, not a real one');
}

/* ------------------------------------------------------------------ *
 * The portal never announces that an atom is also a lesson.
 *
 * Standing decision, docs/decisions.md 2026-08-23: the reader arrived holding
 * a problem, so the portal drops the view count, the objective and the "also a
 * lesson in" banner. Reading is recorded as LessonRecord{ source: 'deflection' }
 * and is NOT surfaced.
 *
 * The decision was broken in the seed rather than in a view: a subcategory
 * description read "Every atom here is also a lesson in the Support Agent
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
 * Report
 * ------------------------------------------------------------------ */

if (failures.length) {
  console.error(`\n${failures.length} FAILED:\n`);
  for (const f of failures) console.error('  FAIL  ' + f);
  console.error(`\n${pass} passed, ${failures.length} failed\n`);
  process.exit(1);
}
console.log(`smoke: ${pass} passed`);
