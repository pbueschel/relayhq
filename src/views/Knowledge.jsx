import React, { useState, useMemo, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import {
  BookOpen, LayoutGrid, Plus, Trash2, ChevronUp, ChevronDown,
  Tag, Package, Folder, GraduationCap, Globe, Building2, Users, ShoppingBag,
  Clock, ListChecks, Bold, Italic, Underline, List, Heading3, Image as ImageIcon,
  Video, Type, AlertCircle, Check, Layers, Circle, Lock, Target,
  Share2, X, Pencil, Library as LibraryIcon, ListOrdered,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES, entityHue,
  Button, IconButton, Chip, ChipGroup, StatusPill, EntityTag, Avatar,
  EmptyState, Card, GroupLabel, ListRow, Banner, Divider,
  Field, Input, Textarea, Select, Checkbox, TileGroup,
  Modal, ConfirmDelete, Menu, MenuItem, MenuLabel, FloatMenu, usePopup, Tooltip,
  ViewSwitcher, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, patchIn, addTo, uid, nowISO } from '@/store/store.js';
import { deleteRecord, deleteImpact, usedInLine } from '@/lib/deleteRecord.js';
import { openCard } from '@/lib/router.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { AssigneeControl } from '@/components/AssigneeControl.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { offerable } from '@/lib/people.js';
import { CommentThread } from '@/components/CommentThread.jsx';
import {
  CardStrip, CardBlock, LinkChip, LinkChipList, Facts, TilePicker, joinDots, shortDate,
} from '@/components/AtomCardParts.jsx';

/**
 * Knowledge — the Library's first panel, and the card every atom opens as.
 *
 * The knowledge atom is the most important record in RelayHQ. One authored
 * record serves three surfaces at once:
 *   · deflection  — the help center article a customer hits before the form
 *   · enablement  — the reference an agent opens beside a ticket
 *   · training    — the lesson a course composes to teach a job function
 *
 * Nothing here duplicates content per surface. Catalog items, service items and
 * courses all point at these ids, so "used in" is COMPUTED from them and never
 * stored.
 *
 * WHAT THIS FILE EXPORTS (audit 2026-11-27, R5 / R7 / R8; plan.md W15.2)
 *   KnowledgePanel  the page Library mounts at #/library/knowledge — a list.
 *   KnowledgeCard   THE atom, as a pop-up card over whatever page named it: the
 *                   Library list, a catalog item, a service item, a ticket, a
 *                   lesson. Body or slides first, then one "Used in" strip of
 *                   links, then the lesson settings, then properties.
 *   default         the old #/knowledge addresses, redirected.
 *
 * TWO EDITORS, ONE RECORD
 *   article — contentEditable rich text, DOM seeded ONCE through a ref guard.
 *             Re-syncing innerHTML on every keystroke resets the caret to the
 *             top of the node; that is the whole reason the editor is shaped
 *             like this.
 *   guide   — an ordered list of slides, read in the SHIPPED carousel (the one
 *             the portal shows; decisions 2026-08-23 — it is reused, not redrawn).
 *             Image slides REQUIRE alt text; the smoke gate fails without it.
 */

/* ------------------------------------------------------------------ *
 * Vocabulary
 * ------------------------------------------------------------------ */

const FORMATS = {
  article: { label: 'Article', icon: BookOpen,   hue: ENTITIES.article.hue, kind: 'article' },
  guide:   { label: 'Guide',   icon: LayoutGrid, hue: ENTITIES.guide.hue,   kind: 'guide' },
};
const fmt = (a) => FORMATS[a?.format] || FORMATS.article;

/* Internal / External / Both — decisions 2026-08-23. "Customer" is a derived
 * state (someone who has bought something), never an audience. */
const AUDIENCES = {
  internal: { label: 'Internal', hue: 'slate', icon: Building2, hint: 'Staff only — never served to customers' },
  external: { label: 'External', hue: 'green', icon: Globe,     hint: 'Customer help center only' },
  both:     { label: 'Both',     hue: 'teal',  icon: Users,     hint: 'Staff and customers see the same atom' },
};
const aud = (a) => AUDIENCES[a?.audience] || AUDIENCES.internal;

/**
 * Catalog node vocabulary, matching Catalog.jsx. A node's color comes from the
 * ENTITIES registry so a catalog item is the same emerald here as it is there —
 * a chip must not invent a second color for the record it links to.
 */
const NODE_ICON = { product: Folder, subcategory: Layers, item: Circle };
const nodeIcon = (type) => NODE_ICON[type] || Package;

const STATUSES = [
  { value: 'draft',     label: 'Draft',     icon: Circle,   accent: 'gray' },
  { value: 'published', label: 'Published', icon: Check,    accent: 'emerald' },
  { value: 'archived',  label: 'Archived',  icon: Lock,     accent: 'slate' },
];

const SLIDE_TYPES = [
  { value: 'image', label: 'Image', icon: ImageIcon, accent: 'purple' },
  { value: 'video', label: 'Video', icon: Video,     accent: 'purple' },
  { value: 'text',  label: 'Text',  icon: Type,      accent: 'purple' },
];

const SECONDS_OPTIONS = [
  { value: '0',  label: 'Manual — reader taps' },
  { value: '3',  label: '3 seconds' },
  { value: '5',  label: '5 seconds' },
  { value: '7',  label: '7 seconds' },
  { value: '10', label: '10 seconds' },
  { value: '15', label: '15 seconds' },
];

const QUESTION_TYPES = [
  { value: 'single',  label: 'One answer',   icon: Circle,     accent: 'amber' },
  { value: 'multi',   label: 'Several',      icon: ListChecks, accent: 'amber' },
  { value: 'boolean', label: 'True / false', icon: Check,      accent: 'amber' },
];
const questionTypeLabel = (type) => QUESTION_TYPES.find(q => q.value === type)?.label || 'One answer';

/* ------------------------------------------------------------------ *
 * Reuse — computed, never stored
 * ------------------------------------------------------------------ */

function walkCatalog(nodes, fn, trail = []) {
  for (const n of nodes || []) {
    fn(n, trail);
    if (n.children) walkCatalog(n.children, fn, [...trail, n.name]);
  }
}

const EMPTY_REUSE = { catalog: [], services: [], courses: [] };

/**
 * atomId -> { catalog:  [{id,name,path,type,audience}],
 *             services: [{id,name,audience}],
 *             courses:  [{id,title,modules:[name],curriculum,audience}] }
 * Built once per catalog / service / course change and shared by every row.
 * A course appears ONCE however many of its modules place the atom — the chip
 * names the course, and the course card shows where in it the lesson sits.
 */
function buildReuseIndex(catalog, serviceItems, courses, curricula) {
  const index = new Map();
  const bucket = (id) => {
    let e = index.get(id);
    if (!e) { e = { catalog: [], services: [], courses: [] }; index.set(id, e); }
    return e;
  };

  walkCatalog(catalog, (node, trail) => {
    for (const kid of node.knowledgeIds || []) {
      bucket(kid).catalog.push({
        id: node.id,
        name: node.name,
        path: [...trail, node.name].join(' › '),
        type: node.type,
        audience: node.audience || 'internal',
      });
    }
  });

  for (const item of serviceItems || []) {
    for (const kid of item.knowledgeIds || []) {
      bucket(kid).services.push({ id: item.id, name: item.name, audience: item.audience || 'internal' });
    }
  }

  const curriculumOf = new Map();
  for (const cur of curricula || []) {
    for (const cid of cur.courseIds || []) curriculumOf.set(cid, cur.title || cur.name);
  }

  for (const course of courses || []) {
    for (const mod of course.modules || []) {
      for (const lessonId of mod.lessonIds || []) {
        const list = bucket(lessonId).courses;
        const modName = mod.title || mod.name || 'Module';
        const seen = list.find(c => c.id === course.id);
        if (seen) { seen.modules.push(modName); continue; }
        list.push({
          id: course.id,
          title: course.title || course.name || 'Untitled course',
          modules: [modName],
          curriculum: curriculumOf.get(course.id) || null,
          audience: course.audience || 'internal',
        });
      }
    }
  }
  return index;
}

const placesOf = (r) => r.catalog.length + r.services.length + r.courses.length;

/**
 * Where an atom is reused. A list, not a single value, because the whole point
 * is that one record can deflect on a catalog item AND teach in a course at the
 * same time — a single-valued filter could not express it.
 */
function reuseOf(atom, reuseIndex) {
  const r = reuseIndex.get(atom.id) || EMPTY_REUSE;
  const out = [];
  if (r.courses.length) out.push('course');
  if (r.catalog.length) out.push('catalog');
  if (r.services.length) out.push('service');
  return out.length ? out : ['unused'];
}

/** Why an atom is, or is not, reachable from the customer help center. */
function externalState(atom, reuse) {
  const external = reuse.catalog.filter(c => c.audience === 'external' || c.audience === 'both');
  if (atom.status !== 'published') {
    return { live: false, hue: 'gray', headline: `Not in the customer help center — status is ${atom.status}`, external };
  }
  if (atom.audience === 'internal') {
    return { live: false, hue: 'slate', headline: 'Not in the customer help center — the audience is staff only', external };
  }
  if (!external.length) {
    return { live: false, hue: 'amber', headline: 'Published for customers, but no customer-facing item links to it', external };
  }
  return {
    live: true, hue: 'emerald', external,
    headline: `Live in the customer help center, from ${external.length} of the catalog items above`,
  };
}

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */

const helpfulPct = (a) => {
  const y = a.helpfulYes || 0, n = a.helpfulNo || 0;
  return y + n === 0 ? null : Math.round((y / (y + n)) * 100);
};

const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim();
const wordCount = (html) => { const s = plain(html); return s ? s.split(/\s+/).length : 0; };

const touch = (id, patch) => patchIn('knowledge', id, typeof patch === 'function'
  ? (cur) => ({ ...patch(cur), updatedAt: nowISO() })
  : { ...patch, updatedAt: nowISO() });

const missingAlt = (atom) =>
  (atom.slides || []).filter(s => s.type === 'image' && !String(s.alt || '').trim());

/* What an old address or a create hands to the screen that follows it. Module
 * state, not an address: a lens is a filter now and needs none, and "this atom
 * was made a second ago" is true exactly once. Read on mount, then cleared. */
const handoff = { lens: null, fresh: null };

/* ==================================================================== *
 * The old addresses
 *
 *   #/knowledge                 → #/library/knowledge
 *   #/knowledge/<lens>          → #/library/knowledge, the lens set as a filter
 *   #/knowledge/<lens>/<id>     → #/library/knowledge?card=knowledge:<id>
 *   #/knowledge/<id>            → #/library/knowledge?card=knowledge:<id>
 *
 * `replace`, not a push: Back from the Library must not bounce through here.
 * ==================================================================== */

const LEGACY_LENSES = ['all', 'articles', 'guides', 'drafts'];

function libraryHref(menu, params) {
  const query = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%3A/gi, ':')}`)
    .join('&');
  return `#/library/${menu}${query ? `?${query}` : ''}`;
}

