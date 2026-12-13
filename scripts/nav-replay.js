/**
 * Navigation replayer.  bun scripts/nav-replay.js [--out results.json] [--shots dir] [--only substr] map.json...
 *
 * Built for the 2026-11-27 navigation audit (docs/design/2026-11-27-navigation-audit.md).
 * NOT a gate yet: wiring it into the gate command is work item W16.1, awaiting Phil.
 *
 * Replays every destination's click path from the audit maps in ONE headless
 * Chrome against the built app (dist/), using real mouse events at the
 * control's on-screen position, a fresh page load and cleared storage per
 * probe. Reports, per destination: did every step land, how many clicks it
 * took, whether a control had to be scrolled to, what was open at the end
 * (card / nested card / page), and whether the expected text was on screen.
 *
 * Run ALONE — never beside another headless Chrome.
 *
 * Holds the display and the system awake while it runs, and when it ends on macOS reads the power
 * log for its own window: a sleep or a display-off inside it makes the run VOID — exit 4 and a last
 * line saying which, pass or fail (scripts/awake.js, W17.20). Exit codes: 0 ok, 1 --strict miss,
 * 2 usage / infrastructure / lock wait, 3 timed out, 4 void.
 */
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { acquireLock, releaseLock } from './chrome-lock-core.js';
import { holdAwake, finishRun } from './awake.js';

const args = process.argv.slice(2);
const opt = { cpu: 1, strict: false, shots: null, out: null, only: null, dist: join(fileURLToPath(new URL('..', import.meta.url)), 'dist'), budget: 1500 };
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--shots') opt.shots = args[++i];
  else if (args[i] === '--out') opt.out = args[++i];
  else if (args[i] === '--only') opt.only = args[++i];
  else if (args[i] === '--cpu') opt.cpu = Number(args[++i]) || 1;   // slow the page's CPU N times — how a CI runner's timing is reproduced here
  else if (args[i] === '--dist') opt.dist = args[++i];
  else if (args[i] === '--budget') opt.budget = Number(args[++i]);
  else if (args[i] === '--strict') opt.strict = true;   // exit 1 when any path does not replay
  else files.push(args[i]);
}
if (!files.length) { console.error('usage: bun scripts/nav-replay.js [--out f] [--shots dir] [--only substr] map.json...'); process.exit(2); }

const DIST = opt.dist;
const BASE = '/relayhq/';
if (!existsSync(join(DIST, 'index.html'))) { console.error('dist/ not found — build first'); process.exit(2); }

function collect(file) {
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const out = [];
  const add = (d, module) => out.push({ ...d, module: d.module || module, source: basename(file) });
  if (Array.isArray(j)) { for (const d of j) add(d, d.module); return out; }
  for (const m of j.modules || []) for (const d of m.destinations || []) add(d, m.module);
  for (const d of j.destinations || []) add(d, j.cluster);
  return out;
}
let probes = files.flatMap(collect);
if (opt.only) probes = probes.filter(p => (p.id || '').includes(opt.only));

const CHROME = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean).find(p => existsSync(p));
if (!CHROME) { console.error('No Chrome found. Set CHROME_PATH.'); process.exit(2); }

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json',
};
const server = Bun.serve({
  port: 0,
  fetch(req) {
    let path = new URL(req.url).pathname;
    if (path.startsWith(BASE)) path = path.slice(BASE.length - 1);
    if (path === '/' || path === '') path = '/index.html';
    const file = join(DIST, path);
    if (file.startsWith(DIST) && existsSync(file)) {
      return new Response(readFileSync(file), { headers: { 'content-type': MIME[extname(file)] || 'application/octet-stream' } });
    }
    return new Response('', { status: 404 });
  },
});
const ORIGIN = `http://localhost:${server.port}`;

/* ONE headless Chrome at a time, whoever starts it — the lock and its rules live in
 * scripts/chrome-lock-core.js, shared with scripts/chrome-lock.js so the two cannot differ. */
