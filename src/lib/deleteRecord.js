/**
 * Deleting a record — ONE path for every delete in the app (W17.10.12).
 *
 * WHY THIS EXISTS. Until 2026-12-11 each card deleted its own record with a bare
 * `removeFrom(collection, id)`. The record went; every id that pointed at it
 * stayed. A deleted atom was still a lesson in three courses and a help topic
 * under forty catalog items (a runtime break of Rule 0); a deleted queue was
 * still where twenty tickets were routed. `test/engines.js` (the delete table)
 * proves this file leaves nothing dangling and that every reader still renders.
 *
 * WHAT A DELETE DOES TO WHAT POINTED AT IT — the same rule whatever the kind:
 *   - an id in a list is dropped from the list;
 *   - a single reference is cleared (null), except a queue's, which falls back
 *     to the default queue — a ticket, a rule or a form always routes somewhere;
 *   - a list entry that only exists to name the record — a link, a proposal
 *     line, a rule's "run this workflow", a seat allocated to a place — goes;
 *   - a record that belongs to the deleted one goes with it (CASCADE below):
 *     a project's tasks, a task's subtasks, a course's enrollments, a
 *     workflow's runs, a change's approvals, a record's comments.
 *   Logs are not rewritten (HISTORY below): the activity feed, automation runs,
 *   a unit's movement trail and what a learner read say what happened.
 *
 * Two kinds refuse instead of cleaning: the default queue, and an asset model a
 * unit still uses.
 *
 * `planDelete(state, kind, id)` is pure — it returns the next state and a
 * summary of what it touched, so a confirmation can say "Used in 9 places"
 * from a dry run. `deleteRecord(kind, id)` applies it to the store.
 */

import { update, getState, nowISO } from '../store/store.js';
import { CHOICE_LISTS, listEntries, deleteRefusal, planValueDelete, scopedRefs } from './choiceLists.js';

/* kind → where its records live. The same kind names `openCard` uses where one exists. */
export const DELETE_KINDS = {
  knowledge:       { collection: 'knowledge',         noun: 'knowledge atom' },
  form:            { collection: 'subforms',          noun: 'request form' },
  portalform:      { collection: 'forms',             noun: 'portal' },
  queue:           { collection: 'queues',            noun: 'queue' },
  rule:            { collection: 'rules',             noun: 'rule' },
  policy:          { collection: 'approvalPolicies',  noun: 'approval policy' },
  sla:             { collection: 'slaPolicies',       noun: 'SLA' },
  catalogitem:     { tree: 'catalog',                 noun: 'catalog node' },
  serviceitem:     { collection: 'serviceItems',      noun: 'service item' },
  servicecategory: { collection: 'serviceCategories', noun: 'service category' },
  course:          { collection: 'courses',           noun: 'course' },
  curriculum:      { collection: 'curricula',         noun: 'curriculum' },
  workflow:        { collection: 'automations',       noun: 'workflow' },
  project:         { collection: 'projects',          noun: 'project' },
  task:            { collection: 'tasks',             noun: 'task' },
  change:          { collection: 'changes',           noun: 'change' },
  problem:         { collection: 'problems',          noun: 'problem' },
  asset:           { collection: 'assets',            noun: 'asset' },
  contract:        { collection: 'contracts',         noun: 'agreement' },
  location:        { collection: 'locations',         noun: 'location' },
  assetmodel:      { collection: 'assetModels',       noun: 'asset model' },
  timeentry:       { collection: 'timeEntries',       noun: 'time entry' },
  /* W17.10.12.3 — lists of choices (src/lib/choiceLists.js). Three are words on
   * records, not records: the id IS the word, and only the fields that carry
   * the word are cleaned — "hardware" is a label and also a kind of asset, so
   * the scan-everything rule below would be wrong for them. Job functions are
   * records, but their ids are plain words too ("product", "finance"), so they
   * are cleaned in their named fields only, the same way. */
  ticketlabel:     { values: true,                    noun: 'ticket label' },
  tasktag:         { values: true,                    noun: 'task tag' },
  department:      { values: true,                    noun: 'department' },
  jobfunction:     { collection: 'jobFunctions',      noun: 'job function', scoped: true },
  /* W17.10.12.3: the people it synced stay, as people entered here (their locks lift); roles stay as they are; the sync log keeps its lines. */
  idp:             { collection: 'identityProviders', noun: 'identity provider' },
  /* Only when nothing belongs to it — see `companyHolds`. */
  company:         { collection: 'organizations',     noun: 'company' },
  /* Only while a draft — a sent, accepted or declined proposal is a record of what was offered. */
  proposal:        { collection: 'proposals',         noun: 'proposal' },
};

