import React, { useState, useMemo, useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import {
  LayoutGrid, Inbox, CheckSquare, Stamp, GraduationCap, Layers, Plus, Filter,
  AlertTriangle, AlertCircle, Clock, ChevronDown, ChevronUp, MessageSquare, Lock, Globe,
  User, Building2, Mail, Phone, MessageCircle, GitBranch, AlertOctagon,
  Timer, Send, Heading1, List, ListOrdered, Quote, Minus, Users,
  Tag, Play, Crown, MapPin, ShieldCheck, Check, Briefcase,
  MonitorSmartphone, Star, Pause, X, Hash, Target, ShoppingCart,
  BookOpen, Monitor, Key,
  Eye, EyeOff, Ban, Coins, FileSignature, UserX, PencilLine, Trash2,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, PRIORITY, STATUS,
  SLA_STATE, statusMeta, priorityMeta, entityHue,
  Button, Chip, ChipGroup, StatusPill, DotLabel, PriorityFlag,
  Avatar, EmptyState, Card, Panel, Section, GroupLabel,
  Monogram, CompanyCell,
  ListRow, Stat, Banner, Divider,
  Field, Input, Textarea, Select, TileGroup, SearchInput, Toggle,
  Modal, Menu, MenuItem, MenuLabel, FilterPill, ValuePill,
  LensBar, SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
  useDismiss,
} from '@/ds';
import { useStore, patchIn, addTo, update, selfOrgId, uid, nowISO, NOW } from '@/store/store.js';
import { EditToggle, CommitInput, LabelEditor } from '@/service/recordCard.jsx';
import { deleteRecord } from '@/lib/deleteRecord.js';
import { navigate, openCard } from '@/lib/router.js';
import { canDecide, progress, startApproval, matchingPolicies } from '@/lib/approvals.js';
import { raiseServiceRequest, nextTicketKey } from '@/lib/servicerequest.js';
import { resolveSlaPolicy } from '@/lib/sla.js';
import { createTicket } from '@/lib/rules.js';
import { RUNG, TYPE_LABEL, canSee, grantCellOf } from '@/lib/grants.js';
import { readsBy, creditOf } from '@/lib/reads.js';
import { useMultiCompany } from '@/lib/tenancy.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { AssigneeControl } from '@/components/AssigneeControl.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CustomFieldSlot, useCloseBlock, CloseBlockedLine } from '@/components/CustomFieldSlot.jsx';
import { offerable } from '@/lib/people.js';
import { ApprovalsPanel, ApprovalNotice, decideApproval, ViewPick } from '@/views/Approvals.jsx';
import { LOC } from '@/store/seed/ids.js';

/**
 * My Workspace — the worker's home.
 *
 * One list over four record types that a person actually owns: tickets they are
 * working, tasks they have to do, approvals waiting on their signature, and
 * training they have been assigned. v1 kept these on four screens, which meant
 * the honest answer to "what do I do next?" lived in nobody's head.
 *
 * THREE CLICKS, IN PLACE (Phil, 2026-11-27; docs/playbooks/phase3-build.md):
 *   1. the nav bar          My Workspace
 *   2. the menu             Everything · Tickets · Tasks · Approvals · Learning · Time
 *                           — `#/workspace/<menu>`, and the bare address is Everything
 *   3. a row                opens that record's CARD over this desk: `?card=kind:id`
 * The desk mounts no record itself. A row calls `openCard`; the card frame
 * (src/cards/CardHost.jsx) mounts the card over whatever page asked, and every
 * link inside a card opens the next one in the same frame. Nothing reached from
 * here leaves here — an approval row used to drop the reader in the Approvals
 * module and a training row on the course builder, and Close did not come back.
 *
 * ONE CARD PER KIND, and this file owns one of them: the ticket card
 * (`TicketCard`). A task is `TaskCard` in Projects.jsx, which serves project
 * work items and personal tasks alike — the desk opens it and builds none of
 * its own; the task modal that lived here until 2026-11-28 is gone. An approval
 * is `ApprovalCard`, and the Approvals menu is `ApprovalsPanel`, both from
 * Approvals.jsx: one inbox, not two.
 *
 * WHY A TICKET IS NOT A TASK:
 *   · A TICKET is an inbound request from a person. It has a requester with a
 *     profile (internal employee OR external customer contact), an SLA clock
 *     driven by that customer's plan, and a conversation. It cannot be broken
 *     into subtasks — decomposing someone else's request is work, and work is a
 *     task. So the ticket card offers "create a linked task" instead of
 *     showing a subtask list it would have to disable.
 *   · A TASK is your own decomposable work. It has subtasks, checklists and
 *     notes written with the slash-command editor, and no SLA at all.
 */

/* ==================================================================== *
 * Constants
 * ==================================================================== */

/**
 * The module key this view owns. It resolves the signature gradient for the
 * header tile and for every primary (create / commit) action, so the workspace
 * teal→cyan pair is spelled in exactly one place.
 */
const MODULE = 'workspace';

/**
 * `type` is the SERVICE TYPE, said out loud on every row.
 *
 * The kind was previously carried only by a coloured rail and a 14px glyph, so
 * telling an incident from a project task meant knowing the colour code. Naming
 * it costs one chip and removes the decoding step. A ticket resolves to two
 * types rather than one: raised against a service item it is a request, and
 * everything else is an incident.
 */
const KIND_META = {
  ticket:      { entity: 'ticket',      accent: 'rose',   icon: Inbox,         label: 'Ticket',       plural: 'Tickets',       type: 'Incident' },
  task:        { entity: 'task',        accent: 'teal',   icon: CheckSquare,   label: 'Task',         plural: 'Personal tasks', type: 'Personal Task' },
  projectTask: { entity: 'projectTask', accent: 'violet', icon: CheckSquare,   label: 'Project task', plural: 'Project tasks',  type: 'Project Task' },
  approval:    { entity: 'approval',    accent: 'amber',  icon: Stamp,         label: 'Approval',     plural: 'Approvals',      type: 'Approval' },
  learning:    { entity: 'course',      accent: 'indigo', icon: GraduationCap, label: 'Learning',     plural: 'Learning',       type: 'Training' },
};

const KIND_ORDER = ['ticket', 'approval', 'task', 'projectTask', 'learning'];

/* THE MENU — click two, and the only control that changes which list is showing.
 * Its value is the second segment of the address and nothing else ever is.
 * `scopeNoun` is what the in-page search calls the set it is searching. */
const LENSES = [
  { value: 'everything', scopeNoun: 'items',  label: 'Everything', icon: Layers,        accent: 'purple', kinds: KIND_ORDER },
  { value: 'tickets', scopeNoun: 'tickets',   label: 'Tickets',    icon: Inbox,         accent: 'rose',   kinds: ['ticket'] },
  { value: 'tasks', scopeNoun: 'tasks',     label: 'Tasks',      icon: CheckSquare,   accent: 'teal',   kinds: ['task', 'projectTask'] },
  { value: 'approvals', scopeNoun: 'approvals', label: 'Approvals',  icon: Stamp,         accent: 'amber',  kinds: ['approval'] },
  { value: 'learning', scopeNoun: 'lessons',  label: 'Learning',   icon: GraduationCap, accent: 'indigo', kinds: ['learning'] },
  /* TIME IS A LENS AND IT IS NOT A GRANT ROW. The four grant rows say what a
   * company may see of its own records; time is the operator's labour on them,
   * and it counts entries rather than work items — which is why `kinds` is
   * empty and the desk beneath it is a different list. */
  { value: 'time', scopeNoun: 'entries',      label: 'Time',       icon: Timer,         accent: 'lime',   kinds: [] },
];


const SOURCE_META = {
  portal: { label: 'Portal', icon: Globe },
  email:  { label: 'Email',  icon: Mail },
  chat:   { label: 'Chat',   icon: MessageCircle },
  phone:  { label: 'Phone',  icon: Phone },
  /* Raised by staff at the desk, not by the requester. The stored value predates the word Specialist. */
  agent:  { label: 'Service desk', icon: Inbox },
};


/** Locations live in the assets domain; these are the display fallbacks. */
const LOCATION_NAMES = {
  [LOC.CHI]: 'Chicago HQ',
  [LOC.NYC]: 'New York office',
  [LOC.AUS]: 'Austin support center',
  [LOC.DC1]: 'Elk Grove data center',
  [LOC.WAREHOUSE]: 'Bolingbrook warehouse',
  [LOC.REMOTE]: 'Remote / home office',
};

/**
 * The link types this view can draw and open. A type NOT in this map is drawn as
 * unresolved rather than falling back to `ticket` — see `LinkedItems`.
 *
 * `card` is the kind the card frame opens (src/cards/registry.js). It was
 * `section` — the module to navigate to — which is how a linked problem took
 * the reader out of the ticket and into Problems with no way back.
 *
 * `asset` is the base entry for both halves of the estate; a unit and a licence
 * are different entities drawn differently, so `assetView()` refines it from
 * the record itself. They are one card kind.
 */
const LINK_META = {
  problem:  { label: 'Problem',  accent: 'fuchsia', icon: AlertOctagon,      card: 'problem' },
  change:   { label: 'Change',   accent: 'orange',  icon: GitBranch,         card: 'change' },
  ticket:   { label: 'Ticket',   accent: 'rose',    icon: Inbox,             card: 'ticket' },
  approval: { label: 'Approval', accent: 'amber',   icon: Stamp,             card: 'approval' },
  task:     { label: 'Task',     accent: 'teal',    icon: CheckSquare,       card: 'task' },
  asset:    { label: 'Asset',    accent: 'cyan',    icon: MonitorSmartphone, card: 'asset' },
  /* An agreement — the exit ticket a renewal raises links the one it ends (W17.11). */
  contract: { label: 'Agreement', accent: 'lime',   icon: FileSignature,     card: 'contract' },
};

const SLASH_BLOCKS = [
  { id: 'heading',  label: 'Heading',  hint: 'Section title',   icon: Heading1,    token: '# ' },
  { id: 'bullet',   label: 'Bullet',   hint: 'Bulleted item',   icon: List,        token: '- ' },
  { id: 'todo',     label: 'To-do',    hint: 'Checkbox item',   icon: CheckSquare, token: '[ ] ' },
  { id: 'numbered', label: 'Numbered', hint: 'Ordered item',    icon: ListOrdered, token: '1. ' },
  { id: 'quote',    label: 'Quote',    hint: 'Pulled-out note', icon: Quote,       token: '> ' },
  { id: 'divider',  label: 'Divider',  hint: 'Horizontal rule', icon: Minus,       token: '---\n' },
];

const DONE_GROUPS = ['done', 'closed'];
const PAUSED_STATUSES = ['pending', 'on_hold'];

/**
 * THE ADDRESS. `#/workspace/<menu>` names the page and `?card=kind:id` the card
 * open over it — the second segment is only ever the menu.
 *
 * It used to be four other things as well, because a record was opened from a
 * path segment and three different places built that path:
 *   #/workspace/ticket/<id>   — this view's own links and the approval targets
 *   #/workspace/tickets/<id>  — ⌘K search, the activity feed, the portal receipt
 *   #/workspace/task/<id>, #/workspace/tasks/<id>
 *   #/workspace/<id>          — anything that linked a record without naming a tab
 * Those addresses are in shared links and in five other modules, so they still
 * work: the desk rewrites each to the page plus its card (see `oldAddress`).
 */
const MENU_VALUES = LENSES.map(l => l.value);
const TICKET_SUBS = ['ticket', 'tickets'];
const TASK_SUBS = ['task', 'tasks'];

/** The address of a menu, with a card over it when one is named. */
function deskHref(menu, card) {
  const page = menu && menu !== 'everything' ? `#/workspace/${menu}` : '#/workspace';
  return card ? `${page}?card=${card}` : page;
}

/** Rewrite the address in place — Back must not walk into the old spelling and bounce. */
function replaceAddress(next) {
  if (window.location.hash !== next) window.location.replace(next);
}

/**
 * What an old record address should have been, or null when the address is
 * already a page. Pure, so the rule is in one place and can be read off.
 *
 *   ticket/<id> · tickets/<id> · task/<id> · tasks/<id> · <menu>/<id> · <id>
 *
 * The plural spellings were also menus, so they keep their menu behind the
 * card; the singular ones never named one and land on Everything. An id is
 * looked up as BOTH kinds — `tickets/<a task id>` used to open nothing at all.
 * A named kind with an id nobody has still opens its card, which says so.
 */
function oldAddress(sub, third, data) {
  if (!sub) return null;
  const menu = sub === 'all' ? 'everything' : (MENU_VALUES.includes(sub) ? sub : null);
  const named = !!menu || TICKET_SUBS.includes(sub) || TASK_SUBS.includes(sub);
  const recordId = third || (named ? null : sub);
  if (!recordId) return sub === 'all' ? deskHref('everything') : null;

  const ticket = (data.tickets || []).find(x => x.id === recordId || x.key === recordId) || null;
  const task = (data.tasks || []).find(x => x.id === recordId) || null;
  /* Nothing ever built `#/workspace/approvals/<id>`, but it is the address a
   * person would guess for a request now that the inbox lives here. */
  const approval = !ticket && !task && (data.approvals || []).some(x => x.id === recordId);
  if (approval) return deskHref(menu || 'approvals', `approval:${recordId}`);
  /* A bare word that names no record is not a record address. The desk shows
   * Everything and leaves the address alone rather than opening a card that
   * guesses at a kind. */
  if (!named && !ticket && !task) return null;
  const wantsTask = TASK_SUBS.includes(sub);
  const kind = wantsTask ? (task || !ticket ? 'task' : 'ticket') : (ticket || !task ? 'ticket' : 'task');
  const id = kind === 'ticket' ? (ticket?.id || recordId) : recordId;
  return deskHref(menu || 'everything', `${kind}:${id}`);
}

/* ==================================================================== *
 * THE COMPANY DIMENSION
 *
 * The desk shows work across companies, so every row has to say whose work it
 * is and what this desk is allowed to do with it. A company is an
 * `organizations` row with a nullable `parentId`; the operator is the one row
 * with no parent and `settings.selfOrgId` points at it.
 *
 * THE GRANT READS BOTH WAYS. It lives on the child's own row, which makes it
 * the child's consent rather than a permission asserted from nowhere — and a
 * consent bounds what the operator may DO on the client's records exactly as it
 * bounds what the client may SEE of the operator's. A company at `read` is a
 * company whose tickets can be opened and not worked; a company at `count` is
 * one that contributes a number and no rows.
 * ==================================================================== */

/**
 * The four rungs as the UI says them. The lowercase code form never renders.
 *
 * BOTH MAPS ARE DERIVED FROM `src/lib/grants.js`'s `RUNG` rather than spelled a
 * second time. They were typed out here first, which is how this desk came to
 * call the third rung "Catalog" while the company card called it
 * "Catalog & config" and coloured `count` gray where two other screens
 * coloured it slate. A boundary re-spelled per screen is a boundary that
 * disagrees with itself on the screen nobody checked.
 */
const GRANT_LABEL = Object.fromEntries(Object.entries(RUNG).map(([k, v]) => [k, v.label]));
const GRANT_RANK = Object.fromEntries(Object.entries(RUNG).map(([k, v]) => [k, v.rank]));

/**
 * Which grant row governs a record type on this desk.
 *
 * Training is deliberately absent: an enrolment is not a grant row — a learner
 * at a client company is enrolled by name, not by a permission — so a learning
 * row is never redacted and never marked read-only.
 */
const GRANT_TYPE_FOR_KIND = { ticket: 'tickets', task: 'projects', projectTask: 'projects' };

/** The three access states the desk draws, and the words for them. */
const ACCESS_META = {
  /* `ours` is not a rung — it is the absence of one — so it keeps its own hue.
   * The three that ARE rungs take their word and their colour from `RUNG`. */
  ours:  { value: 'ours',  label: 'Ours',            icon: Building2, hue: 'slate' },
  work:  { value: 'work',  label: RUNG.work.label,   icon: Check,     hue: RUNG.work.accent },
  read:  { value: 'read',  label: RUNG.read.label,   icon: Eye,       hue: RUNG.read.accent },
  count: { value: 'count', label: RUNG.count.label,  icon: Hash,      hue: RUNG.count.accent },
};

function companyOf(data, orgId) {
  return (data.organizations || []).find(o => o.id === orgId) || null;
}

/**
 * What this desk may do with one record, and who agreed to it.
 * The operator's own work always answers `work` and carries no grant, because
 * Northwind does not grant itself access to its own records.
 */
function accessFor(data, orgId, kind) {
  const org = companyOf(data, orgId);
  const self = !!orgId && orgId === data.settings?.selfOrgId;
  const type = GRANT_TYPE_FOR_KIND[kind] || null;
  if (self || !org) return { org, self: true, level: 'work', type, by: null, at: null };
  /* SINGLE-COMPANY MODE (src/lib/tenancy.js). The grant grid is part of the
   * multi-company layer and is switched off with it: an organisation here is a
   * CUSTOMER — a requester with a plan and an SLA — not a client company that
   * consents to how much of its desk we may work. So a customer's ticket is
   * simply ours to answer. `self` stays false: the row still names whose it is. */
  if (data.settings?.multiCompany !== true) return { org, self: false, level: 'work', type: null, by: null, at: null };
  if (!type) return { org, self: false, level: 'work', type: null, by: null, at: null };
  /* The rung comes from the shared selector, never from a second read of
   * `org.grants` — one question, one answer, on every screen that asks it. */
  const cell = grantCellOf(data, orgId, type);
  return { org, self: false, level: canSee(data, orgId, type), type, by: cell?.by || null, at: cell?.at || null };
}

/** The filter value an access state answers to. */
function accessBucket(access) {
  if (!access) return null;
  if (access.self) return 'ours';
  return access.level === 'none' ? null : access.level;
}

/** The sentence that says who agreed to this, and when. */
function grantStamp(data, access) {
  if (!access || access.self || !access.org) return null;
  const who = (data.contacts || []).find(c => c.id === access.by);
  const label = GRANT_LABEL[access.level] || GRANT_LABEL.none;
  if (!who) return `${access.org.name} shares tickets at ${label}.`;
  return `${access.org.name} shares tickets at ${label}. Granted by ${who.name}${access.at ? `, ${fmtDate(access.at)}` : ''}.`;
}

/* ==================================================================== *
 * Minutes — the one place a duration is spelled
 * ==================================================================== */

/** 95 → "1h 35m". A zero is "0h 00m" so a column of times stays a column. */
function fmtMins(mins) {
  const n = Math.max(0, Math.round(Number(mins) || 0));
  const h = Math.floor(n / 60);
  const m = n % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
}

/**
 * What a person types into the duration box: `45m`, `0:45`, `.75h`, `90`.
 * Returns whole minutes, or null when the string does not resolve — an inert
 * button on an unparseable duration beats a silent zero-minute entry.
 */
function parseDuration(text) {
  const raw = String(text || '').trim().toLowerCase();
  if (!raw) return null;
  const clock = raw.match(/^(\d+):([0-5]?\d)$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const hm = raw.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*m)?$/);
  if (hm && (hm[1] || hm[2])) return Math.round((Number(hm[1] || 0)) * 60 + Number(hm[2] || 0));
  const dotted = raw.match(/^(\.\d+|\d+(?:\.\d+)?)\s*h$/);
  if (dotted) return Math.round(Number(dotted[1]) * 60);
  const bare = raw.match(/^\d+$/);
  if (bare) return Number(bare[0]);
  return null;
}

/* ==================================================================== *
 * BILLABLE TIME
 *
 * `timeEntries` extends the work model, it does not fork it. `tasks` keep
 * `estimateHours` and `timeSpentHours` — project effort planned against a plan
 * — and an entry answers the question those two scalars cannot: WHO spent the
 * time, ON WHAT DAY, and WAS IT CHARGEABLE. An entry reaches its company
 * through `ticketId → ticket.orgId`, so the hours a client is shown and the
 * ticket they were booked against can never disagree.
 *
 * `billable` is stored on the entry and the person who did the work owns it.
 * COVERAGE — how much of the month's time falls inside the retainer — is
 * arithmetic over the period and is never stored, because stamping it on an
 * entry makes every other entry's stamp wrong the moment one is deleted.
 * ==================================================================== */

/** Every entry booked against one ticket, oldest first. */
export function entriesFor(data, ticketId) {
  return (data.timeEntries || [])
    .filter(e => e.ticketId === ticketId)
    .sort((a, b) => (parseDate(a.at)?.getTime() || 0) - (parseDate(b.at)?.getTime() || 0));
}

/**
 * The agreement in force for a CLIENT on one day, or null.
 *
 * There is no `direction` field: a contract whose company is a child is one
 * Northwind sold, and one whose company is Northwind's own is one it bought.
 * Without the first test, the operator's own row resolved to a vendor licence
 * — a contract that says nothing about anybody's support time.
 */
function contractInForce(data, orgId, at) {
  if (!orgId || orgId === data.settings?.selfOrgId) return null;
  const day = parseDate(at) || NOW;
  return (data.contracts || []).find((c) => {
    if (c.orgId !== orgId) return false;
    if (c.status && c.status !== 'active') return false;
    const from = parseDate(c.startDate);
    const to = parseDate(c.endDate);
    if (from && day.getTime() < from.getTime()) return false;
    if (to && day.getTime() > to.getTime()) return false;
    return true;
  }) || null;
}

/**
 * Whether a new entry starts chargeable, and the sentence that says why.
 *
 * Four rows decide it and only one of them is stored on the entry: the contract
 * supplies the default, the company supplies nothing on purpose, the ticket may
 * override, and the person who logs it always wins. This is the default — the
 * first row — printed so nobody has to guess where it came from.
 */
function billableDefault(data, ticket, at) {
  const self = ticket?.orgId === data.settings?.selfOrgId;
  const org = companyOf(data, ticket?.orgId);
  if (self) return { billable: false, why: 'our own work is not chargeable to anyone', contract: null };
  const contract = contractInForce(data, ticket?.orgId, at);
  if (!contract) {
    return {
      billable: false,
      why: org ? `no agreement with ${org.name} covered this day` : 'no agreement covered this day',
      contract: null,
    };
  }
  const included = Number(contract.includedHoursPerMonth) || 0;
  return {
    billable: true,
    contract,
    /* The contract, and NOT its monthly allowance. How many hours a company has
     * left this month is true of the company across every ticket it has, which
     * is the reading Phil objected to on a ticket card. It lives on the Time
     * desk, where the row is a company rather than a ticket. */
    why: contract.name,
  };
}

/**
 * Edit one time entry (W17.10.12.2): its duration, note and chargeable flag,
 * and the activity line that says who changed what — one new state, so the
 * entry and its line land together. A changed flag keeps the reason given; an
 * unchanged one keeps the reason it had. Pure, so test/engines.js runs it.
 */
export function applyTimeEdit(state, entryId, { minutes, note, billable, reason }, { at, byId, actId, who, changes }) {
  const entry = (state.timeEntries || []).find(e => e.id === entryId);
  if (!entry) return state;
  const ticket = (state.tickets || []).find(x => x.id === entry.ticketId) || null;
  const flipped = !!billable !== !!entry.billable;
  return {
    ...state,
    timeEntries: state.timeEntries.map(e => (e.id === entryId ? {
      ...e,
      minutes,
      note,
      billable: !!billable,
      billableReason: flipped ? (reason || null) : (e.billableReason || null),
      editedAt: at,
      editedById: byId,
    } : e)),
    activity: [...(state.activity || []), {
      id: actId, at, actorId: byId, verb: 'updated',
      targetType: 'ticket', targetId: entry.ticketId,
      targetLabel: joinDots([ticket?.key, ticket?.title]),
      detail: `${who} changed a time entry: ${(changes || []).join(' · ')}${reason ? ` · reason: ${reason}` : ''}`,
    }],
  };
}

