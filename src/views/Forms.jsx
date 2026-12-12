import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText, FileQuestion, Plus, Trash2, Edit3, Check, ArrowUp, ArrowDown,
  ChevronDown, Eye, Inbox, Stamp, Lock, Pencil, Circle, ShoppingBag, BookOpen,
  AlertTriangle, GitBranch, Globe, Building2, Users, Layers, Type, AlignLeft,
  List, ListChecks, CheckSquare, Mail, Phone, Calendar, Hash, DollarSign,
  Paperclip, User, Server, Folder, Send, Filter, Share2, Library as LibraryIcon,
  Image as ImageIcon, Palette, Square, Droplet, Sparkles, Upload, RefreshCw, X,
} from 'lucide-react';
import {
  useTheme, cx, DENSITY, ICON, entityHue,
  Button, IconButton, IconTile, Chip, ChipGroup, Avatar,
  EmptyState, Card, Section, GroupLabel, ListRow, Banner, Divider,
  Field, Input, Textarea, Select, Checkbox, Toggle,
  Modal, ConfirmDelete, Menu, MenuLabel, StatusPill,
  ViewSwitcher, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, patchIn, patchInDurably, addTo, uid, nowISO } from '@/store/store.js';
import { prepareImage, ACCEPT_ATTR } from '@/lib/imageUpload.js';
import { deleteRecord, deleteImpact, usedInLine } from '@/lib/deleteRecord.js';
import { navigate, openCard, useCard } from '@/lib/router.js';
import { OPERATORS, operatorLabel, evaluateRow } from '@/lib/conditions.js';
import { Q } from '@/store/seed/ids.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { offerable } from '@/lib/people.js';
import { CommentThread } from '@/components/CommentThread.jsx';
import { EXIT_FORM_PURPOSE } from '@/lib/renewals.js';
import { isAdministrator, signedInPerson } from '@/lib/roles.js';
import {
  portalLook, lookSummary, HOME_BACKGROUNDS, PORTAL_HUES, HUE_LABEL, hueFill,
} from '@/lib/portalLook.js';
import {
  CardStrip, CardBlock, LinkChip, LinkChipList, Facts, TilePicker, ListPicker, joinDots, shortDate,
} from '@/components/AtomCardParts.jsx';

/**
 * Forms — the Library's second panel, and the two cards behind it.
 *
 * TWO RECORDS:
 *   REQUEST FORM (`subforms`)  the intake itself: fields, conditional display,
 *                              where a submission goes and who approves it. It
 *                              is the second ATOM — a catalog item and a service
 *                              item cite it by id and never copy it (Rule 0).
 *   PORTAL (`forms`)           a published entry point — Employee Help Center,
 *                              Technology, Storefront Support — scoped to
 *                              products and an audience.
 *
 * WHAT THIS FILE EXPORTS (audit 2026-11-27, R5 / R7; plan.md W15.4)
 *   FormsPanel       the page Library mounts at #/library/forms — request forms,
 *                    with the portals one view control away.
 *   RequestFormCard  THE request form, as a pop-up card over whatever page named
 *                    it: the builder, a live preview, and — what the builder
 *                    never had — every catalog item, service and portal that
 *                    uses it, each a link.
 *   PortalFormCard   a portal, opened by its row.
 *   default          the old #/forms addresses, redirected.
 *
 * Conditional display reuses lib/conditions.js — the same evaluator that runs
 * business rules, approval policies and automation IF-nodes. A form field's
 * `showIf` is one condition row whose `field` is another field's id, evaluated
 * against the answer map. Nothing bespoke, which is why the preview's
 * conditional behavior is the real behavior.
 */

/* ==================================================================== *
 * Field type registry — icon and accent per type, used by the add menu, the
 * field cards and the preview so a type reads the same in all three.
 * ==================================================================== */

const FIELD_TYPES = [
  { type: 'text',        label: 'Text',        icon: Type,       accent: 'blue',    hint: 'One line' },
  { type: 'textarea',    label: 'Long text',   icon: AlignLeft,  accent: 'blue',    hint: 'Paragraphs' },
  { type: 'select',      label: 'Select',      icon: List,       accent: 'violet',  hint: 'One of many' },
  { type: 'multiselect', label: 'Multi-select',icon: ListChecks, accent: 'violet',  hint: 'Several of many' },
  { type: 'checkbox',    label: 'Checkbox',    icon: CheckSquare,accent: 'teal',    hint: 'Yes or no' },
  { type: 'email',       label: 'Email',       icon: Mail,       accent: 'sky',     hint: 'Address' },
  { type: 'phone',       label: 'Phone',       icon: Phone,      accent: 'sky',     hint: 'Callback number' },
  { type: 'date',        label: 'Date',        icon: Calendar,   accent: 'orange',  hint: 'Calendar' },
  { type: 'number',      label: 'Number',      icon: Hash,       accent: 'amber',   hint: 'Quantity' },
  { type: 'currency',    label: 'Currency',    icon: DollarSign, accent: 'emerald', hint: 'Amount in USD' },
  { type: 'file',        label: 'File',        icon: Paperclip,  accent: 'gray',    hint: 'Attachment' },
  { type: 'user',        label: 'Person',      icon: User,       accent: 'green',   hint: 'Directory picker' },
  { type: 'asset',       label: 'Asset',       icon: Server,     accent: 'cyan',    hint: 'Asset picker' },
];

const TYPE_BY = FIELD_TYPES.reduce((acc, f) => { acc[f.type] = f; return acc; }, {});

function typeMeta(type) {
  return TYPE_BY[type] || TYPE_BY.text;
}

const hasOptions = (type) => type === 'select' || type === 'multiselect';

const AUDIENCES = [
  { value: 'internal', label: 'Internal', icon: Building2, accent: 'blue',   hint: 'Employees' },
  { value: 'external', label: 'External', icon: Globe,     accent: 'green',  hint: 'Customers' },
  { value: 'both',     label: 'Both',     icon: Users,     accent: 'purple', hint: 'Everyone' },
];

const AUDIENCE_BY = AUDIENCES.reduce((acc, a) => { acc[a.value] = a; return acc; }, {});

function audienceMeta(value) {
  return AUDIENCE_BY[value] || AUDIENCE_BY.internal;
}

/* What a submission BECOMES. The designator lives on the request form
 * (src/store/schema.js) and the desk reads it — the builder never showed it. */
const RAISES = [
  { value: 'incident',        label: 'An incident',       icon: Inbox,       accent: 'rose', hint: 'Something is broken' },
  { value: 'service_request', label: 'A service request', icon: ShoppingBag, accent: 'teal', hint: 'Something is wanted' },
];
const raisesMeta = (value) => RAISES.find(r => r.value === value) || null;

const NO_QUEUE = '__none';

/* ==================================================================== *
 * Conditional display
 *
 * The operator vocabulary comes from lib/conditions.js and is narrowed per
 * source-field type, because a builder that offers "is greater than" on a
 * checkbox is how nonsense conditions get saved.
 * ==================================================================== */

const COND_OPS = {
  text:        ['is', 'is_not', 'contains', 'starts_with', 'is_not_empty', 'is_empty'],
  textarea:    ['contains', 'is_not_empty', 'is_empty'],
  email:       ['is', 'contains', 'is_not_empty', 'is_empty'],
  phone:       ['is_not_empty', 'is_empty'],
  select:      ['is', 'is_not'],
  multiselect: ['includes', 'not_includes', 'is_not_empty', 'is_empty'],
  checkbox:    ['is_true', 'is_false'],
  number:      ['gt', 'gte', 'lt', 'lte', 'eq', 'neq'],
  currency:    ['gt', 'gte', 'lt', 'lte', 'eq', 'neq'],
  date:        ['before', 'after', 'is_empty'],
  file:        ['is_not_empty', 'is_empty'],
  user:        ['is_not_empty', 'is_empty'],
  asset:       ['is_not_empty', 'is_empty'],
};

const NULLARY = new Set(
  Object.values(OPERATORS).flat().filter(o => o.nullary).map(o => o.op),
);

function condOpsFor(type) {
  return (COND_OPS[type] || COND_OPS.text).map(op => ({ value: op, label: operatorLabel(op) }));
}

function defaultOpFor(type) {
  return (COND_OPS[type] || COND_OPS.text)[0];
}

/** Plain-language sentence for a field's condition. Never raw JSON. */
function describeCondition(showIf, fields) {
  if (!showIf?.fieldId) return null;
  const src = fields.find(f => f.id === showIf.fieldId);
  const label = src ? src.label : 'a removed field';
  const op = operatorLabel(showIf.op);
  if (NULLARY.has(showIf.op)) return `Shown only when “${label}” ${op}`;
  const val = Array.isArray(showIf.value) ? showIf.value.join(', ') : String(showIf.value ?? '—');
  return `Shown only when “${label}” ${op} ${val}`;
}

/**
 * Which fields an end user actually sees, given their answers so far.
 * A field whose source field is itself hidden stays hidden — conditions only
 * ever point backwards, so one pass in order is enough.
 */
function visibleFields(fields = [], answers = {}) {
  const shown = new Set();
  const out = [];
  for (const f of fields) {
    if (!f.showIf?.fieldId) { shown.add(f.id); out.push(f); continue; }
    if (!shown.has(f.showIf.fieldId)) continue;
    const row = { field: f.showIf.fieldId, op: f.showIf.op, value: f.showIf.value };
    if (evaluateRow(row, answers)) { shown.add(f.id); out.push(f); }
  }
  return out;
}

function isBlank(v) {
  return v == null || v === '' || v === false || (Array.isArray(v) && v.length === 0);
}

/**
 * After a reorder, drop any condition that now points forwards, and report
 * which ones were dropped so the builder can say so out loud.
 */
function dropForwardConditions(fields) {
  const seen = new Set();
  const dropped = [];
  const out = fields.map(f => {
    if (f.showIf?.fieldId && !seen.has(f.showIf.fieldId)) {
      dropped.push(f.label || 'an untitled field');
      seen.add(f.id);
      return { ...f, showIf: undefined };
    }
    seen.add(f.id);
    return f;
  });
  return { fields: out, dropped };
}

/* ==================================================================== *
 * Who uses what — computed, never stored.
 *
 * A request form is cited by catalog items (`node.subformIds`) and by service
 * items (`item.subformId`). A portal scopes to products and REACHES whatever
 * the items under them cite, plus every service its audience may order — and it
 * cites exactly one form itself: its general request (`fallbackSubformId`), the
 * form it offers on any item that has none of its own. That one is attached to
 * no catalog item at all, so a "used by" that read items and services alone
 * called it unused while every portal named it. All of it is read off those
 * references, so the list can never drift from what the portal will show.
 * ==================================================================== */

function walkCatalog(nodes, fn, trail = []) {
  for (const n of nodes || []) {
    fn(n, trail);
    if (n.children) walkCatalog(n.children, fn, [...trail, n.name]);
  }
}

/**
 * The portal's own audience gate (Portal.jsx › audienceMatch), restated: an
 * undeclared audience is hidden, never shown.
 */
function audienceFits(recordAudience, portalAudience) {
  if (!portalAudience || portalAudience === 'both') return true;
  if (!recordAudience) return false;
  return recordAudience === portalAudience || recordAudience === 'both';
}

/** The root products a portal offers. No scope set means every product — that is what the portal does. */
function productsOf(portal, catalog) {
  const roots = (catalog || []).filter(n => n.type === 'product');
  return (portal.productIds || []).length ? roots.filter(n => portal.productIds.includes(n.id)) : roots;
}