let holdsLock = false;
async function acquireChrome(maxMs = 45 * 60 * 1000) {
  if (!await acquireLock({ maxMs })) { console.error('replay: another Chrome held the lock for 45 minutes — giving up (infrastructure, not a finding)'); process.exit(2); }
  holdsLock = true;
}
const awakeHeld = holdAwake();   // from before the lock wait to exit; caffeinate dies with us
await acquireChrome();
const windowStart = Date.now();
if (awakeHeld) console.error(`replay: holding the display and the system awake (caffeinate -d -i -w ${process.pid})`);

const profile = mkdtempSync(join(tmpdir(), 'relayhq-nav-replay-'));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--window-size=1440,900', '--disable-background-networking', '--disable-component-update',
  '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

let finished = false;
function shutdown(code) {
  if (finished) return; finished = true;
  try { chrome.kill('SIGKILL'); } catch {}
  server.stop(true);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  if (holdsLock) releaseLock();
  process.exit(finishRun('replay', windowStart, code));
}
const killTimer = setTimeout(() => { console.error(`replay: timed out after ${opt.budget}s`); flush(); shutdown(3); }, opt.budget * 1000);

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
for (let i = 0; i < 75 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = list.find(x => x.type === 'page');
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {}
  if (!ws) await sleep(200);
}
if (!ws) { console.error('replay: could not reach headless Chrome (infrastructure failure, not a finding)'); shutdown(2); }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
let pageErrors = [];   // uncaught exceptions and console errors raised during the current probe
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    pageErrors.push('uncaught: ' + String(d.exception?.description || d.text).split('\n')[0].slice(0, 220));
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    pageErrors.push('console.error: ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n')[0].slice(0, 220));
  } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
    pageErrors.push('log: ' + String(m.params.entry.text).slice(0, 200));
  }
};
const send = (method, params = {}) => new Promise(res => {
  const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
async function waitFor(expr, ms = 4000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(`!!(${expr})`)) return true; } catch {}
    await sleep(100);
  }
  return false;
}

/* Page-side helpers. Text matching is case- and whitespace-insensitive because
 * `innerText` reports CSS-uppercased labels in upper case. */
