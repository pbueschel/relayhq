/**
 * bun scripts/chrome-lock.js <command> [args…]
 *
 * Runs a command that drives headless Chrome while holding the same lock
 * scripts/nav-replay.js takes, so a gate never starts while a replay is running
 * in another worktree. Exits with the command's own code — except that on macOS it holds the
 * display and the system awake around the command, and if the power log shows a sleep or a
 * display-off while the command ran, the result is VOID: exit 4 and a last line saying which,
 * whatever the command returned (scripts/awake.js, W17.20). Elsewhere nothing changes.
 */
import { spawn } from 'node:child_process';
import { acquireLock, releaseLock } from './chrome-lock-core.js';
import { holdAwake, finishRun } from './awake.js';

// The lock and its rules live in scripts/chrome-lock-core.js, shared with scripts/nav-replay.js.
const awakeHeld = holdAwake();
if (!await acquireLock()) { console.error('chrome-lock: waited 45 minutes for the lock — giving up (infrastructure, not a test failure)'); process.exit(2); }
const [cmd, ...args] = process.argv.slice(2);
const windowStart = Date.now();
if (awakeHeld) console.error(`chrome-lock: holding the display and the system awake (caffeinate -d -i -w ${process.pid})`);
const child = spawn(cmd, args, { stdio: 'inherit' });
const release = () => releaseLock();
child.on('exit', (code) => { release(); process.exit(finishRun('chrome-lock', windowStart, code ?? 1)); });
process.on('SIGINT', () => { child.kill('SIGKILL'); release(); process.exit(130); });