/** A company's tickets and every entry booked against them — the Time desk's row. */
export function companyEntries(data, orgId) {
  const tickets = (data.tickets || []).filter(x => x.orgId === orgId);
  const ids = new Set(tickets.map(x => x.id));
  return { tickets, entries: (data.timeEntries || []).filter(e => ids.has(e.ticketId)) };
}

/** Totals over a set of entries: what was logged and what is chargeable. */
export function timeTotals(entries) {
  const logged = entries.reduce((n, e) => n + (Number(e.minutes) || 0), 0);
  const chargeable = entries.filter(e => e.billable).reduce((n, e) => n + (Number(e.minutes) || 0), 0);
  return { count: entries.length, logged, chargeable, free: logged - chargeable };
}

/** The month an entry falls in, as a sortable key. */
function monthKey(at) {
  const d = parseDate(at);
  return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : '';
}

/**
 * Coverage for one company this month — derived every time it is read.
 * `null` when no agreement includes any hours, because "unlimited" and "none"
 * are different claims and neither is an allowance.
 */
export function coverageFor(data, orgId, now) {
  const contract = contractInForce(data, orgId, now);
  const included = Number(contract?.includedHoursPerMonth) || 0;
  if (!contract || !included) return { contract, included: 0, used: 0, left: 0, unlimited: false };
  const key = monthKey(now);
  const tickets = new Set((data.tickets || []).filter(t => t.orgId === orgId).map(t => t.id));
  const used = (data.timeEntries || [])
    .filter(e => tickets.has(e.ticketId) && e.billable && monthKey(e.at) === key)
    .reduce((n, e) => n + (Number(e.minutes) || 0), 0);
  return { contract, included: included * 60, used, left: Math.max(0, included * 60 - used), unlimited: false };
}

/* ==================================================================== *
 * Time helpers — every timestamp in the app is 12-hour AM/PM.
 * ==================================================================== */

function parseDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function startOfDay(d) {
  const x = new Date(d.getTime());
  x.setHours(0, 0, 0, 0);
  return x;
}

function addHours(date, hours) {
  if (!date || !Number.isFinite(Number(hours))) return null;
  return new Date(date.getTime() + Number(hours) * 3600000);
}

