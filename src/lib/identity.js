/**
 * Identity — the rules behind the Users module, as pure functions.
 *
 * Three things are decided here rather than in the view, so they can be run
 * without a browser (test/smoke.js does):
 *
 *   1. WHO OWNS A FIELD. A person synced from an identity provider has some
 *      fields the provider owns and some RelayHQ keeps. Which is which is read
 *      off the provider's attribute mapping — never stored on the person — so
 *      the card, an import and a sync all ask the same question of one table.
 *
 *   2. WHAT A SYNC DOES. `planSync` turns each change waiting at the provider
 *      into create / link / update / deactivate / skip, and `applySync` writes
 *      exactly that plan and the log entry that describes it. Nothing here
 *      touches a network: the changes are rows in the store.
 *
 *   3. WHAT AN IMPORT DOES. `planImport` reads rows and says, per row, whether
 *      it will create a person, update one, or be skipped — and why. The
 *      preview on screen IS this plan, and `applyImport` writes the plan it was
 *      shown, so the two cannot disagree.
 *
 * Every function takes the state and returns a new one. None of them reads the
 * store, the clock or a random id for itself — the caller passes those in.
 */

import { pendingFor } from './approvals.js';
import { PERSON_FIELDS } from '../store/seed/identity.js';

/* ------------------------------------------------------------------ *
 * People
 * ------------------------------------------------------------------ */

const FIELD_LABEL = PERSON_FIELDS.reduce((acc, f) => { acc[f.field] = f.label; return acc; }, {});

/** What the card calls a field. */
export function fieldLabel(field) {
  return FIELD_LABEL[field] || field;
}

/* ------------------------------------------------------------------ *
 * Custom person fields in the attribute mapping (round three, W17.12 F5)
 *
 * A mapping row can point a directory attribute at a custom field placed on
 * people. Its `field` is `custom.` + the field's canonical name (its `key`), so
 * the value is read and written as `person.custom[key]` — never by display
 * name — and every rule above that asks "who owns this field?" (ownedFields,
 * managerOfField) answers for it with no second code path.
 * ------------------------------------------------------------------ */

export const CUSTOM_FIELD_PREFIX = 'custom.';

/** The canonical name a mapped field stores under, or null for a built-in field. */
export function customKeyOf(field) {
  return typeof field === 'string' && field.startsWith(CUSTOM_FIELD_PREFIX)
    ? field.slice(CUSTOM_FIELD_PREFIX.length) || null
    : null;
}

/** The mapped field for a custom field's canonical name. */
export function customFieldRef(key) {
  return `${CUSTOM_FIELD_PREFIX}${key}`;
}

/** The definition a custom mapped field names, or null. */
export function customDefOf(state, field) {
  const key = customKeyOf(field);
  return key ? (state?.fieldDefs || []).find(d => d.key === key) || null : null;
}

/** The two collections these helpers read about custom fields, picked from the store state. Read only. */
export function customFieldState(state) {
  return { fieldDefs: state?.fieldDefs, fieldPlacements: state?.fieldPlacements };
}

/** The custom fields a mapping row may point at: defined, not archived, and placed on people. */
export function personCustomFields(state) {
  const placed = new Set((state?.fieldPlacements || []).filter(p => p.kind === 'person').map(p => p.fieldId));
  return (state?.fieldDefs || []).filter(d => !d.archived && placed.has(d.id));
}

/** What the card calls a mapped field, built-in or custom. */
export function labelOf(state, field) {
  const key = customKeyOf(field);
  if (!key) return fieldLabel(field);
  return customDefOf(state, field)?.name || key;
}

/** A person's value for a mapped field, built-in or custom. */
export function valueIn(person, field) {
  const key = customKeyOf(field);
  return (key ? person?.custom?.[key] : person?.[field]) ?? null;
}

/**
 * Mapped field values as a patch for one person: built-in fields as they are,
 * custom ones folded into the person's own `custom` object so no other value
 * in it is lost.
 */
export function patchFrom(person, fields) {
  const out = {};
  let custom = null;
  for (const [field, value] of Object.entries(fields || {})) {
    const key = customKeyOf(field);
    if (!key) { out[field] = value; continue; }
    if (!custom) custom = { ...(person?.custom || {}) };
    if (value == null || value === '') delete custom[key];
    else custom[key] = value;
  }
  if (custom) out.custom = custom;
  return out;
}

/** The mapping rows that point at custom fields, with what the card calls each. */
export function mappedCustomFields(state, provider) {
  return (provider?.scim?.mapping || [])
    .filter(m => customKeyOf(m.field))
    .map(m => ({ ...m, key: customKeyOf(m.field), label: labelOf(state, m.field) }));
}

/** A customer contact, as opposed to a member of staff. */
export function isContact(person) {
  return !!person && String(person.id).startsWith('con-');
}

/** One person, staff or customer. The directory answers first: it is the fuller record. */
export function findPerson(state, id) {
  if (!id) return null;
  return (state.directory || []).find(p => p.id === id)
    || (state.contacts || []).find(p => p.id === id)
    || null;
}

