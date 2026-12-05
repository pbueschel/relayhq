import React, { useState, useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import {
  GraduationCap, BookMarked, BookOpen, Layers, ListChecks, Award, UserCheck,
  Plus, Trash2, ChevronRight, ChevronDown, ArrowUp, ArrowDown, Check,
  CircleCheck, CircleAlert, TriangleAlert, Play, Users, Target,
  Lock, GripVertical, RotateCcw, ShieldCheck, CalendarClock,
  Pencil, User, Building2, Repeat2, ArrowRight, Globe, Inbox,
  Library as LibraryIcon, UserPlus, UserMinus, History, X,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill, EntityTag,
  Avatar, AvatarStack, EmptyState, Card, GroupLabel, ListRow, Stat,
  Banner, Divider,
  Field, Input, Textarea, NoteField, Select, Checkbox, Toggle, TileGroup, SearchInput,
  Modal, ConfirmDelete, Menu, MenuItem, MenuLabel,
  PageBody, ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, getState, patchIn, addTo, removeFrom, uid, nowISO, NOW } from '@/store/store.js';
import { openCard, buildHref } from '@/lib/router.js';
import { lessonIdsOf, readsBy, creditOf } from '@/lib/reads.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
import { isActive, offerable, statusLabel } from '@/lib/people.js';

/**
 * Learning — the training product, inside the Library.
 *
 * THREE TIERS, THE CATALOG'S OWN SHAPE: Curriculum › Course › Lesson, and the
 * last step lands on the lesson ITSELF (audit 2026-11-27, R8). A LESSON IS A
 * REFERENCE to a knowledge atom id, never a copy: a lesson row opens the atom's
 * own card — `openCard('knowledge', atomId)` — the same card the help center's
 * article and the agent's suggested answer open. Module is a heading inside the
 * course. It narrowed nothing (17 of the 31 seeded modules hold one lesson) and
 * it is never a click.
 *
 * This file used to be four tabs and three full pages: the lesson's words were
 * the fifth click from the nav bar, the click before them landed on the
 * lesson's settings, and a learner's row opened the course builder with Delete
 * course on it. It is now three lists and three cards, each opened in place
 * over the list the reader is on:
 *
 *   CoursesPanel   › CourseCard       its lessons under their module headings,
 *                                     the reader's own progress and Resume,
 *                                     settings, quizzes, who is enrolled
 *   CurriculaPanel › CurriculumCard   its courses in order, who it is for,
 *                                     coverage, team readiness, enrollment
 *   LearnersPanel  › LearnerCard      a person's enrollments, where each
 *                                     completion came from, certificates
 *
 * ONE CARD SERVES THE AUTHOR AND THE LEARNER. The course card leads with the
 * signed-in person's progress when they are enrolled, and My Workspace's
 * training rows open this same card. Read first; "Edit" turns the same blocks
 * into fields in place.
 *
 * What stays true from the module this replaces, because the thesis rests on it:
 *   · estimated time is SUMMED from the lessons and never typed,
 *   · progress CREDITS every surface the atom was read on, and every rollup
 *     says which surface each lesson was credited from,
 *   · a read is recorded against THE ATOM (`lessonRecords`), where the atom is
 *     opened — never against a copy,
 *   · lessons are blue (the knowledge hue) inside an indigo learning module,
 *     because the colour is the argument.
 *
 * Internal staff AND external customers are learners. Nothing here assumes
 * internal: the Storefront Administrator curriculum is the paid side.
 */

/* ==================================================================== *
 * Selectors and pure helpers. Nothing here is a component.
 * ==================================================================== */

function pickLearning(s) {
  return {
    curricula: s.curricula, courses: s.courses, knowledge: s.knowledge,
    enrollments: s.enrollments, lessonRecords: s.lessonRecords,
    directory: s.directory, contacts: s.contacts, agents: s.agents,
    organizations: s.organizations, jobFunctions: s.jobFunctions,
    catalog: s.catalog, currentUser: s.currentUser,
  };
}

const AUDIENCE_LABEL = { internal: 'Internal staff', external: 'External customers', both: 'Both audiences' };
const AUDIENCE_HUE = { internal: 'violet', external: 'green', both: 'teal' };

/* The three surfaces a lesson can be read on, in the order a rollup should say
 * them. Keyed by `LessonRecord.source` — the whole point of that field is that
 * the same atom read three ways is one atom and three reads, not duplication.
 * `lesson` keeps the knowledge hue here too, because the surface changes and
 * the atom does not. */
const SOURCE_META = {
  course:        { label: 'in a course',        hue: ENTITIES.course.hue, icon: BookMarked },
  deflection:    { label: 'in the help center', hue: ENTITIES.lesson.hue, icon: Globe },
  agent_context: { label: 'beside a ticket',    hue: ENTITIES.ticket.hue, icon: Inbox },
};
const SOURCE_ORDER = ['course', 'deflection', 'agent_context'];

/* Filter vocabularies. Every one of these is MULTI-SELECT: "internal or both"
 * and "not started or overdue" are the questions a program owner actually
 * asks. */
const AUDIENCE_OPTIONS = ['internal', 'external', 'both'].map(v => ({ value: v, label: AUDIENCE_LABEL[v] }));

const PROGRESS_OPTIONS = [
  { value: 'not_enrolled', label: 'Not enrolled' },
  { value: 'not_started',  label: 'Not started' },
  { value: 'in_progress',  label: 'In progress' },
  { value: 'completed',    label: 'Completed' },
  { value: 'overdue',      label: 'Overdue' },
];

const PUBLICATION = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

/** The learning domain's own accent — indigo, the hue every record here wears. */
const ACCENT = ENTITIES.curriculum.hue;

function indexById(list) {
  const m = new Map();
  for (const r of list || []) m.set(r.id, r);
  return m;
}

function joinDots(parts) {
  return parts.filter(Boolean).join(' · ');
}

function lessonCount(course) {
  return lessonIdsOf(course).length;
}

/** The course's own assessment — distinct from the atom's built-in check. */
function quizIdsOf(course) {
  return (course?.modules || []).filter(m => m.quiz).map(m => m.quiz.id);
}

function questionCount(course) {
  return (course?.modules || []).reduce((n, m) => n + (m.quiz?.questions || []).length, 0);
}

function minutesOf(course, kb) {
  return lessonIdsOf(course).reduce((n, id) => n + (kb.get(id)?.minutes || 0), 0);
}

function fmtMinutes(n) {
  if (!n) return '0m';
  if (n < 60) return `${n}m`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/**
 * `2026-08-21` parses as UTC midnight, which renders as the 20th anywhere west
 * of Greenwich. Seeded due dates are calendar days, so read them as local ones.
 */
function parseDate(value) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtDate(iso) {
  const d = parseDate(iso);
  if (!d) return '—';
  const sameYear = d.getFullYear() === NOW.getFullYear();
  return d.toLocaleDateString('en-US', sameYear
    ? { month: 'short', day: 'numeric' }
    : { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysFromNow(iso) {
  const d = parseDate(iso);
  if (!d) return null;
  return Math.round((d.getTime() - NOW.getTime()) / 86400000);
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

/* The demo clock, not the wall clock: `nowISO()` is anchored to NOW, so a
 * record written here lands on the same timeline the day-counts are measured
 * against. */
function todayISO() {
  return nowISO().slice(0, 10);
}

function isDone(enrollment) {
  return enrollment?.status === 'passed';
}

function isOverdue(enrollment) {
  if (!enrollment || isDone(enrollment) || !enrollment.dueAt) return false;
  const due = parseDate(enrollment.dueAt);
  return !!due && due.getTime() < NOW.getTime();
}

/* `readsBy` and `creditOf` are '@/lib/reads.js' — one derivation, and the desk
 * and the portal count with it too. A second copy here is the bug where one
 * enrollment reported 0% on the desk and 75% in this module. */

/** "4 in a course, 2 in the help center" — where the credit came from. */
function creditLine(credit) {
  const parts = SOURCE_ORDER
    .filter(s => credit.bySource[s] > 0)
    .map(s => `${credit.bySource[s]} ${SOURCE_META[s].label}`);
  return parts.length ? parts.join(', ') : 'nothing read yet';
}

/** Progress is DERIVED, and it credits every surface. Adding a lesson to a live
 *  course must move everyone's bar; reading that lesson in the help center must
 *  move it too. */
function progressOf(enrollment, course, reads) {
  const total = lessonCount(course);
  if (!total) return 0;
  return Math.round((creditOf(enrollment, course, reads).credited.size / total) * 100);
}

/**
 * The progress states a learner's enrollments sit in. One person can be in more
 * than one at once — two courses under way and a third overdue — so this is a
 * set of values rather than a single bucket, and `passes` matches any of them.
 * Somebody with no enrollment at all is a state too: they are who you enroll next.
 */
function progressStates(list, courseIndex, reads) {
  if (!(list || []).length) return ['not_enrolled'];
  const out = new Set();
  for (const e of list) {
    if (isOverdue(e)) out.add('overdue');
    if (isDone(e)) out.add('completed');
    else if (creditOf(e, courseIndex?.get(e.courseId), reads).credited.size || e.startedAt) out.add('in_progress');
    else out.add('not_started');
  }
  return [...out];
}

function enrollmentStatus(enrollment) {
  if (isDone(enrollment)) return enrollment.certified ? 'certified' : 'passed';
  if (isOverdue(enrollment)) return 'overdue';
  return enrollment?.status || 'not_started';
}

/** Overdue first, then what is under way, then what has not started, then done. */
function enrollmentRank(e) {
  if (isOverdue(e)) return 0;
  if (isDone(e)) return 3;
  return e.status === 'in_lesson' ? 1 : 2;
}

/** Flatten the catalog to its leaf items — the help-center surface for an atom. */
function flatItems(nodes, out = []) {
  for (const n of nodes || []) {
    if (n.type === 'item') out.push(n);
    if (n.children) flatItems(n.children, out);
  }
  return out;
}

/** Where else does this atom already live? Reuse is the intended path, so show it. */
function usageOf(lessonId, courses, items, exceptCourseId) {
  return {
    courses: (courses || []).filter(c => c.id !== exceptCourseId && lessonIdsOf(c).includes(lessonId)),
    items: (items || []).filter(i => (i.knowledgeIds || []).includes(lessonId)),
  };
}

function authorOnce(course, kb, items, courses) {
  const ids = lessonIdsOf(course);
  const helpLive = ids.filter(id => {
    const k = kb.get(id);
    return k && k.status === 'published' && items.some(i => (i.knowledgeIds || []).includes(id));
  });
  const shared = ids.filter(id => (courses || []).some(c => c.id !== course.id && lessonIdsOf(c).includes(id)));
  const unpublished = ids.filter(id => (kb.get(id)?.status || 'draft') !== 'published');
  return { total: ids.length, helpLive, shared, unpublished };
}

/** The author-once argument for one course, in one sentence. */
function authorOnceLine(stats) {
  if (!stats.total) return 'A lesson is a knowledge atom, referenced — add one and it is the same record the help center publishes.';
  return joinDots([
    `${stats.helpLive.length} of ${stats.total} lessons are also live help-center articles`,
    stats.shared.length ? `${stats.shared.length} shared with another course` : null,
    stats.unpublished.length ? `${stats.unpublished.length} not published yet` : null,
  ]);
}

/** The ordered run of things a learner steps through: lessons, then module quizzes. */
function stepsOf(course) {
  const out = [];
  for (const m of course?.modules || []) {
    for (const id of m.lessonIds || []) out.push({ key: `l:${m.id}:${id}`, kind: 'lesson', lessonId: id, moduleId: m.id });
    if (m.quiz) out.push({ key: `q:${m.quiz.id}`, kind: 'quiz', quizId: m.quiz.id, moduleId: m.id });
  }
  return out;
}

/** `credited` is the set from `creditOf` — every lesson the learner has read,
 *  whichever surface they read it on. */
function stepDone(step, enrollment, credited) {
  if (!enrollment) return false;
  if (step.kind === 'lesson') return credited.has(step.lessonId);
  return (enrollment.passedQuizIds || []).includes(step.quizId);
}

/** Linear courses gate the next step; per-lesson prerequisites gate on top of that. */
function lockReason(step, index, steps, enrollment, course, kb, credited) {
  if (course.sequencing === 'linear') {
    const priorOpen = steps.slice(0, index).find(s => !stepDone(s, enrollment, credited));
    if (priorOpen) return 'finish the step before it first';
  }
  if (step.kind === 'lesson') {
    /* The gate is the PLACEMENT's prerequisites — `course.lessonPrereqs` —
     * never the atom's `prerequisiteIds`, because the same atom is required
     * reading in one course and free-standing in another, and a key on the
     * atom cannot say that. */
    const prereqs = (course.lessonPrereqs || {})[step.lessonId] || [];
    const missing = prereqs.filter(id => !credited.has(id));
    if (missing.length) return `requires ${missing.map(id => kb.get(id)?.title || id).join(', ')}`;
  }
  return null;
}

/**
 * The first step the learner can actually take: not already done, and not
 * gated. "Next open step" must never be the locked step the button is offering
 * to escape.
 */
function nextOpenIndex(steps, enrollment, course, kb, credited) {
  const open = steps.findIndex((s, i) => !stepDone(s, enrollment, credited)
    && !lockReason(s, i, steps, enrollment, course, kb, credited));
  if (open >= 0) return open;
  return steps.findIndex(s => !stepDone(s, enrollment, credited));
}

/**
 * A learner is a PERSON — an employee from the directory or a customer contact.
 * The two are different records and neither is a shape with holes in it; this
 * is the one place the module reads either.
 */
function personRecord(id, dirIndex, contactIndex, orgIndex) {
  const p = dirIndex.get(id);
  if (p) {
    return {
      id, known: true, kind: 'employee', name: p.name, title: p.title, jobFunction: p.jobFunction,
      org: null, companyId: null, status: p.status,
    };
  }
  const c = contactIndex.get(id);
  if (c) {
    return {
      id, known: true, kind: 'contact', name: c.name, title: c.title, jobFunction: 'customer',
      org: orgIndex.get(c.orgId)?.name || null, companyId: c.orgId || null, status: c.status,
    };
  }
  return { id, known: false, kind: 'employee', name: id, title: '', jobFunction: null, org: null, companyId: null };
}

function curriculumTotals(curriculum, courseIndex, kb) {
  const courses = (curriculum.courseIds || []).map(id => courseIndex.get(id)).filter(Boolean);
  return {
    courses,
    lessons: courses.reduce((n, c) => n + lessonCount(c), 0),
    minutes: courses.reduce((n, c) => n + minutesOf(c, kb), 0),
  };
}

/** Everyone who has at least one enrollment in this curriculum's courses. */
function learnersFor(curriculum, enrollments) {
  const ids = curriculum.courseIds || [];
  const byLearner = new Map();
  for (const e of enrollments) {
    if (!ids.includes(e.courseId)) continue;
    if (!byLearner.has(e.learnerId)) byLearner.set(e.learnerId, []);
    byLearner.get(e.learnerId).push(e);
  }
  return [...byLearner.entries()].map(([id, list]) => ({
    id,
    enrollments: list,
    complete: ids.length > 0 && ids.every(cid => list.some(e => e.courseId === cid && isDone(e))),
    overdue: list.some(isOverdue),
  }));
}

/**
 * Who a curriculum is FOR: the people who hold its job function — or, for the
 * academy, every customer contact — plus anybody enrolled UNDER it
 * (`enrollment.curriculumId`). The second half matters: IT Support is taught to
 * one job function and five people from four others were put on it, and a
 * readiness list that shows one of six is not a readiness list. Sharing a
 * course is not membership, though: our agents take the academy's launch course
 * as part of their own curriculum, and that does not make them academy
 * customers.
 *
 * NOBODY WHO IS NOT ACTIVE IS PUT ON IT AUTOMATICALLY (round three, W17.3). A
 * suspended or deprovisioned person is left out of the roster — the readiness
 * counts are about people who can still do the job — and `skippedFrom` says who
 * was left out and why, so the card can say it in words. What they did stays:
 * their enrollments are not touched, and they show on the course card and their
 * learner card with their status beside their name.
 */
function rosterCandidates(curriculum, db) {
  const base = curriculum.audience === 'external'
    ? db.contacts.map(p => p.id)
    : db.directory.filter(p => p.jobFunction === curriculum.jobFunction).map(p => p.id);
  const under = db.enrollments.filter(e => e.curriculumId === curriculum.id).map(e => e.learnerId);
  return { base, ids: [...new Set([...base, ...under])] };
}

function rosterOf(curriculum, db) {
  const { base, ids } = rosterCandidates(curriculum, db);
  const index = new Map(learnersFor(curriculum, db.enrollments).map(l => [l.id, l]));
  return ids
    .map(id => db.person(id))
    .filter(person => isActive(person))
    .map(person => {
      const record = index.get(person.id) || null;
      return {
        person,
        record,
        holdsRole: base.includes(person.id),
        /* Begun anything: a lesson credited from any surface counts, because it
         * is progress the moment they are enrolled. */
        begun: !!record && record.enrollments.some(e => isDone(e) || !!e.startedAt
          || creditOf(e, db.courseIndex.get(e.courseId), db.reads).credited.size > 0),
      };
    });
}

/** Who the roster left out, and why: `{ person, status, enrollments }`, one per person. */
function skippedFrom(curriculum, db) {
  const { ids } = rosterCandidates(curriculum, db);
  const courseIds = curriculum.courseIds || [];
  return ids
    .map(id => db.person(id))
    .filter(person => person.known && !isActive(person))
    .map(person => ({
      person,
      status: statusLabel(person).toLowerCase(),
      enrollments: db.enrollments.filter(e => e.learnerId === person.id && courseIds.includes(e.courseId)).length,
    }));
}

/** Not started means nothing begun — whether or not anybody has enrolled them. */
function teamState(row) {
  if (row.record?.complete) return 'complete';
  return row.begun ? 'in_progress' : 'not_started';
}

function shortTitle(title) {
  const head = String(title || '').split(':')[0];
  return head.length > 26 ? `${head.slice(0, 25)}…` : head;
}

function formatMeta(atom) {
  if (!atom) return { hue: 'gray', label: 'Missing atom', icon: CircleAlert };
  return atom.format === 'guide'
    ? { hue: ENTITIES.guide.hue, label: 'Guide', icon: Layers }
    : { hue: ENTITIES.article.hue, label: 'Article', icon: BookOpen };
}

/** Which courses a person can be put on. A customer is offered the academy's. */
function coursesOpenTo(person, courses) {
  return person.kind === 'contact' ? courses.filter(c => c.audience !== 'internal') : courses;
}

/**
 * Who can be put on a course. The mirror of `coursesOpenTo`. Only people who are
 * active (W17.2): a new enrollment is never offered to someone suspended or
 * deprovisioned. Nothing is stored yet, so nobody is kept.
 */
function peopleOpenTo(audience, db) {
  const staff = offerable(db.directory).map(p => db.person(p.id));
  if (audience === 'internal') return staff;
  return [...offerable(db.contacts).map(p => db.person(p.id)), ...staff];
}

/**
 * The owner picker: active staff, plus whoever owns it now (so opening Edit never
 * changes the owner). A native option cannot hold the status mark, so a stored
 * owner who is not active reads "Name (deprovisioned)".
 */
function ownerOptions(directory, ownerId) {
  return offerable(directory, [ownerId]).map(p => ({
    value: p.id,
    label: isActive(p) ? p.name : `${p.name} (${statusLabel(p).toLowerCase()})`,
  }));
}

/* ==================================================================== *
 * Store mutations — every outline edit is a whole-course rewrite so the
 * outline can never drift out of sync with what is on screen.
 * ==================================================================== */

function patchCourse(course, patch) {
  patchIn('courses', course.id, { ...patch, updatedAt: nowISO() });
}

/**
 * A placement's prerequisites only mean something while they come BEFORE the
 * lesson they gate: a gate on a lesson the course no longer carries, or on one
 * that now sits after it, can never be satisfied from inside the course — and
 * in a sequenced course it locks everything behind it. test/smoke.js holds the
 * seed to this; every outline edit holds the live record to it.
 */
function tidyPrereqs(modules, prereqs) {
  const order = modules.flatMap(m => m.lessonIds || []);
  const out = {};
  for (const [id, list] of Object.entries(prereqs || {})) {
    const at = order.indexOf(id);
    if (at < 0) continue;
    const kept = (list || []).filter(p => {
      const before = order.indexOf(p);
      return before >= 0 && before < at;
    });
    if (kept.length) out[id] = kept;
  }
  return out;
}

function writeModules(course, modules) {
  patchCourse(course, { modules, lessonPrereqs: tidyPrereqs(modules, course.lessonPrereqs) });
}

function mapModules(course, moduleId, fn) {
  writeModules(course, (course.modules || []).map(m => (m.id === moduleId ? fn(m) : m)));
}

function addLessonsTo(course, moduleId, ids) {
  mapModules(course, moduleId, m => ({
    ...m,
    lessonIds: [...(m.lessonIds || []), ...ids.filter(id => !(m.lessonIds || []).includes(id))],
  }));
}

function dropLesson(course, moduleId, lessonId) {
  mapModules(course, moduleId, m => ({ ...m, lessonIds: (m.lessonIds || []).filter(id => id !== lessonId) }));
}

/** Up/down within a module; at an edge it hops into the neighbouring module. */
function nudgeLesson(course, moduleId, lessonId, dir) {
  const modules = (course.modules || []).map(m => ({ ...m, lessonIds: [...(m.lessonIds || [])] }));
  const mi = modules.findIndex(m => m.id === moduleId);
  if (mi < 0) return;
  const li = modules[mi].lessonIds.indexOf(lessonId);
  if (li < 0) return;
  const target = li + dir;
  if (target >= 0 && target < modules[mi].lessonIds.length) {
    modules[mi].lessonIds.splice(li, 1);
    modules[mi].lessonIds.splice(target, 0, lessonId);
  } else {
    const ni = mi + dir;
    if (ni < 0 || ni >= modules.length) return;
    if (modules[ni].lessonIds.includes(lessonId)) return;
    modules[mi].lessonIds.splice(li, 1);
    if (dir < 0) modules[ni].lessonIds.push(lessonId);
    else modules[ni].lessonIds.unshift(lessonId);
  }
  writeModules(course, modules);
}

function relocateLesson(course, fromModuleId, lessonId, toModuleId, toIndex) {
  const modules = (course.modules || []).map(m => ({ ...m, lessonIds: [...(m.lessonIds || [])] }));
  const from = modules.find(m => m.id === fromModuleId);
  const to = modules.find(m => m.id === toModuleId);
  if (!from || !to) return;
  const li = from.lessonIds.indexOf(lessonId);
  if (li < 0) return;
  // Guard BEFORE mutating: dropping onto a module that already holds this atom
  // must be a no-op, not a removal.
  if (fromModuleId !== toModuleId && to.lessonIds.includes(lessonId)) return;
  from.lessonIds.splice(li, 1);
  const at = toIndex == null || toIndex > to.lessonIds.length ? to.lessonIds.length : toIndex;
  to.lessonIds.splice(at, 0, lessonId);
  writeModules(course, modules);
}

function nudgeModule(course, moduleId, dir) {
  const modules = [...(course.modules || [])];
  const i = modules.findIndex(m => m.id === moduleId);
  const target = i + dir;
  if (i < 0 || target < 0 || target >= modules.length) return;
  const [m] = modules.splice(i, 1);
  modules.splice(target, 0, m);
  writeModules(course, modules);
}

function appendModule(course) {
  writeModules(course, [...(course.modules || []), {
    id: uid('mod'), title: `Module ${(course.modules || []).length + 1}`, summary: '', lessonIds: [], quiz: null,
  }]);
}

function deleteModule(course, moduleId) {
  writeModules(course, (course.modules || []).filter(m => m.id !== moduleId));
}

function setModuleQuiz(course, moduleId, quiz) {
  mapModules(course, moduleId, m => ({ ...m, quiz }));
}

function setPrereqs(course, lessonId, ids) {
  const next = { ...(course.lessonPrereqs || {}) };
  if (ids.length) next[lessonId] = ids;
  else delete next[lessonId];
  patchCourse(course, { lessonPrereqs: next });
}

/**
 * Completion closes on THE LESSONS AND THE ASSESSMENT, and the score is the one
 * the learner actually got.
 *
 * It once closed on the lessons alone and minted a score of 100 nobody had
 * earned, so a course issued its certificate with both module quizzes
 * untouched. A certificate that can be issued without the assessment is worse
 * than no certificate. Every quiz score is kept on the enrollment as it is
 * earned, and the course score is their mean — never a default.
 */
function completeStep(enrollment, course, step, score, credited) {
  const lessons = lessonIdsOf(course);
  const quizzes = quizIdsOf(course);
  const doneLessons = step.kind === 'lesson'
    ? Array.from(new Set([...(enrollment.completedLessonIds || []), step.lessonId]))
    : (enrollment.completedLessonIds || []);
  const doneQuizzes = step.kind === 'quiz'
    ? Array.from(new Set([...(enrollment.passedQuizIds || []), step.quizId]))
    : (enrollment.passedQuizIds || []);
  /* A lesson read in the help center is read. The course does not get to ask
   * for it a second time, so it counts toward what is left here too. */
  const remaining = lessons.filter(id => !doneLessons.includes(id) && !credited.has(id));
  const quizScores = { ...(enrollment.quizScores || {}) };
  if (step.kind === 'quiz' && score != null) quizScores[step.quizId] = score;
  const measured = quizzes.map(id => quizScores[id]).filter(n => typeof n === 'number');
  const earned = measured.length
    ? Math.round(measured.reduce((n, x) => n + x, 0) / measured.length)
    : null;
  const finished = remaining.length === 0 && quizzes.every(id => doneQuizzes.includes(id));
  const certifies = finished && !!course.certificate
    && (earned == null || earned >= (course.passingScore ?? 0));
  patchIn('enrollments', enrollment.id, {
    completedLessonIds: doneLessons,
    passedQuizIds: doneQuizzes,
    quizScores,
    currentLessonId: remaining[0] || null,
    status: finished ? 'passed' : 'in_lesson',
    startedAt: enrollment.startedAt || todayISO(),
    completedAt: finished ? todayISO() : null,
    /* Never invented. A course finished with nothing measured against it keeps
     * whatever score it already had rather than claiming a mark. */
    score: finished ? (earned ?? enrollment.score ?? null) : enrollment.score,
    certified: finished ? certifies : enrollment.certified,
    certificateId: certifies ? (enrollment.certificateId || uid('cert')) : enrollment.certificateId,
  });
}

/**
 * Reading a lesson is an event, and it is recorded once — AGAINST THE ATOM.
 * The record carries the atom's id and the surface it was read on, never a copy
 * of the atom, which is what lets one read count toward this course here and
 * toward deflection in the help center without a second article existing
 * anywhere.
 */
function recordRead(enrollment, course, lessonId) {
  const already = (getState().lessonRecords || []).some(r =>
    r.source === 'course' && r.personId === enrollment.learnerId
    && r.courseId === course.id && r.knowledgeId === lessonId);
  if (already) return;
  addTo('lessonRecords', {
    id: uid('lrec'),
    knowledgeId: lessonId,
    personId: enrollment.learnerId,
    source: 'course',
    courseId: course.id,
    at: nowISO(),
  });
}

/**
 * Put a person on one course or several. Assigned work has an author, a due
 * date and a company: every seeded enrollment names all three, and the one
 * writer that used to exist left the first blank on exactly the rows a person
 * could still ask "who put this on me" about.
 */
function enrol(person, courses, { curriculumId = null, days = 30 } = {}) {
  const st = getState();
  const have = new Set((st.enrollments || []).filter(e => e.learnerId === person.id).map(e => e.courseId));
  const dueAt = new Date(NOW.getTime() + days * 86400000).toISOString().slice(0, 10);
  for (const course of courses) {
    if (have.has(course.id)) continue;
    addTo('enrollments', {
      id: uid('enr'),
      learnerId: person.id,
      learnerKind: person.kind === 'contact' ? 'contact' : 'employee',
      /* An enrollment lands in its learner's company, the way the seed stamps it. */
      orgId: person.companyId || st.settings?.selfOrgId || null,
      courseId: course.id,
      curriculumId,
      assignedById: st.currentUser?.id || null,
      status: 'enrolled',
      assignedAt: todayISO(),
      startedAt: null,
      dueAt,
      completedAt: null,
      completedLessonIds: [],
      passedQuizIds: [],
      quizScores: {},
      currentLessonId: null,
      score: null,
      attempts: 0,
      certified: false,
      certificateId: null,
    });
  }
}

/** Taking someone off a course removes the enrollment and nothing else: what
 *  they read stays on record, because reading happened whether or not a course
 *  was asking for it. */
function unenrol(enrollment) {
  removeFrom('enrollments', enrollment.id);
}

function patchCurriculum(curriculum, patch) {
  patchIn('curricula', curriculum.id, { ...patch, updatedAt: nowISO() });
}

function moveCourseInCurriculum(curriculum, courseId, dir) {
  const ids = [...(curriculum.courseIds || [])];
  const i = ids.indexOf(courseId);
  const target = i + dir;
  if (i < 0 || target < 0 || target >= ids.length) return;
  ids.splice(i, 1);
  ids.splice(target, 0, courseId);
  patchCurriculum(curriculum, { courseIds: ids });
}

function removeCourseFromCurriculum(curriculum, courseId) {
  patchCurriculum(curriculum, {
    courseIds: (curriculum.courseIds || []).filter(id => id !== courseId),
    competencies: (curriculum.competencies || []).map(cmp => ({
      ...cmp, courseIds: (cmp.courseIds || []).filter(id => id !== courseId),
    })),
  });
}

/* A record deleted from its own card: the card must close, not report itself
 * missing for the frame between the write and the address catching up. */
const DELETED = new Set();

function deleteCourse(course) {
  const st = getState();
  DELETED.add(course.id);
  for (const e of (st.enrollments || []).filter(x => x.courseId === course.id)) removeFrom('enrollments', e.id);
  for (const cur of (st.curricula || []).filter(x => (x.courseIds || []).includes(course.id))) {
    removeCourseFromCurriculum(cur, course.id);
  }
  removeFrom('courses', course.id);
}

/** Deleting a curriculum deletes the grouping, not the work: its courses stay,
 *  and so do the enrollments made under it — they just stop naming it. */
function deleteCurriculum(curriculum) {
  const st = getState();
  DELETED.add(curriculum.id);
  for (const e of (st.enrollments || []).filter(x => x.curriculumId === curriculum.id)) {
    patchIn('enrollments', e.id, { curriculumId: null });
  }
  removeFrom('curricula', curriculum.id);
}

/* ==================================================================== *
 * One read of the store for every panel and card in this file.
 * ==================================================================== */

function useLearning() {
  const s = useStore(pickLearning);
  const kb = useMemo(() => indexById(s.knowledge), [s.knowledge]);
  const courseIndex = useMemo(() => indexById(s.courses), [s.courses]);
  const items = useMemo(() => flatItems(s.catalog), [s.catalog]);
  /* The card registry finds a learner across the directory, the agents and the
   * contacts, so this must too — or a back link would name somebody whose card
   * then says there is no such person. The directory row wins where both exist. */
  const dirIndex = useMemo(() => indexById([...(s.agents || []), ...(s.directory || [])]), [s.agents, s.directory]);
  const contactIndex = useMemo(() => indexById(s.contacts), [s.contacts]);
  const orgIndex = useMemo(() => indexById(s.organizations), [s.organizations]);
  const reads = useMemo(() => readsBy(s.lessonRecords), [s.lessonRecords]);
  return useMemo(() => ({
    ...s, kb, courseIndex, items, reads,
    meId: s.currentUser?.id || null,
    person: (id) => personRecord(id, dirIndex, contactIndex, orgIndex),
  }), [s, kb, courseIndex, items, reads, dirIndex, contactIndex, orgIndex]);
}

/* ==================================================================== *
 * What was open in a card, kept while a chain of cards is open.
 *
 * A card opened from a card REPLACES it, and the frame's back link mounts the
 * first one again from nothing. Without this a learner who opens lesson six and
 * steps back lands at the top of the course with the quiz they had open shut,
 * and an author loses edit mode every time they look at an atom. Stepping back
 * has to return you to where you were (the audit's third high finding), so the
 * card says what it had open — and how far down it was scrolled — at the moment
 * it hands over, and reads that back when it returns. Closing the card ends the
 * chain and forgets it.
 * ==================================================================== */

const CARD_UI = new Map();

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    if (!/[?&]card=/.test(window.location.hash)) CARD_UI.clear();
  });
}

function useCardUi(key, initial) {
  const [ui, setUi] = useState(() => ({ ...initial, ...(CARD_UI.get(key)?.ui || {}) }));
  const top = useRef(null);
  useLayoutEffect(() => {
    const saved = CARD_UI.get(key);
    const box = top.current?.parentElement;
    if (saved?.scrollTop && box) box.scrollTop = saved.scrollTop;
  }, [key]);
  return {
    ui,
    set: (patch) => setUi(prev => ({ ...prev, ...patch })),
    /** The first child of the card body: its parent is what scrolls. */
    top,
    remember: () => CARD_UI.set(key, { ui, scrollTop: top.current?.parentElement?.scrollTop || 0 }),
  };
}

/* ==================================================================== *
 * Local compositions — not new design primitives, just token arrangements
 * the DS has no opinion about.
 * ==================================================================== */

function Meter({ value, accent = 'indigo', showValue = true, className }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const pct = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <span className={cx('flex items-center gap-2 min-w-0', className)}>
      <span className={cx('flex-1 h-1.5 rounded-full overflow-hidden min-w-8', t.bgSubtle)}>
        <span className={cx('block h-full rounded-full transition-[width]', c.solid)} style={{ width: `${pct}%` }} />
      </span>
      {showValue && <span className={cx('text-[11px] tabular-nums w-8 text-right flex-shrink-0', t.textMuted)}>{pct}%</span>}
    </span>
  );
}

function Fact({ label, value, hint }) {
  const { t } = useTheme();
  return (
    <div className="min-w-0">
      <p className={cx('text-[10px] font-semibold uppercase tracking-wider', t.textMuted)}>{label}</p>
      <p className={cx('text-sm font-medium truncate', t.text)}>{value}</p>
      {hint && <p className={cx('text-[11px] truncate', t.textMuted)}>{hint}</p>}
    </div>
  );
}

/** `joinDots` for a line that carries a link: the parts are nodes, not strings. */
function dotted(parts) {
  return parts.filter(Boolean).map((part, i) => (
    <React.Fragment key={i}>{i > 0 && ' · '}{part}</React.Fragment>
  ));
}

/**
 * A person named on a card who is NOT its subject — the owner, whoever enrolled
 * somebody — is a link to their own record (Phil, 2026-11-28). The shared
 * `PersonLink` does the finding and the opening; this only lets the card say
 * what it had open first, so stepping back from the person returns to the same
 * place. The learner a row is ABOUT is not one of these: that row opens the
 * learner card, which is the learning view of the same person.
 */
function Person({ id, onLeave, className, children }) {
  return (
    /* Inside a row that opens on Enter, a key pressed on the link is the link's. */
    <span onClickCapture={onLeave} onKeyDown={(e) => e.stopPropagation()}>
      <PersonLink id={id} className={className}>{children}</PersonLink>
      <PersonStatusMark id={id} className="ml-1" />
    </span>
  );
}

/** A chip that names a record is a link to it. */
function LinkChip({ accent = 'indigo', icon: Icon, title, onClick, children }) {
  const { a } = useTheme();
  const c = a(accent);
  return (
    <button onClick={onClick} title={title}
      className={cx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium max-w-full transition-colors',
        c.soft, c.softHover, c.fgOnSoft)}>
      {Icon && <Icon size={ICON.xs} className="flex-shrink-0" />}
      <span className="truncate">{children}</span>
    </button>
  );
}

/** One block of a card: what it is, how much of it there is, and its own action. */
function Block({ label, note, action, children, className }) {
  const { t } = useTheme();
  return (
    <section className={cx('px-5 py-4 border-b space-y-3', t.border, className)}>
      <div className="flex items-center gap-2 min-w-0">
        <GroupLabel className="flex-shrink-0">{label}</GroupLabel>
        {note && <span className={cx('text-xs truncate', t.textMuted)}>{note}</span>}
        <Divider className="flex-1 min-w-4" />
        {action}
      </div>
      {children}
    </section>
  );
}

/** A destructive step confirmed where it was asked for, not in a second dialog. */
function InlineConfirm({ children, confirmLabel, onConfirm, onCancel }) {
  const { t, a } = useTheme();
  const c = a('red');
  return (
    <div className={cx('flex items-center gap-2 flex-wrap rounded-lg border px-3 py-2', c.soft, c.border)}>
      <span className={cx('flex-1 min-w-0 text-xs', t.textSecondary)}>{children}</span>
      <Button variant="outline" size="xs" onClick={onCancel}>Keep</Button>
      <Button variant="solid" accent="red" size="xs" onClick={onConfirm}>{confirmLabel}</Button>
    </div>
  );
}

/**
 * The in-card picker — a menu under its own button, never a second dialog.
 * `options` are `{ id, label, hint, icon }`; the caller keeps the records.
 */
function PickMenu({
  label, heading, options, onPick, empty, icon = UserPlus,
  side = 'bottom', variant = 'soft', size = 'sm', width = 'w-72', tall = false,
}) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  /* A menu under a control near the foot of a card opens below the fold of the
   * card's own scroll. Bring it into view, or the control appears to do nothing. */
  useEffect(() => {
    if (open) wrap.current?.querySelector('[role=menu]')?.scrollIntoView({ block: 'nearest' });
  }, [open]);
  return (
    <div ref={wrap} className="relative flex-shrink-0">
      <Button variant={variant} accent="indigo" module="library" size={size} icon={icon} onClick={() => setOpen(v => !v)}>
        {label}
      </Button>
      <Menu open={open} onClose={() => setOpen(false)} align="right" side={side} width={width}
        className={tall ? 'max-h-[28rem] overflow-auto' : 'max-h-72 overflow-auto'}>
        <MenuLabel>{heading}</MenuLabel>
        {options.map(o => (
          <MenuItem key={o.id} icon={o.icon} accent="indigo" label={o.label} hint={o.hint}
            onClick={() => { onPick(o.id); setOpen(false); }} />
        ))}
        {!options.length && <p className={cx('px-3 py-3 text-xs', t.textMuted)}>{empty}</p>}
      </Menu>
    </div>
  );
}