export default function Knowledge({ route }) {
  const sub = route?.sub || null;
  const lens = LEGACY_LENSES.includes(sub) ? sub : null;
  const atomId = route?.id || (sub && !lens ? sub : null);
  const carried = route?.params;

  useEffect(() => {
    handoff.lens = lens;
    const params = { ...(carried || {}) };
    if (atomId) params.card = `knowledge:${atomId}`;
    window.location.replace(libraryHref('knowledge', params));
  }, [lens, atomId, carried]);

  return null;
}

/* ==================================================================== *
 * The panel — #/library/knowledge
 *
 * One list. The Library menu is the only menu, so what used to be this
 * module's own lens (All · Articles · Guides · Drafts) is two filters — Format
 * and Status — and the Library / Reuse map switch is a view control at the end
 * of the same row.
 * ==================================================================== */

function lensFilters(lens) {
  if (lens === 'articles') return { format: ['article'] };
  if (lens === 'guides') return { format: ['guide'] };
  if (lens === 'drafts') return { status: ['draft'] };
  return {};
}

export function KnowledgePanel({ menu }) {
  const { knowledge, catalog, serviceItems, courses, curricula, directory } = useStore(s => ({
    knowledge: s.knowledge || [],
    catalog: s.catalog || [],
    serviceItems: s.serviceItems || [],
    courses: s.courses || [],
    curricula: s.curricula || [],
    directory: s.directory || [],
  }));

  const reuseIndex = useMemo(
    () => buildReuseIndex(catalog, serviceItems, courses, curricula),
    [catalog, serviceItems, courses, curricula],
  );

  const people = useMemo(() => {
    const m = new Map();
    for (const p of directory) m.set(p.id, p);
    return m;
  }, [directory]);

  /* One header state: the multi-select filter values and the in-page query. It
   * lives in the page, and the card opens OVER the page — so a filtered list is
   * still filtered when the card closes. */
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState(() => lensFilters(handoff.lens));
  const [view, setView] = useState('list');
  const [creating, setCreating] = useState(false);
  useEffect(() => { handoff.lens = null; }, []);

  const atoms = knowledge;
  const activeFilters = Object.values(filters).reduce((n, v) => n + (v?.length || 0), 0);
  const clearFilters = () => { setFilters({}); setQ(''); };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return atoms.filter(a => {
      if (!passes(filters.format, a.format || 'article')) return false;
      if (!passes(filters.status, a.status)) return false;
      if (!passes(filters.audience, a.audience || 'internal')) return false;
      if (!passes(filters.tags, a.tags || [])) return false;
      if (!passes(filters.reuse, reuseOf(a, reuseIndex))) return false;
      // Search layers ON TOP of the filters rather than replacing them.
      if (!needle) return true;
      return [a.title, a.summary, a.objective, ...(a.tags || [])]
        .filter(Boolean).some(v => String(v).toLowerCase().includes(needle));
    });
  }, [atoms, filters, q, reuseIndex]);

  const reused = useMemo(
    () => atoms.filter(a => !reuseOf(a, reuseIndex).includes('unused')).length,
    [atoms, reuseIndex],
  );

  /* Counts are computed over the WHOLE library, not the filtered view, so an
   * option tells you how many atoms exist rather than how many survive the
   * filters you have already set — the latter reads as options vanishing. */
  const FILTER_DEFS = useMemo(() => {
    const byFormat = optionCounts(atoms, a => a.format || 'article');
    const byAudience = optionCounts(atoms, a => a.audience || 'internal');
    const byStatus = optionCounts(atoms, a => a.status);
    const byTag = optionCounts(atoms, a => a.tags || []);
    const byReuse = optionCounts(atoms, a => reuseOf(a, reuseIndex));
    return [
      {
        id: 'format', label: 'Format', icon: Layers,
        options: Object.entries(FORMATS).map(([value, m]) => ({
          value, label: `${m.label}s`, count: byFormat.get(value) || 0,
        })),
      },
      {
        id: 'status', label: 'Status', icon: Circle,
        options: STATUSES.map(s => ({ value: s.value, label: s.label, count: byStatus.get(s.value) || 0 })),
      },
      {
        id: 'audience', label: 'Audience', icon: Users,
        options: Object.entries(AUDIENCES).map(([value, m]) => ({
          value, label: m.label, count: byAudience.get(value) || 0,
        })),
      },
      {
        id: 'tags', label: 'Tags', icon: Tag,
        options: [...byTag.entries()]
          .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
          .map(([value, n]) => ({ value, label: value, count: n })),
      },
      {
        id: 'reuse', label: 'Reuse', icon: Share2,
        options: [
          { value: 'course',  label: 'Used in a course',  count: byReuse.get('course') || 0 },
          { value: 'catalog', label: 'On a catalog item', count: byReuse.get('catalog') || 0 },
          { value: 'service', label: 'On a service',      count: byReuse.get('service') || 0 },
          { value: 'unused',  label: 'Unused',            count: byReuse.get('unused') || 0 },
        ],
      },
    ];
  }, [atoms, reuseIndex]);

  const narrowed = activeFilters > 0 || q.trim().length > 0;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={LibraryIcon}
        /* One header for all five Library panels, so the band holds still as
         * the menu moves: the Library tile (the brand gradient) and this hue. */
        module="library"
        /* The hue comes from the entity map, never a literal: `article` and
         * `lesson` share it on purpose, and a hardcoded 'blue' here would drift
         * the moment that map moves. */
        accent={entityHue('article')}
        title="Library"
        /* The subtitle always tells the truth about what is on screen: the
         * resting label when nothing narrows the list, "9 of 31 shown" when a
         * filter or the search does. */
        subtitle={subsetLabel(
          filtered.length,
          atoms.length,
          `${atoms.length} atoms · ${reused} reused`,
        )}
        /* The Library menu — the one menu this module has. */
        nav={menu}
        primary={<Button variant="grad" module="knowledge" icon={Plus} className="whitespace-nowrap" onClick={() => setCreating(true)}>New atom</Button>}
        filterBar={
          <FilterBar
            accent="blue"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch
                value={q}
                onChange={setQ}
                /* Names its own scope, so it can never be mistaken for the global
                 * field in the bar above. */
                scope={`${atoms.length} atoms`}
                accent="blue"
              />
            }
          >
            {/* How the SAME atoms are drawn — a display choice, so it sits in
                the filter row and not beside the menu. */}
            <ViewSwitcher
              inline
              className="ml-auto flex-shrink-0"
              value={view}
              onChange={setView}
              items={[
                { value: 'list', label: 'List', icon: List },
                { value: 'reuse', label: 'Reuse map', icon: Share2 },
              ]}
            />
          </FilterBar>
        }
      />

      <PageBody width="max-w-6xl">
        {filtered.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={narrowed ? 'No atoms match those filters' : 'No knowledge atoms yet'}
            action={narrowed
              ? <Button variant="soft" accent="blue" onClick={clearFilters}>Clear filters</Button>
              : <Button variant="grad" module="knowledge" icon={Plus} onClick={() => setCreating(true)}>New atom</Button>}
          />
        ) : view === 'reuse' ? (
          <ReuseMap atoms={filtered} reuseIndex={reuseIndex} />
        ) : (
          <div className={cx(DENSITY.rowGap, '@container')}>
            {filtered.map(a => (
              <AtomRow
                key={a.id}
                atom={a}
                reuse={reuseIndex.get(a.id) || EMPTY_REUSE}
                owner={people.get(a.ownerId)?.name || 'Unassigned'}
                ownerPerson={people.get(a.ownerId) || null}
              />
            ))}
          </div>
        )}
      </PageBody>

      <NewAtomModal open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * The chips that name where an atom is used. Every one opens the record it
 * names, as a card over this page. Past `max` the count is plain text — the
 * row itself opens the atom, whose "Used in" strip lists them all.
 * ------------------------------------------------------------------ */