const norm = (s) => String(s ?? '').trim().toLowerCase();

/** The person who has this email address, staff or customer. */
export function personByEmail(state, email) {
  const want = norm(email);
  if (!want) return null;
  return [...(state.directory || []), ...(state.contacts || [])].find(p => norm(p.email) === want) || null;
}

/**
 * Change one person. Staff live in `directory` AND, when they can be assigned
 * work, in `agents` — the same person twice — and the signed-in user is a third
 * copy. All of them are written together, or the next screen to read the other
 * copy shows the old name.
 */
export function patchPersonIn(state, id, fields) {
  const apply = (list) => (list || []).map(p => (p.id === id ? { ...p, ...fields } : p));
  const has = (list) => (list || []).some(p => p.id === id);
  if (has(state.directory)) {
    return {
      ...state,
      directory: apply(state.directory),
      agents: has(state.agents) ? apply(state.agents) : state.agents,
      currentUser: state.currentUser?.id === id ? { ...state.currentUser, ...fields } : state.currentUser,
    };
  }
  if (has(state.contacts)) return { ...state, contacts: apply(state.contacts) };
  return state;
}

/* ------------------------------------------------------------------ *
 * 1. Who owns a field
 * ------------------------------------------------------------------ */

/** The provider a person is synced from, or null. */
export function providerOf(state, person) {
  if (!person?.idpId) return null;
  return (state.identityProviders || []).find(p => p.id === person.idpId) || null;
}

/** The person fields a provider owns, per its attribute mapping. */
export function ownedFields(provider) {
  return new Set((provider?.scim?.mapping || []).filter(m => m.owner === 'idp').map(m => m.field));
}

/**
 * The provider that manages one field of one person, or null when the field is
 * edited here. A person nobody syncs has no managed fields at all.
 */
export function managerOfField(state, person, field) {
  const provider = providerOf(state, person);
  return provider && ownedFields(provider).has(field) ? provider : null;
}

/* ------------------------------------------------------------------ *
 * What is attached to a person — the same answer for the card's links and for
 * a leaver's consequences, so the two cannot count differently.
 * ------------------------------------------------------------------ */

const CLOSED_TICKET = new Set(['resolved', 'closed', 'cancelled', 'completed']);
const GONE_UNIT = new Set(['retired', 'lost']);

export function attachedTo(state, id) {
  const tickets = state.tickets || [];
  const assets = state.assets || [];
  const open = (t) => !CLOSED_TICKET.has(t.status);
  return {
    /* Hardware in their hands. */
    units: assets.filter(a => a.kind !== 'software' && a.assignedToId === id && !GONE_UNIT.has(a.status)),
    /* Software licences with a seat in their name. */
    seats: assets.filter(a => a.kind === 'software'
      && (a.allocations || []).some(al => al.type === 'person' && al.personId === id)),
    assigned: tickets.filter(t => t.assigneeId === id && open(t)),
    raised: tickets.filter(t => (t.requesterId === id || t.contactId === id) && open(t)),
    /* The live directory, so somebody suspended after a request started is not counted as its approver (W17.3). */
    approvals: pendingFor(state.approvals || [], id, state.directory || null),
    tasks: (state.tasks || []).filter(t => t.assigneeId === id && !t.completedAt),
    queues: (state.queues || []).filter(q => (q.memberIds || []).includes(id)),
    enrollments: (state.enrollments || []).filter(e => e.learnerId === id),
    reports: (state.directory || []).filter(p => p.managerId === id),
    /* Customer organizations they are the named contact for on our side. */
    accounts: (state.organizations || []).filter(o => o.csm === id),
  };
}

/**
 * What a leaver still has. Deprovisioning changes the PERSON; it moves nothing
 * of theirs, because who takes a ticket or collects a laptop is a decision
 * somebody has to make. This is the list of those decisions.
 */
export function stillAttached(state, id) {
  const a = attachedTo(state, id);
  const open = a.enrollments.filter(e => !e.completedAt);
  const parts = [
    [a.units.length, 'unit still held', 'units still held'],
    [a.seats.length, 'software seat still theirs', 'software seats still theirs'],
    [a.assigned.length, 'open ticket still assigned', 'open tickets still assigned'],
    [a.approvals.length, 'approval still waiting on them', 'approvals still waiting on them'],
    [a.tasks.length, 'open task still assigned', 'open tasks still assigned'],
    [a.queues.length, 'queue still lists them', 'queues still list them'],
    [a.reports.length, 'person still reports to them', 'people still report to them'],
    [a.accounts.length, 'customer account still theirs', 'customer accounts still theirs'],
    [open.length, 'course still in progress', 'courses still in progress'],
  ].filter(([n]) => n > 0).map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  return { ...a, openEnrollments: open, parts, total: parts.length };
}

/* ------------------------------------------------------------------ *
 * 2. What a sync does
 * ------------------------------------------------------------------ */

