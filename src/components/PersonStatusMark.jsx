import React from 'react';
import { useTheme, cx } from '@/ds';
import { useStore } from '@/store/store.js';
import { isActive, statusOf, PERSON_STATUS_META } from '@/lib/people.js';

/**
 * PersonStatusMark — says so when a person named on a record is not active.
 *
 * Renders nothing for an active person. For a suspended or deprovisioned one it
 * renders the status as Users draws it (the same dot-and-label pill, the same
 * accent), so a leaver who still holds a ticket, a unit or a step is visible as
 * one wherever their name appears. Put it right after the name.
 *
 * Give it `person` (the record) or `id` (a `usr-…` or `con-…` id).
 */
/* Collections only, never a selector over `id` — see the note in PersonLink.jsx. */
const selectDirectory = s => s.directory;
const selectContacts = s => s.contacts;
const selectAgents = s => s.agents;
const selectCurrentUser = s => s.currentUser;

export function PersonStatusMark({ person, id, className }) {
  const { a } = useTheme();
  const directory = useStore(selectDirectory);
  const contacts = useStore(selectContacts);
  const agents = useStore(selectAgents);
  const currentUser = useStore(selectCurrentUser);
  const who = person || (!id ? null
    : (directory || []).find(p => p.id === id)
      || (contacts || []).find(p => p.id === id)
      || (agents || []).find(p => p.id === id)
      || (currentUser && currentUser.id === id ? currentUser : null));
  if (!who || isActive(who)) return null;
  const status = statusOf(who);
  const meta = PERSON_STATUS_META[status];
  const c = a(meta.accent);
  return (
    <span data-person-status={status} title={meta.hint}
      className={cx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium align-middle whitespace-nowrap', c.soft, c.fgOnSoft, className)}>
      <span className={cx('w-1.5 h-1.5 rounded-full flex-shrink-0', c.dot)} />
      {meta.label}
    </span>
  );
}
