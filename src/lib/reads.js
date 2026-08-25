/**
 * WHAT A LEARNER HAS ACTUALLY READ, COUNTED IN ONE PLACE.
 *
 * A `LessonRecord` (see src/store/schema.js) says this person read this atom on
 * this surface. Crediting only the course player would make the module deny the
 * one claim the product makes — that an atom read in the help centre IS the
 * reading the course asks for — so credit unions the enrolment's own ledger
 * with every recorded read of a lesson that course carries.
 *
 * The order was lifted out of the Learning module because two other screens
 * count the same thing: `Workspace.learningItem()` renders "3 of 4 lessons ·
 * 75%" on the training rows, and it was still counting `completedLessonIds`
 * alone. Twelve of the 37 seeded enrolments therefore reported two different
 * figures depending on which module the reader was standing in —
 * `enr-cole-launch` was 0% on the desk and 75% in Learning, for one record,
 * with nobody having touched it. One derivation, three callers.
 *
 * Nothing here reads the store or React, and nothing here reads an atom's
 * CONTENT: a record carries the atom's id, so counting a read can never become
 * a way of copying an atom.
 */

/** Every lesson a course carries, in outline order. */
export function lessonIdsOf(course) {
  return (course?.modules || []).flatMap(m => m.lessonIds || []);
}

/**
 * Reads indexed person > atom > the SET of surfaces it was read on. A Set,
 * because opening the same atom twice is one atom read, not two lessons done.
 */
export function readsBy(lessonRecords) {
  const out = new Map();
  for (const r of lessonRecords || []) {
    if (!out.has(r.personId)) out.set(r.personId, new Map());
    const byAtom = out.get(r.personId);
    if (!byAtom.has(r.knowledgeId)) byAtom.set(r.knowledgeId, new Set());
    byAtom.get(r.knowledgeId).add(r.source);
  }
  return out;
}

/**
 * What this learner has read of this course, and where they read it.
 *
 * Reading the guide in the help centre IS the reading the course asks for —
 * one atom, three surfaces. Every recorded read counts and the surface is kept
 * so a rollup can say which one it was.
 *
 * A lesson the enrollment already marks complete counts as a course read even
 * if no record sits behind it: the enrollment says it happened, and the seed
 * derives its own course reads from exactly that field.
 */
export function creditOf(enrollment, course, reads) {
  const ids = lessonIdsOf(course);
  const mine = reads?.get(enrollment?.learnerId) || null;
  const marked = new Set(enrollment?.completedLessonIds || []);
  const credited = new Set();
  const sources = new Map();
  const bySource = { course: 0, deflection: 0, agent_context: 0 };
  for (const id of ids) {
    const on = new Set(mine?.get(id) || []);
    if (marked.has(id)) on.add('course');
    if (!on.size) continue;
    credited.add(id);
    sources.set(id, on);
    for (const s of on) if (bySource[s] != null) bySource[s] += 1;
  }
  return { total: ids.length, credited, sources, bySource };
}
