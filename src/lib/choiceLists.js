/**
 * Lists of choices (W17.10.12.3) — ticket labels, task tags, departments and
 * job functions, managed on Configuration beside the card that uses each.
 *
 * HOW EACH IS STORED (found, not invented):
 *   - ticket labels, task tags and departments were only ever words on records
 *     (`ticket.labels`, `task.tags`, `person.department`). There was no list.
 *     The managed list is the words in use PLUS any added on Configuration and
 *     not used yet, which are kept in `settings.lists[kind]`.
 *   - job functions are a collection (`jobFunctions`, `{ id, label }`) that
 *     people, courses and curricula name by id. Renaming changes the label once.
 *
 * Rename rewrites every record that carries the word, and the rules, approval
 * policies and workflows that test for it, in ONE store write. Delete goes
 * through `deleteRecord` (src/lib/deleteRecord.js), which asks `planValueDelete`
 * here. Both are refused, in one sentence, for a department a directory
 * supplies: the next sync would put the old word back.
 */

import { managerOfField } from './identity.js';

const PEOPLE = ['directory', 'agents', 'contacts'];

/* kind → how the list is stored and who carries it. */
export const CHOICE_LISTS = {
  ticketlabel: {
    title: 'Ticket labels', noun: 'label', card: 'ticket',
    carriers: [{ collection: 'tickets', field: 'labels', many: true }],
    counted: [['tickets', 'ticket', 'tickets']],
    condField: 'ticket.labels', actionType: 'add_label',
  },
  tasktag: {
    title: 'Task tags', noun: 'tag', card: 'task',
    carriers: [{ collection: 'tasks', field: 'tags', many: true }],
    counted: [['tasks', 'task', 'tasks']],
  },
  department: {
    title: 'Departments', noun: 'department', card: 'person',
    carriers: PEOPLE.map(collection => ({ collection, field: 'department' })),
    counted: [['directory', 'person', 'people'], ['contacts', 'person', 'people']],
    condField: 'requester.department', specKey: 'department',
  },
  jobfunction: {
    title: 'Job functions', noun: 'job function', card: 'person', collection: 'jobFunctions',
    carriers: [...PEOPLE, 'courses', 'curricula'].map(collection => ({ collection, field: 'jobFunction' })),
    counted: [['directory', 'person', 'people'], ['contacts', 'person', 'people'], ['courses', 'course', 'courses'], ['curricula', 'curriculum', 'curricula']],
  },
};

/** The lists the Configuration page shows for a card kind. */
export function listsForCard(card) {
  return Object.keys(CHOICE_LISTS).filter(k => CHOICE_LISTS[k].card === card);
}

const norm = (s) => String(s ?? '').trim().toLowerCase();
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function valuesOn(rec, carrier) {
  const v = rec?.[carrier.field];
  if (carrier.many) return Array.isArray(v) ? v : [];
  return v == null || v === '' ? [] : [v];
}

/**
 * The managed list: [{ id, name }] sorted by name. For a word list the id IS
 * the word; for job functions it is the record's id.
 */
export function listEntries(state, kind) {
  const def = CHOICE_LISTS[kind];
  if (!def) return [];
  if (def.collection) {
    return (state[def.collection] || []).map(r => ({ id: r.id, name: r.label }))
      .sort((x, y) => x.name.localeCompare(y.name));
  }
  const seen = new Map();
  const add = (w) => { const s = String(w).trim(); if (s && !seen.has(norm(s))) seen.set(norm(s), s); };
  for (const c of def.carriers) for (const r of state[c.collection] || []) valuesOn(r, c).forEach(add);
  (state.settings?.lists?.[kind] || []).forEach(add);
  return [...seen.values()].sort((x, y) => x.localeCompare(y)).map(w => ({ id: w, name: w }));
}

/** The names alone, for a picker. */
export function listNames(state, kind) {
  return listEntries(state, kind).map(e => e.name);
}

/** The records that carry an entry, by counted collection: { tickets: [...], ... }. */
export function carriersOf(state, kind, id) {
  const def = CHOICE_LISTS[kind];
  const out = {};
  for (const c of def.carriers) {
    out[c.collection] = (state[c.collection] || []).filter(r => valuesOn(r, c).includes(id));
  }
  return out;
}

