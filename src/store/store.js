import { useSyncExternalStore, useRef, useCallback } from 'react';
import { applyRenewalDay } from '../lib/renewals.js';
import { staffAreSpecialists } from './staffWords.js';

/**
 * RelayHQ store.
 *
 * WHY NOT useState AT THE ROOT: v1 held every collection in useState on one
 * component, so every view re-rendered on every keystroke and every inner
 * component remounted. This store lets a view subscribe to just the slice it
 * reads, so editing a ticket does not re-render the asset table.
 *
 * WHY NOT A LIBRARY: the whole thing is ~80 lines and adding a dependency to a
 * prototype that must build on GitHub Pages buys nothing.
 *
 * Shape: one flat object of collections. Every mutation goes through
 * `update(fn)`, which produces a new root object so subscribers can compare by
 * reference.
 */

let state = {};
const listeners = new Set();

export function initStore(initial) {
  /* THE RENEWAL DAY RUNS AT START-UP (W17.11). An agreement past its end date
   * with a Renew decision moves to its new term (new seat counts included) and
   * logs one line; one with an ending decision has its seats released, its
   * licenses retired and its units' cover removed, with one audit record; the
   * retention setting then drops any record it has run out on. Idempotent, so a
   * reload over stored state changes nothing. Read against the pinned clock. */
  state = applyRenewalDay(initial, { now: NOW });
  emit();
}

export function getState() {
  return state;
}

function emit() {
  for (const l of Array.from(listeners)) l();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Apply a producer to the state.
 * @param {(s: object) => object|void} fn  return a new state, or mutate a shallow copy
 */
export function update(fn) {
  const next = fn(state);
  if (next && next !== state) {
    state = next;
    persist();
    emit();
  }
}

/** Replace one collection. The common case. */
export function setCollection(key, valueOrFn) {
  update(s => {
    const prev = s[key];
    const next = typeof valueOrFn === 'function' ? valueOrFn(prev) : valueOrFn;
    if (next === prev) return s;
    return { ...s, [key]: next };
  });
}

/* ------------------------------------------------------------------ *
 * React binding
 * ------------------------------------------------------------------ */

const identity = (s) => s;

/**
 * Subscribe to a slice. The selector result is cached and compared shallowly
 * so returning a fresh object/array literal each call does not cause an
 * infinite render loop — a real hazard with useSyncExternalStore.
 */
export function useStore(selector = identity) {
  const selRef = useRef(selector);
  selRef.current = selector;
  const cache = useRef({ src: undefined, out: undefined, has: false });

  const getSnapshot = useCallback(() => {
    const src = state;
    const c = cache.current;
    if (c.has && c.src === src) return c.out;
    const out = selRef.current(src);
    // Reuse the previous result when shallow-equal so consumers see a stable ref.
    if (c.has && shallowEqual(c.out, out)) {
      c.src = src;
      return c.out;
    }
    c.src = src; c.out = out; c.has = true;
    return out;
  }, []);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

function shallowEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (!Object.is(a[k], b[k])) return false;
  return true;
}

/* ------------------------------------------------------------------ *
 * Persistence
 *
 * v1 could not use browser storage because of its render target. RelayHQ ships
 * to GitHub Pages, where localStorage is available, so demo edits survive a
 * reload. The seed is never mutated in place; it is the fallback when storage
 * is empty or a schema version bumps.
 * ------------------------------------------------------------------ */

const STORAGE_KEY = 'relayhq.demo.v1';
/* 3 — phase 3 (2026-11-28): the single-company flag, the card addresses, and a seed that
 * moved under several modules (automation runs with step data, the general portal request).
 * A browser holding an older blob falls back to the seed rather than showing half of each.
 * 4 — round two (2026-11-28): every person carries a status and a source, and four identity
 * collections arrived with Users. A v3 blob has people with neither, so it is dropped too.
 * 5 — round three (2026-12-04): `comments` and `noteVersions` arrived (W17.9). A v4 blob has
 * neither collection, so a thread or a history read from it would be undefined.
 * 6 — round three (2026-12-04): `fieldDefs` and `fieldPlacements` arrived (W17.12), and
 * seeded records carry `custom` values. A v5 blob has no fields to place them in.
 * 7 — round three (2026-12-05): renewals (W17.11). Licenses and models carry `supportQueueId`, a
 * renewal decision carries terms or exit answers, an ended agreement carries its audit record, and
 * the seed gained the "Ending an agreement" form and an agreement that has already ended.
 * 8 — the W21.1 merge (2026-12-12): round three's slide pictures moved from picsum.photos to
 * the app's own files (D40, 57 addresses), portals carry look fields (W17.10.3/.10), every
 * delete cleans the ids that pointed at it and contacts can move company (W17.10.12, .16), and
 * people lost `roleSource` / `roleMapped` / `roleGroup` and providers their role mapping
 * (W17.10.15). A v7 blob would keep the external picture addresses and the removed role fields,
 * so it is dropped and the new seed loads.
 * 9 — W21.7 (2026-12-13): the `hardwareImports` collection arrived, and a unit an import wrote
 * carries `source`, `importId` and `fieldSources`. Nothing older is wrong, only missing, so a v8
 * blob is NOT dropped: `MIGRATE[8]` gives it the empty collection and it loads with its edits.
 * 10 — W23.1 (2027-01-01): staff are called Specialist, "Agent" is kept for software. Only words
 * moved, no id and no stored value, so `MIGRATE[9]` swaps each old seeded text that is still exactly
 * as the seed wrote it (`staffWords.js`) and leaves everything the person edited alone. */
export const SCHEMA_VERSION = 10;

/* How a blob saved at an older version is brought up to the next one, where
 * that is purely additive. A version with no entry here is dropped as before. */
const MIGRATE = {
  8: (state) => ({ ...state, hardwareImports: Array.isArray(state?.hardwareImports) ? state.hardwareImports : [] }),
  9: staffAreSpecialists,
};

let persistTimer = null;
let persistEnabled = true;

function persist() {
  if (!persistEnabled) return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: SCHEMA_VERSION, state }));
    } catch {
      // Quota exceeded (data-URL media in the seed can be large) or storage
      // disabled. The app keeps working in memory; only durability is lost.
      persistEnabled = false;
    }
  }, 250);
}

