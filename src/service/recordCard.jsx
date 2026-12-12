import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Lock, Minus, Pencil, PencilLine, Plus, ShieldAlert, Trash2, TriangleAlert, User, X } from 'lucide-react';
import {
  useTheme, cx, ICON,
  Button, IconButton, Chip, GroupLabel, Divider, ListRow, Input, SearchInput, TileGroup,
  FilterPill, ValuePill, Menu, MenuItem, MenuLabel, Field, Textarea, FloatMenu, usePopup, Modal,
} from '@/ds';
import { PersonLink } from '@/components/PersonLink.jsx';

/**
 * THE RECORD CARD'S PARTS — what the change card and the problem card are both
 * built from.
 *
 * Changes and Problems are siblings: the same job, done by two files. The
 * 2026-11-27 audit found them doing it differently in thirteen places — how the
 * card closes, where the primary action sits, how delete is reached, how a
 * linked record is followed, whether the lifecycle can be clicked. Agreeing a
 * convention in two files is how they drifted, so the anatomy lives HERE, once,
 * and each card supplies only what is its own.
 *
 * The anatomy is the ticket card's (Workspace.jsx):
 *
 *   header   the Modal's own — title, and one dot-joined identity line
 *   strip    WHERE IT STANDS: pills, the lifecycle (read only), the controls
 *            that change who owns it and what state it is in, and what blocks
 *            the next move — said before the click, not after it
 *   blocks   read first. What is attached is rows that are links; anything
 *            written is written in place, in the card
 *   footer   Delete on the left, Close and ONE decision on the right
 *
 * NOTHING HERE OPENS A DIALOG ON THE CARD. A picker is a panel inside its block,
 * a confirmation replaces the footer it was asked from. That is what removes the
 * fault that lost a CAB vote to a real mouse press (audit fault 3): there is no
 * second dialog for a press to land in.
 */

/** One dot-joined line, skipping whatever is missing. */
export function joinDots(parts) {
  return parts.filter(Boolean).join(' · ');
}

/* ==================================================================== *
 * Strip — where it stands
 * ==================================================================== */

export function CardStrip({ children }) {
  const { t } = useTheme();
  return <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>{children}</div>;
}

/**
 * The lifecycle, drawn. It is READ ONLY on every card: a state is reached by the
 * footer's one decision (or, where a record may move freely, by the status
 * control beside it) — never by pressing a picture of the lifecycle, which let a
 * problem skip the order while a change could not.
 *
 * steps: [{ key, label, icon, state: 'done' | 'active' | 'todo' | 'skipped', hint, locked }]
 */
