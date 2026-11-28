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
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const maps = [
  ...readdirSync(join(ROOT, 'test/nav')).filter(f => f.endsWith('.json')).sort().map(f => join('test/nav', f)),
  'docs/design/nav-audit/maps/fixes.json',
];

let failed = 0, reached = 0, total = 0;
for (const map of maps) {
  const run = spawnSync('bun', ['scripts/nav-replay.js', '--strict', map], { cwd: ROOT, encoding: 'utf8' });
  const out = (run.stdout || '') + (run.stderr || '');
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
if (failed) { console.error(`\nnav-check: ${failed} of ${maps.length} maps failed`); process.exit(1); }
console.log(`\nnav-check: ${reached} paths reached across ${maps.length} maps (${total} mapped)`);
