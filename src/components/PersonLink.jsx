import React from 'react';
import { useTheme, cx } from '@/ds';
import { useStore } from '@/store/store.js';
import { openCard } from '@/lib/router.js';

/**
 * PersonLink — a person's name, as a link to their card.
 *
 * Until 2026-11-28 a name was plain text everywhere, because no person record
 * existed. There is one now (Users, `src/views/Users.jsx`, kind `person`), so a
 * holder, owner, requester, approver or member is a link like any other record a
 * card names — it opens the person's card over the page you are on.
 *
 * Give it an `id` (a `usr-…` directory id or a `con-…` contact id). It finds the
 * name itself; pass `name` only to override what is shown. When the id matches
 * nobody it prints the text it was given and is not a link — never a dead one.
 */
/* The selectors below take NOTHING from props, on purpose. `useStore` caches a selector's answer
 * per state object, and on a store write React asks for a snapshot before the component
 * re-renders — so a selector that closed over `id` answered the new state with the OLD id, cached
 * it, and the link went on naming (and opening) the previous person after a reassign. Select the
 * collections; look the person up in render. The same holds for any selector over a prop that can
 * change while the component stays mounted. */
const selectDirectory = s => s.directory;
const selectContacts = s => s.contacts;
const selectAgents = s => s.agents;
const selectCurrentUser = s => s.currentUser;

export function PersonLink({ id, name, className, children }) {
  const { t } = useTheme();
  const directory = useStore(selectDirectory);
  const contacts = useStore(selectContacts);
  const agents = useStore(selectAgents);
  const currentUser = useStore(selectCurrentUser);
  const person = !id ? null
    : (directory || []).find(p => p.id === id)
      || (contacts || []).find(p => p.id === id)
      || (agents || []).find(p => p.id === id)
      || (currentUser && currentUser.id === id ? currentUser : null);
  const label = children || name || person?.name || '';
  if (!person) return label ? <span className={className}>{label}</span> : null;
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); openCard('person', person.id); }}
      /* Inside a clickable row, Enter or Space on the name must open the person, not the row. */
      onKeyDown={(e) => e.stopPropagation()}
      className={cx('inline text-left underline decoration-dotted underline-offset-2 rounded', t.text, className)}>
      {label}
    </button>
  );
}