function CatalogChip({ node, className }) {
  return (
    <LinkChip accent={entityHue(node.type)} icon={nodeIcon(node.type)} title={node.path} className={className}
      onClick={() => openCard('catalogitem', node.id)}>
      {node.name}
    </LinkChip>
  );
}

function ServiceChip({ item, className }) {
  return (
    <LinkChip accent="amber" icon={ShoppingBag} title={`Service · ${item.name}`} className={className}
      onClick={() => openCard('serviceitem', item.id)}>
      {item.name}
    </LinkChip>
  );
}

function CourseChip({ course, className }) {
  return (
    <LinkChip accent={entityHue('course')} icon={GraduationCap} className={className}
      title={joinDots([course.title, course.curriculum, course.modules.join(', ')])}
      onClick={() => openCard('course', course.id)}>
      {course.title}
    </LinkChip>
  );
}

function ReuseChips({ reuse, max = 2, empty = null, total = null }) {
  const { t } = useTheme();
  /* In a row a chip is a pointer, not the whole name: it keeps to a width so one
   * long course title cannot cost the row a line. The title holds the rest. */
  const slim = 'max-w-[14rem]';
  const places = [
    ...reuse.catalog.map(node => ({ key: `c:${node.id}`, el: <CatalogChip node={node} className={slim} /> })),
    ...reuse.services.map(item => ({ key: `s:${item.id}`, el: <ServiceChip item={item} className={slim} /> })),
  ];
  const courses = reuse.courses.map(course => ({ key: `k:${course.id}`, el: <CourseChip course={course} className={slim} /> }));
  if (!places.length && !courses.length) return empty;
  /* `total` (D22, the Library row): one budget across every kind, so the row
   * keeps to one line; the chip shown may shrink and truncate, the count may not. */
  if (total != null) {
    const all = [...places, ...courses];
    const more = Math.max(0, all.length - total);
    return (
      <>
        {all.slice(0, total).map(p => <span key={p.key} className="min-w-0 flex">{p.el}</span>)}
        {more > 0 && <span className={cx('text-[11px] flex-shrink-0 whitespace-nowrap', t.textMuted)}>+{more} more</span>}
      </>
    );
  }
  const rest = Math.max(0, places.length - max) + Math.max(0, courses.length - max);
  return (
    <>
      {places.slice(0, max).map(p => <React.Fragment key={p.key}>{p.el}</React.Fragment>)}
      {courses.slice(0, max).map(p => <React.Fragment key={p.key}>{p.el}</React.Fragment>)}
      {rest > 0 && <span className={cx('text-[11px] flex-shrink-0', t.textMuted)}>+{rest} more</span>}
    </>
  );
}

function AtomRow({ atom, reuse, owner, ownerPerson }) {
  const { t } = useTheme();
  const f = fmt(atom);
  const au = aud(atom);
  const pct = helpfulPct(atom);
  const altGaps = missingAlt(atom).length;

  return (
    <ListRow
      accent={f.hue}
      icon={f.icon}
      title={atom.title}
      subtitle={atom.summary}
      onClick={() => openCard('knowledge', atom.id)}
      alert={altGaps > 0}
      meta={
        <>
          <span className={cx('text-[11px] tabular-nums hidden @2xl:inline', t.textMuted)}
            title={`${atom.views || 0} views · ${atom.helpfulYes || 0} found it helpful`}>
            {(atom.views || 0).toLocaleString()} views{pct != null ? ` · ${pct}%` : ''}
          </span>
          <Chip accent="indigo" icon={Clock}>{atom.minutes || 0} min</Chip>
          <StatusPill status={atom.status} />
          <Avatar name={owner} size="sm" />
          {/* A leaver who still owns the atom says so on the row (W17.2). */}
          <PersonStatusMark person={ownerPerson} />
        </>
      }
    >
      {/* D22: the chips keep to ONE line. Two tags and one place it is used,
          and everything else goes into the "+N" counts. */}
      <div className="mt-1.5 flex items-center gap-1.5 flex-nowrap min-w-0 overflow-hidden">
        <span className="flex flex-shrink-0"><Chip accent={au.hue} icon={au.icon} title={au.hint}>{au.label}</Chip></span>
        <span className="flex flex-shrink-0"><ChipGroup items={atom.tags || []} accent="blue" icon={Tag} max={2} /></span>
        <Divider vertical className="h-4 flex-shrink-0" />
        <ReuseChips reuse={reuse} total={1}
          empty={<Chip accent="gray" icon={AlertCircle} title="No catalog item, service or course references this atom">Not linked anywhere</Chip>} />
        {altGaps > 0 && <span className="flex flex-shrink-0"><Chip accent="red" icon={AlertCircle}>{altGaps} slide{altGaps === 1 ? '' : 's'} missing alt text</Chip></span>}
      </div>
    </ListRow>
  );
}

/* ------------------------------------------------------------------ *
 * Reuse map — the same atoms as one table, because the thesis is easier to
 * believe as a column than as a sentence.
 * ------------------------------------------------------------------ */

