import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  GraduationCap, BookMarked, BookOpen, Layers, ListChecks, Award, UserCheck,
  Plus, Trash2, ChevronRight, ChevronDown, ArrowUp, ArrowDown, Clock, Check,
  CircleCheck, CircleAlert, TriangleAlert, Info, Play, Pause, Users, Target,
  Lock, GripVertical, Video, RotateCcw, ShieldCheck, CalendarClock,
  Package, Eye, Settings2, User, Building2, Repeat2, Image as ImageGlyph,
  ArrowLeft, ArrowRight, Globe, Inbox,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill, EntityTag,
  Avatar, AvatarStack, EmptyState, Card, Panel, Section, GroupLabel, ListRow, Stat,
  Banner, Divider,
  Field, Input, Textarea, Select, Checkbox, Toggle, TileGroup, SearchInput,
  Modal, ConfirmDelete, Menu, MenuItem, MenuLabel, FilterPill,
  SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, getState, patchIn, addTo, removeFrom, uid, nowISO, NOW } from '@/store/store.js';
import { navigate } from '@/lib/router.js';
import { lessonIdsOf, readsBy, creditOf } from '@/lib/reads.js';
import { USR } from '@/store/seed/ids.js';

/**
 * Learning — the module that proves the thesis.
 *
 * Curriculum > Course > Module > Lesson. A LESSON IS A REFERENCE to a knowledge
 * atom id, never a copy: the same record that the help centre publishes and the
 * agent workspace surfaces beside a ticket. Everything derived from that fact is
 * made visible rather than assumed —
 *
 *   · the course builder badges every atom with where else it is already used,
 *   · the author-once panel counts how many of a course's lessons are live help
 *     articles right now,
 *   · estimated time is SUMMED from the lessons and never typed,
 *   · progress CREDITS every surface the atom was read on — reading the guide
 *     in the help centre is the reading the course asks for, and the rollup
 *     says which surface each lesson was credited from,
 *   · lessons are blue (the knowledge hue) inside an indigo learning module,
 *     because the colour is the argument.
 */

/* ==================================================================== *
 * Selectors and pure helpers. Nothing here is a component.
 * ==================================================================== */

function pickLearning(s) {
  return {
    curricula: s.curricula, courses: s.courses, knowledge: s.knowledge,
    enrollments: s.enrollments, lessonRecords: s.lessonRecords,
    directory: s.directory, contacts: s.contacts,
    organizations: s.organizations, jobFunctions: s.jobFunctions,
    catalog: s.catalog, currentUser: s.currentUser,
  };
}

const TABS = [
  { value: 'curricula', label: 'Curricula', icon: GraduationCap, accent: 'indigo' },
  { value: 'courses', label: 'Courses', icon: BookMarked, accent: 'indigo' },
  { value: 'learners', label: 'Learners', icon: Users, accent: 'emerald' },
  { value: 'my', label: 'My learning', icon: UserCheck, accent: 'blue' },
];
const TAB_IDS = TABS.map(x => x.value);

const AUDIENCE_LABEL = { internal: 'Internal staff', external: 'External customers', both: 'Both audiences' };
const AUDIENCE_HUE = { internal: 'violet', external: 'green', both: 'teal' };

/* The three surfaces a lesson can be read on, in the order a rollup should say
 * them. Keyed by `LessonRecord.source` — the whole point of that field is that
 * the same atom read three ways is one atom and three reads, not duplication.
 * `lesson` keeps the knowledge hue here too, because the surface changes and
 * the atom does not. */
const SOURCE_META = {
  course:        { label: 'in a course',       hue: ENTITIES.course.hue,  icon: BookMarked },
  deflection:    { label: 'in the help centre', hue: ENTITIES.lesson.hue, icon: Globe },
  agent_context: { label: 'beside a ticket',   hue: ENTITIES.ticket.hue,  icon: Inbox },
};
const SOURCE_ORDER = ['course', 'deflection', 'agent_context'];

/* Filter vocabularies. Every one of these is MULTI-SELECT: "internal or both"
 * and "not started or overdue" are the questions a programme owner actually
 * asks, and the single-select dropdowns these replace could not put them. */
const AUDIENCE_OPTIONS = ['internal', 'external', 'both'].map(v => ({ value: v, label: AUDIENCE_LABEL[v] }));

const PROGRESS_OPTIONS = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed',   label: 'Completed' },
  { value: 'overdue',     label: 'Overdue' },
];

/** The module's own accent — indigo, the hue the whole learning domain wears. */
const ACCENT = ENTITIES.curriculum.hue;

function indexById(list) {
  const m = new Map();
  for (const r of list || []) m.set(r.id, r);
  return m;
}

function lessonCount(course) {
  return lessonIdsOf(course).length;
}