function personOption(p) {
  return { id: p.id, label: p.name, hint: joinDots([p.title, p.org]), icon: p.kind === 'contact' ? Building2 : User };
}

function courseOption(c, kb) {
  return {
    id: c.id, label: c.title, icon: BookMarked,
    hint: joinDots([plural(lessonCount(c), 'lesson', 'lessons'), fmtMinutes(minutesOf(c, kb)), AUDIENCE_LABEL[c.audience]]),
  };
}

/** A person, wherever one is listed: who they are, and that a customer is one. */
function PersonLine({ person, size = 'md' }) {
  const { t } = useTheme();
  return (
    <span className="flex items-center gap-2 min-w-0">
      <Avatar name={person.name} size={size} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 min-w-0">
          <span className={cx('block text-sm font-medium truncate', t.text)}>{person.name}</span>
          <PersonStatusMark person={person} />
        </span>
        <span className={cx('block text-[11px] truncate', t.textMuted)}>
          {joinDots([person.title, person.org]) || 'No title on record'}
        </span>
      </span>
      {person.kind === 'contact' && <Chip accent={ENTITIES.contact.hue} icon={Building2}>Customer</Chip>}
    </span>
  );
}

/** Every panel of the Library wears the same band; only the menu's choice and
 *  the list beneath it change. */
function LibraryHeader({ menu, subtitle, primary, filterBar }) {
  return (
    <ModuleHeader module="library" icon={LibraryIcon} accent="blue" title="Library"
      subtitle={subtitle} nav={menu} primary={primary} filterBar={filterBar} />
  );
}