/**
 * What belongs to a company and keeps it from being deleted: [{ n, one, many, kept }]
 * with n > 0 only. The people, work, agreements, offers and enrollments that name
 * it, and the companies below it. `kept`: a record that stays with the company it
 * was raised under and can be neither moved nor deleted (a ticket, an enrollment).
 *
 * W17.10.16: enrollments were not counted, so a company whose contacts had all
 * moved but whose learners' enrollments still named it could be deleted.
 */
export function companyHolds(state, id) {
  const count = (coll) => (state[coll] || []).filter(r => r.orgId === id).length;
  return [
    [count('contacts'), 'contact', 'contacts'],
    [count('tickets'), 'ticket', 'tickets', true],
    [count('contracts'), 'agreement', 'agreements'],
    [count('proposals'), 'proposal', 'proposals'],
    [count('projects'), 'project', 'projects'],
    [count('assets'), 'unit or license', 'units and licenses'],
    [count('enrollments'), 'enrollment', 'enrollments', true],
    [(state.organizations || []).filter(o => o.parentId === id).length, 'company below it', 'companies below it'],
  ].filter(([n]) => n > 0).map(([n, one, many, kept]) => ({ n, one, many, kept: !!kept }));
}

/* Records that belong to another record and go when it goes. Checked to a fixed
 * point, so a project's tasks take their subtasks and their comments with them. */
const CASCADE = {
  tasks:        r => [r.projectId, r.parentId],
  enrollments:  r => [r.courseId],
  automationRuns: r => [r.automationId],
  approvals:    r => [r.targetId],
  comments:     r => [r.on?.id],
  noteVersions: r => [r.on?.id],
  /* A company's own copies of catalog rows belong to it (W17.10.12.3). */
  childNodes:   r => [r.nodeId, r.parentNodeId, r.orgId],
};

/* Logs: what happened stays written as it happened. Whole collections, and
 * fields of that name inside any record. */
export const HISTORY_COLLECTIONS = new Set(['activity', 'automationRuns', 'syncRuns', 'identityChanges', 'lessonRecords']);
export const HISTORY_FIELDS = new Set(['history', 'revisions', 'audit', 'endedRecord']);

/* In a list of objects, an entry whose one of these fields names a deleted id
 * exists only to name it, so the entry goes rather than standing empty. */
const ENTRY_KEYS = new Set(['id', 'serviceItemId', 'automationId', 'taskId', 'policyId', 'locationId']);

const SKIP_KEYS = new Set(['currentUser', 'settings']);

function walkTree(nodes, fn) {
  for (const n of nodes || []) { fn(n); walkTree(n.children, fn); }
}

function findInTree(nodes, id) {
  let hit = null;
  walkTree(nodes, n => { if (!hit && n.id === id) hit = n; });
  return hit;
}

function pruneTree(nodes, gone) {
  return (nodes || []).filter(n => !gone.has(n.id))
    .map(n => (n.children ? { ...n, children: pruneTree(n.children, gone) } : n));
}

/** The record a kind and id name, or null. */
export function findDeletable(state, kind, id) {
  const def = DELETE_KINDS[kind];
  if (!def) return null;
  if (def.values) {
    const hit = listEntries(state, kind).find(e => e.id === id);
    return hit ? { id: hit.id, name: hit.name } : null;
  }
  if (def.tree) return findInTree(state[def.tree], id);
  return (state[def.collection] || []).find(r => r.id === id) || null;
}

/** Why this delete is refused, or null when it may go ahead. */
export function refusal(state, kind, id) {
  const rec = findDeletable(state, kind, id);
  if (!rec) return null;
  if (CHOICE_LISTS[kind]) return deleteRefusal(state, kind, id);
  if (kind === 'company') {
    if (id === state.settings?.selfOrgId) return 'It is the company RelayHQ is run by.';
    const holds = companyHolds(state, id);
    if (holds.length) {
      const parts = holds.map(h => `${h.n} ${h.n === 1 ? h.one : h.many}`);
      const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
      const total = holds.reduce((n, h) => n + h.n, 0);
      const said = `${list} ${total === 1 ? 'belongs' : 'belong'} to it.`;
      /* W17.10.16: contacts move now, and agreements, drafts, projects, units
       * and companies below can be moved or deleted. Tickets and enrollments
       * cannot: they stay with the company they were raised under, so while a
       * company has any, "move or delete them first" would be untrue. */
      const kept = holds.filter(h => h.kept);
      if (kept.length) {
        const nouns = kept.map(h => h.many);
        const named = nouns.length === 1 ? nouns[0] : `${nouns.slice(0, -1).join(', ')} and ${nouns[nouns.length - 1]}`;
        return `${said} ${named[0].toUpperCase()}${named.slice(1)} stay with the company they were raised under, so it is kept.`;
      }
      return `${said} Move or delete ${total === 1 ? 'it' : 'them'} first.`;
    }
  }
  if (kind === 'proposal' && rec.status !== 'draft') return 'Only a draft can be deleted; a sent proposal is a record of what was offered.';
  if (kind === 'queue' && rec.isDefault) return 'The default queue cannot be deleted; every unrouted ticket lands in it.';
  if (kind === 'assetmodel') {
    const n = (state.assets || []).filter(a => a.modelId === id).length;
    if (n) return `${n} ${n === 1 ? 'unit uses' : 'units use'} this model. Move ${n === 1 ? 'it' : 'them'} to another model first.`;
  }
  return null;
}

