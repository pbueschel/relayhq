/**
 * The one Chrome lock, shared by scripts/chrome-lock.js and scripts/nav-replay.js so the two
 * cannot drift apart. ONE headless Chrome at a time, whoever starts it: several worktrees replay
 * in parallel during a build, and a second Chrome mid-run hangs both.
 *
 * The lock is a directory, `<tmpdir>/relayhq-chrome.lock`, holding a file `owner` with the
 * holder's pid (the same layout as before 2026-12-05, so a worktree still on the old code sees it).
 *
 * Rules (2026-12-05, r3/escape — the old `mkdir` then `write owner` left a moment where the lock
 * existed with no owner; a poller that read it then took the lock as stale and deleted it, and two
 * Chromes ran at once):
 *  1. Taking the lock is atomic: a directory holding the owner file is built under a unique name,
 *     and the lock path is created as a SYMLINK to it. Creating a symlink fails if anything at all
 *     is at the path, which is the "someone else has it" signal, and the link carries its target
 *     from the instant it exists, so the lock never exists without its owner. (Not `rename`:
 *     rename onto an existing EMPTY directory succeeds, and an old-code taker's lock is empty for a
 *     moment. Smoke caught that.) Code reading `<lock>/owner` follows the link, so a worktree still
 *     on the old code reads the owner, and its `mkdir` of the lock path fails, as it should.
 *  2. A lock whose owner file cannot be read is HELD, never stale.
 *  3. A lock whose owner pid is dead is reclaimed, under a second, short-lived lock (the same
 *     construction) so two pollers cannot both reclaim: inside it the owner is read again, and the
 *     lock is removed only if it still names the dead pid. Nothing else can change a lock that
 *     exists, so the read and the removal cannot be split by another taker.
 *  4. Release, and every removal, takes the lock path away in one step (unlink the link, or rename
 *     an old-style directory aside) and deletes the owner directory afterwards.
 * Remaining hole, accepted: a reclaimer killed in the few milliseconds it holds the reclaim lock
 * leaves that lock to be reclaimed by pid the same way; a second death in that window could let
 * two reclaimers in. It needs two process deaths inside milliseconds of each other.
 */
import { mkdirSync, writeFileSync, readFileSync, renameSync, rmSync, symlinkSync, lstatSync, readlinkSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

export const CHROME_LOCK = join(tmpdir(), 'relayhq-chrome.lock');

const uniq = () => `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

/** The pid in the lock's owner file, or null when there is no lock or no readable pid. */
function ownerOf(path) {
  try { const n = Number(readFileSync(join(path, 'owner'), 'utf8').trim()); return Number.isInteger(n) && n > 0 ? n : null; }
  catch { return null; }
}

/** Take the lock path away in one step, then delete what it held. */
function removeAway(path) {
  let st;
  try { st = lstatSync(path); } catch { return false; }
  if (st.isSymbolicLink()) {
    let target = null;
    try { target = readlinkSync(path); } catch {}
    try { unlinkSync(path); } catch { return false; }
    if (target) try { rmSync(target, { recursive: true, force: true }); } catch {}
    return true;
  }
  const gone = `${path}.gone-${uniq()}`;          // an old-style lock directory
  try { renameSync(path, gone); } catch { return false; }
  try { rmSync(gone, { recursive: true, force: true }); } catch {}
  return true;
}

/** One attempt: true when this process now holds `path`. */
function tryTake(path) {
  const dir = `${path}.d-${uniq()}`;
  mkdirSync(dir);
  writeFileSync(join(dir, 'owner'), String(process.pid));
  try { symlinkSync(dir, path, 'dir'); return true; }
  catch { try { rmSync(dir, { recursive: true, force: true }); } catch {} return false; }
}

/** Reclaim `path` if its owner is dead. Safe against two pollers doing it at once (rule 3). */
function reclaimIfDead(path) {
  const owner = ownerOf(path);
  if (owner === null || alive(owner)) return;          // no lock, unreadable owner (held), or alive
  const guard = `${path}.reclaim`;
  if (!tryTake(guard)) {
    const g = ownerOf(guard);
    if (g !== null && !alive(g)) removeAway(guard);     // a reclaimer died holding it
    return;                                             // someone else is reclaiming; poll again
  }
  try {
    const again = ownerOf(path);
    if (again !== null && !alive(again)) removeAway(path);
  } finally {
    if (ownerOf(guard) === process.pid) removeAway(guard);
  }
}

/** Wait for the lock. Resolves true when held; false after `maxMs` (the caller gives up). */
export async function acquireLock({ path = CHROME_LOCK, maxMs = 45 * 60 * 1000, pollMs = 1500 } = {}) {
  const end = Date.now() + maxMs;
  for (;;) {
    if (tryTake(path)) return true;
    reclaimIfDead(path);
    if (tryTake(path)) return true;
    if (Date.now() > end) return false;
    await new Promise(r => setTimeout(r, pollMs));
  }
}

/** Release the lock, only if this process holds it. */
export function releaseLock(path = CHROME_LOCK) {
  if (ownerOf(path) === process.pid) removeAway(path);
}