/* ==================================================================== *
 * THE THREE LISTS
 *
 * `Library.jsx` mounts one of these per menu choice and hands it the Library
 * menu, which rides centred in the band as the only control that changes which
 * list is showing. Each panel draws the whole page: the band, its own filter
 * row, its list. Every row opens its record as a card over this page —
 * `openCard`, never a change of address.
 * ==================================================================== */

/* -------------------------------- COURSES -------------------------------- */

export function CoursesPanel({ menu }) {
  const db = useLearning();
  const { courses, jobFunctions } = db;
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const needle = query.trim().toLowerCase();
  const shown = courses.filter(c => {
    if (!passes(filters.audience, c.audience)) return false;
    if (!passes(filters.jobFunction, c.jobFunction)) return false;
    if (!passes(filters.status, c.status)) return false;
    if (!needle) return true;
    return `${c.title} ${c.summary}`.toLowerCase().includes(needle);
  });

  /* Counts run over EVERY course, not the filtered view — options that
   * reported the survivors of the filters already set would read as choices
   * disappearing as you work. */
  const FILTER_DEFS = useMemo(() => {
    const byAudience = optionCounts(courses, c => c.audience);
    const byJf = optionCounts(courses, c => c.jobFunction);
    const byStatus = optionCounts(courses, c => c.status);
    const usedJf = [...new Set(courses.map(c => c.jobFunction).filter(Boolean))];
    return [
      {
        id: 'audience', label: 'Audience', icon: Users,
        options: AUDIENCE_OPTIONS.map(o => ({ ...o, count: byAudience.get(o.value) || 0 })),
      },
      {
        id: 'jobFunction', label: 'Job function', icon: Target,
        options: usedJf.map(id => ({
          value: id,
          label: jobFunctions.find(j => j.id === id)?.label || id,
          count: byJf.get(id) || 0,
        })),
      },
      {
        id: 'status', label: 'Status', icon: CircleCheck,
        options: PUBLICATION.map(o => ({ ...o, count: byStatus.get(o.value) || 0 })),
      },
    ];
  }, [courses, jobFunctions]);

  /* The two numbers that make this module's argument, computed from the courses
   * themselves: how many distinct knowledge atoms are in use, and how many of
   * them are doing work in more than one place. */
  const atoms = useMemo(() => {
    const seen = new Map();
    for (const c of courses) for (const id of new Set(lessonIdsOf(c))) seen.set(id, (seen.get(id) || 0) + 1);
    return { distinct: seen.size, reused: [...seen.values()].filter(n => n > 1).length };
  }, [courses]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <LibraryHeader
        menu={menu}
        /* The subtitle tells the truth about what is on screen: the resting
         * facts when nothing narrows the list, "2 of 9 shown" when it does. */
        subtitle={subsetLabel(shown.length, courses.length,
          `${plural(courses.length, 'course', 'courses')} · ${atoms.distinct} distinct atoms in use · ${atoms.reused} of them in more than one place`)}
        primary={
          <Button variant="grad" module="library" icon={Plus} onClick={() => setCreating(true)}>
            New course
          </Button>
        }
        filterBar={
          <FilterBar accent={ACCENT} filters={FILTER_DEFS} value={filters} onChange={setFilters} onClearAll={clearFilters}
            search={<ScopedSearch value={query} onChange={setQuery} scope={plural(courses.length, 'course', 'courses')} accent={ACCENT} />} />
        }
      />

      <PageBody width="max-w-6xl">
        <div className={DENSITY.rowGap}>
          {shown.map(course => <CourseRow key={course.id} db={db} course={course} />)}
          {!shown.length && (
            <EmptyState icon={BookMarked}
              title={courses.length ? 'No courses match' : 'No courses yet'}
              hint={courses.length ? 'Clearing a filter may bring courses back.' : 'A course is an ordered run of knowledge atoms. Start one with New course.'}
              action={courses.length
                ? <Button variant="soft" accent={ACCENT} onClick={clearFilters}>Clear filters</Button>
                : undefined} />
          )}
        </div>
      </PageBody>

      <NewCourseModal open={creating} onClose={() => setCreating(false)} jobFunctions={jobFunctions} />
    </div>
  );
}

function CourseRow({ db, course }) {
  const { t } = useTheme();
  const stats = authorOnce(course, db.kb, db.items, db.courses);
  const inCurricula = db.curricula.filter(c => (c.courseIds || []).includes(course.id));
  const enrolled = db.enrollments.filter(e => e.courseId === course.id);
  const mine = enrolled.find(e => e.learnerId === db.meId) || null;
  const jf = db.jobFunctions.find(j => j.id === course.jobFunction);

  return (
    <ListRow
      accent={ENTITIES.course.hue}
      icon={BookMarked}
      title={course.title}
      subtitle={joinDots([
        plural(stats.total, 'lesson', 'lessons'),
        fmtMinutes(minutesOf(course, db.kb)),
        jf?.label || 'No job function',
      ])}
      onClick={() => openCard('course', course.id)}
      meta={
        <>
          {mine && (
            <Chip accent="blue" icon={UserCheck} title="You are enrolled in this course">
              You · {isDone(mine) ? 'finished' : `${progressOf(mine, course, db.reads)}%`}
            </Chip>
          )}
          <Chip accent="blue" icon={Repeat2} title="Lessons that are also live help-center content">
            {stats.helpLive.length}/{stats.total} also help center
          </Chip>
          <Chip accent={AUDIENCE_HUE[course.audience]}>{AUDIENCE_LABEL[course.audience]}</Chip>
          {course.certificate && <Chip accent={ENTITIES.certificate.hue} icon={Award}>Certificate</Chip>}
          <span className={cx('text-xs tabular-nums', t.textMuted)}>{enrolled.length} enrolled</span>
          <StatusPill status={course.status} />
        </>
      }
    >
      {inCurricula.length > 0 && (
        <div className="mt-1 flex items-center gap-1.5">
          <span className={cx('text-[10px] uppercase tracking-wider font-semibold', t.textMuted)}>In</span>
          <ChipGroup accent="indigo" icon={GraduationCap} max={2} items={inCurricula} render={(x) => x.name} />
        </div>
      )}
    </ListRow>
  );
}

function NewCourseModal({ open, onClose, jobFunctions }) {
  const { t } = useTheme();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [audience, setAudience] = useState('internal');
  const [jf, setJf] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(''); setSummary(''); setAudience('internal');
    setJf(jobFunctions[0]?.id || '');
  }, [open, jobFunctions]);

  const create = () => {
    const id = uid('crs');
    addTo('courses', {
      id, title: title.trim() || 'Untitled course', summary: summary.trim(),
      audience, jobFunction: jf, status: 'draft', ownerId: getState().currentUser?.id || null, version: '0.1',
      updatedAt: nowISO(), sequencing: 'linear', passingScore: 80,
      certificate: false, lessonPrereqs: {},
      modules: [{ id: uid('mod'), title: 'Module 1', summary: '', lessonIds: [], quiz: null }],
    });
    onClose();
    /* The new record opens the way every record does: as its card, over the
     * list it now sits in — already in edit mode, because a course with no
     * lessons has nothing to read yet. */
    CARD_UI.set(`course:${id}`, { ui: { editing: true }, scrollTop: 0 });
    openCard('course', id);
  };

  return (
    <Modal
      open={open} onClose={onClose} accent={ENTITIES.course.hue} size="modalMd" icon={BookMarked}
      title="New course"
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>Starts as a draft with one empty module.</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module="library" icon={Plus} disabled={!title.trim()} onClick={create}>Create course</Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Title" required>
          <Input accent="indigo" value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Handling escalations for enterprise accounts" />
        </Field>
        <Field label="Summary">
          <Textarea accent="indigo" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </Field>
        <Field label="Audience">
          <TileGroup value={audience} onChange={setAudience} columns={2}
            options={[
              { value: 'internal', label: 'Internal staff', icon: User, accent: 'violet' },
              { value: 'external', label: 'External customers', icon: Building2, accent: 'green' },
            ]} />
        </Field>
        <Field label="Job function">
          <Select accent="indigo" value={jf} onChange={(e) => setJf(e.target.value)}
            options={jobFunctions.map(j => ({ value: j.id, label: j.label }))} />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------- CURRICULA ------------------------------- */

export function CurriculaPanel({ menu }) {
  const db = useLearning();
  const { curricula, jobFunctions } = db;
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const needle = query.trim().toLowerCase();
  const shown = curricula.filter(cur => {
    if (!passes(filters.audience, cur.audience)) return false;
    if (!passes(filters.jobFunction, cur.jobFunction)) return false;
    if (!needle) return true;
    return `${cur.name} ${cur.summary || ''}`.toLowerCase().includes(needle);
  });

  const FILTER_DEFS = useMemo(() => {
    const byAudience = optionCounts(curricula, c => c.audience);
    const byJf = optionCounts(curricula, c => c.jobFunction);
    const usedJf = [...new Set(curricula.map(c => c.jobFunction).filter(Boolean))];
    return [
      {
        id: 'audience', label: 'Audience', icon: Users,
        options: AUDIENCE_OPTIONS.map(o => ({ ...o, count: byAudience.get(o.value) || 0 })),
      },
      {
        id: 'jobFunction', label: 'Job function', icon: Target,
        options: usedJf.map(id => ({
          value: id,
          label: jobFunctions.find(j => j.id === id)?.label || id,
          count: byJf.get(id) || 0,
        })),
      },
    ];
  }, [curricula, jobFunctions]);

  const courseCount = new Set(curricula.flatMap(c => c.courseIds || [])).size;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <LibraryHeader
        menu={menu}
        subtitle={subsetLabel(shown.length, curricula.length,
          `${plural(curricula.length, 'curriculum', 'curricula')} covering ${plural(courseCount, 'course', 'courses')}`)}
        primary={
          <Button variant="grad" module="library" icon={Plus} onClick={() => setCreating(true)}>
            New curriculum
          </Button>
        }
        filterBar={
          <FilterBar accent={ACCENT} filters={FILTER_DEFS} value={filters} onChange={setFilters} onClearAll={clearFilters}
            search={<ScopedSearch value={query} onChange={setQuery} scope={plural(curricula.length, 'curriculum', 'curricula')} accent={ACCENT} />} />
        }
      />

      <PageBody width="max-w-6xl">
        {shown.length === 0 ? (
          <EmptyState icon={GraduationCap}
            title={curricula.length ? 'No curricula match' : 'No curricula yet'}
            hint={curricula.length ? 'Clearing a filter may bring curricula back.' : 'A curriculum is the courses one job function needs, in order.'}
            action={curricula.length
              ? <Button variant="soft" accent={ACCENT} onClick={clearFilters}>Clear filters</Button>
              : undefined} />
        ) : (
          <div className="grid gap-3">
            {shown.map(cur => <CurriculumTile key={cur.id} db={db} curriculum={cur} />)}
          </div>
        )}
      </PageBody>

      <NewCurriculumModal open={creating} onClose={() => setCreating(false)} jobFunctions={jobFunctions} />
    </div>
  );
}

/* The @container lives on the CARD, never on the grid that queries it — an
 * element cannot answer its own container query. */
function CurriculumTile({ db, curriculum }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.curriculum.hue);
  const totals = curriculumTotals(curriculum, db.courseIndex, db.kb);
  const jf = db.jobFunctions.find(j => j.id === curriculum.jobFunction);
  /* The same people the card's Team readiness lists, so the tile and the card
   * can never count two different teams. */
  const team = rosterOf(curriculum, db);
  const complete = team.filter(row => row.record?.complete).length;
  const names = team.filter(row => row.record).map(row => row.person.name);

  return (
    <Card className="overflow-hidden @container">
      <button
        onClick={() => openCard('curriculum', curriculum.id)}
        className={cx('w-full text-left flex items-start gap-3', DENSITY.cardPad, t.bgHover)}
      >
        <span className={cx('w-1 self-stretch min-h-12 rounded-full flex-shrink-0', c.rail)} />
        <IconTile icon={GraduationCap} accent={ENTITIES.curriculum.hue} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className={cx('font-semibold', t.text)}>{curriculum.name}</h3>
            <EntityTag kind="curriculum" />
            <Chip accent={AUDIENCE_HUE[curriculum.audience]}>{AUDIENCE_LABEL[curriculum.audience]}</Chip>
            {curriculum.certificate && <Chip accent={ENTITIES.certificate.hue} icon={Award}>{curriculum.certificateName}</Chip>}
            {curriculum.status !== 'published' && <StatusPill status={curriculum.status} />}
          </div>
          <p className={cx('text-sm mt-1', t.textSecondary)}>{curriculum.summary}</p>

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <GroupLabel>In order</GroupLabel>
            <ChipGroup accent="indigo" icon={BookMarked} max={3}
              items={totals.courses} render={(x) => shortTitle(x.title)}
              empty={<span className={cx('text-xs', t.textMuted)}>No courses yet</span>} />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 @xl:grid-cols-4">
            <Fact label="Teaches" value={jf?.label || '—'} hint={jf?.description} />
            <Fact label="Lessons" value={totals.lessons} hint={`across ${plural(totals.courses.length, 'course', 'courses')}`} />
            <Fact label="Est. time" value={fmtMinutes(totals.minutes)} hint={`target ${curriculum.targetDays} days`} />
            <Fact label="Competencies" value={(curriculum.competencies || []).length} hint="covered by courses" />
          </div>
        </div>
        <div className="hidden @2xl:flex flex-col items-end gap-2 w-40 flex-shrink-0">
          <AvatarStack names={names} max={4} size="md" />
          <Meter value={team.length ? (complete / team.length) * 100 : 0} accent="emerald" />
          <span className={cx('text-[11px]', t.textMuted)}>{complete} of {team.length} complete</span>
        </div>
        <ChevronRight size={ICON.md} className={cx('flex-shrink-0 mt-1', t.textMuted)} />
      </button>
    </Card>
  );
}

function NewCurriculumModal({ open, onClose, jobFunctions }) {
  const { t } = useTheme();
  const [name, setName] = useState('');
  const [summary, setSummary] = useState('');
  const [audience, setAudience] = useState('internal');
  const [jf, setJf] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(''); setSummary(''); setAudience('internal');
    setJf(jobFunctions[0]?.id || '');
  }, [open, jobFunctions]);

  const create = () => {
    const id = uid('cur');
    addTo('curricula', {
      id, name: name.trim() || 'Untitled curriculum', summary: summary.trim(),
      /* The academy teaches customers, whatever job they hold. */
      jobFunction: audience === 'external' ? 'customer' : jf,
      audience, status: 'draft', ownerId: getState().currentUser?.id || null,
      updatedAt: nowISO(), targetDays: 30, certificate: false, certificateName: '',
      courseIds: [], note: null, competencies: [],
    });
    onClose();
    CARD_UI.set(`curriculum:${id}`, { ui: { editing: true }, scrollTop: 0 });
    openCard('curriculum', id);
  };

  return (
    <Modal
      open={open} onClose={onClose} accent={ENTITIES.curriculum.hue} size="modalMd" icon={GraduationCap}
      title="New curriculum"
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>Starts as a draft. Its courses are added on its card.</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module="library" icon={Plus} disabled={!name.trim()} onClick={create}>Create curriculum</Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required>
          <Input accent="indigo" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Billing Specialist" />
        </Field>
        <Field label="Summary" hint="What somebody can be trusted with once they finish it.">
          <Textarea accent="indigo" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </Field>
        <Field label="Who it is for">
          <TileGroup value={audience} onChange={setAudience} columns={2}
            options={[
              { value: 'internal', label: 'Internal staff', icon: User, accent: 'violet', hint: 'one job function' },
              { value: 'external', label: 'External customers', icon: Building2, accent: 'green', hint: 'the academy' },
            ]} />
        </Field>
        {audience !== 'external' && (
          <Field label="Job function">
            <Select accent="indigo" value={jf} onChange={(e) => setJf(e.target.value)}
              options={jobFunctions.filter(j => j.id !== 'customer').map(j => ({ value: j.id, label: j.label }))} />
          </Field>
        )}
      </div>
    </Modal>
  );
}

/* -------------------------------- LEARNERS -------------------------------- */