export function LifecycleTrack({ steps, accent, label = 'Lifecycle' }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const done = a('emerald');
  return (
    <ol aria-label={label} className="flex items-center gap-1 overflow-x-auto">
      {steps.map((s, i) => {
        const Icon = s.state === 'done' ? Check : s.icon;
        return (
          <li key={s.key} className="flex items-center gap-1 flex-shrink-0">
            {i > 0 && <ArrowRight size={ICON.xs} aria-hidden="true" className={cx('flex-shrink-0', t.textMuted)} />}
            <span
              title={s.hint}
              aria-current={s.state === 'active' ? 'step' : undefined}
              className={cx('flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap',
                s.state === 'active' ? cx(c.softStrong, c.borderStrong, t.text)
                  : s.state === 'done' ? cx(done.soft, 'border-transparent', done.fgOnSoft)
                    : s.state === 'skipped' ? cx('border-dashed', t.borderLight, t.textMuted)
                      : cx(t.bgCard, t.borderLight, t.textSecondary))}
            >
              {Icon && <Icon size={ICON.sm} className="flex-shrink-0" />}
              <span className={s.state === 'skipped' ? 'line-through' : undefined}>{s.label}</span>
              {s.state === 'skipped' && <span>skipped</span>}
              {s.locked && <Lock size={ICON.xs} aria-label="locked" className="flex-shrink-0 opacity-70" />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** One sentence in the strip: a warning, or the reason a record is where it is. */
export function StripNote({ accent = 'amber', icon: Icon = TriangleAlert, title, children }) {
  const { t, a } = useTheme();
  return (
    <div className={cx('flex items-start gap-1.5 text-xs', t.textSecondary)}>
      <Icon size={ICON.base} className={cx('flex-shrink-0 mt-0.5', a(accent).fg)} />
      <div className="min-w-0">
        {title && <p className={cx('font-medium', t.text)}>{title}</p>}
        {children}
      </div>
    </div>
  );
}

/**
 * Why the footer's decision cannot be pressed yet. The button is disabled and
 * the reasons are HERE, above it, before the click — on both cards. A problem
 * used to leave its button live and explain itself afterwards.
 */
export function Blocked({ label, blockers }) {
  if (!blockers.length) return null;
  return (
    <StripNote accent="amber" icon={ShieldAlert} title={`“${label}” is blocked`}>
      {blockers.map((b, i) => (
        <p key={i}>{b.text}{b.fix ? ` ${b.fix}` : ''}</p>
      ))}
    </StripNote>
  );
}

/* ------------------------------------------------------------------ *
 * The strip's controls — the ticket card's two pickers. A pill that opens a
 * menu IN the card. D25: THE VALUE IS THE CONTROL — with `valueName` the
 * closed pill shows the current value in its own colour (ValuePill, "Status:
 * Open — change") and the card prints no separate chip for it. `pillLabel`
 * remains for a pill that names an action, such as Reassign.
 * ------------------------------------------------------------------ */

export function TilePicker({ label, pillLabel, icon, value, options, onChange, columns = 3, accent = 'purple', width = 'w-80', align = 'left', valueName, emptyLabel }) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.value === value);
  return (
    <div className="relative">
      {valueName && current
        ? <ValuePill name={valueName} label={current.label} icon={current.icon || icon} dot={current.dot}
            hue={current.pillHue} filled={current.fill} open={open} onClick={() => setOpen(o => !o)} />
        : <FilterPill icon={icon} label={pillLabel || (valueName ? emptyLabel || label : current?.label || label)}
            active={!pillLabel && !valueName && !!current} open={open} onClick={() => setOpen(o => !o)} />}
      {/* `align="right"` for a pill near the card's right edge: a menu hung from
          its left would run past the card and give the body a sideways scroll. */}
      <Menu open={open} onClose={() => setOpen(false)} width={width} align={align}>
        <MenuLabel>{label}</MenuLabel>
        <div className="p-2">
          <TileGroup value={value} onChange={(v) => { onChange(v); setOpen(false); }}
            options={options} columns={columns} accent={accent} />
        </div>
      </Menu>
    </div>
  );
}

export function PeoplePicker({ label, pillLabel, people, value, onChange, noneLabel = 'Unassigned', noneHint }) {
  const [open, setOpen] = useState(false);
  const current = people.find(p => p.id === value);
  return (
    <div className="relative">
      <FilterPill icon={User} label={pillLabel || current?.name || noneLabel} active={!pillLabel && !!current} open={open}
        onClick={() => setOpen(o => !o)} />
      {/* The directory is longer than the card is tall, so the list scrolls
          inside the menu rather than stretching the card under it. */}
      <Menu open={open} onClose={() => setOpen(false)} width="w-64" className="max-h-72 overflow-y-auto">
        <MenuLabel>{label}</MenuLabel>
        <MenuItem label={noneLabel} hint={noneHint} selected={!value} onClick={() => { onChange(null); setOpen(false); }} />
        {people.map(p => (
          <MenuItem key={p.id} label={p.name} hint={joinDots([p.title, p.department])} selected={value === p.id}
            onClick={() => { onChange(p.id); setOpen(false); }} />
        ))}
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * Blocks
 * ==================================================================== */

/** A block: its name, one line of what it holds, a rule, and its own action. */
export function CardBlock({ title, note, action, anchor, children }) {
  const { t } = useTheme();
  return (
    <section id={anchor} className={cx('px-5 py-4 border-b last:border-b-0 space-y-3', t.border)}>
      <div className="flex items-center gap-2 min-w-0">
        <GroupLabel className="flex-shrink-0">{title}</GroupLabel>
        {note && <span className={cx('text-xs truncate min-w-0', t.textMuted)}>{note}</span>}
        <Divider className="flex-1 min-w-4" />
        {action && <span className="flex items-center gap-1.5 flex-shrink-0">{action}</span>}
      </div>
      {children}
    </section>
  );
}

/**
 * Read first. A block opens for writing when the reader asks — or when it has
 * become the thing in the way of the footer's decision, so what is blocking is
 * already open. It never closes itself: filling in the last empty field must
 * not shut the field the reader is typing in.
 */
export function useEditing(startOpen) {
  const [editing, setEditing] = useState(!!startOpen);
  useEffect(() => { if (startOpen) setEditing(true); }, [startOpen]);
  return [editing, setEditing];
}

/**
 * A panel that opens inside a card can open below the card's fold — the body
 * scrolls and the footer is pinned over it. This brings it into view the moment
 * it mounts, so the reader never presses a button and sees nothing happen.
 * Instant, not animated: the next press must land where the panel now is.
 */
export function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, []);
  return ref;
}

/**
 * Read, then edit: the one switch a block uses to open its own fields.
 *
 * `doneLabel` is what it says while the fields are open. A block whose fields
 * save as they change says "Done". A block that holds NOTES does not: a note is
 * saved by its own button (Phil, 2026-11-28), so this switch only leaves the
 * editor — and "Done" there would read as "saved" over text that is not.
 */
export function EditButton({ editing, onToggle, label = 'Edit', doneLabel = 'Done', accent = 'gray' }) {
  return (
    <Button variant={editing ? 'solid' : 'soft'} accent={editing ? accent : 'gray'} size="sm"
      icon={editing ? Check : Pencil} aria-pressed={editing} onClick={onToggle}>
      {editing ? doneLabel : label}
    </Button>
  );
}

/** What the switch says over a block of notes: it leaves the editor, it does not save. */
export const STOP_EDITING = 'Stop editing';

/**
 * A person named INSIDE A ROW. The name is the link to their card (PersonLink),
 * and the row is a link to something else — so a key pressed on the name must
 * not also open the row. PersonLink already keeps its click to itself.
 */
export function RowPerson({ id, name }) {
  return (
    <span onKeyDown={(e) => e.stopPropagation()}>
      <PersonLink key={id} id={id} name={name} />
    </span>
  );
}

/* WHY EVERY PersonLink ON THESE CARDS IS KEYED BY ITS ID. PersonLink looks its
 * person up with a store selector that closes over `id`, and the store hook
 * caches a selection per state object — it answers the store's change with the
 * selector from the PREVIOUS render. So when a card reassigns its owner, the
 * link went on naming (and opening) the person it named before: the avatar
 * beside it said Mike Chen and the link said Priya Raman. A key remounts the
 * link with the id, which is correct whatever the hook does. */

/** Prose as the reader meets it; a field only once they ask to write. */
export function ReadText({ value, empty = 'Not recorded.', className }) {
  const { t } = useTheme();
  const text = String(value || '').trim();
  return text
    ? <p className={cx('text-sm leading-relaxed whitespace-pre-wrap', t.text, className)}>{text}</p>
    : <p className={cx('text-sm', t.textMuted, className)}>{empty}</p>;
}

/** A number with its meaning. Not a button — it does nothing, so it does not look pressable. */
export function Figure({ icon: Icon, accent = 'gray', value, label }) {
  const { t, a } = useTheme();
  return (
    <span className={cx('inline-flex items-center gap-2 px-3 py-2 rounded-xl border', t.bgCard, t.borderLight)}>
      {Icon && <Icon size={ICON.base} className={a(accent).fg} />}
      <span className={cx('text-sm font-semibold tabular-nums', t.text)}>{value}</span>
      <span className={cx('text-xs', t.textMuted)}>{label}</span>
    </span>
  );
}

/**
 * A LINKED RECORD IS A ROW, AND THE ROW IS THE LINK.
 *
 * Always visible, always pressable, and it opens the record's card over the
 * page the reader is on. The way to take the link away sits on the same row and
 * is always visible too — following or removing a link used to be an icon that
 * only existed under a hovering mouse.
 */
export function RecordRow({ accent, icon, title, subtitle, meta, onOpen, onRemove, removeLabel = 'Remove link', missing }) {
  return (
    <ListRow
      accent={missing ? 'red' : accent}
      icon={missing ? TriangleAlert : icon}
      alert={missing}
      title={title}
      subtitle={subtitle}
      onClick={missing ? undefined : onOpen}
      meta={(meta || onRemove) ? (
        <>
          {meta}
          {onRemove && (
            <IconButton icon={X} label={removeLabel} accent="red"
              onKeyDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); onRemove(); }} />
          )}
        </>
      ) : null}
    />
  );
}

/** A chip that names a record is a link to it. */
export function LinkChip({ accent, icon, label, onOpen, children }) {
  return (
    <button aria-label={label} title={label} className="rounded-full max-w-full cursor-pointer"
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); onOpen(); }}>
      <Chip accent={accent} icon={icon}>{children}</Chip>
    </button>
  );
}

