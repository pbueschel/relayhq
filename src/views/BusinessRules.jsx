import React, { useState, useMemo, useCallback } from 'react';
import {
  Filter, Inbox, Route, Stamp, Timer, Plus, Trash2, Pencil, ChevronUp, ChevronDown,
  Play, Check, X, AlertTriangle, CornerDownRight, Users, Clock, Zap,
  ArrowRight, Tag, Bell, UserPlus, ListChecks, Workflow, Flag, Layers, FlaskConical,
  Building2, User, Target, Hourglass, Split, ShieldCheck, SkipForward, Ban,
  FileQuestion, Gauge, Send, ArrowUpRight,
} from 'lucide-react';
import {
  useTheme, cx, ACCENT_HUES, ICON, DENSITY, PRIORITY, priorityMeta, statusMeta, ENTITIES,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill, PriorityFlag,
  Avatar, AvatarStack, EmptyState, Card, Section, GroupLabel, ListRow, Stat,
  Banner, Divider,
  Field, Input, Textarea, Select, Checkbox, Toggle, TileGroup, SearchInput,
  Modal,
  SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, setCollection, addTo, patchIn, removeFrom, uid } from '@/store/store.js';
import {
  FIELDS, FIELD_BY_ID, ALL_OPERATORS, operatorsFor, operatorLabel, fieldLabel,
  isNullary, evaluate, explain, emptyGroup, defaultRowFor, countRows,
} from '@/lib/conditions.js';
import {
  APPROVER_KINDS, STAGE_RULES, TIMEOUT_ACTIONS,
  resolveApprovers, describeApprover, startApproval, progress,
} from '@/lib/approvals.js';
import { runRules, notAssignedSentence } from '@/lib/rules.js';
import { offerable, statusLabel } from '@/lib/people.js';
import { resolveSlaPolicy } from '@/lib/sla.js';
import { useMultiCompany } from '@/lib/tenancy.js';
import { navigate, openCard, closeCard } from '@/lib/router.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { Q, USR, SF, CAT } from '@/store/seed/ids.js';

/**
 * Business Rules — queues, routing, the condition builder, approval policies, SLA.
 *
 * v1 modelled rules and never ran them. This module runs them: the tester
 * evaluates the real condition engine against a sample record, renders the
 * per-row trace from explain(), and then APPLIES the matched actions in order
 * so you can see the record that comes out the other end — including which rule
 * set which field, and the General-queue fallback when nothing routed it.
 *
 * The executor itself is '@/lib/rules.js', not this file. It used to live here,
 * which meant the only way to run rules on a real submission was for one view
 * to import another. Same function, same output, one home.
 *
 * Routing is derived, never authored here. One source of truth: a request form's
 * routing.queueId. The Routing list walks the catalog and reports what that
 * produces, so the two can never drift.
 *
 * PHASE 3 (audit 2026-11-27, R10). Five kinds of record sit behind this one nav
 * item, and they used to open three different ways — a row click, a pencil
 * icon, or not at all. Now:
 *   - the menu (click two) is Queues · Routing · Rules · Approval policies · SLA,
 *     at #/rules/<queues|routing|rules|approvals|sla>;
 *   - every row on every list opens its record's card on a plain click;
 *   - a record's address is ?card=queue:<id> | rule:<id> | policy:<id> | sla:<id>,
 *     so the rest of the product can link to "the policy" or "the queue";
 *   - each card is ONE scroll in the ticket card's anatomy — name → when → then →
 *     test — with no second row of tabs, and it edits in place.
 * The four cards are named exports (QueueCard, RuleCard, PolicyCard, SlaCard),
 * mounted by src/cards/CardHost.jsx. This file mounts no record modal itself.
 *
 * ROUND TWO (2026-11-28). A person is a record with a card now, so wherever this
 * module prints a person whose id it holds — a queue's members, the person a
 * rule assigns or notifies, a named approver on a policy stage, who a policy
 * resolves to — the name is the shared PersonLink. A name inside a control (a
 * select's option, a checkbox's label) is that control's own text and stays one.
 * Nothing here is a note: a rule's, queue's, policy's or SLA's description is a
 * property of the record and still writes as it is typed.
 */

/* ==================================================================== *
 * Constants
 * ==================================================================== */

/* The module's signature gradient key — rose→orange, which is what v1 put behind
 * every "New …" action in this module. Read by ModuleHeader and Button variant="grad". */
const MODULE = 'rules';

/* The module's menu. Entity accents come from the ENTITIES registry, never
 * restated as literals — a queue is the same colour here as it is in the sidebar
 * and on a ticket. */
const MENU = [
  { value: 'queues',    label: 'Queues',            icon: Inbox,  accent: ENTITIES.queue.hue },
  { value: 'routing',   label: 'Routing',           icon: Route,  accent: ENTITIES.subform.hue },
  { value: 'rules',     label: 'Rules',             icon: Filter, accent: ENTITIES.rule.hue },
  { value: 'approvals', label: 'Approval policies', icon: Stamp,  accent: ENTITIES.approval.hue },
  { value: 'sla',       label: 'SLA',               icon: Timer,  accent: 'emerald' },
];

const TRIGGERS = [
  { value: 'on_create',        label: 'On create',    icon: Plus,       hint: 'Record submitted' },
  { value: 'on_update',        label: 'On update',    icon: Pencil,     hint: 'Any field edited' },
  { value: 'on_status_change', label: 'Status change', icon: ArrowRight, hint: 'Status moves' },
  /* `noRunner` — nothing in src/ holds a timer, so a scheduled rule fires only
   * when somebody presses Test. The hint and the row chip say that instead of
   * promising an hourly tick that never comes; a real scheduler would also have
   * to replay over the seeded tickets, which would reclassify records the specs
   * were written against. Authorable, testable, and honest about not running. */
  { value: 'scheduled',        label: 'Scheduled',    icon: Clock,      hint: 'Runs only in the tester', noRunner: true },
];

const TRIGGER_BY_VALUE = TRIGGERS.reduce((acc, t) => { acc[t.value] = t; return acc; }, {});

/** Queue audience — the three values the queue card writes, spelled once. */
const AUDIENCES = [
  { value: 'internal', label: 'Internal staff' },
  { value: 'external', label: 'Customers' },
  { value: 'both', label: 'Both audiences' },
];

/** The module's accent — the rose half of its rose→orange gradient. */
const ACCENT = ENTITIES.rule.hue;

const ACTION_TYPES = [
  { value: 'set_priority',   label: 'Set priority',    icon: Flag,       accent: 'orange' },
  { value: 'assign_queue',   label: 'Assign queue',    icon: Inbox,      accent: ENTITIES.queue.hue },
  { value: 'assign_user',    label: 'Assign person',   icon: UserPlus,   accent: 'violet' },
  { value: 'add_label',      label: 'Add label',       icon: Tag,        accent: 'teal' },
  { value: 'notify',         label: 'Notify',          icon: Bell,       accent: 'amber' },
  { value: 'start_approval', label: 'Start approval',  icon: Stamp,      accent: ENTITIES.approval.hue },
  { value: 'create_task',    label: 'Create task',     icon: ListChecks, accent: ENTITIES.task.hue },
  { value: 'run_automation', label: 'Run automation',  icon: Workflow,   accent: ENTITIES.automation.hue },
];

const ACTION_BY_TYPE = ACTION_TYPES.reduce((acc, a) => { acc[a.value] = a; return acc; }, {});

const NOTIFY_KINDS = [
  { value: 'user', label: 'A specific person' },
  { value: 'queue', label: 'Everyone in a queue' },
  { value: 'requester', label: 'The requester' },
  { value: 'manager', label: "The requester's manager" },
];

/** FIELDS grouped for the field picker's optgroups. Module scope — computed once. */
const FIELD_GROUPS = FIELDS.reduce((acc, f) => {
  (acc[f.group] || (acc[f.group] = [])).push(f);
  return acc;
}, {});

/* ==================================================================== *
 * Pure helpers
 * ==================================================================== */

