/**
 * Navigation gate.  Run: bun test/nav-check.js   — RUN THIS ALONE, after `bun run build`.
 *
 * Phil's rule (2026-11-27): nav bar item → menu if required → item from the list → the
 * pop-up card, and nothing you open takes you off the page you are on. Every module
 * writes each way of getting to something as a click path in test/nav/<module>.json;
 * this replays ALL of them in headless Chrome with real mouse presses
 * (scripts/nav-replay.js) and fails if any path no longer reaches its destination.
 *
 * It is the gate card-check could not be: card-check proves ~20 paths and clicks by
 * script, which fires no mousedown — so it was green while a CAB vote and a Delegate
 * were both lost to a real mouse (docs/design/2026-11-27-navigation-audit.md §5).
 *
 * The frozen maps in docs/design/nav-audit/maps/ are the record of 2026-11-27 and are
 * NOT replayed here, except fixes.json — the regression paths for that audit's faults.
 *
 * The machine (W17.20). nav-check and every replay it starts hold the display and the system awake
 * (scripts/awake.js); each replay reads the power log for its own window when it ends, and exits 4
 * (VOID) when the machine slept or the display went off during it. A void map is not a FAIL: it
 * proves nothing either way. nav-check stops at the first void map — the ones after it would run
 * on the same sleeping machine — and names the maps that completed clean before it and the command
 * that replays only the rest. Exit codes: 0 all reached; 1 an ordinary failure in a clean window
 * (this wins over a void, because it is a real finding); 4 void and nothing else failed.
 *
 *   bun test/nav-check.js [name…]   — only the maps whose file name contains one of the names
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { holdAwake, VOID_EXIT } from '../scripts/awake.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const only = process.argv.slice(2);
const maps = [
  ...readdirSync(join(ROOT, 'test/nav')).filter(f => f.endsWith('.json')).sort().map(f => join('test/nav', f)),
  'docs/design/nav-audit/maps/fixes.json',
].filter(m => !only.length || only.some(n => m.split('/').pop().includes(n)));
if (!maps.length) { console.error(`nav-check: no map matches ${only.join(', ')}`); process.exit(2); }

if (holdAwake()) console.log(`nav-check: holding the display and the system awake (caffeinate -d -i -w ${process.pid})`);

let failed = 0, reached = 0, total = 0;
const clean = [];          // maps that completed in a clean window, passed or failed
let voidMap = null;
for (const map of maps) {
  const run = spawnSync('bun', ['scripts/nav-replay.js', '--strict', map], { cwd: ROOT, encoding: 'utf8' });
  const out = (run.stdout || '') + (run.stderr || '');
  if (run.status === VOID_EXIT) {
    // The machine slept or the display went off: the result proves nothing either way. Not a FAIL.
    const why = out.trim().split('\n').reverse().find(l => l.startsWith('replay: VOID')) || `replay exited ${VOID_EXIT} (void)`;
    console.log(`VOID  ${map.padEnd(44)} ${why.replace(/^replay: /, '')}`);
    voidMap = map;
    break;
  }
  clean.push(map);
  const sum = out.match(/replay: (\d+) destinations — (\d+) reached, (\d+) did not replay, (\d+) not replayable/);
  if (!sum) {
    // No summary line means Chrome never ran: infrastructure, and it must not read as a pass.
    console.error(`FAIL  ${map} — the replay did not complete (exit ${run.status})\n${out.split('\n').slice(-6).join('\n')}`);
    failed++;
    continue;
  }
  total += Number(sum[1]); reached += Number(sum[2]);
  const bad = Number(sum[3]);
  console.log(`${bad ? 'FAIL ' : 'ok   '} ${map.padEnd(44)} ${sum[2]} of ${Number(sum[1]) - Number(sum[4])} reached${Number(sum[4]) ? `, ${sum[4]} not replayable by clicking` : ''}`);
  if (bad || run.status !== 0) {
    failed++;
    /* Print each failing path WITH the lines that explain it — where it ended, what was pressed,
     * what its eval saw. On GitHub's runner the first miss (2026-11-28) printed one line and could
     * not be diagnosed: it passed on this machine, at any CPU speed. */
    const lines = out.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].startsWith('FAIL')) continue;
      console.error('      ' + lines[i].slice(0, 260));
      for (let j = i + 1; j < lines.length && /^\s+(ended|pressed|eval|ERRORS) →/.test(lines[j]); j++) console.error('      ' + lines[j].slice(0, 700));
    }
  }
}
if (voidMap) {
  const rest = maps.slice(maps.indexOf(voidMap));
  const name = m => m.split('/').pop().replace(/\.json$/, '');
  console.log(`\nnav-check: completed in a clean window before it: ${clean.length ? clean.map(name).join(', ') : 'none'}`);
  console.log(`nav-check: replay only the rest with: bun test/nav-check.js ${rest.map(name).join(' ')}`);
  // An ordinary failure in a clean window is a real finding and wins: exit 1, as it always has.
  if (failed) { console.error(`\nnav-check: ${failed} of ${clean.length} clean maps failed; then ${name(voidMap)} was VOID and nav-check stopped (${rest.length} of ${maps.length} maps not counted)`); process.exit(1); }
  console.log(`nav-check: VOID — ${name(voidMap)} ran while the machine slept or the display was off; stopped there, ${rest.length} of ${maps.length} maps not counted. Nothing failed, nothing passed: rerun them with the lid open and the display on.`);
  process.exit(VOID_EXIT);
}
if (failed) { console.error(`\nnav-check: ${failed} of ${maps.length} maps failed`); process.exit(1); }
console.log(`\nnav-check: ${reached} paths reached across ${maps.length} maps (${total} mapped)`);