const HELPERS = `(() => {
  if (window.__nav) return true;
  const norm = s => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
  const vis = e => {
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const dialogs = () => [...document.querySelectorAll('[role=dialog]')].filter(vis);
  const ROLES = ['button','tab','menuitem','option','link','checkbox','switch','radio','treeitem','row'];
  const clickable = e => {
    let c = e;
    while (c && c !== document.documentElement) {
      const role = c.getAttribute && c.getAttribute('role');
      if (['BUTTON','A','SUMMARY','LABEL','INPUT','SELECT','TEXTAREA'].includes(c.tagName) || ROLES.includes(role)
        || ['pointer', 'grab', 'move'].includes(getComputedStyle(c).cursor)) return c;
      c = c.parentElement;
    }
    return null;
  };
  const scopes = (forced) => {
    if (forced === 'nav') return [document.querySelector('nav[aria-label="Main"]')].filter(Boolean);
    const ds = dialogs();
    const out = [];
    if (ds.length) out.push(ds[ds.length - 1]);
    const main = document.querySelector('main');
    if (main) out.push(main);
    out.push(document.body);
    return out;
  };
  const byText = (label, root) => {
    const want = norm(label);
    const first = want.split(' ')[0];
    return [...root.querySelectorAll('*')]
      .filter(e => norm(e.textContent).includes(first))
      .filter(e => vis(e) && norm(e.innerText).startsWith(want))
      .sort((a, b) => a.innerText.length - b.innerText.length);
  };
  const byAria = (label, root) => {
    const want = norm(label);
    return [...root.querySelectorAll('[aria-label],[title],[placeholder]')]
      .filter(e => vis(e) && (norm(e.getAttribute('aria-label')).startsWith(want) || norm(e.getAttribute('title')).startsWith(want)
        || norm(e.getAttribute('placeholder')).startsWith(want)));
  };
  /* A native <select> opens an OS popup that is not in the DOM, so it cannot be
   * clicked through. Choose the option by value and fire the events React
   * listens for. Counted by the caller as two clicks: open, choose. */
  const choose = (optionText) => {
    const want = norm(optionText);
    for (const root of scopes()) {
      for (const sel of root.querySelectorAll('select')) {
        if (!vis(sel)) continue;
        const o = [...sel.options].find(x => norm(x.textContent).startsWith(want));
        if (!o || sel.value === o.value) continue;
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
        setter.call(sel, o.value);
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        return 'chosen';
      }
    }
    return 'no-select-with-that-option';
  };
  const locate = (step) => {
    let kind = 'text', label = step, forced = null;
    if (step.startsWith('aria:')) { kind = 'aria'; label = step.slice(5); }
    if (step.startsWith('nav:')) { forced = 'nav'; label = step.slice(4); }
    let sawAny = false;
    for (const root of scopes(forced)) {
      const els = kind === 'aria' ? byAria(label, root) : byText(label, root);
      if (els.length) sawAny = true;
      for (const e of els) {
        const c = clickable(e);
        if (!c) continue;
        const target = kind === 'aria' ? c : e;
        /* Where a press would land, and whether it would land ON the control. Inside the
         * viewport is not enough: a card's body clips above its footer, and the card ends
         * above the viewport's edge, so a control below the card's fold is "in view" while a
         * press there hits the footer — or the overlay, which CLOSES the card and used to be
         * scored a pass. So: test the hit, scroll the control to the middle once if it
         * misses, and only then call it occluded. */
        const aim = () => {
          const r = (target.getClientRects()[0]) || target.getBoundingClientRect();
          const x = r.left + r.width / 2, y = r.top + r.height / 2;
          const top = (x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight) ? document.elementFromPoint(x, y) : null;
          return { x, y, top, hit: !!top && (top === target || target.contains(top) || c.contains(top)) };
        };
        let scrolled = false;
        let at = aim();
        if (!at.hit) { target.scrollIntoView({ block: 'center', inline: 'center' }); scrolled = true; at = aim(); }
        const { x, y, top, hit } = at;
        if (!hit) return { status: 'occluded', by: top ? (top.tagName + '.' + String(top.className).slice(0, 60)) : 'nothing', x, y };
        return { status: 'ok', x, y, scrolled, text: norm(c.innerText).slice(0, 70), tag: c.tagName, inDialog: !!c.closest('[role=dialog]') };
      }
    }
    return { status: sawAny ? 'not-clickable' : 'not-found' };
  };
  locate.peek = (step) => {
    let kind = 'text', label = step, forced = null;
    if (step.startsWith('aria:')) { kind = 'aria'; label = step.slice(5); }
    if (step.startsWith('nav:')) { forced = 'nav'; label = step.slice(4); }
    for (const root of scopes(forced)) {
      const els = kind === 'aria' ? byAria(label, root) : byText(label, root);
      if (els.some(clickable)) return true;
    }
    return false;
  };
  const labels = () => {
    const seen = new Set(); const out = [];
    const ds = dialogs(); const root = ds.length ? ds[ds.length - 1] : document.body;
    for (const e of root.querySelectorAll('button,a,[role=button],[role=tab],[role=menuitem],[role=option],[role=row]')) {
      if (!vis(e)) continue;
      const tx = norm(e.innerText).slice(0, 48) || ('aria:' + norm(e.getAttribute('aria-label') || e.getAttribute('title')));
      if (!tx || tx === 'aria:' || seen.has(tx)) continue;
      seen.add(tx); out.push(tx);
      if (out.length >= 70) break;
    }
    return out;
  };
  const state = (expect) => {
    const ds = dialogs();
    const top = ds[ds.length - 1];
    const want = norm(expect);
    const body = norm(document.body.innerText);
    let inView = null;
    if (want && body.includes(want)) {
      const root = top || document.body;
      const first = want.split(' ')[0];
      const el = [...root.querySelectorAll('*')].filter(e => norm(e.textContent).includes(first))
        .filter(e => vis(e) && norm(e.innerText).includes(want)).sort((a, b) => a.innerText.length - b.innerText.length)[0];
      if (el) { const r = el.getBoundingClientRect(); inView = r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }
    }
    return {
      hash: location.hash,
      blank: document.body.innerText.trim().length < 40,
      dialogs: ds.length,
      dialogTitle: top ? norm(top.getAttribute('aria-label') || (top.querySelector('h2,h3') || {}).innerText || '').slice(0, 80) : null,
      expectOnPage: want ? body.includes(want) : null,
      expectInDialog: want && top ? norm(top.innerText).includes(want) : null,
      expectInView: inView,
      docScrollable: document.scrollingElement.scrollHeight > innerHeight + 4,
      dialogScrollable: top ? [...top.querySelectorAll('*')].some(e => e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY)) : null,
    };
  };
  const focusInput = () => {
    const a = document.activeElement;
    if (a && ['INPUT','TEXTAREA'].includes(a.tagName)) return 'had-focus';
    for (const root of scopes()) {
      const el = [...root.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea')].find(vis);
      if (el) { el.focus(); return 'focused'; }
    }
    return 'no-input';
  };
  window.__nav = { locate, peek: locate.peek, labels, state, focusInput, choose };
  return true;
})()`;

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
if (opt.cpu > 1) await send('Emulation.setCPUThrottlingRate', { rate: opt.cpu });

