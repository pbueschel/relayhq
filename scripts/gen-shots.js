/**
 * Landing-page product shots.
 *
 *     bun run build && bun scripts/gen-shots.js      # capture every shot — RUN THIS ALONE, drives Chrome
 *     bun scripts/gen-shots.js --only desk,ticket    # capture some of them
 *     bun scripts/gen-shots.js --list                # print the table and check its ids against the seed — no Chrome
 *     bun scripts/gen-shots.js --verify              # check the pictures already in public/shots/ — no Chrome
 *     bun scripts/gen-shots.js --out <dir>           # write (or verify) somewhere other than public/shots/
 *
 * The landing page shows REAL screenshots of the app. They used to be hand-built
 * markup that looked like the app, and they drifted from it every time it moved;
 * a pitch page that lies about the product is worse than one with no pictures.
 * So the shots are generated: this drives headless Chrome over the built app
 * and writes public/shots/<id>-<theme>.png, both themes, because the page
 * follows the reader's and a light screenshot on a dark page reads as a bug.
 *
 * A SHOT IS AN ADDRESS, AND A CLAIM ABOUT WHAT IS ON SCREEN THERE. Phase 3 gave
 * every page and every card an address (`#/module/menu?card=kind:id`), so a shot
 * is just that address plus the words that prove the right thing drew. The
 * script checks the claim in the page BEFORE it takes the picture, and checks
 * the picture after:
 *
 *   - a card shot must have exactly one dialog on screen, inside the window,
 *     holding the expected words — and not the frame's "cannot be opened here
 *     yet" or "No such …" card;
 *   - a page shot must hold the expected words and have no dialog over it;
 *   - no screen may have failed to render (the error boundary's alert);
 *   - the picture must not be blank (it is decoded and its colours counted);
 *   - the dark picture must be darker than the light one, which is what catches
 *     a theme that never applied.
 *
 * Anything that fails is NAMED, nothing is written for it — the picture already
 * in public/shots/ is left as it was — and the script exits 1. A capture that
 * reports success it did not achieve is the one thing this must never do.
 *
 * RUN IT ALONE, like the Chrome gates: a second headless Chrome against the same
 * profile hangs the run. To queue behind another run, wrap it:
 *
 *     bun scripts/chrome-lock.js bun scripts/gen-shots.js
 *
 * (It does not take that lock itself, or the wrapped form would wait on itself.)
 * There is no `timeout` binary on macOS; this uses explicit kill timers.
 *
 * `test/smoke.js` checks that the shots named here and the shots
 * `src/views/Landing.jsx` shows are the same set.
 */

