/**
 * Products & Services — the rules phase 3 gave this module, as checks.
 *   bun test/catalog-guards.js
 *
 * NOT WIRED INTO THE GATE. It was written on the p3/catalog branch, where
 * test/smoke.js is shared between ten branches and a guard appended there is a
 * merge conflict. It is self-contained so the lead can fold it into smoke.js, or
 * add it to the gate command, in one line at merge. Until then it is a script
 * somebody has to remember to run — say so rather than count it as a gate.
 *
 * Each check is a rule Phil approved on 2026-11-27 (audit R5, R6, R7) or a fault
 * the audit found in these files, stated so it fails if the fault comes back.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const stripComments = (text) => text
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

let pass = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; return; }
  failures.push(name + (extra ? '  → ' + extra : ''));
}

const FILES = ['src/views/Catalog.jsx', 'src/views/ServiceCatalog.jsx', 'src/catalog/atoms.jsx'];
const src = Object.fromEntries(FILES.map(f => [f, stripComments(read(f))]));
const catalog = src['src/views/Catalog.jsx'];
const services = src['src/views/ServiceCatalog.jsx'];
const atoms = src['src/catalog/atoms.jsx'];

/* ------------------------------------------------------------------ *
 * R7 — nothing you open takes you off the page you are on.
 *
 * `navigate()` is for changing page inside this module: its menu, a tree node,
 * a view. Showing a record is `openCard`. The audit found four navigate() calls
 * here that left for Knowledge, Forms, Assets and Companies.
 * ------------------------------------------------------------------ */
