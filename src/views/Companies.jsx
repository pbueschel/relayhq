import React, { useMemo, useState } from 'react';
import {
  Building2, Inbox, Briefcase, Server, Package, ShieldCheck, Search, Network,
  LayoutList, CreditCard, GraduationCap, Plus, UserCog, HeartPulse, Layers,
  ShieldOff, Eye, Check, History, MessageSquare,
} from 'lucide-react';
import {
  useTheme, cx, ICON, ENTITIES,
  Button, Chip, EmptyState, GroupLabel, Panel, Stat,
  Modal, ViewSwitcher, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
  Field, Input, Select,
} from '@/ds';
import { useStore, patchIn, addTo, uid, nowISO, getState } from '@/store/store.js';
import { navigate } from '@/lib/router.js';
import { deleteRecord, deleteImpact, usedInLine, refusal } from '@/lib/deleteRecord.js';
import { RecordFooter, EditToggle, CommitInput } from '@/service/recordCard.jsx';
import { ActivityFeed } from '@/components/ActivityFeed.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CustomFieldSlot } from '@/components/CustomFieldSlot.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { offerable, statusLabel } from '@/lib/people.js';
import {
  GRANT_TYPES, GRANT_LEVELS, RUNG, TYPE_LABEL,
  canSee, openCells, cellCensus, hasCellAt, hasUnstampedCell,
} from '@/lib/grants.js';

/**
 * COMPANIES — the operator and the companies below it, on one collection.
 *
 * ============================================================================
 * THE MODEL, IN ONE SENTENCE
 * ============================================================================
 * A company is an `organizations` row with a nullable `parentId`. Northwind
 * Systems is the one row with no parent, `settings.selfOrgId` points at it, and
 * the four clients are its children. There is no `tenants` collection and no
 * partition key — `locations` already ships this pattern as a working nine-row
 * tree, and a second hierarchy mechanism is a second thing to get wrong.
 *
 * Every record carries exactly one `orgId`, which is what makes the totals row
 * at the foot of the table an ARGUMENT rather than a summary: every column sums
 * to its collection's real size, because every record lands in exactly one row
 * and no record lands in two.
 *
 * ============================================================================
 * THE GRANT, AND WHICH WAY IT POINTS
 * ============================================================================
 * The grant lives on the CHILD's own row because the grant is the child's
 * consent, and it says what **we** — Northwind Systems, the operator — may see
 * of that company. Four record types × four rungs, each stamped with the
 * contact who agreed to it and the date. The derivation is `src/lib/grants.js`
 * so the desk and the estate ask the same question this screen answers; a
 * boundary re-implemented per screen leaks on the screen nobody checked.
 *
 * ============================================================================
 * LIST → POP-UP CARD → SCROLL. NEVER THREE PANES.
 * ============================================================================
 * `CLAUDE.md`, and it governs every record surface here. A company opens as one
 * scrolling column carrying who they are, what they share, what that lets us
 * see, and the one decision in the footer. Nothing on this screen is a pane.
 */

const HUE = ENTITIES.organization.hue;   // slate — the company colour, everywhere
const EMPTY = [];

/** Icons for the four grant rows, in the order every screen draws them. */
const TYPE_ICON = {
  tickets: Inbox,
  projects: Briefcase,
  estate: Server,
  catalog: Package,
};

/** How many cells a company has open, as a filter value and as a label. */
const OPEN_LABEL = ['Nothing shared', 'One cell', 'Two cells', 'Three cells', 'Four cells'];

/**
 * The hue ramp a company is assigned from, per the identity rule: a field, not
 * a hash. It excludes the four entity-rail hues (rose incident · amber request ·
 * violet project · cyan asset) so a company never wears a record type's colour.
 * Past the ramp's length a company renders as a monogram in slate with no hue —
 * a colour that collides is worse than an absent one, and the name was always
 * the identifier.
 */
const COMPANY_HUES = ['slate', 'blue', 'emerald', 'orange', 'purple', 'sky', 'green', 'fuchsia'];

const VIEWS = [
  { value: 'tree', label: 'Tree', icon: Network },
  { value: 'flat', label: 'Flat', icon: LayoutList },
  { value: 'plan', label: 'By plan', icon: CreditCard },
];

const PLAN_ORDER = ['Enterprise', 'Business', 'Starter'];

/** The table's one column template, shared by the header, the rows and the totals. */
const GRID = 'grid grid-cols-[minmax(190px,1fr)_92px_60px_104px_76px_76px_76px_76px_92px] items-center gap-3';

/* ==================================================================== *
 * Derivations — all pure, all measured off the store.
 * ==================================================================== */

