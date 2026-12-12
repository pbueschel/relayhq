/**
 * Real-browser render gate.  Run: bun test/render-check.js
 *
 * Builds are not enough: a build succeeds while a view throws on mount and the
 * user sees a blank page. This serves `dist/` over http, loads every route in
 * headless Chrome, waits for the app to signal it mounted, and asserts that
 * real content rendered and no junk leaked into the DOM.
 *
 * RUN THIS SUITE ALONE. A second headless Chrome started against the same
 * profile while this is working will hang the run mid-suite.
 *
 * Requires `bun run build` first. There is no `timeout` binary on macOS, so
 * every wait here is done with an explicit AbortSignal.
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

/* ------------------------------------------------------------------ *
 * Locate Chrome
 * ------------------------------------------------------------------ */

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
  console.error('Looked in:\n  ' + CANDIDATES.join('\n  '));
  process.exit(1);
}

/* ------------------------------------------------------------------ *
 * Serve dist
 * ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

const server = Bun.serve({
  port: 0,
  fetch(req) {
    let path = new URL(req.url).pathname;
    if (path.startsWith(BASE)) path = path.slice(BASE.length - 1);
    if (path === '/' || path === '') path = '/index.html';
    const file = join(DIST, path);
    try {
      if (file.startsWith(DIST) && existsSync(file)) {
        return new Response(readFileSync(file), {
          headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' },
        });
      }
      // Anything Chrome asks for that we do not ship (favicon.ico, devtools
      // probes) is a 404 rather than a thrown error — otherwise the server
      // prints a stack trace that looks like a test failure.
      if (/\.(ico|png|map|json|txt)$/.test(path)) return new Response('', { status: 404 });
      // SPA fallback — hash routing means every route resolves to index.html.
      return new Response(readFileSync(join(DIST, 'index.html')), {
        headers: { 'content-type': 'text/html' },
      });
    } catch {
      return new Response('', { status: 404 });
    }
  },
});

/* `?mc=1` switches the multi-company layer ON for this gate. The evaluation build hides that
 * layer (src/lib/tenancy.js); these routes and expectations were authored with it on, and the
 * layer must keep working while it is hidden. The single-company build is what nav-replay proves. */
const origin = `http://localhost:${server.port}${BASE}?mc=1`;

/* ------------------------------------------------------------------ *
 * Drive Chrome
 * ------------------------------------------------------------------ */

function dumpDom(url, ms = 20000) {
  return new Promise((resolve) => {
    const args = [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
      // Chrome otherwise reaches out to Google for component updates and
      // optimisation hints. On a loaded machine those stall the run and print
      // SSL noise to stderr that looks like a page failure but is not.
      '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-background-networking', '--disable-component-update',
      '--disable-sync', '--metrics-recording-only', '--mute-audio',
      `--virtual-time-budget=${ms}`, '--dump-dom', url,
    ];
    const child = spawn(CHROME, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    const killer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } }, ms + 15000);
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('close', () => { clearTimeout(killer); resolve({ out, err }); });
    child.on('error', (e) => { clearTimeout(killer); resolve({ out: '', err: String(e) }); });
  });
}

/**
 * Load a route, retrying transient failures.
 *
 * `--virtual-time-budget` is a budget of *virtual* time, but Chrome still needs
 * real CPU to reach it. On a loaded machine a route can miss the budget and
 * report as unmounted when nothing is wrong. A flaky gate is worse than no gate
 * — people learn to re-run it — so a route only fails after it fails twice.
 */
async function checkRoute(route, expect) {
  let last = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const { out, err } = await dumpDom(origin + route, attempt === 1 ? 20000 : 35000);

    if (!out) { last = `chrome produced no DOM  ${firstError(err)}`; continue; }

    const dom = out.replace(/<script\b[\s\S]*?<\/script>/g, '');

    if (!dom.includes('data-relayhq-ready')) { last = 'app never signalled ready (a view probably threw on mount)'; continue; }
    if (!dom.includes(expect)) {
      // A missing expectation is deterministic — retrying will not change it.
      return { ok: false, why: `expected to find: ${expect}` };
    }
    const junk = [...new Set(dom.match(JUNK) || [])];
    if (junk.length) return { ok: false, why: `rendered junk: ${junk.join(' ')}` };

    return { ok: true, attempts: attempt };
  }
  return { ok: false, why: `${last} (after 3 attempts)` };
}