/**
 * THE PICKER IS IN THE CARD.
 *
 * Attaching a record used to open a second dialog on top of the card. This is a
 * panel inside the block it serves: search, a short list, press a row to attach
 * it. It stays open so several can be attached in a row (the search clears
 * after each, so the list is never left saying "nothing matches" about the row
 * that was just taken), and closes on Done.
 *
 * rows: [{ id, icon, accent, title, subtitle, search }] — `search` is lower case.
 */
export function InlinePicker({ accent = 'purple', title, hint, placeholder, rows, onPick, onClose, verb = 'Attach', empty = 'Nothing left to attach.', max = 6, children }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const matches = useMemo(
    () => (needle ? rows.filter(r => r.search.includes(needle)) : rows),
    [rows, needle],
  );
  const shown = matches.slice(0, max);
  const rest = matches.length - shown.length;
  const reveal = useReveal();

  /* The reader pressed "Link…" to find something, so the search is ready to type in. */
  useEffect(() => {
    const field = reveal.current && reveal.current.querySelector('input');
    if (field) field.focus({ preventScroll: true });
  }, [reveal]);

  return (
    <div ref={reveal} className={cx('rounded-xl border p-3 space-y-2', c.border, t.bgSubtle)}>
      <div className="flex items-center gap-2 min-w-0">
        <span className={cx('text-sm font-medium flex-shrink-0', t.text)}>{title}</span>
        {hint && <span className={cx('text-xs truncate min-w-0', t.textMuted)}>{hint}</span>}
        <span className="flex-1" />
        <Button variant="outline" size="xs" icon={Check} onClick={onClose}>Done</Button>
      </div>
      {children}
      <SearchInput value={q} onChange={setQ} accent={accent} placeholder={placeholder} />
      <div className={cx('rounded-lg border divide-y overflow-hidden', t.bgCard, t.borderLight, t.divideSoft)}>
        {shown.map(r => {
          const Icon = r.icon;
          return (
            <button key={r.id} onClick={() => { onPick(r.id); setQ(''); }}
              className={cx('w-full flex items-center gap-2 px-3 py-1.5 text-left transition-colors', t.bgHover)}>
              {Icon && <Icon size={ICON.base} className={cx('flex-shrink-0', a(r.accent || accent).fg)} />}
              <span className="flex-1 min-w-0">
                <span className={cx('text-sm block truncate', t.text)}>{r.title}</span>
                {r.subtitle && <span className={cx('text-[11px] block truncate', t.textMuted)}>{r.subtitle}</span>}
              </span>
              <span className={cx('text-xs font-medium flex-shrink-0', c.fg)}>{verb}</span>
            </button>
          );
        })}
        {!shown.length && (
          <p className={cx('text-xs px-3 py-3 text-center', t.textMuted)}>{needle ? 'Nothing matches that search.' : empty}</p>
        )}
      </div>
      {rest > 0 && (
        <p className={cx('text-[11px]', t.textMuted)}>{rest} more — search to narrow them.</p>
      )}
    </div>
  );
}