import {
  existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, renameSync, readdirSync,
} from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { inflateSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const BASE = '/relayhq/';
const W = 1280, H = 860;          // the window the app is drawn in
const OUT_W = 1100;               // the width that ships — Landing.jsx declares 1100 × 739
const THEMES = ['light', 'dark'];

/**
 * The shots. `text` is on screen only once the right thing has drawn; it is
 * compared without regard to case, because CSS may upper-case a label. An
 * address with `?card=kind:id` is a card shot, anything else a page shot.
 */
const SHOTS = [
  { id: 'ticket',      route: '#/workspace?card=ticket:tkt-4809',                                 text: 'Quarterly access review export', what: 'A ticket, as the card every record opens in' },
  { id: 'desk',        route: '#/workspace',                                                      text: 'Waiting on the customer',        what: 'My Workspace — one inbox' },
  { id: 'catalog',     route: '#/catalog/products/cat-i-crm-signin',                              text: 'Cannot sign in to Salesforce',   what: 'Products & Services — an item beside its tree' },
  /* An ARTICLE, on purpose: the guides' slides are fetched from a placeholder
   * image service, and a pitch picture must not depend on someone else's server. */
  { id: 'atom',        route: '#/catalog/products/cat-i-crm-signin?card=knowledge:kb-sso-explained', text: 'Single sign-on at Northwind, explained', what: 'A knowledge atom opened over the catalog item that cites it' },
  { id: 'library',     route: '#/library/knowledge',                                              text: 'Curricula',                      what: 'Library, on its Knowledge menu' },
  { id: 'course',      route: '#/library/courses?card=course:crs-support-foundations',            text: 'Checks and certification',       what: 'A course card, lessons under their modules' },
  { id: 'portal',      route: '#/portal',                                                         text: 'Something is wrong, or I have a question', what: 'The portal home, each door showing its first tier' },
  { id: 'users',       route: '#/users/internal',                                                 text: 'Identity sync',                  what: 'Users — Internal, External, Identity sync' },
  { id: 'person',      route: '#/users/internal?card=person:usr-sam',                             text: 'Sam Whitfield',                  what: 'A person card' },
  { id: 'rules',       route: '#/rules/rules?card=rule:rule-vip-escalation',                      text: 'Why this exists',                what: 'A business rule card' },
  { id: 'automations', route: '#/automations/flow/auto-triage',                                   text: 'All workflows',                  what: 'An automation on its canvas' },
];

const cardOf = (route) => {
  const m = /[?&]card=([a-z]+):([^&]+)/.exec(route);
  return m ? { kind: m[1], id: decodeURIComponent(m[2]) } : null;
};

/* ------------------------------------------------------------------ *
 * Arguments
 * ------------------------------------------------------------------ */

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const onlyAt = argv.indexOf('--only');
const only = onlyAt === -1 ? null : String(argv[onlyAt + 1] || '').split(',').map(s => s.trim()).filter(Boolean);
if (only) {
  const unknown = only.filter(id => !SHOTS.some(s => s.id === id));
  if (!only.length || unknown.length) {
    console.error(`gen-shots: --only takes shot ids (${SHOTS.map(s => s.id).join(', ')})${unknown.length ? ` — unknown: ${unknown.join(', ')}` : ''}`);
    process.exit(2);
  }
}
const wanted = only ? SHOTS.filter(s => only.includes(s.id)) : SHOTS;
const outAt = argv.indexOf('--out');
if (outAt !== -1 && (!argv[outAt + 1] || argv[outAt + 1].startsWith('--'))) { console.error('gen-shots: --out takes a directory'); process.exit(2); }
const OUT = outAt === -1 ? join(ROOT, 'public', 'shots') : resolve(argv[outAt + 1]);
const OUT_NAME = outAt === -1 ? 'public/shots' : OUT;

/* ------------------------------------------------------------------ *
 * Pictures — enough of a PNG reader to look at one
 * ------------------------------------------------------------------ */

/** Decode an 8-bit, non-interlaced PNG to its pixels. Throws on anything else. */
function readPng(buf) {
  if (buf.length < 33 || buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('not a PNG');
  let off = 8, head = null, plte = null;
  const idat = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('latin1', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') head = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], type: data[9], interlace: data[12] };
    else if (type === 'PLTE') plte = Buffer.from(data);
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (!head) throw new Error('PNG has no header');
  if (head.interlace) throw new Error('PNG is interlaced');
  if (head.depth !== 8) throw new Error(`PNG is ${head.depth}-bit, not 8-bit`);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[head.type];
  if (!channels) throw new Error(`PNG colour type ${head.type}`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = head.width * channels;
  if (raw.length < (stride + 1) * head.height) throw new Error('PNG data is short');
  const px = Buffer.alloc(stride * head.height);
  for (let y = 0; y < head.height; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? px[dst + x - channels] : 0;
      const b = y > 0 ? px[dst - stride + x] : 0;
      const c = (x >= channels && y > 0) ? px[dst - stride + x - channels] : 0;
      let v = raw[src + x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
      } else if (f !== 0) throw new Error(`PNG filter ${f}`);
      px[dst + x] = v & 255;
    }
  }
  return { ...head, channels, px, plte };
}

/** How many colours a picture holds, how much of it is one colour, how bright it is. Sampled on a grid. */
function pictureStats(png) {
  const { width, height, channels, px, type, plte } = png;
  const stepX = Math.max(1, Math.floor(width / 220)), stepY = Math.max(1, Math.floor(height / 150));
  const seen = new Map();
  let n = 0, luma = 0;
  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const i = (y * width + x) * channels;
      let r, g, b;
      if (type === 2 || type === 6) { r = px[i]; g = px[i + 1]; b = px[i + 2]; }
      else if (type === 3 && plte) { const k = px[i] * 3; r = plte[k]; g = plte[k + 1]; b = plte[k + 2]; }
      else { r = g = b = px[i]; }
      const key = (r << 16) | (g << 8) | b;
      seen.set(key, (seen.get(key) || 0) + 1);
      n++;
      luma += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
  }
  let top = 0;
  for (const v of seen.values()) if (v > top) top = v;
  return { width, height, colours: seen.size, dominant: top / n, luma: luma / n };
}

/* A real screen samples to thousands of colours with no one colour past ~60% of
 * it (measured on the six shots of 2026-11-27: 2,340–6,936 colours, 12–56%).
 * A blank frame is one colour. The floor sits far from both. */
const MIN_COLOURS = 64;
const MAX_DOMINANT = 0.97;
/* Light shots measured 236–247 mean luma, dark 27–40. A dark shot within 40 of
 * its light twin is the same picture taken twice. */
const MIN_THEME_GAP = 40;

/** Why a picture is not usable, or null when it is. */
function pictureFault(file, { resized = true } = {}) {
  let stats;
  try { stats = pictureStats(readPng(readFileSync(file))); } catch (e) { return { why: `the picture cannot be read (${e.message})` }; }
  if (stats.colours < MIN_COLOURS || stats.dominant > MAX_DOMINANT) {
    return { why: `the picture is blank — ${stats.colours} colour${stats.colours === 1 ? '' : 's'}, ${Math.round(stats.dominant * 100)}% of it one colour`, stats };
  }
  if (resized && stats.width !== OUT_W) return { why: `the picture is ${stats.width}px wide, not ${OUT_W} — was it resized? (\`sips\` does that, on macOS)`, stats };
  return { why: null, stats };
}

/* ------------------------------------------------------------------ *
 * --list: the table, and whether the records it names exist
 * ------------------------------------------------------------------ */

async function seedProblems() {
  const { buildSeed } = await import('../src/store/seed/index.js');
  const seed = buildSeed();
  const inTree = (nodes, id) => (nodes || []).some(n => n.id === id || inTree(n.children, id));
  const has = (list, id) => (list || []).some(r => r.id === id || r.key === id);
  const finders = {
    ticket: id => has(seed.tickets, id),
    knowledge: id => has(seed.knowledge, id),
    course: id => has(seed.courses, id),
    rule: id => has(seed.rules, id),
    person: id => has(seed.directory, id) || has(seed.agents, id) || has(seed.contacts, id),
  };
  const problems = [];
  for (const s of SHOTS) {
    const card = cardOf(s.route);
    if (card) {
      if (!finders[card.kind]) problems.push(`${s.id}: no check written for a "${card.kind}" card`);
      else if (!finders[card.kind](card.id)) problems.push(`${s.id}: the seed has no ${card.kind} "${card.id}"`);
    }
    const node = /^#\/catalog\/products\/([^?/]+)/.exec(s.route);
    if (node && !inTree(seed.catalog, node[1])) problems.push(`${s.id}: the catalog has no node "${node[1]}"`);
    const flow = /^#\/automations\/flow\/([^?/]+)/.exec(s.route);
    if (flow && !has(seed.automations, flow[1])) problems.push(`${s.id}: the seed has no automation "${flow[1]}"`);
  }
  return problems;
}

if (flag('--list')) {
  for (const s of SHOTS) console.log(`${s.id.padEnd(12)} ${(cardOf(s.route) ? 'card' : 'page')}  ${s.route.padEnd(74)} “${s.text}”`);
  const problems = await seedProblems();
  if (problems.length) {
    console.error(`\ngen-shots --list: ${problems.length} address${problems.length === 1 ? '' : 'es'} name a record the seed does not have:\n`);
    for (const p of problems) console.error('  FAIL  ' + p);
    process.exit(1);
  }
  console.log(`\ngen-shots --list: ${SHOTS.length} shots × ${THEMES.length} themes; every record they name is in the seed.`);
  process.exit(0);
}

/* ------------------------------------------------------------------ *
 * --verify: the pictures that are already there
 * ------------------------------------------------------------------ */

function themeFault(lumaByTheme) {
  if (lumaByTheme.light == null || lumaByTheme.dark == null) return null;
  return lumaByTheme.dark + MIN_THEME_GAP > lumaByTheme.light
    ? `the dark picture is not darker than the light one (mean luma ${lumaByTheme.dark.toFixed(0)} against ${lumaByTheme.light.toFixed(0)}) — the theme did not apply`
    : null;
}

if (flag('--verify')) {
  const failures = [];
  for (const s of wanted) {
    const luma = {};
    for (const theme of THEMES) {
      const file = join(OUT, `${s.id}-${theme}.png`);
      if (!existsSync(file)) { failures.push(`${s.id} ${theme}: ${OUT_NAME}/${s.id}-${theme}.png is missing`); continue; }
      const { why, stats } = pictureFault(file);
      if (why) failures.push(`${s.id} ${theme}: ${why}`);
      else { luma[theme] = stats.luma; console.log(`ok    ${s.id}-${theme}.png  ${stats.width}×${stats.height}  ${stats.colours} colours`); }
    }
    const t = themeFault(luma);
    if (t) failures.push(`${s.id}: ${t}`);
  }
  if (failures.length) {
    console.error(`\ngen-shots --verify: ${failures.length} FAILED\n`);
    for (const f of failures) console.error('  FAIL  ' + f);
    process.exit(1);
  }
  console.log(`\ngen-shots --verify: ${wanted.length * THEMES.length} pictures present, readable, not blank, and darker in dark.`);
  process.exit(0);
}

/* ------------------------------------------------------------------ *
 * Capture
 * ------------------------------------------------------------------ */

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('gen-shots: dist/ not found — run `bun run build` first.');
  process.exit(2);
}
mkdirSync(OUT, { recursive: true });

const CHROME = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean).find(p => { try { return existsSync(p); } catch { return false; } });
if (!CHROME) { console.error('gen-shots: no Chrome found. Set CHROME_PATH.'); process.exit(2); }