/** The changes a provider has made that RelayHQ has not taken yet. */
export function waitingChanges(state, providerId) {
  return (state.identityChanges || []).filter(c => c.providerId === providerId && c.state === 'waiting');
}

/** A provider's value, turned into the value the person field holds. */
function translate(state, field, value) {
  const key = customKeyOf(field);
  if (key) {
    const def = (state.fieldDefs || []).find(d => d.key === key);
    if (!def) return { skip: true, note: `no custom field here has the canonical name ${key}` };
    if (value == null || value === '') return { value: null };
    if (def.type === 'number') {
      const n = Number(value);
      return Number.isFinite(n) ? { value: n } : { skip: true, note: `${def.name} takes a number, and the directory sent “${value}”` };
    }
    if (def.type === 'yesno') return { value: value === true || /^(true|yes|1)$/i.test(String(value)) };
    if (def.type === 'multichoice') {
      const list = [].concat(value).map(String);
      const unknown = list.filter(v => !(def.choices || []).includes(v));
      return unknown.length
        ? { skip: true, note: `“${unknown.join('”, “')}” is not one of ${def.name}’s choices` }
        : { value: list };
    }
    if (def.type === 'choice' && !(def.choices || []).includes(String(value))) {
      return { skip: true, note: `“${value}” is not one of ${def.name}’s choices` };
    }
    return { value: String(value) };
  }
  if (field === 'managerId') {
    const manager = (state.directory || []).find(p => p.externalId && p.externalId === value);
    return manager ? { value: manager.id } : { value: null, note: `nobody here has the manager's id ${value}` };
  }
  if (field === 'status') return { value: value === false || value === 'false' ? 'deprovisioned' : 'active' };
  if (field === 'locationId') {
    const want = norm(value);
    const site = (state.locations || []).find(l => norm(l.name) === want)
      || (state.locations || []).find(l => want && l.type !== 'region' && norm(l.name).includes(want));
    return site ? { value: site.id } : { value: null, note: `no site here is called “${value}”` };
  }
  return { value: value == null ? null : String(value) };
}

/** How one field's value reads in a sentence. */
export function showValue(state, field, value) {
  if (value == null || value === '' || (Array.isArray(value) && !value.length)) return 'nothing';
  if (customKeyOf(field)) {
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
  }
  if (field === 'managerId') return findPerson(state, value)?.name || value;
  if (field === 'locationId') return (state.locations || []).find(l => l.id === value)?.name || value;
  if (field === 'status') return value === 'deprovisioned' ? 'Deprovisioned' : value === 'suspended' ? 'Suspended' : 'Active';
  return String(value);
}

/** The role a set of directory groups gives, by the provider's group mapping. First match wins. */
export function roleForGroups(provider, groups) {
  const rows = provider?.scim?.groups || [];
  const hit = rows.find(r => (groups || []).includes(r.group));
  return hit ? { role: hit.role, from: hit.group } : { role: provider?.scim?.defaultRole || 'employee', from: null };
}

/* ------------------------------------------------------------------ *
 * A role set by hand (W17.10.12.2)
 *
 * A synced person's role comes from the provider's group mapping. An
 * administrator may set it by hand instead; the person then carries
 * `roleSource: 'hand'` (with who and when), a later sync leaves the role
 * alone, and `roleMapped` remembers what the mapping gives, so the card can
 * offer the way back. A person nobody syncs has no mapping: their role is
 * always the one set here. Every change is a line in `syncRuns`, the log
 * identity changes already write, with the trigger 'hand'.
 * ------------------------------------------------------------------ */

/**
 * Where a staff person's role came from, in the card's words.
 * @returns {{ hand: boolean, label: string, provider: object|null, back: {role:string, group:string|null}|null }}
 */
export function roleOrigin(state, person) {
  const provider = providerOf(state, person);
  const role = person?.role || 'employee';
  /* W17.10.12.3: the provider that mapped this role was removed; the role stayed as it was. */
  if (!provider && person?.detachedFrom && person.roleSource !== 'hand') {
    return { hand: false, provider: null, back: null, label: `Kept from ${person.detachedFrom.name}` };
  }
  if (!provider || person?.roleSource === 'hand') {
    return {
      hand: true, label: 'Set by hand', provider,
      back: provider ? (person.roleMapped || mappedRoleGuess(provider, person)) : null,
    };
  }
  const guess = mappedRoleGuess(provider, person);
  const group = person.roleGroup !== undefined ? person.roleGroup : guess.group;
  return {
    hand: false, provider, back: null,
    label: group ? `From ${group}` : (role === (provider.scim?.defaultRole || 'employee') ? `${provider.name} default` : `From ${provider.name}`),
  };
}

/* A person synced before `roleGroup` was stored: the first mapped group that
 * gives their role, or the provider's default. */
function mappedRoleGuess(provider, person) {
  const role = person?.role || 'employee';
  const row = (provider?.scim?.groups || []).find(g => g.role === role);
  return row ? { role, group: row.group } : { role: provider?.scim?.defaultRole || 'employee', group: null };
}