export function LearnersPanel({ menu }) {
  const db = useLearning();
  const { t } = useTheme();
  const { curricula, courses, courseIndex, enrollments, reads, jobFunctions } = db;
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');

  const clearFilters = () => { setFilters({}); setQuery(''); };

  /* Everybody who CAN learn, not only those somebody has already enrolled: the
   * employees and the customer contacts. A person with no course is who you
   * enroll next, and a list that hides them cannot be used to do it. */
  const everyone = useMemo(() => {
    const byLearner = new Map();
    for (const e of enrollments) {
      if (!byLearner.has(e.learnerId)) byLearner.set(e.learnerId, []);
      byLearner.get(e.learnerId).push(e);
    }
    const ids = [...db.directory.map(p => p.id), ...db.contacts.map(p => p.id)];
    for (const id of byLearner.keys()) if (!ids.includes(id)) ids.push(id);
    return ids
      .map(id => {
        const list = byLearner.get(id) || [];
        const courseIds = [...new Set(list.map(e => e.courseId))];
        return {
          person: db.person(id),
          enrollments: list,
          courseIds,
          curriculumIds: curricula.filter(c => (c.courseIds || []).some(x => courseIds.includes(x))).map(c => c.id),
          states: progressStates(list, courseIndex, reads),
        };
      })
      .sort((x, y) => x.person.name.localeCompare(y.person.name));
  }, [db, enrollments, curricula, courseIndex, reads]);

  const needle = query.trim().toLowerCase();
  const rows = everyone.filter(r => {
    if (!passes(filters.jobFunction, r.person.jobFunction)) return false;
    if (!passes(filters.curriculum, r.curriculumIds)) return false;
    if (!passes(filters.course, r.courseIds)) return false;
    if (!passes(filters.progress, r.states)) return false;
    if (!needle) return true;
    return [r.person.name, r.person.title, r.person.org].filter(Boolean).join(' ').toLowerCase().includes(needle);
  });

  const FILTER_DEFS = useMemo(() => {
    const byJf = optionCounts(everyone, r => r.person.jobFunction);
    const byCurriculum = optionCounts(everyone, r => r.curriculumIds);
    const byCourse = optionCounts(everyone, r => r.courseIds);
    const byProgress = optionCounts(everyone, r => r.states);
    return [
      {
        id: 'progress', label: 'Progress', icon: CircleCheck,
        options: PROGRESS_OPTIONS.map(o => ({ ...o, count: byProgress.get(o.value) || 0 })),
      },
      {
        id: 'curriculum', label: 'Curriculum', icon: GraduationCap,
        options: curricula.map(c => ({ value: c.id, label: c.name, count: byCurriculum.get(c.id) || 0 })),
      },
      {
        id: 'course', label: 'Course', icon: BookMarked,
        options: courses.map(c => ({ value: c.id, label: shortTitle(c.title), count: byCourse.get(c.id) || 0 })),
      },
      {
        id: 'jobFunction', label: 'Job function', icon: Target,
        options: jobFunctions
          .filter(j => byJf.get(j.id))
          .map(j => ({ value: j.id, label: j.label, count: byJf.get(j.id) })),
      },
    ];
  }, [everyone, jobFunctions, courses, curricula]);

  const enrolledCount = everyone.filter(r => r.enrollments.length).length;
  const overdueCount = enrollments.filter(isOverdue).length;
  const certCount = enrollments.filter(e => e.certified).length;
  /* The number the module exists to be able to state: lessons that count
   * because somebody read the atom somewhere other than a course. */
  const offCourse = rows.reduce((n, r) => n + r.enrollments.reduce((m, e) => {
    const by = creditOf(e, courseIndex.get(e.courseId), reads).bySource;
    return m + by.deflection + by.agent_context;
  }, 0), 0);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <LibraryHeader
        menu={menu}
        subtitle={subsetLabel(rows.length, everyone.length,
          `${plural(everyone.length, 'person', 'people')} · ${enrolledCount} enrolled · ${overdueCount} overdue · ${plural(certCount, 'certificate', 'certificates')} issued`)}
        filterBar={
          <FilterBar accent={ACCENT} filters={FILTER_DEFS} value={filters} onChange={setFilters} onClearAll={clearFilters}
            search={<ScopedSearch value={query} onChange={setQuery} scope={plural(everyone.length, 'learner', 'learners')} accent={ACCENT} />} />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-2">
          <p className={cx('flex items-center gap-1.5 text-xs', t.textMuted)}>
            <Repeat2 size={ICON.sm} className="flex-shrink-0" />
            {offCourse} lessons on these people's courses are credited from a read outside a course — in the help center, or beside a ticket.
          </p>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[52rem]">
                <thead>
                  <tr className={cx('border-b', t.border)}>
                    {['Learner', 'Enrolled in', 'Progress', 'Overdue', 'Last completion', ''].map(h => (
                      <th key={h} className={cx('px-3 py-2 text-[11px] font-semibold uppercase tracking-wider', t.textMuted)}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => <LearnerRow key={r.person.id} db={db} row={r} />)}
                </tbody>
              </table>
            </div>
            {!rows.length && (
              <EmptyState icon={Users} title="Nobody matches"
                hint="Clearing a filter may bring people back."
                action={<Button variant="soft" accent={ACCENT} onClick={clearFilters}>Clear filters</Button>} />
            )}
          </Card>
        </div>
      </PageBody>
    </div>
  );
}

function LearnerRow({ db, row }) {
  const { t } = useTheme();
  const { person, enrollments } = row;
  const courses = enrollments.map(e => db.courseIndex.get(e.courseId)).filter(Boolean);
  const pcts = enrollments.map(e => progressOf(e, db.courseIndex.get(e.courseId), db.reads));
  const avg = pcts.length ? Math.round(pcts.reduce((n, x) => n + x, 0) / pcts.length) : 0;
  const overdue = enrollments.filter(isOverdue);
  const lastDone = enrollments.filter(e => e.completedAt).map(e => e.completedAt).sort().pop();
  const atomsRead = db.reads.get(person.id)?.size || 0;
  const open = () => openCard('learner', person.id);

  return (
    <tr
      className={cx('border-b last:border-0 cursor-pointer', t.borderLight, t.bgHover)}
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
    >
      <td className="px-3 py-2"><PersonLine person={person} /></td>
      <td className="px-3 py-2">
        <ChipGroup accent="indigo" icon={BookMarked} max={2} items={courses} render={(c) => shortTitle(c.title)}
          empty={
            <span className={cx('text-xs', t.textMuted)}>
              Not enrolled{atomsRead ? ` · ${plural(atomsRead, 'atom', 'atoms')} read anyway` : ''}
            </span>
          } />
      </td>
      <td className="px-3 py-2 w-40">
        {enrollments.length
          ? <Meter value={avg} accent={avg === 100 ? 'emerald' : 'indigo'} />
          : <span className={cx('text-xs', t.textMuted)}>—</span>}
      </td>
      <td className="px-3 py-2">
        {overdue.length ? <StatusPill status="overdue" /> : <span className={cx('text-xs', t.textMuted)}>—</span>}
      </td>
      <td className={cx('px-3 py-2 text-xs whitespace-nowrap', t.textSecondary)}>{fmtDate(lastDone)}</td>
      <td className="px-3 py-2"><ChevronRight size={ICON.base} className={t.textMuted} /></td>
    </tr>
  );
}

/* ==================================================================== *
 * THE COURSE CARD
 *
 * List → pop-up card → scroll as needed, and the SAME card serves the author
 * and the learner — the ticket card's anatomy, block for block:
 *
 *   header               the course, and what merely identifies it
 *   1. WHERE IT STANDS   state, who it is for, the curricula it sits in (links)
 *   2. YOUR PROGRESS     only when the signed-in person is enrolled: how far,
 *                        credited from where, and Resume — which opens the
 *                        next lesson
 *   3. LESSONS           every lesson under its module heading. A lesson row
 *                        opens THE ATOM's card. A module is a heading and is
 *                        never a click; its quiz opens in place beneath it.
 *   4. CHECKS AND        how the course closes and what it issues
 *      CERTIFICATION
 *   5. ENROLLED          who is on it and how far along, each a link to the
 *                        learner; enroll one person, unenroll one person
 *   footer               when it last changed, and one action: Edit
 *
 * READ FIRST, EDIT IN PLACE. "Edit course" turns these same blocks into fields
 * where they stand — the outline grows its arrows, its lesson picker and its
 * question editor; block 4 becomes the settings. Nothing opens a second dialog
 * except deleting the course, which has to be typed.
 *
 * WHAT IS NOT HERE, and why: the lesson pane (format, minutes, a read-only copy
 * of the atom's check) and the lesson player. Both stood between the reader and
 * the lesson. The atom's card shows the lesson, and it is the atom's.
 * ==================================================================== */

export function CourseCard({ id, onClose }) {
  const db = useLearning();
  const course = db.courseIndex.get(id) || null;
  if (!course) return DELETED.has(id) ? null : <CardMissing kind="course" id={id} />;
  return <CourseRecord db={db} course={course} onClose={onClose} />;
}

function CourseRecord({ db, course, onClose }) {
  const { t } = useTheme();
  const memory = useCardUi(`course:${course.id}`, { editing: false, quizId: null, pickerFor: null, questionFor: null });
  const { editing } = memory.ui;
  const [confirm, setConfirm] = useState(false);
  const drag = useRef(null);

  const { kb } = db;
  const steps = stepsOf(course);
  const stats = authorOnce(course, kb, db.items, db.courses);
  const enrolled = db.enrollments.filter(e => e.courseId === course.id);
  const mine = enrolled.find(e => e.learnerId === db.meId) || null;
  const credit = mine ? creditOf(mine, course, db.reads) : null;
  const nextIndex = mine && !isDone(mine) ? nextOpenIndex(steps, mine, course, kb, credit.credited) : -1;
  const inCurricula = db.curricula.filter(c => (c.courseIds || []).includes(course.id));
  const owner = db.person(course.ownerId);
  const jf = db.jobFunctions.find(j => j.id === course.jobFunction);
  const linear = course.sequencing === 'linear';
  const learning = !!mine && !isDone(mine);

  /* Another record opens over this one, and the frame offers one step back —
   * so say what was open here before handing over. */
  const go = (kind, id) => { memory.remember(); openCard(kind, id); };

  /* A LESSON IS OPENED, NOT PLAYED. The row opens the atom's own card, by
   * reference. When the person opening it is enrolled, that IS the course
   * reading the atom to them: the read is recorded against the atom here, where
   * it is opened (the Academy does the same at the same moment), and the
   * enrollment moves with it. A locked step still opens — an atom is never
   * hidden — but the course does not count it out of turn. */
  const openLesson = (step) => {
    if (learning && kb.get(step.lessonId)) {
      const at = steps.findIndex(s => s.key === step.key);
      if (!lockReason(step, at, steps, mine, course, kb, credit.credited)) {
        recordRead(mine, course, step.lessonId);
        if (!(mine.completedLessonIds || []).includes(step.lessonId)) {
          completeStep(mine, course, step, null, credit.credited);
        }
      }
    }
    go('knowledge', step.lessonId);
  };

  const openQuiz = (quizId) => {
    memory.set({ quizId });
    requestAnimationFrame(() => document.getElementById(`quiz-${quizId}`)?.scrollIntoView({ block: 'center' }));
  };

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={ENTITIES.course.hue}
      size="modalXl"
      className="@container"
      icon={BookMarked}
      title={course.title}
      /* What merely identifies the course, in the header that stays on screen
         while the reader is deep in the outline. Nothing below says it again. */
      subtitle={joinDots([
        'Course',
        plural(stats.total, 'lesson', 'lessons'),
        fmtMinutes(minutesOf(course, kb)),
        jf ? `teaches ${jf.label}` : null,
        `v${course.version}`,
      ])}
      bodyClassName="p-0"
      footer={
        <>
          <div className="flex items-center gap-2 min-w-0">
            {editing && (
              <Button variant="soft" accent="red" size="sm" icon={Trash2} onClick={() => setConfirm(true)}>
                Delete course
              </Button>
            )}
            <span className={cx('text-xs truncate', t.textMuted)}>
              {dotted([
                `Updated ${fmtDate(course.updatedAt)}`,
                owner.known ? <>owned by <Person id={owner.id} onLeave={memory.remember} className="text-xs" /></> : null,
              ])}
            </span>
          </div>
          <div className="flex gap-2">
            {editing ? (
              <Button variant="grad" module="library" icon={Check}
                onClick={() => memory.set({ editing: false, pickerFor: null, questionFor: null })}>
                Done editing
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={onClose}>Close</Button>
                {/* ONE ACTION IN THE FOOTER. For somebody taking the course the
                    strongest control on the card is Resume, in their own block,
                    so this one steps back. */}
                <Button variant={learning ? 'soft' : 'grad'} accent="indigo" module="library" icon={Pencil}
                  onClick={() => memory.set({ editing: true })}>
                  Edit course
                </Button>
              </>
            )}
          </div>
        </>
      }
    >
      <span ref={memory.top} />

      {/* ---------- 1 · WHERE IT STANDS ---------- */}
      <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>
        <div className="flex items-center gap-2 flex-wrap">
          <StatusPill status={course.status} />
          <Chip accent={AUDIENCE_HUE[course.audience]}>{AUDIENCE_LABEL[course.audience]}</Chip>
          <Chip accent={linear ? 'indigo' : 'teal'} icon={linear ? ArrowRight : Layers}>
            {linear ? 'Taken in order' : 'Taken in any order'}
          </Chip>
          {course.certificate && (
            <Chip accent={ENTITIES.certificate.hue} icon={Award}>{course.certificateName || 'Certificate'}</Chip>
          )}
          <span className={cx('text-xs', t.textMuted)}>In</span>
          {inCurricula.map(cur => (
            <LinkChip key={cur.id} accent={ENTITIES.curriculum.hue} icon={GraduationCap}
              title={`Open the ${cur.name} curriculum`} onClick={() => go('curriculum', cur.id)}>
              {cur.name}
            </LinkChip>
          ))}
          {!inCurricula.length && <Chip accent="amber" icon={CircleAlert}>no curriculum yet</Chip>}
        </div>
        {course.summary && <p className={cx('text-xs leading-relaxed', t.textSecondary)}>{course.summary}</p>}
      </div>

      {/* ---------- 2 · YOUR PROGRESS ---------- */}
      {mine && (
        <ProgressBlock db={db} course={course} enrollment={mine} credit={credit} steps={steps}
          nextIndex={nextIndex} onOpenLesson={openLesson} onOpenQuiz={openQuiz} onLeave={memory.remember} />
      )}

      {/* ---------- 3 · LESSONS ---------- */}
      <OutlineBlock db={db} course={course} steps={steps} stats={stats} mine={mine} credit={credit}
        nextIndex={nextIndex} memory={memory} drag={drag}
        onOpenLesson={openLesson} onOpenAtom={(atomId) => go('knowledge', atomId)} />

      {/* ---------- 4 · CHECKS AND CERTIFICATION ---------- */}
      {editing
        ? <CourseSettings db={db} course={course} />
        : <ChecksBlock course={course} />}

      {/* ---------- 5 · ENROLLED ---------- */}
      <EnrolledBlock db={db} course={course} enrolled={enrolled} onLeave={memory.remember}
        onOpenLearner={(personId) => go('learner', personId)} />

      {/* ---------- 6 · COMMENTS (W17.9) — last in the scroll ---------- */}
      <Block label="Comments">
        <CommentThread kind="course" id={course.id} accent={ENTITIES.course.hue} />
      </Block>

      <ConfirmDelete
        open={confirm}
        name={course.title}
        kind="course"
        cascadeNote={`${plural(enrolled.length, 'enrollment is', 'enrollments are')} deleted with it. The knowledge atoms it referenced are untouched, and so is the record of who read them.`}
        onCancel={() => setConfirm(false)}
        onConfirm={() => { setConfirm(false); deleteCourse(course); onClose(); }}
      />
    </Modal>
  );
}

/* ---------- 2 · YOUR PROGRESS ---------- */

function ProgressBlock({ db, course, enrollment, credit, steps, nextIndex, onOpenLesson, onOpenQuiz, onLeave }) {
  const { t } = useTheme();
  const { kb } = db;
  const done = isDone(enrollment);
  const overdue = isOverdue(enrollment);
  const due = daysFromNow(enrollment.dueAt);
  const pct = credit.total ? Math.round((credit.credited.size / credit.total) * 100) : 0;
  const next = nextIndex >= 0 ? steps[nextIndex] : null;
  const module = next ? (course.modules || []).find(m => m.id === next.moduleId) : null;
  const atom = next?.kind === 'lesson' ? kb.get(next.lessonId) : null;
  const quiz = next?.kind === 'quiz' ? module?.quiz : null;
  const assigner = enrollment.assignedById ? db.person(enrollment.assignedById) : null;
  /* Started on THIS course. Credit can arrive before the first step is taken —
   * a lesson already read in the help center, or in another course — and a
   * button that says Resume on a course nobody has opened is a small lie. */
  const started = !!enrollment.startedAt || (enrollment.completedLessonIds || []).length > 0
    || (enrollment.passedQuizIds || []).length > 0;
  const left = lessonIdsOf(course)
    .filter(id => !credit.credited.has(id))
    .reduce((n, id) => n + (kb.get(id)?.minutes || 0), 0);

  const assignedBy = assigner?.known
    ? <>assigned by <Person id={assigner.id} onLeave={onLeave} className="text-xs" /></>
    : null;
  let headline = 'Nothing to take yet';
  let detail = ['This course has no lessons yet.'];
  if (done) {
    headline = 'You finished this course';
    detail = [
      `completed ${fmtDate(enrollment.completedAt)}`,
      enrollment.score != null ? `score ${enrollment.score}%` : null,
      plural(enrollment.attempts || 0, 'quiz attempt', 'quiz attempts'),
    ];
  } else if (quiz) {
    headline = quiz.title || 'Module quiz';
    detail = [
      'Next', module?.title, plural((quiz.questions || []).length, 'question', 'questions'),
      `pass mark ${quiz.passingScore ?? course.passingScore}%`,
      assignedBy,
    ];
  } else if (next) {
    headline = atom?.title || next.lessonId;
    detail = [
      'Next', module?.title, atom ? `${atom.minutes || 0} min` : null,
      left ? `${fmtMinutes(left)} of reading left` : null,
      assignedBy,
    ];
  }

  return (
    <Block
      label="Your progress"
      note={`${credit.credited.size} of ${credit.total} lessons · ${creditLine(credit)}`}
      action={
        <span className="flex items-center gap-1.5 flex-shrink-0">
          {overdue && <Chip accent="red" icon={CalendarClock}>{Math.abs(due)} days late</Chip>}
          {!overdue && !done && enrollment.dueAt && (
            <Chip accent="gray" icon={CalendarClock}>due {fmtDate(enrollment.dueAt)}</Chip>
          )}
          <StatusPill status={enrollmentStatus(enrollment)} />
        </span>
      }
    >
      <div className="flex items-center gap-3 flex-wrap">
        <IconTile
          icon={done ? CircleCheck : quiz ? ListChecks : Play}
          accent={done ? 'emerald' : quiz ? ENTITIES.quiz.hue : ENTITIES.lesson.hue}
          size="lg" />
        <div className="flex-1 min-w-0">
          <p className={cx('text-sm font-medium truncate', t.text)}>{headline}</p>
          <p className={cx('text-xs truncate', t.textMuted)}>{dotted(detail)}</p>
        </div>
        <div className="w-40 hidden @xl:block">
          <Meter value={pct} accent={done ? 'emerald' : overdue ? 'red' : 'blue'} />
        </div>
        {done && enrollment.certified && (
          <Chip accent={ENTITIES.certificate.hue} icon={Award}>{course.certificateName || 'Certified'}</Chip>
        )}
        {/* ONE CONTROL, ONE WORD. It takes the next step whatever that step is:
            a lesson opens as the atom's card, a module quiz opens in place below. */}
        {!done && next && (
          <Button variant="solid" accent={quiz ? ENTITIES.quiz.hue : 'blue'} icon={quiz ? ListChecks : Play}
            onClick={() => (quiz ? onOpenQuiz(quiz.id) : onOpenLesson(next))}>
            {started ? 'Resume' : 'Start'}
          </Button>
        )}
      </div>
    </Block>
  );
}

/* ---------- 3 · LESSONS ---------- */

function OutlineBlock({ db, course, steps, stats, mine, credit, nextIndex, memory, drag, onOpenLesson, onOpenAtom }) {
  const { t, a } = useTheme();
  const { editing } = memory.ui;
  const modules = course.modules || [];
  const quizzes = quizIdsOf(course).length;
  const firstNumbers = [];
  modules.reduce((n, m) => { firstNumbers.push(n); return n + (m.lessonIds || []).length; }, 0);

  return (
    <Block
      label="Lessons"
      note={joinDots([
        plural(stats.total, 'lesson', 'lessons'),
        fmtMinutes(minutesOf(course, db.kb)),
        quizzes ? plural(quizzes, 'quiz', 'quizzes') : null,
      ])}
      action={editing
        ? <Button variant="soft" accent="indigo" size="sm" icon={Plus} onClick={() => appendModule(course)}>Add module</Button>
        : null}
    >
      {/* The thesis, stated on the record it is true of. */}
      <p className={cx('flex items-start gap-1.5 text-xs', t.textSecondary)}>
        <Repeat2 size={ICON.base} className={cx('flex-shrink-0 mt-0.5', a(ENTITIES.lesson.hue).fg)} />
        <span>{authorOnceLine(stats)}</span>
      </p>

      {modules.map((m, mi) => (
        <ModuleSection key={m.id} db={db} course={course} module={m} index={mi} firstNumber={firstNumbers[mi]}
          steps={steps} mine={mine} credit={credit} nextIndex={nextIndex} memory={memory} drag={drag}
          onOpenLesson={onOpenLesson} onOpenAtom={onOpenAtom} />
      ))}

      {!modules.length && (
        <EmptyState icon={Layers} title="No lessons yet" className="py-6"
          hint={editing ? 'Add a module, then add lessons to it from knowledge.' : 'Choose Edit course to add the first module.'} />
      )}
      {editing && modules.length > 0 && (
        <p className={cx('text-[11px]', t.textMuted)}>Drag a lesson between modules, or use the arrows.</p>
      )}
    </Block>
  );
}

/**
 * A module is a HEADING. It is drawn open, always, and it is not a control:
 * the audit measured that a module never narrowed anything on the way to a
 * lesson, and clicking one used to open its settings instead of its lessons.
 * What a module owns — its name, its one-line promise, its quiz — is edited
 * where it stands when the card is in Edit.
 */
