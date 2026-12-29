import React, { useState, useRef, useCallback } from 'react';
import { useTheme, cx } from '@/ds';
import { useStore } from '@/store/store.js';
import { PersonPopover } from '@/components/PersonPopover.jsx';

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
 *
 * Since round three (W17.4) a press does not open the card straight away: it
 * opens a light pop-up under the name (PersonPopover — name, title, department
 * or organization, email, phone) whose "Open full profile" opens the card. Click,
 * Enter or Space open it; a second press on the name, Escape, or a press anywhere
 * else close it, and Escape puts focus back on the name. Props are unchanged.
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

/** The person an id names, from whichever collection holds them, or null. */
export function usePerson(id) {
  const directory = useStore(selectDirectory);
  const contacts = useStore(selectContacts);
  const agents = useStore(selectAgents);
  const currentUser = useStore(selectCurrentUser);
  return !id ? null
    : (directory || []).find(p => p.id === id)
      || (contacts || []).find(p => p.id === id)
      || (agents || []).find(p => p.id === id)
      || (currentUser && currentUser.id === id ? currentUser : null);
}

export function PersonLink({ id, name, className, children }) {
  const { t } = useTheme();
  const person = usePerson(id);
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  const label = children || name || person?.name || '';
  if (!person) return label ? <span className={className}>{label}</span> : null;
  return (
    <>
      <button type="button" ref={anchorRef} aria-expanded={open}
        /* Inside a clickable row, the press is the name's, never the row's. */
        onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}
        /* …and so are Enter and Space. Space becomes the click above on key-up. Enter is handled
           here, on key-down, with the default prevented so the browser's own Enter-click cannot
           toggle it a second time — and so a key-down alone (all an automated replay sends) works. */
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') { e.preventDefault(); setOpen(o => !o); }
        }}
        data-relayhq-person={person.id}
        className={cx('inline text-left underline decoration-dotted underline-offset-2 rounded', t.text, className)}>
        {label}
      </button>
      {open && <PersonPopover person={person} anchorRef={anchorRef} onClose={close} />}
    </>
  );
}