/** Ids of the request forms a visitor to this portal can reach, pruned by audience at every level. */
function reachableIds(portal, catalog, serviceItems, subformById) {
  const ids = new Set();
  const visit = (nodes) => {
    for (const n of nodes || []) {
      if (!audienceFits(n.audience, portal.audience)) continue;
      for (const sid of n.subformIds || []) ids.add(sid);
      visit(n.children);
    }
  };
  visit(productsOf(portal, catalog));
  for (const item of serviceItems || []) {
    if (item.status === 'draft' || !item.subformId) continue;
    if (audienceFits(item.audience, portal.audience)) ids.add(item.subformId);
  }
  if (portal.fallbackSubformId) ids.add(portal.fallbackSubformId);
  for (const sid of [...ids]) {
    const sf = subformById.get(sid);
    if (!sf || !audienceFits(sf.audience, portal.audience)) ids.delete(sid);
  }
  return ids;
}

const EMPTY_USAGE = { catalog: [], services: [], portals: [], general: [], product: [] };

/**
 * WHERE THE PRODUCT ITSELF ASKS A FORM (W17.11). "Ending an agreement" is
 * cited by no catalog item: an agreement card opens it when someone presses
 * End it. It is in use all the same, and must read so, or someone tidying the
 * Library would delete it and leave End it with nothing to ask.
 */
const PRODUCT_USES = {
  [EXIT_FORM_PURPOSE]: { label: 'Asked when an agreement is ended', hint: 'End it on an agreement card opens this form; its first question decides whether the support group gets a ticket. Closed or deleted, no agreement can be ended until it is back.' },
};

/**
 * subformId -> { catalog:  [{id,name,path,type}],   items that cite it
 *                services: [{id,name}],             services that cite it
 *                portals:  [portal],                portals a visitor can reach it from
 *                general:  [portal] }               portals that name it as their general request
 */
function buildUsage(catalog, serviceItems, portals, subforms) {
  const index = new Map();
  const bucket = (id) => {
    let e = index.get(id);
    if (!e) { e = { catalog: [], services: [], portals: [], general: [], product: [] }; index.set(id, e); }
    return e;
  };
  walkCatalog(catalog, (node, trail) => {
    for (const sid of node.subformIds || []) {
      bucket(sid).catalog.push({ id: node.id, name: node.name, type: node.type, path: [...trail, node.name].join(' › ') });
    }
  });
  for (const item of serviceItems || []) {
    if (item.subformId) bucket(item.subformId).services.push({ id: item.id, name: item.name });
  }
  const subformById = new Map((subforms || []).map(sf => [sf.id, sf]));
  for (const portal of portals || []) {
    for (const sid of reachableIds(portal, catalog, serviceItems, subformById)) bucket(sid).portals.push(portal);
    if (portal.fallbackSubformId) bucket(portal.fallbackSubformId).general.push(portal);
  }
  for (const sf of subforms || []) {
    if (sf.purpose && PRODUCT_USES[sf.purpose]) bucket(sf.id).product.push(PRODUCT_USES[sf.purpose]);
  }
  return index;
}

/** How many records CITE the form by id: items, services, and portals naming it as their general request. */
const citesOf = (u) => u.catalog.length + u.services.length + u.general.length + (u.product || []).length;

const citedByNames = (u) => [
  ...u.catalog.map(c => c.name), ...u.services.map(s => s.name), ...u.general.map(p => `${p.name} (general request)`),
  ...(u.product || []).map(x => `${x.label.toLowerCase()} (End it would have nothing to ask)`),
];

function usedBy(u) {
  const out = [];
  if (u.catalog.length) out.push('catalog');
  if (u.services.length) out.push('service');
  if (u.general.length) out.push('portal');
  if ((u.product || []).length) out.push('product');
  return out.length ? out : ['unused'];
}

function queueOf(queues, id) {
  return (queues || []).find(q => q.id === id) || null;
}

/* What an old address hands to the panel that follows it. Module state, not an
 * address: which list is showing is a view control and needs none. Read on
 * mount, then cleared. */
const handoff = { view: null };

/* ==================================================================== *
 * The old addresses
 *
 *   #/forms  ·  #/forms/portal     → #/library/forms, showing the portals
 *   #/forms/requests               → #/library/forms, showing request forms
 *   #/forms/requests/<id>          → #/library/forms?card=form:<id>
 *   #/forms/<portal id>            → #/library/forms?card=portalform:<id>
 *
 * Each lands on what it used to show. `replace`, not a push: Back from the
 * Library must not bounce through here.
 * ==================================================================== */

function libraryHref(menu, params) {
  const query = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%3A/gi, ':')}`)
    .join('&');
  return `#/library/${menu}${query ? `?${query}` : ''}`;
}

export default function Forms({ route }) {
  const sub = route?.sub || null;
  const rid = route?.id || null;
  const carried = route?.params;
  const subformIds = useStore(s => (s.subforms || []).map(f => f.id).join('|'));

  useEffect(() => {
    const isSubform = (x) => !!x && subformIds.split('|').includes(x);
    const params = { ...(carried || {}) };
    const named = rid || (sub && sub !== 'portal' && sub !== 'requests' ? sub : null);
    if (named) params.card = `${sub === 'requests' || isSubform(named) ? 'form' : 'portalform'}:${named}`;
    handoff.view = sub === 'requests' || (named && isSubform(named)) ? 'requests' : 'portals';
    window.location.replace(libraryHref('forms', params));
  }, [sub, rid, carried, subformIds]);

  return null;
}

/* ==================================================================== *
 * The panel — #/library/forms
 *
 * Request forms are the atoms, so they are the list. The five portals are one
 * control away in the same row: it sits FIRST because it decides what the
 * search and the filters beside it are narrowing.
 * ==================================================================== */

const VIEWS = [
  { value: 'requests', label: 'Request forms', icon: FileQuestion },
  { value: 'portals',  label: 'Portals',       icon: FileText },
];

export function FormsPanel({ menu }) {
  const { forms, subforms, catalog, serviceItems, queues, policies } = useStore(s => ({
    forms: s.forms || [],
    subforms: s.subforms || [],
    catalog: s.catalog || [],
    serviceItems: s.serviceItems || [],
    queues: s.queues || [],
    policies: s.approvalPolicies || [],
  }));
  const card = useCard();

  /* A link to a portal's card opens over the portals, not over a list that does
   * not contain it. After that the control is the reader's. */
  const [view, setView] = useState(() => handoff.view || (card?.kind === 'portalform' ? 'portals' : 'requests'));
  useEffect(() => { handoff.view = null; }, []);

  /* One header state per list: the filter values and the in-page query. It lives
   * in the page, and a card opens OVER the page — so a filtered list is still
   * filtered when the card closes. */
  const [query, setQuery] = useState('');
  const [reqFilters, setReqFilters] = useState({});
  const [portalFilters, setPortalFilters] = useState({});

  const usage = useMemo(
    () => buildUsage(catalog, serviceItems, forms, subforms),
    [catalog, serviceItems, forms, subforms],
  );
  const subformById = useMemo(() => new Map(subforms.map(sf => [sf.id, sf])), [subforms]);

  const needle = query.trim().toLowerCase();
  const onRequests = view === 'requests';
  const filters = onRequests ? reqFilters : portalFilters;
  const setFilters = onRequests ? setReqFilters : setPortalFilters;
  const clearFilters = () => { setFilters({}); setQuery(''); };

  const shownSubforms = useMemo(() => subforms.filter(sf => {
    if (!passes(reqFilters.audience, sf.audience || 'internal')) return false;
    if (!passes(reqFilters.state, sf.enabled === false ? 'closed' : 'open')) return false;
    if (!passes(reqFilters.queue, sf.routing?.queueId || '__none')) return false;
    if (!passes(reqFilters.approval, sf.approvalPolicyId ? 'policy' : 'none')) return false;
    if (!passes(reqFilters.usedBy, usedBy(usage.get(sf.id) || EMPTY_USAGE))) return false;
    if (!needle) return true;
    return [sf.name, sf.description, ...(sf.fields || []).map(f => f.label)]
      .filter(Boolean).join(' ').toLowerCase().includes(needle);
  }), [subforms, reqFilters, needle, usage]);

  const shownPortals = useMemo(() => forms.filter(f => {
    if (!passes(portalFilters.audience, f.audience || 'internal')) return false;
    if (!passes(portalFilters.state, f.published ? 'published' : 'draft')) return false;
    if (!needle) return true;
    return [f.name, f.description, f.headline, f.subhead, f.slug]
      .filter(Boolean).join(' ').toLowerCase().includes(needle);
  }), [forms, portalFilters, needle]);

  /* Counts are computed over the WHOLE list, not the filtered view, so an
   * option tells you how many records exist rather than how many survive the
   * filters already set — the latter reads as options vanishing as you work. */
  const FILTER_DEFS = useMemo(() => {
    if (!onRequests) {
      const byAudience = optionCounts(forms, f => f.audience || 'internal');
      const byState = optionCounts(forms, f => (f.published ? 'published' : 'draft'));
      return [
        { id: 'audience', label: 'Audience', icon: Users,
          options: AUDIENCES.map(a => ({ value: a.value, label: a.label, count: byAudience.get(a.value) || 0 })) },
        { id: 'state', label: 'State', icon: Eye,
          options: [
            { value: 'published', label: 'Published', count: byState.get('published') || 0 },
            { value: 'draft',     label: 'Draft',     count: byState.get('draft') || 0 },
          ] },
      ];
    }
    const byAudience = optionCounts(subforms, sf => sf.audience || 'internal');
    const byState = optionCounts(subforms, sf => (sf.enabled === false ? 'closed' : 'open'));
    const byQueue = optionCounts(subforms, sf => sf.routing?.queueId || '__none');
    const byApproval = optionCounts(subforms, sf => (sf.approvalPolicyId ? 'policy' : 'none'));
    const byUse = optionCounts(subforms, sf => usedBy(usage.get(sf.id) || EMPTY_USAGE));
    return [
      { id: 'audience', label: 'Audience', icon: Users,
        options: AUDIENCES.map(a => ({ value: a.value, label: a.label, count: byAudience.get(a.value) || 0 })) },
      { id: 'state', label: 'State', icon: Eye,
        options: [
          { value: 'open',   label: 'Accepting submissions', count: byState.get('open') || 0 },
          { value: 'closed', label: 'Closed',                count: byState.get('closed') || 0 },
        ] },
      { id: 'queue', label: 'Queue', icon: Inbox,
        options: [
          ...queues.filter(q => byQueue.get(q.id)).map(q => ({ value: q.id, label: q.name, count: byQueue.get(q.id) })),
          { value: '__none', label: 'No queue (falls to General)', count: byQueue.get('__none') || 0 },
        ] },
      { id: 'approval', label: 'Approval', icon: Stamp,
        options: [
          { value: 'policy', label: 'Needs approval', count: byApproval.get('policy') || 0 },
          { value: 'none',   label: 'No approval',    count: byApproval.get('none') || 0 },
        ] },
      { id: 'usedBy', label: 'Used by', icon: Share2,
        options: [
          { value: 'catalog', label: 'A catalog item', count: byUse.get('catalog') || 0 },
          { value: 'service', label: 'A service',      count: byUse.get('service') || 0 },
          { value: 'portal',  label: 'A portal, as its general request', count: byUse.get('portal') || 0 },
          { value: 'product', label: 'An agreement, when it is ended', count: byUse.get('product') || 0 },
          { value: 'unused',  label: 'Nothing yet',    count: byUse.get('unused') || 0 },
        ] },
    ];
  }, [onRequests, forms, subforms, queues, usage]);

  /* Both records are made the same way now, and the way a knowledge atom is: a
   * small dialog names it, the record is written on Create, and its card opens.
   * One used to write "Untitled" on the click; the other edited a draft in a
   * dialog and wrote on Save. */
  const [creating, setCreating] = useState(null);       // 'form' | 'portal' | null
  const createSubform = () => setCreating('form');
  const createPortal = () => setCreating('portal');

  const inUse = subforms.filter(sf => citesOf(usage.get(sf.id) || EMPTY_USAGE) > 0).length;
  const live = forms.filter(f => f.published).length;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={LibraryIcon}
        /* One header for all five Library panels, so the band holds still as
         * the menu moves: the Library tile (the brand gradient) and the
         * knowledge hue, from the entity map rather than a literal. */
        module="library"
        accent={entityHue('article')}
        title="Library"
        /* The subtitle always tells the truth about what is on screen: the
         * resting label when nothing narrows the list, "9 of 38 shown" when a
         * filter or the search does. */
        subtitle={onRequests
          ? subsetLabel(shownSubforms.length, subforms.length, `${subforms.length} request forms · ${inUse} in use`)
          : subsetLabel(shownPortals.length, forms.length, `${forms.length} portals · ${live} published`)}
        /* The Library menu — the one menu this module has. */
        nav={menu}
        /* BAND 1'S SIDE TRACKS ARE 150px AT A 1024px WINDOW, and a button's label
         * wraps rather than overflows: "New request form" needed ~172px, broke
         * onto two lines there and made the header a third control row
         * (width-check). The view control already says which kind of form this
         * is, so the label does not have to — and it may never wrap. */
        primary={onRequests
          ? <Button variant="grad" module="forms" icon={Plus} className="whitespace-nowrap" title="New request form" onClick={createSubform}>New form</Button>
          : <Button variant="grad" module="forms" icon={Plus} className="whitespace-nowrap" title="New portal" onClick={createPortal}>New portal</Button>}
        filterBar={
          <FilterBar
            accent="purple"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <>
                <ViewSwitcher inline className="flex-shrink-0" value={view} onChange={setView} items={VIEWS} />
                <ScopedSearch
                  value={query}
                  onChange={setQuery}
                  /* Names its own scope, so it can never be mistaken for the
                   * global field in the bar above. */
                  scope={onRequests ? `${subforms.length} request forms` : `${forms.length} portals`}
                  accent="purple"
                />
              </>
            }
          />
        }
      />

      <PageBody width="max-w-6xl">
        {onRequests ? (
          <RequestForms
            subforms={shownSubforms}
            total={subforms.length}
            queues={queues}
            policies={policies}
            usage={usage}
            onCreate={createSubform}
            onClear={clearFilters}
          />
        ) : (
          <Portals
            portals={shownPortals}
            total={forms.length}
            catalog={catalog}
            serviceItems={serviceItems}
            subformById={subformById}
            onCreate={createPortal}
            onClear={clearFilters}
          />
        )}
      </PageBody>

      <NewRecordModal kind={creating} onClose={() => setCreating(null)} />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * New request form / new portal — name it, then build it in its card.
 * ------------------------------------------------------------------ */