export function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.state || typeof parsed.v !== 'number') return null;
    let { v, state: saved } = parsed;
    while (v < SCHEMA_VERSION && MIGRATE[v]) { saved = MIGRATE[v](saved); v += 1; }
    if (v !== SCHEMA_VERSION) return null;
    return saved;
  } catch {
    return null;
  }
}

/** Wipe local edits and fall back to the seed on next load. */
export function resetDemo() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  location.reload();
}

/* ------------------------------------------------------------------ *
 * Collection helpers — the CRUD verbs every module uses, so no module
 * hand-rolls array surgery and they all behave identically.
 * ------------------------------------------------------------------ */

export function addTo(key, record) {
  setCollection(key, (list = []) => [...list, record]);
  return record;
}

export function patchIn(key, id, patch) {
  setCollection(key, (list = []) =>
    list.map(r => r.id === id ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r));
}

/**
 * A patch that is kept only if it can be STORED (W17.10.10 — a portal's picture and logo).
 *
 * `persist()` above writes later and swallows a refused write, so an ordinary
 * patch always looks saved. A data-URL picture is exactly the write localStorage
 * may refuse, so this path writes synchronously FIRST, and only applies the patch
 * to the in-memory state when the write landed. On a refusal nothing changes —
 * the record stays as it was — and the caller gets a sentence to show.
 * Every other write keeps its old behaviour.
 *
 * @returns {{ ok: true } | { ok: false, why: string }}
 */
export function patchInDurably(key, id, patch) {
  const prev = state[key] || [];
  const nextList = prev.map(r => (r.id === id ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r));
  const next = { ...state, [key]: nextList };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: SCHEMA_VERSION, state: next }));
  } catch (e) {
    const quota = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
    return {
      ok: false,
      why: quota
        ? 'It was not saved: it is too large for this browser\'s storage. Remove another picture or try a smaller one.'
        : 'It was not saved: this browser is not letting the app store anything.',
    };
  }
  /* The write landed with `next` in it; a pending delayed write would only repeat it. */
  if (persistTimer) { clearTimeout(persistTimer); persistTimer = null; }
  state = next;
  emit();
  return { ok: true };
}

export function removeFrom(key, id) {
  setCollection(key, (list = []) => list.filter(r => r.id !== id));
}

