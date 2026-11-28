/**
 * Record-rule gate.  Run: bun test/card-check.js
 *
 * Drives headless Chrome down every click path in test/record-rule.js and
 * asserts the record opens as a pop-up card — a `[role=dialog]` — within
 * MAX_CLICKS, without the hash leaving the module (a page swapping out the list
 * is exactly what the rule forbids).
 *
 * Probes in KNOWN_VIOLATIONS are expected to fail and are reported as owed
 * work. One that starts passing FAILS the gate until it is removed from the
 * list, so the ratchet only tightens.
 *
 * RUN THIS ALONE, like render-check and width-check — a second headless Chrome
 * against the same profile hangs the run. Requires `bun run build` first.
 * There is no `timeout` binary on macOS; this uses explicit kill timers.
 */

import { existsSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { RECORD_MODULES, EXTRA_PROBES, KNOWN_VIOLATIONS, MAX_CLICKS } from './record-rule.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const BASE = '/relayhq/';

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist/ not found — run `bun run build` first.');
  process.exit(1);
}

const CHROME = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean).find(p => { try { return existsSync(p); } catch { return false; } });
if (!CHROME) { console.error('No Chrome found. Set CHROME_PATH.'); process.exit(1); }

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

/* ------------------------------------------------------------------ *
 * Chrome over the DevTools protocol — clicking needs a live page, which
 * --dump-dom cannot give us.
 * ------------------------------------------------------------------ */

const profile = mkdtempSync(join(tmpdir(), 'relayhq-card-check-'));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--window-size=1440,900', '--disable-background-networking', '--disable-component-update',
  '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

function shutdown(code) {
  try { chrome.kill('SIGKILL'); } catch {}
  server.stop(true);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(code);
}
const killTimer = setTimeout(() => { console.error('card-check: timed out after 180s'); shutdown(2); }, 180_000);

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
if (!ws) { console.error('card-check: could not reach headless Chrome'); shutdown(1); }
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

/** Poll the page until `expr` is truthy or the wait runs out. */
async function waitFor(expr, ms = 4000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* A poll that lands before the document has a <body> throws in the page
     * ("Cannot read properties of null"). That is "not yet", not a failure: on
     * GitHub's slower runner the very first probe hit it and the gate reported
     * `workspace: threw: Uncaught` for a card that opens (2026-11-28). */
    try { if (await evaluate(`!!(${expr})`)) return true; } catch {}
    await sleep(100);
  }
  return false;
}

/* Click the smallest visible element whose text STARTS with `label`, climbing
 * to the nearest clickable ancestor. Text starts are what a person scans for;
 * the smallest match avoids clicking a whole list that happens to begin with it. */
const CLICK = `(label) => {
  const scope = [...document.querySelectorAll('[role=dialog]')].pop() || document;
  const els = [...scope.querySelectorAll('body *, [role=dialog] *')]
    .filter(e => e.offsetParent !== null && (e.innerText || '').trim().startsWith(label))
    .sort((a, b) => a.innerText.length - b.innerText.length);
  for (const e of els) {
    let c = e;
    while (c && !(c.tagName === 'BUTTON' || c.tagName === 'A' || c.getAttribute('role') === 'button'
      || c.getAttribute('role') === 'tab' || getComputedStyle(c).cursor === 'pointer')) c = c.parentElement;
    if (c) { c.click(); return 'clicked'; }
  }
  return els.length ? 'not-clickable' : 'not-found';
}`;

await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

async function probe(name, { list, path }) {
  if (path.length > MAX_CLICKS) return { ok: false, why: `path is ${path.length} clicks; the rule allows ${MAX_CLICKS}` };
  // ?mc=1: the multi-company layer is hidden in the evaluation build but must keep working.
  await send('Page.navigate', { url: `http://localhost:${server.port}${BASE}?mc=1${list}` });
  // Text, not a landmark: the portal drops the admin chrome and has no <main>.
  if (!await waitFor(`document.body && document.body.innerText.length > 200`, 8000)) {
    return { ok: false, why: `${list} never rendered` };
  }
  const section = list.replace(/^#\/?/, '').split(/[/?]/)[0];
  for (const [i, label] of path.entries()) {
    const found = await waitFor(`[...document.querySelectorAll('body *')].some(e => e.offsetParent !== null && (e.innerText||'').trim().startsWith(${JSON.stringify(label)}))`);
    if (!found) return { ok: false, why: `click ${i + 1}: "${label}" is not on screen` };
    const res = await evaluate(`(${CLICK})(${JSON.stringify(label)})`);
    if (res !== 'clicked') return { ok: false, why: `click ${i + 1}: "${label}" is ${res}` };
    await sleep(150);
  }
  const opened = await waitFor(`document.querySelector('[role=dialog]')`, 2500);
  const hash = await evaluate('location.hash');
  const now = hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'home';
  if (now !== section) return { ok: false, why: `left the module: ${list} → ${hash}` };
  if (!opened) return { ok: false, why: `no card opened — ${hash} replaced the list instead` };
  return { ok: true };
}

const probes = { ...RECORD_MODULES, ...EXTRA_PROBES };
const failures = [];
const owed = [];
let pass = 0;
for (const [name, spec] of Object.entries(probes)) {
  let r;
  try { r = await probe(name, spec); } catch (e) { r = { ok: false, why: 'threw: ' + e.message }; }
  const known = KNOWN_VIOLATIONS[name];
  if (known && r.ok) failures.push(`${name}: now opens a card — remove it from KNOWN_VIOLATIONS (${known})`);
  else if (known) owed.push(`${name} (${known}): ${r.why}`);
  else if (r.ok) pass++;
  else failures.push(`${name}: ${r.why}`);
}
for (const k of Object.keys(KNOWN_VIOLATIONS)) {
  if (!probes[k]) failures.push(`KNOWN_VIOLATIONS names "${k}", which no probe exercises`);
}

clearTimeout(killTimer);
if (owed.length) {
  console.log(`\nOwed — known violations, each tied to a work item:`);
  for (const o of owed) console.log('  OWED  ' + o);
}
if (failures.length) {
  console.error(`\n${failures.length} FAILED:\n`);
  for (const f of failures) console.error('  FAIL  ' + f);
  console.error(`\ncard-check: ${pass} passed, ${failures.length} failed, ${owed.length} owed\n`);
  shutdown(1);
}
console.log(`card-check: ${pass} passed, ${owed.length} owed`);
shutdown(0);
