import React, { useEffect, useLayoutEffect, useState, useRef, useCallback, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { useTheme, cx, useDismiss } from './ThemeContext.jsx';
import { LAYOUT, DENSITY, ICON } from './tokens.js';
import { Button, IconTile, IconButton } from './primitives.jsx';

/* ==================================================================== *
 * Modal
 *
 * The v1 standard, frozen: overlay `items-center`, container
 * `rounded-3xl border-2 max-h-[90vh] flex flex-col`, pinned header,
 * `flex-1 overflow-auto` body, pinned footer. The border carries the
 * entity accent so you can tell what you are editing from the frame.
 *
 * Every modal renders through a portal on document.body, which removes the
 * v1 problem of nested modals being clipped by a parent's overflow — the
 * `z-[110]` workaround is no longer needed but the token is kept for callers
 * that stack deliberately.
 * ==================================================================== */

function XGlyph({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/**
 * The card frame's navigation, provided by src/cards/CardHost.jsx. A record card
 * marks its own Modal `record`, and that Modal then shows the one-step back link
 * when the card was opened from another card. Dialogs opened FROM a card are not
 * the frame and never show it.
 */
export const CardNavContext = createContext(null);
export function useCardNav() { return useContext(CardNavContext); }

function BackGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="flex-shrink-0">
      <path d="M7.5 2L3.5 6l4 4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Modal({
  open = true,
  onClose,
  accent = 'purple',
  size = 'modalMd',
  icon,
  title,
  subtitle,
  children,
  footer,
  z = LAYOUT.zModal,
  bodyClassName,
  className,
  record = false,
  /** What sits in the header on the right, before the close button — a card's
   *  standing (avatar, kind, role) when it has no band of its own (D20). */
  headerAside,
  /** D42: put headerAside on its own line under the subtitle, for a header
   *  whose chips would otherwise squeeze the name block. */
  headerAsideBelow = false,
  /** W17.10.12.2: the title being edited in place. Drawn where the title is;
   *  `title` stays the dialog's accessible name. */
  titleEditor = null,
}) {
  const { t, a } = useTheme();
  const c = a(accent);
  const ref = useDismiss(open, onClose);
  const nav = useContext(CardNavContext);
  const back = record && nav ? nav.back : null;

  // Lock background scroll while any modal is open.
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className={cx('fixed inset-0 flex items-center justify-center p-4 backdrop-blur-sm', t.overlay, z)}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className={cx('w-full rounded-3xl border-2 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden',
          t.modal, c.borderStrong, LAYOUT[size] || size, className)}
      >
        {(title || icon || onClose || back) && (
          <header className={cx(DENSITY.modalHeaderPad, 'border-b flex-shrink-0 flex items-start justify-between gap-3',
            t.border, c.soft)}>
            <div className="flex items-center gap-3 min-w-0">
              {icon && <IconTile icon={icon} accent={accent} size="lg" />}
              <div className="min-w-0">
                {back && (
                  <button onClick={back.go} aria-label={`Back to ${back.label}`}
                    className={cx('flex items-center gap-1 text-xs font-medium mb-0.5 max-w-full rounded', c.fg)}>
                    <BackGlyph /><span className="truncate">{back.label}</span>
                  </button>
                )}
                {titleEditor
                  ? <div className="min-w-0 w-[32rem] max-w-full">{titleEditor}</div>
                  : title && <h2 className={cx('text-lg font-semibold truncate', t.text)}>{title}</h2>}
                {subtitle && <p className={cx('text-xs mt-0.5', t.textSecondary)}>{subtitle}</p>}
                {headerAside && headerAsideBelow && (
                  <div className="mt-2 flex items-center gap-2 flex-wrap min-w-0">{headerAside}</div>
                )}
              </div>
            </div>
            {((headerAside && !headerAsideBelow) || onClose) && (
              <div className={cx('flex items-center gap-2 flex-shrink-0 min-w-0', headerAsideBelow ? 'self-start' : 'self-center')}>
                {headerAside && !headerAsideBelow && <div className="flex items-center justify-end gap-2 flex-wrap min-w-0">{headerAside}</div>}
                {onClose && (
                  <button onClick={onClose} aria-label="Close"
                    className={cx('p-2 rounded-full flex-shrink-0', t.bgHover, t.textSecondary)}>
                    <XGlyph />
                  </button>
                )}
              </div>
            )}
          </header>
        )}

        <div className={cx('flex-1 overflow-auto min-h-0', bodyClassName || DENSITY.modalBodyPad)}>
          {children}
        </div>

        {footer && (
          <footer className={cx(DENSITY.modalFooterPad, 'border-t flex-shrink-0 flex items-center justify-between gap-3', t.border)}>
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Destructive confirmation that requires typing the record's exact name.
 * v1 applied this to cascading catalog deletes; it is generalised here so
 * every destructive action in the app can earn the same friction.
 */
export function ConfirmDelete({ open, name, kind = 'record', cascadeNote, onCancel, onConfirm }) {
  const { t, a } = useTheme();
  const [typed, setTyped] = React.useState('');
  useEffect(() => { if (open) setTyped(''); }, [open, name]);
  const armed = typed === name;

  return (
    <Modal
      open={open}
      onClose={onCancel}
      accent="red"
      size="modalSm"
      title="Confirm deletion"
      subtitle="This action cannot be undone."
      footer={
        <>
          <span />
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel}>Cancel</Button>
            <Button variant="solid" accent="red" disabled={!armed} onClick={() => armed && onConfirm()}>
              Delete {kind}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <p className={cx('text-sm', t.text)}>
          Delete the {kind} <strong>“{name}”</strong>?
          {cascadeNote && <span className={cx('block mt-1', t.textSecondary)}>{cascadeNote}</span>}
        </p>
        <div>
          <label className={cx('text-xs font-medium mb-1.5 block', t.textSecondary)}>
            Type <strong className={t.text}>{name}</strong> to confirm
          </label>
          <input
            autoFocus
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Enter name to confirm"
            className={cx('w-full rounded-[10px] px-3 py-2 text-sm outline-none border',
              t.field, t.text, a('red').ring)}
          />
        </div>
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * Menu — dropdown anchored under a trigger.
 * ==================================================================== */

/* `side="top"` opens the menu upward — for a trigger in a card footer, where a
 * downward menu falls outside the card's overflow and is clipped (audit fault 4). */
export function Menu({ open, onClose, align = 'left', side = 'bottom', width = 'w-48', children, className }) {
  const { t } = useTheme();
  const ref = useDismiss(open, onClose);
  if (!open) return null;
  return (
    <div
      ref={ref}
      role="menu"
      className={cx('absolute rounded-xl border shadow-2xl overflow-hidden z-50 py-1',
        side === 'top' ? 'bottom-full mb-1' : 'top-full mt-1',
        align === 'right' ? 'right-0' : 'left-0', width, t.modal, t.borderLight, className)}
    >
      {children}
    </div>
  );
}

/* ==================================================================== *
 * Anchored panels — FloatMenu (a picker) and Popover (a light card).
 *
 * `Menu` places itself `absolute`, and many of the places a panel opens are
 * clipping boxes: a filter row that scrolls sideways, a list that scrolls
 * sideways, a card's body that scrolls down. An `overflow: auto` box clips its
 * children on BOTH axes, so an absolute panel under the last row of a list was
 * cut off at the card's edge. These two are `fixed` instead, placed from their
 * anchor's on-screen box. Promoted from Projects.jsx (round three, W17.4), where
 * FloatMenu and usePopup were first written; Projects uses these now.
 * ==================================================================== */

/**
 * Where a fixed panel goes. Under its anchor when it fits there, above when it
 * fits there instead, otherwise on whichever side has more room — held to that
 * room (`max`) so a long list scrolls inside it and never runs off the window.
 * Horizontally it starts at the anchor's left edge (`align="right"`: ends at
 * its right edge) and is pushed back inside an 8px margin at either window
 * edge. A fixed panel does not follow its anchor, so it re-measures on resize
 * and on any scroll — captured, because a pane's own scroll does not bubble.
 */
function useAnchoredPlacement(open, anchorRef, panelRef, align, width) {
  const [pos, setPos] = useState(null);
  const place = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    /* The first line box of an inline anchor, not its bounding box: a name that
       wraps has a bounding box as wide as the line it wrapped across. */
    const r = (el.getClientRects && el.getClientRects()[0]) || el.getBoundingClientRect();
    const w = Math.min(width, window.innerWidth - 16);
    /* scrollHeight, not offsetHeight: what the panel WANTS, whatever it is held to. */
    const wants = panelRef.current ? panelRef.current.scrollHeight + 2 : 0;
    const wanted = align === 'right' ? r.right - w : r.left;
    const left = Math.round(Math.min(Math.max(8, wanted), Math.max(8, window.innerWidth - w - 8)));
    const roomBelow = window.innerHeight - 8 - (r.bottom + 4);
    const roomAbove = r.top - 4 - 8;
    const under = wants <= roomBelow || (wants > roomAbove && roomBelow >= roomAbove);
    const max = Math.round(Math.max(96, under ? roomBelow : roomAbove));
    const top = Math.round(under ? r.bottom + 4 : r.top - 4 - Math.min(wants, max));
    setPos(prev => (prev && prev.left === left && prev.top === top && prev.max === max && prev.w === w
      ? prev : { left, top, max, w }));
  }, [anchorRef, panelRef, align, width]);

  /* Every render while open, not once: the first pass has no height to flip
   * with, and what is inside can grow. `place` only sets state when the answer
   * changed, so this settles in two passes. */
  useLayoutEffect(() => { if (open) place(); });
  useEffect(() => {
    if (!open) { setPos(null); return undefined; }
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);
  return pos;
}

/**
 * State for a trigger and its FloatMenu. Put `ref` on a wrapper that holds BOTH
 * the trigger and the FloatMenu: the panel stays a DOM descendant, so one
 * `useDismiss` covers the two, and a press inside the panel is still a press
 * inside whatever card is around it.
 */
export function usePopup() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen(o => !o), []);
  const ref = useDismiss(open, close);
  return { open, close, toggle, ref };
}

/** A picker panel, `fixed`, under (or over) `anchorRef`. Pair it with `usePopup`. */
export function FloatMenu({ open, anchorRef, align = 'left', width = 224, children }) {
  const { t } = useTheme();
  const panelRef = useRef(null);
  const pos = useAnchoredPlacement(open, anchorRef, panelRef, align, width);
  if (!open) return null;
  return (
    <div
      ref={panelRef}
      role="menu"
      /* Transparent until it is placed, NOT hidden: a field inside it asks for
         focus as it mounts, and a hidden element cannot take focus. */
      style={{ left: pos ? pos.left : 0, top: pos ? pos.top : 0, width: pos ? pos.w : width, maxHeight: pos ? pos.max : undefined, opacity: pos ? 1 : 0 }}
      className={cx('fixed rounded-xl border shadow-2xl overflow-auto z-50 py-1', t.modal, t.borderLight)}
    >
      {children}
    </div>
  );
}

/**
 * Popover — a light card anchored to an element: a person's details under
 * their name, say. Not a dialog and not a record: it is `role="group"` (the
 * click-path replayer reads the topmost `role=dialog` as "the card", so a
 * popover must never be one) and it carries `data-relayhq-popover`.
 *
 * - Rendered through a portal on <body>, above every modal (`LAYOUT.zPortal`),
 *   so a name inside a card shows its popover over that card, unclipped.
 * - Placed by the same rule as FloatMenu: under the anchor, flipped above when
 *   it does not fit, held 8px inside both window edges.
 * - Escape and a press outside close it through `useDismiss` (its stack, so
 *   Escape closes the popover and not the card beneath). A press on the anchor
 *   itself is left to the anchor's own click, which toggles — otherwise the
 *   press would close it and the click reopen it.
 * - It takes focus when it opens, so Tab reaches what is inside; when it closes
 *   with focus still inside it, focus goes back to the anchor.
 * - A click or key inside it does not reach the anchor's React ancestors (a
 *   portal still bubbles through the component tree), so a popover opened
 *   from a clickable row never triggers the row.
 */
export function Popover({ open, onClose, anchorRef, label, align = 'left', width = 288, className, children }) {
  const { t } = useTheme();
  const anchorPressed = useRef(false);
  const guardedClose = useCallback(() => {
    if (anchorPressed.current) return;
    if (onClose) onClose();
  }, [onClose]);
  const ref = useDismiss(open, guardedClose);
  const pos = useAnchoredPlacement(open, anchorRef, ref, align, width);

  /* Capture phase runs before useDismiss's bubble listener: note whether this press is on the anchor. */
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { anchorPressed.current = !!(anchorRef.current && anchorRef.current.contains(e.target)); };
    document.addEventListener('mousedown', onDown, true);
    return () => { document.removeEventListener('mousedown', onDown, true); anchorPressed.current = false; };
  }, [open, anchorRef]);

  /* Focus in on open; back to the anchor on close if focus was still inside. A layout-effect
     cleanup runs before the panel leaves the DOM, so activeElement is still readable. */
  useLayoutEffect(() => {
    if (!open) return undefined;
    const panel = ref.current;
    if (panel) panel.focus({ preventScroll: true });
    return () => {
      const anchor = anchorRef.current;
      const active = document.activeElement;
      if (anchor && panel && (panel.contains(active) || active === document.body || !active)) {
        anchor.focus({ preventScroll: true });
      }
    };
  }, [open, anchorRef, ref]);

  if (!open) return null;
  return createPortal(
    <div
      ref={ref}
      role="group"
      aria-label={label}
      tabIndex={-1}
      data-relayhq-popover=""
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      style={{ left: pos ? pos.left : 0, top: pos ? pos.top : 0, width: pos ? pos.w : width, maxHeight: pos ? pos.max : undefined, opacity: pos ? 1 : 0 }}
      className={cx('fixed rounded-xl border shadow-2xl overflow-auto outline-none', LAYOUT.zPortal, t.modal, t.borderLight, className)}
    >
      {children}
    </div>,
    document.body,
  );
}

/**
 * Tooltip — the name of an icon-only tool, with its shortcut. Wrap ONE control.
 *
 * Drawn on <body> and `fixed`, so a card's scrolling body never clips it: above
 * the control, or below it where there is no room above. It shows on hover and on
 * KEYBOARD focus, and goes on a press, a scroll or Escape. It says nothing to a
 * screen reader — the control's own `aria-label` is its name.
 */
export function Tooltip({ text, children }) {
  const { t } = useTheme();
  const ref = useRef(null);
  const [at, setAt] = useState(null);
  const hide = useCallback(() => setAt(null), []);
  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const above = r.top > 44;
    setAt({ x: Math.round(r.left + r.width / 2), y: Math.round(above ? r.top - 8 : r.bottom + 8), above });
  };
  useEffect(() => {
    if (!at) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') hide(); };
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
      document.removeEventListener('keydown', onKey);
    };
  }, [at, hide]);
  return (
    <span ref={ref} className="inline-flex" onMouseEnter={show} onMouseLeave={hide} onMouseDown={hide}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) show(); }} onBlur={hide}>
      {children}
      {at && createPortal(
        <span aria-hidden="true" data-relayhq-tooltip="" style={{ left: at.x, top: at.y }}
          className={cx('fixed -translate-x-1/2 px-2.5 py-1 rounded-lg text-xs whitespace-nowrap pointer-events-none',
            at.above && '-translate-y-full', LAYOUT.zPortal, t.raised, t.textSecondary)}>
          {text}
        </span>,
        document.body,
      )}
    </span>
  );
}

