import React, { useState } from 'react';
import { History, ChevronDown, ChevronUp } from 'lucide-react';
import { useTheme, cx, ICON, Button } from '@/ds';
import { useStore } from '@/store/store.js';
import { PersonLink } from '@/components/PersonLink.jsx';

/**
 * NoteHistory — what a note said before. Round three, W17.9.
 *
 * Phil, 2026-12-04: "Notes should be editable, but have version history."
 *
 * `NoteField` given `history={{ kind, id, field }}` appends one `noteVersions`
 * entry per Save. This control sits beside that note and names how many there
 * are ("3 versions"); pressing it opens them in place, newest first, read-only,
 * each with who saved it and when. The newest is marked Current. Restoring an
 * old version is not part of this item.
 *
 * Renders nothing until the note has been saved at least once.
 */

/* Selectors take nothing from props (see PersonLink): select the collection, filter in render. */
const selectVersions = s => s.noteVersions;

function fmtWhen(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

export function NoteHistory({ kind, id, field, className }) {
  const { t } = useTheme();
  const all = useStore(selectVersions);
  const [open, setOpen] = useState(false);
  const versions = (all || [])
    .filter(v => v.on && v.on.kind === kind && v.on.id === id && v.on.field === field)
    .slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
  if (!versions.length) return null;
  const count = `${versions.length} ${versions.length === 1 ? 'version' : 'versions'}`;

  return (
    <div className={className} data-relayhq-note-history={`${kind}:${id}:${field}`}>
      <Button variant="ghost" size="xs" icon={History} iconRight={open ? ChevronUp : ChevronDown}
        aria-expanded={open} onClick={() => setOpen(v => !v)}>
        {count}
      </Button>
      {open && (
        <ol className={cx('mt-1.5 space-y-2 border-l-2 pl-3', t.borderLight)} aria-label={`Versions of this note, newest first`}>
          {versions.map((v, i) => (
            <li key={v.id}>
              <div className={cx('text-xs flex items-center gap-1.5', t.textMuted)}>
                <History size={ICON.sm} className="flex-shrink-0" aria-hidden="true" />
                <span>
                  {v.authorId ? <PersonLink id={v.authorId} /> : 'Unknown'}{' · '}{fmtWhen(v.at)}{i === 0 ? ' · Current' : ''}
                </span>
              </div>
              <p className={cx('text-sm mt-0.5 whitespace-pre-wrap break-words', v.text ? t.textSecondary : t.textMuted)}>
                {v.text ? `“${v.text}”` : 'Cleared — the note was saved empty.'}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