function fmtDate(date) {
  if (!date) return '—';
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtNum(n) {
  return typeof n === 'number' ? n.toLocaleString('en-US') : '—';
}

const HEALTH_LABEL = { good: 'Good', at_risk: 'At risk', new: 'New' };
const HEALTH_ACCENT = { good: 'emerald', at_risk: 'amber', new: 'sky' };

/** Which company a learner belongs to: their contact record, or the operator. */
function learnerOrgId(enrollment, contacts, selfId) {
  if (enrollment.learnerKind === 'contact') {
    return contacts.find(c => c.id === enrollment.learnerId)?.orgId || null;
  }
  return selfId;
}

/**
 * One row per company, with every number this screen prints.
 *
 * `learners` is DISTINCT learners, not enrolments: 37 enrolments are held by 15
 * people, and a column that summed enrolments would sum to a number no other
 * screen in the product agrees with.
 */
function buildRows(data) {
  const selfId = data.settings?.selfOrgId || null;

  const learners = new Map();
  for (const e of data.enrollments) {
    const orgId = learnerOrgId(e, data.contacts, selfId);
    if (!orgId) continue;
    if (!learners.has(orgId)) learners.set(orgId, new Set());
    learners.get(orgId).add(e.learnerId);
  }

  const countIn = (list, orgId) => list.filter(r => r.orgId === orgId).length;

  return data.organizations.map(org => ({
    org,
    isSelf: org.id === selfId,
    tickets: countIn(data.tickets, org.id),
    openTickets: data.tickets.filter(
      r => r.orgId === org.id && r.status !== 'resolved' && r.status !== 'closed').length,
    projects: countIn(data.projects, org.id),
    estate: countIn(data.assets, org.id),
    learners: learners.get(org.id)?.size || 0,
    contracts: countIn(data.contracts, org.id),
    proposals: countIn(data.proposals, org.id),
    contacts: data.contacts.filter(c => c.orgId === org.id),
    ownCatalogRows: data.childNodes.filter(r => r.orgId === org.id && r.kind === 'catalog').length,
    cellsOpen: org.grants ? openCells(org) : null,
  }));
}

/** Order for the tree view: the operator first, then its companies by name. */
function treeOrder(rows) {
  const roots = rows.filter(r => !r.org.parentId);
  const out = [];
  for (const root of roots) {
    out.push({ ...root, depth: 0 });
    for (const child of rows
      .filter(r => r.org.parentId === root.org.id)
      .sort((a, b) => a.org.name.localeCompare(b.org.name))) {
      out.push({ ...child, depth: 1 });
    }
  }
  /* Anything the loop above did not reach still gets drawn. A row that is
   * invisible because its parent went missing is the worst kind of missing. */
  for (const r of rows) {
    if (!out.some(o => o.org.id === r.org.id)) out.push({ ...r, depth: 1 });
  }
  return out;
}

function byName(a, b) {
  return a.org.name.localeCompare(b.org.name);
}

/** The sections the table draws, one per view. */
function sectionsFor(view, rows) {
  if (view === 'flat') {
    return [{ id: 'all', label: null, rows: [...rows].sort(byName).map(r => ({ ...r, depth: 0 })) }];
  }
  if (view === 'plan') {
    const groups = [];
    for (const plan of PLAN_ORDER) {
      const inPlan = rows.filter(r => r.org.plan === plan).sort(byName);
      if (inPlan.length) groups.push({ id: plan, label: plan, rows: inPlan.map(r => ({ ...r, depth: 0 })) });
    }
    const unplanned = rows.filter(r => !r.org.plan).sort(byName);
    if (unplanned.length) {
      groups.push({ id: 'unplanned', label: 'Not on a plan', rows: unplanned.map(r => ({ ...r, depth: 0 })) });
    }
    return groups;
  }
  return [{ id: 'tree', label: null, rows: treeOrder(rows) }];
}

/** A monogram and a name, unique enough to add one company during a demo. */
function deriveAbbr(name, taken) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  const first = (words[0] || '?')[0] || '?';
  const second = words.length > 1 ? (words[words.length - 1] || '')[0] : (words[0] || '??')[1] || 'X';
  let abbr = (first + (second || 'X')).toUpperCase();
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let i = 0;
  while (taken.includes(abbr) && i < letters.length) {
    abbr = (first + letters[i]).toUpperCase();
    i += 1;
  }
  return abbr;
}

/* ==================================================================== *
 * COMPANIES — the view.
 * ==================================================================== */

