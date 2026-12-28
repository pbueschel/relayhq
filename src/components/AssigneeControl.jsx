import React, { useEffect, useRef } from 'react';
import { ChevronDown, User } from 'lucide-react';
import { useTheme, cx, ICON, Avatar, FloatMenu, MenuItem, MenuLabel, usePopup } from '@/ds';
import { PersonLink, usePerson } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';

/**
 * AssigneeControl — who has this record, as ONE control (W22.1).
 *
 * It replaced three things in a row: an avatar, the person's name and a separate
 * "Reassign" pill. Now the name opens the person (a person is a record, so the
 * name stays a link) and the chevron beside it opens the picker. With nobody
 * named, the whole control is the button that assigns.
 *
 *   id         who it is with now, or null
 *   role       what they are to the record: "Assigned to", "Owner", "Implementer".
 *              Printed beside the control unless `quietRole`, where the row already
 *              says it; a screen reader hears it either way
 *   action     what the chevron does, as its name: "Reassign", "Change owner"
 *   people     who can be picked — already narrowed by the caller (`offerable`)
 *   none       { label, hint } for the row that clears it; null when it cannot be cleared
 *   emptyLabel what the control says when nobody is named
 *   onChange   (id | null). Leave it out and the control only shows who
 */
export function AssigneeControl({
  id, role = 'Assigned to', quietRole = false, action = 'Reassign', people = [], onChange,
  none = { label: 'Unassigned' }, emptyLabel = 'Unassigned', className,
}) {
  const { t, a } = useTheme();
  const pop = usePopup();
  const pick = (v) => { onChange(v); pop.close(); };
  /* Looked up among everyone, not in `people`: the owner of a project need not be one of the
   * members it can be handed to, and is still named. */
  const held = usePerson(id);
  /* Picking or Escape takes away what had the keyboard; it goes back to whichever trigger is
   * there now (assigning swaps the empty button for the chevron). */
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !pop.open && (!document.activeElement || document.activeElement === document.body)) {
      pop.ref.current?.querySelector('button[aria-haspopup="menu"]')?.focus({ preventScroll: true });
    }
    wasOpen.current = pop.open;
  }, [pop.open, pop.ref]);
  const hintOf = (p) => [p.title, p.department].filter(Boolean).join(' · ') || undefined;

  return (
    <span className={cx('inline-flex items-center gap-2 min-w-0', className)}>
      <span className={quietRole ? 'sr-only' : cx('text-xs flex-shrink-0', t.textMuted)}>{role}</span>
      <span className="relative inline-flex min-w-0" ref={pop.ref}>
        {id ? (
          <span className={cx('inline-flex items-center gap-2 rounded-[10px] border h-[34px] pl-1.5 min-w-0', onChange ? 'pr-0.5' : 'pr-3', t.raised)}>
            <Avatar name={held?.name || 'Unknown'} size="md" />
            <PersonLink id={id} name={held ? undefined : 'Unknown person'} className="text-sm font-medium whitespace-nowrap" />
            <PersonStatusMark id={id} />
            {onChange && (
              <button type="button" onClick={pop.toggle} aria-expanded={pop.open} aria-haspopup="menu" aria-label={action} title={action}
                className={cx('w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0', t.bgHover, t.focus, t.textMuted)}>
                <ChevronDown size={ICON.base} aria-hidden="true" className={cx('transition-transform', pop.open && 'rotate-180')} />
              </button>
            )}
          </span>
        ) : (
          <button type="button" disabled={!onChange} onClick={pop.toggle} aria-expanded={pop.open} aria-haspopup="menu" title={onChange ? 'Assign' : undefined}
            className={cx('inline-flex items-center gap-1.5 rounded-[10px] border h-[34px] px-3 text-sm font-medium transition-colors',
              onChange ? t.press : t.raised, t.text)}>
            <User size={ICON.base} className={a('amber').fg} />
            {emptyLabel}
            {onChange && <ChevronDown size={ICON.base} aria-hidden="true" className={cx('transition-transform', t.textMuted, pop.open && 'rotate-180')} />}
          </button>
        )}
        <FloatMenu open={pop.open} anchorRef={pop.ref} width={256}>
          <MenuLabel>{id && action !== 'Reassign' ? action : 'Assign to'}</MenuLabel>
          <div className="max-h-72 overflow-y-auto">
            {none && <MenuItem label={none.label} hint={none.hint} selected={!id} onClick={() => pick(null)} />}
            {people.map(p => (
              <MenuItem key={p.id} label={<>{p.name} <PersonStatusMark person={p} /></>} hint={hintOf(p)} selected={id === p.id} onClick={() => pick(p.id)} />
            ))}
          </div>
        </FloatMenu>
      </span>
    </span>
  );
}