export function findIn(key, id) {
  return (state[key] || []).find(r => r.id === id) || null;
}

/* ------------------------------------------------------------------ *
 * Companies
 *
 * A company is an `organizations` row with a nullable `parentId`. There is no
 * `tenants` collection and no partition key — `locations` already ships this
 * pattern as a working tree, and a second hierarchy mechanism would be a second
 * thing to get wrong.
 *
 * `settings.selfOrgId` names the company this instance IS: Northwind Systems,
 * the one row with `parentId: null`. Every record carries exactly one `orgId`,
 * so what used to be a stored `isExternal` flag is now a comparison. The flag
 * is still present on the 11 seeded customer tickets because four call sites
 * read it; NEW CODE SHOULD DERIVE, so the two can never disagree.
 * ------------------------------------------------------------------ */

/** The company this instance is. */
export function selfOrgId() {
  return state.settings?.selfOrgId || null;
}

/** True when the company is a client rather than the operator's own. */
export function isExternalOrg(orgId) {
  const self = selfOrgId();
  return !!self && !!orgId && orgId !== self;
}

/** True when a record belongs to a client. The replacement for `isExternal`. */
export function isExternalRecord(record) {
  return isExternalOrg(record?.orgId);
}

/**
 * The direct children of a company — by default, the operator's clients.
 * Depth is one: a child never has a child, and test/smoke.js asserts it.
 */
export function childOrgs(parentId = selfOrgId()) {
  return (state.organizations || []).filter(o => o.parentId === parentId);
}

/**
 * What a client is allowed to see of one record type.
 * Returns one of 'none' | 'count' | 'read' | 'work'. The operator sees
 * everything of its own, so its own row answers 'work' without carrying grants.
 */
export function grantLevel(orgId, recordType) {
  if (!orgId || orgId === selfOrgId()) return 'work';
  const org = (state.organizations || []).find(o => o.id === orgId);
  return org?.grants?.[recordType]?.level || 'none';
}

/* ------------------------------------------------------------------ *
 * Ids and clock
 *
 * Ids are prefixed so a raw id in a log line tells you what it points at.
 * ------------------------------------------------------------------ */

let counter = 0;
export function uid(prefix = 'id') {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/* ------------------------------------------------------------------ *
 * The demo clock — ONE clock, and this is it.
 *
 * WHY IT STAYS PINNED. Every relative date in the seed is authored against this
 * instant: "2 hours ago", six tickets breaching right now, a contract inside its
 * notice window, an enrolment two days from its due date. Switching to
 * `new Date()` does not unfreeze the demo, it wrecks it — the newest ticket
 * becomes nine days old, every SLA in the set breaches at once, and the renewal
 * band empties. The alternative considered was regenerating the seed as offsets
 * from a declared anchor, which buys a demo that is always "today" at the cost
 * of making every seeded timestamp unreadable in the file it lives in. For a
 * prototype whose seed IS the argument, a reproducible clock is worth more.
 *
 * WHAT WAS ACTUALLY BROKEN was not the pin. It was that the store shipped TWO
 * clocks: views read `NOW` to render a day-count, and wrote records with
 * `nowISO()`, which returned the wall clock. So a ticket raised in the portal
 * was stamped nine days after the clock measuring it, and rendered as created
 * "in 9 days" with an SLA that had not started. `Approvals.jsx` had already
 * worked around this privately with `const nowISO = () => NOW.toISOString()`.
 * Anchoring the shared helper is that fix, made once, for every writer.
 *
 * The helper ADVANCES with real elapsed time from page load, so two comments
 * written a minute apart are a minute apart and "just now" becomes "5 minutes
 * ago" the way a reader expects. A long-lived tab drifts past the anchor by
 * however long it has been open, which is a far smaller lie than the nine days
 * it replaces.
 *
 * Surfaces that print a countdown should say which day they measured from —
 * `Assets.jsx` does, and it should not be the only one.
 * ------------------------------------------------------------------ */

/** The demo clock. Fixed so seeded relative dates stay meaningful. */
export const NOW = new Date('2026-08-16T09:00:00');

const BOOT = Date.now();

/** Timestamp for a record written during the demo, on the demo's own clock. */
export function nowISO() {
  return new Date(NOW.getTime() + (Date.now() - BOOT)).toISOString();
}
