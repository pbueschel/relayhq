import { getState } from '../store/store.js';
import { revertField } from '../lib/pushdown.js';

/**
 * "Revert all N" — stop storing every field a client company overrode on one node.
 *
 * ONE FIELD AT A TIME, AGAINST THE ROW AS IT NOW STANDS. `revertField` rewrites
 * the row's overrides minus one key. The card's footer used to loop over the
 * fields and hand every call the row it captured at render, so each call started
 * from the ORIGINAL overrides and the last write won: "Revert all 3" removed one
 * field, wrote three audit lines, and closed as if it had done what it said
 * (audit 2026-11-27, fault 10 — the "reports a success it did not achieve" class).
 *
 * The row is re-read from the store before each call. The last call finds a row
 * with a single override, which `revertField` removes outright — a row that
 * stores nothing is not a state — and that is what "all" means.
 *
 * It lives here, outside the view, so a test can drive it: the fault was found
 * by running the writer, not by clicking, and it is guarded the same way
 * (test/catalog-guards.js).
 *
 * @returns {number} how many fields were actually reverted
 */
export function revertAllFields(rowId, fields, actorId, orgName, nodeName) {
  let done = 0;
  for (const field of fields || []) {
    const live = (getState().childNodes || []).find(r => r.id === rowId);
    if (!live) break;
    revertField(live, field, actorId, orgName, nodeName);
    done += 1;
  }
  return done;
}
