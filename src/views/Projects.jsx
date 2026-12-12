import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  Briefcase, Plus, ChevronRight, ChevronDown, ChevronLeft, List, Layers,
  SquareKanban, Calendar, ChartGantt, Circle, CircleCheck, Flag, User,
  Settings2, Trash2, Check, X, Link2, ListChecks, CornerDownRight,
  TriangleAlert, Columns3, Hash, Type, DollarSign, Pencil, Quote,
  ToggleRight, CalendarClock, Eye, BookMarked, GraduationCap,
  MoreHorizontal, Building2, Timer, Lock, EyeOff, Target, Inbox,
  GitBranch, AlertOctagon, Stamp, MonitorSmartphone, CheckSquare,
  FileSignature, Tag,
} from 'lucide-react';
import { LabelEditor } from '@/service/recordCard.jsx';
import {
  useTheme, useDismiss, cx, ICON, DENSITY, ENTITIES, PRIORITY, priorityMeta, CONTROL_H,
  Button, IconButton, IconTile, Chip, ChipGroup, PriorityFlag,
  Avatar, EmptyState, Card, GroupLabel, Banner, Divider,
  Monogram,
  Field, Input, Textarea, NoteField, Select, Checkbox, Toggle, TileGroup,
  Modal, ConfirmDelete, Menu, MenuItem, MenuDivider, MenuLabel, FilterPill, ValuePill, useCardNav,
  FloatMenu, usePopup,
  SubTabs, ViewSwitcher, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, setCollection, addTo, patchIn, uid, NOW, selfOrgId as operatorId } from '@/store/store.js';
import { deleteRecord, deleteImpact, usedInLine } from '@/lib/deleteRecord.js';
import { useRoute, navigate, openCard } from '@/lib/router.js';
import { useMultiCompany } from '@/lib/tenancy.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PERSONAL_STATUSES } from '@/store/seed/work.js';
import { canSee, seesRows, RUNG, TYPE_LABEL } from '@/lib/grants.js';
import { offerable, statusLabel } from '@/lib/people.js';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
import { CustomFieldSlot, useCloseBlock, CloseBlockedLine } from '@/components/CustomFieldSlot.jsx';
import { canClose, fieldsIn } from '@/lib/fields.js';

/**
 * Projects — ClickUp-shaped work management on RelayHQ's substrate.
 *
 * ONE PAGE, AND THE PROJECT IS ITS MENU (audit 2026-11-27, R2 · R3 · R4)
 *   nav item → the project → a task → the card. The header's centred control
 *   chooses All, each project by name, or the personal list, and that choice is
 *   the address: `#/projects/<all|projectId>`. The list beneath is that
 *   project's tasks. Nothing here replaces the page with another page.
 *
 *   List / Board / Calendar / Timeline, group-by and columns are how the SAME
 *   tasks are drawn, so they are view controls in the filter row — not a second
 *   menu and not a second header.
 *
 * TWO CARDS, EXPORTED, OPENED FROM ANYWHERE (src/cards/registry.js)
 *   `TaskCard`     THE task card for the whole product: project work items,
 *                  subtasks, milestones and the personal tasks My Workspace
 *                  lists. `openCard('task', id)` from every drawing here and
 *                  from every other module; one address wherever it was opened.
 *   `ProjectCard`  the project's summary and its settings — workflow, custom
 *                  fields, members — as one card, opened from a labelled
 *                  control and from every place a project is named.
 *
 * WHY THE VIEWS SHARE `buildGroups`
 *   ClickUp's headline mechanic is that grouping is a property of the DATA, not
 *   of a view: the same Group-by drives List sections and Board columns, and a
 *   task created inside a group inherits that group's value. One function
 *   produces the groups and one function creates tasks from a group, so List and
 *   Board cannot disagree about what a group means.
 *
 * SUBTASKS ARE TASKS
 *   `parentId` on a task record, never a nested array. That is what lets a
 *   subtask created in the card show up nested in the list, on the board and on
 *   the timeline without any surface owning a private copy.
 *
 * PERSONAL TASKS (projectId null) are teal and get PERSONAL_STATUSES. They have
 * no custom fields and no project settings — gated by type, not disabled.
 */

/* ==================================================================== *
 * Vocabulary
 * ==================================================================== */

const HUE_PROJECT   = ENTITIES.project.hue;      // violet
const HUE_TASK      = ENTITIES.task.hue;         // teal
const HUE_MILESTONE = ENTITIES.milestone.hue;    // amber

/**
 * The module key this view owns — it resolves the violet→purple signature
 * gradient for the header tile and the primary (create / commit) action.
 *
 * A PERSONAL project is task-coloured (teal) everywhere else on the screen —
 * rail, icon tile, progress bar, the `task` entity tag — and the teal→cyan pair
 * is the `workspace` entry in the gradient map. So its header tile and primary
 * action read from that key rather than wearing project violet over a teal
 * screen. The gradient always follows the hue the record is already wearing.
 */
const MODULE = 'projects';
const gradKeyFor = (project) => (project?.personal ? 'workspace' : MODULE);

const PERSONAL_ID = 'personal-tasks';

/* How many custom fields are placed in the task card's Linked records section.
 * It takes nothing from props — the store caches a selector's answer per state. */
const selectLinkedFieldCount = s => fieldsIn(s, 'task', 'linked-records').length;

/** The four status groups. Not started / Active / Done / Closed. */
const STATUS_GROUPS = [
  { id: 'not_started', label: 'Not started', hue: 'gray' },
  { id: 'active',      label: 'Active',      hue: 'amber' },
  { id: 'done',        label: 'Done',        hue: 'emerald' },
  { id: 'closed',      label: 'Closed',      hue: 'slate' },
];

const STATUS_GROUP_OPTIONS = STATUS_GROUPS.map(g => ({ value: g.id, label: g.label }));

const HUE_OPTIONS = [
  'gray', 'slate', 'blue', 'sky', 'cyan', 'teal', 'emerald', 'lime',
  'amber', 'orange', 'red', 'rose', 'pink', 'fuchsia', 'purple', 'violet', 'indigo',
].map(h => ({ value: h, label: h }));

/** The menu's first entry: every project's work in one list. */
const ALL_ID = 'all';

/** How the SAME tasks are drawn — a view control in the filter row, never a second menu. */
const VIEWS = [
  { value: 'list',     label: 'List',     icon: List },
  { value: 'board',    label: 'Board',    icon: SquareKanban },
  { value: 'calendar', label: 'Calendar', icon: Calendar },
  { value: 'timeline', label: 'Timeline', icon: ChartGantt },
];

/**
 * The fifth drawing: the same projects added up per company. It exists because
 * effort rolls up — a company's hours are its projects' hours summed — and it
 * is offered only while the multi-company layer is on (src/lib/tenancy.js).
 * `#/projects?view=company` is its address and a gate still asserts it.
 */
const COMPANY_VIEW = { value: 'company', label: 'By company', icon: Building2 };

/** `project` only means something when more than one project is on screen. */
const GROUP_BY = [
  { value: 'project',  label: 'Project',  icon: Briefcase, allOnly: true },
  { value: 'status',   label: 'Status',   icon: Circle },
  { value: 'assignee', label: 'Assignee', icon: User },
  { value: 'priority', label: 'Priority', icon: Flag },
];

/** When a task is due — exclusive, and `overdue` is the same test the subtitle counts with. */
const DUE_BUCKETS = [
  { value: 'overdue', label: 'Overdue' },
  { value: 'week',    label: 'Due this week' },
  { value: 'later',   label: 'Later' },
  { value: 'nodate',  label: 'No due date' },
];

/** What a task is called until somebody names it. Its card opens with the name selected. */
const NEW_TASK_TITLE = 'New task';

const UNASSIGNED = '__none__';

/**
 * Health and due date are the same question asked twice, so the project card
 * asks it once. The buckets are exclusive and resolved in this order, because a project
 * with work already past its date is late whether or not the PROJECT's own date
 * has passed — that is what "health" means here.
 */
const HEALTH_BUCKETS = [
  { value: 'overdue', label: 'Overdue' },
  { value: 'week',    label: 'Due this week' },
  { value: 'ontrack', label: 'On track' },
  { value: 'nodate',  label: 'No due date' },
];

const CORE_COLUMNS = [
  { id: 'status',   label: 'Status',   width: 8.5 },
  { id: 'assignee', label: 'Assignee', width: 7.5 },
  { id: 'priority', label: 'Priority', width: 6.5 },
  { id: 'dueDate',  label: 'Due date', width: 7.5 },
  { id: 'estimate', label: 'Estimate', width: 6 },
];

const FIELD_TYPES = [
  { value: 'text',     label: 'Text',     icon: Type },
  { value: 'number',   label: 'Number',   icon: Hash },
  { value: 'currency', label: 'Currency', icon: DollarSign },
  { value: 'select',   label: 'Select',   icon: ChevronDown },
  { value: 'date',     label: 'Date',     icon: CalendarClock },
  { value: 'checkbox', label: 'Checkbox', icon: ToggleRight },
  { value: 'person',   label: 'Person',   icon: User },
];

const FIELD_TYPE_ICON = {
  text: Type, number: Hash, currency: DollarSign, select: ChevronDown,
  date: CalendarClock, checkbox: ToggleRight, person: User,
};

/** Slash commands for the notes editor. The first six write a block; the rest act on the task. */
const SLASH_COMMANDS = [
  { id: 'heading',   label: 'Heading',        hint: 'Section title',            icon: Type,        insert: '## ' },
  { id: 'bullet',    label: 'Bullet list',    hint: 'One item per line',        icon: List,        insert: '- ' },
  { id: 'numbered',  label: 'Numbered list',  hint: 'Ordered steps',            icon: ListChecks,  insert: '1. ' },
  { id: 'check',     label: 'To-do line',     hint: 'A checkbox in the notes',  icon: CheckSquare, insert: '[ ] ' },
  { id: 'quote',     label: 'Quote',          hint: 'Pulled-out note',          icon: Quote,       insert: '> ' },
  { id: 'divider',   label: 'Divider',        hint: 'Horizontal rule',          icon: MoreHorizontal, insert: '\n---\n' },
  { id: 'checklist', label: 'Checklist',      hint: 'Adds a checklist block',   icon: ListChecks,  action: true },
  { id: 'todo',      label: 'Checklist item', hint: 'Adds an item to the list', icon: Check,       action: true },
  { id: 'waiting',   label: 'Waiting on',     hint: 'This task is blocked by…', icon: Link2,       action: true },
  { id: 'blocking',  label: 'Blocking',       hint: 'This task blocks…',        icon: Link2,       action: true },
  { id: 'milestone', label: 'Milestone',      hint: 'Flag as a milestone',      icon: Flag,        action: true },
];

/* ==================================================================== *
 * Dates — everything is a plain YYYY-MM-DD day string.
 * ==================================================================== */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const DAY_MS = 86400000;