export default function Companies({ route }) {
  const data = useStore(selectCompanies);

  const [view, setView] = useState('tree');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [adding, setAdding] = useState(false);

  const selfId = data.settings?.selfOrgId || null;
  const rows = useMemo(() => buildRows(data), [data]);
  const census = useMemo(() => cellCensus(data), [data]);

  const csmName = (id) => data.directory.find(p => p.id === id)?.name || null;

  const filterDefs = useMemo(() => {
    const byPlan = optionCounts(rows, r => r.org.plan || 'unplanned');
    const byHealth = optionCounts(rows, r => r.org.healthScore || 'unscored');
    const byLevel = optionCounts(rows, r => (r.org.parentId ? 'client' : 'operator'));
    const byGrant = optionCounts(rows, r => (r.org.grants ? 'open' + openCells(r.org) : 'norow'));
    const byCsm = optionCounts(rows, r => r.org.csm || 'nocsm');

    const opt = (map, value, label) => ({ value, label, count: map.get(value) || 0 });

    return [
      {
        id: 'plan', label: 'Plan', icon: CreditCard,
        options: [
          ...PLAN_ORDER.map(p => opt(byPlan, p, p)),
          opt(byPlan, 'unplanned', 'Not on a plan'),
        ].filter(o => o.count > 0),
      },
      {
        id: 'health', label: 'Health', icon: HeartPulse,
        options: [
          opt(byHealth, 'good', 'Good'),
          opt(byHealth, 'at_risk', 'At risk'),
          opt(byHealth, 'new', 'New'),
          opt(byHealth, 'unscored', 'Not scored'),
        ].filter(o => o.count > 0),
      },
      {
        id: 'level', label: 'Level', icon: Layers,
        options: [
          opt(byLevel, 'operator', 'Operator'),
          opt(byLevel, 'client', 'Client'),
        ].filter(o => o.count > 0),
      },
      {
        id: 'grant', label: 'Grant', icon: ShieldCheck,
        options: [
          ...[4, 3, 2, 1, 0].map(n => opt(byGrant, 'open' + n, OPEN_LABEL[n])),
          opt(byGrant, 'norow', 'No grant row'),
        ].filter(o => o.count > 0),
      },
      {
        id: 'csm', label: 'Account manager', icon: UserCog,
        options: [
          ...[...byCsm.keys()]
            .filter(k => k !== 'nocsm')
            .map(k => opt(byCsm, k, csmName(k) || 'Unknown'))
            .sort((a, b) => a.label.localeCompare(b.label)),
          opt(byCsm, 'nocsm', 'None'),
        ].filter(o => o.count > 0),
      },
    ];
  }, [rows, data.directory]);

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter(r => {
      const o = r.org;
      if (needle) {
        const hay = [o.name, o.domain, o.abbr, o.plan, csmName(o.csm)].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (!passes(filters.plan, o.plan || 'unplanned')) return false;
      if (!passes(filters.health, o.healthScore || 'unscored')) return false;
      if (!passes(filters.level, o.parentId ? 'client' : 'operator')) return false;
      if (!passes(filters.grant, o.grants ? 'open' + openCells(o) : 'norow')) return false;
      if (!passes(filters.csm, o.csm || 'nocsm')) return false;
      if (filters.cell?.length) {
        const wants = filters.cell;
        const hit = wants.some(w => (w === 'unstamped' ? hasUnstampedCell(data, o) : hasCellAt(o, w)));
        if (!hit) return false;
      }
      return true;
    });
  }, [rows, search, filters, data]);

  const sections = useMemo(() => sectionsFor(view, shown), [view, shown]);

  const totals = useMemo(() => ({
    companies: shown.length,
    tickets: shown.reduce((n, r) => n + r.tickets, 0),
    projects: shown.reduce((n, r) => n + r.projects, 0),
    estate: shown.reduce((n, r) => n + r.estate, 0),
    learners: shown.reduce((n, r) => n + r.learners, 0),
    open: shown.reduce((n, r) => n + (r.cellsOpen || 0), 0),
    cells: shown.filter(r => r.org.grants).length * GRANT_TYPES.length,
    enrollments: data.enrollments.length,
  }), [shown, data.enrollments]);

  /* `navigate('companies', null, id)` renders as `#/companies/<id>`, which the
   * router reads back into `sub`, not `id` — the same shape Problems handles.
   * Read both, and only open what actually resolves. */
  const openId = route?.id || route?.sub || null;
  const open = openId ? data.organizations.find(o => o.id === openId) || null : null;

  const childCount = data.organizations.filter(o => o.parentId === selfId).length;
  const selfName = data.organizations.find(o => o.id === selfId)?.name || 'this company';
  const resting = `${selfName} and ${childCount} ${childCount === 1 ? 'company' : 'companies'} below it · one level`;

  const setCell = (value) => setFilters(f => ({ ...f, cell: f.cell?.[0] === value ? [] : [value] }));

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={Building2}
        accent={HUE}
        title="Companies"
        subtitle={subsetLabel(shown.length, rows.length, resting)}
        nav={<ViewSwitcher items={VIEWS} value={view} onChange={setView} inline />}
        primary={
          <Button variant="grad" module="rules" size="sm" icon={Plus} onClick={() => setAdding(true)}>
            Add a company
          </Button>
        }
        filterBar={
          <FilterBar
            accent={HUE}
            filters={filterDefs}
            value={filters}
            onChange={setFilters}
            onClearAll={() => { setFilters({}); setSearch(''); }}
            search={
              <ScopedSearch
                value={search}
                onChange={setSearch}
                scope={`${rows.length} ${rows.length === 1 ? 'company' : 'companies'}`}
                accent={HUE}
              />
            }
          />
        }
      />

      <PageBody>
        <div className="space-y-4">
          <CellStrip census={census} value={filters.cell?.[0] || null} onPick={setCell} />

          {shown.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No company matches that"
              hint="Clear the search and the filters to see every company on the account."
            />
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[920px] space-y-4">
                {sections.map(section => (
                  <div key={section.id} className="space-y-1">
                    {section.label && <GroupLabel className="px-3">{section.label}</GroupLabel>}
                    <TableHead />
                    <div className="space-y-1">
                      {section.rows.map(r => (
                        <CompanyRow
                          key={r.org.id}
                          row={r}
                          data={data}
                          onOpen={() => navigate('companies', null, r.org.id)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
                <TotalsRow totals={totals} whole={shown.length === rows.length} />
              </div>
            </div>
          )}
        </div>
      </PageBody>

      {open && (
        <CompanyCard
          org={open}
          data={data}
          row={rows.find(r => r.org.id === open.id) || null}
          onClose={() => navigate('companies')}
        />
      )}

      {adding && (
        <AddCompanyCard
          data={data}
          onClose={() => setAdding(false)}
          onAdded={(id) => { setAdding(false); navigate('companies', null, id); }}
        />
      )}
    </div>
  );
}

/** One slice, selected once. Shallow-compared, so the arrays stay stable. */
function selectCompanies(s) {
  return {
    organizations: s.organizations || EMPTY,
    settings: s.settings || null,
    contacts: s.contacts || EMPTY,
    directory: s.directory || EMPTY,
    tickets: s.tickets || EMPTY,
    projects: s.projects || EMPTY,
    assets: s.assets || EMPTY,
    contracts: s.contracts || EMPTY,
    proposals: s.proposals || EMPTY,
    enrollments: s.enrollments || EMPTY,
    tasks: s.tasks || EMPTY,
    /* The audit log. Six writers across the app append to it — this card is
     * where a grant change becomes readable rather than merely recorded. */
    activity: s.activity || EMPTY,
    /* Read defensively: the catalog line degrades to "nothing placed yet"
     * rather than throwing if either of these is not in the store. */
    childNodes: s.childNodes || EMPTY,
    catalog: s.catalog || EMPTY,
    currentUser: s.currentUser || null,
  };
}

/* ==================================================================== *
 * THE READINESS STRIP — five derived counts over one basis: the cells.
 *
 * Every tile is a filter switch, and every tile RECOMPUTES the moment a rung
 * changes in a card. Flip Parkway Logistics' Estate from Count to Read and
 * `Count 1` becomes `Count 0` while `Read 4` becomes `Read 5` — the strip is
 * the grant grid seen from above.
 * ==================================================================== */

function CellStrip({ census, value, onPick }) {
  const { t } = useTheme();
  const tiles = [
    { key: 'work',  label: 'Work',       value: census.work,  accent: 'emerald', icon: Check },
    { key: 'read',  label: 'Read',       value: census.read,  accent: 'amber',   icon: Eye },
    { key: 'count', label: 'Count only', value: census.count, accent: 'slate',   icon: Layers },
    { key: 'none',  label: 'Not shared', value: census.none,  accent: 'gray',    icon: ShieldOff },
    { key: 'unstamped', label: 'No granting contact', value: census.unstamped, accent: 'rose', icon: ShieldCheck },
  ];
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {tiles.map(tile => (
          <Stat
            key={tile.key}
            label={tile.label}
            value={tile.value}
            accent={tile.accent}
            icon={tile.icon}
            active={value === tile.key}
            onClick={() => onPick(tile.key)}
          />
        ))}
      </div>
      <p className={cx('text-[11px]', t.textMuted)}>
        {census.total} cells — four record types on each company that shares.
        The operator grants nothing to itself, so its four are not counted.
      </p>
    </div>
  );
}

/* ==================================================================== *
 * THE TABLE — one level of tree, and every column sums to a real total.
 * ==================================================================== */

function TableHead() {
  const { t } = useTheme();
  const cell = cx('text-xs font-medium', t.textMuted);
  return (
    <div className={cx(GRID, 'px-3 pb-1')}>
      <span className={cell}>Company</span>
      <span className={cell}>Plan</span>
      <span className={cx(cell, 'text-right')}>Seats</span>
      <span className={cell}>Since</span>
      <span className={cx(cell, 'text-right')}>Tickets</span>
      <span className={cx(cell, 'text-right')}>Projects</span>
      <span className={cx(cell, 'text-right')}>Estate</span>
      <span className={cx(cell, 'text-right')}>Learners</span>
      <span className={cx(cell, 'text-right')}>Grant</span>
    </div>
  );
}

function CompanyRow({ row, data, onOpen }) {
  const { t, a } = useTheme();
  const o = row.org;
  const c = a(o.hue || HUE);
  const health = o.healthScore ? HEALTH_LABEL[o.healthScore] || o.healthScore : null;

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}
      className={cx(GRID, 'px-3 py-2 rounded-lg border cursor-pointer transition-colors',
        t.bgCard, t.borderLight, t.bgHover)}
    >
      <div className="flex items-center gap-2 min-w-0">
        {row.depth > 0 && (
          <>
            <span className="w-3 flex-shrink-0" />
            <span className={cx('w-3 h-px flex-shrink-0', t.rule)} aria-hidden="true" />
          </>
        )}
        <span className={cx('w-1 self-stretch min-h-7 rounded-full flex-shrink-0', c.rail)} />
        <Monogram org={o} />
        <div className="min-w-0">
          <p className={cx('text-sm font-medium truncate', t.text)}>{o.name}</p>
          <p className={cx('text-[11px] truncate', t.textMuted)}>
            {row.isSelf
              ? `No parent · ${data.organizations.filter(x => x.parentId === o.id).length} companies below`
              : <CsmLine csm={data.directory.find(p => p.id === o.csm) || null} health={health} />}
          </p>
        </div>
      </div>

      <span className={cx('text-xs truncate', t.textSecondary)}>{o.plan || 'Operator'}</span>
      <span className={cx('text-xs text-right tabular-nums', t.textSecondary)}>{fmtNum(o.seats)}</span>
      <span className={cx('text-xs truncate', t.textSecondary)}>{fmtDate(o.since)}</span>

      <ColumnCell data={data} org={o} type="tickets" count={row.tickets} isSelf={row.isSelf} />
      <ColumnCell data={data} org={o} type="projects" count={row.projects} isSelf={row.isSelf} />
      <ColumnCell data={data} org={o} type="estate" count={row.estate} isSelf={row.isSelf} />
      <span className={cx('text-sm text-right tabular-nums', t.text)}>{row.learners}</span>

      <span className="text-right">
        {row.cellsOpen == null
          ? <span className={cx('text-xs', t.textMuted)}>—</span>
          : (
            <Chip accent={row.cellsOpen === 0 ? 'gray' : (o.hue || HUE)}>
              {row.cellsOpen} of {GRANT_TYPES.length}
            </Chip>
          )}
      </span>
    </div>
  );
}

/** The account manager on a company row, with their status when they are not active (W17.2). */
function CsmLine({ csm, health }) {
  return (
    <>
      {csm ? csm.name : 'No account manager'}
      {csm && <>{' '}<PersonStatusMark person={csm} /></>}
      {health ? ` · ${health}` : ''}
    </>
  );
}

/**
 * A count column, drawn through the grant — THE BOUNDARY, ON THE LIST.
 *
 * `read` and `work` print the number. `count` prints a REAL NUMBER inside a
 * redaction, because a company that is told how many has been told something
 * and a company shown nothing cannot tell a boundary from an empty database.
 * `none` prints no number at all and says which it is.
 */
function ColumnCell({ data, org, type, count, isSelf }) {
  const { t, a } = useTheme();
  const level = isSelf ? 'work' : canSee(data, org.id, type);

  if (level === 'none') {
    return (
      <span className={cx('text-[11px] text-right truncate', t.textMuted)} title="Not shared with us">
        Not shared
      </span>
    );
  }
  if (level === 'count') {
    const c = a(RUNG.count.accent);
    return (
      <span className="text-right">
        <span
          className={cx('inline-flex items-center justify-center px-1.5 rounded-md border border-dashed text-sm tabular-nums',
            c.soft, c.fgOnSoft, c.borderStrong)}
          title="Count only — we are told how many and shown no rows"
        >
          {count}
        </span>
      </span>
    );
  }
  return <span className={cx('text-sm text-right tabular-nums', t.text)}>{count}</span>;
}

/**
 * THE TOTALS ROW — the single-`orgId` invariant drawn as arithmetic.
 * Every column sums to its collection's real size, because every record lands
 * in exactly one company and no record lands in two.
 */
function TotalsRow({ totals, whole }) {
  const { t } = useTheme();
  const num = cx('text-sm text-right font-semibold tabular-nums', t.text);
  return (
    <div className="space-y-1">
      <div className={cx(GRID, 'px-3 py-2 rounded-lg border', t.bgSubtle, t.borderLight)}>
        <span className={cx('text-xs font-semibold', t.text)}>
          {totals.companies} {totals.companies === 1 ? 'company' : 'companies'}
        </span>
        <span />
        <span />
        <span />
        <span className={num}>{totals.tickets}</span>
        <span className={num}>{totals.projects}</span>
        <span className={num}>{totals.estate}</span>
        <span className={num}>{totals.learners}</span>
        <span className={cx('text-xs text-right font-semibold tabular-nums', t.text)}>
          {totals.open} of {totals.cells}
        </span>
      </div>
      <p className={cx('px-3 text-[11px]', t.textMuted)}>
        {whole
          ? `Every record carries exactly one company and no record carries two, so these columns account for every ticket, project and estate record in the product — a redacted cell included, because the number is ours to know. Learners are people, not enrollments: ${totals.learners} of them hold ${totals.enrollments}.`
          : 'Totals cover the companies shown. Clear the filters to see the whole account.'}
      </p>
    </div>
  );
}

/** The monogram is a FIELD, not a hash of the name — a collision is worse than no colour. */
function Monogram({ org, size = 'sm' }) {
  const { a } = useTheme();
  const c = a(org.hue || HUE);
  const box = size === 'lg'
    ? 'w-10 h-10 rounded-xl text-sm'
    : 'w-6 h-6 rounded-md text-[10px]';
  return (
    <span className={cx('inline-flex items-center justify-center font-semibold flex-shrink-0', box, c.soft, c.fgOnSoft)}>
      {org.abbr || '—'}
    </span>
  );
}

/* ==================================================================== *
 * THE COMPANY, AS A POP-UP CARD.
 *
 * Four blocks and a footer, in the order the reader needs them: what this
 * company IS, what they share with us, what that lets us see right now, and
 * the one decision. It scrolls. It is not a page and it is not three panes.
 * ==================================================================== */

function CompanyCard({ org, data, row, onClose }) {
  const { t } = useTheme();
  const selfId = data.settings?.selfOrgId || null;
  const isSelf = org.id === selfId;
  const parent = org.parentId ? data.organizations.find(o => o.id === org.parentId) : null;
  const contacts = data.contacts.filter(c => c.orgId === org.id);
  const csm = data.directory.find(p => p.id === org.csm) || null;

  /* Who the change is recorded against. It defaults to the contact who agreed
   * to the widest cell, because that is the person whose name is already on
   * the row. RelayHQ operates this screen; the client's name goes on the row. */
  const [byId, setById] = useState(() => {
    const stamped = GRANT_TYPES.map(k => org.grants?.[k]?.by).find(Boolean);
    return stamped || contacts[0]?.id || '';
  });
  const [armed, setArmed] = useState(false);
  const [lastChange, setLastChange] = useState(null);
  /* W17.10.12.3: Edit details opens domain, parent, plan, seats and account manager. */
  const [editing, setEditing] = useState(false);
  const [parentError, setParentError] = useState(null);

  /* What has happened to this company's records, resolved through the index
   * rather than filtered on a stored company — see TRAIL_SOURCES above. */
  const index = useMemo(() => trailIndex(data), [data]);
  const trail = useMemo(() => trailFor(data, org.id, index), [data, org.id, index]);

  const cellsOpen = org.grants ? openCells(org) : null;
  const lastStamp = org.grants
    ? GRANT_TYPES.map(k => org.grants[k]?.at).filter(Boolean).sort().slice(-1)[0] || null
    : null;
  const granter = data.contacts.find(c => c.id === byId) || null;

  const stampCell = (type, level) => {
    const before = org.grants?.[type]?.level || 'none';
    if (before === level) return;
    const at = nowISO().slice(0, 10);
    patchIn('organizations', org.id, o => ({
      grants: { ...(o.grants || {}), [type]: { level, by: byId || null, at } },
    }));
    writeGrantEntry(data, org, `${TYPE_LABEL[type]} · ${RUNG[before].label} → ${RUNG[level].label}`, granter);
    setLastChange(`${TYPE_LABEL[type]} · ${RUNG[before].label} → ${RUNG[level].label}`);
  };

  const stopSharing = () => {
    const at = nowISO().slice(0, 10);
    patchIn('organizations', org.id, (o) => {
      const next = { ...(o.grants || {}) };
      for (const type of GRANT_TYPES) next[type] = { level: 'none', by: byId || null, at };
      return { grants: next };
    });
    writeGrantEntry(data, org, `Everything · ${cellsOpen} cells closed`, granter);
    setLastChange(`Everything · ${cellsOpen} ${cellsOpen === 1 ? 'cell' : 'cells'} closed`);
    setArmed(false);
  };

  const goesDark = GRANT_TYPES
    .filter(type => (org.grants?.[type]?.level || 'none') !== 'none')
    .map(type => `${countFor(row, type)} ${TYPE_LABEL[type].toLowerCase()}`)
    .join(' · ');

  const footNote = isSelf
    ? 'Northwind Systems grants nothing to itself. What each company shares is agreed on that company’s own record.'
    : lastChange
      ? `${data.currentUser?.name || 'Someone'} changed ${lastChange} · agreed by ${granter?.name || 'nobody yet'} · ${fmtDate(nowISO().slice(0, 10))}`
      : armed
        ? `Closing all four cells hides ${goesDark || 'nothing'} from us. Time already recorded stays; nothing new can be logged.`
        : `Agreed by ${granter?.name || 'nobody yet'}${lastStamp ? ` · last changed ${fmtDate(lastStamp)}` : ''}`;

  return (
    <Modal
      open
      onClose={onClose}
      accent={org.hue || HUE}
      size="modalLg"
      icon={Building2}
      title={org.name}
      subtitle={`Companies › ${org.name}`}
      footer={
        /* W17.10.12.3: Delete on the left. While anything belongs to the company it says
         * how many of each and offers nothing to type (the asset model's pattern). */
        <RecordFooter
          kind="company"
          name={org.name}
          refusal={() => refusal(getState(), 'company', org.id)}
          cascadeNote={() => usedInLine(deleteImpact('company', org.id))}
          onDelete={() => { deleteRecord('company', org.id); onClose(); }}
          note={footNote}
          primary={!isSelf && cellsOpen > 0 && (
            armed ? (
              <span className="flex items-center gap-2 flex-shrink-0">
                <Button variant="ghost" size="sm" onClick={() => setArmed(false)}>Keep the grant</Button>
                <Button variant="solid" accent="rose" size="sm" icon={ShieldOff} onClick={stopSharing}>
                  Stop sharing · {cellsOpen} {cellsOpen === 1 ? 'cell' : 'cells'}
                </Button>
              </span>
            ) : (
              <Button variant="soft" accent="rose" size="sm" icon={ShieldOff}
                className="flex-shrink-0" onClick={() => setArmed(true)}>
                Stop sharing everything
              </Button>
            )
          )}
        />
      }
    >
      <div className="space-y-4">
        {/* WHO THEY ARE. Facts that merely describe compress into one block; they
          * never get a column of their own. */}
        <div className={cx('rounded-xl border p-4', t.bgCard, t.borderLight)}>
          <div className="flex items-center gap-3 mb-3">
            <Monogram org={org} size="lg" />
            <div className="min-w-0">
              <p className={cx('text-sm font-medium truncate', t.text)}>{org.domain || 'No domain on file'}</p>
              <p className={cx('text-[11px] truncate', t.textMuted)}>
                {isSelf
                  ? `The company this instance is · no parent · ${data.organizations.filter(o => o.parentId === org.id).length} companies below`
                  : `Company of ${parent?.name || 'nobody'} · one level · no companies of its own`}
              </p>
            </div>
            <span className="ml-auto flex items-center gap-2 flex-shrink-0">
              {org.healthScore && (
                <Chip accent={HEALTH_ACCENT[org.healthScore] || 'gray'}>
                  {HEALTH_LABEL[org.healthScore] || org.healthScore}
                </Chip>
              )}
              <EditToggle editing={editing} onToggle={() => { setEditing(v => !v); setParentError(null); }} />
            </span>
          </div>
          {editing ? (
            <CompanyFacts org={org} data={data} isSelf={isSelf} parentError={parentError} setParentError={setParentError} />
          ) : (
            <dl className="grid grid-cols-3 gap-x-4 gap-y-2">
              <Fact label="Plan">{org.plan || (isSelf ? 'Operator' : 'Not on a plan')}</Fact>
              <Fact label="Seats">{fmtNum(org.seats)}</Fact>
              <Fact label="Customer since">{fmtDate(org.since)}</Fact>
              <Fact label="Account manager">{csm ? <>{csm.name}{' '}<PersonStatusMark person={csm} /></> : 'None'}</Fact>
              <Fact label="Agreements">{row ? String(row.contracts) : '—'}</Fact>
              <Fact label="Proposals">{row ? String(row.proposals) : '—'}</Fact>
            </dl>
          )}
          <CustomFieldSlot kind="company" record={org} sectionId="who-they-are" accent={org.hue || HUE}
            onChange={(patch) => patchIn('organizations', org.id, patch)} className="mt-3" />
          <div className={cx('mt-3 pt-3 border-t', t.borderLight)}>
            <GroupLabel>{isSelf ? 'Staff' : `People · ${contacts.length}`}</GroupLabel>
            <p className={cx('text-xs mt-1', t.textSecondary)}>
              {isSelf
                ? `${data.directory.length} in the directory. Their work is Northwind’s own, and no company below sees it.`
                : contacts.length
                  ? contacts.map(c => `${c.name} · ${c.title}${c.vip ? ' · VIP' : ''}${statusLabel(c) ? ` (${statusLabel(c).toLowerCase()})` : ''}`).join('  ·  ')
                  : 'Nobody here has contacted us yet.'}
            </p>
          </div>
        </div>

        {isSelf ? (
          <Panel icon={ShieldCheck} accent={HUE} title="Sharing"
            subtitle="The operator has no grant row">
            <div className="p-4">
              <p className={cx('text-sm', t.textSecondary)}>
                This is the company RelayHQ is run by. It shares nothing with itself — what we may
                see of each company below is agreed on that company&apos;s own record, and is
                editable there.
              </p>
              <CustomFieldSlot kind="company" record={org} sectionId="what-we-can-see" accent={org.hue || HUE}
                onChange={(patch) => patchIn('organizations', org.id, patch)} className="mt-3" />
            </div>
          </Panel>
        ) : (
          <>
            {/* WHAT THEY SHARE. The 4×4 grid, editable, each cell stamped. */}
            <Panel
              icon={ShieldCheck}
              accent="emerald"
              title={`What ${parent?.name || 'we'} can see of ${org.name}`}
              subtitle={cellsOpen === 0
                ? `Nothing shared · all ${GRANT_TYPES.length} cells sit at Not shared`
                : `${cellsOpen} of ${GRANT_TYPES.length} cells open · this company agreed to every one`}
            >
              <div className={cx('divide-y', t.divide)}>
                {GRANT_TYPES.map(type => (
                  <GrantRow
                    key={type}
                    type={type}
                    cell={org.grants?.[type] || { level: 'none', by: null, at: null }}
                    contacts={data.contacts}
                    onChange={(level) => stampCell(type, level)}
                  />
                ))}
              </div>
              <div className={cx('p-3 border-t flex items-end gap-3 flex-wrap', t.borderLight)}>
                <Field
                  label="Agreed by"
                  hint="RelayHQ operates this screen. The company’s own name goes on the row."
                  className="min-w-[240px]"
                >
                  <Select
                    accent="emerald"
                    aria-label="Agreed by"
                    value={byId}
                    onChange={(e) => setById(e.target.value)}
                    options={offerable(contacts, [byId]).map(c => ({
                      value: c.id,
                      label: `${c.name}${statusLabel(c) ? ` (${statusLabel(c).toLowerCase()})` : ''} · ${c.title}`,
                    }))}
                    placeholder="Nobody at this company yet"
                  />
                </Field>
              </div>
              <CustomFieldSlot kind="company" record={org} sectionId="what-we-can-see" accent={org.hue || HUE}
                onChange={(patch) => patchIn('organizations', org.id, patch)} className={cx('p-3 border-t', t.borderLight)} />
            </Panel>

            {/* WHAT THAT LETS US SEE RIGHT NOW. Changing a rung above changes
              * these lines on the same click — and changes what the desk and
              * the estate render, because they read the same selector. */}
            <Panel icon={Eye} accent={org.hue || HUE} title="What that lets us see right now"
              subtitle="Derived from the rungs above, not stored">
              <div className={cx('divide-y', t.divide)}>
                {GRANT_TYPES.map(type => (
                  <VisibilityRow key={type} type={type} data={data} org={org} row={row} />
                ))}
              </div>
              <CustomFieldSlot kind="company" record={org} sectionId="what-that-lets-us-see" accent={org.hue || HUE}
                onChange={(patch) => patchIn('organizations', org.id, patch)} className={cx('p-3 border-t', t.borderLight)} />
            </Panel>
          </>
        )}

        {/* WHAT CHANGED HERE. Last, because it is the record of decisions
          * already taken — the reader needs the rungs above to decide what to
          * do next, and this to check what was done last. Flipping a rung in
          * the block above writes a line that appears in this one on the same
          * click. */}
        <Panel
          icon={History}
          accent="slate"
          title="What changed here"
          subtitle={trail.length
            ? `${trail.length} recorded · every one derived from what it points at, not filed under this company`
            : 'Nothing recorded against this company yet'}
        >
          <div className="p-4">
            <ActivityFeed entries={trail} limit={6} compact />
            <CustomFieldSlot kind="company" record={org} sectionId="what-changed-here" accent={org.hue || HUE}
              onChange={(patch) => patchIn('organizations', org.id, patch)} className="mt-3" />
          </div>
        </Panel>

        {/* COMMENTS — what people said about this company, last in the scroll (W17.9). */}
        <Panel icon={MessageSquare} accent="slate" title="Comments" subtitle="Signed and dated; never edited">
          <div className="p-4">
            <CommentThread kind="company" id={org.id} accent={org.hue || HUE} />
          </div>
        </Panel>
      </div>
    </Modal>
  );
}

const byPlainName = (a, b) => String(a.name).localeCompare(String(b.name));

/** A company and every company below it, at any depth. */
function selfAndBelow(organizations, id) {
  const out = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const o of organizations) if (o.parentId && out.has(o.parentId) && !out.has(o.id)) { out.add(o.id); grew = true; }
  }
  return out;
}

