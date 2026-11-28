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
const findPerson = (s, id) =>
  (s.directory || []).find(p => p.id === id)
  || (s.contacts || []).find(p => p.id === id)
  || (s.agents || []).find(p => p.id === id)
  || (s.currentUser && s.currentUser.id === id ? s.currentUser : null);

export function PersonLink({ id, name, className, children }) {
  const { t } = useTheme();
  const person = useStore(s => (id ? findPerson(s, id) : null));
  const label = children || name || person?.name || '';
  if (!person) return label ? <span className={className}>{label}</span> : null;
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); openCard('person', person.id); }}
      className={cx('inline text-left underline decoration-dotted underline-offset-2 rounded', t.text, className)}>
      {label}
    </button>
  );
}