function toDay(value) {
  if (!value) return null;
  const parts = String(value).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function dayKey(date) {
  if (!date) return null;
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

const TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
const TODAY_KEY = dayKey(TODAY);

function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

function daysBetween(a, b) {
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

function fmtDay(value) {
  const d = toDay(value);
  if (!d) return null;
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

function fmtDayYear(value) {
  const d = toDay(value);
  if (!d) return null;
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** Monday-first grid of six weeks covering the given month. */
function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(first, -offset);
  const cells = [];
  for (let i = 0; i < 42; i++) cells.push(addDays(start, i));
  return cells;
}

function formatCurrency(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

/* ==================================================================== *
 * Task + project helpers — pure, module scope, no store access.
 * ==================================================================== */

function personalProject(user) {
  return {
    id: PERSONAL_ID,
    personal: true,
    name: 'My Tasks',
    key: 'ME',
    description: 'Personal tasks.',
    ownerId: user?.id || null,
    memberIds: user?.id ? [user.id] : [],
    statuses: PERSONAL_STATUSES,
    fields: [],
    dueDate: null,
    startDate: null,
  };
}

function statusMetaOf(project, id) {
  const list = project?.statuses || PERSONAL_STATUSES;
  return list.find(s => s.id === id) || { id, label: String(id || 'No status'), hue: 'gray', group: 'not_started' };
}

function isComplete(project, task) {
  const g = statusMetaOf(project, task.status).group;
  return g === 'done' || g === 'closed';
}

function firstStatusOfGroup(project, group) {
  const list = project?.statuses || PERSONAL_STATUSES;
  return list.find(s => s.group === group) || list[0];
}

/**
 * Where a status's tasks land if that status is deleted: the next status in the
 * same group, or failing that the first surviving status. Null only when the
 * status being removed is the last one the project has.
 */
function statusAfterRemoval(project, status) {
  if (!status) return null;
  const rest = (project?.statuses || []).filter(s => s.id !== status.id);
  return rest.find(s => s.group === status.group) || rest[0] || null;
}

function isOverdue(project, task) {
  if (!task.dueDate || isComplete(project, task)) return false;
  const d = toDay(task.dueDate);
  return !!d && d.getTime() < TODAY.getTime();
}

function taskHue(task) {
  if (task.milestone) return HUE_MILESTONE;
  return task.projectId ? HUE_PROJECT : HUE_TASK;
}

function tasksOfProject(tasks, projectId) {
  return projectId === PERSONAL_ID
    ? tasks.filter(t => !t.projectId)
    : tasks.filter(t => t.projectId === projectId);
}

function childrenOf(tasks, parentId) {
  return tasks.filter(t => t.parentId === parentId);
}

function progressOf(project, list) {
  if (!list.length) return { pct: 0, done: 0, total: 0 };
  const done = list.filter(t => isComplete(project, t)).length;
  return { pct: Math.round((done / list.length) * 100), done, total: list.length };
}

/* ==================================================================== *
 * The company dimension
 *
 * A project belongs to exactly one company. `projects.orgId` is required and
 * resolves against `organizations`, which is a tree one level deep: Northwind
 * Systems is the row with no parent and `settings.selfOrgId` points at it.
 * So "is this a client engagement?" is a comparison, never a stored flag.
 *
 * THE GRANT POINTS FROM THE CHILD TO THE OPERATOR. `grants.projects` on the
 * client's own row is what that client lets Northwind see of its engagements —
 * `none | count | read | work` — and this module asks `canSee()` for it rather
 * than re-deciding the boundary. A company at `count` is told to us as a
 * NUMBER: the desk prints how many engagements exist and no rows at all,
 * because an empty list and a withheld list look identical unless the screen
 * says which one it is looking at.
 * ==================================================================== */

/** The company row, by id. */
function companyOf(orgs, orgId) {
  return (orgs || []).find(o => o.id === orgId) || null;
}

/**
 * WHAT KIND OF PROJECT THIS IS, derived from two fields and stored nowhere.
 *
 * A project whose company is not ours is a CLIENT ENGAGEMENT; one that names a
 * curriculum is a COURSE BUILD; anything else is INTERNAL. The three-option
 * control the charter spec draws reads this, so the type can never disagree
 * with the company the record actually carries.
 */
const KIND = {
  personal:   { label: 'Personal list',     hue: 'teal',   icon: User },
  engagement: { label: 'Client engagement', hue: 'green',  icon: Building2 },
  course:     { label: 'Course build',      hue: 'indigo', icon: GraduationCap },
  internal:   { label: 'Internal',          hue: 'slate',  icon: Briefcase },
};

function kindOf(project, selfOrgId) {
  if (!project) return 'internal';
  if (project.personal) return 'personal';
  if (project.orgId && selfOrgId && project.orgId !== selfOrgId) return 'engagement';
  if (project.curriculumId) return 'course';
  return 'internal';
}

/** Dot-joined, skipping anything that resolved to nothing. */
function line(parts) {
  return parts.filter(Boolean).join(' · ');
}

/* ==================================================================== *
 * Effort
 *
 * 53 work items carry 474 hours estimated and 178 tracked, and until now the
 * only surface that read either was one field inside the task card. Effort is
 * the one number that ADDS UP — a task's hours roll into its project's, and a
 * project's into its company's — which is exactly what a percentage of rows
 * done cannot do: four projects at four genuinely different stages all report
 * within three points of each other on that measure.
 *
 * `unestimated` travels with the total because a roll-up over rows that carry
 * no estimate is a roll-up with a hole in it, and the hole is the interesting
 * part.
 * ==================================================================== */

function effortOf(rows) {
  let estimate = 0;
  let tracked = 0;
  let unestimated = 0;
  for (const r of rows || []) {
    const est = Number(r.estimateHours) || 0;
    estimate += est;
    tracked += Number(r.timeSpentHours) || 0;
    if (!est) unestimated += 1;
  }
  return {
    estimate, tracked, unestimated,
    items: (rows || []).length,
    pct: estimate ? Math.min(100, Math.round((tracked / estimate) * 100)) : 0,
    over: estimate > 0 && tracked > estimate,
  };
}

/** Add one roll-up into another. Company totals are project totals summed. */
function addEffort(a, b) {
  return {
    estimate: a.estimate + b.estimate,
    tracked: a.tracked + b.tracked,
    unestimated: a.unestimated + b.unestimated,
    items: a.items + b.items,
    pct: (a.estimate + b.estimate) ? Math.min(100, Math.round(((a.tracked + b.tracked) / (a.estimate + b.estimate)) * 100)) : 0,
    over: (a.estimate + b.estimate) > 0 && (a.tracked + b.tracked) > (a.estimate + b.estimate),
  };
}

const NO_EFFORT = { estimate: 0, tracked: 0, unestimated: 0, items: 0, pct: 0, over: false };

/** Hours, printed the way a person says them. */
function fmtHours(h) {
  if (!h) return '0h';
  return `${Math.round(h * 10) / 10}h`;
}

/** The roll-up as one sentence, in the words the meter uses. */
function effortSentence(e) {
  if (!e.items) return 'no work items';
  if (!e.estimate) return `${e.items} work items · ${fmtHours(e.tracked)} tracked · nothing estimated`;
  return line([
    `${e.items} work ${e.items === 1 ? 'item' : 'items'}`,
    `${fmtHours(e.tracked)} tracked of ${fmtHours(e.estimate)} estimated`,
    e.unestimated ? `${e.unestimated} unestimated` : null,
  ]);
}

/** One word for where a project stands. See HEALTH_BUCKETS for the ordering. */
function healthOf(project, list) {
  const due = toDay(project.dueDate);
  const finished = list.length > 0 && list.every(ts => isComplete(project, ts));
  if (!finished && due && due.getTime() < TODAY.getTime()) return 'overdue';
  if (!finished && list.some(ts => isOverdue(project, ts))) return 'overdue';
  if (!due) return 'nodate';
  const days = daysBetween(TODAY, due);
  if (!finished && days >= 0 && days <= 7) return 'week';
  return 'ontrack';
}

/** Blockers and blocked-by, derived from BOTH directions. Never mirrored in the data. */
function relationsOf(task, all) {
  const blockers = [];
  const blocking = [];
  for (const d of task.dependencies || []) {
    const other = all.find(t => t.id === d.taskId);
    if (!other) continue;
    if (d.type === 'waiting_on') blockers.push(other);
    else blocking.push(other);
  }
  for (const other of all) {
    if (other.id === task.id) continue;
    for (const d of other.dependencies || []) {
      if (d.taskId !== task.id) continue;
      if (d.type === 'blocks' && !blockers.some(b => b.id === other.id)) blockers.push(other);
      if (d.type === 'waiting_on' && !blocking.some(b => b.id === other.id)) blocking.push(other);
    }
  }
  return { blockers, blocking };
}

/** Blockers that are not finished yet — the reason the warning banner exists. */
function openBlockers(project, task, all) {
  return relationsOf(task, all).blockers.filter(b => !isComplete(project, b));
}

function checklistProgress(task) {
  let done = 0, total = 0;
  for (const cl of task.checklists || []) {
    for (const item of cl.items || []) { total += 1; if (item.done) done += 1; }
  }
  return { done, total };
}

const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low'];

function sortTasks(a, b) {
  const ad = a.dueDate ? toDay(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
  const bd = b.dueDate ? toDay(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
  if (ad !== bd) return ad - bd;
  return priorityMeta(b.priority).rank - priorityMeta(a.priority).rank;
}

/**
 * The one grouping function. List and Board both consume it, so a group means
 * the same thing in both and a task created in a group can inherit its value.
 *
 * `lens` is what the menu has put on screen: one project, or every project at
 * once. With one project a status group is one of ITS statuses. With all of
 * them it is one of the four stages every workflow is filed under — Not started
 * / Active / Done / Closed — because four projects author four workflows and
 * "Build" exists in only one of them.
 */
function buildGroups(lens, rows, groupBy, people) {
  if (groupBy === 'project') {
    return lens.entries.map(e => ({
      key: e.project.id,
      label: e.project.name,
      hue: e.project.personal ? HUE_TASK : HUE_PROJECT,
      kind: 'project',
      entry: e,
      project: e.project,
      tasks: rows.filter(r => (r.projectId || PERSONAL_ID) === e.project.id).sort(sortTasks),
    }));
  }

  if (groupBy === 'assignee') {
    /* One project: every member is a group, because an empty column is where
     * work is dropped to hand it over. Every project: only the people holding
     * something, or the list is seventeen headings over six people's work. */
    const seats = lens.project ? (lens.project.memberIds || []) : [];
    const ids = [...new Set([...seats, ...rows.map(r => r.assigneeId).filter(Boolean)])];
    const groups = ids.map(id => {
      const person = people.find(p => p.id === id);
      return {
        key: id,
        label: person?.name || 'Unknown',
        hue: HUE_PROJECT,
        kind: 'assignee',
        patch: { assigneeId: id },
        tasks: rows.filter(r => r.assigneeId === id).sort(sortTasks),
      };
    });
    if (!lens.project) groups.sort((x, y) => x.label.localeCompare(y.label));
    groups.push({
      key: UNASSIGNED, label: 'Unassigned', hue: 'gray', kind: 'assignee',
      patch: { assigneeId: null },
      tasks: rows.filter(r => !r.assigneeId).sort(sortTasks),
    });
    return groups;
  }

  if (groupBy === 'priority') {
    return PRIORITY_ORDER.map(p => ({
      key: p,
      label: PRIORITY[p].label,
      hue: PRIORITY[p].hue,
      kind: 'priority',
      patch: { priority: p },
      tasks: rows.filter(r => (r.priority || 'medium') === p).sort(sortTasks),
    }));
  }

  if (lens.project) {
    return (lens.project.statuses || PERSONAL_STATUSES).map(s => ({
      key: s.id,
      label: s.label,
      hue: s.hue,
      kind: 'status',
      group: s.group,
      patch: { status: s.id },
      tasks: rows.filter(r => r.status === s.id).sort(sortTasks),
    }));
  }

  return STATUS_GROUPS.map(g => ({
    key: g.id,
    label: g.label,
    hue: g.hue,
    kind: 'stage',
    tasks: rows.filter(r => statusMetaOf(lens.projectOf(r), r.status).group === g.id).sort(sortTasks),
  }));
}

/**
 * What a task takes on when it is dropped into, or created in, a group — or
 * null where that makes no sense. A task cannot be dragged between projects,
 * and a stage a project's workflow has no status in is not somewhere its work
 * can go.
 */
function groupPatch(group, project) {
  if (group.kind === 'project') return null;
  if (group.kind === 'stage') {
    const first = firstStatusOfGroup(project, group.key);
    return first && first.group === group.key ? { status: first.id } : null;
  }
  return group.patch || null;
}

/** Which DUE_BUCKETS entry open work falls in. Finished work is in none of them. */
function dueBucket(project, task) {
  if (isComplete(project, task)) return null;
  if (isOverdue(project, task)) return 'overdue';
  const due = toDay(task.dueDate);
  if (!due) return 'nodate';
  return daysBetween(TODAY, due) <= 7 ? 'week' : 'later';
}

/**
 * A new work item.
 *
 * `orgId` IS REQUIRED and it is always the OPERATOR's, never the project's.
 * The engagement is the client's; the labour is not — all 53 seeded items sit
 * under Northwind Systems even though one of the four projects belongs to
 * Halcyon Clinical. A builder that wrote no company at all would drop every
 * item raised during a demo out of every company-scoped roll-up on the desk
 * it was raised from.
 */
function newTask(project, patch, title, selfOrgId) {
  const fallback = firstStatusOfGroup(project, 'not_started') || (project.statuses || PERSONAL_STATUSES)[0];
  return {
    id: uid('tsk'),
    projectId: project.personal ? null : project.id,
    orgId: selfOrgId || null,
    parentId: null,
    title: title.trim(),
    description: '',
    status: fallback?.id,
    priority: 'medium',
    assigneeId: null,
    watcherIds: [],
    tags: [],
    startDate: null,
    dueDate: null,
    completedAt: null,
    estimateHours: null,
    timeSpentHours: 0,
    milestone: false,
    dependencies: [],
    checklists: [],
    fields: {},
    createdAt: dayKey(TODAY),
    updatedAt: dayKey(TODAY),
    ...patch,
  };
}

/* ==================================================================== *
 * Small shared pieces
 * ==================================================================== */

/**
 * A status tag for a CUSTOM status. StatusPill only knows the global STATUS
 * table; project statuses are authored per project, so they carry their own
 * hue and are drawn with the DS Chip in that hue.
 */
function StatusTag({ status, className }) {
  return <Chip accent={status.hue} icon={Circle} className={className}>{status.label}</Chip>;
}

function ProgressBar({ pct, hue, className }) {
  const { t, a } = useTheme();
  const c = a(hue);
  return (
    <span className={cx('block h-1.5 rounded-full overflow-hidden', t.bgSubtle, className)}>
      <span className={cx('block h-full rounded-full transition-[width]', c.solid)} style={{ width: `${pct}%` }} />
    </span>
  );
}

/**
 * A company's identity is a FIELD, not a hash. `abbr` and `hue` are stored on
 * the row because the shared avatar gradient collides two of the five
 * companies on one colour and gets three of the monograms wrong. A company
 * with no hue renders gray — an absent colour beats a colliding one.
 */
/* Monogram and CompanyCell now come from `@/ds` — they were written here and
 * in src/views/Workspace.jsx byte for byte, which is two spellings of the one
 * company column. */

/**
 * EFFORT, as a meter — tracked against estimated, with the hours on it.
 *
 * It replaces a percentage of rows done in every band that carried one. The
 * bar turns red past 100% rather than clamping silently, because "we are over
 * the estimate" is the only reading of this number anyone acts on.
 */
function EffortMeter({ effort, hue = HUE_PROJECT, className, width = 'w-24', compact }) {
  const { t, a } = useTheme();
  const tone = effort.over ? 'red' : hue;
  const c = a(tone);
  if (!effort.estimate) {
    return (
      <span className={cx('text-[11px] whitespace-nowrap', t.textMuted, className)}>
        {effort.tracked ? `${fmtHours(effort.tracked)} tracked · nothing estimated` : 'No effort recorded'}
      </span>
    );
  }
  /* Band 1 is 52px and never wraps, so the bar comes off there and the number
   * stays. The number was always the part anyone reads out loud. */
  if (compact) {
    return (
      <span className={cx('text-[11px] tabular-nums whitespace-nowrap', effort.over ? c.fg : t.textSecondary, className)}
        title={`${fmtHours(effort.tracked)} tracked against ${fmtHours(effort.estimate)} estimated`}>
        {fmtHours(effort.tracked)} of {fmtHours(effort.estimate)}
      </span>
    );
  }
  return (
    <span className={cx('inline-flex items-center gap-2 min-w-0', className)}>
      <span className={cx('block h-1.5 rounded-full overflow-hidden flex-shrink-0', t.bgSubtle, width)}>
        <span className={cx('block h-full rounded-full transition-[width]', c.solid)} style={{ width: `${effort.pct}%` }} />
      </span>
      <span className={cx('text-[11px] tabular-nums whitespace-nowrap', effort.over ? c.fg : t.textSecondary)}>
        {fmtHours(effort.tracked)} of {fmtHours(effort.estimate)}
      </span>
    </span>
  );
}

/**
 * What this company has shared of its engagements, said as a word.
 *
 * Never rendered for the operator's own row: a company does not grant itself
 * permission to read its own records.
 */
function GrantChip({ level }) {
  const meta = RUNG[level] || RUNG.none;
  const icon = level === 'work' ? Check : level === 'read' ? Eye : level === 'count' ? Hash : EyeOff;
  return <Chip accent={meta.accent} icon={icon}>{TYPE_LABEL.projects} · {meta.label}</Chip>;
}

/** `empty` is what an unset date reads as; pass '' to print nothing at all. */
function DueDateLabel({ value, overdue, className, empty = 'No due date' }) {
  const { t, a } = useTheme();
  const red = a('red');
  if (!value) return empty ? <span className={cx('text-xs', t.textMuted, className)}>{empty}</span> : null;
  return (
    <span className={cx('inline-flex items-center gap-1 text-xs whitespace-nowrap',
      overdue ? cx(red.fg, 'font-medium') : t.textSecondary, className)}>
      <Calendar size={ICON.xs} />
      {fmtDay(value)}
      {overdue && <span className="font-semibold">· overdue</span>}
    </span>
  );
}

function MilestoneMark({ size = 10, className }) {
  const { a } = useTheme();
  return (
    <span
      title="Milestone"
      className={cx('inline-block rotate-45 rounded-[2px] flex-shrink-0', a(HUE_MILESTONE).solid, className)}
      style={{ width: size, height: size }}
    />
  );
}

/** Property icons ClickUp shows next to a task name: description, checklist, dependency. */
function TaskGlyphs({ task, subtaskCount, blocked }) {
  const { t, a } = useTheme();
  const cl = checklistProgress(task);
  const deps = (task.dependencies || []).length;
  return (
    <span className={cx('inline-flex items-center gap-2 text-[10px] flex-shrink-0', t.textMuted)}>
      {task.description ? <Type size={ICON.xs} /> : null}
      {cl.total > 0 && (
        <span className="inline-flex items-center gap-0.5 tabular-nums">
          <ListChecks size={ICON.xs} />{cl.done}/{cl.total}
        </span>
      )}
      {subtaskCount > 0 && (
        <span className="inline-flex items-center gap-0.5 tabular-nums">
          <CornerDownRight size={ICON.xs} />{subtaskCount}
        </span>
      )}
      {deps > 0 && <Link2 size={ICON.xs} className={blocked ? a('red').fg : undefined} />}
      {blocked && <TriangleAlert size={ICON.xs} className={a('red').fg} />}
    </span>
  );
}

/** The dense trigger every inline cell editor shares. */
function CellButton({ onClick, active, muted, title, className, children }) {
  const { t, a } = useTheme();
  const c = a(HUE_PROJECT);
  return (
    <button
      onClick={onClick}
      title={title}
      className={cx('w-full flex items-center gap-1.5 px-1.5 py-1 rounded-md text-xs min-w-0 transition-colors text-left',
        active ? cx(c.soft, c.fgOnSoft) : cx(t.bgHover, muted ? t.textMuted : t.textSecondary), className)}
    >
      {children}
    </button>
  );
}

/** An input that commits on Enter and clears — the inline "+ Add task" row. */
function InlineAdd({ placeholder, label, onAdd, accent = HUE_PROJECT, indent = 0 }) {
  const { t, a } = useTheme();
  const [value, setValue] = useState('');
  const c = a(accent);
  const commit = () => {
    if (!value.trim()) return;
    onAdd(value);
    setValue('');
  };
  return (
    <div className="flex items-center gap-2 py-1" style={{ paddingLeft: indent }}>
      <Plus size={ICON.sm} className={c.fg} />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }}
        placeholder={placeholder}
        aria-label={label || String(placeholder || '').replace(/…$/, '')}
        className={cx('flex-1 min-w-0 bg-transparent outline-none text-xs py-1', t.text)}
      />
      {value.trim() && <Button size="xs" variant="soft" accent={accent} onClick={commit}>Add</Button>}
    </div>
  );
}

/* Pop-ups: every picker in this module opens `FloatMenu` with `usePopup` from the design
 * system (src/ds/overlays.jsx) — fixed, so a list or card that scrolls never clips it. They were
 * written here first and promoted in round three (W17.4). */

/* ==================================================================== *
 * Inline cell editors — read first, edit in place.
 *
 * A cell prints its value and opens its own editor. The list uses them as
 * columns and the two cards use them as facts, so a status, a date or a custom
 * field is changed the same way wherever it is seen.
 * ==================================================================== */

function StatusCell({ project, task, onChange }) {
  const pop = usePopup();
  const meta = statusMetaOf(project, task.status);
  const { a } = useTheme();
  return (
    <div className="relative min-w-0" ref={pop.ref}>
      <CellButton onClick={pop.toggle} active={pop.open} title="Change status">
        <StatusTag status={meta} />
      </CellButton>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={224}>
        <MenuLabel>Status</MenuLabel>
        {(project?.statuses || PERSONAL_STATUSES).map(s => (
          <MenuItem
            key={s.id} icon={Circle} iconClass={a(s.hue).fg} label={s.label}
            hint={STATUS_GROUPS.find(g => g.id === s.group)?.label}
            selected={s.id === task.status}
            onClick={() => { onChange(s.id); pop.close(); }}
          />
        ))}
      </FloatMenu>
    </div>
  );
}

/** A name in a picker's menu, with the status mark for a stored person who is not active. */
function PersonName({ person }) {
  return <>{person.name}{statusLabel(person) ? ' ' : ''}<PersonStatusMark person={person} /></>;
}

/**
 * A PERSON, IN A CELL. The name is a link to the person's card — a person is a
 * record like any other a row names (Phil, 2026-11-28) — and the chevron beside
 * it is the picker that changes who it is. They are two controls because a
 * link cannot sit inside a button, and the cell used to be one button. With
 * nobody chosen there is no name to link, so the whole cell is the picker.
 */
function PersonPick({ label, menuLabel, value, people, options, onChange, full, clearable = true, noneLabel = '—', clearLabel = 'Clear' }) {
  const pop = usePopup();
  const { t } = useTheme();
  const person = people.find(p => p.id === value);
  return (
    <div className="relative min-w-0" ref={pop.ref}>
      {person ? (
        <div className="flex items-center gap-1.5 pl-1.5 min-w-0">
          <Avatar name={person.name} size="sm" />
          <PersonLink id={person.id} className="text-xs whitespace-nowrap">
            {full ? person.name : person.name.split(' ')[0]}
          </PersonLink>
          <PersonStatusMark person={person} />
          <button onClick={pop.toggle} title={label} aria-label={label} aria-expanded={pop.open}
            className={cx('ml-auto p-1 rounded-md flex-shrink-0', t.bgHover, t.textMuted)}>
            <ChevronDown size={ICON.sm} className={pop.open ? 'rotate-180' : undefined} />
          </button>
        </div>
      ) : (
        <CellButton onClick={pop.toggle} active={pop.open} muted title={label}>
          <User size={ICON.sm} />
          <span className="truncate">{noneLabel}</span>
        </CellButton>
      )}
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={240}>
        <MenuLabel>{menuLabel || label}</MenuLabel>
        {/* W17.2: only active people are offered — plus the one already stored
            here, so opening the menu never changes the value by itself. */}
        {offerable(options.map(id => people.find(x => x.id === id)).filter(Boolean), [value]).map(p => (
          <MenuItem key={p.id} icon={User} label={<PersonName person={p} />} hint={p.title} selected={p.id === value}
            onClick={() => { onChange(p.id); pop.close(); }} />
        ))}
        {clearable && <MenuDivider />}
        {clearable && (
          <MenuItem icon={X} label={clearLabel} selected={!value} onClick={() => { onChange(null); pop.close(); }} />
        )}
      </FloatMenu>
    </div>
  );
}

function AssigneeCell({ task, people, memberIds, onChange }) {
  return (
    <PersonPick label="Assign" menuLabel="Assignee" value={task.assigneeId} people={people}
      options={memberIds.length ? memberIds : people.map(p => p.id)}
      noneLabel="Unassigned" clearLabel="Unassigned" onChange={onChange} />
  );
}

function PriorityCell({ task, onChange }) {
  const pop = usePopup();
  const { a } = useTheme();
  return (
    <div className="relative min-w-0" ref={pop.ref}>
      <CellButton onClick={pop.toggle} active={pop.open} title="Set priority">
        <PriorityFlag priority={task.priority || 'medium'} />
      </CellButton>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={176}>
        <MenuLabel>Priority</MenuLabel>
        {PRIORITY_ORDER.map(p => (
          <MenuItem key={p} icon={PRIORITY[p].icon} iconClass={a(PRIORITY[p].hue).fg} label={PRIORITY[p].label}
            selected={(task.priority || 'medium') === p}
            onClick={() => { onChange(p); pop.close(); }} />
        ))}
      </FloatMenu>
    </div>
  );
}

function DateCell({ value, overdue, onChange, label = 'Due date', empty }) {
  const pop = usePopup();
  return (
    <div className="relative min-w-0" ref={pop.ref}>
      <CellButton onClick={pop.toggle} active={pop.open} muted={!value} title={label}>
        <DueDateLabel value={value} overdue={overdue} empty={empty} />
      </CellButton>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={240}>
        <MenuLabel>{label}</MenuLabel>
        <div className="px-3 py-2">
          <Input
            type="date" accent={HUE_PROJECT} value={value ? String(value).slice(0, 10) : ''} aria-label={label} autoFocus
            onChange={(e) => onChange(e.target.value || null)}
          />
        </div>
        <MenuDivider />
        <MenuItem icon={X} label="Clear" onClick={() => { onChange(null); pop.close(); }} />
      </FloatMenu>
    </div>
  );
}

function NumberCell({ value, prefix, suffix = '', onChange, label }) {
  const pop = usePopup();
  const shown = value == null || value === ''
    ? null
    : (prefix === 'currency' ? formatCurrency(value) : `${value}${suffix}`);
  return (
    <div className="relative min-w-0" ref={pop.ref}>
      <CellButton onClick={pop.toggle} active={pop.open} muted={!shown} title={label}>
        <span className="truncate tabular-nums">{shown || '—'}</span>
      </CellButton>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={224}>
        <MenuLabel>{label}</MenuLabel>
        <div className="px-3 py-2">
          {/* The field is why the pop-up was opened, so it has the caret. */}
          <Input type="number" accent={HUE_PROJECT} value={value ?? ''} aria-label={label} autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter') pop.close(); }}
            onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
        </div>
      </FloatMenu>
    </div>
  );
}

/**
 * The field inside a text cell. It keeps its own draft so a `required` value —
 * a record's name — can be cleared and retyped without the record ever being
 * written with no name: a task with no title is a row nobody can click.
 */
function TextDraft({ value, label, required, onChange, onDone }) {
  const [draft, setDraft] = useState(value || '');
  return (
    <Input accent={HUE_PROJECT} value={draft} aria-label={label} autoFocus
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => { if (e.key === 'Enter') onDone(); }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (next.trim() || !required) onChange(next || null);
      }} />
  );
}

function TextCell({ value, onChange, label, required, strong, autoOpen }) {
  const pop = usePopup();
  const { t } = useTheme();
  const { toggle } = pop;
  const opened = useRef(false);
  /* A record that has just been created opens with its name ready to type over. */
  useEffect(() => {
    if (autoOpen && !opened.current) { opened.current = true; toggle(); }
  }, [autoOpen, toggle]);
  return (
    <div className="relative min-w-0" ref={pop.ref}>
      <CellButton onClick={pop.toggle} active={pop.open} muted={!value} title={label}>
        <span className={cx('truncate', strong && cx('font-medium', t.text))}>{value || '—'}</span>
      </CellButton>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={320}>
        <MenuLabel>{label}</MenuLabel>
        <div className="px-3 py-2">
          <TextDraft value={value} label={label} required={required} onChange={onChange} onDone={pop.close} />
        </div>
      </FloatMenu>
    </div>
  );
}

function SelectCell({ field, value, onChange }) {
  const pop = usePopup();
  const { a } = useTheme();
  const option = (field.options || []).find(o => o.id === value);
  return (
    <div className="relative min-w-0" ref={pop.ref}>
      <CellButton onClick={pop.toggle} active={pop.open} muted={!option} title={field.label}>
        {option ? <Chip accent={option.hue}>{option.label}</Chip> : <span className="truncate">—</span>}
      </CellButton>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={224}>
        <MenuLabel>{field.label}</MenuLabel>
        {(field.options || []).map(o => (
          <MenuItem key={o.id} icon={Circle} iconClass={a(o.hue).fg} label={o.label}
            selected={o.id === value} onClick={() => { onChange(o.id); pop.close(); }} />
        ))}
        <MenuDivider />
        <MenuItem icon={X} label="Clear" onClick={() => { onChange(null); pop.close(); }} />
      </FloatMenu>
    </div>
  );
}

/** `full` prints the whole name — a fact in a card has the room a list column does not. */
function PersonCell({ field, value, people, memberIds, onChange, full, clearable = true }) {
  return (
    <PersonPick label={field.label} value={value} people={people} full={full} clearable={clearable}
      options={memberIds.length ? memberIds : people.map(p => p.id)} onChange={onChange} />
  );
}

/** Dispatch a custom field to the right inline editor. */
function CustomCell({ field, task, people, memberIds, onChange, full }) {
  const value = (task.fields || {})[field.id];
  if (field.type === 'select') return <SelectCell field={field} value={value} onChange={onChange} />;
  if (field.type === 'person') return <PersonCell field={field} value={value} people={people} memberIds={memberIds} onChange={onChange} full={full} />;
  if (field.type === 'date') return <DateCell value={value || null} onChange={onChange} label={field.label} empty="—" />;
  if (field.type === 'number') return <NumberCell value={value} onChange={onChange} label={field.label} />;
  if (field.type === 'currency') return <NumberCell value={value} prefix="currency" onChange={onChange} label={field.label} />;
  if (field.type === 'checkbox') {
    return (
      <div className="px-1.5">
        <Checkbox accent={HUE_PROJECT} checked={!!value} onChange={(v) => onChange(v)} />
      </div>
    );
  }
  return <TextCell value={value} onChange={onChange} label={field.label} />;
}

/** Read-only rendering of a custom field value — board cards and the calendar. */
function CustomChip({ field, value, people }) {
  const { t } = useTheme();
  if (value == null || value === '') return null;
  if (field.type === 'select') {
    const o = (field.options || []).find(x => x.id === value);
    return o ? <Chip accent={o.hue} title={field.label}>{o.label}</Chip> : null;
  }
  if (field.type === 'person') {
    const p = people.find(x => x.id === value);
    return p ? <Chip accent={HUE_PROJECT} icon={User} title={field.label}>{statusLabel(p) ? `${p.name} (${statusLabel(p).toLowerCase()})` : p.name}</Chip> : null;
  }
  if (field.type === 'checkbox') {
    return value ? <Chip accent="emerald" icon={Check} title={field.label}>{field.label}</Chip> : null;
  }
  if (field.type === 'currency') return <Chip accent="lime" title={field.label}>{formatCurrency(value)}</Chip>;
  if (field.type === 'date') return <Chip accent="blue" icon={Calendar} title={field.label}>{fmtDay(value)}</Chip>;
  if (field.type === 'number') {
    return <Chip accent="slate" title={field.label}>{field.label}: {value}</Chip>;
  }
  return <Chip accent="slate" title={field.label} className={t.text}>{String(value)}</Chip>;
}

/* ==================================================================== *
 * The page
 * ==================================================================== */

/**
 * The store slices this module reads. The page and both cards ask through this
 * one hook, so "whose engagement is this?", "what have they shared?" and "which
 * project does this task belong to?" are answered from ONE state and no two
 * surfaces can disagree. `canSee()` takes a plain state object, so `tenancy` is
 * exactly the two collections the boundary is made of rather than the store.
 */
function useWork() {
  const projects = useStore(s => s.projects);
  const tasks = useStore(s => s.tasks);
  const people = useStore(s => s.directory);
  const currentUser = useStore(s => s.currentUser);
  const organizations = useStore(s => s.organizations);
  const settings = useStore(s => s.settings);
  const multiCompany = useMultiCompany();

  const personal = useMemo(() => personalProject(currentUser), [currentUser]);
  const tenancy = useMemo(
    () => ({ organizations: organizations || [], settings: settings || {} }),
    [organizations, settings],
  );
  /* A task with no project is on the personal list; one whose project has been
   * deleted has nowhere to be, and answers null. */
  const projectOf = useCallback(
    (task) => (task?.projectId ? (projects || []).find(p => p.id === task.projectId) || null : personal),
    [projects, personal],
  );

  return useMemo(() => ({
    projects: projects || [], tasks: tasks || [], people: people || [],
    currentUser, personal, tenancy, multiCompany, projectOf,
  }), [projects, tasks, people, currentUser, personal, tenancy, multiCompany, projectOf]);
}

/** The address bar, read now — the router's snapshot is one hashchange behind it. */
function addressBar() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const params = {};
  if (queryPart) for (const [k, v] of new URLSearchParams(queryPart)) params[k] = v;
  return { segments: pathPart.split('/').filter(Boolean).map(decodeURIComponent), params };
}

/** `#/projects/<menu>` with whatever the address was already carrying. */
function hrefFor(menuId, params) {
  const query = Object.entries(params || {})
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%3A/gi, ':')}`)
    .join('&');
  return `#/projects/${encodeURIComponent(menuId)}${query ? `?${query}` : ''}`;
}

/**
 * THE ADDRESS. `#/projects/<all|projectId>` names the page and nothing else —
 * the second segment is only ever the menu — and `?card=task:<id>` names the
 * card open over it.
 *
 * Everything this module used to write still lands: `/<project>/<view>` (the
 * drawing was a path segment), `/<project>/<view>/<task>` (so was the card),
 * the hand-built `/<project>/<task>` that drew a header over an empty body, a
 * bare `/<task>` from anything that linked a record without naming its project,
 * and a project's key. `stale` says the address should be rewritten; the page
 * is already right before that happens.
 */