const MOD = { alt: 1, ctrl: 2, control: 2, meta: 4, cmd: 4, shift: 8 };
async function pressKey(spec) {
  const parts = spec.split('+');
  const key = parts.pop();
  const modifiers = parts.reduce((m, p) => m | (MOD[p.toLowerCase()] || 0), 0);
  const named = { Enter: 13, Escape: 27, Tab: 9, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, Backspace: 8 };
  const vk = named[key] ?? key.toUpperCase().charCodeAt(0);
  const code = named[key] ? key : `Key${key.toUpperCase()}`;
  const base = { modifiers, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
  /* Unmodified Escape, Enter and space are sent WITHOUT `nativeVirtualKeyCode`. With it, headless
   * Chrome 158.0.8127.108 on macOS held every later `Input.dispatchMouseEvent` mouseMoved for
   * about 5 s (5003–5012 ms instead of 2–5 ms), for the rest of the Chrome session: every click
   * after a path's first Escape cost five seconds, across probes and page loads (2026-12-05,
   * r3/escape). Even the correct macOS code (53 for Escape) stalled; so did keyDown without text
   * and `commands`. Without the field the page sees the same keydown (key, code, keyCode 27/13/32)
   * and no keypress, exactly as before, and later mouse moves take 1–18 ms. Tab, Meta+Enter and
   * Meta+k never stalled and keep their dispatch. No wait or timeout was changed. */
  if (!modifiers && (key === 'Escape' || key === 'Enter' || key === ' ')) {
    const { nativeVirtualKeyCode, ...k } = base;
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...k });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...k });
    return;
  }
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}
/* `holdMs` is how long the button stays down. A person holds for ~100ms, which is long enough for
 * anything the page does on mousedown to finish before the click lands. */
async function clickAt(x, y, holdMs = 0) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  if (holdMs) await sleep(holdMs);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

/** Nothing lazily loaded is still on its way (see `data-relayhq-loading` in src/App.jsx and src/cards/CardHost.jsx),
 * and the web fonts have arrived — a late font swap moves text between the hit test and the press. */
const SETTLED = `!document.querySelector('[data-relayhq-loading]') && (!document.fonts || document.fonts.status === 'loaded')`;