/** "12 tickets", "3 people and 2 courses", or '' when nothing carries it. */
export function carriedLine(state, kind, id) {
  const def = CHOICE_LISTS[kind];
  const by = carriersOf(state, kind, id);
  const counts = new Map();
  for (const [coll, one, many] of def.counted) {
    const n = (by[coll] || []).length;
    if (!n) continue;
    const key = many;
    const was = counts.get(key) || { n: 0, one, many };
    counts.set(key, { ...was, n: was.n + n });
  }
  const parts = [...counts.values()].map(x => plural(x.n, x.one, x.many));
  if (!parts.length) return '';
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/* ------------------------------------------------------------------ *
 * Rules, approval policies and workflows that test for a word
 * ------------------------------------------------------------------ */

const LOGIC = [['rules', 'rule'], ['approvalPolicies', 'approval policy'], ['automations', 'workflow']];

/** Walk a record; `fn(obj)` returns a replacement object or undefined. */
function rewrite(value, fn) {
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map(x => { const r = rewrite(x, fn); if (r !== x) changed = true; return r; });
    return changed ? out : value;
  }
  if (value && typeof value === 'object') {
    let out = fn(value) || value;
    for (const k of Object.keys(out)) {
      const r = rewrite(out[k], fn);
      if (r !== out[k]) { if (out === value) out = { ...value }; out[k] = r; }
    }
    return out;
  }
  return value;
}

/** A transform that renames `from` to `to` (or reports with to === undefined) in the shapes that name a word. */
function wordShapes(def, from, to) {
  const swap = (v) => (Array.isArray(v) ? v.map(x => (x === from ? to : x)) : (v === from ? to : v));
  const has = (v) => (Array.isArray(v) ? v.includes(from) : v === from);
  return (o) => {
    if (def.condField && o.field === def.condField) {
      if ('value' in o && has(o.value)) return { ...o, value: swap(o.value) };
      if (Array.isArray(o.cases) && o.cases.some(c => c.value === from)) {
        return { ...o, cases: o.cases.map(c => (c.value === from ? { ...c, value: to, label: c.label === from ? to : c.label } : c)) };
      }
    }
    if (def.actionType && o.type === def.actionType && o.label === from) return { ...o, label: to };
    if (def.specKey && o.kind === 'department_head' && o[def.specKey] === from) return { ...o, [def.specKey]: to };
    return undefined;
  };
}