function readAddress(route, projects, tasks) {
  const [, sub, second, third] = route.segments || [];
  const isView = (v) => VIEWS.some(x => x.value === v);
  const taskBy = (id) => (id ? tasks.find(ts => ts.id === id) || null : null);

  if (!sub) return { menuId: ALL_ID };
  if (sub === ALL_ID) return { menuId: ALL_ID, stale: !!second };

  if (sub === PERSONAL_ID || projects.some(p => p.id === sub)) {
    if (!second) return { menuId: sub };
    const view = isView(second) ? second : null;
    const task = taskBy(third) || (view ? null : taskBy(second));
    return { menuId: sub, stale: true, view, taskId: task ? task.id : null };
  }

  const task = taskBy(sub);
  if (task) return { menuId: task.projectId || PERSONAL_ID, stale: true, taskId: task.id };

  const keyed = projects.find(p => p.key && p.key.toLowerCase() === String(sub).toLowerCase());
  if (keyed) return { menuId: keyed.id, stale: true };

  /* Nothing by that name — a deleted project, a mistyped link. The whole list,
   * not a header over an empty page. */
  return { menuId: ALL_ID, stale: true };
}

export default function Projects({ route: routeProp }) {
  const { t, a } = useTheme();
  const liveRoute = useRoute();
  const route = routeProp || liveRoute;
  const { projects, tasks, people, currentUser, personal, tenancy, multiCompany, projectOf } = useWork();

  const address = useMemo(() => readAddress(route, projects, tasks), [route, projects, tasks]);
  const menuId = address.menuId;
  const isAll = menuId === ALL_ID;

  const [newProject, setNewProject] = useState(false);
  /* View controls are not addresses (docs/playbooks/phase3-build.md §2). They
   * are page state, so they hold still while the menu changes underneath. */
  const [drawingChoice, setDrawingChoice] = useState(() => address.view || 'list');
  const [groupChoice, setGroupChoice] = useState(null);
  const [showSubtasks, setShowSubtasks] = useState(true);
  const [hiddenColumns, setHiddenColumns] = useState(() => new Set(['estimate']));
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const menuRef = useRef(null);

  /* AN OLD ADDRESS IS REWRITTEN, NOT FOLLOWED. `replace`, so Back does not land
   * on the address that was just corrected and bounce forward again.
   *
   * It is rewritten from the address bar, not from the route this render was
   * given. The two differ for one tick whenever something else has just moved
   * the hash — deleting a project closes its card and removes the project in
   * the same click, and rewriting from the older of the two put the closed
   * card's address back. */
  useEffect(() => {
    if (!address.stale) return;
    const live = addressBar();
    const now = readAddress(live, projects, tasks);
    if (!now.stale) return;
    if (now.view) setDrawingChoice(now.view);
    const params = { ...live.params };
    if (now.taskId) params.card = `task:${now.taskId}`;
    window.location.replace(hrefFor(now.menuId, params));
  }, [address, projects, tasks]);

  /* The menu shrinks by scrolling, so the chosen project can be off its edge. */
  useEffect(() => {
    const el = menuRef.current ? menuRef.current.querySelector('[aria-pressed="true"]') : null;
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [menuId]);

  /* Resolved once per render rather than per row per predicate — the menu, the
   * filters, the counts and every drawing ask the same question of one list. */
  const entries = useMemo(
    () => [...projects, personal].map(p => entryFor(p, tasks, tenancy)),
    [projects, personal, tasks, tenancy],
  );

  /**
   * THE GRANT, APPLIED BEFORE ANYTHING ELSE.
   *
   *   visible  projects we may open — these are the menu
   *   counted  companies that share a number and no rows
   *   (hidden) not shared at all, and not named — a `none` grant means we are
   *            not even told the engagement exists, so there is nothing
   *            truthful to print about it
   *
   * It is resolved before the menu is built, because a menu entry reading
   * "Parkway rollout" has already leaked the engagement the grant withheld.
   */
  const { visible, counted } = useMemo(() => {
    const vis = [];
    const cnt = new Map();
    for (const e of entries) {
      if (e.level === 'read' || e.level === 'work') { vis.push(e); continue; }
      if (e.level === 'count') {
        const key = e.org?.id || 'unknown';
        const at = cnt.get(key) || { org: e.org, n: 0 };
        at.n += 1;
        cnt.set(key, at);
      }
    }
    return { visible: vis, counted: [...cnt.values()] };
  }, [entries]);

  const current = isAll ? null : entries.find(e => e.project.id === menuId) || null;
  const blocked = !!current && !visible.includes(current);
  const project = current && !blocked ? current.project : null;

  const inScope = useMemo(
    () => (isAll ? visible : (current && !blocked ? [current] : [])),
    [isAll, visible, current, blocked],
  );
  const rows = useMemo(() => inScope.flatMap(e => e.rows), [inScope]);

  /* SINGLE-COMPANY MODE (src/lib/tenancy.js). With the multi-company layer off
   * there is no company filter and no By-company drawing. With it on, both
   * belong to All — one project is one company's, so there is nothing to split. */
  const companyLayer = multiCompany && isAll;
  const drawing = companyLayer && route.params?.view === COMPANY_VIEW.value ? COMPANY_VIEW.value : drawingChoice;
  const drawings = companyLayer ? [...VIEWS, COMPANY_VIEW] : VIEWS;
  const setDrawing = (v) => {
    if (v === COMPANY_VIEW.value) { navigate('projects', ALL_ID, null, { view: v }); return; }
    setDrawingChoice(v);
    if (route.params?.view) navigate('projects', menuId);
  };

  const groupOptions = GROUP_BY.filter(g => isAll || !g.allOnly);
  const groupBy = groupOptions.some(g => g.value === groupChoice) ? groupChoice : (isAll ? 'project' : 'status');
  const grouped = drawing === 'list' || drawing === 'board';

  /* Counts are computed over every task the menu has put on screen, not the
   * filtered view, so an option says how many exist rather than how many
   * survive the filters already set — the latter reads as options vanishing as
   * you work. */
  const FILTER_DEFS = useMemo(() => {
    const defs = [];

    if (companyLayer) {
      const orgs = new Map();
      const tally = new Map();
      for (const e of inScope) {
        if (!e.org) continue;
        orgs.set(e.org.id, e.org);
        tally.set(e.org.id, (tally.get(e.org.id) || 0) + e.rows.length);
      }
      /* COMPANY FIRST: which company's work this is, is read before anything
       * that narrows it further. */
      defs.push({
        id: 'company', label: 'Company', icon: Building2,
        options: [...orgs.values()]
          .map(o => ({ value: o.id, label: o.name, dot: a(o.hue || 'gray').dot, count: tally.get(o.id) || 0 }))
          .sort((x, y) => x.label.localeCompare(y.label)),
      });
    }

    const byAssignee = optionCounts(rows, r => r.assigneeId || UNASSIGNED);
    /* "Assigned to", not "Assignee": the pill prints its value after its name,
     * and the Group-by menu beside it already has an entry called Assignee. */
    defs.push({
      id: 'assignee', label: 'Assigned to', icon: User,
      options: [
        ...[...byAssignee.keys()].filter(id => id !== UNASSIGNED)
          .map(id => ({ value: id, label: people.find(p => p.id === id)?.name || 'Unknown', count: byAssignee.get(id) }))
          .sort((x, y) => x.label.localeCompare(y.label)),
        ...(byAssignee.has(UNASSIGNED)
          ? [{ value: UNASSIGNED, label: 'Unassigned', count: byAssignee.get(UNASSIGNED) }]
          : []),
      ],
    });

    const byDue = optionCounts(rows, r => dueBucket(projectOf(r), r));
    defs.push({
      id: 'due', label: 'Due', icon: CalendarClock,
      options: DUE_BUCKETS.map(b => ({ value: b.value, label: b.label, count: byDue.get(b.value) || 0 })),
    });

    return defs;
  }, [companyLayer, inScope, rows, people, projectOf, a]);

  /* A FILTER NEVER NARROWS THE LIST FROM OFF SCREEN. A choice made in one
   * project is kept — "assigned to Priya" should survive a change of project —
   * but it only applies where the control can show it: a person with no work in
   * this project, or a company filter while one project is open, is not in the
   * option list and so is not in force. */
  const active = useMemo(() => {
    const out = {};
    for (const f of FILTER_DEFS) {
      const kept = (filters[f.id] || []).filter(v => f.options.some(o => o.value === v));
      if (kept.length) out[f.id] = kept;
    }
    return out;
  }, [FILTER_DEFS, filters]);

  const companyOfRow = useMemo(
    () => new Map(inScope.map(e => [e.project.id, e.org?.id || null])),
    [inScope],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(r => {
      if (!passes(active.company, companyOfRow.get(r.projectId || PERSONAL_ID))) return false;
      if (!passes(active.assignee, r.assigneeId || UNASSIGNED)) return false;
      if (!passes(active.due, dueBucket(projectOf(r), r))) return false;
      // Search layers ON TOP of the filters rather than replacing them.
      if (!q) return true;
      if (r.title.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q)) return true;
      return isAll && (projectOf(r)?.name || '').toLowerCase().includes(q);
    });
  }, [rows, active, query, companyOfRow, projectOf, isAll]);

  /* A subtask whose parent was filtered away is listed on its own line, or a
   * filter reading "Overdue 6" would open a list of five. */
  const topLevel = useMemo(() => {
    const ids = new Set(filtered.map(r => r.id));
    return filtered.filter(r => !r.parentId || !ids.has(r.parentId));
  }, [filtered]);

  const filtering = query.trim() !== '' || Object.keys(active).length > 0;
  const clearFilters = () => { setFilters({}); setQuery(''); };

  const stats = useMemo(() => {
    let open = 0, overdue = 0;
    for (const e of visible) {
      for (const ts of e.rows) {
        if (!isComplete(e.project, ts)) open += 1;
        if (isOverdue(e.project, ts)) overdue += 1;
      }
    }
    return { open, overdue };
  }, [visible]);

  /* The roll-up, at the altitude the menu is standing at. */
  const total = useMemo(() => inScope.reduce((acc, e) => addEffort(acc, e.effort), NO_EFFORT), [inScope]);

  /* What every drawing is handed: one project or all of them, and how to find
   * a task's own project — its statuses, its fields, its members. */
  const lens = useMemo(
    () => ({ all: isAll, project, entries: inScope, projectOf }),
    [isAll, project, inScope, projectOf],
  );

  /* THE MENU — click two. All, each project we may open by name, the personal
   * list. It is the only control that changes which list is showing. */
  const menu = useMemo(() => [
    { value: ALL_ID, label: 'All', icon: Layers, accent: HUE_PROJECT },
    ...visible.filter(e => !e.project.personal)
      .map(e => ({ value: e.project.id, label: e.project.name, accent: HUE_PROJECT })),
    { value: PERSONAL_ID, label: personal.name, icon: User, accent: HUE_TASK },
  ], [visible, personal]);

  const hue = project?.personal ? HUE_TASK : HUE_PROJECT;
  const named = visible.filter(e => !e.project.personal).length;

  /* A new task opens as its card, like every other "New …" in the product. It
   * used to write a row called "New task" and open nothing. */
  const addTask = () => {
    if (!project) return;
    const task = addTo('tasks', newTask(project, {}, NEW_TASK_TITLE, operatorId()));
    openCard('task', task.id);
  };

  /* The By-company drawing adds projects up, so it is narrowed by project: one
   * with no task left after the filters has nothing to add. */
  const shownEntries = filtering
    ? inScope.filter(e => filtered.some(r => (r.projectId || PERSONAL_ID) === e.project.id))
    : inScope;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={Briefcase}
        module={MODULE}
        title="Projects"
        /* The subtitle always tells the truth about what is on screen: what
         * the menu chose when nothing narrows it — every project, or one
         * project's identity sentence, each clause derived and none typed in —
         * and "9 of 53 shown" the moment something does. */
        subtitle={blocked ? 'Not shared with us' : subsetLabel(
          filtered.length,
          rows.length,
          current
            ? <ProjectLine entry={current} people={people} />
            /* The numbers lead. The menu is the widest thing in band 1, so at
               a laptop width this line is cut short — and what it is cut down
               to should be the part that changes. */
            : line([
              `${stats.open} tasks open`,
              `${stats.overdue} overdue`,
              `${named} ${named === 1 ? 'project' : 'projects'} and your personal list`,
            ]),
        )}
        nav={
          <div ref={menuRef} className="flex min-w-0">
            <SubTabs inline items={menu} value={menuId} onChange={(v) => navigate('projects', v)} />
          </div>
        }
        /* The primary makes the thing the list is a list of. All is every
         * project, so it starts a project; a project is its tasks. */
        primary={project
          ? <Button variant="grad" module={gradKeyFor(project)} icon={Plus} onClick={addTask}>New task</Button>
          : <Button variant="grad" module={MODULE} icon={Plus} onClick={() => setNewProject(true)}>New project</Button>}
        actions={
          /* Hours add up across projects; a percentage of rows done does not.
             The menu is the widest thing in band 1, so this sheds first — the
             band is 52px and its height may not change with the window. */
          <span className="hidden min-[1700px]:flex items-center gap-2">
            <EffortMeter effort={total} hue={hue} />
            <Divider vertical className="h-5" />
          </span>
        }
        filterBar={
          <div className="flex items-center min-w-0">
            <div className="flex-1 min-w-0">
              <FilterBar
                accent={hue}
                filters={FILTER_DEFS}
                value={active}
                onChange={setFilters}
                onClearAll={clearFilters}
                search={
                  <ScopedSearch
                    value={query}
                    onChange={setQuery}
                    /* Names its own scope, so it can never be mistaken for the
                       global field in the bar above. */
                    scope={`${rows.length} tasks`}
                    accent={hue}
                    width="w-[150px]"
                  />
                }
              >
                {/* HOW THE LIST IS DRAWN, after what narrows it. These shape
                    the same tasks rather than choosing different ones, so they
                    sit in the filter row and outside any active-filter count. */}
                <ViewSwitcher items={drawings} value={drawing} onChange={setDrawing} inline className="flex-shrink-0" />
                {grouped && (
                  <GroupByControl options={groupOptions} value={groupBy} onChange={setGroupChoice} accent={hue} />
                )}
                {drawing === 'list' && (
                  <ColumnsControl
                    project={project}
                    hidden={hiddenColumns} onChange={setHiddenColumns}
                    showSubtasks={showSubtasks} onShowSubtasks={setShowSubtasks}
                    accent={hue}
                  />
                )}
              </FilterBar>
            </div>
            {/* THE PROJECT'S OWN CARD, from a control that says what it opens.
                It sits outside the scrolling half of the row, so a narrow
                window cannot push it off the end. The personal list has no
                settings — gated by type, not disabled. */}
            {project && !project.personal && (
              /* -ml-3 takes back most of the filter bar's own right padding, so
                 the scrolling half keeps the room at a laptop width. */
              <div className="pr-4 -ml-3 flex-shrink-0">
                <HeaderButton icon={Settings2} accent={hue} onClick={() => openCard('project', project.id)}>
                  Project settings
                </HeaderButton>
              </div>
            )}
          </div>
        }
      />

      <PageBody width={drawing === 'board' || drawing === 'timeline' ? 'max-w-7xl' : 'max-w-6xl'}>
        <div className="space-y-4">
          {/* THE GRANT IS ENFORCED, NOT DECORATED. A link into an engagement
              whose company shares its projects at Count or lower lands here,
              and the screen says which of the two it is looking at: a company
              that told us how many and no more, or one that shared nothing.
              An empty list would have said neither. */}
          {blocked && (
            <EmptyState
              icon={Lock}
              title={current.level === 'count'
                ? `${current.org?.name || 'This company'} shares how many, not which`
                : `${current.org?.name || 'This company'} has not shared its projects`}
              hint={current.level === 'count'
                ? 'The work items behind the number stay with the company that owns them.'
                : `Ask ${current.org?.name || 'them'} to raise Projects to Read before opening this engagement.`}
              action={<Button variant="soft" accent={HUE_PROJECT} icon={Layers} onClick={() => navigate('projects', ALL_ID)}>All projects</Button>}
            />
          )}

          {!blocked && filtering && !filtered.length && (
            <EmptyState
              icon={Briefcase}
              title="No tasks match"
              action={<Button variant="soft" accent={hue} icon={X} onClick={clearFilters}>Clear filters</Button>}
            />
          )}

          {!blocked && (!filtering || filtered.length > 0) && (
            <>
              {drawing === 'list' && (
                <ListView
                  lens={lens} rows={filtered} topLevel={topLevel} people={people}
                  groupBy={groupBy} hidden={hiddenColumns} showSubtasks={showSubtasks}
                  pruneEmpty={filtering}
                />
              )}
              {drawing === 'board' && (
                <BoardView
                  lens={lens} rows={filtered} topLevel={topLevel} people={people}
                  groupBy={groupBy} pruneEmpty={filtering}
                />
              )}
              {drawing === 'calendar' && <CalendarView lens={lens} rows={filtered} />}
              {drawing === 'timeline' && <TimelineView lens={lens} rows={filtered} people={people} />}
              {drawing === COMPANY_VIEW.value && <CompanyRollup entries={shownEntries} people={people} />}
            </>
          )}

          {/* THE REDACTION LINE. A company at Count tells us how many
              engagements it has and shows us none of them, and the desk says
              so — an empty list and a withheld list look identical unless the
              screen names which one you are looking at. */}
          {companyLayer && counted.length > 0 && (
            <div className={cx('flex items-center gap-2 flex-wrap text-xs px-1', t.textMuted)}>
              <Lock size={ICON.sm} />
              <span>Shared as a count only:</span>
              {counted.map(c => (
                <Chip key={c.org?.id || 'unknown'} accent={c.org?.hue || 'gray'} icon={Building2}>
                  {c.org?.name || 'A company'} · {c.n} {c.n === 1 ? 'engagement' : 'engagements'}
                </Chip>
              ))}
            </div>
          )}
        </div>
      </PageBody>

      <NewProjectModal
        open={newProject}
        people={people}
        currentUser={currentUser}
        tenancy={tenancy}
        multiCompany={multiCompany}
        onClose={() => setNewProject(false)}
      />
    </div>
  );
}

/**
 * Everything one project needs said about it, resolved once.
 *
 * The grant is resolved HERE, before the menu or any filter is built, because a
 * company at `count` must not contribute a menu entry or a filter option either
 * — an option reading "Parkway Logistics (2)" has already leaked the rows the
 * grant withheld.
 */
function entryFor(project, tasks, tenancy) {
  const rows = tasksOfProject(tasks, project.id);
  const selfId = tenancy.settings?.selfOrgId || null;
  /* The personal list is a synthetic project with no row of its own, and the
   * tasks under it are stamped with the operator. It rolls up there too — a
   * `No company` bucket would be a fifth company that does not exist. */
  const orgId = project.personal ? selfId : project.orgId;
  const org = companyOf(tenancy.organizations, orgId);
  return {
    project,
    rows,
    org,
    self: !orgId || orgId === selfId,
    kind: kindOf(project, selfId),
    effort: effortOf(rows),
    progress: progressOf(project, rows),
    /* The personal list is nobody's engagement, so it is never gated. */
    level: project.personal ? 'work' : canSee(tenancy, project.orgId, 'projects'),
  };
}

/**
 * The identity sentence a project carries wherever it is named. `brief` is for
 * a row that draws the hours and the date beside the sentence: said once.
 */
function projectLine(entry, people, brief) {
  const owner = (people || []).find(p => p.id === entry.project.ownerId);
  return line([
    KIND[entry.kind].label,
    entry.kind === 'engagement' ? entry.org?.name : null,
    owner ? `owner ${owner.name}` : null,
    !brief && entry.project.dueDate
      ? `${entry.kind === 'engagement' ? 'ships' : 'target'} ${fmtDay(entry.project.dueDate)}`
      : null,
    brief ? null : effortSentence(entry.effort),
  ]);
}

/**
 * The same sentence where a link can live — a heading, a subtitle. The owner is
 * a person, and a person's name is a link to their card. `projectLine` stays
 * for the one place the sentence sits inside a button, where a link cannot.
 */
function ProjectLine({ entry, people, brief }) {
  const owner = (people || []).find(p => p.id === entry.project.ownerId);
  const parts = [
    KIND[entry.kind].label,
    entry.kind === 'engagement' ? entry.org?.name : null,
    owner ? <>owner <PersonLink id={owner.id} /><PersonStatusMark person={owner} className="ml-1" /></> : null,
    !brief && entry.project.dueDate
      ? `${entry.kind === 'engagement' ? 'ships' : 'target'} ${fmtDay(entry.project.dueDate)}`
      : null,
    brief ? null : effortSentence(entry.effort),
  ].filter(Boolean);
  return parts.map((part, i) => <React.Fragment key={i}>{i > 0 ? ' · ' : ''}{part}</React.Fragment>);
}

/**
 * THE COMPANY ROLL-UP — the same projects, added up per company.
 *
 * Multi-company only. It is the reason effort had to roll up at all: a
 * company's hours are its projects' hours summed, and its projects' hours are
 * its work items' hours summed. Northwind sorts with everyone rather than being
 * special-cased to the top, but it carries the words `Our own work` so the
 * reader can tell which row is the operator's own.
 *
 * A company is a record, so its name opens its card; a project row is a menu
 * choice, so it changes the page.
 */