const NEW_KINDS = {
  form: {
    title: 'New request form', icon: FileQuestion, create: 'Create request form',
    namePlaceholder: 'e.g. Report a problem',
    descPlaceholder: 'One line telling a person whether this is the right intake.',
    note: 'Opens accepting submissions; nothing reaches it until an item cites it',
  },
  portal: {
    title: 'New portal', icon: FileText, create: 'Create portal',
    namePlaceholder: 'e.g. Employee Help Center',
    descPlaceholder: 'What this entry point is for, and who it serves.',
    note: 'Starts as a draft — not visible in the portal',
  },
};

/** Also opened by Configuration › Portals' New portal button (W17.10.10) — one creation flow. */
export function NewRecordModal({ kind, onClose }) {
  if (!kind) return null;
  return <NewRecordBody key={kind} kind={kind} onClose={onClose} />;
}

function NewRecordBody({ kind, onClose }) {
  const { t } = useTheme();
  const currentUser = useStore(s => s.currentUser);
  const meta = NEW_KINDS[kind];
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const create = () => {
    if (!name.trim()) return;
    const stamp = nowISO();
    if (kind === 'form') {
      const sf = {
        id: uid('sf'),
        raises: 'incident',
        name: name.trim(),
        description: description.trim(),
        audience: 'internal',
        routing: {},
        fields: [],
        submitLabel: 'Submit request',
        confirmation: '',
        ownerId: currentUser?.id || null,
        updatedAt: stamp,
        submissions30d: 0,
        enabled: true,
      };
      addTo('subforms', sf);
      onClose();
      openCard('form', sf.id);
      return;
    }
    const portal = {
      id: uid('form'), name: name.trim(), description: description.trim(), headline: '', subhead: '',
      audience: 'internal', productIds: [], published: false, slug: '',
      requireSignIn: true, showKnowledge: true, submissions30d: 0,
      ownerId: currentUser?.id || null, updatedAt: stamp,
    };
    addTo('forms', portal);
    onClose();
    openCard('portalform', portal.id);
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent="purple"
      size="modalMd"
      icon={meta.icon}
      title={meta.title}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>{meta.note}</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module="forms" icon={Check} disabled={!name.trim()} onClick={create}>
              {meta.create}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required>
          <Input autoFocus value={name} placeholder={meta.namePlaceholder}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); create(); } }} />
        </Field>
        <Field label="Description" hint="Optional. Everything else is set in its card.">
          <Textarea rows={2} value={description} placeholder={meta.descPlaceholder}
            onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * Request forms — grouped by where they land, because the destination is the
 * thing an admin is usually checking. The group names the queue, and opens it.
 * ==================================================================== */

function RequestForms({ subforms, total, queues, policies, usage, onCreate, onClear }) {
  if (!total) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="No request forms yet"
        action={<Button variant="grad" module="forms" icon={Plus} onClick={onCreate}>New request form</Button>}
      />
    );
  }
  if (!subforms.length) {
    return (
      <EmptyState
        icon={Filter}
        title="Nothing matches those filters"
        action={<Button variant="soft" accent="purple" onClick={onClear}>Clear filters</Button>}
      />
    );
  }

  const groups = [];
  const byQueue = new Map();
  for (const sf of subforms) {
    const key = sf.routing?.queueId || '__none';
    if (!byQueue.has(key)) byQueue.set(key, []);
    byQueue.get(key).push(sf);
  }
  const generalName = queueOf(queues, Q.GENERAL)?.name || 'General';
  for (const [key, list] of byQueue) {
    groups.push({
      key,
      queueId: key === '__none' ? Q.GENERAL : key,
      label: key === '__none' ? `No destination — falls to ${generalName}` : (queueOf(queues, key)?.name || 'Unknown queue'),
      list,
    });
  }
  groups.sort((x, y) => (x.key === '__none' ? -1 : y.key === '__none' ? 1 : x.label.localeCompare(y.label)));

  return (
    <div className="space-y-5">
      {groups.map(group => (
        <Section
          key={group.key}
          title={<QueueHeading group={group} />}
          hint={`${group.list.length} request form${group.list.length === 1 ? '' : 's'}`}
        >
          <div className={DENSITY.rowGap}>
            {group.list.map(sf => (
              <SubformRow key={sf.id} subform={sf} policies={policies} usage={usage.get(sf.id) || EMPTY_USAGE} />
            ))}
          </div>
        </Section>
      ))}
    </div>
  );
}

function QueueHeading({ group }) {
  const { a } = useTheme();
  return (
    <button type="button" onClick={() => openCard('queue', group.queueId)}
      title="Open this queue"
      className="inline-flex items-center gap-2 cursor-pointer hover:underline underline-offset-4 text-left">
      {group.key === '__none'
        ? <AlertTriangle size={ICON.md} className={a('amber').fg} />
        : <Inbox size={ICON.md} className={a('rose').fg} />}
      {group.label}
    </button>
  );
}

function SubformRow({ subform, policies, usage }) {
  const { t, a } = useTheme();
  const aud = audienceMeta(subform.audience);
  const policy = policies.find(p => p.id === subform.approvalPolicyId) || null;
  const conditional = (subform.fields || []).filter(f => f.showIf?.fieldId);
  const required = (subform.fields || []).filter(f => f.required).length;
  const cites = citesOf(usage);

  return (
    <ListRow
      accent="purple"
      icon={FileQuestion}
      title={subform.name}
      subtitle={subform.description}
      onClick={() => openCard('form', subform.id)}
      meta={
        <>
          <span className={cx('text-[11px] tabular-nums', t.textMuted)}>
            {(subform.fields || []).length} fields · {required} required
          </span>
          {subform.enabled === false && <StatusPill status="closed" />}
          {/* Chips carry VALUES: the conditional fields are named, not counted. */}
          <ChipGroup
            accent="violet"
            icon={GitBranch}
            max={1}
            items={conditional}
            render={(f) => f.label || 'Untitled field'}
          />
          {policy && (
            <LinkChip accent="amber" icon={Stamp} title={policy.description || policy.name}
              onClick={() => openCard('policy', policy.id)}>{policy.name}</LinkChip>
          )}
          <Chip accent={aud.accent} icon={aud.icon}>{aud.label}</Chip>
        </>
      }
    >
      <p className={cx('text-[11px] mt-1', cites ? t.textMuted : a('amber').fg)}>
        {cites
          ? `Used by ${joinDots([
            usage.catalog.length && `${usage.catalog.length} catalog item${usage.catalog.length === 1 ? '' : 's'}`,
            usage.services.length && `${usage.services.length} service${usage.services.length === 1 ? '' : 's'}`,
            usage.general.length && `${usage.general.length} portal${usage.general.length === 1 ? '' : 's'} as the general request`,
            (usage.product || []).length && 'agreements, when one is ended',
          ])}`
          : 'Not used by any catalog item, service or portal yet'}
      </p>
    </ListRow>
  );
}

/* ==================================================================== *
 * Portals — a row each, and the row opens the card. Only a pencil used to.
 * ==================================================================== */

function Portals({ portals, total, catalog, serviceItems, subformById, onCreate, onClear }) {
  if (!total) {
    return (
      <EmptyState
        icon={FileText}
        title="No portals yet"
        action={<Button variant="grad" module="forms" icon={Plus} onClick={onCreate}>New portal</Button>}
      />
    );
  }
  if (!portals.length) {
    return (
      <EmptyState
        icon={Filter}
        title="Nothing matches those filters"
        action={<Button variant="soft" accent="purple" onClick={onClear}>Clear filters</Button>}
      />
    );
  }
  return (
    <div className={cx(DENSITY.rowGap, '@container')}>
      {portals.map(portal => (
        <PortalRow key={portal.id} portal={portal} catalog={catalog} serviceItems={serviceItems} subformById={subformById} />
      ))}
    </div>
  );
}

function ProductChip({ product }) {
  return (
    <LinkChip accent={entityHue('product')} icon={Folder} title={product.description || product.name}
      onClick={() => openCard('catalogitem', product.id)}>
      {product.name}
    </LinkChip>
  );
}

function RequestFormChip({ subform }) {
  return (
    <LinkChip accent={entityHue('subform')} icon={FileQuestion} title={subform.description || subform.name}
      onClick={() => openCard('form', subform.id)}>
      {subform.name}{subform.enabled === false ? ' (closed)' : ''}
    </LinkChip>
  );
}

