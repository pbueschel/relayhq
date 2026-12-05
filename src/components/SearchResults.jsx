import React, { useEffect, useRef, useState } from 'react';
import { CornerDownLeft } from 'lucide-react';
import { useTheme, cx, ICON, entityHue } from '@/ds';
import { getState } from '@/store/store.js';
import { navigate, openCard } from '@/lib/router.js';
import { isMultiCompany } from '@/lib/tenancy.js';
import { searchAll, placeEntries, SEARCH_LIMIT } from '@/lib/search.js';
import { navGroups, TOP_ITEMS } from '@/App.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';

/**
 * What the top bar and ⌘K share: how a search is run, what a result does, and
 * how a row is drawn. The two surfaces used to carry a copy each, and the
 * copies had already drifted (one coloured its rows, the other fell to grey).
 */

/**
 * "Go to" follows the sidebar as this build shows it — derived on every call
 * from App.jsx, never copied, because that list changes as modules fold into
 * one another. The imports are circular with App.jsx and safe: they are only
 * read here, at call time.
 */
export function goToEntries() {
  const multiCompany = isMultiCompany();
  return placeEntries([...navGroups(multiCompany).flatMap(g => g.items), ...TOP_ITEMS], multiCompany);
}

/** Run a search. `results` is what a surface draws; `total` is everything that matched. */
export function runSearch(query) {
  const all = searchAll(getState(), query, { places: goToEntries() });
  return { results: all.slice(0, SEARCH_LIMIT), total: all.length };
}

/**
 * What choosing a result does. A record opens as its card over the page the
 * user is on — the path never changes. Only a place navigates.
 */
export function openResult(result) {
  if (result.card) openCard(result.card[0], result.card[1]);
  else if (result.to) navigate(...result.to);
}

/**
 * Arrow keys, Enter and the highlighted row for a result list. The list
 * scrolls to follow the keyboard only: following the mouse as well would
 * scroll a half-visible row under a resting pointer, and then the next.
 */
export function useResultKeys(results, onPick) {
  const [active, setActive] = useState(0);
  const listRef = useRef(null);
  const byKey = useRef(false);

  useEffect(() => {
    if (!byKey.current) return;
    byKey.current = false;
    const row = listRef.current && listRef.current.querySelector(`[data-idx="${active}"]`);
    if (row) row.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault(); byKey.current = true;
      setActive(i => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); byKey.current = true;
      setActive(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const r = results[active];
      if (r) onPick(r, e);
    }
  };

  return { active, setActive, listRef, onKeyDown };
}

/**
 * The rows. The order is the ranking — best match first, and Enter opens the
 * first — so there are no group headings to reorder it: each row says what kind
 * of thing it is instead.
 */
export function ResultList({ id, listRef, results, total, active, setActive, onPick, query, heading }) {
  const { t } = useTheme();
  if (!results.length) {
    return <div className={cx('px-4 py-8 text-center text-sm', t.textMuted)}>No matches for “{query}”</div>;
  }
  return (
    <div ref={listRef} id={id} role="listbox" aria-label={heading || 'Search results'}>
      {heading && (
        <p className={cx('px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider', t.textMuted)}>{heading}</p>
      )}
      {results.map((item, idx) => (
        <ResultRow key={item.id} id={`${id}-${idx}`} item={item} idx={idx} active={idx === active}
          showKind={!heading} onHover={() => setActive(idx)} onPick={() => onPick(item)} />
      ))}
      {total > results.length && (
        <p className={cx('px-4 pt-2 pb-1 text-xs', t.textMuted)}>
          Showing the best {results.length} of {total} — keep typing to narrow it down
        </p>
      )}
    </div>
  );
}

/* Under a heading every row is the kind the heading names, so the row does not repeat it. */
function ResultRow({ id, item, idx, active, showKind, onHover, onPick }) {
  const { t, a } = useTheme();
  const c = a(item.hue || entityHue(item.accent));
  const Icon = item.icon;
  return (
    <button
      id={id}
      role="option"
      aria-selected={active}
      data-idx={idx}
      onMouseEnter={onHover}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPick}
      className={cx('w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors', active && c.soft)}
    >
      <span className={cx('p-1.5 rounded-lg flex-shrink-0', c.softStrong)}>
        {Icon && <Icon size={ICON.md} className={c.fg} />}
      </span>
      <span className="flex-1 min-w-0">
        {item.card?.[0] === 'person' ? (
          /* Search finds everyone, leavers included (a search must still find them);
           * one who is not active says so beside the name (W17.2). */
          <span className="flex items-center gap-2 min-w-0">
            <span className={cx('text-sm truncate', t.text)}>{item.title}</span>
            <PersonStatusMark id={item.card[1]} className="flex-shrink-0" />
          </span>
        ) : (
          <span className={cx('text-sm block truncate', t.text)}>{item.title}</span>
        )}
        {item.subtitle && <span className={cx('text-xs block truncate', t.textMuted)}>{item.subtitle}</span>}
      </span>
      {showKind && <span className={cx('flex-shrink-0 text-[11px] font-medium', t.textSecondary)}>{item.label}</span>}
      <CornerDownLeft size={13} className={cx('flex-shrink-0', t.textMuted, active ? 'opacity-100' : 'opacity-0')} />
    </button>
  );
}