function ModuleSection({
  db, course, module, index, firstNumber, steps, mine, credit, nextIndex, memory, drag, onOpenLesson, onOpenAtom,
}) {
  const { t } = useTheme();
  const { editing, pickerFor } = memory.ui;
  const [confirm, setConfirm] = useState(false);
  const { kb } = db;
  const lessonIds = module.lessonIds || [];
  const mins = lessonIds.reduce((n, id) => n + (kb.get(id)?.minutes || 0), 0);
  const order = lessonIdsOf(course);

  /* Where the signed-in learner stands on one step of this module. */
  const standing = (key) => {
    if (!mine) return null;
    const at = steps.findIndex(s => s.key === key);
    const step = steps[at];
    if (!step) return null;
    if (stepDone(step, mine, credit.credited)) {
      return { state: 'done', sources: step.kind === 'lesson' ? credit.sources.get(step.lessonId) : null };
    }
    if (isDone(mine)) return { state: 'open' };
    const lock = lockReason(step, at, steps, mine, course, kb, credit.credited);
    if (lock) return { state: 'locked', lock };
    return { state: at === nextIndex ? 'next' : 'open' };
  };

  const dropAt = (toIndex) => {
    const d = drag.current;
    drag.current = null;
    if (d) relocateLesson(course, d.moduleId, d.lessonId, module.id, toIndex);
  };

  return (
    <div
      className="space-y-1.5"
      onDragOver={editing ? (e) => e.preventDefault() : undefined}
      onDrop={editing ? (e) => { e.preventDefault(); dropAt(null); } : undefined}
    >
      {editing ? (
        <div className="flex items-center gap-2">
          <span className={cx('text-xs font-semibold tabular-nums w-4 flex-shrink-0', t.textMuted)}>{index + 1}</span>
          <div className="flex-1 min-w-0 grid gap-2 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <Input accent="indigo" value={module.title} aria-label="Module title" placeholder="Module title"
              onChange={(e) => mapModules(course, module.id, m => ({ ...m, title: e.target.value }))} />
            <Input accent="indigo" value={module.summary || ''} aria-label="What this module gets the learner to"
              placeholder="One line on what this module gets the learner to"
              onChange={(e) => mapModules(course, module.id, m => ({ ...m, summary: e.target.value }))} />
          </div>
          <IconButton icon={ArrowUp} label="Move module up" onClick={() => nudgeModule(course, module.id, -1)} />
          <IconButton icon={ArrowDown} label="Move module down" onClick={() => nudgeModule(course, module.id, 1)} />
          <IconButton icon={Trash2} label="Delete module" accent="red" onClick={() => setConfirm(true)} />
        </div>
      ) : (
        <div className="pt-1">
          <div className="flex items-baseline gap-2 min-w-0">
            <h3 className={cx('text-sm font-semibold truncate', t.text)}>{index + 1} · {module.title}</h3>
            <span className={cx('text-[11px] flex-shrink-0', t.textMuted)}>
              {joinDots([plural(lessonIds.length, 'lesson', 'lessons'), fmtMinutes(mins)])}
            </span>
          </div>
          {module.summary && <p className={cx('text-xs', t.textMuted)}>{module.summary}</p>}
        </div>
      )}

      {confirm && (
        <InlineConfirm confirmLabel="Delete module"
          onCancel={() => setConfirm(false)}
          onConfirm={() => { setConfirm(false); deleteModule(course, module.id); }}>
          Delete “{module.title}”{module.quiz ? ' and its quiz' : ''}? The {plural(lessonIds.length, 'atom it references is', 'atoms it references are')} untouched.
        </InlineConfirm>
      )}

      <div className="space-y-1">
        {lessonIds.map((lessonId, li) => {
          const step = { key: `l:${module.id}:${lessonId}`, kind: 'lesson', lessonId, moduleId: module.id };
          return (
            <LessonLine key={lessonId} db={db} course={course} module={module} lessonId={lessonId}
              number={firstNumber + li + 1} learner={standing(step.key)} editing={editing}
              before={order.slice(0, order.indexOf(lessonId))}
              drag={drag} onDropHere={() => dropAt(li)} onOpen={() => onOpenLesson(step)} />
          );
        })}

        {!lessonIds.length && !editing && (
          <p className={cx('text-xs px-2 py-1', t.textMuted)}>No lessons in this module yet.</p>
        )}

        {module.quiz && (
          <QuizLine db={db} course={course} module={module} mine={mine} credit={credit}
            step={steps.find(s => s.kind === 'quiz' && s.quizId === module.quiz.id)}
            learner={standing(`q:${module.quiz.id}`)} memory={memory} />
        )}

        {editing && pickerFor === module.id && (
          <LessonPicker db={db} course={course} module={module}
            onClose={() => memory.set({ pickerFor: null })} onOpenAtom={onOpenAtom} />
        )}
        {editing && pickerFor !== module.id && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => memory.set({ pickerFor: module.id })}
              className={cx('flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed text-xs',
                t.borderLight, t.textMuted, t.bgHover)}
            >
              <Plus size={ICON.sm} /> Add lesson from knowledge
            </button>
            {!module.quiz && (
              <button
                onClick={() => {
                  const quizId = uid('quiz');
                  setModuleQuiz(course, module.id, {
                    id: quizId, title: `${module.title} check`, passingScore: course.passingScore, questions: [],
                  });
                  memory.set({ quizId, questionFor: `new:${quizId}` });
                }}
                className={cx('flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed text-xs',
                  t.borderLight, t.textMuted, t.bgHover)}
              >
                <ListChecks size={ICON.sm} /> Add a module quiz
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** The mark at the head of a step: its number, or where the learner stands on it. */
function StepMark({ learner, children }) {
  const { t, a } = useTheme();
  const base = 'w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-semibold tabular-nums';
  if (learner?.state === 'done') {
    /* Which surface earned the tick. A lesson credited only because the learner
     * read it in the help center wears the help center's glyph, so the outline
     * never claims the course did it. */
    const on = learner.sources;
    const off = on && !on.has('course') ? (on.has('deflection') ? 'deflection' : 'agent_context') : null;
    const Mark = off ? SOURCE_META[off].icon : Check;
    const c = a('emerald');
    return (
      <span title={on ? `Read ${[...on].map(x => SOURCE_META[x].label).join(', ')}` : 'Passed'}
        className={cx(base, c.softStrong, c.fg)}>
        <Mark size={11} />
      </span>
    );
  }
  if (learner?.state === 'locked') {
    return <span title={`Locked — ${learner.lock}`} className={cx(base, t.bgSubtle, t.textMuted)}><Lock size={10} /></span>;
  }
  if (learner?.state === 'next') {
    return <span title="Your next step" className={cx(base, a('blue').solid, 'text-white')}><Play size={9} /></span>;
  }
  return <span className={cx(base, t.bgSubtle, t.textMuted)}>{children}</span>;
}

/**
 * A lesson — which is to say, a knowledge atom, placed. The row IS the link to
 * the atom's card. It wears the knowledge hue inside an indigo card because a
 * lesson is the same record the help center publishes, and the colour says so.
 */
function LessonLine({ db, course, module, lessonId, number, learner, editing, before, drag, onDropHere, onOpen }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.lesson.hue);
  const atom = db.kb.get(lessonId);
  const meta = formatMeta(atom);
  const usage = usageOf(lessonId, db.courses, db.items, course.id);
  const reused = usage.courses.length + usage.items.length;
  const prereqs = (course.lessonPrereqs || {})[lessonId] || [];
  const checks = (atom?.check || []).length;

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={editing || undefined}
      onDragStart={editing ? () => { drag.current = { moduleId: module.id, lessonId }; } : undefined}
      onDragEnd={editing ? () => { drag.current = null; } : undefined}
      onDragOver={editing ? (e) => e.preventDefault() : undefined}
      onDrop={editing ? (e) => { e.preventDefault(); e.stopPropagation(); onDropHere(); } : undefined}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}
      className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border cursor-pointer transition-colors',
        t.bgCard, learner?.state === 'next' ? c.borderStrong : t.borderLight, t.bgHover)}
    >
      {editing && <GripVertical size={ICON.sm} className={cx('flex-shrink-0 cursor-grab', t.textMuted)} />}
      <StepMark learner={learner}>{number}</StepMark>
      <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0', c.rail)} />
      <meta.icon size={ICON.base} className={cx('flex-shrink-0', a(meta.hue).fg)} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{atom?.title || lessonId}</p>
        <p className={cx('text-[11px] truncate', t.textMuted)}>
          {joinDots([
            meta.label,
            atom ? `${atom.minutes || 0} min` : null,
            checks ? plural(checks, 'check question', 'check questions') : null,
            learner?.state === 'locked'
              ? `locked — ${learner.lock}`
              : prereqs.length ? `requires ${prereqs.map(id => db.kb.get(id)?.title || id).join(', ')}` : null,
          ])}
          {atom && atom.status !== 'published' && <span className={a('amber').fg}> · {atom.status}</span>}
        </p>
      </div>
      {reused > 0 && (
        <span title={`This atom is also used in ${plural(reused, 'other place', 'other places')}`}
          className={cx('flex-shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium',
            c.soft, c.fgOnSoft)}>
          <Repeat2 size={9} />{reused}
        </span>
      )}
      {learner?.state === 'next' && !editing && <Chip accent="blue" icon={Play}>Next</Chip>}
      {editing ? (
        /* These are controls ON the row, not the row: a press on one must not
           also open the lesson. */
        <span className="flex items-center gap-0.5 flex-shrink-0"
          onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <PrereqPicker course={course} lessonId={lessonId} before={before} kb={db.kb} />
          <IconButton icon={ArrowUp} label="Move lesson up" size={ICON.sm}
            onClick={() => nudgeLesson(course, module.id, lessonId, -1)} />
          <IconButton icon={ArrowDown} label="Move lesson down" size={ICON.sm}
            onClick={() => nudgeLesson(course, module.id, lessonId, 1)} />
          <IconButton icon={Trash2} label="Remove lesson" accent="red" size={ICON.sm}
            onClick={() => dropLesson(course, module.id, lessonId)} />
        </span>
      ) : (
        <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />
      )}
    </div>
  );
}

/**
 * What must be read first — set on the PLACEMENT (`course.lessonPrereqs`),
 * never on the atom: the same atom is required reading in one course and
 * free-standing in another, and a key on the atom cannot say that.
 */
function PrereqPicker({ course, lessonId, before, kb }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const prereqs = (course.lessonPrereqs || {})[lessonId] || [];
  return (
    <div className="relative">
      <Button variant={prereqs.length ? 'soft' : 'ghost'} accent="blue" size="xs" icon={Lock}
        title="Lessons earlier in this course that must be read first"
        onClick={() => setOpen(v => !v)}>
        {prereqs.length ? `Requires ${prereqs.length}` : 'Requires'}
      </Button>
      <Menu open={open} onClose={() => setOpen(false)} align="right" width="w-72" className="max-h-64 overflow-auto">
        <MenuLabel>Must be read first</MenuLabel>
        <div className="px-3 py-1.5 space-y-2">
          {before.map(id => (
            <Checkbox key={id} accent="blue" checked={prereqs.includes(id)}
              onChange={(v) => setPrereqs(course, lessonId, v ? [...prereqs, id] : prereqs.filter(x => x !== id))}
              label={kb.get(id)?.title || id} />
          ))}
          {!before.length && <p className={cx('text-xs', t.textMuted)}>Nothing comes before this lesson.</p>}
        </div>
      </Menu>
    </div>
  );
}

/* ---------- the module quiz, opened in place ---------- */

