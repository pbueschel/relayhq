/**
 * GRANTS — the one answer to "what may we see of this company?"
 *
 * ============================================================================
 * DIRECTION, BECAUSE GETTING IT BACKWARDS IS THE WHOLE BUG
 * ============================================================================
 * A grant lives on the CHILD company's own `organizations` row, because the
 * grant is the child's consent. It says what **Northwind Systems — the
 * operator — is allowed to see of that company's records**. It does not
 * describe what the client can see of Northwind; a client always sees its own
 * records, and never sees another client's at all.
 *
 * Four record types — Tickets · Projects · Estate · Catalog & config — each at
 * one of four rungs:
 *
 *   none    not shared. We see nothing, and the screen says so rather than
 *           rendering an empty list, because a data gap and a permission block
 *           look identical unless the screen names which one it is.
 *   count   we are told HOW MANY and shown no rows — a redacted row printing a
 *           real number.
 *   read    we see the rows.
 *   work    we can act on them: reply, assign, resolve, log time.
 *
 * The operator's own row answers `work` for everything and carries no grants
 * at all: a company does not grant itself permission to read its own records.
 *
 * ============================================================================
 * WHY THIS IS IN lib/ AND NOT INSIDE A VIEW
 * ============================================================================
 * Three surfaces have to agree about one boundary — the company list, the
 * agent desk and the estate — and a boundary re-implemented per screen is a
 * boundary that leaks on the screen nobody checked. `canSee(state, orgId,
 * 'tickets')` is the only question any of them should ask, and
 * `scopeRecords()` is the only filter any of them should apply.
 *
 * Nothing here touches React or the store singleton. `state` is any object
 * carrying `organizations` and `settings` — `getState()` and a `useStore`
 * slice both fit — so this module stays testable and stays pure.
 *
 * The four type keys and the four rung names come from the seed rather than
 * being spelled a second time here: two lists that must agree are one list.
 */

/* Relative, not `@/`: every other module in `src/lib/` reaches the store this
 * way, and the alias only exists inside Vite — a gate that imports a lib file
 * directly under bun cannot resolve it. `test/smoke.js` drives the push-down
 * writers, which now reach this module, and the alias broke that run. */
import { GRANT_LEVELS, GRANT_TYPES } from '../store/seed/people.js';

export { GRANT_LEVELS, GRANT_TYPES };

/** How a rung reads, colours and explains itself. Never the stored lowercase value. */
export const RUNG = {
  none:  { label: 'Not shared', accent: 'gray',    rank: 0 },
  count: { label: 'Count',      accent: 'slate',   rank: 1 },
  read:  { label: 'Read',       accent: 'amber',   rank: 2 },
  work:  { label: 'Work',       accent: 'emerald', rank: 3 },
};

/** How a record type reads. `catalog` is the placement of catalog rows and the config beneath them. */
export const TYPE_LABEL = {
  tickets: 'Tickets',
  projects: 'Projects',
  estate: 'Estate',
  catalog: 'Catalog & config',
};

/** The company this instance is, from a plain state object. */
export function selfIdOf(state) {
  return state?.settings?.selfOrgId || null;
}

/** The row, by id. */
export function orgOf(state, orgId) {
  return (state?.organizations || []).find(o => o.id === orgId) || null;
}

/** True when this company is the operator's own row. */
export function isOperator(state, orgId) {
  const self = selfIdOf(state);
  return !!self && orgId === self;
}

/** The stored cell — `{ level, by, at }` — or null where there is no grant row. */
export function grantCellOf(state, orgId, type) {
  if (!orgId || isOperator(state, orgId)) return null;
  return orgOf(state, orgId)?.grants?.[type] || null;
}

/**
 * THE SELECTOR. What may we see of this company's records of this type?
 * Returns one of 'none' | 'count' | 'read' | 'work'.
 *
 * A record with no company at all cannot be scoped, so it answers `work`: it
 * is the operator's own by construction (`orgId` is required on every record
 * and `settings.selfOrgId` is stamped on staff work).
 */
export function canSee(state, orgId, type) {
  if (!orgId || isOperator(state, orgId)) return 'work';
  const level = orgOf(state, orgId)?.grants?.[type]?.level;
  return GRANT_LEVELS.includes(level) ? level : 'none';
}

/** True when the rows themselves are visible — `read` or `work`. */
export function seesRows(state, orgId, type) {
  const l = canSee(state, orgId, type);
  return l === 'read' || l === 'work';
}

/** True when we may change the record, not merely read it. */
export function canWork(state, orgId, type) {
  return canSee(state, orgId, type) === 'work';
}

/** True when only the number is shared — the redacted row. */
export function isRedacted(state, orgId, type) {
  return canSee(state, orgId, type) === 'count';
}

/**
 * Split a list of records by what its companies allow, so a desk can render
 * the rows it may show AND the honest number behind the ones it may not.
 *
 *   visible   the rows we may open
 *   counted   the rows we are told the size of and nothing more
 *   hidden    the rows not shared at all — we are not even told they exist
 *
 * Every record carries exactly one `orgId`, so a record lands in exactly one
 * bucket and the three lengths always sum to the input's length.
 */
export function splitByGrant(state, records, type) {
  const visible = [];
  const counted = [];
  const hidden = [];
  for (const r of records || []) {
    const level = canSee(state, r?.orgId, type);
    if (level === 'read' || level === 'work') visible.push(r);
    else if (level === 'count') counted.push(r);
    else hidden.push(r);
  }
  return { visible, counted, hidden };
}

/** The rows a desk may actually render. The common half of `splitByGrant`. */
export function scopeRecords(state, records, type) {
  return splitByGrant(state, records, type).visible;
}

/** How many of a company's four cells are open — anything above `Not shared`. */
export function openCells(org) {
  if (!org?.grants) return 0;
  return GRANT_TYPES.filter(k => (org.grants[k]?.level || 'none') !== 'none').length;
}

/**
 * The census the readiness strip counts, over one basis: every cell on every
 * company that carries a grant row. The operator carries none and is excluded,
 * which is why the total is 16 and not 20.
 */
export function cellCensus(state) {
  const out = { work: 0, read: 0, count: 0, none: 0, total: 0, unstamped: 0 };
  for (const org of state?.organizations || []) {
    if (!org.grants) continue;
    for (const type of GRANT_TYPES) {
      const cell = org.grants[type] || { level: 'none' };
      const level = GRANT_LEVELS.includes(cell.level) ? cell.level : 'none';
      out[level] += 1;
      out.total += 1;
      /* A cell with no granting contact is a permission nobody agreed to, and
       * it is the one red count on this basis. */
      const named = (state.contacts || []).some(c => c.id === cell.by && c.orgId === org.id);
      if (!named || !cell.at) out.unstamped += 1;
    }
  }
  return out;
}

/** True when this company holds at least one cell at this rung. */
export function hasCellAt(org, level) {
  if (!org?.grants) return false;
  return GRANT_TYPES.some(k => (org.grants[k]?.level || 'none') === level);
}

/** True when a cell on this company names no contact of its own, or no date. */
export function hasUnstampedCell(state, org) {
  if (!org?.grants) return false;
  return GRANT_TYPES.some(k => {
    const cell = org.grants[k] || {};
    const named = (state?.contacts || []).some(c => c.id === cell.by && c.orgId === org.id);
    return !named || !cell.at;
  });
}