async function replay(p) {
  const res = { id: p.id, module: p.module, name: p.name, kind: p.kind, claimed: { clicks: p.clicks, lands_in: p.lands_in }, steps: [] };
  const start = p.start || `#/${p.module}`;
  await send('Page.navigate', { url: 'about:blank' });
  await send('Storage.clearDataForOrigin', { origin: ORIGIN, storageTypes: 'all' });
  await send('Page.navigate', { url: `${ORIGIN}${BASE}${start}` });
  if (!await waitFor(`document.body && document.body.innerText.length > 200`, 10000)) {
    return { ...res, verdict: 'start-never-rendered', start };
  }
  /* THE SHELL IS NOT THE PAGE. 200 characters is the sidebar and the top bar; the view and any
   * card in the address are loaded lazily and arrive later. On GitHub's slower runner a path whose
   * first step was the signed-in user's name pressed the name in the TOP BAR, because the card
   * that also held it had not drawn yet (2026-11-28: 1 of 1,068, green on this machine three
   * times out of three). The app marks what is still loading; wait for that to clear. */
  await waitFor(SETTLED, 10000);
  await sleep(250);
  await evaluate(HELPERS);
  res.startSection = start.replace(/^#\/?/, '').split(/[/?]/)[0] || 'home';
  let clicks = 0;
  for (const [i, step] of (p.path || []).entries()) {
    await evaluate(HELPERS);
    if (step.startsWith('type:')) {
      const f = await evaluate(`window.__nav.focusInput()`);
      await send('Input.insertText', { text: step.slice(5) });
      res.steps.push({ step, did: 'typed', focus: f });
      await sleep(350);
      continue;
    }
    if (step.startsWith('select:')) {
      const did = await evaluate(`window.__nav.choose(${JSON.stringify(step.slice(7))})`);
      if (did !== 'chosen') {
        res.steps.push({ step, did });
        res.verdict = 'path-broken'; res.brokenAt = i + 1; res.why = `step ${i + 1} "${step}": ${did}`;
        res.available = await evaluate(`window.__nav.labels()`);
        res.final = await evaluate(`window.__nav.state(${JSON.stringify(p.expect_text || '')})`);
        return res;
      }
      clicks += 2;
      res.steps.push({ step, did: 'chosen (counted as 2 clicks)' });
      await sleep(300);
      continue;
    }
    if (step.startsWith('key:')) {
      await pressKey(step.slice(4));
      res.steps.push({ step, did: 'key' });
      await sleep(350);
      continue;
    }
    await waitFor(`window.__nav && window.__nav.peek(${JSON.stringify(step)})`, 3500);
    const loc = await evaluate(`window.__nav.locate(${JSON.stringify(step)})`);
    if (loc.status !== 'ok') {
      res.steps.push({ step, did: loc.status, by: loc.by });
      res.verdict = 'path-broken';
      res.brokenAt = i + 1;
      res.why = `step ${i + 1} "${step}": ${loc.status}${loc.by ? ' by ' + loc.by : ''}`;
      res.available = await evaluate(`window.__nav.labels()`);
      res.final = await evaluate(`window.__nav.state(${JSON.stringify(p.expect_text || '')})`);
      return res;
    }
    await sleep(60);   // let a scrollIntoView settle before the press
    await clickAt(loc.x, loc.y, p.hold_ms || 0);
    clicks++;
    res.steps.push({ step, did: 'clicked', on: loc.text, scrolled: loc.scrolled, inDialog: loc.inDialog });
    await sleep(380);
  }
  await sleep(250);
  await waitFor(SETTLED, 5000);   // a card opened by the last press may still be loading its code
  await evaluate(HELPERS);
  if (p.expect_text) await waitFor(`window.__nav.state(${JSON.stringify(p.expect_text)}).expectOnPage`, 1500);
  const st = await evaluate(`window.__nav.state(${JSON.stringify(p.expect_text || '')})`);
  res.final = st;
  res.clicks = clicks;
  res.scrolledForAControl = res.steps.some(s => s.scrolled);
  const section = st.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'home';
  res.leftModule = section !== res.startSection;
  res.observed = st.dialogs >= 2 ? 'nested-card' : st.dialogs === 1 ? 'card' : res.leftModule ? 'other-module' : 'no-dialog';
  res.verdict = p.expect_text ? (st.expectOnPage ? 'reached' : 'clicked-through-but-expected-text-absent') : 'clicked-through';
  /* Optional assertions a map can make without an `eval`: where the path ended, and how many
   * dialogs are open. A link that should open a card over the page asserts both. */
  if (p.expect_hash && !st.hash.includes(p.expect_hash)) { res.verdict = 'wrong-address'; res.why = `ended on ${st.hash}, expected it to contain ${p.expect_hash}`; }
  if (p.expect_dialogs != null && st.dialogs !== p.expect_dialogs) { res.verdict = 'wrong-dialog-count'; res.why = `${st.dialogs} dialogs open, expected ${p.expect_dialogs}`; }
  /* `expect_card_text` must be INSIDE the dialog on top — `expect_text` is satisfied by the page
   * beneath, so on its own it cannot tell a card that opened from the frame saying it has no card
   * for that kind. Every path that presses a person's name asserts the person card this way.
   * Compared without regard to case: innerText follows CSS, and a section label is upper-cased. */
  if (p.expect_card_text) {
    const probe = `(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return !!d && (d.innerText || '').toLowerCase().includes(${JSON.stringify(String(p.expect_card_text).toLowerCase())}); })()`;
    await waitFor(probe, 1500);
    if (!(await evaluate(probe))) { res.verdict = 'card-text-absent'; res.why = `the card on top does not say "${p.expect_card_text}"`; }
  }
  /* `expect_popover_text` — the text must be inside the topmost `[data-relayhq-popover]` (the light
   * pop-up a person's name opens; it is role=group, never role=dialog, so `expect_card_text`
   * cannot see it). Case-insensitive like the others. Added round three, W17.4. */
  if (p.expect_popover_text && !['card-text-absent', 'wrong-address', 'wrong-dialog-count'].includes(res.verdict)) {
    const probe = `(() => { const d = [...document.querySelectorAll('[data-relayhq-popover]')].pop(); return !!d && (d.innerText || '').toLowerCase().includes(${JSON.stringify(String(p.expect_popover_text).toLowerCase())}); })()`;
    await waitFor(probe, 1500);
    if (!(await evaluate(probe))) { res.verdict = 'popover-text-absent'; res.why = `the pop-up on top does not say "${p.expect_popover_text}"`; }
  }
  /* `expect_absent` — { within: <css selector>, text } or an array of them. Something must NOT be
   * there: e.g. no edit control inside a posted comment. An absence check passes by accident when
   * the thing it looks inside is missing, so the scope must exist inside the top dialog or the path
   * fails 'absent-scope-missing'. Then it fails 'text-present' if any element matching `within`
   * has innerText containing `text`, or any descendant whose aria-label or title starts with it.
   * Lower-cased throughout. Added round three, W17.9. */
  if (p.expect_absent && !['card-text-absent', 'wrong-address', 'wrong-dialog-count'].includes(res.verdict)) {
    for (const ab of [].concat(p.expect_absent)) {
      const probe = `(() => {
        const d = [...document.querySelectorAll('[role=dialog]')].pop();
        if (!d) return { scope: 0 };
        const want = ${JSON.stringify(String(ab.text).toLowerCase())};
        const scopes = [...d.querySelectorAll(${JSON.stringify(ab.within)})];
        for (const s of scopes) {
          if ((s.innerText || '').toLowerCase().includes(want)) return { scope: scopes.length, hit: (s.innerText || '').replace(/\\s+/g, ' ').slice(0, 120) };
          const el = [...s.querySelectorAll('[aria-label],[title]')].find(e =>
            (e.getAttribute('aria-label') || '').toLowerCase().startsWith(want) || (e.getAttribute('title') || '').toLowerCase().startsWith(want));
          if (el) return { scope: scopes.length, hit: 'labelled "' + (el.getAttribute('aria-label') || el.getAttribute('title')) + '"' };
        }
        return { scope: scopes.length };
      })()`;
      const r = await evaluate(probe);
      if (!r || !r.scope) { res.verdict = 'absent-scope-missing'; res.why = `nothing matches ${ab.within} in the card on top`; break; }
      if (r.hit) { res.verdict = 'text-present'; res.why = `"${ab.text}" found in ${ab.within}: ${r.hit}`; break; }
    }
  }
  if (p.eval) { try { res.evalResult = await evaluate(p.eval); } catch (e) { res.evalResult = 'eval threw: ' + e.message; } }
  /* `expect_eval: true` — the `eval` above becomes an assertion: its result must be deeply true
   * (`true`, or a non-empty object or array whose every value is deeply true), or the path fails
   * 'eval-not-true'. Without it an eval is only printed. Added W21.2 for the problem card's two
   * named dropdowns. */
  if (p.expect_eval && ['reached', 'clicked-through'].includes(res.verdict)) {
    const deeplyTrue = (v) => v === true || (v !== null && typeof v === 'object'
      && Object.values(v).length > 0 && Object.values(v).every(deeplyTrue));
    if (!p.eval) { res.verdict = 'eval-not-true'; res.why = 'expect_eval is set but the path has no eval'; }
    else if (!deeplyTrue(res.evalResult)) { res.verdict = 'eval-not-true'; res.why = `eval returned ${JSON.stringify(res.evalResult)}`; }
  }
  if (opt.shots) {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    if (shot.result?.data) writeFileSync(join(opt.shots, `${(p.id || 'probe').replace(/[^a-z0-9._-]+/gi, '_')}.png`), Buffer.from(shot.result.data, 'base64'));
  }
  return res;
}

if (opt.shots) mkdirSync(opt.shots, { recursive: true });
const results = [];
function flush() {
  if (opt.out) writeFileSync(opt.out, JSON.stringify({ ranAt: new Date().toISOString(), files: files.map(f => basename(f)), results }, null, 1));
}

let skipped = 0;
for (const p of probes) {
  if (p.probe === false) { skipped++; results.push({ id: p.id, module: p.module, name: p.name, kind: p.kind, claimed: { clicks: p.clicks, lands_in: p.lands_in }, verdict: 'not-replayable', why: p.notes || '' }); continue; }
  let r;
  pageErrors = [];
  try {
    r = await Promise.race([replay(p), sleep(45000).then(() => ({ id: p.id, module: p.module, name: p.name, verdict: 'probe-timeout' }))]);
  } catch (e) { r = { id: p.id, module: p.module, name: p.name, verdict: 'threw', why: String(e.message || e).slice(0, 300) }; }
  if (pageErrors.length) r.errors = [...new Set(pageErrors)].slice(0, 4);
  if (r.final?.blank) { r.crashed = true; r.verdict = 'app-went-blank'; }
  results.push(r);
  const mark = r.verdict === 'reached' || r.verdict === 'clicked-through' ? 'ok  ' : 'FAIL';
  const depth = r.clicks != null ? `${r.clicks} click${r.clicks === 1 ? '' : 's'}` : '';
  const claim = r.claimed && r.claimed.clicks != null && r.clicks != null && r.claimed.clicks !== r.clicks ? ` (claimed ${r.claimed.clicks})` : '';
  console.log(`${mark} ${String(r.id).padEnd(46)} ${depth}${claim} ${r.observed || ''}${r.scrolledForAControl ? ' +scroll' : ''}${r.verdict !== 'reached' && r.verdict !== 'clicked-through' ? '  — ' + r.verdict + (r.why ? ': ' + r.why : '') : ''}`);
  if (mark === 'FAIL') {
    console.log('     ended → ' + JSON.stringify({ hash: r.final?.hash, dialogs: r.final?.dialogs }));
    console.log('     pressed → ' + JSON.stringify((r.steps || []).map(st => ({ step: st.step, did: st.did, on: st.on, inDialog: st.inDialog, scrolled: st.scrolled }))).slice(0, 600));
  }
  if (r.evalResult !== undefined) console.log('     eval → ' + JSON.stringify(r.evalResult));
  if (r.errors) console.log('     ERRORS → ' + JSON.stringify(r.errors));
  if (results.length % 10 === 0) flush();
}
clearTimeout(killTimer);
flush();
const ok = results.filter(r => r.verdict === 'reached' || r.verdict === 'clicked-through').length;
const bad = results.filter(r => !['reached', 'clicked-through', 'not-replayable'].includes(r.verdict)).length;
console.log(`\nreplay: ${results.length} destinations — ${ok} reached, ${bad} did not replay, ${skipped} not replayable by clicking`);
shutdown(bad && opt.strict ? 1 : 0);