/* ==================================================================== *
 * Footer — Delete on the left, Close and one decision on the right.
 *
 * Delete is confirmed WHERE IT WAS ASKED: the footer becomes the confirmation,
 * and wants the record's key typed. It is the same friction as the shared
 * delete dialog without stacking a dialog on the card, and the same eight
 * characters on a change and a problem — a problem used to want its whole
 * seventy-character title.
 * ==================================================================== */

export function RecordFooter({ kind, name, cascadeNote, onDelete, note, onClose, primary, refusal }) {
  const { t } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const armed = typed.trim() === name;

  /* A delete the record cannot take (an asset model a unit still uses) says why
   * where it was asked, and offers nothing to type. Read when asked, like the note. */
  const refused = confirming && refusal ? refusal() : null;
  if (refused) {
    return (
      <>
        <p role="alert" className={cx('text-sm min-w-0 flex-1', t.text)}>This {kind} cannot be deleted. {refused}</p>
        <Button variant="outline" onClick={() => setConfirming(false)}>Keep it</Button>
      </>
    );
  }

  if (confirming) {
    /* A function is read only once the confirmation is open — a dry-run delete is not free. */
    const noteText = typeof cascadeNote === 'function' ? cascadeNote() : cascadeNote;
    return (
      <>
        <div className="min-w-0 flex-1">
          <p className={cx('text-sm', t.text)}>
            Type <strong>{name}</strong> to delete this {kind}. It cannot be undone.
          </p>
          {noteText && <p title={noteText} className={cx('text-xs truncate', t.textMuted)}>{noteText}</p>}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="w-32">
            <Input autoFocus accent="red" value={typed} placeholder={name}
              aria-label={`Type ${name} to confirm`}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && armed) onDelete(); }} />
          </div>
          <Button variant="outline" onClick={() => { setConfirming(false); setTyped(''); }}>Keep it</Button>
          <Button variant="solid" accent="red" icon={Trash2} disabled={!armed} onClick={onDelete}>Delete {kind}</Button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 min-w-0">
        <Button variant="ghost" icon={Trash2} size="sm" onClick={() => setConfirming(true)}>Delete</Button>
        {note && <span className={cx('text-xs truncate', t.textMuted)}>{note}</span>}
      </div>
      {/* No onClose: the footer stands on a page (an identity provider), not on a card. */}
      {(onClose || primary) && (
        <div className="flex gap-2 flex-shrink-0">
          {onClose && <Button variant="outline" onClick={onClose}>Close</Button>}
          {primary}
        </div>
      )}
    </>
  );
}