for (const f of FILES) {
  const elsewhere = [...src[f].matchAll(/\bnavigate\(\s*(['"`])([^'"`]*)\1/g)]
    .map(m => m[2]).filter(section => section !== 'catalog');
  ok(`${f} never navigates to another module`, elsewhere.length === 0, elsewhere.join(', '));
  const dynamic = [...src[f].matchAll(/\bnavigate\(\s*([^'"`\s)])/g)].map(m => m[0]);
  ok(`${f} names the module it navigates within`, dynamic.length === 0, dynamic.join(' | '));
}

ok('a knowledge row opens the knowledge card', /openCard\('knowledge', id\)/.test(atoms));
ok('a request-form row opens the form card — it was inert on 175 of 227 items', /openCard\('form', id\)/.test(atoms));
ok('a linked-asset row opens the asset card', /openCard\('asset', asset\.id\)/.test(atoms));
ok('creating an atom ends with its card open, here', /openCard\(meta\.card, id\)/.test(atoms));
ok('a service row opens the service item card', /openCard\('serviceitem', item\.id\)/.test(services));
ok('a service item links its queue and its approval policy',
  /kind="queue"/.test(services) && /kind="policy"/.test(services));
ok('the item pane and the item card draw the same atoms',
  (catalog.match(/<ItemAtoms\b/g) || []).length === 2,
  'ItemAtoms must be rendered by ItemDetail (variant="panel") and CatalogNodeCard (variant="card")');

/* ------------------------------------------------------------------ *
 * The two cards exist, by the names the registry looks up, and are marked as
 * the frame's record so the one-step back link can be drawn.
 * ------------------------------------------------------------------ */
const registry = read('src/cards/registry.js');
ok('the registry still names CatalogItemCard and ServiceItemCard',
  /name: 'CatalogItemCard'/.test(registry) && /name: 'ServiceItemCard'/.test(registry));
ok('Catalog.jsx exports CatalogItemCard', /export function CatalogItemCard\(\{ id, onClose \}\)/.test(catalog));
ok('ServiceCatalog.jsx exports ServiceItemCard', /export function ServiceItemCard\(\{ id, onClose \}\)/.test(services));
ok('ServiceCatalog.jsx exports the Services panel the menu mounts', /export function ServicesPanel\(/.test(services));
ok('the catalog item card is the frame\'s record', /<Modal\s+record\b/.test(catalog));
ok('the service item card is the frame\'s record', /<Modal\s+record\b/.test(services));
ok('both cards say so when their record is gone',
  /<CardMissing kind="catalogitem"/.test(catalog) && /<CardMissing kind="serviceitem"/.test(services));

/* ------------------------------------------------------------------ *
 * R5 — one menu. Services is the second entry of Products & Services; the page
 * no longer carries a second row of switches in its header, and it does not
 * mount a record modal of its own.
 * ------------------------------------------------------------------ */
ok('the menu is Products · Services · Release',
  /value: 'products'[\s\S]{0,160}value: 'services'[\s\S]{0,160}value: 'release'/.test(catalog));
ok('Release is offered only to a multi-company build', /value: 'release'[^}]*multiCompany: true/.test(catalog));
ok('the Services page takes the module menu as its centred control', /nav=\{menu\}/.test(services));
ok('the Services page has no header lens of its own', !/<LensBar\b/.test(services));
ok('the old #/servicecatalog addresses are forwarded, not served',
  /window\.location\.replace\(target\)/.test(services) && /catalogHref\('services', null, params\)/.test(services));
ok('the old #/catalog/node address is replaced by #/catalog/products',
  /sub === 'node'\) return \{ menu: 'products', nodeId: r\.id, redirect: \['products', r\.id\] \}/.test(catalog));

/* ------------------------------------------------------------------ *
 * R6 — Category › Sub-category › Item, in Phil's words.
 *
 * The stored type values stay `product` / `subcategory`. No string a person
 * reads may say either. Strings that ARE the stored value, the module's own
 * name and the menu label are the only exceptions.
 * ------------------------------------------------------------------ */
{
  const literals = [];
  for (const m of catalog.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`|>([^<>{}\n]+)</g)) {
    literals.push(m[1] ?? m[2] ?? m[3] ?? m[4] ?? '');
  }
  const ALLOWED = new Set(['product', 'subcategory', 'products', 'Products', 'Products & Services', 'cat-p', 'cat-s']);
  const bad = literals
    .filter(s => !ALLOWED.has(s.trim()))
    .filter(s => /\bproducts?\b|subcategor/i.test(s.replace(/Products & Services/g, '').replace(/\$\{[^}]*\}/g, '')));
  ok('no label in Catalog.jsx says Product or Subcategory', bad.length === 0, bad.slice(0, 4).join(' | '));
  ok('the three words are defined once',
    /one: 'Category'/.test(catalog) && /one: 'Sub-category'/.test(catalog) && /one: 'Item'/.test(catalog));
}

/* W12.5 — the audience is External. "Customers" is a state derived from a purchase. */
ok('the service catalog labels the external audience External',
  /external: \{ value: 'external', label: 'External'/.test(services) && !/label: 'Customers'/.test(services));

/* ------------------------------------------------------------------ *
 * Round two (2026-11-28) — a person's name is a link wherever the id is held:
 * a node's owner (pane and card), who published a release, and who changed a
 * client company's item (the lineage row and the stored field). This module has
 * no notes or comments field, so there is no NoteField to hold it to.
 * ------------------------------------------------------------------ */
ok('every person Catalog.jsx names with an id is a PersonLink',
  (catalog.match(/<PersonLink id=\{(owned\.id|ev\.byId|f\.stamp\.byId|product\.publishedById)\}/g) || []).length === 5,
  `${(catalog.match(/<PersonLink id=/g) || []).length} PersonLinks — expected the owner twice, the lineage row, the field stamp and the publisher`);
ok('an owner is never printed as plain text', !/>\s*\{owner\.name\}\s*</.test(catalog));

/* ------------------------------------------------------------------ *
 * Single-company mode — no scope switch, no client catalog, no Release.
 * ------------------------------------------------------------------ */
ok('the company switch is drawn only when the multi-company layer is on',
  /lead=\{multiCompany \? \(\s*<CompanyChip/.test(catalog));
ok('a client-company address is refused while the layer is off',
  /return multiCompany\s*\?\s*\{ menu: 'company'/.test(catalog));

/* ------------------------------------------------------------------ *
 * Fault 10 — "Revert all N" reverts N. Driven for real, as the audit found it.
 * ------------------------------------------------------------------ */
const storeMod = await import('../src/store/store.js');
const { buildSeed } = await import('../src/store/seed/index.js');
const INH = await import('../src/lib/inheritance.js');
const { revertAllFields } = await import('../src/catalog/revert.js');

storeMod.initStore(buildSeed());
const st = () => storeMod.getState();
const rowBefore = INH.rowsFor(st().childNodes, 'org-halcyon').find(r => r.nodeId === 'cat-i-import-catalog');
const fields = INH.overriddenFields(rowBefore);
const logBefore = st().activity.length;
const done = revertAllFields(rowBefore.id, fields, 'usr-admin', 'Halcyon Clinical', 'Clinical catalog import failed or dropped rows');
const rowAfter = INH.rowsFor(st().childNodes, 'org-halcyon').find(r => r.nodeId === 'cat-i-import-catalog');

ok('the seed still has the three-override row this guard defends', fields.length === 3, `${fields.length} overridden`);
ok('"Revert all 3" leaves nothing stored on the row',
  !rowAfter || INH.overriddenFields(rowAfter).length === 0,
  rowAfter ? `${INH.overriddenFields(rowAfter).length} still stored: ${INH.overriddenFields(rowAfter).join(', ')}` : '');
ok('it reverts as many fields as it reports', done === fields.length, `${done} of ${fields.length}`);
ok('and writes exactly one audit line per field it reverted',
  st().activity.length - logBefore === fields.length, `${st().activity.length - logBefore} lines for ${fields.length} fields`);
ok('the card calls the writer that re-reads the row', /revertAllFields\(row\.id, overridden,/.test(catalog));

/* ------------------------------------------------------------------ */

if (failures.length) {
  console.error(`catalog-guards: ${failures.length} FAILED, ${pass} passed\n`);
  for (const f of failures) console.error('  ✗ ' + f);
  process.exit(1);
}
console.log(`catalog-guards: ${pass} passed`);
