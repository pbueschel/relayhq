import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useTheme, cx, Chip, Input, Textarea, Select, Button } from '@/ds';
import { useStore } from '@/store/store.js';
import { PersonLink } from '@/components/PersonLink.jsx';
import { offerable, statusLabel } from '@/lib/people.js';
import {
  fieldsIn, placementKind, isFilled, valueOf, withValue, showValue, canClose,
} from '@/lib/fields.js';

/**
 * CustomFieldSlot — the custom fields placed in one section of a card (W17.12).
 *
 *   <CustomFieldSlot kind="change" record={raw} sectionId="window"
 *     onChange={(patch) => patchChange(raw.id, patch)} editing={editing} />
 *
 * Phil (F4 A): custom fields sit with the card's facts, after the built-in ones,
 * marked "custom"; *"if it is editable that it can be changed"*. So:
 *
 *   - `kind` is the card kind; a software asset is read as a license.
 *   - `sectionId` is an id from the card's sections file (src/config/sections/).
 *   - `onChange(patch)` receives `{ custom }` — the record's whole `custom` object
 *     with the one value changed — to write as you would any property. Leave it
 *     out where the record cannot be edited (a read-only grant, the portal): the
 *     values then show as plain text.
 *   - `editing` — pass the section's own edit switch where it has one. While it is
 *     on, every field shows its control, empty ones included. Leave it undefined
 *     where the section has no switch: a filled field is changed by pressing its
 *     value, and the slot offers its own "Fill in N empty custom fields".
 *   - An empty field shows only while editing — except a REQUIRED empty field,
 *     which always shows, saying "Required".
 *   - `bare` renders the cells alone, for a section that already has a grid they
 *     should sit in; otherwise the slot brings its own two- or three-column grid.
 *
 * Nothing renders when no field is placed in the section.
 */

const selectDefs = s => s.fieldDefs;
const selectPlacements = s => s.fieldPlacements;
const selectDirectory = s => s.directory;

export function CustomFieldSlot({ kind, record, sectionId, onChange, editing, accent = 'purple', bare = false, className, locked = null }) {
  const { t } = useTheme();
  const fieldDefs = useStore(selectDefs);
  const fieldPlacements = useStore(selectPlacements);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(null);
  if (!record) return null;

  const items = fieldsIn({ fieldDefs, fieldPlacements }, placementKind(kind, record), sectionId);
  if (!items.length) return null;

  const editable = typeof onChange === 'function';
  const selfManaged = editing === undefined;
  const showAll = editable && (editing === true || (selfManaged && open));
  const filled = (def) => isFilled(def, valueOf(record, def));
  const visible = items.filter(({ def }) => showAll || filled(def) || def.required);
  /* `locked` (F5, m-users): { [def.key]: 'why it cannot change here' }. A locked field is
   * shown read-only with its reason and is never offered by "Fill in N". */
  const lockOf = (def) => (locked && locked[def.key]) || null;
  const hidden = items.filter(({ def }) => !lockOf(def)).length - visible.filter(({ def }) => !lockOf(def)).length;
  if (!visible.length && !(editable && selfManaged && hidden)) return null;

  /* The lock is checked where the patch is made: a locked value is never written through the slot. */
  const set = (def, value) => { if (lockOf(def)) return; onChange({ custom: withValue(record, def, value) }); };

  const cells = visible.map(({ def }) => (
    <CustomFact key={def.id} def={def} value={valueOf(record, def)} accent={accent}
      editable={editable && !lockOf(def)}
      lock={lockOf(def)}
      control={showAll || active === def.id}
      onOpen={() => setActive(def.id)}
      onDone={() => setActive(null)}
      onSet={(v) => set(def, v)} />
  ));

  const toggle = editable && selfManaged && (hidden > 0 || open) && (
    <div className={cx(bare ? 'col-span-full' : '', 'flex')}>
      <button type="button" onClick={() => { setOpen(v => !v); setActive(null); }}
        className={cx('text-xs underline decoration-dotted underline-offset-2 rounded', t.textSecondary)}>
        {open ? 'Done with custom fields'
          : `Fill in ${hidden} empty custom field${hidden === 1 ? '' : 's'}`}
      </button>
    </div>
  );

  if (bare) return <>{cells}{toggle}</>;
  return (
    <div className={cx('space-y-2', className)} data-relayhq-custom-slot={sectionId}>
      {cells.length > 0 && <div className="grid gap-3 grid-cols-2 @xl:grid-cols-3">{cells}</div>}
      {toggle}
    </div>
  );
}

/** "Custom" — what tells a reader this fact came from Configuration. */
function CustomMark() {
  const { t } = useTheme();
  return (
    <span className={cx('text-[9px] font-semibold uppercase tracking-wider px-1 rounded border', t.borderLight, t.textMuted)}>
      custom
    </span>
  );
}

