/**
 * Header shape gate.  Run: bun test/width-check.js
 *
 * WHY THIS EXISTS. The module header used to be one `flex-wrap` row carrying
 * identity, the primary action and every control at once. It changed height
 * with the window — 56px at 1728, 103px at 1400, 141px at 1024 on Workspace —
 * and it changed height WITHOUT the window moving, because `subsetLabel()`
 * swaps a long resting subtitle for "20 of 118 shown" the moment a filter is
 * set, and `truncate` implies `white-space: nowrap`, so flexbox breaks lines
 * against the full untruncated string.
 *
 * Neither existing gate could see any of it. smoke.js asserts nothing about
 * layout, and render-check.js never passes `--window-size`, so it runs at
 * Chrome's 800x600 default — permanently BELOW the reflow threshold. The
 * wrapped state was the only state it had ever seen. A bug that is invisible to
 * every gate comes back, so this one measures the thing directly: load each
 * route at a spread of widths and assert the header is the same height at all
 * of them.
 *
 * RUN THIS SUITE ALONE, like render-check — a second headless Chrome against
 * the same profile hangs the run. Requires `bun run build` first.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const BASE = '/relayhq/';

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist/ not found — run `bun run build` first.');
  process.exit(1);
}

const CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const CHROME = CANDIDATES.find(p => { try { return existsSync(p); } catch { return false; } });
if (!CHROME) {
  console.error('No Chrome found. Set CHROME_PATH, or install Chrome/Chromium.');
  process.exit(1);
}

/* ------------------------------------------------------------------ *
 * The probe
 *
 * Three things here are load-bearing, and each one cost a debugging round:
 *
 *  1. NO TIMERS. Under `--virtual-time-budget` a setTimeout chain advances the
 *     virtual clock while doing no real work, so a 50ms poll loop burns the
 *     whole budget in milliseconds of wall time and Chrome dumps the DOM before
 *     React has mounted. Worse, once the budget IS spent, a pending timer never
 *     fires at all — so a probe that waits politely reports nothing.
 *  2. The observer must DISCONNECT around its own write. Appending the result
 *     node is itself a mutation; left connected, the callback re-enters forever
 *     and starves the event loop, and the page never settles enough to dump.
 *  3. The marker is assembled at runtime. `--dump-dom` echoes this script's own
 *     source back out, so a literal marker matches the source before it matches
 *     the result.
 * ------------------------------------------------------------------ */