/** Why a company cannot sit under this parent, or null. */
function parentProblem(organizations, id, parentId) {
  if (!parentId) return null;
  if (parentId === id) return 'A company cannot be its own parent.';
  if (selfAndBelow(organizations, id).has(parentId)) {
    const name = organizations.find(o => o.id === parentId)?.name || 'That company';
    return `${name} is one of this company’s own companies, so it cannot be its parent.`;
  }
  return null;
}

/**
 * EDIT DETAILS on the company card (W17.10.12.3) — domain, parent, plan,
 * seats and account manager. A typed value saves on leaving the field; a pick
 * saves on the pick. A parent that is the company itself or one of its own is
 * refused in words, and the old parent stays.
 */
function CompanyFacts({ org, data, isSelf, parentError, setParentError }) {
  const accent = org.hue || HUE;
  const patch = (fields) => patchIn('organizations', org.id, fields);
  const pickParent = (value) => {
    const problem = parentProblem(data.organizations, org.id, value || null);
    if (problem) { setParentError(`${problem} Not saved.`); return; }
    setParentError(null);
    patch({ parentId: value || null });
  };
  const staff = offerable(data.directory, [org.csm]).sort(byPlainName);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">
      <CommitInput label="Domain" value={org.domain || ''} accent={accent} placeholder="example.com"
        validate={(v) => (v && !/^[^\s@/]+\.[^\s@/]+$/.test(v) ? 'Enter a domain like example.com.' : null)}
        onCommit={(v) => patch({ domain: v })} />
      <Field label="Parent company" error={parentError}>
        <Select accent={accent} aria-label="Parent company" value={org.parentId || ''} placeholder="No parent"
          /* Every company is offered, this one too, so a wrong pick is answered in words. */
          options={[...data.organizations].sort(byPlainName).map(o => ({ value: o.id, label: o.name }))}
          onChange={(e) => pickParent(e.target.value)} />
      </Field>
      <Field label="Plan">
        <Select accent={accent} aria-label="Plan" value={org.plan || ''} placeholder={isSelf ? 'Operator' : 'Not on a plan'}
          options={PLAN_ORDER.map(p => ({ value: p, label: p }))}
          onChange={(e) => patch({ plan: e.target.value || null })} />
      </Field>
      <CommitInput label="Seats" type="number" min={0} value={org.seats ?? ''} accent={accent} placeholder="0"
        onCommit={(v) => patch({ seats: v })} />
      <Field label="Account manager">
        <Select accent={accent} aria-label="Account manager" value={org.csm || ''} placeholder="None"
          options={staff.map(p => ({ value: p.id, label: `${p.name}${statusLabel(p) ? ` (${statusLabel(p).toLowerCase()})` : ''}` }))}
          onChange={(e) => patch({ csm: e.target.value || null })} />
      </Field>
    </div>
  );
}