/** Staff whose role lets them be assigned work are in `agents` too; a requester is not. */
function syncAgents(state, id) {
  const person = (state.directory || []).find(p => p.id === id);
  if (!person) return state;
  const assignable = (person.role || 'employee') !== 'employee';
  const listed = (state.agents || []).some(p => p.id === id);
  if (assignable && !listed) return { ...state, agents: [...(state.agents || []), { ...person }] };
  if (!assignable && listed) return { ...state, agents: state.agents.filter(p => p.id !== id) };
  return state;
}

function roleRun(state, person, detail, { now, byId, runId }) {
  return {
    ...state,
    syncRuns: [...(state.syncRuns || []), {
      id: runId, providerId: person.idpId || null, at: now, trigger: 'hand', byId: byId || null, simulated: false,
      entries: [{ kind: 'updated', personId: person.id, name: person.name, detail }],
    }],
  };
}

/** Set a staff person's role by hand. Unchanged state when the role is already that. */
export function setRoleIn(state, id, role, { now, byId, runId }) {
  const person = (state.directory || []).find(p => p.id === id);
  if (!person || !ROLE_WORD[role]) return state;
  const was = person.role || 'employee';
  if (was === role) return state;
  const origin = roleOrigin(state, person);
  const fields = {
    role, roleSource: 'hand', roleSetAt: now, roleSetById: byId || null,
    roleMapped: origin.provider ? (person.roleSource === 'hand' ? origin.back : { role: was, group: person.roleGroup !== undefined ? person.roleGroup : mappedRoleGuess(origin.provider, person).group }) : null,
    editedAt: now, editedById: byId || null,
  };
  let next = syncAgents(patchPersonIn(state, id, fields), id);
  next = roleRun(next, person, `Role: ${ROLE_WORD[was]} → ${ROLE_WORD[role]} · set by hand`, { now, byId, runId });
  return next;
}

/** Give a hand-set role back to the group mapping. */
export function mappingRoleIn(state, id, { now, byId, runId }) {
  const person = (state.directory || []).find(p => p.id === id);
  if (!person || person.roleSource !== 'hand') return state;
  const origin = roleOrigin(state, person);
  if (!origin.provider || !origin.back) return state;
  const was = person.role || 'employee';
  const to = origin.back.role;
  const fields = {
    role: to, roleGroup: origin.back.group || null,
    roleSource: null, roleSetAt: null, roleSetById: null, roleMapped: null,
    editedAt: now, editedById: byId || null,
  };
  let next = syncAgents(patchPersonIn(state, id, fields), id);
  next = roleRun(next, person,
    `Role: ${ROLE_WORD[was]} → ${ROLE_WORD[to]} · back to the ${origin.provider.name} mapping${origin.back.group ? ` (${origin.back.group})` : ''}`,
    { now, byId, runId });
  return next;
}

/**
 * Turn every waiting change into what a sync would do with it.
 *
 * @returns {{change:object, action:'create'|'link'|'update'|'deactivate'|'skip',
 *   person:object|null, fields:object, changes:{field:string,label:string,from:*,to:*}[],
 *   ignored:{label:string, reason:string}[], notes:string[], reason:string|null, role?:object}[]}
 */