/* ==================================================================== *
 * IN-PLACE EDITING — the pieces every card edits with (W17.10.12)
 *
 * Written for the estate cards (Assets.jsx, batch 1) and promoted here when the
 * ticket, the task and the person card needed the same ones (batch 2): one
 * toggle, one typed value that saves on leaving the field, one label control.
 * ==================================================================== */

/** Field grids run three across. */
export function EditGrid({ children }) {
  return <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">{children}</div>;
}

/** A typed value in a draft — held in the draft until Create. */
export function DraftInput({ label, value, onChange, accent, type = 'text', required, hint, error, placeholder, autoFocus, min }) {
  return (
    <Field label={label} hint={hint} required={required} error={error}>
      <Input accent={accent} aria-label={label} type={type} value={value} placeholder={placeholder} autoFocus={autoFocus} min={min}
        onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

/**
 * THE DRAFT CARD — one frame for every draft (the five Assets drafts, batch 1;
 * a new identity provider, batch 3). The title is what has been typed; the
 * footer line says nothing is saved yet, or what is still missing; Create is
 * the one colored action and stays disabled until it can succeed. A create
 * whose write did not land says so and keeps every entry. `module` colors
 * Create with the module's gradient.
 */
export function DraftCard({ accent, icon, title, subtitle, noun, problem, touched, failed, gradient, module = 'assets', onCreate, onClose, children }) {
  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={accent}
      size="modalLg"
      icon={icon}
      title={title}
      subtitle={subtitle}
      bodyClassName="p-0"
      footer={
        <>
          <DraftNote failed={failed} problem={touched ? problem : null} noun={noun} />
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onClose}>Close</Button>
            <Button variant="grad" module={module} gradient={gradient} icon={Check} disabled={!!problem} onClick={onCreate}>
              Create {noun}
            </Button>
          </div>
        </>
      }
    >
      <div className="px-5 py-4">
        <EditGrid>{children}</EditGrid>
      </div>
    </Modal>
  );
}