export function MenuItem({ icon: Icon, iconClass, label, hint, selected, onClick, accent = 'purple' }) {
  const { t, a } = useTheme();
  const c = a(accent);
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={cx('w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors',
        selected ? c.soft : t.bgHover)}
    >
      {Icon && <Icon size={ICON.md} className={cx('flex-shrink-0', iconClass || t.textMuted)} />}
      <span className="flex-1 min-w-0">
        <span className={cx('text-sm block truncate', t.text)}>{label}</span>
        {hint && <span className={cx('text-[10px] block truncate', t.textMuted)}>{hint}</span>}
      </span>
      {selected && <CheckGlyph className={c.fg} />}
    </button>
  );
}

function CheckGlyph({ className }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className={cx('flex-shrink-0', className)}>
      <path d="M2 7.5l3.2 3.2L12 4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuDivider() {
  const { t } = useTheme();
  return <div className={cx('my-1 border-t', t.borderLight)} />;
}

export function MenuLabel({ children, action }) {
  const { t } = useTheme();
  return (
    <div className={cx('px-3 py-1.5 flex items-center justify-between border-b mb-1', t.borderLight)}>
      <span className={cx('text-xs font-medium', t.textMuted)}>{children}</span>
      {action}
    </div>
  );
}

/**
 * FilterPill — the trigger button used by the workspace filter toolbar.
 * Its icon takes the accent when the filter is engaged, which is how it says
 * "this filter is doing something" without adding a badge.
 */