/**
 * Scrub one value of every deleted id. Returns { value, changed, drop }.
 * `drop` asks the containing list to remove this entry.
 */
function scrub(value, ids, replace, inEntry) {
  if (typeof value === 'string') {
    if (!ids.has(value)) return { value, changed: false };
    return { value: replace.get(value) ?? null, changed: true };
  }
  if (Array.isArray(value)) {
    let changed = false;
    const out = [];
    for (const item of value) {
      if (typeof item === 'string') {
        if (ids.has(item)) {
          changed = true;
          const to = replace.get(item);
          if (to && !out.includes(to) && !value.includes(to)) out.push(to);
          continue;
        }
        out.push(item);
        continue;
      }
      const r = scrub(item, ids, replace, true);
      if (r.drop) { changed = true; continue; }
      if (r.changed) changed = true;
      out.push(r.value);
    }
    return { value: changed ? out : value, changed };
  }
  if (value && typeof value === 'object') {
    let changed = false;
    let out = value;
    for (const k of Object.keys(value)) {
      if (HISTORY_FIELDS.has(k)) continue;
      const v = value[k];
      if (ids.has(k)) {
        if (out === value) out = { ...value };
        delete out[k];
        changed = true;
        continue;
      }
      if (inEntry && ENTRY_KEYS.has(k) && typeof v === 'string' && ids.has(v) && !replace.has(v)) {
        return { value, changed: true, drop: true };
      }
      const r = scrub(v, ids, replace, false);
      if (r.changed) {
        if (out === value) out = { ...value };
        out[k] = r.value;
        changed = true;
      }
    }
    return { value: out, changed };
  }
  return { value, changed: false };
}

/**
 * Plan a delete without applying it.
 * @returns {{ state: object, summary: { kind, id, name, refused: string|null,
 *   removed: {collection,id}[], changed: {collection,id}[], places: number } }}
 */
