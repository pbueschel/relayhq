/**
 * Keep the machine awake for a Chrome gate, and say so when it was not (W17.20).
 *
 * Between 2026-12-07 and 12-09 the full replay was ruined three times by the laptop, not the
 * product: twice it slept on battery with the lid closed, and once the display was off for 14 of
 * a map's 16 minutes, headless Chrome stalled, and a healthy build reported 116 of 119. Each time
 * the tools printed ordinary failures. The rule — a Chrome gate only counts if the machine stayed
 * awake with the display on — lives here so the tools enforce it:
 *
 *  - holdAwake()  on macOS spawns `caffeinate -d -i -w <pid>`: display and idle-sleep assertions
 *    that die with this process. Elsewhere (GitHub's ubuntu runner) a silent no-op. Nothing stops a
 *    lid-close sleep on battery; that is what the check is for.
 *  - machineLetUsDown(startMs, endMs) reads `pmset -g log` ONCE and returns the sleeps and
 *    display-offs inside the run's window. Where it cannot read the log it returns
 *    { checked: false } and the caller says so on stderr — "could not check" is never a pass.
 *  - powerLogEvents(text, startMs, endMs) is the pure parser, tested on a recorded log in smoke.
 *
 * A run whose window holds a sleep or a display-off is VOID, pass or fail: it exits with
 * VOID_EXIT (4 — free in nav-replay, nav-check, chrome-lock and the tools it wraps, which use
 * 0, 1, 2, 3 and 130) and its last line says why.
 *
 * Used by scripts/nav-replay.js, test/nav-check.js and scripts/chrome-lock.js (through which
 * render-check, width-check, card-check and gen-shots run). Smoke checks they import it.
 */
import { spawn, spawnSync } from 'node:child_process';

export const VOID_EXIT = 4;

/** Hold display + idle-sleep assertions for as long as this process lives. Returns true when held. */
export function holdAwake() {
  if (process.platform !== 'darwin') return false;
  try {
    const c = spawn('caffeinate', ['-d', '-i', '-w', String(process.pid)], { stdio: 'ignore', detached: false });
    c.on('error', () => {});      // no caffeinate: never fail a run for it
    c.unref();
    return Boolean(c.pid);
  } catch { return false; }
}

// "2026-12-08 15:45:13 -0600 Notification        \tDisplay is turned off   ..."
const LINE = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-])(\d{2})(\d{2}) (.+?)\s*\t\s*(.*?)\s*$/;

function parseLine(line) {
  const m = LINE.exec(line);
  if (!m) return null;
  const at = Date.parse(`${m[1]}T${m[2]}${m[3]}${m[4]}:${m[5]}`);
  if (Number.isNaN(at)) return null;
  return { at, time: m[2], domain: m[6].trim(), msg: m[7] };
}

/**
 * The sleeps and display-offs inside [startMs, endMs] (the log has whole seconds, so the start is
 * taken down to its second). Pure: give it the text of `pmset -g log`.
 *   { checked: false, why }                              — empty or unreadable log
 *   { checked: true, events: [] }                        — clean window
 *   { checked: true, events: [{ kind: 'sleep', at, time, why, line }
 *                             | { kind: 'display-off', at, time, until, line }] }
 * A display that was already off when the run began counts from the start (`time: null`); one
 * still off at the end has `until: null`. Every line in the log's `Sleep` domain counts as a sleep
 * ("Entering Sleep state due to 'Clamshell Sleep'", "… 'Maintenance Sleep'", "Entering DarkWake …").
 */
export function powerLogEvents(text, startMs, endMs) {
  if (typeof text !== 'string' || !text.trim()) return { checked: false, why: 'the power log was empty' };
  const from = Math.floor(startMs / 1000) * 1000;
  const rows = [];
  for (const line of text.split('\n')) { const r = parseLine(line); if (r) rows.push({ ...r, line: line.trimEnd() }); }
  if (!rows.length) return { checked: false, why: 'no dated lines in the power log' };
  rows.sort((a, b) => a.at - b.at);       // stable: same-second lines keep their order

  const events = [];
  let off = null;                         // the open display-off interval, if any
  for (const r of rows) {
    const display = r.domain === 'Notification' && /^Display is turned (on|off)\b/.exec(r.msg)?.[1];
    if (r.at < from) {
      if (display) off = display === 'off' ? { kind: 'display-off', at: from, time: null, until: null, line: r.line } : null;
      continue;
    }
    if (r.at > endMs) break;
    if (r.domain === 'Sleep') {
      events.push({ kind: 'sleep', at: r.at, time: r.time, why: /due to '([^']+)'/.exec(r.msg)?.[1] || r.msg.slice(0, 60), line: r.line });
    } else if (display === 'off' && !off) {
      off = { kind: 'display-off', at: r.at, time: r.time, until: null, line: r.line };
    } else if (display === 'on' && off) {
      off.until = r.time; events.push(off); off = null;
    }
  }
  if (off) events.push(off);
  events.sort((a, b) => a.at - b.at);
  return { checked: true, events };
}

/** Read the power log once and check [startMs, endMs]. Never throws. */
export function machineLetUsDown(startMs, endMs = Date.now()) {
  if (process.platform !== 'darwin') return { checked: false, why: 'not macOS — there is no power log to read' };
  let run;
  try { run = spawnSync('pmset', ['-g', 'log'], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 }); }
  catch (e) { return { checked: false, why: `pmset could not run (${e.message})` }; }
  if (run.error) return { checked: false, why: `pmset could not run (${run.error.message})` };
  if (run.status !== 0) return { checked: false, why: `pmset -g log exited ${run.status}${run.stderr ? ': ' + run.stderr.trim().slice(0, 200) : ''}` };
  return powerLogEvents(run.stdout, startMs, endMs);
}

/** One plain sentence naming what happened, for the VOID line. */
export function describeEvents(events) {
  const offs = events.filter(e => e.kind === 'display-off')
    .map(e => `the display was off ${e.time ?? 'from before the run began'}–${e.until ?? 'the end of the run'}`);
  const sleeps = events.filter(e => e.kind === 'sleep');
  const first = sleeps.slice(0, 2).map(e => `the system slept at ${e.time} ('${e.why}')`);
  if (sleeps.length > 2) first.push(`${sleeps.length - 2} more sleep${sleeps.length - 2 === 1 ? '' : 's'}`);
  return [...offs, ...first].join('; ');
}

/** The last line of a void run. */
export function voidLine(tool, events) {
  return `${tool}: VOID — ${describeEvents(events)} during this run; nothing here counts. Rerun with the lid open and the display on.`;
}

/**
 * At the end of a run: check its window and decide the exit code. Prints the void line (stdout,
 * last) or, where the check could not run on macOS, a "could not check" note on stderr. Off macOS
 * it prints nothing, so CI's output is unchanged. Returns VOID_EXIT for a void run, else `code`.
 */
export function finishRun(tool, startMs, code) {
  const res = machineLetUsDown(startMs, Date.now());
  if (!res.checked) {
    if (process.platform === 'darwin') console.error(`${tool}: could not check the power log (${res.why}) — this run is unverified, not passed on that count`);
    return code;
  }
  if (!res.events.length) { console.error(`${tool}: power log checked — no sleep and no display-off during this run`); return code; }
  console.log(voidLine(tool, res.events));
  return VOID_EXIT;
}
