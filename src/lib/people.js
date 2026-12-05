/**
 * people — the one answer to "is this person active?".
 *
 * A person's status (`'active' | 'suspended' | 'deprovisioned'`, PERSON_STATUSES in
 * `src/store/seed/identity.js`) was read only by Users, through a local `statusOf`.
 * Round three makes every picker, engine and name ask the same question, so the
 * answer lives here, once. Smoke holds that `'suspended'` and `'deprovisioned'` are
 * compared against a status nowhere in `src/` outside this file, `src/lib/identity.js`
 * and `src/store/` — a second definition of "active" cannot appear quietly.
 *
 * Pure functions, no React: the engines and test/engines.js import this directly.
 */

/** How each status reads, and the accent it wears. Users and PersonStatusMark both draw from this. */
export const PERSON_STATUS_META = {
  active:        { label: 'Active',        accent: 'emerald', hint: 'Can sign in and be given work' },
  suspended:     { label: 'Suspended',     accent: 'amber',   hint: 'Sign-in is paused; everything stays theirs' },
  deprovisioned: { label: 'Deprovisioned', accent: 'red',     hint: 'Access is closed; the record is kept', closed: true },
};

/** A person's status, with anything missing or unknown read as active. */
export function statusOf(person) {
  return PERSON_STATUS_META[person?.status] ? person.status : 'active';
}

/** True unless the person is suspended or deprovisioned. No status is active. */
export function isActive(person) {
  const status = person?.status;
  return !(status === 'suspended' || status === 'deprovisioned');
}

/**
 * The people a picker may offer: the active ones, plus anyone whose id is in
 * `keepIds` — the person already stored on this record stays selectable there,
 * so opening a card never silently changes its value. Order is preserved.
 */
export function offerable(people, keepIds = []) {
  const keep = new Set((keepIds || []).filter(Boolean));
  return (people || []).filter(p => p && (isActive(p) || keep.has(p.id)));
}

/** `''` for an active person; otherwise the word Users shows ("Suspended", "Deprovisioned"). */
export function statusLabel(person) {
  return isActive(person) ? '' : PERSON_STATUS_META[statusOf(person)].label;
}