function DraftNote({ failed, problem, noun }) {
  const { t } = useTheme();
  if (failed) return <span role="alert" className={cx('text-xs min-w-0 truncate', t.text)}>{failed}</span>;
  return <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>{problem || `Nothing is saved until you create the ${noun}.`}</span>;
}

/** Edit details / Done — the neutral outline: the card's one colored action is its footer's. */
export function EditToggle({ editing, onToggle, label = 'Edit details', ariaLabel }) {
  return (
    <Button size="xs" variant="outline" icon={editing ? Check : PencilLine} aria-pressed={editing}
      aria-label={ariaLabel ? (editing ? 'Done' : ariaLabel) : undefined} onClick={onToggle}>
      {editing ? 'Done' : label}
    </Button>
  );
}

/**
 * A value that can be changed, shown once: a dropdown showing the value
 * (`ValuePill`), a status filled in its color. The pick is the save.
 * Written for the estate cards (Assets.jsx); promoted here in W17.10.16 when a
 * draft proposal's company, contact and owner needed the same control.
 */
export function ValueField({ label, value, items, onPick, accent, required, hint, placeholder = 'Not set' }) {
  const [open, setOpen] = useState(false);
  const current = items.find(i => i.value === value) || null;
  return (
    <Field label={label} hint={hint} required={required}>
      <div className="relative">
        <ValuePill name={label} label={current ? current.label : placeholder} icon={current?.icon}
          hue={current?.hue} filled={!!current?.hue} open={open} onClick={() => setOpen(o => !o)} className="w-full" />
        <Menu open={open} onClose={() => setOpen(false)} width="w-72">
          <MenuLabel>{label}</MenuLabel>
          <div className="max-h-72 overflow-y-auto">
            {items.map(i => (
              <MenuItem key={String(i.value)} icon={i.icon} label={i.label} hint={i.hint} accent={accent}
                selected={i.value === value} onClick={() => { setOpen(false); onPick(i.value); }} />
            ))}
          </div>
        </Menu>
      </div>
    </Field>
  );
}

/** A count with a button either side. No typing, no native control. (From Assets.jsx, W17.10.16.) */
export function Stepper({ value, onChange, min = 1, fewer, more }) {
  const { t } = useTheme();
  const btn = cx('p-1.5 rounded-md transition-colors', t.bgHover, t.textSecondary);
  return (
    <span className={cx('inline-flex items-center rounded-lg border flex-shrink-0', t.bgInput, t.borderLight)}>
      <button aria-label={fewer} title={fewer} disabled={value <= min}
        className={cx(btn, value <= min && 'opacity-40 cursor-not-allowed')}
        onClick={() => value > min && onChange(value - 1)}>
        <Minus size={ICON.sm} />
      </button>
      <span className={cx('text-xs font-medium tabular-nums min-w-7 text-center', t.text)}>{value}</span>
      <button aria-label={more} title={more} className={btn} onClick={() => onChange(value + 1)}>
        <Plus size={ICON.sm} />
      </button>
    </span>
  );
}

function numberOrNull(v) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * A typed value on a record that exists — saved when the reader leaves the
 * field (or presses Enter), never per keystroke. A value that cannot be saved
 * says so in words and keeps what was typed; the record keeps its old value.
 * `multiline` is a text area: Enter makes a new line and ⌘↵ saves.
 */