function PortalChip({ portal }) {
  return (
    <LinkChip accent={entityHue('form')} icon={FileText} title={portal.description || portal.name}
      onClick={() => openCard('portalform', portal.id)}>
      {portal.name}{portal.published ? '' : ' (draft)'}
    </LinkChip>
  );
}

function reachableForms(portal, catalog, serviceItems, subformById) {
  return [...reachableIds(portal, catalog, serviceItems, subformById)]
    .map(id => subformById.get(id)).filter(Boolean)
    .sort((x, y) => x.name.localeCompare(y.name));
}

function PortalRow({ portal, catalog, serviceItems, subformById }) {
  const { t } = useTheme();
  const aud = audienceMeta(portal.audience);
  const products = productsOf(portal, catalog);
  const reachable = useMemo(
    () => reachableForms(portal, catalog, serviceItems, subformById),
    [portal, catalog, serviceItems, subformById],
  );

  return (
    <ListRow
      accent="purple"
      icon={FileText}
      title={portal.name}
      subtitle={portal.description}
      onClick={() => openCard('portalform', portal.id)}
      meta={
        <>
          <span className={cx('text-[11px] tabular-nums hidden @2xl:inline', t.textMuted)}>
            {(portal.submissions30d ?? 0).toLocaleString()} submissions in 30 days
          </span>
          {portal.slug && <code className={cx('text-[11px] font-mono', t.textMuted)}>/{portal.slug}</code>}
          <Chip accent={aud.accent} icon={aud.icon}>{aud.label}</Chip>
          <StatusPill status={portal.published ? 'published' : 'draft'} />
        </>
      }
    >
      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
        {products.slice(0, 5).map(p => <ProductChip key={p.id} product={p} />)}
        {products.length > 5 && <span className={cx('text-[11px]', t.textMuted)}>+{products.length - 5} more</span>}
        <Divider vertical className="h-4" />
        {reachable.slice(0, 3).map(sf => <RequestFormChip key={sf.id} subform={sf} />)}
        {reachable.length > 3 && <span className={cx('text-[11px]', t.textMuted)}>+{reachable.length - 3} more request forms</span>}
        {reachable.length === 0 && <span className={cx('text-[11px]', t.textMuted)}>No request form is reachable yet</span>}
      </div>
    </ListRow>
  );
}

/* ==================================================================== *
 * THE REQUEST FORM CARD
 *
 * The builder, as a card in the ticket card's anatomy: tinted header · where it
 * stands (is it open, who is it for, what a submission becomes, WHERE IT GOES
 * and WHO APPROVES — the last two are links) · stacked blocks that read first
 * and edit in place · one decision in the footer.
 *
 *   1  the fields, beside the form as a requester meets it. A field row reads
 *      as a row and opens where it stands; the preview is the same record and
 *      runs the same condition pass the portal runs.
 *   2  USED BY — every catalog item, service and portal that reaches this form.
 *      The builder never had it; nothing that cited a form could open it and
 *      the form could not say who cited it.
 *   3  properties
 *
 * The page it replaced was three panes that took the whole screen.
 * ==================================================================== */

export function RequestFormCard({ id, onClose }) {
  const { t } = useTheme();
  const { subform, subforms, forms, catalog, serviceItems, queues, policies, directory, assets } = useStore(s => ({
    subform: (s.subforms || []).find(f => f.id === id) || null,
    subforms: s.subforms || [],
    forms: s.forms || [],
    catalog: s.catalog || [],
    serviceItems: s.serviceItems || [],
    queues: s.queues || [],
    policies: s.approvalPolicies || [],
    directory: s.directory || [],
    assets: s.assets || [],
  }));
  const usageIndex = useMemo(
    () => buildUsage(catalog, serviceItems, forms, subforms),
    [catalog, serviceItems, forms, subforms],
  );
  const [expanded, setExpanded] = useState(null);
  const [confirming, setConfirming] = useState(null);   // 'form' | a field
  const [notice, setNotice] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  if (!subform) return <CardMissing kind="form" id={id} />;

  const fields = subform.fields || [];
  const usage = usageIndex.get(subform.id) || EMPTY_USAGE;
  const cites = citesOf(usage);
  const policy = policies.find(p => p.id === subform.approvalPolicyId) || null;
  const queue = queueOf(queues, subform.routing?.queueId);
  const general = queueOf(queues, Q.GENERAL);
  const aud = audienceMeta(subform.audience);
  const raises = raisesMeta(subform.raises);
  const open = subform.enabled !== false;
  const conditional = fields.filter(f => f.showIf?.fieldId).length;

  const patch = (p) => patchIn('subforms', subform.id, { ...p, updatedAt: nowISO() });
  /* Field writes read the fields out of the store at the moment they land. */
  const writeFields = (fn) => patchIn('subforms', subform.id, (cur) => ({ fields: fn(cur.fields || []), updatedAt: nowISO() }));

  const addField = (type) => {
    const meta = typeMeta(type);
    const f = {
      id: uid('fld'),
      type,
      label: `Untitled ${meta.label.toLowerCase()} field`,
      required: false,
      ...(hasOptions(type) ? { options: ['First option', 'Second option'] } : {}),
    };
    writeFields(list => [...list, f]);
    setExpanded(f.id);
  };

  const patchField = (fid, p) => writeFields(list => list.map(f => (f.id === fid ? { ...f, ...p } : f)));

  const moveField = (index, delta) => {
    const next = [...fields];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    // A condition may only point backwards. Moving a field past its source
    // would create a forward reference, so the condition is dropped — and the
    // drop is announced, never silent.
    const { fields: cleaned, dropped } = dropForwardConditions(next);
    writeFields(() => cleaned);
    setNotice(dropped.length
      ? `Reordering removed the condition on ${dropped.map(l => `“${l}”`).join(' and ')}.`
      : null);
  };

  const deleteField = (field) => {
    const dependents = fields.filter(f => f.showIf?.fieldId === field.id);
    if (dependents.length && confirming !== field) { setConfirming(field); return; }
    writeFields(list => list
      .filter(f => f.id !== field.id)
      .map(f => (f.showIf?.fieldId === field.id ? { ...f, showIf: undefined } : f)));
    setConfirming(null);
    if (expanded === field.id) setExpanded(null);
  };

  const visible = visibleFields(fields, answers);
  const missing = visible.filter(f => f.required && isBlank(answers[f.id]));

  /* W9.9: the portal is told WHICH form, on a portal that actually reaches it. */
  const previewPortal = usage.portals.find(p => p.published) || usage.portals[0] || null;
  const previewInPortal = () => navigate('portal', previewPortal ? (previewPortal.slug || previewPortal.id) : null, null, { subform: subform.id });

  return (
    <>
      <Modal
        record
        open
        onClose={onClose}
        accent={entityHue('subform')}
        size="modalXl"
        icon={FileQuestion}
        title={subform.name}
        /* The condensed top: what merely identifies the form, in one line that
           stays on screen however far the card is scrolled. */
        subtitle={joinDots([
          'Request form',
          `${fields.length} field${fields.length === 1 ? '' : 's'}`,
          conditional > 0 && `${conditional} conditional`,
          `${(subform.submissions30d ?? 0).toLocaleString()} submissions in 30 days`,
          `updated ${shortDate(subform.updatedAt)}`,
        ])}
        bodyClassName="p-0"
        footer={
          <>
            <div className="flex items-center gap-2 min-w-0">
              <IconButton icon={Trash2} label="Delete request form" accent="red" onClick={() => setConfirming('form')} />
              <span className={cx('text-xs truncate', t.textMuted)}>Edits save as you make them</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              {/* ONE DECISION IN THE FOOTER: whether the intake is open. */}
              {open
                ? <Button variant="outline" icon={Lock} onClick={() => patch({ enabled: false })}>Stop accepting submissions</Button>
                : <Button variant="grad" module="forms" icon={Check} onClick={() => patch({ enabled: true })}>Accept submissions</Button>}
            </div>
          </>
        }
      >
        {/* ---------- WHERE IT STANDS ---------- */}
        <CardStrip>
          {/* D25: the value is the control. Audience and what a submission
              raises are each one dropdown showing the current value. The queue
              and the approval policy are records, so each stays a link that
              opens it, with its Change pill right beside it. */}
          <div className="flex items-center gap-2 flex-wrap">
            {open
              ? <Chip accent="emerald" icon={Check}>Accepting submissions</Chip>
              : <Chip accent="slate" icon={Lock}>Closed — hidden in the portal</Chip>}
            <TilePicker
              label="Audience" valueName="Audience" icon={Users}
              value={subform.audience || 'internal'} onChange={(v) => patch({ audience: v })}
              columns={3} width="w-80" options={AUDIENCES.map(a => ({ ...a, pillHue: a.accent }))}
            />
            {/* A form that provisions something is a service request by
                definition (smoke: an incident carries no fulfillment target),
                so the choice is only offered where it is a choice. */}
            {subform.fulfils ? (
              raises && (
                <Chip accent={raises.accent} icon={raises.icon}>
                  Raises {raises.label.toLowerCase()} · provisions {subform.fulfils.kind}
                </Chip>
              )
            ) : (
              <TilePicker
                label="A submission becomes" valueName="Raises" emptyLabel="Choose what it raises" icon={Inbox}
                value={subform.raises || null} onChange={(v) => patch({ raises: v })}
                columns={2} width="w-80" options={RAISES.map(r => ({ ...r, pillHue: r.accent }))}
              />
            )}
            {/* WHERE IT GOES, AND WHO APPROVES. Both are records, so both open. */}
            {queue ? (
              <LinkChip accent={queue.hue || 'gray'} icon={Inbox}
                title={subform.routing?.byItem
                  ? `Lands in the queue that fault reports beside the item already go to; ${queue.name} only when they name none. Opens ${queue.name}.`
                  : 'Open this queue'}
                onClick={() => openCard('queue', queue.id)}>
                {subform.routing?.byItem ? `Goes where its item's reports go, else ${queue.name}` : `Goes to ${queue.name}`}
              </LinkChip>
            ) : (
              <LinkChip accent="amber" icon={AlertTriangle} title="No queue is set. Open the queue it falls to."
                onClick={() => openCard('queue', Q.GENERAL)}>No queue — falls to {general?.name || 'General'}</LinkChip>
            )}
            {/* The ticket card's queue picker, tile for tile; the link above opens the queue. */}
            <TilePicker
              label="Destination queue" pillLabel="Change queue" icon={Inbox}
              value={subform.routing?.queueId || NO_QUEUE}
              onChange={(v) => {
                /* Only the queue changes: `routing.byItem` (the general request) is not this picker's to drop. */
                const { queueId: _was, ...rest } = subform.routing || {};
                patch({ routing: v === NO_QUEUE ? rest : { ...rest, queueId: v } });
              }}
              columns={2} width="w-80"
              options={[
                ...queues.map(q => ({ value: q.id, label: q.name, accent: q.hue || 'gray', icon: Inbox })),
                { value: NO_QUEUE, label: 'No queue', accent: 'amber', icon: AlertTriangle, hint: `Falls to ${general?.name || 'General'}` },
              ]}
            />
            {policy ? (
              <LinkChip accent="amber" icon={Stamp} title={policy.description || 'Open this approval policy'}
                onClick={() => openCard('policy', policy.id)}>Approval: {policy.name}</LinkChip>
            ) : (
              <span className={cx('text-xs', t.textMuted)}>No approval</span>
            )}
            <ListPicker
              label="Approval policy" pillLabel={policy ? 'Change approval' : 'Require approval'} icon={Stamp} accent="amber" width="w-80"
              value={subform.approvalPolicyId || null}
              onChange={(v) => patch({ approvalPolicyId: v || undefined })}
              none={{ label: 'No approval', hint: 'A submission goes straight to the queue' }}
              options={policies.map(p => ({ value: p.id, label: p.name, hint: p.description }))}
            />
          </div>
        </CardStrip>

        {/* ---------- 1 · THE FORM: its fields, beside itself ---------- */}
        <div className={cx('px-5 py-4 border-b @container', t.border)}>
          <div className="grid grid-cols-1 @2xl:grid-cols-[minmax(0,1fr)_19rem] gap-5 items-start">
            <div className="space-y-3 min-w-0">
              <div className="flex items-center gap-2 min-h-[28px]">
                <GroupLabel className="flex-shrink-0">Fields</GroupLabel>
                <span className={cx('text-xs truncate', t.textMuted)}>in the order they are asked</span>
                <Divider className="flex-1 min-w-4" />
                <AddField onAdd={addField} />
              </div>

              {notice && (
                <Banner accent="amber" icon={AlertTriangle}>
                  {notice}
                  <span className="block mt-1.5">
                    <Button variant="soft" accent="amber" size="xs" onClick={() => setNotice(null)}>Dismiss</Button>
                  </span>
                </Banner>
              )}

              {fields.length === 0 ? (
                <EmptyState icon={Layers} title="No fields yet" hint="Add a field to start the form." className="py-8" />
              ) : (
                <div className={DENSITY.rowGap}>
                  {fields.map((field, i) => (
                    <FieldCard
                      key={field.id}
                      field={field}
                      index={i}
                      count={fields.length}
                      earlier={fields.slice(0, i)}
                      fields={fields}
                      expanded={expanded === field.id}
                      onToggle={() => setExpanded(e => (e === field.id ? null : field.id))}
                      onPatch={(p) => patchField(field.id, p)}
                      onMove={(d) => moveField(i, d)}
                      onDelete={() => deleteField(field)}
                    />
                  ))}
                </div>
              )}
            </div>

            <PreviewPane
              subform={subform}
              fields={fields}
              visible={visible}
              answers={answers}
              setAnswers={(next) => { setAnswers(next); setSubmitted(false); }}
              missing={missing}
              submitted={submitted}
              onSubmit={() => setSubmitted(true)}
              onReset={() => { setAnswers({}); setSubmitted(false); }}
              onPortal={previewInPortal}
              queueName={queue?.name || general?.name || 'General'}
              policy={policy}
              directory={directory}
              assets={assets}
            />
          </div>
        </div>

        {/* ---------- 2 · USED BY ---------- */}
        <UsedByBlock usage={usage} cites={cites} />

        {/* ---------- 3 · PROPERTIES ---------- */}
        <FormProperties subform={subform} onPatch={patch} />

        {/* ---------- 4 · COMMENTS — signed, never edited (W17.9) ---------- */}
        <CardBlock label="Comments">
          <CommentThread kind="form" id={subform.id} accent={entityHue('subform')} />
        </CardBlock>
      </Modal>

      <ConfirmDelete
        open={confirming === 'form'}
        name={subform.name}
        kind="request form"
        cascadeNote={cites
          ? `${cites} place${cites === 1 ? '' : 's'} cite this form and lose it: ${citedByNames(usage).join(', ')}. Submitted tickets keep their answers.`
          : 'Nothing cites this form. Submitted tickets keep their answers.'}
        onCancel={() => setConfirming(null)}
        onConfirm={() => { setConfirming(null); deleteRecord('form', subform.id); onClose(); }}
      />

      <ConfirmDelete
        open={!!confirming && confirming !== 'form'}
        name={confirming && confirming !== 'form' ? confirming.label : ''}
        kind="field"
        cascadeNote="Other fields are shown or hidden based on this answer. Deleting it makes them unconditional."
        onCancel={() => setConfirming(null)}
        onConfirm={() => deleteField(confirming)}
      />
    </>
  );
}