/** The count a grant row governs, from the row already computed for the table. */
function countFor(row, type) {
  if (!row) return 0;
  if (type === 'tickets') return row.tickets;
  if (type === 'projects') return row.projects;
  if (type === 'estate') return row.estate;
  return row.ownCatalogRows;
}

/**
 * What a company holds of our catalog, without resolving the tree.
 *
 * The resolved size belongs to the inheritance surface and depends on the
 * version the company holds; this screen only needs to say WHETHER they hold a
 * product and how much of it they have written on. A company that took our
 * tree and left it alone stores nothing at all, so a stored-row count is never
 * the size of what they see — which is exactly why the line says "written
 * here" and never "rows".
 */
function catalogHeldName(data, org) {
  const held = org.catalogHeld || null;
  if (!held) return null;
  return (data.catalog || []).find(n => n.id === held.productId)?.name || 'one of our products';
}

/** One editable cell of the grid, with the ladder and the stamp beneath it. */
function GrantRow({ type, cell, contacts, onChange }) {
  const { t } = useTheme();
  const Icon = TYPE_ICON[type];
  const granter = contacts.find(c => c.id === cell.by) || null;
  return (
    <div className="p-3 flex items-center gap-3">
      <Icon size={ICON.base} className={t.textMuted} />
      <div className="min-w-0 flex-1">
        <p className={cx('text-sm font-medium', t.text)}>{TYPE_LABEL[type]}</p>
        <p className={cx('text-[11px] truncate', t.textMuted)}>
          {granter ? <>{granter.name} · {granter.title}{' '}<PersonStatusMark person={granter} /></> : 'No granting contact'}
          {cell.at ? ` · ${fmtDate(cell.at)}` : ''}
        </p>
      </div>
      <RungLadder value={cell.level || 'none'} onChange={onChange} />
    </div>
  );
}