export function planSync(state, providerId) {
  const provider = (state.identityProviders || []).find(p => p.id === providerId);
  if (!provider) return [];
  const mapping = provider.scim?.mapping || [];
  const linked = (state.directory || []).filter(p => p.idpId === providerId);

  return waitingChanges(state, providerId).map((change) => {
    const out = { change, action: 'skip', person: null, fields: {}, changes: [], ignored: [], notes: [], reason: null };

    /* Read the provider's attributes through the mapping. */
    const incoming = [];
    for (const [attribute, raw] of Object.entries(change.attributes || {})) {
      const row = mapping.find(m => m.attribute === attribute);
      if (!row) { out.ignored.push({ label: attribute, reason: 'no field is mapped to this attribute' }); continue; }
      const t = translate(state, row.field, raw);
      if (t.note) out.notes.push(t.note);
      if (t.skip) continue;
      incoming.push({ field: row.field, value: t.value, owner: row.owner });
    }

    const byExternal = linked.find(p => p.externalId === change.externalId) || null;
    const email = incoming.find(x => x.field === 'email')?.value;
    const byEmail = !byExternal && email ? (state.directory || []).find(p => norm(p.email) === norm(email)) || null : null;

    if (change.kind === 'create' && !byExternal) {
      /* A NEW PERSON takes every mapped attribute, whoever owns it afterwards:
       * "RelayHQ keeps it" means a sync will not CHANGE it, not that the first
       * value may not come from the directory. */
      const fields = {};
      for (const x of incoming) fields[x.field] = x.value;
      if (!fields.name || !fields.email) {
        return { ...out, reason: 'the directory sent no name or no email — check the attribute mapping' };
      }
      out.role = roleForGroups(provider, change.groups);
      if (byEmail) {
        /* Somebody with this email is already here — typed in, or imported.
         * The directory takes that record over rather than making a second one. */
        const takes = {};
        for (const x of incoming) if (x.owner === 'idp') takes[x.field] = x.value;
        return {
          ...out, action: 'link', person: byEmail, fields: takes,
          changes: diff(state, byEmail, takes),
        };
      }
      return { ...out, action: 'create', fields };
    }

    const person = byExternal;
    if (!person) return { ...out, reason: `nobody here has the directory id ${change.externalId}` };
    out.person = person;

    /* AN EXISTING PERSON only takes the fields the provider owns. */
    const takes = {};
    for (const x of incoming) {
      if (x.owner === 'idp') takes[x.field] = x.value;
      else out.ignored.push({ label: labelOf(state, x.field), reason: `${labelOf(state, x.field)} is kept in RelayHQ, so the directory's value is not taken` });
    }
    const changes = diff(state, person, takes);
    /* W17.10.12.2: A CHANGE THAT CARRIES GROUPS re-reads the role through the
     * group mapping — unless the role was set by hand in RelayHQ, which a sync
     * leaves alone and says so. What the mapping would give is remembered on a
     * hand-set person, so "Use the mapping" goes back to today's answer. */
    if (Array.isArray(change.groups)) {
      const mapped = roleForGroups(provider, change.groups);
      const now = person.role || 'employee';
      if (person.roleSource === 'hand') {
        out.roleMapped = { role: mapped.role, group: mapped.from };
        if (mapped.role !== now) {
          out.ignored.push({ label: 'Role', reason: `Role was set by hand, so the directory's ${ROLE_WORD[mapped.role]} is not taken` });
        }
      } else if (mapped.role !== now) {
        out.role = mapped;
        changes.push({ field: 'role', label: 'Role', from: now, to: mapped.role, text: `Role: ${ROLE_WORD[now]} → ${ROLE_WORD[mapped.role]}${mapped.from ? ` from ${mapped.from}` : ''}` });
      }
    }
    if (!changes.length) {
      return { ...out, reason: out.ignored.length ? out.ignored[0].reason : 'nothing differs from what is already here' };
    }
    const leaving = takes.status === 'deprovisioned' && person.status !== 'deprovisioned';
    return { ...out, action: leaving ? 'deactivate' : 'update', fields: takes, changes };
  });
}

function diff(state, person, fields) {
  const out = [];
  for (const [field, to] of Object.entries(fields)) {
    const from = valueIn(person, field);
    if (JSON.stringify(from ?? '') === JSON.stringify(to ?? '')) continue;
    const label = labelOf(state, field);
    out.push({ field, label, from, to, text: `${label}: ${showValue(state, field, from)} → ${showValue(state, field, to)}` });
  }
  return out;
}

const ROLE_WORD = { admin: 'Administrator', agent: 'Agent', manager: 'Manager', employee: 'Requester' };

/** Only the custom fields of a set of mapped values. */
function customOnly(fields) {
  return Object.fromEntries(Object.entries(fields || {}).filter(([field, v]) => customKeyOf(field) && v != null && v !== ''));
}

/** "Cost center CC-300 Product" — each custom value a joiner arrives with, for a sentence. */
export function customFacts(state, fields) {
  return Object.entries(customOnly(fields)).map(([field, v]) => `${labelOf(state, field)} ${showValue(state, field, v)}`);
}

/**
 * Apply the plan: write the people, mark the changes taken, write the log.
 *
 * @param {object} state
 * @param {string} providerId
 * @param {{now:string, byId:string|null, runId:string}} opts
 * @returns {{state:object, run:object, plan:object[]}}
 */