/** The rules, policies and workflows that name a word: [{ collection, id, name, noun }]. */
export function logicNaming(state, kind, word) {
  const def = CHOICE_LISTS[kind];
  if (!def || def.collection) return [];
  const probe = wordShapes(def, word, `\u0000${word}`);
  const out = [];
  for (const [coll, noun] of LOGIC) {
    for (const r of state[coll] || []) if (rewrite(r, probe) !== r) out.push({ collection: coll, id: r.id, name: r.name, noun });
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Refusals
 * ------------------------------------------------------------------ */

/** The directory that supplies this entry to someone, or null. */
export function directorySupplying(state, kind, id) {
  const def = CHOICE_LISTS[kind];
  const field = def.carriers[0].field;
  for (const coll of PEOPLE) {
    for (const p of state[coll] || []) {
      if (!valuesOn(p, { field }).includes(id)) continue;
      const provider = managerOfField(state, p, field);
      if (provider) return provider;
    }
  }
  return null;
}

/** Why an entry cannot be renamed, or null. */
export function renameRefusal(state, kind, id) {
  const provider = directorySupplying(state, kind, id);
  const def = CHOICE_LISTS[kind];
  if (provider) return `${provider.name} supplies this ${def.noun}; rename it there and the next sync brings it here.`;
  return null;
}

/** Why an entry cannot be deleted, or null. */
export function deleteRefusal(state, kind, id) {
  const def = CHOICE_LISTS[kind];
  if (!def) return null;
  const provider = directorySupplying(state, kind, id);
  if (provider) return `${provider.name} supplies this ${def.noun}; remove it there and the next sync brings the change here.`;
  if (kind === 'jobfunction') {
    if (id === 'customer') return 'Every customer learner takes this job function.';
    const by = carriersOf(state, kind, id);
    const built = [...(by.courses || []).map(() => 'course'), ...(by.curricula || []).map(() => 'curriculum')];
    if (built.length) {
      const c = (by.courses || []).length;
      const k = (by.curricula || []).length;
      const what = [c ? plural(c, 'course', 'courses') : null, k ? plural(k, 'curriculum', 'curricula') : null].filter(Boolean).join(' and ');
      return `${what} ${built.length === 1 ? 'is' : 'are'} built for it. Move ${built.length === 1 ? 'it' : 'them'} to another job function first.`;
    }
  }
  const logic = logicNaming(state, kind, id);
  if (logic.length) {
    const first = logic[0];
    const more = logic.length > 1 ? ` and ${plural(logic.length - 1, 'other', 'others')}` : '';
    return `The ${first.noun} “${first.name}”${more} ${logic.length === 1 ? 'tests for it' : 'test for it'}. Change ${logic.length === 1 ? 'it' : 'them'} first.`;
  }
  return null;
}

/** Why a new name cannot be used, or null. */
export function nameProblem(state, kind, name, exceptId = null) {
  const want = norm(name);
  if (!want) return 'A name is needed.';
  const clash = listEntries(state, kind).find(e => e.id !== exceptId && norm(e.name) === want);
  return clash ? `“${clash.name}” is already on the list.` : null;
}

/* ------------------------------------------------------------------ *
 * Writes — each a pure function of the state, applied in one update
 * ------------------------------------------------------------------ */

function patchPeopleAndCurrent(next, field, fn) {
  if (next.currentUser && Object.prototype.hasOwnProperty.call(next.currentUser, field)) {
    const v = fn(next.currentUser[field]);
    if (v !== next.currentUser[field]) next.currentUser = { ...next.currentUser, [field]: v };
  }
}

/** Add an entry. Returns { state, id } or { state, refused }. */
export function addEntryIn(state, kind, name, { makeId } = {}) {
  const def = CHOICE_LISTS[kind];
  const label = String(name || '').trim();
  const refused = nameProblem(state, kind, label);
  if (refused) return { state, refused };
  if (def.collection) {
    const id = makeId ? makeId() : `jf-${Date.now().toString(36)}`;
    return { state: { ...state, [def.collection]: [...(state[def.collection] || []), { id, label, description: '' }] }, id };
  }
  const lists = state.settings?.lists || {};
  return {
    state: { ...state, settings: { ...state.settings, lists: { ...lists, [kind]: [...(lists[kind] || []), label] } } },
    id: label,
  };
}

/**
 * Rename an entry everywhere it is carried and tested for.
 * Returns { state, refused } or { state, carried: '12 tickets', logic: n }.
 */
export function renameEntryIn(state, kind, id, name) {
  const def = CHOICE_LISTS[kind];
  const to = String(name || '').trim();
  const refused = renameRefusal(state, kind, id) || nameProblem(state, kind, to, id);
  if (refused) return { state, refused };
  const carried = carriedLine(state, kind, id);
  if (def.collection) {
    return {
      state: { ...state, [def.collection]: (state[def.collection] || []).map(r => (r.id === id ? { ...r, label: to } : r)) },
      carried, logic: 0,
    };
  }
  const next = { ...state };
  for (const c of def.carriers) {
    next[c.collection] = (state[c.collection] || []).map(r => {
      const vs = valuesOn(r, c);
      if (!vs.includes(id)) return r;
      return { ...r, [c.field]: c.many ? vs.map(x => (x === id ? to : x)) : to };
    });
  }
  patchPeopleAndCurrent(next, def.carriers[0].field, v => (def.carriers[0].many ? v : (v === id ? to : v)));
  const logic = logicNaming(state, kind, id).length;
  const shape = wordShapes(def, id, to);
  for (const [coll] of LOGIC) next[coll] = (state[coll] || []).map(r => rewrite(r, shape));
  const lists = state.settings?.lists || {};
  if ((lists[kind] || []).includes(id)) {
    next.settings = { ...state.settings, lists: { ...lists, [kind]: lists[kind].map(x => (x === id ? to : x)) } };
  }
  return { state: next, carried, logic };
}

/**
 * The delete of a word (deleteRecord calls this for the word lists): every
 * record that carries it loses it, and the added list forgets it. Job functions
 * are records; deleteRecord removes them itself and asks `scopedRefs` below.
 */
export function planValueDelete(state, kind, id) {
  const def = CHOICE_LISTS[kind];
  const next = { ...state };
  const changed = [];
  for (const c of def.carriers) {
    let touched = false;
    const out = (state[c.collection] || []).map(r => {
      const vs = valuesOn(r, c);
      if (!vs.includes(id)) return r;
      touched = true;
      changed.push({ collection: c.collection, id: r.id });
      return { ...r, [c.field]: c.many ? vs.filter(x => x !== id) : '' };
    });
    if (touched) next[c.collection] = out;
  }
  patchPeopleAndCurrent(next, def.carriers[0].field, v => (def.carriers[0].many ? v : (v === id ? '' : v)));
  const lists = state.settings?.lists || {};
  if ((lists[kind] || []).includes(id)) {
    next.settings = { ...state.settings, lists: { ...lists, [kind]: lists[kind].filter(x => x !== id) } };
  }
  return { state: next, changed };
}

/** For job functions: the fields that name one, so a delete clears only those. */
export function scopedRefs(kind) {
  const def = CHOICE_LISTS[kind];
  return def ? def.carriers : null;
}
