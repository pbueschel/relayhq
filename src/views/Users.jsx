import React, { useMemo, useRef, useState } from 'react';
import {
  Users as UsersIcon, User, UserPlus, UserX, UserCheck, Building2, RefreshCw, Upload,
  FileSpreadsheet, PenLine, Lock, KeyRound, ShieldCheck, Link2, Plus, Check, Pencil,
  AlertTriangle, ArrowUpRight, Copy, Inbox, Stamp, Monitor, Key, GraduationCap, Timer,
  Trash2, FlaskConical, ListChecks, ChevronRight, ChevronDown, Star, Minus, MapPin,
  Filter, ArrowRight,
} from 'lucide-react';
import {
  useTheme, cx, ICON, ENTITIES,
  Button, IconButton, IconTile, Chip, Avatar, EmptyState, Card, Panel, GroupLabel, Banner,
  Divider, Monogram,
  Field, Input, Textarea, Select, Toggle, NoteField,
  Modal, Menu, MenuItem, MenuLabel, ValuePill,
  SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, update, patchIn, uid, nowISO, NOW, resetDemo, getState } from '@/store/store.js';
import { deleteRecord } from '@/lib/deleteRecord.js';
import { RecordFooter, DraftCard, DraftInput } from '@/service/recordCard.jsx';
import { navigate, openCard, closeCard } from '@/lib/router.js';
import { useMultiCompany } from '@/lib/tenancy.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CustomFieldSlot } from '@/components/CustomFieldSlot.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
import {
  findPerson, isContact, patchPersonIn, providerOf, ownedFields, managerOfField,
  attachedTo, stillAttached, planSync, applySync, showValue,
  parseCsv, planImport, applyImport, IMPORT_COLUMNS, draftProblem, personFromDraft,
  labelOf, customKeyOf, customFieldState, customFieldRef, personCustomFields, mappedCustomFields, customFacts,
  roleOrigin, setRoleIn, mappingRoleIn,
} from '@/lib/identity.js';
import { isAdministrator, signedInPerson } from '@/lib/roles.js';
import { PERSON_FIELDS, PERSON_STATUSES, PERSON_ROLES } from '@/store/seed/identity.js';
import { listNames } from '@/lib/choiceLists.js';
import { statusOf, isActive, offerable, statusLabel, PERSON_STATUS_META } from '@/lib/people.js';

/**
 * Users — administration's page for people.
 *
 * Phil, 2026-11-28: "This should be solved with a page in administration for
 * users. Here, we'll have menu options for Internal and External users, with a
 * card showing the information that has been manually/bulk imported or synced
 * over from an IDP. Inside of this menu, there will need to be a SAML/SCIM
 * identity sync functionality."
 *
 * Until now a person had no record: a name was plain text everywhere and eight
 * staff could not be opened at all. So:
 *
 *   - the menu (click two) is Internal · External · Identity sync, at
 *     #/users/<internal|external|sync>;
 *   - every row opens the person's card, `?card=person:<id>`, the ticket card's
 *     anatomy — who they are → where the record came from → what is attached →
 *     notes — and it is the SAME card for staff and for a customer contact;
 *   - WHERE THE INFORMATION CAME FROM is the heart of it: entered by hand,
 *     bulk-imported (which file, when), or synced from an identity provider
 *     (which one, their id there, when last synced). A field the provider owns
 *     is managed and refuses an edit here; everything else edits in place;
 *   - people are added by hand (a draft card until "Create") or by bulk import
 *     (paste or choose a CSV, read what will be created, updated and skipped,
 *     then import);
 *   - Identity sync is the SAML and SCIM connection as a record you can read and
 *     configure, the changes waiting at the provider, and the log.
 *
 * THERE IS NO BACKEND, AND NOTHING ON THIS PAGE CLAIMS A NETWORK CALL. "Sync
 * now" applies the changes seeded as waiting to the store in this browser and
 * writes down exactly what it did. The rules it follows are '@/lib/identity.js',
 * pure functions, so the preview and the write are one plan.
 *
 * `PersonCard` is the named export the card registry mounts. This file mounts no
 * record modal itself; the bulk import is a dialog, not a record.
 */

/* ==================================================================== *
 * Constants
 * ==================================================================== */

/* The signature gradient: indigo→violet. No header has used it since Learning
 * folded into Library, so Users reads as its own place. */
const MODULE = 'learning';

/* Staff are violet — the colour the learner card already gives the "Staff" chip
 * — and a customer contact is the contact entity's own hue, never a literal. */
const STAFF_HUE = 'violet';
const CUSTOMER_HUE = ENTITIES.contact.hue;
const IDP_HUE = 'sky';
const ACCENT = STAFF_HUE;

const MENU = [
  { value: 'internal', label: 'Internal',      icon: User,      accent: STAFF_HUE },
  { value: 'external', label: 'External',      icon: Building2, accent: CUSTOMER_HUE },
  { value: 'sync',     label: 'Identity sync', icon: RefreshCw, accent: IDP_HUE },
];

/** `?card=person:new` and `?card=person:new-contact` — a draft until "Create". */
const NEW_STAFF = 'new';
const NEW_CONTACT = 'new-contact';

const SOURCE_META = {
  manual: { label: 'Entered by hand',   short: 'By hand',  icon: PenLine,         accent: 'gray' },
  import: { label: 'Bulk import',       short: 'Imported', icon: FileSpreadsheet, accent: 'amber' },
  idp:    { label: 'Identity provider', short: 'Synced',   icon: RefreshCw,       accent: IDP_HUE },
};

/* Status words and accents are src/lib/people.js's — one answer to "is this person active?". */
const STATUS_META = PERSON_STATUS_META;

const ROLE_LABEL = { admin: 'Administrator', agent: 'Agent', manager: 'Manager', employee: 'Requester' };

/** What a sync did to somebody — the log's five words. */
const ENTRY_META = {
  created:     { label: 'Created',     accent: 'emerald', icon: UserPlus },
  updated:     { label: 'Updated',     accent: 'blue',    icon: PenLine },
  deactivated: { label: 'Deactivated', accent: 'red',     icon: UserX },
  linked:      { label: 'Linked',      accent: IDP_HUE,   icon: Link2 },
  skipped:     { label: 'Skipped',     accent: 'gray',    icon: Minus },
};

/** What a sync WILL do with a waiting change. */
const STEP_META = {
  create:     { tag: 'Joiner',  will: 'Will be created',     accent: 'emerald', icon: UserPlus },
  link:       { tag: 'Match',   will: 'Will be linked',      accent: IDP_HUE,   icon: Link2 },
  update:     { tag: 'Change',  will: 'Will be updated',     accent: 'blue',    icon: PenLine },
  deactivate: { tag: 'Leaver',  will: 'Will be deactivated', accent: 'red',     icon: UserX },
  skip:       { tag: 'Skipped', will: 'Will be skipped',     accent: 'gray',    icon: Minus },
};

const VERDICT_META = {
  create: { label: 'Create', accent: 'emerald', icon: UserPlus },
  update: { label: 'Update', accent: 'blue',    icon: PenLine },
  skip:   { label: 'Skip',   accent: 'gray',    icon: Minus },
};

/** Which attribute of a SAML assertion is the user's id. */
const USER_ID_ATTRIBUTES = [
  { value: 'nameid',         label: 'NameID (persistent)', hint: 'the directory’s permanent id for the person — the same value SCIM sends as externalId' },
  { value: 'email',          label: 'Email address',       hint: 'breaks the link the day somebody changes their name' },
  { value: 'employeeNumber', label: 'employeeNumber',      hint: 'only safe when every person the directory sends has one' },
];

const TRIGGER_LABEL = { first: 'First sync', scheduled: 'Scheduled', manual: 'Sync now', hand: 'Role set by hand' };

/* Rows that show every verdict an import can give: two new people, one whose
 * title changed, one the directory owns, one that is identical, one with no
 * name, one repeated, and one who is a customer. */
const SAMPLE_ROWS = {
  internal: [
    'name,email,title,department,manager,location,phone',
    'Hana Kobayashi,hana.k@northwind.example,Payroll Analyst,Finance,michael.g@northwind.example,Chicago HQ,+1 (312) 555-0161',
    'Luis Ortega,luis.o@northwind.example,Warehouse Coordinator,Operations,linda.m@northwind.example,Bolingbrook Warehouse,',
    'Tom Alvarez,tom.a@northwind.example,Senior Account Executive,Sales,robert.s@northwind.example,Remote / Home Office,',
    'Emma Williams,emma.w@northwind.example,Head of IT,IT,,Chicago HQ,',
    'Priya Raman,priya.r@northwind.example,Engineer,Product,,,',
    ',no.name@northwind.example,Analyst,Finance,,,',
    'Hana Kobayashi,hana.k@northwind.example,Payroll Analyst,Finance,,,',
    'Dana Whitmore,dana.w@lumenretail.example,IT Director,,,,',
  ].join('\n'),
  external: [
    'name,email,organization,title,phone,timezone',
    'Ines Carvalho,ines.c@lumenretail.example,Lumen Retail Group,Regional IT Manager,+1 (312) 555-0155,CST',
    'Jonah Reyes,jonah.r@parkwaylog.example,,Dispatch Systems Admin,+1 (214) 555-0119,CST',
    'Mei Tanaka,mei.t@halcyonclinical.example,Halcyon Clinical,Clinical Systems Lead,,EST',
    'Pat Doyle,pat@unknownco.example,Unknown Co,Buyer,,',
    'Lisa Park,lisa.p@northwind.example,Lumen Retail Group,Support Team Lead,,',
  ].join('\n'),
};

/* ==================================================================== *
 * Helpers
 * ==================================================================== */

const sourceOf = (p) => (SOURCE_META[p?.source] ? p.source : 'manual');

/* A bare `YYYY-MM-DD` is a calendar day, so read it as a local one — the Date
 * constructor reads it as UTC midnight, which is the day before west of Greenwich. */
function parseDate(value) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Always with the year: a record's origin can be five years back. */
function fmtDate(value) {
  const d = parseDate(value);
  return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
}

function fmtDateTime(value) {
  const d = parseDate(value);
  if (!d) return '—';
  return `${fmtDate(value)}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

/** Whole days from the demo clock to a date; negative once it has passed. */
function daysUntil(value) {
  const d = parseDate(value);
  return d ? Math.ceil((d.getTime() - NOW.getTime()) / 86400000) : null;
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : (many || `${one}s`)}`;
}

function joinDots(parts) {
  return parts.filter(Boolean).join(' · ');
}

function uniq(list) {
  return [...new Set(list)];
}