/** The course's own assessment — distinct from the atom's built-in check. */
function quizIdsOf(course) {
  return (course?.modules || []).filter(m => m.quiz).map(m => m.quiz.id);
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

/* `readsBy` and `creditOf` are '@/lib/reads.js'. They were lifted out of this
 * file because the agent workspace counts the same thing on its training rows
 * and was still counting `completedLessonIds` alone — one enrolment reporting
 * 0% there and 75% here. One derivation, three callers. */

/** "4 in a course, 2 in the help centre" — where the credit came from. */
function creditLine(credit) {
  const parts = SOURCE_ORDER
    .filter(s => credit.bySource[s] > 0)
    .map(s => `${credit.bySource[s]} ${SOURCE_META[s].label}`);
  return parts.length ? parts.join(', ') : 'nothing read yet';
}

/** Progress is DERIVED, and it credits every surface. Adding a lesson to a live
 *  course must move everyone's bar; reading that lesson in the help centre must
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
 */
function progressStates(list, courseIndex, reads) {
  const out = new Set();
  for (const e of list || []) {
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

/** Flatten the catalog to its leaf items — the help-centre surface for an atom. */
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
  const external = ids.filter(id => ['external', 'both'].includes(kb.get(id)?.audience));
  return { total: ids.length, helpLive, shared, unpublished, external };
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
    if (priorOpen) return 'This course is sequenced — finish the step before it first.';
  }
  if (step.kind === 'lesson') {
    /* The gate is the PLACEMENT's prerequisites — `course.lessonPrereqs` —
     * never the atom's `prerequisiteIds`, because the same atom is required
     * reading in one course and free-standing in another, and a key on the
     * atom cannot say that. */
    const prereqs = (course.lessonPrereqs || {})[step.lessonId] || [];
    const missing = prereqs.filter(id => !credited.has(id));
    if (missing.length) return `Requires: ${missing.map(id => kb.get(id)?.title || id).join(', ')}`;
  }
  return null;
}

/**
 * The first step the learner can actually take: not already done, and not
 * gated. "Next open step" used to mean "first step not done", which can be the
 * locked step the button is offering to escape — no seeded enrollment sits on
 * that today, and one prerequisite added in the builder would put one there.
 */
function nextOpenIndex(steps, enrollment, course, kb, credited) {
  const open = steps.findIndex((s, i) => !stepDone(s, enrollment, credited)
    && !lockReason(s, i, steps, enrollment, course, kb, credited));
  if (open >= 0) return open;
  return Math.max(0, steps.findIndex(s => !stepDone(s, enrollment, credited)));
}

function moduleOfLesson(course, lessonId) {
  return (course?.modules || []).find(m => (m.lessonIds || []).includes(lessonId)) || null;
}

function personRecord(id, dirIndex, contactIndex, orgIndex) {
  const p = dirIndex.get(id);
  if (p) return { id, name: p.name, title: p.title, jobFunction: p.jobFunction, kind: 'employee', org: null };
  const c = contactIndex.get(id);
  if (c) {
    return {
      id, name: c.name, title: c.title, jobFunction: 'customer', kind: 'contact',
      org: orgIndex.get(c.orgId)?.name || null,
    };
  }
  return { id, name: id, title: '', jobFunction: null, kind: 'employee', org: null };
}

function curriculumTotals(curriculum, courseIndex, kb) {
  const courses = (curriculum.courseIds || []).map(id => courseIndex.get(id)).filter(Boolean);
  return {
    courses,
    lessons: courses.reduce((n, c) => n + lessonCount(c), 0),
    minutes: courses.reduce((n, c) => n + minutesOf(c, kb), 0),
    modules: courses.reduce((n, c) => n + (c.modules || []).length, 0),
  };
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

/* ==================================================================== *
 * Store mutations — every one is a whole-course rewrite so the outline can
 * never drift out of sync with the editor.
 * ==================================================================== */

function writeModules(course, modules) {
  patchIn('courses', course.id, { modules, updatedAt: nowISO() });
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
  const id = uid('mod');
  writeModules(course, [...(course.modules || []), {
    id, title: `Module ${(course.modules || []).length + 1}`, summary: '', lessonIds: [], quiz: null,
  }]);
  return id;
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
  patchIn('courses', course.id, { lessonPrereqs: next, updatedAt: nowISO() });
}

/**
 * Completion closes on THE LESSONS AND THE ASSESSMENT, and the score is the one
 * the learner actually got.
 *
 * It used to close on the lessons alone and mint a score of 100 nobody had
 * earned, so `crs-customer-admin` issued its certificate with both module
 * quizzes untouched. A certificate that can be issued without the assessment is
 * worse than no certificate. Every quiz score is now kept on the enrollment as
 * it is earned, and the course score is their mean — never a default.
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
  /* A lesson read in the help centre is read. The course does not get to ask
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
 * Reading a lesson is an event, and it is recorded once. The record carries the
 * atom's id and the surface it was read on — never a copy of the atom — which
 * is what lets one read count toward this course here and toward deflection in
 * the help centre without a second article existing anywhere.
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

/* ==================================================================== *
 * Local compositions — not new design primitives, just token arrangements
 * the DS has no opinion about (a progress meter and a key/value row).
 * ==================================================================== */

function Meter({ value, accent = 'indigo', showValue = true, className }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const pct = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <span className={cx('flex items-center gap-2 min-w-0', className)}>
      <span className={cx('flex-1 h-1.5 rounded-full overflow-hidden min-w-8', t.bgSubtle)}>
        <span className={cx('block h-full rounded-full transition-all', c.solid)} style={{ width: `${pct}%` }} />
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

/* ==================================================================== *
 * Root
 * ==================================================================== */

export default function Learning({ route }) {
  const s = useStore(pickLearning);

  const tab = TAB_IDS.includes(route?.sub) ? route.sub : 'curricula';
  const openId = route?.id || null;

  const kb = useMemo(() => indexById(s.knowledge), [s.knowledge]);
  const courseIndex = useMemo(() => indexById(s.courses), [s.courses]);
  const items = useMemo(() => flatItems(s.catalog), [s.catalog]);
  const dirIndex = useMemo(() => indexById(s.directory), [s.directory]);
  const contactIndex = useMemo(() => indexById(s.contacts), [s.contacts]);
  const orgIndex = useMemo(() => indexById(s.organizations), [s.organizations]);

  const openCourse = tab === 'courses' && openId ? courseIndex.get(openId) : null;
  const openCurriculum = tab === 'curricula' && openId ? s.curricula.find(c => c.id === openId) : null;

  /**
   * These stay SubTabs. Curricula, courses, learners and one person's own
   * enrollments are four different collections — they change WHAT you are
   * looking at, not how one list is drawn. They ride centred in the header's
   * first row as its `nav`; each tab owns its own filter bar below, because the
   * filters that make sense for a course are not the ones that make sense for a
   * learner. `inline` is the header sizing: 30px, scrolling rather than
   * clipping, so the band's height never moves.
   */
  const tabs = (
    <SubTabs
      items={TABS.map(x => ({ ...x, count: tabCount(x.value, s) }))}
      value={tab}
      onChange={(v) => navigate('learning', v)}
      inline
    />
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {tab === 'curricula' && !openCurriculum && (
        <CurriculaList curricula={s.curricula} courseIndex={courseIndex} kb={kb}
          enrollments={s.enrollments} jobFunctions={s.jobFunctions}
          dirIndex={dirIndex} contactIndex={contactIndex} orgIndex={orgIndex} tabs={tabs} />
      )}

      {tab === 'curricula' && openCurriculum && (
        <CurriculumDetail curriculum={openCurriculum} courseIndex={courseIndex} kb={kb}
          enrollments={s.enrollments} jobFunctions={s.jobFunctions} directory={s.directory}
          contacts={s.contacts} dirIndex={dirIndex} contactIndex={contactIndex} orgIndex={orgIndex}
          items={items} />
      )}

      {tab === 'courses' && !openCourse && (
        <CoursesList courses={s.courses} kb={kb} curricula={s.curricula}
          jobFunctions={s.jobFunctions} enrollments={s.enrollments} items={items} tabs={tabs} />
      )}

      {tab === 'courses' && openCourse && (
        <CourseBuilder course={openCourse} courses={s.courses} kb={kb} knowledge={s.knowledge}
          items={items} curricula={s.curricula} jobFunctions={s.jobFunctions}
          enrollments={s.enrollments} dirIndex={dirIndex} />
      )}

      {tab === 'learners' && (
        <Learners curricula={s.curricula} courses={s.courses} courseIndex={courseIndex} kb={kb}
          enrollments={s.enrollments} lessonRecords={s.lessonRecords}
          directory={s.directory} contacts={s.contacts}
          jobFunctions={s.jobFunctions} dirIndex={dirIndex} contactIndex={contactIndex} orgIndex={orgIndex}
          tabs={tabs} />
      )}

      {tab === 'my' && (
        <MyLearning currentUser={s.currentUser} enrollments={s.enrollments} courseIndex={courseIndex}
          lessonRecords={s.lessonRecords}
          curricula={s.curricula} kb={kb} directory={s.directory} contacts={s.contacts}
          dirIndex={dirIndex} contactIndex={contactIndex} orgIndex={orgIndex} tabs={tabs} />
      )}
    </div>
  );
}

function tabCount(value, s) {
  if (value === 'curricula') return s.curricula.length;
  if (value === 'courses') return s.courses.length;
  if (value === 'learners') return new Set(s.enrollments.map(e => e.learnerId)).size;
  return s.enrollments.filter(e => e.learnerId === s.currentUser?.id).length;
}

/* ==================================================================== *
 * CURRICULA
 * ==================================================================== */

function CurriculaList({ curricula, courseIndex, kb, enrollments, jobFunctions, dirIndex, contactIndex, orgIndex, tabs }) {
  /* One header state: the multi-select filter values and the in-page query.
   * There is no tray flag any more — the filter bar is a permanent band, so a
   * filter can never be on with its control hidden. */
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const needle = query.trim().toLowerCase();
  const visible = curricula.filter(cur => {
    if (!passes(filters.audience, cur.audience)) return false;
    if (!passes(filters.jobFunction, cur.jobFunction)) return false;
    if (!needle) return true;
    return `${cur.name} ${cur.summary || ''}`.toLowerCase().includes(needle);
  });

  /* Counts run over EVERY curriculum, not the filtered view — options that
   * reported the survivors of the filters already set would read as choices
   * disappearing as you work. */
  const FILTER_DEFS = useMemo(() => {
    const byAudience = optionCounts(curricula, c => c.audience);
    const byJf = optionCounts(curricula, c => c.jobFunction);
    return [
      {
        id: 'audience', label: 'Audience', icon: Users,
        options: AUDIENCE_OPTIONS.map(o => ({ ...o, count: byAudience.get(o.value) || 0 })),
      },
      {
        id: 'jobFunction', label: 'Job function', icon: Target,
        options: jobFunctions.map(j => ({ value: j.id, label: j.label, count: byJf.get(j.id) || 0 })),
      },
    ];
  }, [curricula, jobFunctions]);

  const courseCount = new Set(curricula.flatMap(c => c.courseIds || [])).size;

  return (
    <>
      <ModuleHeader
        icon={GraduationCap}
        module="learning"
        accent={ACCENT}
        title="Learning"
        /* The subtitle tells the truth about what is on screen: the resting
         * facts when nothing narrows the list, "2 of 5 shown" when it does. */
        subtitle={subsetLabel(visible.length, curricula.length,
          `${curricula.length} curricula covering ${courseCount} courses`)}
        nav={tabs}
        filterBar={
          <FilterBar
            accent={ACCENT}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${curricula.length} curricula`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-6">
          {visible.length === 0 ? (
            <EmptyState icon={GraduationCap}
              title={curricula.length === 0 ? 'No curricula yet' : 'No curricula match'}
              hint={curricula.length === 0 ? undefined : 'Clearing a filter may bring curricula back.'}
              action={curricula.length === 0 ? undefined
                : <Button variant="soft" accent={ACCENT} onClick={clearFilters}>Clear filters</Button>} />
          ) : (
            <div className="grid gap-3 @container">
              {visible.map(cur => (
                <CurriculumCard key={cur.id} curriculum={cur} courseIndex={courseIndex} kb={kb}
                  enrollments={enrollments} jobFunctions={jobFunctions}
                  dirIndex={dirIndex} contactIndex={contactIndex} orgIndex={orgIndex} />
              ))}
            </div>
          )}
        </div>
      </PageBody>
    </>
  );
}

function CurriculumCard({ curriculum, courseIndex, kb, enrollments, jobFunctions, dirIndex, contactIndex, orgIndex }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.curriculum.hue);
  const totals = curriculumTotals(curriculum, courseIndex, kb);
  const jf = jobFunctions.find(j => j.id === curriculum.jobFunction);
  const learners = learnersFor(curriculum, enrollments);
  const complete = learners.filter(l => l.complete).length;
  const names = learners.map(l => personRecord(l.id, dirIndex, contactIndex, orgIndex).name);

  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => navigate('learning', 'curricula', curriculum.id)}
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
          </div>
          <p className={cx('text-sm mt-1', t.textSecondary)}>{curriculum.summary}</p>

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <GroupLabel>Courses</GroupLabel>
            <ChipGroup accent="indigo" icon={BookMarked} max={3}
              items={totals.courses} render={(x) => shortTitle(x.title)} />
          </div>

          <div className={cx('mt-3 grid grid-cols-2 gap-3 @xl:grid-cols-5')}>
            <Fact label="Teaches" value={jf?.label || '—'} hint={jf?.description} />
            <Fact label="Courses" value={totals.courses.length} hint={`${totals.modules} modules`} />
            <Fact label="Lessons" value={totals.lessons} hint="knowledge atoms" />
            <Fact label="Est. time" value={fmtMinutes(totals.minutes)} hint={`target ${curriculum.targetDays} days`} />
            <Fact label="Competencies" value={(curriculum.competencies || []).length} hint="covered by courses" />
          </div>
        </div>
        <div className="hidden @2xl:flex flex-col items-end gap-2 w-40 flex-shrink-0">
          <AvatarStack names={names} max={4} size="md" />
          <Meter value={learners.length ? (complete / learners.length) * 100 : 0} accent="emerald" />
          <span className={cx('text-[11px]', t.textMuted)}>{complete} of {learners.length} complete</span>
        </div>
        <ChevronRight size={ICON.md} className={cx('flex-shrink-0 mt-1', t.textMuted)} />
      </button>
    </Card>
  );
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
    complete: ids.every(cid => list.some(e => e.courseId === cid && isDone(e))),
    overdue: list.some(isOverdue),
  }));
}

function CurriculumDetail({
  curriculum, courseIndex, kb, enrollments, jobFunctions, directory, contacts,
  dirIndex, contactIndex, orgIndex, items,
}) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.curriculum.hue);
  const totals = curriculumTotals(curriculum, courseIndex, kb);
  const jf = jobFunctions.find(j => j.id === curriculum.jobFunction);
  const [addOpen, setAddOpen] = useState(false);

  const externalCourses = totals.courses.filter(x => x.audience !== curriculum.audience);
  const allLessonIds = totals.courses.flatMap(x => lessonIdsOf(x));
  const distinct = new Set(allLessonIds).size;
  const helpLive = [...new Set(allLessonIds)].filter(id => {
    const k = kb.get(id);
    return k && k.status === 'published' && items.some(i => (i.knowledgeIds || []).includes(id));
  }).length;

  const roster = curriculum.audience === 'external'
    ? contacts.map(p => p.id)
    : directory.filter(p => p.jobFunction === curriculum.jobFunction).map(p => p.id);
  const learners = learnersFor(curriculum, enrollments);
  const learnerIndex = new Map(learners.map(l => [l.id, l]));
  const team = roster.map(id => ({
    person: personRecord(id, dirIndex, contactIndex, orgIndex),
    record: learnerIndex.get(id) || null,
  }));
  const completeCount = team.filter(x => x.record?.complete).length;

  return (
    <>
      {/* A detail view's band is identity and the way back — there is nothing
          to filter when the record IS the selection. */}
      <ModuleHeader
        icon={GraduationCap}
        module="learning"
        accent={ACCENT}
        title={curriculum.name}
        subtitle={[
          curriculum.summary,
          `${totals.courses.length} courses`,
          `${totals.lessons} lessons`,
          fmtMinutes(totals.minutes),
        ].filter(Boolean).join(' · ')}
        actions={
          <Button variant="outline" icon={ArrowLeft} onClick={() => navigate('learning', 'curricula')}>
            All curricula
          </Button>
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-5">
          {/* The @container lives on the CARD, never on the grid that queries it —
              an element cannot answer its own container query. */}
          <Card className={cx(DENSITY.cardPad, 'flex items-start gap-3 @container')}>
            <span className={cx('w-1 self-stretch min-h-16 rounded-full flex-shrink-0', c.rail)} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <StatusPill status={curriculum.status} />
                <Chip accent={AUDIENCE_HUE[curriculum.audience]}>{AUDIENCE_LABEL[curriculum.audience]}</Chip>
                {curriculum.certificate && (
                  <Chip accent={ENTITIES.certificate.hue} icon={Award}>{curriculum.certificateName}</Chip>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 @xl:grid-cols-6">
                <Fact label="Job function" value={jf?.label || '—'} hint={jf?.description} />
                <Fact label="Courses" value={totals.courses.length} />
                <Fact label="Modules" value={totals.modules} />
                <Fact label="Lessons" value={totals.lessons} hint={`${distinct} distinct atoms`} />
                <Fact label="Est. time" value={fmtMinutes(totals.minutes)} />
                <Fact label="Target" value={`${curriculum.targetDays} days`} hint="for a new starter" />
              </div>
            </div>
          </Card>

          <Banner accent="blue" icon={Repeat2}>
            {helpLive} of the {distinct} distinct atoms in this curriculum are live help-centre content right now.
          </Banner>

          {externalCourses.length > 0 && (
            <Banner accent="amber" icon={Info}>
              <ChipGroup accent="green" icon={BookMarked} max={2} items={externalCourses} render={(x) => x.title} /> is an
              external academy course inside an internal curriculum.
            </Banner>
          )}

          <Section
            title="The programme"
            action={
              <div className="relative">
                <Button variant="soft" accent="indigo" size="sm" icon={Plus} onClick={() => setAddOpen(v => !v)}>
                  Add course
                </Button>
                <Menu open={addOpen} onClose={() => setAddOpen(false)} align="right" width="w-72">
                  <MenuLabel>Courses not yet in this curriculum</MenuLabel>
                  {[...courseIndex.values()].filter(x => !(curriculum.courseIds || []).includes(x.id)).map(x => (
                    <MenuItem key={x.id} icon={BookMarked} accent="indigo"
                      label={shortTitle(x.title)}
                      hint={`${lessonCount(x)} lessons · ${AUDIENCE_LABEL[x.audience]}`}
                      onClick={() => {
                        patchIn('curricula', curriculum.id, { courseIds: [...(curriculum.courseIds || []), x.id] });
                        setAddOpen(false);
                      }} />
                  ))}
                </Menu>
              </div>
            }
          >
            <div className={DENSITY.rowGap}>
              {totals.courses.map((course, i) => (
                <CurriculumCourseRow key={course.id} index={i} course={course} curriculum={curriculum} kb={kb}
                  enrollments={enrollments} />
              ))}
              {!totals.courses.length && (
                <EmptyState icon={BookMarked} title="No courses in this curriculum yet"
                  hint="Add one from the menu above." />
              )}
            </div>
          </Section>

          <Section title="Coverage">
            <CoverageMatrix curriculum={curriculum} courses={totals.courses} />
          </Section>

          <Section
            title="Team readiness"
            hint={curriculum.audience === 'external'
              ? `${plural(team.length, 'customer contact', 'customer contacts')} in the academy roster`
              : `${plural(team.length, 'person holds', 'people hold')} the ${jf?.label || 'role'} job function`}
          >
            <Card className={cx(DENSITY.cardPad, 'space-y-3 @container')}>
              <div className="flex items-center gap-3 flex-wrap">
                <Stat label="fully complete" value={`${team.length ? Math.round((completeCount / team.length) * 100) : 0}%`}
                  accent="emerald" icon={ShieldCheck} active />
                <Stat label="in progress" value={team.filter(x => x.record && !x.record.complete).length} accent="amber" />
                <Stat label="not started" value={team.filter(x => !x.record).length} accent="gray" />
                <Stat label="overdue" value={team.filter(x => x.record?.overdue).length} accent="red" />
              </div>
              <Divider />
              <div className={DENSITY.rowGap}>
                {team.map(({ person, record }) => (
                  <TeamRow key={person.id} person={person} record={record} curriculum={curriculum}
                    courseIndex={courseIndex} />
                ))}
              </div>
            </Card>
          </Section>
        </div>
      </PageBody>
    </>
  );
}

function CurriculumCourseRow({ index, course, curriculum, kb, enrollments }) {
  const { t } = useTheme();
  const mins = minutesOf(course, kb);
  const enrolled = enrollments.filter(e => e.courseId === course.id);
  const passed = enrolled.filter(isDone).length;
  return (
    <ListRow
      accent={ENTITIES.course.hue}
      icon={BookMarked}
      title={`${index + 1}. ${course.title}`}
      subtitle={`${(course.modules || []).length} modules · ${lessonCount(course)} lessons · ${fmtMinutes(mins)} · ${course.sequencing === 'linear' ? 'Linear' : 'Free navigation'}`}
      onClick={() => navigate('learning', 'courses', course.id)}
      meta={
        <>
          {course.audience !== curriculum.audience && <Chip accent={AUDIENCE_HUE[course.audience]}>{AUDIENCE_LABEL[course.audience]}</Chip>}
          {course.certificate && <Chip accent={ENTITIES.certificate.hue} icon={Award}>Certificate</Chip>}
          <span className={cx('text-xs tabular-nums', t.textMuted)}>{passed}/{enrolled.length} passed</span>
          <StatusPill status={course.status} />
        </>
      }
      actions={
        <>
          <IconButton icon={ArrowUp} label="Move up" onClick={(e) => { e.stopPropagation(); moveCourseInCurriculum(curriculum, course.id, -1); }} />
          <IconButton icon={ArrowDown} label="Move down" onClick={(e) => { e.stopPropagation(); moveCourseInCurriculum(curriculum, course.id, 1); }} />
          <IconButton icon={Trash2} label="Remove from curriculum" accent="red"
            onClick={(e) => {
              e.stopPropagation();
              patchIn('curricula', curriculum.id, { courseIds: (curriculum.courseIds || []).filter(id => id !== course.id) });
            }} />
        </>
      }
    />
  );
}

function moveCourseInCurriculum(curriculum, courseId, dir) {
  const ids = [...(curriculum.courseIds || [])];
  const i = ids.indexOf(courseId);
  const target = i + dir;
  if (i < 0 || target < 0 || target >= ids.length) return;
  ids.splice(i, 1);
  ids.splice(target, 0, courseId);
  patchIn('curricula', curriculum.id, { courseIds: ids });
}

function CoverageMatrix({ curriculum, courses }) {
  const { t, a } = useTheme();
  const ok = a('emerald');
  const competencies = curriculum.competencies || [];
  const uncovered = competencies.filter(cmp => !(cmp.courseIds || []).some(id => courses.some(c => c.id === id)));

  return (
    <Card className="overflow-hidden">
      <div className={cx(DENSITY.sectionPad, 'flex items-center justify-between gap-3 border-b', t.borderLight)}>
        <div className="flex items-center gap-2 min-w-0">
          <IconTile icon={Target} accent="indigo" size="sm" />
          <span className={cx('text-sm font-medium', t.text)}>{competencies.length} competencies</span>
        </div>
        {uncovered.length
          ? <Chip accent="red" icon={TriangleAlert}>{uncovered.length} not covered</Chip>
          : <Chip accent="emerald" icon={CircleCheck}>Fully covered</Chip>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[44rem]">
          <thead>
            <tr className={cx('border-b', t.border)}>
              <th className={cx('px-3 py-2 font-semibold sticky left-0', t.textMuted, t.bgCard)}>Competency</th>
              {courses.map(c => (
                <th key={c.id} className={cx('px-3 py-2 font-semibold whitespace-nowrap', t.textMuted)}>
                  {shortTitle(c.title)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {competencies.map(cmp => {
              const covered = courses.filter(c => (cmp.courseIds || []).includes(c.id));
              return (
                <tr key={cmp.id} className={cx('border-b last:border-0', t.borderLight)}>
                  <td className={cx('px-3 py-2 sticky left-0', t.bgCard)}>
                    <span className={cx('flex items-center gap-1.5 font-medium', t.text)}>
                      {cmp.label}
                      {!covered.length && <Chip accent="red" icon={TriangleAlert}>no course covers this</Chip>}
                    </span>
                    <span className={cx('block text-[11px]', t.textMuted)}>{cmp.detail}</span>
                  </td>
                  {courses.map(c => {
                    const hit = (cmp.courseIds || []).includes(c.id);
                    return (
                      <td key={c.id} className="px-3 py-2">
                        {hit
                          ? <span className={cx('inline-flex items-center justify-center w-5 h-5 rounded-full', ok.softStrong)}>
                              <Check size={ICON.sm} className={ok.fg} />
                            </span>
                          : <span className={cx('text-xs', t.textMuted)}>·</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TeamRow({ person, record, curriculum, courseIndex }) {
  const { t } = useTheme();
  const courses = (curriculum.courseIds || []).map(id => courseIndex.get(id)).filter(Boolean);
  const enrolled = record?.enrollments || [];
  const doneCourses = courses.filter(c => enrolled.some(e => e.courseId === c.id && isDone(e)));
  const pct = courses.length ? Math.round((doneCourses.length / courses.length) * 100) : 0;
  const missing = courses.filter(c => !enrolled.some(e => e.courseId === c.id));

  return (
    <ListRow
      accent={person.kind === 'contact' ? ENTITIES.contact.hue : ENTITIES.enrollment.hue}
      icon={person.kind === 'contact' ? Building2 : User}
      title={person.name}
      subtitle={[person.title, person.org].filter(Boolean).join(' · ')}
      alert={!!record?.overdue}
      meta={
        <>
          <span className={cx('text-xs tabular-nums', t.textMuted)}>{doneCourses.length}/{courses.length}</span>
          <span className="w-28 hidden @lg:block"><Meter value={pct} accent={pct === 100 ? 'emerald' : 'indigo'} /></span>
          {record?.overdue && <StatusPill status="overdue" />}
          {!record && <StatusPill status="not_started" />}
          {record?.complete && <StatusPill status="passed" />}
        </>
      }
      actions={
        missing.length > 0 ? (
          <Button variant="soft" accent="indigo" size="xs" icon={Plus}
            onClick={() => assignCurriculum(person, curriculum, missing)}>
            Assign {missing.length}
          </Button>
        ) : null
      }
    />
  );
}

function assignCurriculum(person, curriculum, missingCourses) {
  const due = new Date(NOW.getTime() + (curriculum.targetDays || 30) * 86400000).toISOString().slice(0, 10);
  /* Assigned work has an author. Every seeded enrollment names one and the live
   * writer used to leave it null, so the one record that could answer "who put
   * this on me" was blank on exactly the rows a person could still ask about. */
  const assignedById = getState().currentUser?.id || null;
  for (const c of missingCourses) {
    addTo('enrollments', {
      id: uid('enr'),
      learnerId: person.id,
      learnerKind: person.kind === 'contact' ? 'contact' : 'employee',
      courseId: c.id,
      curriculumId: curriculum.id,
      assignedById,
      status: 'enrolled',
      assignedAt: todayISO(),
      startedAt: null,
      dueAt: due,
      completedAt: null,
      completedLessonIds: [],
      passedQuizIds: [],
      currentLessonId: null,
      score: null,
      attempts: 0,
      certified: false,
      certificateId: null,
    });
  }
}

/* ==================================================================== *
 * COURSES — list
 * ==================================================================== */

function CoursesList({ courses, kb, curricula, jobFunctions, enrollments, items, tabs }) {
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');
  const [newCourse, setNewCourse] = useState(false);

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const needle = query.trim().toLowerCase();
  const filtered = courses.filter(c => {
    if (!passes(filters.audience, c.audience)) return false;
    if (!passes(filters.jobFunction, c.jobFunction)) return false;
    if (!needle) return true;
    return `${c.title} ${c.summary}`.toLowerCase().includes(needle);
  });

  const FILTER_DEFS = useMemo(() => {
    const byAudience = optionCounts(courses, c => c.audience);
    const byJf = optionCounts(courses, c => c.jobFunction);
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
    <>
      <ModuleHeader
        icon={GraduationCap}
        module="learning"
        accent={ACCENT}
        title="Learning"
        subtitle={subsetLabel(filtered.length, courses.length,
          `${courses.length} courses · ${atoms.distinct} distinct atoms in use · ${atoms.reused} of them in more than one place`)}
        primary={
          <Button variant="grad" module="learning" icon={Plus} onClick={() => setNewCourse(true)}>
            New course
          </Button>
        }
        nav={tabs}
        filterBar={
          <FilterBar
            accent={ACCENT}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${courses.length} courses`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-4">
          <div className={DENSITY.rowGap}>
            {filtered.map(course => (
              <CourseRow key={course.id} course={course} kb={kb} curricula={curricula}
                jobFunctions={jobFunctions} enrollments={enrollments} items={items} courses={courses} />
            ))}
            {!filtered.length && (
              <EmptyState icon={BookMarked} title="No courses match"
                hint="Clearing a filter may bring courses back."
                action={<Button variant="soft" accent={ACCENT} onClick={clearFilters}>Clear filters</Button>} />
            )}
          </div>
        </div>
      </PageBody>

      <NewCourseModal open={newCourse} onClose={() => setNewCourse(false)} jobFunctions={jobFunctions} />
    </>
  );
}

function CourseRow({ course, kb, curricula, jobFunctions, enrollments, items, courses }) {
  const { t } = useTheme();
  const stats = authorOnce(course, kb, items, courses);
  const inCurricula = curricula.filter(c => (c.courseIds || []).includes(course.id));
  const enrolled = enrollments.filter(e => e.courseId === course.id);
  const jf = jobFunctions.find(j => j.id === course.jobFunction);

  return (
    <ListRow
      accent={ENTITIES.course.hue}
      icon={BookMarked}
      title={course.title}
      subtitle={`${(course.modules || []).length} modules · ${stats.total} lessons · ${fmtMinutes(minutesOf(course, kb))} · ${jf?.label || 'unassigned'}`}
      onClick={() => navigate('learning', 'courses', course.id)}
      meta={
        <>
          <Chip accent="blue" icon={Repeat2} title="Lessons that are also live help-centre content">
            {stats.helpLive.length}/{stats.total} also help centre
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

/* ==================================================================== *
 * COURSE BUILDER — two panes: outline left, editor right
 * ==================================================================== */

function CourseBuilder({ course, courses, kb, knowledge, items, curricula, jobFunctions, enrollments, dirIndex }) {
  const { t } = useTheme();
  const [selection, setSelection] = useState({ kind: null, moduleId: null, lessonId: null });
  const [collapsed, setCollapsed] = useState([]);
  const [picker, setPicker] = useState(null);         // moduleId
  const [questionFor, setQuestionFor] = useState(null); // moduleId
  const [confirm, setConfirm] = useState(null);        // { kind, id, name }
  const [preview, setPreview] = useState(null);        // { stepIndex }
  const drag = useRef(null);

  const stats = authorOnce(course, kb, items, courses);
  const inCurricula = curricula.filter(c => (c.courseIds || []).includes(course.id));
  const owner = dirIndex.get(course.ownerId);

  const selectedModule = selection.moduleId ? (course.modules || []).find(m => m.id === selection.moduleId) : null;
  const selectedAtom = selection.kind === 'lesson' ? kb.get(selection.lessonId) : null;

  const onDropLesson = (toModuleId, toIndex) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    relocateLesson(course, d.moduleId, d.lessonId, toModuleId, toIndex);
  };

  return (
    <>
      {/* Identity and the way back. The builder edits ONE course, so there is
          nothing here to search or filter. */}
      <ModuleHeader
        icon={BookMarked}
        module="learning"
        accent={ENTITIES.course.hue}
        title={course.title}
        subtitle={[
          course.summary,
          `${(course.modules || []).length} modules`,
          `${stats.total} lessons`,
          fmtMinutes(minutesOf(course, kb)),
        ].filter(Boolean).join(' · ')}
        actions={
          <>
            <Button variant="outline" icon={ArrowLeft} onClick={() => navigate('learning', 'courses')}>
              All courses
            </Button>
            <Button variant="soft" accent="blue" icon={Eye} onClick={() => setPreview({ stepIndex: 0 })}>
              Preview
            </Button>
            <IconButton icon={Trash2} label="Delete course" accent="red"
              onClick={() => setConfirm({ kind: 'course', id: course.id, name: course.title })} />
          </>
        }
      />

      <PageBody width="max-w-7xl">
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <EntityTag kind="course" />
            <StatusPill status={course.status} />
            <Chip accent={AUDIENCE_HUE[course.audience]}>{AUDIENCE_LABEL[course.audience]}</Chip>
            <span className={cx('text-[11px]', t.textMuted)}>v{course.version}</span>
            {owner && <Chip accent="gray" icon={User}>{owner.name}</Chip>}
            <ChipGroup accent="indigo" icon={GraduationCap} max={2} items={inCurricula} render={(x) => x.name}
              empty={<Chip accent="amber" icon={CircleAlert}>Not in any curriculum</Chip>} />
          </div>

          {stats.unpublished.length > 0 && (
            <Banner accent="amber" icon={TriangleAlert} title="Some lessons point at atoms that are not published">
              <ChipGroup accent="amber" icon={BookOpen} max={3} items={stats.unpublished}
                render={(id) => kb.get(id)?.title || id} />
            </Banner>
          )}

          <div className="@container">
            <div className="grid gap-3 items-start @4xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
              {/* ---------------- OUTLINE ---------------- */}
              <Card className="overflow-hidden">
                <div className={cx(DENSITY.sectionPad, 'flex items-center justify-between gap-2 border-b', t.borderLight)}>
                  <div className="flex items-center gap-2 min-w-0">
                    <IconTile icon={Layers} accent={ENTITIES.courseModule.hue} size="sm" />
                    <div className="min-w-0">
                      <p className={cx('text-sm font-medium', t.text)}>Outline</p>
                      <p className={cx('text-[11px]', t.textMuted)}>
                        {(course.modules || []).length} modules · {stats.total} lessons · {fmtMinutes(minutesOf(course, kb))}
                      </p>
                    </div>
                  </div>
                  <IconButton icon={Plus} label="Add module" accent="indigo"
                    onClick={() => { const id = appendModule(course); setSelection({ kind: 'module', moduleId: id, lessonId: null }); }} />
                </div>

                <div className="p-2 space-y-2">
                  {(course.modules || []).map((m, mi) => (
                    <ModuleGroup
                      key={m.id}
                      course={course}
                      module={m}
                      index={mi}
                      kb={kb}
                      courses={courses}
                      items={items}
                      collapsed={collapsed.includes(m.id)}
                      onToggle={() => setCollapsed(list => list.includes(m.id) ? list.filter(x => x !== m.id) : [...list, m.id])}
                      selection={selection}
                      onSelect={setSelection}
                      onAddLesson={() => setPicker(m.id)}
                      onDeleteModule={() => setConfirm({ kind: 'module', id: m.id, name: m.title })}
                      drag={drag}
                      onDropLesson={onDropLesson}
                    />
                  ))}
                  {!(course.modules || []).length && (
                    <EmptyState icon={Layers} title="No modules yet"
                      action={<Button variant="solid" accent="indigo" size="sm" icon={Plus}
                        onClick={() => appendModule(course)}>Add module</Button>} />
                  )}
                </div>

                <div className={cx('px-3 py-2 border-t text-[11px]', t.borderLight, t.textMuted)}>
                  Drag a lesson between modules, or use the arrows.
                </div>
              </Card>

              {/* ---------------- EDITOR ----------------
                  Its own container, so the field grids inside condense off the
                  PANE's width rather than the whole builder's. */}
              <div className="space-y-3 @container">
                <AuthorOncePanel course={course} stats={stats} kb={kb} items={items} courses={courses} />

                {selection.kind === 'lesson' && selectedAtom && (
                  <LessonEditor
                    course={course} atom={selectedAtom} moduleId={selection.moduleId}
                    courses={courses} items={items} kb={kb}
                    onClear={() => setSelection({ kind: null, moduleId: null, lessonId: null })}
                    onPreview={() => {
                      const steps = stepsOf(course);
                      const i = steps.findIndex(s => s.kind === 'lesson' && s.lessonId === selectedAtom.id);
                      setPreview({ stepIndex: Math.max(0, i) });
                    }}
                  />
                )}

                {selection.kind === 'module' && selectedModule && (
                  <ModuleEditor
                    course={course} module={selectedModule} kb={kb}
                    onClear={() => setSelection({ kind: null, moduleId: null, lessonId: null })}
                    onAddQuestion={() => setQuestionFor(selectedModule.id)}
                  />
                )}

                {!selection.kind && (
                  <CourseSettings course={course} kb={kb} jobFunctions={jobFunctions} enrollments={enrollments} />
                )}
              </div>
            </div>
          </div>
        </div>
      </PageBody>

      <LessonPicker
        open={!!picker}
        onClose={() => setPicker(null)}
        course={course}
        moduleId={picker}
        knowledge={knowledge}
        courses={courses}
        items={items}
      />

      <QuestionModal
        open={!!questionFor}
        onClose={() => setQuestionFor(null)}
        course={course}
        moduleId={questionFor}
      />

      <ConfirmDelete
        open={!!confirm}
        name={confirm?.name || ''}
        kind={confirm?.kind === 'course' ? 'course' : 'module'}
        cascadeNote={confirm?.kind === 'course'
          ? 'Enrollments on this course are deleted with it. The knowledge atoms it referenced are untouched.'
          : 'The module and its quiz are removed. The knowledge atoms its lessons referenced are untouched.'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm.kind === 'course') {
            for (const e of enrollments.filter(x => x.courseId === course.id)) removeFrom('enrollments', e.id);
            removeFrom('courses', course.id);
            navigate('learning', 'courses');
          } else {
            deleteModule(course, confirm.id);
            setSelection({ kind: null, moduleId: null, lessonId: null });
          }
          setConfirm(null);
        }}
      />

      {preview && (
        <LessonPlayer
          open
          onClose={() => setPreview(null)}
          course={course}
          enrollment={null}
          kb={kb}
          startStepIndex={preview.stepIndex}
        />
      )}
    </>
  );
}

function ModuleGroup({
  course, module, index, kb, courses, items, collapsed, onToggle, selection, onSelect,
  onAddLesson, onDeleteModule, drag, onDropLesson,
}) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.courseModule.hue);
  const mins = (module.lessonIds || []).reduce((n, id) => n + (kb.get(id)?.minutes || 0), 0);
  const active = selection.kind === 'module' && selection.moduleId === module.id;

  const onOver = (e) => { e.preventDefault(); };

  return (
    <div
      className={cx('rounded-lg border', active ? cx(c.soft, c.borderStrong) : cx(t.bgCard, t.borderLight))}
      onDragOver={onOver}
      onDrop={(e) => { e.preventDefault(); onDropLesson(module.id, null); }}
    >
      <div className="flex items-center gap-1 px-2 py-1.5">
        <IconButton
          icon={collapsed ? ChevronRight : ChevronDown}
          label={collapsed ? 'Expand module' : 'Collapse module'}
          onClick={onToggle}
        />
        <button
          onClick={() => onSelect({ kind: 'module', moduleId: module.id, lessonId: null })}
          className="flex-1 min-w-0 text-left"
        >
          <span className={cx('block text-sm font-medium truncate', t.text)}>{index + 1}. {module.title}</span>
          <span className={cx('block text-[11px] truncate', t.textMuted)}>
            {(module.lessonIds || []).length} lessons · {fmtMinutes(mins)}{module.quiz ? ' · quiz' : ''}
          </span>
        </button>
        {module.quiz && <ListChecks size={ICON.base} className={a(ENTITIES.quiz.hue).fg} />}
        <IconButton icon={ArrowUp} label="Move module up" onClick={() => nudgeModule(course, module.id, -1)} />
        <IconButton icon={ArrowDown} label="Move module down" onClick={() => nudgeModule(course, module.id, 1)} />
        <IconButton icon={Trash2} label="Delete module" accent="red" onClick={onDeleteModule} />
      </div>

      {!collapsed && (
        <div className="px-2 pb-2 space-y-1">
          {(module.lessonIds || []).map((id, li) => (
            <LessonRow
              key={id}
              course={course}
              moduleId={module.id}
              lessonId={id}
              index={li}
              atom={kb.get(id)}
              courses={courses}
              items={items}
              selected={selection.kind === 'lesson' && selection.lessonId === id && selection.moduleId === module.id}
              onSelect={() => onSelect({ kind: 'lesson', moduleId: module.id, lessonId: id })}
              drag={drag}
              onDropLesson={onDropLesson}
            />
          ))}
          <button
            onClick={onAddLesson}
            className={cx('w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed text-xs',
              t.borderLight, t.textMuted, t.bgHover)}
          >
            <Plus size={ICON.sm} /> Add lesson from knowledge
          </button>
        </div>
      )}
    </div>
  );
}

function LessonRow({ course, moduleId, lessonId, index, atom, courses, items, selected, onSelect, drag, onDropLesson }) {
  const { t, a } = useTheme();
  const c = a(ENTITIES.lesson.hue);
  const meta = formatMeta(atom);
  const usage = usageOf(lessonId, courses, items, course.id);
  const reused = usage.courses.length + usage.items.length;
  const prereqs = (course.lessonPrereqs || {})[lessonId] || [];

  return (
    <div
      draggable
      onDragStart={() => { drag.current = { moduleId, lessonId }; }}
      onDragEnd={() => { drag.current = null; }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDropLesson(moduleId, index); }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onSelect(); }}
      className={cx('group flex items-center gap-1.5 px-1.5 py-1.5 rounded-lg border cursor-grab active:cursor-grabbing',
        selected ? cx(c.soft, c.borderStrong) : cx('border-transparent', t.bgHover))}
    >
      <GripVertical size={ICON.sm} className={cx('flex-shrink-0', t.textMuted)} />
      <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0', c.rail)} />
      <meta.icon size={ICON.base} className={cx('flex-shrink-0', a(meta.hue).fg)} />
      <div className="flex-1 min-w-0">
        <span className={cx('block text-xs font-medium truncate', t.text)}>{atom?.title || lessonId}</span>
        <span className={cx('flex items-center gap-1.5 text-[10px]', t.textMuted)}>
          <span>{atom?.minutes || 0}m</span>
          {atom?.check?.length > 0 && <span>· {atom.check.length} check</span>}
          {prereqs.length > 0 && <span className="inline-flex items-center gap-0.5"><Lock size={9} />{prereqs.length}</span>}
          {atom && atom.status !== 'published' && <span className={a('amber').fg}>· {atom.status}</span>}
        </span>
      </div>
      {reused > 0 && (
        <span title={`Also used in ${reused} other place${reused === 1 ? '' : 's'}`}
          className={cx('flex-shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium',
            a('blue').soft, a('blue').fgOnSoft)}>
          <Repeat2 size={9} />{reused}
        </span>
      )}
      <span className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <IconButton icon={ArrowUp} label="Move up" size={ICON.sm}
          onClick={(e) => { e.stopPropagation(); nudgeLesson(course, moduleId, lessonId, -1); }} />
        <IconButton icon={ArrowDown} label="Move down" size={ICON.sm}
          onClick={(e) => { e.stopPropagation(); nudgeLesson(course, moduleId, lessonId, 1); }} />
        <IconButton icon={Trash2} label="Remove lesson" accent="red" size={ICON.sm}
          onClick={(e) => { e.stopPropagation(); dropLesson(course, moduleId, lessonId); }} />
      </span>
    </div>
  );
}

