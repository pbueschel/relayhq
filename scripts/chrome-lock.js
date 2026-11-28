/**
 * bun scripts/chrome-lock.js <command> [args…]
 *
 * Runs a command that drives headless Chrome while holding the same lock
 * scripts/nav-replay.js takes, so a gate never starts while a replay is running
 * in another worktree. Exits with the command's own code.
 */
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';

const LOCK = join(tmpdir(), 'relayhq-chrome.lock');
const end = Date.now() + 45 * 60 * 1000;
for (;;) {
  try { mkdirSync(LOCK); writeFileSync(join(LOCK, 'owner'), String(process.pid)); break; } catch {}
  let alive = false;
  try { process.kill(Number(readFileSync(join(LOCK, 'owner'), 'utf8')), 0); alive = true; } catch {}
  if (!alive) { try { rmSync(LOCK, { recursive: true, force: true }); } catch {} continue; }
  if (Date.now() > end) { console.error('chrome-lock: waited 45 minutes for the lock — giving up (infrastructure, not a test failure)'); process.exit(2); }
  await new Promise(r => setTimeout(r, 1500));
}
const [cmd, ...args] = process.argv.slice(2);
const child = spawn(cmd, args, { stdio: 'inherit' });
const release = () => { try { rmSync(LOCK, { recursive: true, force: true }); } catch {} };
child.on('exit', (code) => { release(); process.exit(code ?? 1); });
process.on('SIGINT', () => { child.kill('SIGKILL'); release(); process.exit(130); });