export function applySync(state, providerId, { now, byId, runId }) {
  const plan = planSync(state, providerId);
  let next = state;
  const entries = [];
  const stamp = { idpId: providerId, syncedAt: now };

  for (const step of plan) {
    const { change } = step;
    if (step.action === 'create') {
      const role = step.role.role;
      const person = {
        id: change.personId,
        name: step.fields.name,
        email: step.fields.email,
        title: step.fields.title || '',
        department: step.fields.department || '',
        kind: 'employee',
        ...(role !== 'employee' ? { role } : {}),
        /* Which mapped group gave the role (null: none matched, the default). */
        roleGroup: step.role.from || null,
        jobFunction: change.jobFunction || null,
        managerId: step.fields.managerId ?? null,
        locationId: step.fields.locationId ?? null,
        phone: step.fields.phone ?? null,
        status: step.fields.status || 'active',
        source: 'idp',
        createdAt: now.slice(0, 10),
        createdById: null,
        importId: null,
        externalId: change.externalId,
        linkedAt: now,
        notes: '',
        /* Custom fields the directory sent, under their canonical names. */
        ...patchFrom(null, customOnly(step.fields)),
        ...stamp,
      };
      next = {
        ...next,
        directory: [...(next.directory || []), person],
        /* Somebody whose group makes them an agent, a manager or an admin can be
         * assigned work, so they join `agents` — the same person, twice. */
        agents: role !== 'employee'
          ? [...(next.agents || []), { ...person }]
          : next.agents,
      };
      const manager = findPerson(next, person.managerId);
      entries.push({
        kind: 'created', personId: person.id, name: person.name,
        detail: [
          person.title, person.department,
          manager ? `reports to ${manager.name}` : null,
          person.locationId ? showValue(next, 'locationId', person.locationId) : null,
          `role ${ROLE_WORD[role]}${step.role.from ? ` from ${step.role.from}` : ' — in no mapped group'}`,
          ...customFacts(next, step.fields),
        ].filter(Boolean).join(' · '),
        notes: step.notes,
      });
    } else if (step.action === 'link') {
      next = patchPersonIn(next, step.person.id, {
        ...patchFrom(findPerson(next, step.person.id), step.fields), source: 'idp', externalId: change.externalId, linkedAt: now, ...stamp,
      });
      entries.push({
        kind: 'linked', personId: step.person.id, name: step.person.name,
        detail: ['Matched by email to a person already here', ...step.changes.map(c => c.text)].join(' · '),
        notes: step.notes,
      });
    } else if (step.action === 'update') {
      next = patchPersonIn(next, step.person.id, {
        ...patchFrom(findPerson(next, step.person.id), step.fields), ...stamp,
        ...(step.role ? { role: step.role.role, roleGroup: step.role.from } : {}),
        ...(step.roleMapped ? { roleMapped: step.roleMapped } : {}),
      });
      if (step.role) next = syncAgents(next, step.person.id);
      entries.push({
        kind: 'updated', personId: step.person.id, name: step.person.name,
        detail: step.changes.map(c => c.text).join(' · '),
        ignored: step.ignored, notes: step.notes,
      });
    } else if (step.action === 'deactivate') {
      next = patchPersonIn(next, step.person.id, {
        ...patchFrom(findPerson(next, step.person.id), step.fields), statusAt: now, statusBy: providerId, ...stamp,
      });
      const still = stillAttached(next, step.person.id);
      entries.push({
        kind: 'deactivated', personId: step.person.id, name: step.person.name,
        detail: still.parts.length ? still.parts.join(' · ') : 'Nothing was attached to them',
        still: still.parts,
        notes: step.notes,
      });
    } else {
      entries.push({
        kind: 'skipped', personId: step.person?.id || null,
        name: step.person?.name || change.attributes?.displayName || change.externalId,
        detail: step.reason || 'not applied',
      });
    }
  }

  const taken = new Map(plan.map(s => [s.change.id, s.action === 'skip' ? 'skipped' : 'applied']));
  const touched = new Set(entries.filter(e => e.kind !== 'skipped').map(e => e.personId));
  const run = { id: runId, providerId, at: now, trigger: 'manual', byId: byId || null, simulated: true, entries };

  next = {
    ...next,
    /* A full sync confirms everybody the provider still has, not only the people it changed. */
    directory: (next.directory || []).map(p =>
      (p.idpId === providerId && p.status !== 'deprovisioned' && !touched.has(p.id) ? { ...p, syncedAt: now } : p)),
    identityChanges: (next.identityChanges || []).map(c =>
      (taken.has(c.id) ? { ...c, state: taken.get(c.id), appliedAt: now, runId } : c)),
    identityProviders: (next.identityProviders || []).map(p =>
      (p.id === providerId ? { ...p, scim: { ...p.scim, lastSyncAt: now } } : p)),
    syncRuns: [...(next.syncRuns || []), run],
  };
  return { state: next, run, plan };
}

/* ------------------------------------------------------------------ *
 * 3. What an import does
 * ------------------------------------------------------------------ */

/** The columns an import understands, and the headings people actually type for them. */
export const IMPORT_COLUMNS = {
  internal: ['name', 'email', 'title', 'department', 'manager', 'location', 'phone'],
  external: ['name', 'email', 'organization', 'title', 'phone', 'timezone'],
};

const COLUMN_ALIASES = {
  name: ['name', 'full name', 'fullname', 'display name', 'displayname'],
  email: ['email', 'e-mail', 'email address', 'mail', 'username'],
  title: ['title', 'job title', 'jobtitle', 'role'],
  department: ['department', 'dept', 'team'],
  manager: ['manager', 'manager email', 'manager_email', 'manageremail', 'reports to'],
  location: ['location', 'site', 'office'],
  phone: ['phone', 'telephone', 'mobile', 'phone number'],
  organization: ['organization', 'organisation', 'company', 'org', 'account'],
  timezone: ['timezone', 'time zone', 'tz'],
};

/** Split delimited text into cells. Quoted cells may hold the delimiter, a newline and "" for a quote. */
function splitRows(text, delimiter) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const src = String(text || '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell);
  rows.push(row);
  return rows.map(r => r.map(c => c.trim()));
}