function AuthorOncePanel({ course, stats, kb, items, courses }) {
  const { t, a } = useTheme();
  const blue = a('blue');
  const pct = stats.total ? Math.round((stats.helpLive.length / stats.total) * 100) : 0;

  return (
    <Card className="overflow-hidden">
      <div className={cx(DENSITY.cardPad, 'flex items-start gap-3', blue.soft)}>
        <IconTile icon={Repeat2} accent="blue" size="lg" />
        <div className="flex-1 min-w-0">
          <p className={cx('text-sm font-semibold', t.text)}>
            {stats.helpLive.length} of {stats.total} lessons are also published help articles.
          </p>
          <div className="mt-2 max-w-xs"><Meter value={pct} accent="blue" /></div>
        </div>
      </div>
      <div className={cx('grid grid-cols-2 @xl:grid-cols-4 divide-x border-t', t.divide, t.borderLight)}>
        <div className="px-3 py-2">
          <p className={cx('text-lg font-semibold tabular-nums', t.text)}>{stats.helpLive.length}</p>
          <p className={cx('text-[11px]', t.textMuted)}>live help articles</p>
        </div>
        <div className="px-3 py-2">
          <p className={cx('text-lg font-semibold tabular-nums', t.text)}>{stats.shared.length}</p>
          <p className={cx('text-[11px]', t.textMuted)}>shared with other courses</p>
        </div>
        <div className="px-3 py-2">
          <p className={cx('text-lg font-semibold tabular-nums', t.text)}>{stats.external.length}</p>
          <p className={cx('text-[11px]', t.textMuted)}>customer-facing atoms</p>
        </div>
        <div className="px-3 py-2">
          <p className={cx('text-lg font-semibold tabular-nums', t.text)}>{stats.unpublished.length}</p>
          <p className={cx('text-[11px]', t.textMuted)}>not published yet</p>
        </div>
      </div>
    </Card>
  );
}

