/**
 * WHERE AN AUTOMATION RUN ENDED — one answer, used by everything that shows or
 * counts a run's status: the run card, the run lists (landing and the canvas's
 * History), the "This run" strip under the canvas, the Last run filter and its
 * counts, and search. They used to work it out separately, and a run whose step
 * skipped a person who has left read "Success" (W17.16, Phil, 12-07).
 *
 *   running       — still playing (only a live run in the canvas has `playing`)
 *   error         — a step errored; an error wins over everything below it
 *   waiting       — a step is held (an approval, a merge); not finished
 *   skipped_some  — finished with no error, and at least one step skipped a
 *                   person (W17.3: nothing is assigned to a leaver). Shown as
 *                   "Completed with skips", amber — the token is in
 *                   `src/ds/tokens.js` STATUS.
 *   success       — finished, nothing skipped
 *
 * A run's steps decide it when it has them. A stored run without steps (or one
 * whose steps do not say) keeps the status it was saved with, so an older run
 * reads as it always did. Pure; no imports, so it runs under plain bun.
 */
export function runStatusOf(run) {
  if (!run) return null;
  if (run.playing) return 'running';
  const steps = run.steps || [];
  if (run.status === 'error' || steps.some(s => s.status === 'error')) return 'error';
  if (run.status === 'waiting' || steps.some(s => s.status === 'waiting')) return 'waiting';
  if (steps.some(skippedSomeone)) return 'skipped_some';
  return run.status || 'success';
}

/** Did this step leave out a person it would have assigned? */
export function skippedSomeone(step) {
  return Array.isArray(step?.notAssigned) && step.notAssigned.length > 0;
}
