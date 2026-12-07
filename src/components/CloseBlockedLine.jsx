import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useTheme, cx } from '@/ds';
import { ICON } from '@/ds/tokens.js';
import { missingSentence } from '@/lib/fields.js';

/**
 * CloseBlockedLine — the ONE line that says a record cannot be closed because a
 * required custom field is empty (W17.17, Phil F3, 2026-12-07: "make them all
 * behave like the task").
 *
 * The rule, the same on every card that checks (ticket, task, unit, change,
 * agreement):
 *   - the closing action stays visible and enabled — nothing is disabled, left
 *     out of a menu or relabeled because of a required custom field;
 *   - pressing it changes nothing, and this line on the record's card names each
 *     empty required field;
 *   - from a list or a board the same press opens the card, which shows it.
 *
 *   const block = useCloseBlock('ticket', ticket);      // from CustomFieldSlot.jsx
 *   const resolve = () => { if (!block.tryClose()) return; ...close it... };
 *   <CloseBlockedLine block={block} />
 *
 * The line shows while the field is empty; each refused press brings it into
 * view and marks it for a moment, so the press visibly answers. Other reasons an
 * action is refused (permissions, an agreement's own questions, a frozen window)
 * are not this line's business and keep their own wording.
 */
export function CloseBlockedLine({ block, className }) {
  const { t, a } = useTheme();
  const ref = useRef(null);
  const [flash, setFlash] = useState(false);
  const presses = block?.presses || 0;

  useEffect(() => {
    if (!presses || !ref.current) return undefined;
    ref.current.scrollIntoView?.({ block: 'nearest' });
    setFlash(true);
    const id = setTimeout(() => setFlash(false), 900);
    return () => clearTimeout(id);
  }, [presses]);

  if (!block || block.ok) return null;
  return (
    <p ref={ref} role="status" data-relayhq-close-blocked={presses}
      className={cx('flex items-start gap-1.5 text-xs rounded-md transition-colors motion-reduce:transition-none',
        a('amber').fg, flash && a('amber').softStrong, className)}>
      <AlertCircle size={ICON.base} className="flex-shrink-0 mt-0.5" />
      <span className="min-w-0">
        {missingSentence(block.missing)}{' '}
        <span className={t.textSecondary}>Fill it in on this card.</span>
      </span>
    </p>
  );
}