function CourseSettings({ course, kb, jobFunctions, enrollments }) {
  const { t } = useTheme();
  const mins = minutesOf(course, kb);
  const enrolled = enrollments.filter(e => e.courseId === course.id);
  const set = (patch) => patchIn('courses', course.id, { ...patch, updatedAt: nowISO() });

  return (
    <Panel icon={Settings2} accent="indigo" title="Course settings">
      <div className={cx(DENSITY.cardPad, 'space-y-4')}>
        <Field label="Title" required>
          <Input accent="indigo" value={course.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Summary">
          <Textarea accent="indigo" rows={2} value={course.summary} onChange={(e) => set({ summary: e.target.value })} />
        </Field>

        <Field label="Audience">
          <TileGroup
            value={course.audience}
            onChange={(v) => set({ audience: v })}
            columns={2}
            options={[
              { value: 'internal', label: 'Internal staff', icon: User, accent: 'violet', hint: 'Northwind employees' },
              { value: 'external', label: 'External customers', icon: Building2, accent: 'green', hint: 'Northwind Academy' },
            ]}
          />
        </Field>

        <div className="grid gap-3 @xl:grid-cols-2">
          <Field label="Job function">
            <Select accent="indigo" value={course.jobFunction || ''} onChange={(e) => set({ jobFunction: e.target.value })}
              options={jobFunctions.map(j => ({ value: j.id, label: j.label }))} />
          </Field>
          <Field label="Status">
            <Select accent="indigo" value={course.status} onChange={(e) => set({ status: e.target.value })}
              options={[{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }, { value: 'archived', label: 'Archived' }]} />
          </Field>
        </div>

        <Field label="Estimated time">
          <div className={cx('flex items-center gap-2 rounded-lg px-3 py-2 border', t.bgSubtle, t.borderLight)}>
            <Clock size={ICON.base} className={t.textMuted} />
            <span className={cx('text-sm font-medium tabular-nums', t.text)}>{fmtMinutes(mins)}</span>
            <span className={cx('text-xs', t.textMuted)}>across {lessonCount(course)} lessons</span>
          </div>
        </Field>

        <Field label="Sequencing">
          <TileGroup
            value={course.sequencing}
            onChange={(v) => set({ sequencing: v })}
            columns={2}
            options={[
              { value: 'linear', label: 'Linear', icon: ArrowRight, accent: 'indigo', hint: 'in order' },
              { value: 'free', label: 'Free navigation', icon: Layers, accent: 'teal', hint: 'any order' },
            ]}
          />
        </Field>

        <div className="grid gap-3 @xl:grid-cols-2">
          <Field label="Passing score">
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
                  onChange={(e) => set({ certificateName: e.target.value })} />
              )}
            </div>
          </Field>
        </div>

        <Banner accent="blue" icon={Info}>
          {enrolled.length} people are enrolled.
        </Banner>
      </div>
    </Panel>
  );
}