/** "Today" · "In 3 days" · "2 days ago" · "Sep 5" */
function relativeDay(value, now) {
  const d = parseDate(value);
  if (!d) return null;
  const days = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days > 1 && days <= 21) return `In ${days} days`;
  if (days < -1 && days >= -21) return `${Math.abs(days)} days ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function fmtTime(value) {
  const d = parseDate(value);
  if (!d) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/**
 * A calendar date with no clock.
 *
 * `new Date('2024-09-02')` is parsed as UTC MIDNIGHT and then rendered in the
 * reader's zone, so west of Greenwich every date-only field in the store —
 * a grant's date, a contract's start, `org.since` — printed the day before.
 * A date with no time of day is a calendar date and is read as a local one.
 */
function calendarDate(value) {
  const raw = String(value || '');
  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
  return parseDate(value);
}

function fmtDate(value) {
  const d = calendarDate(value);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtStamp(value, now) {
  const d = parseDate(value);
  if (!d) return '';
  return `${relativeDay(d, now || NOW)} · ${fmtTime(d)}`;
}

function fmtDur(ms) {
  const total = Math.abs(Math.round(Number(ms) / 60000));
  if (!Number.isFinite(total)) return '—';
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function joinDots(parts) {
  return parts.filter(Boolean).join(' · ');
}

/* ==================================================================== *
 * A PERSON'S NAME IS A LINK (Phil, 2026-11-28; playbook §9)
 *
 * There is a person record now, so wherever this desk prints someone whose id
 * it holds — a requester, an assignee, a customer contact, whoever logged the
 * time — the name is `PersonLink` and opens that person's card over the page.
 * These three helpers are how a line that used to be one joined string carries
 * a link in the middle of it.
 * ==================================================================== */

/** A person as one part of a dotted line, or null when the id names nobody. */
function personPart(data, id, lead) {
  return findPerson(data, id) ? { personId: id, lead: lead || null } : null;
}

/**
 * A person named ON A CLICKABLE ROW. `PersonLink` keeps its click from the row;
 * this keeps its key from the row too — ListRow opens on Enter and Space from
 * anywhere inside it, and would otherwise take the press meant for the link.
 */
function RowPerson({ id, name, className }) {
  return (
    <span onKeyDown={(e) => e.stopPropagation()}>
      <PersonLink id={id} name={name} className={className} />
      {/* A leaver's name says so wherever it is printed (W17.2). */}
      <PersonStatusMark id={id} className="ml-1" />
    </span>
  );
}

/** `joinDots` for a line whose parts may be nodes: strings, or `personPart`s. */
function DotLine({ parts }) {
  const shown = (parts || []).filter(Boolean);
  return shown.map((part, i) => (
    <React.Fragment key={i}>
      {i > 0 && ' · '}
      {part && part.personId
        ? <>{part.lead ? `${part.lead} ` : ''}<RowPerson id={part.personId} /></>
        : part}
    </React.Fragment>
  ));
}

/* ==================================================================== *
 * SLA — computed from state.slaPolicies and the account's plan.
 * ==================================================================== */

function clockState({ startAt, dueAt, metAt, now, paused, stopped }) {
  if (!dueAt) return { state: 'ok', dueAt: null, metAt: metAt || null, deltaMs: 0, unmeasured: true };
  if (metAt) {
    const delta = dueAt.getTime() - metAt.getTime();
    return { state: delta >= 0 ? 'ok' : 'breached', dueAt, metAt, deltaMs: delta, met: true };
  }
  if (stopped) return { state: 'ok', dueAt, metAt: null, deltaMs: 0, unmeasured: true };
  if (paused) return { state: 'paused', dueAt, metAt: null, deltaMs: dueAt.getTime() - now.getTime() };
  const delta = dueAt.getTime() - now.getTime();
  if (delta <= 0) return { state: 'breached', dueAt, metAt: null, deltaMs: delta };
  const span = startAt ? dueAt.getTime() - startAt.getTime() : 0;
  const used = span > 0 ? (now.getTime() - startAt.getTime()) / span : 0;
  return { state: used >= 0.75 ? 'at_risk' : 'ok', dueAt, metAt: null, deltaMs: delta };
}

/**
 * Resolve the SLA position of a ticket.
 * Order of resolution is explicit rather than implied: the policy stamped on
 * the record wins, then the customer's plan, then the internal policy. The
 * panel says which one it used, because "why is this ticket on a one-hour
 * clock?" is a question every support lead asks in week one.
 *
 * The ORDER itself now lives in '@/lib/sla.js', because intake has to stamp the
 * same policy this function would have resolved — every portal submission wrote
 * `slaPolicyId: null` while the desk re-derived a clock on every render. Two
 * callers, one order.
 */
function slaFor(ticket, slaPolicies, organizations, now) {
  if (!ticket) return null;
  const { policy, basis, org } = resolveSlaPolicy(ticket, slaPolicies, organizations) || {};
  if (!policy) return null;

  const target = policy.targets?.[ticket.priority]
    || { first: policy.firstResponseHours, resolve: policy.resolutionHours };
  const created = parseDate(ticket.createdAt);
  if (!created) return null;

  const group = statusMeta(ticket.status).group;
  const stopped = DONE_GROUPS.includes(group);
  const paused = !stopped && PAUSED_STATUSES.includes(ticket.status);
  /* The moment the clock stopped comes off `resolvedAt` and nowhere else. It
   * used to be substituted from `updatedAt`, so one internal note added to a
   * ticket that closed comfortably inside its target moved the stamp to today
   * and flipped the historical verdict from met to breached — the record
   * rewriting its own past because somebody commented on it. A stopped ticket
   * with no stamp is left unmeasured rather than measured against a guess. */
  const closedAt = stopped ? parseDate(ticket.resolvedAt) : null;

  const first = clockState({
    startAt: created,
    dueAt: addHours(created, target.first),
    metAt: parseDate(ticket.firstResponseAt),
    now, paused, stopped,
  });
  const resolution = clockState({
    startAt: created,
    dueAt: addHours(created, target.resolve),
    metAt: stopped ? closedAt : null,
    now, paused, stopped,
  });

  const breached = !stopped && !paused && (first.state === 'breached' || resolution.state === 'breached');
  const atRisk = !breached && !stopped && !paused && (first.state === 'at_risk' || resolution.state === 'at_risk');

  return { policy, basis, org, target, first, resolution, paused, stopped, breached, atRisk };
}

/** The one word that describes where a ticket stands against its clock. */
function slaOverall(sla) {
  if (!sla) return 'ok';
  if (sla.breached) return 'breached';
  if (sla.paused) return 'paused';
  if (sla.atRisk) return 'at_risk';
  return 'ok';
}

/**
 * The bucket the desk filters on, and the reason it is not `slaOverall`.
 *
 * `slaOverall` reports a STOPPED ticket as `ok`, because its clock is not
 * running — it is neither breaching nor safe. A triage bench has to tell those
 * apart, so the stopped ones get their own value instead of being counted as
 * within target. Over the seed: 6 breached, 1 at risk, 3 paused, 5 stopped, 8 ok.
 */
function slaBucket(sla) {
  if (!sla) return null;
  if (sla.stopped) return 'stopped';
  return slaOverall(sla);
}

/* Four of the five labels are the DS's own, so the filter option and the chip on
 * the record read identically. Only `stopped` is local, because SLA_STATE has no
 * word for a clock that finished. */
const SLA_BUCKETS = [
  { value: 'breached', label: SLA_STATE.breached.label },
  { value: 'at_risk',  label: SLA_STATE.at_risk.label },
  { value: 'paused',   label: SLA_STATE.paused.label },
  { value: 'ok',       label: SLA_STATE.ok.label },
  { value: 'stopped',  label: 'Clock stopped' },
];

/**
 * WHERE THE POLICY CAME FROM, and nothing else.
 *
 * This used to name the company and its plan — "stamped on the ticket ·
 * Halcyon Clinical is on Enterprise" — which is the third printing of a company
 * already in the modal subtitle and a plan already on the requester line. What
 * the reader cannot get anywhere else is which of the three routes chose the
 * policy, so that is all this says now.
 */
function slaBasisNote(sla) {
  if (!sla) return '';
  /* 'record' says NOTHING, because it is now every ticket. W13.5 made intake
   * derive a policy and stamp it, so all 23 seeded tickets carry `slaPolicyId`
   * and the basis is 'record' on every one — a line printed on every card that
   * cannot vary is not a fact, it is furniture. The two fallbacks still speak:
   * they mean the stamp was missing and something else had to choose. */
  if (sla.basis === 'plan') return 'set by the plan';
  if (sla.basis === 'internal') return 'internal staff policy';
  return '';
}

/* ==================================================================== *
 * Status
 *
 * Projects define their OWN status columns (Backlog › Discovery › Build ›
 * Validation › Signed off), so a workspace that only knew the global STATUS map
 * would print raw ids like "signed_off" at the reader. Resolution order:
 * the owning project's board first, the global map second.
 * ==================================================================== */

function statusInfoFor(status, project) {
  const custom = (project?.statuses || []).find(s => s.id === status);
  if (custom && !STATUS[status]) {
    const raw = custom.group;
    const group = raw === 'not_started' ? 'open'
      : ['open', 'active', 'done', 'closed'].includes(raw) ? raw
      : 'active';
    return { key: status, label: custom.label || String(status), hue: custom.hue || 'gray', group, custom: true };
  }
  const meta = statusMeta(status);
  return { key: status, label: meta.label, hue: meta.hue, group: meta.group, custom: !STATUS[status] };
}

/** A registered status or a project's own, as a dot and the word — no pill (D9). */
function StatusBadge({ info }) {
  if (!info) return null;
  if (!info.custom) return <StatusPill status={info.key} plain />;
  return <DotLabel accent={info.hue}>{info.label}</DotLabel>;
}

/* ==================================================================== *
 * People resolution — the internal directory AND the customer contact book.
 * ==================================================================== */

function findPerson(data, id) {
  if (!id) return null;
  const employee = (data.directory || []).find(p => p.id === id);
  if (employee) return { ...employee, external: false };
  const contact = (data.contacts || []).find(c => c.id === id);
  if (contact) return { ...contact, external: true };
  return null;
}

function personName(data, id) {
  return findPerson(data, id)?.name || null;
}

/**
 * Who a picker may offer.
 *
 * `agents` is the support roster and it is not the whole directory: Priya Raman
 * carries TKT-4804 and logs time against it without being on it, so a picker
 * built from the roster alone reported the ticket UNASSIGNED next to her own
 * avatar. Anybody already named on the record is included, so a picker can
 * never fail to show the person it is currently displaying.
 */
function pickablePeople(data, extraIds = [], keepIds = extraIds) {
  const out = [...(data.agents || [])];
  const seen = new Set(out.map(p => p.id));
  for (const id of extraIds) {
    if (!id || seen.has(id)) continue;
    const person = findPerson(data, id);
    if (!person) continue;
    seen.add(id);
    out.push(person);
  }
  /* NOBODY WHO HAS LEFT IS OFFERED NEW WORK (W17.2) — except the person this
   * record already stores (`keepIds`), so opening a card never silently changes
   * what it says. A picker that only adds new work passes its value alone. */
  return offerable(out, keepIds);
}

/** The requester profile, in whichever of the two shapes applies. */
function resolveRequester(data, ticket) {
  if (!ticket) return null;
  if (ticket.isExternal) {
    const contact = (data.contacts || []).find(c => c.id === ticket.contactId) || null;
    const org = (data.organizations || []).find(o => o.id === (ticket.orgId || contact?.orgId)) || null;
    const csm = org?.csm ? findPerson(data, org.csm) : null;
    return {
      external: true,
      id: contact?.id || null,
      name: contact?.name || 'Unknown contact',
      title: contact?.title || null,
      email: contact?.email || null,
      phone: contact?.phone || null,
      timezone: contact?.timezone || null,
      vip: !!contact?.vip,
      org, csm,
    };
  }
  const person = (data.directory || []).find(p => p.id === ticket.requesterId) || null;
  const manager = person?.managerId ? (data.directory || []).find(p => p.id === person.managerId) : null;
  const location = person?.locationId
    ? ((data.locations || []).find(l => l.id === person.locationId)?.name || LOCATION_NAMES[person.locationId] || null)
    : null;
  return {
    external: false,
    id: person?.id || null,
    name: person?.name || 'Unknown requester',
    title: person?.title || null,
    email: person?.email || null,
    department: person?.department || null,
    manager, location,
    vip: false,
  };
}

/* ==================================================================== *
 * Normalising the four record types into one row model
 * ==================================================================== */

/**
 * What a ticket RAISES, read off the intake it came through.
 *
 * Falls back to the service-item link for a ticket with no subform (a record
 * raised before intakes existed, or created by an automation), and to Incident
 * as the last resort — a fault report is the safer thing to be wrong about,
 * because it routes to a queue rather than to a fulfilment path.
 */
function raisesOf(data, ticket) {
  const sf = (data.subforms || []).find(f => f.id === ticket.subformId);
  if (sf?.raises) return sf.raises;
  return ticket.serviceItemId ? 'service_request' : 'incident';
}

function ticketItem(ticket, data, now) {
  const sla = slaFor(ticket, data.slaPolicies, data.organizations, now);
  const requester = resolveRequester(data, ticket);
  const queue = (data.queues || []).find(q => q.id === ticket.queueId) || null;
  const group = statusMeta(ticket.status).group;
  return {
    kind: 'ticket',
    id: ticket.id,
    title: ticket.title,
    keyLabel: ticket.key || ticket.id,
    /* WHOSE WORK THIS IS. Every record carries exactly one company, the
     * operator's own included, so the desk can name it on every row instead of
     * leaving `us` implied — and a list where `us` is implied is a list where
     * the reader stops checking. */
    orgId: ticket.orgId || null,
    /* The SUBFORM says what it raises. Inferring it from `serviceItemId` meant
     * the same intake was an Incident through Get Help and a Service Request
     * through the catalog — sf-request-access is reachable from 20 catalog
     * items AND from svc-app-access, so one form had two identities. */
    typeLabel: raisesOf(data, ticket) === 'service_request' ? 'Service Request' : 'Incident',
    queueName: queue?.name || null,
    /* The company is on the row already — the monogram leads the title and the
     * name follows the type chip — so naming it a third time here was noise. */
    subtitle: [
      personPart(data, requester?.id) || requester?.name,
      requester?.external ? requester.org?.plan : requester?.department,
      requester?.vip ? 'VIP' : null,
    ],
    status: ticket.status,
    statusInfo: statusInfoFor(ticket.status, null),
    priority: ticket.priority,
    queueId: ticket.queueId,
    assigneeId: ticket.assigneeId || null,
    ownerId: ticket.requesterId || ticket.contactId || null,
    due: sla?.resolution?.dueAt || null,
    overdue: !!sla?.breached,
    atRisk: !!sla?.atRisk,
    done: DONE_GROUPS.includes(group),
    /* The desk's SLA filter reads this. Only tickets carry it, so filtering to
     * "Breached" narrows to the breaching TICKETS rather than mixing in tasks
     * that have no clock at all. */
    slaState: slaBucket(sla),
    labels: ticket.labels || [],
    searchText: [ticket.key, ticket.title, ticket.description, requester?.name, requester?.org?.name, queue?.name, (ticket.labels || []).join(' ')].join(' ').toLowerCase(),
    record: ticket,
    sla,
  };
}

function taskItem(task, data, now) {
  const projectId = task.projectId || task.project || null;
  const project = projectId ? (data.projects || []).find(p => p.id === projectId) : null;
  const kind = projectId ? 'projectTask' : 'task';
  const due = task.dueAt || task.dueDate || task.due || null;
  const status = task.status || 'todo';
  const info = statusInfoFor(status, project);
  const done = DONE_GROUPS.includes(info.group);
  const dueDate = parseDate(due);
  const assigneeId = task.assigneeId || task.assignee || null;
  const parent = task.parentId ? (data.tasks || []).find(x => x.id === task.parentId) : null;
  return {
    kind,
    id: task.id,
    title: task.title || task.name || 'Untitled task',
    orgId: task.orgId || null,
    keyLabel: task.key || (kind === 'projectTask' ? 'Project task' : 'Task'),
    typeLabel: kind === 'projectTask' ? 'Project Task' : 'Personal Task',
    queueName: project ? (project.name || project.title) : null,
    subtitle: [
      project ? null : 'Personal',
      parent ? `subtask of ${parent.title || parent.name}` : null,
      personPart(data, assigneeId),
      task.milestone ? 'Milestone' : null,
    ],
    status,
    statusInfo: info,
    priority: task.priority || 'medium',
    queueId: null,
    assigneeId,
    ownerId: task.createdById || task.creatorId || task.requesterId || null,
    due: dueDate,
    overdue: !done && !!dueDate && dueDate.getTime() < now.getTime(),
    atRisk: false,
    done,
    labels: task.labels || task.tags || [],
    searchText: [task.title, task.name, task.description, project?.name, (task.labels || []).join(' ')].join(' ').toLowerCase(),
    record: task,
    project,
  };
}

function approvalItem(request, data, now) {
  const stages = request.stages || [];
  const stage = stages[request.currentStage] || null;
  const dueAt = parseDate(stage?.dueAt);
  const live = request.state === 'awaiting';
  // A request with no stages is a configuration fault, not a reason to crash
  // the workspace — surface it as "0 of 0" and let the Approvals inbox explain.
  const p = stages.length ? progress(request, data.directory || []) : { stageNumber: 0, totalStages: 0, approvals: 0, need: 0 };
  return {
    kind: 'approval',
    id: request.id,
    title: request.subject || request.policyName || 'Approval request',
    orgId: request.orgId || null,
    keyLabel: request.policyName || 'Approval',
    typeLabel: 'Approval',
    queueName: stage?.name || null,
    subtitle: [
      `Stage ${p.stageNumber} of ${p.totalStages}`,
      `${p.approvals} of ${p.need} approved`,
      personPart(data, request.requesterId, 'raised by'),
    ],
    status: request.state,
    statusInfo: statusInfoFor(request.state, null),
    priority: 'medium',
    queueId: null,
    assigneeId: null,
    approverIds: stage?.approverIds || [],
    ownerId: request.requesterId || null,
    due: dueAt,
    overdue: live && !!dueAt && dueAt.getTime() < now.getTime(),
    atRisk: false,
    done: !live,
    labels: [],
    searchText: [request.subject, request.policyName, stage?.name].join(' ').toLowerCase(),
    record: request,
  };
}

function learningItem(enrollment, data, now, reads) {
  const courseId = enrollment.courseId || enrollment.course || null;
  const course = courseId ? (data.courses || []).find(c => c.id === courseId) : null;
  const curriculum = enrollment.curriculumId
    ? (data.curricula || []).find(c => c.id === enrollment.curriculumId)
    : null;
  const due = enrollment.dueAt || enrollment.dueDate || enrollment.due || null;
  const dueDate = parseDate(due);
  const status = enrollment.status || 'enrolled';
  const done = ['passed', 'certified', 'completed'].includes(status);
  const learnerId = enrollment.userId || enrollment.learnerId || enrollment.assigneeId || null;

  // Progress is derived from the lessons actually completed rather than stored
  // twice — the enrollment already knows which knowledge atoms the learner has
  // finished, and a second `progress` number would only drift from it. It
  // CREDITS EVERY SURFACE the atom was read on, through the same derivation the
  // Learning module runs: reading the guide in the help centre is the reading
  // the course asks for. Counting `completedLessonIds` alone put enr-cole-launch
  // at 0% on this row and 75% in Learning, for one record nobody had touched.
  const credit = creditOf(enrollment, course, reads);
  const totalLessons = credit.total;
  const doneLessons = credit.credited.size;
  const pct = Number.isFinite(Number(enrollment.progress))
    ? Number(enrollment.progress)
    : (totalLessons > 0 ? (doneLessons / totalLessons) * 100 : null);

  return {
    kind: 'learning',
    id: enrollment.id,
    title: course?.title || course?.name || enrollment.title || 'Assigned course',
    orgId: enrollment.orgId || null,
    keyLabel: curriculum ? (curriculum.title || curriculum.name || 'Curriculum') : 'Course',
    typeLabel: 'Training',
    queueName: curriculum ? (curriculum.title || curriculum.name) : null,
    subtitle: [
      totalLessons > 0 ? `${doneLessons} of ${totalLessons} lessons` : null,
      pct != null && Number.isFinite(pct) ? `${Math.round(pct)}%` : null,
      personPart(data, learnerId),
    ],
    status,
    statusInfo: statusInfoFor(status, null),
    priority: 'medium',
    queueId: null,
    assigneeId: learnerId,
    ownerId: learnerId,
    due: dueDate,
    overdue: !done && !!dueDate && dueDate.getTime() < now.getTime(),
    atRisk: false,
    done,
    labels: [],
    searchText: [course?.title, course?.name, curriculum?.title].join(' ').toLowerCase(),
    record: enrollment,
    courseId,
  };
}

/* ==================================================================== *
 * Filtering — every filter is a predicate and they compose with AND.
 * Search does not replace the others; it narrows whatever they left.
 * ==================================================================== */

/** canDecide() assumes a well-formed request; a half-built one must not crash a list. */
function isDecidable(request, userId, directory = null) {
  if (!request || !Array.isArray(request.stages) || !request.stages.length) return false;
  /* The live directory, or someone suspended after a request started still
   * counts as its approver here (W17.3). */
  return canDecide(request, userId, directory);
}

/** Tickets and tasks are "work in flight"; approvals and courses are not. */
function isWorkKind(item) {
  return item.kind === 'ticket' || item.kind === 'task' || item.kind === 'projectTask';
}

/**
 * Assignment is MULTI-SELECT, and that is the whole reason it changed.
 * "Unassigned OR assigned to me" is the question a service desk actually asks
 * first thing in the morning, and a single-select control cannot express it.
 * An empty selection means everything.
 */
function matchesAssignment(item, values, meId, directory = null) {
  if (!values || values.length === 0) return true;
  return values.some(v => {
    if (v === 'created') return item.ownerId === meId;
    /* AN APPROVAL HAS NO ASSIGNEE — it has a stage, and people on it. "Mine"
     * is therefore "mine to decide right now", which is exactly the Approvals
     * menu's "Awaiting me": the desk and the inbox used to count this two ways
     * (anyone named on the stage, decided or not, versus canDecide) and showed
     * different numbers for one person's one queue. The other three follow
     * from the same reading — nobody resolved, or somebody who is not me. */
    if (item.kind === 'approval') {
      const live = item.status === 'awaiting';
      const mine = isDecidable(item.record, meId, directory);
      if (v === 'mine') return mine;
      if (v === 'unassigned') return live && (item.approverIds || []).length === 0;
      if (v === 'others') return live && !mine && (item.approverIds || []).length > 0;
      return false;
    }
    if (v === 'mine') return item.assigneeId === meId;
    if (v === 'unassigned') return !item.assigneeId;
    if (v === 'others') return !!item.assigneeId && item.assigneeId !== meId;
    return false;
  });
}


function dueBucket(item, now) {
  if (item.overdue) return 'overdue';
  if (!item.due) return 'nodate';
  const days = Math.round((startOfDay(item.due).getTime() - startOfDay(now).getTime()) / 86400000);
  if (days <= 0) return 'today';
  if (days <= 7) return 'week';
  return 'later';
}

const BUCKET_LABEL = {
  overdue: 'Overdue',
  today: 'Due today',
  week: 'This week',
  later: 'Later',
  nodate: 'No date',
};
const BUCKET_ORDER = ['overdue', 'today', 'week', 'later', 'nodate'];

/**
 * How the list is sectioned. DUE DATE IS THE DEFAULT.
 *
 * It used to be neither a choice nor a default: grouping was derived from the
 * lens alone, so "Everything" sectioned by record type and every other lens
 * sectioned by due date. That made the one view meant to answer "what do I do
 * next?" the only view that answered "what kind of thing is it?" instead — a
 * ticket due today sat below a lesson due next month because they were filed
 * under different headings.
 *
 * Grouping is now its own state, so both readings survive and neither is
 * implied by which lens you happen to be on.
 */
/* The control is a `ViewPick` in the filter row ("Group · Due date"). It used
 * to be one button that CYCLED through its three values — the only choice in
 * the header that was neither a segmented control nor a menu, and one where
 * the third value cost two presses and the others were invisible until met. */
const GROUP_MODES = [
  { value: 'due',     label: 'Due date', icon: Clock },
  { value: 'kind',    label: 'Type',     icon: Layers },
  /* A cross-company desk needs to be readable one company at a time without
   * becoming a mode: grouping does it, and the rows never leave the list.
   * `multiCompany` — it is not offered on a desk that shows one company. */
  { value: 'company', label: 'Company',  icon: Building2, multiCompany: true },
];

function sortItems(a, b) {
  if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
  if (a.done !== b.done) return a.done ? 1 : -1;
  const ad = a.due ? a.due.getTime() : Number.MAX_SAFE_INTEGER;
  const bd = b.due ? b.due.getTime() : Number.MAX_SAFE_INTEGER;
  if (ad !== bd) return ad - bd;
  return priorityMeta(b.priority).rank - priorityMeta(a.priority).rank;
}

/* ==================================================================== *
 * The view
 * ==================================================================== */

/* ==================================================================== *
 * THE READINESS STRIP — five derived counts, one basis, each a switch
 * ==================================================================== */

/** The work-item basis: what is late, about to be, silent, urgent, stalled or untouchable. */
const FOCUS_TESTS = {
  breached:   (i) => i.kind === 'ticket' && i.slaState === 'breached',
  at_risk:    (i) => i.kind === 'ticket' && i.slaState === 'at_risk',
  unanswered: (i) => i.kind === 'ticket' && !i.record?.firstResponseAt && !i.done,
  urgent:     (i) => i.kind === 'ticket' && i.priority === 'urgent' && !i.done,
  waiting:    (i) => i.kind === 'ticket' && i.status === 'pending',
  readonly:   (i) => i.kind === 'ticket' && i.accessLevel === 'read',
};

/* The fifth tile on a single-company desk. "Read-only" is a rung of the grant
 * grid; with that layer off no ticket can be read-only, and a tile that cannot
 * vary is furniture. The clock that is about to breach is the count this strip
 * was missing and the one a person reading their own queue acts on next. */
const AT_RISK_TILE = { id: 'at_risk', label: SLA_STATE.at_risk.label, accent: 'orange', icon: Timer };

/**
 * `rows` IS THE LIST THE READER IS LOOKING AT — every filter applied, the tile
 * itself excepted. So a tile's number is the number of rows pressing it shows.
 *
 * It was the whole desk, counted before the default "Assigned to me" filter the
 * list applies: "Breached 6" opened 2 rows and "Read-only 2" opened none
 * (audit 2026-11-27, §4.4 — confirmed in Chrome). A count that the list behind
 * it contradicts teaches the reader to stop reading the strip.
 */
function ticketStripTiles(rows, now, multiCompany) {
  const tickets = rows.filter(i => i.kind === 'ticket');
  const n = (id) => tickets.filter(i => FOCUS_TESTS[id](i, now)).length;
  return [
    { id: 'breached',   label: 'Breached',              value: n('breached'),   accent: 'red',     icon: AlertTriangle },
    { id: 'unanswered', label: 'Never answered',        value: n('unanswered'), accent: 'rose',    icon: MessageSquare },
    { id: 'urgent',     label: 'Urgent',                value: n('urgent'),     accent: 'amber',   icon: AlertCircle },
    { id: 'waiting',    label: 'Waiting on the customer', value: n('waiting'),  accent: 'slate',   icon: Pause },
    multiCompany
      ? { id: 'readonly', label: 'Read-only',           value: n('readonly'),   accent: 'gray',    icon: Lock }
      : { ...AT_RISK_TILE, value: n('at_risk') },
  ];
}

/** The pills the Time menu carries. Every other filter belongs to the work menus. */
const TIME_FILTERS = ['person', 'chargeable', 'period'];

/** The entry basis: what an hour is missing before anybody could bill it. */
const ENTRY_FOCUS_TESTS = {
  no_note:        (e) => !String(e.note || '').trim(),
  no_contract:    (e) => !e.contractId,
  not_chargeable: (e) => !e.billable,
  our_own:        (e, ticket, ctx) => ticket?.orgId === ctx?.selfId,
  on_breach:      (e, ticket, ctx) => !!ctx?.breached?.has(ticket?.id),
};

/** `entries` is the entry list on screen, every filter applied but the tile — see `ticketStripTiles`. */
function timeStripTiles(data, desk, entries, now) {
  const ctx = {
    selfId: data.settings?.selfOrgId || null,
    breached: new Set(desk.filter(i => i.slaState === 'breached').map(i => i.id)),
  };
  const n = (id) => entries.filter(r => ENTRY_FOCUS_TESTS[id](r.entry, r.ticket, ctx)).length;
  return [
    { id: 'on_breach',      label: 'On a breaching ticket',  value: n('on_breach'),      accent: 'red',     icon: AlertTriangle },
    { id: 'no_contract',    label: 'No agreement to bill',   value: n('no_contract'),    accent: 'amber',   icon: FileSignature },
    { id: 'not_chargeable', label: 'Not chargeable',         value: n('not_chargeable'), accent: 'slate',   icon: Ban },
    { id: 'our_own',        label: 'Our own work',           value: n('our_own'),        accent: 'gray',    icon: Building2 },
    { id: 'no_note',        label: 'Missing a note',         value: n('no_note'),        accent: 'emerald', icon: MessageSquare },
  ];
}

/** '2026-08' → 'August 2026'. */
function monthLabel(key) {
  const [y, m] = String(key || '').split('-');
  if (!y || !m) return 'Undated';
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/* ==================================================================== *
 * Company chrome — the monogram, the chip, the scope control
 * ==================================================================== */

/**
 * A company's identity is a FIELD, not a hash. `abbr` and `hue` are stored on
 * the row, hand-assigned and unique across siblings, because the shared avatar
 * gradient collides two of these five companies on one colour and gets three
 * monograms wrong. A company with no hue renders in gray with its monogram —
 * an absent colour beats a colliding one.
 */
/* Monogram and CompanyCell now come from `@/ds` — they were written here and
 * in src/views/Projects.jsx byte for byte, which is two spellings of the one
 * company column. */

/** What this desk may do with the row, said as a word rather than a colour. */
function AccessChip({ access }) {
  if (!access || access.self) return null;
  const meta = ACCESS_META[access.level];
  if (!meta || access.level === 'work') return null;
  return <Chip accent={meta.hue} icon={access.level === 'read' ? Lock : EyeOff}>{`${meta.label} only`}</Chip>;
}

/**
 * The scope control. BAND 1 LEFT, because band 1 centre is the view control and
 * a scope that moves into the centre stops being an address.
 *
 * It reads and writes the SAME `company` filter the band-2 pill does, so the
 * two can never disagree about what is on screen — one state, two affordances.
 * Its panel is `fixed` rather than `absolute`: the header's title block carries
 * `truncate`, which is `overflow: hidden`, and an absolute panel inside it is
 * sliced off at the first line of text.
 */
function ScopeChip({ companies, selfId, value = [], counts, onChange }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const anchor = useRef(null);
  const [pos, setPos] = useState(null);

  const place = useCallback(() => {
    const el = anchor.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const W = 320;
    setPos({
      left: Math.round(Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - W - 8))),
      top: Math.round(r.bottom + 8),
    });
  }, []);

  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return undefined;
    const on = () => place();
    window.addEventListener('resize', on);
    window.addEventListener('scroll', on, true);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('scroll', on, true); };
  }, [open, place]);

  const chosen = companies.filter(o => value.includes(o.id));
  const one = chosen.length === 1 ? chosen[0] : null;
  const label = chosen.length === 0
    ? 'All companies'
    : (one ? one.name : `${chosen.length} companies`);

  const pick = (ids) => { onChange(ids); setOpen(false); };

  return (
    /* `flex-shrink-0`: the header's title block carries `truncate`, so at 1024
     * the module name is the half that gives way — never the scope control,
     * which is the one thing on this desk that says which boundary you are in. */
    <span className="relative inline-flex flex-shrink-0" ref={ref}>
      <span
        ref={anchor}
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(o => !o); } }}
        className={cx('inline-flex items-center gap-1.5 rounded-lg border px-1.5 py-0.5 cursor-pointer max-w-[15rem]', t.press)}
      >
        {one ? <Monogram org={one} size={18} /> : <Building2 size={ICON.base} className={t.textMuted} />}
        <span className={cx('text-[15px] font-semibold leading-tight truncate', t.text)}>{label}</span>
        <ChevronDown size={ICON.sm} className={cx('flex-shrink-0', t.textMuted, open && 'rotate-180')} />
      </span>

      {open && pos && (
        <div
          style={{ left: pos.left, top: pos.top }}
          className={cx('fixed w-80 rounded-xl border shadow-2xl overflow-hidden z-50', t.modal, t.borderLight)}
        >
          <div className={cx('px-3 py-2 border-b', t.borderLight)}>
            <span className={cx('text-xs font-medium', t.textMuted)}>Scope</span>
          </div>
          <div className="max-h-80 overflow-auto py-0.5">
            <button
              onClick={() => pick([])}
              className={cx('w-full flex items-center gap-2.5 px-3 py-2 text-left', t.bgHover)}
            >
              <Building2 size={ICON.md} className={t.textMuted} />
              <span className={cx('text-xs flex-1', t.text)}>All companies</span>
              <span className={cx('text-[10px] tabular-nums', t.textMuted)}>{companies.length}</span>
              {value.length === 0 && <Check size={ICON.sm} className={t.text} />}
            </button>
            {companies.map((org) => {
              const on = value.length === 1 && value[0] === org.id;
              const rungs = org.id === selfId
                ? 'Your own desk. Not a client.'
                : GRANT_TYPES_ORDER
                  .map(k => `${TYPE_LABEL[k]} ${GRANT_LABEL[org.grants?.[k]?.level || 'none']}`)
                  .join(' · ');
              return (
                <button
                  key={org.id}
                  onClick={() => pick([org.id])}
                  className={cx('w-full flex items-start gap-2.5 px-3 py-2 text-left', t.bgHover)}
                >
                  <Monogram org={org} size={20} />
                  <span className="flex-1 min-w-0">
                    <span className={cx('text-xs block truncate', t.text)}>{org.name}</span>
                    <span className={cx('text-[10px] block truncate', t.textMuted)}>
                      {joinDots([
                        org.id === selfId ? 'us' : org.plan,
                        org.seats ? `${org.seats.toLocaleString('en-US')} seats` : null,
                        `${counts[org.id] || 0} on this desk`,
                      ])}
                    </span>
                    <span className={cx('text-[10px] block truncate', t.textMuted)}>{rungs}</span>
                  </span>
                  {on && <Check size={ICON.sm} className={t.text} />}
                </button>
              );
            })}
          </div>
          <div className={cx('px-3 py-2 border-t text-[11px]', t.borderLight, t.textMuted)}>
            Northwind Systems is one of the five. Picking one shows only that company's work.
          </div>
        </div>
      )}
    </span>
  );
}

/** The four grant rows, in the order every screen draws them. */
const GRANT_TYPES_ORDER = ['tickets', 'projects', 'estate', 'catalog'];
/**
 * The readiness strip — EXACTLY five derived completeness counts over one
 * stated basis, each one a filter switch. Magnitudes and ratios live in
 * footers, never here.
 */
function ReadinessStrip({ tiles, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tiles.map(tile => (
        <Stat
          key={tile.id}
          label={tile.label}
          value={tile.value}
          accent={tile.accent}
          icon={tile.icon}
          active={value === tile.id}
          onClick={() => onChange(value === tile.id ? null : tile.id)}
        />
      ))}
    </div>
  );
}

/* ==================================================================== *
 * THE TIME DESK — the same list, switched to its Time lens
 *
 * Not a reports module. 178 hours were already tracked in this product and
 * reported nowhere; this is the reader, and it is one row per company with the
 * operator's own row among them and a real em-dash where the model forbids a
 * number. A blank is how a reader comes to believe there is nothing there.
 * ==================================================================== */

/** One logged stretch of work. The same row on the desk and inside the card. */
function TimeEntryRow({ entry, data, onOpen, action }) {
  const { t } = useTheme();
  const person = findPerson(data, entry.personId);
  return (
    <ListRow
      accent={entry.billable ? 'emerald' : 'slate'}
      icon={entry.billable ? Coins : Ban}
      title={entry.note || 'No note was written'}
      subtitle={<><RowPerson id={entry.personId} name={person?.name || 'Unknown'} />{` · ${joinDots([fmtDate(entry.at), fmtTime(entry.at)])}`}</>}
      alert={!String(entry.note || '').trim()}
      onClick={onOpen}
      meta={
        <>
          <span className={cx('text-sm font-semibold tabular-nums', t.text)}>{fmtMins(entry.minutes)}</span>
          <Chip accent={entry.billable ? 'emerald' : 'slate'} icon={entry.billable ? Coins : Ban}>
            {entry.billable ? 'Chargeable' : 'Not chargeable'}
          </Chip>
          {/* IN `meta`, NOT `actions`. ListRow's actions slot is invisible until
              the row is hovered, and changing whether an hour is chargeable is a
              money decision — a control nobody can see is one nobody finds on a
              touch screen or with a keyboard (audit 2026-11-27). */}
          {action}
        </>
      }
    />
  );
}

/** One company's line in the roll-up, including the operator's own. */
function TimeCompanyRow({ row, t }) {
  /* A number where there is one, an em-dash where the model forbids one, never
   * a blank. The dash belongs to a company that CANNOT log time and has none
   * logged; a company that cannot log any more still shows what it already did,
   * because hiding real hours behind a dash is how a firm donates labour
   * without noticing. */
  const dashed = !row.canLog && row.totals.count === 0;
  const cols = dashed
    ? ['—', '—']
    : [fmtMins(row.totals.logged), fmtMins(row.totals.chargeable)];
  return (
    /* A company's hours used to be a dead row: no way from the total to the
     * company it was a total for. It opens the company's card over the desk. */
    <div
      role="button"
      tabIndex={0}
      onClick={() => openCard('company', row.org.id)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard('company', row.org.id); } }}
      className={cx('flex items-center gap-3 px-4 py-2.5 cursor-pointer', t.bgHover)}
    >
      <Monogram org={row.org} size={22} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{row.org.name}</p>
        <p className={cx('text-xs truncate', t.textMuted)}>
          {joinDots([
            row.self ? 'us' : row.org.plan,
            row.org.seats ? `${row.org.seats.toLocaleString('en-US')} seats` : null,
            row.org.healthScore === 'at_risk' ? 'at risk' : null,
            `${row.tickets.length} tickets`,
            row.canLog
              ? `${row.entries.length} ${row.entries.length === 1 ? 'entry' : 'entries'}`
              : `${row.entries.length} already logged · Tickets shared at ${GRANT_LABEL[row.access.level]}, so no more can be`,
          ])}
        </p>
      </div>
      <div className="text-right flex-shrink-0 w-20">
        <p className={cx('text-sm font-semibold tabular-nums', t.text)}>{cols[0]}</p>
        <p className={cx('text-xs font-medium', t.textMuted)}>logged</p>
      </div>
      <div className="text-right flex-shrink-0 w-20">
        <p className={cx('text-sm font-semibold tabular-nums', t.text)}>{cols[1]}</p>
        <p className={cx('text-xs font-medium', t.textMuted)}>chargeable</p>
      </div>
      <div className="text-right flex-shrink-0 w-56 min-w-0">
        <p className={cx('text-xs truncate', t.textSecondary)}>
          {row.self ? 'own work' : (row.cov.contract?.name || 'no agreement')}
        </p>
        <p className={cx('text-[11px] truncate', t.textMuted)}>
          {row.self
            ? 'billed to nobody'
            : row.cov.included
              ? `${fmtMins(row.cov.left)} of ${fmtMins(row.cov.included)} left this month`
              /* A company with chargeable hours and no agreement is the one
               * case a "nothing to bill" line would get exactly backwards. */
              : row.totals.chargeable > 0
                ? `${fmtMins(row.totals.chargeable)} chargeable against no agreement`
                : (row.canLog ? 'nothing included' : 'nothing to bill')}
        </p>
      </div>
    </div>
  );
}

/**
 * `multiCompany` off: there is no "By company" roll-up and no monogram — the
 * desk shows one company. The entries stay, customer tickets included: a
 * customer is a requester, and the time spent answering one is this desk's own
 * labour whether or not anything bills for it.
 */
function TimeDesk({ rows, data, companies, now, multiCompany }) {
  const { t } = useTheme();
  const selfId = data.settings?.selfOrgId || null;
  const all = data.timeEntries || [];

  const table = useMemo(() => companies.map((org) => {
    const { tickets, entries } = companyEntries(data, org.id);
    const access = accessFor(data, org.id, 'ticket');
    return {
      org, tickets, entries, access,
      self: org.id === selfId,
      canLog: GRANT_RANK[access.level] >= GRANT_RANK.work,
      totals: timeTotals(entries),
      cov: coverageFor(data, org.id, now),
    };
  }), [companies, data, all, selfId, now]);

  /* THE GATE. A roll-up that only totals what was captured cannot tell
   * under-logging from a grant that forbids logging, so this prints the reason
   * in the row rather than leaving a zero to be misread as diligence. */
  const gate = useMemo(() => {
    const out = [];
    const logged = new Set(all.map(e => e.ticketId));
    for (const ticket of data.tickets || []) {
      if (logged.has(ticket.id)) continue;
      const sla = slaFor(ticket, data.slaPolicies, data.organizations, now);
      if (!sla?.breached) continue;
      out.push({ ticket, sla, org: companyOf(data, ticket.orgId) });
    }
    return out.sort((a, b) => (a.sla.resolution.deltaMs || 0) - (b.sla.resolution.deltaMs || 0));
  }, [data, all, now]);

  const blockedCompanies = table.filter(r => !r.self && !r.canLog);

  const byTicket = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      const bucket = map.get(row.ticket.id) || { ticket: row.ticket, item: row.item, entries: [] };
      bucket.entries.push(row.entry);
      map.set(row.ticket.id, bucket);
    }
    return [...map.values()].map(b => ({ ...b, totals: timeTotals(b.entries) }))
      .sort((a, b) => b.totals.logged - a.totals.logged);
  }, [rows]);

  const projects = useMemo(() => {
    const map = new Map();
    for (const task of data.tasks || []) {
      const project = (data.projects || []).find(p => p.id === task.projectId) || null;
      const key = project?.id || 'personal';
      const bucket = map.get(key) || { id: project?.id || null, name: project?.name || 'Personal tasks', tasks: 0, estimate: 0, tracked: 0, unattributed: 0 };
      bucket.tasks += 1;
      bucket.estimate += Number(task.estimateHours) || 0;
      bucket.tracked += Number(task.timeSpentHours) || 0;
      if (Number(task.timeSpentHours) > 0) bucket.unattributed += 1;
      map.set(key, bucket);
    }
    return [...map.values()].sort((a, b) => b.tracked - a.tracked);
  }, [data.tasks, data.projects]);

  const projectTotals = projects.reduce(
    (acc, p) => ({ tracked: acc.tracked + p.tracked, tasks: acc.tasks + p.tasks, unattributed: acc.unattributed + p.unattributed }),
    { tracked: 0, tasks: 0, unattributed: 0 },
  );
  const grand = timeTotals(all);

  return (
    <div className="space-y-5">
      {(gate.length > 0 || blockedCompanies.length > 0) && (
        <Panel
          icon={AlertTriangle}
          accent="red"
          title="What is not being captured"
          subtitle={joinDots([
            gate.length ? `${gate.length} breaching ${gate.length === 1 ? 'ticket' : 'tickets'} with nothing logged` : null,
            blockedCompanies.length ? `${blockedCompanies.length} ${blockedCompanies.length === 1 ? 'company' : 'companies'} cannot log time at all` : null,
          ])}
        >
          <div className={cx('divide-y', t.divideSoft)}>
            {gate.map(({ ticket, sla, org }) => (
              <div key={ticket.id} className="flex items-center gap-3 px-4 py-2.5">
                {multiCompany && <Monogram org={org} size={20} />}
                <div className="flex-1 min-w-0">
                  <p className={cx('text-sm truncate', t.text)}>
                    <span className="font-mono text-xs mr-1.5">{ticket.key}</span>{ticket.title}
                  </p>
                  <p className={cx('text-xs truncate', t.textMuted)}>
                    {`Breached ${fmtDur(sla.resolution.deltaMs)} ago and nothing has been logged against it.`}
                  </p>
                </div>
                <Button variant="ghost" size="xs" onClick={() => openCard('ticket', ticket.id)}>
                  Open
                </Button>
              </div>
            ))}
            {blockedCompanies.map((row) => {
              const who = (data.contacts || []).find(c => c.id === row.access.by);
              return (
                <div key={row.org.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Monogram org={row.org} size={20} />
                  <div className="flex-1 min-w-0">
                    <p className={cx('text-sm truncate', t.text)}>
                      {`${row.org.name} shares tickets at ${GRANT_LABEL[row.access.level]}, so no time can be recorded.`}
                    </p>
                    <p className={cx('text-xs truncate', t.textMuted)}>
                      {who
                        ? <>Ask <PersonLink id={who.id} /> to raise Tickets to Work.</>
                        : 'Ask the company to raise Tickets to Work.'}
                    </p>
                  </div>
                  <Chip accent="amber" icon={Eye}>{`${row.tickets.length} tickets`}</Chip>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {multiCompany && (
        <Panel
          icon={Building2}
          accent="lime"
          title="By company"
          subtitle={joinDots([
            `${companies.length} companies`,
            `${grand.count} entries`,
            `${fmtMins(grand.logged)} logged`,
            `${fmtMins(grand.chargeable)} chargeable`,
            'no rate is applied',
          ])}
        >
          <div className={cx('divide-y', t.divideSoft)}>
            {table.map(row => <TimeCompanyRow key={row.org.id} row={row} t={t} />)}
          </div>
        </Panel>
      )}

      <Section title="Entries" hint={`${rows.length} of ${all.length} · newest first`}>
        {byTicket.length === 0 ? (
          <EmptyState icon={Timer} title="No entries match the current filters" />
        ) : (
          <div className="space-y-3">
            {byTicket.map(({ ticket, entries, totals }) => (
              <div key={ticket.id}>
                <div className="flex items-center gap-2 mb-1.5 px-0.5">
                  {multiCompany && <Monogram org={companyOf(data, ticket.orgId)} size={18} />}
                  <GroupLabel>{ticket.key}</GroupLabel>
                  <span className={cx('text-xs truncate max-w-[26rem]', t.textSecondary)}>{ticket.title}</span>
                  {/* One company on the desk, so no monogram — but a customer's
                      ticket still says whose it is. */}
                  {!multiCompany && ticket.orgId !== selfId && companyOf(data, ticket.orgId) && (
                    <span className={cx('text-[11px] truncate max-w-[12rem]', t.textMuted)}>{companyOf(data, ticket.orgId).name}</span>
                  )}
                  <span className={cx('text-[11px] tabular-nums', t.textMuted)}>
                    {`${fmtMins(totals.logged)} · ${fmtMins(totals.chargeable)} chargeable`}
                  </span>
                  <Divider className="flex-1" />
                </div>
                <div className={DENSITY.rowGap}>
                  {entries.map(entry => (
                    <TimeEntryRow
                      key={entry.id}
                      entry={entry}
                      data={data}
                      onOpen={() => openCard('ticket', ticket.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Panel
        icon={Briefcase}
        accent="violet"
        title="Project time"
        subtitle={`${projectTotals.tracked}h tracked across ${projectTotals.tasks} tasks · none of it attributed to a person or a day`}
      >
        <div className={cx('divide-y', t.divideSoft)}>
          {projects.map(p => (
            /* A project's hours lead to the project. The row was a plain div —
               a total with no way to what it totals. Personal tasks have no
               project, so that one row stays a fact. */
            <div
              key={p.name}
              role={p.id ? 'button' : undefined}
              tabIndex={p.id ? 0 : undefined}
              onClick={p.id ? () => openCard('project', p.id) : undefined}
              onKeyDown={p.id ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard('project', p.id); } } : undefined}
              className={cx('flex items-center gap-3 px-4 py-2.5', p.id && cx('cursor-pointer', t.bgHover))}
            >
              <div className="flex-1 min-w-0">
                <p className={cx('text-sm truncate', t.text)}>{p.name}</p>
                <p className={cx('text-xs truncate', t.textMuted)}>
                  {`${p.tasks} tasks · ${p.estimate}h estimated`}
                </p>
              </div>
              <span className={cx('text-sm font-semibold tabular-nums flex-shrink-0', t.text)}>{`${p.tracked}h`}</span>
              <span className={cx('text-[11px] flex-shrink-0 w-28 text-right', t.textMuted)}>
                {p.unattributed ? `${p.unattributed} tasks unattributed` : 'nothing tracked'}
              </span>
            </div>
          ))}
        </div>
        <div className={cx('px-4 py-3 border-t text-xs', t.borderLight, t.textMuted)}>
          A task carries an hours figure and nothing else — no date, no person, no chargeable flag — so those
          hours cannot be billed or defended. An entry carries all three, which is why service time lives here
          and project effort still lives on the task.
        </div>
      </Panel>
    </div>
  );
}

/**
 * The slice the desk and its cards read.
 *
 * One selector, because the card frame mounts a card OUTSIDE the desk: the
 * ticket card can open over Problems or over a search result, where no desk is
 * mounted to hand it props. It reads the same slice the desk reads, so the two
 * cannot disagree about a record.
 */
function useDeskData() {
  return useStore(s => ({
    currentUser: s.currentUser,
    tickets: s.tickets,
    tasks: s.tasks,
    approvals: s.approvals,
    enrollments: s.enrollments,
    /* Reads, because progress on a training row credits every surface the atom
     * was read on — the same count '@/lib/reads.js' gives the Learning module. */
    lessonRecords: s.lessonRecords,
    courses: s.courses,
    curricula: s.curricula,
    projects: s.projects,
    queues: s.queues,
    directory: s.directory,
    agents: s.agents,
    contacts: s.contacts,
    organizations: s.organizations,
    slaPolicies: s.slaPolicies,
    subforms: s.subforms,
    serviceItems: s.serviceItems,
    approvalPolicies: s.approvalPolicies,
    assetModels: s.assetModels,
    assets: s.assets,
    problems: s.problems,
    changes: s.changes,
    locations: s.locations,
    /* The ticket's catalog address and the atoms it reaches: an agent's answer
     * to "what do we already know about this?" is one id-hop away on the record. */
    catalog: s.catalog,
    knowledge: s.knowledge,
    /* SERVICE TIME. 955 minutes across 17 entries were in the store and read by
     * nothing; the Time lens and the ticket card's time band are the readers. */
    timeEntries: s.timeEntries,
    /* The agreement an entry bills against, and the hours it includes. */
    contracts: s.contracts,
    /* WHICH COMPANY THIS INSTANCE IS. The shared service-request builder is
     * pure — it reads the store it is handed and never reaches for one — so a
     * ticket it raises can only carry a company if the slice supplies it. */
    settings: s.settings,
  }));
}

export default function Workspace({ route }) {
  const { t } = useTheme();
  const data = useDeskData();
  /* false in the evaluation build: one company, and its customers. `?mc=1`
   * turns the multi-company layer back on (src/lib/tenancy.js). */
  const multiCompany = useMultiCompany();

  const meId = data.currentUser?.id || null;
  const now = NOW;
  const selfId = data.settings?.selfOrgId || null;

  /* THE MENU IS THE ADDRESS, read on every render. It used to be component
   * state that the address could only overwrite when it named a lens, so the
   * sidebar's My Workspace button and Back to `#/workspace` both left the
   * previous lens on screen under an address that said Everything. */
  const routeSub = route?.sub || null;
  const routeThird = route?.id || null;
  const lens = MENU_VALUES.includes(routeSub) ? routeSub : 'everything';
  const [creating, setCreating] = useState(null);

  /* One header state: the multi-select values and the in-page query. There is no
   * tray flag any more — the filter bar is always on screen, so a filter can
   * never be active while its control is hidden. */
  const [filters, setFilters] = useState({ assignment: ['mine'] });
  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState('due');
  /* The readiness strip's switch. It is a filter, so it clears with the rest. */
  const [focus, setFocus] = useState(null);
  /* What a decision taken from a row did. The row may leave the list. */
  const [flash, setFlash] = useState(null);
  useEffect(() => { setFlash(null); }, [lens]);

  /* OLD ADDRESSES STILL OPEN THE RIGHT CARD. `#/workspace/ticket/<id>` and its
   * four siblings are rewritten to the page plus `?card=` — see `oldAddress`. */
  useEffect(() => {
    if (routeSub === 'contacts') {
      /* A contact is a requester, not a record with a card. Search sends a
       * contact hit here; the address used to open nothing and say nothing.
       * It now shows what the desk knows about that person: their tickets. */
      const contact = (data.contacts || []).find(c => c.id === routeThird) || null;
      if (contact) { setFilters({}); setFocus(null); setSearch(contact.name); }
      replaceAddress(deskHref(contact ? 'tickets' : 'everything'));
      return;
    }
    const next = oldAddress(routeSub, routeThird, data);
    if (next) replaceAddress(next);
  }, [routeSub, routeThird, data.tickets, data.tasks, data.approvals, data.contacts]);

  /* Every company, the operator's own included and never special-cased: it
   * sorts with everybody else and appears in the same pill. */
  const companies = useMemo(
    () => [...(data.organizations || [])].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [data.organizations],
  );

  const items = useMemo(() => {
    const out = [];
    for (const ticket of data.tickets || []) out.push(ticketItem(ticket, data, now));
    for (const task of data.tasks || []) out.push(taskItem(task, data, now));
    for (const req of data.approvals || []) out.push(approvalItem(req, data, now));
    /* Built once for the whole list rather than per enrolment — the index is
     * over every read in the store and there are 37 training rows. */
    const reads = readsBy(data.lessonRecords);
    for (const enr of data.enrollments || []) out.push(learningItem(enr, data, now, reads));
    /* The company and what the grant lets this desk do with the row are
     * resolved once, here, rather than in four builders that would drift. */
    return out.map((item) => {
      const access = accessFor(data, item.orgId, item.kind);
      return { ...item, access, org: access.org, accessLevel: accessBucket(access) };
    });
  }, [data, now]);

  /* THE BOUNDARY, drawn rather than assumed. A record at `read` stays on the
   * desk and cannot be worked; a record at `count` contributes its number and
   * no rows; a record at `none` is not here at all. */
  const readable = useMemo(() => items.filter(i => GRANT_RANK[i.access.level] >= GRANT_RANK.read), [items]);
  const counted = useMemo(() => items.filter(i => i.access.level === 'count'), [items]);

  /* The desk: everything the company scope admits, before any other filter. */
  const desk = useMemo(
    () => readable.filter(i => passes(filters.company, i.orgId)),
    [readable, filters.company],
  );

  const onTime = lens === 'time';
  const activeLens = LENSES.find(l => l.value === lens) || LENSES[0];

  /* The filters and the search — everything that narrows the list EXCEPT the
   * menu and the strip's tile. The strip counts over this, so a tile's number
   * is the number of rows pressing it will show. */
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return desk.filter(item => {
      if (!passes(filters.access, item.accessLevel)) return false;
      if (!matchesAssignment(item, filters.assignment, meId, data.directory)) return false;
      if (!passes(filters.queue, item.queueId)) return false;
      if (!passes(filters.status, item.status)) return false;
      if (!passes(filters.priority, item.priority)) return false;
      if (!passes(filters.due, dueBucket(item, now))) return false;
      if (!passes(filters.sla, item.slaState)) return false;
      // Search layers ON TOP of the filters rather than replacing them.
      if (needle && !item.searchText.includes(needle)) return false;
      return true;
    });
  }, [desk, filters, meId, search, now, data.directory]);

  /* THE STRIP IS SHOWN WHERE ITS BASIS IS. Its five tiles count tickets, so it
   * belongs to the two menus that list tickets; Time has its own five over
   * entries. Under Tasks and Learning it used to print the tickets' numbers
   * above a list with no tickets in it, and every tile opened nothing. A tile
   * that is not on screen filters nothing — `focusTest` is null there, which
   * also covers a tile id left over from the other basis. */
  const hasTicketStrip = (l) => l.kinds.includes('ticket');
  const focusTest = !onTime && hasTicketStrip(activeLens) ? (FOCUS_TESTS[focus] || null) : null;
  const entryFocusTest = onTime ? (ENTRY_FOCUS_TESTS[focus] || null) : null;

  /* What a menu will show on arrival, given the filters as they stand. */
  const rowsFor = (l) => {
    const rows = filtered.filter(item => l.kinds.includes(item.kind));
    const test = hasTicketStrip(l) ? (FOCUS_TESTS[focus] || null) : null;
    return test ? rows.filter(i => test(i, now)) : rows;
  };

  const inMenu = useMemo(
    () => filtered.filter(item => activeLens.kinds.includes(item.kind)),
    [filtered, activeLens],
  );
  const visible = useMemo(
    () => (focusTest ? inMenu.filter(i => focusTest(i, now)) : inMenu).slice().sort(sortItems),
    [inMenu, focusTest, now],
  );

  /* ---- The time desk. An entry reaches its company through its ticket. ---- */
  const ticketById = useMemo(() => new Map((data.tickets || []).map(x => [x.id, x])), [data.tickets]);
  const deskEntries = useMemo(() => {
    const scoped = new Map(desk.filter(i => i.kind === 'ticket').map(i => [i.id, i]));
    return (data.timeEntries || [])
      .map(e => ({ entry: e, item: scoped.get(e.ticketId) || null, ticket: ticketById.get(e.ticketId) || null }))
      .filter(r => r.item && r.ticket)
      .sort((a, b) => (parseDate(b.entry.at)?.getTime() || 0) - (parseDate(a.entry.at)?.getTime() || 0));
  }, [data.timeEntries, desk, ticketById]);

  /* What an entry-level switch needs that an entry does not carry: whose work
   * it is, and whether the ticket under it is breaching right now. */
  const timeCtx = useMemo(() => ({
    selfId,
    breached: new Set(desk.filter(i => i.slaState === 'breached').map(i => i.id)),
  }), [desk, selfId]);

  /* The entry list before its tile — what the Time strip counts over. */
  const filteredEntries = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return deskEntries.filter(({ entry, ticket }) => {
      if (!passes(filters.person, entry.personId)) return false;
      if (!passes(filters.chargeable, entry.billable ? 'yes' : 'no')) return false;
      if (!passes(filters.period, monthKey(entry.at))) return false;
      if (needle) {
        const hay = [entry.note, ticket.key, ticket.title, personName(data, entry.personId)].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [deskEntries, filters, search, data]);

  const entryRows = useMemo(
    () => (entryFocusTest ? filteredEntries.filter(r => entryFocusTest(r.entry, r.ticket, timeCtx)) : filteredEntries),
    [filteredEntries, entryFocusTest, timeCtx],
  );

  /* THE MENU'S COUNTS are what each menu shows on arrival. Approvals is the
   * one that does not follow this desk's filters: its panel has its own, and
   * it opens on "Awaiting me" — so the badge is the number of requests waiting
   * on your signature, which is that list. Two inboxes used to mean two
   * different numbers here for one person's one queue. */
  const awaitingMe = useMemo(
    () => (data.approvals || []).filter(r => isDecidable(r, meId, data.directory)).length,
    [data.approvals, meId, data.directory],
  );
  const lensItems = LENSES.map(l => ({
    ...l,
    count: l.value === 'time' ? deskEntries.length
      : l.value === 'approvals' ? awaitingMe
        : rowsFor(l).length,
  }));

  /* THE READINESS STRIP — five derived counts over the list on screen, each a
   * switch. Magnitudes and ratios live in the line beneath. */
  const showStrip = onTime || hasTicketStrip(activeLens);
  const stripTiles = useMemo(
    () => (onTime
      ? timeStripTiles(data, desk, filteredEntries, now)
      : ticketStripTiles(inMenu, now, multiCompany)),
    [onTime, data, desk, filteredEntries, inMenu, now, multiCompany],
  );

  /* Sectioning follows the group-by control, never the lens. `sortItems` has
   * always ordered overdue-first then by due date, so the rows inside a section
   * were already right — only the section boundaries were wrong. */
  const groupModes = GROUP_MODES.filter(m => multiCompany || !m.multiCompany);
  const grouping = groupModes.some(m => m.value === groupBy) ? groupBy : 'due';
  const groups = useMemo(() => {
    if (grouping === 'company') {
      return companies
        .map(org => ({ id: org.id, label: org.name, rows: visible.filter(i => i.orgId === org.id) }))
        .filter(g => g.rows.length);
    }
    if (grouping === 'kind') {
      return KIND_ORDER
        .map(kind => ({ id: kind, label: KIND_META[kind].plural, rows: visible.filter(i => i.kind === kind) }))
        .filter(g => g.rows.length);
    }
    return BUCKET_ORDER
      .map(bucket => ({ id: bucket, label: BUCKET_LABEL[bucket], rows: visible.filter(i => dueBucket(i, now) === bucket) }))
      .filter(g => g.rows.length);
  }, [visible, grouping, now, companies]);

  /* EVERY ROW OPENS A CARD OVER THE DESK. One kind of step, four kinds of
   * record. The task card is the shared one in Projects.jsx; a training row
   * opens the learner's course card — it used to land on the course BUILDER,
   * in another module, with the outline editor open. */
  const openRecord = (item) => {
    if (item.kind === 'ticket') { openCard('ticket', item.id); return; }
    if (item.kind === 'task' || item.kind === 'projectTask') { openCard('task', item.id); return; }
    if (item.kind === 'approval') { openCard('approval', item.id); return; }
    if (item.kind === 'learning' && item.courseId) openCard('course', item.courseId);
  };

  /* Approve or Reject from a row: the same engine write the card makes, and a
   * banner that says what it did — the row may have just left this list. */
  const decideRow = (item, verdict) => {
    const said = decideApproval(item.record, { approverId: meId, verdict, directory: data.directory });
    if (said) setFlash(said);
  };

  /* THE BAR SHOWS, COUNTS AND CLEARS THE FILTERS THAT ARE ON IT. The work menus
   * and Time carry different pills over one state object, and the bar used to
   * be handed all of it: on Time, "Clear all" was lit by the desk's
   * "Assigned to me" default — a filter with no pill on that screen and no
   * effect on that list — and pressing it silently cleared the other menus.
   * Company is the scope control and belongs to both. */
  const onBar = (key) => key === 'company' || (onTime ? TIME_FILTERS.includes(key) : !TIME_FILTERS.includes(key));
  const barFilters = Object.fromEntries(Object.entries(filters).filter(([key]) => onBar(key)));
  const clearFilters = () => {
    setFilters(f => Object.fromEntries(Object.entries(f).filter(([key]) => !onBar(key))));
    setSearch('');
    setFocus(null);
  };

  /* Built from the records on screen, so a project's own columns appear here
   * under their real labels rather than as raw ids. */
  const statusOptions = useMemo(() => {
    const map = new Map();
    for (const item of items) if (!map.has(item.status)) map.set(item.status, item.statusInfo);
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [items]);

  /* Counts are computed over the WHOLE desk, not the filtered view, so an option
   * tells you how many records exist rather than how many survive the filters you
   * have already set — the latter reads as options vanishing as you work. */
  const FILTER_DEFS = useMemo(() => {
    if (onTime) {
      const byPerson = optionCounts(deskEntries, r => r.entry.personId);
      const byMonth = optionCounts(deskEntries, r => monthKey(r.entry.at));
      /* The Company pill is the multi-company layer's. One company, no pill. */
      const byCompany = multiCompany ? [{
        id: 'company', label: 'Company', icon: Building2,
        options: companies.map(o => ({
          value: o.id,
          label: o.name,
          count: (data.timeEntries || []).filter(e => ticketById.get(e.ticketId)?.orgId === o.id).length,
        })),
      }] : [];
      return [
        ...byCompany,
        {
          id: 'person', label: 'Person', icon: User,
          options: [...byPerson.entries()]
            .map(([id, count]) => ({ value: id, label: personName(data, id) || 'Unknown', count }))
            .sort((a, b) => b.count - a.count),
        },
        {
          id: 'chargeable', label: 'Chargeable', icon: Coins,
          options: [
            { value: 'yes', label: 'Yes', count: deskEntries.filter(r => r.entry.billable).length },
            { value: 'no',  label: 'No',  count: deskEntries.filter(r => !r.entry.billable).length },
          ],
        },
        {
          id: 'period', label: 'Period', icon: Clock,
          options: [...byMonth.entries()]
            .sort((a, b) => String(b[0]).localeCompare(String(a[0])))
            .map(([key, count]) => ({ value: key, label: monthLabel(key), count })),
        },
      ];
    }

    const byQueue = optionCounts(desk, i => i.queueId);
    const byStatus = optionCounts(desk, i => i.status);
    const byPriority = optionCounts(desk, i => i.priority);
    const byDue = optionCounts(desk, i => dueBucket(i, now));
    const bySla = optionCounts(desk, i => i.slaState);
    /* One reading of "assigned", for the option's count and for the list. */
    const assigned = (v) => desk.filter(i => matchesAssignment(i, [v], meId, data.directory)).length;

    /* NO `company` PILL AND NO `access` PILL, deliberately (Phil, 2026-08-26).
     *
     * Company is already the scope control in band 1 LEFT — the same word twice
     * on one header is the clutter, not the information. One control owns scope.
     *
     * Access was a filter with one honest answer: a row is on this desk BECAUSE
     * a grant let it be, so filtering by the grant that admitted it tells nobody
     * anything. The rung still renders on the row that is redacted, where it is
     * a fact about that row rather than a question put to the reader.
     *
     * test/smoke.js asserts both absences by name. */
    return [
      {
        id: 'queue', label: 'Queue', icon: Inbox,
        options: (data.queues || []).map(q => ({ value: q.id, label: q.name, count: byQueue.get(q.id) || 0 })),
      },
      {
        id: 'status', label: 'Status', icon: Target,
        options: statusOptions.map(st => ({ value: st.key, label: st.label, count: byStatus.get(st.key) || 0 })),
      },
      {
        id: 'priority', label: 'Priority', icon: Filter,
        options: Object.keys(PRIORITY).map(pr => ({ value: pr, label: PRIORITY[pr].label, count: byPriority.get(pr) || 0 })),
      },
      /* The triage bench. "Due" buckets by calendar date and mixes clocks with
       * tasks; this buckets by the promise, so the breaching work can be pulled
       * together in one click instead of being read off six separate rows. */
      {
        id: 'sla', label: 'SLA', icon: Timer,
        options: SLA_BUCKETS.map(b => ({ ...b, count: bySla.get(b.value) || 0 })),
      },
      {
        id: 'assignment', label: 'Assignment', icon: User,
        options: [
          { value: 'unassigned', label: 'Unassigned',         count: assigned('unassigned') },
          { value: 'mine',       label: 'Assigned to me',     count: assigned('mine') },
          { value: 'others',     label: 'Assigned to others', count: assigned('others') },
          { value: 'created',    label: 'Raised by me',       count: assigned('created') },
        ],
      },
      {
        id: 'due', label: 'Due', icon: AlertTriangle,
        options: BUCKET_ORDER.map(b => ({ value: b, label: BUCKET_LABEL[b], count: byDue.get(b) || 0 })),
      },
    ];
  }, [onTime, desk, readable, deskEntries, companies, data, ticketById, statusOptions, meId, now, multiCompany]);

  /* The one `count`-level redaction line: a real number, no rows, and the
   * company named. A blank where the model forbids a row is how a reader comes
   * to believe there is nothing there. */
  const redactions = useMemo(() => {
    const out = new Map();
    for (const item of counted) {
      if (!passes(filters.company, item.orgId)) continue;
      const key = `${item.orgId}:${item.kind}`;
      const row = out.get(key) || { org: item.org, kind: item.kind, n: 0 };
      row.n += 1;
      out.set(key, row);
    }
    return [...out.values()];
  }, [counted, filters.company]);

  const openCount = desk.filter(i => i.kind === 'ticket' && !i.done).length;
  const breachedCount = desk.filter(i => i.slaState === 'breached').length;
  const scopeNames = (filters.company || []).map(id => companyOf(data, id)?.name).filter(Boolean);

  /* THE MENU — band 1 centre, and the address. */
  const menu = (
    <LensBar
      items={lensItems}
      value={lens}
      onChange={(v) => navigate('workspace', v)}
      inline
    />
  );
  const primary = <NewMenu onCreate={setCreating} />;

  /* What New makes. A record just created opens as its card, over this desk. */
  const dialogs = (
    <>
      {creating === 'servicerequest' && (
        <NewServiceRequestModal
          data={data}
          meId={meId}
          onClose={() => setCreating(null)}
          onCreated={(id) => { setCreating(null); openCard('ticket', id); }}
        />
      )}
      {creating && creating !== 'servicerequest' && (
        <NewRecordModal
          kind={creating}
          data={data}
          meId={meId}
          onClose={() => setCreating(null)}
          onCreated={(kind, id) => { setCreating(null); openCard(kind, id); }}
        />
      )}
    </>
  );

  /* ONE INBOX. The Approvals menu IS the approval inbox — the panel that used
   * to be a module of its own. It draws the page: this module's header and
   * menu, its own filter row and list. */
  if (lens === 'approvals') {
    return (
      <>
        <ApprovalsPanel
          identity={{ icon: LayoutGrid, module: MODULE, title: 'My Workspace' }}
          menu={menu}
          primary={primary}
        />
        {dialogs}
      </>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={LayoutGrid}
        module={MODULE}
        /* BAND 1 LEFT — identity. On a multi-company desk the title is the
         * scope control: the module's own name is on the rail and in the
         * breadcrumb two inches away, and what band 1 has to answer there is
         * WHICH COMPANIES am I looking at — which is also the control that
         * changes it. One company, no scope: the title is the module's name. */
        title={multiCompany ? (
          <ScopeChip
            companies={companies}
            selfId={selfId}
            value={filters.company || []}
            counts={Object.fromEntries(companies.map(o => [o.id, readable.filter(i => i.orgId === o.id).length]))}
            onChange={(ids) => setFilters(f => ({ ...f, company: ids }))}
          />
        ) : 'My Workspace'}
        /* The subtitle always tells the truth about what is on screen: the
         * resting label when nothing narrows the list, "9 of 20 shown" when
         * something does. One place, so a subset is never read as the whole. */
        subtitle={subsetLabel(
          onTime ? entryRows.length : visible.length,
          onTime ? deskEntries.length : desk.length,
          joinDots([
            multiCompany ? (scopeNames.length === 1 ? scopeNames[0] : `${companies.length} companies`) : null,
            `${openCount} open`,
            `${breachedCount} breached`,
            data.currentUser?.name,
          ]),
        )}
        /* The menu is centred in row 1, between the module identity and the
         * primary action, so it holds still while either of them changes width. */
        nav={menu}
        primary={primary}
        filterBar={
          <FilterBar
            accent="teal"
            filters={FILTER_DEFS}
            value={barFilters}
            onChange={(next) => setFilters(f => ({ ...f, ...next }))}
            onClearAll={clearFilters}
            search={
              <ScopedSearch
                value={search}
                onChange={setSearch}
                /* Names its own scope, so it can never be mistaken for the global
                 * field in the bar above: "Search 20 items…" becomes
                 * "Search 5 tickets…" when the lens changes. */
                scope={`${lensItems.find(l => l.value === lens)?.count ?? items.length} ${activeLens.scopeNoun || 'items'}`}
                accent="teal"
              />
            }
          >
            {/* A display choice, so it lives in the filter row — never a second
                row of switches in the page body. */}
            {!onTime && <ViewPick label="Group" items={groupModes} value={grouping} onChange={setGroupBy} accent="teal" />}
          </FilterBar>
        }
      />

      <PageBody>
        <div className="space-y-3">
          {showStrip && <ReadinessStrip tiles={stripTiles} value={focus} onChange={setFocus} />}
          {/* D8: the desk's "Counted over the … tickets the filters show" line
              is gone; the header already says how many are shown. The time
              view keeps its totals line. */}
          {onTime && (
            <p className={cx('text-xs', t.textMuted)}>
              {joinDots([
                `${deskEntries.length} entries`,
                fmtMins(timeTotals(deskEntries.map(r => r.entry)).logged) + ' logged',
                fmtMins(timeTotals(deskEntries.map(r => r.entry)).chargeable) + ' chargeable',
                'no rate is applied',
              ])}
            </p>
          )}

          {redactions.map(r => (
            <p key={`${r.org?.id}-${r.kind}`} className={cx('text-xs', t.textMuted)}>
              {`${r.org?.name} · ${KIND_META[r.kind]?.plural || 'Records'} · ${r.n} records · content not shared.`}
            </p>
          ))}

          {/* A decision taken from a row, said where the row was. */}
          <ApprovalNotice flash={flash} />

          {onTime ? (
            <TimeDesk rows={entryRows} data={data} companies={companies} now={now} multiCompany={multiCompany} />
          ) : groups.length === 0 ? (
            <EmptyState
              icon={activeLens.icon}
              title={search.trim() ? 'Nothing matches that search' : 'Nothing here right now'}
              hint={search.trim() ? null : `No ${activeLens.label.toLowerCase()} match the current filters.`}
              action={<Button variant="soft" accent="teal" icon={Filter} onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            groups.map(group => (
              <div key={group.id}>
                <div className="flex items-center gap-2 mb-1.5 px-0.5">
                  <GroupLabel>{group.label}</GroupLabel>
                  <span className={cx('text-[11px] tabular-nums px-1.5 rounded-full', t.bgSubtle, t.textMuted)}>
                    {group.rows.length}
                  </span>
                  <Divider className="flex-1" />
                </div>
                <div className={DENSITY.rowGap}>
                  {group.rows.map(item => (
                    <WorkRow
                      key={`${item.kind}:${item.id}`}
                      item={item}
                      data={data}
                      meId={meId}
                      now={now}
                      multiCompany={multiCompany}
                      onOpen={() => openRecord(item)}
                      onDecide={decideRow}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </PageBody>

      {dialogs}
    </div>
  );
}

/* ==================================================================== *
 * Toolbar pieces
 * ==================================================================== */


function NewMenu({ onCreate }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button variant="grad" module={MODULE} icon={Plus} iconRight={ChevronDown} onClick={() => setOpen(o => !o)}>
        New
      </Button>
      <Menu open={open} onClose={() => setOpen(false)} align="right" width="w-56">
        <MenuLabel>Create</MenuLabel>
        <MenuItem
          icon={CheckSquare}
          label="New Task"
          accent="teal"
          onClick={() => { setOpen(false); onCreate('task'); }}
        />
        <MenuItem
          icon={Inbox}
          label="New Ticket"
          accent="rose"
          onClick={() => { setOpen(false); onCreate('ticket'); }}
        />
        {/* A request taken over the phone had nowhere to go: serviceItemId was
            written in exactly one place, the portal's submit. */}
        <MenuItem
          icon={ShoppingCart}
          label="New Service Request"
          accent="amber"
          onClick={() => { setOpen(false); onCreate('servicerequest'); }}
        />
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * The row
 * ==================================================================== */

/**
 * `multiCompany` decides how a row says whose it is. On: the company column —
 * a monogram leading the title and the name after the type chip. Off: no
 * monogram and no column, because the desk is one company's; a record that
 * belongs to a CUSTOMER still names the customer's organisation, in words.
 */
/** "Personal Task" → "Personal task": the row's kind word reads as a word. */
function sentenceCase(s) {
  const str = String(s || '');
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function WorkRow({ item, data, meId, now, multiCompany, onOpen, onDecide }) {
  const { t, a } = useTheme();
  const meta = KIND_META[item.kind];
  const c = a(meta.accent);
  const due = relativeDay(item.due, now);
  const assignee = personName(data, item.assigneeId);
  const decidable = item.kind === 'approval' && isDecidable(item.record, meId, data.directory);
  /* Read-only means the row opens and cannot be acted on. Its actions are
   * ghosted rather than absent, because a control that vanishes reads as a
   * product that has no such feature. */
  const readOnly = item.accessLevel === 'read';
  const hasKey = !!item.record?.key;

  return (
    <ListRow
      accent={meta.accent}
      icon={meta.icon}
      /* THE COMPANY COLUMN. Monogram, then the record's own key, then the
       * title — so whose work this is is read before what it says. */
      title={
        <span className="flex items-center gap-2 min-w-0">
          {multiCompany && <Monogram org={item.org} size={18} />}
          {hasKey && (
            <span className={cx('font-mono text-[11px] flex-shrink-0', t.textSecondary)}>{item.record.key}</span>
          )}
          <span className="truncate">{item.title}</span>
        </span>
      }
      /* The secondary line is built here rather than passed as a string,
         because the service type and the queue are the two facts worth
         calling out and a joined sentence buries both. */
      subtitle={null}
      alert={item.overdue}
      onClick={onOpen}
      meta={
        <>
          {item.overdue && (
            <span className={cx('inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap', a('red').fg)}
              title="Past its target">
              <AlertTriangle size={ICON.sm} />
              {due || 'Overdue'}
            </span>
          )}
          {!item.overdue && due && (
            <span className={cx('text-xs whitespace-nowrap', item.atRisk ? a('amber').fg : t.textMuted)}>
              {item.atRisk && <Timer size={ICON.xs} className="inline mr-1 -mt-0.5" />}
              {due}
            </span>
          )}
          {readOnly && <Chip accent="gray" icon={Lock}>Read only</Chip>}
          <StatusBadge info={item.statusInfo} />
          {item.kind !== 'approval' && item.kind !== 'learning' && (
            <PriorityFlag priority={item.priority} withLabel={false} />
          )}
          {/* An approval has approvers, not an assignee — "Unassigned" on it
              was a claim about a field the record does not have. */}
          {item.kind !== 'approval' && (
            assignee ? <Avatar name={assignee} size="sm" /> : <Chip accent="gray">Unassigned</Chip>
          )}
          {/* THE DECISION IS A VISIBLE CONTROL. These were two icon buttons in
              ListRow's hover-only slot: one press decided with a canned comment
              and the row left the list with nothing said. Same labelled
              buttons as the inbox's rows now, and the desk prints what the
              decision did (`ApprovalNotice`) — the rule Approvals.jsx states
              and this row used to break. */}
          {decidable && !readOnly && (
            <>
              <Button size="xs" variant="solid" accent="emerald" icon={Check}
                onKeyDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); onDecide(item, 'approved'); }}>Approve</Button>
              <Button size="xs" variant="soft" accent="red" icon={X}
                onKeyDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); onDecide(item, 'rejected'); }}>Reject</Button>
            </>
          )}
        </>
      }
    >
      {/* The service type, said out loud, then the queue it sits in. Both used
          to be encoded only in the rail colour and a joined sentence. */}
      <span className="mt-0.5 flex items-center gap-1.5 text-xs min-w-0">
        {/* D6: the kind is a plain word in the kind's colour — no pill, no caps. */}
        <span className={cx('font-medium flex-shrink-0', c.fg)}>
          {sentenceCase(item.typeLabel || meta.type)}
        </span>
        {multiCompany
          ? <CompanyCell org={item.org} self={item.access?.self} mark={false} className="flex-shrink-0 max-w-[12rem]" />
          : (!item.access?.self && item.org && (
            /* A customer's organisation, said in words. The plan follows in
               the subtitle; together they are what sets this row's clock. */
            <span className={cx('inline-flex items-center gap-1 flex-shrink-0 max-w-[12rem]', t.textSecondary)}>
              <Building2 size={ICON.xs} className="flex-shrink-0" />
              <span className="truncate">{item.org.name}</span>
            </span>
          ))}
        {item.queueName && (
          <span className={cx('inline-flex items-center gap-1 flex-shrink-0', t.textSecondary)}>
            <Tag size={ICON.xs} className="flex-shrink-0" />
            <span className="truncate max-w-[13rem]">{item.queueName}</span>
          </span>
        )}
        {(item.subtitle || []).some(Boolean) && (
          <span className={cx('truncate', t.textMuted)}><DotLine parts={item.subtitle} /></span>
        )}
      </span>

      {(item.labels || []).length > 0 && (
        <span className="mt-1 flex">
          <ChipGroup items={item.labels} accent={meta.accent} icon={Tag} max={2} />
        </span>
      )}
    </ListRow>
  );
}

/* ==================================================================== *
 * THE RECORD IS A POP-UP CARD
 *
 * List → pop-up card → scroll as needed, and the SAME card serves the issuer
 * and the agent. Never a three-panel page: three columns split the reader's
 * attention and only ever work at one window width. What an agent sees extra —
 * the routing controls, internal notes, how the ticket arrived, the time
 * ledger — appears in this card, MARKED, rather than in a different layout.
 *
 * The blocks are ordered by the question each answers, and every block had to
 * earn its place against one test: does the person opening this need it to
 * decide what to do next? Facts that merely describe do not get a column of
 * their own.
 *
 * ONE FACT, ONE PLACE. The card carried two identity surfaces — the modal
 * subtitle and a strip four pixels below it — and then a "Facts" grid that said
 * queue and opened-at a third time in the same words. Identity now lives in the
 * modal header, which is `flex-shrink-0` and therefore still on screen when the
 * reader is deep in a long thread; nothing below it may reprint any part of it.
 *
 *   header             key · company · queue · how it arrived · when it opened
 *   1. WHERE IT STANDS state, permission, labels, the assignee, the controls
 *                      that change them, and the one clock sentence
 *   2. WHO IT IS FROM  one line, both profiles, who else is copied in
 *   3. WHAT WAS SAID   the opening message — description AND the first comment,
 *                      which are one utterance — then the thread and the reply
 *   4. LINKED ITEMS    what else this ticket is tied to, and its own action
 *   5. TIME            this ticket's ledger and the composer, agent only
 *   footer             the clock chip, when it was last touched, one decision
 *
 * The only thing between blocks 2 and 3 is a banner for a ticket that arrived
 * with no queue — 0 of the 23 seeded tickets, a real portal outcome, and never
 * a reserved row.
 *
 * CUT FROM THIS CARD, and why: the FACTS grid, whose eight cells were each a
 * second or third printing; the "What we already know" section, which answered
 * the catalog item the requester clicked on the way IN rather than the problem
 * they then described (its atoms survive as a closed control beside the
 * composer — see `IntakeAnswers`); and the TIME block's monthly coverage
 * sentence, which was the company's other tickets.
 * ==================================================================== */

/** The sentence a clock is in, in the words the chip already uses. */
function clockDetail(clock) {
  if (!clock) return '';
  if (clock.unmeasured) return 'closed without a measurement';
  if (clock.met) {
    return clock.deltaMs >= 0
      ? `met with ${fmtDur(clock.deltaMs)} to spare`
      : `missed by ${fmtDur(clock.deltaMs)}`;
  }
  if (clock.state === 'breached') return `breached ${fmtDur(clock.deltaMs)} ago`;
  if (clock.state === 'paused') return 'paused — waiting on someone else';
  return `${fmtDur(clock.deltaMs)} left`;
}

/** Both clocks and the policy they came from, boiled to one readable line. */
function slaSentence(sla) {
  if (!sla) return 'No policy is timing this ticket.';
  return joinDots([
    sla.policy.name,
    `first response ${clockDetail(sla.first)}`,
    `resolution ${clockDetail(sla.resolution)}`,
    slaBasisNote(sla),
  ]);
}

/**
 * WHO IT IS FROM — one component, two profiles, and no expander.
 *
 * An internal employee resolves against the corporate directory; an external
 * contact resolves against the account. They are genuinely different records,
 * not one shape with holes in it. The eight-cell grid this replaced was a pane
 * pretending to be a row: everything in it that decides what to do next is on
 * the line now.
 *
 * The company name is NOT on this line. It is in the modal subtitle, which is
 * always on screen; saying it again here was the second of four printings. The
 * cc list is here instead, because this is the block about people and because
 * who else receives the reply changes how the reply is written. 20 of the 23
 * seeded tickets carry one.
 */
function RequesterBlock({ requester, cc = [], children }) {
  const { t } = useTheme();
  const hue = requester.external ? 'green' : 'blue';
  /* Parts, not one string: the customer success lead and the manager are people
   * with records, so their names are links in the middle of the line. */
  const line = requester.external
    ? [
      requester.title,
      requester.org?.plan ? `${requester.org.plan} plan` : null,
      requester.org?.seats ? `${requester.org.seats.toLocaleString('en-US')} seats` : null,
      requester.csm
        ? <><PersonLink id={requester.csm.id} /> is the customer success lead</>
        : 'no customer success lead',
      requester.timezone,
    ]
    : [
      requester.title,
      requester.department,
      requester.manager ? <>reports to <PersonLink id={requester.manager.id} /></> : null,
      requester.location,
    ];
  const ccNames = cc.map(person => person.name);

  return (
    <div className={cx('px-5 py-3 border-b space-y-3', t.border)}>
    <div className="flex items-center gap-3">
      <Avatar name={requester.name} size="xl" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {/* The requester is a person with a card — an employee from the
              directory or a customer's contact, whichever raised it. */}
          <p className={cx('font-medium truncate', t.text)}>
            <PersonLink id={requester.id} name={requester.name} />
          </p>
          <PersonStatusMark id={requester.id} />
          <Chip accent={hue} icon={requester.external ? Building2 : User}>
            {requester.external ? 'Customer' : 'Employee'}
          </Chip>
          {requester.vip && <Chip accent="amber" icon={Crown}>VIP</Chip>}
          {requester.external && requester.org?.healthScore === 'at_risk' && (
            <Chip accent="amber" icon={AlertTriangle}>Account at risk</Chip>
          )}
          {cc.length > 0 && (
            <Chip accent="gray" icon={Mail} title={ccNames.join(', ')}>
              {cc.map((person, i) => (
                <React.Fragment key={person.id}>
                  {i > 0 && (i === cc.length - 1 ? ' and ' : ', ')}
                  <PersonLink id={person.id} />
                </React.Fragment>
              ))}
              {cc.length === 1 ? ' is copied in' : ' are copied in'}
            </Chip>
          )}
        </div>
        <p className={cx('text-xs truncate', t.textMuted)}><DotLine parts={line} /></p>
      </div>
      <div className="text-right flex-shrink-0 hidden sm:block max-w-[13rem]">
        <p className={cx('text-xs truncate', t.textSecondary)}>{requester.email || 'No address on file'}</p>
        {requester.external && requester.org?.since && (
          <p className={cx('text-[11px] truncate', t.textMuted)}>{`Customer since ${fmtDate(requester.org.since)}`}</p>
        )}
      </div>
    </div>
    {/* The section's custom fields, after its built-in facts (W17.12). */}
    {children}
    </div>
  );
}

/* The right end of a time entry's one line (W17.10.16): chargeable as a switch,
 * then the line's own action. Both sit at an input's height so they line up
 * with the fields, whose labels sit above them. */
const LINE_HEIGHT = 'h-[38px] flex items-center flex-shrink-0';

function ChargeableSwitch({ checked, onChange, ariaLabel, title }) {
  return (
    <div className={cx(LINE_HEIGHT, 'px-1')}>
      <Toggle checked={checked} onChange={onChange} label="Chargeable" accent="emerald" ariaLabel={ariaLabel} title={title} />
    </div>
  );
}

function LineAction({ children }) {
  return <div className={cx(LINE_HEIGHT, 'gap-1.5')}>{children}</div>;
}

/**
 * THE TIME BAND — billable time, in the card.
 *
 * The composer is one row and the number comes from a PERSON, not a clock: a
 * timer produces the right figure only while somebody is watching it, and every
 * product that ships one ends up building the "are you sure about 71 hours"
 * repair — which is a human confirmation, which is this.
 *
 * Four rows decide whether an entry is chargeable and only one of them is
 * stored on it: the CONTRACT supplies the default, the COMPANY supplies nothing
 * on purpose (a second place to say the same thing is how two numbers come to
 * disagree), the TICKET may override, and the ENTRY — the judgment of the
 * person who did the work — always wins.
 *
 * EVERY NUMBER IN THIS BLOCK IS THIS TICKET'S. The monthly retainer sentence
 * that used to close it — "4h 10m of 10h included · 5h 50m left" — was the
 * COMPANY across all of its tickets: `coverageFor` filters `t.orgId === orgId`,
 * so on TKT-4809 it reported 250 chargeable minutes of which only 145 were this
 * ticket's and 105 were logged on TKT-4804 and TKT-4805. A ticket card is not
 * where you read a company's month. The Time desk row already says it per
 * company, and the contract record says the allowance.
 */
function TimeBlock({ ticket, data, meId, now, canWrite, onPatch }) {
  const { t, a } = useTheme();
  const entries = entriesFor(data, ticket.id);
  const totals = timeTotals(entries);
  const org = companyOf(data, ticket.orgId);

  const [dur, setDur] = useState(DEFAULT_DURATION);
  const [note, setNote] = useState('');
  const [who, setWho] = useState(meId);
  const [when, setWhen] = useState(() => localStamp(new Date(nowISO())));
  const [billable, setBillable] = useState(null);
  /* W17.10.12.2: one entry at a time is edited (a draft of its duration, note
   * and chargeable flag) or is being deleted (a two-step confirm on its row). */
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(null);
  const [reason, setReason] = useState('');
  const [deleting, setDeleting] = useState(null);

  const mins = parseDuration(dur);
  const at = `${when}:00`;
  const def = billableDefault(data, ticket, at);
  const charge = billable === null ? def.billable : billable;

  const reset = () => { setDur(DEFAULT_DURATION); setNote(''); setBillable(null); };

  const log = () => {
    if (!mins || !note.trim()) return;
    addTo('timeEntries', {
      id: uid('tme'),
      ticketId: ticket.id,
      personId: who || meId,
      minutes: mins,
      at,
      note: note.trim(),
      billable: charge,
      /* The agreement in force ON THE DAY THE WORK WAS DONE, which is not
       * always the one in force today — Fernbrook's contract starts after the
       * pre-sales help it does not cover. */
      contractId: def.contract?.id || null,
    });
    addTo('activity', {
      id: uid('act'),
      at: nowISO(),
      actorId: meId,
      verb: 'logged',
      targetType: 'ticket',
      targetId: ticket.id,
      targetLabel: joinDots([ticket.key, ticket.title]),
      detail: `${fmtMins(mins)} · ${charge ? 'chargeable' : 'not chargeable'} · ${note.trim()}`,
    });
    reset();
  };

  /* A reason is required when the person changing it did not write it, or when
   * the entry is old enough that nobody remembers the day it covers. */
  const needsReason = (entry) => {
    if (entry.personId !== meId) return true;
    const d = parseDate(entry.at);
    return !!d && (now.getTime() - d.getTime()) > 7 * 86400000;
  };

  const startEdit = (entry) => {
    setDeleting(null);
    setReason('');
    if (editing === entry.id) { setEditing(null); setDraft(null); return; }
    setEditing(entry.id);
    setDraft({ dur: fmtMins(entry.minutes), note: entry.note || '', billable: !!entry.billable });
  };
  const stopEdit = () => { setEditing(null); setDraft(null); setReason(''); };

  /* What the draft would change, and the one sentence that refuses it. */
  const draftOf = (entry) => {
    const minutes = parseDuration(draft?.dur);
    const text = String(draft?.note || '').trim();
    const changes = [];
    if (minutes && minutes !== entry.minutes) changes.push(`${fmtMins(entry.minutes)} → ${fmtMins(minutes)}`);
    if (text && text !== String(entry.note || '').trim()) changes.push('note edited');
    if (!!draft?.billable !== !!entry.billable) changes.push(draft.billable ? 'now chargeable' : 'now not chargeable');
    const problem = !minutes ? 'Enter a duration such as 45m or 1h 30m.'
      : !text ? 'A note is required.'
        : (needsReason(entry) && changes.length && !reason.trim()) ? 'A reason is required.' : null;
    return { minutes, text, changes, problem };
  };

  /* The entry and its activity line are one write. */
  const saveEdit = (entry) => {
    const d = draftOf(entry);
    if (d.problem || !d.changes.length) return;
    update(s => applyTimeEdit(s, entry.id, { minutes: d.minutes, note: d.text, billable: !!draft.billable, reason: reason.trim() }, {
      at: nowISO(), byId: meId, actId: uid('act'), who: personName(data, meId) || 'Someone', changes: d.changes,
    }));
    stopEdit();
  };

  /* A time entry belongs to nothing else, so the helper only removes it; the line stays in activity. */
  const removeEntry = (entry) => {
    deleteRecord('timeentry', entry.id);
    addTo('activity', {
      id: uid('act'), at: nowISO(), actorId: meId, verb: 'deleted',
      targetType: 'ticket', targetId: ticket.id,
      targetLabel: joinDots([ticket.key, ticket.title]),
      detail: `${personName(data, meId) || 'Someone'} deleted a time entry: ${fmtMins(entry.minutes)} · ${entry.note || 'no note'}`,
    });
    setDeleting(null);
  };

  return (
    <div className="px-5 py-4 space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <GroupLabel>Time</GroupLabel>
        <span className={cx('text-xs', t.textSecondary)}>
          {joinDots([
            `${totals.count} ${totals.count === 1 ? 'entry' : 'entries'}`,
            fmtMins(totals.logged),
            `${fmtMins(totals.chargeable)} chargeable`,
            /* The agreement is NAMED once, here (W17.10.16: the composer's
             * default note gave way to one line; its sentence is the
             * chargeable switch's tooltip). */
            def.contract ? `under ${def.contract.name}` : (org && org.id !== data.settings?.selfOrgId ? 'no agreement in force' : 'our own work'),
          ])}
        </span>
        <Divider className="flex-1" />
      </div>

      {entries.length === 0 ? (
        <p className={cx('text-xs', t.textMuted)}>
          Nothing has been logged against this ticket yet.
        </p>
      ) : (
        <div className={DENSITY.rowGap}>
          {entries.map(entry => {
            const named = entry.note || fmtMins(entry.minutes);
            const d = editing === entry.id && draft ? draftOf(entry) : null;
            return (
              <div key={entry.id}>
                <TimeEntryRow
                  entry={entry}
                  data={data}
                  action={!canWrite ? null : deleting === entry.id ? (
                    /* A small two-step confirm on the row — the typed confirmation is for whole records. */
                    <span className="flex items-center gap-1.5" role="group" aria-label="Confirm delete">
                      <span className={cx('text-xs', t.text)}>{`Delete ${fmtMins(entry.minutes)}?`}</span>
                      <Button variant="outline" size="xs" onClick={() => setDeleting(null)}>Keep</Button>
                      <Button variant="solid" accent="red" size="xs" icon={Trash2} onClick={() => removeEntry(entry)}>Delete entry</Button>
                    </span>
                  ) : (
                    <span className="flex items-center gap-0.5">
                      <Button variant="ghost" size="xs" icon={PencilLine} aria-label={`Edit time entry: ${named}`} title="Edit this entry"
                        aria-pressed={editing === entry.id} onClick={() => startEdit(entry)}>
                        Edit
                      </Button>
                      <Button variant="ghost" size="xs" icon={Trash2} aria-label={`Delete time entry: ${named}`} title="Delete this entry"
                        onClick={() => { stopEdit(); setDeleting(entry.id); }}>
                        Delete
                      </Button>
                    </span>
                  )}
                />
                {d && (
                  <div className={cx('mt-1.5 ml-4 p-3 rounded-xl border space-y-2', t.bgSubtle, t.borderLight)}>
                    {/* W17.10.16 (E3): ONE line — the fields, chargeable as a
                     * switch at the right end, then Save and Cancel. The reason
                     * takes a second line only when it is required. */}
                    <div className="flex flex-wrap items-end gap-2">
                      <Field label="Duration" className="w-24">
                        <Input accent="rose" aria-label="Duration" className="font-mono" value={draft.dur} autoFocus
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => setDraft(x => ({ ...x, dur: e.target.value }))} />
                      </Field>
                      <Field label="Note" className="flex-1 min-w-[12rem]" required>
                        <Input accent="rose" aria-label="Note" value={draft.note}
                          onChange={(e) => setDraft(x => ({ ...x, note: e.target.value }))} />
                      </Field>
                      <ChargeableSwitch checked={!!draft.billable} ariaLabel="Entry chargeable"
                        onChange={(v) => setDraft(x => ({ ...x, billable: v }))} />
                      <LineAction>
                        <Button variant="solid" accent="rose" size="sm" disabled={!!d.problem || !d.changes.length} onClick={() => saveEdit(entry)}>
                          Save entry
                        </Button>
                        <Button variant="ghost" size="sm" onClick={stopEdit}>Cancel</Button>
                      </LineAction>
                    </div>
                    {needsReason(entry) && (
                      <Field
                        label="Reason"
                        required
                        hint={entry.personId !== meId
                          ? `${personName(data, entry.personId) || 'Someone else'} logged this, so a change needs a reason.`
                          : 'This entry is more than seven days old, so a change needs a reason.'}
                      >
                        <Input
                          accent="rose"
                          aria-label="Reason"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Why is this changing?"
                        />
                      </Field>
                    )}
                    {d.problem && <p role="alert" className={cx('text-xs', t.textSecondary)}>{d.problem}</p>}
                    {entry.billableReason && (
                      <p className={cx('text-[11px]', t.textMuted)}>{`Last reason given: ${entry.billableReason}`}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!canWrite ? (
        /* The refusal is this block's to state; the GRANT BEHIND IT — the rung,
         * and who to ask to raise it — is stated once at the top of the card,
         * next to the AccessChip that shows it. This banner used to repeat that
         * whole sentence and the conversation banner repeated it a third time,
         * so one read-only ticket said the same thing three times.
         * `test/render-check.js` asserts this title on tkt-4808. */
        <Banner accent="amber" icon={Lock} title="Time cannot be logged against this company" />
      ) : (
        <Card className={DENSITY.cardPad}>
          {/* W17.10.16 (E3): ONE line — the fields, chargeable as a switch at
           * the right end, then Log. Where the default came from is the
           * switch's tooltip, and the agreement is named in the Time line above. */}
          <div className="flex flex-wrap items-end gap-2">
            <Field label="When" className="w-[13.25rem]">
              <Input accent="rose" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            <Field label="Who did it" className="w-36">
              <PeoplePicker
                label="Who did it"
                /* A lead logging an agent's Saturday night is the normal case in
                 * a support team, so the actor is a field and not the signed-in
                 * user — and the list has to include whoever already worked it. */
                people={pickablePeople(data, [ticket.assigneeId, meId, ...entries.map(e => e.personId)], [who])}
                value={who}
                onChange={setWho}
                allowNone={false}
              />
            </Field>
            <Field label="Note" className="flex-1 min-w-[6rem]" required>
              <Input
                accent="rose"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What it was for"
                aria-label="Say what this time was for"
              />
            </Field>
            <ChargeableSwitch checked={charge} ariaLabel="Chargeable" onChange={setBillable}
              title={billable === null
                ? `Default: ${def.billable ? 'chargeable' : 'not chargeable'} · ${def.why}`
                : `You chose this · the default was ${def.billable ? 'chargeable' : 'not chargeable'}, ${def.why}`} />
            {/* The amount and the button that logs it are one control. */}
            <LineAction>
              <span className={cx('inline-flex items-center rounded-xl border p-[2px] gap-1.5', t.raised, a('rose').ringWithin)}>
                <DurationStepper value={dur} onChange={setDur} />
                <Button
                  variant="grad" size="sm"
                  module={MODULE}
                  disabled={!mins || !note.trim()}
                  onClick={log}
                >
                  Log time
                </Button>
              </span>
            </LineAction>
          </div>
        </Card>
      )}

      <CustomFieldSlot kind="ticket" record={ticket} sectionId="time" accent="rose"
        onChange={canWrite ? onPatch : undefined} />
    </div>
  );
}

/** What the time control starts at, and goes back to once an entry is logged. */
const DEFAULT_DURATION = '30m';
const DURATION_STEP = 15;

/** The next quarter hour up or down, never below one. Text that is not a time starts over at the default. */
function stepDuration(text, dir) {
  const mins = parseDuration(text);
  if (mins == null) return DEFAULT_DURATION;
  if (dir < 0 && mins > 0 && mins <= DURATION_STEP) return text;   // nothing lower to step to
  const next = dir > 0
    ? (Math.floor(mins / DURATION_STEP) + 1) * DURATION_STEP
    : (Math.ceil(mins / DURATION_STEP) - 1) * DURATION_STEP;
  return fmtMins(Math.max(DURATION_STEP, next));
}

/**
 * How long it took: type it (`45m`, `1:30`, `.75h`) or step it by a quarter
 * hour, with the two arrows or the arrow keys. It has no surface of its own; it
 * sits inside the raised control that also holds the Log button.
 */
function DurationStepper({ value, onChange }) {
  const { t, a } = useTheme();
  const mins = parseDuration(value);
  const bad = !mins;
  const step = (dir) => onChange(stepDuration(value, dir));
  const arrow = cx('w-6 h-[15px] rounded flex items-center justify-center', t.bgHover, t.focus, t.textSecondary, 'disabled:opacity-40 disabled:pointer-events-none');
  return (
    <span className="inline-flex items-center gap-0.5 pl-2.5">
      <input
        aria-label="Duration"
        aria-invalid={bad}
        title={bad ? 'Type a time such as 45m, 1:30 or 1h 30m' : 'Arrow keys change it by 15 minutes'}
        value={value}
        /* It opens filled in, so coming to it selects what is there: typing replaces it, and a
           second press puts the cursor inside. */
        onFocus={(e) => e.currentTarget.select()}
        onMouseDown={(e) => { if (document.activeElement !== e.currentTarget) { e.preventDefault(); e.currentTarget.focus(); } }}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
          e.preventDefault();
          step(e.key === 'ArrowUp' ? 1 : -1);
        }}
        style={{ width: `${Math.max(3, value.length) + 1}ch` }}
        className={cx('bg-transparent outline-none text-sm font-semibold tabular-nums', bad && value.trim() ? a('red').fg : t.text)}
      />
      <span className="inline-flex flex-col">
        <button type="button" aria-label="15 minutes more" title="15 minutes more" onClick={() => step(1)} className={arrow}>
          <ChevronUp size={ICON.sm} aria-hidden="true" />
        </button>
        <button type="button" aria-label="15 minutes less" title="15 minutes less" onClick={() => step(-1)}
          disabled={!bad && mins <= DURATION_STEP} className={arrow}>
          <ChevronDown size={ICON.sm} aria-hidden="true" />
        </button>
      </span>
    </span>
  );
}

/** A datetime-local value on the demo clock, in local time. */
function localStamp(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/**
 * How one linked ASSET is drawn and where it opens.
 *
 * The estate is two entities on two tabs: a unit is named by its tag and its
 * model, a licence by its product and its vendor, and neither carries a `title`
 * or a `name`. Reading `record.title` would have printed the raw id
 * `ast-lt-0171` at the reader, which is the trap the catalog's asset rows fell
 * into.
 */
function assetView(asset, models) {
  const software = asset?.kind === 'software';
  const model = software ? null : (models || []).find(m => m.id === asset?.modelId) || null;
  return {
    label: software ? 'Software' : 'Hardware',
    accent: entityHue(software ? 'software' : 'hardware'),
    icon: software ? Key : Monitor,
    tab: software ? 'software' : 'hardware',
    title: software
      ? joinDots([asset?.product, asset?.vendor])
      : joinDots([asset?.assetTag, model ? `${model.manufacturer} ${model.name}` : null]),
  };
}

/**
 * WHAT ELSE THIS RECORD IS TIED TO — and every row is a link that opens IN THE
 * FRAME. A problem, a change, an approval, an asset, a task or another ticket
 * opens as its own card where this one was, and the frame's back link returns.
 * Five of these six used to `navigate()` to the record's module, where Close
 * did not come back (audit 2026-11-27, §4.1).
 *
 * It draws rows and no heading: the ticket card heads this block the way it
 * heads Conversation and Time — a GroupLabel and a rule.
 */
function LinkedItems({ links, data }) {
  const list = links || [];
  if (!list.length) return null;

  const resolve = (link) => {
    if (link.type === 'problem') return (data.problems || []).find(p => p.id === link.id);
    if (link.type === 'change') return (data.changes || []).find(c => c.id === link.id);
    if (link.type === 'ticket') return (data.tickets || []).find(x => x.id === link.id);
    if (link.type === 'approval') return (data.approvals || []).find(x => x.id === link.id);
    if (link.type === 'task') return (data.tasks || []).find(x => x.id === link.id);
    if (link.type === 'asset') return (data.assets || []).find(x => x.id === link.id);
    if (link.type === 'contract') return (data.contracts || []).find(x => x.id === link.id);
    return null;
  };

  return (
    <div className={DENSITY.rowGap}>
      {list.map((link, i) => {
        const meta = LINK_META[link.type] || null;
        const record = meta ? resolve(link) : null;

        /* A link this view cannot open used to be drawn with the ticket icon,
         * the "Ticket" label and the rose accent, and then navigated to a
         * route that resolved nothing — a dead row wearing a live record's
         * clothes. It now says which half is missing and does not click. */
        if (!meta || !record) {
          return (
            <ListRow
              key={`${link.type}-${link.id}-${i}`}
              accent="red"
              icon={AlertTriangle}
              alert
              title={link.id}
              subtitle={meta
                ? `${meta.label} is not in this workspace`
                : `Link type "${link.type}" has no reader here`}
            />
          );
        }

        const view = link.type === 'asset' ? assetView(record, data.assetModels) : null;
        const typeLabel = view?.label || meta.label;
        const label = view?.title || record.title || record.subject || record.name || link.id;
        const keyLabel = record.key || record.assetTag || null;
        /* HOW IT IS DOING. Most records say it in `status`; an approval says it
         * in `state`, and has a stage. Reading `status` off one found nothing,
         * so the row fell back to its own type and printed "Approval" beside
         * "Approval" — the one linked record whose standing decides whether
         * the ticket can move, and the only one that did not show it. */
        const standing = link.type === 'approval' ? record.state : record.status;
        const stages = link.type === 'approval' ? (record.stages || []) : [];
        const stageNote = stages.length && record.state === 'awaiting'
          ? `stage ${Math.min((Number(record.currentStage) || 0) + 1, stages.length)} of ${stages.length}${stages[record.currentStage]?.name ? `, ${stages[record.currentStage].name}` : ''}`
          : null;
        return (
          <ListRow
            key={`${link.type}-${link.id}-${i}`}
            accent={view?.accent || meta.accent}
            icon={view?.icon || meta.icon}
            title={label}
            /* No status in the subtitle: `meta` already draws it as a pill, and
             * "Problem · PRB-204 · Resolved" beside a Resolved pill is the word
             * twice on one row. The subtitle says WHAT it is; the pill says HOW
             * IT IS DOING. */
            subtitle={joinDots([typeLabel, keyLabel, stageNote])}
            onClick={() => openCard(meta.card, link.id)}
            meta={standing ? <StatusPill status={standing} /> : <Chip accent={view?.accent || meta.accent}>{typeLabel}</Chip>}
          />
        );
      })}
    </div>
  );
}

/** The catalog is a tree; a ticket names one node inside it by id. */
function findCatalogNode(nodes, id) {
  if (!id) return null;
  for (const n of nodes || []) {
    if (n.id === id) return n;
    const hit = findCatalogNode(n.children, id);
    if (hit) return hit;
  }
  return null;
}

/**
 * THE ATOMS FILED UNDER THIS TICKET'S CATALOG ADDRESS — on demand, never asserted.
 *
 * `ticket.catalogItemId` is the item the requester picked on the way in, and
 * that item's `knowledgeIds` are the same atoms the help centre deflects with
 * and the course teaches from. They are referenced by id and never copied onto
 * the ticket — one atom, one id, three readers.
 *
 * THIS WAS AN ALWAYS-OPEN "What we already know" SECTION AND IT WAS WRONG TWICE.
 * A catalog address records how the request got IN; it is a routing fact, and a
 * routing fact is not an answer. TKT-4809 is "Quarterly access review export is
 * missing deactivated users" and is addressed to `cat-i-storefront-setup`, so
 * the section asserted "Launch your first Northwind storefront" at an agent
 * working a compliance export defect. The address is not even malformed — that
 * item does declare `sf-storefront-bug` — so no amount of seed hygiene repairs
 * it: 18 tickets share only 7 items, and "Set up your storefront" alone carries
 * six unrelated ones. Second, the portal already offered these exact atoms to
 * the requester at intake and they filed anyway, so the section re-showed the
 * agent a deflection that had already failed.
 *
 * What survives is the one moment the atoms are worth having: you are writing
 * a reply and want to send someone a link. So it is a control beside the
 * composer, closed until asked, and it says whose question it is answering.
 */
function IntakeAnswers({ ticket, data }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const item = findCatalogNode(data.catalog, ticket.catalogItemId);
  const atoms = (item?.knowledgeIds || [])
    .map(id => ({ id, atom: (data.knowledge || []).find(k => k.id === id) || null }))
    .filter(x => x.atom);
  if (!item || !atoms.length) return null;

  return (
    <div className="relative flex">
      <FilterPill
        icon={BookOpen}
        label={`${atoms.length} ${atoms.length === 1 ? 'answer' : 'answers'} filed under ${item.name}`}
        open={open}
        onClick={() => setOpen(o => !o)}
      />
      <Menu open={open} onClose={() => setOpen(false)} width="w-96">
        <MenuLabel>Filed under the item the requester picked on the way in</MenuLabel>
        {atoms.map(({ id, atom }) => (
          <MenuItem
            key={id}
            icon={atom.format === 'guide' ? LayoutGrid : BookOpen}
            label={atom.title}
            hint={atom.summary}
            /* The atom, by id, in the frame — the same card the catalog and
               the course open. It used to leave for the Knowledge page. */
            onClick={() => { setOpen(false); openCard('knowledge', id); }}
          />
        ))}
        <div className={cx('px-3 pb-2 pt-1 text-[11px] leading-relaxed', t.textMuted)}>
          These answer the catalog item, not the problem described below — and the
          requester was already shown them at intake.
        </div>
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * Assignments a rule could not make (W17.3)
 *
 * A rule that names someone who has left assigns nobody, and the intake door
 * that ran it writes one activity line per skip (`notAssignedLines`, from
 * src/lib/rules.js — the portal today). The card reads those lines from
 * `activity`, the one source, and prints them as system lines in the
 * conversation, right after the opening message, because that is when they
 * happened. The rule trace stored on the ticket is deliberately not read: two sources would be
 * two answers.
 * ==================================================================== */

/* Collection only, filtered in render (the same reason PersonLink gives). */
const selectActivity = s => s.activity;
/* The shape of notAssignedSentence(): "<name> was not assigned … Rule “…” named them; it is left unassigned." */
const NOT_ASSIGNED = /\bwas not assigned\b[\s\S]*\bit is left unassigned\.$/;
/* The shape of keptSentence() (W17.15): "Rule “…” would have sent this to …; …, set when the ticket was created, was kept."
 * A choice made by hand that a rule asked to change, said in the same place. */
const KEPT = /^Rule “[^”]*” would have (?:sent|assigned) this to [\s\S]*, set when the ticket was created, was kept\.$/;

function SkippedAssignments({ ticketId, now }) {
  const { t } = useTheme();
  const activity = useStore(selectActivity);
  const lines = (activity || [])
    .filter(e => e && e.targetType === 'ticket' && e.targetId === ticketId
      && (NOT_ASSIGNED.test(String(e.detail || '')) || KEPT.test(String(e.detail || ''))))
    .sort((x, y) => String(x.at).localeCompare(String(y.at)));
  if (!lines.length) return null;
  return (
    <div className="space-y-1.5" data-relayhq-system-lines="not-assigned">
      {lines.map(e => (
        <p key={e.id || `${e.at}-${e.detail}`} className={cx('flex items-start gap-1.5 text-xs', t.textSecondary)}>
          {KEPT.test(String(e.detail || ''))
            ? <Check size={ICON.base} className={cx('flex-shrink-0 mt-0.5', t.textMuted)} />
            : <UserX size={ICON.base} className={cx('flex-shrink-0 mt-0.5', t.textMuted)} />}
          <span className="min-w-0">
            {e.detail}
            {e.at && <span className={t.textMuted}>{` · ${fmtStamp(e.at, now)}`}</span>}
          </span>
        </p>
      ))}
    </div>
  );
}

/** One title or description edit, said as a system line in the conversation (W17.10.12.2). */
function EditLine({ entry, now }) {
  const { t } = useTheme();
  return (
    <p className={cx('flex items-start gap-1.5 text-xs', t.textSecondary)} data-relayhq-system-lines="edit">
      <PencilLine size={ICON.base} className={cx('flex-shrink-0 mt-0.5', t.textMuted)} />
      <span className="min-w-0">
        {entry.detail}
        {entry.at && <span className={t.textMuted}>{` · ${fmtStamp(entry.at, now)}`}</span>}
      </span>
    </p>
  );
}

function CommentBubble({ comment, data, now }) {
  const { t, a } = useTheme();
  const author = findPerson(data, comment.authorId);
  const internal = !!comment.internal;
  const c = a(internal ? 'amber' : 'gray');
  return (
    <div className={cx('rounded-xl border p-3', internal ? cx(c.soft, c.border) : cx(t.bgCard, t.borderLight))}>
      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
        <Avatar name={author?.name || 'Unknown'} size="md" />
        <PersonLink id={comment.authorId} name={author?.name || 'Unknown author'} className="text-sm font-medium" />
        <PersonStatusMark person={author} />
        {/* D11: only an internal note is marked. A reply is public by default,
            and the requester band above already says Customer once. */}
        {internal && <Chip accent="amber" icon={Lock}>Internal note</Chip>}
        <span className={cx('text-xs ml-auto', t.textMuted)}>{fmtStamp(comment.at, now)}</span>
      </div>
      <p className={cx('text-sm leading-relaxed whitespace-pre-wrap', internal ? t.textSecondary : t.text)}>
        {comment.body}
      </p>
    </div>
  );
}

function Composer({ onSend, accent = 'rose' }) {
  const { t } = useTheme();
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);
  // The DS Textarea does not expose a ref; hold the wrapper and query it, as
  // SlashEditor does, rather than add a primitive.
  const wrapRef = useRef(null);
  /* Choosing who the message is for is the start of writing it, so the cursor
   * goes to the box. An internal note used to cost four clicks from the list —
   * row, tile, box, send — and the third was only ever a way to start typing. */
  const choose = (v) => {
    setInternal(v === 'internal');
    window.requestAnimationFrame(() => wrapRef.current?.querySelector('textarea')?.focus());
  };
  const send = () => {
    if (!body.trim()) return;
    onSend(body.trim(), internal);
    setBody('');
  };
  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-2')}>
      <div className="flex items-center justify-between gap-2">
        <SubTabs
          inline
          value={internal ? 'internal' : 'public'}
          onChange={choose}
          items={[
            { value: 'public', label: 'Public reply', icon: Globe, accent: 'emerald' },
            { value: 'internal', label: 'Internal note', icon: Lock, accent: 'amber' },
          ]}
        />
        <span className={cx('text-xs', t.textMuted)}>{internal ? 'Staff only' : 'The requester sees this'}</span>
      </div>
      <div ref={wrapRef}>
        <Textarea
          rows={3}
          accent={internal ? 'amber' : accent}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          /* ⌘↵ / Ctrl↵ sends, as it does in every mail client — the hands are
             already on the keys, and the button is often below the fold of a
             long thread. */
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); send(); } }}
          placeholder={internal ? 'What should the next person know?' : 'Write a reply the requester will read…'}
        />
      </div>
      <div className="flex items-center justify-end gap-2">
        <span className={cx('text-[11px]', t.textMuted)}>⌘↵ sends</span>
        <Button
          variant="solid"
          accent={internal ? 'amber' : accent}
          icon={Send}
          disabled={!body.trim()}
          onClick={send}
        >
          {internal ? 'Add note' : 'Send reply'}
        </Button>
      </div>
    </Card>
  );
}

/**
 * A dropdown whose options are a compact tile grid rather than a native select.
 *
 * THE VALUE IS THE CONTROL (D24, Phil 2026-12-11: "having them in two separate
 * places is redundant"). This reverses the earlier rule, under which
 * `pillLabel` made the closed pill name the ACTION ("Change status") because
 * the value was printed as a chip one row above. Now `valueName` makes the
 * closed pill a ValuePill: the current value in its own colour, named
 * "Status: Open — change", and the card prints no separate chip for it. An
 * empty value shows `emptyLabel` ("Choose a queue"). `pillLabel` remains for a
 * picker that genuinely names an action; left unset with no `valueName`, the
 * pill reads its own value as before.
 */
function TilePicker({ label, icon, value, options, onChange, columns = 3, accent = 'purple', width = 'w-72', pillLabel, note, valueName, emptyLabel }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.value === value);
  return (
    <div className="relative">
      {valueName && current ? (
        <ValuePill name={valueName} label={current.label} icon={current.icon} dot={current.dot} mark={current.mark}
          hue={current.pillHue} filled={current.fill} open={open} onClick={() => setOpen(o => !o)} />
      ) : (
        <FilterPill
          icon={icon}
          label={pillLabel || (valueName ? emptyLabel || label : current?.label || label)}
          active={!pillLabel && !valueName && !!current}
          open={open}
          onClick={() => setOpen(o => !o)}
        />
      )}
      <Menu open={open} onClose={() => setOpen(false)} width={width}>
        <MenuLabel>{label}</MenuLabel>
        <div className="p-2">
          <TileGroup
            value={value}
            onChange={(v) => { onChange(v); setOpen(false); }}
            options={options}
            columns={columns}
            accent={accent}
          />
          {note && <p className={cx('text-[11px] mt-2', t.textMuted)}>{note}</p>}
        </div>
      </Menu>
    </div>
  );
}

function PeoplePicker({ label, people, value, onChange, allowNone = true, pillLabel, align }) {
  const [open, setOpen] = useState(false);
  const current = people.find(p => p.id === value);
  return (
    <div className="relative">
      <FilterPill
        icon={User}
        label={pillLabel || current?.name || 'Unassigned'}
        active={!pillLabel && !!current}
        open={open}
        onClick={() => setOpen(o => !o)}
        className="py-2"   /* the height of the inputs it stands beside */
      />
      <Menu open={open} onClose={() => setOpen(false)} width="w-64" align={align}>
        <MenuLabel>{label}</MenuLabel>
        {allowNone && (
          <MenuItem label="Unassigned" hint="Stays in the queue" selected={!value} onClick={() => { onChange(null); setOpen(false); }} />
        )}
        {people.map(p => (
          <MenuItem
            key={p.id}
            label={p.name}
            hint={joinDots([p.title, p.department])}
            selected={value === p.id}
            onClick={() => { onChange(p.id); setOpen(false); }}
          />
        ))}
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * Ticket detail
 * ==================================================================== */

/**
 * The ticket card, as the card frame mounts it: `?card=ticket:<id>` over any
 * page. It finds its own record — by id, or by key, because a pasted link is as
 * likely to say TKT-4804 as tkt-4804 — and says so when there is none.
 */
export function TicketCard({ id, onClose }) {
  const data = useDeskData();
  const ticket = (data.tickets || []).find(x => x.id === id || x.key === id) || null;
  if (!ticket) return <CardMissing kind="ticket" id={id} />;
  return <TicketModal ticket={ticket} data={data} meId={data.currentUser?.id || null} now={NOW} onClose={onClose} />;
}

function TicketModal({ ticket, data, meId, now, onClose }) {
  const { t } = useTheme();
  const multiCompany = useMultiCompany();
  const requester = resolveRequester(data, ticket);
  const sla = slaFor(ticket, data.slaPolicies, data.organizations, now);
  const queue = (data.queues || []).find(q => q.id === ticket.queueId) || null;
  const org = companyOf(data, ticket.orgId);
  const access = accessFor(data, ticket.orgId, 'ticket');
  /* The grant is the client's consent and it reads both ways: a company that
   * shares its tickets at Read is a company whose tickets we open and do not
   * work. Every write on this card goes through it. */
  const canWork = GRANT_RANK[access.level] >= GRANT_RANK.work;
  const comments = [...(ticket.comments || [])].sort(
    (a, b) => (parseDate(a.at)?.getTime() || 0) - (parseDate(b.at)?.getTime() || 0),
  );
  const granter = (data.contacts || []).find(c => c.id === access.by);

  const source = SOURCE_META[ticket.source] || { label: ticket.source || 'Unknown', icon: MonitorSmartphone };
  const subform = (data.subforms || []).find(s => s.id === ticket.subformId) || null;
  const item = findCatalogNode(data.catalog, ticket.catalogItemId);
  const cc = (ticket.cc || []).map(id => findPerson(data, id)).filter(Boolean);
  const links = ticket.links || [];
  /* The requester already wears the VIP crown one block down; the literal
   * label `vip` on the same card is the same word twice. */
  const labels = (ticket.labels || []).filter(l => !(requester.vip && String(l).toLowerCase() === 'vip'));
  /* HOW THIS ONE MESSAGE ARRIVED — the request form it came in on and the
   * catalog item it was raised against. Both are stated nowhere else on the
   * card and neither is worth a cell of its own; together they are the one
   * sentence that says how the ticket got its shape. */
  /* D12: said as two labelled facts, not a sentence. */
  const intake = subform && item
    ? `Form: ${subform.name} · Item: ${item.name}`
    : subform ? `Form: ${subform.name}`
      : item ? `Item: ${item.name}` : null;

  /* THE DESCRIPTION AND THE FIRST COMMENT ARE ONE UTTERANCE. On all 23 seeded
   * tickets the first comment carries the requester's own id and the ticket's
   * exact `createdAt`, so the thread opened with the same avatar, the same
   * name, the same Customer chip and the same 8:55 AM twice, back to back —
   * two bubbles, one speaker, one instant. The bodies differ on 22 of the 23,
   * so neither half can be dropped; they are drawn under one byline. */
  const opener = comments[0]
    && comments[0].authorId === requester.id
    && comments[0].at === ticket.createdAt
    ? comments[0]
    : null;
  const thread = opener ? comments.slice(1) : comments;

  const patch = (fields) => patchIn('tickets', ticket.id, { ...fields, updatedAt: now.toISOString() });

  /* W17.10.12.2: THE TITLE AND THE DESCRIPTION EDIT IN PLACE, AND SAY SO. The
   * description is what the requester wrote, so an edit never passes silently:
   * the ticket and its activity line are one write, and the line — who, when,
   * and for the title from what to what — is drawn in the conversation where
   * it happened. The first comment, the requester's own message, is never
   * touched. */
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const titleRefused = useRef(false);
  const editText = (field, to) => {
    const at = nowISO();
    const who = personName(data, meId) || 'Someone';
    update(s => {
      const current = (s.tickets || []).find(x => x.id === ticket.id);
      if (!current) return s;
      const from = current[field] || '';
      if ((to || '') === from) return s;
      return {
        ...s,
        tickets: s.tickets.map(x => (x.id === ticket.id ? { ...x, [field]: to, updatedAt: at } : x)),
        activity: [...(s.activity || []), {
          id: uid('act'), at, actorId: meId, verb: 'updated',
          targetType: 'ticket', targetId: ticket.id,
          targetLabel: joinDots([current.key, field === 'title' ? to : current.title]),
          edit: field, from, to,
          detail: field === 'title'
            ? `${who} changed the title from “${from}” to “${to}”.`
            : `${who} edited the description.`,
        }],
      };
    });
  };
  const edits = (useStore(selectActivity) || [])
    .filter(e => e && e.targetType === 'ticket' && e.targetId === ticket.id && (e.edit === 'title' || e.edit === 'description'));
  const describedEdited = edits.some(e => e.edit === 'description');
  /* Labels: the words already in use on tickets are offered; a new one is typed. */
  const allTickets = data.tickets || [];
  const addedLabels = useStore(s => s.settings?.lists?.ticketlabel);
  /* The managed list (W17.10.12.3): the labels on tickets, plus any added on Configuration › Workspace. */
  const labelsInUse = useMemo(() => [...new Set([...allTickets.flatMap(x => x.labels || []), ...(addedLabels || [])])], [allTickets, addedLabels]);
  const hiddenLabels = (ticket.labels || []).filter(l => !labels.includes(l));

  /* W17.17: a required custom field left empty holds the ticket open. Resolve and the
   * status menu stay as they are; a press changes nothing and the line names the field. */
  const closeCheck = useCloseBlock('ticket', ticket);

  /* Status goes through here rather than through `patch`, because a status
   * change is the only thing that starts and stops the resolution clock, and
   * the clock reads `resolvedAt`. Resolving stamps it; reopening clears it, or
   * a ticket that is running again stays stopped to the SLA. Moving from
   * resolved to closed keeps the original stamp — closing is filing, not
   * resolving a second time. */
  const setStatus = (status) => {
    const stopping = DONE_GROUPS.includes(statusMeta(status).group);
    /* A required custom field left empty stops staff resolving or closing it
     * (W17.12). Every route — Resolve, Resolved or Closed in the menu — comes
     * through here; the press is refused and the card's line answers it (W17.17). */
    if (stopping && !DONE_GROUPS.includes(statusMeta(ticket.status).group) && !closeCheck.tryClose()) return;
    patchIn('tickets', ticket.id, (current) => ({
      status,
      resolvedAt: stopping ? (current.resolvedAt || now.toISOString()) : null,
      updatedAt: now.toISOString(),
    }));
  };

  const addComment = (body, internal) => {
    const at = now.toISOString();
    patchIn('tickets', ticket.id, (current) => ({
      comments: [...(current.comments || []), { id: uid('cmt'), authorId: meId, body, internal, at }],
      firstResponseAt: current.firstResponseAt || (internal ? current.firstResponseAt : at),
      updatedAt: at,
    }));
  };

  const createLinkedTask = () => {
    const id = uid('tsk');
    addTo('tasks', {
      id,
      projectId: null,
      parentId: null,
      /* The labour is the operator's even when the engagement is the client's,
       * so a task raised off a client ticket lands on our own books. */
      orgId: data.settings?.selfOrgId || null,
      title: `Follow-up for ${ticket.key || ticket.id}: ${ticket.title}`,
      description: `> Raised from ${ticket.key || ticket.id}\n\n[ ] Reproduce the reported behavior\n[ ] Agree the fix with the requester`,
      status: 'todo',
      priority: ticket.priority,
      assigneeId: meId,
      createdById: meId,
      watcherIds: [],
      tags: ['from-ticket'],
      startDate: null,
      dueDate: null,
      completedAt: null,
      checklists: [],
      dependencies: [],
      links: [{ type: 'ticket', id: ticket.id }],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    patchIn('tickets', ticket.id, (current) => ({
      links: [...(current.links || []), { type: 'task', id }],
      updatedAt: now.toISOString(),
    }));
    /* The new task opens where the ticket was; the frame's back link returns. */
    openCard('task', id);
  };

  const done = DONE_GROUPS.includes(statusMeta(ticket.status).group);

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="rose"
      size="modalXl"
      icon={Inbox}
      title={ticket.title}
      titleEditor={canWork && editingTitle ? (
        <CommitInput label="Title" hideLabel required autoFocus selectOnFocus accent="rose" value={ticket.title}
          onRefuse={(why) => { titleRefused.current = !!why; }}
          onCommit={(v) => { editText('title', v); setEditingTitle(false); }} />
      ) : null}
      headerAside={canWork ? (
        <EditToggle editing={editingTitle} label="Edit title"
          onToggle={() => { if (editingTitle && titleRefused.current) return; setEditingTitle(v => !v); }} />
      ) : null}
      /* THE CONDENSED TOP. Key, company, queue, how it arrived, when it
         opened — everything that merely identifies the ticket, in one line
         that lives in the `flex-shrink-0` header and so is still on screen at
         the bottom of a long thread. Nothing below may say any of it again. */
      subtitle={joinDots([
        ticket.key,
        /* One company on the desk: our own name on our own ticket says nothing.
         * A customer's ticket always names the customer's organisation. */
        multiCompany || !access.self ? org?.name : null,
        /* D24: the queue dropdown in the band shows it for someone who can work the ticket. */
        canWork ? null : queue?.name || 'General queue',
        `via ${source.label.toLowerCase()}`,
        `opened ${fmtStamp(ticket.createdAt, now)}`,
      ])}
      bodyClassName="p-0"
      footer={
        <>
          {/* D13: no SLA badge here — the SLA line under the controls already
              says Breached (or how it stands), once. */}
          <div className="flex items-center gap-2 min-w-0">
            <span className={cx('text-xs truncate', t.textMuted)}>Updated {fmtStamp(ticket.updatedAt, now)}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Close</Button>
            {/* ONE DECISION IN THE FOOTER. Everything else on this card is a
                property, a message or a fact. */}
            {!canWork ? (
              <Chip accent="gray" icon={Lock}>Read only</Chip>
            ) : done ? (
              <Button variant="outline" accent="rose" icon={Play} onClick={() => setStatus('open')}>
                Reopen ticket
              </Button>
            ) : (
              <Button variant="grad" module={MODULE} icon={Check} onClick={() => setStatus('resolved')}>
                Resolve ticket
              </Button>
            )}
          </div>
        </>
      }
    >
      {/* ---------- 1 · WHERE IT STANDS ----------
          State and permission. THE VALUE IS THE CONTROL (D24): for someone who
          can work the ticket, status, priority and queue are each shown once, as
          a dropdown showing the current value — no chip above a "Change …"
          button. The record type is the rose Inbox tile in the header and the
          key and company are in the subtitle. A reader who cannot work it keeps
          the read-only chips and the one sentence about the grant. */}
      <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>
        <div className="flex items-center gap-2 flex-wrap">
          {canWork ? (
            <>
              <TilePicker
                label="Status"
                valueName="Status"
                icon={Target}
                value={ticket.status}
                onChange={setStatus}
                columns={3}
                accent="rose"
                options={['open', 'in_progress', 'pending', 'on_hold', 'resolved', 'closed']
                  .map(s => ({
                    value: s, label: statusMeta(s).label, accent: statusMeta(s).hue, icon: Target,
                    dot: true, mark: statusMeta(s).mark, pillHue: statusMeta(s).hue, fill: true,
                  }))}
              />
              <TilePicker
                label="Priority"
                valueName="Priority"
                icon={Filter}
                value={ticket.priority}
                onChange={(v) => patch({ priority: v })}
                columns={4}
                accent="rose"
                width="w-80"
                options={Object.keys(PRIORITY).map(p => ({
                  value: p, label: PRIORITY[p].label, accent: PRIORITY[p].hue, icon: PRIORITY[p].icon,
                  pillHue: PRIORITY[p].hue, fill: true,
                }))}
              />
              <TilePicker
                label="Queue"
                valueName="Queue"
                emptyLabel="Choose a queue"
                icon={Inbox}
                value={ticket.queueId}
                onChange={(v) => patch({ queueId: v })}
                columns={2}
                accent="rose"
                width="w-80"
                options={(data.queues || []).map(q => ({ value: q.id, label: q.name, accent: q.hue || 'gray', icon: Inbox }))}
              />
            </>
          ) : (
            <>
              <StatusPill status={ticket.status} />
              <PriorityFlag priority={ticket.priority} />
            </>
          )}
          {/* Who has it, as one control beside the queue: the name opens the
              person's card, the chevron reassigns (Unassigned is in its menu). */}
          <AssigneeControl id={ticket.assigneeId} quietRole none={{ label: 'Unassigned', hint: 'Stays in the queue' }}
            people={pickablePeople(data, [ticket.assigneeId])}
            onChange={canWork ? (v) => patch({ assigneeId: v }) : undefined} />
          {/* Whose desk the record sits on is a multi-company question. With
              one company the requester line below already says Customer or
              Employee, which is the same fact in the reader's own terms. */}
          {multiCompany && access.self && <Chip accent="slate" icon={Building2}>Our own</Chip>}
          {/* A client company is a record, so the chip that names it is a link
              to its card — the ticket used to name a company it could not reach. */}
          {multiCompany && !access.self && org && (
            <button onClick={() => openCard('company', org.id)} className="inline-flex" title={`Open ${org.name}`}>
              <Chip accent="green" icon={Globe} className="hover:underline">Client</Chip>
            </button>
          )}
          <AccessChip access={access} />
        </div>

        {!canWork && (
          /* The ONE statement of the grant on this card. The time block and
             the conversation used to repeat the whole sentence, so a
             read-only ticket said the same thing three times. */
          <p className={cx('text-xs', t.textSecondary)}>
            {grantStamp(data, access) || 'This company has not shared its tickets for work.'}
            {granter ? <>{' '}Ask <PersonLink id={granter.id} /> to raise Tickets to Work.</> : ''}
          </p>
        )}

        {/* THE CLOCK, in one sentence. The chip form of it is in the footer,
            which is also always on screen, so it is not drawn twice. */}
        <div className="flex items-center justify-between gap-x-3 gap-y-1.5 flex-wrap">
          <span className={cx('flex items-start gap-1.5 text-xs min-w-0', t.textSecondary)}>
            <Timer size={ICON.base} className="flex-shrink-0 mt-0.5" />
            <span className="min-w-0">{slaSentence(sla)}</span>
          </span>
          {canWork ? (
            <LabelEditor items={labels} offered={labelsInUse} accent="rose" icon={Tag} noun="label"
              onChange={(next) => patch({ labels: [...hiddenLabels, ...next] })} />
          ) : labels.length > 0 && <ChipGroup items={labels} accent="rose" icon={Tag} max={4} />}
        </div>

        {/* What stops it closing, said where the status is changed (W17.12, W17.17). */}
        {canWork && !done && <CloseBlockedLine block={closeCheck} />}

        <CustomFieldSlot kind="ticket" record={ticket} sectionId="strip" accent="rose"
          onChange={canWork ? patch : undefined} />
      </div>

      {/* ---------- 2 · WHO IT IS FROM ---------- */}
      <RequesterBlock requester={requester} cc={cc}>
        <CustomFieldSlot kind="ticket" record={ticket} sectionId="requester" accent="rose"
          onChange={canWork ? patch : undefined} />
      </RequesterBlock>

      {!ticket.queueId && (
        <div className="px-5 pt-3">
          <Banner accent="amber" icon={AlertCircle} title="This ticket arrived without routing">
            No request form set a queue, so it fell to <strong className={t.text}>General</strong> for triage.
          </Banner>
        </div>
      )}

      {/* ---------- 3 · WHAT WAS SAID ---------- */}
      <div className={cx('px-5 py-4 border-b space-y-3', t.border)}>
        <div className="flex items-center gap-2">
          <GroupLabel>Conversation</GroupLabel>
          <span className={cx('text-xs', t.textMuted)}>
            {`${thread.length + 1} ${thread.length === 0 ? 'message' : 'messages'}`}
          </span>
          <Divider className="flex-1" />
        </div>

        {/* THE OPENING MESSAGE. The description IS the first message — giving it
            a section of its own put the opening line of the conversation
            somewhere the conversation was not — and so is the first comment,
            which the requester posted in the same minute. One byline. */}
        <div className={cx('rounded-xl border p-3', t.bgCard, t.borderLight)}>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <Avatar name={requester.name} size="md" />
            <PersonLink id={requester.id} name={requester.name} className="text-sm font-medium" />
            <PersonStatusMark id={requester.id} />
            <span className={cx('text-xs ml-auto', t.textMuted)}>
              {fmtStamp(ticket.createdAt, now)}{describedEdited ? ' · description edited' : ''}
            </span>
            {canWork && (
              <EditToggle editing={editingDescription} label="Edit description"
                onToggle={() => setEditingDescription(v => !v)} />
            )}
          </div>
          {canWork && editingDescription ? (
            <CommitInput label="Description" hideLabel multiline rows={5} autoFocus accent="rose"
              value={ticket.description || ''} placeholder="Describe what was asked"
              onCommit={(v) => { editText('description', v || ''); setEditingDescription(false); }} />
          ) : (
            <p className={cx('text-sm leading-relaxed whitespace-pre-wrap', t.text)}>
              {ticket.description || 'No description was given.'}
            </p>
          )}
          {opener && (
            <p className={cx('text-sm leading-relaxed whitespace-pre-wrap mt-2', t.text)}>
              {opener.body}
            </p>
          )}
          {intake && <p className={cx('text-[11px] mt-2', t.textMuted)}>{intake}</p>}
        </div>

        <SkippedAssignments ticketId={ticket.id} now={now} />

        {/* Replies and the title and description edits, in the order they happened. */}
        {[...thread.map(c => ({ at: c.at, comment: c })), ...edits.map(e => ({ at: e.at, edit: e }))]
          .sort((x, y) => (parseDate(x.at)?.getTime() || 0) - (parseDate(y.at)?.getTime() || 0))
          .map(row => (row.comment
            ? <CommentBubble key={row.comment.id} comment={row.comment} data={data} now={now} />
            : <EditLine key={row.edit.id} entry={row.edit} now={now} />))}

        {canWork ? (
          <>
            <Composer accent="rose" onSend={addComment} />
            <IntakeAnswers ticket={ticket} data={data} />
          </>
        ) : (
          <Banner accent="gray" icon={Lock} title="This conversation is read-only here" />
        )}
        <CustomFieldSlot kind="ticket" record={ticket} sectionId="conversation" accent="rose"
          onChange={canWork ? patch : undefined} />
      </div>

      {/* ---------- 4 · LINKED ITEMS ----------
          "Create a linked task" used to float at the very foot of the card,
          below the time ledger, with nothing around it saying what it linked
          to. It is this block's action, so it sits in this block's header —
          which is why the block also renders with nothing linked yet: a reader
          who can act needs the action, and "nothing linked" is a real state. */}
      {(links.length > 0 || canWork) && (
        <div className={cx('px-5 py-4 border-b space-y-3', t.border)}>
          <div className="flex items-center gap-2">
            <GroupLabel>Linked items</GroupLabel>
            <span className={cx('text-xs', t.textMuted)}>
              {links.length
                ? `${links.length} ${links.length === 1 ? 'item' : 'items'}`
                : 'Nothing is linked to this ticket yet'}
            </span>
            <Divider className="flex-1" />
            {canWork && (
              <Button variant="soft" accent="teal" size="sm" icon={Plus} onClick={createLinkedTask}>
                Create a linked task
              </Button>
            )}
          </div>
          <LinkedItems links={ticket.links} data={data} />
          <CustomFieldSlot kind="ticket" record={ticket} sectionId="linked-items" accent="rose"
            onChange={canWork ? patch : undefined} />
        </div>
      )}

      {/* ---------- 5 · TIME ---------- */}
      <TimeBlock ticket={ticket} data={data} meId={meId} now={now} canWrite={canWork} onPatch={canWork ? patch : undefined} />
    </Modal>
  );
}

/* ==================================================================== *
 * The slash-command editor — the notes field of a new task
 *
 * It writes six line tokens (# heading, - bullet, [ ] to-do, 1. numbered,
 * > quote, ---). The reader of that markup is the task card, and the task card
 * is `TaskCard` in Projects.jsx — this file used to carry its own renderer for
 * a task modal it no longer has.
 * ==================================================================== */

/**
 * Slash-command editor. Typing "/" at the start of a line opens the block menu;
 * choosing a block replaces the slash with its markup token. Borrowed straight
 * from Notion, because that interaction is already in everybody's fingers.
 */
function SlashEditor({ value, onChange, accent = 'teal', placeholder, rows = 6 }) {
  const { t } = useTheme();
  // The DS Textarea does not expose a ref, and reaching for one would mean
  // adding a primitive. Holding the wrapper and querying it keeps the design
  // system's surface unchanged.
  const wrapRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [caret, setCaret] = useState(0);

  const handleChange = (e) => {
    const next = e.target.value;
    const pos = e.target.selectionStart || 0;
    const grew = next.length === String(value || '').length + 1;
    const typedSlash = grew && next[pos - 1] === '/';
    const atLineStart = pos === 1 || next[pos - 2] === '\n';
    setCaret(pos);
    onChange(next);
    setMenuOpen(!!(typedSlash && atLineStart));
  };

  const insert = (token) => {
    const el = wrapRef.current ? wrapRef.current.querySelector('textarea') : null;
    const text = String(value || '');
    const pos = el ? (el.selectionStart || caret) : caret;
    const before = text.slice(0, Math.max(0, pos - 1));
    const after = text.slice(pos);
    onChange(before + token + after);
    setMenuOpen(false);
    window.requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const next = before.length + token.length;
      el.setSelectionRange(next, next);
    });
  };

  return (
    <div className="relative" ref={wrapRef}>
      <Textarea
        rows={rows}
        accent={accent}
        value={value}
        onChange={handleChange}
        onKeyUp={(e) => setCaret(e.target.selectionStart || 0)}
        onClick={(e) => setCaret(e.target.selectionStart || 0)}
        placeholder={placeholder || 'Type / for headings, bullets, to-dos, quotes and dividers…'}
        className="font-mono text-xs"
      />
      <p className={cx('text-[11px] mt-1', t.textMuted)}>
        Type <span className={cx('font-mono px-1 rounded', t.bgSubtle, t.text)}>/</span> at the start of a line for the block menu.
      </p>
      <Menu open={menuOpen} onClose={() => setMenuOpen(false)} width="w-64">
        <MenuLabel>Insert a block</MenuLabel>
        {SLASH_BLOCKS.map(block => (
          <MenuItem
            key={block.id}
            icon={block.icon}
            label={block.label}
            hint={block.hint}
            accent={accent}
            onClick={() => insert(block.token)}
          />
        ))}
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * Creation
 * ==================================================================== */


/**
 * Raising a service request by hand.
 *
 * Its own modal rather than a third branch of NewRecordModal: that component is
 * already a ticket/task fork over one shared state bag, and a third kind would
 * turn it into a three-way conditional where every field has to ask which sort
 * of record it belongs to.
 *
 * The important part is what it does NOT do — it does not assemble a ticket and
 * set a flag. It calls raiseServiceRequest(), the same path that runs the
 * approval engine, so a $6,400 licence typed in by an agent cannot skip the
 * sign-off an identical order through the catalog would have triggered.
 */
function NewServiceRequestModal({ data, meId, onClose, onCreated }) {
  const { t } = useTheme();
  const items = useMemo(
    () => (data.serviceItems || []).filter(i => i.status !== 'draft'),
    [data.serviceItems]);

  const [itemId, setItemId] = useState(items[0]?.id || '');
  const [requesterId, setRequesterId] = useState(meId || '');
  const [priority, setPriority] = useState('medium');
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  const item = items.find(i => i.id === itemId) || null;
  const subform = (data.subforms || []).find(f => f.id === item?.subformId) || null;
  const policy = (data.approvalPolicies || []).find(p => p.id === item?.approvalPolicyId) || null;
  const requester = (data.directory || []).find(p => p.id === requesterId) || null;
  const target = fulfilmentLabel(data, subform);

  /* The routing rules the request runs (W17.15), read here rather than added
   * to the desk's slice: only raising a ticket needs them. */
  const rules = useStore(s => s.rules);

  const create = () => {
    if (!item) return;
    const now = NOW.toISOString();
    /* raiseServiceRequest runs the routing rules through createTicket and
     * writes the ticket (and any "was not assigned" line) through `write`. */
    const { ticket, approval } = raiseServiceRequest({
      subform,
      serviceItem: item,
      answers: { quantity: Number(quantity) || 1, priority, __description: note.trim() },
      requester,
      actor: { id: meId },
      store: { ...data, rules: rules || [] },
      now,
      key: nextTicketKey(data.tickets),
      ids: { ticketId: uid('tkt'), approvalId: uid('apr') },
      startApproval,
      matchingPolicies,
      write: { addTo, uid },
    });
    if (approval) addTo('approvals', approval);
    onCreated(ticket.id);
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent="amber"
      size="modalMd"
      icon={ShoppingCart}
      title="New service request"
      subtitle={requester && requester.id !== meId ? `On behalf of ${requester.name}` : null}
      footer={<>
        <span className={cx('text-xs', t.textMuted)}>
          {policy ? `${policy.name} will run` : 'No approval on this item'}
        </span>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="grad" module={MODULE} disabled={!item} onClick={create}>Raise request</Button>
        </div>
      </>}
    >
      <div className="space-y-4">
        <Field label="Service">
          <Select value={itemId} onChange={(e) => setItemId(e.target.value)}
            options={items.map(i => ({ value: i.id, label: i.name }))} />
        </Field>

        {target && (
          <div className={cx('flex items-center gap-2 text-xs', t.textSecondary)}>
            <Tag size={ICON.xs} />
            {target}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="For">
            <Select value={requesterId} onChange={(e) => setRequesterId(e.target.value)}
              options={offerable(data.directory || [], [requesterId]).map(p => ({ value: p.id, label: p.name }))} />
          </Field>
          <Field label="Quantity">
            <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </Field>
        </div>

        <Field label="Priority">
          <TileGroup
            value={priority}
            onChange={setPriority}
            columns={4}
            options={Object.keys(PRIORITY).map(p => ({
              value: p, label: PRIORITY[p].label, accent: PRIORITY[p].hue, icon: PRIORITY[p].icon,
            }))}
          />
        </Field>

        <Field label="Note">
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="What did they ask for?" />
        </Field>
      </div>
    </Modal>
  );
}

/** "Provisions Dell Latitude 7440" / "Provisions an Adobe Creative Cloud seat". */
function fulfilmentLabel(data, subform) {
  const f = subform?.fulfils;
  if (!f) return null;
  if (f.kind === 'hardware') {
    const m = (data.assetModels || []).find(x => x.id === f.modelId);
    return m ? `Provisions ${[m.manufacturer, m.name].filter(Boolean).join(' ')}` : null;
  }
  const l = (data.assets || []).find(x => x.id === f.licenceId);
  return l ? `Provisions a seat of ${[l.vendor, l.product || l.name].filter(Boolean).join(' ')}` : null;
}

/**
 * Who a ticket is for, when it is for a customer — the contact and, through the
 * contact, their organisation. A pill and a menu like the card's own pickers,
 * so the dialog never needs a second dialog.
 */
function ContactPicker({ contacts, organizations, value, onChange }) {
  const [open, setOpen] = useState(false);
  const current = contacts.find(c => c.id === value) || null;
  const orgOf = (c) => organizations.find(o => o.id === c.orgId) || null;
  return (
    <div className="relative">
      <FilterPill
        icon={Building2}
        label={current ? joinDots([current.name, orgOf(current)?.name]) : 'Choose a contact'}
        active={!!current}
        open={open}
        onClick={() => setOpen(o => !o)}
      />
      <Menu open={open} onClose={() => setOpen(false)} width="w-96">
        <MenuLabel>Customer contacts</MenuLabel>
        <div className="max-h-64 overflow-auto">
          {contacts.map(c => (
            <MenuItem
              key={c.id}
              icon={c.vip ? Crown : User}
              accent="green"
              label={c.name}
              hint={joinDots([orgOf(c)?.name, orgOf(c)?.plan ? `${orgOf(c).plan} plan` : null, c.title])}
              selected={value === c.id}
              onClick={() => { onChange(c.id); setOpen(false); }}
            />
          ))}
        </div>
      </Menu>
    </div>
  );
}

/** How a ticket logged by hand reached the desk. The portal writes its own. */
const HAND_SOURCES = ['phone', 'email', 'chat'];

/**
 * A NEW TICKET THAT OPENS FILLED IN (W17.11).
 *
 * Another module can hand the desk's own pop-up a draft — the exit form on an
 * agreement does, for the support group's ticket — and nothing exists until the
 * person presses Create. `prefill`:
 *   title, description, priority   the starting text, all still editable
 *   queueId                        the group chosen to start with
 *   queueIds                       the groups to offer; empty or absent offers every queue
 *   requireQueue                   Create is refused until a group is chosen,
 *                                  instead of falling back to General
 *   links, labels                  written on the ticket as they are
 *   from                           the line under the title saying where it came from
 * It is always an internal request, in the signed-in person's name.
 */
export function PrefilledTicketModal({ prefill, onClose, onCreated }) {
  const data = useDeskData();
  return (
    <NewRecordModal kind="ticket" data={data} meId={data.currentUser?.id || null} prefill={prefill}
      onClose={onClose} onCreated={(kind, id) => onCreated(id)} />
  );
}

/** One record a pre-filled ticket will link, named as its own card names it. */
function PrefillLink({ link, data }) {
  const record = link.type === 'contract' ? (data.contracts || []).find(x => x.id === link.id)
    : link.type === 'task' ? (data.tasks || []).find(x => x.id === link.id)
    : link.type === 'asset' ? (data.assets || []).find(x => x.id === link.id)
    : null;
  const meta = link.type === 'contract'
    ? { label: 'Agreement', accent: 'lime', icon: FileSignature }
    : LINK_META[link.type] || { label: link.type, accent: 'gray', icon: Inbox };
  const name = record ? (record.name || record.title || record.product || record.assetTag) : link.id;
  return <Chip accent={meta.accent} icon={meta.icon}>{`${meta.label} · ${name}`}</Chip>;
}

function NewRecordModal({ kind, data, meId, onClose, onCreated, prefill = null }) {
  const { t } = useTheme();
  const isTicket = kind === 'ticket';
  const accent = isTicket ? 'rose' : 'teal';
  const [title, setTitle] = useState(prefill?.title || '');
  const [body, setBody] = useState(prefill?.description || '');
  const [priority, setPriority] = useState(prefill?.priority || 'medium');
  const [queueId, setQueueId] = useState(prefill?.queueId || null);
  const [dueAt, setDueAt] = useState('');
  /* WHO IT IS FOR. The desk could only raise a ticket in the agent's own name —
   * `requesterId = me`, the operator's own company, `isExternal: false` — so an
   * agent taking a customer's call had nowhere to log it, and none of the
   * eleven seeded customer tickets could have been created from this screen.
   * That is the external customer-service product missing its front door. */
  const [audience, setAudience] = useState('internal');
  const [contactId, setContactId] = useState(null);
  const [source, setSource] = useState('phone');
  const generalQueue = (data.queues || []).find(q => q.isDefault) || null;

  const forCustomer = isTicket && audience === 'customer';
  /* Every contact whose organisation this desk may raise work for. With the
   * multi-company layer on, that is the grant: a company that shares its
   * tickets at Read is one we open and do not write to, so its people are not
   * offered. With it off, every customer is simply a customer. */
  const contacts = useMemo(
    /* Only contacts who are still active (W17.2), plus the one already chosen. */
    () => offerable(data.contacts || [], [contactId])
      .filter(c => GRANT_RANK[accessFor(data, c.orgId, 'ticket').level] >= GRANT_RANK.work)
      .sort((x, y) => (x.name || '').localeCompare(y.name || '')),
    [data, contactId],
  );
  const contact = forCustomer ? contacts.find(c => c.id === contactId) || null : null;
  const contactOrg = contact ? companyOf(data, contact.orgId) : null;
  /* The clock the customer's plan promises, resolved the way intake resolves
   * it, so the dialog can say which one before the ticket exists. */
  const ticketOrgId = forCustomer ? (contact?.orgId || null) : selfOrgId();
  const sla = ticketOrgId
    ? resolveSlaPolicy({ orgId: ticketOrgId, slaPolicyId: null }, data.slaPolicies, data.organizations)?.policy || null
    : null;
  /* A pre-filled ticket names its group or is refused: falling back to General
   * would land the support group's work with nobody who owns it. */
  const queueMissing = !!prefill?.requireQueue && !queueId;
  const offeredQueues = prefill?.queueIds?.length
    ? (data.queues || []).filter(q => prefill.queueIds.includes(q.id))
    : (data.queues || []);
  const ready = !!title.trim() && (!forCustomer || !!contact) && !queueMissing;
  /* The routing rules a new ticket runs (W17.15). Read here rather than added
   * to the desk's slice: only creating a ticket needs them. */
  const rules = useStore(s => s.rules);

  const create = () => {
    const at = NOW.toISOString();
    if (isTicket) {
      const id = uid('tkt');
      const draft = {
        id,
        key: nextTicketKey(data.tickets),
        title: title.trim(),
        description: body.trim(),
        status: 'open',
        priority,
        /* No group chosen starts in General, as the portal's form-routed queue
         * starts where the form sends it — and a rule may move it from there. */
        queueId: queueId || generalQueue?.id || null,
        assigneeId: null,
        /* The flag is derived everywhere new — it is written here only because
         * four older readers still take it from the record, and it must agree
         * with the company two lines down (test/smoke.js guards that). */
        isExternal: forCustomer,
        ...(forCustomer ? { contactId: contact.id } : { requesterId: meId }),
        /* EVERY RECORD LANDS IN EXACTLY ONE COMPANY. A staff request is the
         * operator's own; a customer's ticket is their organisation's. */
        orgId: ticketOrgId,
        source: forCustomer ? source : 'portal',
        subformId: null,
        catalogItemId: null,
        labels: prefill?.labels || [],
        cc: [],
        comments: [],
        links: prefill?.links || [],
        /* Stamped, as intake stamps it: the policy the desk would resolve
         * anyway, on the record, so the clock cannot move under the ticket. */
        slaPolicyId: sla?.id || null,
        firstResponseAt: null,
        /* Written even though it is empty: an absent key and "not resolved yet"
         * are different claims, and the SLA reads this field. */
        resolvedAt: null,
        createdAt: at,
        updatedAt: at,
      };
      /* WHO THE RULES SEE — described the way the portal describes its
       * requester, so a rule keyed on a VIP customer or an Enterprise plan
       * fires on the desk exactly as it does on a portal submission. */
      const person = forCustomer ? contact : (data.directory || []).find(p => p.id === meId) || null;
      /* THE ONE PLACE A NEW TICKET MEETS THE RULES (W17.15), shared with the
       * portal. A group the person chose on the form is kept: a rule fills it
       * only when it was left empty, and the trace says so. */
      createTicket({
        draft,
        rules: rules || [],
        ctx: {
          requesterId: person?.id,
          directory: data.directory || [],
          queues: data.queues || [],
          answers: {},
          ticket: { ...draft, serviceCategoryId: null, grantsAccess: false },
          requester: {
            department: forCustomer ? null : person?.department || null,
            isExternal: forCustomer,
            vip: !!person?.vip,
          },
          org: { plan: forCustomer ? contactOrg?.plan || null : null },
        },
        chosen: { queueId: !!queueId },
        now: at,
        write: { addTo, uid },
      });
      onCreated('ticket', id);
      return;
    }
    const id = uid('tsk');
    addTo('tasks', {
      id,
      projectId: null,
      parentId: null,
      orgId: data.settings?.selfOrgId || null,
      title: title.trim(),
      description: body,
      status: 'todo',
      priority,
      assigneeId: meId,
      createdById: meId,
      watcherIds: [],
      tags: [],
      startDate: null,
      dueDate: dueAt || null,
      completedAt: null,
      checklists: [],
      dependencies: [],
      links: [],
      createdAt: at,
      updatedAt: at,
    });
    onCreated('task', id);
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent={accent}
      size="modalMd"
      icon={isTicket ? Inbox : CheckSquare}
      title={isTicket ? 'New ticket' : 'New task'}
      subtitle={prefill?.from}
      footer={
        <>
          <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>
            {!isTicket ? 'Assigned to you'
              : queueMissing ? 'Choose a support group to create it'
              : prefill ? `Lands in ${(data.queues || []).find(q => q.id === queueId)?.name || 'its group'}. A routing rule may assign it.`
              : !forCustomer ? 'Raised as an internal request in your name'
                : contact ? `Raised for ${contact.name} at ${contactOrg?.name || 'their organization'}`
                  : 'Choose who this ticket is for'}
          </span>
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module={MODULE} icon={Plus} disabled={!ready} onClick={create}>
              Create {isTicket ? 'ticket' : 'task'}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        {isTicket && !prefill && (
          <Field label="Who is it for">
            <TileGroup
              value={audience}
              onChange={setAudience}
              columns={2}
              accent={accent}
              options={[
                { value: 'internal', label: 'One of us', hint: 'An internal request, in your name', icon: User, accent: 'blue' },
                { value: 'customer', label: 'A customer', hint: 'A contact and their organization', icon: Building2, accent: 'green' },
              ]}
            />
          </Field>
        )}

        {forCustomer && (
          <>
            <Field
              label="Customer contact"
              required
              hint={contact
                ? joinDots([
                  contactOrg?.name,
                  contactOrg?.plan ? `${contactOrg.plan} plan` : null,
                  sla ? `timed by ${sla.name}` : 'no policy will time this ticket',
                ])
                : 'The ticket takes the contact’s organization, and the clock their plan promises.'}
            >
              <ContactPicker
                contacts={contacts}
                organizations={data.organizations || []}
                value={contactId}
                onChange={setContactId}
              />
            </Field>
            <Field label="How it reached you">
              <TileGroup
                value={source}
                onChange={setSource}
                columns={3}
                accent={accent}
                options={HAND_SOURCES.map(key => ({ value: key, label: SOURCE_META[key].label, icon: SOURCE_META[key].icon }))}
              />
            </Field>
          </>
        )}

        <Field label="Title" required>
          <Input accent={accent} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus
            placeholder={isTicket ? 'What does the requester need?' : 'What are you going to do?'} />
        </Field>

        <Field label="Priority">
          <TileGroup
            value={priority}
            onChange={setPriority}
            columns={4}
            accent={accent}
            options={Object.keys(PRIORITY).map(p => ({
              value: p, label: PRIORITY[p].label, accent: PRIORITY[p].hue, icon: PRIORITY[p].icon,
            }))}
          />
        </Field>

        {isTicket ? (
          <>
            <Field label={prefill ? 'Support group' : 'Queue'} required={!!prefill?.requireQueue}
              hint={prefill?.queueIds?.length > 1 ? 'What it covers names more than one group; the first is chosen.' : null}>
              <TileGroup
                value={queueId}
                onChange={setQueueId}
                columns={3}
                accent={accent}
                options={offeredQueues.map(q => ({ value: q.id, label: q.name, accent: q.hue || 'gray', icon: Inbox }))}
              />
            </Field>
            {queueMissing ? (
              <Banner accent="amber" icon={AlertCircle} title="No support group set">
                Nothing this covers names a support group. Choose one: the ticket is not created until it has one.
              </Banner>
            ) : !queueId && (
              <Banner accent="amber" icon={AlertCircle} title="No queue chosen">
                This ticket will land in <strong className={t.text}>{generalQueue?.name || 'General'}</strong> unless a routing rule sends it elsewhere.
              </Banner>
            )}
            <Field label="Description">
              <Textarea accent={accent} rows={4} value={body} onChange={(e) => setBody(e.target.value)}
                placeholder={forCustomer ? 'What did they report, in their words?' : 'What is happening, and what have you already tried?'} />
            </Field>
            {prefill?.links?.length > 0 && (
              <Field label="Linked">
                <div className="flex flex-wrap gap-1.5">
                  {prefill.links.map(link => <PrefillLink key={`${link.type}-${link.id}`} link={link} data={data} />)}
                </div>
              </Field>
            )}
          </>
        ) : (
          <>
            <Field label="Due date">
              <Input accent={accent} type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </Field>
            <Field label="Notes">
              <SlashEditor value={body} onChange={setBody} accent={accent} rows={6} />
            </Field>
          </>
        )}
      </div>
    </Modal>
  );
}
