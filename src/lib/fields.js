/**
 * Custom fields — the one place that knows what a field is, where it is placed,
 * and whether a record may close (round three, W17.12, 2026-12-04).
 *
 * Phil's picks (docs/decisions.md, 2026-12-04): the common eight types; tickets,
 * changes, units, licenses, agreements, tasks, people and companies carry them;
 * a field is defined once and shared; it sits with the card's facts, marked
 * "custom"; "if it is editable that it can be changed"; and "It should be
 * administrator toggled when added in the configuration panel to be required or
 * not" — required means staff cannot close or resolve the record while it is
 * empty. It never stops a requester on the portal.
 *
 * The model (src/store/schema.js): `fieldDefs` hold the definitions,
 * `fieldPlacements` say which card kind and which section each shows in and in
 * what order, and values live on the record as `record.custom[key]`.
 *
 * Every function that reads takes the state (or the collections) it reads, so
 * this file is plain functions a test can call. The writes are `with…` functions
 * that return the collections to replace; the caller hands them to `update()`.
 */

import { getState } from '../store/store.js';

/** The eight types, in the order a picker offers them. Names follow the form builder's. */
export const FIELD_TYPES = [
  { value: 'text',        label: 'Text',            hint: 'One line' },
  { value: 'longtext',    label: 'Long text',       hint: 'Several lines' },
  { value: 'number',      label: 'Number',          hint: 'A count or an amount' },
  { value: 'date',        label: 'Date',            hint: 'A day' },
  { value: 'choice',      label: 'Single choice',   hint: 'One from a list' },
  { value: 'multichoice', label: 'Multiple choice', hint: 'Any from a list' },
  { value: 'yesno',       label: 'Yes / no',        hint: 'Yes or no' },
  { value: 'person',      label: 'Person',          hint: 'Someone in the directory' },
];
export const TYPE_LABEL = Object.fromEntries(FIELD_TYPES.map(x => [x.value, x.label]));
export const hasChoices = (type) => type === 'choice' || type === 'multichoice';

/**
 * The kinds of record that can carry a field this round (F2 B), with the word a
 * person reads for them. `license` is a software asset: the `asset` card shows it
 * with its own sections, so it is placed separately from a unit.
 */
export const CARRYING_KINDS = {
  ticket:   { one: 'ticket',    many: 'Tickets' },
  change:   { one: 'change',    many: 'Changes' },
  asset:    { one: 'unit',      many: 'Units' },
  license:  { one: 'license',   many: 'Licenses' },
  contract: { one: 'agreement', many: 'Agreements' },
  task:     { one: 'task',      many: 'Tasks' },
  person:   { one: 'person',    many: 'People' },
  company:  { one: 'company',   many: 'Companies' },
};
export const canCarry = (kind) => !!CARRYING_KINDS[kind];

/** Where each carrying kind's records live, for counting values. People are three collections. */
const COLLECTIONS = {
  ticket: ['tickets'], change: ['changes'], asset: ['assets'], license: ['assets'],
  contract: ['contracts'], task: ['tasks'], person: ['directory', 'contacts'], company: ['organizations'],
};

/** The placement kind for a record opened as `cardKind`: a software asset is a license. */
export function placementKind(cardKind, record) {
  if (cardKind === 'asset' && record?.kind === 'software') return 'license';
  return cardKind;
}

/** Records of a placement kind, from the state. */
export function recordsOf(state, kind) {
  const all = (COLLECTIONS[kind] || []).flatMap(k => state?.[k] || []);
  if (kind === 'asset') return all.filter(r => r.kind !== 'software');
  if (kind === 'license') return all.filter(r => r.kind === 'software');
  return all;
}

/* ------------------------------------------------------------------ *
 * Reading
 * ------------------------------------------------------------------ */

const byOrder = (x, y) => (x.order ?? 0) - (y.order ?? 0);

/** The live (not archived) fields placed in one section of one kind, in order: [{ def, placement }]. */
export function fieldsIn(state, kind, sectionId) {
  const defs = new Map((state?.fieldDefs || []).map(d => [d.id, d]));
  return (state?.fieldPlacements || [])
    .filter(p => p.kind === kind && p.sectionId === sectionId)
    .sort(byOrder)
    .map(p => ({ def: defs.get(p.fieldId), placement: p }))
    .filter(x => x.def && !x.def.archived);
}