const PROBE = `
<script>
(function () {
  var HEAD = 'WIDTH' + '_JSON:', TAIL = ':END' + '_WIDTH';
  var out = null;

  function measure() {
    /* Measure the WHOLE header, both bands. ModuleHeader marks its root with
     * data-module-header for exactly this reason: walking up from the <h2>
     * instead stops at the first full-width ancestor, which is row 1, so the
     * gate would report a constant 52px and pass a filter bar that wrapped. */
    var band = document.querySelector('[data-module-header]');
    if (!band) return null;
    var h2 = band.querySelector('h2');
    if (!h2) return null;
    var r = band.getBoundingClientRect();

    // Distinct control rows, by clustering the tops of the band's own controls.
    var tops = [];
    var nodes = band.querySelectorAll('input, button, [role="tab"]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i].getBoundingClientRect();
      if (!n.width) continue;
      var top = Math.round(n.top);
      var seen = false;
      for (var j = 0; j < tops.length; j++) if (Math.abs(tops[j] - top) < 8) seen = true;
      if (!seen) tops.push(top);
    }
    /* THE HEADER CAN HOLD ITS HEIGHT AND STILL LOSE ITS CONTENT.
     * Band 1 is a three-column grid, and when the centred view control sizes to
     * its own max-content the two side tracks collapse: #/workspace at 1024
     * measured 19 / 690 / 19 — the scope control clipped to a sliver, the
     * primary action squeezed to nothing — while this gate reported a steady
     * 97px and two control rows. Height and row count are blind to a starved
     * track, so the track widths are measured too. */
    var row1 = band.firstElementChild;
    var cols = [];
    if (row1) for (var k = 0; k < row1.children.length; k++) {
      cols.push(Math.round(row1.children[k].getBoundingClientRect().width));
    }
    /* THE BAR ABOVE THE HEADER IS ONE 48px ROW, AND NOTHING ELSE MEASURED IT. At 1280px the
     * signed-in user's title wrapped to three lines, the bar's single grid row grew taller
     * than the bar, and the search box slid down over the module header — every number above
     * stayed green (2026-11-28, seen only in the landing screenshots). So: no child of the
     * top bar may be taller than the bar itself. */
    var crumb = document.querySelector('nav[aria-label="Breadcrumb"]');
    var bar = crumb && crumb.parentElement;
    var barH = 0, tallest = 0;
    if (bar) {
      barH = Math.round(bar.getBoundingClientRect().height);
      for (var q = 0; q < bar.children.length; q++) {
        tallest = Math.max(tallest, Math.round(bar.children[q].getBoundingClientRect().height));
      }
    }
    /* THE BREADCRUMB MUST STAY LEFT OF THE SEARCH BOX, AND THE PAGE YOU ARE ON MUST READ WHOLE
     * (W21.2). The search box is pulled left by half the rail to centre it on the screen, and it
     * was painted over "Configuration › Cards and f…" at 1280px while every number above held.
     * So: the right edge of the crumbs' painted text is left of the search field's left edge,
     * and the last crumb is not truncated. */
    var crumbs = crumb ? crumb.children : [];
    var crumbRight = 0;
    for (var c = 0; c < crumbs.length; c++) {
      var cr = crumbs[c].getBoundingClientRect();
      if (cr.width) crumbRight = Math.max(crumbRight, cr.right);
    }
    var last = crumbs.length ? crumbs[crumbs.length - 1] : null;
    var field = document.querySelector('input[aria-label="Global search"]');
    var box = field && field.parentElement;
    var searchLeft = box ? box.getBoundingClientRect().left : null;
    /* And on the right: the search box ends left of the first account control that is drawn
     * ("Open portal", the avatar). Centring the search in the bar below xl ran it under
     * "Open portal" at 1024px in the first try at the fix. */
    var searchRight = box ? box.getBoundingClientRect().right : null;
    var acts = bar ? bar.lastElementChild : null, actionsLeft = null;
    if (acts) for (var a = 0; a < acts.children.length; a++) {
      var ar = acts.children[a].getBoundingClientRect();
      if (ar.width && (actionsLeft == null || ar.left < actionsLeft)) actionsLeft = ar.left;
    }
    var crumbInfo = last ? {
      text: (crumb.innerText || '').replace(/\\s+/g, ' ').trim(),
      last: (last.textContent || '').trim(),
      right: Math.round(crumbRight * 10) / 10,
      searchLeft: searchLeft == null ? null : Math.round(searchLeft * 10) / 10,
      lastTruncated: last.scrollWidth > last.clientWidth + 0.5,
      searchRight: searchRight == null ? null : Math.round(searchRight * 10) / 10,
      actionsLeft: actionsLeft == null ? null : Math.round(actionsLeft * 10) / 10,
    } : null;
    return { w: window.innerWidth, h: Math.round(r.height), rows: tops.length, cols: cols, barH: barH, tallest: tallest, title: (h2.textContent || '').trim(), crumb: crumbInfo };
  }

  function emit(data) {
    if (!out) { out = document.createElement('pre'); out.id = '__width__'; document.body.appendChild(out); }
    out.textContent = HEAD + JSON.stringify(data) + TAIL;
  }

  var OPTS = { childList: true, subtree: true, attributes: true };
  var obs, count = 0;
  function go() {
    if (count > 40) return;
    if (!document.documentElement.hasAttribute('data-relayhq-ready')) return;
    var m = measure();
    if (!m) return;
    count++;
    obs.disconnect();
    emit(m);
    obs.observe(document.documentElement, OPTS);
  }
  obs = new MutationObserver(go);
  obs.observe(document.documentElement, OPTS);
  go();
})();
</script>
`;


