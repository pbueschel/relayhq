/**
 * bun scripts/nav-aggregate.js <replay.json | resultsDir> [--json out.json]
 * Reads the audit maps in docs/design/nav-audit/maps beside one replay file (or a folder of them).
 * One table across every cluster: what was mapped, what replayed in Chrome, and how deep it was.
 * Depth is clicks from the module's landing screen; "from the nav bar" adds one.
 */
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAPS = join(ROOT, 'docs/design/nav-audit/maps');
const resArg = process.argv[2] || join(ROOT, 'docs/design/nav-audit/replay-2026-11-27.json');
const outIdx = process.argv.indexOf('--json');

const CLUSTERS = ['work', 'clients', 'service', 'catalog', 'library', 'estate', 'portal'];
const results = new Map();
const files = (statSync(resArg).isDirectory()
  ? readdirSync(resArg).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(resArg, f), 'utf8')))
  : [JSON.parse(readFileSync(resArg, 'utf8'))])
  .sort((a, b) => String(a.ranAt).localeCompare(String(b.ranAt)));
for (const j of files) for (const r of j.results || []) results.set(r.id, r);
const ok = r => r && (r.verdict === 'reached' || r.verdict === 'clicked-through');

const modules = [];
for (const c of CLUSTERS) {
  const j = JSON.parse(readFileSync(join(MAPS, c + '.json'), 'utf8'));
  for (const m of j.modules) modules.push({ cluster: c, ...m });
}

const rows = [];
const all = { total: 0, replayable: 0, verified: 0, failed: 0, notReplayable: 0, d: [0, 0, 0, 0, 0], records: 0, recCard: 0, recPage: 0, recLeft: 0, recWithin2: 0, left: 0, nested: 0, scrolled: 0, errors: [], crashed: [], failedIds: [] };
for (const m of modules) {
  const d = m.destinations || [];
  const s = { module: m.module, total: d.length, replayable: 0, verified: 0, failed: 0, notReplayable: 0, d: [0, 0, 0, 0, 0], records: 0, recCard: 0, recPage: 0, recLeft: 0, recWithin2: 0, left: 0, nested: 0, scrolled: 0, over: [], leftIds: [] };
  for (const x of d) {
    const r = results.get(x.id);
    if (x.probe === false) { s.notReplayable++; continue; }
    s.replayable++;
    if (r?.errors) all.errors.push({ id: x.id, errors: r.errors });
    if (r?.crashed) all.crashed.push(x.id);
    if (!ok(r)) { s.failed++; all.failedIds.push(`${x.id}: ${r ? (r.why || r.verdict) : 'not run'}`); continue; }
    s.verified++;
    s.d[Math.min(r.clicks, 4)]++;
    if (r.clicks >= 4) s.over.push(`${x.id} (${r.clicks})`);
    if (r.leftModule) { s.left++; s.leftIds.push(`${x.id} → ${r.final.hash}`); }
    if (r.observed === 'nested-card') s.nested++;
    if (r.scrolledForAControl) s.scrolled++;
    if (x.kind === 'record') {
      s.records++;
      if (r.leftModule) s.recLeft++;
      else if (r.observed === 'card' || r.observed === 'nested-card') { s.recCard++; if (r.clicks <= 2) s.recWithin2++; }
      else s.recPage++;
    }
  }
  rows.push(s);
  for (const k of ['total', 'replayable', 'verified', 'failed', 'notReplayable', 'records', 'recCard', 'recPage', 'recLeft', 'recWithin2', 'left', 'nested', 'scrolled']) all[k] += s[k];
  s.d.forEach((n, i) => { all.d[i] += n; });
}

const pad = (v, n) => String(v).padStart(n);
console.log('module'.padEnd(15), 'dest  run   ok fail | from landing: 0   1   2   3  4+ | rec card page left | exits nested scroll');
for (const s of rows) console.log(s.module.padEnd(15), pad(s.total, 4), pad(s.replayable, 4), pad(s.verified, 4), pad(s.failed, 4), '|', ' '.repeat(13), s.d.map(n => pad(n, 3)).join(' '), '|', pad(s.records, 3), pad(s.recCard, 4), pad(s.recPage, 4), pad(s.recLeft, 4), '|', pad(s.left, 5), pad(s.nested, 6), pad(s.scrolled, 6));
console.log('TOTAL'.padEnd(15), pad(all.total, 4), pad(all.replayable, 4), pad(all.verified, 4), pad(all.failed, 4), '|', ' '.repeat(13), all.d.map(n => pad(n, 3)).join(' '), '|', pad(all.records, 3), pad(all.recCard, 4), pad(all.recPage, 4), pad(all.recLeft, 4), '|', pad(all.left, 5), pad(all.nested, 6), pad(all.scrolled, 6));

const v = all.verified;
const within3Landing = all.d[0] + all.d[1] + all.d[2] + all.d[3];
const within3Nav = all.d[0] + all.d[1] + all.d[2];
console.log(`\nverified ${v} of ${all.replayable} replayable (${all.total} mapped; ${all.notReplayable} cannot be clicked through)`);
console.log(`within 3 clicks of the module landing: ${within3Landing} (${(100 * within3Landing / v).toFixed(1)}%)   over: ${all.d[4]}`);
console.log(`within 3 clicks of the NAV BAR (landing ≤ 2): ${within3Nav} (${(100 * within3Nav / v).toFixed(1)}%)   over: ${v - within3Nav}`);
console.log(`record destinations: ${all.records} — open as a card in place ${all.recCard} (${all.recWithin2} of them ≤2 from landing), replace the page ${all.recPage}, leave the module ${all.recLeft}`);
console.log(`paths that end in another module: ${all.left}   dialog-on-dialog: ${all.nested}   needed a scroll to reach a control: ${all.scrolled}`);
if (all.crashed.length) console.log('APP WENT BLANK:', all.crashed.join(', '));
if (all.errors.length) { console.log(`\nPAGE ERRORS on ${all.errors.length} paths:`); for (const e of all.errors) console.log('  ' + e.id + ' — ' + e.errors.join(' | ').slice(0, 260)); }
if (all.failedIds.length) { console.log(`\nDID NOT REPLAY (${all.failedIds.length}):`); for (const f of all.failedIds) console.log('  ' + f.slice(0, 220)); }
for (const s of rows) if (s.over.length) console.log(`\nOVER 3 from landing — ${s.module}: ${s.over.join(', ')}`);

if (outIdx > -1) writeFileSync(process.argv[outIdx + 1], JSON.stringify({ generatedAt: new Date().toISOString(), totals: all, modules: rows }, null, 1));