export function CommitInput({ label, value, onCommit, onRefuse, accent, type = 'text', required, hint, placeholder, validate, min, multiline, rows = 4, autoFocus, selectOnFocus, hideLabel, className }) {
  const shown = value == null ? '' : String(value);
  const [text, setText] = useState(shown);
  const [error, setErrorState] = useState(null);
  /* `onRefuse` hears every refusal and every clear, so a card can keep the
   * field open while it says why (a Done pressed on an empty title). */
  const setError = (why) => { setErrorState(why); if (onRefuse) onRefuse(why); };
  useEffect(() => { setText(shown); setErrorState(null); }, [shown]);
  const commit = () => {
    const raw = text.trim();
    if (raw === shown.trim()) { setError(null); return; }
    if (required && !raw) { setError(`${label} cannot be empty. Not saved.`); return; }
    const next = type === 'number' ? numberOrNull(raw) : (raw || null);
    if (type === 'number' && raw && next == null) { setError('Enter a number. Not saved.'); return; }
    if (type === 'number' && next != null && min != null && next < min) { setError(`At least ${min}. Not saved.`); return; }
    const problem = validate ? validate(next) : null;
    if (problem) { setError(`${problem} Not saved.`); return; }
    setError(null);
    onCommit(next);
  };
  return (
    <Field label={hideLabel ? null : label} hint={hint} required={hideLabel ? false : required} error={error} className={className}>
      {multiline ? (
        <Textarea accent={accent} aria-label={label} rows={rows} value={text} placeholder={placeholder} autoFocus={autoFocus}
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') e.currentTarget.blur(); }} />
      ) : (
        <Input accent={accent} aria-label={label} type={type} value={text} placeholder={placeholder} min={min} autoFocus={autoFocus}
          onFocus={selectOnFocus ? (e) => e.target.select() : undefined}
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      )}
    </Field>
  );
}

const norm = (s) => String(s ?? '').trim().toLowerCase();

/**
 * LABELS AND TAGS — one control for a ticket's labels and a task's tags.
 *
 * Every chip can be removed where it stands; one "Add" opens a short list of
 * the words already in use on records of the same kind, and a word typed that
 * is not on it is added as it is. There is no separate place to manage the
 * list: a word is in use because a record carries it.
 */
export function LabelEditor({ items = [], offered = [], onChange, accent = 'gray', icon, noun = 'label' }) {
  const { t } = useTheme();
  const pop = usePopup();
  const [query, setQuery] = useState('');
  const have = new Set(items.map(norm));
  const q = norm(query);
  const choices = [...new Set(offered.filter(Boolean).map(String))]
    .filter(x => !have.has(norm(x)) && (!q || norm(x).includes(q)))
    .sort((x, y) => x.localeCompare(y))
    .slice(0, 8);
  const exact = q && ([...offered, ...items].some(x => norm(x) === q));
  const close = () => { setQuery(''); pop.close(); };
  const add = (word) => {
    const w = String(word).trim();
    if (!w || have.has(norm(w))) { close(); return; }
    onChange([...items, w]);
    close();
  };
  const remove = (word) => onChange(items.filter(x => x !== word));

  return (
    <span className="inline-flex items-center gap-1 flex-wrap min-w-0">
      {items.map(x => (
        <Chip key={x} accent={accent} icon={icon} title={String(x)} onRemove={() => remove(x)} removeLabel={`Remove ${noun} ${x}`}>
          {String(x)}
        </Chip>
      ))}
      <span className="relative" ref={pop.ref}>
        <button type="button" onClick={pop.toggle} aria-expanded={pop.open} aria-haspopup="menu" aria-label={`Add a ${noun}`}
          title={`Add a ${noun}`}
          className={cx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border border-dashed transition-colors',
            t.borderLight, t.textSecondary, t.bgHover)}>
          <Plus size={ICON.xs} className="flex-shrink-0" />
          {items.length ? null : `Add ${noun}`}
        </button>
        <FloatMenu open={pop.open} anchorRef={pop.ref} width={240}>
          <MenuLabel>{`Add a ${noun}`}</MenuLabel>
          <div className="px-2 pb-1">
            <Input autoFocus accent={accent} aria-label={`Find or type a ${noun}`} value={query}
              placeholder={`Find or type a ${noun}`}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') add(choices.find(x => norm(x) === q) || (exact ? '' : query) || choices[0] || '');
                if (e.key === 'Escape') close();
              }} />
          </div>
          {q && !exact && (
            <MenuItem icon={Plus} accent={accent} label={`Add “${query.trim()}”`} onClick={() => add(query)} />
          )}
          {choices.map(x => (
            <MenuItem key={x} icon={icon} accent={accent} label={x} onClick={() => add(x)} />
          ))}
          {!choices.length && !q && (
            <p className={cx('px-3 py-2 text-xs', t.textMuted)}>{`Type a new ${noun}.`}</p>
          )}
        </FloatMenu>
      </span>
    </span>
  );
}
