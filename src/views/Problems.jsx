import React, { useEffect, useMemo, useState } from 'react';
import {
  OctagonAlert, Inbox, GitBranch, BookOpen, Plus, Link2, TriangleAlert,
  Lightbulb, Microscope, Stethoscope, ShieldCheck, Archive, Building2, Users,
  CalendarDays, Check, ArrowRight, Layers, CircleDot,
  Wrench, ListFilter, LayoutGrid, Server, Siren, Target,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES, PRIORITY, priorityMeta, statusMeta,
  Button, Chip, ChipGroup, StatusPill, PriorityFlag,
  Avatar, AvatarStack, EmptyState, Card, Section, GroupLabel, ListRow,
  Banner, Divider,
  Field, Input, Textarea, NoteField, Select, Checkbox, TileGroup, SearchInput,
  Modal,
  SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, addTo, patchIn, uid, NOW, nowISO } from '@/store/store.js';
import { deleteRecord } from '@/lib/deleteRecord.js';
import { navigate, openCard } from '@/lib/router.js';
import { useMultiCompany, ownRecords } from '@/lib/tenancy.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { offerable, isActive } from '@/lib/people.js';
import {
  joinDots, CardStrip, LifecycleTrack, StripNote, Blocked, TilePicker, PeoplePicker,
  CardBlock, useEditing, useReveal, EditButton, STOP_EDITING, ReadText, Figure, RecordRow, RowPerson, LinkChip, InlinePicker, RecordFooter,
} from '@/service/recordCard.jsx';
import { nextChangeKey, defaultChangeWindow, changeBase } from '@/service/changeRecord.js';

/**
 * PROBLEM MANAGEMENT
 *
 * A ticket restores service for one person. A problem removes the cause for
 * everyone. The whole module exists to make one chain visible and walkable:
 *
 *     incidents  →  problem (root cause + workaround)  →  change (permanent fix)
 *
 * Two rules are enforced rather than described:
 *
 *  1. A KNOWN ERROR MUST HAVE A WORKAROUND. "Known error" is not a mood — it is
 *     the ITIL state that promises support agents a documented way to restore
 *     service today. Publishing one with an empty workaround hands them a label
 *     and nothing else, so the transition is blocked and the reason is shown.
 *
 *  2. NOTHING RESOLVES ITSELF QUIETLY. Linking an incident does not close it,
 *     closing a problem does not close its incidents, and a workaround that
 *     lives only in this record never reaches the agent working the ticket.
 *     Each of those is stated in a <Banner> at the moment it matters.
 *
 * Problem records are seeded by src/store/seed/service.js. Tickets, changes and
 * knowledge atoms are owned by other modules; this view only reads them and
 * stores their ids — a knowledge atom is cited, never copied (Rule 0).
 *
 * ADDRESS (2026-11-27): `#/problems/<open|known|resolved|all>` names the page
 * and `?card=problem:<id>` the record. The chain above is WALKED IN PLACE: an
 * incident, the fixing change and a knowledge atom each open as their own card
 * over this page, with one step back to the problem. Following the fix used to
 * leave the reader in Change Management with no way back but the browser's.
 */

const HUE = ENTITIES.problem.hue;              // fuchsia — the problem colour, everywhere
const TICKET_HUE = ENTITIES.ticket.hue;        // rose
const CHANGE_HUE = ENTITIES.change.hue;        // orange
const KB_HUE = ENTITIES.article.hue;           // blue
const GUIDE_HUE = ENTITIES.guide.hue;          // purple
const MODULE = 'problems';                     // signature gradient key: header tile + primary action

/**
 * A knowledge atom is drawn with the registry's own colour and icon for its
 * format, so an atom looks the same here as it does in the Knowledge library.
 */
function atomHue(atom) {
  return atom?.format === 'guide' ? GUIDE_HUE : KB_HUE;
}

function atomIcon(atom) {
  return atom?.format === 'guide' ? LayoutGrid : BookOpen;
}

/* ==================================================================== *
 * Lifecycle
 * ==================================================================== */

const LIFECYCLE = [
  {
    key: 'new', label: 'New', icon: OctagonAlert,
    hint: 'Recorded. Repeating incidents have been grouped into one cause, but nobody owns the diagnosis yet.',
  },
  {
    key: 'investigating', label: 'Investigating', icon: Microscope,
    hint: 'Someone owns it. The symptom is captured; the root cause is a hypothesis until it is written down.',
  },
  {
    key: 'known_error', label: 'Known error', icon: Lightbulb,
    hint: 'Root cause understood and a workaround documented. Support can restore service today while the fix is built.',
  },
  {
    key: 'resolved', label: 'Resolved', icon: ShieldCheck,
    hint: 'A permanent fix has shipped. The workaround is history — incidents should stop arriving.',
  },
  {
    key: 'closed', label: 'Closed', icon: Archive,
    hint: 'Reviewed and filed. Kept searchable so the next recurrence is recognized in minutes, not weeks.',
  },
];

const LIFECYCLE_KEYS = LIFECYCLE.map(s => s.key);
const STAGE_ICONS = {
  new: OctagonAlert, investigating: Microscope, known_error: Lightbulb,
  resolved: ShieldCheck, closed: Archive,
};

function stageIcon(key) {
  return STAGE_ICONS[key] || OctagonAlert;
}

/** The next state a human would normally move to, and the words for the button. */
const NEXT_ACTION = {
  new: { to: 'investigating', label: 'Start investigating', icon: Microscope },
  investigating: { to: 'known_error', label: 'Publish as known error', icon: Lightbulb },
  known_error: { to: 'resolved', label: 'Mark resolved', icon: ShieldCheck },
  resolved: { to: 'closed', label: 'Close problem', icon: Archive },
  closed: null,
};

/**
 * THE MENU: which slice of the lifecycle is on screen. It carries its own
 * counts — each is the number of rows its list will show — and it is in the
 * ADDRESS (`#/problems/known`). It was local state, so a reload or a shared
 * link fell back to Open, and Open hides a resolved problem.
 *
 * It is also the ONLY control that narrows by state. A Status filter used to
 * sit beside it on the same header, so "Resolved" in one and "Investigating"
 * in the other made an empty list with nothing to say why.
 */
const LENSES = [
  { value: 'open', label: 'Open', icon: OctagonAlert, accent: HUE },
  { value: 'known', label: 'Known errors', icon: Lightbulb, accent: 'orange' },
  { value: 'resolved', label: 'Resolved', icon: ShieldCheck, accent: 'emerald' },
  { value: 'all', label: 'All', icon: Layers, accent: 'slate' },
];

const LENS_KEYS = LENSES.map(x => x.value);

function inLens(problem, lens) {
  const s = problem.status;
  if (lens === 'known') return s === 'known_error';
  if (lens === 'resolved') return s === 'resolved' || s === 'closed';
  if (lens === 'all') return true;
  return s === 'new' || s === 'investigating' || s === 'known_error';
}

const PRIORITY_KEYS = ['urgent', 'high', 'medium', 'low'];

/* ==================================================================== *
 * Normalisation + small formatters
 *
 * The seed owns the shape; this view refuses to render `undefined` no matter
 * what reaches it, because a half-written seed should degrade to "not recorded"
 * rather than to a blank panel.
 * ==================================================================== */

/**
 * The seed writes a problem's workaround as a structured record
 * (`{ summary, steps[], knowledgeId }`) because that is how one is authored.
 * The editor below is a single prose field, so the structure is flattened into
 * the text a support agent would actually read. Editing writes plain text back,
 * which is why every reader must accept BOTH shapes — a record touched in the
 * demo and one straight from the seed have to render identically.
 */
function workaroundText(w) {
  if (!w) return '';
  if (typeof w === 'string') return w;
  const lines = [];
  if (w.summary) lines.push(w.summary);
  (w.steps || []).forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  return lines.join('\n');
}

function workaroundAtomIds(p) {
  if (Array.isArray(p.knowledgeIds)) return p.knowledgeIds;
  const id = p.workaround && typeof p.workaround === 'object' ? p.workaround.knowledgeId : null;
  return id ? [id] : [];
}