/** One custom fact: its name, the "custom" mark, and the value or its control. */
function CustomFact({ def, value, editable, control, accent, onOpen, onDone, onSet, lock = null }) {
  const { t } = useTheme();
  const has = isFilled(def, value);
  return (
    <div className="min-w-0" data-relayhq-custom-field={def.key}>
      <p className={cx('flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider mb-0.5', t.textMuted)}>
        <span className="truncate">{def.name}</span>
        <CustomMark />
        {lock && <Lock size={10} aria-label={lock} className="flex-shrink-0" />}
      </p>
      {editable && control ? (
        <>
          <FieldControl def={def} value={value} accent={accent} onSet={onSet} onDone={onDone} />
          {def.help && <p className={cx('text-[11px] mt-1', t.textMuted)}>{def.help}</p>}
        </>
      ) : editable ? (
        <button type="button" onClick={onOpen} aria-label={`Change ${def.name}`} title={def.help || `Change ${def.name}`}
          className={cx('text-sm font-medium text-left max-w-full truncate rounded underline-offset-2 hover:underline', t.text)}>
          {has ? <ValueText def={def} value={value} /> : <RequiredMark />}
        </button>
      ) : (
        <div className={cx('text-sm font-medium truncate', t.text)}>
          {has ? <ValueText def={def} value={value} /> : def.required ? <RequiredMark /> : null}
        </div>
      )}
      {editable && control && def.required && !has && <div className="mt-1"><RequiredMark /></div>}
      {lock && <p className={cx('text-[11px] mt-0.5', t.textMuted)}>{lock}</p>}
    </div>
  );
}

function RequiredMark() {
  return <Chip accent="amber">Required</Chip>;
}

function ValueText({ def, value }) {
  if (def.type === 'person') return <PersonLink key={value} id={value} />;
  return <>{showValue(def, value)}</>;
}

/** The control for a field's type. Every change is written at once, like any other property. */
function FieldControl({ def, value, accent, onSet, onDone }) {
  const { t, a } = useTheme();
  const directory = useStore(selectDirectory);
  const label = def.name;
  const keys = (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && def.type !== 'longtext')) { e.stopPropagation(); onDone(); } };

  switch (def.type) {
    case 'longtext':
      return <Textarea accent={accent} rows={3} aria-label={label} value={value || ''} onKeyDown={keys}
        onChange={(e) => onSet(e.target.value)} />;
    case 'number':
      return <Input accent={accent} type="number" aria-label={label} value={value ?? ''} onKeyDown={keys}
        onChange={(e) => onSet(e.target.value === '' ? null : Number(e.target.value))} />;
    case 'date':
      return <Input accent={accent} type="date" aria-label={label} value={value || ''} onKeyDown={keys}
        onChange={(e) => onSet(e.target.value)} />;
    case 'choice':
      return (
        <Select accent={accent} aria-label={label} value={value || ''} placeholder="Not set"
          options={(def.choices || []).map(c => ({ value: c, label: c }))}
          onChange={(e) => { onSet(e.target.value); onDone(); }} />
      );
    case 'yesno':
      return (
        <Select accent={accent} aria-label={label} value={value === true ? 'yes' : value === false ? 'no' : ''} placeholder="Not set"
          options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
          onChange={(e) => { onSet(e.target.value === '' ? null : e.target.value === 'yes'); onDone(); }} />
      );
    case 'person': {
      const people = offerable(directory || [], [value]);
      return (
        <Select accent={accent} aria-label={label} value={value || ''} placeholder="Nobody"
          options={people.map(p => ({ value: p.id, label: statusLabel(p) ? `${p.name} (${statusLabel(p).toLowerCase()})` : p.name }))}
          onChange={(e) => { onSet(e.target.value || null); onDone(); }} />
      );
    }
    case 'multichoice': {
      const chosen = [].concat(value || []);
      const flip = (c) => onSet(chosen.includes(c) ? chosen.filter(x => x !== c) : [...chosen, c]);
      return (
        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label={label}>
          {(def.choices || []).map(c => {
            const on = chosen.includes(c);
            return (
              <button key={c} type="button" aria-pressed={on} onClick={() => flip(c)}
                className={cx('px-2 py-0.5 rounded-full text-xs border transition-colors',
                  on ? cx(a(accent).soft, a(accent).borderStrong, t.text) : cx(t.borderLight, t.textSecondary, t.bgHover))}>
                {c}
              </button>
            );
          })}
          <Button size="xs" variant="ghost" onClick={onDone}>Done</Button>
        </div>
      );
    }
    default:
      return <Input accent={accent} aria-label={label} value={value || ''} onKeyDown={keys}
        onChange={(e) => onSet(e.target.value)} />;
  }
}

/**
 * `canClose` for a card: re-asked whenever the fields or the record change.
 * `{ ok, missing }` — see src/lib/fields.js. Pass `{ portal: true }` on the portal.
 */
export function useCanClose(kind, record, { portal = false } = {}) {
  const fieldDefs = useStore(selectDefs);
  const fieldPlacements = useStore(selectPlacements);
  return canClose(kind, record, { state: { fieldDefs, fieldPlacements }, portal });
}

/**
 * A blocked close, the same on every card (W17.17). `useCanClose` plus a count
 * of refused presses: `tryClose()` is true when the close may go on, and
 * otherwise changes nothing but the count, which `CloseBlockedLine` answers by
 * coming into view. The closing control itself is never disabled for this.
 *
 *   const block = useCloseBlock('task', task);
 *   onClick={() => { if (block.tryClose()) complete(); }}
 *   <CloseBlockedLine block={block} />
 */
export function useCloseBlock(kind, record, opts) {
  const check = useCanClose(kind, record, opts);
  const [presses, setPresses] = useState(0);
  const tryClose = () => {
    if (check.ok) return true;
    setPresses(n => n + 1);
    return false;
  };
  return { ...check, presses, tryClose };
}

export { CloseBlockedLine } from '@/components/CloseBlockedLine.jsx';