/* The theme is read from localStorage on boot, so it is seeded before the app's
 * own module runs rather than toggled afterwards — a toggle would be captured
 * mid-transition. Storage is cleared before every shot, so each one starts from
 * the seed; this script is what puts the theme back. */
const themeSeed = (theme) => `<script>try { localStorage.setItem('relayhq.theme.v1', '${theme}'); } catch (e) {}</script>`;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png',
  '.woff2': 'font/woff2',
};

let THEME = 'light';
const server = Bun.serve({
  port: 0,
  fetch(req) {
    let path = new URL(req.url).pathname;
    if (path.startsWith(BASE)) path = path.slice(BASE.length - 1);
    if (path === '/' || path === '') path = '/index.html';
    const file = join(DIST, path);
    try {
      if (path === '/index.html') {
        const raw = readFileSync(join(DIST, 'index.html'), 'utf8');
        if (!raw.includes('<script type="module"')) return new Response('gen-shots: index.html has no module script to seed the theme before', { status: 500 });
        return new Response(raw.replace('<script type="module"', themeSeed(THEME) + '<script type="module"'),
          { headers: { 'content-type': 'text/html' } });
      }
      if (file.startsWith(DIST) && existsSync(file)) {
        return new Response(readFileSync(file),
          { headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' } });
      }
      return new Response('', { status: 404 });
    } catch { return new Response('', { status: 404 }); }
  },
});
const ORIGIN = `http://localhost:${server.port}`;

/* Chrome over the DevTools protocol, the way test/card-check.js and
 * scripts/nav-replay.js drive it: the page has to be asked what is on it
 * before the picture is taken, which `--screenshot` cannot do. */
const profile = mkdtempSync(join(tmpdir(), 'relayhq-gen-shots-'));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  `--window-size=${W},${H}`, '--hide-scrollbars', '--disable-background-networking', '--disable-component-update',
  '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

let finished = false;
function shutdown(code) {
  if (finished) return;
  finished = true;
  try { chrome.kill('SIGKILL'); } catch { /* gone */ }
  server.stop(true);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  for (const f of existsSync(OUT) ? readdirSync(OUT) : []) {
    if (f.startsWith('.gen-shots-')) { try { rmSync(join(OUT, f), { force: true }); } catch { /* ignore */ } }
  }
  process.exit(code);
}
const killTimer = setTimeout(() => {
  console.error('gen-shots: timed out after 6 minutes — infrastructure, not a finding. Nothing further was written.');
  shutdown(2);
}, 360_000);

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
for (let i = 0; i < 75 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = list.find(x => x.type === 'page');
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch { /* not up yet */ }
  if (!ws) await sleep(200);
}
if (!ws) { console.error('gen-shots: could not reach headless Chrome — infrastructure, not a finding.'); shutdown(2); }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}) => new Promise(res => {
  const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
/** Poll the page until `expr` is truthy or the wait runs out. A throw is "not yet". */
async function waitFor(expr, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(`!!(${expr})`)) return true; } catch { /* the page has no body yet */ }
    await sleep(100);
  }
  return false;
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