/* ------------------------------------------------------------------ *
 * The pop-up probe (round three, W17.4)
 *
 * A person's name opens a light pop-up placed under it, `position: fixed`,
 * pushed back inside the window at either edge. This opens the pop-up of the
 * name nearest the RIGHT edge of the page (or of the card on top, when one is
 * open) and asserts the pop-up is wholly inside the window and drawn on top.
 * The name must sit close enough to the edge that a pop-up simply hung from its
 * left edge would overflow — otherwise the measurement proves nothing, and the
 * probe says so. Same no-timer rules as above: a MutationObserver drives it.
 * ------------------------------------------------------------------ */
const POP_PROBE = `
<script>
(function () {
  var HEAD = 'POP' + '_JSON:', TAIL = ':END' + '_POP';
  var out = null, clicked = null, done = false, count = 0;
  function emit(data) {
    if (!out) { out = document.createElement('pre'); out.id = '__pop__'; document.body.appendChild(out); }
    out.textContent = HEAD + JSON.stringify(data) + TAIL;
  }
  function step() {
    if (done || count++ > 400) return;
    if (!document.documentElement.hasAttribute('data-relayhq-ready')) return;
    if (document.querySelector('[data-relayhq-loading]')) return;
    if (!clicked) {
      var dialogs = document.querySelectorAll('[role=dialog]');
      var root = dialogs.length ? dialogs[dialogs.length - 1] : document;
      var best = null, bestRight = -1;
      var names = root.querySelectorAll('button[data-relayhq-person]');
      for (var i = 0; i < names.length; i++) {
        var r = names[i].getBoundingClientRect();
        if (!r.width || r.right > window.innerWidth || r.top < 0 || r.bottom > window.innerHeight) continue;
        if (r.right > bestRight) { bestRight = r.right; best = names[i]; }
      }
      if (!best) return;
      clicked = { name: (best.textContent || '').trim(), left: Math.round(best.getBoundingClientRect().left), right: Math.round(bestRight), inCard: !!dialogs.length };
      obs.disconnect();
      best.click();
      obs.observe(document.documentElement, OPTS);
      return;
    }
    var pops = document.querySelectorAll('[data-relayhq-popover]');
    var pop = pops[pops.length - 1];
    if (!pop || getComputedStyle(pop).opacity !== '1') return;
    var p = pop.getBoundingClientRect();
    var cx = p.left + p.width / 2, cy = p.top + Math.min(p.height / 2, 20);
    var hit = document.elementFromPoint(cx, cy);
    done = true;
    obs.disconnect();
    emit({ w: window.innerWidth, h: window.innerHeight, anchor: clicked,
      pop: { left: Math.round(p.left), right: Math.round(p.right), top: Math.round(p.top), bottom: Math.round(p.bottom), width: Math.round(p.width) },
      onTop: !!hit && pop.contains(hit), text: (pop.innerText || '').replace(/\\s+/g, ' ').slice(0, 120) });
  }
  var OPTS = { childList: true, subtree: true, attributes: true };
  var obs = new MutationObserver(step);
  obs.observe(document.documentElement, OPTS);
  step();
})();
</script>
`;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

const indexHtml = (pop) => readFileSync(join(DIST, 'index.html'), 'utf8').replace('</body>', `${pop ? POP_PROBE : PROBE}</body>`);

const server = Bun.serve({
  port: 0,
  fetch(req) {
    const url = new URL(req.url);
    const pop = url.searchParams.has('pop');
    let path = url.pathname;
    if (path.startsWith(BASE)) path = path.slice(BASE.length - 1);
    if (path === '/' || path === '') path = '/index.html';
    const file = join(DIST, path);
    try {
      if (path === '/index.html') return new Response(indexHtml(pop), { headers: { 'content-type': 'text/html' } });
      if (file.startsWith(DIST) && existsSync(file)) {
        return new Response(readFileSync(file), {
          headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' },
        });
      }
      if (/\.(ico|png|map|json|txt)$/.test(path)) return new Response('', { status: 404 });
      return new Response(indexHtml(pop), { headers: { 'content-type': 'text/html' } });
    } catch {
      return new Response('', { status: 404 });
    }
  },
});

/* `?mc=1` switches the multi-company layer ON for this gate. The evaluation build hides that
 * layer (src/lib/tenancy.js); these routes and expectations were authored with it on, and the
 * layer must keep working while it is hidden. The single-company build is what nav-replay proves. */
const origin = `http://localhost:${server.port}${BASE}?mc=1`;

