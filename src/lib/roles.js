/**
 * Roles — who may do what, asked in one place.
 *
 * A role is already a field on every staff person: `role` on each `directory`
 * row and on `currentUser`, one of `PERSON_ROLES` (`src/store/seed/identity.js`):
 * 'admin' | 'agent' | 'manager' | 'employee'. Users shows each by its
 * `ROLE_LABEL`; only an Administrator assigns it on the person card (a
 * directory never sets a role, W17.10.15), and the
 * approval engine already reads `role` for "anyone with role …" steps. So
 * Administrator is not a new idea here — it is `role === 'admin'`, and this
 * file only gives that comparison one name. Contacts (customers) carry no
 * role and are never Administrators.
 *
 * Kept in its own file for round three (W17.9); the integrator may fold it into
 * `src/lib/people.js` once that exists.
 */

export const ADMINISTRATOR_ROLE = 'admin';

/** What each stored role is called on screen. The stored value 'agent' is a member of
 * staff who works tickets, and the word for them is Specialist: "Agent" is kept for
 * software agents (Phil, 2027-01-01). The value itself never changes. */
export const ROLE_LABEL = { admin: 'Administrator', agent: 'Specialist', manager: 'Manager', employee: 'Requester' };

/** True when this person holds the Administrator role. Phil, 2026-12-04:
 * "Administrator role is fine for deleting comments, we can expand this later." */
export function isAdministrator(person) {
  return !!person && person.role === ADMINISTRATOR_ROLE;
}

/**
 * The signed-in person as the directory has them NOW. `currentUser` is a copy
 * taken at sign-in; a role changed in Users is written to the directory row, so
 * that row wins when there is one.
 */
export function signedInPerson(state) {
  const me = state?.currentUser || null;
  if (!me) return null;
  return (state.directory || []).find(p => p.id === me.id) || me;
}
