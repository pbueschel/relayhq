import React, { useRef, useState } from 'react';
import {
  useTheme, cx, ICON,
  GroupLabel, Divider, Menu, MenuLabel, MenuItem, TileGroup, FilterPill, ValuePill,
} from '@/ds';

/**
 * The parts the Library's three cards are built from — the knowledge atom, the
 * request form and the portal (src/views/Knowledge.jsx, src/views/Forms.jsx).
 *
 * They are the ticket card's anatomy (src/views/Workspace.jsx) cut into pieces
 * so three cards cannot drift apart: a tinted header (the DS Modal), then the
 * "where it stands" strip of pills and pickers, then stacked blocks that read
 * first and edit in place, then a footer with one primary action.
 *
 * Nothing here knows what an atom or a form is. It is layout and two pickers.
 */

export const joinDots = (parts) => parts.filter(Boolean).join(' · ');

export function shortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** The band under the header: where the record stands, and the pills that change it. */
export function CardStrip({ children }) {
  const { t } = useTheme();
  return <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>{children}</div>;
}

/**
 * One stacked block. The header is a label, a short note, a rule, and the
 * block's OWN action — an edit switch or an add — so an action never floats
 * somewhere it does not say what it acts on.
 */
export function CardBlock({ label, note, action, children, className }) {
  const { t } = useTheme();
  return (
    <div className={cx('px-5 py-4 border-b last:border-b-0 space-y-3', t.border, className)}>
      <div className="flex items-center gap-2 min-h-[28px]">
        {label && <GroupLabel className="flex-shrink-0">{label}</GroupLabel>}
        {note && <span className={cx('text-xs truncate', t.textMuted)}>{note}</span>}
        {/* A block with no label (D23: the article body) keeps its action at the
            right without a rule leading to it. */}
        {label || note ? <Divider className="flex-1 min-w-4" /> : <span className="flex-1" />}
        {action}
      </div>
      {children}
    </div>
  );
}

/**
 * A chip that IS a link. Every record a card names opens as its own card over
 * the page you are on, so a chip that names one is a button, not a label. It
 * stops the press from reaching a row beneath it — on a list row the row opens
 * the atom and the chip opens what the chip names.
 */
export function LinkChip({ accent = 'gray', icon: Icon, children, title, onClick, className }) {
  const { a } = useTheme();
  const c = a(accent);
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => { e.stopPropagation(); if (onClick) onClick(e); }}
      onKeyDown={(e) => e.stopPropagation()}
      className={cx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium max-w-full cursor-pointer',
        'transition-colors hover:underline underline-offset-2', c.soft, c.softHover, c.fgOnSoft, className)}
    >
      {Icon && <Icon size={ICON.xs} className="flex-shrink-0" />}
      <span className="truncate">{children}</span>
    </button>
  );
}

/**
 * A run of link chips that never hides a value behind a hover. Past `max` the
 * rest is one press away and says how many there are — an overflow badge whose
 * contents exist only in a tooltip cannot be followed (audit 2026-11-27).
 */
export function LinkChipList({ items = [], max = 8, render, empty = null }) {
  const { t, a } = useTheme();
  const [all, setAll] = useState(false);
  if (!items.length) return empty;
  const shown = all ? items : items.slice(0, max);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((it, i) => <React.Fragment key={it.key || it.id || i}>{render(it)}</React.Fragment>)}
      {items.length > max && (
        <button type="button" onClick={() => setAll(v => !v)}
          className={cx('text-xs font-medium px-1.5 py-0.5 rounded-full cursor-pointer', t.bgHover, a('gray').fg)}>
          {all ? 'Show fewer' : `Show all ${items.length}`}
        </button>
      )}
    </div>
  );
}