/** What is on the page, as far as a shot cares. */
const LOOK = `(() => {
  const norm = s => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
  const dialogs = [...document.querySelectorAll('[role=dialog]')];
  const top = dialogs[dialogs.length - 1] || null;
  const r = top ? top.getBoundingClientRect() : null;
  const alert = document.querySelector('[role=alert]');
  /* Only images a reader of the picture would see: a lazy one below the fold never loads, and does not matter. */
  const inView = i => { const b = i.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.right > 0 && b.top < innerHeight && b.left < innerWidth; };
  const images = [...document.images].filter(inView);
  const pending = images.filter(i => !i.complete).length;
  return {
    ready: document.documentElement.getAttribute('data-relayhq-ready') === '1',
    theme: (() => { try { return localStorage.getItem('relayhq.theme.v1'); } catch (e) { return null; } })(),
    hash: location.hash,
    body: norm(document.body && document.body.innerText),
    dialogs: dialogs.length,
    dialog: top ? norm(top.innerText) : '',
    rect: r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null,
    alert: alert ? norm(alert.innerText).slice(0, 160) : null,
    brokenImages: images.filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src')),
    pendingImages: pending,
    loading: pending > 0 || !!(document.fonts && document.fonts.status !== 'loaded'),
  };
})()`;