/**
 * Read pasted or uploaded rows. The first row names the columns. Commas, tabs
 * (what a spreadsheet puts on the clipboard) and semicolons all work.
 *
 * @returns {{columns:string[], unknown:string[], rows:{line:number, cells:object}[], error:string|null}}
 */
export function parseCsv(text) {
  const src = String(text || '');
  if (!src.trim()) return { columns: [], unknown: [], rows: [], error: null };
  const head = src.replace(/\r\n?/g, '\n').split('\n').find(l => l.trim()) || '';
  const delimiter = head.includes('\t') ? '\t' : (head.split(';').length > head.split(',').length ? ';' : ',');
  const table = splitRows(src, delimiter).filter(r => r.some(c => c !== ''));
  if (!table.length) return { columns: [], unknown: [], rows: [], error: null };

  /* "E-mail", "e_mail" and "e mail" are one heading. */
  const heading = (h) => norm(h).replace(/[\s_-]+/g, ' ');
  const header = table[0].map(heading);
  const keys = header.map(h => Object.keys(COLUMN_ALIASES).find(k => COLUMN_ALIASES[k].some(alias => heading(alias) === h)) || null);
  const columns = keys.filter(Boolean);
  const unknown = table[0].filter((_, i) => !keys[i] && table[0][i] !== '');
  if (!columns.includes('name') || !columns.includes('email')) {
    return {
      columns, unknown, rows: [],
      error: 'The first row has to name the columns, and two of them must be name and email.',
    };
  }
  const rows = table.slice(1).map((cells, i) => {
    const out = {};
    keys.forEach((k, c) => { if (k && out[k] === undefined) out[k] = cells[c] || ''; });
    return { line: i + 2, cells: out };
  });
  return { columns, unknown, rows, error: null };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Say what an import would do, row by row.
 *
 * @param {object} state
 * @param {ReturnType<typeof parseCsv>} parsed
 * @param {'internal'|'external'} audience
 * @returns {{rows:{line:number, name:string, email:string, verdict:'create'|'update'|'skip',
 *   reason:string|null, person:object|null, fields:object, changes:object[], ignored:object[], notes:string[]}[],
 *   counts:{create:number, update:number, skip:number}}}
 */
export function planImport(state, parsed, audience) {
  const external = audience === 'external';
  const selfOrgId = state.settings?.selfOrgId || null;
  const customers = (state.organizations || []).filter(o => o.id !== selfOrgId);
  const seen = new Map();
  const rows = [];

  for (const { line, cells } of parsed.rows || []) {
    const name = cells.name || '';
    const email = cells.email || '';
    const row = { line, name, email, verdict: 'skip', reason: null, person: null, fields: {}, changes: [], ignored: [], notes: [] };
    rows.push(row);

    if (!name) { row.reason = 'No name'; continue; }
    if (!email) { row.reason = 'No email address'; continue; }
    if (!EMAIL.test(email)) { row.reason = `“${email}” is not an email address`; continue; }
    if (seen.has(norm(email))) { row.reason = `Same email as row ${seen.get(norm(email))}`; continue; }
    seen.set(norm(email), line);

    const existing = personByEmail(state, email);
    if (existing && isContact(existing) !== external) {
      row.reason = external
        ? 'Already here as a member of staff, not a customer'
        : 'Already here as a customer contact, not staff';
      continue;
    }

    /* What the row says, turned into person fields. Only columns the file has,
     * and only cells that are not empty: an empty cell never erases a value. */
    const fields = { name, email };
    if (cells.title) fields.title = cells.title;
    if (cells.phone) fields.phone = cells.phone;
    if (!external) {
      if (cells.department) fields.department = cells.department;
      if (cells.manager) {
        const manager = (state.directory || []).find(p => norm(p.email) === norm(cells.manager));
        if (manager) fields.managerId = manager.id;
        else row.notes.push(`No one here has the manager's email ${cells.manager} — manager left as it is`);
      }
      if (cells.location) {
        const site = (state.locations || []).find(l => norm(l.name) === norm(cells.location));
        if (site) fields.locationId = site.id;
        else row.notes.push(`No site here is called “${cells.location}” — location left as it is`);
      }
    } else {
      if (cells.timezone) fields.timezone = cells.timezone;
      const domain = norm(email.split('@')[1]);
      const org = cells.organization
        ? customers.find(o => norm(o.name) === norm(cells.organization))
        : customers.find(o => norm(o.domain) === domain);
      if (!org) {
        row.reason = cells.organization
          ? `No customer organization here is called “${cells.organization}”`
          : `No organization given, and none here uses the domain ${domain}`;
        continue;
      }
      if (!cells.organization) row.notes.push(`Organization taken from the email domain: ${org.name}`);
      fields.orgId = org.id;
    }

    if (!existing) { row.verdict = 'create'; row.fields = fields; continue; }

    row.person = existing;
    const provider = providerOf(state, existing);
    const owned = ownedFields(provider);
    const takes = {};
    for (const [field, to] of Object.entries(fields)) {
      if ((existing[field] ?? '') === (to ?? '')) continue;
      if (field === 'orgId') {
        row.ignored.push({ label: 'Organization', reason: 'An import does not move a contact to another organization' });
        continue;
      }
      if (owned.has(field)) {
        row.ignored.push({ label: fieldLabel(field), reason: `${fieldLabel(field)} is managed by ${provider.name}` });
        continue;
      }
      takes[field] = to;
    }
    row.changes = Object.entries(takes).map(([field, to]) => ({
      field, label: importLabel(field), from: existing[field] ?? null, to,
      text: `${importLabel(field)}: ${showValue(state, field, existing[field])} → ${showValue(state, field, to)}`,
    }));
    if (!row.changes.length) {
      row.reason = row.ignored.length
        ? `Synced from ${provider?.name || 'a directory'}, which owns ${row.ignored.map(x => x.label).join(', ')}`
        : 'Already here, and nothing in this row differs';
      continue;
    }
    row.verdict = 'update';
    row.fields = takes;
  }

  const counts = { create: 0, update: 0, skip: 0 };
  for (const r of rows) counts[r.verdict] += 1;
  return { rows, counts };
}

function importLabel(field) {
  return field === 'timezone' ? 'Time zone' : fieldLabel(field);
}

/**
 * Write the plan that was shown. Created people are marked as imported and
 * point at the import; an updated person keeps their own origin and records
 * which import last changed them.
 *
 * @param {object} state
 * @param {ReturnType<typeof planImport>} plan
 * @param {{audience:'internal'|'external', name:string, now:string, byId:string, importId:string, makeId:(prefix:string)=>string}} opts
 */
export function applyImport(state, plan, { audience, name, now, byId, importId, makeId }) {
  const external = audience === 'external';
  const provenance = {
    status: 'active', source: 'import', createdAt: now.slice(0, 10), createdById: null,
    importId, idpId: null, externalId: null, linkedAt: null, syncedAt: null, notes: '',
  };
  let next = state;
  const createdIds = [];
  const updatedIds = [];

  for (const row of plan.rows) {
    if (row.verdict === 'create') {
      const id = makeId(external ? 'con' : 'usr');
      const person = external
        ? { id, name: row.fields.name, email: row.fields.email, orgId: row.fields.orgId,
            title: row.fields.title || '', phone: row.fields.phone || null, vip: false,
            timezone: row.fields.timezone || null, ...provenance }
        : { id, name: row.fields.name, email: row.fields.email, title: row.fields.title || '',
            department: row.fields.department || '', kind: 'employee', jobFunction: null,
            managerId: row.fields.managerId || null, locationId: row.fields.locationId || null,
            phone: row.fields.phone || null, ...provenance };
      next = external
        ? { ...next, contacts: [...(next.contacts || []), person] }
        : { ...next, directory: [...(next.directory || []), person] };
      createdIds.push(id);
    } else if (row.verdict === 'update') {
      next = patchPersonIn(next, row.person.id, {
        ...row.fields, lastImportId: importId, lastImportAt: now, lastImportFields: row.changes.map(c => c.label),
      });
      updatedIds.push(row.person.id);
    }
  }

  const record = {
    id: importId, name, audience, at: now, byId, rows: plan.rows.length, createdIds, updatedIds,
    skipped: plan.rows.filter(r => r.verdict === 'skip').map(r => ({ row: r.line, name: r.name || r.email || '—', reason: r.reason })),
  };
  return { state: { ...next, peopleImports: [...(next.peopleImports || []), record] }, record };
}

/* ------------------------------------------------------------------ *
 * A person typed in by hand
 * ------------------------------------------------------------------ */

/** Why a draft cannot be created yet, or null when it can. */
export function draftProblem(state, draft, external) {
  if (!String(draft.name || '').trim()) return 'A person needs a name.';
  if (!String(draft.email || '').trim()) return 'A person needs an email address.';
  if (!EMAIL.test(String(draft.email).trim())) return 'That is not an email address.';
  const taken = personByEmail(state, draft.email);
  if (taken) return `${taken.name} already has that email address.`;
  if (external && !draft.orgId) return 'A customer contact belongs to an organization.';
  return null;
}

/** The record a draft becomes. */
export function personFromDraft(draft, { external, id, now, byId }) {
  const provenance = {
    status: 'active', source: 'manual', createdAt: now.slice(0, 10), createdById: byId || null,
    importId: null, idpId: null, externalId: null, linkedAt: null, syncedAt: null,
    notes: draft.notes || '',
  };
  const base = { id, name: String(draft.name).trim(), email: String(draft.email).trim(), title: String(draft.title || '').trim(), phone: String(draft.phone || '').trim() || null };
  return external
    ? { ...base, orgId: draft.orgId, vip: !!draft.vip, timezone: String(draft.timezone || '').trim() || null, ...provenance }
    : { ...base, department: String(draft.department || '').trim(), kind: 'employee', jobFunction: draft.jobFunction || null,
        managerId: draft.managerId || null, locationId: draft.locationId || null, ...provenance };
}
