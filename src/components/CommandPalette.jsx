import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, CornerDownLeft, ChevronUp, ChevronDown } from 'lucide-react';
import { useTheme, cx, ICON, LAYOUT, useDismiss } from '@/ds';
import { runSearch, goToEntries, openResult, useResultKeys, ResultList } from '@/components/SearchResults.jsx';

/**
 * ⌘K palette. Empty, it is the sidebar as a list — "Go to" every module this
 * build shows. With something typed it is the same search as the top bar: one
 * ranked list, a record opening as its card over the page beneath, a place
 * navigating.
 */
export function CommandPalette({ open, onClose }) {
  const { t } = useTheme();
  const [query, setQuery] = useState('');
  const ref = useDismiss(open, onClose);

  const typed = query.trim() !== '';
  const { results, total } = useMemo(() => {
    if (!open) return { results: [], total: 0 };
    if (typed) return runSearch(query);
    const modules = goToEntries().filter(e => e.kind === 'module');
    return { results: modules, total: modules.length };
  }, [open, typed, query]);

  const run = (r) => { openResult(r); onClose(); };
  const { active, setActive, listRef, onKeyDown } = useResultKeys(results, run);

  useEffect(() => { if (open) { setQuery(''); setActive(0); } }, [open, setActive]);

  if (!open) return null;

  return createPortal(
    <div className={cx('fixed inset-0 flex items-start justify-center p-4 pt-[12vh] backdrop-blur-sm',
      t.overlay, LAYOUT.zPalette)}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Command palette"
        className={cx('w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden', t.modal, t.borderLight)}>
        <div className={cx('flex items-center gap-3 px-4 py-3.5 border-b', t.border)}>
          <Search size={ICON.lg} className={t.textMuted} />
          <input
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
            placeholder="Search any record, or jump to a module…"
            aria-label="Search or jump to"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-autocomplete="list"
            aria-activedescendant={results.length ? `palette-results-${active}` : undefined}
            className={cx('flex-1 bg-transparent outline-none text-[15px]', t.text)}
          />
          <span className={cx('text-[10px] font-medium px-1.5 py-0.5 rounded', t.bgSubtle, t.textMuted)}>Esc</span>
        </div>

        <div className="max-h-[55vh] overflow-auto py-2">
          <ResultList id="palette-results" listRef={listRef} results={results} total={total} query={query}
            active={active} setActive={setActive} onPick={run} heading={typed ? null : 'Go to'} />
        </div>

        <div className={cx('flex items-center gap-4 px-4 py-2.5 border-t text-[11px]', t.border, t.textMuted)}>
          <span className="flex items-center gap-1"><ChevronUp size={12} /><ChevronDown size={12} /> navigate</span>
          <span className="flex items-center gap-1"><CornerDownLeft size={12} /> open</span>
          <span className="ml-auto tabular-nums">{total} result{total !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