/* What the card frame says when it has no card to show (src/cards/CardHost.jsx). */
const NO_CARD = /cannot be opened here yet|could not be shown|^no such /;

/** Why this page is not the shot, or null when it is. */
function pageFault(shot, seen, theme) {
  const want = shot.text.toLowerCase();
  const card = cardOf(shot.route);
  if (!seen.ready) return 'the app never signalled that it had drawn';
  if (seen.theme !== theme) return `the theme is "${seen.theme}", not "${theme}"`;
  if (seen.alert) return `a screen failed to render: “${seen.alert}”`;
  if (seen.brokenImages.length) return `a broken image on the page: ${seen.brokenImages[0]}`;
  if (seen.pendingImages) return `${seen.pendingImages} image${seen.pendingImages === 1 ? ' was' : 's were'} still loading when the picture was due`;
  if (card) {
    if (seen.dialogs === 0) return `no card opened at ${seen.hash}`;
    if (seen.dialogs > 1) return `${seen.dialogs} dialogs are open, not one card`;
    if (NO_CARD.test(seen.dialog)) return `the frame has no ${card.kind} card to show: “${seen.dialog.slice(0, 90)}”`;
    if (!seen.dialog.includes(want)) return `the card does not say “${shot.text}”`;
    const r = seen.rect;
    if (!r || r.width < 320 || r.height < 200) return 'the card has no size on screen';
    if (r.left < 0 || r.top < 0 || r.right > W + 1 || r.bottom > H + 1) return `the card does not fit the ${W}×${H} window`;
  } else {
    if (seen.dialogs) return `a dialog is open over what should be a page: “${seen.dialog.slice(0, 60)}”`;
    if (!seen.body.includes(want)) return `the page does not say “${shot.text}” (it is showing ${seen.hash})`;
  }
  return null;
}