/** The four rungs as a segmented control. Clicking one writes it immediately. */
function RungLadder({ value, onChange }) {
  const { t, a } = useTheme();
  return (
    <div className={cx('inline-flex items-center gap-0.5 p-0.5 rounded-lg border h-[30px] flex-shrink-0',
      t.bgInput, t.borderLight)}>
      {GRANT_LEVELS.map(level => {
        const active = value === level;
        const c = a(RUNG[level].accent);
        return (
          <button
            key={level}
            onClick={() => onChange(level)}
            aria-pressed={active}
            className={cx('px-2 h-[24px] rounded-md text-[11px] font-medium transition-colors whitespace-nowrap',
              active ? cx(c.softStrong, c.fgOnSoft) : cx(t.textSecondary, t.bgHover))}
          >
            {RUNG[level].label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * ONE ROW OF CONSEQUENCE — the boundary, said in words with a real number.
 *
 * A company at `count` reads a number and no rows. A company at `none` reads
 * nothing and is TOLD it reads nothing, because a data gap and a permission
 * block look identical unless the screen names which one it is.
 */
function VisibilityRow({ type, data, org, row }) {
  const { t, a } = useTheme();
  const level = canSee(data, org.id, type);
  const c = a(RUNG[level].accent);
  const n = countFor(row, type);
  const open = type === 'tickets' ? row?.openTickets || 0 : 0;

  const line = (() => {
    if (level === 'none') {
      return 'Nothing. Not shared with us, and no list of theirs renders for us at all.';
    }
    if (level === 'count' && type !== 'catalog') {
      return `${n} ${n === 1 ? 'record' : 'records'} — the number only. We cannot open them or act on them.`;
    }
    const verb = level === 'work' ? 'We can act on' : 'We can read';
    if (type === 'tickets') {
      return n === 0
        ? `0 requests. ${verb} every request anyone here raises, and none has been raised yet.`
        : `${n} ${n === 1 ? 'request' : 'requests'} · ${open} open. ${verb} every one.`;
    }
    if (type === 'projects') {
      return n === 0
        ? '0 engagements. The work items and the hours behind an engagement stay ours either way.'
        : `${n} ${n === 1 ? 'engagement' : 'engagements'}. ${verb} the engagement, the brief and the milestones — the work items and the hours behind it stay ours.`;
    }
    if (type === 'estate') {
      return n === 0
        ? `0 records. ${verb} the hardware, software and licenses recorded against this company, and nothing of theirs is recorded yet.`
        : `${n} ${n === 1 ? 'record' : 'records'} of hardware, software and licenses. ${verb} them.`;
    }
    const product = catalogHeldName(data, org);
    if (!product) {
      return `Nothing placed yet. ${verb} the products, forms and help articles in their help center once we put some there.`;
    }
    const written = n === 0
      ? 'and they have changed nothing of it'
      : `and ${n} ${n === 1 ? 'row has' : 'rows have'} been changed or written on their side`;
    return level === 'count'
      ? `They hold ${product}, ${written} — the number only.`
      : `They hold ${product}, ${written}. ${verb} the products, forms and help articles in it.`;
  })();

  return (
    <div className="p-3 flex items-start gap-3">
      <span className={cx('mt-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide flex-shrink-0',
        c.soft, c.fgOnSoft)}>
        {RUNG[level].label}
      </span>
      <div className="min-w-0">
        <p className={cx('text-xs font-medium', t.text)}>{TYPE_LABEL[type]}</p>
        <p className={cx('text-xs', t.textSecondary)}>{line}</p>
      </div>
    </div>
  );
}

function Fact({ label, children }) {
  const { t } = useTheme();
  return (
    <div className="min-w-0">
      <dt className={cx('text-xs font-medium', t.textMuted)}>{label}</dt>
      <dd className={cx('text-sm truncate', t.text)}>{children}</dd>
    </div>
  );
}

/* ==================================================================== *
 * THE AUDIT LOG HAD SIX WRITERS AND NOTHING THAT RENDERED IT.
 *
 * `src/components/ActivityFeed.jsx` shipped complete — actor resolution across
 * the directory, the contact roster and the automations; day grouping; entity
 * colouring — and nothing in `src/` imported it. Meanwhile the grant grid, the
 * push-down, the workspace and the proposals module all grew an
 * `addTo('activity', …)`. A log nobody can read is a log nobody trusts, so the
 * card that makes the most consequential change on this screen is where it is
 * mounted.
 *
 * WHICH COMPANY A LINE IS ABOUT IS DERIVED, NEVER STORED. An entry names its
 * target; every record carries exactly one `orgId`; so the company follows by
 * lookup. Stamping a company onto the log itself would be the same fact written
 * twice, and the two copies would disagree the first time a record moved.
 * ==================================================================== */

/** The collections an audit line's target can resolve against. */
const TRAIL_SOURCES = ['organizations', 'tickets', 'projects', 'tasks', 'assets', 'contracts', 'proposals'];

/** targetId → the company that record belongs to. */
function trailIndex(data) {
  const index = new Map();
  for (const key of TRAIL_SOURCES) {
    for (const r of data[key] || EMPTY) {
      if (!r?.id) continue;
      index.set(r.id, key === 'organizations' ? r.id : r.orgId || null);
    }
  }
  return index;
}

/** Every audit line about this company's records, oldest first. The feed sorts. */
function trailFor(data, orgId, index) {
  return (data.activity || EMPTY).filter(e => index.get(e.targetId) === orgId);
}

/**
 * THE AUDIT WRITER. A grant's "who and when" is decoration unless the change
 * itself is recorded, so the entry ships with the screen that makes it.
 */
function writeGrantEntry(data, org, what, granter) {
  addTo('activity', {
    id: uid('act'),
    at: nowISO(),
    actorId: data.currentUser?.id || null,
    verb: 'updated',
    targetType: 'organization',
    targetId: org.id,
    targetLabel: org.name,
    detail: `${what}. Agreed by ${granter ? `${granter.name} · ${granter.title}` : 'nobody at this company yet'}.`,
  });
}

/* ==================================================================== *
 * ADD A COMPANY — a real write, because a dead primary is worse than none.
 *
 * It creates the company AND its first contact in one act, because a company
 * with nobody at it cannot agree to anything, and every cell has to name the
 * person who agreed to it. The four cells open at `Not shared`, stamped with
 * that contact: the company exists, and it has consented to nothing yet.
 * ==================================================================== */

function AddCompanyCard({ data, onClose, onAdded }) {
  const { t } = useTheme();
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [plan, setPlan] = useState('Starter');
  const [seats, setSeats] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactTitle, setContactTitle] = useState('');
  const [csm, setCsm] = useState('');

  const selfId = data.settings?.selfOrgId || null;
  const siblings = data.organizations.filter(o => o.parentId === selfId);
  const takenAbbr = data.organizations.map(o => o.abbr).filter(Boolean);
  const takenHues = siblings.map(o => o.hue).filter(Boolean);
  const hue = COMPANY_HUES.find(h => !takenHues.includes(h) && h !== HUE) || null;
  const valid = name.trim().length > 1 && contactName.trim().length > 1;

  const create = () => {
    if (!valid) return;
    const at = nowISO().slice(0, 10);
    const orgId = uid('org');
    const contactId = uid('con');
    const host = domain.trim() || `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')}.example`;

    addTo('contacts', {
      id: contactId,
      name: contactName.trim(),
      email: `${contactName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.')}@${host}`,
      orgId,
      title: contactTitle.trim() || 'Primary contact',
      phone: null,
      vip: false,
      timezone: null,
    });

    const grants = {};
    for (const type of GRANT_TYPES) grants[type] = { level: 'none', by: contactId, at };

    addTo('organizations', {
      id: orgId,
      name: name.trim(),
      domain: host,
      parentId: selfId,
      abbr: deriveAbbr(name, takenAbbr),
      hue,
      plan,
      seats: seats.trim() ? Number(seats.trim()) : null,
      csm: csm || null,
      since: at,
      healthScore: 'new',
      grants,
    });

    addTo('activity', {
      id: uid('act'),
      at: nowISO(),
      actorId: data.currentUser?.id || null,
      verb: 'created',
      targetType: 'organization',
      targetId: orgId,
      targetLabel: name.trim(),
      detail: `Company added below ${data.organizations.find(o => o.id === selfId)?.name || 'the operator'}, on the ${plan} plan. Four cells open at Not shared, with ${contactName.trim()} named on every one.`,
    });

    onAdded(orgId);
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent={HUE}
      size="modalMd"
      icon={Building2}
      title="Add a company"
      subtitle="Companies › Add a company"
      footer={
        <>
          <p className={cx('text-[11px] min-w-0 flex-1', t.textMuted)}>
            {valid
              ? 'It starts sharing nothing. Open its card to agree the first cell.'
              : 'A name and a first contact are needed — every cell has to name the person who agreed to it.'}
          </p>
          <Button variant="grad" module="rules" size="sm" icon={Plus} disabled={!valid} onClick={create}>
            Add {name.trim() || 'the company'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Company name" required>
            <Input accent={HUE} value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Fernbrook Studios" />
          </Field>
          <Field label="Domain" hint="Left blank, one is derived from the name.">
            <Input accent={HUE} value={domain} onChange={(e) => setDomain(e.target.value)}
              placeholder="fernbrook.example" />
          </Field>
          <Field label="Plan">
            <Select accent={HUE} value={plan} onChange={(e) => setPlan(e.target.value)}
              options={PLAN_ORDER.map(p => ({ value: p, label: p }))} />
          </Field>
          <Field label="Seats">
            <Input accent={HUE} value={seats} onChange={(e) => setSeats(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="12" />
          </Field>
        </div>

        <div className={cx('rounded-xl border p-3 space-y-3', t.bgSubtle, t.borderLight)}>
          <GroupLabel>Their first contact</GroupLabel>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" required>
              <Input accent={HUE} value={contactName} onChange={(e) => setContactName(e.target.value)}
                placeholder="Cole Brennan" />
            </Field>
            <Field label="Title">
              <Input accent={HUE} value={contactTitle} onChange={(e) => setContactTitle(e.target.value)}
                placeholder="Founder" />
            </Field>
          </div>
          <p className={cx('text-[11px]', t.textMuted)}>
            Every grant cell is stamped with the person who agreed to it. The four cells open at
            Not shared in this person&apos;s name, so the company has consented to nothing yet.
          </p>
        </div>

        <Field label="Account manager" hint="Optional. Nobody is assigned by default.">
          <Select accent={HUE} aria-label="Account manager" value={csm} onChange={(e) => setCsm(e.target.value)}
            options={offerable(data.directory).map(p => ({ value: p.id, label: `${p.name} · ${p.title}` }))}
            placeholder="None" />
        </Field>

        {!hue && (
          <p className={cx('text-[11px]', t.textMuted)}>
            The color ramp is used up, so this company renders as a monogram and a name with no
            color. A color that collides with another company is worse than none.
          </p>
        )}
      </div>
    </Modal>
  );
}
