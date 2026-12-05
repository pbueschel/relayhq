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

/* TWO NAMES (Phil, 2026-12-05): *"Maybe we do two field names. One being canonical
 * name with a suggestion of blade_form_field and then display name."*
 *
 *   - The CANONICAL name is `key`: what a record stores the value under and what a
 *     report or an export tracks. Unique across the whole instance, archived fields
 *     included (their values still sit under it), lower-case letters, digits and
 *     underscores. Suggested as <sidebar item>_<card kind>_<display name>, e.g.
 *     `workspace_ticket_priority`. Fixed once any record holds a value under it.
 *   - The DISPLAY name is `name`: what a person reads on the card. It may repeat
 *     across kinds of record — "Priority" on tickets and a different "Priority" on
 *     units are two fields with two canonical names — but never twice on one kind
 *     of card, where the two could not be told apart.
 */

const KEY_SHAPE = /^[a-z][a-z0-9_]*$/;

/** Lower-case words joined by underscores. */
export function slug(text) {
  return String(text || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

/** The suggested canonical name: <sidebar item>_<card kind>_<display name>, unique among the fields. */
export function suggestKey(state, moduleId, kind, displayName) {
  const base = [slug(moduleId), slug(kind), slug(displayName) || 'field'].filter(Boolean).join('_');
  const used = new Set((state?.fieldDefs || []).map(d => d.key));
  let key = base;
  for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
  return key;
}

/** Why a canonical name cannot be used, or null. `exceptId` is the field that already has it. */
export function keyProblem(state, key, exceptId = null) {
  const k = String(key ?? '').trim();
  if (!k) return 'A field needs a canonical name';
  if (!KEY_SHAPE.test(k)) return 'A canonical name is lower-case letters, digits and underscores, starting with a letter';
  const clash = (state?.fieldDefs || []).find(d => d.id !== exceptId && d.key === k);
  return clash ? `Another field already uses the canonical name ${k}` : null;
}

/**
 * Why a display name cannot be used, or null. It must not be empty, and no other
 * active field on any of `kinds` may be called the same (trimmed, without regard
 * to case). `kinds` defaults to every kind the field `exceptId` is placed on.
 */
export function nameProblem(state, name, exceptId = null, kinds = null) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return 'A field needs a name';
  const on = new Set(kinds || (exceptId ? kindsOf(state, exceptId) : []));
  const same = (d) => String(d.name || '').trim().toLowerCase() === trimmed.toLowerCase();
  for (const d of state?.fieldDefs || []) {
    if (d.id === exceptId || d.archived || !same(d)) continue;
    const shared = kindsOf(state, d.id).find(k => on.has(k));
    if (shared) return `Another field on ${(CARRYING_KINDS[shared]?.many || shared).toLowerCase()} is already called ${d.name.trim()}`;
  }
  return null;
}

/** A key from a name: lower-case words joined by underscores, unique among `taken`. */
export function keyFromName(name, taken = []) {
  const base = slug(name) || 'field';
  const used = new Set(taken);
  let key = base;
  for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
  return key;
}

/**
 * Add a field to one section of one kind, at `position` among that section's
 * fields (0 first; past the end means last). `field` is either `{ fieldId }` —
 * an existing definition — or a new one `{ name, key, type, choices, help, required }`
 * (`key` is the canonical name; left out, it is generated from the name).
 * Save writes the definition and the placement together.
 */
export function withAddedField(state, { kind, sectionId, position, field, ids }) {
  let fieldDefs = state.fieldDefs || [];
  let fieldId = field.fieldId;
  if (!fieldId) {
    const key = field.key == null ? keyFromName(field.name, fieldDefs.map(d => d.key)) : String(field.key).trim();
    const problem = nameProblem(state, field.name, null, [kind]) || keyProblem(state, key);
    if (problem) throw new Error(problem);           // refused: nothing is returned to write
    fieldId = ids.fieldId;
    const type = FIELD_TYPES.some(x => x.value === field.type) ? field.type : 'text';
    fieldDefs = [...fieldDefs, {
      id: fieldId,
      key,
      name: String(field.name || '').trim(),
      type,
      choices: hasChoices(type) ? (field.choices || []).map(c => String(c).trim()).filter(Boolean) : [],
      help: String(field.help || '').trim(),
      required: !!field.required,
      archived: false,
    }];
  }
  else {
    const def = fieldDefs.find(d => d.id === fieldId);
    const problem = !def ? 'That field no longer exists'
      : nameProblem(state, def.name, fieldId, [kind])
        || ((state.fieldPlacements || []).some(p => p.fieldId === fieldId && p.kind === kind) ? `${def.name} is already on this card` : null);
    if (problem) throw new Error(problem);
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

/**
 * Change a definition. Refused (it throws, so nothing is written) for an empty or
 * clashing display name, and for a canonical name that is malformed, taken, or on a
 * field a record already holds a value under.
 */
export function withPatchedField(state, fieldId, patch) {
  const { id, ...rest } = patch || {};             // eslint-disable-line no-unused-vars
  const current = (state.fieldDefs || []).find(d => d.id === fieldId);
  if ('key' in rest) {
    rest.key = String(rest.key ?? '').trim();
    if (current && rest.key !== current.key) {
      if (inUse(state, current)) throw new Error('The canonical name cannot change: records hold values under it');
      const problem = keyProblem(state, rest.key, fieldId);
      if (problem) throw new Error(problem);
    }
  }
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