function normalize(p) {
  return {
    ...p,
    key: p.key || p.id,
    title: p.title || 'Untitled problem',
    description: p.description || '',
    status: LIFECYCLE_KEYS.includes(p.status) ? p.status : 'new',
    priority: PRIORITY[p.priority] ? p.priority : 'medium',
    // The seed calls the owner `ownerId` and the symptom `symptoms`. Prefer the
    // edited field when it EXISTS (so clearing an assignee to null sticks rather
    // than falling back to the seeded owner), otherwise read the seed's name.
    assigneeId: p.assigneeId !== undefined ? p.assigneeId : (p.ownerId ?? null),
    symptom: p.symptom || p.symptoms || '',
    rootCause: p.rootCause || '',
    workaround: workaroundText(p.workaround),
    workaroundPublished: !!(p.workaround && typeof p.workaround === 'object' && p.workaround.publishedToPortal),
    linkedTicketIds: p.linkedTicketIds || [],
    knowledgeIds: workaroundAtomIds(p),
    resolvedByChangeId: p.resolvedByChangeId || null,
    // `firstSeenAt` is this view's name for the moment the cause started
    // producing incidents; the seed records it as `identifiedAt`.
    firstSeenAt: p.firstSeenAt || p.identifiedAt || p.createdAt || null,
    impactStatement: typeof p.impact === 'string' ? p.impact : '',
    affectedServices: p.affectedServices || [],
    category: p.category || '',
    labels: p.labels || [],
    rca: p.rca && Array.isArray(p.rca.statements) ? p.rca : null,
  };
}

/** Human label for the RCA technique the investigator used. */
const RCA_TECHNIQUE = {
  five_whys: 'Five whys',
  timeline: 'Timeline',
  fishbone: 'Cause and effect',
  fault_tree: 'Fault tree',
};

function hasWorkaround(p) {
  return String(p.workaround || '').trim().length > 0;
}

function isKnownErrorViolation(p) {
  return p.status === 'known_error' && !hasWorkaround(p);
}

/**
 * The "Has workaround" filter. It is the one question this module is built to
 * answer at a glance — a problem with a documented workaround is something
 * support can act on today, and one without it is not, whatever its state says.
 */
const WORKAROUND_BUCKETS = [
  { value: 'documented', label: 'Documented' },
  { value: 'missing', label: 'Missing' },
];

function workaroundBucket(p) {
  return hasWorkaround(p) ? 'documented' : 'missing';
}

function fmtDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function daysSince(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const ms = NOW.getTime() - d.getTime();
  return Math.max(0, Math.round(ms / 86400000));
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

function unique(list) {
  return Array.from(new Set(list));
}

/**
 * Continue the workspace's own numbering rather than imposing one. The seed
 * runs PRB-201…PRB-205, so the width is taken from the records on hand — a new
 * record numbered PRB-0206 next to PRB-205 reads as a different system.
 */
function nextProblemKey(problems) {
  let max = 200;
  let width = 3;
  for (const p of problems || []) {
    const m = /PRB-(\d+)/.exec(String(p.key || ''));
    if (!m) continue;
    max = Math.max(max, Number(m[1]));
    width = Math.max(width, m[1].length);
  }
  return `PRB-${String(max + 1).padStart(width, '0')}`;
}

/* ==================================================================== *
 * Reading records other modules own
 * ==================================================================== */

function ticketTitleOf(t) {
  return t.subject || t.title || t.id;
}

function ticketRefOf(t) {
  return t.key || t.number || t.id;
}

function ticketDateOf(t) {
  return t.createdAt || t.openedAt || t.created || null;
}

function ticketIsOpen(t) {
  return !['resolved', 'closed', 'cancelled'].includes(t.status);
}

/** Who raised a ticket — with their id where there is one, because a person with an id is a link. */
function requesterOf(ticket, people) {
  const contact = people.contacts.find(c => c.id === ticket.contactId);
  if (contact) return { id: contact.id, name: contact.name };
  const person = people.directory.find(p => p.id === (ticket.requesterId || ticket.requestedById));
  if (person) return { id: person.id, name: person.name };
  return ticket.requesterName ? { id: null, name: ticket.requesterName } : null;
}

function requesterNameOf(ticket, people) {
  return requesterOf(ticket, people)?.name || null;
}

/**
 * Who is hurt by this incident. External deployments answer "which customer",
 * internal deployments answer "which team" — one record type, two vocabularies,
 * which is exactly the split RelayHQ exists to hold on one substrate.
 */
function affiliationOf(ticket, people) {
  const contact = people.contacts.find(c => c.id === ticket.contactId);
  const orgId = ticket.orgId || ticket.organizationId || contact?.orgId || null;
  /* Every ticket carries a company now, including the twelve that are the
   * operator's own. The operator is the one row with no parent, and a ticket
   * raised by staff is a TEAM's — so the self row falls through to the
   * department below rather than reporting Northwind as an account with no
   * plan, which is what an unqualified lookup started doing. */
  const org = people.organizations.find(o => o.id === orgId && o.parentId != null);
  if (org) return { kind: 'org', id: org.id, name: org.name, plan: org.plan };
  const person = people.directory.find(p => p.id === (ticket.requesterId || ticket.requestedById));
  if (person?.department) return { kind: 'team', name: person.department };
  return null;
}

/** The impact summary: how many tickets, who is affected, when it started. */
function impactOf(problem, tickets, people) {
  const ids = problem.linkedTicketIds || [];
  const found = [];
  const dangling = [];
  for (const id of ids) {
    const t = tickets.find(x => x.id === id);
    if (t) found.push(t); else dangling.push(id);
  }

  const orgs = new Map();      // id → name: a customer is a record, so it keeps its id
  const teams = [];
  for (const t of found) {
    const aff = affiliationOf(t, people);
    if (!aff) continue;
    if (aff.kind === 'org') orgs.set(aff.id, aff.name); else teams.push(aff.name);
  }

  const requesters = unique(found.map(t => requesterNameOf(t, people)).filter(Boolean));
  const dates = found.map(ticketDateOf).filter(Boolean).sort();
  const firstSeen = problem.firstSeenAt || dates[0] || problem.createdAt || null;
  const latest = dates.length ? dates[dates.length - 1] : null;

  return {
    tickets: found,
    dangling,
    orgs: [...orgs].map(([id, name]) => ({ id, name })),
    teams: unique(teams),
    requesters,
    firstSeen,
    latest,
    open: found.filter(ticketIsOpen).length,
    days: daysSince(firstSeen),
  };
}

/* ==================================================================== *
 * THE VIEW
 * ==================================================================== */

/**
 * An address written before 2026-11-27 named the record in the PATH —
 * `#/problems/prb-sync-334`, `#/problems/PRB-202`, `#/problems/open/prb-sync-334`.
 * The second segment is only ever the menu now, so those are read once, here,
 * and replaced by the page plus the card.
 */
function legacyProblemId(route) {
  if (route?.id) return route.id;
  const sub = route?.sub;
  if (!sub || LENS_KEYS.includes(sub)) return null;
  return sub;
}

export default function Problems({ route }) {
  const multiCompany = useMultiCompany();
  const selfOrgId = useStore(s => s.settings?.selfOrgId || null);
  const stored = useStore(s => s.problems || []);
  /* Single-company mode shows the operator's own problems. Every seeded problem
   * is Northwind's, so this hides nothing today; it is the rule, kept. The
   * CUSTOMERS a problem hurts are still named on it — a customer is a
   * requester, and that is the external customer-service product. */
  const raw = useMemo(() => ownRecords(stored, multiCompany, selfOrgId), [stored, multiCompany, selfOrgId]);
  const tickets = useStore(s => s.tickets || []);
  const contacts = useStore(s => s.contacts || []);
  const organizations = useStore(s => s.organizations || []);
  const directory = useStore(s => s.directory || []);

  const [creating, setCreating] = useState(false);

  /* One header state: the multi-select filter values and the in-page query. The
   * filter bar carries both and is always on screen, so a filter can never be
   * on while its control is hidden. */
  const [filters, setFilters] = useState({});
  const [search, setSearch] = useState('');

  const lens = LENS_KEYS.includes(route?.sub) ? route.sub : 'open';

  const legacyId = legacyProblemId(route);
  useEffect(() => {
    if (!legacyId) return;
    // `replace`, not a push: the old address must not sit in history, or Back
    // from the card would bounce straight forward into it again.
    window.location.replace(`#/problems/${lens}?card=problem:${encodeURIComponent(legacyId)}`);
  }, [legacyId, lens]);

  const problems = useMemo(() => raw.map(normalize), [raw]);
  const people = useMemo(() => ({ contacts, organizations, directory }), [contacts, organizations, directory]);

  const rows = useMemo(
    () => problems.map(p => ({ problem: p, impact: impactOf(p, tickets, people) })),
    [problems, tickets, people],
  );

  /* Everything except the menu — so the menu's counts reflect the filters. */
  const preLens = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter(({ problem: p }) => {
      if (!passes(filters.priority, p.priority)) return false;
      if (!passes(filters.workaround, workaroundBucket(p))) return false;
      // Search layers ON TOP of the filters rather than replacing them.
      if (needle) {
        const hay = `${p.key} ${p.title} ${p.description} ${p.symptom} ${p.rootCause} ${p.workaround}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [rows, filters, search]);

  const shown = useMemo(() => preLens
    .filter(r => inLens(r.problem, lens))
    .sort((a, b) => {
      const pr = priorityMeta(b.problem.priority).rank - priorityMeta(a.problem.priority).rank;
      if (pr) return pr;
      return b.impact.tickets.length - a.impact.tickets.length;
    }), [preLens, lens]);

  const lensItems = LENSES.map(l => ({
    ...l,
    count: preLens.filter(r => inLens(r.problem, l.value)).length,
  }));

  const violations = useMemo(() => problems.filter(isKnownErrorViolation), [problems]);

  /* Counts are computed over EVERY problem, not the filtered view, so an option
   * says how many records exist rather than how many survive the filters already
   * set — the latter reads as options vanishing as you work. */
  const FILTER_DEFS = useMemo(() => {
    const byPriority = optionCounts(problems, p => p.priority);
    const byWorkaround = optionCounts(problems, workaroundBucket);
    return [
      {
        id: 'priority', label: 'Priority', icon: ListFilter,
        options: PRIORITY_KEYS.map(k => ({ value: k, label: priorityMeta(k).label, count: byPriority.get(k) || 0 })),
      },
      {
        id: 'workaround', label: 'Has workaround', icon: Lightbulb,
        options: WORKAROUND_BUCKETS.map(b => ({ value: b.value, label: b.label, count: byWorkaround.get(b.value) || 0 })),
      },
    ];
  }, [problems]);

  const clearFilters = () => { setFilters({}); setSearch(''); };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={OctagonAlert}
        module={MODULE}
        accent={HUE}
        title="Problem Management"
        /* The subtitle always tells the truth about what is on screen: the
         * resting label when nothing narrows the list, "9 of 20 shown" when
         * something does. */
        subtitle={subsetLabel(
          shown.length,
          problems.length,
          plural(problems.length, 'problem', 'problems'),
        )}
        /* The menu is centred in row 1, between the module identity and the
         * primary action, so it holds still while either of them changes width.
         * It is the only thing that changes the page, and it is in the address. */
        nav={<SubTabs inline items={lensItems} value={lens} onChange={(v) => navigate('problems', v)} />}
        primary={<Button variant="grad" module={MODULE} icon={Plus} onClick={() => setCreating(true)}>New problem</Button>}
        filterBar={
          <FilterBar
            accent={HUE}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch
                value={search}
                onChange={setSearch}
                /* Names its own scope, so it can never be mistaken for the global
                 * field in the bar above. */
                scope={`${lensItems.find(l => l.value === lens)?.count ?? problems.length} problems`}
                accent={HUE}
              />
            }
          />
        }
      />

      {/* THE RECORD IS A POP-UP CARD OVER THIS PAGE, and this module does not
        * mount it: a row calls `openCard('problem', id)`, which puts
        * `?card=problem:<id>` on the address, and the card host in the app
        * shell mounts `ProblemCard`. The card does not depend on the menu — a
        * resolved problem opens over the Open list as readily as over All. */}
      <PageBody className="@container">
        <ProblemList
          shown={shown}
          total={problems.length}
          onNew={() => setCreating(true)}
          onClear={clearFilters}
          violations={violations}
        />
      </PageBody>

      <NewProblemModal open={creating} onClose={() => setCreating(false)} problems={stored} orgId={selfOrgId} />
    </div>
  );
}

/* ==================================================================== *
 * LIST
 * ==================================================================== */

function ProblemList({ shown, total, onNew, onClear, violations }) {
  const { t } = useTheme();
  const changes = useStore(s => s.changes || []);
  const directory = useStore(s => s.directory || []);

  const grouped = useMemo(() => {
    const map = new Map(LIFECYCLE_KEYS.map(k => [k, []]));
    for (const r of shown) {
      if (!map.has(r.problem.status)) map.set(r.problem.status, []);
      map.get(r.problem.status).push(r);
    }
    return LIFECYCLE_KEYS.filter(k => map.get(k)?.length).map(k => [k, map.get(k)]);
  }, [shown]);

  return (
    <div className="space-y-3">
      {violations.length > 0 && (
        <Banner accent="red" icon={TriangleAlert} title={`${plural(violations.length, 'known error has', 'known errors have')} no workaround`}>
          {/* Each names a record, so each opens it. They were chips that did nothing. */}
          <span className="inline-flex items-center gap-1 flex-wrap">
            {violations.map(p => (
              <LinkChip key={p.id} accent="red" icon={OctagonAlert} label={`Open ${p.key}`}
                onOpen={() => openCard('problem', p.id)}>{p.key}</LinkChip>
            ))}
          </span>
        </Banner>
      )}

      {!shown.length && (
        <Card className="py-2">
          <EmptyState
            icon={OctagonAlert}
            title={total ? 'Nothing matches here' : 'No problems recorded'}
            hint={total ? 'Choose another slice in the menu above, or clear a filter.' : null}
            action={total
              ? <Button variant="outline" onClick={onClear}>Clear filters</Button>
              : <Button variant="grad" module={MODULE} icon={Plus} onClick={onNew}>New problem</Button>}
          />
        </Card>
      )}

      {grouped.map(([status, list]) => (
        <Section key={status} className="pt-1">
          <div className="flex items-center gap-2 mb-1.5">
            <GroupLabel>{statusMeta(status).label}</GroupLabel>
            <span className={cx('text-[11px] tabular-nums', t.textMuted)}>{list.length}</span>
            <Divider className="flex-1" />
          </div>
          <div className={DENSITY.rowGap}>
            {list.map(r => (
              <ProblemRow key={r.problem.id} problem={r.problem} impact={r.impact}
                changes={changes} directory={directory} />
            ))}
          </div>
        </Section>
      ))}
    </div>
  );
}

function ProblemRow({ problem, impact, changes, directory }) {
  const { t, a } = useTheme();
  const kb = a(KB_HUE);
  const fix = problem.resolvedByChangeId ? changes.find(c => c.id === problem.resolvedByChangeId) : null;
  const owner = directory.find(p => p.id === problem.assigneeId);
  const violation = isKnownErrorViolation(problem);
  /* WHO IT HURTS — the customers and teams behind its incidents. Not a company
   * column: a problem is the operator's own record, and these are requesters. */
  const affected = [...impact.orgs.map(o => o.name), ...impact.teams];

  return (
    <ListRow
      accent={HUE}
      icon={stageIcon(problem.status)}
      alert={violation}
      onClick={() => openCard('problem', problem.id)}
      title={`${problem.key} · ${problem.title}`}
      subtitle={problem.rootCause || problem.symptom || problem.description || 'No symptom recorded yet'}
      meta={
        <>
          {impact.tickets.length > 0 && (
            <span className={cx('hidden @md:flex items-center gap-1 text-xs tabular-nums', t.textMuted)}
              title={`Linked incidents: ${impact.tickets.map(ticketRefOf).join(', ')}`}>
              <Inbox size={ICON.sm} />
              {impact.tickets.length}
            </span>
          )}
          {problem.knowledgeIds.length > 0 && (
            <span className="hidden @lg:inline-flex" title="Workaround is published as a knowledge atom">
              <BookOpen size={ICON.sm} className={kb.fg} />
            </span>
          )}
          {/* The fixing change is a record, so its chip opens it — it used to
              open the problem, like the rest of the row. */}
          {fix && (
            <LinkChip accent={CHANGE_HUE} icon={GitBranch} label={`Open ${fix.key || fix.id}, the fixing change`}
              onOpen={() => openCard('change', fix.id)}>{fix.key || fix.id}</LinkChip>
          )}
          <StatusPill status={problem.status} />
          <PriorityFlag priority={problem.priority} withLabel={false} />
          {owner ? <><Avatar name={owner.name} size="sm" /><PersonStatusMark person={owner} /></> : <Chip accent="slate">Unassigned</Chip>}
        </>
      }
    >
      {affected.length > 0 && (
        <div className="mt-1 flex items-center gap-1.5 min-w-0">
          <ChipGroup accent="slate" icon={Building2} max={3} items={affected} />
          {impact.firstSeen && (
            <span className={cx('text-[11px] whitespace-nowrap', t.textMuted)}>
              first seen {fmtDate(impact.firstSeen)}
            </span>
          )}
        </div>
      )}
    </ListRow>
  );
}

/* ==================================================================== *
 * THE PROBLEM IS A POP-UP CARD — and it is the change card's sibling.
 *
 * Same anatomy, part for part (src/service/recordCard.jsx), in the ticket
 * card's idiom:
 *
 *   header             the title; then key · who owns it · when it was first seen
 *   WHERE IT STANDS    state, priority, whether a workaround exists; the
 *                      lifecycle, read only; who owns it and the controls that
 *                      change state, priority and owner; what blocks the next
 *                      move, said before the click
 *   IMPACT             what it costs and whom it hurts
 *   LINKED INCIDENTS   rows that open the ticket's card
 *   PERMANENT FIX      the change — a row that opens its card — or raise it here
 *   KNOWLEDGE ATOMS    the workaround where an agent reads it; rows that open
 *                      the atom's card. Cited by id, never copied.
 *   ROOT CAUSE         symptom, cause, workaround and the recorded investigation
 *   footer             Delete · Close · the ONE decision: the lifecycle move
 *
 * WHAT CHANGED TO GET HERE, each of them a place the two siblings disagreed:
 * the lifecycle was a row of buttons that could jump anywhere, while a change's
 * could not be pressed at all — it is read only on both, and a problem moves by
 * the footer or by the status control the ticket card has. The footer's button
 * stayed live and explained itself after the click — it is disabled with its
 * reason above it, as on a change. Incidents and atoms could only be followed
 * through an icon that existed under a hovering mouse — every linked record is
 * a visible row that opens its card. Three pickers and the delete confirm were
 * dialogs on the card — nothing is stacked on this card now.
 * ==================================================================== */

const WORKAROUND_ANCHOR = 'rhq-problem-workaround';

export function ProblemCard({ id, onClose }) {
  const record = useStore(s => (s.problems || []).find(p => p.id === id || p.key === id) || null);
  if (!record) return <CardMissing kind="problem" id={id} />;
  return <ProblemCardBody record={record} onClose={onClose} />;
}

function ProblemCardBody({ record, onClose }) {
  const { t } = useTheme();
  const multiCompany = useMultiCompany();
  const tickets = useStore(s => s.tickets || []);
  const contacts = useStore(s => s.contacts || []);
  const organizations = useStore(s => s.organizations || []);
  const directory = useStore(s => s.directory || []);

  /* Set when the reader asks for Known error and there is no workaround. The
   * move is refused, the reason is stated, and the field that fixes it opens. */
  const [refused, setRefused] = useState(false);

  const people = useMemo(() => ({ contacts, organizations, directory }), [contacts, organizations, directory]);
  const problem = useMemo(() => normalize(record), [record]);
  const impact = useMemo(() => impactOf(problem, tickets, people), [problem, tickets, people]);

  const owner = directory.find(p => p.id === problem.assigneeId);
  const next = NEXT_ACTION[problem.status];
  const ready = hasWorkaround(problem);
  const violation = isKnownErrorViolation(problem);
  const at = LIFECYCLE_KEYS.indexOf(problem.status);

  function patch(fields) {
    patchIn('problems', problem.id, { ...fields, updatedAt: nowISO() });
  }

  function moveTo(to) {
    if (to === problem.status) return;
    if (to === 'known_error' && !ready) { setRefused(true); return; }
    setRefused(false);
    const fields = { status: to };
    if (to === 'resolved') fields.resolvedAt = nowISO();
    if (to === 'closed') fields.closedAt = nowISO();
    patch(fields);
  }

  /* RULE 1 of this module: a known error must have a workaround. The footer's
   * button is disabled while that is not true, and this is why. */
  const blockers = next?.to === 'known_error' && !ready
    ? [{ text: 'Publishing as a known error is blocked until a workaround is documented.', fix: 'Write it under Root cause analysis.' }]
    : [];

  const steps = LIFECYCLE.map((stage, i) => ({
    key: stage.key,
    label: stage.label,
    icon: stage.icon,
    state: i === at ? 'active' : i < at ? 'done' : 'todo',
    locked: stage.key === 'known_error' && !ready && i > at,
    hint: stage.key === 'known_error' && !ready && i > at ? 'Needs a documented workaround first' : stage.hint,
  }));

  return (
    <Modal
      record
      open
      size="modalXl"
      accent={HUE}
      icon={stageIcon(problem.status)}
      onClose={onClose}
      title={problem.title}
      /* Identity in one line, in the header that never scrolls away. */
      subtitle={
        <>
          {problem.key} · {owner ? <>Owned by <PersonLink key={owner.id} id={owner.id} />{' '}<PersonStatusMark person={owner} /></> : 'Unassigned'}
          {impact.firstSeen ? ` · first seen ${fmtDate(impact.firstSeen)}` : ''}
        </>
      }
      bodyClassName="p-0"
      footer={
        <RecordFooter
          kind="problem"
          name={problem.key}
          cascadeNote={`${plural(problem.linkedTicketIds.length, 'incident loses its', 'incidents lose their')} root-cause link; the incidents themselves are not deleted.`}
          onDelete={() => { deleteRecord('problem', problem.id); onClose(); }}
          note={blockers.length
            ? 'One thing blocks the next step — named at the top'
            : problem.updatedAt && fmtDate(problem.updatedAt) ? `Updated ${fmtDate(problem.updatedAt)}` : null}
          onClose={onClose}
          primary={next && (
            /* ONE DECISION IN THE FOOTER — the lifecycle move, disabled with its
               reason named in the strip. */
            <Button variant="grad" module={MODULE} icon={next.icon} disabled={blockers.length > 0}
              onClick={() => moveTo(next.to)}>
              {next.label}
            </Button>
          )}
        />
      }
    >
      <div className="@container">
        {/* ---------- WHERE IT STANDS ---------- */}
        <CardStrip>
          {/* D25: the value is the control — status and priority are each one
              dropdown showing the current value, not a chip above a "Change …" pill. */}
          <div className="flex items-center gap-2 flex-wrap">
            <TilePicker
              label="Status"
              valueName="Status"
              icon={Target}
              value={problem.status}
              onChange={moveTo}
              columns={3}
              accent={HUE}
              options={LIFECYCLE.map(s => ({
                value: s.key, label: s.label, icon: s.icon, accent: statusMeta(s.key).hue,
                hint: s.key === 'known_error' && !ready ? 'needs a workaround' : undefined,
                dot: true, pillHue: statusMeta(s.key).hue, fill: true,
              }))}
            />
            <TilePicker
              label="Priority"
              valueName="Priority"
              icon={ListFilter}
              value={problem.priority}
              onChange={(v) => patch({ priority: v })}
              columns={4}
              accent={HUE}
              options={PRIORITY_KEYS.map(k => ({
                value: k, label: priorityMeta(k).label, accent: priorityMeta(k).hue, icon: priorityMeta(k).icon,
                pillHue: priorityMeta(k).hue, fill: true,
              }))}
            />
            {ready
              ? <Chip accent="emerald" icon={Lightbulb}>Workaround documented</Chip>
              : <Chip accent={violation ? 'red' : 'amber'} icon={Lightbulb}>No workaround</Chip>}
          </div>

          <LifecycleTrack steps={steps} accent={HUE} label="Problem lifecycle" />

          {/* WHO OWNS IT. The name opens their card; Reassign sits beside it. */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cx('text-xs', t.textMuted)}>Owner</span>
            {owner
              ? <><Avatar name={owner.name} size="sm" /><PersonLink key={owner.id} id={owner.id} className="text-xs" /><PersonStatusMark person={owner} /></>
              : <Chip accent="amber">Nobody owns the diagnosis</Chip>}
            <PeoplePicker
              label="Owner"
              pillLabel={owner ? 'Reassign' : 'Assign'}
              people={offerable(directory, [problem.assigneeId])}
              value={problem.assigneeId}
              noneHint="Nobody owns the diagnosis"
              onChange={(v) => patch({ assigneeId: v })}
            />
          </div>

          {refused && !ready && (
            <StripNote accent="red" title="A known error needs a workaround">
              <p>The state was not changed. Write the workaround under Root cause analysis — it is open below.</p>
            </StripNote>
          )}
          {!refused && <Blocked label={next?.label || ''} blockers={blockers} />}

          {violation && (
            <StripNote accent="red" title="This known error has no workaround">
              <p>Write the workaround, or move the problem back to Investigating.</p>
            </StripNote>
          )}
          {problem.status === 'known_error' && !problem.resolvedByChangeId && (
            <StripNote accent="amber" icon={Wrench}><p>No permanent fix is linked.</p></StripNote>
          )}
          {problem.status === 'resolved' && !problem.resolvedByChangeId && (
            <StripNote accent="amber"><p>Marked resolved with no change linked.</p></StripNote>
          )}
        </CardStrip>

        {/* ---------- WHAT IT COSTS ---------- */}
        <ImpactBlock problem={problem} impact={impact} multiCompany={multiCompany} />

        {/* ---------- WHAT IS ATTACHED: the chain, walkable ---------- */}
        <IncidentsBlock problem={problem} impact={impact} people={people} />
        <FixBlock problem={problem} />
        <KnowledgeBlock problem={problem} />

        {/* ---------- WHY ---------- */}
        <RcaBlock
          problem={problem}
          refused={refused && !ready}
          onPatch={patch}
          onWorkaroundChange={(v) => { patch({ workaround: v }); if (v.trim()) setRefused(false); }}
        />

        {/* ---------- WHAT PEOPLE SAID — last in the scroll (W17.9) ---------- */}
        <CardBlock title="Comments">
          <CommentThread kind="problem" id={problem.id} accent={HUE} />
        </CardBlock>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------- *
 * Impact
 * -------------------------------------------------------------------- */

function ImpactBlock({ problem, impact, multiCompany }) {
  const { t } = useTheme();
  const affected = impact.orgs.length + impact.teams.length;

  return (
    <CardBlock
      title="Impact"
      note={joinDots([
        impact.days != null ? `${plural(impact.days, 'day', 'days')} since it was first seen` : 'First seen not recorded',
        impact.latest && impact.latest !== impact.firstSeen ? `latest incident ${fmtDate(impact.latest)}` : null,
      ])}
      action={impact.requesters.length > 0 && <AvatarStack names={impact.requesters} max={5} size="md" />}
    >
      {problem.impactStatement && (
        <p className={cx('text-sm leading-relaxed', t.text)}>{problem.impactStatement}</p>
      )}

      {/* Figures, not buttons. They were drawn as pressable tiles that did nothing. */}
      <div className="flex flex-wrap gap-2">
        <Figure label={impact.tickets.length === 1 ? 'incident linked' : 'incidents linked'}
          value={impact.tickets.length} accent={TICKET_HUE} icon={Inbox} />
        <Figure label="still open" value={impact.open} accent={impact.open ? 'amber' : 'emerald'} icon={CircleDot} />
        <Figure label={affected === 1 ? 'customer or team affected' : 'customers and teams affected'}
          value={affected} accent="slate" icon={Building2} />
        <Figure label={impact.days === 1 ? 'day unresolved' : 'days unresolved'}
          value={impact.days == null ? 0 : impact.days} accent={HUE} icon={CalendarDays} />
      </div>

      {impact.orgs.length > 0 && (
        <div className="flex items-baseline gap-2 flex-wrap">
          <GroupLabel className="w-24 flex-shrink-0">Customers</GroupLabel>
          {/* A customer is named on the problem in either mode. It is a LINK to
              its company only where the multi-company layer is on — in the
              single-company build there is no Companies module to open. */}
          {multiCompany ? (
            <span className="inline-flex items-center gap-1 flex-wrap">
              {impact.orgs.map(o => (
                <LinkChip key={o.id} accent="slate" icon={Building2} label={`Open ${o.name}`}
                  onOpen={() => openCard('company', o.id)}>{o.name}</LinkChip>
              ))}
            </span>
          ) : (
            <ChipGroup accent="slate" icon={Building2} max={5} items={impact.orgs} render={(o) => o.name} />
          )}
        </div>
      )}

      {impact.teams.length > 0 && (
        <div className="flex items-baseline gap-2 flex-wrap">
          <GroupLabel className="w-24 flex-shrink-0">Internal teams</GroupLabel>
          <ChipGroup accent="gray" icon={Users} max={5} items={impact.teams} />
        </div>
      )}
    </CardBlock>
  );
}

/* -------------------------------------------------------------------- *
 * Linked incidents — the incidents → problem half of the chain
 * -------------------------------------------------------------------- */

function IncidentsBlock({ problem, impact, people }) {
  const { t } = useTheme();
  const tickets = useStore(s => s.tickets || []);
  const [adding, setAdding] = useState(false);
  const count = impact.tickets.length;

  function setLinked(fn) {
    patchIn('problems', problem.id, (prev) => ({ linkedTicketIds: fn(prev.linkedTicketIds || []), updatedAt: nowISO() }));
  }

  const candidates = useMemo(() => {
    const taken = new Set(problem.linkedTicketIds || []);
    return tickets.filter(x => !taken.has(x.id)).map(x => {
      const subtitle = joinDots([ticketRefOf(x), requesterNameOf(x, people), affiliationOf(x, people)?.name, fmtDate(ticketDateOf(x))]);
      return {
        id: x.id, icon: Inbox, accent: TICKET_HUE, title: ticketTitleOf(x), subtitle,
        search: `${ticketTitleOf(x)} ${subtitle} ${x.description || ''}`.toLowerCase(),
      };
    });
  }, [tickets, problem.linkedTicketIds, people]);

  return (
    <CardBlock
      title="Linked incidents"
      note={joinDots([
        `${plural(count, 'incident', 'incidents')} linked`,
        impact.open ? `${plural(impact.open, 'is', 'are')} still open` : count ? 'every one is closed' : null,
      ])}
      action={
        <Button variant="soft" accent={TICKET_HUE} size="sm" icon={Link2} aria-expanded={adding}
          onClick={() => setAdding(v => !v)}>Link incident</Button>
      }
    >
      {adding && (
        <InlinePicker accent={TICKET_HUE} verb="Link" title="Link an incident" hint={`Record that ${problem.key} explains this ticket`}
          placeholder="Search incidents…" rows={candidates}
          empty="Every ticket is already linked to this problem."
          onPick={(id) => setLinked(ids => unique([...ids, id]))}
          onClose={() => setAdding(false)} />
      )}

      {(count > 0 || impact.dangling.length > 0) && (
        <div className={DENSITY.rowGap}>
          {impact.tickets.map(ticket => (
            <RecordRow
              key={ticket.id}
              accent={TICKET_HUE}
              icon={Inbox}
              title={ticketTitleOf(ticket)}
              subtitle={<IncidentLine ticket={ticket} people={people} />}
              meta={
                <>
                  {ticket.priority && <PriorityFlag priority={ticket.priority} withLabel={false} />}
                  {ticket.status && <StatusPill status={ticket.status} />}
                </>
              }
              onOpen={() => openCard('ticket', ticket.id)}
              removeLabel="Unlink incident"
              onRemove={() => setLinked(ids => ids.filter(x => x !== ticket.id))}
            />
          ))}
          {impact.dangling.map(id => (
            <RecordRow key={id} missing title={id} subtitle="Linked incident is not in this workspace"
              removeLabel="Remove link" onRemove={() => setLinked(ids => ids.filter(x => x !== id))} />
          ))}
        </div>
      )}

      {!count && !impact.dangling.length && !adding && (
        <p className={cx('text-xs', t.textMuted)}>No incidents are linked yet.</p>
      )}
      {impact.open > 0 && (
        /* RULE 2 of this module, stated where it matters. */
        <p className={cx('text-[11px]', t.textMuted)}>
          Linking an incident does not close it, and closing this problem will not close its incidents.
        </p>
      )}
    </CardBlock>
  );
}

/** The line under an incident: its key, who raised it (a link to that person), their company, the day. */
function IncidentLine({ ticket, people }) {
  const who = requesterOf(ticket, people);
  const rest = joinDots([affiliationOf(ticket, people)?.name, fmtDate(ticketDateOf(ticket))]);
  return (
    <>
      {ticketRefOf(ticket)}
      {who && <> · {who.id ? <><RowPerson id={who.id} name={who.name} />{' '}<PersonStatusMark id={who.id} /></> : who.name}</>}
      {rest && ` · ${rest}`}
    </>
  );
}

/* -------------------------------------------------------------------- *
 * Permanent fix — the problem → change half of the chain
 * -------------------------------------------------------------------- */

function FixBlock({ problem }) {
  const { t } = useTheme();
  const changes = useStore(s => s.changes || []);
  const [mode, setMode] = useState(null);           // 'link' | 'raise'
  const change = problem.resolvedByChangeId ? changes.find(c => c.id === problem.resolvedByChangeId) : null;
  const missing = problem.resolvedByChangeId && !change;

  function setFix(id) {
    patchIn('problems', problem.id, { resolvedByChangeId: id, updatedAt: nowISO() });
  }

  const candidates = useMemo(() => changes.map(c => {
    const subtitle = joinDots([c.key, c.changeType && `${c.changeType} change`, c.plannedStart && fmtDate(c.plannedStart)]);
    return {
      id: c.id, icon: GitBranch, accent: CHANGE_HUE, title: c.title || 'Untitled change', subtitle,
      search: `${c.title || ''} ${subtitle} ${c.description || ''}`.toLowerCase(),
    };
  }), [changes]);

  return (
    <CardBlock
      title="Permanent fix"
      note={change ? (change.key || change.id) : 'No change linked yet'}
      action={!change && !missing && (
        <>
          <Button variant="soft" accent={CHANGE_HUE} size="sm" icon={Link2} aria-expanded={mode === 'link'}
            onClick={() => setMode(m => (m === 'link' ? null : 'link'))}>Link a change</Button>
          {/* The fix can be RAISED here. It used to mean leaving for Change
              Management, raising it there, coming back and linking it. */}
          <Button variant="soft" accent={CHANGE_HUE} size="sm" icon={Plus} aria-expanded={mode === 'raise'}
            onClick={() => setMode(m => (m === 'raise' ? null : 'raise'))}>Raise the fixing change</Button>
        </>
      )}
    >
      {mode === 'link' && !change && (
        <InlinePicker accent={CHANGE_HUE} verb="Link" title="Link the permanent fix" hint={`For ${problem.key}`}
          placeholder="Search changes…" rows={candidates}
          empty="No changes in this workspace yet — raise the fix here instead."
          onPick={(id) => { setFix(id); setMode(null); }}
          onClose={() => setMode(null)} />
      )}
      {mode === 'raise' && !change && (
        <RaiseFixForm problem={problem} changes={changes} onDone={() => setMode(null)} />
      )}

      {change && (
        <RecordRow
          accent={CHANGE_HUE}
          icon={GitBranch}
          title={`${change.key || change.id} · ${change.title || 'Untitled change'}`}
          subtitle={joinDots([
            change.changeType && `${change.changeType} change`,
            change.plannedStart && `window ${fmtDate(change.plannedStart)}`,
          ]) || 'No window scheduled'}
          meta={change.status ? <StatusPill status={change.status} /> : null}
          onOpen={() => openCard('change', change.id)}
          removeLabel="Unlink the fix"
          onRemove={() => setFix(null)}
        />
      )}

      {missing && (
        <RecordRow missing title={problem.resolvedByChangeId} subtitle="Linked change is not in this workspace"
          removeLabel="Unlink the fix" onRemove={() => setFix(null)} />
      )}

      {!change && !missing && !mode && (
        <p className={cx('text-xs', t.textMuted)}>No change linked.</p>
      )}

      {change && ['closed', 'completed'].includes(change.status) && !['resolved', 'closed'].includes(problem.status) && (
        <Banner accent="emerald" icon={Check}>
          The change is finished but the problem is still <strong>{statusMeta(problem.status).label}</strong>.
        </Banner>
      )}
    </CardBlock>
  );
}

/**
 * Raise the fixing change without leaving the problem. The new change carries
 * what the problem already knows — its cause as the description, its impact as
 * the justification, the components it touches, its owner — is linked both
 * ways, and then opens as its own card over this page, one step back from here.
 */
function RaiseFixForm({ problem, changes, onDone }) {
  const { t, a } = useTheme();
  const currentUser = useStore(s => s.currentUser);
  const directory = useStore(s => s.directory || []);
  const selfOrgId = useStore(s => s.settings?.selfOrgId || null);
  const [title, setTitle] = useState(`Fix ${problem.key} — ${problem.title}`);
  const [type, setType] = useState('normal');
  const reveal = useReveal();

  function raise() {
    if (!title.trim()) return;
    const emergency = type === 'emergency';
    const win = defaultChangeWindow();
    const start = emergency ? nowISO() : win.start;
    const record = {
      ...changeBase({
        existing: changes,
        title: title.trim(),
        description: problem.rootCause || problem.symptom || problem.description,
        changeType: type,
        requestedById: currentUser?.id || null,
        /* The owner carries over as the implementer only while active: a
         * change is never handed to a leaver automatically (W17.3). The new
         * card then says "Nobody is named". */
        assigneeId: problem.assigneeId && isActive(directory.find(p => p.id === problem.assigneeId))
          ? problem.assigneeId : null,
        orgId: problem.orgId || selfOrgId,
      }),
      // The same starting shapes Change Management's own dialog gives the two types.
      status: emergency ? 'assess' : 'new',
      impact: emergency ? 'high' : 'moderate',
      risk: emergency ? 'high' : null,
      riskAnswers: {},
      implementationPlan: '',
      backoutPlan: '',
      testPlan: '',
      justification: problem.impactStatement || '',
      plannedStart: start,
      plannedEnd: emergency ? new Date(new Date(start).getTime() + 2 * 36e5).toISOString() : win.end,
      affectedServices: [...problem.affectedServices],
      affectedLocationIds: [...(problem.affectedLocationIds || [])],
      links: [{ type: 'caused_by', id: problem.id }],
      linkedProblemIds: [problem.id],
    };
    addTo('changes', record);
    patchIn('problems', problem.id, { resolvedByChangeId: record.id, updatedAt: nowISO() });
    onDone();
    openCard('change', record.id);
  }

  return (
    <div ref={reveal} className={cx('rounded-xl border p-3 space-y-2', a(CHANGE_HUE).border, t.bgSubtle)}>
      <div className="flex items-center gap-2 min-w-0">
        <span className={cx('text-sm font-medium flex-shrink-0', t.text)}>A new change for this problem</span>
        <span className={cx('text-xs truncate min-w-0', t.textMuted)}>
          Opens as {nextChangeKey(changes)}, linked to {problem.key} as its cause
        </span>
      </div>
      <Input accent={CHANGE_HUE} aria-label="Change title" value={title} placeholder="What the change does"
        onChange={(e) => setTitle(e.target.value)} />
      <TileGroup
        columns={2} value={type} onChange={setType}
        options={[
          { value: 'normal', label: 'Normal', icon: GitBranch, accent: CHANGE_HUE, hint: 'Full assessment and CAB approval' },
          { value: 'emergency', label: 'Emergency', icon: Siren, accent: 'red', hint: 'Expedited, reviewed afterwards' },
        ]}
      />
      <div className="flex items-center gap-2 flex-wrap">
        <span className={cx('text-[11px] flex-1 min-w-0', t.textMuted)}>
          The root cause, the impact, the affected components and the owner carry over. Risk, plans and the
          window are finished on the change.
        </span>
        <Button variant="outline" size="sm" onClick={onDone}>Not now</Button>
        <Button variant="solid" accent={CHANGE_HUE} size="sm" icon={ArrowRight} disabled={!title.trim()} onClick={raise}>
          Raise change
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- *
 * Knowledge atoms — the workaround where agents actually read it
 * -------------------------------------------------------------------- */

function KnowledgeBlock({ problem }) {
  const { t } = useTheme();
  const knowledge = useStore(s => s.knowledge || []);
  const [adding, setAdding] = useState(false);
  const atoms = (problem.knowledgeIds || []).map(id => ({ id, atom: knowledge.find(k => k.id === id) || null }));

  // Build from the NORMALISED list, not from the raw record: a seeded problem
  // carries its atom inside `workaround.knowledgeId` and has no `knowledgeIds`
  // array yet, so patching from `prev` would silently drop it on first edit.
  function setAtoms(ids) {
    patchIn('problems', problem.id, { knowledgeIds: unique(ids), updatedAt: nowISO() });
  }

  const candidates = useMemo(() => {
    const taken = new Set(problem.knowledgeIds || []);
    return knowledge.filter(k => !taken.has(k.id)).map(k => ({
      id: k.id, icon: atomIcon(k), accent: atomHue(k), title: k.title,
      subtitle: joinDots([k.format, k.audience, k.summary]),
      search: `${k.title || ''} ${k.summary || ''} ${(k.tags || []).join(' ')}`.toLowerCase(),
    }));
  }, [knowledge, problem.knowledgeIds]);

  return (
    <CardBlock
      title="Knowledge atoms"
      note={atoms.length ? `${plural(atoms.length, 'atom is', 'atoms are')} attached.` : 'The workaround, where an agent reads it'}
      action={
        <Button variant="soft" accent={KB_HUE} size="sm" icon={Link2} aria-expanded={adding}
          onClick={() => setAdding(v => !v)}>Attach atom</Button>
      }
    >
      {adding && (
        <InlinePicker accent={KB_HUE} title="Attach a knowledge atom" hint="Cited by reference — the atom is never copied"
          placeholder="Search knowledge…" rows={candidates}
          empty="Every atom is already attached."
          onPick={(id) => setAtoms([...(problem.knowledgeIds || []), id])}
          onClose={() => setAdding(false)} />
      )}

      {atoms.length > 0 && (
        <div className={DENSITY.rowGap}>
          {atoms.map(({ id, atom }) => (
            <RecordRow
              key={id}
              accent={atomHue(atom)}
              icon={atomIcon(atom)}
              missing={!atom}
              title={atom ? atom.title : id}
              subtitle={atom ? (atom.summary || 'No summary') : 'Knowledge atom is not in this workspace'}
              meta={atom ? (
                <>
                  {atom.format && <Chip accent={atomHue(atom)}>{atom.format}</Chip>}
                  {atom.audience && <Chip accent="slate">{atom.audience}</Chip>}
                  {atom.status && <StatusPill status={atom.status} />}
                </>
              ) : null}
              onOpen={() => openCard('knowledge', id)}
              removeLabel="Detach atom"
              onRemove={() => setAtoms((problem.knowledgeIds || []).filter(x => x !== id))}
            />
          ))}
        </div>
      )}

      {hasWorkaround(problem) && !atoms.length && (
        <Banner accent="amber" icon={TriangleAlert} title="No knowledge atom carries this workaround">
          It lives only in this record, so the agent working the ticket never sees it.
        </Banner>
      )}
      {!hasWorkaround(problem) && !atoms.length && !adding && (
        <p className={cx('text-xs', t.textMuted)}>Nothing attached.</p>
      )}
    </CardBlock>
  );
}

/* -------------------------------------------------------------------- *
 * Root cause analysis
 * -------------------------------------------------------------------- */

const RCA_FIELDS = [
  {
    id: 'symptom', label: 'Symptom', icon: Stethoscope, accent: 'rose',
    hint: 'What the customer or employee reports, in their words.',
    placeholder: 'e.g. Checkout fails with “payment provider unavailable” on the third attempt, only for stores using saved cards.',
  },
  {
    id: 'rootCause', label: 'Root cause', icon: Microscope, accent: HUE,
    hint: 'The proven mechanism, not the hypothesis.',
    placeholder: 'e.g. The payment gateway connection pool is sized for 40 concurrent calls; saved-card checkouts open two.',
  },
  {
    id: 'workaround', label: 'Workaround', icon: Lightbulb, accent: 'orange', required: true,
    hint: 'The steps that restore service now.',
    placeholder: 'e.g. Ask the customer to complete the purchase with card entry rather than a saved card; the retry succeeds on the second attempt.',
  },
];

function RcaBlock({ problem, refused, onPatch, onWorkaroundChange }) {
  const [editing, setEditing] = useEditing(refused);
  const violation = isKnownErrorViolation(problem);
  const needsWorkaround = refused || violation;

  /* A refused move opens this block and brings the field that fixes it into view. */
  useEffect(() => {
    if (!refused || typeof document === 'undefined') return;
    const el = document.getElementById(WORKAROUND_ANCHOR);
    if (!el || !el.scrollIntoView) return;
    const calm = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }, [refused]);

  return (
    <CardBlock
      title="Root cause analysis"
      note={problem.rca ? `${RCA_TECHNIQUE[problem.rca.technique] || 'Investigation'} recorded` : null}
      action={<EditButton editing={editing} label="Edit the analysis" doneLabel={STOP_EDITING} accent={HUE} onToggle={() => setEditing(v => !v)} />}
    >
      {RCA_FIELDS.map(f => (
        <div key={f.id} id={f.id === 'workaround' ? WORKAROUND_ANCHOR : undefined}>
          <RcaField
            field={f}
            recordId={problem.id}
            editing={editing}
            value={problem[f.id]}
            error={f.id === 'workaround' && needsWorkaround ? 'Required before this problem can be a known error.' : null}
            onChange={f.id === 'workaround' ? onWorkaroundChange : (v) => onPatch({ [f.id]: v })}
          />
          {f.id === 'workaround' && hasWorkaround(problem) && (
            <div className="mt-1 flex items-center gap-1.5">
              <Chip accent={problem.workaroundPublished ? 'emerald' : 'slate'} icon={Building2}>
                {problem.workaroundPublished ? 'Visible in the customer portal' : 'Internal only'}
              </Chip>
            </div>
          )}
        </div>
      ))}

      <RcaTrail rca={problem.rca} />

      {problem.affectedServices.length > 0 && (
        <div className="flex items-baseline gap-2 flex-wrap">
          <GroupLabel className="w-24 flex-shrink-0">Affected</GroupLabel>
          <ChipGroup accent={HUE} icon={Server} max={4} items={problem.affectedServices} />
        </div>
      )}
    </CardBlock>
  );
}

function RcaField({ field, recordId, editing, value, error, onChange }) {
  const { t, a } = useTheme();
  const c = a(field.accent);
  const danger = a('red');
  const Icon = field.icon;
  const empty = !String(value || '').trim();
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon size={ICON.base} className={c.fg} />
        <span className={cx('text-xs font-medium', t.textSecondary)}>{field.label}</span>
        {field.required && <span className={cx('text-xs', danger.fg)}>*</span>}
      </div>
      {editing ? (
        <Field hint={field.hint} error={error}>
          {/* Written, then SAVED. The analysis used to commit itself a keystroke
              at a time — and one character in Workaround was enough to unlock
              "Publish as known error". */}
          <NoteField
            accent={field.accent}
            rows={3}
            aria-label={field.label}
            value={value}
            placeholder={field.placeholder}
            saveLabel={`Save ${field.label.toLowerCase()}`}
            onSave={onChange}
            history={{ kind: 'problem', id: recordId, field: field.id }}
          />
        </Field>
      ) : (
        <>
          <ReadText value={value} empty="Not recorded." />
          {empty && error && <p className={cx('text-xs mt-0.5', danger.fg)}>{error}</p>}
        </>
      )}
      {/* What this field said before — shown whether or not the analysis is open for editing. */}
      <NoteHistory kind="problem" id={recordId} field={field.id} className="mt-1" />
    </div>
  );
}

/**
 * The recorded investigation — five whys or a timeline, plus the contributing
 * factors. The seed authors this on every problem; showing the chain is the
 * difference between a root-cause field somebody typed and a cause somebody
 * can audit.
 */
function RcaTrail({ rca }) {
  const { t, a } = useTheme();
  const c = a(HUE);
  if (!rca) return null;
  const factors = rca.contributingFactors || [];

  return (
    <div className={cx('rounded-xl border', t.borderLight, DENSITY.rowPad)}>
      <div className="flex items-center gap-1.5 mb-2">
        <Layers size={ICON.sm} className={c.fg} />
        <GroupLabel>{RCA_TECHNIQUE[rca.technique] || 'Investigation'}</GroupLabel>
      </div>
      <ol className="space-y-1">
        {rca.statements.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className={cx('text-[10px] font-semibold tabular-nums mt-0.5 flex-shrink-0', c.fg)}>{i + 1}</span>
            <span className={cx('text-xs leading-relaxed', t.textSecondary)}>{s}</span>
          </li>
        ))}
      </ol>
      {factors.length > 0 && (
        <div className={cx('mt-2 pt-2 border-t', t.borderLight)}>
          <GroupLabel className="mb-1">Contributing factors</GroupLabel>
          <ul className="space-y-1">
            {factors.map((f, i) => (
              <li key={i} className={cx('text-xs leading-relaxed', t.textMuted)}>· {f}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ==================================================================== *
 * CREATE — raised from the page, so it is a dialog over the page. It never
 * sits on a card.
 * ==================================================================== */

const PRIORITY_TILES = PRIORITY_KEYS.map(k => ({
  value: k, label: priorityMeta(k).label, accent: priorityMeta(k).hue,
}));

function NewProblemModal({ open, onClose, problems, orgId }) {
  const { t } = useTheme();
  const tickets = useStore(s => s.tickets || []);
  const directory = useStore(s => s.directory || []);
  const currentUser = useStore(s => s.currentUser);

  const [title, setTitle] = useState('');
  const [symptom, setSymptom] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('high');
  const [assigneeId, setAssigneeId] = useState('');
  const [picked, setPicked] = useState([]);
  const [q, setQ] = useState('');
  const [touched, setTouched] = useState(false);

  const claimed = useMemo(() => {
    const set = new Set();
    for (const p of problems || []) for (const id of p.linkedTicketIds || []) set.add(id);
    return set;
  }, [problems]);

  const candidates = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return tickets
      .filter(x => !claimed.has(x.id) || picked.includes(x.id))
      .filter(x => !needle || `${ticketRefOf(x)} ${ticketTitleOf(x)}`.toLowerCase().includes(needle))
      .slice(0, 25);
  }, [tickets, claimed, picked, q]);

  function reset() {
    setTitle(''); setSymptom(''); setDescription('');
    setPriority('high'); setAssigneeId(''); setPicked([]); setQ(''); setTouched(false);
  }

  function create() {
    if (!title.trim()) { setTouched(true); return; }
    const dates = picked
      .map(id => tickets.find(x => x.id === id))
      .filter(Boolean)
      .map(ticketDateOf)
      .filter(Boolean)
      .sort();
    const now = nowISO();
    const id = uid('prb');
    addTo('problems', {
      id,
      key: nextProblemKey(problems),
      orgId,
      title: title.trim(),
      description: description.trim(),
      status: 'new',
      priority,
      assigneeId: assigneeId || null,
      symptom: symptom.trim(),
      rootCause: '',
      workaround: '',
      linkedTicketIds: picked,
      resolvedByChangeId: null,
      knowledgeIds: [],
      firstSeenAt: dates[0] || now,
      createdAt: now,
      updatedAt: now,
      createdById: currentUser?.id || null,
    });
    reset();
    onClose();
    /* The new record opens as its card, as a new change does. It used to close
     * the dialog and leave the reader to find the new row. */
    openCard('problem', id);
  }

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      accent={HUE}
      size="modalLg"
      icon={OctagonAlert}
      title="New problem"
      subtitle={`Opens as ${nextProblemKey(problems)} in the New state`}
      footer={<>
        <span className={cx('text-xs', t.textMuted)}>
          {picked.length ? `${plural(picked.length, 'incident', 'incidents')} will be linked` : 'No incidents linked yet'}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button variant="grad" module={MODULE} icon={Check} onClick={create}>Create problem</Button>
        </div>
      </>}
    >
      {/* @container, not a viewport breakpoint: the modal is its own pane, so
          the two-column row must size off the modal's width. */}
      <div className="space-y-4 @container">
        <Field label="Title" required error={touched && !title.trim() ? 'A title is required.' : null}>
          <Input accent={HUE} value={title} aria-label="Title" onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Saved-card checkouts fail under load on the storefront" />
        </Field>

        <Field label="Symptom" hint="What the reporters describe.">
          <Textarea accent={HUE} rows={2} value={symptom} aria-label="Symptom" onChange={(e) => setSymptom(e.target.value)}
            placeholder="e.g. Intermittent “payment provider unavailable” at checkout, worst between 11:00 and 14:00." />
        </Field>

        <Field label="Notes" hint="Context, timeline, who noticed.">
          <Textarea accent={HUE} rows={2} value={description} aria-label="Notes" onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Three enterprise customers reported this within a week; support has been advising a retry." />
        </Field>

        <div className="grid @md:grid-cols-2 gap-3">
          <Field label="Priority">
            <TileGroup value={priority} onChange={setPriority} options={PRIORITY_TILES} columns={4} accent={HUE} />
          </Field>
          <Field label="Owner" hint="Whoever owns the diagnosis.">
            <Select accent={HUE} value={assigneeId} placeholder="Unassigned" aria-label="Owner"
              onChange={(e) => setAssigneeId(e.target.value)}
              options={offerable(directory, [assigneeId]).map(p => ({ value: p.id, label: `${p.name} — ${p.title || p.department || ''}` }))} />
          </Field>
        </div>

        {!assigneeId && (
          <Banner accent="amber" icon={Users}>
            With no owner this problem stays in <strong>New</strong>.
          </Banner>
        )}

        <div>
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <GroupLabel>Incidents this problem explains</GroupLabel>
            <span className={cx('text-[11px]', t.textMuted)}>
              {plural(picked.length, 'selected', 'selected')}
            </span>
          </div>
          <SearchInput value={q} onChange={setQ} accent={TICKET_HUE} placeholder="Search incidents…" className="mb-2" />
          <Card className="max-h-56 overflow-auto">
            <div className={cx('divide-y', t.divideSoft)}>
              {candidates.map(ticket => (
                <div key={ticket.id} className={cx('flex items-center gap-3', DENSITY.rowPad)}>
                  <Checkbox
                    className="flex-1 min-w-0"
                    accent={TICKET_HUE}
                    checked={picked.includes(ticket.id)}
                    onChange={(on) => setPicked(prev => on ? unique([...prev, ticket.id]) : prev.filter(x => x !== ticket.id))}
                    label={`${ticketRefOf(ticket)} · ${ticketTitleOf(ticket)}`}
                    hint={fmtDate(ticketDateOf(ticket)) || undefined}
                  />
                  {ticket.status && <StatusPill status={ticket.status} />}
                </div>
              ))}
              {!candidates.length && (
                <p className={cx(DENSITY.sectionPad, 'text-xs', t.textMuted)}>
                  {tickets.length
                    ? 'Every remaining incident is already attributed to another problem.'
                    : 'No incidents in this workspace yet.'}
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </Modal>
  );
}
