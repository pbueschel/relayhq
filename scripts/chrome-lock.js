/**
 * bun scripts/chrome-lock.js <command> [args…]
 *
 * Runs a command that drives headless Chrome while holding the same lock
 * scripts/nav-replay.js takes, so a gate never starts while a replay is running
 * in another worktree. Exits with the command's own code.
 */
import { spawn } from 'node:child_process';
import { acquireLock, releaseLock } from './chrome-lock-core.js';

// The lock and its rules live in scripts/chrome-lock-core.js, shared with scripts/nav-replay.js.
if (!await acquireLock()) { console.error('chrome-lock: waited 45 minutes for the lock — giving up (infrastructure, not a test failure)'); process.exit(2); }
const [cmd, ...args] = process.argv.slice(2);
const child = spawn(cmd, args, { stdio: 'inherit' });
const release = () => releaseLock();
child.on('exit', (code) => { release(); process.exit(code ?? 1); });
process.on('SIGINT', () => { child.kill('SIGKILL'); release(); process.exit(130); });