export function planDelete(state, kind, id, { now = null } = {}) {
  const def = DELETE_KINDS[kind];
  const rec = findDeletable(state, kind, id);
  const summary = { kind, id, name: rec ? (rec.name || rec.title || rec.label || rec.product || rec.assetTag || rec.key || id) : id, refused: null, removed: [], changed: [], places: 0 };
  if (!def || !rec) return { state, summary };
  const refused = refusal(state, kind, id);
  if (refused) { summary.refused = refused; return { state, summary }; }

  /* A word on records: the records that carry it lose it; nothing else is read. */
  if (def.values) {
    const plan = planValueDelete(state, kind, id);
    summary.changed = plan.changed;
    summary.places = plan.changed.length;
    return { state: plan.state, summary };
  }
  /* A record named by a plain-word id: removed, and cleared in its named fields only. */
  if (def.scoped) {
    const next = { ...state, [def.collection]: (state[def.collection] || []).filter(r => r.id !== id) };
    for (const { collection, field } of scopedRefs(kind)) {
      let touched = false;
      const out = (state[collection] || []).map(r => {
        if (r?.[field] !== id) return r;
        touched = true;
        summary.changed.push({ collection, id: r.id });
        return { ...r, [field]: null };
      });
      if (touched) next[collection] = out;
    }
    const field = scopedRefs(kind)[0].field;
    if (next.currentUser?.[field] === id) next.currentUser = { ...next.currentUser, [field]: null };
    summary.places = summary.changed.length;
    return { state: next, summary };
  }

  let next = { ...state };
  const ids = new Set([id]);
  if (rec.key) ids.add(rec.key);
  if (def.tree) walkTree(rec.children, n => ids.add(n.id));

  /* A deleted queue's work falls back to the default queue. */
  const replace = new Map();
  if (kind === 'queue') {
    const fallback = (state.queues || []).find(q => q.isDefault && q.id !== id);
    if (fallback) replace.set(id, fallback.id);
  }

  /* An agreement's open renewal task is closed, saying why, before its links to the agreement are scrubbed. */
  if (kind === 'contract' && rec.renewal?.taskId) {
    const at = now || nowISO();
    next.tasks = (next.tasks || []).map(t => (t.id === rec.renewal.taskId && !t.completedAt
      ? { ...t, status: 'done', completedAt: at.slice(0, 10), updatedAt: at.slice(0, 10),
          description: `${t.description || ''}\n\n> Closed on ${at.slice(0, 10)}: the agreement ${rec.name} was deleted.`.trim() }
      : t));
  }

  /* An identity provider's people are kept and become people entered here: the source is
   * RelayHQ, the directory's ids and stamps go, and nothing else about them changes — not the
   * role (which only ever changes on the person card), not a field the directory used to own. */
  if (kind === 'idp') {
    const at = (now || nowISO()).slice(0, 10);
    const detach = (p) => (p && p.idpId === id
      ? { ...p, idpId: null, source: 'manual', externalId: null, linkedAt: null, syncedAt: null, detachedFrom: { name: rec.name, at } }
      : p);
    for (const coll of ['directory', 'agents', 'contacts']) {
      const list = next[coll] || [];
      if (!list.some(p => p.idpId === id)) continue;
      next[coll] = list.map(p => {
        const out = detach(p);
        if (out !== p) summary.changed.push({ collection: coll, id: p.id });
        return out;
      });
    }
    if (next.currentUser?.idpId === id) next.currentUser = detach(next.currentUser);
  }

  /* The record and what belongs to it. */
  if (def.tree) next[def.tree] = pruneTree(next[def.tree], ids);
  else next[def.collection] = (next[def.collection] || []).filter(r => r.id !== id);

  let grew = true;
  while (grew) {
    grew = false;
    for (const [coll, refs] of Object.entries(CASCADE)) {
      const list = next[coll] || [];
      const gone = list.filter(r => refs(r).some(x => x && ids.has(x)));
      if (!gone.length) continue;
      for (const r of gone) {
        if (!ids.has(r.id)) { ids.add(r.id); grew = true; }
        summary.removed.push({ collection: coll, id: r.id });
      }
      const goneIds = new Set(gone.map(r => r.id));
      next[coll] = list.filter(r => !goneIds.has(r.id));
    }
  }

  /* Every reference that is left. */
  for (const key of Object.keys(next)) {
    if (SKIP_KEYS.has(key) || HISTORY_COLLECTIONS.has(key)) continue;
    const coll = next[key];
    if (!Array.isArray(coll)) continue;
    let touched = false;
    const out = coll.map(r => {
      const res = scrub(r, ids, replace, false);
      if (!res.changed) return r;
      touched = true;
      summary.changed.push({ collection: key, id: r?.id ?? null });
      return res.value;
    });
    if (touched) next[key] = out;
  }

  summary.removed = dedupe(summary.removed);
  summary.places = summary.changed.length + summary.removed.length;
  return { state: next, summary };
}

function dedupe(list) {
  const seen = new Set();
  return list.filter(x => { const k = `${x.collection}:${x.id}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

/** What a delete would touch, read from the live store. */
export function deleteImpact(kind, id) {
  return planDelete(getState(), kind, id).summary;
}

/** Delete a record and clean every reference to it. Returns the summary; nothing is written when refused. */
export function deleteRecord(kind, id) {
  let summary = null;
  update(s => {
    const plan = planDelete(s, kind, id);
    summary = plan.summary;
    return plan.summary.refused ? s : plan.state;
  });
  return summary;
}

/** The plain line a confirmation shows, or '' when nothing else uses the record. */
export function usedInLine(summary, state = getState()) {
  /* Records that point at it, not the ones that belong to it — each card's own note names those. */
  const n = summary ? summary.changed.length : 0;
  if (!n) return '';
  const where = `Used in ${n} ${n === 1 ? 'place' : 'places'}`;
  if (summary.kind === 'queue') {
    const fallback = (state.queues || []).find(q => q.isDefault && q.id !== summary.id);
    if (fallback) return `${where}; ${n === 1 ? 'it moves' : 'they move'} to ${fallback.name}.`;
  }
  return `${where}; ${n === 1 ? 'it' : 'they'} will lose it.`;
}
