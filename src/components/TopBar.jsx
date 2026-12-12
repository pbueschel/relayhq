import React, { useState, useMemo, useRef } from 'react';
import { Search, X, ChevronDown, RotateCcw, Globe, Palette } from 'lucide-react';
import { useTheme, cx, ICON, Avatar, Menu, MenuItem, MenuDivider, Button } from '@/ds';
import { useStore, resetDemo } from '@/store/store.js';
import { navigate, useRoute } from '@/lib/router.js';
import { runSearch, openResult, useResultKeys, ResultList } from '@/components/SearchResults.jsx';

/**
 * Persistent top bar. THREE EQUAL TRACKS — breadcrumb left, search CENTRED on
 * the screen, account right — because a lone flex spacer only pushed the search
 * right of the breadcrumb and it read as off-centre (Phil, 2026-08-26). The
 * centre track is a fixed measure so it does not drift as the crumb changes
 * length; equal minmax(0,1fr) side tracks are what actually centre it.
 * v1 removed the sidebar's separate search
 * trigger and user block when this landed — they are deliberately not here.
 */
/** Module labels for the context breadcrumb, keyed by route section. */
const SECTION_LABEL = {
  workspace: ['Work', 'My Workspace'], projects: ['Work', 'Projects'],
  approvals: ['Service', 'Approvals'], changes: ['Service', 'Changes'],
  problems: ['Service', 'Problems'],
  /* The breadcrumb is the ADDRESS. Without these two the Clients group told
   * the reader they were standing in the workspace. */
  companies: ['Clients', 'Companies'], proposals: ['Clients', 'Proposals'],
  catalog: ['Content', 'Products & Services'], servicecatalog: ['Content', 'Service Catalog'],
  knowledge: ['Content', 'Knowledge'], learning: ['Content', 'Learning'],
  forms: ['Content', 'Forms'],
  rules: ['Configuration', 'Business Rules'], automations: ['Configuration', 'Automations'],
  assets: ['Service', 'Assets'],
  library: ['Content', 'Library'],
  users: ['Administration', 'Users'], configuration: ['Configuration', 'Cards and fields'],
  portal: ['RelayHQ', 'Customer Portal'], design: ['RelayHQ', 'Design System'],
};

const USERS_PAGE = { internal: 'Internal people', external: 'External people', sync: 'Identity sync' };