function LessonEditor({ course, atom, moduleId, courses, items, kb, onClear, onPreview }) {
  const { t, a } = useTheme();
  const meta = formatMeta(atom);
  const usage = usageOf(atom.id, courses, items, course.id);
  const prereqs = (course.lessonPrereqs || {})[atom.id] || [];
  const unmigrated = (atom.prerequisiteIds || [])
    .filter(id => lessonIdsOf(course).includes(id) && !prereqs.includes(id));
  const module = (course.modules || []).find(m => m.id === moduleId);
  const before = [];
  for (const m of course.modules || []) {
    for (const id of m.lessonIds || []) {
      if (id === atom.id) break;
      before.push(id);
    }
    if ((m.lessonIds || []).includes(atom.id)) break;
  }

  return (
    <Panel
      icon={meta.icon}
      accent={ENTITIES.lesson.hue}
      title={atom.title}
      subtitle={`Lesson in ${module?.title || 'this course'} · ${meta.label} · ${atom.minutes || 0} min`}
      action={
        <div className="flex items-center gap-1">
          <Button variant="soft" accent="blue" size="xs" icon={Play} onClick={onPreview}>Play</Button>
          <Button variant="outline" size="xs" icon={BookOpen}
            onClick={() => navigate('knowledge', 'all', atom.id)}>Library</Button>
          <IconButton icon={ChevronRight} label="Back to course settings" onClick={onClear} />
        </div>
      }
    >
      <div className={cx(DENSITY.cardPad, 'space-y-4')}>
        <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
          <Fact label="Format" value={meta.label} />
          <Fact label="Audience" value={AUDIENCE_LABEL[atom.audience]} />
          <Fact label="Minutes" value={atom.minutes || 0} />
          <Fact label="Status" value={atom.status} />
        </div>

        {atom.objective && (
          <div>
            <GroupLabel>Objective</GroupLabel>
            <p className={cx('text-sm mt-1', t.textSecondary)}>{atom.objective}</p>
          </div>
        )}

        <div>
          <GroupLabel>Already in use</GroupLabel>
          <div className="mt-1.5 space-y-1.5">
            {usage.courses.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cx('text-xs', t.textMuted)}>Also in course</span>
                <ChipGroup accent="indigo" icon={BookMarked} max={3} items={usage.courses} render={(x) => shortTitle(x.title)} />
              </div>
            )}
            {usage.items.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cx('text-xs', t.textMuted)}>Also on catalog item</span>
                <ChipGroup accent="emerald" icon={Package} max={3} items={usage.items} render={(x) => x.name} />
              </div>
            )}
            {!usage.courses.length && !usage.items.length && (
              <p className={cx('text-xs', t.textMuted)}>Only used here so far.</p>
            )}
          </div>
        </div>

        <Field label="Prerequisites" hint="Lessons earlier in this course that must be finished first.">
          <div className="space-y-1.5">
            {before.length === 0 && <p className={cx('text-xs', t.textMuted)}>Nothing precedes this lesson in the outline.</p>}
            {/* The gate reads THIS list and nothing else. The atom's own
                `prerequisiteIds` is the older, course-blind key and is
                consulted nowhere — where it names a lesson this course also
                carries, the placement has to say so itself. */}
            {unmigrated.length > 0 && (
              <p className={cx('text-[11px]', t.textMuted)}>
                On the atom, not on this placement: {unmigrated.map(id => kb.get(id)?.title || id).join(', ')}
              </p>
            )}
            {before.map(id => (
              <Checkbox
                key={id}
                accent="blue"
                checked={prereqs.includes(id)}
                onChange={(v) => setPrereqs(course, atom.id, v ? [...prereqs, id] : prereqs.filter(x => x !== id))}
                label={kb.get(id)?.title || id}
                hint={`${kb.get(id)?.minutes || 0} min · ${formatMeta(kb.get(id)).label}`}
              />
            ))}
          </div>
        </Field>

        <div>
          <div className="flex items-center justify-between gap-2">
            <GroupLabel>Knowledge check on the atom</GroupLabel>
            <Chip accent={ENTITIES.quiz.hue} icon={ListChecks}>{(atom.check || []).length} questions</Chip>
          </div>
          {(atom.check || []).length === 0 ? (
            <p className={cx('text-xs mt-1', t.textMuted)}>This atom carries no check.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {atom.check.map(q => <QuestionCard key={q.id} question={q} />)}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

function QuestionCard({ question, onRemove }) {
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
        <Chip accent="gray">{question.type}</Chip>
        {onRemove && <IconButton icon={Trash2} label="Remove question" accent="red" size={ICON.sm} onClick={onRemove} />}
      </div>
    </div>
  );
}

function ModuleEditor({ course, module, kb, onClear, onAddQuestion }) {
  const { t } = useTheme();
  const mins = (module.lessonIds || []).reduce((n, id) => n + (kb.get(id)?.minutes || 0), 0);

  return (
    <Panel
      icon={Layers}
      accent={ENTITIES.courseModule.hue}
      title={module.title}
      subtitle={`${(module.lessonIds || []).length} lessons · ${fmtMinutes(mins)}`}
      action={<IconButton icon={ChevronRight} label="Back to course settings" onClick={onClear} />}
    >
      <div className={cx(DENSITY.cardPad, 'space-y-4')}>
        <Field label="Module title" required>
          <Input accent="indigo" value={module.title}
            onChange={(e) => mapModules(course, module.id, m => ({ ...m, title: e.target.value }))} />
        </Field>
        <Field label="Summary" hint="One line on what this module gets the learner to.">
          <Textarea accent="indigo" rows={2} value={module.summary || ''}
            onChange={(e) => mapModules(course, module.id, m => ({ ...m, summary: e.target.value }))} />
        </Field>

        <div>
          <GroupLabel>Lessons in order</GroupLabel>
          <div className="mt-1.5 space-y-1">
            {(module.lessonIds || []).map((id, i) => {
              const atom = kb.get(id);
              const meta = formatMeta(atom);
              return (
                <div key={id} className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border', t.bgCard, t.borderLight)}>
                  <span className={cx('text-[11px] tabular-nums w-4', t.textMuted)}>{i + 1}</span>
                  <meta.icon size={ICON.sm} className={t.textMuted} />
                  <span className={cx('flex-1 text-xs truncate', t.text)}>{atom?.title || id}</span>
                  <span className={cx('text-[11px]', t.textMuted)}>{atom?.minutes || 0}m</span>
                </div>
              );
            })}
            {!(module.lessonIds || []).length && (
              <p className={cx('text-xs', t.textMuted)}>Empty module — add a lesson from the outline.</p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <GroupLabel>Module quiz</GroupLabel>
            <Toggle
              accent="amber"
              checked={!!module.quiz}
              onChange={(v) => setModuleQuiz(course, module.id, v
                ? { id: uid('quiz'), title: `${module.title} check`, passingScore: course.passingScore, questions: [] }
                : null)}
              label={module.quiz ? 'On' : 'Off'}
            />
          </div>
          {module.quiz && (
            <div className="space-y-2">
              <div className="grid gap-2 @xl:grid-cols-2">
                <Field label="Quiz title">
                  <Input accent="amber" value={module.quiz.title}
                    onChange={(e) => setModuleQuiz(course, module.id, { ...module.quiz, title: e.target.value })} />
                </Field>
                <Field label="Passing score" hint={`Course default is ${course.passingScore}%`}>
                  <Input accent="amber" type="number" min="0" max="100" value={module.quiz.passingScore}
                    onChange={(e) => setModuleQuiz(course, module.id, { ...module.quiz, passingScore: Number(e.target.value) })} />
                </Field>
              </div>
              {(module.quiz.questions || []).map(q => (
                <QuestionCard key={q.id} question={q}
                  onRemove={() => setModuleQuiz(course, module.id, {
                    ...module.quiz,
                    questions: module.quiz.questions.filter(x => x.id !== q.id),
                  })} />
              ))}
              <Button variant="soft" accent="amber" size="sm" icon={Plus} onClick={onAddQuestion}>Add question</Button>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

/* ==================================================================== *
 * Lesson picker — the reuse surface
 * ==================================================================== */

function LessonPicker({ open, onClose, course, moduleId, knowledge, courses, items }) {
  const { t, a } = useTheme();
  const [q, setQ] = useState('');
  const [format, setFormat] = useState('all');
  const [audience, setAudience] = useState('all');
  const [picked, setPicked] = useState([]);

  useEffect(() => { if (open) { setPicked([]); setQ(''); } }, [open, moduleId]);

  const already = new Set(lessonIdsOf(course));
  const rows = (knowledge || []).filter(k => {
    if (format !== 'all' && k.format !== format) return false;
    if (audience !== 'all' && k.audience !== audience && k.audience !== 'both') return false;
    if (q) {
      const hay = `${k.title} ${k.summary} ${(k.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const totalMinutes = picked.reduce((n, id) => n + ((knowledge.find(k => k.id === id)?.minutes) || 0), 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      accent={ENTITIES.lesson.hue}
      size="modalLg"
      icon={BookOpen}
      title="Add lessons from knowledge"
      footer={
        <>
          <span className={cx('text-sm', t.textMuted)}>
            {picked.length} selected · {fmtMinutes(totalMinutes)} added to the course estimate
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="solid" accent="indigo" icon={Plus} disabled={!picked.length}
              onClick={() => { addLessonsTo(course, moduleId, picked); onClose(); }}>
              Add {picked.length || ''} lesson{picked.length === 1 ? '' : 's'}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <SearchInput value={q} onChange={setQ} placeholder="Search titles, summaries and tags…" accent="blue" width="w-64" />
          <SubTabs value={format} onChange={setFormat} items={[
            { value: 'all', label: 'All', accent: 'blue' },
            { value: 'guide', label: 'Guides', icon: Layers, accent: 'purple' },
            { value: 'article', label: 'Articles', icon: BookOpen, accent: 'blue' },
          ]} />
          <SubTabs value={audience} onChange={setAudience} items={[
            { value: 'all', label: 'Any audience', accent: 'gray' },
            { value: 'internal', label: 'Internal', icon: User, accent: 'violet' },
            { value: 'external', label: 'Customer', icon: Building2, accent: 'green' },
          ]} />
        </div>

        <div className={DENSITY.rowGap}>
          {rows.map(k => (
            <PickerRow
              key={k.id}
              atom={k}
              inCourse={already.has(k.id)}
              picked={picked.includes(k.id)}
              onToggle={() => setPicked(list => list.includes(k.id) ? list.filter(x => x !== k.id) : [...list, k.id])}
              usage={usageOf(k.id, courses, items, course.id)}
            />
          ))}
          {!rows.length && <EmptyState icon={BookOpen} title="No atoms match" hint="Widen the filters." />}
        </div>
      </div>
    </Modal>
  );
}

function PickerRow({ atom, inCourse, picked, onToggle, usage }) {
  const { t, a } = useTheme();
  const meta = formatMeta(atom);
  const c = a(ENTITIES.lesson.hue);

  return (
    <div
      onClick={() => !inCourse && onToggle()}
      role="button"
      tabIndex={inCourse ? -1 : 0}
      onKeyDown={(e) => { if (e.key === 'Enter' && !inCourse) onToggle(); }}
      className={cx('flex items-start gap-3 rounded-lg border', DENSITY.rowPad,
        inCourse ? cx(t.bgSubtle, t.borderLight, 'opacity-70')
          : picked ? cx(c.soft, c.borderStrong, 'cursor-pointer')
            : cx(t.bgCard, t.borderLight, t.bgHover, 'cursor-pointer'))}
    >
      {/* stopPropagation so the checkbox and the row do not both toggle. */}
      <span className="mt-0.5" onClick={(e) => e.stopPropagation()}>
        <Checkbox accent="blue" checked={picked || inCourse} onChange={() => !inCourse && onToggle()} />
      </span>
      <meta.icon size={ICON.md} className={cx('flex-shrink-0 mt-0.5', a(meta.hue).fg)} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cx('text-sm font-medium', t.text)}>{atom.title}</span>
          <Chip accent={meta.hue}>{meta.label}</Chip>
          <Chip accent={AUDIENCE_HUE[atom.audience]}>{AUDIENCE_LABEL[atom.audience]}</Chip>
          <span className={cx('text-xs tabular-nums', t.textMuted)}>{atom.minutes || 0} min</span>
          {atom.status !== 'published' && <StatusPill status={atom.status} />}
          {(atom.check || []).length > 0 && (
            <Chip accent={ENTITIES.quiz.hue} icon={ListChecks}>{atom.check.length} check</Chip>
          )}
        </div>
        <p className={cx('text-xs mt-0.5', t.textMuted)}>{atom.summary}</p>
        <div className="mt-1 flex items-center gap-2 flex-wrap">
          {usage.courses.length > 0 && (
            <ChipGroup accent="indigo" icon={BookMarked} max={2} items={usage.courses}
              render={(x) => `also in ${shortTitle(x.title)}`} />
          )}
          {usage.items.length > 0 && (
            <ChipGroup accent="emerald" icon={Package} max={2} items={usage.items}
              render={(x) => `also on ${x.name}`} />
          )}
          {inCourse && <Chip accent="gray" icon={Check}>Already in this course</Chip>}
        </div>
      </div>
    </div>
  );
}

/* ==================================================================== *
 * Add a question to a module quiz
 * ==================================================================== */

function QuestionModal({ open, onClose, course, moduleId }) {
  const { t } = useTheme();
  const [type, setType] = useState('single');
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState([
    { id: 'o1', label: '', correct: true },
    { id: 'o2', label: '', correct: false },
    { id: 'o3', label: '', correct: false },
  ]);
  const [explanation, setExplanation] = useState('');
  const [boolCorrect, setBoolCorrect] = useState('o1');

  useEffect(() => {
    if (!open) return;
    setType('single'); setPrompt(''); setExplanation(''); setBoolCorrect('o1');
    setOptions([{ id: 'o1', label: '', correct: true }, { id: 'o2', label: '', correct: false }, { id: 'o3', label: '', correct: false }]);
  }, [open, moduleId]);

  const module = (course.modules || []).find(m => m.id === moduleId);
  const boolOptions = [
    { id: 'o1', label: 'True', correct: boolCorrect === 'o1' },
    { id: 'o2', label: 'False', correct: boolCorrect === 'o2' },
  ];
  const effective = type === 'boolean' ? boolOptions : options;
  const valid = prompt.trim() && effective.some(o => o.correct) && effective.every(o => o.label.trim());

  const commit = () => {
    if (!module?.quiz || !valid) return;
    setModuleQuiz(course, moduleId, {
      ...module.quiz,
      questions: [...(module.quiz.questions || []), {
        id: uid('q'), type, prompt: prompt.trim(), options: effective, explanation: explanation.trim() || undefined,
      }],
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      accent={ENTITIES.quiz.hue}
      size="modalMd"
      icon={ListChecks}
      title="Add a quiz question"
      subtitle={module ? `${module.title} · ${(module.quiz?.questions || []).length} questions so far` : ''}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>Mark at least one option correct.</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="solid" accent="amber" icon={Check} disabled={!valid} onClick={commit}>Add question</Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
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
          <Field label="Options" hint="Tick the correct answer or answers.">
            <div className="space-y-2">
              {options.map((o, i) => (
                <div key={o.id} className="flex items-center gap-2">
                  <Checkbox accent="amber" checked={o.correct}
                    onChange={(v) => setOptions(list => list.map((x, xi) => {
                      if (xi !== i) return type === 'single' ? { ...x, correct: false } : x;
                      return { ...x, correct: v };
                    }))} />
                  <Input accent="amber" value={o.label} placeholder={`Option ${i + 1}`}
                    onChange={(e) => setOptions(list => list.map((x, xi) => xi === i ? { ...x, label: e.target.value } : x))} />
                </div>
              ))}
              <Button variant="ghost" size="xs" icon={Plus}
                onClick={() => setOptions(list => [...list, { id: `o${list.length + 1}`, label: '', correct: false }])}>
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
      </div>
    </Modal>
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
      audience, jobFunction: jf, status: 'draft', ownerId: null, version: '0.1',
      updatedAt: nowISO(), sequencing: 'linear', passingScore: 80,
      certificate: false, lessonPrereqs: {},
      modules: [{ id: uid('mod'), title: 'Module 1', summary: '', lessonIds: [], quiz: null }],
    });
    onClose();
    navigate('learning', 'courses', id);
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
            <Button variant="grad" module="learning" icon={Plus} disabled={!title.trim()} onClick={create}>Create course</Button>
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

/* ==================================================================== *
 * LEARNERS
 * ==================================================================== */

function Learners({
  curricula, courses, courseIndex, kb, enrollments, lessonRecords, directory, contacts,
  jobFunctions, dirIndex, contactIndex, orgIndex, tabs,
}) {
  const { t } = useTheme();
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const reads = useMemo(() => readsBy(lessonRecords), [lessonRecords]);

  const everyone = useMemo(() => {
    const byLearner = new Map();
    for (const e of enrollments) {
      if (!byLearner.has(e.learnerId)) byLearner.set(e.learnerId, []);
      byLearner.get(e.learnerId).push(e);
    }
    return [...byLearner.entries()]
      .map(([id, list]) => ({ person: personRecord(id, dirIndex, contactIndex, orgIndex), enrollments: list }))
      .sort((a, b) => a.person.name.localeCompare(b.person.name));
  }, [enrollments, dirIndex, contactIndex, orgIndex]);

  const needle = query.trim().toLowerCase();
  const rows = everyone.filter(r => {
    if (!passes(filters.jobFunction, r.person.jobFunction)) return false;
    if (!passes(filters.course, r.enrollments.map(e => e.courseId))) return false;
    if (!passes(filters.progress, progressStates(r.enrollments, courseIndex, reads))) return false;
    if (!needle) return true;
    return [r.person.name, r.person.title, r.person.org].filter(Boolean).join(' ').toLowerCase().includes(needle);
  });

  const FILTER_DEFS = useMemo(() => {
    const byJf = optionCounts(everyone, r => r.person.jobFunction);
    const byCourse = optionCounts(everyone, r => [...new Set(r.enrollments.map(e => e.courseId))]);
    const byProgress = optionCounts(everyone, r => progressStates(r.enrollments, courseIndex, reads));
    return [
      {
        id: 'jobFunction', label: 'Job function', icon: Target,
        options: jobFunctions.map(j => ({ value: j.id, label: j.label, count: byJf.get(j.id) || 0 })),
      },
      {
        id: 'course', label: 'Course', icon: BookMarked,
        options: courses.map(c => ({ value: c.id, label: shortTitle(c.title), count: byCourse.get(c.id) || 0 })),
      },
      {
        id: 'progress', label: 'Progress', icon: CircleCheck,
        options: PROGRESS_OPTIONS.map(o => ({ ...o, count: byProgress.get(o.value) || 0 })),
      },
    ];
  }, [everyone, jobFunctions, courses, courseIndex, reads]);

  const overdueCount = rows.reduce((n, r) => n + r.enrollments.filter(isOverdue).length, 0);
  const certCount = rows.reduce((n, r) => n + r.enrollments.filter(e => e.certified).length, 0);
  /* The number the module exists to be able to state: lessons that count
   * because somebody read the atom somewhere other than the course player. */
  const offCourse = rows.reduce((n, r) => n + r.enrollments.reduce((m, e) => {
    const by = creditOf(e, courseIndex.get(e.courseId), reads).bySource;
    return m + by.deflection + by.agent_context;
  }, 0), 0);

  return (
    <>
      <ModuleHeader
        icon={GraduationCap}
        module="learning"
        accent={ACCENT}
        title="Learning"
        subtitle={subsetLabel(rows.length, everyone.length,
          `${plural(everyone.length, 'person', 'people')} with at least one enrollment · ${overdueCount} overdue · ${plural(certCount, 'certificate', 'certificates')} issued`)}
        nav={tabs}
        filterBar={
          <FilterBar
            accent={ACCENT}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch value={query} onChange={setQuery} scope={`${everyone.length} learners`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody width="max-w-7xl">
        <div className="space-y-5 @container">
      <Section title="Curriculum readiness">
        <div className="grid gap-3 @2xl:grid-cols-3">
          {curricula.map(cur => (
            <RollupCard key={cur.id} curriculum={cur} courseIndex={courseIndex} enrollments={enrollments}
              directory={directory} contacts={contacts} jobFunctions={jobFunctions} />
          ))}
        </div>
      </Section>

      <Section title="Learners" hint={`${plural(rows.length, 'person', 'people')} with at least one enrollment · ${overdueCount} overdue · ${plural(certCount, 'certificate', 'certificates')} issued · ${offCourse} lessons credited from a read outside a course`}>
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
                {rows.map(r => (
                  <LearnerRows
                    key={r.person.id}
                    row={r}
                    courseIndex={courseIndex}
                    reads={reads}
                    dirIndex={dirIndex}
                    contactIndex={contactIndex}
                    orgIndex={orgIndex}
                    expanded={expanded === r.person.id}
                    onToggle={() => setExpanded(x => x === r.person.id ? null : r.person.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && (
            <EmptyState icon={Users} title="Nobody matches"
              hint="Clearing a filter may bring people back."
              action={<Button variant="soft" accent={ACCENT} onClick={clearFilters}>Clear filters</Button>} />
          )}
        </Card>
      </Section>
        </div>
      </PageBody>
    </>
  );
}

function RollupCard({ curriculum, courseIndex, enrollments, directory, contacts, jobFunctions }) {
  const { t } = useTheme();
  const jf = jobFunctions.find(j => j.id === curriculum.jobFunction);
  const roster = curriculum.audience === 'external'
    ? contacts
    : directory.filter(p => p.jobFunction === curriculum.jobFunction);
  const ids = curriculum.courseIds || [];
  const learners = learnersFor(curriculum, enrollments);
  const index = new Map(learners.map(l => [l.id, l]));
  const complete = roster.filter(p => index.get(p.id)?.complete).length;
  const started = roster.filter(p => index.get(p.id) && !index.get(p.id).complete).length;
  const pct = roster.length ? Math.round((complete / roster.length) * 100) : 0;

  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-2')}>
      <div className="flex items-center gap-2 min-w-0">
        <IconTile icon={GraduationCap} accent={ENTITIES.curriculum.hue} size="sm" />
        <div className="min-w-0 flex-1">
          <button onClick={() => navigate('learning', 'curricula', curriculum.id)}
            className={cx('text-sm font-medium truncate block text-left hover:underline', t.text)}>
            {curriculum.name}
          </button>
          <p className={cx('text-[11px] truncate', t.textMuted)}>
            {jf?.label} · {plural(ids.length, 'course', 'courses')} · {plural(roster.length, 'person', 'people')}
          </p>
        </div>
      </div>
      <Meter value={pct} accent={pct >= 75 ? 'emerald' : pct >= 40 ? 'amber' : 'red'} />
      <div className="flex items-center gap-2 flex-wrap">
        <Chip accent="emerald" icon={ShieldCheck}>{complete} complete</Chip>
        <Chip accent="amber">{started} in progress</Chip>
        <Chip accent="gray">{Math.max(0, roster.length - complete - started)} not started</Chip>
      </div>
    </Card>
  );
}

function LearnerRows({ row, courseIndex, reads, dirIndex, contactIndex, orgIndex, expanded, onToggle }) {
  const { t } = useTheme();
  const { person, enrollments } = row;
  const courses = enrollments.map(e => courseIndex.get(e.courseId)).filter(Boolean);
  const pcts = enrollments.map(e => progressOf(e, courseIndex.get(e.courseId), reads));
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;
  const overdue = enrollments.filter(isOverdue);
  const lastDone = enrollments.filter(e => e.completedAt).map(e => e.completedAt).sort().pop();

  return (
    <>
      <tr className={cx('border-b', t.borderLight, t.bgHover, 'cursor-pointer')} onClick={onToggle}>
        <td className="px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar name={person.name} size="md" />
            <div className="min-w-0">
              <span className={cx('block text-sm font-medium truncate', t.text)}>{person.name}</span>
              <span className={cx('block text-[11px] truncate', t.textMuted)}>
                {[person.title, person.org].filter(Boolean).join(' · ')}
              </span>
            </div>
            {person.kind === 'contact' && <Chip accent={ENTITIES.contact.hue} icon={Building2}>Customer</Chip>}
          </div>
        </td>
        <td className="px-3 py-2">
          <ChipGroup accent="indigo" icon={BookMarked} max={2} items={courses} render={(c) => shortTitle(c.title)} />
        </td>
        <td className="px-3 py-2 w-40"><Meter value={avg} accent={avg === 100 ? 'emerald' : 'indigo'} /></td>
        <td className="px-3 py-2">
          {overdue.length ? <StatusPill status="overdue" /> : <span className={cx('text-xs', t.textMuted)}>—</span>}
        </td>
        <td className={cx('px-3 py-2 text-xs whitespace-nowrap', t.textSecondary)}>{fmtDate(lastDone)}</td>
        <td className="px-3 py-2">
          {expanded ? <ChevronDown size={ICON.base} className={t.textMuted} /> : <ChevronRight size={ICON.base} className={t.textMuted} />}
        </td>
      </tr>
      {expanded && (
        <tr className={cx('border-b', t.borderLight)}>
          <td colSpan={6} className={cx('px-3 py-3', t.bgSubtle)}>
            <div className={DENSITY.rowGap}>
              {enrollments.map(e => {
                const course = courseIndex.get(e.courseId);
                if (!course) return null;
                const credit = creditOf(e, course, reads);
                const pct = progressOf(e, course, reads);
                const due = daysFromNow(e.dueAt);
                const assigner = e.assignedById
                  ? personRecord(e.assignedById, dirIndex, contactIndex, orgIndex).name
                  : null;
                return (
                  <ListRow
                    key={e.id}
                    accent={ENTITIES.enrollment.hue}
                    icon={BookMarked}
                    title={course.title}
                    /* Where the credit came from, not just how much of it there
                     * is: an atom read in the help centre counts toward the
                     * course it is a lesson in, and the row has to say so. */
                    subtitle={`${credit.credited.size} of ${credit.total} lessons · ${creditLine(credit)} · assigned ${fmtDate(e.assignedAt)}${assigner ? ` by ${assigner}` : ''}${e.dueAt ? ` · due ${fmtDate(e.dueAt)}` : ''}`}
                    onClick={() => navigate('learning', 'courses', course.id)}
                    meta={
                      <>
                        <span className="w-24"><Meter value={pct} accent={pct === 100 ? 'emerald' : 'indigo'} showValue={false} /></span>
                        <span className={cx('text-xs tabular-nums w-9 text-right', t.textMuted)}>{pct}%</span>
                        {e.score != null && <Chip accent="gray">{e.score}%</Chip>}
                        {e.certified && <Chip accent={ENTITIES.certificate.hue} icon={Award}>{course.certificateName || 'Certified'}</Chip>}
                        {isOverdue(e) && <Chip accent="red" icon={CalendarClock}>{Math.abs(due)}d late</Chip>}
                        <StatusPill status={enrollmentStatus(e)} />
                      </>
                    }
                  />
                );
              })}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/* ==================================================================== *
 * MY LEARNING
 * ==================================================================== */

function MyLearning({
  currentUser, enrollments, lessonRecords, courseIndex, curricula, kb, directory, contacts,
  dirIndex, contactIndex, orgIndex, tabs,
}) {
  const { t } = useTheme();
  // The demo's live learner is Sam, twelve days into the Support Agent
  // curriculum. That is a deliberate default and the banner below says so —
  // switching back to the signed-in user is one click.
  const demoLearnerId = USR.SAM;
  const [viewerId, setViewerId] = useState(demoLearnerId);
  const [menu, setMenu] = useState(false);
  const [player, setPlayer] = useState(null);   // { enrollmentId, stepIndex }
  const [query, setQuery] = useState('');

  const reads = useMemo(() => readsBy(lessonRecords), [lessonRecords]);
  const viewer = personRecord(viewerId, dirIndex, contactIndex, orgIndex);
  /* `mine` is everything assigned to the viewer; `shown` is what survives the
   * in-page search. The curriculum meter and the resume card read `mine` on
   * purpose — a progress figure that moved when you searched would be a figure
   * nobody could trust. Only the two lists follow the search. */
  const mine = enrollments.filter(e => e.learnerId === viewerId);
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? mine.filter(e => (courseIndex.get(e.courseId)?.title || '').toLowerCase().includes(needle))
    : mine;
  const active = shown.filter(e => !isDone(e));
  const done = shown.filter(isDone);
  const outstanding = mine.filter(e => !isDone(e)).length;
  const learnerIds = [...new Set(enrollments.map(e => e.learnerId))];

  const curriculum = curricula.find(c => mine.some(e => e.curriculumId === c.id));
  const curCourses = curriculum ? (curriculum.courseIds || []).map(id => courseIndex.get(id)).filter(Boolean) : [];
  const curLessons = curCourses.reduce((n, c) => n + lessonCount(c), 0);
  const curDone = curCourses.reduce((n, c) => {
    const e = mine.find(x => x.courseId === c.id);
    return n + (e ? creditOf(e, c, reads).credited.size : 0);
  }, 0);

  const live = mine.filter(e => !isDone(e));
  const resume = live.find(e => creditOf(e, courseIndex.get(e.courseId), reads).credited.size > 0)
    || live[0] || null;
  const resumeCourse = resume ? courseIndex.get(resume.courseId) : null;

  const openPlayer = (enrollment, stepIndex) => setPlayer({ enrollmentId: enrollment.id, stepIndex });
  const playerEnrollment = player ? enrollments.find(e => e.id === player.enrollmentId) : null;
  const playerCourse = playerEnrollment ? courseIndex.get(playerEnrollment.courseId) : null;

  return (
    <>
      <ModuleHeader
        icon={GraduationCap}
        module="learning"
        accent={ACCENT}
        title="Learning"
        subtitle={subsetLabel(shown.length, mine.length,
          `${viewer.name} · ${plural(outstanding, 'course', 'courses')} outstanding · ${mine.length - outstanding} finished`)}
        nav={tabs}
        /* One person's own enrollments are few enough that there is nothing
         * worth filtering by — but the search still belongs on the band with
         * the filters everywhere else, so the field is never re-found in a
         * different place from one tab to the next. */
        filterBar={
          <FilterBar
            accent={ACCENT}
            search={
              <ScopedSearch value={query} onChange={setQuery}
                scope={`${mine.length} enrollments`} accent={ACCENT} />
            }
          />
        }
      />

      <PageBody>
        <div className="space-y-5">
          <Card className={cx(DENSITY.cardPad, 'flex items-center gap-3 flex-wrap')}>
            <Avatar name={viewer.name} size="xl" />
            <div className="min-w-0 flex-1">
              <p className={cx('font-semibold', t.text)}>{viewer.name}</p>
              <p className={cx('text-xs', t.textMuted)}>{[viewer.title, viewer.org].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="relative">
              <FilterPill icon={Users} label="View as" active={menu} open={menu} onClick={() => setMenu(v => !v)} />
              <Menu open={menu} onClose={() => setMenu(false)} align="right" width="w-64">
                <MenuLabel>Learners with enrollments</MenuLabel>
                {learnerIds.map(id => {
                  const p = personRecord(id, dirIndex, contactIndex, orgIndex);
                  return (
                    <MenuItem key={id} icon={p.kind === 'contact' ? Building2 : User} accent="blue"
                      label={p.name} hint={[p.title, p.org].filter(Boolean).join(' · ')}
                      selected={id === viewerId}
                      onClick={() => { setViewerId(id); setMenu(false); }} />
                  );
                })}
              </Menu>
            </div>
          </Card>

          {curriculum && (
            <Card className={cx(DENSITY.cardPad, 'space-y-2')}>
              <div className="flex items-center gap-2 flex-wrap">
                <IconTile icon={GraduationCap} accent={ENTITIES.curriculum.hue} size="sm" />
                <span className={cx('text-sm font-medium', t.text)}>{curriculum.name}</span>
                <Chip accent="indigo">{curCourses.length} courses</Chip>
                {curriculum.certificate && <Chip accent={ENTITIES.certificate.hue} icon={Award}>{curriculum.certificateName}</Chip>}
              </div>
              <Meter value={curLessons ? (curDone / curLessons) * 100 : 0} accent="indigo" />
              <p className={cx('text-xs', t.textMuted)}>
                {curDone} of {curLessons} lessons across the whole curriculum ·{' '}
                {curCourses.filter(c => isDone(mine.find(e => e.courseId === c.id) || {})).length} of {curCourses.length} courses finished
              </p>
            </Card>
          )}

          {resume && resumeCourse && (
            <Card accent="blue" className="overflow-hidden">
              <div className={cx(DENSITY.cardPad, 'flex items-center gap-3 flex-wrap')}>
                <IconTile icon={Play} accent="blue" size="lg" />
                <div className="flex-1 min-w-0">
                  <GroupLabel>Pick up where you left off</GroupLabel>
                  <p className={cx('text-sm font-medium truncate', t.text)}>
                    {kb.get(resume.currentLessonId)?.title || resumeCourse.title}
                  </p>
                  <p className={cx('text-xs truncate', t.textMuted)}>
                    {resumeCourse.title} · {moduleOfLesson(resumeCourse, resume.currentLessonId)?.title || 'first module'}
                  </p>
                </div>
                <div className="w-40"><Meter value={progressOf(resume, resumeCourse, reads)} accent="blue" /></div>
                <Button variant="solid" accent="blue" icon={Play}
                  onClick={() => {
                    const steps = stepsOf(resumeCourse);
                    const credited = creditOf(resume, resumeCourse, reads).credited;
                    openPlayer(resume, nextOpenIndex(steps, resume, resumeCourse, kb, credited));
                  }}>
                  Resume
                </Button>
              </div>
            </Card>
          )}

          <Section title="In progress" hint={`${active.length} course${active.length === 1 ? '' : 's'} assigned and not finished`}>
            <div className={DENSITY.rowGap}>
              {active.map(e => (
                <EnrollmentCard key={e.id} enrollment={e} course={courseIndex.get(e.courseId)} kb={kb}
                  reads={reads}
                  assignedBy={e.assignedById
                    ? personRecord(e.assignedById, dirIndex, contactIndex, orgIndex).name
                    : null}
                  onPlay={(i) => openPlayer(e, i)} />
              ))}
              {!active.length && <EmptyState icon={CircleCheck} title="Nothing outstanding" />}
            </div>
          </Section>

          {done.length > 0 && (
            <Section title="Completed" hint={`${done.filter(e => e.certified).length} certificates`}>
              <div className={DENSITY.rowGap}>
                {done.map(e => {
                  const course = courseIndex.get(e.courseId);
                  if (!course) return null;
                  return (
                    <ListRow
                      key={e.id}
                      accent="emerald"
                      icon={CircleCheck}
                      title={course.title}
                      subtitle={`Completed ${fmtDate(e.completedAt)} · ${lessonCount(course)} lessons · ${e.attempts} attempt${e.attempts === 1 ? '' : 's'}`}
                      onClick={() => navigate('learning', 'courses', course.id)}
                      meta={
                        <>
                          {e.score != null && <Chip accent="gray">{e.score}%</Chip>}
                          {e.certified && <Chip accent={ENTITIES.certificate.hue} icon={Award}>{course.certificateName || 'Certified'}</Chip>}
                          <StatusPill status={enrollmentStatus(e)} />
                        </>
                      }
                    />
                  );
                })}
              </div>
            </Section>
          )}

        </div>
      </PageBody>

      {player && playerEnrollment && playerCourse && (
        <LessonPlayer
          open
          onClose={() => setPlayer(null)}
          course={playerCourse}
          enrollment={playerEnrollment}
          kb={kb}
          reads={reads}
          startStepIndex={player.stepIndex}
        />
      )}
    </>
  );
}

function EnrollmentCard({ enrollment, course, kb, reads, assignedBy, onPlay }) {
  const { t, a } = useTheme();
  if (!course) return null;
  const steps = stepsOf(course);
  const credit = creditOf(enrollment, course, reads);
  const pct = progressOf(enrollment, course, reads);
  const overdue = isOverdue(enrollment);
  const due = daysFromNow(enrollment.dueAt);
  const nextIndex = nextOpenIndex(steps, enrollment, course, kb, credit.credited);

  return (
    <Card accent={overdue ? 'red' : 'indigo'} className="overflow-hidden">
      <div className={cx(DENSITY.cardPad, 'flex items-start gap-3')}>
        <IconTile icon={BookMarked} accent={ENTITIES.course.hue} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cx('text-sm font-medium', t.text)}>{course.title}</span>
            <StatusPill status={enrollmentStatus(enrollment)} />
            {overdue && <Chip accent="red" icon={CalendarClock}>{Math.abs(due)} days late</Chip>}
            {!overdue && enrollment.dueAt && <Chip accent="gray" icon={CalendarClock}>due {fmtDate(enrollment.dueAt)}</Chip>}
            {assignedBy && <Chip accent="gray" icon={UserCheck}>Assigned by {assignedBy}</Chip>}
          </div>
          <p className={cx('text-xs mt-0.5', t.textMuted)}>{course.summary}</p>
          <div className="mt-2 flex items-center gap-3">
            <span className="flex-1 max-w-xs"><Meter value={pct} accent={overdue ? 'red' : 'indigo'} /></span>
            <span className={cx('text-[11px]', t.textMuted)}>
              {credit.credited.size} of {credit.total} lessons · {creditLine(credit)} · {fmtMinutes(minutesOf(course, kb))} total
            </span>
          </div>
        </div>
        <Button variant="solid" accent="blue" size="sm" icon={Play} onClick={() => onPlay(nextIndex)}>
          {credit.credited.size ? 'Continue' : 'Start'}
        </Button>
      </div>

      <div className={cx('border-t px-3 py-2 flex items-center gap-1.5 flex-wrap', t.borderLight, t.bgSubtle)}>
        {steps.map((s, i) => {
          const atom = s.kind === 'lesson' ? kb.get(s.lessonId) : null;
          const label = s.kind === 'lesson' ? (atom?.title || s.lessonId) : 'Module quiz';
          const finished = stepDone(s, enrollment, credit.credited);
          /* Which surface earned the tick. A lesson credited only because the
           * learner read it in the help centre wears the help centre's glyph,
           * so the strip never claims the course player did it. */
          const on = s.kind === 'lesson' ? credit.sources.get(s.lessonId) : null;
          const off = on && !on.has('course') ? (on.has('deflection') ? 'deflection' : 'agent_context') : null;
          const Done = off ? SOURCE_META[off].icon : Check;
          const hue = s.kind === 'quiz' ? ENTITIES.quiz.hue : ENTITIES.lesson.hue;
          const c = a(finished ? 'emerald' : hue);
          return (
            <button
              key={s.key}
              onClick={() => onPlay(i)}
              title={on ? `${label} — read ${[...on].map(x => SOURCE_META[x].label).join(', ')}` : label}
              className={cx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium max-w-[12rem]',
                finished ? cx(c.soft, c.fgOnSoft) : cx(t.bgCard, t.textMuted, 'border', t.borderLight))}
            >
              {finished ? <Done size={9} /> : (s.kind === 'quiz' ? <ListChecks size={9} /> : <BookOpen size={9} />)}
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/* ==================================================================== *
 * LESSON PLAYER
 *
 * Guides reuse the Stories presentation (segmented timer, one frame at a
 * time, auto-advance honouring prefers-reduced-motion via index.css).
 * Articles get a readable prose column. Both end in the atom's own check.
 * ==================================================================== */

function LessonPlayer({ open, onClose, course, enrollment, kb, reads, startStepIndex }) {
  const { t, a } = useTheme();
  const steps = useMemo(() => stepsOf(course), [course]);
  const [stepIndex, setStepIndex] = useState(startStepIndex || 0);
  const [slide, setSlide] = useState(0);
  const [phase, setPhase] = useState('content');
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStepIndex(startStepIndex || 0);
    setSlide(0); setPhase('content'); setAnswers({}); setResult(null); setPlaying(false);
  }, [startStepIndex, course.id]);

  const step = steps[stepIndex];
  const atom = step?.kind === 'lesson' ? kb.get(step.lessonId) : null;
  const module = (course.modules || []).find(m => m.id === step?.moduleId);
  const quiz = step?.kind === 'quiz' ? module?.quiz : null;
  const slides = atom?.format === 'guide' ? (atom.slides || []) : [];
  const questions = step?.kind === 'quiz' ? (quiz?.questions || []) : (atom?.check || []);
  const credit = useMemo(() => creditOf(enrollment, course, reads), [enrollment, course, reads]);
  const locked = enrollment && step ? lockReason(step, stepIndex, steps, enrollment, course, kb, credit.credited) : null;

  const doneCount = enrollment ? steps.filter(s => stepDone(s, enrollment, credit.credited)).length : 0;

  // Auto-advance for guide frames. Paused by default: motion is opt-in.
  useEffect(() => {
    if (!open || !playing || phase !== 'content' || !slides.length) return undefined;
    const secs = slides[slide]?.seconds || 0;
    if (!secs) return undefined;
    const id = setTimeout(() => {
      setSlide(i => (i + 1 < slides.length ? i + 1 : i));
      if (slide + 1 >= slides.length) setPlaying(false);
    }, secs * 1000);
    return () => clearTimeout(id);
  }, [open, playing, phase, slide, slides, stepIndex]);

  if (!step) {
    return (
      <Modal open={open} onClose={onClose} accent={ENTITIES.course.hue} size="modalMd" icon={BookMarked}
        title={course.title} subtitle="Nothing to play yet">
        <EmptyState icon={BookOpen} title="This course has no lessons"
          hint="Add lessons to a module from the outline." />
      </Modal>
    );
  }

  const goStep = (next) => {
    if (next < 0 || next >= steps.length) return;
    setStepIndex(next); setSlide(0); setPhase('content'); setAnswers({}); setResult(null); setPlaying(false);
  };

  const submit = () => {
    let correct = 0;
    for (const q of questions) {
      const picked = answers[q.id] || [];
      const right = (q.options || []).filter(o => o.correct).map(o => o.id).sort().join(',');
      if (picked.slice().sort().join(',') === right) correct += 1;
    }
    const score = questions.length ? Math.round((correct / questions.length) * 100) : 100;
    const bar = quiz?.passingScore ?? course.passingScore ?? 80;
    /* An attempt is counted whether it passed or not. "1 attempt" on a record
     * that took three is the same kind of lie as a score nobody earned. */
    if (enrollment && step.kind === 'quiz') {
      patchIn('enrollments', enrollment.id, { attempts: (enrollment.attempts || 0) + 1 });
    }
    setResult({ score, correct, total: questions.length, passed: score >= bar, bar });
  };

  const commit = (score) => {
    if (enrollment) {
      /* The read is recorded before the enrollment is patched: reading is the
       * event, completion is what the course does with it. */
      if (step.kind === 'lesson') recordRead(enrollment, course, step.lessonId);
      completeStep(enrollment, course, step, score, credit.credited);
    }
    if (stepIndex + 1 < steps.length) goStep(stepIndex + 1);
    else onClose();
  };

  const headerTitle = step.kind === 'quiz' ? (quiz?.title || 'Module quiz') : (atom?.title || step.lessonId);
  const accent = step.kind === 'quiz' ? ENTITIES.quiz.hue : ENTITIES.lesson.hue;
  const stepLabel = `${module?.title || 'Module'} · step ${stepIndex + 1} of ${steps.length}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      accent={accent}
      size="modalXl"
      className="@container"
      icon={step.kind === 'quiz' ? ListChecks : (atom?.format === 'guide' ? Layers : BookOpen)}
      title={headerTitle}
      subtitle={`${course.title} · ${stepLabel}${atom ? ` · ${atom.minutes || 0} min` : ''}`}
      footer={
        <>
          <div className="flex items-center gap-2 min-w-0">
            <Button variant="outline" size="sm" icon={ArrowLeft}
              disabled={phase === 'content' && stepIndex === 0 && slide === 0}
              onClick={() => {
                if (phase === 'check') { setPhase('content'); setResult(null); return; }
                if (slide > 0) { setSlide(i => i - 1); return; }
                goStep(stepIndex - 1);
              }}>
              Previous
            </Button>
            {atom && (
              /* The atom in front of the learner is the same record the Library
               * holds and the catalog references — the way to it belongs on the
               * page, not only in the sidebar. */
              <Button variant="ghost" size="sm" icon={BookOpen}
                onClick={() => navigate('knowledge', 'all', atom.id)}>
                Library
              </Button>
            )}
            {enrollment && (
              <span className="hidden @lg:flex items-center gap-2 w-40">
                <Meter value={steps.length ? (doneCount / steps.length) * 100 : 0} accent="emerald" />
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!enrollment && <span className={cx('text-xs', t.textMuted)}>Preview — nothing is recorded</span>}
            {phase === 'content' && slides.length > 0 && slide + 1 < slides.length && (
              <Button variant="solid" accent="blue" size="sm" iconRight={ArrowRight} onClick={() => setSlide(i => i + 1)}>
                Next frame
              </Button>
            )}
            {/* Locked steps are GATED, not shown disabled: the completing actions
                are replaced by the jump that actually helps. */}
            {locked && (
              <Button variant="soft" accent="amber" size="sm" iconRight={ArrowRight}
                onClick={() => goStep(nextOpenIndex(steps, enrollment, course, kb, credit.credited))}>
                Go to my next open step
              </Button>
            )}
            {!locked && phase === 'content' && (slides.length === 0 || slide + 1 >= slides.length) && questions.length > 0 && (
              <Button variant="solid" accent={ENTITIES.quiz.hue} size="sm" icon={ListChecks} onClick={() => setPhase('check')}>
                Knowledge check ({questions.length})
              </Button>
            )}
            {!locked && phase === 'content' && (slides.length === 0 || slide + 1 >= slides.length) && questions.length === 0 && (
              <Button variant="solid" accent="emerald" size="sm" icon={Check} onClick={() => commit(null)}>
                Mark complete
              </Button>
            )}
            {!locked && phase === 'check' && !result && (
              <Button variant="solid" accent={ENTITIES.quiz.hue} size="sm" icon={Check}
                disabled={questions.some(q => !(answers[q.id] || []).length)} onClick={submit}>
                Submit answers
              </Button>
            )}
            {!locked && phase === 'check' && result && !result.passed && (
              <Button variant="solid" accent="amber" size="sm" icon={RotateCcw}
                onClick={() => { setAnswers({}); setResult(null); }}>
                Try again
              </Button>
            )}
            {!locked && phase === 'check' && result?.passed && (
              <Button variant="solid" accent="emerald" size="sm" icon={Check} onClick={() => commit(result.score)}>
                {stepIndex + 1 < steps.length ? 'Mark complete & continue' : 'Mark complete & finish'}
              </Button>
            )}
          </div>
        </>
      }
    >
      <div className="space-y-3">
        {locked && (
          <Banner accent="amber" icon={Lock} title="This step is locked">
            {locked}
          </Banner>
        )}

        {phase === 'content' && step.kind === 'lesson' && !atom && (
          <EmptyState icon={CircleAlert} title="This lesson points at an atom that no longer exists"
            hint={`The reference is ${step.lessonId}. Remove the lesson from the outline, or restore the atom in Knowledge.`} />
        )}

        {phase === 'content' && step.kind === 'lesson' && atom && (
          atom.format === 'guide'
            ? <StoryFrame atom={atom} slide={slide} onSlide={setSlide} playing={playing} onPlaying={setPlaying} />
            : <ArticleReader atom={atom} />
        )}

        {phase === 'content' && step.kind === 'quiz' && (
          <div className="space-y-3">
            <Banner accent={ENTITIES.quiz.hue} icon={ListChecks} title={quiz?.title}>
              Pass mark {quiz?.passingScore ?? course.passingScore}%.
            </Banner>
            <Button variant="solid" accent={ENTITIES.quiz.hue} icon={Play} onClick={() => setPhase('check')}>
              Start the quiz ({questions.length} questions)
            </Button>
          </div>
        )}

        {phase === 'check' && (
          <KnowledgeCheck
            questions={questions}
            answers={answers}
            onAnswer={(qid, ids) => setAnswers(a2 => ({ ...a2, [qid]: ids }))}
            result={result}
            bar={quiz?.passingScore ?? course.passingScore}
          />
        )}
      </div>
    </Modal>
  );
}

function StoryFrame({ atom, slide, onSlide, playing, onPlaying }) {
  const { t, a } = useTheme();
  const slides = atom.slides || [];
  const s = slides[slide];
  const c = a(ENTITIES.lesson.hue);
  if (!s) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        {slides.map((x, i) => (
          <button key={x.id} onClick={() => onSlide(i)} aria-label={`Frame ${i + 1}`}
            className={cx('flex-1 h-1 rounded-full overflow-hidden', t.bgSubtle)}>
            <span
              className={cx('block h-full rounded-full', c.solid,
                i === slide && playing && s.seconds ? 'rhq-story-fill' : '')}
              style={{
                width: i < slide ? '100%' : i === slide ? (playing && s.seconds ? undefined : '100%') : '0%',
                animationDuration: i === slide && playing && s.seconds ? `${s.seconds}s` : undefined,
              }}
            />
          </button>
        ))}
      </div>

      <div className="grid gap-3 @2xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div className={cx('relative rounded-2xl overflow-hidden border aspect-[9/16] flex items-center justify-center',
          t.borderLight, t.bgSubtle)}>
          {s.type === 'image' && (
            <img src={s.url} alt={s.alt} className="w-full h-full object-cover" />
          )}
          {s.type === 'video' && (
            <div className={cx('flex flex-col items-center gap-2 p-4 text-center', t.textMuted)}>
              <Video size={ICON.empty} className="opacity-50" />
              <span className="text-xs">{s.alt}</span>
            </div>
          )}
          {s.type === 'text' && (
            <div className={cx('p-5 text-center', t.text)}>
              <ImageGlyph size={ICON.tile} className={cx('mx-auto mb-2 opacity-40', t.textMuted)} />
              <p className="text-sm font-medium">{s.heading}</p>
            </div>
          )}
          <span className={cx('absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-medium', c.soft, c.fgOnSoft)}>
            {slide + 1}/{slides.length}
          </span>
        </div>

        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2">
            <h3 className={cx('text-base font-semibold flex-1 min-w-0', t.text)}>{s.heading}</h3>
            <IconButton icon={playing ? Pause : Play} label={playing ? 'Pause' : 'Auto-advance'} accent="blue"
              onClick={() => onPlaying(!playing)} />
          </div>
          <div className={cx('rhq-prose text-sm leading-relaxed', t.textSecondary)}
            dangerouslySetInnerHTML={{ __html: s.caption }} />
          <div className="flex items-center gap-2 pt-1">
            <Button variant="outline" size="xs" icon={ArrowLeft} disabled={slide === 0} onClick={() => onSlide(slide - 1)}>
              Back
            </Button>
            <Button variant="soft" accent="blue" size="xs" iconRight={ArrowRight} disabled={slide + 1 >= slides.length}
              onClick={() => onSlide(slide + 1)}>
              Next frame
            </Button>
            <span className={cx('text-[11px]', t.textMuted)}>
              {s.seconds ? `${s.seconds}s auto-advance` : 'manual only'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ArticleReader({ atom }) {
  const { t } = useTheme();
  return (
    <article className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <Chip accent={ENTITIES.article.hue} icon={BookOpen}>Article</Chip>
        <Chip accent={AUDIENCE_HUE[atom.audience]}>{AUDIENCE_LABEL[atom.audience]}</Chip>
        <Chip accent="gray" icon={Clock}>{atom.minutes || 0} min</Chip>
        <ChipGroup accent="gray" max={3} items={atom.tags || []} />
      </div>
      {atom.objective && (
        <Banner accent="emerald" icon={Target} title="What you will be able to do">
          {atom.objective}
        </Banner>
      )}
      <div className={cx('rhq-prose text-sm leading-relaxed max-w-2xl', t.textSecondary)}
        dangerouslySetInnerHTML={{ __html: atom.body || '' }} />
    </article>
  );
}

function KnowledgeCheck({ questions, answers, onAnswer, result, bar }) {
  const { t, a } = useTheme();
  const amber = a(ENTITIES.quiz.hue);

  if (!questions.length) {
    return <EmptyState icon={ListChecks} title="No check on this step" hint="Mark it complete and carry on." />;
  }

  return (
    <div className="space-y-3">
      {result && (
        <Banner accent={result.passed ? 'emerald' : 'red'} icon={result.passed ? CircleCheck : CircleAlert}
          title={result.passed ? `Passed — ${result.score}%` : `Not yet — ${result.score}%`}>
          {result.correct} of {result.total} correct. Pass mark is {bar}%.
          {!result.passed && ' Read the explanations, then try again.'}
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
                const reveal = !!result;
                const good = reveal && o.correct;
                const bad = reveal && chosen && !o.correct;
                const tone = good ? a('emerald') : bad ? a('red') : a('blue');
                return (
                  <button
                    key={o.id}
                    disabled={!!result}
                    onClick={() => {
                      if (q.type === 'multi') {
                        onAnswer(q.id, chosen ? picked.filter(x => x !== o.id) : [...picked, o.id]);
                      } else {
                        onAnswer(q.id, [o.id]);
                      }
                    }}
                    className={cx('w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-sm transition-colors',
                      good || bad ? cx(tone.soft, tone.borderStrong)
                        : chosen ? cx(tone.soft, tone.borderStrong)
                          : cx(t.bgCard, t.borderLight, t.bgHover))}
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
    </div>
  );
}