function CompanyRollup({ entries, people }) {
  const { t } = useTheme();

  const groups = useMemo(() => {
    const map = new Map();
    for (const e of entries) {
      const key = e.org?.id || 'none';
      const at = map.get(key) || { org: e.org, self: e.self, level: e.level, rows: [], effort: NO_EFFORT };
      at.rows.push(e);
      at.effort = addEffort(at.effort, e.effort);
      map.set(key, at);
    }
    return [...map.values()].sort((x, y) => (x.org?.name || '').localeCompare(y.org?.name || ''));
  }, [entries]);

  if (!groups.length) return null;

  return (
    <div className="space-y-3">
      {groups.map(g => (
        <Card key={g.org?.id || 'none'} className="overflow-hidden">
          <div className={cx('flex items-center gap-3 flex-wrap', DENSITY.cardPad)}>
            <Monogram org={g.org} size={28} />
            <div className="min-w-0">
              {g.org
                ? (
                  <button onClick={() => openCard('company', g.org.id)}
                    className={cx('text-sm font-medium truncate max-w-full text-left hover:underline', t.text)}>
                    {g.org.name}
                  </button>
                )
                : <p className={cx('text-sm font-medium truncate', t.text)}>No company</p>}
              <p className={cx('text-xs', t.textMuted)}>
                {line([
                  `${g.rows.length} ${g.rows.length === 1 ? 'project' : 'projects'}`,
                  `${g.effort.items} work ${g.effort.items === 1 ? 'item' : 'items'}`,
                ])}
              </p>
            </div>
            <span className="flex-1" />
            {g.self
              ? <Chip accent="slate" icon={Building2}>Our own work</Chip>
              : <GrantChip level={g.level} />}
            <EffortMeter effort={g.effort} width="w-32" />
          </div>

          <div className={cx('border-t divide-y', t.borderLight, t.divide)}>
            {g.rows.map(e => (
              <button
                key={e.project.id}
                onClick={() => navigate('projects', e.project.id)}
                className={cx('w-full flex items-center gap-3 px-4 py-2 text-left', t.bgHover)}
              >
                <IconTile icon={e.project.personal ? User : Briefcase} accent={e.project.personal ? HUE_TASK : HUE_PROJECT} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className={cx('block text-xs font-medium truncate', t.text)}>{e.project.name}</span>
                  <span className={cx('block text-[11px] truncate', t.textMuted)}>{projectLine(e, people, true)}</span>
                </span>
                <EffortMeter effort={e.effort} width="w-20" />
                {/* Overdue means the PROJECT's own date has passed with work
                    still open — not that one item inside it is late. */}
                <DueDateLabel value={e.project.dueDate}
                  overdue={!!e.project.dueDate && toDay(e.project.dueDate) < TODAY && e.progress.pct < 100} />
              </button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ==================================================================== *
 * Store mutations
 * ==================================================================== */

/**
 * W17.12: a task with a required custom field left empty is not completed or
 * closed — from the card, a list row, a subtask line or a board drop alike.
 * Every route comes through `toggleComplete` or `setStatus`, and both ask here.
 * A refused close opens the task's card, which names the empty field and is
 * where it is filled in; nothing changes silently. True when the close may go on.
 */
function mayFinish(task) {
  const check = canClose('task', task);
  if (check.ok) return true;
  openCard('task', task.id);
  return false;
}

function toggleComplete(project, task) {
  const done = isComplete(project, task);
  const target = done
    ? (firstStatusOfGroup(project, 'active') || firstStatusOfGroup(project, 'not_started'))
    : firstStatusOfGroup(project, 'done');
  if (!target) return;
  if (!done && !mayFinish(task)) return;
  patchIn('tasks', task.id, {
    status: target.id,
    completedAt: done ? null : dayKey(TODAY),
    updatedAt: dayKey(TODAY),
  });
}

function patchTask(id, patch) {
  patchIn('tasks', id, { ...patch, updatedAt: dayKey(TODAY) });
}

/** Status changes carry the completion stamp with them, wherever they are made. */
function setStatus(project, task, statusId) {
  const meta = statusMetaOf(project, statusId);
  const finished = meta.group === 'done' || meta.group === 'closed';
  if (finished && !isComplete(project, task) && !mayFinish(task)) return;
  patchTask(task.id, { status: statusId, completedAt: finished ? (task.completedAt || dayKey(TODAY)) : null });
}

function patchField(task, fieldId, value) {
  const fields = { ...(task.fields || {}) };
  if (value == null || value === '') delete fields[fieldId];
  else fields[fieldId] = value;
  patchTask(task.id, { fields });
}

/* ==================================================================== *
 * View controls — the filter row's second half
 * ==================================================================== */

/**
 * A dropdown trigger at the header's own height.
 *
 * The band runs ONE control height and ONE radius; FilterPill is taller and
 * rounder, so a group-by pill next to the scoped search dragged a second height
 * into a row that had just been flattened to one. Same shape as the filter
 * controls beside it on the filter bar, because they belong to the same band.
 */
function HeaderMenuButton({ icon: Icon, label, active, open, onClick, accent = HUE_PROJECT }) {
  const { t, a } = useTheme();
  const c = a(accent);
  return (
    <button
      onClick={onClick}
      aria-expanded={open}
      className={cx('flex items-center gap-1.5 px-2.5 rounded-lg border transition-colors max-w-[14rem]',
        CONTROL_H, t.bgInput, active ? cx(c.borderStrong, t.text) : cx(t.borderLight, t.textSecondary))}
    >
      {Icon && <Icon size={ICON.base} className={cx('flex-shrink-0', active ? c.fg : t.textMuted)} />}
      <span className="text-xs truncate">{label}</span>
      <ChevronDown size={ICON.sm} className={cx('flex-shrink-0', t.textMuted, open && 'rotate-180')} />
    </button>
  );
}

/** The same control with nothing to drop down: it does one thing and says what. */
function HeaderButton({ icon: Icon, accent = HUE_PROJECT, onClick, children }) {
  const { t, a } = useTheme();
  const c = a(accent);
  return (
    <button
      onClick={onClick}
      className={cx('flex items-center gap-1.5 px-2.5 rounded-lg border transition-colors whitespace-nowrap',
        CONTROL_H, t.bgInput, t.borderLight, t.text, t.bgHover)}
    >
      {Icon && <Icon size={ICON.base} className={cx('flex-shrink-0', c.fg)} />}
      <span className="text-xs font-medium">{children}</span>
    </button>
  );
}

function GroupByControl({ options, value, onChange, accent = HUE_PROJECT }) {
  const pop = usePopup();
  const current = options.find(g => g.value === value) || options[0];
  return (
    <div className="relative flex-shrink-0" ref={pop.ref}>
      {/* The control names its VALUE, not its category — "Group · Status", the
          same rule the filter chips follow. */}
      <HeaderMenuButton icon={current.icon} label={`Group · ${current.label}`} active accent={accent}
        open={pop.open} onClick={pop.toggle} />
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={224}>
        <MenuLabel>Group by</MenuLabel>
        {options.map(g => (
          <MenuItem key={g.value} icon={g.icon} label={g.label} selected={g.value === value}
            onClick={() => { onChange(g.value); pop.close(); }} />
        ))}
      </FloatMenu>
    </div>
  );
}

/**
 * Which columns the list draws. With one project open that is its custom
 * fields as well; with every project open there are none to offer, because a
 * field only means something inside the project that authored it.
 */
function ColumnsControl({ project, hidden, onChange, showSubtasks, onShowSubtasks, accent = HUE_PROJECT }) {
  const pop = usePopup();
  const fields = project?.fields || [];
  const toggle = (id) => onChange(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  // The control names the columns it is hiding rather than counting them —
  // "Columns · Estimate +1", the same rule the filter chips follow.
  const hiddenLabels = [...CORE_COLUMNS, ...fields]
    .filter(col => hidden.has(col.id))
    .map(col => col.label);
  return (
    <div className="relative flex-shrink-0" ref={pop.ref}>
      <HeaderMenuButton
        icon={Columns3}
        label={hiddenLabels.length
          ? `Columns · ${hiddenLabels[0]}${hiddenLabels.length > 1 ? ` +${hiddenLabels.length - 1}` : ''}`
          : 'Columns'}
        active={hiddenLabels.length > 0} accent={accent} open={pop.open} onClick={pop.toggle} />
      <FloatMenu open={pop.open} anchorRef={pop.ref} align="right" width={256}>
        <MenuLabel>Show columns</MenuLabel>
        {CORE_COLUMNS.map(col => (
          <MenuItem key={col.id} icon={Eye} label={col.label} selected={!hidden.has(col.id)}
            onClick={() => toggle(col.id)} />
        ))}
        {fields.length > 0 && <MenuDivider />}
        {fields.map(f => (
          <MenuItem key={f.id} icon={FIELD_TYPE_ICON[f.type] || Type} label={f.label}
            hint={`Custom field · ${f.type}`} selected={!hidden.has(f.id)} onClick={() => toggle(f.id)} />
        ))}
        <MenuDivider />
        <MenuItem icon={CornerDownRight} label="Show subtasks" selected={showSubtasks}
          onClick={() => onShowSubtasks(!showSubtasks)} />
      </FloatMenu>
    </div>
  );
}

/* ==================================================================== *
 * List view
 * ==================================================================== */

function ListView({ lens, rows, topLevel, people, groupBy, hidden, showSubtasks, pruneEmpty }) {
  const { t } = useTheme();
  const [collapsed, setCollapsed] = useState(() => new Set());
  /* While something narrows the list, a group it emptied is not drawn: six
   * headings over two matching rows is a list of headings. At rest every group
   * shows, because an empty one is where the next task is added. */
  const groups = buildGroups(lens, topLevel, groupBy, people).filter(g => !pruneEmpty || g.tasks.length > 0);

  const columns = useMemo(() => {
    /* With every project on screen and the list NOT grouped by project, a row
     * has to say whose it is. Custom fields are a project's own, so they are
     * columns only while that one project is open. */
    const where = lens.all && groupBy !== 'project'
      ? [{ id: 'project', label: 'Project', width: 10, kind: 'project' }]
      : [];
    const core = CORE_COLUMNS.filter(c => !hidden.has(c.id)).map(c => ({ ...c, kind: 'core' }));
    const custom = (lens.project?.fields || []).filter(f => !hidden.has(f.id))
      .map(f => ({ id: f.id, label: f.label, width: f.width || 8, kind: 'custom', field: f }));
    return [...where, ...core, ...custom];
  }, [lens.all, lens.project, groupBy, hidden]);

  const template = `minmax(16rem, 1fr) ${columns.map(c => `${c.width}rem`).join(' ')}`;

  const toggle = (key) => setCollapsed(prev => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  return (
    <Card className="overflow-x-auto">
      <div className="min-w-[52rem]">
        <div className={cx('grid gap-2 px-3 py-2 border-b sticky top-0 z-10', t.bgCard, t.border)} style={{ gridTemplateColumns: template }}>
          <GroupLabel>Task</GroupLabel>
          {columns.map(c => <GroupLabel key={c.id} className="truncate">{c.label}</GroupLabel>)}
        </div>

        {groups.map(g => {
          const isCollapsed = collapsed.has(g.key);
          /* The project a task typed into this group belongs to. Under All
           * that is only knowable when the group IS a project. */
          const home = g.project || lens.project;
          return (
            <div key={g.key} className={cx('border-b last:border-0', t.borderLight)}>
              <GroupHeader group={g} people={people} collapsed={isCollapsed} onToggle={() => toggle(g.key)}
                /* A project's heading counts every row beneath it — subtasks
                   are listed there too. Any other group counts its own rows:
                   a subtask sits under its parent whatever its own status. */
                count={g.kind === 'project' && showSubtasks
                  ? rows.filter(r => (r.projectId || PERSONAL_ID) === g.key).length
                  : g.tasks.length} />

              {!isCollapsed && (
                <div>
                  {g.tasks.map(task => (
                    <TaskListRow
                      key={task.id} lens={lens} task={task} rows={rows} people={people}
                      columns={columns} template={template} depth={0} showSubtasks={showSubtasks}
                    />
                  ))}
                  {home && (
                    <div className="px-3">
                      <InlineAdd
                        accent={home.personal ? HUE_TASK : HUE_PROJECT}
                        placeholder={`Add a task in ${g.label}…`}
                        onAdd={(title) => addTo('tasks', newTask(home, groupPatch(g, home) || {}, title, operatorId()))}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/**
 * A project, named. A project is a record, so wherever its name is printed the
 * name opens its card — over whatever page is showing. The personal list is not
 * a record and has nothing to open.
 */
function ProjectName({ project, className }) {
  const { t } = useTheme();
  if (!project) return <span className={cx('truncate', t.textMuted, className)}>—</span>;
  if (project.personal) return <span className={cx('truncate', t.text, className)}>{project.name}</span>;
  return (
    <button onClick={() => openCard('project', project.id)} aria-label={`Open ${project.name}`}
      className={cx('truncate text-left hover:underline', t.text, className)}>
      {project.name}
    </button>
  );
}

/** One group's heading row. Under All a group is a project, and its row says where the project stands. */
function GroupHeader({ group, people, collapsed, onToggle, count }) {
  const { t, a } = useTheme();
  const entry = group.entry || null;
  const overdue = entry ? entry.rows.filter(ts => isOverdue(entry.project, ts)).length : 0;
  return (
    <div className={cx('flex items-center gap-2 px-3 py-1.5', t.bgSubtle)}>
      <button onClick={onToggle} aria-expanded={!collapsed}
        aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${group.label}`}
        className={cx('p-0.5 rounded flex-shrink-0', t.bgHover, t.textMuted)}>
        {collapsed ? <ChevronRight size={ICON.sm} /> : <ChevronDown size={ICON.sm} />}
      </button>
      <GroupHeaderLabel group={group} people={people} />
      <span className={cx('text-xs tabular-nums px-1.5 rounded-full flex-shrink-0', t.bgCard, t.textMuted)}>{count}</span>
      {entry && (
        <>
          {/* Whose it is and who owns it. The hours and the date are drawn to
              the right of this, so the sentence does not say them again. */}
          <span className={cx('flex-1 min-w-0 text-[11px] truncate', t.textMuted)}><ProjectLine entry={entry} people={people} brief /></span>
          {overdue > 0 && <span className={cx('text-[11px] font-medium flex-shrink-0', a('red').fg)}>{overdue} overdue</span>}
          <EffortMeter effort={entry.effort} hue={group.hue} compact className="flex-shrink-0" />
          <DueDateLabel value={entry.project.dueDate} empty="" className="flex-shrink-0"
            overdue={!!entry.project.dueDate && toDay(entry.project.dueDate) < TODAY && entry.progress.pct < 100} />
        </>
      )}
    </div>
  );
}

function GroupHeaderLabel({ group, people }) {
  const { t } = useTheme();
  if (group.kind === 'project') {
    return (
      <span className="flex items-center gap-1.5 min-w-0">
        <IconTile icon={group.project.personal ? User : Briefcase} accent={group.hue} size="sm" />
        <ProjectName project={group.project} className="text-xs font-medium" />
      </span>
    );
  }
  if (group.kind === 'assignee') {
    const person = people.find(p => p.id === group.key);
    return (
      <span className="flex items-center gap-1.5 min-w-0">
        {person ? <Avatar name={person.name} size="sm" /> : <User size={ICON.sm} className={t.textMuted} />}
        {person
          ? <><PersonLink id={person.id} className="text-xs font-medium whitespace-nowrap" /><PersonStatusMark person={person} /></>
          : <span className={cx('text-xs font-medium truncate', t.text)}>{group.label}</span>}
      </span>
    );
  }
  if (group.kind === 'priority') return <PriorityFlag priority={group.key} />;
  return <StatusTag status={{ label: group.label, hue: group.hue }} />;
}

function TaskListRow({ lens, task, rows, people, columns, template, depth, showSubtasks }) {
  const { t, a } = useTheme();
  const project = lens.projectOf(task);
  const kids = showSubtasks ? childrenOf(rows, task.id).sort(sortTasks) : [];
  const done = isComplete(project, task);
  const blocked = openBlockers(project, task, rows).length > 0;
  const memberIds = project?.memberIds || [];

  return (
    <>
      <div className={cx('grid gap-2 px-3 py-1 items-center border-t', t.borderLight, t.bgHover)} style={{ gridTemplateColumns: template }}>
        <div className="flex items-center gap-1.5 min-w-0" style={{ paddingLeft: depth * 20 }}>
          {/* A subtask listed on its own line — its parent was filtered away —
              still wears the mark that says it is one. */}
          {(depth > 0 || task.parentId) && <CornerDownRight size={ICON.xs} className={cx('flex-shrink-0', t.textMuted)} />}
          <button
            onClick={() => toggleComplete(project, task)}
            aria-label={done ? 'Mark not complete' : 'Mark complete'}
            className={cx('p-0.5 rounded-full flex-shrink-0', t.bgHover, done ? a('emerald').fg : t.textMuted)}
          >
            {done ? <CircleCheck size={ICON.base} /> : <Circle size={ICON.base} />}
          </button>
          {task.milestone && <MilestoneMark />}
          {/* The title takes the rest of the cell, so the whole of it opens the
              card rather than only the letters. */}
          <button onClick={() => openCard('task', task.id)}
            className={cx('flex-1 min-w-0 truncate text-left text-xs hover:underline', done ? cx(t.textMuted, 'line-through') : t.text)}>
            {task.title}
          </button>
          <TaskGlyphs task={task} subtaskCount={childrenOf(rows, task.id).length} blocked={blocked} />
        </div>

        {columns.map(col => {
          if (col.kind === 'project') {
            return <span key={col.id} className="flex min-w-0 px-1.5"><ProjectName project={project} className="text-xs" /></span>;
          }
          if (col.kind === 'custom') {
            return (
              <CustomCell key={col.id} field={col.field} task={task} people={people} memberIds={memberIds}
                onChange={(v) => patchField(task, col.field.id, v)} />
            );
          }
          if (col.id === 'status') {
            return <StatusCell key={col.id} project={project} task={task}
              onChange={(v) => setStatus(project, task, v)} />;
          }
          if (col.id === 'assignee') {
            return <AssigneeCell key={col.id} task={task} people={people} memberIds={memberIds}
              onChange={(v) => patchTask(task.id, { assigneeId: v })} />;
          }
          if (col.id === 'priority') {
            return <PriorityCell key={col.id} task={task} onChange={(v) => patchTask(task.id, { priority: v })} />;
          }
          if (col.id === 'dueDate') {
            return <DateCell key={col.id} value={task.dueDate} overdue={isOverdue(project, task)}
              onChange={(v) => patchTask(task.id, { dueDate: v })} />;
          }
          return (
            <NumberCell key={col.id} value={task.estimateHours} label="Estimate (hours)" suffix="h"
              onChange={(v) => patchTask(task.id, { estimateHours: v })} />
          );
        })}
      </div>

      {kids.map(k => (
        <TaskListRow key={k.id} lens={lens} task={k} rows={rows} people={people}
          columns={columns} template={template} depth={depth + 1} showSubtasks={showSubtasks} />
      ))}
    </>
  );
}

/* ==================================================================== *
 * Board view — pointer-event drag, no library.
 *
 * A card is a real <button>: it takes focus, Enter opens it, and a click that
 * arrives by script or by keyboard opens it too. It used to be a <div> that
 * opened on pointer-up, which no keyboard and no assistive tool could reach.
 * The drag is still pointer events on the same element — a press that travels
 * six pixels is a drag and the click that follows it is swallowed; one that
 * does not is an ordinary click.
 * ==================================================================== */

function BoardView({ lens, rows, topLevel, people, groupBy, pruneEmpty }) {
  const { t, a } = useTheme();
  const groups = buildGroups(lens, topLevel, groupBy, people).filter(g => !pruneEmpty || g.tasks.length > 0);
  const colRefs = useRef({});
  const dragRef = useRef(null);
  const swallow = useRef(false);
  const [drag, setDrag] = useState(null);

  /* A task cannot be dragged from one project into another. */
  const canDrag = groupBy !== 'project';
  const dragged = drag ? rows.find(r => r.id === drag.taskId) : null;

  const onPointerDown = (e, task) => {
    if (!canDrag) return;
    if (e.button !== undefined && e.button !== 0) return;
    dragRef.current = { taskId: task.id, startX: e.clientX, startY: e.clientY, moved: false, over: null, rects: null };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture unsupported */ }
  };

  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      d.rects = Object.entries(colRefs.current)
        .filter(([, el]) => el)
        .map(([key, el]) => ({ key, rect: el.getBoundingClientRect() }));
    }
    const hit = d.rects.find(r =>
      e.clientX >= r.rect.left && e.clientX <= r.rect.right &&
      e.clientY >= r.rect.top && e.clientY <= r.rect.bottom);
    d.over = hit ? hit.key : null;
    setDrag({ taskId: d.taskId, x: e.clientX, y: e.clientY, over: d.over });
  };

  const onPointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !d.moved) return;   // it did not travel: the button's own click opens the card
    /* The browser may still deliver a click for this press. It is not one. */
    swallow.current = true;
    window.setTimeout(() => { swallow.current = false; }, 0);
    const target = d.over ? groups.find(g => g.key === d.over) : null;
    const task = rows.find(r => r.id === d.taskId);
    if (target && task) {
      const project = lens.projectOf(task);
      const patch = groupPatch(target, project);
      // Dropping into a Done/Closed column completes the task, exactly as the
      // list's completion toggle does — one behaviour, two entry points.
      if (patch && patch.status !== undefined) setStatus(project, task, patch.status);
      else if (patch) patchTask(task.id, patch);
    }
    setDrag(null);
  };

  const onPointerCancel = () => { dragRef.current = null; setDrag(null); };

  const open = (task) => {
    if (swallow.current) { swallow.current = false; return; }
    openCard('task', task.id);
  };

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-3 min-w-min items-start">
          {groups.map(g => {
            const over = drag?.over === g.key;
            const c = a(g.hue);
            const home = g.project || lens.project;
            return (
              <div
                key={g.key}
                ref={(el) => { colRefs.current[g.key] = el; }}
                className={cx('w-72 flex-shrink-0 rounded-xl border transition-colors',
                  over ? cx(c.soft, c.borderStrong) : cx(t.bgSubtle, t.borderLight))}
              >
                <div className={cx('flex items-center gap-2 px-3 py-2 border-b', t.borderLight)}>
                  <GroupHeaderLabel group={g} people={people} />
                  <span className={cx('text-xs tabular-nums flex-shrink-0', t.textMuted)}>{g.tasks.length}</span>
                  <span className="flex-1" />
                  {g.kind === 'status' && (
                    <span className={cx('text-xs font-medium flex-shrink-0', t.textMuted)}>
                      {STATUS_GROUPS.find(x => x.id === g.group)?.label}
                    </span>
                  )}
                </div>

                <div className="p-2 space-y-2 max-h-[58vh] overflow-y-auto">
                  {g.tasks.map(task => (
                    <BoardCard
                      key={task.id} lens={lens} task={task} rows={rows} people={people}
                      ghost={drag?.taskId === task.id} draggable={canDrag}
                      /* Under All the column may be a stage or a person, so the
                         card says which project it belongs to. */
                      showProject={lens.all && g.kind !== 'project'}
                      onOpen={() => open(task)}
                      onPointerDown={(e) => onPointerDown(e, task)}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={onPointerCancel}
                    />
                  ))}
                  {!g.tasks.length && (
                    <p className={cx('text-xs text-center py-4', t.textMuted)}>Nothing here</p>
                  )}
                  {home && (
                    <InlineAdd
                      accent={home.personal ? HUE_TASK : HUE_PROJECT}
                      placeholder="Add a task…"
                      label={`Add a task in ${g.label}`}
                      onAdd={(title) => addTo('tasks', newTask(home, groupPatch(g, home) || {}, title, operatorId()))}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {drag && dragged && (
        <div className="fixed z-50 w-64 pointer-events-none opacity-90 rotate-2"
          style={{ left: drag.x + 10, top: drag.y + 10 }}>
          <BoardCard lens={lens} task={dragged} rows={rows} people={people} preview />
        </div>
      )}
    </div>
  );
}

function BoardCard({
  lens, task, rows, people, ghost, preview, draggable, showProject,
  onOpen, onPointerDown, onPointerMove, onPointerUp, onPointerCancel,
}) {
  const { t, a } = useTheme();
  const project = lens.projectOf(task);
  const assignee = people.find(p => p.id === task.assigneeId);
  const subtasks = childrenOf(rows, task.id);
  const blocked = openBlockers(project, task, rows).length > 0;
  const hue = taskHue(task);
  const c = a(hue);
  const fields = (project?.fields || []).filter(f => (task.fields || {})[f.id] != null);
  const cl = checklistProgress(task);
  /* The floating copy that follows the pointer is a picture of the card, not a
   * second control. */
  const Tag = preview ? 'div' : 'button';

  return (
    <Tag
      type={preview ? undefined : 'button'}
      onClick={preview ? undefined : onOpen}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      style={draggable ? { touchAction: 'none' } : undefined}
      className={cx('block w-full text-left rounded-lg border p-2.5 select-none', t.bgCard, t.borderLight,
        !preview && (draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'),
        ghost && 'opacity-30',
        preview && 'shadow-2xl')}
    >
      <span className="flex items-start gap-2">
        <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0', c.rail)} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            {task.milestone && <MilestoneMark />}
            <span className={cx('text-xs font-medium leading-snug', t.text)}>{task.title}</span>
          </span>
          {showProject && project && (
            <span className={cx('block text-[10px] mt-0.5 truncate', t.textMuted)}>{project.name}</span>
          )}
          {blocked && (
            <span className={cx('text-[10px] mt-1 flex items-center gap-1', a('red').fg)}>
              <TriangleAlert size={ICON.xs} /> Blocked by an unfinished task
            </span>
          )}
        </span>
      </span>

      {(fields.length > 0 || (task.tags || []).length > 0) && (
        <span className="flex flex-wrap items-center gap-1 mt-2">
          {fields.slice(0, 3).map(f => (
            <CustomChip key={f.id} field={f} value={(task.fields || {})[f.id]} people={people} />
          ))}
          <ChipGroup accent="slate" max={1} items={task.tags || []} />
        </span>
      )}

      <span className="flex items-center gap-2 mt-2">
        <PriorityFlag priority={task.priority || 'medium'} withLabel={false} />
        <DueDateLabel value={task.dueDate} overdue={isOverdue(project, task)} />
        <span className="flex-1" />
        {subtasks.length > 0 && (
          <span className={cx('text-[10px] tabular-nums inline-flex items-center gap-0.5', t.textMuted)}>
            <CornerDownRight size={ICON.xs} />{subtasks.length}
          </span>
        )}
        {cl.total > 0 && (
          <span className={cx('text-[10px] tabular-nums inline-flex items-center gap-0.5', t.textMuted)}>
            <ListChecks size={ICON.xs} />{cl.done}/{cl.total}
          </span>
        )}
        {assignee && <Avatar name={assignee.name} size="sm" />}
      </span>
    </Tag>
  );
}

/* ==================================================================== *
 * Calendar view
 * ==================================================================== */

function CalendarView({ lens, rows }) {
  const { t, a } = useTheme();
  const [cursor, setCursor] = useState(() => new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
  /* A day shows three tasks and can be opened to show the rest. The overflow
   * used to be the text "+2", so a fourth task on one day could not be opened
   * from the calendar at all. */
  const [openDay, setOpenDay] = useState(null);
  const cells = useMemo(() => monthGrid(cursor.getFullYear(), cursor.getMonth()), [cursor]);

  const byDay = useMemo(() => {
    const map = {};
    for (const task of rows) {
      if (!task.dueDate) continue;
      (map[task.dueDate.slice(0, 10)] ||= []).push(task);
    }
    for (const k of Object.keys(map)) map[k].sort(sortTasks);
    return map;
  }, [rows]);

  const unscheduled = rows.filter(r => !r.dueDate).sort(sortTasks);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2">
        <IconButton icon={ChevronLeft} label="Previous month"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} />
        <span className={cx('text-sm font-medium w-40 text-center', t.text)}>
          {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
        </span>
        <IconButton icon={ChevronRight} label="Next month"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} />
        <Button size="sm" variant="outline"
          onClick={() => setCursor(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1))}>Today</Button>
      </div>

      <Card className="overflow-hidden">
        <div className={cx('grid grid-cols-7 border-b', t.border, t.bgSubtle)}>
          {WEEKDAYS.map(d => (
            <div key={d} className={cx('px-2 py-1.5 text-xs font-medium text-center', t.textMuted)}>
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((date, i) => {
            const key = dayKey(date);
            const inMonth = date.getMonth() === cursor.getMonth();
            const items = byDay[key] || [];
            const isToday = key === TODAY_KEY;
            const whole = openDay === key;
            const more = items.length - 3;
            return (
              <div key={key}
                className={cx('min-h-24 min-w-0 border-b border-r p-1', t.borderLight,
                  !inMonth && t.bgSubtle, (i + 1) % 7 === 0 && 'border-r-0')}>
                <div className="flex items-center justify-between mb-1">
                  <span className={cx('text-[11px] tabular-nums w-5 h-5 rounded-full inline-flex items-center justify-center',
                    isToday ? cx(a(HUE_PROJECT).solid, 'text-white font-semibold') : (inMonth ? t.textSecondary : t.textMuted))}>
                    {date.getDate()}
                  </span>
                  {more > 0 && (
                    <button onClick={() => setOpenDay(whole ? null : key)} aria-expanded={whole}
                      aria-label={whole ? `Show fewer on ${fmtDay(key)}` : `Show ${more} more on ${fmtDay(key)}`}
                      className={cx('text-[10px] px-1 rounded tabular-nums', t.bgHover, t.textSecondary)}>
                      {whole ? 'Less' : `+${more}`}
                    </button>
                  )}
                </div>
                <div className="space-y-0.5">
                  {(whole ? items : items.slice(0, 3)).map(task => (
                    <CalendarChip key={task.id} project={lens.projectOf(task)} task={task} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className={DENSITY.cardPad}>
        <div className="flex items-center gap-2 mb-2">
          <GroupLabel>Unscheduled</GroupLabel>
          <span className={cx('text-xs tabular-nums', t.textMuted)}>{unscheduled.length}</span>
        </div>
        {unscheduled.length ? (
          <div className="flex flex-wrap gap-1.5">
            {unscheduled.map(task => (
              <button key={task.id} onClick={() => openCard('task', task.id)} className="max-w-full">
                <Chip accent={taskHue(task)} icon={task.milestone ? Flag : Circle} title={task.title}>{task.title}</Chip>
              </button>
            ))}
          </div>
        ) : (
          <p className={cx('text-xs', t.textMuted)}>Every task here has a due date.</p>
        )}
      </Card>
    </div>
  );
}

function CalendarChip({ project, task }) {
  const { t, a } = useTheme();
  const overdue = isOverdue(project, task);
  const hue = task.milestone ? HUE_MILESTONE : (overdue ? 'red' : statusMetaOf(project, task.status).hue);
  const c = a(hue);
  return (
    <button
      onClick={() => openCard('task', task.id)}
      title={task.title}
      className={cx('w-full flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-left truncate',
        c.soft, c.fgOnSoft, t.bgHover)}
    >
      {task.milestone ? <MilestoneMark size={7} /> : <span className={cx('w-1.5 h-1.5 rounded-full flex-shrink-0', c.dot)} />}
      <span className="truncate">{task.title}</span>
    </button>
  );
}

/* ==================================================================== *
 * Timeline view — bars plus SVG dependency arrows.
 * ==================================================================== */

const TL_DAY = 26;
const TL_ROW = 30;
const TL_LABEL = 240;

function TimelineView({ lens, rows, people }) {
  const { t, a } = useTheme();

  /* Under All the rows run project by project, in the menu's order, so one
   * project's work is one band of the chart. A subtask whose parent was
   * filtered away keeps a row of its own. */
  const ordered = useMemo(() => {
    const out = [];
    const ids = new Set(rows.map(r => r.id));
    const rank = new Map(lens.entries.map((e, i) => [e.project.id, i]));
    const where = (r) => rank.get(r.projectId || PERSONAL_ID) ?? 0;
    const top = rows.filter(r => !r.parentId || !ids.has(r.parentId))
      .sort((x, y) => (where(x) - where(y)) || sortTasks(x, y));
    for (const task of top) {
      out.push({ task, depth: 0 });
      for (const kid of childrenOf(rows, task.id).sort(sortTasks)) out.push({ task: kid, depth: 1 });
    }
    return out;
  }, [rows, lens.entries]);

  const range = useMemo(() => {
    const dates = [];
    for (const { task } of ordered) {
      if (task.startDate) dates.push(toDay(task.startDate));
      if (task.dueDate) dates.push(toDay(task.dueDate));
    }
    dates.push(TODAY);
    const min = new Date(Math.min(...dates.map(d => d.getTime())));
    const max = new Date(Math.max(...dates.map(d => d.getTime())));
    return { start: addDays(min, -2), end: addDays(max, 3) };
  }, [ordered]);

  const totalDays = Math.max(daysBetween(range.start, range.end) + 1, 14);
  const width = totalDays * TL_DAY;

  const geometry = useMemo(() => {
    const map = {};
    ordered.forEach(({ task }, index) => {
      const due = toDay(task.dueDate);
      if (!due) return;
      const start = toDay(task.startDate) || addDays(due, -2);
      const left = daysBetween(range.start, start) * TL_DAY;
      const span = Math.max(daysBetween(start, due) + 1, 1);
      map[task.id] = { left, width: span * TL_DAY, y: index * TL_ROW + TL_ROW / 2, index };
    });
    return map;
  }, [ordered, range.start]);

  const arrows = useMemo(() => {
    const out = [];
    for (const { task } of ordered) {
      for (const b of relationsOf(task, rows).blockers) {
        const from = geometry[b.id];
        const to = geometry[task.id];
        if (!from || !to) continue;
        out.push({ id: `${b.id}->${task.id}`, from, to });
      }
    }
    return out;
  }, [ordered, rows, geometry]);

  const todayX = daysBetween(range.start, TODAY) * TL_DAY;
  const days = [];
  for (let i = 0; i < totalDays; i++) days.push(addDays(range.start, i));

  /* OPEN ON TODAY. The chart starts on the first day anything started, which
   * with every project on it is months back: the first screen was an empty
   * grid and one finished bar. Today sits a third of the way in, so what is
   * late is to its left and what is coming is to its right. The task names
   * stay put while the days scroll under them. */
  const scroller = useRef(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = Math.max(0, Math.round(todayX - (el.clientWidth - TL_LABEL) / 3));
  }, [todayX, lens.all, lens.project]);

  return (
    <div className="space-y-3">
      <Card className="overflow-x-auto" ref={scroller}>
        <div style={{ width: TL_LABEL + width }}>
          {/* axis */}
          <div className={cx('flex border-b sticky top-0 z-10', t.border, t.bgCard)}>
            <div className={cx('flex-shrink-0 px-3 py-1.5 border-r sticky left-0 z-20', t.borderLight, t.bgCard)} style={{ width: TL_LABEL }}>
              <GroupLabel>Task</GroupLabel>
            </div>
            <div className="relative" style={{ width }}>
              <div className="flex">
                {days.map((d) => {
                  const weekend = d.getDay() === 0 || d.getDay() === 6;
                  const first = d.getDate() === 1;
                  return (
                    <div key={dayKey(d)} style={{ width: TL_DAY }}
                      className={cx('text-center py-1 border-r', t.borderLight, weekend && t.bgSubtle)}>
                      <span className={cx('block text-[9px] leading-none', t.textMuted)}>
                        {first ? MONTHS_SHORT[d.getMonth()] : WEEKDAYS[(d.getDay() + 6) % 7][0]}
                      </span>
                      <span className={cx('block text-[10px] tabular-nums leading-tight',
                        dayKey(d) === TODAY_KEY ? cx(a(HUE_PROJECT).fg, 'font-semibold') : t.textSecondary)}>
                        {d.getDate()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* rows */}
          <div className="flex">
            <div className={cx('flex-shrink-0 sticky left-0 z-10', t.bgCard)} style={{ width: TL_LABEL }}>
              {ordered.map(({ task, depth }) => (
                <button key={task.id} onClick={() => openCard('task', task.id)}
                  style={{ height: TL_ROW, paddingLeft: 12 + depth * 16 }}
                  className={cx('w-full flex items-center gap-1.5 pr-2 border-b border-r text-left',
                    t.borderLight, t.bgHover)}>
                  {(depth > 0 || task.parentId) && <CornerDownRight size={ICON.xs} className={cx('flex-shrink-0', t.textMuted)} />}
                  {task.milestone && <MilestoneMark size={8} />}
                  <span className={cx('text-[11px] truncate flex-1 min-w-0', t.text)}>{task.title}</span>
                  {/* With every project on one chart, a row says whose it is. */}
                  {lens.all && (
                    <span className={cx('text-[9px] font-semibold tracking-wider flex-shrink-0', t.textMuted)}>
                      {lens.projectOf(task)?.key || ''}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="relative" style={{ width, height: ordered.length * TL_ROW }}>
              {/* day columns */}
              <div className="absolute inset-0 flex">
                {days.map(d => {
                  const weekend = d.getDay() === 0 || d.getDay() === 6;
                  return <div key={dayKey(d)} style={{ width: TL_DAY }}
                    className={cx('border-r h-full', t.borderLight, weekend && t.bgSubtle)} />;
                })}
              </div>

              {/* today marker */}
              <div className={cx('absolute top-0 bottom-0 w-px', a(HUE_PROJECT).solid)} style={{ left: todayX }} />

              {/* dependency arrows */}
              <svg className="absolute inset-0 pointer-events-none overflow-visible"
                width={width} height={ordered.length * TL_ROW} aria-hidden="true">
                <g className={a('red').fg} stroke="currentColor" fill="currentColor">
                  {arrows.map(arrow => {
                    const x1 = arrow.from.left + arrow.from.width;
                    const y1 = arrow.from.y;
                    const x2 = arrow.to.left;
                    const y2 = arrow.to.y;
                    const mid = Math.max(x1 + 8, x2 - 10);
                    return (
                      <g key={arrow.id}>
                        <path
                          d={`M ${x1} ${y1} H ${mid} V ${y2} H ${x2 - 5}`}
                          fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"
                          opacity="0.75"
                        />
                        <polygon points={`${x2},${y2} ${x2 - 6},${y2 - 3.5} ${x2 - 6},${y2 + 3.5}`} opacity="0.85" />
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* bars */}
              {ordered.map(({ task }, index) => {
                const g = geometry[task.id];
                if (!g) {
                  return (
                    <div key={task.id} className="absolute flex items-center"
                      style={{ top: index * TL_ROW, height: TL_ROW, left: 8 }}>
                      <span className={cx('text-[10px]', t.textMuted)}>no dates</span>
                    </div>
                  );
                }
                return (
                  <TimelineBar key={task.id} project={lens.projectOf(task)} task={task} people={people}
                    geo={g} index={index} />
                );
              })}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function TimelineBar({ project, task, people, geo, index }) {
  const { t, a } = useTheme();
  const done = isComplete(project, task);
  const overdue = isOverdue(project, task);
  const hue = task.milestone ? HUE_MILESTONE : (done ? 'emerald' : (overdue ? 'red' : statusMetaOf(project, task.status).hue));
  const c = a(hue);
  const assignee = people.find(p => p.id === task.assigneeId);
  const title = `${task.title} · ${fmtDayYear(task.dueDate)}`;

  if (task.milestone) {
    return (
      <button onClick={() => openCard('task', task.id)} title={title}
        className="absolute flex items-center gap-1.5"
        style={{ top: index * TL_ROW + 6, left: geo.left + geo.width - 10 }}>
        <MilestoneMark size={14} />
        <span className={cx('text-[10px] whitespace-nowrap', a(HUE_MILESTONE).fg)}>{task.title}</span>
      </button>
    );
  }

  return (
    <button onClick={() => openCard('task', task.id)} title={title}
      className={cx('absolute rounded-md flex items-center gap-1 px-1.5 overflow-hidden border',
        c.softStrong, c.border, t.bgHover)}
      style={{ top: index * TL_ROW + 5, left: geo.left, width: Math.max(geo.width, 18), height: TL_ROW - 12 }}>
      {assignee && <Avatar name={assignee.name} size="xs" />}
      <span className={cx('text-[10px] truncate', c.fgOnSoft)}>{task.title}</span>
    </button>
  );
}

/* ==================================================================== *
 * Card pieces — shared by the task card and the project card
 * ==================================================================== */

/**
 * A fact: a label, a glyph and a value. Values that merely DESCRIBE live here
 * rather than each taking a section of its own. `editable` pulls a cell editor
 * back by its own padding, so the value sits under its label and not beside it.
 */
function Fact({ icon: Icon, label, accent, children, span, editable }) {
  const { t, a } = useTheme();
  const c = accent ? a(accent) : null;
  return (
    <div className={cx('min-w-0', span && 'col-span-2 @2xl:col-span-4')}>
      <p className={cx('text-xs font-medium flex items-center gap-1 mb-1', t.textMuted)}>
        {Icon && <Icon size={ICON.xs} />}{label}
      </p>
      <div className={cx('text-xs min-w-0', c ? c.fg : t.text, editable && '-mx-1.5')}>{children}</div>
    </div>
  );
}

/** One stacked block of a card: its heading, what there is of it, a rule, its one action. */
function Block({ title, note, action, last, anchor, children }) {
  const { t } = useTheme();
  return (
    <div ref={anchor} className={cx('px-5 py-4 space-y-3', !last && cx('border-b', t.border))}>
      <div className="flex items-center gap-2">
        <GroupLabel className="flex-shrink-0">{title}</GroupLabel>
        {note != null && <span className={cx('text-xs tabular-nums flex-shrink-0', t.textMuted)}>{note}</span>}
        <Divider className="flex-1" />
        {action}
      </div>
      {children}
    </div>
  );
}

/** A record named in a card's strip. It looks like the chip it replaces, and it opens. */
function LinkChip({ accent = 'gray', icon: Icon, onClick, title, children }) {
  const { a } = useTheme();
  const c = a(accent);
  return (
    <button onClick={onClick} title={title}
      className={cx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium max-w-full transition-colors hover:underline',
        c.soft, c.softHover, c.fgOnSoft)}>
      {Icon && <Icon size={ICON.xs} className="flex-shrink-0" />}
      <span className="truncate">{children}</span>
    </button>
  );
}

/** A record named inside a sentence — the card's subtitle. */
function InlineLink({ accent = HUE_PROJECT, onClick, children }) {
  const { a } = useTheme();
  return (
    <button onClick={onClick} className={cx('font-medium hover:underline', a(accent).fg)}>{children}</button>
  );
}

/**
 * The tile and people pickers the ticket card uses, on this module's pop-up.
 * D25: THE VALUE IS THE CONTROL. With `valueName` the closed pill is a
 * ValuePill — the current value in its own colour, "Status: In progress —
 * change" — and the card prints no separate chip for it. `pillLabel` (which
 * used to name the action because the value sat on the row above) remains for
 * a pill that names an action, such as Reassign.
 */
function TilePicker({ label, pillLabel, icon, value, options, onChange, columns = 3, accent = HUE_PROJECT, width = 288, valueName }) {
  const pop = usePopup();
  const current = options.find(o => o.value === value);
  return (
    <div className="relative" ref={pop.ref}>
      {valueName && current
        ? <ValuePill name={valueName} label={current.label} icon={current.icon || icon} dot={current.dot}
            hue={current.pillHue} filled={current.fill} open={pop.open} onClick={pop.toggle} />
        : <FilterPill icon={icon} label={pillLabel || current?.label || label} active={!pillLabel && !!current} open={pop.open} onClick={pop.toggle} />}
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={width}>
        <MenuLabel>{label}</MenuLabel>
        <div className="p-2">
          <TileGroup value={value} options={options} columns={columns} accent={accent}
            onChange={(v) => { onChange(v); pop.close(); }} />
        </div>
      </FloatMenu>
    </div>
  );
}

function PeoplePicker({ label, pillLabel, people, value, onChange, allowNone = true, noneHint }) {
  const pop = usePopup();
  const current = people.find(p => p.id === value);
  /* W17.2: active people, plus whoever is stored here now. */
  const offered = offerable(people, [value]);
  return (
    <div className="relative" ref={pop.ref}>
      <FilterPill icon={User} label={pillLabel || current?.name || 'Unassigned'} active={!pillLabel && !!current} open={pop.open} onClick={pop.toggle} />
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={256}>
        <MenuLabel>{label}</MenuLabel>
        {allowNone && (
          <MenuItem label="Unassigned" hint={noneHint} selected={!value} onClick={() => { onChange(null); pop.close(); }} />
        )}
        {offered.map(p => (
          <MenuItem key={p.id} label={<PersonName person={p} />} hint={line([p.title, p.department])} selected={value === p.id}
            onClick={() => { onChange(p.id); pop.close(); }} />
        ))}
      </FloatMenu>
    </div>
  );
}

/* ==================================================================== *
 * Notes — the rendered form of the slash editor's output
 *
 * The same six blocks My Workspace's task notes were written in (heading,
 * bullet, to-do, numbered, quote, divider), so a note written there reads the
 * same here now that this is the one task card.
 * ==================================================================== */

function parseMarkup(text) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let ordinal = 0;
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i].trimEnd();
    if (/^---+$/.test(row.trim())) { blocks.push({ type: 'divider', key: i }); ordinal = 0; continue; }
    const heading = row.match(/^#{1,3}\s+(.*)$/);
    if (heading) { blocks.push({ type: 'heading', text: heading[1], key: i }); ordinal = 0; continue; }
    if (row.startsWith('> ')) { blocks.push({ type: 'quote', text: row.slice(2), key: i }); ordinal = 0; continue; }
    if (row.startsWith('- ')) { blocks.push({ type: 'bullet', text: row.slice(2), key: i }); ordinal = 0; continue; }
    const todo = row.match(/^\[( |x|X)\]\s?(.*)$/);
    if (todo) { blocks.push({ type: 'todo', done: todo[1].toLowerCase() === 'x', text: todo[2], key: i }); ordinal = 0; continue; }
    const numbered = row.match(/^\d+\.\s+(.*)$/);
    if (numbered) { ordinal += 1; blocks.push({ type: 'numbered', text: numbered[1], ordinal, key: i }); continue; }
    ordinal = 0;
    if (!row.trim()) { blocks.push({ type: 'space', key: i }); continue; }
    blocks.push({ type: 'text', text: row, key: i });
  }
  return blocks;
}

function MarkupBlock({ block, accent }) {
  const { t, a } = useTheme();
  const c = a(accent);
  if (block.type === 'heading') return <p className={cx('text-sm font-semibold mt-2', t.text)}>{block.text}</p>;
  if (block.type === 'quote') {
    return <p className={cx('text-sm italic pl-3 border-l-2 my-1', c.borderStrong, t.textSecondary)}>{block.text}</p>;
  }
  if (block.type === 'bullet') {
    return (
      <p className={cx('text-sm flex gap-2', t.text)}>
        <span className={cx('mt-2 w-1 h-1 rounded-full flex-shrink-0', c.dot)} />
        <span>{block.text}</span>
      </p>
    );
  }
  if (block.type === 'todo') {
    return (
      <p className={cx('text-sm flex items-start gap-2', block.done ? t.textMuted : t.text)}>
        <span className={cx('mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0',
          block.done ? cx(c.solid, 'border-transparent') : cx(t.bgInput, t.borderLight))}>
          {block.done && <Check size={9} className="text-white" />}
        </span>
        <span className={block.done ? 'line-through' : undefined}>{block.text}</span>
      </p>
    );
  }
  if (block.type === 'numbered') {
    return (
      <p className={cx('text-sm flex gap-2', t.text)}>
        <span className={cx('tabular-nums font-medium flex-shrink-0', c.fg)}>{block.ordinal}.</span>
        <span>{block.text}</span>
      </p>
    );
  }
  if (block.type === 'divider') return <Divider className="my-2" />;
  if (block.type === 'space') return <span className="block h-2" />;
  return <p className={cx('text-sm leading-relaxed', t.text)}>{block.text}</p>;
}

function Markup({ text, accent = HUE_PROJECT }) {
  const { t } = useTheme();
  const blocks = parseMarkup(text);
  if (!blocks.length || blocks.every(b => b.type === 'space')) {
    return <p className={cx('text-sm', t.textMuted)}>Nothing written yet.</p>;
  }
  return <div className="space-y-0.5">{blocks.map(b => <MarkupBlock key={b.key} block={b} accent={accent} />)}</div>;
}

/* ==================================================================== *
 * Records a task is tied to outside this module
 * ==================================================================== */

/** What a link on a task can point at. The key is the card kind it opens. */
const LINK_KINDS = {
  ticket:   { label: 'Ticket',   icon: Inbox,             collection: 'tickets' },
  task:     { label: 'Task',     icon: CheckSquare,       collection: 'tasks' },
  problem:  { label: 'Problem',  icon: AlertOctagon,      collection: 'problems' },
  change:   { label: 'Change',   icon: GitBranch,         collection: 'changes' },
  approval: { label: 'Approval', icon: Stamp,             collection: 'approvals' },
  asset:    { label: 'Asset',    icon: MonitorSmartphone, collection: 'assets', hue: 'cyan' },
  /* W16.19 — a renewal task links the agreement it is about. */
  contract: { label: 'Agreement', icon: FileSignature,     collection: 'contracts', hue: 'lime' },
};

/**
 * WHAT ELSE THIS TASK IS TIED TO — the ticket it was raised from, a change, an
 * asset. Each one opens as its own card over the page that is showing; a link
 * that resolves to nothing says so and does not click.
 */
function LinkedRecords({ links }) {
  const { t, a } = useTheme();
  /* The collections, not a lookup that closes over `links`: the store caches a
   * selector's answer per state, so a selector must not depend on a prop. */
  const held = useStore(s => ({
    tickets: s.tickets, tasks: s.tasks, problems: s.problems,
    changes: s.changes, approvals: s.approvals, assets: s.assets, contracts: s.contracts,
  }));

  return (
    <div className={DENSITY.rowGap}>
      {(links || []).map((link, i) => {
        const kind = LINK_KINDS[link.type] || null;
        const record = kind ? (held[kind.collection] || []).find(r => r.id === link.id) || null : null;
        const where = `${link.type}-${link.id}-${i}`;
        if (!kind || !record) {
          return (
            <div key={where} className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border', t.bgCard, t.borderLight)}>
              <TriangleAlert size={ICON.base} className={cx('flex-shrink-0', a('red').fg)} />
              <span className={cx('text-xs truncate', t.textSecondary)}>
                {kind ? `${kind.label} ${link.id} is not in this workspace` : `${link.id} is a kind of record this card cannot open`}
              </span>
            </div>
          );
        }
        const c = a(kind.hue || ENTITIES[link.type]?.hue || 'gray');
        const Icon = kind.icon;
        const name = record.title || record.subject || record.name || record.product || record.assetTag || link.id;
        const tag = record.key || record.assetTag || null;
        return (
          <button key={where} onClick={() => openCard(link.type, link.id)}
            className={cx('w-full flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left', t.bgCard, t.borderLight, t.bgHover)}>
            <Icon size={ICON.base} className={cx('flex-shrink-0', c.fg)} />
            <span className={cx('flex-1 min-w-0 text-xs truncate', t.text)}>{name}</span>
            <span className={cx('text-[11px] flex-shrink-0', t.textMuted)}>{line([kind.label, tag])}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ==================================================================== *
 * THE TASK CARD
 * ==================================================================== */

/**
 * THE TASK IS A POP-UP CARD — and it is the ONE task card.
 *
 * `openCard('task', id)` from the list, the board, the calendar and the
 * timeline here, from My Workspace, from search, from a ticket that raised a
 * follow-up. A project work item, a subtask, a milestone and a personal task
 * are the same record, so they are the same card with the same address
 * wherever it was opened. It finds its own task in the store.
 *
 * The anatomy is the ticket card's:
 *
 *   header              what it is, and where it belongs — the project is a
 *                       link, and so is the task a subtask sits under
 *   1. WHERE IT STANDS  state in colour, then the pickers that change it
 *   2. WHAT THIS IS     the notes, read first, edited in place
 *   3. THE WORK BENEATH subtasks and checks under one progress line
 *   4. WHAT IT WAITS ON dependencies, both directions, each one a link
 *   5. LINKED RECORDS   the ticket, change or asset it is tied to
 *   6. THE FACTS        everything that merely describes, in one grid; each
 *                       value opens its own editor
 *   footer              ONE decision
 *
 * Everything attached to the task is on the card on arrival and every one of
 * them opens in this frame, with one step back.
 */
export function TaskCard({ id, onClose }) {
  const { t, a } = useTheme();
  const { tasks, people, tenancy, multiCompany, projectOf } = useWork();
  const courses = useStore(s => s.courses);
  const agents = useStore(s => s.agents);
  const addedTags = useStore(s => s.settings?.lists?.tasktag);
  const frame = useCardNav();

  const [depPicker, setDepPicker] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  /* The notes are read first. This is whether their editor is open. */
  const [editing, setEditing] = useState(false);
  const [gone, setGone] = useState(false);

  const task = tasks.find(x => x.id === id) || null;
  const project = task ? projectOf(task) : null;
  /* W17.12: a required custom field left empty holds the task open. W17.17: Mark
   * complete stays enabled; a press changes nothing and the strip's line names the field. */
  const closeCheck = useCloseBlock('task', task);
  const linkedFields = useStore(selectLinkedFieldCount);

  if (gone) return null;
  if (!task || !project) return <CardMissing kind="task" id={id} />;

  const personalTask = !!project.personal;
  const siblings = tasksOfProject(tasks, task.projectId || PERSONAL_ID);
  const kids = childrenOf(tasks, task.id);
  const parent = task.parentId ? tasks.find(x => x.id === task.parentId) || null : null;
  const rel = relationsOf(task, siblings);
  const blockers = rel.blockers.filter(b => !isComplete(project, b));
  const meta = statusMetaOf(project, task.status);
  const started = meta.group === 'active';
  const done = isComplete(project, task);
  const overdue = isOverdue(project, task);
  const hue = taskHue(task);
  /* A project's work is handed to someone on the project. A personal task has
   * no project to draw from, so it can go to anyone on the desk. */
  const memberIds = personalTask
    ? ((agents || []).length ? agents : people).map(p => p.id)
    : (project.memberIds || []);
  const owners = memberIds.map(pid => people.find(p => p.id === pid)).filter(Boolean);
  const assignee = people.find(p => p.id === task.assigneeId) || null;
  const creator = people.find(p => p.id === task.createdById) || null;
  const course = task.courseId ? (courses || []).find(c => c.id === task.courseId) || null : null;
  const cl = checklistProgress(task);
  const fields = personalTask ? [] : (project.fields || []);
  const links = task.links || [];
  /* Linked records shows when the task has links, or when a custom field is placed there. */
  const blockedClose = !done && !closeCheck.ok;
  const slot = (sectionId) => (
    <CustomFieldSlot kind="task" record={task} sectionId={sectionId} accent={hue}
      onChange={(patch) => patchTask(task.id, patch)} />
  );
  const watchers = (task.watcherIds || []).map(wid => people.find(p => p.id === wid)).filter(Boolean);
  /* The managed list (W17.10.12.3): the tags on tasks, plus any added on Configuration › Projects. */
  const tagsInUse = [...new Set([...tasks.flatMap(x => x.tags || []), ...(addedTags || [])])];

  /* WHOSE ENGAGEMENT THIS ITEM SERVES. The item's own company is the
   * operator's — the labour is ours even when the engagement is not — so the
   * card names the PROJECT's company, which is the one that answers "who is
   * this for?". A customer is named in either mode; the company is a link only
   * while the multi-company layer is on, because that is where its card lives. */
  const org = companyOf(tenancy.organizations, project.orgId);
  const client = !personalTask && !!org && project.orgId !== (tenancy.settings?.selfOrgId || null);

  /* Effort, this item and everything beneath it. A parent whose own estimate
   * is empty still costs whatever its subtasks cost, and that is the number
   * that rolls up into the project. */
  const own = effortOf([task]);
  const beneath = effortOf(kids);
  const rolled = addEffort(own, beneath);

  const runCommand = (cmd) => {
    if (cmd === 'checklist') {
      patchTask(task.id, {
        checklists: [...(task.checklists || []), { id: uid('ck'), name: 'Checklist', items: [] }],
      });
    } else if (cmd === 'todo') {
      const lists = task.checklists || [];
      if (!lists.length) {
        patchTask(task.id, { checklists: [{ id: uid('ck'), name: 'Checklist', items: [{ id: uid('ci'), text: 'New item', done: false }] }] });
      } else {
        patchTask(task.id, {
          checklists: lists.map((list, i) => i === 0
            ? { ...list, items: [...(list.items || []), { id: uid('ci'), text: 'New item', done: false }] }
            : list),
        });
      }
    } else if (cmd === 'milestone') {
      if (!personalTask) patchTask(task.id, { milestone: !task.milestone });
    } else if (cmd === 'waiting') {
      setDepPicker('waiting_on');
    } else if (cmd === 'blocking') {
      setDepPicker('blocks');
    }
  };

  const remove = () => {
    setGone(true);
    /* Its subtasks go with it, and every dependency and link naming them is dropped (src/lib/deleteRecord.js). */
    deleteRecord('task', task.id);
    setConfirmDelete(false);
    /* Deleted from inside its parent's card: step back to the parent. */
    if (frame && frame.back) frame.back.go(); else onClose();
  };

  return (
    <>
      <Modal
        record
        open
        onClose={onClose}
        accent={hue}
        size="modalLg"
        icon={task.milestone ? Flag : CheckSquare}
        title={task.title}
        /* THE CONDENSED TOP. What kind of work this is and where it belongs —
           in the header, so it is still on screen at the bottom of a long
           card. The project and the parent are records, so they are links. */
        subtitle={
          <>
            {task.milestone ? 'Milestone' : personalTask ? 'Personal task' : 'Work item'}
            {!personalTask && (
              <>{' · '}<InlineLink accent={HUE_PROJECT} onClick={() => openCard('project', project.id)}>{project.name}</InlineLink></>
            )}
            {client && (multiCompany
              ? <>{' · '}<InlineLink accent={org.hue || 'gray'} onClick={() => openCard('company', org.id)}>{org.name}</InlineLink></>
              : <>{' · '}{org.name}</>)}
            {parent && (
              <>{' · subtask of '}<InlineLink accent={hue} onClick={() => openCard('task', parent.id)}>{parent.title}</InlineLink></>
            )}
          </>
        }
        bodyClassName="p-0"
        footer={
          <>
            <div className="flex items-center gap-2 min-w-0">
              <Button variant="ghost" accent="red" size="xs" icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete</Button>
              <span className={cx('text-xs truncate', t.textMuted)}>
                {line([
                  kids.length ? `${kids.length} ${kids.length === 1 ? 'subtask' : 'subtasks'}` : null,
                  cl.total ? `${cl.done}/${cl.total} checks` : null,
                  blockers.length ? `${blockers.length} unfinished blocker${blockers.length === 1 ? '' : 's'}` : null,
                ])}
              </span>
            </div>
            {/* ONE DECISION IN THE FOOTER. Everything else on this card is a
                property, a fact or a piece of the work beneath it. */}
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              {done ? (
                <Button variant="outline" accent={hue} icon={Circle} onClick={() => toggleComplete(project, task)}>
                  Reopen
                </Button>
              ) : (
                <Button variant="grad" module={gradKeyFor(project)} icon={Check}
                  onClick={() => { if (closeCheck.tryClose()) toggleComplete(project, task); }}>
                  Mark complete
                </Button>
              )}
            </div>
          </>
        }
      >
        {/* @container: the card is a nested pane, so its grids size off the
            card's OWN width. sm:/lg: would fire on the WINDOW and give a
            four-up grid inside a 48rem dialog. */}
        <div className="@container">
          {/* ---------- 1 · WHERE IT STANDS ----------
              State, then the controls that change it. What kind of record it
              is and which project it belongs to are in the header above, so
              neither is printed again here. */}
          <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>
            {/* D25: status and priority are each one dropdown showing the value;
                Reassign sits beside the assignee's name, which stays a link.
                A project task moves through ITS project's statuses. */}
            <div className="flex items-center gap-2 flex-wrap">
              <TilePicker
                label="Status" valueName="Status" icon={Target} accent={hue} columns={3}
                value={task.status}
                onChange={(v) => {
                  const g = statusMetaOf(project, v).group;
                  if (!done && (g === 'done' || g === 'closed') && !closeCheck.tryClose()) return;
                  setStatus(project, task, v);
                }}
                options={(project.statuses || PERSONAL_STATUSES).map(st => ({
                  value: st.id, label: st.label, accent: st.hue || 'gray', icon: Circle, dot: true, pillHue: st.hue || 'gray', fill: true,
                }))}
              />
              <TilePicker
                label="Priority" valueName="Priority" icon={Flag} accent={hue} columns={4} width={320}
                value={task.priority || 'medium'}
                onChange={(v) => patchTask(task.id, { priority: v })}
                options={PRIORITY_ORDER.map(p => ({
                  value: p, label: PRIORITY[p].label, accent: PRIORITY[p].hue, icon: PRIORITY[p].icon, pillHue: PRIORITY[p].hue, fill: true,
                }))}
              />
              <Chip accent={overdue ? 'red' : 'gray'} icon={CalendarClock}>
                {task.dueDate ? `Due ${fmtDay(task.dueDate)}${overdue ? ' · overdue' : ''}` : 'No due date'}
              </Chip>
              {course && (
                <LinkChip accent="indigo" icon={BookMarked} title="Open the course this task builds"
                  onClick={() => openCard('course', course.id)}>
                  {course.title || course.name}
                </LinkChip>
              )}
              {/* W17.10.12.2: the ticket's label control — each tag removes where it stands, one Add offers the tags in use on tasks. */}
              <LabelEditor items={task.tags || []} offered={tagsInUse} accent="slate" icon={Tag} noun="tag"
                onChange={(next) => patchTask(task.id, { tags: next })} />
              <span className="ml-auto flex items-center gap-1.5">
                <span className={cx('text-xs', t.textMuted)}>Assigned</span>
                {assignee
                  ? <><Avatar name={assignee.name} size="md" /><PersonLink id={assignee.id} className="text-xs" /><PersonStatusMark person={assignee} /></>
                  : <Chip accent="amber">Unassigned</Chip>}
                <PeoplePicker
                  label="Assign to" pillLabel={assignee ? 'Reassign' : 'Assign'}
                  people={owners} value={task.assigneeId || null}
                  noneHint={personalTask ? undefined : 'Stays with the project'}
                  onChange={(v) => patchTask(task.id, { assigneeId: v })}
                />
              </span>
            </div>

            {started && blockers.length > 0 && (
              <Banner accent="red" icon={TriangleAlert} title="Started while blocked">
                Waiting on <strong className={t.text}>{blockers.map(b => b.title).join(', ')}</strong>.
              </Banner>
            )}

            {/* W17.12, W17.17: what holds it open, and where to fix it. */}
            {blockedClose && <CloseBlockedLine block={closeCheck} />}

            {slot('strip')}
          </div>

          {/* ---------- 2 · WHAT THIS IS ----------
              NOTES ARE SUBMITTED, NEVER SAVED AS YOU TYPE (Phil, 2026-11-28).
              They are read first; Edit notes opens the shared NoteField in
              place, and nothing reaches the task until Save note. */}
          <Block
            title="What this is"
            action={editing ? null : (
              <Button size="xs" variant="soft" accent={hue} icon={Pencil} onClick={() => setEditing(true)}>
                Edit notes
              </Button>
            )}
          >
            {editing ? (
              <NoteEditor
                value={task.description} accent={hue} label="Notes"
                placeholder="Describe the work. Type / at the start of a line for commands…"
                commands={SLASH_COMMANDS.filter(cmd => !(personalTask && cmd.id === 'milestone'))}
                onCommand={runCommand}
                onSave={(text) => { patchTask(task.id, { description: text }); setEditing(false); }}
                onIdle={() => setEditing(false)}
                history={{ kind: 'task', id: task.id, field: 'description' }}
              />
            ) : <Markup text={task.description} accent={hue} />}
            <NoteHistory kind="task" id={task.id} field="description" />
            {slot('what-this-is')}
          </Block>

          {/* ---------- 3 · THE WORK BENEATH ----------
              What is attached to the task comes before what describes it, so
              its subtasks, what it waits on and what it is linked to are on
              the card on arrival — each one a link. */}
          <WorkBeneath project={project} task={task} kids={kids} people={people} cl={cl}>
            {slot('work-beneath')}
          </WorkBeneath>

          {/* ---------- 4 · WHAT IT WAITS ON ---------- */}
          <DependencySection project={project} task={task} siblings={siblings}
            picker={depPicker} setPicker={setDepPicker}>
            {slot('what-it-waits-on')}
          </DependencySection>

          {/* ---------- 5 · LINKED RECORDS ---------- */}
          {(links.length > 0 || linkedFields > 0) && (
            <Block title="Linked records" note={links.length}>
              {links.length > 0 && <LinkedRecords links={links} />}
              {slot('linked-records')}
            </Block>
          )}

          {/* ---------- 6 · THE FACTS ----------
              Last, because they merely describe. Read first: every value
              prints as itself and opens its own editor. There is no form to
              fill in and no Save. */}
          <Block title="Facts">
            <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-x-4 gap-y-3">
              <Fact icon={Type} label="Name" span editable>
                <TextCell value={task.title} label="Name" required strong
                  autoOpen={task.title === NEW_TASK_TITLE}
                  onChange={(v) => patchTask(task.id, { title: v })} />
              </Fact>
              <Fact icon={Calendar} label="Starts" editable>
                <DateCell value={task.startDate} label="Start date" empty="Not set"
                  onChange={(v) => patchTask(task.id, { startDate: v })} />
              </Fact>
              <Fact icon={CalendarClock} label="Due" editable>
                <DateCell value={task.dueDate} overdue={overdue} label="Due date"
                  onChange={(v) => patchTask(task.id, { dueDate: v })} />
              </Fact>
              <Fact icon={Timer} label="Estimate" editable>
                <NumberCell value={task.estimateHours} label="Estimate (hours)" suffix="h"
                  onChange={(v) => patchTask(task.id, { estimateHours: v })} />
              </Fact>
              {!personalTask && (
                <Fact icon={Flag} label="Milestone">
                  <Toggle accent={HUE_MILESTONE} checked={!!task.milestone}
                    onChange={(v) => patchTask(task.id, { milestone: v })}
                    label={task.milestone ? 'Yes' : 'No'} />
                </Fact>
              )}
              {/* EFFORT, AND WHERE IT GOES. The item's own hours, the hours
                  beneath it, and the sentence naming what they roll into — a
                  number that only ever lived on one record is a number nobody
                  manages. */}
              <Fact icon={Timer} label="Effort" accent={rolled.over ? 'red' : null} span>
                <span className="flex items-center gap-3 flex-wrap">
                  <EffortMeter effort={rolled} hue={hue} width="w-20" />
                  <span className={t.textMuted}>
                    {line([
                      kids.length ? `${fmtHours(own.tracked)} here · ${fmtHours(beneath.tracked)} beneath` : null,
                      `rolls into ${project.name}`,
                      client ? org.name : null,
                    ])}
                  </span>
                </span>
              </Fact>
              {/* The project's OWN fields sit with the rest of the facts rather
                  than in a card of their own — they are exactly the same kind
                  of thing, authored per project instead of per app. */}
              {fields.map(f => (
                <Fact key={f.id} icon={FIELD_TYPE_ICON[f.type] || Hash} label={f.label} editable={f.type !== 'checkbox'}>
                  <CustomCell field={f} task={task} people={people} memberIds={project.memberIds || []} full
                    onChange={(v) => patchField(task, f.id, v)} />
                </Fact>
              ))}
              <Fact icon={Eye} label="Watchers" span>
                <span className="flex items-center gap-2 flex-wrap">
                  {watchers.map(w => (
                    <span key={w.id} className="inline-flex items-center gap-1"><Chip accent={hue} icon={Eye}><PersonLink id={w.id} /></Chip><PersonStatusMark person={w} /></span>
                  ))}
                  {!watchers.length && <span className={t.textMuted}>Nobody is watching this.</span>}
                  <WatcherMenu task={task} people={people} memberIds={memberIds} accent={hue} />
                </span>
              </Fact>
            </div>

            <div className={cx('text-[11px] flex items-center gap-x-3 gap-y-1 flex-wrap', t.textMuted)}>
              {creator && <span>Raised by <PersonLink id={creator.id} /> <PersonStatusMark person={creator} /></span>}
              <span>Created {fmtDayYear(task.createdAt)}</span>
              <span>Updated {fmtDayYear(task.updatedAt)}</span>
              {task.completedAt && <span className={a('emerald').fg}>Completed {fmtDayYear(task.completedAt)}</span>}
            </div>
            {slot('facts')}
          </Block>

          {/* ---------- 7 · COMMENTS ----------
              Last in the scroll (W17.9). Signed, dated, never edited; an
              Administrator can remove one. The notes above are the task's own
              text and keep their versions. */}
          <Block title="Comments" last>
            <CommentThread kind="task" id={task.id} accent={hue} />
          </Block>
        </div>
      </Modal>

      <ConfirmDelete
        open={confirmDelete}
        name={task.title}
        kind="task"
        cascadeNote={[kids.length ? `This also deletes ${kids.length} subtask${kids.length === 1 ? '' : 's'} beneath it.` : '',
          confirmDelete ? usedInLine(deleteImpact('task', task.id)) : ''].filter(Boolean).join(' ') || undefined}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </>
  );
}

/**
 * THE WORK BENEATH — subtasks and checks under ONE progress line.
 *
 * They were two sections asking the same question at two grains, each with its
 * own heading, its own count and its own progress bar. A reader deciding what
 * to do next wants one answer: how much of this is finished.
 */
function WorkBeneath({ project, task, kids, people, cl, children }) {
  const doneKids = kids.filter(k => isComplete(project, k)).length;
  const total = kids.length + cl.total;
  const finished = doneKids + cl.done;

  return (
    <Block
      title="The work beneath"
      note={total ? `${finished} of ${total} done` : 'nothing yet'}
      action={
        <Button size="xs" variant="soft" accent={HUE_PROJECT} icon={Plus}
          onClick={() => patchTask(task.id, { checklists: [...(task.checklists || []), { id: uid('ck'), name: 'Checklist', items: [] }] })}>
          Checklist
        </Button>
      }
    >
      <SubtaskSection project={project} task={task} kids={kids} people={people} />
      <ChecklistSection task={task} />
      {children}
    </Block>
  );
}

function WatcherMenu({ task, people, memberIds, accent = HUE_PROJECT }) {
  const pop = usePopup();
  const watchers = task.watcherIds || [];
  /* W17.2: active people, plus anyone already watching (so they can be taken off). */
  const pool = memberIds.length ? memberIds.map(id => people.find(p => p.id === id)).filter(Boolean) : people;
  const offered = offerable(pool, watchers);
  const toggle = (id) => {
    const next = watchers.includes(id) ? watchers.filter(w => w !== id) : [...watchers, id];
    patchTask(task.id, { watcherIds: next });
  };
  return (
    <div className="relative" ref={pop.ref}>
      <Button size="xs" variant="soft" accent={accent} icon={Plus} onClick={pop.toggle}>Watcher</Button>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={240}>
        <MenuLabel>Watching</MenuLabel>
        {offered.map(p => (
          <MenuItem key={p.id} icon={Eye} label={<PersonName person={p} />} hint={p.title}
            selected={watchers.includes(p.id)} onClick={() => toggle(p.id)} />
        ))}
      </FloatMenu>
    </div>
  );
}

/**
 * WHAT IT WAITS ON — dependencies, read from both directions.
 *
 * A link is stored once, on the task where it was declared, and the other
 * side is derived. Both sides are drawn, each row opens the task it names in
 * this frame, and either side can remove the link: it used to be removable only
 * from the task that happened to store it, which nothing on the screen told you.
 *
 * Choosing what to link is a picker inside the card, not a second dialog.
 */
function DependencySection({ project, task, siblings, picker, setPicker, children }) {
  const { t, a } = useTheme();
  const rel = relationsOf(task, siblings);
  // Anything already related — in either direction — is off the menu. Adding the
  // same link twice would render two identical rows and store a second copy of a
  // relationship that is supposed to live in exactly one place.
  const related = new Set([...rel.blockers, ...rel.blocking].map(x => x.id));
  const candidates = siblings.filter(s => s.id !== task.id && s.parentId !== task.id && !related.has(s.id));

  const close = useCallback(() => setPicker(null), [setPicker]);
  const ref = useDismiss(!!picker, close);

  /* `/waiting` typed into the notes opens this picker from the top of the card. */
  useEffect(() => {
    if (picker && ref.current && ref.current.scrollIntoView) ref.current.scrollIntoView({ block: 'nearest' });
  }, [picker, ref]);

  const add = (type, otherId) => {
    const existing = task.dependencies || [];
    if (!existing.some(d => d.taskId === otherId)) {
      patchTask(task.id, { dependencies: [...existing, { type, taskId: otherId }] });
    }
    setPicker(null);
  };
  const drop = (other) => {
    if ((task.dependencies || []).some(d => d.taskId === other.id)) {
      patchTask(task.id, { dependencies: (task.dependencies || []).filter(d => d.taskId !== other.id) });
    } else {
      patchTask(other.id, { dependencies: (other.dependencies || []).filter(d => d.taskId !== task.id) });
    }
  };

  return (
    <Block
      title="What it waits on"
      note={rel.blockers.length + rel.blocking.length || 'none'}
      action={
        <div className="relative flex items-center gap-2" ref={ref}>
          <Button size="xs" variant="soft" accent="red" icon={Link2}
            onClick={() => setPicker(picker === 'waiting_on' ? null : 'waiting_on')}>Waiting on</Button>
          <Button size="xs" variant="soft" accent={HUE_PROJECT} icon={Link2}
            onClick={() => setPicker(picker === 'blocks' ? null : 'blocks')}>Blocking</Button>
          <FloatMenu open={!!picker} anchorRef={ref} align="right" width={340}>
            <MenuLabel>{picker === 'waiting_on' ? 'This task is waiting on…' : 'This task blocks…'}</MenuLabel>
            <p className={cx('px-3 pb-1 text-[11px]', t.textMuted)}>
              {project.personal ? 'Pick one of your tasks' : 'Pick a task in this project'}
            </p>
            {/* One line each. A two-line menu row put a dozen tasks past the
                bottom of the window. */}
            {candidates.map(other => {
              const st = statusMetaOf(project, other.status);
              return (
                <button key={other.id} role="menuitem" onClick={() => add(picker, other.id)}
                  className={cx('w-full flex items-center gap-2 px-3 py-1.5 text-left', t.bgHover)}>
                  <Circle size={ICON.sm} className={cx('flex-shrink-0', a(st.hue).fg)} />
                  <span className={cx('flex-1 min-w-0 text-xs truncate', t.text)}>{other.title}</span>
                  <span className={cx('text-[10px] flex-shrink-0', t.textMuted)}>{st.label}</span>
                </button>
              );
            })}
            {!candidates.length && <p className={cx('px-3 py-2 text-xs', t.textMuted)}>There is no other task to link.</p>}
          </FloatMenu>
        </div>
      }
    >
      {!rel.blockers.length && !rel.blocking.length && (
        <p className={cx('text-xs', t.textMuted)}>Nothing blocks this, and it blocks nothing.</p>
      )}

      <div className="space-y-1">
        {rel.blockers.map(b => (
          <div key={`w-${b.id}`} className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border', t.bgCard, t.borderLight)}>
            <Chip accent="red" icon={Link2}>Waiting on</Chip>
            <button onClick={() => openCard('task', b.id)} className={cx('flex-1 min-w-0 text-left text-xs truncate hover:underline', t.text)}>
              {b.title}
            </button>
            <StatusTag status={statusMetaOf(project, b.status)} />
            {isComplete(project, b)
              ? <Check size={ICON.base} className={a('emerald').fg} />
              : <TriangleAlert size={ICON.base} className={a('red').fg} />}
            <IconButton icon={X} label="Remove dependency" accent="red" onClick={() => drop(b)} />
          </div>
        ))}
        {rel.blocking.map(b => (
          <div key={`b-${b.id}`} className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border', t.bgCard, t.borderLight)}>
            <Chip accent={HUE_PROJECT} icon={Link2}>Blocks</Chip>
            <button onClick={() => openCard('task', b.id)} className={cx('flex-1 min-w-0 text-left text-xs truncate hover:underline', t.text)}>
              {b.title}
            </button>
            <StatusTag status={statusMetaOf(project, b.status)} />
            <IconButton icon={X} label="Remove dependency" accent="red" onClick={() => drop(b)} />
          </div>
        ))}
      </div>
      {children}
    </Block>
  );
}

function SubtaskSection({ project, task, kids, people }) {
  const { t, a } = useTheme();
  const hue = taskHue(task);
  // Deleting a subtask is destructive, so it earns the same friction as every
  // other delete in the app — the DS ConfirmDelete, not a bare trash button.
  const [confirm, setConfirm] = useState(null);

  const addSubtask = (title) => {
    addTo('tasks', {
      ...newTask(project, { status: task.status, assigneeId: task.assigneeId }, title, operatorId()),
      parentId: task.id,
    });
  };

  return (
    <div>
      <Card className="p-2">
        {[...kids].sort(sortTasks).map(k => {
          const done = isComplete(project, k);
          const assignee = people.find(p => p.id === k.assigneeId);
          return (
            <div key={k.id} className="flex items-center gap-2 py-1">
              <button onClick={() => toggleComplete(project, k)}
                aria-label={done ? 'Mark subtask not complete' : 'Mark subtask complete'}
                className={cx('p-0.5 rounded-full flex-shrink-0', t.bgHover, done ? a('emerald').fg : t.textMuted)}>
                {done ? <CircleCheck size={ICON.base} /> : <Circle size={ICON.base} />}
              </button>
              <button onClick={() => openCard('task', k.id)}
                className={cx('flex-1 min-w-0 text-left text-xs truncate hover:underline',
                  done ? cx(t.textMuted, 'line-through') : t.text)}>
                {k.title}
              </button>
              <DueDateLabel value={k.dueDate} overdue={isOverdue(project, k)} />
              {assignee && <Avatar name={assignee.name} size="sm" />}
              <IconButton icon={Trash2} label="Delete subtask" accent="red" onClick={() => setConfirm(k)} />
            </div>
          );
        })}
        <InlineAdd accent={hue} placeholder="Add a subtask…" onAdd={addSubtask} />
      </Card>

      <ConfirmDelete
        open={!!confirm}
        name={confirm?.title || ''}
        kind="subtask"
        cascadeNote="Its checklists and dependency links go with it."
        onCancel={() => setConfirm(null)}
        onConfirm={() => { deleteRecord('task', confirm.id); setConfirm(null); }}
      />
    </div>
  );
}

function ChecklistSection({ task }) {
  const { t } = useTheme();
  const lists = task.checklists || [];

  const setLists = (next) => patchTask(task.id, { checklists: next });

  if (!lists.length) return null;

  return (
    <div className="space-y-2">
      <div className="space-y-2">
        {lists.map((list) => {
          const done = (list.items || []).filter(i => i.done).length;
          return (
            <Card key={list.id} className="p-2">
              <div className="flex items-center gap-2 mb-1">
                <ListChecks size={ICON.base} className={t.textMuted} />
                <input
                  value={list.name}
                  aria-label="Checklist name"
                  onChange={(e) => setLists(lists.map(l => l.id === list.id ? { ...l, name: e.target.value } : l))}
                  className={cx('flex-1 min-w-0 bg-transparent outline-none text-xs font-medium', t.text)}
                />
                <span className={cx('text-[11px] tabular-nums', t.textMuted)}>{done}/{(list.items || []).length}</span>
                <IconButton icon={Trash2} label="Delete checklist" accent="red"
                  onClick={() => setLists(lists.filter(l => l.id !== list.id))} />
              </div>
              <ProgressBar pct={(list.items || []).length ? Math.round((done / list.items.length) * 100) : 0} hue="emerald" className="mb-1.5" />
              {(list.items || []).map(item => (
                <div key={item.id} className="flex items-center gap-2 py-0.5">
                  <Checkbox
                    accent="emerald" checked={item.done}
                    onChange={(v) => setLists(lists.map(l => l.id === list.id
                      ? { ...l, items: l.items.map(i => i.id === item.id ? { ...i, done: v } : i) }
                      : l))}
                  />
                  <input
                    value={item.text}
                    aria-label="Checklist item"
                    onChange={(e) => setLists(lists.map(l => l.id === list.id
                      ? { ...l, items: l.items.map(i => i.id === item.id ? { ...i, text: e.target.value } : i) }
                      : l))}
                    className={cx('flex-1 min-w-0 bg-transparent outline-none text-xs',
                      item.done ? cx(t.textMuted, 'line-through') : t.text)}
                  />
                  <IconButton icon={X} label="Remove item" accent="red"
                    onClick={() => setLists(lists.map(l => l.id === list.id
                      ? { ...l, items: l.items.filter(i => i.id !== item.id) }
                      : l))} />
                </div>
              ))}
              <InlineAdd accent="emerald" placeholder="Add an item…"
                onAdd={(text) => setLists(lists.map(l => l.id === list.id
                  ? { ...l, items: [...(l.items || []), { id: uid('ci'), text, done: false }] }
                  : l))} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/**
 * THE NOTES EDITOR — the shared NoteField, opened in place.
 *
 * Phil, 2026-11-28: "Comments/Notes should have a save/submit button." The
 * Save / Cancel rule is NoteField's and nothing here re-implements it: the
 * draft is NoteField's, "Not saved yet · Cancel · Save note" is NoteField's,
 * and the one write is `onSave`. Leaving the card with unsaved text discards it.
 *
 * What this adds is the slash commands, hosted INSIDE that rule. Typing "/" at
 * the start of a line opens the list. A block command (heading, bullet, to-do,
 * numbered, quote, divider) is put into the draft the way typing would put it
 * there — it is unsaved text like any other, and Cancel takes it back. An
 * action command (checklist, dependencies, milestone) is not text: it acts on
 * the task at once, as the same buttons elsewhere on the card do.
 *
 * `onIdle` is how the reader gets the rendered notes back: the editor closes
 * when there is nothing in it to lose — it was saved, it was cancelled, or the
 * field was left untouched.
 */
function NoteEditor({ value, onSave, onIdle, onCommand, commands: offered = [], accent = HUE_PROJECT, label, placeholder, rows = 6, history }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const field = useRef(null);
  const placed = useRef(false);
  const stored = value || '';

  const commands = offered.filter(cmd =>
    !filter || cmd.label.toLowerCase().includes(filter.toLowerCase()) || cmd.id.includes(filter.toLowerCase()));

  /* NoteField owns the draft, so text reaches it the way a keystroke does: set
   * the field's own value and tell React it changed. */
  const write = (next, caret) => {
    const el = field.current;
    if (!el) return;
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set.call(el, next);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    el.setSelectionRange(caret, caret);
  };

  const watch = (e) => {
    if (!offered.length) return;
    const match = e.target.value.slice(0, e.target.selectionStart).match(/(?:^|\n)\/(\w*)$/);
    setFilter(match ? match[1] : '');
    setOpen(!!match);
  };

  const run = (cmd) => {
    const el = field.current;
    if (!el) return;
    const caret = el.selectionStart;
    const before = el.value.slice(0, caret).replace(/(?:^|\n)\/(\w*)$/, (m) => (m.startsWith('\n') ? '\n' : ''));
    const text = before + (cmd.insert || '');
    write(text + el.value.slice(caret), text.length);
    if (!cmd.insert && onCommand) onCommand(cmd.id);
    setOpen(false);
    setFilter('');
  };

  /* After a press inside the editor — Cancel is one — close it if the field is
   * back to what is stored and the caret is no longer in it. */
  const settle = () => window.requestAnimationFrame(() => {
    const el = field.current;
    if (el && el.value === stored && document.activeElement !== el) onIdle();
  });

  return (
    <div className="relative" onClick={settle}>
      <NoteField
        ref={field} value={stored} onSave={onSave} history={history} accent={accent} rows={rows}
        aria-label={label} placeholder={placeholder} autoFocus
        /* The caret starts after what is already written, not before it. */
        onFocus={(e) => {
          if (placed.current) return;
          placed.current = true;
          e.target.setSelectionRange(e.target.value.length, e.target.value.length);
        }}
        onInput={watch}
        onBlur={(e) => { if (e.target.value === stored) onIdle(); }}
      />
      {offered.length > 0 && (
        <p className={cx('text-[11px] mt-1', t.textMuted)}>
          Type <span className={cx('font-mono px-1 rounded', t.bgSubtle, t.text)}>/</span> at the start of a line for headings, lists, checks and dependencies.
        </p>
      )}
      <Menu open={open} onClose={() => setOpen(false)} width="w-72">
        <MenuLabel>Commands</MenuLabel>
        {commands.map(cmd => (
          <MenuItem key={cmd.id} icon={cmd.icon} label={`/${cmd.id}`} hint={`${cmd.label} — ${cmd.hint}`}
            onClick={() => run(cmd)} />
        ))}
        {!commands.length && <MenuItem label="No matching command" onClick={() => setOpen(false)} />}
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * THE PROJECT CARD
 * ==================================================================== */

const HEALTH_HUE = { overdue: 'red', week: 'amber', ontrack: 'emerald', nodate: 'gray' };

/** One task named inside the project card. The whole row opens it. */
function TaskLine({ project, task, people }) {
  const { t } = useTheme();
  const assignee = people.find(p => p.id === task.assigneeId);
  const done = isComplete(project, task);
  return (
    <button onClick={() => openCard('task', task.id)}
      className={cx('w-full flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left', t.bgCard, t.borderLight, t.bgHover)}>
      {task.milestone ? <MilestoneMark /> : <Circle size={ICON.sm} className={cx('flex-shrink-0', t.textMuted)} />}
      <span className={cx('flex-1 min-w-0 text-xs truncate', done ? cx(t.textMuted, 'line-through') : t.text)}>{task.title}</span>
      <StatusTag status={statusMetaOf(project, task.status)} />
      <DueDateLabel value={task.dueDate} overdue={isOverdue(project, task)} />
      {assignee && <Avatar name={assignee.name} size="sm" />}
    </button>
  );
}

/**
 * THE PROJECT IS A RECORD, SO IT IS A CARD — its summary and its settings in
 * one place, over whatever page is showing.
 *
 * It replaces two things. The project page, which swapped the list for a
 * screen with a header of its own; and the settings dialog behind an unlabelled
 * gear, three tabs wide and up to five clicks deep. `openCard('project', id)`
 * from the labelled control on the project's list, from a task's header, from
 * the project heading under All, from search.
 *
 * The anatomy is the ticket card's, and it is one scroll — no tabs:
 *
 *   header              what kind of delivery it is and whose
 *   strip               health and owner, then what can be changed: the owner,
 *                       the workflow, the fields, the members
 *   1. WHAT THIS IS     the description, read first, edited in place
 *   2. WHERE IT STANDS  progress and effort, then what is late and what is a
 *                       milestone — each one a task, each one a link
 *   3. THE FACTS        name and dates; each value opens its own editor
 *   4. WORKFLOW         the statuses this project's tasks move through
 *   5. CUSTOM FIELDS    the columns it adds to its own tasks
 *   6. MEMBERS          who its work can be handed to
 *   footer              ONE action: add a task to it
 *
 * Each thing is said once. The three settings blocks are read first. Their
 * Edit controls are labelled and sit in the strip, on screen on arrival; each
 * swaps its block for the editor in place and brings it to the top of the
 * card — never a second dialog, and never a hunt down the scroll.
 */
export function ProjectCard({ id, onClose }) {
  const { t, a } = useTheme();
  const { projects, tasks, people, tenancy, multiCompany } = useWork();
  const curricula = useStore(s => s.curricula);

  const [editing, setEditing] = useState(null);
  /* The description is read first. This is whether its editor is open. */
  const [describing, setDescribing] = useState(false);
  const [confirmField, setConfirmField] = useState(null);
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [confirmProject, setConfirmProject] = useState(false);
  const [gone, setGone] = useState(false);
  const workflowRef = useRef(null);
  const fieldsRef = useRef(null);
  const membersRef = useRef(null);

  /* A settings block opened for editing is brought to the top of the card: the
   * strip's actions are on screen on arrival, and the block they open is not. */
  useEffect(() => {
    const at = { workflow: workflowRef, fields: fieldsRef, members: membersRef }[editing];
    if (at && at.current && at.current.scrollIntoView) at.current.scrollIntoView({ block: 'start' });
  }, [editing]);

  const project = projects.find(p => p.id === id || p.key === id) || null;
  const projectId = project ? project.id : null;
  const rows = useMemo(() => (projectId ? tasksOfProject(tasks, projectId) : []), [tasks, projectId]);
  const usage = useMemo(() => {
    const counts = {};
    for (const ts of rows) counts[ts.status] = (counts[ts.status] || 0) + 1;
    return counts;
  }, [rows]);

  if (gone) return null;
  if (!project) return <CardMissing kind="project" id={id} />;

  const entry = entryFor(project, tasks, tenancy);
  const { org, self, kind, effort, level, progress } = entry;

  /* THE GRANT, ON THE CARD TOO. A company that has shared nothing has not told
   * us the engagement exists, so there is no such project to open. One that
   * shares a count is named, and the card says that the number is all there is. */
  if (level === 'none') return <CardMissing kind="project" id={id} />;
  if (!self && !seesRows(tenancy, project.orgId, 'projects')) {
    return (
      <Modal record open onClose={onClose} accent="gray" size="modalMd" icon={Lock}
        title={`${org?.name || 'This company'} shares how many, not which`}
        footer={<><span /><Button variant="soft" onClick={onClose}>Close</Button></>}>
        <p className={cx('text-sm', t.textSecondary)}>
          The work items behind the number stay with the company that owns them.
        </p>
      </Modal>
    );
  }

  const owner = people.find(p => p.id === project.ownerId) || null;
  const curriculum = (curricula || []).find(c => c.id === project.curriculumId) || null;
  const health = healthOf(project, rows);
  const late = rows.filter(ts => isOverdue(project, ts)).sort(sortTasks);
  /* "Overdue" on a project whose target is weeks away reads as a wrong date.
   * The bucket is the same; the chip says which of its two causes this is. */
  const pastTarget = !!project.dueDate && toDay(project.dueDate) < TODAY;
  const healthLabel = health === 'overdue' ? (pastTarget ? 'Past its target' : 'Has late work')
    : health === 'nodate' ? 'No target date'
      : HEALTH_BUCKETS.find(h => h.value === health)?.label;
  const milestones = rows.filter(ts => ts.milestone).sort(sortTasks);
  const statuses = project.statuses || [];
  const fields = project.fields || [];
  const memberIds = project.memberIds || [];
  const members = memberIds.map(pid => people.find(p => p.id === pid)).filter(Boolean);

  const patchProject = (patch) => {
    setCollection('projects', (list = []) => list.map(p => p.id === project.id ? { ...p, ...patch } : p));
  };

  const addField = () => {
    patchProject({ fields: [...fields, { id: uid('cf'), label: 'New field', type: 'text', width: 8 }] });
    setEditing('fields');
  };

  /* A task added from here opens as its own card, one step back from this one. */
  const addTask = () => {
    const task = addTo('tasks', newTask(project, {}, NEW_TASK_TITLE, operatorId()));
    openCard('task', task.id);
  };

  /* The named way into a block's editor is the strip, where it is on screen
   * on arrival. The block keeps a quiet one of its own for a reader who has
   * already scrolled to it, and the way out sits beside what was being edited. */
  const blockToggle = (block) => (editing === block
    ? <Button size="xs" variant="solid" accent={HUE_PROJECT} icon={Check} onClick={() => setEditing(null)}>Done</Button>
    : <Button size="xs" variant="ghost" icon={Pencil} onClick={() => setEditing(block)}>Edit</Button>);

  return (
    <>
      <Modal
        record
        open
        onClose={onClose}
        accent={HUE_PROJECT}
        size="modalLg"
        icon={Briefcase}
        title={project.name}
        /* THE CONDENSED TOP: what kind of delivery this is and whose. A
           customer is named in either mode; the company is a link only while
           the multi-company layer is on, because that is where its card lives. */
        subtitle={
          <>
            {KIND[kind].label}
            {kind === 'engagement' && org && (multiCompany
              ? <>{' · '}<InlineLink accent={org.hue || 'gray'} onClick={() => openCard('company', org.id)}>{org.name}</InlineLink></>
              : <>{' · '}{org.name}</>)}
            {project.key ? ` · ${project.key}` : ''}
          </>
        }
        bodyClassName="p-0"
        footer={
          <>
            <div className="flex items-center gap-2 min-w-0">
              <Button variant="ghost" accent="red" size="xs" icon={Trash2} onClick={() => setConfirmProject(true)}>Delete project</Button>
              <span className={cx('text-xs truncate', t.textMuted)}>
                {`${rows.length} work ${rows.length === 1 ? 'item' : 'items'}`}
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              <Button variant="grad" module={MODULE} icon={Plus} onClick={addTask}>New task</Button>
            </div>
          </>
        }
      >
        <div className="@container">
          {/* ---------- WHERE IT STANDS, AT A GLANCE ----------
              Health and who owns it, then the one control that changes the
              owner. What kind of delivery it is and whose are in the header. */}
          <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>
            <div className="flex items-center gap-2 flex-wrap">
              <Chip accent={HEALTH_HUE[health]} icon={health === 'overdue' ? TriangleAlert : Target}>{healthLabel}</Chip>
              {curriculum && (
                <LinkChip accent="indigo" icon={GraduationCap} title="Open the curriculum this project builds"
                  onClick={() => openCard('curriculum', curriculum.id)}>
                  {curriculum.name || curriculum.title}
                </LinkChip>
              )}
              {/* A grant is printed only when it CONSTRAINS us. At Work there is
                  nothing to say, and with one company there is no grant at all. */}
              {multiCompany && !self && level !== 'work' && <GrantChip level={level} />}
              <span className="ml-auto flex items-center gap-1.5">
                <span className={cx('text-xs', t.textMuted)}>Owner</span>
                {owner
                  ? <><Avatar name={owner.name} size="md" /><PersonLink id={owner.id} className="text-xs" /><PersonStatusMark person={owner} /></>
                  : <Chip accent="amber">No owner</Chip>}
                {/* D25: Change owner sits beside the name, which stays a link. */}
                <PeoplePicker
                  label="Owner" pillLabel="Change owner" allowNone={false}
                  people={members.length ? members : people} value={project.ownerId || null}
                  onChange={(v) => patchProject({ ownerId: v })}
                />
              </span>
            </div>
            {/* THE SETTINGS, NAMED, ON ARRIVAL. This is what the labelled
                control on the project's list promises, so the three of them
                are here and not a scroll away; each opens its block for
                editing, in place, and brings it to the top of the card. */}
            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" variant="soft" accent={HUE_PROJECT} icon={Circle} onClick={() => setEditing('workflow')}>Edit workflow</Button>
              <Button size="sm" variant="soft" accent={HUE_PROJECT} icon={Columns3} onClick={() => setEditing('fields')}>Edit fields</Button>
              <Button size="sm" variant="soft" accent={HUE_PROJECT} icon={User} onClick={() => setEditing('members')}>Edit members</Button>
            </div>
          </div>

          {/* ---------- 1 · WHAT THIS IS ----------
              Prose a person composes, so it is submitted like a task's notes:
              the same NoteField, the same Save note and Cancel. */}
          <Block
            title="What this is"
            action={describing ? null : (
              <Button size="xs" variant="soft" accent={HUE_PROJECT} icon={Pencil} onClick={() => setDescribing(true)}>
                Edit description
              </Button>
            )}
          >
            {describing ? (
              <NoteEditor
                value={project.description} accent={HUE_PROJECT} rows={3} label="Description"
                placeholder="What does done look like?"
                onSave={(text) => { patchProject({ description: text.trim() }); setDescribing(false); }}
                onIdle={() => setDescribing(false)}
                history={{ kind: 'project', id: project.id, field: 'description' }}
              />
            ) : (
              <p className={cx('text-sm leading-relaxed', project.description ? t.text : t.textMuted)}>
                {project.description || 'Nothing written yet.'}
              </p>
            )}
            <NoteHistory kind="project" id={project.id} field="description" />
          </Block>

          {/* ---------- 2 · WHERE IT STANDS ---------- */}
          <Block title="Where it stands" note={`${progress.done} of ${progress.total} done`}>
            <div className="flex items-center gap-3 flex-wrap">
              <ProgressBar pct={progress.pct} hue={HUE_PROJECT} className="flex-1 min-w-[8rem]" />
              <span className={cx('text-xs tabular-nums flex-shrink-0', t.textSecondary)}>{progress.pct}%</span>
              <EffortMeter effort={effort} hue={HUE_PROJECT} width="w-24" />
            </div>

            {late.length > 0 && (
              <div className="space-y-1">
                <p className={cx('text-[11px] font-medium', a('red').fg)}>Late</p>
                {late.map(ts => <TaskLine key={ts.id} project={project} task={ts} people={people} />)}
              </div>
            )}

            {milestones.length > 0 && (
              <div className="space-y-1">
                <p className={cx('text-[11px] font-medium', a(HUE_MILESTONE).fg)}>Milestones</p>
                {milestones.map(ts => <TaskLine key={ts.id} project={project} task={ts} people={people} />)}
              </div>
            )}

            {!rows.length && <p className={cx('text-xs', t.textMuted)}>No work items yet.</p>}
          </Block>

          {/* ---------- 3 · THE FACTS ---------- */}
          <Block title="Facts">
            <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-x-4 gap-y-3">
              <Fact icon={Type} label="Name" span editable>
                <TextCell value={project.name} label="Project name" required strong
                  onChange={(v) => patchProject({ name: v })} />
              </Fact>
              <Fact icon={Calendar} label="Starts" editable>
                <DateCell value={project.startDate} label="Start date" empty="Not set"
                  onChange={(v) => patchProject({ startDate: v })} />
              </Fact>
              <Fact icon={CalendarClock} label={kind === 'engagement' ? 'Ships' : 'Target'} editable>
                <DateCell value={project.dueDate} label="Target date" empty="Not set"
                  overdue={!!project.dueDate && toDay(project.dueDate) < TODAY && progress.pct < 100}
                  onChange={(v) => patchProject({ dueDate: v })} />
              </Fact>
              <Fact icon={Hash} label="Created">{fmtDayYear(project.createdAt) || '—'}</Fact>
            </div>
          </Block>

          {/* ---------- 4 · WORKFLOW ---------- */}
          <Block title="Workflow" note={`${statuses.length} ${statuses.length === 1 ? 'status' : 'statuses'}`}
            anchor={workflowRef} action={blockToggle('workflow')}>
            {editing === 'workflow' ? (
              <StatusSettings project={project} usage={usage} onPatch={patchProject} onDelete={setConfirmStatus} />
            ) : (
              <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-x-4 gap-y-3">
                {STATUS_GROUPS.map(g => (
                  <div key={g.id} className="min-w-0">
                    <p className={cx('text-xs font-medium flex items-center gap-1.5 mb-1.5', t.textMuted)}>
                      <span className={cx('w-2 h-2 rounded-full', a(g.hue).dot)} />{g.label}
                    </p>
                    <div className="flex flex-col items-start gap-1">
                      {statuses.filter(st => st.group === g.id).map(st => (
                        <span key={st.id} className="inline-flex items-center gap-1.5 max-w-full">
                          <StatusTag status={st} />
                          <span className={cx('text-[11px] tabular-nums', t.textMuted)}>{usage[st.id] || 0}</span>
                        </span>
                      ))}
                      {!statuses.some(st => st.group === g.id) && <span className={cx('text-xs', t.textMuted)}>—</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Block>

          {/* ---------- 5 · CUSTOM FIELDS ---------- */}
          <Block title="Custom fields" note={fields.length || 'none'} anchor={fieldsRef}
            action={
              <>
                <Button size="xs" variant="soft" accent={HUE_PROJECT} icon={Plus} onClick={addField}>Field</Button>
                {(fields.length > 0 || editing === 'fields') && blockToggle('fields')}
              </>
            }>
            {editing === 'fields' ? (
              <FieldSettings project={project} onPatch={patchProject} onDelete={setConfirmField} />
            ) : (
              <>
                {!fields.length && <p className={cx('text-xs', t.textMuted)}>This project adds no fields to its tasks.</p>}
                <div className="grid @2xl:grid-cols-2 gap-x-4 gap-y-1.5">
                  {fields.map(f => {
                    const TypeIcon = FIELD_TYPE_ICON[f.type] || Type;
                    return (
                      <div key={f.id} className="flex items-center gap-2 min-w-0">
                        <TypeIcon size={ICON.base} className={cx('flex-shrink-0', a(HUE_PROJECT).fg)} />
                        <span className={cx('text-xs font-medium truncate', t.text)}>{f.label}</span>
                        <span className={cx('text-[11px] flex-shrink-0', t.textMuted)}>
                          {FIELD_TYPES.find(x => x.value === f.type)?.label || f.type}
                          {f.type === 'currency' ? ' · rendered as USD' : ''}
                        </span>
                        {f.type === 'select' && (
                          <ChipGroup accent="slate" max={2} items={f.options || []} render={(o) => o.label} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </Block>

          {/* ---------- 6 · MEMBERS ---------- */}
          <Block title="Members" note={members.length} anchor={membersRef} action={blockToggle('members')}>
            {editing === 'members' ? (
              <Card className="p-2 max-h-80 overflow-auto">
                {/* W17.2: anyone active can be added; a member who is no longer
                    active stays listed, marked, so they can be taken off. */}
                {offerable(people, memberIds).map(p => {
                  const on = memberIds.includes(p.id);
                  return (
                    <div key={p.id} className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg', t.bgHover)}>
                      <Avatar name={p.name} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className={cx('text-xs truncate', t.text)}>{p.name} <PersonStatusMark person={p} /></p>
                        <p className={cx('text-[10px] truncate', t.textMuted)}>{p.title}</p>
                      </div>
                      {p.id === project.ownerId && <Chip accent={HUE_PROJECT}>Owner</Chip>}
                      <Toggle accent={HUE_PROJECT} checked={on}
                        onChange={() => patchProject({ memberIds: on ? memberIds.filter(x => x !== p.id) : [...memberIds, p.id] })} />
                    </div>
                  );
                })}
              </Card>
            ) : (
              <>
                {!members.length && <p className={cx('text-xs', t.textMuted)}>Nobody is on this project yet.</p>}
                <div className="grid grid-cols-2 @2xl:grid-cols-3 gap-x-4 gap-y-2">
                  {members.map(p => (
                    <div key={p.id} className="flex items-center gap-2 min-w-0">
                      <Avatar name={p.name} size="md" />
                      <div className="min-w-0">
                        <p className={cx('text-xs truncate', t.text)}>
                          <PersonLink id={p.id} />{p.id === project.ownerId ? ' · owner' : ''} <PersonStatusMark person={p} />
                        </p>
                        <p className={cx('text-[10px] truncate', t.textMuted)}>{p.title}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Block>

          {/* ---------- 7 · COMMENTS ---------- last in the scroll (W17.9). */}
          <Block title="Comments" last>
            <CommentThread kind="project" id={project.id} accent={HUE_PROJECT} />
          </Block>
        </div>
      </Modal>

      {/* A status is not just a label: every task carries its id. Deleting one
          without rehoming its tasks would leave them pointing at a status the
          project no longer has, and buildGroups would silently drop them from
          List and Board — the task would look deleted. So the confirm names the
          status the work moves to, and the tasks are moved with it. */}
      <ConfirmDelete
        open={!!confirmStatus}
        name={confirmStatus?.label || ''}
        kind="status"
        cascadeNote={confirmStatus && (usage[confirmStatus.id]
          ? `${usage[confirmStatus.id]} task${usage[confirmStatus.id] === 1 ? '' : 's'} move to “${statusAfterRemoval(project, confirmStatus)?.label || '—'}”.`
          : 'No task uses this status.')}
        onCancel={() => setConfirmStatus(null)}
        onConfirm={() => {
          const fallback = statusAfterRemoval(project, confirmStatus);
          if (fallback) {
            for (const ts of rows) {
              if (ts.status === confirmStatus.id) patchTask(ts.id, { status: fallback.id });
            }
          }
          patchProject({ statuses: statuses.filter(s => s.id !== confirmStatus.id) });
          setConfirmStatus(null);
        }}
      />

      <ConfirmDelete
        open={!!confirmField}
        name={confirmField?.label || ''}
        kind="custom field"
        cascadeNote="Every value stored on this project's tasks for this field is discarded."
        onCancel={() => setConfirmField(null)}
        onConfirm={() => {
          patchProject({ fields: fields.filter(f => f.id !== confirmField.id) });
          for (const ts of rows) {
            if ((ts.fields || {})[confirmField.id] !== undefined) patchField(ts, confirmField.id, null);
          }
          setConfirmField(null);
        }}
      />

      <ConfirmDelete
        open={confirmProject}
        name={project.name}
        kind="project"
        cascadeNote={`This also deletes all ${rows.length} tasks in the project, including subtasks and checklists.`}
        onCancel={() => setConfirmProject(false)}
        onConfirm={() => {
          setGone(true);
          deleteRecord('project', project.id);
          setConfirmProject(false);
          /* Close, not back: the card beneath may be one of the tasks that just
             went. If the page is this project's list, it falls back to All. */
          onClose();
        }}
      />
    </>
  );
}

function StatusSettings({ project, usage, onPatch, onDelete }) {
  const { t, a } = useTheme();
  const statuses = project.statuses || [];

  const update = (id, patch) => onPatch({ statuses: statuses.map(s => s.id === id ? { ...s, ...patch } : s) });
  const add = (group) => onPatch({
    statuses: [...statuses, { id: uid('st'), label: 'New status', hue: 'gray', group }],
  });

  return (
    <div className="space-y-3">
      {STATUS_GROUPS.map(g => {
        const list = statuses.filter(s => s.group === g.id);
        return (
          <div key={g.id}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className={cx('w-2 h-2 rounded-full', a(g.hue).dot)} />
              <GroupLabel>{g.label}</GroupLabel>
              <span className={cx('text-xs tabular-nums', t.textMuted)}>{list.length}</span>
              <span className="flex-1" />
              <Button size="xs" variant="soft" accent={HUE_PROJECT} icon={Plus} onClick={() => add(g.id)}>Status</Button>
            </div>
            <Card className="p-2 space-y-1.5">
              {!list.length && <p className={cx('text-xs px-1', t.textMuted)}>No statuses in this group.</p>}
              {list.map(s => (
                <div key={s.id} className="flex items-center gap-2">
                  <span className={cx('w-2.5 h-2.5 rounded-full flex-shrink-0', a(s.hue).dot)} />
                  <span className="flex-1 min-w-0">
                    <Input accent={HUE_PROJECT} value={s.label}
                      onChange={(e) => update(s.id, { label: e.target.value })} />
                  </span>
                  <span className="w-28 flex-shrink-0">
                    <Select accent={HUE_PROJECT} value={s.hue} options={HUE_OPTIONS}
                      onChange={(e) => update(s.id, { hue: e.target.value })} />
                  </span>
                  <span className="w-32 flex-shrink-0">
                    <Select accent={HUE_PROJECT} value={s.group} options={STATUS_GROUP_OPTIONS}
                      onChange={(e) => update(s.id, { group: e.target.value })} />
                  </span>
                  <span className={cx('text-[11px] tabular-nums w-14 text-right flex-shrink-0', t.textMuted)}>
                    {usage[s.id] || 0} tasks
                  </span>
                  <IconButton icon={Trash2} accent="red"
                    label={statuses.length > 1 ? 'Delete status' : 'A project needs at least one status'}
                    disabled={statuses.length <= 1}
                    className={statuses.length <= 1 ? 'opacity-40 pointer-events-none' : undefined}
                    onClick={() => onDelete(s)} />
                </div>
              ))}
            </Card>
          </div>
        );
      })}
    </div>
  );
}

function FieldSettings({ project, onPatch, onDelete }) {
  const { t } = useTheme();
  const fields = project.fields || [];

  const update = (id, patch) => onPatch({ fields: fields.map(f => f.id === id ? { ...f, ...patch } : f) });

  return (
    <div className="space-y-3">

      <div className="space-y-2">
        {fields.map(f => (
          <Card key={f.id} className="p-3 space-y-2">
            <div className="flex items-center gap-2">
              <IconTile icon={FIELD_TYPE_ICON[f.type] || Type} accent={HUE_PROJECT} size="sm" />
              <span className="flex-1 min-w-0">
                <Input accent={HUE_PROJECT} value={f.label}
                  onChange={(e) => update(f.id, { label: e.target.value })} />
              </span>
              <span className="w-36 flex-shrink-0">
                <Select accent={HUE_PROJECT} value={f.type}
                  options={FIELD_TYPES.map(x => ({ value: x.value, label: x.label }))}
                  onChange={(e) => update(f.id, { type: e.target.value, options: e.target.value === 'select' ? (f.options || []) : undefined })} />
              </span>
              <IconButton icon={Trash2} label="Delete field" accent="red" onClick={() => onDelete(f)} />
            </div>

            {f.type === 'select' && (
              <div className="pl-10 space-y-1.5">
                <GroupLabel>Options</GroupLabel>
                {(f.options || []).map(o => (
                  <div key={o.id} className="flex items-center gap-2">
                    <Chip accent={o.hue}>{o.label || 'Untitled'}</Chip>
                    <span className="flex-1 min-w-0">
                      <Input accent={HUE_PROJECT} value={o.label}
                        onChange={(e) => update(f.id, { options: f.options.map(x => x.id === o.id ? { ...x, label: e.target.value } : x) })} />
                    </span>
                    <span className="w-28 flex-shrink-0">
                      <Select accent={HUE_PROJECT} value={o.hue} options={HUE_OPTIONS}
                        onChange={(e) => update(f.id, { options: f.options.map(x => x.id === o.id ? { ...x, hue: e.target.value } : x) })} />
                    </span>
                    <IconButton icon={X} label="Remove option" accent="red"
                      onClick={() => update(f.id, { options: f.options.filter(x => x.id !== o.id) })} />
                  </div>
                ))}
                <InlineAdd placeholder="Add an option…"
                  onAdd={(label) => update(f.id, { options: [...(f.options || []), { id: uid('opt'), label, hue: 'slate' }] })} />
              </div>
            )}

            {f.type === 'currency' && (
              <p className={cx('text-[11px] pl-10', t.textMuted)}>Rendered as USD.</p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ==================================================================== *
 * New project
 * ==================================================================== */

const WORKFLOW_TEMPLATES = [
  {
    id: 'delivery', label: 'Delivery', hint: 'Discovery → Build → Validate',
    statuses: [
      { id: 'backlog', label: 'Backlog', hue: 'gray', group: 'not_started' },
      { id: 'discovery', label: 'Discovery', hue: 'blue', group: 'active' },
      { id: 'build', label: 'Build', hue: 'amber', group: 'active' },
      { id: 'validate', label: 'Validation', hue: 'violet', group: 'active' },
      { id: 'signed_off', label: 'Signed off', hue: 'emerald', group: 'done' },
      { id: 'closed', label: 'Closed', hue: 'gray', group: 'closed' },
    ],
  },
  {
    id: 'engineering', label: 'Engineering', hint: 'Review and QA gates',
    statuses: [
      { id: 'todo', label: 'To Do', hue: 'gray', group: 'not_started' },
      { id: 'in_progress', label: 'In Progress', hue: 'amber', group: 'active' },
      { id: 'code_review', label: 'Code Review', hue: 'violet', group: 'active' },
      { id: 'qa', label: 'QA', hue: 'cyan', group: 'active' },
      { id: 'shipped', label: 'Shipped', hue: 'emerald', group: 'done' },
      { id: 'closed', label: 'Closed', hue: 'gray', group: 'closed' },
    ],
  },
  {
    id: 'content', label: 'Content', hint: 'Draft → Review → Publish',
    statuses: [
      { id: 'outline', label: 'Outline', hue: 'gray', group: 'not_started' },
      { id: 'drafting', label: 'Drafting', hue: 'blue', group: 'active' },
      { id: 'review', label: 'In Review', hue: 'violet', group: 'active' },
      { id: 'published', label: 'Published', hue: 'emerald', group: 'done' },
      { id: 'archived', label: 'Archived', hue: 'slate', group: 'closed' },
    ],
  },
];

function NewProjectModal({ open, people, currentUser, tenancy, multiCompany, onClose }) {
  const { t } = useTheme();
  const selfOrgId = tenancy?.settings?.selfOrgId || null;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [template, setTemplate] = useState('delivery');
  const [orgId, setOrgId] = useState(selfOrgId);
  const [members, setMembers] = useState(() => (currentUser ? [currentUser.id] : []));

  useEffect(() => {
    if (!open) return;
    setName(''); setDescription(''); setDueDate(''); setTemplate('delivery');
    setOrgId(selfOrgId);
    setMembers(currentUser ? [currentUser.id] : []);
  }, [open, currentUser, selfOrgId]);

  if (!open) return null;

  const chosen = WORKFLOW_TEMPLATES.find(x => x.id === template) || WORKFLOW_TEMPLATES[0];
  const orgs = tenancy?.organizations || [];
  const org = companyOf(orgs, orgId);
  const forClient = !!orgId && orgId !== selfOrgId;

  const create = () => {
    if (!name.trim()) return;
    const id = uid('prj');
    addTo('projects', {
      id,
      name: name.trim(),
      key: name.trim().slice(0, 4).toUpperCase(),
      description: description.trim(),
      status: 'in_progress',
      /* AUDIENCE FOLLOWS THE COMPANY. It used to be hardcoded `internal` with
       * no control at all, which made a client engagement inexpressible — and
       * a project created with no company would fall out of every
       * company-scoped count on the desk it was created from. */
      audience: forClient ? 'external' : 'internal',
      orgId: orgId || selfOrgId,
      ownerId: currentUser?.id || null,
      memberIds: members,
      startDate: dayKey(TODAY),
      dueDate: dueDate || null,
      createdAt: dayKey(TODAY),
      statuses: chosen.statuses.map(s => ({ ...s })),
      fields: [],
    });
    onClose();
    /* Its place in the menu — the page changes, nothing is opened over it. */
    navigate('projects', id);
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent={HUE_PROJECT}
      icon={Briefcase}
      title="New project"
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            {line([
              multiCompany ? (forClient ? `A client engagement for ${org?.name || 'a client'}` : 'Our own work') : null,
              `${chosen.statuses.length} statuses`,
              `${members.length} members`,
            ])}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module={MODULE} icon={Check} disabled={!name.trim()} onClick={create}>
              Create project
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4 @container">
        <Field label="Project name" required>
          <Input accent={HUE_PROJECT} value={name} onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Warehouse Automation Pilot" />
        </Field>
        <Field label="Description">
          <Textarea accent={HUE_PROJECT} rows={2} value={description}
            onChange={(e) => setDescription(e.target.value)} placeholder="What does done look like?" />
        </Field>
        <div className="grid @lg:grid-cols-2 gap-3">
          <Field label="Due date">
            <Input type="date" accent={HUE_PROJECT} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          {/* WHOSE WORK THIS IS, asked at creation. Every record carries
              exactly one company and this is where a project gets its. With
              one company there is nothing to ask: it is the operator's own. */}
          {multiCompany && (
            <Field label="Company" hint={forClient ? 'A client engagement' : 'Our own work'}>
              <Select accent={HUE_PROJECT} value={orgId || ''} onChange={(e) => setOrgId(e.target.value || selfOrgId)}
                options={orgs.map(o => ({ value: o.id, label: o.id === selfOrgId ? `${o.name} (us)` : o.name }))} />
            </Field>
          )}
        </div>

        <Field label="Workflow">
          <div className="grid @lg:grid-cols-3 gap-2">
            {WORKFLOW_TEMPLATES.map(tpl => (
              <TemplateTile key={tpl.id} template={tpl} selected={tpl.id === template} onSelect={() => setTemplate(tpl.id)} />
            ))}
          </div>
        </Field>

        <Field label="Members">
          <Card className="p-2 max-h-56 overflow-auto">
            {offerable(people, members).map(p => {
              const on = members.includes(p.id);
              return (
                <div key={p.id} className={cx('flex items-center gap-2 px-2 py-1 rounded-lg', t.bgHover)}>
                  <Avatar name={p.name} size="sm" />
                  <span className={cx('flex-1 min-w-0 text-xs truncate', t.text)}>{p.name}</span>
                  <span className={cx('text-[10px] truncate', t.textMuted)}>{p.title}</span>
                  <Toggle accent={HUE_PROJECT} checked={on}
                    onChange={() => setMembers(on ? members.filter(x => x !== p.id) : [...members, p.id])} />
                </div>
              );
            })}
          </Card>
        </Field>
      </div>
    </Modal>
  );
}

function TemplateTile({ template, selected, onSelect }) {
  const { t, a } = useTheme();
  const c = a(HUE_PROJECT);
  return (
    <button
      onClick={onSelect}
      className={cx('p-2.5 rounded-xl border-2 text-left transition-colors',
        selected ? cx(c.borderStrong, c.soft) : cx('border-transparent', t.bgCard, t.bgHover))}
    >
      <p className={cx('text-xs font-medium', selected ? t.text : t.textSecondary)}>{template.label}</p>
      <p className={cx('text-[10px] mb-1.5', t.textMuted)}>{template.hint}</p>
      <span className="flex flex-wrap gap-1">
        {template.statuses.map(s => (
          <span key={s.id} className={cx('w-2 h-2 rounded-full', a(s.hue).dot)} title={s.label} />
        ))}
      </span>
    </button>
  );
}