const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const uniq = (list) => Array.from(new Set(list.filter(Boolean)));
const isGroupNode = (n) => n && Array.isArray(n.rows);
const joinDots = (parts) => parts.filter(Boolean).join(' · ');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** 1 → 1st, 2 → 2nd, 11 → 11th. A rule's place in the run is an ordinal. */
const ordinal = (n) => {
  const tail = n % 100;
  if (tail >= 11 && tail <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
};
/** A person's name from the directory, or the bare id when the directory does not hold it. */
const personName = (directory, id) => (directory || []).find((p) => p.id === id)?.name || String(id);
/** A ticket that is resolved or closed is no longer waiting on anybody. */
const isDone = (status) => ['done', 'closed'].includes(statusMeta(status).group);

function moveIn(list, index, delta) {
  const next = list.slice();
  const target = index + delta;
  if (target < 0 || target >= next.length) return list;
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

/* --- condition tree editing, by index path --- */

function updateAt(group, path, fn) {
  if (!path.length) return fn(group);
  const [i, ...rest] = path;
  const rows = (group.rows || []).slice();
  rows[i] = updateAt(rows[i], rest, fn);
  return { ...group, rows };
}

function removeAt(group, path) {
  const parent = path.slice(0, -1);
  const i = path[path.length - 1];
  return updateAt(group, parent, (g) => ({ ...g, rows: (g.rows || []).filter((_, k) => k !== i) }));
}

function appendAt(group, path, node) {
  return updateAt(group, path, (g) => ({ ...g, rows: [...(g.rows || []), node] }));
}

/**
 * Keep a stored id selectable even when its source collection has not loaded —
 * or, given `pool`, when the list offered for a NEW choice leaves it out: a
 * person who is no longer active stays selectable on the record that already
 * names them, labelled from the pool ("Devon Okafor (deprovisioned) · …").
 */
function withCurrent(options, value, pool = null) {
  if (value == null || value === '' || Array.isArray(value)) return options;
  if (options.some((o) => o.value === value)) return options;
  const kept = (pool || []).find((o) => o.value === value);
  return [...options, kept || { value, label: String(value) }];
}

/**
 * A person as a native option. An option cannot hold a component, so a person
 * who is not active carries the status in the label's own words (W17.2).
 */
function personOption(p) {
  const status = statusLabel(p);
  return { value: p.id, label: `${p.name}${status ? ` (${status.toLowerCase()})` : ''} · ${p.title}` };
}

function labelIn(options, value, fallback = '—') {
  if (value == null || value === '') return fallback;
  return options.find((o) => o.value === value)?.label || String(value);
}

/** Read/write a dotted path immutably — the sample-context editor's whole job. */
function setPath(obj, path, value) {
  const [head, ...rest] = String(path).split('.');
  const base = obj || {};
  if (!rest.length) return { ...base, [head]: value };
  return { ...base, [head]: setPath(base[head], rest.join('.'), value) };
}

function getPath(obj, path) {
  return String(path).split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/**
 * One-line summary of a condition tree with reference ids resolved to names.
 * summarize() in the engine is pure and has no access to the collections, so it
 * prints "Submitted form is sf-new-hire". Here we can do better.
 */
function readableSummary(group, options) {
  if (!isGroupNode(group) || !(group.rows || []).length) return 'Always — no conditions';
  const join = group.match === 'any' ? ' or ' : ' and ';
  return group.rows.map((r) => {
    if (isGroupNode(r)) return `(${readableSummary(r, options)})`;
    const field = FIELD_BY_ID[r.field];
    const opts = optionsForField(field, options);
    const show = (v) => (field?.optionsFrom ? labelIn(opts, v, String(v)) : String(v));
    const value = Array.isArray(r.value) ? r.value.map(show).join(', ') : show(r.value ?? '—');
    return `${fieldLabel(r.field)} ${operatorLabel(r.op)}${isNullary(r.op) ? '' : ' ' + value}`;
  }).join(join);
}

/** Render any context value for the trace's ACTUAL column. */
function fmtValue(v) {
  if (v === undefined) return 'not set';
  if (v === null) return 'null';
  if (Array.isArray(v)) return v.length ? v.join(', ') : 'empty list';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (v === '') return 'empty';
  return String(v);
}

/* --- routing derivation --- */

function deriveRouting(catalog, subforms) {
  const byId = new Map((subforms || []).map((s) => [s.id, s]));
  const rows = [];
  const attached = new Set();

  const walk = (nodes, trail) => {
    for (const node of nodes || []) {
      const path = [...trail, node];
      if (node.type === 'item') {
        for (const sid of node.subformIds || []) {
          attached.add(sid);
          const sf = byId.get(sid);
          rows.push({
            key: `${node.id}:${sid}`,
            path,
            subformId: sid,
            subform: sf || null,
            queueId: sf?.routing?.queueId || null,
            approvalPolicyId: sf?.approvalPolicyId || null,
            audience: sf?.audience || node.audience || 'both',
          });
        }
      }
      if (node.children) walk(node.children, path);
    }
  };
  walk(catalog, []);

  const orphans = (subforms || []).filter((s) => !attached.has(s.id));
  return { rows, orphans };
}

function flattenCatalogItems(nodes, out = []) {
  for (const n of nodes || []) {
    if (n.type === 'item') out.push(n);
    if (n.children) flattenCatalogItems(n.children, out);
  }
  return out;
}

/* ==================================================================== *
 * Shared data hook — everything a picker in this module needs
 * ==================================================================== */

function useRulesData() {
  const queues = useStore((s) => s.queues) || [];
  const rules = useStore((s) => s.rules) || [];
  const policies = useStore((s) => s.approvalPolicies) || [];
  const slas = useStore((s) => s.slaPolicies) || [];
  const directory = useStore((s) => s.directory) || [];
  const subforms = useStore((s) => s.subforms) || [];
  const catalog = useStore((s) => s.catalog) || [];
  const automations = useStore((s) => s.automations) || [];
  const serviceItems = useStore((s) => s.serviceItems) || [];
  const serviceCategories = useStore((s) => s.serviceCategories) || [];
  const settings = useStore((s) => s.settings) || {};

  const options = useMemo(() => ({
    queues: queues.map((q) => ({ value: q.id, label: q.name })),
    subforms: subforms.map((s) => ({ value: s.id, label: s.name })),
    catalogItems: flattenCatalogItems(catalog).map((n) => ({ value: n.id, label: n.name })),
    departments: uniq(directory.map((p) => p.department)).sort().map((d) => ({ value: d, label: d })),
    /* Offered for a new choice: active people only. `everyone` is the pool a
     * stored choice is labelled from (withCurrent's third argument). */
    people: offerable(directory).map(personOption),
    everyone: directory.map(personOption),
    policies: policies.map((p) => ({ value: p.id, label: p.name })),
    automations: automations.map((a) => ({ value: a.id, label: a.name })),
    roles: uniq(directory.map((p) => p.role)).map((r) => ({ value: r, label: r })),
    /* `Service item` and `Service category` are condition fields with
     * `optionsFrom` these two, and neither was ever loaded — so a rule keyed on
     * a service category offered an empty picker and read back as a raw id. */
    serviceItems: serviceItems.map((x) => ({ value: x.id, label: x.name })),
    serviceCategories: serviceCategories.map((x) => ({ value: x.id, label: x.name })),
  }), [queues, subforms, catalog, directory, policies, automations, serviceItems, serviceCategories]);

  return { queues, rules, policies, slas, directory, subforms, catalog, automations, settings, options };
}

/** Options for a condition field, resolved against live collections. */
function optionsForField(field, options) {
  if (!field) return [];
  if (field.optionsFrom) return options[field.optionsFrom] || [];
  return (field.options || []).map((o) => ({ value: o, label: o }));
}

/* ==================================================================== *
 * Root — the menu
 * ==================================================================== */

export default function BusinessRules({ route }) {
  const sub = MENU.some((m) => m.value === route?.sub) ? route.sub : 'queues';
  const data = useRulesData();
  const routing = useMemo(() => deriveRouting(data.catalog, data.subforms), [data.catalog, data.subforms]);

  const counts = {
    queues: data.queues.length,
    routing: routing.rows.length,
    rules: data.rules.length,
    approvals: data.policies.length,
    sla: data.slas.length,
  };

  /**
   * THE MENU — click two, and the only thing that changes which list is showing.
   * It switches WHAT you are looking at — queues, routing, rules, policies,
   * clocks — so it rides centred in the header's first row, and each list owns
   * the rest of the header: its own primary action, its own scoped search, and
   * the filters that make sense for the records it lists.
   *
   * `inline` because a header nav is 30px and must shrink by scrolling — the
   * standalone bar cannot shrink at all, so the last entry would be clipped away.
   */
  const menu = (
    <SubTabs
      value={sub}
      onChange={(v) => navigate('rules', v)}
      items={MENU.map((x) => ({ ...x, count: counts[x.value] }))}
      inline
    />
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {sub === 'queues' && <QueuesMenu data={data} routing={routing} menu={menu} />}
      {sub === 'routing' && <RoutingMenu data={data} routing={routing} menu={menu} />}
      {sub === 'rules' && <RulesMenu data={data} menu={menu} />}
      {sub === 'approvals' && <PoliciesMenu data={data} menu={menu} />}
      {sub === 'sla' && <SlaMenu data={data} menu={menu} />}
    </div>
  );
}

/* ==================================================================== *
 * THE CARD — one anatomy for a queue, a rule, an approval policy and an SLA
 *
 * Every record in this module opens as the card the ticket established: tinted
 * header · a strip saying where the record stands, with its own actions · the
 * body as ONE SCROLL of stacked blocks, name → when → then → test · a footer
 * with one primary action. Nothing sits behind a second row of tabs.
 *
 * READ FIRST, EDIT IN PLACE. A card opens on a record you can read, and every
 * control on it writes straight through to the store, the way the ticket card
 * does. There is no draft, no Save, and nothing to lose by pressing outside.
 * The one exception is a record that does not exist yet (`?card=rule:new`):
 * that is a local draft until "Create" puts it in the store, because a
 * half-typed rule must not exist — or run — before somebody says so.
 *
 * The host (src/cards/CardHost.jsx) mounts these from `?card=kind:id`, over
 * whatever page is showing. Nothing in this file mounts a record modal itself.
 * ==================================================================== */

/** `?card=rule:new` — a record that does not exist until "Create" is pressed. */
const NEW_ID = 'new';

/** For a control inside a clickable row: its own press, or Enter on it, must not also open the row. */
const stopBubble = (e) => e.stopPropagation();

/**
 * The design system's Toggle draws its thumb with no `left`, so the thumb rests
 * wherever text-align puts an empty line — and a <button> centres its text. The
 * thumb therefore sat 18px right of where it belongs: off the end of the track
 * when on, and in the "on" half when off (measured in Chrome, 2026-11-27). The
 * fix belongs in src/ds/forms.jsx, which is not this module's file; until it
 * lands there, every Toggle here is told where its text starts.
 */
const TOGGLE_FIX = 'text-left';

/** A card's record and the one way to change it. */
function useRecordEditor(collection, id, makeNew) {
  const isNew = id === NEW_ID;
  const stored = useStore((s) => (isNew ? null : (s[collection] || []).find((r) => r.id === id) || null));
  const [draft, setDraft] = useState(() => (isNew ? makeNew() : null));
  const record = isNew ? draft : stored;
  const recordId = record?.id;
  const patch = useCallback((fields) => {
    if (isNew) setDraft((d) => ({ ...d, ...(typeof fields === 'function' ? fields(d) : fields) }));
    else if (recordId) patchIn(collection, recordId, fields);
  }, [isNew, collection, recordId]);
  return { record, patch, isNew };
}

/** A draft becomes a record: store it, then put its own address where the draft's was. */
function createRecord(collection, kind, record) {
  addTo(collection, record);
  closeCard();
  openCard(kind, record.id);
}

/**
 * A name that opens its record's card in the frame. Everything a card names —
 * a queue, a rule, a policy, a request form, a ticket — is one of these. The
 * border and the arrow are what tell it apart from a chip that only states a value.
 */
function OpenLink({ kind, id, accent = 'gray', icon, children, title }) {
  const { a } = useTheme();
  const c = a(accent);
  return (
    <button
      onClick={(e) => { e.stopPropagation(); openCard(kind, id); }}
      title={title}
      className={cx('inline-flex items-center max-w-full rounded-full border pr-1.5 transition-opacity hover:opacity-75',
        c.soft, c.border, c.fgOnSoft)}
    >
      <Chip accent={accent} icon={icon} className="min-w-0">{children}</Chip>
      <ArrowUpRight size={ICON.xs} className="flex-shrink-0 opacity-70" />
    </button>
  );
}

/**
 * The records a condition can name, and the card each one opens. A condition's
 * value lives in a select, which cannot be a link — so the block that holds the
 * builder lists what its conditions name, once each, as links beneath it.
 */
const CONDITION_CARDS = {
  queues: { kind: 'queue', icon: Inbox, accent: ENTITIES.queue.hue },
  subforms: { kind: 'form', icon: FileQuestion, accent: ENTITIES.subform.hue },
  catalogItems: { kind: 'catalogitem', icon: Layers, accent: ENTITIES.item.hue },
  serviceItems: { kind: 'serviceitem', icon: Layers, accent: ENTITIES.item.hue },
};

function namedInConditions(group, out = []) {
  for (const row of group?.rows || []) {
    if (isGroupNode(row)) { namedInConditions(row, out); continue; }
    const from = FIELD_BY_ID[row.field]?.optionsFrom;
    if (!CONDITION_CARDS[from]) continue;
    for (const id of Array.isArray(row.value) ? row.value : [row.value]) {
      if (id && !out.some((x) => x.from === from && x.id === id)) out.push({ from, id });
    }
  }
  return out;
}

function ConditionLinks({ group, options }) {
  const named = namedInConditions(group).filter((n) => (options[n.from] || []).some((o) => o.value === n.id));
  if (!named.length) return null;
  return (
    <LinkGroup label="Records named" icon={Split}>
      {named.map((n) => {
        const card = CONDITION_CARDS[n.from];
        return (
          <OpenLink key={`${n.from}:${n.id}`} kind={card.kind} id={n.id} accent={card.accent} icon={card.icon}>
            {labelIn(options[n.from], n.id)}
          </OpenLink>
        );
      })}
    </LinkGroup>
  );
}

/**
 * A person named in this module: the shared PersonLink, in a chip. It opens the
 * person's card over the page, and inside a clickable row it does not open the
 * row. An id the directory does not hold is printed as it is, and is not a link.
 * `lead` is the words before the name — "Assign → ", "Notify ".
 */
function PersonChip({ id, directory, accent = 'violet', icon = User, lead, title }) {
  if (!id) return null;
  return (
    <Chip accent={accent} icon={icon} title={title}>
      {lead}<PersonLink id={id} name={personName(directory, id)} />
      <PersonStatusMark id={id} className="ml-1" />
    </Chip>
  );
}

/** The "+N" that ends a run of chips, exactly as ChipGroup draws it, naming the rest on hover. */
function MoreBadge({ names }) {
  const { t } = useTheme();
  if (!names.length) return null;
  return (
    <span className={cx('text-[10px] px-1.5 py-0.5 rounded-full font-medium flex-shrink-0', t.bgSubtle, t.textMuted)}
      title={names.join(', ')}>
      +{names.length}
    </span>
  );
}

/**
 * People as chips, each name a link. ChipGroup takes strings — and uses the
 * same string as the tooltip — so it cannot carry a link; this is that group
 * for ids. Keys do not bubble: Enter on a name inside a clickable row must open
 * the person, not the row as well.
 */
function PeopleChips({ ids, directory, max = 3, accent = 'violet', empty = null }) {
  if (!ids.length) return empty;
  return (
    <span className="inline-flex items-center gap-1 min-w-0 flex-wrap" onKeyDown={stopBubble}>
      {ids.slice(0, max).map((id) => <PersonChip key={id} id={id} directory={directory} accent={accent} />)}
      <MoreBadge names={ids.slice(max).map((id) => personName(directory, id))} />
    </span>
  );
}

/**
 * One approver spec as a chip. A NAMED person is a link to that person. A lookup
 * ("Requester's manager"), a role or a department head is not a person until a
 * request resolves it, so it stays a description.
 */
function ApproverChip({ spec, ctx, accent = 'violet' }) {
  if (spec?.kind === 'user' && spec.userId) {
    return <PersonChip id={spec.userId} directory={ctx.directory} accent={accent} />;
  }
  return <Chip accent={accent} icon={User}>{describeApprover(spec, ctx)}</Chip>;
}

function ApproverChips({ specs, ctx, max = 2 }) {
  if (!specs.length) return null;
  return (
    <span className="inline-flex items-center gap-1 min-w-0 flex-wrap" onKeyDown={stopBubble}>
      {specs.slice(0, max).map((spec, i) => <ApproverChip key={i} spec={spec} ctx={ctx} />)}
      <MoreBadge names={specs.slice(max).map((spec) => describeApprover(spec, ctx))} />
    </span>
  );
}

/** A queue named inside a card: its name in its own colour, opening its card. */
function QueueLink({ queues, id, empty = 'No queue', children }) {
  const queue = queues.find((q) => q.id === id);
  if (!queue) return <Chip accent="gray" icon={Inbox}>{empty}</Chip>;
  return (
    <OpenLink kind="queue" id={queue.id} accent={queue.hue || ENTITIES.queue.hue} icon={Inbox}>
      {children || queue.name}
    </OpenLink>
  );
}

/** An approval policy named inside a card, opening its card. */
function PolicyLink({ policies, id }) {
  const policy = policies.find((p) => p.id === id);
  if (!policy) return null;
  return (
    <OpenLink kind="policy" id={policy.id} accent={ENTITIES.approval.hue} icon={Stamp}>{policy.name}</OpenLink>
  );
}

/** The strip under the header: where the record stands, then the record's own actions. */
function CardStrip({ children }) {
  const { t } = useTheme();
  return (
    <div className={cx('px-5 py-2.5 border-b flex items-center gap-2 flex-wrap', t.border, t.bgSubtle)}>
      {children}
    </div>
  );
}

/** One block of a card's single scroll: a label, a note beside it, a rule, the block's own action. */
function CardBlock({ label, note, action, last, children }) {
  const { t } = useTheme();
  return (
    <section className={cx('px-5 py-4 space-y-3', !last && 'border-b', !last && t.border)}>
      <div className="flex items-center gap-2">
        <GroupLabel className="flex-shrink-0">{label}</GroupLabel>
        {note && <span className={cx('text-xs truncate min-w-0', t.textMuted)}>{note}</span>}
        <Divider className="flex-1 min-w-4" />
        {action}
      </div>
      {children}
    </section>
  );
}

/** A labelled run of links inside a block — "Request forms", then every form by name. */
function LinkGroup({ label, icon: Icon, empty, children }) {
  const { t } = useTheme();
  const any = React.Children.toArray(children).length > 0;
  return (
    <div className="flex items-start gap-2 flex-wrap">
      <span className={cx('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider w-36 flex-shrink-0 pt-1',
        t.textMuted)}>
        {Icon && <Icon size={ICON.sm} />} {label}
      </span>
      {any
        ? <span className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">{children}</span>
        : <span className={cx('text-xs pt-0.5', t.textMuted)}>{empty}</span>}
    </div>
  );
}

/**
 * The read/edit switch on a card's first block. The block opens as prose; this
 * turns the same block into its fields, which write as you type.
 */
function EditToggle({ editing, onToggle, accent }) {
  return (
    <Button size="xs" variant={editing ? 'solid' : 'soft'} accent={accent} icon={editing ? Check : Pencil} onClick={onToggle}>
      {editing ? 'Done' : 'Edit details'}
    </Button>
  );
}

/** The footer every card shares: one line of standing on the left, Close and at most ONE primary on the right. */
function CardFooter({ note, onClose, children }) {
  const { t } = useTheme();
  return (
    <>
      <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>{note}</span>
      <div className="flex gap-2 flex-shrink-0">
        <Button variant="outline" onClick={onClose}>Close</Button>
        {children}
      </div>
    </>
  );
}

/**
 * Deleting, confirmed INSIDE the card. The friction is ConfirmDelete's — type
 * the record's name — but it takes the card's own footer rather than putting a
 * second dialog on top of the first, which is the step the card frame exists to
 * remove. Delete is a labelled button on the card's strip, never a hover icon.
 */
function DeleteConfirm({ noun, name, note, onCancel, onConfirm }) {
  const { t } = useTheme();
  const [typed, setTyped] = useState('');
  const armed = !name || typed === name;
  return (
    <div className="w-full space-y-2">
      <p className={cx('text-sm', t.text)}>
        Delete the {noun} <strong>“{name || 'Untitled'}”</strong>? This cannot be undone.
        {note && <span className={cx('block text-xs mt-0.5', t.textSecondary)}>{note}</span>}
      </p>
      <div className="flex items-center gap-2">
        {name
          ? <Input accent="red" autoFocus value={typed} onChange={(e) => setTyped(e.target.value)}
              aria-label={`Type ${name} to confirm`} placeholder={`Type ${name} to confirm`} />
          : <span className="flex-1" />}
        <Button variant="outline" className="flex-shrink-0" onClick={onCancel}>Keep it</Button>
        <Button variant="solid" accent="red" icon={Trash2} className="flex-shrink-0" disabled={!armed} onClick={onConfirm}>
          Delete {noun}
        </Button>
      </div>
    </div>
  );
}

/* ==================================================================== *
 * QUEUES
 * ==================================================================== */

/**
 * The request forms whose work lands in a queue — each form ONCE, read from its
 * own routing field. deriveRouting emits a row per catalog item x form, and one
 * intake hangs off ~88 items, so counting routes listed the same form dozens of
 * times. The list row and the queue card both answer "which intakes land here"
 * from this one function, so they cannot disagree.
 */
function formsForQueue(subforms, queueId, defaultId) {
  return (subforms || []).filter((sf) => (sf.routing?.queueId || defaultId) === queueId);
}

/** The rules that send work to a queue or tell it something. A rule that does both is ONE rule. */
function rulesForQueue(rules, queueId) {
  return (rules || []).filter((rule) => (rule.actions || []).some((a) =>
    (a.type === 'assign_queue' && a.queueId === queueId)
    || (a.type === 'notify' && a.target?.kind === 'queue' && a.target.queueId === queueId)));
}

function QueuesMenu({ data, routing, menu }) {
  const { t } = useTheme();
  const { queues, rules, directory, subforms } = data;
  /* One header state: the multi-select filter values and the in-page query.
   * There is no open/closed flag — the filter bar is always on screen, so a
   * filter can never be on while its control is hidden. */
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const defaultId = (queues.find((q) => q.isDefault) || {}).id || Q.GENERAL;
  const nameOf = useCallback((id) => directory.find((p) => p.id === id)?.name || id, [directory]);

  const needle = query.trim().toLowerCase();
  const visible = queues.filter((q) => {
    if (!passes(filters.audience, q.audience || 'internal')) return false;
    if (!needle) return true;
    return `${q.name} ${q.description || ''}`.toLowerCase().includes(needle);
  });

  const memberTotal = uniq(queues.flatMap((q) => q.memberIds || [])).length;
  const routedForms = routing.rows.filter((r) => r.queueId).length;

  /* Counts run over EVERY queue, not the filtered view — an option that reported
   * how many survive the filters already set reads as choices vanishing. */
  const FILTER_DEFS = useMemo(() => {
    const byAudience = optionCounts(queues, (q) => q.audience || 'internal');
    return [{
      id: 'audience',
      label: 'Audience',
      icon: Users,
      options: AUDIENCES.map((o) => ({ ...o, count: byAudience.get(o.value) || 0 })),
    }];
  }, [queues]);

  return (
    <>
      <ModuleHeader
        icon={Filter}
        module={MODULE}
        title="Business Rules"
        /* The subtitle tells the truth about what is on screen: the resting
         * facts when nothing narrows the list, "3 of 6 shown" when something
         * does. */
        subtitle={subsetLabel(visible.length, queues.length,
          `${queues.length} queues · ${memberTotal} people assigned · ${routedForms} forms routed`)}
        primary={
          <Button variant="grad" module={MODULE} icon={Plus} onClick={() => openCard('queue', NEW_ID)}>
            New queue
          </Button>
        }
        nav={menu}
        filterBar={
          <FilterBar
            accent={ACCENT}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${queues.length} queues`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody>
        <div className="space-y-4">
          {visible.length === 0 ? (
            <EmptyState icon={Inbox} title="No queues match"
              action={<Button variant="soft" accent={ACCENT} icon={Filter} onClick={clearFilters}>Clear filters</Button>} />
          ) : (
            <div className={DENSITY.rowGap}>
              {visible.map((q) => {
                const members = (q.memberIds || []).map(nameOf);
                /* Chips show VALUES, not counts — the actual form and rule
                 * names, with ChipGroup collapsing the overflow. "4 forms" told
                 * you a queue was busy; the names tell you what it is FOR. */
                return (
                  <ListRow
                    key={q.id}
                    accent={q.hue || ENTITIES.queue.hue}
                    icon={Inbox}
                    title={q.name || 'Untitled queue'}
                    subtitle={q.description}
                    onClick={() => openCard('queue', q.id)}
                    meta={
                      <>
                        {q.isDefault && <Chip accent="amber" icon={Target}>Default queue</Chip>}
                        <AvatarStack names={members} max={4} size="sm" />
                      </>
                    }
                  >
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <PeopleChips ids={q.memberIds || []} directory={directory} max={3} accent={q.hue || ENTITIES.queue.hue}
                        empty={<span className={cx('text-xs', t.textMuted)}>No members</span>} />
                      <ChipGroup items={formsForQueue(subforms, q.id, defaultId).map((sf) => sf.name)} max={2}
                        accent={ENTITIES.subform.hue} icon={Route} />
                      <ChipGroup items={rulesForQueue(rules, q.id).map((r) => r.name)} max={1}
                        accent={ENTITIES.rule.hue} icon={Filter} />
                      {q.inbox && <span className={cx('text-[11px] font-mono', t.textMuted)}>{q.inbox}</span>}
                    </div>
                  </ListRow>
                );
              })}
            </div>
          )}
        </div>
      </PageBody>
    </>
  );
}

function newQueue() {
  return {
    id: uid('queue'),
    name: '',
    description: '',
    hue: 'blue',
    isDefault: false,
    audience: 'internal',
    inbox: '',
    memberIds: [],
  };
}

/** Tickets named inside a card. Each row opens the ticket's own card in the frame. */
function TicketRows({ tickets, max = 5 }) {
  const { t } = useTheme();
  const shown = tickets.slice(0, max);
  return (
    <div className={DENSITY.rowGap}>
      {shown.map((tk) => (
        <ListRow
          key={tk.id}
          accent={ENTITIES.ticket.hue}
          icon={Inbox}
          title={tk.title}
          subtitle={tk.key}
          onClick={() => openCard('ticket', tk.id)}
          meta={<><PriorityFlag priority={tk.priority} /><StatusPill status={tk.status} /></>}
        />
      ))}
      {tickets.length > shown.length && (
        <p className={cx('text-xs', t.textMuted)}>and {tickets.length - shown.length} more.</p>
      )}
    </div>
  );
}

const AUDIENCE_TILES = [
  { value: 'internal', label: 'Internal', icon: Building2, accent: 'blue', hint: 'Staff only' },
  { value: 'external', label: 'Customers', icon: Users, accent: 'rose', hint: 'Portal visible' },
  { value: 'both', label: 'Both', icon: Layers, accent: 'purple', hint: 'Mixed intake' },
];

/**
 * The queue card — `?card=queue:<id>`.
 *
 * What belongs here → what lands here → who picks it up. The middle block is
 * the one the old editor could not show: every request form routed to this
 * queue, every rule that sends work to it, every approval stage that asks it,
 * and the tickets waiting in it now — each one a link that opens in the frame.
 */
export function QueueCard({ id, onClose }) {
  const { t, a } = useTheme();
  const data = useRulesData();
  const tickets = useStore((s) => s.tickets) || [];
  const { record: queue, patch, isNew } = useRecordEditor('queues', id, newQueue);
  const [editing, setEditing] = useState(isNew);
  const [confirming, setConfirming] = useState(false);
  const [gone, setGone] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  const { directory, queues, rules, policies, subforms } = data;

  /* Offered as a NEW member: active people only. A member who has since left
   * stays in the grid, ticked, so they can be taken off (W17.2). */
  const memberIds = queue?.memberIds;
  const people = useMemo(() => {
    const needle = memberSearch.trim().toLowerCase();
    return offerable(directory, memberIds || [])
      .filter((p) => !needle || `${p.name} ${p.title} ${p.department}`.toLowerCase().includes(needle))
      .slice()
      .sort((x, y) => `${x.department || ''} ${x.name}`.localeCompare(`${y.department || ''} ${y.name}`));
  }, [directory, memberSearch, memberIds]);

  if (gone) return null;
  if (!queue) return <CardMissing kind="queue" id={id} />;

  const hue = queue.hue || 'gray';
  const c = a(hue);
  const members = queue.memberIds || [];
  const nameOf = (pid) => directory.find((p) => p.id === pid)?.name || pid;
  const toggleMember = (pid) => patch({
    memberIds: members.includes(pid) ? members.filter((m) => m !== pid) : [...members, pid],
  });

  const defaultId = (queues.find((q) => q.isDefault) || {}).id || Q.GENERAL;
  const audience = AUDIENCE_TILES.find((x) => x.value === (queue.audience || 'internal')) || AUDIENCE_TILES[0];
  const forms = isNew ? [] : formsForQueue(subforms, queue.id, defaultId);
  const sending = isNew ? [] : rulesForQueue(rules, queue.id);
  const asking = isNew ? [] : policies.filter((p) => (p.stages || []).some((s) =>
    (s.approvers || []).some((x) => x.kind === 'queue' && x.queueId === queue.id)
    || (s.escalateTo?.kind === 'queue' && s.escalateTo.queueId === queue.id)));
  const waiting = isNew ? [] : tickets.filter((tk) => (tk.queueId || defaultId) === queue.id && !isDone(tk.status));

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={hue}
      size="modalLg"
      icon={Inbox}
      title={queue.name || (isNew ? 'New queue' : 'Untitled queue')}
      subtitle={joinDots([
        'Queue',
        plural(members.length, 'member'),
        isNew ? null : plural(waiting.length, 'open ticket'),
      ])}
      bodyClassName="p-0"
      footer={confirming ? (
        <DeleteConfirm
          noun="queue"
          name={queue.name}
          note="Request forms pointing at this queue will fall back to General, and rules that assign it will stop routing."
          onCancel={() => setConfirming(false)}
          onConfirm={() => { setGone(true); removeFrom('queues', queue.id); onClose(); }}
        />
      ) : (
        <CardFooter
          onClose={onClose}
          note={isNew ? 'Nothing is saved until you create the queue.' : 'Changes save as you make them.'}
        >
          {isNew && (
            <Button variant="grad" module={MODULE} icon={Check} disabled={!queue.name.trim()}
              onClick={() => createRecord('queues', 'queue', queue)}>
              Create queue
            </Button>
          )}
        </CardFooter>
      )}
    >
      {/* ---------- WHERE IT STANDS ---------- */}
      <CardStrip>
        {isNew && <Chip accent="amber" icon={Plus}>Not created yet</Chip>}
        {queue.isDefault && <Chip accent="amber" icon={Target}>Default queue</Chip>}
        <Chip accent={audience.accent} icon={audience.icon}>
          {AUDIENCES.find((x) => x.value === audience.value)?.label}
        </Chip>
        {members.length > 0
          ? <AvatarStack names={members.map(nameOf)} max={6} size="md" />
          : <Chip accent="amber" icon={AlertTriangle}>No members</Chip>}
        {!isNew && !queue.isDefault && !confirming && (
          <Button className="ml-auto" size="sm" variant="soft" accent="red" icon={Trash2} onClick={() => setConfirming(true)}>
            Delete queue
          </Button>
        )}
      </CardStrip>

      {/* ---------- 1 · WHAT BELONGS HERE ---------- */}
      <CardBlock
        label="What belongs here"
        action={isNew ? null : <EditToggle editing={editing} onToggle={() => setEditing((v) => !v)} accent={hue} />}
      >
        {editing ? (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Name" required>
                <Input value={queue.name} accent={hue} aria-label="Name" autoFocus={isNew}
                  onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. Customer Support" />
              </Field>
              <Field label="Intake address" hint="Mail to this address opens a ticket here">
                <Input value={queue.inbox || ''} accent={hue} aria-label="Intake address"
                  onChange={(e) => patch({ inbox: e.target.value })} placeholder="support@northwind.example" />
              </Field>
            </div>
            <Field label="Description" hint="What belongs in this queue">
              <Textarea rows={2} value={queue.description || ''} accent={hue} aria-label="Description"
                onChange={(e) => patch({ description: e.target.value })} />
            </Field>
            <Field label="Audience">
              <TileGroup
                value={queue.audience || 'internal'}
                onChange={(v) => patch({ audience: v })}
                columns={3}
                options={AUDIENCE_TILES}
              />
            </Field>
            <Field label="Color">
              <HuePicker value={hue} onChange={(next) => patch({ hue: next })} />
            </Field>
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className={cx('text-sm leading-relaxed', queue.description ? t.text : t.textMuted)}>
              {queue.description || 'Nothing says what belongs in this queue yet.'}
            </p>
            {queue.inbox && (
              <p className={cx('text-xs', t.textSecondary)}>
                Mail to <span className="font-mono">{queue.inbox}</span> opens a ticket here.
              </p>
            )}
          </div>
        )}
        {queue.isDefault && (
          <Banner accent="amber" icon={Target} title="This is the default queue">
            Unrouted work lands here. It cannot be deleted.
          </Banner>
        )}
      </CardBlock>

      {/* ---------- 2 · WHAT LANDS HERE ----------
          Routing is authored on the request form and rules are authored on the
          rule, so nothing here is edited — it is the one place those two
          sources are read together, and every name opens the record that
          holds it. */}
      <CardBlock
        label="What lands here"
        note={isNew ? null : `${plural(forms.length, 'request form')} · ${plural(sending.length, 'rule')}`}
      >
        {isNew ? (
          <p className={cx('text-sm', t.textMuted)}>
            Once the queue exists, a request form routes to it and a rule can assign it.
          </p>
        ) : (
          <div className="space-y-2.5">
            <LinkGroup label="Request forms" icon={Route} empty="No request form routes here.">
              {forms.map((sf) => (
                <OpenLink key={sf.id} kind="form" id={sf.id} accent={ENTITIES.subform.hue} icon={FileQuestion}>{sf.name}</OpenLink>
              ))}
            </LinkGroup>
            <LinkGroup label="Rules" icon={Filter} empty="No rule assigns or notifies this queue.">
              {sending.map((r) => (
                <OpenLink key={r.id} kind="rule" id={r.id} accent={ENTITIES.rule.hue} icon={Filter}>{r.name}</OpenLink>
              ))}
            </LinkGroup>
            <LinkGroup label="Approval stages" icon={Stamp} empty="No approval policy asks this queue.">
              {asking.map((p) => (
                <OpenLink key={p.id} kind="policy" id={p.id} accent={ENTITIES.approval.hue} icon={Stamp}>{p.name}</OpenLink>
              ))}
            </LinkGroup>
            {waiting.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <GroupLabel>Waiting now</GroupLabel>
                <TicketRows tickets={waiting} />
              </div>
            )}
          </div>
        )}
      </CardBlock>

      {/* ---------- 3 · WHO PICKS IT UP ---------- */}
      <CardBlock
        label="Who picks it up"
        note={plural(members.length, 'member')}
        action={<SearchInput value={memberSearch} onChange={setMemberSearch} placeholder="Find people…" width="w-44" accent={hue} />}
        last={isNew}
      >
        {members.length === 0 ? (
          <Banner accent="amber" icon={AlertTriangle}>
            No members. Work routed here will have no owner.
          </Banner>
        ) : (
          /* WHO IS IN IT, read first, and each name opens that person. The grid
             below is the control that changes the list: there a name is the
             checkbox's own label, and pressing it ticks the box. */
          <PeopleChips ids={members} directory={directory} max={members.length} accent={hue} />
        )}
        <div className="grid sm:grid-cols-2 gap-1.5" data-queue-member-picker>
          {people.map((p) => (
            <div key={p.id} className={cx('flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border',
              members.includes(p.id) ? cx(c.soft, c.border) : cx(t.bgCard, t.borderLight))}>
              <Avatar name={p.name} size="md" />
              <Checkbox
                className="flex-1 min-w-0"
                label={p.name}
                hint={joinDots([p.title, p.department])}
                checked={members.includes(p.id)}
                onChange={() => toggleMember(p.id)}
                accent={hue}
              />
              <PersonStatusMark person={p} />
            </div>
          ))}
        </div>
        {people.length === 0 && (
          <p className={cx('text-sm text-center py-3', t.textMuted)}>Nobody matches “{memberSearch}”.</p>
        )}
      </CardBlock>

      {/* ---------- COMMENTS — last in the scroll (W17.9) ---------- */}
      {!isNew && (
        <CardBlock label="Comments" last>
          <CommentThread kind="queue" id={queue.id} accent={hue} />
        </CardBlock>
      )}
    </Modal>
  );
}

function HuePicker({ value, onChange }) {
  const { t, a } = useTheme();
  return (
    <div className="flex flex-wrap gap-1.5">
      {ACCENT_HUES.map((hue) => {
        const c = a(hue);
        const selected = value === hue;
        return (
          <button
            key={hue}
            onClick={() => onChange(hue)}
            title={hue}
            aria-label={hue}
            aria-pressed={selected}
            className={cx('w-8 h-8 rounded-lg border-2 flex items-center justify-center transition-colors',
              c.solid, selected ? t.borderLight : 'border-transparent')}
          >
            {selected && <Check size={ICON.base} className="text-white" />}
          </button>
        );
      })}
    </div>
  );
}

/* ==================================================================== *
 * ROUTING — derived from the catalog and its request forms
 *
 * A route is not a record of its own: it is a request form's routing field,
 * seen from each catalog item the form hangs off. So a row here opens THE
 * FORM — the one place its queue is set — as a card over this list. The rows
 * used to open nothing at all.
 * ==================================================================== */

function RoutingMenu({ data, routing, menu }) {
  const { t } = useTheme();
  const { queues, options } = data;
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const generalId = (queues.find((q) => q.isDefault) || {}).id || Q.GENERAL;
  const needle = query.trim().toLowerCase();

  /* Destination is MULTI-SELECT. "Customer Support or Billing" is the question
   * a routing audit actually asks. The fallback is a destination like any
   * other, because that is what it is. */
  const rows = routing.rows.filter((r) => {
    if (!passes(filters.destination, r.queueId || generalId)) return false;
    if (!needle) return true;
    const hay = [r.subform?.name, r.subform?.description, ...r.path.map((n) => n.name)].filter(Boolean).join(' ');
    return hay.toLowerCase().includes(needle);
  });
  const unrouted = routing.rows.filter((r) => !r.queueId).length;

  const FILTER_DEFS = useMemo(() => {
    const byQueue = optionCounts(routing.rows, (r) => r.queueId || generalId);
    return [{
      id: 'destination',
      label: 'Destination',
      icon: Inbox,
      options: queues.map((q) => ({ value: q.id, label: q.name, count: byQueue.get(q.id) || 0 })),
    }];
  }, [queues, routing.rows, generalId]);

  return (
    <>
      <ModuleHeader
        icon={Filter}
        module={MODULE}
        title="Business Rules"
        subtitle={subsetLabel(rows.length, routing.rows.length,
          `${routing.rows.length} routed forms · ${unrouted} fall to the default queue · ${routing.orphans.length} unattached`)}
        nav={menu}
        filterBar={
          <FilterBar
            accent={ACCENT}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${routing.rows.length} routes`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody>
        <div className="space-y-4">
          {routing.rows.length === 0 ? (
            <EmptyState
              icon={Route}
              title="Nothing to route yet"
              hint="A route appears here when a request form is attached to a catalog item. The form's own routing field says which queue it lands in."
            />
          ) : (
            <>
              {unrouted > 0 && (
                <Banner accent="amber" icon={AlertTriangle}>
                  <strong className={t.text}>{unrouted}</strong> request form{unrouted === 1 ? '' : 's'} below have no queue
                  configured.
                </Banner>
              )}

              {rows.length === 0 ? (
                <EmptyState icon={Route} title="No routes match"
                  action={<Button variant="soft" accent={ACCENT} icon={Filter} onClick={clearFilters}>Clear filters</Button>} />
              ) : (
                <div className={DENSITY.rowGap}>
                  {rows.map((r) => (
                    <RoutingRow
                      key={r.key}
                      row={r}
                      queue={queues.find((q) => q.id === (r.queueId || generalId))}
                      policyOptions={options.policies}
                    />
                  ))}
                </div>
              )}

              {routing.orphans.length > 0 && (
                <Section title="Forms not attached to a catalog item">
                  <div className={DENSITY.rowGap}>
                    {routing.orphans.map((sf) => {
                      const queue = queues.find((q) => q.id === sf.routing?.queueId);
                      return (
                        <ListRow
                          key={sf.id}
                          accent={queue?.hue || 'gray'}
                          icon={FileQuestion}
                          title={sf.name}
                          subtitle={sf.description}
                          onClick={() => openCard('form', sf.id)}
                          meta={
                            <>
                              <ArrowRight size={ICON.md} className={t.textMuted} />
                              <Chip accent={queue?.hue || 'gray'} icon={Inbox}>{queue?.name || 'General (fallback)'}</Chip>
                            </>
                          }
                        />
                      );
                    })}
                  </div>
                </Section>
              )}
            </>
          )}
        </div>
      </PageBody>
    </>
  );
}

/**
 * One derived route: product › subcategory › item, the form that item asks, and
 * the queue the form's routing field names. The same row every other list in
 * this module uses, with the same behaviour: a plain click opens the record.
 */
function RoutingRow({ row, queue, policyOptions }) {
  const { t } = useTheme();
  const hue = queue?.hue || 'gray';
  const fallback = !row.queueId;

  return (
    <ListRow
      accent={hue}
      icon={FileQuestion}
      title={row.subform?.name || row.subformId}
      subtitle={row.path.map((n) => n.name).join(' › ')}
      onClick={() => openCard('form', row.subformId)}
      meta={
        <>
          {!row.subform && <Chip accent="red" icon={AlertTriangle}>Form not found</Chip>}
          <ArrowRight size={ICON.md} className={t.textMuted} />
          <Chip accent={hue} icon={Inbox}>{queue?.name || 'General'}</Chip>
          {fallback && <Chip accent="amber" icon={Target}>fallback — no queue set</Chip>}
          {row.approvalPolicyId && (
            <Chip accent="amber" icon={Stamp}>{labelIn(policyOptions, row.approvalPolicyId, 'approval')}</Chip>
          )}
        </>
      }
    />
  );
}

/* ==================================================================== *
 * RULES
 * ==================================================================== */

function RulesMenu({ data, menu }) {
  const { t } = useTheme();
  const { rules, options } = data;
  const [testerOpen, setTesterOpen] = useState(false);
  const [sample, setSample] = useState(() => clone(SAMPLE_PRESETS[0].ctx));
  const [event, setEvent] = useState('on_create');
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const enabled = rules.filter((r) => r.enabled).length;

  /* The list keeps its authored ORDER — rules run top to bottom and a later one
   * overwrites an earlier one's assignment, so the index shown beside each row
   * is its real position in the run, not its position in the filtered view. */
  const needle = query.trim().toLowerCase();
  const visible = rules
    .map((rule, index) => ({ rule, index }))
    .filter(({ rule }) => {
      if (!passes(filters.trigger, rule.trigger)) return false;
      if (!passes(filters.enabled, rule.enabled ? 'on' : 'off')) return false;
      if (!needle) return true;
      const hay = [rule.name, rule.description, readableSummary(rule.conditions, options)].join(' ');
      return hay.toLowerCase().includes(needle);
    });

  const FILTER_DEFS = useMemo(() => {
    const byTrigger = optionCounts(rules, (r) => r.trigger);
    const byEnabled = optionCounts(rules, (r) => (r.enabled ? 'on' : 'off'));
    return [
      {
        id: 'trigger', label: 'Trigger', icon: Zap,
        options: TRIGGERS.map((x) => ({ value: x.value, label: x.label, count: byTrigger.get(x.value) || 0 })),
      },
      {
        id: 'enabled', label: 'Enabled', icon: Play,
        options: [
          { value: 'on', label: 'Enabled', count: byEnabled.get('on') || 0 },
          { value: 'off', label: 'Disabled', count: byEnabled.get('off') || 0 },
        ],
      },
    ];
  }, [rules]);

  const move = (index, delta) => setCollection('rules', (list) => moveIn(list, index, delta));

  return (
    <>
      <ModuleHeader
        icon={Filter}
        module={MODULE}
        title="Business Rules"
        subtitle={subsetLabel(visible.length, rules.length,
          `${rules.length} rules · ${enabled} enabled · ${rules.length - enabled} off`)}
        primary={
          <Button variant="grad" module={MODULE} icon={Plus} onClick={() => openCard('rule', NEW_ID)}>
            New rule
          </Button>
        }
        nav={menu}
        actions={
          <Button variant={testerOpen ? 'solid' : 'soft'} accent="emerald" size="sm" icon={FlaskConical}
            onClick={() => setTesterOpen((v) => !v)}>
            {testerOpen ? 'Hide tester' : 'Test rules'}
          </Button>
        }
        filterBar={
          <FilterBar
            accent={ACCENT}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${rules.length} rules`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-4">
          {/* The whole run, in order. One rule against a sample lives on that
              rule's own card; this is the only place you can see what the rules
              do TOGETHER — which one set the queue, and which later one
              overwrote it. */}
          {testerOpen && (
            <RuleTester
              rules={rules}
              data={data}
              sample={sample}
              onSample={setSample}
              event={event}
              onEvent={setEvent}
            />
          )}

          {visible.length === 0 ? (
            rules.length === 0 ? (
              <EmptyState icon={Filter} title="No rules yet"
                action={<Button variant="grad" module={MODULE} icon={Plus} onClick={() => openCard('rule', NEW_ID)}>New rule</Button>} />
            ) : (
              <EmptyState icon={Filter} title="No rules match"
                action={<Button variant="soft" accent={ACCENT} icon={Filter} onClick={clearFilters}>Clear filters</Button>} />
            )
          ) : (
            <div className={DENSITY.rowGap}>
              {visible.map(({ rule, index: i }) => {
                const trig = TRIGGER_BY_VALUE[rule.trigger] || TRIGGERS[0];
                const TrigIcon = trig.icon;
                return (
                  <ListRow
                    key={rule.id}
                    accent={rule.enabled ? 'rose' : 'gray'}
                    icon={Filter}
                    title={rule.name || 'Untitled rule'}
                    subtitle={readableSummary(rule.conditions, options)}
                    onClick={() => openCard('rule', rule.id)}
                    meta={
                      <>
                        <span className={cx('text-[11px] tabular-nums w-5 text-right', t.textMuted)}>{i + 1}</span>
                        <Chip accent={rule.enabled ? 'sky' : 'gray'} icon={TrigIcon}>{trig.label}</Chip>
                        {rule.enabled && trig.noRunner && (
                          <Chip accent="amber" icon={AlertTriangle}>Never fires on its own</Chip>
                        )}
                        {/* The row itself opens the card, so its own controls must not
                            bubble — a press, or Enter on a focused control, would open the
                            card as well as doing its job. They are always on screen: the
                            switch says On or Off in words, and nothing here waits for a
                            hover. Deleting is on the card. */}
                        <span className="flex items-center gap-2" onClick={stopBubble} onKeyDown={stopBubble}>
                          <Toggle
                            checked={!!rule.enabled}
                            accent="rose"
                            label={rule.enabled ? 'On' : 'Off'}
                            className={cx('w-[4.5rem]', TOGGLE_FIX)}
                            onChange={(v) => patchIn('rules', rule.id, { enabled: v })}
                          />
                          <span className="flex flex-col">
                            <button aria-label="Move up" title="Move up" disabled={i === 0}
                              onClick={() => move(i, -1)}
                              className={cx('px-1 rounded', t.bgHover, i === 0 ? 'opacity-30' : t.textSecondary)}>
                              <ChevronUp size={ICON.sm} />
                            </button>
                            <button aria-label="Move down" title="Move down" disabled={i === rules.length - 1}
                              onClick={() => move(i, 1)}
                              className={cx('px-1 rounded', t.bgHover, i === rules.length - 1 ? 'opacity-30' : t.textSecondary)}>
                              <ChevronDown size={ICON.sm} />
                            </button>
                          </span>
                        </span>
                      </>
                    }
                  >
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      {(rule.actions || []).map((action, k) => <ActionChip key={k} action={action} data={data} />)}
                      {!(rule.actions || []).length && (
                        <span className={cx('text-xs', t.textMuted)}>No actions</span>
                      )}
                    </div>
                  </ListRow>
                );
              })}
            </div>
          )}

        </div>
      </PageBody>
    </>
  );
}

function newRule() {
  return {
    id: uid('rule'),
    name: '',
    description: '',
    enabled: false,
    trigger: 'on_create',
    conditions: emptyGroup('all'),
    actions: [],
  };
}

function describeAction(action, { queues, options, directory }) {
  switch (action.type) {
    case 'set_priority': return `Priority → ${priorityMeta(action.priority).label}`;
    case 'assign_queue': return `Queue → ${queues.find((q) => q.id === action.queueId)?.name || action.queueId}`;
    case 'assign_user': return `Assign → ${directory.find((p) => p.id === action.userId)?.name || action.userId}`;
    case 'add_label': return `Label “${action.label}”`;
    case 'notify': return `Notify ${describeNotifyTarget(action.target, { queues, directory })}`;
    case 'start_approval': return `Approval: ${labelIn(options.policies, action.policyId, 'policy')}`;
    case 'create_task': return `Task: ${action.title || 'untitled'}`;
    case 'run_automation': return `Run ${labelIn(options.automations, action.automationId, action.automationId)}`;
    default: return action.type;
  }
}

/**
 * Chip hue for a CONFIGURED action. Where the action names a specific record the
 * chip wears that record's colour — an "urgent" chip is red like every other
 * urgent, and a queue chip is that queue's hue, exactly as it is in Routing and
 * in the outcome panel. Only the generic action-type tile uses the type accent.
 */
function actionAccent(action, { queues }) {
  switch (action.type) {
    case 'set_priority': return priorityMeta(action.priority).hue;
    case 'assign_queue': return queues.find((q) => q.id === action.queueId)?.hue || ENTITIES.queue.hue;
    case 'notify':
      return action.target?.kind === 'queue'
        ? queues.find((q) => q.id === action.target.queueId)?.hue || ACTION_BY_TYPE.notify.accent
        : ACTION_BY_TYPE.notify.accent;
    default: return ACTION_BY_TYPE[action.type]?.accent || 'gray';
  }
}

function describeNotifyTarget(target, { queues, directory }) {
  switch (target?.kind) {
    case 'user': return directory.find((p) => p.id === target.userId)?.name || 'a person';
    case 'queue': return queues.find((q) => q.id === target.queueId)?.name || 'a queue';
    case 'requester': return 'the requester';
    case 'manager': return "the requester's manager";
    default: return 'nobody';
  }
}

/* --- the rule card -------------------------------------------------- */

/**
 * The rule card — `?card=rule:<id>`.
 *
 * Why → when → then → test, in one scroll. It used to hide all four behind
 * Setup / Conditions / Actions / Test, so the cheapest possible edit — one
 * condition — was a tab away from the card and a Save away from being true.
 * The condition rows are now on the card as it opens, and they write through.
 */
export function RuleCard({ id, onClose }) {
  const { t } = useTheme();
  const data = useRulesData();
  const { record: rule, patch, isNew } = useRecordEditor('rules', id, newRule);
  const [editing, setEditing] = useState(isNew);
  const [confirming, setConfirming] = useState(false);
  const [gone, setGone] = useState(false);
  const [sample, setSample] = useState(() => clone(SAMPLE_PRESETS[0].ctx));
  /* The tester runs the rule AS IF IT WERE ON. A rule is created off and a rule
   * being rewritten is often switched off first — and "Disabled, not evaluated"
   * is the one answer that helps nobody decide whether to switch it on. */
  const testRules = useMemo(() => (rule ? [{ ...rule, enabled: true }] : []), [rule]);

  if (gone) return null;
  if (!rule) return <CardMissing kind="rule" id={id} />;

  const { rules, options } = data;
  const index = rules.findIndex((r) => r.id === rule.id);
  const trig = TRIGGER_BY_VALUE[rule.trigger] || TRIGGERS[0];
  const actions = rule.actions || [];
  const move = (delta) => setCollection('rules', (list) => moveIn(list, index, delta));

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="rose"
      size="modalXl"
      icon={Filter}
      title={rule.name || (isNew ? 'New rule' : 'Untitled rule')}
      /* The header identifies; the strip below says where the rule stands.
         Neither repeats the other — trigger and size here, state and order there. */
      subtitle={joinDots([
        'Business rule',
        trig.label,
        plural(countRows(rule.conditions), 'condition'),
        plural(actions.length, 'action'),
      ])}
      bodyClassName="p-0"
      footer={confirming ? (
        <DeleteConfirm
          noun="rule"
          name={rule.name}
          note="Records already changed by this rule keep their priority, queue and labels."
          onCancel={() => setConfirming(false)}
          onConfirm={() => { setGone(true); removeFrom('rules', rule.id); onClose(); }}
        />
      ) : (
        <CardFooter
          onClose={onClose}
          note={isNew
            ? 'Nothing is saved until you create the rule. It is created switched off.'
            : rule.enabled
              ? 'Enabled — runs on matching events. Changes save as you make them.'
              : 'Disabled — saved but never runs. Changes save as you make them.'}
        >
          {/* ONE DECISION IN THE FOOTER: whether this rule runs. Everything
              else on the card is a property of the rule. */}
          {isNew ? (
            <Button variant="grad" module={MODULE} icon={Check} disabled={!rule.name.trim()}
              onClick={() => createRecord('rules', 'rule', rule)}>
              Create rule
            </Button>
          ) : rule.enabled ? (
            <Button variant="outline" icon={Ban} onClick={() => patch({ enabled: false })}>Disable rule</Button>
          ) : (
            <Button variant="grad" module={MODULE} icon={Play} onClick={() => patch({ enabled: true })}>Enable rule</Button>
          )}
        </CardFooter>
      )}
    >
      {/* ---------- WHERE IT STANDS ---------- */}
      <CardStrip>
        {isNew
          ? <Chip accent="amber" icon={Plus}>Not created yet</Chip>
          : <Chip accent={rule.enabled ? 'emerald' : 'gray'} icon={rule.enabled ? Play : Ban}>{rule.enabled ? 'Enabled' : 'Disabled'}</Chip>}
        {trig.noRunner && <Chip accent="amber" icon={AlertTriangle}>Never fires on its own</Chip>}
        {!isNew && (
          /* Order is load-bearing — a later rule overwrites an earlier one's
             queue — so the card says where this rule runs and can move it. */
          <span className="flex items-center gap-0.5">
            <span className={cx('text-xs mr-1', t.textMuted)}>Runs {ordinal(index + 1)} of {rules.length}</span>
            <IconButton icon={ChevronUp} label="Run earlier" disabled={index <= 0}
              className={index <= 0 ? 'opacity-30' : undefined} onClick={() => move(-1)} />
            <IconButton icon={ChevronDown} label="Run later" disabled={index === rules.length - 1}
              className={index === rules.length - 1 ? 'opacity-30' : undefined} onClick={() => move(1)} />
          </span>
        )}
        {!isNew && !confirming && (
          <Button className="ml-auto" size="sm" variant="soft" accent="red" icon={Trash2} onClick={() => setConfirming(true)}>
            Delete rule
          </Button>
        )}
      </CardStrip>

      {/* ---------- 1 · WHY ---------- */}
      <CardBlock
        label="Why this exists"
        action={isNew ? null : <EditToggle editing={editing} onToggle={() => setEditing((v) => !v)} accent="rose" />}
      >
        {editing ? (
          <div className="space-y-3">
            <Field label="Name" required>
              <Input accent="rose" aria-label="Name" autoFocus={isNew} value={rule.name}
                onChange={(e) => patch({ name: e.target.value })}
                placeholder="e.g. Escalate VIP customers on arrival" />
            </Field>
            <Field label="Why this exists">
              <Textarea rows={2} accent="rose" aria-label="Why this exists" value={rule.description || ''}
                onChange={(e) => patch({ description: e.target.value })} />
            </Field>
          </div>
        ) : (
          <p className={cx('text-sm leading-relaxed', rule.description ? t.text : t.textMuted)}>
            {rule.description || 'Nobody has written down why this rule exists.'}
          </p>
        )}
      </CardBlock>

      {/* ---------- 2 · WHEN ----------
          The sentence first, then the controls that make it. The rows below ARE
          the rule: change one and the sentence, the list behind the card and
          the store all change with it. */}
      <CardBlock label="When" note={`${trig.label.toLowerCase()}, and the conditions below hold`}>
        <Banner accent="purple" icon={Split}>
          <span className={t.text}>{readableSummary(rule.conditions, options)}</span>
        </Banner>
        <TileGroup
          value={rule.trigger}
          onChange={(v) => patch({ trigger: v })}
          columns={4}
          accent="sky"
          options={TRIGGERS.map((tr) => ({ value: tr.value, label: tr.label, icon: tr.icon, hint: tr.hint, accent: 'sky' }))}
        />
        <ConditionBuilder
          group={rule.conditions}
          onChange={(g) => patch({ conditions: g })}
          options={options}
          accent="purple"
        />
        <ConditionLinks group={rule.conditions} options={options} />
      </CardBlock>

      {/* ---------- 3 · THEN ---------- */}
      <CardBlock
        label="Then"
        note={actions.length ? `${plural(actions.length, 'step')}, in this order` : 'nothing happens yet'}
      >
        <ActionsEditor
          actions={actions}
          onChange={(next) => patch({ actions: next })}
          data={data}
        />
      </CardBlock>

      {/* ---------- 4 · TEST ---------- */}
      <CardBlock label="Test" note="Runs this rule against a sample record" last={isNew}>
        <RuleTester
          rules={testRules}
          data={data}
          sample={sample}
          onSample={setSample}
          event={rule.trigger}
          dormant={!rule.enabled}
          single
        />
      </CardBlock>

      {/* ---------- COMMENTS — last in the scroll (W17.9) ---------- */}
      {!isNew && (
        <CardBlock label="Comments" last>
          <CommentThread kind="rule" id={rule.id} accent="rose" />
        </CardBlock>
      )}
    </Modal>
  );
}

/* ==================================================================== *
 * CONDITION BUILDER — shared by rules and approval policies
 * ==================================================================== */

function ConditionBuilder({ group, onChange, options, accent = 'purple' }) {
  const g = isGroupNode(group) ? group : emptyGroup('all');
  const onUpdate = useCallback((path, fn) => onChange(updateAt(g, path, fn)), [g, onChange]);
  const onRemove = useCallback((path) => onChange(removeAt(g, path)), [g, onChange]);
  const onAppend = useCallback((path, node) => onChange(appendAt(g, path, node)), [g, onChange]);

  return (
    <ConditionGroupEditor
      group={g}
      path={[]}
      depth={0}
      accent={accent}
      options={options}
      onUpdate={onUpdate}
      onRemove={onRemove}
      onAppend={onAppend}
    />
  );
}

const MATCH_MODES = [
  { value: 'all', label: 'ALL', hint: 'every condition must match' },
  { value: 'any', label: 'ANY', hint: 'one condition is enough' },
];

function ConditionGroupEditor({ group, path, depth, accent, options, onUpdate, onRemove, onAppend }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const rows = group.rows || [];
  const mode = group.match === 'any' ? 'any' : 'all';

  return (
    <div className={cx('rounded-xl border', depth === 0 ? cx(t.bgCard, t.borderLight) : cx(c.soft, c.border))}>
      <div className="flex items-center justify-between gap-2 px-3 py-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className={cx('text-[11px] font-semibold uppercase tracking-wider', t.textMuted)}>
            {depth === 0 ? 'Match' : 'Nested group — match'}
          </span>
          <div className={cx('inline-flex gap-0.5 p-0.5 rounded-lg', t.bgSubtle)}>
            {MATCH_MODES.map((m) => (
              <button
                key={m.value}
                onClick={() => onUpdate(path, (g) => ({ ...g, match: m.value }))}
                title={m.hint}
                aria-pressed={mode === m.value}
                className={cx('px-2.5 py-1 rounded-md text-xs font-semibold transition-colors',
                  mode === m.value ? cx(t.bgCard, c.fg, 'shadow-sm') : t.textMuted)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <span className={cx('text-xs', t.textMuted)}>
            {mode === 'all' ? 'of these must be true' : 'of these is enough'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button size="xs" variant="soft" accent={accent} icon={Plus}
            onClick={() => onAppend(path, defaultRowFor(FIELDS[0].id))}>
            Condition
          </Button>
          <Button size="xs" variant="soft" accent="gray" icon={Split}
            onClick={() => onAppend(path, { match: mode === 'all' ? 'any' : 'all', rows: [defaultRowFor(FIELDS[0].id)] })}>
            Group
          </Button>
          {depth > 0 && (
            <IconButton icon={Trash2} label="Remove group" accent="red" size={ICON.sm} onClick={() => onRemove(path)} />
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className={cx('px-3 pb-3 text-xs', t.textMuted)}>
          No conditions — this matches every record.
        </p>
      ) : (
        <div className="px-2 pb-2 space-y-1.5">
          {rows.map((row, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <span className={cx('text-[10px] font-semibold uppercase w-8 pt-2.5 text-right flex-shrink-0', t.textMuted)}>
                {i === 0 ? '' : mode === 'all' ? 'and' : 'or'}
              </span>
              <div className="flex-1 min-w-0">
                {isGroupNode(row) ? (
                  <ConditionGroupEditor
                    group={row}
                    path={[...path, i]}
                    depth={depth + 1}
                    accent={accent}
                    options={options}
                    onUpdate={onUpdate}
                    onRemove={onRemove}
                    onAppend={onAppend}
                  />
                ) : (
                  <ConditionRowEditor
                    row={row}
                    path={[...path, i]}
                    accent={accent}
                    options={options}
                    onUpdate={onUpdate}
                    onRemove={onRemove}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ConditionRowEditor({ row, path, accent, options, onUpdate, onRemove }) {
  const { t } = useTheme();
  const field = FIELD_BY_ID[row.field] || FIELDS[0];
  const ops = operatorsFor(field.type);
  const opMeta = ALL_OPERATORS[row.op] || ops[0];

  const changeField = (id) => onUpdate(path, () => defaultRowFor(id));
  const changeOp = (op) => onUpdate(path, (r) => {
    const meta = ALL_OPERATORS[op] || {};
    let value = r.value;
    if (meta.nullary) value = undefined;
    else if (meta.multi) value = Array.isArray(r.value) ? r.value : (r.value == null || r.value === '' ? [] : [r.value]);
    else if (meta.range) value = Array.isArray(r.value) ? r.value : [0, 0];
    else if (Array.isArray(r.value)) value = r.value[0] ?? '';
    return { ...r, op, value };
  });

  return (
    <div className={cx('rounded-lg border flex items-center gap-2 p-1.5 flex-wrap', t.bgCard, t.borderLight)}>
      <div className="min-w-[11rem] flex-1">
        <FieldSelect value={field.id} onChange={changeField} accent={accent} />
      </div>
      <div className="min-w-[8rem]">
        <Select
          accent={accent}
          aria-label="Condition operator"
          value={row.op}
          onChange={(e) => changeOp(e.target.value)}
          options={ops.map((o) => ({ value: o.op, label: o.label }))}
        />
      </div>
      <div className="min-w-[10rem] flex-1">
        {isNullary(row.op)
          ? <span className={cx('text-xs italic px-1', t.textMuted)}>no value needed</span>
          : <ValueControl field={field} op={row.op} opMeta={opMeta} value={row.value} accent={accent}
              options={options} onChange={(v) => onUpdate(path, (r) => ({ ...r, value: v }))} />}
      </div>
      <IconButton icon={X} label="Remove condition" accent="red" size={ICON.sm} onClick={() => onRemove(path)} />
    </div>
  );
}

function FieldSelect({ value, onChange, accent }) {
  return (
    <Select accent={accent} aria-label="Condition field" value={value} onChange={(e) => onChange(e.target.value)}>
      {Object.entries(FIELD_GROUPS).map(([groupName, list]) => (
        <optgroup key={groupName} label={groupName}>
          {list.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </optgroup>
      ))}
    </Select>
  );
}

/**
 * The value control switches on field type AND operator shape, so a text field
 * never offers a number spinner and "is any of" gets a checkbox list rather than
 * a comma-separated string the user has to guess the format of.
 */
function ValueControl({ field, op, opMeta, value, onChange, options, accent }) {
  const { t } = useTheme();
  const choices = withCurrent(optionsForField(field, options), value);

  if (opMeta?.multi) {
    const selected = Array.isArray(value) ? value : (value == null || value === '' ? [] : [value]);
    return (
      <div className={cx('rounded-lg border p-1.5 max-h-28 overflow-auto space-y-1', t.bgInput, t.borderLight)}>
        {choices.length === 0 && <p className={cx('text-xs', t.textMuted)}>No options available yet.</p>}
        {choices.map((o) => (
          <Checkbox
            key={o.value}
            accent={accent}
            label={o.label}
            checked={selected.includes(o.value)}
            onChange={(on) => onChange(on ? [...selected, o.value] : selected.filter((v) => v !== o.value))}
          />
        ))}
      </div>
    );
  }

  if (opMeta?.range) {
    const pair = Array.isArray(value) ? value : [0, 0];
    return (
      <div className="flex items-center gap-1.5">
        <Input accent={accent} type="number" aria-label="Condition value, from" value={pair[0] ?? 0}
          onChange={(e) => onChange([Number(e.target.value), pair[1] ?? 0])} />
        <span className={cx('text-xs', t.textMuted)}>and</span>
        <Input accent={accent} type="number" aria-label="Condition value, to" value={pair[1] ?? 0}
          onChange={(e) => onChange([pair[0] ?? 0, Number(e.target.value)])} />
      </div>
    );
  }

  if (field.type === 'select') {
    return (
      <Select accent={accent} aria-label="Condition value" value={value ?? ''} placeholder="Choose a value…"
        onChange={(e) => onChange(e.target.value)} options={choices} />
    );
  }

  if (field.type === 'number' || op === 'within_days') {
    return (
      <Input accent={accent} type="number" aria-label="Condition value" value={value ?? 0}
        onChange={(e) => onChange(Number(e.target.value))}
        placeholder={op === 'within_days' ? 'days' : 'amount'} />
    );
  }

  if (field.type === 'date') {
    return <Input accent={accent} type="date" aria-label="Condition value" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }

  return (
    <Input accent={accent} aria-label="Condition value" value={value ?? ''} onChange={(e) => onChange(e.target.value)}
      placeholder={field.type === 'list' ? 'one entry, e.g. billing' : 'value'} />
  );
}

/* ==================================================================== *
 * ACTIONS
 * ==================================================================== */

function defaultAction(type, data) {
  switch (type) {
    case 'set_priority': return { type, priority: 'high' };
    case 'assign_queue': return { type, queueId: data.queues[0]?.id || Q.GENERAL };
    case 'assign_user': return { type, userId: data.directory[0]?.id || USR.ADMIN };
    case 'add_label': return { type, label: '' };
    case 'notify': return { type, target: { kind: 'queue', queueId: data.queues[0]?.id || Q.GENERAL }, message: '' };
    case 'start_approval': return { type, policyId: data.policies[0]?.id || '' };
    case 'create_task': return { type, title: '', assigneeId: '' };
    case 'run_automation': return { type, automationId: data.automations[0]?.id || '' };
    default: return { type };
  }
}

/**
 * One configured action as a chip. In a list it only states the value; inside a
 * card (`link`) an action that names a queue or an approval policy IS the way
 * to that record, and opens its card in the frame.
 */
function ActionChip({ action, data, link }) {
  const meta = ACTION_BY_TYPE[action.type];
  if (!meta) return null;
  const text = describeAction(action, data);
  const accent = actionAccent(action, data);
  /* A person is a link wherever the chip is drawn — on a list row as much as in
   * a card. The chip still reads "Assign → Lisa Park"; the name is what opens. */
  const personId = action.type === 'assign_user' ? action.userId
    : action.type === 'notify' && action.target?.kind === 'user' ? action.target.userId
      : null;
  if (personId && data.directory.some((p) => p.id === personId)) {
    return (
      <span onKeyDown={stopBubble} className="inline-flex max-w-full">
        <PersonChip id={personId} directory={data.directory} accent={accent} icon={meta.icon} title={text}
          lead={action.type === 'assign_user' ? 'Assign → ' : 'Notify '} />
      </span>
    );
  }
  if (link) {
    const queueId = action.type === 'assign_queue' ? action.queueId
      : action.type === 'notify' && action.target?.kind === 'queue' ? action.target.queueId
        : null;
    if (queueId && data.queues.some((q) => q.id === queueId)) {
      return <OpenLink kind="queue" id={queueId} accent={accent} icon={meta.icon} title={text}>{text}</OpenLink>;
    }
    if (action.type === 'start_approval' && data.policies.some((p) => p.id === action.policyId)) {
      return <OpenLink kind="policy" id={action.policyId} accent={accent} icon={meta.icon} title={text}>{text}</OpenLink>;
    }
  }
  return <Chip accent={accent} icon={meta.icon} title={text}>{text}</Chip>;
}

function ActionsEditor({ actions, onChange, data }) {
  const { t } = useTheme();

  const update = (i, patch) => onChange(actions.map((a, k) => (k === i ? { ...a, ...patch } : a)));
  const remove = (i) => onChange(actions.filter((_, k) => k !== i));
  const move = (i, d) => onChange(moveIn(actions, i, d));

  return (
    <div className="space-y-3">
      {actions.length === 0 && (
        <p className={cx('text-sm', t.textMuted)}>
          No actions. A rule with no steps matches a record and then does nothing to it.
        </p>
      )}

      {actions.length > 0 && (
        <div className="space-y-2">
          {actions.map((action, i) => {
            const meta = ACTION_BY_TYPE[action.type] || ACTION_TYPES[0];
            return (
              <Card key={i} className={cx('p-2.5 flex items-start gap-2.5')}>
                <IconTile icon={meta.icon} accent={meta.accent} size="sm" />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={cx('text-sm font-medium', t.text)}>{meta.label}</span>
                    <span className={cx('text-[11px]', t.textMuted)}>step {i + 1}</span>
                  </div>
                  <ActionConfig action={action} onChange={(patch) => update(i, patch)} data={data} />
                </div>
                <div className="flex flex-col items-center flex-shrink-0">
                  <button aria-label="Move action up" title="Move action up" disabled={i === 0} onClick={() => move(i, -1)}
                    className={cx('px-1 rounded', t.bgHover, i === 0 ? 'opacity-30' : t.textSecondary)}>
                    <ChevronUp size={ICON.sm} />
                  </button>
                  <button aria-label="Move action down" title="Move action down" disabled={i === actions.length - 1} onClick={() => move(i, 1)}
                    className={cx('px-1 rounded', t.bgHover, i === actions.length - 1 ? 'opacity-30' : t.textSecondary)}>
                    <ChevronDown size={ICON.sm} />
                  </button>
                </div>
                <IconButton icon={Trash2} label="Remove action" accent="red" size={ICON.sm} onClick={() => remove(i)} />
              </Card>
            );
          })}
        </div>
      )}

      {/* The palette is always on the card. It used to sit behind an "Add
          action" button, which made adding a step two presses from a screen
          that was already three presses deep. */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className={cx('text-[11px] font-semibold uppercase tracking-wider mr-1', t.textMuted)}>Add a step</span>
        {ACTION_TYPES.map((at) => (
          <Button key={at.value} size="xs" variant="soft" accent={at.accent} icon={at.icon}
            onClick={() => onChange([...actions, defaultAction(at.value, data)])}>
            {at.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function ActionConfig({ action, onChange, data }) {
  const { t } = useTheme();
  const { options, queues, directory, policies } = data;

  switch (action.type) {
    case 'set_priority':
      return (
        <TileGroup
          value={action.priority}
          onChange={(v) => onChange({ priority: v })}
          columns={4}
          options={Object.entries(PRIORITY).map(([k, m]) => ({ value: k, label: m.label, icon: m.icon, accent: m.hue }))}
        />
      );

    case 'assign_queue':
      return (
        <div className="flex items-center gap-2 flex-wrap">
          <div className="min-w-[14rem] flex-1">
            <Select accent="blue" aria-label="Queue to assign" value={action.queueId || ''} placeholder="Choose a queue…"
              onChange={(e) => onChange({ queueId: e.target.value })}
              options={withCurrent(options.queues, action.queueId)} />
          </div>
          <QueueLink queues={queues} id={action.queueId} empty="unset — falls back to General" />
        </div>
      );

    case 'assign_user':
      return (
        <div className="flex items-center gap-2 flex-wrap">
          <div className="min-w-[14rem] flex-1">
            <Select accent="violet" aria-label="Person to assign" value={action.userId || ''} placeholder="Choose a person…"
              onChange={(e) => onChange({ userId: e.target.value })}
              options={withCurrent(options.people, action.userId, options.everyone)} />
          </div>
          {action.userId && (
            <>
              <Avatar name={personName(directory, action.userId)} size="md" />
              <PersonChip id={action.userId} directory={directory} accent="violet" />
            </>
          )}
        </div>
      );

    case 'add_label':
      return (
        <div className="flex items-center gap-2">
          <Input accent="teal" aria-label="Label" value={action.label || ''} placeholder="e.g. billing"
            onChange={(e) => onChange({ label: e.target.value })} />
          {action.label && <Chip accent="teal" icon={Tag}>{action.label}</Chip>}
        </div>
      );

    case 'notify':
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="min-w-[12rem]">
              <Select accent="amber" aria-label="Who to notify" value={action.target?.kind || 'queue'}
                onChange={(e) => onChange({ target: { kind: e.target.value } })}
                options={NOTIFY_KINDS} />
            </div>
            {action.target?.kind === 'queue' && (
              <>
                <div className="min-w-[12rem] flex-1">
                  <Select accent="amber" aria-label="Queue to notify" value={action.target.queueId || ''} placeholder="Choose a queue…"
                    onChange={(e) => onChange({ target: { kind: 'queue', queueId: e.target.value } })}
                    options={withCurrent(options.queues, action.target.queueId)} />
                </div>
                {action.target.queueId && <QueueLink queues={queues} id={action.target.queueId} empty="Queue not found" />}
              </>
            )}
            {action.target?.kind === 'user' && (
              <>
                <div className="min-w-[12rem] flex-1">
                  <Select accent="amber" aria-label="Person to notify" value={action.target.userId || ''} placeholder="Choose a person…"
                    onChange={(e) => onChange({ target: { kind: 'user', userId: e.target.value } })}
                    options={withCurrent(options.people, action.target.userId, options.everyone)} />
                </div>
                <PersonChip id={action.target.userId} directory={directory} accent="amber" />
              </>
            )}
          </div>
          <Input accent="amber" aria-label="Notification message" value={action.message || ''} placeholder="What the notification says"
            onChange={(e) => onChange({ message: e.target.value })} />
        </div>
      );

    case 'start_approval':
      return (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="min-w-[14rem] flex-1">
              <Select accent="amber" aria-label="Approval policy to start" value={action.policyId || ''} placeholder="Choose an approval policy…"
                onChange={(e) => onChange({ policyId: e.target.value })}
                options={withCurrent(options.policies, action.policyId)} />
            </div>
            <PolicyLink policies={policies} id={action.policyId} />
          </div>
          {!action.policyId && (
            <p className={cx('text-xs', t.textMuted)}>Without a policy this action does nothing.</p>
          )}
        </div>
      );

    case 'create_task':
      return (
        <div className="flex items-center gap-2 flex-wrap">
          <div className="min-w-[14rem] flex-1">
            <Input accent="teal" aria-label="Task title" value={action.title || ''} placeholder="Task title"
              onChange={(e) => onChange({ title: e.target.value })} />
          </div>
          <div className="min-w-[12rem] flex-1">
            <Select accent="teal" aria-label="Task assignee" value={action.assigneeId || ''} placeholder="Unassigned"
              onChange={(e) => onChange({ assigneeId: e.target.value })}
              options={withCurrent(options.people, action.assigneeId, options.everyone)} />
          </div>
          <PersonChip id={action.assigneeId} directory={directory} accent="teal" />
        </div>
      );

    case 'run_automation':
      return (
        <div className="space-y-1.5">
          <Select accent="sky" aria-label="Automation to run" value={action.automationId || ''} placeholder="Choose an automation…"
            onChange={(e) => onChange({ automationId: e.target.value })}
            options={withCurrent(options.automations, action.automationId)} />
          {options.automations.length === 0 && (
            <Banner accent="amber" icon={AlertTriangle}>
              No automations are defined yet.
            </Banner>
          )}
        </div>
      );

    default:
      return null;
  }
}

/* ==================================================================== *
 * RULE TESTER — the "why did this fire" explainer
 * ==================================================================== */

const SAMPLE_PRESETS = [
  {
    id: 'vip-outage',
    label: 'VIP outage — Lumen Retail (Enterprise)',
    hint: 'Dana Whitmore phones in during a checkout failure',
    ctx: {
      requesterId: USR.LISA,
      ticket: {
        title: 'Storefront production down — customers cannot check out',
        description: 'Card payments started failing at 09:12. The store is down for all regions.',
        priority: 'high', status: 'open', source: 'phone', labels: [],
        subformId: SF.STOREFRONT_BUG, catalogItemId: CAT.I_STOREFRONT_SETUP, queueId: null,
      },
      requester: { department: '', isExternal: true, vip: true },
      org: { plan: 'Enterprise' },
      answers: { amount: 0, quantity: 0, accessLevel: 'read', startDate: '' },
      change: { changeType: '', risk: '', impact: '', affectsProduction: false },
      asset: { kind: '', cost: 0, renewalDate: '' },
    },
  },
  {
    id: 'software-spend',
    label: 'Design software request — Sarah Johnson',
    hint: '$1,450 of Adobe licenses, internal, Marketing',
    ctx: {
      requesterId: USR.SARAH,
      ticket: {
        title: 'Adobe Creative Cloud for the brand refresh',
        description: 'Three seats for the campaign team through to year end.',
        priority: 'medium', status: 'open', source: 'portal', labels: [],
        subformId: SF.SOFTWARE_REQUEST, catalogItemId: CAT.I_SOFTWARE_REQ, queueId: null,
      },
      requester: { department: 'Marketing', isExternal: false, vip: false },
      org: { plan: '' },
      answers: { amount: 1450, quantity: 3, accessLevel: 'read', startDate: '' },
      change: { changeType: '', risk: '', impact: '', affectsProduction: false },
      asset: { kind: 'software', cost: 1450, renewalDate: '2027-08-01' },
    },
  },
  {
    id: 'admin-access',
    label: 'Admin access to the billing console — Tom Alvarez',
    hint: 'Sales AE asking for write access to a finance system',
    ctx: {
      requesterId: USR.TOM,
      ticket: {
        title: 'Admin access to the billing console',
        description: 'Need to issue credits without going through Finance each time.',
        priority: 'medium', status: 'open', source: 'portal', labels: [],
        subformId: SF.REQUEST_ACCESS, catalogItemId: CAT.I_BILLING, queueId: null,
      },
      requester: { department: 'Sales', isExternal: false, vip: false },
      org: { plan: '' },
      answers: { amount: 0, quantity: 0, accessLevel: 'admin', startDate: '' },
      change: { changeType: '', risk: '', impact: '', affectsProduction: false },
      asset: { kind: '', cost: 0, renewalDate: '' },
    },
  },
  {
    id: 'new-hire',
    label: 'New hire — Product, starts in three weeks',
    hint: 'Filed by Jennifer Lopez for a September start',
    ctx: {
      requesterId: USR.JEN,
      ticket: {
        title: 'New hire setup — Associate Product Manager',
        description: 'Laptop, accounts, desk in New York, starts 7 September.',
        priority: 'medium', status: 'open', source: 'portal', labels: [],
        subformId: SF.NEW_HIRE, catalogItemId: '', queueId: null,
      },
      requester: { department: 'Product', isExternal: false, vip: false },
      org: { plan: '' },
      answers: { amount: 2400, quantity: 1, accessLevel: 'read', startDate: '2026-09-07' },
      change: { changeType: '', risk: '', impact: '', affectsProduction: false },
      asset: { kind: 'hardware', cost: 2400, renewalDate: '' },
    },
  },
  {
    id: 'emergency-change',
    label: 'Emergency change — payment gateway certificate',
    hint: 'Priya Raman, expiring cert, production',
    ctx: {
      requesterId: USR.PRIYA,
      ticket: {
        title: 'Rotate the payment gateway TLS certificate',
        description: 'Certificate expires in six hours. Rotation requires a gateway restart.',
        priority: 'high', status: 'open', source: 'api', labels: [],
        subformId: '', catalogItemId: CAT.I_PAYMENTS, queueId: null,
      },
      requester: { department: 'Product', isExternal: false, vip: false },
      org: { plan: '' },
      answers: { amount: 0, quantity: 0, accessLevel: 'read', startDate: '' },
      change: { changeType: 'emergency', risk: 'high', impact: 'high', affectsProduction: true },
      asset: { kind: '', cost: 0, renewalDate: '' },
    },
  },
  {
    id: 'billing-starter',
    label: 'Billing question — Fernbrook (Starter)',
    hint: 'Cole Brennan, double charge, low urgency',
    ctx: {
      requesterId: USR.NADIA,
      ticket: {
        title: 'We were charged twice for the August invoice',
        description: 'Two charges of $49 on the same day. Please refund one.',
        priority: 'low', status: 'open', source: 'email', labels: [],
        subformId: SF.BILLING_QUESTION, catalogItemId: CAT.I_BILLING, queueId: null,
      },
      requester: { department: '', isExternal: true, vip: false },
      org: { plan: 'Starter' },
      answers: { amount: 49, quantity: 1, accessLevel: 'read', startDate: '' },
      change: { changeType: '', risk: '', impact: '', affectsProduction: false },
      asset: { kind: '', cost: 0, renewalDate: '' },
    },
  },
  {
    id: 'quiet-monitor',
    label: 'Monitor request — nothing should fire',
    hint: 'The control case: a $220 internal request under every threshold',
    ctx: {
      requesterId: USR.MIKE,
      ticket: {
        title: 'Second monitor for the New York desk',
        description: 'Standard 27" display, no rush.',
        priority: 'low', status: 'open', source: 'portal', labels: [],
        subformId: SF.NEW_HARDWARE, catalogItemId: '', queueId: null,
      },
      requester: { department: 'Product', isExternal: false, vip: false },
      org: { plan: '' },
      answers: { amount: 220, quantity: 1, accessLevel: 'read', startDate: '' },
      change: { changeType: '', risk: '', impact: '', affectsProduction: false },
      asset: { kind: 'hardware', cost: 220, renewalDate: '' },
    },
  },
];

const SAMPLE_FIELDS = [
  { path: 'ticket.title', label: 'Title', type: 'text', wide: true },
  { path: 'ticket.description', label: 'Description', type: 'text', wide: true },
  { path: 'ticket.priority', label: 'Priority', type: 'select', choices: ['urgent', 'high', 'medium', 'low'] },
  { path: 'ticket.status', label: 'Status', type: 'select', choices: ['open', 'in_progress', 'pending', 'resolved', 'closed'] },
  { path: 'ticket.source', label: 'Source', type: 'select', choices: ['portal', 'email', 'chat', 'phone', 'api'] },
  { path: 'ticket.subformId', label: 'Submitted form', type: 'select', from: 'subforms' },
  { path: 'ticket.catalogItemId', label: 'Catalog item', type: 'select', from: 'catalogItems' },
  { path: 'ticket.labels', label: 'Labels', type: 'list' },
  { path: 'requester.department', label: 'Department', type: 'select', from: 'departments' },
  { path: 'org.plan', label: 'Customer plan', type: 'select', choices: ['Enterprise', 'Business', 'Starter'] },
  { path: 'answers.amount', label: 'Amount', type: 'number' },
  { path: 'answers.accessLevel', label: 'Access level', type: 'select', choices: ['read', 'write', 'admin'] },
  { path: 'change.changeType', label: 'Change type', type: 'select', choices: ['standard', 'normal', 'emergency'] },
  { path: 'change.risk', label: 'Change risk', type: 'select', choices: ['high', 'moderate', 'low'] },
];

const SAMPLE_FLAGS = [
  { path: 'requester.vip', label: 'Requester is VIP' },
  { path: 'requester.isExternal', label: 'Requester is a customer' },
  { path: 'change.affectsProduction', label: 'Affects production' },
];

/**
 * The tester, in its two homes.
 *
 * `single` — the Test block of one rule's card: that rule against a sample,
 * with its trace open, because "why did it fire" is the whole question.
 * Otherwise — the Rules list's "Test rules": every rule in order, which is the
 * only way to see which one set the queue and which later one overwrote it.
 *
 * One button, one name: "Run test". It used to be called "Test" inside a pane
 * that was also called "Test".
 */
function RuleTester({ rules, data, sample, onSample, event, onEvent, single, dormant }) {
  const { t } = useTheme();
  const [ran, setRan] = useState(false);
  const [openTrace, setOpenTrace] = useState(single ? rules[0]?.id || null : null);
  /* The sample editor starts folded: with it open, the result of a run landed
   * below the fold of the very screen you pressed the button on. */
  const [showSample, setShowSample] = useState(false);

  /* The live directory goes in with the sample, so the tester skips a person
   * who is no longer active exactly as a real rule pass does (W17.3). */
  const directory = data.directory;
  const { results, outcome } = useMemo(
    () => runRules(rules, { ...sample, directory }, event),
    [rules, sample, event, directory],
  );

  const fired = results.filter((r) => r.state === 'fired');

  /* Which preset the sample still IS — so the picker names what is loaded
   * rather than always reading "Pick a sample…". Edit one field and it says so. */
  const presetId = useMemo(() => {
    const now = JSON.stringify(sample);
    return SAMPLE_PRESETS.find((p) => JSON.stringify(p.ctx) === now)?.id || '';
  }, [sample]);

  const applyPreset = (id) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    onSample(clone(preset.ctx));
    setRan(true);
    if (!single) setOpenTrace(null);
  };

  const body = (
    <>
      <div className="flex items-end gap-2 flex-wrap">
        <Field label="Sample record" className="flex-1 min-w-[14rem]">
          <Select accent="emerald" aria-label="Sample record" placeholder="A sample you have edited" value={presetId}
            onChange={(e) => applyPreset(e.target.value)}
            options={SAMPLE_PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
        </Field>
        {!single && (
          <Field label="Simulate which event" className="min-w-[11rem]">
            <Select accent="sky" aria-label="Simulate which event" value={event} onChange={(e) => onEvent(e.target.value)}
              options={TRIGGERS.map((tr) => ({ value: tr.value, label: tr.label }))} />
          </Field>
        )}
        <Button variant="ghost" icon={showSample ? ChevronUp : ChevronDown}
          onClick={() => setShowSample((v) => !v)}>
          {showSample ? 'Hide sample' : 'Edit sample'}
        </Button>
        <Button variant="solid" accent="emerald" icon={Play} onClick={() => setRan(true)}>Run test</Button>
      </div>

      {dormant && (
        <p className={cx('text-xs', t.textSecondary)}>
          This rule is switched off. The test shows what it would do if it were on.
        </p>
      )}

      {showSample && <SampleEditor sample={sample} onChange={onSample} data={data} />}

      {!ran ? (
        <Banner accent="emerald" icon={Play}>
          Press <strong className={t.text}>Run test</strong> to evaluate the sample.
        </Banner>
      ) : (
        <div className="space-y-3">
          {!single && (
            <div className="flex flex-wrap gap-2">
              <Stat label="fired" value={fired.length} accent={fired.length ? 'emerald' : 'gray'} icon={Check} />
              <Stat label="did not match" value={results.filter((r) => r.state === 'skipped').length} accent="gray" icon={X} />
              <Stat label="wrong trigger" value={results.filter((r) => r.state === 'other_trigger').length} accent="sky" icon={Clock} />
              <Stat label="disabled" value={results.filter((r) => r.state === 'disabled').length} accent="gray" icon={Ban} />
            </div>
          )}

          <div className="space-y-1.5">
            {results.map((res, i) => (
              <TesterResultRow
                key={res.rule.id}
                index={i}
                result={res}
                open={openTrace === res.rule.id}
                onToggle={() => setOpenTrace(openTrace === res.rule.id ? null : res.rule.id)}
                data={data}
                linked={!single}
              />
            ))}
          </div>

          <OutcomePanel outcome={outcome} data={data} fired={fired.length} rules={rules} linkRules={!single} />
        </div>
      )}
    </>
  );

  if (single) return <div className="space-y-3">{body}</div>;

  return (
    <Card accent="emerald" className={cx(DENSITY.cardPad, 'space-y-3')}>
      <div className="flex items-center gap-2.5 min-w-0">
        <IconTile icon={FlaskConical} accent="emerald" />
        <div className="min-w-0">
          <p className={cx('text-sm font-semibold', t.text)}>Rule tester</p>
          <p className={cx('text-xs', t.textMuted)}>
            Runs all {rules.length} rules in order against a sample record.
          </p>
        </div>
      </div>
      {body}
    </Card>
  );
}

function SampleEditor({ sample, onChange, data }) {
  const { t } = useTheme();
  const { options } = data;
  const set = (path, value) => onChange(setPath(sample, path, value));

  return (
    <div className={cx('rounded-xl border p-3 space-y-3', t.bgSubtle, t.borderLight)}>
      <GroupLabel>Sample record</GroupLabel>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {SAMPLE_FIELDS.map((f) => {
          const value = getPath(sample, f.path);
          const choices = f.from
            ? withCurrent(options[f.from] || [], value)
            : (f.choices || []).map((c) => ({ value: c, label: c }));
          return (
            <Field key={f.path} label={f.label} className={f.wide ? 'sm:col-span-2 lg:col-span-3' : ''}>
              {f.type === 'select' ? (
                <Select accent="emerald" aria-label={f.label} value={value ?? ''} placeholder="—"
                  onChange={(e) => set(f.path, e.target.value)} options={choices} />
              ) : f.type === 'number' ? (
                <Input accent="emerald" type="number" aria-label={f.label} value={value ?? 0}
                  onChange={(e) => set(f.path, Number(e.target.value))} />
              ) : f.type === 'list' ? (
                <Input accent="emerald" aria-label={f.label} value={(value || []).join(', ')} placeholder="comma separated"
                  onChange={(e) => set(f.path, e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />
              ) : (
                <Input accent="emerald" aria-label={f.label} value={value ?? ''} onChange={(e) => set(f.path, e.target.value)} />
              )}
            </Field>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {SAMPLE_FLAGS.map((f) => (
          <Toggle key={f.path} accent="emerald" label={f.label} className={TOGGLE_FIX}
            checked={!!getPath(sample, f.path)} onChange={(v) => set(f.path, v)} />
        ))}
      </div>
      <div className="max-w-xs">
        <Field label="Requester">
          <Select accent="emerald" aria-label="Requester" value={sample.requesterId || ''} placeholder="Nobody"
            onChange={(e) => set('requesterId', e.target.value)}
            options={withCurrent(options.people, sample.requesterId, options.everyone)} />
        </Field>
      </div>
    </div>
  );
}

const RESULT_META = {
  fired: { label: 'Fires', hue: 'emerald', icon: Check },
  skipped: { label: 'No match', hue: 'gray', icon: X },
  other_trigger: { label: 'Different trigger', hue: 'sky', icon: Clock },
  disabled: { label: 'Disabled', hue: 'gray', icon: Ban },
};

function TesterResultRow({ index, result, open, onToggle, data, linked }) {
  const { t, a } = useTheme();
  const meta = RESULT_META[result.state];
  const c = a(meta.hue);
  const Icon = meta.icon;
  const rule = result.rule;

  return (
    <div className={cx('rounded-lg border overflow-hidden', t.bgCard, result.state === 'fired' ? c.borderStrong : t.borderLight)}>
      <button
        onClick={onToggle}
        aria-expanded={!!open}
        className={cx('w-full flex items-center gap-2.5 px-3 py-2 text-left', t.bgHover)}
      >
        <span className={cx('text-[11px] tabular-nums w-4', t.textMuted)}>{index + 1}</span>
        <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0', c.rail)} />
        <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />
        <span className={cx('flex-1 min-w-0 text-sm font-medium truncate', t.text)}>{rule.name || 'Untitled rule'}</span>
        <Chip accent={meta.hue}>{meta.label}</Chip>
        <ChevronDown size={ICON.base} className={cx(t.textMuted, 'transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className={cx('px-3 py-2.5 border-t space-y-2', t.borderLight, t.bgSubtle)}>
          {result.state === 'other_trigger' && (
            <p className={cx('text-xs', t.textSecondary)}>
              This rule listens for <strong className={t.text}>{TRIGGER_BY_VALUE[rule.trigger]?.label}</strong> and was
              not evaluated for the simulated event.
            </p>
          )}
          {result.state === 'disabled' && (
            <p className={cx('text-xs', t.textSecondary)}>Turned off. Its conditions were not evaluated.</p>
          )}
          {result.trace && <TraceNode node={result.trace} data={data} />}
          {result.state === 'fired' && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className={cx('text-[11px] font-semibold uppercase tracking-wider', t.textMuted)}>Then</span>
              {(rule.actions || []).map((act, i) => <ActionChip key={i} action={act} data={data} link />)}
            </div>
          )}
          {/* In the whole-run tester a result names a rule, so it opens that rule's
              card. On the rule's own card it IS that rule — there is nowhere to go. */}
          {linked && (
            <div className="pt-1">
              <OpenLink kind="rule" id={rule.id} accent={ENTITIES.rule.hue} icon={Filter}>Open this rule</OpenLink>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The indented explain() tree — field, operator, expected, ACTUAL, verdict. */
function TraceNode({ node, data, depth = 0 }) {
  const { t, a } = useTheme();
  const good = a('emerald');
  const bad = a('red');

  if (node.kind === 'empty' || (node.kind === 'group' && !node.rows.length)) {
    return (
      <p className={cx('text-xs italic', t.textMuted)}>
        No conditions — this matches every record.
      </p>
    );
  }

  if (node.kind === 'group') {
    const c = node.matched ? good : bad;
    return (
      <div className={cx(depth > 0 && 'ml-2 pl-2 border-l', depth > 0 && t.borderLight)}>
        <div className="flex items-center gap-2 py-1">
          <Split size={ICON.sm} className={t.textMuted} />
          <span className={cx('text-[11px] font-semibold uppercase tracking-wider', t.textMuted)}>
            {node.match === 'any' ? 'Any of' : 'All of'}
          </span>
          <span className={cx('text-[11px] px-1.5 py-0.5 rounded-full font-semibold', c.soft, c.fgOnSoft)}>
            {node.matched ? 'true' : 'false'}
          </span>
        </div>
        <div className="space-y-1">
          {node.rows.map((child, i) => <TraceNode key={i} node={child} data={data} depth={depth + 1} />)}
        </div>
      </div>
    );
  }

  const c = node.matched ? good : bad;
  const field = FIELD_BY_ID[node.field];
  const opts = optionsForField(field, data.options);
  const pretty = (v) => (Array.isArray(v)
    ? v.map((x) => labelIn(opts, x, String(x))).join(', ')
    : (field?.optionsFrom ? labelIn(opts, v, fmtValue(v)) : fmtValue(v)));

  return (
    <div className={cx('rounded-lg border px-2.5 py-1.5 flex items-start gap-2 flex-wrap', t.bgCard, c.border)}>
      <span className={cx('w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5', c.softStrong)}>
        {node.matched
          ? <Check size={ICON.xs} className={c.fg} />
          : <X size={ICON.xs} className={c.fg} />}
      </span>
      <span className={cx('text-xs font-medium', t.text)}>{fieldLabel(node.field)}</span>
      <span className={cx('text-xs', t.textMuted)}>{operatorLabel(node.op)}</span>
      {!isNullary(node.op) && (
        <span className={cx('text-xs font-medium', t.text)}>{pretty(node.value)}</span>
      )}
      <span className="flex-1" />
      <span className={cx('text-[11px]', t.textMuted)}>
        actual: <span className={cx('font-medium', node.actual === undefined ? t.textMuted : t.text)}>
          {pretty(node.actual)}
        </span>
      </span>
    </div>
  );
}

/**
 * The record that comes out the other end. Every record it names is a link:
 * the queue it lands in, each approval policy it starts, a queue it notifies —
 * and, in the whole-run tester, the rule that set each field.
 */
function OutcomePanel({ outcome, data, fired, rules, linkRules }) {
  const { t } = useTheme();
  const { queues, directory, options, policies } = data;
  const queue = queues.find((q) => q.id === outcome.queueId.value);
  const defaultQueue = queues.find((q) => q.isDefault);
  const landing = queue || defaultQueue || null;
  /* `by` is the name the executor recorded, not an id — it lives in lib/ and is
   * pure. Names are resolved back to a rule here, and only where a link helps. */
  const ruleIdOf = (name) => (linkRules && name ? (rules || []).find((r) => r.name === name)?.id || null : null);
  const hasQueue = (id) => queues.some((q) => q.id === id);

  return (
    <Card accent="emerald" className={cx(DENSITY.cardPad, 'space-y-3')}>
      <div className="flex items-center gap-2">
        <Gauge size={ICON.md} className={t.textSecondary} />
        <p className={cx('text-sm font-semibold', t.text)}>The record after {fired} rule{fired === 1 ? '' : 's'} ran</p>
      </div>

      {!outcome.queueId.value && (
        <Banner accent="amber" icon={Target}>
          No rule assigned a queue. This ticket falls to <strong className={t.text}>{defaultQueue?.name || 'General'}</strong>.
        </Banner>
      )}

      <div className="grid sm:grid-cols-3 gap-2">
        <OutcomeCell label="Priority" by={outcome.priority.by} ruleId={ruleIdOf(outcome.priority.by)}>
          <PriorityFlag priority={outcome.priority.value || 'medium'} />
        </OutcomeCell>
        <OutcomeCell label="Queue" by={outcome.queueId.by || 'default fallback'} ruleId={ruleIdOf(outcome.queueId.by)}>
          {landing
            ? <OpenLink kind="queue" id={landing.id} accent={landing.hue || 'amber'} icon={Inbox}>
                {queue ? queue.name : `${landing.name} (fallback)`}
              </OpenLink>
            : <Chip accent="amber" icon={Inbox}>General (fallback)</Chip>}
        </OutcomeCell>
        <OutcomeCell label="Assignee" by={outcome.assigneeId.by || 'nobody yet'} ruleId={ruleIdOf(outcome.assigneeId.by)}>
          {outcome.assigneeId.value
            ? <div className="flex items-center gap-1.5">
                <Avatar name={personName(directory, outcome.assigneeId.value)} size="sm" />
                <PersonLink id={outcome.assigneeId.value} name={personName(directory, outcome.assigneeId.value)} className="text-xs" />
                <PersonStatusMark id={outcome.assigneeId.value} />
              </div>
            : <span className={cx('text-xs', t.textMuted)}>Unassigned — picked up from the queue</span>}
        </OutcomeCell>
      </div>

      {/* Who a rule named but was not given the work, because they have left —
          the engine's own words, as the record's timeline will carry them. */}
      {(outcome.notAssigned || []).length > 0 && (
        <Banner accent="amber" icon={AlertTriangle}
          title={outcome.notAssigned.length === 1 ? 'One person was not assigned' : `${outcome.notAssigned.length} people were not assigned`}>
          <ul className="space-y-1" data-not-assigned>
            {outcome.notAssigned.map((x, i) => (
              <li key={i} className="flex items-center gap-1.5 flex-wrap">
                <span>{notAssignedSentence(x)}</span>
                <PersonStatusMark id={x.personId} />
              </li>
            ))}
          </ul>
        </Banner>
      )}

      <div className="space-y-2">
        <OutcomeList label="Labels" icon={Tag} accent="teal"
          items={outcome.labels.map((l) => ({ text: l.label, by: l.by }))} empty="No labels applied." />
        <OutcomeList label="Approvals started" icon={Stamp} accent="amber"
          items={outcome.approvals.map((ap) => ({
            text: labelIn(options.policies, ap.policyId, ap.policyId),
            by: ap.by,
            kind: policies.some((p) => p.id === ap.policyId) ? 'policy' : null,
            id: ap.policyId,
          }))}
          empty="No approval policy was started." />
        <OutcomeList label="Tasks created" icon={ListChecks} accent="teal"
          items={outcome.tasks.map((task) => ({
            text: task.assigneeId ? `${task.title} → ${personName(directory, task.assigneeId)}` : task.title,
            node: task.assigneeId
              ? <>{task.title} → <PersonLink id={task.assigneeId} name={personName(directory, task.assigneeId)} /></>
              : null,
            by: task.by,
          }))} empty="No tasks created." />
        <OutcomeList label="Notifications" icon={Bell} accent="amber"
          items={outcome.notifications.map((n) => ({
            text: describeNotifyTarget(n.target, data),
            node: n.target?.kind === 'user' && n.target.userId
              ? <><PersonLink id={n.target.userId} name={personName(directory, n.target.userId)} /><PersonStatusMark id={n.target.userId} className="ml-1" /></>
              : null,
            by: n.by,
            kind: n.target?.kind === 'queue' && hasQueue(n.target.queueId) ? 'queue' : null,
            id: n.target?.queueId,
          }))}
          empty="Nobody is notified." />
        <OutcomeList label="Automations triggered" icon={Workflow} accent="sky"
          items={outcome.automations.map((au) => ({ text: labelIn(options.automations, au.automationId, au.automationId), by: au.by }))}
          empty="No automation runs." />
      </div>
    </Card>
  );
}

function OutcomeCell({ label, by, ruleId, children }) {
  const { t } = useTheme();
  return (
    <div className={cx('rounded-lg border p-2.5', t.bgCard, t.borderLight)}>
      <GroupLabel>{label}</GroupLabel>
      <div className="mt-1.5">{children}</div>
      {by && (
        <p className={cx('text-[10px] mt-1.5 truncate', t.textMuted)}>
          set by{' '}
          {ruleId
            ? <button className="underline underline-offset-2" onClick={() => openCard('rule', ruleId)}>{by}</button>
            : by}
        </p>
      )}
    </div>
  );
}

function OutcomeList({ label, icon: Icon, accent, items, empty }) {
  const { t } = useTheme();
  return (
    <div className="flex items-start gap-2 flex-wrap">
      <span className={cx('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider w-40 flex-shrink-0 pt-0.5', t.textMuted)}>
        <Icon size={ICON.sm} /> {label}
      </span>
      {items.length === 0
        ? <span className={cx('text-xs', t.textMuted)}>{empty}</span>
        : <span className="flex items-center gap-1.5 flex-wrap min-w-0">
            {items.map((it, i) => (it.kind
              ? <OpenLink key={i} kind={it.kind} id={it.id} accent={accent} title={`set by ${it.by}`}>{it.text}</OpenLink>
              : <Chip key={i} accent={accent} title={`set by ${it.by}`}>{it.node || it.text}</Chip>))}
          </span>}
    </div>
  );
}

/* ==================================================================== *
 * APPROVAL POLICIES
 * ==================================================================== */

function PoliciesMenu({ data, menu }) {
  const { t } = useTheme();
  const { policies, queues, directory } = data;
  const [query, setQuery] = useState('');

  const ctx = useMemo(() => ({ directory, queues }), [directory, queues]);

  const needle = query.trim().toLowerCase();
  const visible = policies.filter((p) => !needle
    || [p.name, p.description, readableSummary(p.appliesWhen, data.options)].join(' ').toLowerCase().includes(needle));

  const stageTotal = policies.reduce((n, p) => n + (p.stages || []).length, 0);
  const multiStage = policies.filter((p) => (p.stages || []).length > 1).length;

  return (
    <>
      <ModuleHeader
        icon={Filter}
        module={MODULE}
        title="Business Rules"
        subtitle={subsetLabel(visible.length, policies.length,
          `${policies.length} policies · ${stageTotal} stages · ${multiStage} multi-stage`)}
        primary={
          <Button variant="grad" module={MODULE} icon={Plus} onClick={() => openCard('policy', NEW_ID)}>
            New policy
          </Button>
        }
        nav={menu}
        /* No filters here — a policy is read by name, and the search already
         * covers its conditions. The band still renders because the scoped
         * search lives on it, and a field you type into cannot sit in a
         * container that appears and disappears. */
        filterBar={
          <FilterBar
            accent={ACCENT}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${policies.length} policies`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-4">
          {visible.length === 0 ? (
            <EmptyState icon={Stamp} title={policies.length === 0 ? 'No approval policies' : 'No policies match'}
              hint={policies.length === 0 ? undefined : 'Clear the search to see every policy.'}
              action={policies.length === 0
                ? <Button variant="grad" module={MODULE} icon={Plus} onClick={() => openCard('policy', NEW_ID)}>New policy</Button>
                : <Button variant="soft" accent={ACCENT} onClick={() => setQuery('')}>Clear search</Button>} />
          ) : (
            <div className={DENSITY.rowGap}>
              {/* The same row as every other list here, opened the same way: a
                  plain click anywhere on it. A policy used to open only from a
                  pencil icon, and its name did nothing. The row still reads the
                  whole policy — when it applies and who it asks, in order. */}
              {visible.map((p) => (
                <ListRow
                  key={p.id}
                  accent={p.enabled === false ? 'gray' : ENTITIES.approval.hue}
                  icon={Stamp}
                  title={p.name || 'Untitled policy'}
                  subtitle={p.description}
                  onClick={() => openCard('policy', p.id)}
                  meta={p.enabled === false ? <Chip accent="gray" icon={Ban}>Disabled</Chip> : null}
                >
                  <div className="mt-1.5 space-y-1.5">
                    <p className={cx('text-xs', t.textSecondary)}>
                      <span className={cx('font-semibold uppercase tracking-wider text-[10px] mr-1.5', t.textMuted)}>When</span>
                      {readableSummary(p.appliesWhen, data.options)}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(p.stages || []).map((stage, i) => (
                        <React.Fragment key={stage.id}>
                          {i > 0 && <ArrowRight size={ICON.sm} className={t.textMuted} />}
                          <span className={cx('rounded-lg border px-2 py-1', t.bgCard, t.borderLight)}>
                            <span className={cx('text-xs font-medium block', t.text)}>{stage.name}</span>
                            <span className="flex items-center gap-1 mt-0.5 flex-wrap">
                              <ApproverChips specs={stage.approvers || []} ctx={ctx} max={2} />
                              <Chip accent="gray" icon={ruleIcon(stage.rule)}>{stageRuleLabel(stage)}</Chip>
                              <Chip accent="sky" icon={Hourglass}>{stage.dueInHours}h</Chip>
                            </span>
                          </span>
                        </React.Fragment>
                      ))}
                      {!(p.stages || []).length && (
                        <span className={cx('text-xs', t.textMuted)}>No stages — this policy approves instantly.</span>
                      )}
                    </div>
                  </div>
                </ListRow>
              ))}
            </div>
          )}

        </div>
      </PageBody>
    </>
  );
}

function ruleIcon(rule) {
  return rule === 'any' ? SkipForward : rule === 'quorum' ? Users : ShieldCheck;
}

function stageRuleLabel(stage) {
  if (stage.rule === 'any') return 'any one';
  if (stage.rule === 'quorum') return `${stage.quorum || 1} must approve`;
  return 'unanimous';
}

function newPolicy() {
  return {
    id: uid('pol'),
    name: '',
    description: '',
    enabled: true,
    onReject: 'stop',
    appliesWhen: emptyGroup('all'),
    stages: [newStage()],
  };
}

function newStage() {
  return {
    id: uid('stg'),
    name: 'Manager sign-off',
    approvers: [{ kind: 'manager' }],
    rule: 'all',
    quorum: 1,
    dueInHours: 24,
    onTimeout: 'escalate',
    escalateTo: { kind: 'manager_of_manager' },
  };
}

const REJECT_TILES = [
  { value: 'stop', label: 'Stop the request', icon: Ban, accent: 'red', hint: 'The usual behavior' },
  { value: 'continue', label: 'Continue anyway', icon: SkipForward, accent: 'gray', hint: 'Advisory approvers' },
];

/**
 * The approval policy card — `?card=policy:<id>`.
 *
 * What it protects → when it applies → then who is asked, in order → test it
 * against a requester. The same four blocks, in the same order, as a rule: the
 * condition builder is called "When" on both because it is the same builder.
 */
export function PolicyCard({ id, onClose }) {
  const { t } = useTheme();
  const data = useRulesData();
  const approvals = useStore((s) => s.approvals) || [];
  const { record: policy, patch, isNew } = useRecordEditor('approvalPolicies', id, newPolicy);
  const [editing, setEditing] = useState(isNew);
  const [confirming, setConfirming] = useState(false);
  const [gone, setGone] = useState(false);

  if (gone) return null;
  if (!policy) return <CardMissing kind="policy" id={id} />;

  const { rules, subforms, options } = data;
  const stages = policy.stages || [];
  const enabled = policy.enabled !== false;
  const stops = (policy.onReject || 'stop') !== 'continue';
  const setStage = (i, fields) => patch({ stages: stages.map((s, k) => (k === i ? { ...s, ...fields } : s)) });

  /* Who names this policy. A rule starts it with an action; a request form
   * requires it outright. Neither could be reached from here before, and
   * neither could reach here — a policy had no address. */
  const startedBy = isNew ? [] : rules.filter((r) => (r.actions || []).some((x) => x.type === 'start_approval' && x.policyId === policy.id));
  const requiredBy = isNew ? [] : subforms.filter((sf) => sf.approvalPolicyId === policy.id);
  const running = isNew ? [] : approvals.filter((ap) => ap.policyId === policy.id && ap.state === 'awaiting');

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="amber"
      size="modalXl"
      icon={Stamp}
      title={policy.name || (isNew ? 'New approval policy' : 'Untitled policy')}
      subtitle={joinDots([
        'Approval policy',
        plural(stages.length, 'stage'),
        plural(countRows(policy.appliesWhen), 'condition'),
      ])}
      bodyClassName="p-0"
      footer={confirming ? (
        <DeleteConfirm
          noun="approval policy"
          name={policy.name}
          note="Rules and request forms that start this policy will stop requiring approval."
          onCancel={() => setConfirming(false)}
          onConfirm={() => { setGone(true); removeFrom('approvalPolicies', policy.id); onClose(); }}
        />
      ) : (
        <CardFooter
          onClose={onClose}
          note={isNew
            ? 'Nothing is saved until you create the policy.'
            : enabled
              ? 'Enabled — asked for on every matching request. Changes save as you make them.'
              : 'Disabled — never matches. Changes save as you make them.'}
        >
          {isNew ? (
            <Button variant="grad" module={MODULE} icon={Check} disabled={!policy.name.trim()}
              onClick={() => createRecord('approvalPolicies', 'policy', policy)}>
              Create policy
            </Button>
          ) : enabled ? (
            <Button variant="outline" icon={Ban} onClick={() => patch({ enabled: false })}>Disable policy</Button>
          ) : (
            <Button variant="grad" module={MODULE} icon={Play} onClick={() => patch({ enabled: true })}>Enable policy</Button>
          )}
        </CardFooter>
      )}
    >
      {/* ---------- WHERE IT STANDS ---------- */}
      <CardStrip>
        {isNew
          ? <Chip accent="amber" icon={Plus}>Not created yet</Chip>
          : <Chip accent={enabled ? 'emerald' : 'gray'} icon={enabled ? Play : Ban}>{enabled ? 'Enabled' : 'Disabled'}</Chip>}
        <Chip accent={stops ? 'red' : 'gray'} icon={stops ? Ban : SkipForward}>
          {stops ? 'A rejection stops the request' : 'Rejections do not stop the chain'}
        </Chip>
        {stages.length === 0 && <Chip accent="red" icon={AlertTriangle}>No stages — approves instantly</Chip>}
        {!isNew && !confirming && (
          <Button className="ml-auto" size="sm" variant="soft" accent="red" icon={Trash2} onClick={() => setConfirming(true)}>
            Delete policy
          </Button>
        )}
      </CardStrip>

      {/* ---------- 1 · WHAT IT PROTECTS ---------- */}
      <CardBlock
        label="What this protects"
        action={isNew ? null : <EditToggle editing={editing} onToggle={() => setEditing((v) => !v)} accent="amber" />}
      >
        {editing ? (
          <div className="space-y-3">
            <Field label="Name" required>
              <Input accent="amber" aria-label="Name" autoFocus={isNew} value={policy.name}
                onChange={(e) => patch({ name: e.target.value })}
                placeholder="e.g. Spend over $5,000" />
            </Field>
            <Field label="Description" hint="What this protects">
              <Textarea rows={2} accent="amber" aria-label="Description" value={policy.description || ''}
                onChange={(e) => patch({ description: e.target.value })} />
            </Field>
          </div>
        ) : (
          <p className={cx('text-sm leading-relaxed', policy.description ? t.text : t.textMuted)}>
            {policy.description || 'Nobody has written down what this policy protects.'}
          </p>
        )}
      </CardBlock>

      {/* ---------- 2 · WHEN ---------- */}
      <CardBlock label="When" note="a request needs this approval">
        <Banner accent="purple" icon={Split}>
          <span className={t.text}>{readableSummary(policy.appliesWhen, options)}</span>
        </Banner>
        <ConditionBuilder
          group={policy.appliesWhen}
          onChange={(g) => patch({ appliesWhen: g })}
          options={options}
          accent="purple"
        />
        <ConditionLinks group={policy.appliesWhen} options={options} />
        {!isNew && (
          <div className="space-y-2">
            <LinkGroup label="Started by rules" icon={Filter} empty="No rule starts this policy.">
              {startedBy.map((r) => (
                <OpenLink key={r.id} kind="rule" id={r.id} accent={ENTITIES.rule.hue} icon={Filter}>{r.name}</OpenLink>
              ))}
            </LinkGroup>
            <LinkGroup label="Required by forms" icon={Route} empty="No request form requires this policy.">
              {requiredBy.map((sf) => (
                <OpenLink key={sf.id} kind="form" id={sf.id} accent={ENTITIES.subform.hue} icon={FileQuestion}>{sf.name}</OpenLink>
              ))}
            </LinkGroup>
          </div>
        )}
      </CardBlock>

      {/* ---------- 3 · THEN ---------- */}
      <CardBlock
        label="Then"
        note={stages.length ? `${plural(stages.length, 'stage')}, asked in this order` : 'nobody is asked'}
      >
        <div className="space-y-2">
          {stages.map((stage, i) => (
            <StageEditor
              key={stage.id}
              stage={stage}
              index={i}
              total={stages.length}
              data={data}
              onChange={(fields) => setStage(i, fields)}
              onMove={(d) => patch({ stages: moveIn(stages, i, d) })}
              onRemove={() => patch({ stages: stages.filter((_, k) => k !== i) })}
            />
          ))}
          {stages.length === 0 && (
            <Banner accent="red" icon={AlertTriangle}>
              No stages. This policy approves instantly.
            </Banner>
          )}
          <Button variant="soft" accent="violet" icon={Plus}
            onClick={() => patch({ stages: [...stages, newStage()] })}>
            Add stage
          </Button>
        </div>
        <Field label="On rejection">
          <TileGroup
            value={policy.onReject || 'stop'}
            onChange={(v) => patch({ onReject: v })}
            columns={2}
            options={REJECT_TILES}
          />
        </Field>
      </CardBlock>

      {/* ---------- 4 · TEST ---------- */}
      <CardBlock label="Test" note="who this policy would ask" last={isNew}>
        <PolicyPreview policy={policy} data={data} />
      </CardBlock>

      {/* ---------- 5 · RUNNING NOW ----------
          The approvals this policy has in flight. Each froze the stages it was
          raised with, so editing the policy above does not move them. */}
      {running.length > 0 && (
        <CardBlock label="Running now" note={plural(running.length, 'approval')}>
          <div className={DENSITY.rowGap}>
            {running.map((ap) => {
              const at = progress(ap);
              return (
                <ListRow
                  key={ap.id}
                  accent={ENTITIES.approval.hue}
                  icon={Stamp}
                  title={ap.subject || ap.id}
                  subtitle={`Stage ${at.stageNumber} of ${at.totalStages} · ${at.approvals} of ${at.need} approvals`}
                  onClick={() => openCard('approval', ap.id)}
                  meta={<StatusPill status={ap.state} />}
                />
              );
            })}
          </div>
        </CardBlock>
      )}

      {/* ---------- COMMENTS — last in the scroll (W17.9) ---------- */}
      {!isNew && (
        <CardBlock label="Comments" last>
          <CommentThread kind="policy" id={policy.id} accent="amber" />
        </CardBlock>
      )}
    </Modal>
  );
}

function StageEditor({ stage, index, total, data, onChange, onMove, onRemove }) {
  const { t } = useTheme();
  const approvers = stage.approvers || [];

  const setApprover = (i, spec) => onChange({ approvers: approvers.map((a, k) => (k === i ? spec : a)) });

  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-3')}>
      <div className="flex items-center gap-2.5">
        <span className={cx('w-6 h-6 rounded-lg flex items-center justify-center text-xs font-semibold flex-shrink-0',
          t.bgSubtle, t.textSecondary)}>{index + 1}</span>
        <Input accent="violet" aria-label={`Stage ${index + 1} name`} value={stage.name} placeholder="Stage name"
          onChange={(e) => onChange({ name: e.target.value })} />
        <div className="flex flex-col">
          <button aria-label="Move stage up" title="Move stage up" disabled={index === 0} onClick={() => onMove(-1)}
            className={cx('px-1 rounded', t.bgHover, index === 0 ? 'opacity-30' : t.textSecondary)}>
            <ChevronUp size={ICON.sm} />
          </button>
          <button aria-label="Move stage down" title="Move stage down" disabled={index === total - 1} onClick={() => onMove(1)}
            className={cx('px-1 rounded', t.bgHover, index === total - 1 ? 'opacity-30' : t.textSecondary)}>
            <ChevronDown size={ICON.sm} />
          </button>
        </div>
        <IconButton icon={Trash2} label="Remove stage" accent="red" onClick={onRemove} />
      </div>

      <div>
        <GroupLabel>Approvers</GroupLabel>
        <div className="mt-1.5 space-y-1.5">
          {approvers.map((spec, i) => (
            <ApproverSpecEditor
              key={i}
              spec={spec}
              data={data}
              onChange={(s) => setApprover(i, s)}
              onRemove={() => onChange({ approvers: approvers.filter((_, k) => k !== i) })}
            />
          ))}
          {approvers.length === 0 && (
            <Banner accent="amber" icon={AlertTriangle}>
              No approvers. This stage will resolve to nobody.
            </Banner>
          )}
          <Button size="xs" variant="soft" accent="violet" icon={Plus}
            onClick={() => onChange({ approvers: [...approvers, { kind: 'manager' }] })}>
            Add approver
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Decision rule">
          <Select accent="violet" aria-label="Decision rule" value={stage.rule || 'all'}
            onChange={(e) => onChange({ rule: e.target.value })}
            options={STAGE_RULES.map((r) => ({ value: r.rule, label: r.label }))} />
          <p className={cx('text-xs mt-1', t.textMuted)}>
            {STAGE_RULES.find((r) => r.rule === (stage.rule || 'all'))?.hint}
          </p>
        </Field>
        {stage.rule === 'quorum' && (
          <Field label="How many must approve">
            <Input accent="violet" type="number" min={1} aria-label="How many must approve" value={stage.quorum || 1}
              onChange={(e) => onChange({ quorum: Number(e.target.value) })} />
          </Field>
        )}
        <Field label="Due in (hours)">
          <Input accent="sky" type="number" min={0} aria-label="Due in (hours)" value={stage.dueInHours ?? 24}
            onChange={(e) => onChange({ dueInHours: Number(e.target.value) })} />
        </Field>
        <Field label="If nobody decides in time">
          <Select accent="sky" aria-label="If nobody decides in time" value={stage.onTimeout || 'wait'}
            onChange={(e) => onChange({ onTimeout: e.target.value })}
            options={TIMEOUT_ACTIONS} />
        </Field>
      </div>

      {stage.onTimeout === 'escalate' && (
        <div>
          <GroupLabel>Escalate to</GroupLabel>
          <div className="mt-1.5">
            <ApproverSpecEditor
              spec={stage.escalateTo || { kind: 'manager_of_manager' }}
              data={data}
              onChange={(s) => onChange({ escalateTo: s })}
            />
          </div>
        </div>
      )}

      {stage.onTimeout === 'auto_approve' && (
        <Banner accent="red" icon={AlertTriangle}>
          Auto-approve on timeout means silence counts as a yes.
        </Banner>
      )}
    </Card>
  );
}

function ApproverSpecEditor({ spec, data, onChange, onRemove }) {
  const { t } = useTheme();
  const { options, queues, directory } = data;
  const ctx = { directory, queues };
  const resolved = resolveApprovers(spec, { requesterId: null, directory, queues });

  return (
    <div className={cx('rounded-lg border p-1.5 flex items-center gap-2 flex-wrap', t.bgCard, t.borderLight)}>
      <div className="min-w-[12rem] flex-1">
        <Select accent="violet" aria-label="Who approves" value={spec?.kind || 'manager'}
          onChange={(e) => onChange({ kind: e.target.value })}
          options={APPROVER_KINDS.map((k) => ({ value: k.kind, label: k.label }))} />
      </div>

      {spec?.kind === 'user' && (
        <div className="min-w-[12rem] flex-1">
          <Select accent="violet" aria-label="Approver" value={spec.userId || ''} placeholder="Choose a person…"
            onChange={(e) => onChange({ kind: 'user', userId: e.target.value })}
            options={withCurrent(options.people, spec.userId, options.everyone)} />
        </div>
      )}
      {spec?.kind === 'queue' && (
        <div className="min-w-[12rem] flex-1">
          <Select accent="violet" aria-label="Approving queue" value={spec.queueId || ''} placeholder="Choose a queue…"
            onChange={(e) => onChange({ kind: 'queue', queueId: e.target.value })}
            options={withCurrent(options.queues, spec.queueId)} />
        </div>
      )}
      {spec?.kind === 'department_head' && (
        <div className="min-w-[12rem] flex-1">
          <Select accent="violet" aria-label="Department" value={spec.department || ''} placeholder="Requester's own department"
            onChange={(e) => onChange({ kind: 'department_head', department: e.target.value })}
            options={options.departments} />
        </div>
      )}
      {spec?.kind === 'role' && (
        <div className="min-w-[12rem] flex-1">
          <Select accent="violet" aria-label="Role" value={spec.role || ''} placeholder="Choose a role…"
            onChange={(e) => onChange({ kind: 'role', role: e.target.value })}
            options={options.roles} />
        </div>
      )}

      {/* A stage that asks a queue names that queue — so it opens it. A stage
          that names a person names a record too, so that opens the person. A
          lookup or a role is not anybody until a request resolves it. */}
      {spec?.kind === 'queue' && queues.some((q) => q.id === spec.queueId) ? (
        <QueueLink queues={queues} id={spec.queueId}>{describeApprover(spec, ctx)}</QueueLink>
      ) : (
        <ApproverChip spec={spec} ctx={ctx} accent={resolved.length || isDynamic(spec) ? 'violet' : 'amber'} />
      )}

      {onRemove && <IconButton icon={X} label="Remove approver" accent="red" size={ICON.sm} onClick={onRemove} />}
    </div>
  );
}

/** Specs that only resolve once a requester is known — not a fault on their own. */
function isDynamic(spec) {
  return ['manager', 'manager_of_manager', 'department_head'].includes(spec?.kind);
}

function PolicyPreview({ policy, data }) {
  const { t } = useTheme();
  const { directory, queues } = data;
  const [requesterId, setRequesterId] = useState(USR.SARAH);

  const ctx = useMemo(() => ({ requesterId, directory, queues }), [requesterId, directory, queues]);
  const request = useMemo(
    () => startApproval(policy, ctx, {
      id: 'preview',
      subject: policy.name,
      targetType: 'preview',
      targetId: 'preview',
      now: new Date('2026-08-16T09:00:00').toISOString(),
    }),
    [policy, ctx],
  );

  const prog = progress(request);
  const unresolved = request.stages.filter((s) => s.unresolved);
  const requester = directory.find((p) => p.id === requesterId);
  const nameOf = (id) => directory.find((p) => p.id === id)?.name || id;

  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Preview as requester">
          <Select accent="emerald" aria-label="Preview as requester" value={requesterId} onChange={(e) => setRequesterId(e.target.value)}
            options={withCurrent(data.options.people, requesterId, data.options.everyone)} />
        </Field>
        <div className={cx('rounded-lg border p-2.5 flex items-center gap-2.5', t.bgCard, t.borderLight)}>
          {requester && <Avatar name={requester.name} size="lg" />}
          <div className="min-w-0">
            <p className={cx('text-sm font-medium truncate', t.text)}>
              <PersonLink id={requesterId} name={requester?.name || 'Unknown'} />
              <PersonStatusMark id={requesterId} className="ml-1.5" />
            </p>
            <p className={cx('text-xs truncate', t.textMuted)}>
              {requester?.title} · {requester?.department} · manager:{' '}
              {requester?.managerId
                ? <><PersonLink id={requester.managerId} name={nameOf(requester.managerId)} className="text-xs" /><PersonStatusMark id={requester.managerId} className="ml-1" /></>
                : 'none on record'}
            </p>
          </div>
        </div>
      </div>

      {unresolved.length > 0 && (
        <Banner accent="amber" icon={AlertTriangle} title={`${unresolved.length} stage${unresolved.length === 1 ? '' : 's'} resolve to nobody`}>
          {unresolved.map((s) => s.name).join(', ')} — add a fallback approver or a different escalation.
        </Banner>
      )}

      <div className="space-y-2">
        {request.stages.map((stage, i) => (
          <Card key={stage.id} accent={stage.unresolved ? 'amber' : 'violet'}
            className={cx(DENSITY.cardPad, 'space-y-2')}>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className={cx('w-6 h-6 rounded-lg flex items-center justify-center text-xs font-semibold flex-shrink-0',
                t.bgSubtle, t.textSecondary)}>{i + 1}</span>
              <span className={cx('text-sm font-medium flex-1 min-w-0 truncate', t.text)}>{stage.name}</span>
              <Chip accent="gray" icon={ruleIcon(stage.rule)}>{stageRuleLabel(stage)}</Chip>
              <Chip accent="sky" icon={Hourglass}>{stage.dueInHours}h → {(TIMEOUT_ACTIONS.find((o) => o.value === stage.onTimeout) || {}).label}</Chip>
              <StatusPill status={i === 0 ? 'awaiting' : 'pending'} />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className={cx('text-[11px] font-semibold uppercase tracking-wider', t.textMuted)}>Asks</span>
              {(stage.approvers || []).map((spec, k) => (
                <ApproverChip key={k} spec={spec} ctx={{ directory, queues }} />
              ))}
              <ArrowRight size={ICON.sm} className={t.textMuted} />
              {stage.unresolved ? (
                <Chip accent="amber" icon={AlertTriangle}>Resolves to nobody</Chip>
              ) : (
                <>
                  <AvatarStack names={stage.approverIds.map(nameOf)} max={5} size="sm" />
                  {/* Who it would actually ask, by name — and each of them opens. */}
                  <PeopleChips ids={stage.approverIds} directory={directory} max={3} accent="emerald" />
                </>
              )}
            </div>

            {/* A person the stage names who is no longer active is left out of
                it, and the preview says so in the approval card's words (W17.3). */}
            {(stage.skipped || []).map((x) => (
              <p key={x.personId} className={cx('text-xs flex items-center gap-1.5 flex-wrap', t.textSecondary)}>
                <SkipForward size={ICON.sm} className={t.textMuted} />
                <PersonLink id={x.personId} name={nameOf(x.personId)} className="text-xs font-medium" /> was skipped:{' '}
                {statusLabel(directory.find((p) => p.id === x.personId) || { status: x.status }).toLowerCase() || 'not active'}
              </p>
            ))}

            {stage.onTimeout === 'escalate' && stage.escalateTo && (
              <p className={cx('text-xs flex items-center gap-1.5', t.textSecondary)}>
                <CornerDownRight size={ICON.sm} className={t.textMuted} />
                After {stage.dueInHours}h, adds{' '}
                {stage.escalateTo.kind === 'user' && stage.escalateTo.userId
                  ? <><PersonLink id={stage.escalateTo.userId} name={nameOf(stage.escalateTo.userId)} className="text-xs" /><PersonStatusMark id={stage.escalateTo.userId} className="ml-1" /></>
                  : describeApprover(stage.escalateTo, { directory, queues })}
                {resolveApprovers(stage.escalateTo, ctx).length === 0 && (
                  <span className={cx('font-medium', t.text)}> — which also resolves to nobody</span>
                )}
              </p>
            )}
          </Card>
        ))}
        {request.stages.length === 0 && (
          <Banner accent="red" icon={AlertTriangle}>
            No stages. This policy approves instantly.
          </Banner>
        )}
      </div>

      {request.stages.length > 0 && (
        <p className={cx('text-xs', t.textMuted)}>
          At start: stage {prog.stageNumber} of {prog.totalStages}, {prog.approvals} of {prog.need} approvals collected.
        </p>
      )}
    </div>
  );
}

/* ==================================================================== *
 * SLA
 * ==================================================================== */

function SlaMenu({ data, menu }) {
  const { t } = useTheme();
  const { slas } = data;
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const visible = slas.filter((s) => !needle
    || [s.name, s.description, s.appliesTo?.plan].filter(Boolean).join(' ').toLowerCase().includes(needle));

  const calendar = slas.filter((s) => s.clock === 'calendar').length;

  return (
    <>
      <ModuleHeader
        icon={Filter}
        module={MODULE}
        title="Business Rules"
        subtitle={subsetLabel(visible.length, slas.length,
          `${slas.length} SLA policies · ${calendar} on a 24×7 clock · ${slas.length - calendar} on business hours`)}
        primary={
          <Button variant="grad" module={MODULE} icon={Plus} onClick={() => openCard('sla', NEW_ID)}>
            New SLA policy
          </Button>
        }
        nav={menu}
        /* No filters here either — a handful of policies read fine as a list.
         * The band carries the scoped search alone. */
        filterBar={
          <FilterBar
            accent={ACCENT}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${slas.length} SLA policies`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody>
        <div className="space-y-4">
          {visible.length === 0 ? (
            <EmptyState icon={Timer} title={slas.length === 0 ? 'No SLA policies' : 'No SLA policies match'}
              hint={slas.length === 0 ? undefined : 'Clear the search to see every policy.'}
              action={slas.length === 0 ? undefined
                : <Button variant="soft" accent={ACCENT} onClick={() => setQuery('')}>Clear search</Button>} />
          ) : (
            <div className={DENSITY.rowGap}>
              {/* The same row, opened the same way, as the other four lists. The
                  targets stay on the row, so a clock can still be READ without
                  opening anything. */}
              {visible.map((s) => (
                <ListRow
                  key={s.id}
                  accent={s.clock === 'calendar' ? 'rose' : 'emerald'}
                  icon={Timer}
                  title={s.name || 'Untitled SLA policy'}
                  subtitle={s.description}
                  onClick={() => openCard('sla', s.id)}
                >
                  <div className="mt-1.5 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip accent={s.appliesTo?.kind === 'internal' ? 'blue' : 'purple'}
                        icon={s.appliesTo?.kind === 'internal' ? Building2 : Users}>
                        {s.appliesTo?.kind === 'internal' ? 'Internal staff' : `${s.appliesTo?.plan || 'Any'} plan`}
                      </Chip>
                      <Chip accent="amber" icon={Send}>First response {s.firstResponseHours}h</Chip>
                      <Chip accent="emerald" icon={Check}>Resolution {s.resolutionHours}h</Chip>
                      <Chip accent={s.clock === 'calendar' ? 'rose' : 'sky'} icon={s.clock === 'calendar' ? Clock : Building2}>
                        {s.clock === 'calendar' ? 'Calendar hours (24×7)' : 'Business hours only'}
                      </Chip>
                    </div>
                    {s.targets && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {Object.keys(PRIORITY).map((p) => (
                          <div key={p} className={cx('rounded-lg border px-2.5 py-1.5', t.bgCard, t.borderLight)}>
                            <PriorityFlag priority={p} />
                            <p className={cx('text-[11px] mt-1 tabular-nums', t.textSecondary)}>
                              {s.targets[p]?.first ?? s.firstResponseHours}h first · {s.targets[p]?.resolve ?? s.resolutionHours}h resolve
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </ListRow>
              ))}
            </div>
          )}

        </div>
      </PageBody>
    </>
  );
}

function newSla() {
  return {
    id: uid('sla'),
    name: '',
    description: '',
    appliesTo: { kind: 'plan', plan: 'Business' },
    firstResponseHours: 4,
    resolutionHours: 24,
    clock: 'business',
    targets: {
      urgent: { first: 1, resolve: 8 },
      high: { first: 4, resolve: 24 },
      medium: { first: 8, resolve: 48 },
      low: { first: 16, resolve: 120 },
    },
  };
}

const SLA_APPLIES_TILES = [
  { value: 'plan', label: 'A customer plan', icon: Users, accent: 'purple', hint: 'External support' },
  { value: 'internal', label: 'Internal staff requests', icon: Building2, accent: 'blue', hint: 'Every internal queue' },
];

const SLA_PLANS = ['Enterprise', 'Business', 'Starter'];

/**
 * The SLA card — `?card=sla:<id>`.
 *
 * What was promised → when it applies (who, and on which clock) → then the
 * targets → the tickets on this clock right now. An SLA has nothing to "run",
 * so its fourth block is the evidence instead of a tester: every ticket the
 * policy is measuring, each one a link.
 */
export function SlaCard({ id, onClose }) {
  const { t } = useTheme();
  const settings = useStore((s) => s.settings) || {};
  const slas = useStore((s) => s.slaPolicies) || [];
  const tickets = useStore((s) => s.tickets) || [];
  const organizations = useStore((s) => s.organizations) || [];
  const multiCompany = useMultiCompany();
  const { record: sla, patch, isNew } = useRecordEditor('slaPolicies', id, newSla);
  const [editing, setEditing] = useState(isNew);
  const [confirming, setConfirming] = useState(false);
  const [gone, setGone] = useState(false);

  /* WHICH TICKETS ARE ON THIS CLOCK is answered by the one resolution order in
   * lib/sla.js — the record's own stamp, then the customer's plan, then the
   * internal policy — never by a second copy of it here. */
  const slaId = sla?.id || null;
  const measured = useMemo(
    () => (isNew || !slaId ? [] : tickets.filter((tk) => resolveSlaPolicy(tk, slas, organizations)?.policy?.id === slaId)),
    [isNew, slaId, tickets, slas, organizations],
  );

  if (gone) return null;
  if (!sla) return <CardMissing kind="sla" id={id} />;

  const bh = settings.businessHours || {};
  const calendar = sla.clock === 'calendar';
  const accent = calendar ? 'rose' : 'emerald';
  const internal = sla.appliesTo?.kind === 'internal';
  const open = measured.filter((tk) => !isDone(tk.status));
  /* The customers on this plan. A customer is a requester with an organisation
   * and a plan — that is the external product, so they are named in either
   * mode. They only become LINKS when the multi-company layer is switched on,
   * because the company card belongs to that layer. */
  const customers = internal ? [] : organizations.filter((o) => o.plan && o.plan === sla.appliesTo?.plan);

  const setTarget = (priority, key, value) => patch({
    targets: { ...(sla.targets || {}), [priority]: { ...((sla.targets || {})[priority] || {}), [key]: value } },
  });

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={accent}
      size="modalLg"
      icon={Timer}
      title={sla.name || (isNew ? 'New SLA policy' : 'Untitled SLA policy')}
      subtitle={joinDots([
        'SLA policy',
        internal ? 'Internal staff' : `${sla.appliesTo?.plan || 'Any'} plan`,
        calendar ? 'calendar hours (24×7)' : 'business hours only',
      ])}
      bodyClassName="p-0"
      footer={confirming ? (
        <DeleteConfirm
          noun="SLA policy"
          name={sla.name}
          note="Tickets currently measured against it lose their target and stop reporting as at risk or breached."
          onCancel={() => setConfirming(false)}
          onConfirm={() => { setGone(true); removeFrom('slaPolicies', sla.id); onClose(); }}
        />
      ) : (
        <CardFooter
          onClose={onClose}
          note={isNew ? 'Nothing is saved until you create the policy.' : 'Changes save as you make them.'}
        >
          {isNew && (
            <Button variant="grad" module={MODULE} icon={Check} disabled={!sla.name.trim()}
              onClick={() => createRecord('slaPolicies', 'sla', sla)}>
              Create SLA policy
            </Button>
          )}
        </CardFooter>
      )}
    >
      {/* ---------- WHERE IT STANDS ---------- */}
      <CardStrip>
        {isNew && <Chip accent="amber" icon={Plus}>Not created yet</Chip>}
        {/* Who and which clock are in the header line above; the strip carries
            the promise itself. */}
        <Chip accent="amber" icon={Send}>First response {sla.firstResponseHours}h</Chip>
        <Chip accent="emerald" icon={Check}>Resolution {sla.resolutionHours}h</Chip>
        {!isNew && !confirming && (
          <Button className="ml-auto" size="sm" variant="soft" accent="red" icon={Trash2} onClick={() => setConfirming(true)}>
            Delete SLA
          </Button>
        )}
      </CardStrip>

      {/* ---------- 1 · WHAT WAS PROMISED ---------- */}
      <CardBlock
        label="What was promised"
        action={isNew ? null : <EditToggle editing={editing} onToggle={() => setEditing((v) => !v)} accent={accent} />}
      >
        {editing ? (
          <div className="space-y-3">
            <Field label="Name" required>
              <Input accent="emerald" aria-label="Name" autoFocus={isNew} value={sla.name}
                onChange={(e) => patch({ name: e.target.value })}
                placeholder="e.g. Enterprise — 24×7" />
            </Field>
            <Field label="Description" hint="What the customer was promised">
              <Textarea rows={2} accent="emerald" aria-label="Description" value={sla.description || ''}
                onChange={(e) => patch({ description: e.target.value })} />
            </Field>
          </div>
        ) : (
          <p className={cx('text-sm leading-relaxed', sla.description ? t.text : t.textMuted)}>
            {sla.description || 'Nobody has written down what was promised.'}
          </p>
        )}
      </CardBlock>

      {/* ---------- 2 · WHEN ---------- */}
      <CardBlock label="When" note="who it covers, and which hours count">
        <Field label="Applies to">
          <TileGroup
            value={sla.appliesTo?.kind || 'plan'}
            onChange={(v) => patch({ appliesTo: v === 'internal' ? { kind: 'internal' } : { kind: 'plan', plan: sla.appliesTo?.plan || 'Business' } })}
            columns={2}
            options={SLA_APPLIES_TILES}
          />
        </Field>

        {!internal && (
          <div className="grid sm:grid-cols-2 gap-3 items-start">
            <Field label="Plan">
              <Select accent="purple" aria-label="Plan" value={sla.appliesTo?.plan || ''}
                onChange={(e) => patch({ appliesTo: { kind: 'plan', plan: e.target.value } })}
                options={SLA_PLANS} />
            </Field>
            <Field label="Customers on this plan">
              <div className="flex items-center gap-1.5 flex-wrap min-h-[38px]">
                {customers.map((o) => (multiCompany
                  ? <OpenLink key={o.id} kind="company" id={o.id} accent="green" icon={Building2}>{o.name}</OpenLink>
                  : <Chip key={o.id} accent="green" icon={Building2}>{o.name}</Chip>))}
                {customers.length === 0 && <span className={cx('text-xs', t.textMuted)}>No customer is on this plan.</span>}
              </div>
            </Field>
          </div>
        )}

        <Field label="Clock">
          <Toggle
            checked={calendar}
            accent="rose"
            className={TOGGLE_FIX}
            onChange={(v) => patch({ clock: v ? 'calendar' : 'business' })}
            label={calendar ? 'Calendar hours — counts weekends and nights' : 'Business hours only — pauses outside the working calendar'}
          />
        </Field>

        {!calendar && (
          <Banner accent="sky" icon={Building2}>
            The clock pauses outside <strong className={t.text}>{bh.start || '09:00'}–{bh.end || '17:00'}, Mon–Fri ({bh.tz || 'America/Chicago'})</strong>.
          </Banner>
        )}
      </CardBlock>

      {/* ---------- 3 · THEN ---------- */}
      <CardBlock label="Then" note="how long before the clock is breached" last={isNew}>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="First response target (hours)">
            <Input accent="amber" type="number" min={0} step="0.25" aria-label="First response target (hours)"
              value={sla.firstResponseHours}
              onChange={(e) => patch({ firstResponseHours: Number(e.target.value) })} />
          </Field>
          <Field label="Resolution target (hours)">
            <Input accent="emerald" type="number" min={0} aria-label="Resolution target (hours)"
              value={sla.resolutionHours}
              onChange={(e) => patch({ resolutionHours: Number(e.target.value) })} />
          </Field>
        </div>

        <div>
          <GroupLabel>Per-priority targets</GroupLabel>
          <p className={cx('text-xs mt-1 mb-2', t.textSecondary)}>
            Overrides the headline numbers above.
          </p>
          <div className="space-y-1.5">
            {Object.keys(PRIORITY).map((p) => (
              <div key={p} className={cx('rounded-lg border p-2 flex items-center gap-3 flex-wrap', t.bgCard, t.borderLight)}>
                <span className="w-24 flex-shrink-0"><PriorityFlag priority={p} /></span>
                <div className="flex items-center gap-1.5">
                  <span className={cx('text-xs w-24', t.textMuted)}>first response</span>
                  <div className="w-24">
                    <Input accent="amber" type="number" min={0} step="0.25"
                      aria-label={`${PRIORITY[p].label} first response (hours)`}
                      value={(sla.targets || {})[p]?.first ?? sla.firstResponseHours}
                      onChange={(e) => setTarget(p, 'first', Number(e.target.value))} />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={cx('text-xs w-16', t.textMuted)}>resolve</span>
                  <div className="w-24">
                    <Input accent="emerald" type="number" min={0}
                      aria-label={`${PRIORITY[p].label} resolution (hours)`}
                      value={(sla.targets || {})[p]?.resolve ?? sla.resolutionHours}
                      onChange={(e) => setTarget(p, 'resolve', Number(e.target.value))} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardBlock>

      {/* ---------- 4 · ON THIS CLOCK NOW ---------- */}
      {!isNew && (
        <CardBlock
          label="On this clock now"
          note={measured.length
            ? `${plural(open.length, 'open ticket')} · ${measured.length - open.length} resolved or closed`
            : null}
        >
          {open.length > 0
            ? <TicketRows tickets={open} max={6} />
            : <p className={cx('text-sm', t.textMuted)}>No open ticket is being measured against this policy.</p>}
        </CardBlock>
      )}

      {/* ---------- COMMENTS — last in the scroll (W17.9) ---------- */}
      {!isNew && (
        <CardBlock label="Comments" last>
          <CommentThread kind="sla" id={sla.id} accent={accent} />
        </CardBlock>
      )}
    </Modal>
  );
}