export function TopBar({ onOpenPalette }) {
  const { t, a } = useTheme();
  const currentUser = useStore(s => s.currentUser);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef(null);
  const route = useRoute();
  /* W17.10.11: Configuration and Administration are areas with their own left menus;
   * the crumb names the page inside them. */
  const crumb = route.section === 'configuration' && route.sub === 'portals' ? ['Configuration', 'Portals']
    : route.section === 'users' ? ['Administration', USERS_PAGE[route.sub] || USERS_PAGE.internal]
    : SECTION_LABEL[route.section] || ['RelayHQ', 'Workspace'];

  const { results, total } = useMemo(
    () => (query.trim() ? runSearch(query) : { results: [], total: 0 }),
    [query],
  );

  /* A record opens as its card over this page; only a place navigates. The
   * field gives up focus either way — it used to keep it after a mouse pick
   * while `focused` said otherwise, so the next thing typed showed no results. */
  const run = (r) => {
    openResult(r);
    setQuery(''); setFocused(false);
    if (inputRef.current) inputRef.current.blur();
  };

  const { active, setActive, listRef, onKeyDown: onResultKey } = useResultKeys(results, run);
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setQuery(''); e.currentTarget.blur(); return; }
    onResultKey(e);
  };

  const open = focused && query.trim() !== '';

  return (
    <header className={cx('grid items-center gap-3 px-4 h-12 border-b flex-shrink-0 relative z-30',
      'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]', t.border, t.bgSidebar)}>
      {/* The left third used to be empty. It carries the context breadcrumb now,
        * so the bar says where you are instead of only what you can search. */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0">
        <span className={cx('text-xs truncate', t.textMuted)}>{crumb[0]}</span>
        <span className={cx('text-xs', t.textMuted)}>›</span>
        <span className={cx('text-xs font-semibold truncate', t.text)}>{crumb[1]}</span>
      </nav>

      {/* Pulled left by half the rail so the centre is the SCREEN's, not this
        * column's. Dropped below 1024px, where the rail is a bigger share of the
        * width and the offset would run the search into the breadcrumb. */}
      <div className="relative w-[min(28rem,42vw)] justify-self-center
        lg:[transform:translateX(calc(var(--rail,0px)/-2))]">
        <div className={cx('flex items-center gap-2.5 rounded-xl px-3 py-2 border transition-colors',
          t.bgInput, focused ? a('purple').borderStrong : t.borderLight)}>
          <Search size={ICON.md} className={t.textMuted} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            onKeyDown={onKeyDown}
            placeholder="Search any record by name or key…"
            aria-label="Global search"
            role="combobox"
            aria-expanded={open}
            aria-controls="topbar-results"
            aria-autocomplete="list"
            aria-activedescendant={open && results.length ? `topbar-results-${active}` : undefined}
            className={cx('flex-1 min-w-0 bg-transparent outline-none text-sm', t.text)}
          />
          {query && (
            <button onMouseDown={(e) => e.preventDefault()} onClick={() => setQuery('')}
              className={t.textMuted} aria-label="Clear"><X size={ICON.base} /></button>
          )}
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={onOpenPalette}
            title="Open command palette"
            className={cx('hidden sm:inline text-[10px] font-medium px-1.5 py-0.5 rounded', t.bgSubtle, t.textMuted)}
          >
            ⌘K
          </button>
        </div>

        {/* Wider than the field and centred on it: a row carries a title, its path
          * and its kind, and at the field's own width most titles were cut short. */}
        {open && (
          <div className={cx('absolute left-1/2 -translate-x-1/2 w-[min(36rem,60vw)] top-full mt-2 rounded-xl border shadow-2xl overflow-hidden z-50',
            t.modal, t.borderLight)}>
            <div className="max-h-[60vh] overflow-auto py-2">
              <ResultList id="topbar-results" listRef={listRef} results={results} total={total} query={query}
                active={active} setActive={setActive} onPick={run} />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 min-w-0">
        {/* The portal is the other side of the product, not a module — so it opens
          * from here rather than from the sidebar (audit 2026-11-27, R5). */}
        <Button variant="outline" size="sm" icon={Globe} onClick={() => navigate('portal')} className="hidden md:inline-flex flex-shrink-0">
          Open portal
        </Button>
        <div className="relative">
          <button
            onClick={() => setMenuOpen(o => !o)}
            className={cx('flex items-center gap-2.5 px-2 py-1.5 rounded-lg', t.bgHover)}
            aria-label="Account"
          >
            <Avatar name={currentUser?.name} size="lg" />
            {/* The name and title show only where the side track can hold them on one line. At a
              * 1280px window the track is ~270px and "Open portal" takes half of it: the title
              * wrapped to three lines, the bar's one row grew past its 48px, and the search box
              * was pushed down over the module header (seen in the landing shots, 2026-11-28).
              * Below 1400px the avatar stands alone; the menu still says who is signed in. */}
            <span className="hidden min-[1400px]:block text-left leading-tight whitespace-nowrap">
              <span className={cx('text-sm block', t.text)}>{currentUser?.name}</span>
              <span className={cx('text-[11px] block', t.textMuted)}>{currentUser?.title}</span>
            </span>
            <ChevronDown size={ICON.base} className={cx('hidden min-[1400px]:block', t.textMuted)} />
          </button>
          <Menu open={menuOpen} onClose={() => setMenuOpen(false)} align="right" width="w-56">
            <MenuItem label={currentUser?.email} hint="Signed in" />
            <MenuDivider />
            <MenuItem icon={Globe} label="Customer Portal" hint="What a requester sees" onClick={() => { setMenuOpen(false); navigate('portal'); }} />
            <MenuItem icon={Palette} label="Design System" hint="Components and standing rules" onClick={() => { setMenuOpen(false); navigate('design'); }} />
            <MenuDivider />
            <MenuItem icon={RotateCcw} label="Reset demo data" hint="Discard local edits" onClick={resetDemo} />
          </Menu>
        </div>
      </div>
    </header>
  );
}