/* ------------------------------------------------------------------ *
 * Add a field — the thirteen types, in the block they add to. The page had
 * them as a rail down the left: a third pane, there all the time, for a thing
 * done a handful of times per form.
 * ------------------------------------------------------------------ */

function AddField({ onAdd }) {
  const [open, setOpen] = useState(false);
  const closedAt = useRef(0);
  return (
    <div className="relative">
      <Button size="sm" variant="soft" accent="purple" icon={Plus} aria-expanded={open}
        onClick={() => { if (!open && Date.now() - closedAt.current > 400) setOpen(true); }}>
        Add a field
      </Button>
      <Menu open={open} onClose={() => { closedAt.current = Date.now(); setOpen(false); }} align="right" width="w-[26rem]">
        <MenuLabel>Add a field</MenuLabel>
        <div className="grid grid-cols-2 gap-0.5 p-1">
          {FIELD_TYPES.map(ft => (
            <FieldTypeButton key={ft.type} meta={ft} onClick={() => { onAdd(ft.type); setOpen(false); }} />
          ))}
        </div>
      </Menu>
    </div>
  );
}

function FieldTypeButton({ meta, onClick }) {
  const { t } = useTheme();
  return (
    <button
      onClick={onClick}
      title={`Add a ${meta.label.toLowerCase()} field`}
      className={cx('w-full flex items-center gap-2 px-1.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer', t.bgHover)}
    >
      <IconTile icon={meta.icon} accent={meta.accent} size="sm" />
      <span className="min-w-0 flex-1">
        <span className={cx('text-xs font-medium block truncate', t.text)}>{meta.label}</span>
        <span className={cx('text-[10px] block truncate', t.textMuted)}>{meta.hint}</span>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ *
 * Field card — reads as a row, opens where it stands.
 * ------------------------------------------------------------------ */

function FieldCard({ field, index, count, earlier, fields, expanded, onToggle, onPatch, onMove, onDelete }) {
  const { t, a } = useTheme();
  const meta = typeMeta(field.type);
  const c = a(meta.accent);
  const condition = describeCondition(field.showIf, fields);

  return (
    <Card className={cx('overflow-hidden', expanded && c.borderStrong)}>
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
        <span className={cx('text-[10px] font-semibold tabular-nums w-4 text-right flex-shrink-0', t.textMuted)}>{index + 1}</span>
        <IconTile icon={meta.icon} accent={meta.accent} size="sm" />
        <button onClick={onToggle} aria-expanded={expanded} className="flex-1 min-w-0 text-left cursor-pointer">
          <span className="flex items-center gap-2 min-w-0">
            <span className={cx('text-sm font-medium truncate', t.text)}>{field.label || 'Untitled field'}</span>
            {field.required && <span className={cx('text-xs', a('red').fg)} title="Required">*</span>}
          </span>
          <span className={cx('text-[11px] block truncate', t.textMuted)}>
            {meta.label}
            {hasOptions(field.type) && ` · ${(field.options || []).length} options`}
            {field.help ? ` · ${field.help}` : ''}
          </span>
        </button>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <IconButton icon={ArrowUp} label="Move up" size={ICON.sm} onClick={() => onMove(-1)}
            disabled={index === 0} className={index === 0 ? 'opacity-25 pointer-events-none' : undefined} />
          <IconButton icon={ArrowDown} label="Move down" size={ICON.sm} onClick={() => onMove(1)}
            disabled={index === count - 1} className={index === count - 1 ? 'opacity-25 pointer-events-none' : undefined} />
          <IconButton icon={expanded ? ChevronDown : Edit3} label={expanded ? 'Collapse' : 'Configure'} onClick={onToggle} />
          <IconButton icon={Trash2} label="Delete field" accent="red" onClick={onDelete} />
        </div>
      </div>

      {condition && (
        <div className={cx('flex items-center gap-2 px-3 py-1.5 border-t', t.borderLight, a('violet').soft)}>
          <GitBranch size={ICON.sm} className={cx('flex-shrink-0', a('violet').fg)} />
          <span className={cx('text-[11px]', a('violet').fgOnSoft)}>{condition}</span>
        </div>
      )}

      {expanded && (
        <div className={cx('border-t', t.borderLight, DENSITY.cardPad, 'space-y-3')}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Label" required>
              <Input
                accent={meta.accent}
                value={field.label}
                onChange={(e) => onPatch({ label: e.target.value })}
                placeholder="The question as a person reads it"
              />
            </Field>
            <Field label="Field type">
              <Select
                accent={meta.accent}
                value={field.type}
                options={FIELD_TYPES.map(ft => ({ value: ft.type, label: ft.label }))}
                onChange={(e) => {
                  const next = e.target.value;
                  onPatch({
                    type: next,
                    options: hasOptions(next) ? (field.options || ['First option', 'Second option']) : undefined,
                  });
                }}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Placeholder">
              <Input
                accent={meta.accent}
                value={field.placeholder || ''}
                onChange={(e) => onPatch({ placeholder: e.target.value })}
                placeholder="e.g. NW-2026-118402"
              />
            </Field>
            <Field label="Help text" hint="Sits under the control.">
              <Input
                accent={meta.accent}
                value={field.help || ''}
                onChange={(e) => onPatch({ help: e.target.value })}
                placeholder="Why we are asking"
              />
            </Field>
          </div>

          <Checkbox
            accent={meta.accent}
            label="Required"
            hint="Blocks submission while the field is visible and empty."
            checked={!!field.required}
            onChange={(v) => onPatch({ required: v })}
          />

          {hasOptions(field.type) && (
            <OptionsEditor
              accent={meta.accent}
              options={field.options || []}
              onChange={(options) => onPatch({ options })}
            />
          )}

          <ConditionEditor field={field} earlier={earlier} fields={fields} onPatch={onPatch} />
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ *
 * Options editor
 * ------------------------------------------------------------------ */

function OptionsEditor({ options, onChange, accent }) {
  const { t } = useTheme();
  const [draft, setDraft] = useState('');

  const add = () => {
    const v = draft.trim();
    if (!v || options.includes(v)) return;
    onChange([...options, v]);
    setDraft('');
  };

  return (
    <div>
      <GroupLabel className="block mb-1.5">Options</GroupLabel>
      <div className="space-y-1.5">
        {/* Keyed by position, not by text: keying on the value would remount the
            input on every keystroke and steal focus — the v1 remount bug. */}
        {options.map((o, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Input
              accent={accent}
              value={o}
              onChange={(e) => onChange(options.map((x, xi) => (xi === i ? e.target.value : x)))}
            />
            <IconButton
              icon={ArrowUp} label="Move option up" size={ICON.sm}
              disabled={i === 0} className={i === 0 ? 'opacity-25 pointer-events-none' : undefined}
              onClick={() => {
                const next = [...options];
                [next[i - 1], next[i]] = [next[i], next[i - 1]];
                onChange(next);
              }}
            />
            <IconButton icon={Trash2} label="Remove option" accent="red" size={ICON.sm}
              onClick={() => onChange(options.filter((_, xi) => xi !== i))} />
          </div>
        ))}
        {options.length === 0 && (
          <p className={cx('text-xs', t.textMuted)}>No options yet.</p>
        )}
        <div className="flex items-center gap-1.5">
          <Input
            accent={accent}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            placeholder="Add an option and press Enter"
          />
          <Button variant="soft" accent={accent} size="sm" icon={Plus} onClick={add}>Add option</Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Conditional display editor
 * ------------------------------------------------------------------ */

function ConditionEditor({ field, earlier, fields, onPatch }) {
  const { t, a } = useTheme();
  const c = a('violet');
  const showIf = field.showIf || null;
  const source = showIf ? earlier.find(f => f.id === showIf.fieldId) : null;
  const sourceType = source ? source.type : 'text';
  const nullary = showIf ? NULLARY.has(showIf.op) : false;

  if (!earlier.length) {
    return (
      <div className={cx('rounded-lg border p-3', t.borderLight)}>
        <div className="flex items-center gap-2">
          <GitBranch size={ICON.base} className={t.textMuted} />
          <p className={cx('text-xs', t.textMuted)}>
            Move this field down, or add a question above it, to make it conditional.
          </p>
        </div>
      </div>
    );
  }

  const enable = () => {
    const src = earlier[0];
    onPatch({
      showIf: {
        fieldId: src.id,
        op: defaultOpFor(src.type),
        value: hasOptions(src.type) ? (src.options?.[0] ?? '') : src.type === 'checkbox' ? true : '',
      },
    });
  };

  return (
    <div className={cx('rounded-lg border p-3 space-y-2.5', showIf ? c.borderStrong : t.borderLight)}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <GitBranch size={ICON.base} className={showIf ? c.fg : t.textMuted} />
          <span className={cx('text-xs font-medium', t.text)}>Conditional display</span>
        </div>
        <Toggle
          accent="violet"
          /* A <button> centers its text, and the DS knob is positioned from where
             text would start — so without this it sits off the end of its track. */
          className="text-left"
          checked={!!showIf}
          onChange={(v) => (v ? enable() : onPatch({ showIf: undefined }))}
          label={showIf ? 'Only when a condition matches' : 'Always shown'}
        />
      </div>

      {showIf && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Select
              accent="violet"
              value={showIf.fieldId}
              options={earlier.map(f => ({ value: f.id, label: f.label || 'Untitled field' }))}
              onChange={(e) => {
                const src = earlier.find(f => f.id === e.target.value);
                onPatch({
                  showIf: {
                    fieldId: e.target.value,
                    op: defaultOpFor(src?.type || 'text'),
                    value: hasOptions(src?.type) ? (src.options?.[0] ?? '') : src?.type === 'checkbox' ? true : '',
                  },
                });
              }}
            />
            <Select
              accent="violet"
              value={showIf.op}
              options={condOpsFor(sourceType)}
              onChange={(e) => onPatch({ showIf: { ...showIf, op: e.target.value } })}
            />
            {nullary ? (
              <span className={cx('text-xs self-center', t.textMuted)}>No value needed</span>
            ) : hasOptions(sourceType) ? (
              <Select
                accent="violet"
                value={String(showIf.value ?? '')}
                placeholder="Choose a value"
                options={source?.options || []}
                onChange={(e) => onPatch({ showIf: { ...showIf, value: e.target.value } })}
              />
            ) : (
              <Input
                accent="violet"
                type={sourceType === 'number' || sourceType === 'currency' ? 'number' : sourceType === 'date' ? 'date' : 'text'}
                value={showIf.value ?? ''}
                onChange={(e) => onPatch({
                  showIf: {
                    ...showIf,
                    value: (sourceType === 'number' || sourceType === 'currency')
                      ? Number(e.target.value)
                      : e.target.value,
                  },
                })}
                placeholder="Value to match"
              />
            )}
          </div>
          <p className={cx('text-[11px]', c.fg)}>{describeCondition(showIf, fields)}</p>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Live preview
 *
 * Renders the record as an end user meets it, conditional behavior and all.
 * It is the same `visibleFields` pass the portal runs, so what an admin sees
 * here is what a customer gets. It stays beside the fields while they scroll.
 * ------------------------------------------------------------------ */

function PreviewPane({
  subform, fields, visible, answers, setAnswers, missing, submitted,
  onSubmit, onReset, onPortal, queueName, policy, directory, assets,
}) {
  const { t } = useTheme();
  const hidden = fields.length - visible.length;

  return (
    <div className="@2xl:sticky @2xl:top-4 min-w-0 space-y-2">
      <div className="flex items-center gap-2 min-h-[28px]">
        <GroupLabel className="flex-shrink-0">As a requester sees it</GroupLabel>
        <Divider className="flex-1 min-w-2" />
        <Button variant="ghost" size="xs" onClick={onReset}>Reset answers</Button>
      </div>

      <div className={cx('rounded-2xl p-2.5 max-h-[calc(90vh-23.5rem)] min-h-[14rem] overflow-y-auto', t.portalBg)}>
        <Card className={cx(DENSITY.cardPad, 'space-y-3')}>
          <div className="flex items-start gap-2.5">
            <IconTile icon={FileQuestion} accent="purple" size="sm" />
            <div className="min-w-0">
              <p className={cx('text-sm font-semibold leading-tight', t.text)}>{subform.name}</p>
              {subform.description && <p className={cx('text-[11px] mt-0.5', t.textSecondary)}>{subform.description}</p>}
            </div>
          </div>

          <Divider />

          {visible.length === 0 ? (
            <p className={cx('text-xs py-4 text-center', t.textMuted)}>Nothing to fill in yet.</p>
          ) : (
            <div className="space-y-3">
              {visible.map(f => (
                <PreviewField
                  key={f.id}
                  field={f}
                  value={answers[f.id]}
                  onChange={(v) => setAnswers({ ...answers, [f.id]: v })}
                  directory={directory}
                  assets={assets}
                />
              ))}
            </div>
          )}

          {hidden > 0 && (
            <p className={cx('text-[11px] flex items-center gap-1.5', t.textMuted)}>
              <GitBranch size={ICON.sm} />
              {hidden} conditional field{hidden === 1 ? '' : 's'} hidden by the answers above
            </p>
          )}

          {submitted ? (
            <Banner accent="emerald" icon={Check} title="Submitted">
              {subform.confirmation || 'Your request has been received.'}
              <span className="block mt-1">
                Created in <strong className={t.text}>{queueName}</strong>
                {policy ? <> and sent to <strong className={t.text}>{policy.name}</strong> for approval.</> : '.'}
              </span>
            </Banner>
          ) : (
            <>
              <Button
                variant="solid"
                accent="purple"
                icon={Send}
                className="w-full"
                disabled={missing.length > 0}
                onClick={onSubmit}
              >
                {subform.submitLabel || 'Submit request'}
              </Button>
              {missing.length > 0 && (
                <p className={cx('text-[11px]', t.textMuted)}>
                  Waiting on <strong className={t.text}>{missing[0].label}</strong>
                  {missing.length > 1 && ` and ${missing.length - 1} more required field${missing.length - 1 === 1 ? '' : 's'}`}.
                </p>
              )}
            </>
          )}
        </Card>
      </div>

      <Button variant="soft" accent="purple" size="sm" icon={Eye} className="w-full" onClick={onPortal}>
        Preview in portal
      </Button>
    </div>
  );
}

function PreviewField({ field, value, onChange, directory, assets }) {
  const { t } = useTheme();
  const meta = typeMeta(field.type);

  if (field.type === 'checkbox') {
    return (
      <Checkbox
        accent={meta.accent}
        label={field.label}
        hint={field.help}
        checked={!!value}
        onChange={onChange}
      />
    );
  }

  return (
    <Field label={field.label} required={field.required} hint={field.help}>
      {field.type === 'textarea' && (
        <Textarea accent={meta.accent} rows={3} value={value || ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      )}

      {field.type === 'select' && (
        <Select accent={meta.accent} value={value || ''} placeholder="Choose…" options={field.options || []}
          onChange={(e) => onChange(e.target.value)} />
      )}

      {field.type === 'multiselect' && (
        <div className="flex flex-wrap gap-1.5">
          {(field.options || []).map(o => {
            const on = Array.isArray(value) && value.includes(o);
            return (
              <button
                key={o}
                className="cursor-pointer"
                aria-pressed={on}
                onClick={() => onChange(on ? value.filter(v => v !== o) : [...(value || []), o])}
              >
                <Chip accent={on ? meta.accent : 'gray'} icon={on ? Check : undefined}>{o}</Chip>
              </button>
            );
          })}
          {!(field.options || []).length && <span className={cx('text-xs', t.textMuted)}>No options configured.</span>}
        </div>
      )}

      {field.type === 'user' && (
        <Select
          accent={meta.accent}
          value={value || ''}
          placeholder="Search the directory…"
          options={offerable(directory, [value]).map(p => ({ value: p.id, label: `${p.name} — ${p.title || p.department || ''}`.trim() }))}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'asset' && (
        (assets || []).length
          ? <Select
              accent={meta.accent}
              value={value || ''}
              placeholder="Pick an asset…"
              options={assets.map(x => ({ value: x.id, label: x.name || x.tag || x.id }))}
              onChange={(e) => onChange(e.target.value)}
            />
          : <p className={cx('text-xs', t.textMuted)}>The asset register is empty.</p>
      )}

      {field.type === 'file' && (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon={Paperclip} onClick={() => onChange(value ? '' : 'screenshot-2026-08-16.png')}>
            {value ? 'Remove' : 'Choose a file'}
          </Button>
          {value && <span className={cx('text-xs truncate', t.textSecondary)}>{value}</span>}
        </div>
      )}

      {(field.type === 'text' || field.type === 'email' || field.type === 'phone'
        || field.type === 'date' || field.type === 'number' || field.type === 'currency') && (
        <Input
          accent={meta.accent}
          type={field.type === 'email' ? 'email'
            : field.type === 'phone' ? 'tel'
            : field.type === 'date' ? 'date'
            : (field.type === 'number' || field.type === 'currency') ? 'number'
            : 'text'}
          value={value ?? ''}
          placeholder={field.placeholder || (field.type === 'currency' ? '0.00' : undefined)}
          onChange={(e) => onChange(
            (field.type === 'number' || field.type === 'currency')
              ? (e.target.value === '' ? '' : Number(e.target.value))
              : e.target.value,
          )}
        />
      )}
    </Field>
  );
}

/* ------------------------------------------------------------------ *
 * 2 · USED BY — every place that reaches this form, each a link.
 * ------------------------------------------------------------------ */

function UsedByBlock({ usage, cites }) {
  const { t } = useTheme();
  const none = <span className={cx('text-xs', t.textMuted)}>None</span>;
  return (
    <CardBlock
      label="Used by"
      note={cites === 0
        ? 'Nothing cites this form yet — attach it to a catalog item or a service'
        : `${cites} place${cites === 1 ? '' : 's'} cite it — one form, never a copy`}
    >
      <Facts rows={[
        ...(usage.product || []).map(x => ({
          label: 'In the product',
          value: (
            <span className="space-y-1 block">
              <span className={cx('block text-sm', t.text)}>{x.label}</span>
              <span className={cx('block text-xs', t.textMuted)}>{x.hint}</span>
            </span>
          ),
        })),
        usage.general.length > 0 && {
          label: 'General request',
          value: (
            <span className="space-y-1 block">
              <LinkChipList items={usage.general} max={8} render={portal => <PortalChip portal={portal} />} />
              <span className={cx('block text-xs', t.textMuted)}>
                These portals offer it on any item that has no request form of its own.
              </span>
            </span>
          ),
        },
        {
          label: 'Catalog items',
          value: (
            <LinkChipList items={usage.catalog} max={8} empty={none} render={node => (
              <LinkChip accent={entityHue(node.type)} icon={Circle} title={node.path}
                onClick={() => openCard('catalogitem', node.id)}>{node.name}</LinkChip>
            )} />
          ),
        },
        {
          label: 'Services',
          value: (
            <LinkChipList items={usage.services} max={8} empty={none} render={item => (
              <LinkChip accent="amber" icon={ShoppingBag} title={`Service · ${item.name}`}
                onClick={() => openCard('serviceitem', item.id)}>{item.name}</LinkChip>
            )} />
          ),
        },
        {
          label: 'Portals',
          value: (
            <LinkChipList items={usage.portals} max={8}
              empty={<span className={cx('text-xs', t.textMuted)}>No portal reaches it</span>}
              render={portal => <PortalChip portal={portal} />} />
          ),
        },
      ]} />
    </CardBlock>
  );
}

/* ------------------------------------------------------------------ *
 * 3 · PROPERTIES — what the form is called and what it says around the
 * fields. This was a second dialog over the builder ("Settings").
 * ------------------------------------------------------------------ */

function FormProperties({ subform, onPatch }) {
  const { t } = useTheme();
  const [editing, setEditing] = useState(false);
  const muted = (text) => <span className={t.textMuted}>{text}</span>;

  return (
    <CardBlock
      label="Properties"
      action={
        <Button size="sm" variant="soft" accent="purple" icon={editing ? Check : Pencil} onClick={() => setEditing(e => !e)}>
          {editing ? 'Done' : 'Edit properties'}
        </Button>
      }
    >
      {editing ? (
        <div className="space-y-3">
          <Field label="Name" required>
            <Input value={subform.name} onChange={(e) => onPatch({ name: e.target.value })} placeholder="e.g. Report a problem" />
          </Field>
          <Field label="Description">
            <Textarea
              rows={2}
              value={subform.description || ''}
              onChange={(e) => onPatch({ description: e.target.value })}
              placeholder="One line telling a person whether this is the right intake."
            />
          </Field>
          <div className="grid grid-cols-[14rem_minmax(0,1fr)] gap-3">
            <Field label="Submit button label">
              <Input value={subform.submitLabel || ''} onChange={(e) => onPatch({ submitLabel: e.target.value })} placeholder="Submit request" />
            </Field>
            <Field label="Confirmation message">
              <Textarea
                rows={2}
                value={subform.confirmation || ''}
                onChange={(e) => onPatch({ confirmation: e.target.value })}
                placeholder="Tell them what happens next and roughly when."
              />
            </Field>
          </div>
        </div>
      ) : (
        <Facts rows={[
          { label: 'Description', value: subform.description || muted('None — say in one line whether this is the right intake') },
          { label: 'Submit button', value: subform.submitLabel || 'Submit request' },
          { label: 'On submission', value: subform.confirmation || muted('No confirmation message — the portal says “Your request has been received.”') },
          subform.ownerId && { label: 'Owner', value: <><PersonLink id={subform.ownerId} className="text-sm" /> <PersonStatusMark id={subform.ownerId} /></> },
          { label: 'Form id', value: <code className={cx('text-xs', t.textSecondary)}>{subform.id}</code> },
        ]} />
      )}
    </CardBlock>
  );
}

/* ==================================================================== *
 * THE PORTAL CARD
 *
 * A portal is an entry point: a name, a path, an audience, and the products it
 * offers. What it REACHES follows from those — the request forms on the items
 * under its products, and every service its audience may order — and both lists
 * are links, because a portal that names forms it cannot take you to is half a
 * card.
 * ==================================================================== */

export function PortalFormCard({ id, onClose }) {
  const { t } = useTheme();
  const { portal, catalog, serviceItems, subforms, directory, currentUser } = useStore(s => ({
    portal: (s.forms || []).find(f => f.id === id || f.slug === id) || null,
    currentUser: s.currentUser || null,
    catalog: s.catalog || [],
    serviceItems: s.serviceItems || [],
    subforms: s.subforms || [],
    directory: s.directory || [],
  }));
  const subformById = useMemo(() => new Map(subforms.map(sf => [sf.id, sf])), [subforms]);
  const reachable = useMemo(
    () => (portal ? reachableForms(portal, catalog, serviceItems, subformById) : []),
    [portal, catalog, serviceItems, subformById],
  );
  const [confirming, setConfirming] = useState(false);
  const [scoping, setScoping] = useState(false);

  if (!portal) return <CardMissing kind="portalform" id={id} />;

  const aud = audienceMeta(portal.audience);
  const allProducts = catalog.filter(n => n.type === 'product');
  const products = productsOf(portal, catalog);
  const scoped = (portal.productIds || []).length > 0;
  const owner = directory.find(p => p.id === portal.ownerId) || null;
  const general = portal.fallbackSubformId ? subformById.get(portal.fallbackSubformId) || null : null;
  const look = portalLook(portal);
  /* Who may change the home page's look: an Administrator, or the portal's owner. */
  const me = signedInPerson({ currentUser, directory });
  const canEditLook = isAdministrator(me) || (!!me && me.id === portal.ownerId);

  const patch = (p) => patchIn('forms', portal.id, { ...p, updatedAt: nowISO() });
  /* A picture or a logo is kept only when it can be stored (patchInDurably): a
   * refused write leaves the record as it was and returns the sentence to show. */
  const patchMedia = (p) => patchInDurably('forms', portal.id, { ...p, updatedAt: nowISO() });
  const toggleProduct = (pid) => patch({
    productIds: (portal.productIds || []).includes(pid)
      ? portal.productIds.filter(x => x !== pid)
      : [...(portal.productIds || []), pid],
  });

  /* W9.9: the portal is told WHICH portal, by its own path. */
  const previewInPortal = () => navigate('portal', portal.slug || portal.id, null, { form: portal.id });

  return (
    <>
      <Modal
        record
        open
        onClose={onClose}
        accent={entityHue('form')}
        size="modalXl"
        icon={FileText}
        title={portal.name}
        subtitle={joinDots([
          'Portal',
          portal.slug && `/${portal.slug}`,
          `${(portal.submissions30d ?? 0).toLocaleString()} submissions in 30 days`,
          `updated ${shortDate(portal.updatedAt)}`,
        ])}
        bodyClassName="p-0"
        footer={
          <>
            <div className="flex items-center gap-2 min-w-0">
              <IconButton icon={Trash2} label="Delete portal" accent="red" onClick={() => setConfirming(true)} />
              <span className={cx('text-xs truncate', t.textMuted)}>Edits save as you make them</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              {/* ONE DECISION IN THE FOOTER: whether visitors can reach it. */}
              {portal.published
                ? <Button variant="outline" icon={Lock} onClick={() => patch({ published: false })}>Unpublish</Button>
                : <Button variant="grad" module="forms" icon={Check} onClick={() => patch({ published: true })}>Publish to the portal</Button>}
            </div>
          </>
        }
      >
        {/* ---------- WHERE IT STANDS ---------- */}
        <CardStrip>
          <div className="flex items-center gap-2 flex-wrap">
            <StatusPill status={portal.published ? 'published' : 'draft'} />
            {/* D25: audience, sign-in and what comes first are each one dropdown
                showing the current value — no chip above a "Change …" pill. */}
            <TilePicker
              label="Audience" valueName="Audience" icon={Users}
              value={portal.audience || 'internal'} onChange={(v) => patch({ audience: v })}
              columns={3} width="w-80" options={AUDIENCES.map(a => ({ ...a, pillHue: a.accent }))}
            />
            <TilePicker
              label="Who can raise a request" valueName="Who can raise a request" icon={Lock}
              value={portal.requireSignIn ? 'signin' : 'open'} onChange={(v) => patch({ requireSignIn: v === 'signin' })}
              columns={2} width="w-80"
              options={[
                { value: 'signin', label: 'Sign-in required', icon: Lock, accent: 'purple', hint: 'Known people only' },
                { value: 'open', label: 'Anyone with the link', icon: Globe, accent: 'green', hint: 'No account needed' },
              ]}
            />
            <TilePicker
              label="Before the form" valueName="Before the form" icon={BookOpen}
              value={portal.showKnowledge ? 'answers' : 'form'} onChange={(v) => patch({ showKnowledge: v === 'answers' })}
              columns={2} width="w-80"
              options={[
                { value: 'answers', label: 'Answers first', icon: BookOpen, accent: 'blue', hint: 'Knowledge, then the form' },
                { value: 'form', label: 'Straight to the form', icon: FileQuestion, accent: 'purple', hint: 'No knowledge shown' },
              ]}
            />
            {owner && (
              <span className="ml-auto flex items-center gap-1.5">
                <span className={cx('text-xs', t.textMuted)}>Owner</span>
                <Avatar name={owner.name} size="md" />
                <PersonLink id={owner.id} className="text-xs" />
                <PersonStatusMark person={owner} />
              </span>
            )}
          </div>
        </CardStrip>

        {/* ---------- 1 · WHAT A VISITOR MEETS ---------- */}
        <CardBlock
          label="What a visitor meets"
          action={<Button size="sm" variant="soft" accent="purple" icon={Eye} onClick={previewInPortal}>Preview in portal</Button>}
        >
          <VisitorPreview portal={portal} look={look} />
        </CardBlock>

        {/* ---------- 1a · HOME PAGE — the portal's own look (W17.10.3) ---------- */}
        <CardBlock label="Home page" note={lookSummary(portal)}>
          {canEditLook
            ? <HomePageControls look={look} onPatch={patch} onMedia={patchMedia} />
            : <HomePageFacts look={look} />}
        </CardBlock>

        {/* ---------- 2 · PRODUCTS IN SCOPE ---------- */}
        <CardBlock
          label="Products in scope"
          note={scoped
            ? `${products.length} of ${allProducts.length} products`
            : 'None chosen — so this portal offers every product'}
          action={
            <Button size="sm" variant="soft" accent="amber" icon={scoping ? Check : Pencil} onClick={() => setScoping(v => !v)}>
              {scoping ? 'Done' : 'Edit scope'}
            </Button>
          }
        >
          {scoping ? (
            <div className="grid grid-cols-2 gap-1.5">
              {allProducts.map(p => (
                <ScopeRow key={p.id} product={p} on={(portal.productIds || []).includes(p.id)} onToggle={() => toggleProduct(p.id)} />
              ))}
              {allProducts.length === 0 && (
                <p className={cx('text-sm col-span-2', t.textMuted)}>There are no products in the catalog yet.</p>
              )}
            </div>
          ) : (
            <LinkChipList items={products} max={12}
              empty={<span className={cx('text-sm', t.textMuted)}>There are no products in the catalog yet.</span>}
              render={p => <ProductChip product={p} />} />
          )}
        </CardBlock>

        {/* ---------- 3 · REQUEST FORMS REACHABLE ---------- */}
        <CardBlock
          label="Request forms reachable"
          note={reachable.length
            ? `${reachable.length} — from the items under those products, and the services this audience can order`
            : 'None yet'}
        >
          <LinkChipList items={reachable} max={12}
            empty={<span className={cx('text-sm', t.textMuted)}>A visitor here cannot raise anything yet. Put a product in scope whose items carry a request form.</span>}
            render={sf => <RequestFormChip subform={sf} />} />
          {general && (
            <p className={cx('text-xs flex items-center gap-1.5 flex-wrap', t.textMuted)}>
              An item here with no form of its own offers the general request
              <RequestFormChip subform={general} />
            </p>
          )}
        </CardBlock>

        {/* ---------- 4 · PROPERTIES ---------- */}
        <PortalProperties portal={portal} onPatch={patch} />

        {/* ---------- 5 · COMMENTS — signed, never edited (W17.9) ---------- */}
        <CardBlock label="Comments">
          <CommentThread kind="portalform" id={portal.id} accent={entityHue('form')} />
        </CardBlock>
      </Modal>

      <ConfirmDelete
        open={confirming}
        name={portal.name}
        kind="portal"
        cascadeNote={['The portal entry point disappears. The request forms behind it are not deleted.', confirming ? usedInLine(deleteImpact('portalform', portal.id)) : ''].filter(Boolean).join(' ')}
        onCancel={() => setConfirming(false)}
        onConfirm={() => { setConfirming(false); deleteRecord('portalform', portal.id); onClose(); }}
      />
    </>
  );
}

/* ==================================================================== *
 * THE PORTAL'S HOME PAGE LOOK (W17.10.3)
 *
 * Three fields, resolved by `portalLook` (src/lib/portalLook.js): the hero's
 * backdrop, the brand color, and whether the supporting line is printed. The
 * preview above them draws what a visitor meets with those settings.
 * W17.10.10 adds a background picture and a logo, uploaded here, scaled down in
 * the browser (src/lib/imageUpload.js) and kept only when the write lands.
 * ==================================================================== */

const BACKGROUND_ICON = { wash: Sparkles, plain: Square, tint: Droplet, image: ImageIcon };

/** A palette hue as a tile's glyph: a filled swatch, ignoring the tile's text color. */
function makeSwatch(fill) {
  return function Swatch() {
    return <span aria-hidden className={cx('inline-block w-5 h-5 rounded-md flex-shrink-0', fill)} />;
  };
}
const SWATCH = Object.fromEntries(PORTAL_HUES.map(h => [h, makeSwatch(hueFill(h))]));
const DEFAULT_SWATCH = makeSwatch(hueFill(null));

const BACKGROUND_OPTIONS = HOME_BACKGROUNDS.map(b => ({
  value: b.value, label: b.label, hint: b.hint, icon: BACKGROUND_ICON[b.value],
}));
const NO_HUE = 'default';
const BRAND_OPTIONS = [
  { value: NO_HUE, label: 'Default', hint: 'Purple', icon: DEFAULT_SWATCH },
  ...PORTAL_HUES.map(h => ({ value: h, label: HUE_LABEL[h], icon: SWATCH[h], accent: h, pillHue: h, dot: true })),
];

function VisitorPreview({ portal, look }) {
  const { t, a } = useTheme();
  const box = look.background === 'wash' ? t.portalBg : cx('border', t.bg, t.border);
  return (
    <div data-relayhq-look={look.background}
      className={cx('relative overflow-hidden rounded-2xl px-6 pt-4 pb-7 text-center', box)}>
      {look.background === 'image' && (
        <span aria-hidden className="absolute inset-0 pointer-events-none">
          <img src={look.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className={cx('absolute inset-0', t.heroScrim)} />
        </span>
      )}
      {look.background === 'tint' && (
        <span aria-hidden className={cx('absolute inset-0 pointer-events-none', a(look.tintHue).wash,
          '[mask-image:linear-gradient(to_bottom,rgba(0,0,0,1),rgba(0,0,0,0))]')} />
      )}
      <div className="relative">
        <span className="flex items-center gap-2 text-left">
          <span aria-hidden className={cx('w-6 h-6 rounded-md flex-shrink-0 flex items-center justify-center', look.brandFill)}>
            {look.logo && <img src={look.logo} alt="" className="w-5 h-5 object-contain" />}
          </span>
          <span className={cx('text-xs font-medium truncate', t.textSecondary)}>{portal.name}</span>
        </span>
        <p className={cx('mt-4 text-xl font-semibold tracking-tight', portal.headline ? t.text : t.textMuted)}>
          {portal.headline || 'No headline yet'}
        </p>
        {look.showSubhead && (
          <p className={cx('text-sm mt-1.5 max-w-xl mx-auto', t.textSecondary)}>
            {portal.subhead || 'No supporting line yet.'}
          </p>
        )}
      </div>
    </div>
  );
}

function HomePageControls({ look, onPatch, onMedia }) {
  const { t } = useTheme();
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <TilePicker
          label="Background" valueName="Background" icon={ImageIcon}
          value={look.chosen} onChange={(v) => onPatch({ homeBackground: v })}
          columns={2} width="w-80" options={BACKGROUND_OPTIONS}
        />
        <TilePicker
          label="Brand color" valueName="Brand color" icon={Palette}
          value={look.brandHue || NO_HUE} onChange={(v) => onPatch({ brandHue: v === NO_HUE ? null : v })}
          columns={3} width="w-80" options={BRAND_OPTIONS}
        />
        <Toggle
          className="ml-1"
          checked={look.showSubhead}
          onChange={(v) => onPatch({ showSubhead: v })}
          label="Show the supporting line under the headline"
        />
      </div>
      <div className={cx('grid gap-4', look.chosen === 'image' ? 'grid-cols-2' : 'grid-cols-1')}>
        {look.chosen === 'image' && (
          <MediaField
            kind="picture" label="Background picture" value={look.image}
            hint={look.image ? 'Drawn behind the headline, under a veil that keeps the text readable.'
              : 'No picture yet, so the home page shows the default wash. PNG, JPEG or WebP.'}
            onSave={(dataUrl) => onMedia({ homeImage: dataUrl, homeBackground: 'image' })}
            onRemove={() => onMedia({ homeImage: null, homeBackground: 'wash' })}
          />
        )}
        <MediaField
          kind="logo" label="Logo" value={look.logo} fill={look.brandFill}
          hint={look.logo ? 'Shown on the brand tile in the portal header and footer.'
            : 'No logo, so the brand tile shows an icon. A PNG with a transparent background works best.'}
          onSave={(dataUrl) => onMedia({ brandLogo: dataUrl })}
          onRemove={() => onMedia({ brandLogo: null })}
        />
      </div>
    </div>
  );
}

/**
 * ONE UPLOADED PICTURE: a thumbnail, Upload / Replace / Remove, and — when it
 * could not be kept — the sentence saying why. The file input is hidden and a
 * design-system Button opens it. Nothing is shown as saved until `onSave` says
 * the write landed (patchInDurably).
 */
function MediaField({ kind, label, value, hint, fill, onSave, onRemove }) {
  const { t, a } = useTheme();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const choose = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    const prepared = await prepareImage(file, kind);
    if (!prepared.ok) { setError(prepared.why); setBusy(false); return; }
    const saved = onSave(prepared.dataUrl);
    if (!saved.ok) setError(saved.why);
    setBusy(false);
  };
  const remove = () => {
    setError(null);
    const r = onRemove();
    if (r && !r.ok) setError(r.why);
  };

  return (
    <div className="min-w-0 space-y-2" data-relayhq-media={kind}>
      <p className={cx('text-xs font-medium', t.textSecondary)}>{label}</p>
      <div className="flex items-center gap-3">
        {value && (kind === 'logo' ? (
          <span className={cx('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', fill)}>
            <img src={value} alt={`${label} preview`} className="w-9 h-9 object-contain" />
          </span>
        ) : (
          <img src={value} alt={`${label} preview`} className={cx('w-32 h-20 rounded-lg object-cover border flex-shrink-0', t.border)} />
        ))}
        <div className="flex items-center gap-2 flex-wrap">
          <input ref={input} type="file" accept={ACCEPT_ATTR} className="hidden" onChange={choose}
            aria-label={`Choose a ${kind === 'logo' ? 'logo' : 'background picture'} file`} />
          <Button size="sm" variant="outline" icon={value ? RefreshCw : Upload} disabled={busy}
            onClick={() => input.current && input.current.click()}>
            {busy ? 'Preparing…' : value ? 'Replace' : kind === 'logo' ? 'Upload logo' : 'Upload picture'}
          </Button>
          {value && <Button size="sm" variant="outline" icon={X} disabled={busy} onClick={remove}>Remove</Button>}
        </div>
      </div>
      {error
        ? <p aria-live="polite" className={cx('text-xs', a('red').fg)}>{error}</p>
        : <p className={cx('text-xs', t.textMuted)}>{hint}</p>}
    </div>
  );
}

function HomePageFacts({ look }) {
  const { t } = useTheme();
  return (
    <Facts rows={[
      { label: 'Background', value: look.backgroundLabel },
      { label: 'Brand color', value: (
        <span className="inline-flex items-center gap-1.5">
          {look.brandHue && <span aria-hidden className={cx('w-3 h-3 rounded-sm flex-shrink-0', look.brandFill)} />}
          {look.brandHue ? look.brandLabel : <span className={t.textMuted}>Default</span>}
        </span>
      ) },
      { label: 'Supporting line', value: look.showSubhead ? 'Shown under the headline' : 'Hidden' },
      { label: 'Logo', value: look.logo
        ? <span className={cx('inline-flex w-8 h-8 rounded-lg items-center justify-center', look.brandFill)}><img src={look.logo} alt="Logo" className="w-6 h-6 object-contain" /></span>
        : <span className={t.textMuted}>None</span> },
    ]} />
  );
}

function ScopeRow({ product, on, onToggle }) {
  const { t, a } = useTheme();
  return (
    <div className={cx('flex items-center gap-2.5 rounded-lg border transition-colors', DENSITY.rowPad, t.bgCard,
      on ? a('amber').borderStrong : t.borderLight)}>
      <Folder size={ICON.base} className={cx('flex-shrink-0', on ? a('amber').fg : t.textMuted)} />
      <Checkbox
        accent="amber"
        className="flex-1 min-w-0"
        checked={on}
        onChange={onToggle}
        label={product.name}
        hint={product.description}
      />
    </div>
  );
}

function PortalProperties({ portal, onPatch }) {
  const { t } = useTheme();
  const [editing, setEditing] = useState(false);
  const muted = (text) => <span className={t.textMuted}>{text}</span>;

  return (
    <CardBlock
      label="Properties"
      action={
        <Button size="sm" variant="soft" accent="purple" icon={editing ? Check : Pencil} onClick={() => setEditing(e => !e)}>
          {editing ? 'Done' : 'Edit properties'}
        </Button>
      }
    >
      {editing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-[minmax(0,1fr)_12rem] gap-3">
            <Field label="Portal name" required>
              <Input value={portal.name} onChange={(e) => onPatch({ name: e.target.value })} placeholder="e.g. Employee Help Center" />
            </Field>
            <Field label="Portal path" hint="Where it lives under the portal.">
              <Input value={portal.slug || ''} onChange={(e) => onPatch({ slug: e.target.value.trim() })} placeholder="help" />
            </Field>
          </div>
          <Field label="Description" hint="Shown to admins in the list, not to visitors.">
            <Textarea
              rows={2}
              value={portal.description || ''}
              onChange={(e) => onPatch({ description: e.target.value })}
              placeholder="What this entry point is for, and who it serves."
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Headline visitors see">
              <Input value={portal.headline || ''} onChange={(e) => onPatch({ headline: e.target.value })} placeholder="How can we help?" />
            </Field>
            <Field label="Supporting line">
              <Input value={portal.subhead || ''} onChange={(e) => onPatch({ subhead: e.target.value })} placeholder="Search first — most answers are already written down." />
            </Field>
          </div>
        </div>
      ) : (
        <Facts rows={[
          { label: 'Description', value: portal.description || muted('None — say what this entry point is for') },
          { label: 'Portal path', value: portal.slug ? <code className={cx('text-xs', t.textSecondary)}>/{portal.slug}</code> : muted('No path yet') },
          { label: 'Portal id', value: <code className={cx('text-xs', t.textSecondary)}>{portal.id}</code> },
        ]} />
      )}
    </CardBlock>
  );
}