/* There is no `timeout` binary on macOS, so every wait is an explicit kill timer. */
function dumpDom(url, width, ms) {
  return new Promise((resolve) => {
    const args = [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
      '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-background-networking', '--disable-component-update',
      '--disable-sync', '--metrics-recording-only', '--mute-audio',
      `--window-size=${width},900`,
      `--virtual-time-budget=${ms}`, '--dump-dom', url,
    ];
    const child = spawn(CHROME, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    const killer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } }, ms + 15000);
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', () => {});
    child.on('close', () => { clearTimeout(killer); resolve(out); });
    child.on('error', () => { clearTimeout(killer); resolve(''); });
  });
}

/** A route can miss its virtual-time budget on a loaded machine; retry before failing. */
async function probe(route, width) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const dom = await dumpDom(origin + route, width, attempt === 1 ? 20000 : 35000);
    const m = dom.match(/WIDTH_JSON:([\s\S]*?):END_WIDTH/);
    if (m) { try { return JSON.parse(m[1]); } catch { /* retry */ } }
  }
  return null;
}

/* Chosen to straddle every threshold the old header wrapped at: the narrowest
 * usable pane, two laptop widths, and wide enough that the old bar unwrapped. */
const WIDTHS = [1024, 1280, 1440, 1728];

/* The narrowest a band-1 side track may measure before it has stopped carrying
 * what it is for. The grid's own floor is 150px; this is the gate's tolerance
 * for a track that renders slightly under it at a given zoom. */
const FLOOR = 120;
/* `#/proposals/sellable/...` earns its place: it is the one header in the app
 * whose band 2 carries a company chooser as well as the scoped search, so it
 * has the most to fit and the most to lose at 1024. */
const ROUTES = ['#/workspace', '#/assets', '#/workspace/approvals', '#/library/knowledge', '#/library/forms', '#/library/courses', '#/catalog/services', '#/companies', '#/proposals',
  '#/proposals/sellable/org-halcyon', '#/catalog/org-halcyon', '#/catalog', '#/catalog/release',
  /* A project's band 1 carries the most trailing content in the app — a member
     stack, a curriculum, a grant that constrains, the effort roll-up, a back
     control and a settings button — so it is the band most likely to reflow. */
  '#/projects', '#/projects/prj-mobile-release', '#/users', '#/users/sync',
  /* Configuration's menu has one entry per sidebar item — the most entries of any header. */
  '#/configuration', '#/configuration/assets'];

console.log(`width-check: ${CHROME.split('/').pop()} → ${origin}\n`);

let failed = 0;

for (const route of ROUTES) {
  const seen = [];
  for (const w of WIDTHS) {
    const r = await probe(route, w);
    if (!r) {
      console.error(`FAIL  ${route} @ ${w}px  → no measurement after 3 attempts`);
      failed++;
      continue;
    }
    seen.push(r);
  }
  if (seen.length < 2) continue;

  const heights = [...new Set(seen.map(r => r.h))];
  const rows = [...new Set(seen.map(r => r.rows))];
  const shape = seen.map(r => `${r.w}:${r.h}px/${r.rows}r`).join('  ');

  const outgrown = seen.filter(r => r.barH && r.tallest > r.barH);
  /* W21.2: every route, at every width — the two the brief named (a Configuration card page and
   * Administration › Internal people) are among them. A missing measurement is a failure too. */
  const crumbBad = seen.filter(r => !r.crumb || r.crumb.searchLeft == null
    || r.crumb.right > r.crumb.searchLeft || r.crumb.lastTruncated);
  const actionsBad = seen.filter(r => r.crumb && (r.crumb.searchRight == null || r.crumb.actionsLeft == null
    || r.crumb.searchRight > r.crumb.actionsLeft));
  if (crumbBad.length) {
    console.error(`FAIL  ${route}  → the breadcrumb runs under the search box or its last crumb is cut: `
      + crumbBad.map(r => r.crumb
        ? `${r.w}:"${r.crumb.text}" ends ${r.crumb.right}px, search starts ${r.crumb.searchLeft}px${r.crumb.lastTruncated ? `, "${r.crumb.last}" truncated` : ''}`
        : `${r.w}: no breadcrumb measured`).join('  '));
    failed++;
  } else if (actionsBad.length) {
    console.error(`FAIL  ${route}  → the search box runs under the account controls: `
      + actionsBad.map(r => `${r.w}: search ends ${r.crumb.searchRight}px, controls start ${r.crumb.actionsLeft}px`).join('  '));
    failed++;
  } else if (outgrown.length) {
    console.error(`FAIL  ${route}  → the top bar's content is taller than the bar: `
      + outgrown.map(r => `${r.w}:${r.tallest}px in a ${r.barH}px bar`).join('  '));
    failed++;
  } else if (heights.length > 1) {
    console.error(`FAIL  ${route}  → header height changes with width: ${shape}`);
    failed++;
  } else if (rows.length > 1) {
    console.error(`FAIL  ${route}  → header control rows change with width: ${shape}`);
    failed++;
  } else if (seen.some(r => (r.cols || []).length === 3 && (r.cols[0] < FLOOR || r.cols[2] < FLOOR))) {
    /* A side track under the floor is band 1 losing its identity or its primary
     * action to the centred view control, at a height this gate cannot see. */
    const bad = seen.filter(r => (r.cols || []).length === 3 && (r.cols[0] < FLOOR || r.cols[2] < FLOOR));
    console.error(`FAIL  ${route}  → band 1 side track starved: `
      + bad.map(r => `${r.w}:[${r.cols.join('/')}]`).join('  '));
    failed++;
  } else {
    console.log(`ok    ${route}  ${seen[0].h}px, ${seen[0].rows} control row${seen[0].rows === 1 ? '' : 's'}, unchanged across ${WIDTHS.length} widths`);
  }
}