function QuizLine({ db, course, module, step, learner, mine, credit, memory }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.quiz.hue);
  const quiz = module.quiz;
  const { editing, quizId } = memory.ui;
  const open = quizId === quiz.id;
  const questions = quiz.questions || [];
  const bar = quiz.passingScore ?? course.passingScore ?? 80;
  const passed = !!mine && (mine.passedQuizIds || []).includes(quiz.id);
  const score = mine?.quizScores?.[quiz.id];
  const toggle = () => memory.set({ quizId: open ? null : quiz.id, questionFor: null });

  return (
    <div id={`quiz-${quiz.id}`} className={cx('rounded-lg border', t.bgCard, open ? c.borderStrong : t.borderLight)}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } }}
        className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors', t.bgHover)}
      >
        <StepMark learner={learner}>Q</StepMark>
        <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0', c.rail)} />
        <ListChecks size={ICON.base} className={cx('flex-shrink-0', c.fg)} />
        <div className="flex-1 min-w-0">
          <p className={cx('text-sm font-medium truncate', t.text)}>{quiz.title || 'Module quiz'}</p>
          <p className={cx('text-[11px] truncate', t.textMuted)}>
            {joinDots([
              'Module quiz',
              plural(questions.length, 'question', 'questions'),
              `pass mark ${bar}%`,
              learner?.state === 'locked' ? `locked — ${learner.lock}` : null,
            ])}
          </p>
        </div>
        {passed && (
          <Chip accent="emerald" icon={Check}>Passed{typeof score === 'number' ? ` · ${score}%` : ''}</Chip>
        )}
        {learner?.state === 'next' && !editing && <Chip accent={ENTITIES.quiz.hue} icon={Play}>Next</Chip>}
        {open
          ? <ChevronDown size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />
          : <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />}
      </div>

      {open && (
        <div className={cx('px-3 py-3 space-y-2 border-t', t.borderLight)}>
          {editing && <QuizEditor course={course} module={module} memory={memory} />}
          {!editing && mine && !passed && !isDone(mine) && (
            <QuizRunner course={course} quiz={quiz} enrollment={mine} step={step}
              lock={learner?.state === 'locked' ? learner.lock : null} credited={credit.credited} />
          )}
          {!editing && !(mine && !passed && !isDone(mine)) && (
            <>
              {passed && (
                <Banner accent="emerald" icon={CircleCheck}
                  title={typeof score === 'number' ? `You passed — ${score}%` : 'You passed this quiz'}>
                  Pass mark is {bar}%. The answers are shown below.
                </Banner>
              )}
              {questions.map(q => <QuestionCard key={q.id} question={q} />)}
              {!questions.length && (
                <p className={cx('text-xs', t.textMuted)}>No questions yet. Choose Edit course to write them.</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** A question as its author reads it: the answer is marked. */
function QuestionCard({ question, onEdit, onRemove }) {
  const { t, a } = useTheme();
  const amber = a(ENTITIES.quiz.hue);
  const ok = a('emerald');
  return (
    <div className={cx('rounded-lg border p-2.5', t.bgSubtle, t.borderLight)}>
      <div className="flex items-start gap-2">
        <ListChecks size={ICON.base} className={cx('mt-0.5 flex-shrink-0', amber.fg)} />
        <div className="flex-1 min-w-0">
          <p className={cx('text-xs font-medium', t.text)}>{question.prompt}</p>
          <ul className="mt-1 space-y-0.5">
            {(question.options || []).map(o => (
              <li key={o.id} className={cx('text-[11px] flex items-center gap-1.5', o.correct ? ok.fg : t.textMuted)}>
                {o.correct ? <Check size={10} /> : <span className="w-2.5" />}
                {o.label}
              </li>
            ))}
          </ul>
          {question.explanation && <p className={cx('text-[11px] mt-1 italic', t.textMuted)}>{question.explanation}</p>}
        </div>
        <Chip accent="gray">{question.type === 'multi' ? 'select all' : question.type === 'boolean' ? 'true / false' : 'one answer'}</Chip>
        {onEdit && <IconButton icon={Pencil} label="Edit question" size={ICON.sm} onClick={onEdit} />}
        {onRemove && <IconButton icon={Trash2} label="Remove question" accent="red" size={ICON.sm} onClick={onRemove} />}
      </div>
    </div>
  );
}

/**
 * The quiz as its author edits it. A question could once be added and removed
 * but never changed — a typo in a prompt meant deleting the question and
 * writing it again. Add and edit are now the same editor, in place.
 */
function QuizEditor({ course, module, memory }) {
  const quiz = module.quiz;
  const questions = quiz.questions || [];
  const { questionFor } = memory.ui;
  const [confirm, setConfirm] = useState(false);
  const write = (patch) => setModuleQuiz(course, module.id, { ...quiz, ...patch });
  const adding = questionFor === `new:${quiz.id}`;

  return (
    <>
      <div className="grid gap-2 @xl:grid-cols-2">
        <Field label="Quiz title">
          <Input accent="amber" value={quiz.title} onChange={(e) => write({ title: e.target.value })} />
        </Field>
        <Field label="Pass mark" hint={`The course's own is ${course.passingScore}%`}>
          <Input accent="amber" type="number" min="0" max="100" value={quiz.passingScore}
            onChange={(e) => write({ passingScore: Number(e.target.value) })} />
        </Field>
      </div>

      {questions.map(q => (questionFor === q.id ? (
        <QuestionEditor key={q.id} initial={q}
          onCancel={() => memory.set({ questionFor: null })}
          onSave={(next) => { write({ questions: questions.map(x => (x.id === q.id ? next : x)) }); memory.set({ questionFor: null }); }} />
      ) : (
        <QuestionCard key={q.id} question={q}
          onEdit={() => memory.set({ questionFor: q.id })}
          onRemove={() => write({ questions: questions.filter(x => x.id !== q.id) })} />
      )))}

      {adding && (
        <QuestionEditor
          onCancel={() => memory.set({ questionFor: null })}
          onSave={(next) => { write({ questions: [...questions, next] }); memory.set({ questionFor: null }); }} />
      )}

      {confirm ? (
        <InlineConfirm confirmLabel="Remove quiz"
          onCancel={() => setConfirm(false)}
          onConfirm={() => { setConfirm(false); memory.set({ quizId: null, questionFor: null }); setModuleQuiz(course, module.id, null); }}>
          Remove this quiz and its {plural(questions.length, 'question', 'questions')}? Scores already earned stay on each learner's record.
        </InlineConfirm>
      ) : (
        <div className="flex items-center justify-between gap-2">
          {!adding
            ? <Button variant="soft" accent="amber" size="sm" icon={Plus} onClick={() => memory.set({ questionFor: `new:${quiz.id}` })}>Add question</Button>
            : <span />}
          <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setConfirm(true)}>Remove quiz</Button>
        </div>
      )}
    </>
  );
}

const BLANK_OPTIONS = () => [
  { id: 'o1', label: '', correct: true },
  { id: 'o2', label: '', correct: false },
  { id: 'o3', label: '', correct: false },
];

function QuestionEditor({ initial, onSave, onCancel }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.quiz.hue);
  const [type, setType] = useState(initial?.type || 'single');
  const [prompt, setPrompt] = useState(initial?.prompt || '');
  const [options, setOptions] = useState(() => (initial && initial.type !== 'boolean'
    ? (initial.options || []).map(o => ({ ...o }))
    : BLANK_OPTIONS()));
  const [boolCorrect, setBoolCorrect] = useState(() => (initial?.type === 'boolean'
    ? ((initial.options || []).find(o => o.correct)?.id || 'o1')
    : 'o1'));
  const [explanation, setExplanation] = useState(initial?.explanation || '');

  const boolOptions = [
    { id: 'o1', label: 'True', correct: boolCorrect === 'o1' },
    { id: 'o2', label: 'False', correct: boolCorrect === 'o2' },
  ];
  /* One answer means one: switching a multi-select question back to a single
   * choice keeps the first answer marked and drops the rest. */
  const firstCorrect = options.findIndex(o => o.correct);
  const single = options.map((o, i) => ({ ...o, correct: i === firstCorrect }));
  const effective = type === 'boolean' ? boolOptions : type === 'single' ? single : options;
  const valid = !!prompt.trim() && effective.some(o => o.correct) && effective.every(o => o.label.trim());

  const save = () => {
    if (!valid) return;
    onSave({
      id: initial?.id || uid('q'),
      type,
      prompt: prompt.trim(),
      options: effective.map(o => ({ ...o, label: o.label.trim() })),
      explanation: explanation.trim() || undefined,
    });
  };

  return (
    <div className={cx('rounded-lg border p-3 space-y-3', c.soft, c.border)}>
      <GroupLabel>{initial ? 'Edit question' : 'New question'}</GroupLabel>
      <Field label="Question type">
        <TileGroup
          value={type} onChange={setType} columns={3} accent="amber"
          options={[
            { value: 'single', label: 'Single choice', icon: CircleCheck },
            { value: 'multi', label: 'Multiple', icon: ListChecks },
            { value: 'boolean', label: 'True / false', icon: Check },
          ]}
        />
      </Field>
      <Field label="Prompt" required>
        <Textarea accent="amber" rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)}
          placeholder="A customer pastes a live API key into a ticket. What do you do first?" />
      </Field>
      {type !== 'boolean' && (
        <Field label="Options" hint={type === 'single' ? 'Tick the one correct answer.' : 'Tick every correct answer.'}>
          <div className="space-y-2">
            {effective.map((o, i) => (
              <div key={o.id} className="flex items-center gap-2">
                <Checkbox accent="amber" checked={o.correct}
                  onChange={(v) => setOptions(list => list.map((x, xi) => {
                    if (xi !== i) return type === 'single' ? { ...x, correct: false } : x;
                    return { ...x, correct: type === 'single' ? true : v };
                  }))} />
                <Input accent="amber" value={o.label} placeholder={`Option ${i + 1}`} aria-label={`Option ${i + 1}`}
                  onChange={(e) => setOptions(list => list.map((x, xi) => (xi === i ? { ...x, label: e.target.value } : x)))} />
                {options.length > 2 && (
                  <IconButton icon={X} label={`Remove option ${i + 1}`} size={ICON.sm}
                    onClick={() => setOptions(list => list.filter((_, xi) => xi !== i))} />
                )}
              </div>
            ))}
            <Button variant="ghost" size="xs" icon={Plus}
              onClick={() => setOptions(list => [...list, { id: uid('o'), label: '', correct: false }])}>
              Add option
            </Button>
          </div>
        </Field>
      )}
      {type === 'boolean' && (
        <Field label="Correct answer">
          <TileGroup
            value={boolCorrect}
            onChange={setBoolCorrect}
            columns={2} accent="amber"
            options={[{ value: 'o1', label: 'True', icon: Check }, { value: 'o2', label: 'False', icon: CircleAlert }]}
          />
        </Field>
      )}
      <Field label="Explanation" hint="Shown after the learner answers.">
        <Textarea accent="amber" rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
      </Field>
      <div className="flex items-center justify-between gap-2">
        <span className={cx('text-xs', t.textMuted)}>Every option needs words, and at least one must be correct.</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button variant="solid" accent="amber" size="sm" icon={Check} disabled={!valid} onClick={save}>
            {initial ? 'Save question' : 'Add question'}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * The quiz as a learner takes it — in the course card, where they stand. The
 * score is the one they earned; an attempt is counted whether it passed or not
 * ("1 attempt" on a record that took three is the same kind of lie as a score
 * nobody earned); and passing writes the step to their enrollment at once.
 */
function QuizRunner({ course, quiz, enrollment, step, lock, credited }) {
  const { t, a } = useTheme();
  const amber = a(ENTITIES.quiz.hue);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const questions = quiz.questions || [];
  const bar = quiz.passingScore ?? course.passingScore ?? 80;

  if (lock) {
    return (
      <Banner accent="amber" icon={Lock} title="This quiz is locked">
        To take it, {lock}.
      </Banner>
    );
  }

  if (!questions.length) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className={cx('text-xs', t.textMuted)}>This quiz has no questions yet, so there is nothing to answer.</p>
        <Button variant="solid" accent="emerald" size="sm" icon={Check}
          onClick={() => completeStep(enrollment, course, step, null, credited)}>
          Mark complete
        </Button>
      </div>
    );
  }

  const submit = () => {
    let correct = 0;
    for (const q of questions) {
      const picked = answers[q.id] || [];
      const right = (q.options || []).filter(o => o.correct).map(o => o.id).sort().join(',');
      if (picked.slice().sort().join(',') === right) correct += 1;
    }
    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= bar;
    patchIn('enrollments', enrollment.id, (current) => ({ attempts: (current.attempts || 0) + 1 }));
    setResult({ score, correct, total: questions.length, passed });
    if (passed) completeStep(enrollment, course, step, score, credited);
  };

  return (
    <div className="space-y-3">
      {result && !result.passed && (
        <Banner accent="red" icon={CircleAlert} title={`Not yet — ${result.score}%`}>
          {result.correct} of {result.total} correct. Pass mark is {bar}%. Read the explanations, then try again.
        </Banner>
      )}

      {questions.map((q, qi) => {
        const picked = answers[q.id] || [];
        return (
          <Card key={q.id} className={cx(DENSITY.cardPad, 'space-y-2')}>
            <div className="flex items-start gap-2">
              <span className={cx('w-5 h-5 rounded-lg flex items-center justify-center text-[11px] font-semibold flex-shrink-0',
                amber.softStrong, amber.fg)}>{qi + 1}</span>
              <p className={cx('text-sm font-medium flex-1', t.text)}>{q.prompt}</p>
              <Chip accent="gray">{q.type === 'multi' ? 'select all' : q.type === 'boolean' ? 'true / false' : 'one answer'}</Chip>
            </div>
            <div className="space-y-1.5 pl-7">
              {(q.options || []).map(o => {
                const chosen = picked.includes(o.id);
                const good = !!result && o.correct;
                const bad = !!result && chosen && !o.correct;
                const tone = good ? a('emerald') : bad ? a('red') : a('blue');
                return (
                  <button
                    key={o.id}
                    disabled={!!result}
                    aria-pressed={chosen}
                    onClick={() => setAnswers(prev => ({
                      ...prev,
                      [q.id]: q.type === 'multi'
                        ? (chosen ? picked.filter(x => x !== o.id) : [...picked, o.id])
                        : [o.id],
                    }))}
                    className={cx('w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-sm transition-colors',
                      good || bad || chosen ? cx(tone.soft, tone.borderStrong) : cx(t.bgCard, t.borderLight, t.bgHover))}
                  >
                    <span className={cx('w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0',
                      chosen || good ? cx(tone.solid, 'border-transparent') : t.borderLight)}>
                      {(chosen || good) && <Check size={10} className="text-white" />}
                    </span>
                    <span className={cx('flex-1', t.text)}>{o.label}</span>
                    {good && <Chip accent="emerald">correct</Chip>}
                    {bad && <Chip accent="red">not this one</Chip>}
                  </button>
                );
              })}
            </div>
            {result && q.explanation && (
              <p className={cx('text-xs pl-7 italic', t.textSecondary)}>{q.explanation}</p>
            )}
          </Card>
        );
      })}

      <div className="flex items-center justify-between gap-2">
        <span className={cx('text-xs', t.textMuted)}>
          Pass mark {bar}% · {plural(enrollment.attempts || 0, 'attempt', 'attempts')} so far on this course
        </span>
        {result
          ? <Button variant="solid" accent="amber" size="sm" icon={RotateCcw} onClick={() => { setAnswers({}); setResult(null); }}>Try again</Button>
          : <Button variant="solid" accent={ENTITIES.quiz.hue} size="sm" icon={Check}
              disabled={questions.some(q => !(answers[q.id] || []).length)} onClick={submit}>Submit answers</Button>}
      </div>
    </div>
  );
}

/* ---------- the reuse surface: adding lessons from knowledge ---------- */

function LessonPicker({ db, course, module, onClose, onOpenAtom }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.lesson.hue);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState([]);

  const already = new Set(lessonIdsOf(course));
  const needle = q.trim().toLowerCase();
  const rows = db.knowledge.filter(k => !needle
    || `${k.title} ${k.summary} ${(k.tags || []).join(' ')}`.toLowerCase().includes(needle));
  const minutes = picked.reduce((n, id) => n + (db.kb.get(id)?.minutes || 0), 0);

  return (
    <div className={cx('rounded-lg border p-3 space-y-2', c.soft, c.border)}>
      <div className="flex items-center gap-2">
        <GroupLabel className="flex-shrink-0">Add to {module.title}</GroupLabel>
        <SearchInput value={q} onChange={setQ} placeholder="Search titles, summaries and tags…" accent="blue" />
        <IconButton icon={X} label="Close the lesson picker" onClick={onClose} />
      </div>

      <div className="max-h-72 overflow-auto space-y-1 pr-1">
        {rows.map(k => (
          <PickerRow key={k.id} atom={k}
            inCourse={already.has(k.id)}
            picked={picked.includes(k.id)}
            usage={usageOf(k.id, db.courses, db.items, course.id)}
            onToggle={() => setPicked(list => (list.includes(k.id) ? list.filter(x => x !== k.id) : [...list, k.id]))}
            onOpen={() => onOpenAtom(k.id)} />
        ))}
        {!rows.length && <p className={cx('text-xs py-3 text-center', t.textMuted)}>No atom matches that search.</p>}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className={cx('text-xs', t.textMuted)}>
          {picked.length} selected · {fmtMinutes(minutes)} added to the course estimate
        </span>
        <Button variant="solid" accent="indigo" size="sm" icon={Plus} disabled={!picked.length}
          onClick={() => { addLessonsTo(course, module.id, picked); onClose(); }}>
          Add {picked.length || ''} lesson{picked.length === 1 ? '' : 's'}
        </Button>
      </div>
    </div>
  );
}

function PickerRow({ atom, inCourse, picked, usage, onToggle, onOpen }) {
  const { t, a } = useTheme();
  const meta = formatMeta(atom);
  const c = a(ENTITIES.lesson.hue);
  const reused = usage.courses.length + usage.items.length;

  return (
    <div
      onClick={() => !inCourse && onToggle()}
      role="button"
      tabIndex={inCourse ? -1 : 0}
      aria-pressed={picked}
      onKeyDown={(e) => { if (e.key === 'Enter' && !inCourse) onToggle(); }}
      className={cx('flex items-center gap-2 rounded-lg border px-2 py-1.5',
        inCourse ? cx(t.bgSubtle, t.borderLight, 'opacity-70')
          : picked ? cx(t.bgCard, c.borderStrong, 'cursor-pointer')
            : cx(t.bgCard, t.borderLight, t.bgHover, 'cursor-pointer'))}
    >
      {/* stopPropagation so the checkbox and the row do not both toggle. */}
      <span onClick={(e) => e.stopPropagation()}>
        <Checkbox accent="blue" checked={picked || inCourse} onChange={() => !inCourse && onToggle()} />
      </span>
      <meta.icon size={ICON.base} className={cx('flex-shrink-0', a(meta.hue).fg)} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{atom.title}</p>
        <p className={cx('text-[11px] truncate', t.textMuted)}>
          {joinDots([
            meta.label,
            `${atom.minutes || 0} min`,
            AUDIENCE_LABEL[atom.audience],
            atom.status !== 'published' ? atom.status : null,
            inCourse ? 'already in this course' : reused ? `already used in ${plural(reused, 'place', 'places')}` : 'not used anywhere yet',
          ])}
        </p>
      </div>
      {/* An atom can be read before it is placed — it could not be, before. */}
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <IconButton icon={BookOpen} label={`Open ${atom.title}`} accent="blue" size={ICON.sm} onClick={onOpen} />
      </span>
    </div>
  );
}

/* ---------- 4 · CHECKS AND CERTIFICATION ---------- */

function ChecksBlock({ course }) {
  const { t } = useTheme();
  const quizzes = quizIdsOf(course).length;
  const questions = questionCount(course);
  return (
    <Block
      label="Checks and certification"
      note={joinDots([
        quizzes ? plural(quizzes, 'module quiz', 'module quizzes') : 'no module quiz',
        quizzes ? plural(questions, 'question', 'questions') : null,
        `pass mark ${course.passingScore}%`,
      ])}
    >
      <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
        The course is finished when every lesson has been read{quizzes ? ' and every module quiz passed' : ''}
        {course.sequencing === 'linear' ? ', in order' : ''}. A lesson read in the help center or beside a ticket counts — it is the same atom.{' '}
        {course.certificate
          ? `Finishing at ${course.passingScore}% or better issues ${course.certificateName || 'a certificate'}.`
          : 'It issues no certificate.'}
      </p>
      {course.certificate && questions === 0 && (
        <Banner accent="amber" icon={TriangleAlert} title="This certificate has nothing measured behind it">
          No module quiz carries a question, so the certificate would be issued off lesson ticks alone.
        </Banner>
      )}
    </Block>
  );
}

function CourseSettings({ db, course }) {
  const { t } = useTheme();
  const set = (patch) => patchCourse(course, patch);
  return (
    <Block label="Settings, checks and certification">
      <Field label="Title" required>
        <Input accent="indigo" value={course.title} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Summary">
        <Textarea accent="indigo" rows={2} value={course.summary || ''} onChange={(e) => set({ summary: e.target.value })} />
      </Field>

      <div className="grid gap-3 @xl:grid-cols-2">
        <Field label="Audience">
          <TileGroup
            value={course.audience}
            onChange={(v) => set({ audience: v })}
            columns={2}
            options={[
              { value: 'internal', label: 'Internal staff', icon: User, accent: 'violet', hint: 'our own people' },
              { value: 'external', label: 'External customers', icon: Building2, accent: 'green', hint: 'the academy' },
            ]}
          />
        </Field>
        <Field label="Order">
          <TileGroup
            value={course.sequencing}
            onChange={(v) => set({ sequencing: v })}
            columns={2}
            options={[
              { value: 'linear', label: 'In order', icon: ArrowRight, accent: 'indigo', hint: 'each step unlocks the next' },
              { value: 'free', label: 'Any order', icon: Layers, accent: 'teal', hint: 'free navigation' },
            ]}
          />
        </Field>
      </div>

      <div className="grid gap-3 @xl:grid-cols-4">
        <Field label="Status">
          <Select accent="indigo" value={course.status} onChange={(e) => set({ status: e.target.value })} options={PUBLICATION} />
        </Field>
        <Field label="Job function">
          <Select accent="indigo" value={course.jobFunction || ''} onChange={(e) => set({ jobFunction: e.target.value })}
            options={db.jobFunctions.map(j => ({ value: j.id, label: j.label }))} />
        </Field>
        <Field label="Owner">
          <Select accent="indigo" value={course.ownerId || ''} placeholder="Nobody"
            onChange={(e) => set({ ownerId: e.target.value || null })}
            options={ownerOptions(db.directory, course.ownerId)} />
        </Field>
        <Field label="Version">
          <Input accent="indigo" value={course.version || ''} onChange={(e) => set({ version: e.target.value })} />
        </Field>
      </div>

      <div className="grid gap-3 @xl:grid-cols-2">
        <Field label="Pass mark" hint="The course score is the mean of its quiz scores — never a default.">
          <Input accent="indigo" type="number" min="0" max="100" value={course.passingScore}
            onChange={(e) => set({ passingScore: Number(e.target.value) })} />
        </Field>
        <Field label="Certificate">
          <div className="space-y-2">
            <Toggle accent="amber" checked={!!course.certificate}
              onChange={(v) => set({ certificate: v })}
              label={course.certificate ? 'Issues a certificate' : 'No certificate'} />
            {course.certificate && (
              <Input accent="amber" value={course.certificateName || ''} placeholder="Certificate name"
                aria-label="Certificate name" onChange={(e) => set({ certificateName: e.target.value })} />
            )}
          </div>
        </Field>
      </div>
      <p className={cx('text-[11px]', t.textMuted)}>
        Estimated time is summed from the lessons and cannot be typed: {fmtMinutes(minutesOf(course, db.kb))} across {plural(lessonCount(course), 'lesson', 'lessons')}.
      </p>
    </Block>
  );
}

/* ---------- 5 · ENROLLED ---------- */

function EnrolledBlock({ db, course, enrolled, onOpenLearner, onLeave }) {
  const { t } = useTheme();
  const [confirmId, setConfirmId] = useState(null);
  const rows = enrolled
    .map(e => ({ e, person: db.person(e.learnerId) }))
    .sort((x, y) => enrollmentRank(x.e) - enrollmentRank(y.e) || x.person.name.localeCompare(y.person.name));
  const taken = new Set(enrolled.map(e => e.learnerId));
  const open = peopleOpenTo(course.audience, db).filter(p => !taken.has(p.id));
  const passed = enrolled.filter(isDone).length;
  const overdue = enrolled.filter(isOverdue).length;

  return (
    <Block
      label="Enrolled"
      note={enrolled.length
        ? joinDots([plural(enrolled.length, 'person', 'people'), `${passed} passed`, overdue ? `${overdue} overdue` : null])
        : 'Nobody is on this course yet'}
      action={
        /* ENROLMENT IS A VISIBLE CONTROL. It used to exist once in the product,
           on hover, on one section of one page, and only for a whole curriculum. */
        <PickMenu label="Enroll someone" heading={`Not on this course · ${open.length}`}
          options={open.map(personOption)}
          empty="Everyone this course is open to is already on it."
          onPick={(personId) => enrol(db.person(personId), [course])} />
      }
    >
      <div className={DENSITY.rowGap}>
        {rows.map(({ e, person }) => {
          const credit = creditOf(e, course, db.reads);
          const pct = progressOf(e, course, db.reads);
          const late = isOverdue(e);
          const assigner = e.assignedById ? db.person(e.assignedById) : null;
          return (
            <React.Fragment key={e.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => onOpenLearner(person.id)}
                onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onOpenLearner(person.id); } }}
                className={cx('flex items-center gap-3 rounded-lg border cursor-pointer transition-colors', DENSITY.rowPad,
                  t.bgCard, late ? 'border-red-400' : t.borderLight, t.bgHover)}
              >
                <div className="flex-1 min-w-0">
                  <PersonLine person={person} />
                  <p className={cx('text-[11px] truncate mt-0.5 pl-8', t.textMuted)}>
                    {dotted([
                      `${credit.credited.size} of ${credit.total} lessons`,
                      credit.credited.size ? creditLine(credit) : null,
                      <>assigned {fmtDate(e.assignedAt)}{assigner?.known && <> by <Person id={assigner.id} onLeave={onLeave} className="text-[11px]" /></>}</>,
                      e.dueAt && !isDone(e) ? `due ${fmtDate(e.dueAt)}` : null,
                    ])}
                  </p>
                </div>
                <span className="w-24 hidden @2xl:block"><Meter value={pct} accent={pct === 100 ? 'emerald' : 'indigo'} /></span>
                {e.score != null && <Chip accent="gray">{e.score}%</Chip>}
                {e.certified && <Chip accent={ENTITIES.certificate.hue} icon={Award}>Certified</Chip>}
                {late && <Chip accent="red" icon={CalendarClock}>{Math.abs(daysFromNow(e.dueAt))}d late</Chip>}
                <StatusPill status={enrollmentStatus(e)} />
                <span className="flex-shrink-0" onClick={(ev) => ev.stopPropagation()} onKeyDown={(ev) => ev.stopPropagation()}>
                  <IconButton icon={UserMinus} label={`Unenroll ${person.name}`} onClick={() => setConfirmId(e.id)} />
                </span>
              </div>
              {confirmId === e.id && (
                <InlineConfirm confirmLabel="Unenroll"
                  onCancel={() => setConfirmId(null)}
                  onConfirm={() => { setConfirmId(null); unenrol(e); }}>
                  Take {person.name} off this course? Their progress on it is removed; what they have read stays on record.
                </InlineConfirm>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </Block>
  );
}

/* ==================================================================== *
 * THE CURRICULUM CARD
 *
 *   header                 the curriculum, and how big it is
 *   1. WHERE IT STANDS     state, and what it is in one sentence
 *   2. COURSES, IN ORDER   each one a link to its course card
 *   3. WHO IT IS FOR       the job function it teaches, the target, what it issues
 *   4. COVERAGE            which course answers for which competency
 *   5. TEAM READINESS      who is on it, how far along — each a link to the
 *                          learner — and enrollment, as a control you can see
 *   footer                 when it last changed, and one action: Edit
 *
 * A curriculum could not be created, renamed, re-targeted, given a certificate
 * or a competency, or deleted: the only writes were add, remove and reorder its
 * courses. All of it is editable here, in place.
 * ==================================================================== */

export function CurriculumCard({ id, onClose }) {
  const db = useLearning();
  const curriculum = db.curricula.find(c => c.id === id) || null;
  if (!curriculum) return DELETED.has(id) ? null : <CardMissing kind="curriculum" id={id} />;
  return <CurriculumRecord db={db} curriculum={curriculum} onClose={onClose} />;
}

function CurriculumRecord({ db, curriculum, onClose }) {
  const { t, a } = useTheme();
  const memory = useCardUi(`curriculum:${curriculum.id}`, { editing: false, team: 'everyone' });
  const { editing } = memory.ui;
  const [confirm, setConfirm] = useState(false);

  const totals = curriculumTotals(curriculum, db.courseIndex, db.kb);
  const owner = db.person(curriculum.ownerId);
  const team = rosterOf(curriculum, db);
  const complete = team.filter(row => row.record?.complete).length;
  const ids = curriculum.courseIds || [];
  const addable = db.courses.filter(c => !ids.includes(c.id));

  const distinct = [...new Set(totals.courses.flatMap(c => lessonIdsOf(c)))];
  const helpLive = distinct.filter(id => {
    const k = db.kb.get(id);
    return k && k.status === 'published' && db.items.some(i => (i.knowledgeIds || []).includes(id));
  }).length;

  const go = (kind, id) => { memory.remember(); openCard(kind, id); };

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={ENTITIES.curriculum.hue}
      size="modalXl"
      className="@container"
      icon={GraduationCap}
      title={curriculum.name}
      subtitle={joinDots([
        'Curriculum',
        plural(totals.courses.length, 'course', 'courses'),
        plural(totals.lessons, 'lesson', 'lessons'),
        fmtMinutes(totals.minutes),
      ])}
      bodyClassName="p-0"
      footer={
        <>
          <div className="flex items-center gap-2 min-w-0">
            {editing && (
              <Button variant="soft" accent="red" size="sm" icon={Trash2} onClick={() => setConfirm(true)}>
                Delete curriculum
              </Button>
            )}
            <span className={cx('text-xs truncate', t.textMuted)}>
              {dotted([
                `Updated ${fmtDate(curriculum.updatedAt)}`,
                owner.known ? <>owned by <Person id={owner.id} onLeave={memory.remember} className="text-xs" /></> : null,
              ])}
            </span>
          </div>
          <div className="flex gap-2">
            {editing ? (
              <Button variant="grad" module="library" icon={Check} onClick={() => memory.set({ editing: false })}>
                Done editing
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={onClose}>Close</Button>
                <Button variant="grad" module="library" icon={Pencil} onClick={() => memory.set({ editing: true })}>
                  Edit curriculum
                </Button>
              </>
            )}
          </div>
        </>
      }
    >
      <span ref={memory.top} />

      {/* ---------- 1 · WHERE IT STANDS ---------- */}
      <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>
        <div className="flex items-center gap-2 flex-wrap">
          <StatusPill status={curriculum.status} />
          <Chip accent={AUDIENCE_HUE[curriculum.audience]}>{AUDIENCE_LABEL[curriculum.audience]}</Chip>
          {curriculum.certificate && (
            <Chip accent={ENTITIES.certificate.hue} icon={Award}>{curriculum.certificateName || 'Certificate'}</Chip>
          )}
          <span className={cx('ml-auto text-xs tabular-nums', t.textMuted)}>
            {complete} of {plural(team.length, 'person', 'people')} complete
          </span>
        </div>
        {curriculum.summary && <p className={cx('text-xs leading-relaxed', t.textSecondary)}>{curriculum.summary}</p>}
      </div>

      {/* ---------- 2 · COURSES, IN ORDER ---------- */}
      <Block
        label="Courses, in order"
        note={totals.courses.length
          ? joinDots([plural(totals.courses.length, 'course', 'courses'), plural(distinct.length, 'distinct atom', 'distinct atoms')])
          : 'No courses in this curriculum yet'}
        action={editing ? (
          <PickMenu label="Add course" icon={Plus} heading={`Not in this curriculum · ${addable.length}`} width="w-80"
            options={addable.map(c => courseOption(c, db.kb))}
            empty="Every course is already in this curriculum."
            onPick={(courseId) => patchCurriculum(curriculum, { courseIds: [...ids, courseId] })} />
        ) : null}
      >
        {totals.courses.length > 0 && (
          <p className={cx('flex items-start gap-1.5 text-xs', t.textSecondary)}>
            <Repeat2 size={ICON.base} className={cx('flex-shrink-0 mt-0.5', a(ENTITIES.lesson.hue).fg)} />
            <span>{helpLive} of the {plural(distinct.length, 'distinct atom', 'distinct atoms')} in this curriculum {helpLive === 1 ? 'is' : 'are'} live help-center content right now.</span>
          </p>
        )}
        <div className={DENSITY.rowGap}>
          {totals.courses.map((course, i) => (
            <CurriculumCourseRow key={course.id} db={db} curriculum={curriculum} course={course} index={i}
              editing={editing} onOpen={() => go('course', course.id)} />
          ))}
          {!totals.courses.length && (
            <p className={cx('text-xs', t.textMuted)}>
              {editing ? 'Add the first course from the control above.' : 'Choose Edit curriculum to add its courses.'}
            </p>
          )}
        </div>
      </Block>

      {/* ---------- 3 · WHO IT IS FOR ---------- */}
      {editing
        ? <CurriculumSettings db={db} curriculum={curriculum} />
        : <AudienceBlock db={db} curriculum={curriculum} courseCount={totals.courses.length} />}

      {/* ---------- 4 · COVERAGE ---------- */}
      <CoverageBlock curriculum={curriculum} courses={totals.courses} editing={editing}
        onOpenCourse={(courseId) => go('course', courseId)} />

      {/* ---------- 5 · TEAM READINESS ---------- */}
      <TeamBlock db={db} curriculum={curriculum} courses={totals.courses} team={team} memory={memory}
        skipped={skippedFrom(curriculum, db)} onLeave={memory.remember}
        onOpenLearner={(personId) => go('learner', personId)} />

      {/* ---------- 6 · COMMENTS (W17.9) — last in the scroll ---------- */}
      <Block label="Comments">
        <CommentThread kind="curriculum" id={curriculum.id} accent={ENTITIES.curriculum.hue} />
      </Block>

      <ConfirmDelete
        open={confirm}
        name={curriculum.name}
        kind="curriculum"
        cascadeNote="Its courses, and everybody's enrollments and progress on them, are untouched — they simply stop being grouped under it."
        onCancel={() => setConfirm(false)}
        onConfirm={() => { setConfirm(false); deleteCurriculum(curriculum); onClose(); }}
      />
    </Modal>
  );
}

function CurriculumCourseRow({ db, curriculum, course, index, editing, onOpen }) {
  const { t } = useTheme();
  const enrolled = db.enrollments.filter(e => e.courseId === course.id);
  const passed = enrolled.filter(isDone).length;
  return (
    <ListRow
      accent={ENTITIES.course.hue}
      icon={BookMarked}
      title={`${index + 1}. ${course.title}`}
      subtitle={joinDots([
        plural(lessonCount(course), 'lesson', 'lessons'),
        fmtMinutes(minutesOf(course, db.kb)),
        course.sequencing === 'linear' ? 'taken in order' : 'taken in any order',
      ])}
      onClick={onOpen}
      meta={
        <>
          {course.audience !== curriculum.audience && (
            <Chip accent={AUDIENCE_HUE[course.audience]}>{AUDIENCE_LABEL[course.audience]}</Chip>
          )}
          {course.certificate && <Chip accent={ENTITIES.certificate.hue} icon={Award}>Certificate</Chip>}
          <span className={cx('text-xs tabular-nums', t.textMuted)}>{passed}/{enrolled.length} passed</span>
          <StatusPill status={course.status} />
          {editing ? (
            <span className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              <IconButton icon={ArrowUp} label="Move course up" onClick={() => moveCourseInCurriculum(curriculum, course.id, -1)} />
              <IconButton icon={ArrowDown} label="Move course down" onClick={() => moveCourseInCurriculum(curriculum, course.id, 1)} />
              <IconButton icon={Trash2} label="Remove from curriculum" accent="red"
                onClick={() => removeCourseFromCurriculum(curriculum, course.id)} />
            </span>
          ) : (
            <ChevronRight size={ICON.base} className={t.textMuted} />
          )}
        </>
      }
    />
  );
}

function AudienceBlock({ db, curriculum, courseCount }) {
  const { t } = useTheme();
  const jf = db.jobFunctions.find(j => j.id === curriculum.jobFunction);
  return (
    <Block label="Who it is for">
      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
        <Fact label="Teaches" value={jf?.label || 'No job function'} hint={jf?.description} />
        <Fact label="Audience" value={AUDIENCE_LABEL[curriculum.audience]}
          hint={curriculum.audience === 'external' ? 'the paid academy' : 'our own people'} />
        <Fact label="Target" value={`${curriculum.targetDays || 30} days`} hint="for somebody starting today" />
        <Fact label="Certificate" value={curriculum.certificate ? (curriculum.certificateName || 'Issued') : 'None'}
          hint={curriculum.certificate ? `when all ${plural(courseCount, 'course is', 'courses are')} passed` : undefined} />
      </div>
      {curriculum.note && <p className={cx('text-xs leading-relaxed italic', t.textMuted)}>{curriculum.note}</p>}
      <NoteHistory kind="curriculum" id={curriculum.id} field="note" />
    </Block>
  );
}

function CurriculumSettings({ db, curriculum }) {
  const set = (patch) => patchCurriculum(curriculum, patch);
  return (
    <Block label="Who it is for — settings">
      <Field label="Name" required>
        <Input accent="indigo" value={curriculum.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <Field label="Summary">
        <Textarea accent="indigo" rows={2} value={curriculum.summary || ''} onChange={(e) => set({ summary: e.target.value })} />
      </Field>
      <div className="grid gap-3 @xl:grid-cols-2">
        <Field label="Audience">
          <TileGroup
            value={curriculum.audience}
            onChange={(v) => set({ audience: v, jobFunction: v === 'external' ? 'customer' : curriculum.jobFunction })}
            columns={2}
            options={[
              { value: 'internal', label: 'Internal staff', icon: User, accent: 'violet', hint: 'one job function' },
              { value: 'external', label: 'External customers', icon: Building2, accent: 'green', hint: 'the academy' },
            ]}
          />
        </Field>
        <div className="grid gap-3 grid-cols-2">
          <Field label="Job function it teaches">
            <Select accent="indigo" value={curriculum.jobFunction || ''} onChange={(e) => set({ jobFunction: e.target.value })}
              options={db.jobFunctions.map(j => ({ value: j.id, label: j.label }))} />
          </Field>
          <Field label="Target, in days">
            <Input accent="indigo" type="number" min="1" value={curriculum.targetDays || ''}
              onChange={(e) => set({ targetDays: Number(e.target.value) || 0 })} />
          </Field>
          <Field label="Status">
            <Select accent="indigo" value={curriculum.status} onChange={(e) => set({ status: e.target.value })} options={PUBLICATION} />
          </Field>
          <Field label="Owner">
            <Select accent="indigo" value={curriculum.ownerId || ''} placeholder="Nobody"
              onChange={(e) => set({ ownerId: e.target.value || null })}
              options={ownerOptions(db.directory, curriculum.ownerId)} />
          </Field>
        </div>
      </div>
      <Field label="Certificate">
        <div className="flex items-center gap-3 flex-wrap">
          <Toggle accent="amber" checked={!!curriculum.certificate}
            onChange={(v) => set({ certificate: v })}
            label={curriculum.certificate ? 'Issues a certificate when every course is passed' : 'No certificate'} />
          {curriculum.certificate && (
            <Input accent="amber" className="flex-1 min-w-48" value={curriculum.certificateName || ''}
              placeholder="Certificate name" aria-label="Certificate name"
              onChange={(e) => set({ certificateName: e.target.value })} />
          )}
        </div>
      </Field>
      {/* A NOTE IS SUBMITTED, NEVER SAVED AS YOU TYPE (Phil, 2026-11-28). Every
          other field in this block is a property and writes as it changes; this
          one is somebody's commentary, and half a sentence is not something to
          commit. */}
      <Field label="Note" hint="Why it is built the way it is — shown to whoever opens it.">
        <NoteField accent="indigo" rows={2} value={curriculum.note || ''} aria-label="Curriculum note"
          placeholder="Why this curriculum is built the way it is"
          onSave={(text) => set({ note: text.trim() ? text : null })}
          history={{ kind: 'curriculum', id: curriculum.id, field: 'note' }} />
        <NoteHistory kind="curriculum" id={curriculum.id} field="note" className="mt-1" />
      </Field>
    </Block>
  );
}

function CoverageBlock({ curriculum, courses, editing, onOpenCourse }) {
  const { t, a } = useTheme();
  const ok = a('emerald');
  const competencies = curriculum.competencies || [];
  const covers = (cmp, course) => (cmp.courseIds || []).includes(course.id);
  const uncovered = competencies.filter(cmp => !courses.some(c => covers(cmp, c)));
  const write = (next) => patchCurriculum(curriculum, { competencies: next });
  const patchOne = (id, patch) => write(competencies.map(cmp => (cmp.id === id ? { ...cmp, ...patch } : cmp)));
  const toggle = (cmp, course) => patchOne(cmp.id, {
    courseIds: covers(cmp, course)
      ? (cmp.courseIds || []).filter(x => x !== course.id)
      : [...(cmp.courseIds || []), course.id],
  });

  return (
    <Block
      label="Coverage"
      note={competencies.length
        ? joinDots([
          plural(competencies.length, 'competency', 'competencies'),
          uncovered.length ? `${uncovered.length} with no course behind ${uncovered.length === 1 ? 'it' : 'them'}` : 'every one has a course behind it',
        ])
        : 'No competencies named yet'}
      action={editing ? (
        <Button variant="soft" accent="indigo" size="sm" icon={Plus}
          onClick={() => write([...competencies, { id: uid('cmp'), label: '', detail: '', courseIds: [] }])}>
          Add competency
        </Button>
      ) : null}
    >
      {!competencies.length && (
        <p className={cx('text-xs', t.textMuted)}>
          A competency is something the job needs done. Naming them shows which course answers for each — and which nothing does.
        </p>
      )}
      {competencies.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={cx('border-b', t.border)}>
                  <th className={cx('px-3 py-2 font-semibold', t.textMuted)}>Competency</th>
                  {courses.map(c => (
                    <th key={c.id} className="px-2 py-2 font-medium whitespace-nowrap">
                      <LinkChip accent={ENTITIES.course.hue} title={`Open ${c.title}`} onClick={() => onOpenCourse(c.id)}>
                        {shortTitle(c.title)}
                      </LinkChip>
                    </th>
                  ))}
                  {editing && <th className="w-8" />}
                </tr>
              </thead>
              <tbody>
                {competencies.map(cmp => {
                  const bare = !courses.some(c => covers(cmp, c));
                  return (
                    <tr key={cmp.id} className={cx('border-b last:border-0', t.borderLight)}>
                      <td className="px-3 py-2 min-w-[14rem]">
                        {editing ? (
                          <div className="space-y-1">
                            <Input accent="indigo" value={cmp.label} placeholder="What the job needs done" aria-label="Competency"
                              onChange={(e) => patchOne(cmp.id, { label: e.target.value })} />
                            <Input accent="indigo" value={cmp.detail || ''} placeholder="To what standard" aria-label="Competency detail"
                              onChange={(e) => patchOne(cmp.id, { detail: e.target.value })} />
                          </div>
                        ) : (
                          <>
                            <span className={cx('flex items-center gap-1.5 flex-wrap font-medium', t.text)}>
                              {cmp.label || 'Unnamed competency'}
                              {bare && <Chip accent="red" icon={TriangleAlert}>no course covers this</Chip>}
                            </span>
                            <span className={cx('block text-[11px]', t.textMuted)}>{cmp.detail}</span>
                          </>
                        )}
                      </td>
                      {courses.map(c => {
                        const hit = covers(cmp, c);
                        return (
                          <td key={c.id} className="px-2 py-2 text-center">
                            {editing ? (
                              <button
                                aria-pressed={hit}
                                aria-label={`${cmp.label || 'This competency'} — covered by ${c.title}`}
                                onClick={() => toggle(cmp, c)}
                                className={cx('inline-flex items-center justify-center w-6 h-6 rounded-full border transition-colors',
                                  hit ? cx(ok.softStrong, ok.borderStrong) : cx(t.bgInput, t.borderLight, t.bgHover))}
                              >
                                {hit && <Check size={ICON.sm} className={ok.fg} />}
                              </button>
                            ) : hit ? (
                              <span className={cx('inline-flex items-center justify-center w-5 h-5 rounded-full', ok.softStrong)}>
                                <Check size={ICON.sm} className={ok.fg} />
                              </span>
                            ) : (
                              <span className={t.textMuted}>·</span>
                            )}
                          </td>
                        );
                      })}
                      {editing && (
                        <td className="px-1 py-2">
                          <IconButton icon={Trash2} label="Remove competency" accent="red" size={ICON.sm}
                            onClick={() => write(competencies.filter(x => x.id !== cmp.id))} />
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </Block>
  );
}

/* The readiness tiles FILTER the list beneath them, and each shows the count
 * its list will show. They used to be buttons with no handler. */
const TEAM_TILES = [
  { id: 'everyone',    label: 'on this curriculum', accent: 'indigo',  icon: Users },
  { id: 'complete',    label: 'complete',           accent: 'emerald', icon: ShieldCheck },
  { id: 'in_progress', label: 'in progress',        accent: 'amber',   icon: Play },
  { id: 'not_started', label: 'not started',        accent: 'gray',    icon: User },
  { id: 'overdue',     label: 'overdue',            accent: 'red',     icon: CalendarClock },
];

function inTeamTile(row, tile) {
  if (tile === 'everyone') return true;
  if (tile === 'overdue') return !!row.record?.overdue;
  return teamState(row) === tile;
}

function TeamBlock({ db, curriculum, courses, team, skipped = [], memory, onLeave, onOpenLearner }) {
  const { t } = useTheme();
  const tile = memory.ui.team || 'everyone';
  const jf = db.jobFunctions.find(j => j.id === curriculum.jobFunction);
  const shown = team.filter(row => inTeamTile(row, tile));
  const holders = team.filter(row => row.holdsRole).length;
  const others = team.length - holders;
  const onIt = new Set(team.map(row => row.person.id));
  const outside = peopleOpenTo(curriculum.audience, db).filter(p => !onIt.has(p.id));
  const days = curriculum.targetDays || 30;

  return (
    <Block
      label="Team readiness"
      note={curriculum.audience === 'external'
        ? joinDots([`${plural(holders, 'customer contact', 'customer contacts')} in the academy`, others ? `${others} more enrolled` : null])
        : joinDots([`${plural(holders, 'person holds', 'people hold')} the ${jf?.label || 'job'} function`, others ? `${others} more enrolled` : null])}
      action={
        <PickMenu label="Enroll someone" heading={`Not on this curriculum · ${outside.length}`}
          options={outside.map(personOption)}
          empty="Everyone this curriculum is open to is already on it."
          onPick={(personId) => {
            const person = db.person(personId);
            enrol(person, coursesOpenTo(person, courses), { curriculumId: curriculum.id, days });
          }} />
      }
    >
      {/* WHO WAS LEFT OUT, IN WORDS (W17.3). The roster never quietly drops a
          person: it says who it skipped and why, and that what they did stays. */}
      {skipped.length > 0 && (
        <div className="space-y-1" data-relayhq-skipped>
          {skipped.map(({ person, status, enrollments }) => (
            <p key={person.id} className={cx('flex items-start gap-1.5 text-xs', t.textSecondary)}>
              <UserMinus size={ICON.sm} className="flex-shrink-0 mt-0.5" />
              <span>
                <span onClickCapture={onLeave}><PersonLink id={person.id} className="text-xs" /></span> was skipped: {status}.
                {' '}{enrollments
                  ? `Their ${plural(enrollments, 'enrollment', 'enrollments')} on this curriculum's courses and the progress on them stay on record.`
                  : 'Nothing was enrolled for them, and nothing will be.'}
              </span>
            </p>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2 flex-wrap">
        {TEAM_TILES.map(x => (
          <Stat key={x.id} label={x.label} accent={x.accent} icon={x.icon}
            value={team.filter(row => inTeamTile(row, x.id)).length}
            active={tile === x.id} onClick={() => memory.set({ team: x.id })} />
        ))}
      </div>
      <div className={DENSITY.rowGap}>
        {shown.map(row => (
          <TeamRow key={row.person.id} db={db} curriculum={curriculum} courses={courses} row={row} days={days}
            onOpen={() => onOpenLearner(row.person.id)} />
        ))}
        {!shown.length && (
          <p className={cx('text-xs py-2', t.textMuted)}>
            {team.length ? 'Nobody on this curriculum is in that state right now.' : 'Nobody is on this curriculum yet. Enroll someone to start.'}
          </p>
        )}
      </div>
    </Block>
  );
}

function TeamRow({ db, curriculum, courses, row, days, onOpen }) {
  const { t } = useTheme();
  const { person, record } = row;
  const enrolled = record?.enrollments || [];
  const doneCourses = courses.filter(c => enrolled.some(e => e.courseId === c.id && isDone(e)));
  const pct = courses.length ? Math.round((doneCourses.length / courses.length) * 100) : 0;
  /* Never offered to someone who is not active (the roster leaves them out; this holds it here too). */
  const missing = isActive(person)
    ? coursesOpenTo(person, courses).filter(c => !enrolled.some(e => e.courseId === c.id))
    : [];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}
      className={cx('flex items-center gap-3 rounded-lg border cursor-pointer transition-colors', DENSITY.rowPad,
        t.bgCard, record?.overdue ? 'border-red-400' : t.borderLight, t.bgHover)}
    >
      <div className="flex-1 min-w-0"><PersonLine person={person} /></div>
      {!row.holdsRole && curriculum.audience !== 'external' && (
        <Chip accent="gray" title="Enrolled without holding the job function this curriculum teaches">another role</Chip>
      )}
      <span className={cx('text-xs tabular-nums flex-shrink-0', t.textMuted)}>
        {doneCourses.length}/{courses.length} courses
      </span>
      <span className="w-24 hidden @2xl:block"><Meter value={pct} accent={pct === 100 ? 'emerald' : 'indigo'} /></span>
      {record?.overdue && <StatusPill status="overdue" />}
      {teamState(row) === 'not_started' && <StatusPill status="not_started" />}
      {record?.complete && <StatusPill status="passed" />}
      {missing.length > 0 && (
        /* A control ON the row: enrolling somebody must not also open them. */
        <span className="flex-shrink-0" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <Button variant="soft" accent="indigo" size="xs" icon={UserPlus}
            title={`Enroll ${person.name} in ${missing.map(c => shortTitle(c.title)).join(', ')}`}
            onClick={() => enrol(person, missing, { curriculumId: curriculum.id, days })}>
            {missing.length === courses.length ? `Enroll in all ${missing.length}` : `Enroll in ${missing.length} more`}
          </Button>
        </span>
      )}
      <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />
    </div>
  );
}

/* ==================================================================== *
 * THE LEARNER CARD
 *
 * A learner finally has a record. Their row used to open the course builder,
 * with Delete course on it and nothing about the person. `id` is the PERSON's
 * id — an employee from the directory or a customer contact; the academy's
 * learners are customers and this card is the same card for both.
 *
 *   header                the person
 *   1. WHERE THEY STAND   staff or customer, and the totals
 *   2. ENROLMENTS         each course a link; under it every lesson, marked
 *                         with the surface that earned the tick — in a course,
 *                         in the help center, beside a ticket — each lesson a
 *                         link to its atom
 *   3. READING RECORD     the `lessonRecords` themselves, newest first
 *   4. CERTIFICATES       what has been issued, and what for
 *   footer                one action: enroll them in a course
 * ==================================================================== */

export function LearnerCard({ id, onClose }) {
  const db = useLearning();
  const person = db.person(id);
  if (!person.known) return <CardMissing kind="learner" id={id} />;
  return <LearnerRecord db={db} person={person} onClose={onClose} />;
}

function LearnerRecord({ db, person, onClose }) {
  const { t } = useTheme();
  const memory = useCardUi(`learner:${person.id}`, { allReads: false });
  const [confirmId, setConfirmId] = useState(null);
  const go = (kind, id) => { memory.remember(); openCard(kind, id); };

  const external = person.kind === 'contact';
  const active = isActive(person);
  const jf = db.jobFunctions.find(j => j.id === person.jobFunction);
  const mine = db.enrollments
    .filter(e => e.learnerId === person.id && db.courseIndex.has(e.courseId))
    .sort((x, y) => enrollmentRank(x) - enrollmentRank(y));
  const records = db.lessonRecords
    .filter(r => r.personId === person.id)
    .sort((x, y) => String(y.at).localeCompare(String(x.at)));
  const bySource = { course: 0, deflection: 0, agent_context: 0 };
  for (const r of records) if (bySource[r.source] != null) bySource[r.source] += 1;
  const certs = mine.filter(e => e.certified);
  const earned = db.curricula.filter(c => c.certificate && (c.courseIds || []).length > 0
    && c.courseIds.every(cid => mine.some(e => e.courseId === cid && isDone(e))));
  const passed = mine.filter(isDone).length;
  const overdue = mine.filter(isOverdue).length;
  const lastDone = mine.filter(e => e.completedAt).map(e => e.completedAt).sort().pop();
  const open = coursesOpenTo(person, db.courses).filter(c => !mine.some(e => e.courseId === c.id));
  const shownRecords = memory.ui.allReads ? records : records.slice(0, 6);

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={external ? ENTITIES.contact.hue : ENTITIES.enrollment.hue}
      size="modalXl"
      className="@container"
      icon={external ? Building2 : User}
      title={person.name}
      /* THE LEARNING VIEW OF A PERSON. Who they are, where their record came
         from and what they hold is the person's own card; this one is what they
         are learning. Each links to the other. */
      subtitle={dotted([
        'Learner', person.title, external ? person.org : jf?.label,
        <Person id={person.id} onLeave={memory.remember} className="text-xs">Person record</Person>,
      ])}
      bodyClassName="p-0"
      footer={
        <>
          <span className={cx('text-xs truncate', t.textMuted)}>
            {lastDone ? `Last finished a course ${fmtDate(lastDone)}` : 'Has not finished a course yet'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Close</Button>
            {/* ONE ACTION IN THE FOOTER — and it opens upward, because a menu
                under a footer falls outside the card. */}
            {active ? (
              <PickMenu label="Enroll in a course" variant="grad" size="md" side="top" width="w-80" tall
                heading={`Not enrolled in · ${open.length}`}
                options={open.map(c => courseOption(c, db.kb))}
                empty={external ? 'Already on every academy course.' : 'Already on every course.'}
                onPick={(courseId) => enrol(person, [db.courseIndex.get(courseId)])} />
            ) : (
              /* W17.2: someone suspended or deprovisioned is not offered for a new
                 enrollment. What they have done stays on this card. */
              <span className={cx('self-center text-xs', t.textMuted)}>
                {statusLabel(person)} — not offered for a new enrollment
              </span>
            )}
          </div>
        </>
      }
    >
      <span ref={memory.top} />

      {/* ---------- 1 · WHERE THEY STAND ---------- */}
      <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>
        <div className="flex items-center gap-2 flex-wrap">
          <Avatar name={person.name} size="lg" />
          {external
            ? <Chip accent={ENTITIES.contact.hue} icon={Building2}>Customer</Chip>
            : <Chip accent="violet" icon={User}>Staff</Chip>}
          <PersonStatusMark person={person} />
          {person.id === db.meId && <Chip accent="blue" icon={UserCheck}>This is you</Chip>}
          {overdue > 0 && <StatusPill status="overdue" />}
          <span className={cx('ml-auto text-xs tabular-nums', t.textMuted)}>
            {joinDots([
              plural(mine.length, 'course', 'courses'),
              `${passed} passed`,
              overdue ? `${overdue} overdue` : null,
              plural(certs.length + earned.length, 'certificate', 'certificates'),
            ])}
          </span>
        </div>
      </div>

      {/* ---------- 2 · ENROLMENTS ---------- */}
      <Block
        label="Enrollments"
        note={mine.length ? 'each lesson is marked with where it was read' : 'Not enrolled in anything yet'}
        action={mine.length ? <SourceLegend /> : null}
      >
        <div className="space-y-2">
          {mine.map(e => (
            <LearnerEnrolment key={e.id} db={db} person={person} enrollment={e}
              confirming={confirmId === e.id}
              onAskRemove={() => setConfirmId(e.id)}
              onCancelRemove={() => setConfirmId(null)}
              onOpen={go} onLeave={memory.remember} />
          ))}
          {!mine.length && (
            <p className={cx('text-xs', t.textMuted)}>
              {records.length
                ? `${person.name} has read ${plural(new Set(records.map(r => r.knowledgeId)).size, 'atom', 'atoms')} without being on a course. Enroll them and those reads count from the first day.`
                : active ? 'Enroll them in a course from the control below.' : 'Not enrolled in anything.'}
            </p>
          )}
        </div>
      </Block>

      {/* ---------- 3 · READING RECORD ---------- */}
      <Block
        label="Reading record"
        note={records.length
          ? joinDots([plural(records.length, 'read', 'reads'), ...SOURCE_ORDER.filter(s => bySource[s]).map(s => `${bySource[s]} ${SOURCE_META[s].label}`)])
          : 'Nothing read yet'}
        action={records.length > 6 ? (
          <Button variant="ghost" size="xs" icon={History} onClick={() => memory.set({ allReads: !memory.ui.allReads })}>
            {memory.ui.allReads ? 'Show the latest 6' : `Show all ${records.length}`}
          </Button>
        ) : null}
      >
        <div className="space-y-1">
          {shownRecords.map(r => (
            <ReadLine key={r.id} db={db} record={r} onOpen={() => go('knowledge', r.knowledgeId)} />
          ))}
        </div>
      </Block>

      {/* ---------- 4 · CERTIFICATES ---------- */}
      <Block
        label="Certificates"
        note={certs.length + earned.length ? plural(certs.length + earned.length, 'certificate', 'certificates') : 'None issued yet'}
      >
        <div className={DENSITY.rowGap}>
          {earned.map(cur => (
            <CertificateLine key={cur.id} name={cur.certificateName || cur.name}
              detail={`Curriculum certificate — every course in ${cur.name} is passed`}
              link={cur.name} linkIcon={GraduationCap} onOpen={() => go('curriculum', cur.id)} />
          ))}
          {certs.map(e => {
            const course = db.courseIndex.get(e.courseId);
            return (
              <CertificateLine key={e.id} name={course.certificateName || 'Certificate'}
                detail={joinDots([`issued ${fmtDate(e.completedAt)}`, e.score != null ? `score ${e.score}%` : null, e.certificateId])}
                link={shortTitle(course.title)} linkIcon={BookMarked} onOpen={() => go('course', course.id)} />
            );
          })}
          {certs.length + earned.length === 0 && (
            <p className={cx('text-xs', t.textMuted)}>
              A certificate is issued when a certificated course is finished at its pass mark, and when every course of a certificated curriculum is passed.
            </p>
          )}
        </div>
      </Block>
    </Modal>
  );
}

function SourceLegend() {
  const { t } = useTheme();
  return (
    <span className={cx('hidden @2xl:flex items-center gap-2.5 text-[11px] flex-shrink-0', t.textMuted)}>
      {SOURCE_ORDER.map(s => {
        const Mark = s === 'course' ? Check : SOURCE_META[s].icon;
        return <span key={s} className="inline-flex items-center gap-1"><Mark size={10} />{SOURCE_META[s].label}</span>;
      })}
    </span>
  );
}

/** One enrollment on a person's record: the course (a link), then every step. */
function LearnerEnrolment({ db, person, enrollment, confirming, onAskRemove, onCancelRemove, onOpen, onLeave }) {
  const { t, a } = useTheme();
  const course = db.courseIndex.get(enrollment.courseId);
  const credit = creditOf(enrollment, course, db.reads);
  const pct = progressOf(enrollment, course, db.reads);
  const late = isOverdue(enrollment);
  const assigner = enrollment.assignedById ? db.person(enrollment.assignedById) : null;
  const curriculum = enrollment.curriculumId ? db.curricula.find(c => c.id === enrollment.curriculumId) : null;
  const c = a(ENTITIES.course.hue);
  const openCourse = () => onOpen('course', course.id);

  return (
    <div className={cx('rounded-lg border overflow-hidden', t.bgCard, late ? 'border-red-400' : t.borderLight)}>
      <div
        role="button"
        tabIndex={0}
        onClick={openCourse}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCourse(); } }}
        className={cx('flex items-center gap-3 cursor-pointer transition-colors', DENSITY.rowPad, t.bgHover)}
      >
        <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
        <BookMarked size={ICON.base} className={cx('flex-shrink-0', c.fg)} />
        <div className="flex-1 min-w-0">
          <p className={cx('text-sm font-medium truncate', t.text)}>{course.title}</p>
          <p className={cx('text-[11px] truncate', t.textMuted)}>
            {dotted([
              `${credit.credited.size} of ${credit.total} lessons`,
              credit.credited.size ? creditLine(credit) : null,
              <>assigned {fmtDate(enrollment.assignedAt)}{assigner?.known && <> by <Person id={assigner.id} onLeave={onLeave} className="text-[11px]" /></>}</>,
              isDone(enrollment) ? `finished ${fmtDate(enrollment.completedAt)}` : enrollment.dueAt ? `due ${fmtDate(enrollment.dueAt)}` : null,
            ])}
          </p>
        </div>
        <span className="w-24 hidden @2xl:block"><Meter value={pct} accent={pct === 100 ? 'emerald' : 'indigo'} /></span>
        {enrollment.score != null && <Chip accent="gray">{enrollment.score}%</Chip>}
        {late && <Chip accent="red" icon={CalendarClock}>{Math.abs(daysFromNow(enrollment.dueAt))}d late</Chip>}
        <StatusPill status={enrollmentStatus(enrollment)} />
        <span className="flex-shrink-0" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <IconButton icon={UserMinus} label={`Unenroll from ${course.title}`} onClick={onAskRemove} />
        </span>
      </div>

      {confirming && (
        <div className="px-3 pb-2">
          <InlineConfirm confirmLabel="Unenroll" onCancel={onCancelRemove}
            onConfirm={() => { onCancelRemove(); unenrol(enrollment); }}>
            Take {person.name} off this course? Their progress on it is removed; what they have read stays on record.
          </InlineConfirm>
        </div>
      )}

      {/* WHERE EACH COMPLETION CAME FROM. One chip per step, in outline order;
          a lesson is a link to its atom. */}
      <div className={cx('border-t px-3 py-2 flex items-center gap-1.5 flex-wrap', t.borderLight, t.bgSubtle)}>
        {curriculum && (
          <LinkChip accent={ENTITIES.curriculum.hue} icon={GraduationCap}
            title={`Enrolled under the ${curriculum.name} curriculum`} onClick={() => onOpen('curriculum', curriculum.id)}>
            {curriculum.name}
          </LinkChip>
        )}
        {stepsOf(course).map(s => {
          if (s.kind === 'quiz') {
            const quiz = (course.modules || []).find(m => m.id === s.moduleId)?.quiz;
            const done = (enrollment.passedQuizIds || []).includes(s.quizId);
            const score = enrollment.quizScores?.[s.quizId];
            return (
              <StepChip key={s.key} done={done} icon={done ? Check : ListChecks} hue={ENTITIES.quiz.hue}
                title={`${quiz?.title || 'Module quiz'} — ${done ? `passed${typeof score === 'number' ? ` at ${score}%` : ''}` : 'not passed yet'}`}>
                {quiz?.title || 'Module quiz'}
              </StepChip>
            );
          }
          const atom = db.kb.get(s.lessonId);
          const on = credit.sources.get(s.lessonId) || null;
          const off = on && !on.has('course') ? (on.has('deflection') ? 'deflection' : 'agent_context') : null;
          const label = atom?.title || s.lessonId;
          return (
            <StepChip key={s.key} done={!!on} icon={!on ? BookOpen : off ? SOURCE_META[off].icon : Check}
              hue={ENTITIES.lesson.hue}
              title={on ? `${label} — read ${[...on].map(x => SOURCE_META[x].label).join(', ')}` : `${label} — not read yet`}
              onClick={() => onOpen('knowledge', s.lessonId)}>
              {label}
            </StepChip>
          );
        })}
      </div>
    </div>
  );
}

/** One step of a course on a learner's record. With `onClick` it is a link. */
function StepChip({ done, icon: Icon, hue, title, onClick, children }) {
  const { t, a } = useTheme();
  const c = a(done ? 'emerald' : hue);
  const look = cx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium max-w-[13rem]',
    done ? cx(c.soft, c.fgOnSoft) : cx(t.bgCard, t.textMuted, 'border', t.borderLight));
  if (!onClick) {
    return <span title={title} className={look}><Icon size={9} className="flex-shrink-0" /><span className="truncate">{children}</span></span>;
  }
  return (
    <button title={title} onClick={onClick} className={cx(look, 'transition-colors', done ? c.softHover : t.bgHover)}>
      <Icon size={9} className="flex-shrink-0" />
      <span className="truncate">{children}</span>
    </button>
  );
}

/** One `LessonRecord`: this person read this atom, then, on this surface. */
function ReadLine({ db, record, onOpen }) {
  const { t, a } = useTheme();
  const meta = SOURCE_META[record.source] || SOURCE_META.course;
  const atom = db.kb.get(record.knowledgeId);
  const course = record.courseId ? db.courseIndex.get(record.courseId) : null;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}
      className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border cursor-pointer transition-colors',
        t.bgCard, t.borderLight, t.bgHover)}
    >
      <meta.icon size={ICON.base} className={cx('flex-shrink-0', a(meta.hue).fg)} />
      <span className={cx('flex-1 min-w-0 text-sm truncate', t.text)}>{atom?.title || record.knowledgeId}</span>
      <span className={cx('text-[11px] truncate flex-shrink-0 max-w-[45%]', t.textMuted)}>
        {joinDots([meta.label, course ? shortTitle(course.title) : null])}
      </span>
      <span className={cx('text-[11px] tabular-nums flex-shrink-0 w-20 text-right', t.textMuted)}>{fmtDate(record.at)}</span>
    </div>
  );
}

function CertificateLine({ name, detail, link, linkIcon, onOpen }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.certificate.hue);
  return (
    <div className={cx('flex items-center gap-3 rounded-lg border', DENSITY.rowPad, t.bgCard, t.borderLight)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
      <Award size={ICON.base} className={cx('flex-shrink-0', c.fg)} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{name}</p>
        <p className={cx('text-[11px] truncate', t.textMuted)}>{detail}</p>
      </div>
      <LinkChip accent={ENTITIES.course.hue} icon={linkIcon} onClick={onOpen}>{link}</LinkChip>
    </div>
  );
}

/* ==================================================================== *
 * OLD ADDRESSES
 *
 * `#/learning` was a module with four tabs and two record pages. Every address
 * it ever had still lands somewhere true: the Library page that replaced the
 * tab, with the record's card open over it.
 *
 *   #/learning                      → #/library/curricula
 *   #/learning/curricula[/<id>]     → #/library/curricula   [?card=curriculum:<id>]
 *   #/learning/courses[/<id>]       → #/library/courses     [?card=course:<id>]
 *   #/learning/learners[/<id>]      → #/library/learners    [?card=learner:<person>]
 *   #/learning/my                   → #/workspace/learning  — "My learning" did
 *                                     not become a Library menu; a person's own
 *                                     list is My Workspace's.
 *
 * The address is REPLACED, not pushed: pushing would leave the old one in
 * history, and Back from the Library would land on it and be sent forward
 * again — a page you cannot leave backwards.
 * ==================================================================== */

function pickLegacy(s) {
  return { courses: s.courses, curricula: s.curricula, enrollments: s.enrollments };
}

export default function Learning({ route }) {
  const s = useStore(pickLegacy);
  const sub = route?.sub || null;
  const id = route?.id || null;
  const carried = route?.params?.card || null;

  useEffect(() => {
    let page = ['library', 'curricula'];
    let card = carried;
    if (sub === 'courses') {
      page = ['library', 'courses'];
      if (id) card = `course:${id}`;
    } else if (sub === 'curricula') {
      if (id) card = `curriculum:${id}`;
    } else if (sub === 'learners') {
      page = ['library', 'learners'];
      /* The activity feed links a learner by ENROLMENT id; the record is the person. */
      if (id) card = `learner:${(s.enrollments || []).find(e => e.id === id)?.learnerId || id}`;
    } else if (sub === 'my') {
      page = ['workspace', 'learning'];
    } else if (sub && (s.courses || []).some(c => c.id === sub)) {
      /* `#/learning/<id>` — a link written with the tab segment dropped. */
      page = ['library', 'courses'];
      card = `course:${sub}`;
    } else if (sub && (s.curricula || []).some(c => c.id === sub)) {
      card = `curriculum:${sub}`;
    }
    window.location.replace(buildHref(page[0], page[1]) + (card ? `?card=${card}` : ''));
  }, [sub, id, carried]);

  return null;
}
