import React, { Suspense, lazy } from 'react';
import { BookOpen, FileText, GraduationCap, Layers, Users } from 'lucide-react';
import { SubTabs } from '@/ds';
import { navigate } from '@/lib/router.js';

/**
 * Library — where atoms are authored and composed (audit 2026-11-27, R5 and R8).
 *
 * One module, one menu: Knowledge · Forms · Courses · Curricula · Learners.
 * Knowledge and request forms are the two kinds of atom a catalog item carries;
 * courses and curricula compose knowledge atoms; learners are who takes them.
 *
 * This file is only the menu. Each panel lives in its own view file and renders
 * the whole page — the shared two-band header with THIS menu as its centered
 * control, its own filter row, its own list. A panel is a named export; until it
 * exists the file's legacy default view is shown in its place, so the module
 * works at every stage of the build.
 */
export const LIBRARY_MENU = [
  { value: 'knowledge', label: 'Knowledge', icon: BookOpen, accent: 'blue' },
  { value: 'forms',     label: 'Forms',     icon: FileText, accent: 'purple' },
  { value: 'courses',   label: 'Courses',   icon: GraduationCap, accent: 'indigo' },
  { value: 'curricula', label: 'Curricula', icon: Layers, accent: 'indigo' },
  { value: 'learners',  label: 'Learners',  icon: Users, accent: 'indigo' },
];

const panel = (load, name) => lazy(() => load().then(m => ({ default: m[name] || m.default })));

const PANELS = {
  knowledge: panel(() => import('@/views/Knowledge.jsx'), 'KnowledgePanel'),
  forms:     panel(() => import('@/views/Forms.jsx'), 'FormsPanel'),
  courses:   panel(() => import('@/views/Learning.jsx'), 'CoursesPanel'),
  curricula: panel(() => import('@/views/Learning.jsx'), 'CurriculaPanel'),
  learners:  panel(() => import('@/views/Learning.jsx'), 'LearnersPanel'),
};

const openMenu = (value) => navigate('library', value);

export default function Library({ route }) {
  const menuId = PANELS[route.sub] ? route.sub : 'knowledge';
  const Panel = PANELS[menuId];
  const menu = <SubTabs inline items={LIBRARY_MENU} value={menuId} onChange={openMenu} />;
  return (
    <Suspense fallback={null}>
      <Panel route={route} menu={menu} menuId={menuId} />
    </Suspense>
  );
}