function firstError(err) {
  const line = (err || '').split('\n').find(l => /ERROR|FATAL/.test(l)) || '';
  return line.slice(0, 120);
}

/**
 * Routes and a string that MUST appear once the route renders. The expectation
 * is deliberately content-bearing — asserting on a wrapper div would pass on a
 * blank screen.
 */
const ROUTES = [
  // The audience word rotates, so assert on the half that never changes.
  ['#/',            'Service Management'],
  ['#/workspace',   'My Workspace'],
  ['#/projects',    'Projects'],
  /* EFFORT ROLLS UP, and the roll-up is an address. `?view=company` adds the
     same projects up per company; "Our own work" is the operator's own row and
     is produced by the roll-up alone, never by the list behind it. */
  ['#/projects?view=company', 'Our own work'],
  /* A WORK ITEM IS A POP-UP CARD, so its deep link has to open the CARD and
     not the board behind it. "The work beneath" heads the block that merges
     subtasks and checks and exists nowhere else in the module. */
  ['#/projects/prj-mobile-release/list/tsk-mob-01', 'The work beneath'],
  ['#/workspace/approvals', 'Approvals'],
  ['#/approvals',   'Approvals'],          // the old address forwards into My Workspace
  ['#/changes',     'Changes'],
  /* THE CHANGE RECORD IS A POP-UP CARD. It was the last three-panel record page
     in the app — a full-page takeover whose body was `@3xl:grid-cols-3`. The
     deep link must now open the CARD over the register, so this asserts on
     "What is changing", which heads the card's first substance block and is
     produced nowhere else in the module. */
  ['#/changes/list/chg-1046', 'What is changing'],
  ['#/problems',    'Problems'],
  ['#/catalog',     'Sub-category'],
  ['#/library/knowledge', '31 atoms'],
  ['#/library/knowledge?card=knowledge:kb-reset-password', 'Add to a course'],   // was 'one atom, never a copy' (removed in D41); only the knowledge card offers this
  ['#/knowledge',   'Library'],            // the old address forwards into Library
  ['#/library/courses', 'New course'],
  ['#/library/curricula', 'New curriculum'],
  ['#/library/learners', 'certificates issued'],
  ['#/library/courses?card=course:crs-support-foundations', 'Checks and certification'],
  ['#/library/curricula?card=curriculum:cur-support-agent', 'Team readiness'],
  ['#/library/learners?card=learner:usr-sam', 'Reading record'],
  ['#/learning',    'Library'],            // the old address forwards into Library
  ['#/library/forms', 'request forms · '],   // the count moves with the seed; the phrase does not
  ['#/library/forms?card=form:sf-report-signin', 'As a requester sees it'],
  ['#/library/forms?card=portalform:form-employee-help', 'What a visitor meets'],
  ['#/catalog/services', 'New laptop'],
  ['#/rules',       'Business Rules'],
  /* Users (2026-11-28): people are records. Each menu, and a person's card with the section
   * Phil asked for by name — where this information came from. */
  ['#/users',          '14 synced'],
  ['#/users/external', '6 contacts at 4 organizations'],
  ['#/users/sync',     'Waiting at the identity provider'],
  ['#/users?card=person:usr-emma', 'Identity source'],
  /* Configuration (W17.12): a module's cards described section by section, the custom
   * fields placed on them, the Assets setting W17.11 reads, and a field as its card. */
  ['#/configuration',        'What people can edit'],
  ['#/configuration/assets', 'Keep the record of an ended agreement'],
  ['#/configuration/assets?card=field:fld-business-criticality', 'Where it shows'],
  ['#/automations', 'Automations'],
  ['#/assets',      'Assets'],
  /* The estate now holds more than one company's kit, and the unit record is a
   * pop-up card like every other record. Asserting on the sharing sentence
   * checks both at once: it exists only inside the card, and only on a unit
   * that belongs to a client. */
  ['#/assets/hardware/ast-hc-sv-0301', 'can read these units'],
  ['#/companies',   'Companies'],
  ['#/proposals',   'Proposals'],
  /* The record is a pop-up card, so the deep link has to open the CARD and not
   * just the list behind it. Asserting on a string that only the card carries
   * is what makes that check real. */
  /* The grant points from the CHILD to the OPERATOR: it is what Halcyon lets
   * Northwind see, not what Halcyon can see. The stub's heading said it
   * backwards, and on a screen about permissions that is the worst possible
   * error, so the card's heading — and this assertion with it — names both
   * companies and the direction between them. */
  ['#/companies/org-halcyon', 'can see of Halcyon Clinical'],
  ['#/proposals/pro-1001',    'What was offered'],
  /* THE SHELF. A client's own service rows are written on first mount rather
   * than seeded, so this is the one route where a render check is also a
   * behaviour check: the sentence it asserts on can only be produced by rows
   * that exist, resolve against Northwind's catalog, and price themselves. */
  ['#/proposals/sellable/org-halcyon', 'items are offered to Halcyon Clinical'],
  /* PUSH-DOWN AND INHERITANCE. Three routes, and each asserts on a string only
   * the surface being checked can produce.
   *
   * `#/catalog/release` is the publish act: the string names the two companies
   * that have actually granted Catalog & config, which is derived from the
   * grants and cannot be produced by the tree behind it.
   *
   * `#/catalog/org-halcyon` is a CLIENT company's tree, resolved out of
   * Northwind's nodes plus four stored rows. The tree footer prints the five
   * tags, and they partition — so the string is both a render check and a check
   * that resolution ran.
   *
   * `#/catalog/org-halcyon/cat-i-import-catalog` must open the pop-up CARD and
   * not just the list behind it. "cannot fork" exists only inside the card, in
   * the block that names what a push never copies. */
  ['#/catalog/release', 'companies have shared Catalog'],
  ['#/catalog/org-halcyon', 'inherited'],
  ['#/catalog/org-halcyon/cat-i-import-catalog', 'What cannot fork'],
  /* THE RECORD IS A POP-UP CARD, so a ticket deep link has to open the CARD.
   * Asserting on a string only the card carries is what makes that check real:
   * the "Conversation" heading exists only inside the ticket card. (It was
   * "Opened the ticket", a pill D11 removed on design/after.) */
  ['#/workspace/ticket/tkt-4804', 'Conversation'],
  /* And the grant is enforced on the card, not decorated: Parkway shares its
   * tickets at Read, so the same card refuses the write and says who to ask. */
  ['#/workspace/ticket/tkt-4808', 'Time cannot be logged against this company'],
  /* A lens is an address. The Time roll-up is reachable by link, not only by
   * clicking a pill nobody can drive from a gate. */
  ['#/workspace/time', 'Project time'],
  ['#/portal',      'RelayHQ'],
  ['#/design',      'RelayHQ Design System'],
];

/* Junk that means a render went wrong. `NaN` and `[object Object]` are the
 * classic symptoms of a bad field reference; `${` means a template literal
 * reached the DOM unrendered. */
const JUNK = /undefined|NaN|\[object Object\]|\$\{/g;

let failed = 0;
console.log(`render-check: ${CHROME.split('/').pop()} → ${origin}\n`);

for (const [route, expect] of ROUTES) {
  const res = await checkRoute(route, expect);
  if (res.ok) {
    console.log(`ok    ${route}${res.attempts > 1 ? `  (attempt ${res.attempts})` : ''}`);
  } else {
    console.error(`FAIL  ${route}  → ${res.why}`);
    failed++;
  }
}

server.stop(true);

if (failed) {
  console.error(`\nrender-check: ${failed} of ${ROUTES.length} routes failed\n`);
  process.exit(1);
}
console.log(`\nrender-check: ${ROUTES.length} routes ok`);