/** Label / value pairs for a block that is being read rather than edited. */
export function Facts({ rows = [] }) {
  const { t } = useTheme();
  return (
    <dl className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-2">
      {rows.filter(r => r && r.value != null && r.value !== '').map(r => (
        <React.Fragment key={r.label}>
          <dt className={cx('text-xs pt-0.5', t.textMuted)}>{r.label}</dt>
          <dd className={cx('text-sm min-w-0', t.text)}>{r.value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

/* A pill that is pressed while its menu is open closes the menu on the press
 * (the menu's own outside-press handler) and would open it again on the click
 * that follows. Remembering when it closed lets the click mean "close". */
function usePillMenu() {
  const [open, setOpen] = useState(false);
  const closedAt = useRef(0);
  return {
    open,
    close: () => { closedAt.current = Date.now(); setOpen(false); },
    pick: () => setOpen(false),
    toggle: () => { if (!open && Date.now() - closedAt.current > 400) setOpen(true); },
  };
}

/** The closed pill both pickers share: a ValuePill when the value is the control. */
function PickerPill({ icon, label, pillLabel, current, valueName, emptyLabel, open, onClick }) {
  if (valueName && current) {
    return <ValuePill name={valueName} label={current.label} icon={current.icon || icon} dot={current.dot} mark={current.mark}
      hue={current.pillHue} filled={current.fill} open={open} onClick={onClick} />;
  }
  return (
    <FilterPill icon={icon}
      label={pillLabel || (valueName ? emptyLabel || label : current?.label || label)}
      active={!pillLabel && !valueName && !!current} open={open} onClick={onClick} />
  );
}

/**
 * The ticket card's tile picker: a pill that names what it CHANGES, and a small
 * grid of tiles under it. The value itself is already printed, in colour, on
 * the row above — so the pill does not print it a second time.
 *
 * D4: a pill with a `pillLabel` is a card's secondary action, so it stays the
 * neutral outline; colour is kept for the card's one primary action.
 *
 * D24/D25: THE VALUE IS THE CONTROL. With `valueName` the closed pill is a
 * ValuePill showing the current value in its own colour ("Status: Published —
 * change"), and the card prints no separate chip for it; an empty value shows
 * `emptyLabel`. An option's `pillHue` colours the pill (`dot` draws a dot in
 * place of its icon).
 */
export function TilePicker({ label, pillLabel, icon, value, options, onChange, columns = 3, accent = 'purple', width = 'w-72', align, valueName, emptyLabel }) {
  const m = usePillMenu();
  const current = options.find(o => o.value === value);
  return (
    <div className="relative">
      <PickerPill icon={icon} label={label} pillLabel={pillLabel} current={current} valueName={valueName} emptyLabel={emptyLabel} open={m.open} onClick={m.toggle} />
      <Menu open={m.open} onClose={m.close} width={width} align={align}>
        <MenuLabel>{label}</MenuLabel>
        <div className="p-2">
          <TileGroup value={value} onChange={(v) => { onChange(v); m.pick(); }} options={options} columns={columns} accent={accent} />
        </div>
      </Menu>
    </div>
  );
}

/**
 * The ticket card's people picker, for any list too long for tiles: queues,
 * approval policies, owners. `none` adds the row that clears the value.
 */
export function ListPicker({ label, pillLabel, icon, value, options, onChange, none, accent = 'purple', width = 'w-72', align, valueName, emptyLabel }) {
  const m = usePillMenu();
  const current = options.find(o => o.value === value);
  return (
    <div className="relative">
      <PickerPill icon={icon} label={label} pillLabel={pillLabel} current={current} valueName={valueName} emptyLabel={emptyLabel} open={m.open} onClick={m.toggle} />
      <Menu open={m.open} onClose={m.close} width={width} align={align}>
        <MenuLabel>{label}</MenuLabel>
        {/* The list scrolls, not the menu: the menu clips its own corners. */}
        <div className="max-h-[23rem] overflow-y-auto">
          {none && (
            <MenuItem label={none.label} hint={none.hint} selected={!value} accent={accent}
              onClick={() => { onChange(null); m.pick(); }} />
          )}
          {options.map(o => (
            <MenuItem key={o.value} icon={o.icon} label={o.label} hint={o.hint} selected={value === o.value} accent={accent}
              onClick={() => { onChange(o.value); m.pick(); }} />
          ))}
        </div>
      </Menu>
    </div>
  );
}