/* The pop-up a name opens stays inside the window at 1024px, from a name near the right edge —
 * on a page, and inside a card (where it must also be drawn ABOVE the card). The card is the
 * knowledge card, whose owner sits at the right of its strip: since W22.1 the ticket card's
 * assignee stands with its other controls on the left, and no name on it is near the edge. */
const POP_ROUTES = ['#/assets', '#/library/knowledge?card=knowledge:kb-reset-password'];
const POP_W = 1024;
async function probePop(route) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const dom = await dumpDom(`http://localhost:${server.port}${BASE}?pop=1${route}`, POP_W, attempt === 1 ? 20000 : 35000);
    const m = dom.match(/POP_JSON:([\s\S]*?):END_POP/);
    if (m) { try { return JSON.parse(m[1]); } catch { /* retry */ } }
  }
  return null;
}
for (const route of POP_ROUTES) {
  const r = await probePop(route);
  if (!r) { console.error(`FAIL  pop-up ${route} @ ${POP_W}px  → no name opened a pop-up after 3 attempts`); failed++; continue; }
  const where = `"${r.anchor.name}" at ${r.anchor.left}–${r.anchor.right}px${r.anchor.inCard ? ' in a card' : ''} → pop-up ${r.pop.left}–${r.pop.right} × ${r.pop.top}–${r.pop.bottom}`;
  if (r.anchor.left + r.pop.width <= r.w - 8) {
    console.error(`FAIL  pop-up ${route} @ ${POP_W}px  → the rightmost name is not near the edge, so this proves nothing: ${where}`); failed++;
  } else if (r.pop.left < 0 || r.pop.top < 0 || r.pop.right > r.w || r.pop.bottom > r.h) {
    console.error(`FAIL  pop-up ${route} @ ${POP_W}px  → the pop-up leaves the window: ${where}`); failed++;
  } else if (!r.onTop) {
    console.error(`FAIL  pop-up ${route} @ ${POP_W}px  → the pop-up is drawn beneath something: ${where}`); failed++;
  } else {
    console.log(`ok    pop-up ${route} @ ${POP_W}px  inside the window and on top: ${where}`);
  }
}

server.stop(true);

if (failed) {
  console.error(`\nwidth-check: ${failed} failure${failed === 1 ? '' : 's'} — the header changes shape with the window\n`);
  process.exit(1);
}
console.log(`\nwidth-check: ${ROUTES.length} routes hold their shape across ${WIDTHS.join(', ')}px; ${POP_ROUTES.length} pop-ups stay inside the window at ${POP_W}px`);