/** Every placement on a kind, archived fields included, with its definition: [{ def, placement }]. */
export function placementsOn(state, kind) {
  const defs = new Map((state?.fieldDefs || []).map(d => [d.id, d]));
  return (state?.fieldPlacements || [])
    .filter(p => p.kind === kind)
    .sort(byOrder)
    .map(p => ({ def: defs.get(p.fieldId), placement: p }))
    .filter(x => x.def);
}

/** The kinds a field is placed on. */
export function kindsOf(state, fieldId) {
  return [...new Set((state?.fieldPlacements || []).filter(p => p.fieldId === fieldId).map(p => p.kind))];
}

/** True when a value counts as filled in for its type. */
export function isFilled(def, value) {
  if (value === undefined || value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim() !== '';
  if (typeof value === 'number') return Number.isFinite(value);
  return typeof value === 'boolean';
}

/** A record's value for a field. */
export const valueOf = (record, def) => record?.custom?.[def.key];

/** How many records of each kind hold a value for a field: { kind: n }. Archived values still count. */
export function usage(state, def) {
  const out = {};
  for (const kind of kindsOf(state, def.id)) {
    out[kind] = recordsOf(state, kind).filter(r => isFilled(def, valueOf(r, def))).length;
  }
  return out;
}

/** True once any record anywhere holds a value — then the key may not change. */
export function inUse(state, def) {
  return Object.keys(COLLECTIONS).some(kind => recordsOf(state, kind).some(r => isFilled(def, valueOf(r, def))));
}

/** A value as a person reads it. `personName(id)` names a person field's value. */
export function showValue(def, value, personName = (id) => id) {
  if (!isFilled(def, value)) return '';
  switch (def.type) {
    case 'multichoice': return [].concat(value).join(', ');
    case 'yesno': return value ? 'Yes' : 'No';
    case 'person': return personName(value) || String(value);
    case 'date': {
      const d = new Date(`${value}T00:00:00`);
      return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    default: return String(value);
  }
}

/**
 * The required fields placed on a record's kind that it has left empty, by name.
 * `kind` may be the card kind; a software asset is read as a license.
 */
export function missingRequired(state, kind, record) {
  const k = placementKind(kind, record);
  const seen = new Set();
  const out = [];
  for (const { def } of placementsOn(state, k)) {
    if (def.archived || !def.required || seen.has(def.id)) continue;
    seen.add(def.id);
    if (!isFilled(def, valueOf(record, def))) out.push(def.name);
  }
  return out;
}

/**
 * May staff close or resolve this record? `{ ok, missing }` — `ok` is false, and
 * `missing` lists the field names, while a required field placed on its kind is
 * empty. A requester on the portal is never stopped (F6): pass `{ portal: true }`.
 * The state defaults to the store's; pass `{ state }` to ask about another.
 */
export function canClose(kind, record, { state = getState(), portal = false } = {}) {
  if (portal || !record) return { ok: true, missing: [] };
  const missing = missingRequired(state, kind, record);
  return { ok: missing.length === 0, missing };
}

/** "Cost center is required to close." / "Cost center and Owner are required to close." */
export function missingSentence(missing) {
  if (!missing?.length) return '';
  const names = missing.length === 1 ? missing[0]
    : `${missing.slice(0, -1).join(', ')} and ${missing[missing.length - 1]}`;
  return `${names} ${missing.length === 1 ? 'is' : 'are'} required to close.`;
}

/* ------------------------------------------------------------------ *
 * Writing — each returns the collections to replace
 * ------------------------------------------------------------------ */

/**
 * Why a name cannot be saved, or null. A field needs a name, and two active
 * fields may not share one (compared trimmed, without regard to case): two
 * fields with one name cannot be told apart on a card. `exceptId` is the field
 * being renamed. Archived fields do not count.
 */
export function nameProblem(state, name, exceptId = null) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return 'A field needs a name';
  const clash = (state?.fieldDefs || []).find(d => d.id !== exceptId && !d.archived
    && String(d.name || '').trim().toLowerCase() === trimmed.toLowerCase());
  return clash ? `Another field is already called ${clash.name.trim()}` : null;
}

/** A key from a name: lower-case words joined by underscores, unique among `taken`. */
export function keyFromName(name, taken = []) {
  const base = String(name || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'field';
  const used = new Set(taken);
  let key = base;
  for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
  return key;
}

/**
 * Add a field to one section of one kind, at `position` among that section's
 * fields (0 first; past the end means last). `field` is either `{ fieldId }` —
 * an existing definition — or a new one `{ name, type, choices, help, required }`.
 * Save writes the definition and the placement together.
 */
export function withAddedField(state, { kind, sectionId, position, field, ids }) {
  let fieldDefs = state.fieldDefs || [];
  let fieldId = field.fieldId;
  if (!fieldId) {
    const problem = nameProblem(state, field.name);
    if (problem) throw new Error(problem);           // refused: nothing is returned to write
    fieldId = ids.fieldId;
    const type = FIELD_TYPES.some(x => x.value === field.type) ? field.type : 'text';
    fieldDefs = [...fieldDefs, {
      id: fieldId,
      key: keyFromName(field.name, fieldDefs.map(d => d.key)),
      name: String(field.name || '').trim(),
      type,
      choices: hasChoices(type) ? (field.choices || []).map(c => String(c).trim()).filter(Boolean) : [],
      help: String(field.help || '').trim(),
      required: !!field.required,
      archived: false,
    }];
  }
  const fieldPlacements = withPlacedAt(state.fieldPlacements || [], { id: ids.placementId, fieldId, kind, sectionId }, position);
  return { fieldDefs, fieldPlacements };
}

/** Put a placement at `position` in its section and renumber the section 0…n. */
function withPlacedAt(placements, placement, position) {
  const others = placements.filter(p => p.id !== placement.id);
  const section = others.filter(p => p.kind === placement.kind && p.sectionId === placement.sectionId).sort(byOrder);
  const at = Math.max(0, Math.min(position ?? section.length, section.length));
  section.splice(at, 0, placement);
  const order = new Map(section.map((p, i) => [p.id, i]));
  const rest = others.filter(p => !(p.kind === placement.kind && p.sectionId === placement.sectionId));
  const moved = section.map(p => ({ ...p, order: order.get(p.id) }));
  return [...rest, ...moved];
}

/**
 * Move a placement to `sectionId` at `position` (0 first) — the one write behind
 * drag-and-drop and Move up / Move down. Both sections are renumbered.
 */
export function withMovedPlacement(state, placementId, sectionId, position) {
  const placements = state.fieldPlacements || [];
  const p = placements.find(x => x.id === placementId);
  if (!p) return { fieldPlacements: placements };
  const from = p.sectionId;
  let next = withPlacedAt(placements, { ...p, sectionId }, position);
  if (from !== sectionId) {
    const left = next.filter(x => x.kind === p.kind && x.sectionId === from).sort(byOrder);
    const order = new Map(left.map((x, i) => [x.id, i]));
    next = next.map(x => (order.has(x.id) ? { ...x, order: order.get(x.id) } : x));
  }
  return { fieldPlacements: next };
}

/** Change a definition. The key is never part of a patch: it never changes once a value exists. */
export function withPatchedField(state, fieldId, patch) {
  const { key, id, ...rest } = patch || {};       // eslint-disable-line no-unused-vars
  if ('name' in rest) {
    const problem = nameProblem(state, rest.name, fieldId);
    if (problem) throw new Error(problem);           // refused: the stored name stays
    rest.name = String(rest.name).trim();
  }
  if (rest.archived === false) {
    const def = (state.fieldDefs || []).find(d => d.id === fieldId);
    const problem = def && nameProblem(state, def.name, fieldId);
    if (problem) throw new Error(`${problem} — rename one before restoring this`);
  }
  if (rest.choices) rest.choices = rest.choices.map(c => String(c).trim()).filter(Boolean);
  return { fieldDefs: (state.fieldDefs || []).map(d => (d.id === fieldId ? { ...d, ...rest } : d)) };
}

/** Take a field off one kind. Its values stay on the records; only where it shows changes. */
export function withRemovedPlacement(state, placementId) {
  return { fieldPlacements: (state.fieldPlacements || []).filter(p => p.id !== placementId) };
}

/** A record's `custom` with one value set; an empty value removes the key. */
export function withValue(record, def, value) {
  const custom = { ...(record?.custom || {}) };
  if (isFilled(def, value)) custom[def.key] = value;
  else delete custom[def.key];
  return custom;
}