/** Downscale to the width that ships. */
function resize(file, width) {
  return new Promise((resolve) => {
    const p = spawn('sips', ['--resampleWidth', String(width), file], { stdio: 'ignore' });
    p.on('close', (code) => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

/** One shot in one theme. Returns { ok, why, luma, kb }. Writes the picture only when everything held. */
async function take(shot, theme) {
  THEME = theme;
  await send('Page.navigate', { url: 'about:blank' });
  await send('Storage.clearDataForOrigin', { origin: ORIGIN, storageTypes: 'all' });
  await send('Page.navigate', { url: `${ORIGIN}${BASE}${shot.route}` });

  if (!await waitFor(`document.documentElement.getAttribute('data-relayhq-ready') === '1' && document.body && document.body.innerText.length > 200`, 15000)) {
    return { ok: false, why: `${shot.route} never rendered` };
  }
  /* Cards and views are lazy chunks: wait for the claim to come true, then for
   * images and fonts, then let any transition finish before looking again. */
  const deadline = Date.now() + 10000;
  let seen = await evaluate(LOOK);
  while (Date.now() < deadline && (pageFault(shot, seen, theme) || seen.loading)) {
    await sleep(150);
    seen = await evaluate(LOOK);
  }
  await sleep(700);
  seen = await evaluate(LOOK);
  const fault = pageFault(shot, seen, theme);
  if (fault) return { ok: false, why: fault };

  const shotData = await send('Page.captureScreenshot', { format: 'png' });
  const data = shotData.result?.data;
  if (!data) return { ok: false, why: 'Chrome returned no picture' };

  const tmp = join(OUT, `.gen-shots-${shot.id}-${theme}.png`);
  writeFileSync(tmp, Buffer.from(data, 'base64'));
  const resized = await resize(tmp, OUT_W);
  const { why, stats } = pictureFault(tmp, { resized: true });
  if (why) {
    try { rmSync(tmp, { force: true }); } catch { /* ignore */ }
    return { ok: false, why: resized ? why : `${why} (and \`sips\` did not run)` };
  }
  return { ok: true, tmp, luma: stats.luma, kb: Math.round(readFileSync(tmp).length / 1024), size: `${stats.width}×${stats.height}` };
}

console.log(`gen-shots: ${CHROME.split('/').pop()} → ${ORIGIN}${BASE}  (${wanted.length} shots × ${THEMES.length} themes)\n`);

const failures = [];
const written = [];
for (const shot of wanted) {
  const got = {};
  for (const theme of THEMES) {
    let r;
    try { r = await take(shot, theme); } catch (e) { r = { ok: false, why: 'threw: ' + e.message }; }
    got[theme] = r;
    if (!r.ok) failures.push(`${shot.id} ${theme}: ${r.why}`);
  }
  /* Both themes, or neither: a page showing a new light shot beside last week's
   * dark one is a mismatch nobody would notice until they switched theme. */
  const pair = THEMES.every(t => got[t].ok);
  const twin = pair ? themeFault({ light: got.light.luma, dark: got.dark.luma }) : null;
  if (twin) failures.push(`${shot.id}: ${twin}`);
  for (const theme of THEMES) {
    const r = got[theme];
    if (!r.ok) { console.error(`FAIL  ${shot.id}-${theme}  ${r.why}`); continue; }
    if (!pair || twin) {
      try { rmSync(r.tmp, { force: true }); } catch { /* ignore */ }
      console.error(`skip  ${shot.id}-${theme}  captured, not written — ${twin ? 'the themes came out alike' : 'its twin failed'}`);
      continue;
    }
    renameSync(r.tmp, join(OUT, `${shot.id}-${theme}.png`));
    written.push(`${shot.id}-${theme}.png`);
    console.log(`ok    ${shot.id}-${theme}.png  ${r.size}  ${r.kb} kB`);
  }
}

clearTimeout(killTimer);

if (failures.length) {
  console.error(`\ngen-shots: ${failures.length} FAILED — ${written.length} pictures written, and nothing was written for these:\n`);
  for (const f of failures) console.error('  FAIL  ' + f);
  console.error(`\nThe pictures already in ${OUT_NAME}/ for the failed shots are as they were. They may be stale.\n`);
  shutdown(1);
}

/* A full, clean run owns the folder: a picture no shot names any more is a
 * picture of a screen the pitch no longer shows. */
if (!only) {
  const keep = new Set(SHOTS.flatMap(s => THEMES.map(t => `${s.id}-${t}.png`)));
  for (const f of readdirSync(OUT)) {
    if (f.endsWith('.png') && !f.startsWith('.') && !keep.has(f)) {
      rmSync(join(OUT, f), { force: true });
      console.log(`gone  ${f}  — no shot names it any more`);
    }
  }
}

console.log(`\ngen-shots: ${written.length} pictures written to ${OUT_NAME}/. Look at them before they ship.`);
shutdown(0);