function ReuseMap({ atoms, reuseIndex }) {
  const { t, a } = useTheme();
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-left text-xs min-w-[56rem] table-fixed">
        <colgroup>
          <col className="w-[26%]" /><col className="w-[25%]" /><col className="w-[15%]" />
          <col className="w-[18%]" /><col className="w-[8%]" /><col className="w-[8%]" />
        </colgroup>
        <thead>
          <tr className={cx('border-b', t.border)}>
            {['Atom', 'Help center (catalog)', 'Services', 'Courses', 'Audience', 'Status'].map(h => (
              <th key={h} className={cx('px-3 py-2 font-semibold', t.textMuted)}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {atoms.map(atom => {
            const r = reuseIndex.get(atom.id) || EMPTY_REUSE;
            const f = fmt(atom);
            const au = aud(atom);
            const dash = <span className={t.textMuted}>—</span>;
            return (
              <tr key={atom.id} className={cx('border-b last:border-0', t.borderLight, t.bgHover, 'cursor-pointer')}
                onClick={() => openCard('knowledge', atom.id)}>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <f.icon size={ICON.sm} className={cx('flex-shrink-0', a(f.hue).fg)} />
                    <span className={cx('font-medium truncate', t.text)}>{atom.title}</span>
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-1 flex-wrap min-w-0">
                    <ReuseChips reuse={{ ...EMPTY_REUSE, catalog: r.catalog }} max={2} empty={dash} />
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-1 flex-wrap min-w-0">
                    <ReuseChips reuse={{ ...EMPTY_REUSE, services: r.services }} max={2} empty={dash} />
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-1 flex-wrap min-w-0">
                    <ReuseChips reuse={{ ...EMPTY_REUSE, courses: r.courses }} max={2} empty={dash} />
                  </span>
                </td>
                <td className="px-3 py-2"><Chip accent={au.hue} icon={au.icon}>{au.label}</Chip></td>
                <td className="px-3 py-2"><StatusPill status={atom.status} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

/* ==================================================================== *
 * THE KNOWLEDGE CARD
 *
 * The ticket card's anatomy — tinted header · where it stands · stacked blocks
 * that read first and edit in place · one decision in the footer — in the order
 * Phil approved (audit 2026-11-27, Library row of §7):
 *
 *   1  the article, or the guide's slides — readable on arrival
 *   2  ONE "Used in" strip; every chip opens the record it names
 *   3  the lesson: objective, minutes, knowledge check
 *   4  properties
 *
 * The page it replaced put a reuse list that grows with reuse ABOVE the editor,
 * so on a third of the atoms nothing of the content was on screen on arrival.
 * ==================================================================== */

export function KnowledgeCard({ id, onClose }) {
  const { t } = useTheme();
  const { atom, catalog, serviceItems, courses, curricula, directory } = useStore(s => ({
    atom: (s.knowledge || []).find(k => k.id === id) || null,
    catalog: s.catalog || [],
    serviceItems: s.serviceItems || [],
    courses: s.courses || [],
    curricula: s.curricula || [],
    directory: s.directory || [],
  }));
  const reuseIndex = useMemo(
    () => buildReuseIndex(catalog, serviceItems, courses, curricula),
    [catalog, serviceItems, courses, curricula],
  );
  const [confirming, setConfirming] = useState(false);
  /* A just-created atom has nothing to read, so it opens ready to be written. */
  const [fresh] = useState(() => handoff.fresh === id);
  useEffect(() => { if (handoff.fresh === id) handoff.fresh = null; }, [id]);

  if (!atom) return <CardMissing kind="knowledge" id={id} />;

  const f = fmt(atom);
  const au = aud(atom);
  const reuse = reuseIndex.get(atom.id) || EMPTY_REUSE;
  const places = placesOf(reuse);
  const owner = directory.find(p => p.id === atom.ownerId) || null;
  const altGaps = missingAlt(atom);
  const slides = atom.slides || [];
  const published = atom.status === 'published';

  return (
    <>
      <Modal
        record
        open
        onClose={onClose}
        accent={f.hue}
        size="modalXl"
        icon={f.icon}
        title={atom.title}
        /* The condensed top: what merely identifies the atom, in one line that
           stays on screen at the bottom of a long article. */
        subtitle={joinDots([
          f.label,
          atom.format === 'guide' ? `${slides.length} screen${slides.length === 1 ? '' : 's'}` : `${wordCount(atom.body)} words`,
          `${atom.minutes || 0} min`,
          `updated ${shortDate(atom.updatedAt)}`,
        ])}
        bodyClassName="p-0"
        footer={
          <>
            <div className="flex items-center gap-2 min-w-0">
              <IconButton icon={Trash2} label="Delete atom" accent="red" onClick={() => setConfirming(true)} />
              <span className={cx('text-xs truncate', t.textMuted)}>Edits save as you make them</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              {/* ONE DECISION IN THE FOOTER: whether readers can see it. */}
              {published
                ? <Button variant="outline" icon={Lock} onClick={() => touch(atom.id, { status: 'draft' })}>Unpublish</Button>
                : <Button variant="grad" module="knowledge" icon={Check} onClick={() => touch(atom.id, { status: 'published' })}>Publish</Button>}
            </div>
          </>
        }
      >
        {/* ---------- WHERE IT STANDS ---------- */}
        <CardStrip>
          {/* One row: an atom has two states and three things that change them,
              and every line spent here is a line of the article pushed down. */}
          {/* D25: the value is the control. Status and audience are each shown
              once, as a dropdown showing the current value; the owner stays a
              name that opens their card, with the chevron beside it to change them. */}
          <div className="flex items-center gap-2 flex-wrap">
            <TilePicker
              label="Status" valueName="Status" icon={Target}
              value={atom.status} onChange={(v) => touch(atom.id, { status: v })}
              columns={3} accent={f.hue}
              options={STATUSES.map(o => ({ ...o, dot: true, pillHue: o.accent, fill: true }))}
            />
            <TilePicker
              label="Audience" valueName="Audience" icon={Users}
              value={atom.audience || 'internal'} onChange={(v) => touch(atom.id, { audience: v })}
              columns={3} accent={f.hue} width="w-80"
              options={Object.entries(AUDIENCES).map(([value, m]) => ({ value, label: m.label, icon: m.icon, accent: m.hue, pillHue: m.hue }))}
            />
            {/* A person is a record: the name opens their card (round two, 2026-11-28). */}
            <AssigneeControl className="ml-auto" role="Owner" action="Change owner" id={atom.ownerId || null}
              people={offerable(directory, [atom.ownerId])}
              none={{ label: 'Unassigned', hint: 'Nobody answers for this atom' }}
              onChange={(v) => touch(atom.id, { ownerId: v })} />
          </div>
        </CardStrip>

        {/* ---------- 1 · WHAT IT SAYS ---------- */}
        {atom.format === 'guide'
          ? <GuideBlock atom={atom} altGaps={altGaps} startEditing={fresh} />
          : <ArticleBlock atom={atom} startEditing={fresh} />}

        {/* ---------- 2 · USED IN ---------- */}
        <UsedInBlock atom={atom} reuse={reuse} places={places} courses={courses} />

        {/* ---------- 3 · THE LESSON ---------- */}
        <LessonBlock atom={atom} />

        {/* ---------- 4 · PROPERTIES ---------- */}
        <PropertiesBlock atom={atom} />

        {/* ---------- 5 · COMMENTS — signed, never edited (W17.9) ---------- */}
        <CardBlock label="Comments">
          <CommentThread kind="knowledge" id={atom.id} accent={f.hue} />
        </CardBlock>
      </Modal>

      <ConfirmDelete
        open={confirming}
        name={atom.title}
        kind="knowledge atom"
        cascadeNote={places
          ? `Still referenced in ${places} place${places === 1 ? '' : 's'}: ${[...reuse.catalog.map(c => c.name), ...reuse.services.map(s => s.name), ...reuse.courses.map(c => c.title)].join(', ')}.`
          : 'Nothing references this atom.'}
        onCancel={() => setConfirming(false)}
        onConfirm={() => { setConfirming(false); deleteRecord('knowledge', atom.id); onClose(); }}
      />
    </>
  );
}

/** The one-sentence summary, set as the lead of whatever follows it. */
function Lead({ children }) {
  const { t } = useTheme();
  if (!children) return null;
  return <p className={cx('text-base font-medium leading-snug max-w-[70ch]', t.textSecondary)}>{children}</p>;
}

/* ------------------------------------------------------------------ *
 * 1a · An article — read as prose, edited where it stands.
 * ------------------------------------------------------------------ */

function ArticleBlock({ atom, startEditing }) {
  const { t } = useTheme();
  const empty = !plain(atom.body);
  const [editing, setEditing] = useState(!!startEditing);

  return (
    /* D23: no "Article" label over the body — the card's header already says
     * it is an article. The Edit article button stays where it was. */
    <CardBlock
      action={
        <Button size="sm" variant={editing ? 'soft' : 'outline'} accent="blue" icon={editing ? Check : Pencil} onClick={() => setEditing(e => !e)}>
          {editing ? 'Done' : 'Edit article'}
        </Button>
      }
    >
      <Lead>{atom.summary}</Lead>
      {editing ? (
        <RichText
          key={atom.id}
          value={atom.body}
          accent="blue"
          minHeight="min-h-[18rem]"
          placeholder="Start with the answer, then the why, then what happens next…"
          onCommit={html => touch(atom.id, { body: html })}
        />
      ) : empty ? (
        <p className={cx('text-sm', t.textMuted)}>This article has no body yet.</p>
      ) : (
        <article
          /* Headings are styled by the shared .rhq-prose rules (D43). */
          className={cx('rhq-prose text-sm leading-relaxed space-y-3 max-w-[70ch]', t.text)}
          dangerouslySetInnerHTML={{ __html: atom.body }}
        />
      )}
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * 1b · A guide — the shipped carousel, and the slide editor under it.
 *
 * The carousel is the one the portal shows a reader: 16:9, paged by the reader,
 * caption underneath, no timer. It is IMPORTED, not redrawn (decisions
 * 2026-08-23), so what an author reads here is what a customer will see. It
 * reads the same store the editor writes, so it is also the live preview.
 * ------------------------------------------------------------------ */

const GuideCarousel = lazy(() => import('@/views/Portal.jsx')
  .then(m => ({ default: m.CarouselViewer || SlidesAsList })));

/** What a guide reads as if the carousel cannot be loaded: every screen, in order. */
function SlidesAsList({ atom }) {
  const { t } = useTheme();
  return (
    <ol className="space-y-3">
      {(atom.slides || []).map((s, i) => (
        <li key={s.id} className={cx('rounded-xl border p-3', t.bgCard, t.borderLight)}>
          <p className={cx('text-sm font-semibold', t.text)}>{i + 1}. {s.heading || 'Untitled screen'}</p>
          {s.caption && (
            <div className={cx('rhq-prose text-sm mt-1 leading-relaxed', t.textSecondary)}
              dangerouslySetInnerHTML={{ __html: s.caption }} />
          )}
        </li>
      ))}
    </ol>
  );
}

function GuideBlock({ atom, altGaps, startEditing }) {
  const { t } = useTheme();
  const [editing, setEditing] = useState(!!startEditing);
  const carousel = (
    <Suspense fallback={<div className={cx('rounded-2xl border aspect-video', t.bgSubtle, t.borderLight)} />}>
      <GuideCarousel atom={atom} />
    </Suspense>
  );

  return (
    <CardBlock
      label="Guide"
      className="@container"
      action={
        <Button size="sm" variant="outline" icon={editing ? Check : Pencil} onClick={() => setEditing(e => !e)}>
          {editing ? 'Done' : 'Edit slides'}
        </Button>
      }
    >
      <Lead>{atom.summary}</Lead>
      {altGaps.length > 0 && (
        <Banner accent="red" icon={AlertCircle} title={`${altGaps.length} image slide${altGaps.length === 1 ? '' : 's'} without alt text`}>
          Fix: {altGaps.map(s => s.heading || 'untitled slide').join(', ')}.
        </Banner>
      )}
      {editing ? (
        /* Editing: the slides, with the guide beside them as they will be read.
           It stays put while the list scrolls, as the request form's preview does. */
        <div className="grid grid-cols-1 @2xl:grid-cols-[minmax(0,1fr)_19rem] gap-5 items-start">
          <SlideEditor atom={atom} />
          <div className="@2xl:sticky @2xl:top-4 min-w-0">{carousel}</div>
        </div>
      ) : (
        /* Reading: sized so the strip that follows — where this atom is used —
           is on screen on arrival too. */
        <div className="max-w-[26rem] mx-auto w-full">{carousel}</div>
      )}
    </CardBlock>
  );
}

function SlideEditor({ atom }) {
  const { t } = useTheme();
  const slides = atom.slides || [];
  const [openId, setOpenId] = useState(slides[0]?.id || null);

  /* Every write reads the slides out of the store at the moment it lands, not
   * out of this render — a caption committing on blur and a heading typed in
   * the same breath must not overwrite each other. */
  const writeSlides = (fn) => touch(atom.id, (cur) => ({ slides: fn(cur.slides || []) }));

  const patchSlide = (id, patch) => writeSlides(list => list.map(s => (s.id === id ? { ...s, ...patch } : s)));

  const move = (id, delta) => writeSlides(list => {
    const index = list.findIndex(s => s.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= list.length) return list;
    const next = [...list];
    const [row] = next.splice(index, 1);
    next.splice(target, 0, row);
    return next;
  });

  const addSlide = () => {
    const s = {
      id: uid('sl'),
      type: 'image',
      url: 'slides/new-slide.svg',   // D40: a local placeholder, replaced by a real screenshot
      heading: 'New slide',
      caption: '',
      seconds: 5,
      alt: '',
    };
    writeSlides(list => [...list, s]);
    setOpenId(s.id);
  };

  const removeSlide = (id) => {
    writeSlides(list => list.filter(s => s.id !== id));
    if (openId === id) setOpenId(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <GroupLabel>Slides</GroupLabel>
        <span className={cx('text-xs', t.textMuted)}>{slides.length} in reading order</span>
        <div className="flex-1" />
        <Button size="sm" variant="outline" icon={Plus} onClick={addSlide}>Add slide</Button>
      </div>
      {slides.length === 0 ? (
        <p className={cx('text-sm', t.textMuted)}>No slides yet.</p>
      ) : slides.map((s, i) => (
        <SlideCard
          key={s.id}
          slide={s}
          index={i}
          total={slides.length}
          open={s.id === openId}
          onToggle={() => setOpenId(s.id === openId ? null : s.id)}
          onPatch={patch => patchSlide(s.id, patch)}
          onMove={delta => move(s.id, delta)}
          onRemove={() => removeSlide(s.id)}
        />
      ))}
    </div>
  );
}

function SlideCard({ slide, index, total, open, onToggle, onPatch, onMove, onRemove }) {
  const { t, a } = useTheme();
  const c = a('purple');
  const TypeIcon = SLIDE_TYPES.find(x => x.value === slide.type)?.icon || ImageIcon;
  const altMissing = slide.type === 'image' && !String(slide.alt || '').trim();

  // The border carries three states, so it is chosen once rather than layered —
  // two competing border-colour utilities on one element resolve by stylesheet
  // order, which is not something a caller should be relying on.
  return (
    <div className={cx('rounded-xl border overflow-hidden', t.bgCard,
      altMissing ? 'border-red-400' : open ? c.borderStrong : t.borderLight)}>
      <div className={cx('flex items-center gap-2.5 px-3 py-2', open && c.soft)}>
        <span className={cx('w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-semibold flex-shrink-0',
          c.softStrong, c.fg)}>{index + 1}</span>
        <TypeIcon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />
        <button onClick={onToggle} aria-expanded={open} className="flex-1 min-w-0 text-left cursor-pointer">
          <p className={cx('text-sm font-medium truncate', t.text)}>{slide.heading || 'Untitled slide'}</p>
          <p className={cx('text-[11px] truncate', t.textMuted)}>
            {slide.seconds ? `${slide.seconds}s in the lesson player` : 'Manual advance'}
            {slide.caption ? ` · ${plain(slide.caption).slice(0, 48)}` : ''}
          </p>
        </button>
        {altMissing && <Chip accent="red" icon={AlertCircle}>Alt text required</Chip>}
        <IconButton icon={ChevronUp} label="Move up" onClick={() => onMove(-1)}
          className={index === 0 ? 'opacity-30 pointer-events-none' : undefined} />
        <IconButton icon={ChevronDown} label="Move down" onClick={() => onMove(1)}
          className={index === total - 1 ? 'opacity-30 pointer-events-none' : undefined} />
        <IconButton icon={Trash2} label="Delete slide" accent="red" onClick={onRemove} />
      </div>

      {open && (
        <div className={cx('border-t p-3 space-y-3', t.borderLight)}>
          <Field label="Slide type">
            <TileGroup value={slide.type} onChange={v => onPatch({ type: v })} columns={3} options={SLIDE_TYPES} />
          </Field>

          {slide.type !== 'text' && (
            <Field label={slide.type === 'video' ? 'Video URL' : 'Image URL'} required
              hint={slide.type === 'video' ? 'Hosted mp4.' : 'A screenshot; it is shown whole, never cropped.'}>
              <Input value={slide.url || ''} accent="purple" placeholder="https://…"
                onChange={e => onPatch({ url: e.target.value })} />
            </Field>
          )}

          <Field label="Heading" hint="Six words or fewer.">
            <Input value={slide.heading || ''} accent="purple" onChange={e => onPatch({ heading: e.target.value })} />
          </Field>

          <Field label="Caption">
            <RichText
              key={slide.id}
              value={slide.caption}
              accent="purple"
              minHeight="min-h-[5rem]"
              placeholder="Say what to do on this screen…"
              onCommit={html => onPatch({ caption: html })}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Auto-advance" hint="In the course lesson player. The help center is always paged by the reader.">
              <Select value={String(slide.seconds ?? 0)} accent="purple" options={SECONDS_OPTIONS}
                onChange={e => onPatch({ seconds: Number(e.target.value) })} />
            </Field>
            {slide.type === 'image' && (
              <Field label="Alt text" required
                error={altMissing ? 'Required.' : undefined}
                hint={altMissing ? undefined : 'Describe what the screenshot shows.'}>
                <Input value={slide.alt || ''} accent={altMissing ? 'red' : 'purple'}
                  placeholder="The settings page with two-step verification switched on"
                  onChange={e => onPatch({ alt: e.target.value })} />
              </Field>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 2 · USED IN — one strip, and every chip is a link.
 *
 * It also carries the one thing the old page could not do without leaving for
 * another module and finding the atom again in a picker: placing the atom in a
 * course. Six clicks across two modules; here it is the block's own action.
 * ------------------------------------------------------------------ */

function UsedInBlock({ atom, reuse, places, courses }) {
  const { t, a } = useTheme();
  const ext = externalState(atom, reuse);
  const draftInCourse = atom.status !== 'published' && reuse.courses.length > 0;
  const internalButPublic = atom.audience === 'internal'
    && reuse.catalog.some(c => c.audience === 'external' || c.audience === 'both');
  const none = <span className={cx('text-xs', t.textMuted)}>None</span>;

  return (
    <CardBlock
      label="Used in"
      note={places === 0 ? 'Not used anywhere yet' : `${places} place${places === 1 ? '' : 's'}`}
      action={<PlaceInCourse atom={atom} courses={courses} />}
    >
      <Facts rows={[
        {
          label: 'Catalog items',
          value: <LinkChipList items={reuse.catalog} max={8} empty={none} render={node => <CatalogChip node={node} />} />,
        },
        reuse.services.length > 0 && {
          label: 'Services',
          value: <LinkChipList items={reuse.services} max={8} render={item => <ServiceChip item={item} />} />,
        },
        {
          label: 'Courses',
          value: <LinkChipList items={reuse.courses} max={8} empty={none} render={course => <CourseChip course={course} />} />,
        },
        {
          label: 'Help center',
          value: (
            <span className={cx('flex items-start gap-1.5 text-xs', t.textSecondary)}>
              {ext.live
                ? <Check size={ICON.base} className={cx('flex-shrink-0 mt-0.5', a(ext.hue).fg)} />
                : <AlertCircle size={ICON.base} className={cx('flex-shrink-0 mt-0.5', a(ext.hue).fg)} />}
              <span>{ext.headline}</span>
            </span>
          ),
        },
      ]} />

      {draftInCourse && (
        <Banner accent="amber" icon={AlertCircle} title="A course includes this atom, but it is not published">
          Learners on {reuse.courses.map(c => c.title).join(', ')} cannot read it until it is.
        </Banner>
      )}
      {internalButPublic && (
        <Banner accent="amber" icon={AlertCircle} title="Linked from a customer-facing catalog item">
          The audience is <strong className={t.text}>Internal</strong>, so customers who reach that item will not be shown it.
        </Banner>
      )}
    </CardBlock>
  );
}

/**
 * Place the atom in a course — by reference. The course's module gains this
 * atom's id in `lessonIds`; nothing is copied, which is Rule 0. A course carries
 * a lesson once, so a course that already has it says so instead of offering it.
 */
function PlaceInCourse({ atom, courses }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const closedAt = useRef(0);

  const place = (course, mod) => {
    patchIn('courses', course.id, (cur) => ({
      modules: (cur.modules || []).map(m => (m.id === mod.id && !(m.lessonIds || []).includes(atom.id)
        ? { ...m, lessonIds: [...(m.lessonIds || []), atom.id] }
        : m)),
      updatedAt: nowISO(),
    }));
    setOpen(false);
  };

  return (
    <div className="relative">
      <Button size="sm" variant="outline" icon={Plus} aria-expanded={open}
        onClick={() => { if (!open && Date.now() - closedAt.current > 400) setOpen(true); }}>
        Add to a course
      </Button>
      <Menu open={open} onClose={() => { closedAt.current = Date.now(); setOpen(false); }} align="right" width="w-80">
        <MenuLabel>Place as a lesson in</MenuLabel>
        <div className="max-h-72 overflow-y-auto pb-1">
          {courses.length === 0 && <p className={cx('px-3 py-3 text-xs', t.textMuted)}>There are no courses yet.</p>}
          {courses.map(course => {
            const has = (course.modules || []).some(m => (m.lessonIds || []).includes(atom.id));
            return (
              <div key={course.id}>
                <p className={cx('px-3 pt-2 pb-0.5 text-[11px] font-semibold truncate', t.textSecondary)} title={course.title}>
                  {course.title}
                </p>
                {has ? (
                  <p className={cx('px-3 pb-1.5 text-xs flex items-center gap-1.5', t.textMuted)}>
                    <Check size={ICON.sm} /> Already a lesson in this course
                  </p>
                ) : (course.modules || []).length === 0 ? (
                  <p className={cx('px-3 pb-1.5 text-xs', t.textMuted)}>This course has no modules yet.</p>
                ) : (course.modules || []).map(mod => (
                  <MenuItem
                    key={mod.id}
                    icon={Layers}
                    accent="indigo"
                    label={mod.title || 'Untitled module'}
                    hint={`${(mod.lessonIds || []).length} lesson${(mod.lessonIds || []).length === 1 ? '' : 's'} — adds this one at the end`}
                    onClick={() => place(course, mod)}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </Menu>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 3 · THE LESSON — what makes the same atom teachable.
 *
 * Objective, minutes and the knowledge check belong to the ATOM, so every
 * course that places it asks the same question. Prerequisites do not: which
 * lesson must come first is a fact about a course, it is set on the course
 * (plan.md W9.5), and the field that used to sit here was read by no gate.
 * ------------------------------------------------------------------ */

function LessonBlock({ atom }) {
  const { t, a } = useTheme();
  const [editing, setEditing] = useState(false);
  const questions = atom.check || [];

  return (
    <CardBlock
      label="As a lesson"
      note={questions.length ? `${questions.length} check question${questions.length === 1 ? '' : 's'}` : 'No knowledge check yet'}
      action={
        <Button size="sm" variant="soft" accent="indigo" icon={editing ? Check : Pencil} onClick={() => setEditing(e => !e)}>
          {editing ? 'Done' : 'Edit lesson'}
        </Button>
      }
    >
      {editing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-[minmax(0,1fr)_9rem] gap-3">
            <Field label="Objective" required>
              <Textarea rows={2} accent="indigo" value={atom.objective || ''}
                placeholder="After this you can…"
                onChange={e => touch(atom.id, { objective: e.target.value })} />
            </Field>
            <Field label="Estimated minutes">
              <Input type="number" min="1" accent="indigo" value={atom.minutes ?? ''}
                onChange={e => touch(atom.id, { minutes: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <CheckEditor atom={atom} questions={questions} />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <EntityTag kind="lesson" className="flex-shrink-0 mt-0.5" />
            <p className={cx('text-sm leading-relaxed', atom.objective ? t.text : t.textMuted)}>
              {atom.objective || 'No objective yet — say what a learner can do after this.'}
            </p>
          </div>
          {questions.length > 0 && (
            <ol className="space-y-1.5">
              {questions.map((q, i) => {
                const right = (q.options || []).filter(o => o.correct).map(o => o.label).filter(Boolean);
                return (
                  <li key={q.id} className={cx('rounded-lg border px-3 py-2', t.bgCard, t.borderLight)}>
                    <p className={cx('text-sm', t.text)}>
                      <span className={cx('text-[11px] font-semibold mr-2', a('amber').fg)}>Q{i + 1}</span>
                      {q.prompt || 'Untitled question'}
                    </p>
                    <p className={cx('text-xs mt-0.5', t.textMuted)}>
                      {questionTypeLabel(q.type)} · {right.length ? `correct: ${right.join(', ')}` : 'no correct answer marked'}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * 4 · PROPERTIES — what the atom is called and how it is found. Who owns it,
 * who may read it and whether it is live are on the strip at the top.
 * ------------------------------------------------------------------ */

function PropertiesBlock({ atom }) {
  const { t } = useTheme();
  const [editing, setEditing] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const f = fmt(atom);
  const pct = helpfulPct(atom);
  const tags = atom.tags || [];

  const addTag = () => {
    const v = tagDraft.trim().toLowerCase();
    if (v && !tags.includes(v)) touch(atom.id, { tags: [...tags, v] });
    setTagDraft('');
  };

  return (
    <CardBlock
      label="Properties"
      action={
        <Button size="sm" variant="soft" accent={f.hue} icon={editing ? Check : Pencil} onClick={() => setEditing(e => !e)}>
          {editing ? 'Done' : 'Edit properties'}
        </Button>
      }
    >
      {editing ? (
        <div className="space-y-3">
          <Field label="Title" required>
            <Input value={atom.title} accent={f.hue} onChange={e => touch(atom.id, { title: e.target.value })} />
          </Field>
          <Field label="Summary" hint="One sentence. It leads the article and is what a list row shows.">
            <Textarea rows={2} value={atom.summary || ''} accent={f.hue}
              onChange={e => touch(atom.id, { summary: e.target.value })} />
          </Field>
          <Field label="Tags">
            <div className="flex flex-wrap gap-1 mb-2">
              {tags.map(tg => (
                <Chip key={tg} accent="blue" icon={Tag}
                  onRemove={() => touch(atom.id, { tags: tags.filter(x => x !== tg) })}>{tg}</Chip>
              ))}
              {tags.length === 0 && <span className={cx('text-xs', t.textMuted)}>No tags yet</span>}
            </div>
            <div className="flex gap-2">
              <Input value={tagDraft} accent="blue" placeholder="Add a tag…"
                onChange={e => setTagDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} />
              <Button variant="soft" accent="blue" icon={Plus} onClick={addTag}>Add tag</Button>
            </div>
          </Field>
        </div>
      ) : (
        <Facts rows={[
          {
            label: 'Tags',
            value: tags.length
              ? <span className="flex flex-wrap gap-1">{tags.map(tg => <Chip key={tg} accent="blue" icon={Tag}>{tg}</Chip>)}</span>
              : <span className={cx('text-xs', t.textMuted)}>No tags yet</span>,
          },
          {
            label: 'Read',
            value: joinDots([
              `${(atom.views || 0).toLocaleString()} views`,
              pct != null && `${pct}% found it helpful (${(atom.helpfulYes || 0).toLocaleString()} of ${((atom.helpfulYes || 0) + (atom.helpfulNo || 0)).toLocaleString()})`,
            ]),
          },
          { label: 'Atom id', value: <code className={cx('text-xs', t.textSecondary)}>{atom.id}</code> },
        ]} />
      )}
    </CardBlock>
  );
}

/* ==================================================================== *
 * Rich text
 *
 * THE CONSTRAINT THAT SHAPES THIS COMPONENT: a contentEditable node whose
 * innerHTML is re-assigned on every render loses the caret to the start of the
 * node on every keystroke. So the DOM is seeded exactly ONCE behind a ref guard
 * and the value is committed back to the store when the editor is left. Callers
 * pass a `key` tied to the record id, which is what makes switching records
 * still work.
 *
 * "Left" has to include being closed. In a card the editor can go away with
 * the caret still in it — Escape, the Close button, a chip that swaps the card —
 * and a blur is not promised then. So what was typed is held in a ref as it is
 * typed and written on blur OR on unmount, whichever comes first; an edit that
 * was on screen is never dropped silently.
 * ==================================================================== */

const IS_MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || '');

/** One formatting button. Pressing it must not take the caret out of the text, so the press never moves focus. */
function EditorTool({ tool }) {
  const { t } = useTheme();
  const tip = tool.key ? `${tool.label}: ${IS_MAC ? '⌘' : 'Ctrl'} + ${tool.key}` : tool.label;
  return (
    <Tooltip text={tip}>
      <button type="button" aria-label={tool.label} aria-pressed={!!tool.on} onMouseDown={e => e.preventDefault()} onClick={tool.run}
        className={cx('w-7 h-7 rounded-lg flex items-center justify-center transition-colors', t.focus,
          tool.on ? cx(t.raised, t.text) : cx(t.textSecondary, t.bgHover))}>
        <tool.icon size={ICON.md} aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

/** What the paragraph under the caret is, and the menu that changes it. */
function StyleMenu({ heading, onPick }) {
  const { t } = useTheme();
  const pop = usePopup();
  const pick = (tag) => { onPick(tag); pop.close(); };
  const now = heading ? 'Heading' : 'Body text';
  return (
    /* The press never leaves the text: the selection is what the pick applies to. */
    <span className="relative inline-flex" ref={pop.ref} onMouseDown={e => e.preventDefault()}>
      <button type="button" onClick={pop.toggle} aria-expanded={pop.open} aria-haspopup="menu" aria-label={`Text style: ${now}`} title="Text style"
        className={cx('flex items-center justify-between gap-1.5 h-[30px] w-[6.75rem] px-3 rounded-[10px] text-sm font-medium', t.well, t.focus, t.textSecondary)}>
        {now} <ChevronDown size={ICON.base} aria-hidden="true" className={cx('transition-transform', pop.open && 'rotate-180')} />
      </button>
      <FloatMenu open={pop.open} anchorRef={pop.ref} width={176}>
        <MenuItem icon={Type} label="Body text" selected={!heading} onClick={() => pick('p')} />
        <MenuItem icon={Heading3} label="Heading" selected={heading} onClick={() => pick('h3')} />
      </FloatMenu>
    </span>
  );
}

function RichText({ value, onCommit, placeholder = 'Write…', minHeight = 'min-h-[10rem]', accent = 'blue' }) {
  const { t, a } = useTheme();
  const ref = useRef(null);
  const seeded = useRef(false);
  const pending = useRef(null);          // html typed and not yet written
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;
  const [marks, setMarks] = useState({});

  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    if (ref.current) ref.current.innerHTML = value || '';
  }, [value]);

  const flush = useCallback(() => {
    if (pending.current == null) return;
    const html = pending.current;
    pending.current = null;
    commitRef.current(html);
  }, []);
  useEffect(() => flush, [flush]);

  const note = () => { if (ref.current) pending.current = ref.current.innerHTML; };

  const sync = useCallback(() => {
    try {
      setMarks({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        bullet: document.queryCommandState('insertUnorderedList'),
        number: document.queryCommandState('insertOrderedList'),
        heading: /^h[1-6]$/i.test(document.queryCommandValue('formatBlock') || ''),
      });
    } catch { /* queryCommandState is unavailable in some engines; toolbar just stays neutral */ }
  }, []);

  const run = useCallback((cmd, arg) => {
    if (ref.current) ref.current.focus();
    try { document.execCommand(cmd, false, arg); } catch { /* unsupported command */ }
    if (ref.current) pending.current = ref.current.innerHTML;
    sync();
  }, [sync]);

  const tools = [
    { id: 'bold', icon: Bold, label: 'Bold', key: 'B', on: marks.bold, run: () => run('bold') },
    { id: 'italic', icon: Italic, label: 'Italic', key: 'I', on: marks.italic, run: () => run('italic') },
    { id: 'underline', icon: Underline, label: 'Underline', key: 'U', on: marks.underline, run: () => run('underline') },
  ];
  const lists = [
    { id: 'bullet', icon: List, label: 'Bullet list', on: marks.bullet, run: () => run('insertUnorderedList') },
    { id: 'number', icon: ListOrdered, label: 'Numbered list', on: marks.number, run: () => run('insertOrderedList') },
  ];

  return (
    <div>
      <div role="toolbar" aria-label="Formatting" className={cx('flex items-center gap-1 p-1.5 rounded-[14px] border mb-2', t.raised)}>
        <StyleMenu heading={!!marks.heading} onPick={(tag) => run('formatBlock', tag)} />
        <Divider vertical className="mx-1.5 my-1.5" />
        {tools.map(x => <EditorTool key={x.id} tool={x} />)}
        <Divider vertical className="mx-1.5 my-1.5" />
        <span className={cx('inline-flex p-px rounded-[10px] gap-0.5', t.well)}>
          {lists.map(x => <EditorTool key={x.id} tool={x} />)}
        </span>
        <span className={cx('ml-auto text-[10px] pr-1.5 hidden sm:block', t.textMuted)}>Saves when you click away</span>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder}
        data-placeholder={placeholder}
        onInput={note}
        onBlur={flush}
        onKeyUp={sync}
        onMouseUp={sync}
        onFocus={sync}
        className={cx('rhq-prose rounded-xl border px-3 py-2.5 text-sm leading-relaxed outline-none overflow-auto', t.bgCard, t.borderLight,
          minHeight, t.text, a(accent).ring)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Knowledge check editor
 * ------------------------------------------------------------------ */

const BOOLEAN_OPTIONS = () => ([
  { id: uid('o'), label: 'True', correct: true },
  { id: uid('o'), label: 'False', correct: false },
]);

function CheckEditor({ atom, questions }) {
  const { t } = useTheme();

  const writeQuestions = (fn) => touch(atom.id, (cur) => ({ check: fn(cur.check || []) }));

  const addQuestion = () => writeQuestions(list => [...list, {
    id: uid('q'),
    type: 'single',
    prompt: '',
    options: [
      { id: uid('o'), label: '', correct: true },
      { id: uid('o'), label: '', correct: false },
    ],
    explanation: '',
  }]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <GroupLabel>Knowledge check</GroupLabel>
        <span className={cx('text-xs', t.textMuted)}>Asked wherever this atom is a lesson</span>
        <div className="flex-1" />
        <Button size="sm" variant="soft" accent="amber" icon={Plus} onClick={addQuestion}>Add question</Button>
      </div>

      {questions.length === 0 ? (
        <p className={cx('text-sm', t.textMuted)}>No check on this atom.</p>
      ) : (
        <div className="space-y-2">
          {questions.map((q, i) => (
            <QuestionCard
              key={q.id}
              question={q}
              index={i}
              onPatch={patch => writeQuestions(list => list.map(x => (x.id === q.id ? { ...x, ...patch } : x)))}
              onRemove={() => writeQuestions(list => list.filter(x => x.id !== q.id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionCard({ question, index, onPatch, onRemove }) {
  const { t } = useTheme();
  const isBool = question.type === 'boolean';
  const options = question.options || [];
  const noCorrect = !options.some(o => o.correct);

  const setType = (type) => {
    if (type === 'boolean') onPatch({ type, options: BOOLEAN_OPTIONS() });
    else if (isBool) onPatch({ type, options: [{ id: uid('o'), label: '', correct: true }, { id: uid('o'), label: '', correct: false }] });
    else onPatch({ type });
  };

  const toggleCorrect = (id) => {
    onPatch({
      options: options.map(o => o.id === id
        ? { ...o, correct: !o.correct }
        : (question.type === 'multi' ? o : { ...o, correct: false })),
    });
  };

  return (
    <div className={cx('rounded-xl border overflow-hidden', t.bgCard,
      noCorrect ? 'border-red-400' : t.borderLight)}>
      <div className={cx('flex items-center gap-2 px-3 py-2 border-b', t.borderLight)}>
        <span className={cx('text-[11px] font-semibold', t.textMuted)}>Q{index + 1}</span>
        <div className="flex-1" />
        {noCorrect && <Chip accent="red" icon={AlertCircle}>No correct answer marked</Chip>}
        <IconButton icon={Trash2} label="Delete question" accent="red" onClick={onRemove} />
      </div>
      <div className="p-3 space-y-3">
        <Field label="Prompt" required>
          <Input value={question.prompt} accent="amber" placeholder="Ask about the decision, not the wording…"
            onChange={e => onPatch({ prompt: e.target.value })} />
        </Field>
        <Field label="Answer type">
          <TileGroup value={question.type} onChange={setType} columns={3} options={QUESTION_TYPES} />
        </Field>
        <Field label={question.type === 'multi' ? 'Options — tick every correct one' : 'Options — tick the correct one'}>
          <div className="space-y-1.5">
            {options.map(o => (
              <div key={o.id} className="flex items-center gap-2">
                <Checkbox accent="amber" checked={o.correct} onChange={() => toggleCorrect(o.id)} />
                <Input
                  value={o.label}
                  accent="amber"
                  disabled={isBool}
                  className={isBool ? 'opacity-60' : undefined}
                  placeholder="Answer text"
                  onChange={e => onPatch({ options: options.map(x => (x.id === o.id ? { ...x, label: e.target.value } : x)) })}
                />
                {!isBool && (
                  <IconButton icon={X} label="Remove option" accent="red"
                    onClick={() => onPatch({ options: options.filter(x => x.id !== o.id) })} />
                )}
              </div>
            ))}
            {!isBool && (
              <Button size="xs" variant="ghost" icon={Plus}
                onClick={() => onPatch({ options: [...options, { id: uid('o'), label: '', correct: false }] })}>
                Add option
              </Button>
            )}
          </div>
        </Field>
        <Field label="Explanation" hint="Shown after the learner answers.">
          <Textarea rows={2} accent="amber" value={question.explanation || ''}
            onChange={e => onPatch({ explanation: e.target.value })} />
        </Field>
      </div>
    </div>
  );
}

/* ==================================================================== *
 * New atom
 *
 * A dialog, because the one thing that cannot be changed afterwards — article
 * or guide — has to be chosen before there is a record. It then opens the new
 * atom's card over the list, ready to be written.
 * ==================================================================== */

function NewAtomModal({ open, onClose }) {
  const { t } = useTheme();
  // The author owns what they create. Read the id from state rather than
  // spelling a person id into a view — those live in seed/ids.js.
  const currentUser = useStore(s => s.currentUser);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [format, setFormat] = useState('article');
  const [audience, setAudience] = useState('internal');
  const [objective, setObjective] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(''); setSummary(''); setFormat('article'); setAudience('internal'); setObjective('');
  }, [open]);

  const create = () => {
    if (!title.trim()) return;
    const id = uid('kb');
    const base = {
      id,
      title: title.trim(),
      summary: summary.trim() || 'No summary yet.',
      format,
      status: 'draft',
      audience,
      tags: [],
      ownerId: currentUser?.id || null,
      updatedAt: nowISO(),
      views: 0,
      helpfulYes: 0,
      helpfulNo: 0,
      objective: objective.trim(),
      minutes: format === 'guide' ? 4 : 5,
      prerequisiteIds: [],
      check: [],
    };
    addTo('knowledge', format === 'guide'
      ? {
        ...base,
        slides: [{
          id: uid('sl'), type: 'text', heading: 'First screen',
          caption: 'Say what the reader will be able to do by the end.', seconds: 5,
        }],
      }
      : { ...base, body: '' });
    onClose();
    handoff.fresh = id;
    openCard('knowledge', id);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      accent={FORMATS[format].hue}
      size="modalMd"
      icon={FORMATS[format].icon}
      title="New knowledge atom"
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>Starts as a draft</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module="knowledge" icon={Check} disabled={!title.trim()} onClick={create}>
              Create atom
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Format">
          <TileGroup value={format} onChange={setFormat} columns={2}
            options={[
              { value: 'article', label: 'Article', icon: BookOpen, accent: 'blue', hint: 'Rich text' },
              { value: 'guide', label: 'Guide', icon: LayoutGrid, accent: 'purple', hint: 'Slides' },
            ]} />
        </Field>

        <Field label="Title" required>
          <Input autoFocus value={title} accent={FORMATS[format].hue}
            placeholder="e.g. Reset your Northwind password"
            onChange={e => setTitle(e.target.value)} />
        </Field>

        <Field label="Summary" hint="One sentence.">
          <Textarea rows={2} value={summary} accent={FORMATS[format].hue}
            placeholder="What this covers, in the reader's language."
            onChange={e => setSummary(e.target.value)} />
        </Field>

        <Field label="Audience" hint={AUDIENCES[audience].hint}>
          <TileGroup value={audience} onChange={setAudience} columns={3}
            options={Object.entries(AUDIENCES).map(([value, m]) => ({ value, label: m.label, icon: m.icon, accent: m.hue }))} />
        </Field>

        <Field label="Objective" hint="Optional.">
          <Input value={objective} accent="indigo" placeholder="After this you can…"
            onChange={e => setObjective(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