/** "Phone", "Phone and Location", "Phone, Location and Notes". */
function listOf(words) {
  if (words.length < 2) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** Short, for a header that must not truncate: the demo's own year is left out. */
function fmtShort(value) {
  const d = parseDate(value);
  if (!d) return '—';
  const sameYear = d.getFullYear() === NOW.getFullYear();
  const day = d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
  return `${day}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

const byName = (x, y) => String(x.name || '').localeCompare(String(y.name || ''));

/** A token that has never left this browser. Shown once; only its tail is kept. */
function newToken() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  return `rhq_scim_${Array.from(bytes, b => alphabet[b % alphabet.length]).join('')}`;
}

/* ==================================================================== *
 * The slice every part of this module reads
 *
 * It is state-shaped on purpose: '@/lib/identity.js' takes "the state" and this
 * is enough of it, so the plan a list previews and the plan a button applies
 * are computed from the same collections.
 * ==================================================================== */

function pickUsers(s) {
  return {
    directory: s.directory, contacts: s.contacts, agents: s.agents, currentUser: s.currentUser,
    organizations: s.organizations, locations: s.locations, jobFunctions: s.jobFunctions,
    identityProviders: s.identityProviders, identityChanges: s.identityChanges,
    syncRuns: s.syncRuns, peopleImports: s.peopleImports,
    slaPolicies: s.slaPolicies, settings: s.settings,
    tickets: s.tickets, assets: s.assets, assetModels: s.assetModels, approvals: s.approvals,
    tasks: s.tasks, queues: s.queues, enrollments: s.enrollments,
    /* Custom fields (W17.12): the mapping can point at one, and the card locks one the directory owns. */
    ...customFieldState(s),
  };
}

function useUsers() {
  return useStore(pickUsers);
}

/* ---- the writes ---- */

/** Change a person, and say who did and when. */
function editPerson(id, fields) {
  update(s => patchPersonIn(s, id, { ...fields, editedAt: nowISO(), editedById: s.currentUser?.id || null }));
}

/**
 * The custom fields on this person that their directory owns (F5), as the
 * slot's `locked` map: canonical name → why it cannot be changed here. The same
 * rule as a built-in field — read off the provider's mapping, never stored on
 * the person — so flipping the owner switch unlocks it on the next render.
 */
function lockedCustom(db, person) {
  const provider = providerOf(db, person);
  if (!provider) return null;
  const out = {};
  for (const m of mappedCustomFields(db, provider)) if (m.owner === 'idp') out[m.key] = `Managed by ${provider.name}`;
  return Object.keys(out).length ? out : null;
}

function setPersonStatus(id, status) {
  update(s => patchPersonIn(s, id, { status, statusAt: nowISO(), statusBy: s.currentUser?.id || null }));
}

function patchSaml(providerId, fields) {
  patchIn('identityProviders', providerId, p => ({ saml: { ...p.saml, ...(typeof fields === 'function' ? fields(p.saml) : fields) } }));
}

function patchScim(providerId, fields) {
  patchIn('identityProviders', providerId, p => ({ scim: { ...p.scim, ...(typeof fields === 'function' ? fields(p.scim) : fields) } }));
}

/* ==================================================================== *
 * Root — the menu
 * ==================================================================== */

export default function Users({ route }) {
  const sub = MENU.some(m => m.value === route?.sub) ? route.sub : 'internal';
  const db = useUsers();

  /* Each count is the number of rows its list shows: people, contacts, and the
   * changes waiting at the identity provider. */
  const counts = {
    internal: (db.directory || []).length,
    external: (db.contacts || []).length,
    sync: (db.identityChanges || []).filter(c => c.state === 'waiting').length,
  };

  const menu = (
    <SubTabs
      value={sub}
      onChange={(v) => navigate('users', v)}
      items={MENU.map(x => ({ ...x, count: counts[x.value] }))}
      inline
    />
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0">
      {sub === 'internal' && <PeopleMenu key="internal" audience="internal" db={db} menu={menu} />}
      {sub === 'external' && <PeopleMenu key="external" audience="external" db={db} menu={menu} />}
      {sub === 'sync' && <SyncMenu db={db} menu={menu} />}
    </div>
  );
}

/* ==================================================================== *
 * Small parts shared by the lists and the card
 * ==================================================================== */

function SourceChip({ person, db, long }) {
  const source = sourceOf(person);
  const meta = SOURCE_META[source];
  const provider = source === 'idp' ? providerOf(db, person) : null;
  const file = source === 'import' ? (db.peopleImports || []).find(i => i.id === person.importId) : null;
  const detail = provider?.name || file?.name || null;
  return (
    <Chip accent={meta.accent} icon={meta.icon} title={joinDots([meta.label, detail])}>
      {long ? joinDots([meta.short, detail]) : meta.short}
    </Chip>
  );
}

function StatusChip({ status, caret }) {
  const { a } = useTheme();
  const meta = STATUS_META[status] || STATUS_META.active;
  const c = a(meta.accent);
  return (
    <span className={cx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium', c.soft, c.fgOnSoft)}>
      <span className={cx('w-1.5 h-1.5 rounded-full flex-shrink-0', c.dot)} />
      {meta.label}
      {caret && <ChevronDown size={ICON.xs} className="flex-shrink-0 opacity-70" />}
    </span>
  );
}

/**
 * A name that opens its record's card in the frame. The border and the arrow
 * are what tell it apart from a chip that only states a value.
 */
function OpenLink({ kind, id, accent = 'gray', icon, children, title }) {
  const { a } = useTheme();
  const c = a(accent);
  return (
    <button
      type="button"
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
 * A customer's organization. In single-company mode it is named in words — the
 * Companies module is switched off, so there is no card to open. With the
 * multi-company layer on, it is a link like any other record.
 */
function OrgName({ org, multiCompany, mark }) {
  if (!org) return <span>No organization</span>;
  if (multiCompany) {
    return (
      <span className="inline-flex items-center gap-1.5 min-w-0">
        {mark && <Monogram org={org} size={18} />}
        <OpenLink kind="company" id={org.id} accent={org.hue || 'slate'} icon={Building2}>{org.name}</OpenLink>
      </span>
    );
  }
  return <span>{org.name}</span>;
}

/** The SLA a customer's plan puts them under, where one applies. */
function slaForOrg(db, org) {
  if (!org?.plan) return null;
  return (db.slaPolicies || []).find(p => p.appliesTo?.kind === 'plan' && p.appliesTo.plan === org.plan) || null;
}

/** One block of a card's single scroll. */
function CardBlock({ label, note, action, last, children }) {
  const { t } = useTheme();
  return (
    <section className={cx('px-5 py-4 space-y-3', !last && 'border-b', !last && t.border)}>
      <div className="flex items-center gap-2 min-w-0">
        <GroupLabel className="flex-shrink-0">{label}</GroupLabel>
        {note && <span className={cx('text-xs truncate min-w-0', t.textMuted)}>{note}</span>}
        <Divider className="flex-1 min-w-4" />
        {action}
      </div>
      {children}
    </section>
  );
}

/** A labelled run of links inside a block — "Holds", then every unit by tag. */
function LinkGroup({ label, icon: Icon, empty, children }) {
  const { t } = useTheme();
  const any = React.Children.toArray(children).length > 0;
  return (
    <div className="flex items-start gap-2 flex-wrap">
      <span className={cx('flex items-center gap-1.5 text-xs font-medium w-40 flex-shrink-0 pt-1 whitespace-nowrap',
        t.textMuted)}>
        {Icon && <Icon size={ICON.sm} className="flex-shrink-0" />} {label}
      </span>
      {any
        ? <span className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">{children}</span>
        : <span className={cx('text-xs pt-1', t.textMuted)}>{empty}</span>}
    </div>
  );
}

/** One fact on a card. A lock says an identity provider owns it. */
function Fact({ label, managedBy, children }) {
  const { t, a } = useTheme();
  return (
    <div className="min-w-0">
      <p className={cx('flex items-center gap-1 text-xs font-medium', t.textMuted)}>
        {label}
        {managedBy && (
          <span title={`Managed by ${managedBy}`} className={cx('inline-flex', a(IDP_HUE).fg)}>
            <Lock size={10} aria-label={`Managed by ${managedBy}`} />
          </span>
        )}
      </p>
      <div className={cx('text-sm font-medium truncate', t.text)}>{children}</div>
    </div>
  );
}

function EditToggle({ editing, onToggle, accent, label = 'Edit details' }) {
  return (
    <Button size="xs" variant={editing ? 'solid' : 'outline'} accent={accent} icon={editing ? Check : Pencil} onClick={onToggle}>
      {editing ? 'Done' : label}
    </Button>
  );
}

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
 * Demo edits are kept in this browser, and a browser that saved them before
 * Users existed has people with no source and no identity provider at all. The
 * page would then state things that are not so — "entered by hand", "nothing
 * connected" — so it says what is actually wrong and offers the way out.
 */
function StaleNotice() {
  return (
    <Banner accent="amber" icon={AlertTriangle} title="This browser is holding demo data saved before Users existed">
      The people in it carry no source, and the identity provider, its waiting changes and the imports are
      missing, so what this page shows is incomplete. Resetting the demo data loads them; it discards the
      edits saved in this browser.
      <span className="block mt-2">
        <Button size="xs" variant="soft" accent="amber" icon={RefreshCw} onClick={resetDemo}>Reset demo data</Button>
      </span>
    </Banner>
  );
}

/* ==================================================================== *
 * INTERNAL and EXTERNAL — the two lists
 *
 * One component, because a customer contact is not a second-class person: the
 * same columns of provenance and status, the same filters, the same add and
 * import. What differs is what places them — a department and a manager, or an
 * organization, its plan and the SLA that plan buys.
 * ==================================================================== */

function PeopleMenu({ audience, db, menu }) {
  const { t } = useTheme();
  const multiCompany = useMultiCompany();
  const external = audience === 'external';
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');
  const [importing, setImporting] = useState(false);

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const orgIndex = useMemo(() => new Map((db.organizations || []).map(o => [o.id, o])), [db.organizations]);
  const siteIndex = useMemo(() => new Map((db.locations || []).map(l => [l.id, l])), [db.locations]);
  const people = useMemo(
    () => [...((external ? db.contacts : db.directory) || [])].sort(byName),
    [external, db.contacts, db.directory],
  );

  const needle = query.trim().toLowerCase();
  const rows = people.filter((p) => {
    if (!passes(filters.source, sourceOf(p))) return false;
    if (!passes(filters.status, statusOf(p))) return false;
    if (external ? !passes(filters.org, p.orgId) : !passes(filters.department, p.department || 'none')) return false;
    if (!needle) return true;
    return [p.name, p.email, p.title, external ? orgIndex.get(p.orgId)?.name : p.department]
      .filter(Boolean).join(' ').toLowerCase().includes(needle);
  });

  /* Counts run over EVERY person, not the filtered view — an option that
   * reported how many survive the other filters reads as choices vanishing. */
  const FILTER_DEFS = useMemo(() => {
    const bySource = optionCounts(people, sourceOf);
    const byStatus = optionCounts(people, statusOf);
    const place = external
      ? {
        id: 'org', label: 'Organization', icon: Building2,
        options: uniq(people.map(p => p.orgId)).map(id => orgIndex.get(id)).filter(Boolean).sort(byName)
          .map(o => ({ value: o.id, label: o.name, count: people.filter(p => p.orgId === o.id).length })),
      }
      : {
        id: 'department', label: 'Department', icon: UsersIcon,
        options: uniq(people.map(p => p.department || 'none')).sort()
          .map(d => ({ value: d, label: d === 'none' ? 'No department' : d, count: people.filter(p => (p.department || 'none') === d).length })),
      };
    return [
      {
        id: 'source', label: 'Source', icon: Filter,
        options: Object.keys(SOURCE_META).map(v => ({ value: v, label: SOURCE_META[v].label, count: bySource.get(v) || 0 })),
      },
      {
        id: 'status', label: 'Status', icon: UserCheck,
        options: PERSON_STATUSES.map(v => ({ value: v, label: STATUS_META[v].label, count: byStatus.get(v) || 0 })),
      },
      place,
    ];
  }, [people, external, orgIndex]);

  const count = (source) => people.filter(p => sourceOf(p) === source).length;
  const provider = (db.identityProviders || []).find(p => p.audience === 'internal') || null;
  const resting = external
    ? joinDots([
      `${plural(people.length, 'contact')} at ${plural(uniq(people.map(p => p.orgId)).length, 'organization')}`,
      `${count('import')} imported`,
      `${count('manual')} by hand`,
    ])
    : joinDots([
      plural(people.length, 'person', 'people'),
      `${count('idp')} synced`,
      `${count('import')} imported`,
      `${count('manual')} by hand`,
    ]);

  const columns = external
    ? ['Contact', 'Organization', 'Plan', 'SLA', 'Source', 'Status', '']
    : ['Person', 'Department', 'Manager', 'Location', 'Source', 'Status', ''];

  return (
    <>
      <ModuleHeader
        icon={UsersIcon}
        module={MODULE}
        title="Users"
        subtitle={subsetLabel(rows.length, people.length, resting)}
        nav={menu}
        actions={
          /* Band 1's side tracks are about 150px at a 1024px window and a button's label wraps
           * rather than overflows — two labelled buttons made the header a third control row
           * there (width-check). The import sheds its label first; the menu and the primary
           * action keep theirs. */
          <>
            <span className="inline-flex min-[1200px]:hidden">
              <IconButton icon={Upload} label="Import CSV" onClick={() => setImporting(true)} />
            </span>
            <span className="hidden min-[1200px]:inline-flex">
              <Button variant="outline" size="sm" icon={Upload} className="whitespace-nowrap" onClick={() => setImporting(true)}>Import CSV</Button>
            </span>
          </>
        }
        primary={
          <Button variant="grad" module={MODULE} size="sm" icon={UserPlus} className="whitespace-nowrap"
            onClick={() => openCard('person', external ? NEW_CONTACT : NEW_STAFF)}>
            {external ? 'Add contact' : 'Add person'}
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
              <ScopedSearch value={query} onChange={setQuery} accent={ACCENT}
                scope={external ? plural(people.length, 'contact') : plural(people.length, 'person', 'people')} />
            }
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-2">
          {db.identityProviders === undefined && <StaleNotice />}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[56rem]">
                <thead>
                  <tr className={cx('border-b', t.border)}>
                    {columns.map((h, i) => (
                      <th key={h || i} className={cx('px-3 py-2 text-xs font-medium', t.textMuted)}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(p => (
                    <PersonRow key={p.id} person={p} external={external} db={db} multiCompany={multiCompany}
                      org={orgIndex.get(p.orgId)} site={siteIndex.get(p.locationId)} />
                  ))}
                </tbody>
              </table>
            </div>
            {!rows.length && (
              <EmptyState icon={UsersIcon} title="Nobody matches"
                hint="Clearing a filter may bring people back."
                action={<Button variant="soft" accent={ACCENT} onClick={clearFilters}>Clear filters</Button>} />
            )}
          </Card>
          <p className={cx('text-xs', t.textMuted)}>
            {external
              ? 'Customers have no directory behind them here. Where a customer’s own directory would connect is shown under '
              : `Which fields ${provider?.name || 'a directory'} owns, and what is waiting there, is under `}
            <button type="button" onClick={() => navigate('users', 'sync')}
              className={cx('underline decoration-dotted underline-offset-2 rounded', t.textSecondary)}>
              Identity sync
            </button>.
          </p>
        </div>
      </PageBody>

      {importing && <ImportDialog audience={audience} db={db} onClose={() => setImporting(false)} />}
    </>
  );
}

function PersonRow({ person, external, db, org, site, multiCompany }) {
  const { t } = useTheme();
  const open = () => openCard('person', person.id);
  const status = statusOf(person);
  const gone = !!STATUS_META[status].closed;
  const sla = external ? slaForOrg(db, org) : null;
  const dash = <span className={cx('text-xs', t.textMuted)}>—</span>;

  return (
    <tr
      className={cx('border-b last:border-0 cursor-pointer', t.borderLight, t.bgHover)}
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
    >
      <td className="px-3 py-2">
        <span className="flex items-center gap-2.5 min-w-0">
          <Avatar name={person.name} size="lg" className={gone ? 'opacity-50' : undefined} />
          <span className="min-w-0">
            <span className={cx('block text-sm font-medium truncate', gone ? t.textMuted : t.text)}>{person.name}</span>
            <span className={cx('block text-[11px] truncate', t.textMuted)}>
              {joinDots([person.title, person.email]) || 'No title on record'}
            </span>
          </span>
          {external && person.vip && <Chip accent="amber" icon={Star}>VIP</Chip>}
        </span>
      </td>
      {external ? (
        <>
          <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>
            <OrgName org={org} multiCompany={multiCompany} mark />
          </td>
          <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>{org?.plan || dash}</td>
          <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>{sla?.name || dash}</td>
        </>
      ) : (
        <>
          <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>{person.department || dash}</td>
          <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>
            {person.managerId ? <><PersonLink id={person.managerId} className="text-xs" />{' '}<PersonStatusMark id={person.managerId} /></> : dash}
          </td>
          <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>{site?.name || dash}</td>
        </>
      )}
      {/* D18: Source says nothing when Synced and is plain text otherwise.
          Status keeps its pill for everyone (Phil, 2026-12-11: "status will
          change over time"). */}
      <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>
        {sourceOf(person) === 'idp' ? null : SOURCE_META[sourceOf(person)].short}
      </td>
      <td className="px-3 py-2"><StatusChip status={status} /></td>
      <td className="px-3 py-2"><ChevronRight size={ICON.base} className={t.textMuted} /></td>
    </tr>
  );
}

/* ==================================================================== *
 * THE PERSON CARD — `?card=person:<id>`
 *
 * The ticket card's anatomy, read first:
 *
 *   header                 who, and what merely identifies them
 *   strip                  staff or customer · status · where the record is kept
 *   1. WHO THEY ARE        name, title, department or organization, manager,
 *                          location, email, phone. A lock marks a field an
 *                          identity provider owns; "Edit details" turns the
 *                          block into its fields, and a managed field refuses.
 *   2. WHERE THIS CAME     entered by hand (who, when), bulk-imported (which
 *      FROM                file, when, by whom) or synced (which provider, their
 *                          id there, when last synced) — and which fields that
 *                          provider owns as against the ones kept here.
 *   3. WHAT IS ATTACHED    what they hold, their open tickets, approvals waiting
 *                          on them, their learning, their manager and reports;
 *                          for a customer their organization, plan and SLA.
 *                          Every one is a link that opens in the frame. For a
 *                          leaver this block is the list of what still has to
 *                          be moved, and it says so.
 *   4. NOTES               submitted, never saved as you type.
 *
 * The same card serves staff and customers. `new` and `new-contact` are a draft
 * that exists nowhere until "Create".
 * ==================================================================== */

export function PersonCard({ id, onClose }) {
  if (id === NEW_STAFF || id === NEW_CONTACT) {
    return <PersonDraft external={id === NEW_CONTACT} onClose={onClose} />;
  }
  return <PersonRecord id={id} onClose={onClose} />;
}

function PersonRecord({ id, onClose }) {
  const { t } = useTheme();
  const db = useUsers();
  const multiCompany = useMultiCompany();
  const [editing, setEditing] = useState(false);
  const [refused, setRefused] = useState(null);

  const person = findPerson(db, id);
  if (!person) return <CardMissing kind="person" id={id} />;

  const external = isContact(person);
  const hue = external ? CUSTOMER_HUE : STAFF_HUE;
  const org = external ? (db.organizations || []).find(o => o.id === person.orgId) || null : null;
  const provider = providerOf(db, person);
  const status = statusOf(person);
  const still = isActive(person) ? null : stillAttached(db, person.id);
  const first = String(person.name || '').split(' ')[0] || 'They';
  /* A custom field sits in every section of the card (W17.12); one the directory owns is read-only (F5). */
  const locked = lockedCustom(db, person);
  /* D42: how many chips the header carries. More than three (an external
   * customer, a person kept by hand) and they take their own line under the
   * subtitle instead of squeezing the name block. */
  const statusProvider = managerOfField(db, person, 'status');
  const headerChips = [
    true,                                                   // Staff / Customer
    !statusProvider || statusOf(person) !== 'active',       // status picker or chip
    sourceOf(person) !== 'idp',                             // By hand / Imported
    !external,                                              // role
    external && !!person.vip,                               // VIP
    person.id === db.currentUser?.id,                       // This is you
  ].filter(Boolean).length;
  const slot = (sectionId, more) => (
    <CustomFieldSlot kind="person" record={person} sectionId={sectionId} accent={hue} locked={locked}
      onChange={(patch) => editPerson(person.id, patch)} {...more} />
  );

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={hue}
      size="modalLg"
      icon={external ? Building2 : User}
      title={person.name || 'Unnamed person'}
      subtitle={joinDots([external ? 'Customer contact' : 'Staff', person.title, external ? org?.name : person.department])}
      bodyClassName="p-0"
      footer={
        <CardFooter onClose={onClose} note={<FooterNote person={person} />} />
      }
      headerAsideBelow={headerChips > 3}
      headerAside={
        <>
          <Avatar name={person.name} size="lg" />
          {external
            ? <Chip accent={CUSTOMER_HUE} icon={Building2}>Customer</Chip>
            : <Chip accent={STAFF_HUE} icon={User}>Staff</Chip>}
          <StatusControl person={person} provider={managerOfField(db, person, 'status')} />
          {/* D19: no "Synced · <directory>" chip; Identity source below says it. */}
          {sourceOf(person) !== 'idp' && <SourceChip person={person} db={db} long />}
          {!external && <RoleControl person={person} db={db} />}
          {external && person.vip && <Chip accent="amber" icon={Star}>VIP</Chip>}
          {person.id === db.currentUser?.id && <Chip accent="blue" icon={UserCheck}>This is you</Chip>}
        </>
      }
    >
      {/* ---------- WHERE THEY STAND ----------
          D20 changed: no gray band of its own — the avatar, kind, status (when
          it is not Active, or when it is kept here and so a picker), source
          when not synced, role and VIP sit in the header beside the name. A
          custom field placed in this section still gets a band, only when
          there is one to show. */}
      <div className={cx('px-5 py-2.5 border-b flex items-center gap-2 flex-wrap empty:hidden', t.border, t.bgSubtle)}>
        {slot('strip', { bare: true })}
      </div>

      {still && still.total > 0 && (
        <div className={cx('px-5 pt-4')}>
          <Banner accent={STATUS_META[status].accent} icon={UserX}
            title={`${first} is ${STATUS_META[status].label.toLowerCase()} and nothing of theirs has been moved`}>
            <StatusStory person={person} db={db} />{' '}
            {still.parts.join(' · ')}. Each one is listed under “Still attached” below — open it to
            reassign it or take it back.
          </Banner>
        </div>
      )}

      {/* ---------- 1 · DETAILS (was "Who they are", D20) ---------- */}
      <CardBlock
        label="Details"
        note={provider ? `a lock marks what ${provider.name} owns` : 'every field edits here'}
        action={<EditToggle editing={editing} accent={hue} onToggle={() => { setEditing(v => !v); setRefused(null); }} />}
      >
        {editing
          ? <WhoFields person={person} db={db} external={external} org={org} hue={hue}
              refused={refused} onRefuse={setRefused} />
          : (
            /* D19 extended: custom fields flow into the same three-column grid. */
            <WhoFacts person={person} db={db} external={external} org={org} multiCompany={multiCompany}>
              {slot('who-they-are', { editing, bare: true })}
            </WhoFacts>
          )}
        {editing && slot('who-they-are', { editing })}
      </CardBlock>

      {/* ---------- 2 · IDENTITY SOURCE (was "Where this came from", D20) ---------- */}
      <CardBlock label="Identity source"
        note={db.identityProviders === undefined ? 'not on record in this browser' : SOURCE_META[sourceOf(person)].label}>
        {db.identityProviders === undefined ? <StaleNotice /> : <SourceStory person={person} db={db} />}
        {slot('where-this-came-from')}
      </CardBlock>

      {/* ---------- 3 · LINKED RECORDS (was "What is attached", D20) ---------- */}
      <CardBlock label={still ? 'Still attached' : 'Linked records'}
        note={still ? 'nothing here moved when their status changed' : 'each one opens in this card'}>
        <Attached person={person} db={db} external={external} org={org} multiCompany={multiCompany} />
        {slot('what-is-attached')}
      </CardBlock>

      {/* ---------- 4 · NOTES ---------- */}
      <CardBlock label="Notes" note="saved when you press Save note">
        <NoteField
          value={person.notes || ''}
          accent={hue}
          aria-label="Notes"
          placeholder={`Anything the next person should know about ${first}…`}
          onSave={(text) => editPerson(person.id, { notes: text })}
          history={{ kind: 'person', id: person.id, field: 'notes' }}
        />
        <NoteHistory kind="person" id={person.id} field="notes" className="mt-1" />
        {slot('notes')}
      </CardBlock>

      {/* ---------- 5 · COMMENTS — last in the scroll (W17.9) ---------- */}
      <CardBlock label="Comments" note="signed and dated; never edited" last>
        <CommentThread kind="person" id={person.id} accent={hue} />
      </CardBlock>
    </Modal>
  );
}

function FooterNote({ person }) {
  if (person.editedAt) {
    return <>Last edited here {fmtDateTime(person.editedAt)} by <PersonLink id={person.editedById} name={person.editedById ? undefined : 'somebody'} />{' '}<PersonStatusMark id={person.editedById} /></>;
  }
  return <>Changes save as you make them. A note is saved when you press Save note.</>;
}

/** Who changed their status, and when. */
function StatusStory({ person, db }) {
  const provider = (db.identityProviders || []).find(p => p.id === person.statusBy);
  const when = person.statusAt ? ` on ${fmtDate(person.statusAt)}` : '';
  if (provider) return <>{provider.name} reported them inactive and a sync applied it{when}.</>;
  if (person.statusBy) return <>Set here{when} by <PersonLink id={person.statusBy} />{' '}<PersonStatusMark id={person.statusBy} />.</>;
  return <>Their status was changed{when}.</>;
}

/** The status — a picker in the card for a person kept here, a lock for one a provider owns. */
function StatusControl({ person, provider }) {
  const [open, setOpen] = useState(false);
  const status = statusOf(person);
  /* D19: a provider-owned status shows only when it is not the normal one,
   * and without the "Status set by" chip — Identity source below says who owns it. */
  if (provider) {
    return status === 'active' ? null : <StatusChip status={status} />;
  }
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(v => !v)} aria-haspopup="menu" aria-expanded={open}
        aria-label={`Status: ${STATUS_META[status].label}. Change status`} className="rounded-full flex">
        <StatusChip status={status} caret />
      </button>
      <Menu open={open} onClose={() => setOpen(false)} width="w-72">
        <MenuLabel>Status</MenuLabel>
        {PERSON_STATUSES.map(s => (
          <MenuItem key={s} label={STATUS_META[s].label} hint={STATUS_META[s].hint} accent={STATUS_META[s].accent}
            selected={s === status}
            onClick={() => { if (s !== status) setPersonStatus(person.id, s); setOpen(false); }} />
        ))}
      </Menu>
    </div>
  );
}

/**
 * THE ROLE (W17.10.12.2) — a dropdown showing the value, for an administrator;
 * plain text for anyone else. Beside it, in a few words, where it came from:
 * "Set by hand", or the mapping that gave it. A hand-set role on a synced
 * person offers the way back to the mapping. Each change is a line in the
 * sync log (src/lib/identity.js `setRoleIn`, `mappingRoleIn`).
 */
function RoleControl({ person, db }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const role = person.role || 'employee';
  const origin = roleOrigin(db, person);
  const mayChange = isAdministrator(signedInPerson(db));
  const write = (fn) => {
    update(s => fn(s, { now: nowISO(), byId: s.currentUser?.id || null, runId: uid('syn') }));
    setOpen(false);
  };
  const where = <span className={cx('text-xs whitespace-nowrap', t.textMuted)}>{origin.label}</span>;
  if (!mayChange) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Chip accent="gray" icon={KeyRound}>{ROLE_LABEL[role] || ROLE_LABEL.employee}</Chip>
        {where}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="relative">
        <ValuePill name="Role" label={ROLE_LABEL[role] || ROLE_LABEL.employee} icon={KeyRound} open={open} onClick={() => setOpen(v => !v)} />
        <Menu open={open} onClose={() => setOpen(false)} width="w-72" align="right">
          <MenuLabel>Role</MenuLabel>
          {PERSON_ROLES.map(r => (
            <MenuItem key={r} label={ROLE_LABEL[r]} accent={STAFF_HUE} selected={r === role}
              onClick={() => (r === role ? setOpen(false) : write((s, o) => setRoleIn(s, person.id, r, o)))} />
          ))}
          {origin.hand && origin.provider && origin.back && (
            <>
              <div className={cx('my-1 border-t', t.borderLight)} />
              <MenuItem icon={RefreshCw} accent={IDP_HUE}
                label="Use the mapping"
                hint={`${ROLE_LABEL[origin.back.role]}${origin.back.group ? ` from ${origin.back.group}` : ""} · ${origin.provider.name}`}
                onClick={() => write((s, o) => mappingRoleIn(s, person.id, o))} />
            </>
          )}
        </Menu>
      </span>
      {where}
    </span>
  );
}

/* ---------- block 1, read ---------- */

function WhoFacts({ person, db, external, org, multiCompany, children }) {
  const { t } = useTheme();
  const managed = (field) => managerOfField(db, person, field)?.name || null;
  const site = (db.locations || []).find(l => l.id === person.locationId) || null;
  const jobFunction = (db.jobFunctions || []).find(j => j.id === person.jobFunction) || null;
  const none = (text) => <span className={cx('font-normal', t.textMuted)}>{text}</span>;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
      <Fact label="Name" managedBy={managed('name')}>{person.name || none('No name')}</Fact>
      <Fact label="Title" managedBy={managed('title')}>{person.title || none('No title on record')}</Fact>
      {external ? (
        <Fact label="Organization"><OrgName org={org} multiCompany={multiCompany} /></Fact>
      ) : (
        <Fact label="Department" managedBy={managed('department')}>{person.department || none('No department')}</Fact>
      )}
      {!external && (
        <Fact label="Manager" managedBy={managed('managerId')}>
          {person.managerId ? <><PersonLink id={person.managerId} />{' '}<PersonStatusMark id={person.managerId} /></> : none('Nobody')}
        </Fact>
      )}
      {!external && (
        <Fact label="Location" managedBy={managed('locationId')}>
          {site
            ? <OpenLink kind="location" id={site.id} accent={ENTITIES.location.hue} icon={MapPin}>{site.name}</OpenLink>
            : none('No site on record')}
        </Fact>
      )}
      <Fact label="Email" managedBy={managed('email')}>{person.email || none('No email')}</Fact>
      <Fact label="Phone" managedBy={managed('phone')}>{person.phone || none('No phone on record')}</Fact>
      {external
        ? <Fact label="Time zone">{person.timezone || none('Not on record')}</Fact>
        : <Fact label="Job function">{jobFunction?.label || none('Not set')}</Fact>}
      {children}
    </div>
  );
}

/* ---------- block 1, edit ---------- */

/** A field that cannot be changed here: the same shape as an input, visibly not one. */
function LockedInput({ label, value, ...rest }) {
  const { t, a } = useTheme();
  return (
    <input readOnly aria-readonly="true" aria-label={label} value={value}
      className={cx('w-full rounded-lg px-3 py-2 text-sm outline-none border cursor-not-allowed',
        t.bgSubtle, t.borderLight, t.textSecondary, a(IDP_HUE).ring)}
      {...rest} />
  );
}

/**
 * One field of a person, as a control. A field an identity provider owns is
 * drawn read-only with its lock, and pressing it says where to change it
 * instead of silently doing nothing.
 */
function PersonInput({ label, field, person, db, hue, onRefuse, display, ...rest }) {
  const { a } = useTheme();
  const provider = managerOfField(db, person, field);
  if (provider) {
    return (
      <Field
        label={<>{label} <Lock size={10} className={a(IDP_HUE).fg} aria-hidden="true" /></>}
        hint={`Managed by ${provider.name}`}
      >
        <LockedInput label={label}
          value={display ?? (person[field] == null || person[field] === '' ? '' : showValue(db, field, person[field]))}
          onFocus={() => onRefuse({ label, provider: provider.name })}
          onClick={() => onRefuse({ label, provider: provider.name })} />
      </Field>
    );
  }
  return (
    <Field label={label}>
      <Input accent={hue} aria-label={label} value={person[field] || ''}
        onChange={(e) => editPerson(person.id, { [field]: e.target.value })} {...rest} />
    </Field>
  );
}

function WhoFields({ person, db, external, org, hue, refused, onRefuse }) {
  const managerLock = managerOfField(db, person, 'managerId');
  const siteLock = managerOfField(db, person, 'locationId');
  const sites = (db.locations || []).filter(l => l.type !== 'region');
  /* W17.2: only active people are offered; the manager already stored stays selectable here. */
  const others = offerable((db.directory || []).filter(p => p.id !== person.id), [person.managerId]).sort(byName);
  const provider = providerOf(db, person);
  const kept = provider
    ? [
      ...PERSON_FIELDS.filter(f => !ownedFields(provider).has(f.field) && f.field !== 'status').map(f => f.label),
      ...mappedCustomFields(db, provider).filter(m => m.owner !== 'idp').map(m => m.label),
    ]
    : [];

  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <PersonInput label="Name" field="name" person={person} db={db} hue={hue} onRefuse={onRefuse} />
        <PersonInput label="Title" field="title" person={person} db={db} hue={hue} onRefuse={onRefuse} />
        {external ? (
          <Field label="Organization" hint="Set when the contact is added">
            <LockedInput label="Organization" value={org?.name || ''} />
          </Field>
        ) : managerOfField(db, person, 'department') ? (
          <PersonInput label="Department" field="department" person={person} db={db} hue={hue} onRefuse={onRefuse} />
        ) : (
          /* W17.10.12.3: picked from the managed list (Configuration › Users), as a new person's is. */
          <Field label="Department">
            <Select accent={hue} aria-label="Department" value={person.department || ''} placeholder="No department"
              options={[...new Set([...listNames(db, 'department'), ...(person.department ? [person.department] : [])])]}
              onChange={(e) => editPerson(person.id, { department: e.target.value })} />
          </Field>
        )}
        {!external && (managerLock ? (
          <PersonInput label="Manager" field="managerId" person={person} db={db} hue={hue} onRefuse={onRefuse} />
        ) : (
          <Field label="Manager">
            <Select accent={hue} aria-label="Manager" value={person.managerId || ''} placeholder="Nobody"
              options={others.map(p => ({ value: p.id, label: joinDots([statusLabel(p) ? `${p.name} (${statusLabel(p).toLowerCase()})` : p.name, p.title]) }))}
              onChange={(e) => editPerson(person.id, { managerId: e.target.value || null })} />
          </Field>
        ))}
        {!external && (siteLock ? (
          <PersonInput label="Location" field="locationId" person={person} db={db} hue={hue} onRefuse={onRefuse} />
        ) : (
          <Field label="Location">
            <Select accent={hue} aria-label="Location" value={person.locationId || ''} placeholder="No site"
              options={sites.map(l => ({ value: l.id, label: l.name }))}
              onChange={(e) => editPerson(person.id, { locationId: e.target.value || null })} />
          </Field>
        ))}
        <PersonInput label="Email" field="email" person={person} db={db} hue={hue} onRefuse={onRefuse} />
        <PersonInput label="Phone" field="phone" person={person} db={db} hue={hue} onRefuse={onRefuse}
          placeholder="+1 (312) 555-0100" />
        {external ? (
          <Field label="Time zone">
            <Input accent={hue} aria-label="Time zone" value={person.timezone || ''} placeholder="CST"
              onChange={(e) => editPerson(person.id, { timezone: e.target.value })} />
          </Field>
        ) : (
          <Field label="Job function" hint="What a training curriculum targets">
            <Select accent={hue} aria-label="Job function" value={person.jobFunction || ''} placeholder="Not set"
              options={(db.jobFunctions || []).filter(j => j.id !== 'customer').map(j => ({ value: j.id, label: j.label }))}
              onChange={(e) => editPerson(person.id, { jobFunction: e.target.value || null })} />
          </Field>
        )}
      </div>
      {external && (
        <Toggle checked={!!person.vip} accent="amber" label="VIP — a business rule can treat their tickets differently"
          onChange={(v) => editPerson(person.id, { vip: v })} />
      )}
      {refused && (
        <Banner accent={IDP_HUE} icon={Lock} title={`${refused.label} is managed by ${refused.provider}`}>
          Change it in the directory and it arrives here on the next sync.
          {kept.length > 0 && ` RelayHQ keeps ${listOf(kept)} for this person, and ${kept.length === 1 ? 'that edits' : 'those edit'} here.`}
        </Banner>
      )}
    </div>
  );
}

/* ---------- block 2 ---------- */

function SourceStory({ person, db }) {
  const { t } = useTheme();
  const source = sourceOf(person);
  const meta = SOURCE_META[source];
  const provider = providerOf(db, person);
  const file = (db.peopleImports || []).find(i => i.id === person.importId) || null;
  const lastFile = (db.peopleImports || []).find(i => i.id === person.lastImportId) || null;
  const owned = provider ? ownedFields(provider) : new Set();
  const custom = provider ? mappedCustomFields(db, provider) : [];
  const ownedLabels = [...PERSON_FIELDS.filter(f => owned.has(f.field)).map(f => f.label),
    ...custom.filter(m => m.owner === 'idp').map(m => m.label)];
  const keptLabels = [...PERSON_FIELDS.filter(f => !owned.has(f.field)).map(f => f.label),
    ...custom.filter(m => m.owner !== 'idp').map(m => m.label)];

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <IconTile icon={meta.icon} accent={meta.accent} />
        <div className="min-w-0 flex-1 space-y-1">
          {source === 'idp' && (
            <>
              <p className={cx('text-sm', t.text)}>
                Synced from <strong>{provider?.name || 'an identity provider that is no longer connected'}</strong>.
              </p>
              <p className={cx('text-xs', t.textSecondary)}>
                {file
                  ? <>The directory took this record over on {fmtDate(person.linkedAt)} by matching the email address.</>
                  : <>A sync created this person on {fmtDate(person.linkedAt)}.</>}
                {' '}It is configured under Users › Identity sync.
              </p>
            </>
          )}
          {source === 'import' && (
            <>
              <p className={cx('text-sm', t.text)}>
                Bulk-imported from <strong className="font-mono text-[13px]">{file?.name || 'a file that is no longer on record'}</strong>.
              </p>
              <p className={cx('text-xs', t.textSecondary)}>
                Every field edits here. A later import with the same email updates this person; a
                directory that sends the same email takes the record over.
              </p>
            </>
          )}
          {source === 'manual' && (
            <>
              <p className={cx('text-sm', t.text)}>Entered by hand.</p>
              <p className={cx('text-xs', t.textSecondary)}>
                Every field edits here. An import with the same email updates this person; a directory
                that sends the same email takes the record over.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
        {source === 'idp' && (
          <>
            <Fact label="Identity provider">{provider?.name || '—'}</Fact>
            <Fact label="Their id there"><span className="font-mono text-[13px]">{person.externalId || '—'}</span></Fact>
            <Fact label="Last synced">{fmtDateTime(person.syncedAt)}</Fact>
          </>
        )}
        {source === 'import' && (
          <>
            <Fact label="Import">{file?.name || '—'}</Fact>
            <Fact label="Imported">{fmtDate(file?.at || person.createdAt)}</Fact>
            <Fact label="Run by">{file?.byId ? <><PersonLink id={file.byId} />{' '}<PersonStatusMark id={file.byId} /></> : '—'}</Fact>
          </>
        )}
        {source === 'manual' && (
          <>
            <Fact label="Entered">{fmtDate(person.createdAt)}</Fact>
            <Fact label="By">{person.createdById ? <><PersonLink id={person.createdById} />{' '}<PersonStatusMark id={person.createdById} /></> : 'Not on record'}</Fact>
          </>
        )}
      </div>

      {source === 'idp' && (
        <div className="space-y-2">
          <LinkGroup label="Directory owns" icon={Lock} empty="Nothing — every field is kept here.">
            {ownedLabels.map(l => <Chip key={l} accent={IDP_HUE} icon={Lock}>{l}</Chip>)}
          </LinkGroup>
          <LinkGroup label="Kept here" icon={Pencil} empty="Nothing — the directory owns every field.">
            {[...keptLabels, 'Notes'].map(l => <Chip key={l} accent="gray">{l}</Chip>)}
          </LinkGroup>
        </div>
      )}

      {source === 'idp' && file && (
        <p className={cx('text-xs', t.textMuted)}>
          Before that: first arrived in the bulk import <span className="font-mono">{file.name}</span> on {fmtDate(file.at)},
          run by <PersonLink id={file.byId} />{' '}<PersonStatusMark id={file.byId} />.
        </p>
      )}
      {source === 'import' && file && (
        <p className={cx('text-xs', t.textMuted)}>
          That file had {plural(file.rows, 'row')}: {file.createdIds.length} created, {file.updatedIds.length} updated,{' '}
          {file.skipped.length} skipped.
        </p>
      )}
      {lastFile && (
        <p className={cx('text-xs', t.textMuted)}>
          Last changed by the import <span className="font-mono">{lastFile.name}</span> on {fmtDate(person.lastImportAt)}
          {(person.lastImportFields || []).length > 0 && <>: {person.lastImportFields.join(', ')}</>}.
        </p>
      )}
    </div>
  );
}

/* ---------- block 3 ---------- */

const MAX_LINKS = 6;

function Attached({ person, db, external, org, multiCompany }) {
  const { t } = useTheme();
  const at = attachedTo(db, person.id);
  const models = new Map((db.assetModels || []).map(m => [m.id, m]));
  const sla = external ? slaForOrg(db, org) : null;
  const passed = at.enrollments.filter(e => e.status === 'passed').length;
  const more = (list) => (list.length > MAX_LINKS
    ? <span className={cx('text-xs', t.textMuted)}>and {list.length - MAX_LINKS} more</span>
    : null);

  return (
    <div className="space-y-2.5">
      {external && (
        <>
          <LinkGroup label="Organization" icon={Building2}>
            <span className={cx('text-sm font-medium pt-0.5', t.text)}><OrgName org={org} multiCompany={multiCompany} /></span>
            {org?.plan && <Chip accent="slate">{org.plan} plan</Chip>}
          </LinkGroup>
          <LinkGroup label="SLA" icon={Timer} empty={org?.plan ? `No SLA policy is written for the ${org.plan} plan.` : 'No plan, so no SLA applies.'}>
            {sla && <OpenLink kind="sla" id={sla.id} accent="emerald" icon={Timer}>{sla.name}</OpenLink>}
          </LinkGroup>
        </>
      )}

      {!external && (
        <LinkGroup label="Reports to" icon={User} empty="Nobody.">
          {person.managerId && (
            <span className="inline-flex items-center gap-1.5 pt-0.5">
              <PersonLink id={person.managerId} className="text-sm" /><PersonStatusMark id={person.managerId} />
            </span>
          )}
        </LinkGroup>
      )}
      {at.reports.length > 0 && (
        <LinkGroup label="Their reports" icon={UsersIcon}>
          {at.reports.sort(byName).map(p => (
            <span key={p.id} className="inline-flex items-center gap-1.5 pt-0.5 mr-1.5">
              <PersonLink id={p.id} className="text-sm" /><PersonStatusMark person={p} />
            </span>
          ))}
        </LinkGroup>
      )}

      <LinkGroup label="Holds" icon={Monitor} empty="No unit or software seat is in their name.">
        {at.units.slice(0, MAX_LINKS).map(u => (
          <OpenLink key={u.id} kind="asset" id={u.id} accent={ENTITIES.hardware.hue} icon={Monitor}>
            {joinDots([u.assetTag || u.id, models.get(u.modelId)?.name])}
          </OpenLink>
        ))}
        {at.seats.map(s => (
          <OpenLink key={s.id} kind="asset" id={s.id} accent={ENTITIES.software.hue} icon={Key}>{s.product || s.id}</OpenLink>
        ))}
        {more(at.units)}
      </LinkGroup>

      {!external && (
        <LinkGroup label="Assigned to them" icon={Inbox} empty="No open ticket is assigned to them.">
          {at.assigned.slice(0, MAX_LINKS).map(tk => (
            <OpenLink key={tk.id} kind="ticket" id={tk.id} accent={ENTITIES.ticket.hue} icon={Inbox} title={tk.title}>
              {joinDots([tk.key, tk.title])}
            </OpenLink>
          ))}
          {more(at.assigned)}
        </LinkGroup>
      )}
      <LinkGroup label="Raised by them" icon={Inbox} empty="No open ticket of theirs.">
        {at.raised.slice(0, MAX_LINKS).map(tk => (
          <OpenLink key={tk.id} kind="ticket" id={tk.id} accent={ENTITIES.ticket.hue} icon={Inbox} title={tk.title}>
            {joinDots([tk.key, tk.title])}
          </OpenLink>
        ))}
        {more(at.raised)}
      </LinkGroup>

      {!external && (
        <LinkGroup label="Approvals waiting" icon={Stamp} empty="Nothing is waiting on their decision.">
          {at.approvals.slice(0, MAX_LINKS).map(ap => (
            <OpenLink key={ap.id} kind="approval" id={ap.id} accent={ENTITIES.approval.hue} icon={Stamp} title={ap.subject}>
              {ap.subject || ap.id}
            </OpenLink>
          ))}
          {more(at.approvals)}
        </LinkGroup>
      )}
      {at.tasks.length > 0 && (
        <LinkGroup label="Open tasks" icon={ListChecks}>
          {at.tasks.slice(0, MAX_LINKS).map(tk => (
            <OpenLink key={tk.id} kind="task" id={tk.id} accent={ENTITIES.task.hue} icon={ListChecks} title={tk.title}>{tk.title}</OpenLink>
          ))}
          {more(at.tasks)}
        </LinkGroup>
      )}
      {at.queues.length > 0 && (
        <LinkGroup label="Queues" icon={Inbox}>
          {at.queues.map(q => (
            <OpenLink key={q.id} kind="queue" id={q.id} accent={q.hue || ENTITIES.queue.hue} icon={Inbox}>{q.name}</OpenLink>
          ))}
        </LinkGroup>
      )}
      {at.accounts.length > 0 && (
        <LinkGroup label="Customer accounts" icon={Building2}>
          {at.accounts.map(o => (multiCompany
            ? <OpenLink key={o.id} kind="company" id={o.id} accent={o.hue || 'slate'} icon={Building2}>{o.name}</OpenLink>
            : <Chip key={o.id} accent="slate" icon={Building2}>{o.name}</Chip>))}
        </LinkGroup>
      )}

      <LinkGroup label="Learning" icon={GraduationCap}>
        <OpenLink kind="learner" id={person.id} accent={ENTITIES.enrollment.hue} icon={GraduationCap}>
          {at.enrollments.length
            ? `${plural(at.enrollments.length, 'course')} · ${passed} passed`
            : 'Not enrolled in anything yet'}
        </OpenLink>
      </LinkGroup>
    </div>
  );
}

/* ==================================================================== *
 * A NEW PERSON — a draft until "Create"
 *
 * A half-typed person must not exist: they would turn up in every picker and
 * the manager chain before anybody said so. So `?card=person:new` holds its
 * fields locally and the footer's one action puts the record in the store,
 * marked as entered by hand, by whom, and when.
 * ==================================================================== */

function PersonDraft({ external, onClose }) {
  const { t } = useTheme();
  const db = useUsers();
  const hue = external ? CUSTOMER_HUE : STAFF_HUE;
  const [draft, setDraft] = useState({ name: '', email: '', title: '', phone: '', department: '', managerId: '', locationId: '', jobFunction: '', orgId: '', timezone: '', vip: false });
  const set = (fields) => setDraft(d => ({ ...d, ...fields }));

  const selfOrgId = db.settings?.selfOrgId || null;
  const customers = (db.organizations || []).filter(o => o.id !== selfOrgId).sort(byName);
  const sites = (db.locations || []).filter(l => l.type !== 'region');
  /* W17.2: a new person's manager is chosen from active people only. */
  const staff = offerable(db.directory || []).sort(byName);
  /* The managed list (W17.10.12.3): departments in use plus any added on Configuration › Users. */
  const departments = listNames(db, 'department');
  const problem = draftProblem(db, draft, external);
  const touched = !!(draft.name || draft.email);
  const noun = external ? 'contact' : 'person';

  const create = () => {
    if (problem) return;
    const id = uid(external ? 'con' : 'usr');
    update((s) => {
      const record = personFromDraft(draft, { external, id, now: nowISO(), byId: s.currentUser?.id || null });
      return external
        ? { ...s, contacts: [...(s.contacts || []), record] }
        : { ...s, directory: [...(s.directory || []), record] };
    });
    /* The draft's address becomes the record's own, so Back and a reload land on a real person. */
    closeCard();
    openCard('person', id);
  };

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={hue}
      size="modalLg"
      icon={UserPlus}
      title={draft.name || (external ? 'New customer contact' : 'New person')}
      subtitle={external ? 'Customer contact · entered by hand' : 'Staff · entered by hand'}
      /* D42 refined: no chips at all. The subtitle says "Staff · entered by
         hand"; the title and the footer line say it is not created yet. */
      bodyClassName="p-0"
      footer={
        <CardFooter onClose={onClose}
          note={touched && problem ? problem : `Nothing is saved until you create the ${noun}.`}>
          <Button variant="grad" module={MODULE} icon={Check} disabled={!!problem} onClick={create}>
            Create {noun}
          </Button>
        </CardFooter>
      }
    >
      {/* D42 refined: three across like the person card's Details, two when
          narrow; no note beside the label — the required marks say it. */}
      <CardBlock label="Details" last>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">
          <Field label="Name" required>
            <Input accent={hue} aria-label="Name" autoFocus value={draft.name} placeholder="e.g. Hana Kobayashi"
              onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field label="Email" required>
            <Input accent={hue} aria-label="Email" value={draft.email}
              placeholder={external ? 'name@customer.example' : 'name@northwind.example'}
              onChange={(e) => set({ email: e.target.value })} />
          </Field>
          <Field label="Title">
            <Input accent={hue} aria-label="Title" value={draft.title} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          {external ? (
            <Field label="Organization" required hint="Their plan and SLA come from it">
              <Select accent={hue} aria-label="Organization" value={draft.orgId} placeholder="Choose an organization"
                options={customers.map(o => ({ value: o.id, label: joinDots([o.name, o.plan]) }))}
                onChange={(e) => set({ orgId: e.target.value })} />
            </Field>
          ) : (
            <Field label="Department">
              <Select accent={hue} aria-label="Department" value={draft.department} placeholder="No department"
                options={departments} onChange={(e) => set({ department: e.target.value })} />
            </Field>
          )}
          {!external && (
            <Field label="Manager" hint="Who an approval asks when it says “requester’s manager”">
              <Select accent={hue} aria-label="Manager" value={draft.managerId} placeholder="Nobody"
                options={staff.map(p => ({ value: p.id, label: joinDots([p.name, p.title]) }))}
                onChange={(e) => set({ managerId: e.target.value })} />
            </Field>
          )}
          {!external && (
            <Field label="Location">
              <Select accent={hue} aria-label="Location" value={draft.locationId} placeholder="No site"
                options={sites.map(l => ({ value: l.id, label: l.name }))}
                onChange={(e) => set({ locationId: e.target.value })} />
            </Field>
          )}
          <Field label="Phone">
            <Input accent={hue} aria-label="Phone" value={draft.phone} placeholder="+1 (312) 555-0100"
              onChange={(e) => set({ phone: e.target.value })} />
          </Field>
          {external ? (
            <Field label="Time zone">
              <Input accent={hue} aria-label="Time zone" value={draft.timezone} placeholder="CST"
                onChange={(e) => set({ timezone: e.target.value })} />
            </Field>
          ) : (
            <Field label="Job function" hint="What a training curriculum targets">
              <Select accent={hue} aria-label="Job function" value={draft.jobFunction} placeholder="Not set"
                options={(db.jobFunctions || []).filter(j => j.id !== 'customer').map(j => ({ value: j.id, label: j.label }))}
                onChange={(e) => set({ jobFunction: e.target.value })} />
            </Field>
          )}
        </div>
        {external && (
          <Toggle checked={draft.vip} accent="amber" label="VIP — a business rule can treat their tickets differently"
            onChange={(v) => set({ vip: v })} />
        )}
        {/* D42 refined: no closing paragraph explaining what a person record does. */}
      </CardBlock>
    </Modal>
  );
}

/* ==================================================================== *
 * BULK IMPORT — paste or choose a CSV, read the plan, then import
 *
 * A dialog, not a record: it has no address and nothing in it outlives it
 * except the people it writes and the import row that says so. The preview is
 * `planImport`'s own output and "Import" applies THAT plan, so what was read is
 * what is written.
 * ==================================================================== */

function ImportDialog({ audience, db, onClose }) {
  const { t } = useTheme();
  const external = audience === 'external';
  const hue = external ? CUSTOMER_HUE : STAFF_HUE;
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState(null);
  const [fileProblem, setFileProblem] = useState(null);
  const [done, setDone] = useState(null);
  const picker = useRef(null);

  const parsed = useMemo(() => parseCsv(text), [text]);
  const plan = useMemo(() => planImport(db, parsed, audience), [db, parsed, audience]);
  const willWrite = plan.counts.create + plan.counts.update;
  const columns = IMPORT_COLUMNS[audience];

  const choose = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileProblem(null);
    const reader = new FileReader();
    reader.onload = () => { setText(String(reader.result || '')); setFileName(file.name); };
    reader.onerror = () => { setFileProblem(`${file.name} could not be read. Nothing was changed.`); };
    reader.readAsText(file);
  };

  const run = () => {
    if (!willWrite) return;
    const importId = uid('imp');
    let record = null;
    update((s) => {
      /* `plan` is the one on screen. Once it is written the dialog shows the result
       * instead of the button, so it cannot be applied a second time. */
      const result = applyImport(s, plan, {
        audience, name: fileName || 'Pasted rows', now: nowISO(), byId: s.currentUser?.id || null,
        importId, makeId: uid,
      });
      record = result.record;
      return result.state;
    });
    setDone(record);
  };

  const openPerson = (id) => { onClose(); openCard('person', id); };

  return (
    <Modal
      open
      onClose={onClose}
      accent={hue}
      size="modalXl"
      icon={Upload}
      title={external ? 'Import customer contacts' : 'Import staff'}
      subtitle={done
        ? joinDots([done.name, fmtDateTime(done.at)])
        : 'Paste rows or choose a CSV file. Nothing is written until you press Import.'}
      bodyClassName="p-0"
      footer={done ? (
        <>
          <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>
            Everybody this import created is marked as bulk-imported, and their card names this file.
          </span>
          <Button variant="solid" accent={hue} icon={Check} onClick={onClose}>Done</Button>
        </>
      ) : (
        <>
          <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>
            {parsed.rows.length
              ? `${plan.counts.create} will be created · ${plan.counts.update} will be updated · ${plan.counts.skip} will be skipped`
              : 'No rows yet.'}
          </span>
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module={MODULE} icon={Upload} disabled={!willWrite} onClick={run}>
              Import {plural(willWrite, 'person', 'people')}
            </Button>
          </div>
        </>
      )}
    >
      {done ? (
        <ImportResult record={done} db={db} onOpen={openPerson} />
      ) : (
        <>
          <section className={cx('px-5 py-4 space-y-3 border-b', t.border)}>
            <p className={cx('text-xs', t.textSecondary)}>
              The first row names the columns: <span className="font-mono">{columns.join(', ')}</span>. Only
              {' '}<span className="font-mono">name</span> and <span className="font-mono">email</span> are required
              {external ? '; a missing organization is taken from the email domain.' : '; manager is the manager’s email address.'}
              {' '}An email that is already here updates that person instead of making a second one.
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <input ref={picker} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={choose}
                className="sr-only" aria-label="CSV file" tabIndex={-1} />
              <Button variant="soft" accent={hue} size="sm" icon={FileSpreadsheet} onClick={() => picker.current?.click()}>
                Choose a CSV file
              </Button>
              <Button variant="outline" size="sm" icon={FlaskConical}
                onClick={() => { setText(SAMPLE_ROWS[audience]); setFileName(external ? 'sample-contacts.csv' : 'sample-staff.csv'); setFileProblem(null); }}>
                Use sample rows
              </Button>
              {fileName && <Chip accent="amber" icon={FileSpreadsheet} onRemove={() => { setFileName(null); setText(''); }}>{fileName}</Chip>}
            </div>
            {fileProblem && <Banner accent="red" icon={AlertTriangle}>{fileProblem}</Banner>}
            <Textarea rows={5} accent={hue} aria-label="Rows to import" value={text} spellCheck={false} wrap="off"
              className="font-mono whitespace-pre"
              placeholder={`${columns.join(',')}\n…paste rows here`}
              onChange={(e) => { setText(e.target.value); if (fileName) setFileName(null); }} />
            {parsed.error && <Banner accent="red" icon={AlertTriangle}>{parsed.error}</Banner>}
            {parsed.unknown.length > 0 && (
              <p className={cx('text-xs', t.textMuted)}>
                Not imported, because no field is called that here: <span className="font-mono">{parsed.unknown.join(', ')}</span>.
              </p>
            )}
          </section>

          <section className="px-5 py-4 space-y-3">
            <div className="flex items-center gap-2 min-w-0">
              <GroupLabel className="flex-shrink-0">What will happen</GroupLabel>
              <Divider className="flex-1 min-w-4" />
              {parsed.rows.length > 0 && (
                <span className="flex items-center gap-1.5 flex-shrink-0">
                  <Chip accent="emerald" icon={UserPlus}>{plan.counts.create} to create</Chip>
                  <Chip accent="blue" icon={PenLine}>{plan.counts.update} to update</Chip>
                  <Chip accent="gray" icon={Minus}>{plan.counts.skip} to skip</Chip>
                </span>
              )}
            </div>
            {plan.rows.length === 0 ? (
              <p className={cx('text-sm', t.textMuted)}>
                Paste rows above, choose a file, or use the sample rows to see every kind of outcome.
              </p>
            ) : (
              <div className="space-y-1.5">
                {plan.rows.map(row => <ImportRow key={row.line} row={row} />)}
              </div>
            )}
          </section>
        </>
      )}
    </Modal>
  );
}

function ImportRow({ row }) {
  const { t } = useTheme();
  const meta = VERDICT_META[row.verdict];
  return (
    <div className={cx('flex items-start gap-3 rounded-lg border px-3 py-2', t.bgCard, t.borderLight)}>
      <span className={cx('text-[11px] tabular-nums w-10 flex-shrink-0 pt-0.5', t.textMuted)}>row {row.line}</span>
      <span className="w-20 flex-shrink-0"><Chip accent={meta.accent} icon={meta.icon}>{meta.label}</Chip></span>
      <div className="min-w-0 flex-1">
        <p className={cx('text-sm font-medium truncate', row.verdict === 'skip' ? t.textSecondary : t.text)}>
          {row.name || '—'}
          <span className={cx('font-normal text-xs ml-2', t.textMuted)}>{row.email}</span>
        </p>
        {row.verdict === 'create' && (
          <p className={cx('text-xs', t.textSecondary)}>A new person, marked as bulk-imported.</p>
        )}
        {row.verdict === 'skip' && <p className={cx('text-xs', t.textSecondary)}>{row.reason}</p>}
        {row.changes.map(c => <p key={c.field} className={cx('text-xs', t.textSecondary)}>{c.text}</p>)}
        {row.verdict === 'update' && row.ignored.map(x => (
          <p key={x.label} className={cx('text-xs', t.textMuted)}>Left alone: {x.reason}.</p>
        ))}
        {row.notes.map(n => <p key={n} className={cx('text-xs', t.textMuted)}>{n}.</p>)}
      </div>
    </div>
  );
}

function ImportResult({ record, db, onOpen }) {
  const { t } = useTheme();
  const name = (id) => findPerson(db, id)?.name || id;
  return (
    <div className="px-5 py-4 space-y-4">
      <Banner accent="emerald" icon={Check} title="Imported">
        {record.createdIds.length} created · {record.updatedIds.length} updated · {record.skipped.length} skipped,
        from {plural(record.rows, 'row')}.
      </Banner>
      <LinkGroup label="Created" icon={UserPlus} empty="Nobody.">
        {record.createdIds.map(id => <ResultLink key={id} label={name(id)} onClick={() => onOpen(id)} />)}
      </LinkGroup>
      <LinkGroup label="Updated" icon={PenLine} empty="Nobody.">
        {record.updatedIds.map(id => <ResultLink key={id} label={name(id)} onClick={() => onOpen(id)} />)}
      </LinkGroup>
      {record.skipped.length > 0 && (
        <div className="space-y-1.5">
          <GroupLabel>Skipped, and why</GroupLabel>
          {record.skipped.map(s => (
            <p key={s.row} className={cx('text-xs', t.textSecondary)}>
              <span className={cx('tabular-nums', t.textMuted)}>row {s.row}</span> · {s.name} — {s.reason}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** A person named in the import's result: opening them closes the dialog first, so one card is on screen. */
function ResultLink({ label, onClick }) {
  const { t } = useTheme();
  return (
    <button type="button" onClick={onClick}
      className={cx('text-sm pt-0.5 mr-1.5 underline decoration-dotted underline-offset-2 rounded', t.text)}>
      {label}
    </button>
  );
}

/* ==================================================================== *
 * IDENTITY SYNC — `#/users/sync`
 *
 * One page, read top to bottom:
 *
 *   what this is            a prototype of the model; nothing contacts a provider
 *   waiting                 the changes the directory has made and RelayHQ has not
 *                           taken, each with what a sync WILL do with it
 *   the connection          SAML (how staff sign in) and SCIM (how their records
 *                           arrive), read first, with "Edit" turning each into
 *                           its fields; the attribute mapping and who owns each
 *                           field; group → role
 *   the log                 every sync, naming who was created, updated,
 *                           deactivated or linked — each a link to the person
 *   customers               where a customer's own directory would connect
 *
 * The connection is drawn on the page rather than as a card because there is
 * one of it and it is configuration, not a record you pick from a list. The
 * people it names are records, and every one of them opens as a card.
 * ==================================================================== */

function SyncMenu({ db, menu }) {
  const { t } = useTheme();
  const multiCompany = useMultiCompany();
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState('');
  const [lastRunId, setLastRunId] = useState(null);
  /* W17.10.12.3: providers can be added and removed, so there may be several. */
  const [chosenId, setChosenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [removed, setRemoved] = useState(null);     // what the last removal did, in words

  const providers = db.identityProviders || [];
  const provider = providers.find(p => p.id === chosenId)
    || providers.find(p => p.audience === 'internal') || providers[0] || null;
  const plan = useMemo(() => (provider ? planSync(db, provider.id) : []), [db, provider]);
  const runs = useMemo(
    () => (db.syncRuns || []).filter(r => !provider || r.providerId === provider.id || r.trigger === 'hand')
      .slice().sort((x, y) => String(y.at).localeCompare(String(x.at))),
    [db.syncRuns, provider],
  );
  const lastRun = runs.find(r => r.id === lastRunId) || null;
  const kept = (db.directory || []).filter(p => provider && p.idpId === provider.id);

  const clearFilters = () => { setFilters({}); setQuery(''); };

  const sync = () => {
    if (!provider) return;
    const runId = uid('syn');
    update(s => applySync(s, provider.id, { now: nowISO(), byId: s.currentUser?.id || null, runId }).state);
    setLastRunId(runId);
  };

  const allEntries = runs.flatMap(r => r.entries || []);
  const FILTER_DEFS = useMemo(() => {
    const byKind = optionCounts(allEntries, e => e.kind);
    return [{
      id: 'outcome', label: 'Outcome', icon: Filter,
      options: Object.keys(ENTRY_META).map(k => ({ value: k, label: ENTRY_META[k].label, count: byKind.get(k) || 0 })),
    }];
  }, [db.syncRuns]);                                // eslint-disable-line react-hooks/exhaustive-deps

  const needle = query.trim().toLowerCase();
  const narrowed = needle !== '' || (filters.outcome || []).length > 0;
  const nameOf = (e) => findPerson(db, e.personId)?.name || e.name || '';
  const entryPasses = (e) => passes(filters.outcome, e.kind)
    && (!needle || `${nameOf(e)} ${e.detail || ''}`.toLowerCase().includes(needle));
  const shownRuns = runs
    .map(r => ({ run: r, entries: (r.entries || []).filter(entryPasses) }))
    .filter(x => !narrowed || x.entries.length > 0);

  return (
    <>
      <ModuleHeader
        icon={UsersIcon}
        module={MODULE}
        title="Users"
        subtitle={provider
          ? joinDots([
            provider.name,
            `synced ${fmtShort(provider.scim?.lastSyncAt)}`,
            plan.length ? `${plan.length} waiting` : 'nothing waiting',
          ])
          : 'No identity provider is connected'}
        nav={menu}
        primary={
          <Button variant="grad" module={MODULE} size="sm" icon={RefreshCw} disabled={!provider} onClick={sync}>
            Sync now
          </Button>
        }
        filterBar={
          <FilterBar
            accent={IDP_HUE}
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={<ScopedSearch value={query} onChange={setQuery} scope="the sync log" accent={IDP_HUE} />}
          />
        }
      />

      <PageBody>
        {db.identityProviders === undefined ? (
          <StaleNotice />
        ) : !provider ? (
          <div className="space-y-4">
            {removed && <Banner accent="gray" icon={Check} title={removed} />}
            <EmptyState icon={RefreshCw} title="No identity provider is connected"
              hint="People are entered here, or imported from a file."
              action={<Button variant="outline" size="sm" icon={Plus} onClick={() => setAdding(true)}>Add identity provider</Button>} />
          </div>
        ) : (
          <div className="space-y-4">
            <Banner accent="amber" icon={FlaskConical} title="A prototype of the model — nothing on this page contacts an identity provider">
              RelayHQ has no server in this build. The connection below is a record you can read and change.
              “Sync now” takes the changes listed as waiting, applies them to the people in this browser, and
              writes down exactly what it did. “Reset demo data” in the account menu puts everything back.
            </Banner>

            {removed && <Banner accent="gray" icon={Check} title={removed} />}
            {lastRun && <RunResult run={lastRun} />}

            <ProviderRows providers={providers} chosen={provider} db={db}
              onChoose={(id) => { setChosenId(id); setLastRunId(null); }}
              onAdd={() => setAdding(true)} />

            <Waiting plan={plan} db={db} provider={provider} />

            <ProviderHead key={`head-${provider.id}`} provider={provider} kept={kept.length}
              onRemoved={(words) => { setRemoved(words); setChosenId(null); setLastRunId(null); }} />
            <SamlPanel key={`saml-${provider.id}`} provider={provider} />
            <ScimPanel key={`scim-${provider.id}`} provider={provider} db={db} kept={kept.length} />

            <SyncLog runs={shownRuns} total={runs.length} narrowed={narrowed} db={db} onClear={clearFilters} />

            <CustomerDirectories db={db} multiCompany={multiCompany} />
          </div>
        )}
      </PageBody>
      {adding && (
        <ProviderDraft db={db} onClose={() => setAdding(false)}
          onCreated={(id) => { setAdding(false); setChosenId(id); setRemoved(null); setLastRunId(null); }} />
      )}
    </>
  );
}

/** What the sync just did, said in full, at the top of the page it was pressed on. */
function RunResult({ run }) {
  const { t } = useTheme();
  const changed = run.entries.filter(e => e.kind !== 'skipped');
  return (
    <Banner accent={changed.length ? 'emerald' : 'gray'} icon={Check}
      title={changed.length
        ? `Sync finished — ${plural(changed.length, 'person', 'people')} changed`
        : 'Sync finished — nothing was waiting, so nobody was changed'}>
      <div className="space-y-1 mt-1">
        {run.entries.map((e, i) => <EntryLine key={`${e.personId}-${i}`} entry={e} />)}
        <p className={cx(t.textMuted)}>
          Applied in this browser at {fmtDateTime(run.at)}. No request was sent anywhere.
        </p>
      </div>
    </Banner>
  );
}

/** One line of the log: what happened, to whom (a link), and the detail. */
function EntryLine({ entry }) {
  const { t, a } = useTheme();
  const meta = ENTRY_META[entry.kind] || ENTRY_META.skipped;
  const Icon = meta.icon;
  return (
    <p className={cx('text-xs flex items-start gap-1.5', t.textSecondary)}>
      <Icon size={ICON.sm} className={cx('flex-shrink-0 mt-0.5', a(meta.accent).fg)} />
      <span className="min-w-0">
        <span className={cx('font-semibold', t.text)}>{meta.label}</span>{' '}
        <PersonLink id={entry.personId} name={entry.name} className="text-xs font-medium" />{' '}<PersonStatusMark id={entry.personId} />
        {entry.detail && <> — {entry.detail}</>}
        {(entry.ignored || []).map(x => <span key={x.label} className={t.textMuted}> · left alone: {x.reason}</span>)}
        {(entry.notes || []).map(n => <span key={n} className={t.textMuted}> · {n}</span>)}
      </span>
    </p>
  );
}

/* ---------- waiting at the identity provider ---------- */

function Waiting({ plan, db, provider }) {
  const { t } = useTheme();
  return (
    <Panel icon={RefreshCw} accent={IDP_HUE}
      title="Waiting at the identity provider"
      subtitle={plan.length
        ? `${plural(plan.length, 'change')} ${provider.name} has made that RelayHQ has not taken yet`
        : `Nothing. ${provider.name} and RelayHQ agree.`}>
      {plan.length > 0 && (
        <div className="p-3 space-y-1.5">
          {plan.map(step => <WaitingRow key={step.change.id} step={step} db={db} />)}
          <p className={cx('text-xs pt-1', t.textMuted)}>
            A real provider pushes each change as it happens. Here they wait until you press Sync now.
          </p>
        </div>
      )}
    </Panel>
  );
}

function WaitingRow({ step, db }) {
  const { t, a } = useTheme();
  const meta = STEP_META[step.action];
  const c = a(meta.accent);
  const Icon = meta.icon;
  const { change } = step;
  const name = step.person?.name || change.attributes?.displayName || change.externalId;
  const manager = findPerson(db, step.fields.managerId);
  const still = step.action === 'deactivate' ? stillAttached(db, step.person.id) : null;

  return (
    <div className={cx('flex items-start gap-3 rounded-lg border px-3 py-2', t.bgCard, t.borderLight)}>
      <span className={cx('p-1.5 rounded-lg flex-shrink-0', c.soft)}><Icon size={ICON.base} className={c.fg} /></span>
      <div className="min-w-0 flex-1">
        <p className={cx('text-sm font-medium flex items-center gap-2 flex-wrap', t.text)}>
          {step.person ? <><PersonLink id={step.person.id} /><PersonStatusMark person={step.person} /></> : <span>{name}</span>}
          <Chip accent={meta.accent}>{meta.tag}</Chip>
        </p>
        <p className={cx('text-xs', t.textSecondary)}>
          <span className="font-medium">{meta.will}</span>
          {step.action === 'create' && <>: {joinDots([
            step.fields.title, step.fields.department,
            manager ? `reports to ${manager.name}` : null,
            step.fields.locationId ? showValue(db, 'locationId', step.fields.locationId) : null,
            `role ${ROLE_LABEL[step.role.role]}`,
            ...customFacts(db, step.fields),
          ])}</>}
          {step.action === 'link' && <>: somebody here already has this email, so the directory takes that record over</>}
          {(step.action === 'update' || step.action === 'link') && step.changes.length > 0 && <> — {step.changes.map(x => x.text).join(' · ')}</>}
          {step.action === 'deactivate' && <> — {step.changes.map(x => x.text).join(' · ')}</>}
          {step.action === 'skip' && <>: {step.reason}</>}
        </p>
        {still && (
          <p className={cx('text-xs', still.total ? a('red').fg : t.textMuted)}>
            {still.total
              ? `Nothing of theirs will be moved: ${still.parts.join(' · ')}.`
              : 'Nothing is attached to them.'}
          </p>
        )}
        {step.action !== 'skip' && step.ignored.map(x => (
          <p key={x.label} className={cx('text-xs', t.textMuted)}>Left alone: {x.reason}.</p>
        ))}
        {step.notes.map(n => <p key={n} className={cx('text-xs', t.textMuted)}>Note: {n}.</p>)}
      </div>
      <div className={cx('text-right text-[11px] flex-shrink-0', t.textMuted)}>
        <p>changed there {fmtDateTime(change.changedAt)}</p>
        <p className="font-mono">{change.externalId}</p>
      </div>
    </div>
  );
}

/* ---------- the connection ---------- */

function ProviderHead({ provider, kept, onRemoved }) {
  const { t } = useTheme();
  const [failed, setFailed] = useState(null);
  const remove = () => {
    const summary = deleteRecord('idp', provider.id);
    const gone = !(getState().identityProviders || []).some(p => p.id === provider.id);
    if (!gone || summary?.refused) { setFailed(summary?.refused || `${provider.name} was not removed. Try again.`); return; }
    onRemoved(`Removed ${provider.name}. ${kept === 1 ? 'The person it synced stays' : `The ${plural(kept, 'person', 'people')} it synced stay`}, as ${kept === 1 ? 'a person' : 'people'} entered here.`);
  };
  return (
    <div className="space-y-1 pt-2">
      <div className="flex items-center gap-2 flex-wrap">
        <h3 className={cx('text-base font-semibold', t.text)}>{provider.name}</h3>
        <Chip accent={provider.status === 'connected' ? 'emerald' : 'amber'} icon={Check}>
          {provider.status === 'connected' ? 'Connected' : 'Paused'}
        </Chip>
        <Chip accent={STAFF_HUE} icon={User}>Staff</Chip>
        <span className={cx('text-xs', t.textMuted)}>
          {plural(kept, 'person', 'people')} kept by it · connected {fmtDate(provider.connectedAt)}
          {provider.connectedById && <> by{' '}<PersonLink id={provider.connectedById} className="text-xs" />{' '}<PersonStatusMark id={provider.connectedById} /></>}
        </span>
      </div>
      {/* W17.10.12.3: removing a provider is the typed confirmation, with the count of its people. */}
      <div className="flex items-center gap-3 min-h-9">
        <RecordFooter
          kind="identity provider"
          name={provider.name}
          cascadeNote={kept
            ? `${plural(kept, 'person', 'people')} synced from it ${kept === 1 ? 'stays' : 'stay'}, entered here, with ${kept === 1 ? 'their role' : 'their roles'} as they are. The sync log keeps its lines.`
            : 'Nobody was synced from it. The sync log keeps its lines.'}
          onDelete={remove} />
      </div>
      {failed && <p role="alert" className={cx('text-xs', t.text)}>{failed}</p>}
    </div>
  );
}

/** Every connected provider, when there is more than one, and the way to add another. */
function ProviderRows({ providers, chosen, db, onChoose, onAdd }) {
  const { t, a } = useTheme();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <GroupLabel>Identity providers</GroupLabel>
        <Divider className="flex-1" />
        <Button variant="outline" size="sm" icon={Plus} onClick={onAdd}>Add identity provider</Button>
      </div>
      {providers.length > 1 && (
        <div className="space-y-1">
          {providers.map(p => {
            const n = (db.directory || []).filter(x => x.idpId === p.id).length;
            const on = p.id === chosen?.id;
            return (
              <button key={p.id} type="button" onClick={() => onChoose(p.id)} aria-pressed={on}
                className={cx('w-full flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors',
                  on ? cx(a(IDP_HUE).soft, a(IDP_HUE).border) : cx(t.bgCard, t.borderLight, t.bgHover))}>
                <RefreshCw size={ICON.base} className={cx('flex-shrink-0', a(IDP_HUE).fg)} />
                <span className={cx('text-sm font-medium flex-1 truncate', t.text)}>{p.name}</span>
                <span className={cx('text-xs', t.textMuted)}>{joinDots([plural(n, 'person', 'people'), p.scim?.lastSyncAt ? `synced ${fmtShort(p.scim.lastSyncAt)}` : 'never synced'])}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * A new identity provider — a draft: nothing is saved until Create, and Create
 * stays disabled until the required fields are filled. It starts with the
 * fields every directory sends (email and name, owned by the directory) and no
 * group mapping, so everyone it creates is a requester until a group is mapped.
 */
function ProviderDraft({ db, onClose, onCreated }) {
  const [d, setD] = useState({ name: '', idpEntityId: '', ssoUrl: '', metadataUrl: '' });
  const [failed, setFailed] = useState(null);
  const set = (k) => (v) => { setD(x => ({ ...x, [k]: v })); setFailed(null); };
  const taken = (db.identityProviders || []).some(p => p.name.trim().toLowerCase() === d.name.trim().toLowerCase());
  const missing = [!d.name.trim() && 'Name', !d.idpEntityId.trim() && 'Entity ID', !d.ssoUrl.trim() && 'Sign-in URL'].filter(Boolean);
  const problem = taken ? `${d.name.trim()} is already connected.`
    : missing.length ? `Still needed: ${listOf(missing)}.` : null;
  const touched = Object.values(d).some(v => v.trim());

  const create = () => {
    if (problem) return;
    const id = uid('idp');
    const base = (db.identityProviders || [])[0];
    const host = (base?.saml?.spEntityId || 'https://relayhq.example/saml/metadata').replace(/\/saml\/metadata$/, '');
    const record = {
      id, name: d.name.trim(), audience: 'internal', orgId: db.settings?.selfOrgId || null,
      status: 'connected', connectedAt: nowISO().slice(0, 10), connectedById: db.currentUser?.id || null,
      saml: {
        enabled: true, spEntityId: `${host}/saml/${id}/metadata`, acsUrl: `${host}/saml/${id}/acs`,
        metadataUrl: d.metadataUrl.trim() || null, metadataReadAt: null,
        idpEntityId: d.idpEntityId.trim(), ssoUrl: d.ssoUrl.trim(),
        certificate: null, userIdAttribute: 'nameid', requireSso: false,
      },
      scim: {
        enabled: true, baseUrl: `${host}/scim/v2`, token: null,
        mapping: [
          { id: uid('map'), attribute: 'userName', field: 'email', owner: 'idp' },
          { id: uid('map'), attribute: 'displayName', field: 'name', owner: 'idp' },
        ],
        groups: [], defaultRole: 'employee', lastSyncAt: null,
      },
      notes: '',
    };
    update(s => ({ ...s, identityProviders: [...(s.identityProviders || []), record] }));
    if (!(getState().identityProviders || []).some(p => p.id === id)) {
      setFailed('The provider was not saved. Your entries are kept; try Create again.');
      return;
    }
    onCreated(id);
  };

  return (
    <DraftCard accent={IDP_HUE} icon={RefreshCw} module={MODULE} noun="identity provider"
      title={d.name.trim() || 'New identity provider'} subtitle="Users › Identity sync"
      problem={problem} touched={touched} failed={failed} onCreate={create} onClose={onClose}>
      <DraftInput label="Name" value={d.name} onChange={set('name')} accent={IDP_HUE} required autoFocus placeholder="Contoso directory" />
      <DraftInput label="Entity ID" value={d.idpEntityId} onChange={set('idpEntityId')} accent={IDP_HUE} required
        placeholder="https://directory.example/idp" />
      <DraftInput label="Sign-in URL" value={d.ssoUrl} onChange={set('ssoUrl')} accent={IDP_HUE} required
        placeholder="https://directory.example/idp/sso" />
      <DraftInput label="Metadata URL" value={d.metadataUrl} onChange={set('metadataUrl')} accent={IDP_HUE}
        placeholder="https://directory.example/metadata.xml" />
    </DraftCard>
  );
}

/** A value that has to be copied into the identity provider, with the control that copies it. */
function CopyValue({ label, value }) {
  const { t } = useTheme();
  const [state, setState] = useState('idle');
  const copy = async () => {
    /* Say "copied" only when the clipboard took it. A blocked clipboard must not read as success. */
    try { await navigator.clipboard.writeText(value); setState('copied'); }
    catch { setState('failed'); }
  };
  return (
    <div className="min-w-0">
      <p className={cx('text-xs font-medium', t.textMuted)}>{label}</p>
      <div className="flex items-center gap-1 min-w-0">
        <span className={cx('font-mono text-xs truncate select-all', t.text)} title={value}>{value}</span>
        <IconButton icon={state === 'copied' ? Check : Copy} size={ICON.sm} onClick={copy}
          label={state === 'copied' ? `${label} copied` : `Copy ${label}`} />
      </div>
      {state === 'failed' && (
        <p className={cx('text-[11px]', t.textMuted)}>The browser would not copy it — select the text instead.</p>
      )}
    </div>
  );
}

function ConfigFact({ label, mono, children }) {
  const { t } = useTheme();
  return (
    <div className="min-w-0">
      <p className={cx('text-xs font-medium', t.textMuted)}>{label}</p>
      <div className={cx('text-sm truncate', mono && 'font-mono text-xs', t.text)}>{children}</div>
    </div>
  );
}

function SamlPanel({ provider }) {
  const { t } = useTheme();
  const [editing, setEditing] = useState(false);
  const saml = provider.saml || {};
  const cert = saml.certificate || {};
  const left = daysUntil(cert.expiresAt);
  const idAttr = USER_ID_ATTRIBUTES.find(x => x.value === saml.userIdAttribute) || USER_ID_ATTRIBUTES[0];
  const patch = (fields) => patchSaml(provider.id, fields);
  const patchCert = (fields) => patchSaml(provider.id, s => ({ certificate: { ...(s.certificate || {}), ...fields } }));

  const expiry = left == null ? { accent: 'gray', text: 'No expiry on record' }
    : left < 0 ? { accent: 'red', text: `Expired ${plural(-left, 'day')} ago — sign-in will be refused` }
    : left <= 60 ? { accent: 'amber', text: `Expires in ${plural(left, 'day')}` }
    : { accent: 'emerald', text: `Valid for ${plural(left, 'day')}` };

  return (
    <Panel icon={ShieldCheck} accent={IDP_HUE}
      title="SAML single sign-on"
      subtitle="How staff sign in: RelayHQ trusts an assertion signed by the directory"
      action={<EditToggle editing={editing} accent={IDP_HUE} label="Edit SAML" onToggle={() => setEditing(v => !v)} />}>
      <div className="p-4 space-y-4">
        <div className="space-y-2">
          <GroupLabel>Give these to the identity provider</GroupLabel>
          <div className="grid sm:grid-cols-2 gap-x-4 gap-y-3">
            <CopyValue label="Entity ID" value={saml.spEntityId || ''} />
            <CopyValue label="ACS URL" value={saml.acsUrl || ''} />
          </div>
        </div>

        <div className="space-y-2">
          <GroupLabel>From the identity provider</GroupLabel>
          {editing ? (
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Metadata URL" hint="Where the provider publishes its entity ID, sign-in URL and certificate">
                <Input accent={IDP_HUE} aria-label="Metadata URL" value={saml.metadataUrl || ''}
                  onChange={(e) => patch({ metadataUrl: e.target.value })} />
              </Field>
              <Field label="Provider entity ID">
                <Input accent={IDP_HUE} aria-label="Provider entity ID" value={saml.idpEntityId || ''}
                  onChange={(e) => patch({ idpEntityId: e.target.value })} />
              </Field>
              <Field label="Sign-in URL">
                <Input accent={IDP_HUE} aria-label="Sign-in URL" value={saml.ssoUrl || ''}
                  onChange={(e) => patch({ ssoUrl: e.target.value })} />
              </Field>
              <Field label="Certificate expires" hint="Sample data — a real build reads it out of the metadata">
                <Input type="date" accent={IDP_HUE} aria-label="Certificate expires" value={cert.expiresAt || ''}
                  onChange={(e) => patchCert({ expiresAt: e.target.value })} />
              </Field>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-3">
              <ConfigFact label="Metadata URL" mono>{saml.metadataUrl || '—'}</ConfigFact>
              <ConfigFact label="Provider entity ID" mono>{saml.idpEntityId || '—'}</ConfigFact>
              <ConfigFact label="Sign-in URL" mono>{saml.ssoUrl || '—'}</ConfigFact>
              <ConfigFact label="Metadata last read">{fmtDateTime(saml.metadataReadAt)}</ConfigFact>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <GroupLabel>Signing certificate</GroupLabel>
            <Chip accent={expiry.accent} icon={left != null && left <= 60 ? AlertTriangle : Check}>{expiry.text}</Chip>
          </div>
          <div className="grid sm:grid-cols-2 gap-x-4 gap-y-3">
            <ConfigFact label="Subject" mono>{cert.subject || '—'}</ConfigFact>
            <ConfigFact label="Valid">{fmtDate(cert.issuedAt)} → {fmtDate(cert.expiresAt)}</ConfigFact>
            <div className="sm:col-span-2">
              <ConfigFact label="SHA-256 fingerprint" mono>{cert.fingerprint || '—'}</ConfigFact>
            </div>
          </div>
          {left != null && left <= 60 && (
            <p className={cx('text-xs', t.textSecondary)}>
              When the directory rotates this certificate, RelayHQ has to read the new one from the metadata
              before the old one expires — otherwise every staff sign-in fails on {fmtDate(cert.expiresAt)}.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <GroupLabel>Who is signing in</GroupLabel>
          {editing ? (
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="The user’s id is" hint={idAttr.hint}>
                <Select accent={IDP_HUE} aria-label="The user’s id is" value={idAttr.value}
                  options={USER_ID_ATTRIBUTES.map(x => ({ value: x.value, label: x.label }))}
                  onChange={(e) => patch({ userIdAttribute: e.target.value })} />
              </Field>
              <div className="flex items-end pb-2">
                <Toggle checked={!!saml.requireSso} accent={IDP_HUE} label="Staff sign in through the directory only"
                  onChange={(v) => patch({ requireSso: v })} />
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-3">
              <div className="min-w-0">
                <p className={cx('text-xs font-medium', t.textMuted)}>The user’s id is</p>
                <p className={cx('text-sm', t.text)}>{idAttr.label}</p>
                <p className={cx('text-xs', t.textMuted)}>{idAttr.hint}</p>
              </div>
              <ConfigFact label="Password sign-in for staff">
                {saml.requireSso ? 'Off — the directory is the only way in' : 'Allowed alongside the directory'}
              </ConfigFact>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

/** Two-way switch: which side owns a mapped field. One press, and it says what it means. */
function OwnerSwitch({ label, value, onChange }) {
  const { t, a } = useTheme();
  const c = a(IDP_HUE);
  const sides = [
    { value: 'idp', text: 'Identity provider', aria: `${label}: the identity provider owns it`, icon: Lock },
    { value: 'relayhq', text: 'RelayHQ', aria: `${label}: RelayHQ keeps it`, icon: Pencil },
  ];
  return (
    <div className={cx('inline-flex items-center gap-0.5 p-0.5 rounded-lg border', t.bgSubtle, t.borderLight)}>
      {sides.map((s) => {
        const on = value === s.value;
        const Icon = s.icon;
        return (
          <button key={s.value} type="button" aria-pressed={on} aria-label={s.aria} onClick={() => onChange(s.value)}
            className={cx('px-2 h-6 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap',
              on ? cx(t.bgCard, 'shadow-sm', s.value === 'idp' ? c.fg : t.text) : cx(t.textMuted, t.bgHover))}>
            <Icon size={ICON.xs} /> {s.text}
          </button>
        );
      })}
    </div>
  );
}

/** "custom" — the same mark the card's custom fields carry, so the two read as one thing. */
function CustomTag() {
  const { t } = useTheme();
  return (
    <span className={cx('text-[9px] font-semibold uppercase tracking-wider px-1 rounded border', t.borderLight, t.textMuted)}>
      custom
    </span>
  );
}

/**
 * Point a directory attribute at one of the person card's custom fields (F5).
 * The row it adds starts owned by the identity provider, like a field the
 * directory is the source of; the switch beside it hands it to RelayHQ.
 */
function CustomMappingAdder({ db, mapping, onAdd }) {
  const { t } = useTheme();
  const [attribute, setAttribute] = useState('');
  const [key, setKey] = useState('');
  const mappedKeys = new Set(mapping.map(m => customKeyOf(m.field)).filter(Boolean));
  const fields = personCustomFields(db).filter(d => !mappedKeys.has(d.key));
  const name = attribute.trim();
  const taken = mapping.some(m => m.attribute === name);
  const problem = !fields.length ? 'Every custom field on the person card is already mapped.'
    : taken ? `${name} is already mapped.` : null;
  const ready = !!name && !!key && !problem;
  const add = () => { if (!ready) return; onAdd(name, key); setAttribute(''); setKey(''); };

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="w-56">
          <Input accent={IDP_HUE} aria-label="Directory attribute for a custom field" value={attribute}
            placeholder="e.g. enterprise.division" className="font-mono" onChange={(e) => setAttribute(e.target.value)} />
        </div>
        <ArrowRight size={ICON.sm} className={cx('flex-shrink-0', t.textMuted)} />
        <div className="w-48">
          <Select accent={IDP_HUE} aria-label="Custom field" value={key} placeholder="Choose a custom field"
            options={fields.map(d => ({ value: d.key, label: d.name }))} onChange={(e) => setKey(e.target.value)} />
        </div>
        <Button size="xs" variant="soft" accent={IDP_HUE} icon={Plus} disabled={!ready} onClick={add}>Map to a custom field</Button>
      </div>
      {problem && <p className={cx('text-xs', t.textMuted)}>{problem}</p>}
    </div>
  );
}

function ScimPanel({ provider, db, kept }) {
  const { t, a } = useTheme();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [fresh, setFresh] = useState(null);
  const scim = provider.scim || {};
  const token = scim.token || {};
  const mapping = scim.mapping || [];
  const groups = scim.groups || [];
  const patch = (fields) => patchScim(provider.id, fields);

  const rotate = () => {
    const next = newToken();
    update((s) => ({
      ...s,
      identityProviders: (s.identityProviders || []).map(p => (p.id === provider.id
        ? { ...p, scim: { ...p.scim, token: { last4: next.slice(-4), issuedAt: nowISO(), issuedById: s.currentUser?.id || null } } }
        : p)),
    }));
    setFresh(next);
    setConfirming(false);
  };

  const setOwner = (rowId, owner) => patch(s => ({ mapping: (s.mapping || []).map(m => (m.id === rowId ? { ...m, owner } : m)) }));
  const addMapping = (attribute, key) => patch(s => ({
    mapping: [...(s.mapping || []), { id: uid('map'), attribute, field: customFieldRef(key), owner: 'idp' }],
  }));
  const dropMapping = (rowId) => patch(s => ({ mapping: (s.mapping || []).filter(m => m.id !== rowId) }));
  const setGroup = (rowId, fields) => patch(s => ({ groups: (s.groups || []).map(g => (g.id === rowId ? { ...g, ...fields } : g)) }));
  const addGroup = () => patch(s => ({ groups: [...(s.groups || []), { id: uid('grp'), group: '', role: 'agent' }] }));
  const dropGroup = (rowId) => patch(s => ({ groups: (s.groups || []).filter(g => g.id !== rowId) }));
  const roleOptions = PERSON_ROLES.map(r => ({ value: r, label: ROLE_LABEL[r] }));

  return (
    <Panel icon={RefreshCw} accent={IDP_HUE}
      title="SCIM provisioning"
      subtitle="How their records arrive: the directory creates, updates and deactivates people here"
      action={<EditToggle editing={editing} accent={IDP_HUE} label="Edit SCIM" onToggle={() => setEditing(v => !v)} />}>
      <div className="p-4 space-y-4">
        <div className="space-y-2">
          <GroupLabel>Give these to the identity provider</GroupLabel>
          <div className="grid sm:grid-cols-2 gap-x-4 gap-y-3">
            <CopyValue label="Base URL" value={scim.baseUrl || ''} />
            <div className="min-w-0">
              <p className={cx('text-xs font-medium', t.textMuted)}>Bearer token</p>
              <div className="flex items-center gap-2 min-w-0">
                <span className={cx('font-mono text-xs truncate', t.text)} aria-label={`Token ending ${token.last4}`}>
                  ••••••••••••••••••••{token.last4 || '????'}
                </span>
                {!confirming && (
                  <Button size="xs" variant="soft" accent={IDP_HUE} icon={RefreshCw} onClick={() => { setConfirming(true); setFresh(null); }}>
                    Rotate token
                  </Button>
                )}
              </div>
              <p className={cx('text-[11px]', t.textMuted)}>
                Issued {fmtDateTime(token.issuedAt)} by <PersonLink id={token.issuedById} className="text-[11px]" />{' '}<PersonStatusMark id={token.issuedById} />. Only its last four characters are kept.
              </p>
            </div>
          </div>
          {confirming && (
            <div className={cx('flex items-center gap-2 flex-wrap rounded-lg border px-3 py-2', a('red').soft, a('red').border)}>
              <span className={cx('flex-1 min-w-0 text-xs', t.textSecondary)}>
                Rotating replaces the token at once. Until the directory is given the new one, it cannot
                create, change or deactivate anybody here.
              </span>
              <Button variant="outline" size="xs" onClick={() => setConfirming(false)}>Keep the current token</Button>
              <Button variant="solid" accent="red" size="xs" onClick={rotate}>Rotate</Button>
            </div>
          )}
          {fresh && (
            <Banner accent="emerald" icon={KeyRound} title="New token — shown once">
              <span className={cx('font-mono text-xs break-all select-all', t.text)}>{fresh}</span>
              <span className="block mt-1">
                Copy it into the directory now; it is not stored here and cannot be shown again. It was
                generated in this browser — a real deployment’s server would issue it.
              </span>
            </Banner>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-x-4 gap-y-3">
          <ConfigFact label="Last sync">{fmtDateTime(scim.lastSyncAt)}</ConfigFact>
          <ConfigFact label="People it keeps">{plural(kept, 'person', 'people')}</ConfigFact>
          <ConfigFact label="How they are matched">By directory id, then by email</ConfigFact>
        </div>

        {/* ---- attribute mapping ---- */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <GroupLabel className="flex-shrink-0">Attribute mapping</GroupLabel>
            <span className={cx('text-xs truncate', t.textMuted)}>which side owns each field</span>
          </div>
          <div className={cx('rounded-lg border overflow-hidden', t.borderLight)}>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className={cx('border-b', t.border, t.bgSubtle)}>
                  {['Directory attribute', '', 'RelayHQ field', 'Owned by'].map((h, i) => (
                    <th key={h || i} className={cx('px-3 py-1.5 text-xs font-medium', t.textMuted)}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mapping.map(row => (
                  <tr key={row.id} className={cx('border-b last:border-0', t.borderLight)}>
                    <td className={cx('px-3 py-1.5 font-mono text-xs', t.text)}>{row.attribute}</td>
                    <td className="px-1 py-1.5"><ArrowRight size={ICON.sm} className={t.textMuted} /></td>
                    <td className={cx('px-3 py-1.5 text-sm', t.text)}>
                      <span className="inline-flex items-center gap-1.5">
                        {labelOf(db, row.field)}
                        {customKeyOf(row.field) && <CustomTag />}
                      </span>
                    </td>
                    <td className="px-3 py-1.5">
                      {editing ? (
                        <span className="inline-flex items-center gap-1">
                          <OwnerSwitch label={labelOf(db, row.field)} value={row.owner} onChange={(owner) => setOwner(row.id, owner)} />
                          {customKeyOf(row.field) && (
                            <IconButton icon={Trash2} accent="red" label={`Stop mapping ${row.attribute}`} onClick={() => dropMapping(row.id)} />
                          )}
                        </span>
                      ) : row.owner === 'idp'
                        ? <Chip accent={IDP_HUE} icon={Lock}>Identity provider</Chip>
                        : <Chip accent="gray" icon={Pencil}>RelayHQ</Chip>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {editing && <CustomMappingAdder db={db} mapping={mapping} onAdd={addMapping} />}
          <p className={cx('text-xs', t.textMuted)}>
            A field the identity provider owns takes the directory’s value on every sync, is locked on the
            person’s card, and cannot be overwritten by an import. A field RelayHQ keeps is taken once, when
            the directory creates the person, and edited here after that. A field marked custom is one of
            the person card’s custom fields, set up under Configuration.
          </p>
        </div>

        {/* ---- group → role ---- */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <GroupLabel className="flex-shrink-0">Group → role</GroupLabel>
            <span className={cx('text-xs truncate', t.textMuted)}>the first group somebody is in decides</span>
          </div>
          <div className="space-y-1.5">
            {groups.map(row => (editing ? (
              <div key={row.id} className="flex items-center gap-2">
                <Input accent={IDP_HUE} aria-label="Directory group" value={row.group} placeholder="group name in the directory"
                  className="font-mono" onChange={(e) => setGroup(row.id, { group: e.target.value })} />
                <ArrowRight size={ICON.sm} className={cx('flex-shrink-0', t.textMuted)} />
                <div className="w-44 flex-shrink-0">
                  <Select accent={IDP_HUE} aria-label={`Role for ${row.group || 'this group'}`} value={row.role} options={roleOptions}
                    onChange={(e) => setGroup(row.id, { role: e.target.value })} />
                </div>
                <IconButton icon={Trash2} accent="red" label={`Remove ${row.group || 'this group'}`} onClick={() => dropGroup(row.id)} />
              </div>
            ) : (
              <p key={row.id} className={cx('text-sm flex items-center gap-2', t.text)}>
                <span className="font-mono text-xs">{row.group || 'unnamed group'}</span>
                <ArrowRight size={ICON.sm} className={t.textMuted} />
                <Chip accent="gray" icon={KeyRound}>{ROLE_LABEL[row.role] || row.role}</Chip>
              </p>
            )))}
            {editing ? (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                <Button size="xs" variant="soft" accent={IDP_HUE} icon={Plus} onClick={addGroup}>Add a group</Button>
                <span className={cx('text-xs', t.textMuted)}>Everybody else is a</span>
                <div className="w-44">
                  <Select accent={IDP_HUE} aria-label="Role for everybody else" value={scim.defaultRole || 'employee'} options={roleOptions}
                    onChange={(e) => patch({ defaultRole: e.target.value })} />
                </div>
              </div>
            ) : (
              <p className={cx('text-xs', t.textMuted)}>
                Somebody in none of these is a {ROLE_LABEL[scim.defaultRole || 'employee']}: they raise requests and can be named as a manager.
              </p>
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ---------- the log ---------- */

const FOLD_AT = 4;

function SyncLog({ runs, total, narrowed, db, onClear }) {
  const { t } = useTheme();
  return (
    <Panel icon={ListChecks} accent="gray"
      title="Sync log"
      subtitle={narrowed
        ? `${runs.length} of ${plural(total, 'sync', 'syncs')} match`
        : `${plural(total, 'sync', 'syncs')} — who was created, updated, deactivated and linked`}>
      <div className="p-3 space-y-1.5">
        {runs.map(({ run, entries }) => <RunRow key={run.id} run={run} entries={entries} narrowed={narrowed} db={db} />)}
        {!runs.length && (
          <div className="flex items-center gap-2 py-2">
            <span className={cx('text-sm', t.textMuted)}>No sync in the log matches.</span>
            <Button size="xs" variant="soft" accent={IDP_HUE} onClick={onClear}>Clear filters</Button>
          </div>
        )}
      </div>
    </Panel>
  );
}

function RunRow({ run, entries, narrowed }) {
  const { t } = useTheme();
  const [all, setAll] = useState(false);
  const tally = Object.keys(ENTRY_META)
    .map(k => [k, (run.entries || []).filter(e => e.kind === k).length])
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${n} ${ENTRY_META[k].label.toLowerCase()}`);
  const shown = all || narrowed ? entries : entries.slice(0, FOLD_AT);

  return (
    <div className={cx('rounded-lg border px-3 py-2 space-y-1.5', t.bgCard, t.borderLight)}>
      <p className={cx('text-sm flex items-center gap-2 flex-wrap', t.text)}>
        <span className="font-medium">{fmtDateTime(run.at)}</span>
        <Chip accent="gray">{TRIGGER_LABEL[run.trigger] || run.trigger}</Chip>
        {run.byId && <span className={cx('text-xs', t.textMuted)}>by <PersonLink id={run.byId} className="text-xs" />{' '}<PersonStatusMark id={run.byId} /></span>}
        {run.simulated && <Chip accent="amber" icon={FlaskConical}>Applied in this browser</Chip>}
        <span className={cx('text-xs ml-auto', t.textMuted)}>{tally.length ? tally.join(' · ') : 'No changes'}</span>
      </p>
      {shown.map((e, i) => <EntryLine key={`${e.personId}-${i}`} entry={e} />)}
      {!narrowed && entries.length > FOLD_AT && (
        <Button size="xs" variant="ghost" onClick={() => setAll(v => !v)}>
          {all ? 'Show fewer' : `Show all ${entries.length}`}
        </Button>
      )}
    </div>
  );
}

/* ---------- customers ---------- */

/**
 * Where a customer's own directory would connect. Shown, not built: a second
 * sync would be a second set of rules to settle, and the first is the one this
 * prototype is settling.
 */
function CustomerDirectories({ db, multiCompany }) {
  const { t } = useTheme();
  const selfOrgId = db.settings?.selfOrgId || null;
  const customers = (db.organizations || []).filter(o => o.id !== selfOrgId).sort(byName);
  return (
    <Panel icon={Building2} accent={CUSTOMER_HUE}
      title="Customer directories"
      subtitle="Where a customer’s own identity provider would connect — shown, not built">
      <div className="p-3 space-y-1.5">
        <p className={cx('text-xs px-1 pb-1', t.textSecondary)}>
          External users are people too, and a customer with its own directory could provision its own
          contacts: one connection per organization, the same SAML and SCIM record as above, creating and
          deactivating that organization’s contacts only. Until that exists, contacts are added by hand or
          by import under External.
        </p>
        {customers.map((o) => {
          const contacts = (db.contacts || []).filter(c => c.orgId === o.id).length;
          return (
            <div key={o.id} className={cx('flex items-center gap-3 rounded-lg border px-3 py-2', t.bgCard, t.borderLight)}>
              <span className={cx('text-sm font-medium flex-1 min-w-0 truncate', t.text)}>
                <OrgName org={o} multiCompany={multiCompany} mark />
              </span>
              {o.plan && <Chip accent="slate">{o.plan} plan</Chip>}
              <span className={cx('text-xs w-24 text-right', t.textMuted)}>{plural(contacts, 'contact')}</span>
              <Chip accent="gray" icon={Minus}>Not connected</Chip>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