export function FilterPill({ icon: Icon, label, active, open, onClick, className }) {
  const { t, a } = useTheme();
  const c = a('purple');
  return (
    <button
      onClick={onClick}
      aria-expanded={!!open}
      className={cx('flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm border transition-colors', t.press, t.text, className)}
    >
      {Icon && <Icon size={ICON.base} className={active ? c.fg : t.textMuted} />}
      {label}
      <ChevronGlyph className={cx(t.textMuted, 'transition-transform', open && 'rotate-180')} />
    </button>
  );
}

/**
 * A value that is its own control (D24). The closed pill shows the CURRENT
 * value — in that value's own colour, with its own dot or icon — on the same
 * raised surface as FilterPill, and a chevron says it opens. Its accessible
 * name and tooltip read "Status: Open — change". Use it wherever a card would
 * otherwise print a value as a chip AND offer a "Change …" button for it: the
 * value is shown once, and the value is the control.
 *
 * `filled` (D26) is for a STATUS or a PRIORITY: the pill takes the hue's soft
 * fill and on-soft text, so the value's colour reads at a glance. Other values
 * (a queue, an audience) stay on the raised surface. `mark` is the status's own
 * glyph from the STATUS map (the dashed ring of In Progress); it replaces the dot.
 */
export function ValuePill({ name, label, icon: Icon, dot, mark: Mark, hue, filled, open, onClick, className }) {
  const { t, a } = useTheme();
  const c = hue ? a(hue) : null;
  const tip = `${name}: ${label} — change`;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={!!open}
      aria-haspopup="menu"
      aria-label={tip}
      title={tip}
      className={cx('flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-medium border transition-colors',
        filled && c
          ? cx(c.softStrong, 'border-transparent hover:brightness-95', t.focus, c.fgOnSoft)
          : cx(t.press, c ? c.fg : t.text),
        className)}
    >
      {Mark && c ? <Mark size={ICON.base} className="flex-shrink-0" />
        : dot && c
        ? <span className={cx('w-1.5 h-1.5 rounded-full flex-shrink-0', c.dot)} />
        : Icon && <Icon size={ICON.base} className={cx('flex-shrink-0', c ? (filled ? c.fgOnSoft : c.fg) : t.textMuted)} />}
      <span className="truncate">{label}</span>
      <ChevronGlyph className={cx(t.textMuted, 'transition-transform', open && 'rotate-180')} />
    </button>
  );
}

function ChevronGlyph({ className }) {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true" className={cx('flex-shrink-0', className)}>
      <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
