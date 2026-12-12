import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  ShoppingCart, Folder, Plus, Pencil, Trash2, Search, Clock, Stamp, Inbox,
  BookOpen, FileQuestion, AlertCircle, ArrowUp, ArrowDown,
  Building2, Globe, Users, Repeat, BadgeCheck, Server, Link2, Package, Star,
  Laptop, Monitor, Headphones, Smartphone, Key, Shield, UserPlus, Mail,
  Database, CreditCard, Wrench, MapPin, GraduationCap, Sparkles, Rocket,
  LifeBuoy, Boxes, Printer, DoorOpen, Ticket, Video, Wifi, Briefcase, Truck,
  Coins, Layers, PackageOpen, AppWindow, Palette, PenTool, KeyRound,
  ShieldCheck, ShieldAlert, UserMinus, UserCog, Armchair, Presentation,
  FlaskConical, Store, Check, EyeOff,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, entityHue, statusMeta,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill,
  EmptyState, Card, GroupLabel, ListRow, Stat, Banner,
  Field, Input, Textarea, Select, TileGroup,
  Modal, ConfirmDelete, Menu, MenuItem, MenuLabel, FilterPill,
  ViewSwitcher, PageBody,
  ModuleHeader, ScopedSearch, FilterBar,
  subsetLabel, optionCounts, passes, countActive,
} from '@/ds';
import { useStore, addTo, patchIn, uid } from '@/store/store.js';
import { deleteRecord, deleteImpact, usedInLine } from '@/lib/deleteRecord.js';
import { useRoute, navigate, openCard } from '@/lib/router.js';
import { summarize } from '@/lib/conditions.js';
import { matchingPolicies } from '@/lib/approvals.js';
import { Q } from '@/store/seed/ids.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { RecordFooter } from '@/service/recordCard.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { catalogHref } from '@/catalog/address.js';
import { AtomBlock, LinkRow, BlockHead, TilePicker } from '@/catalog/atoms.jsx';

/**
 * Services — the ADMIN side of the second catalog, and the second entry of the
 * Products & Services menu (`#/catalog/services`, audit 2026-11-27 R5).
 *
 * It used to be its own sidebar module, "Service Catalog", beside a module
 * called "Products & Services" that looked the same and behaved differently.
 * Only the NAVIGATION merged: service categories and service items are still
 * their own collections, and nothing here reads or writes the help tree.
 * `ServicesPanel` draws the page under the shared menu; `ServiceItemCard` is the
 * record, opened with `openCard('serviceitem', id)` from anywhere; the default
 * export only forwards the old `#/servicecatalog…` addresses.
 *
 * src/store/schema.js explains why this is not the help tree: "Cannot sign in"
 * wants an answer, "Request a new laptop" wants an OUTCOME with a cost, a
 * delivery time, a sign-off and a queue that owns the work. Two shapes, two
 * authoring surfaces. This is the second one.
 *
 * WHAT THIS SCREEN IS FOR
 *   An admin publishing an orderable thing has five questions to answer. The
 *   record's card (`ServiceItemCard`, below) is those five questions — but it
 *   leads with the two whose answers are OTHER RECORDS, because those are what
 *   an admin opens it to see:
 *     what do we ask    the request form — an ordinary subform, same builder
 *     what do we hand   knowledge to read before ordering
 *     who fulfils it    the queue, and what has to be signed off first
 *     what it provisions the asset model or licence
 *     what does it cost one-off, recurring, and how long delivery takes
 *     what is it        name, descriptions, icon — category, audience and
 *                       status are pills at the top
 *
 * NEVER A SILENT DEFAULT. Two fallbacks in this domain are load-bearing and both
 * are stated on screen rather than assumed: an item with no approval policy is
 * fulfilled without sign-off, and an item with no queue lands in General.
 *
 * COLOUR. The service catalog borrows the help catalog's structural language,
 * because structurally it is the same idea one level flatter: a CATEGORY is a
 * grouping node (`product` hue) and a SERVICE ITEM is the orderable leaf
 * (`item` hue). Every hue on this screen resolves through entityHue() or a
 * record's own declared hue — a queue chip is the queue's colour, so the queue
 * means the same thing here as it does in Business Rules and the workspace.
 */

/* ==================================================================== *
 * Vocabulary
 * ==================================================================== */

const CATEGORY_HUE = entityHue('product');    // amber — the grouping node
const ITEM_HUE = entityHue('item');           // emerald — the orderable leaf
const APPROVAL_HUE = entityHue('approval');
const QUEUE_HUE = entityHue('queue');
const FORM_HUE = entityHue('subform');
const KB_HUE = entityHue('article');
const GUIDE_HUE = entityHue('guide');
const ASSET_HUE = entityHue('hardware');
const LICENCE_HUE = entityHue('software');

const AUDIENCE = {
  internal: { value: 'internal', label: 'Internal', hue: 'slate', icon: Building2, hint: 'Employees' },
  /* `External`, never "Customers" (plan.md W12.5): the stored value was always
   * `external`, and a customer is a state derived from a purchase, not an
   * audience. Products & Services has said External since 2026-08; this file
   * was the one place still saying the other word. */
  external: { value: 'external', label: 'External', hue: 'green', icon: Globe, hint: 'Customer portal' },
  both: { value: 'both', label: 'Both', hue: 'violet', icon: Users, hint: 'Staff + customers' },
};

/** Who a published item is on offer to, as the card's footer says it. */
const LIVE_FOR = {
  internal: 'Live — employees can order it',
  external: 'Live — customers can order it',
  both: 'Live — employees and customers can order it',
};

const AUDIENCE_TILES = [AUDIENCE.internal, AUDIENCE.external, AUDIENCE.both].map(x => ({
  value: x.value, label: x.label, icon: x.icon, hint: x.hint, accent: x.hue,
}));

const STATUS_TILES = [
  { value: 'draft', label: 'Draft', icon: Pencil, hint: 'Nobody can order it', accent: statusMeta('draft').hue },
  { value: 'published', label: 'Published', icon: BadgeCheck, hint: 'Live in the portal', accent: statusMeta('published').hue },
];

const RECURRENCE_OPTIONS = [
  { value: 'monthly', label: 'Every month' },
  { value: 'annual', label: 'Every year' },
];

/**
 * HOW THE LIST IS DRAWN — a view control in the filter row, not a menu.
 *
 * `items` and `categories` are the two collections this page authors;
 * `provisions` is the same item list shelved by what ordering hands over,
 * because "which laptop model does this provision" is not answerable from a
 * category. This used to be the header's centred control, which is now the
 * module's one menu (Products · Services · Release); a second switch there
 * would be a second menu. It is in the address as `?view=`, so a reload keeps it.
 */
const VIEWS = [
  { value: 'items', label: 'Items', icon: ShoppingCart },
  { value: 'provisions', label: 'By provision', icon: Boxes },
  { value: 'categories', label: 'Categories', icon: Folder },
];
const VIEW_IDS = VIEWS.map(v => v.value);

/**
 * WHAT ORDERING PROVISIONS.
 *
 * A service item is shelved by its category, which answers "where do I look for
 * it". It is fulfilled by a hardware model or a software licence, which answers
 * "what do we hand over" — a different question, and the one the assets domain
 * cares about. The intake declares it (`subform.fulfils`), so the same
 * declaration drives this list and the Get help walkthrough.
 *
 * `none` is a real member of this set, not a gap: onboarding, a desk move and
 * an expense sign-off are genuine service requests with nothing to provision.
 */
const FULFIL_KINDS = [
  { value: 'hardware', label: 'Hardware', icon: Monitor, hue: ASSET_HUE },
  { value: 'software', label: 'Software', icon: Key, hue: LICENCE_HUE },
  { value: 'none', label: 'Nothing to provision', icon: Layers, hue: 'gray' },
];

function fulfilMeta(kind) {
  return FULFIL_KINDS.find(k => k.value === kind) || FULFIL_KINDS[2];
}

/**
 * The icon set an author picks from. Deliberately small — an unbounded lucide
 * picker is a worse experience than two dozen icons that cover the domain, and
 * a consistent set is what makes the portal grid read as one catalog.
 */
const ICON_CHOICES = [
  { value: 'Laptop', label: 'Laptop', icon: Laptop },
  { value: 'Monitor', label: 'Monitor', icon: Monitor },
  { value: 'Headphones', label: 'Headset', icon: Headphones },
  { value: 'Smartphone', label: 'Phone', icon: Smartphone },
  { value: 'PackageOpen', label: 'Loaner', icon: PackageOpen },
  { value: 'Server', label: 'Server', icon: Server },
  { value: 'AppWindow', label: 'Software', icon: AppWindow },
  { value: 'Palette', label: 'Creative', icon: Palette },
  { value: 'FlaskConical', label: 'Sandbox', icon: FlaskConical },
  { value: 'KeyRound', label: 'Access', icon: KeyRound },
  { value: 'ShieldCheck', label: 'Security', icon: ShieldCheck },
  { value: 'Inbox', label: 'Mailbox', icon: Inbox },
  { value: 'UserPlus', label: 'Joiner', icon: UserPlus },
  { value: 'UserMinus', label: 'Leaver', icon: UserMinus },
  { value: 'UserCog', label: 'Role change', icon: UserCog },
  { value: 'Armchair', label: 'Desk', icon: Armchair },
  { value: 'Presentation', label: 'Meeting kit', icon: Presentation },
  { value: 'DoorOpen', label: 'Building', icon: DoorOpen },
  { value: 'Store', label: 'Storefront', icon: Store },
  { value: 'Users', label: 'Seats', icon: Users },
  { value: 'LifeBuoy', label: 'Support', icon: LifeBuoy },
  { value: 'Rocket', label: 'Onboarding', icon: Rocket },
  { value: 'GraduationCap', label: 'Training', icon: GraduationCap },
  { value: 'Package', label: 'Generic', icon: Package },
];

/**
 * Rendering falls back through a WIDER map than the picker offers, because the
 * catalog is authored in more than one place and may legitimately name an icon
 * this picker does not list. An unknown name renders as Package rather than
 * crashing the row.
 */
const ICON_BY_NAME = {
  ...ICON_CHOICES.reduce((acc, o) => { acc[o.value] = o.icon; return acc; }, {}),
  PenTool, ShieldAlert, Key, Shield, Mail, Database, CreditCard, Wrench,
  MapPin, Sparkles, Boxes, Printer, Ticket, Video, Wifi, Briefcase, Truck,
  Coins, Layers, Folder, ShoppingCart, Star, Globe, Building2, BookOpen,
  FileQuestion, Clock, Link2, Stamp,
};

function iconFor(name) {
  return ICON_BY_NAME[name] || Package;
}

/**
 * The picker always offers the icon the record already uses, even when it came
 * from outside the curated set — otherwise opening an item authored elsewhere
 * shows nothing selected and the first click silently changes its icon.
 */
function iconOptions(current, accent) {
  const known = ICON_CHOICES.some(o => o.value === current);
  const base = ICON_CHOICES.map(o => ({ ...o, accent }));
  if (known || !current) return base;
  return [{ value: current, label: current, icon: iconFor(current), accent }, ...base];
}

function audienceMeta(value) {
  return AUDIENCE[value] || AUDIENCE.internal;
}

function labelOf(record, fallback) {
  return record?.name || record?.title || fallback;
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

/* ==================================================================== *
 * Money and time — pure, module scope
 * ==================================================================== */

const MONEY = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? MONEY.format(n) : '—';
}

function hasCharge(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0;
}

/** Compact form for a dense row: "$1,800 · $45/mo", or "Free". */
function priceCompact(item) {
  const parts = [];
  if (hasCharge(item?.price)) parts.push(money(item.price));
  if (hasCharge(item?.recurringPrice)) {
    parts.push(`${money(item.recurringPrice)}${item.recurrence === 'annual' ? '/yr' : '/mo'}`);
  }
  return parts.length ? parts.join(' · ') : 'Free';
}

/** Sentence form for the editor: "$1,800 one-off · $45 a month". */
function pricePhrase(item) {
  const parts = [];
  if (hasCharge(item?.price)) parts.push(`${money(item.price)} one-off`);
  if (hasCharge(item?.recurringPrice)) {
    parts.push(`${money(item.recurringPrice)} ${item.recurrence === 'annual' ? 'a year' : 'a month'}`);
  }
  return parts.length ? parts.join(' · ') : 'No charge';
}

function deliveryPhrase(days) {
  const n = Number(days);
  if (!Number.isFinite(n) || n <= 0) return 'available the same day';
  return `available in ${plural(n, 'working day', 'working days')}`;
}

function deliveryCompact(days) {
  const n = Number(days);
  if (!Number.isFinite(n) || n <= 0) return 'same day';
  return plural(n, 'day', 'days');
}

/** The line the author reads back: "$1,800 one-off · available in 5 working days". */
function commercialLine(item) {
  return `${pricePhrase(item)} · ${deliveryPhrase(item?.deliveryDays)}`;
}

/**
 * Monthly-equivalent recurring cost. An annual charge is divided by twelve so
 * one number can be summed across a catalog that mixes both — the tile says so
 * rather than quietly hiding the normalisation.
 */
function monthlyEquivalent(item) {
  if (!hasCharge(item?.recurringPrice)) return 0;
  const n = Number(item.recurringPrice);
  return item.recurrence === 'annual' ? n / 12 : n;
}

/* ==================================================================== *
 * Filtering — pure
 * ==================================================================== */

/**
 * The audiences a record is actually visible to, as a list — an item marked
 * `both` really does show in the internal portal AND the customer one, so it
 * has to answer to both filter values rather than only to the literal `both`.
 * passes() takes an array, so one helper serves the filter and its counts and
 * the two can never disagree.
 */
function audiencesOf(record) {
  const value = record?.audience || 'internal';
  return value === 'both' ? ['internal', 'external', 'both'] : [value];
}

function matchesQuery(record, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${record?.name || ''} ${record?.shortDescription || record?.description || ''}`;
  return haystack.toLowerCase().includes(q);
}

/** Whether ordering needs a sign-off — the value the Approval filter and its tile share. */
function approvalOf(item) {
  return item?.approvalPolicyId ? 'required' : 'none';
}

/** The pseudo-category that catches items whose categoryId resolves to nothing. */
const UNCATEGORISED = {
  id: '__uncategorised__',
  name: 'Uncategorized',
  icon: 'AlertCircle',
  audience: 'internal',
  order: Number.MAX_SAFE_INTEGER,
};

function sortCategories(categories) {
  return [...(categories || [])].sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0));
}

/** Group items under their category, in category order, dropping empty groups. */
function groupByCategory(items, categories) {
  const known = new Set((categories || []).map(c => c.id));
  const groups = sortCategories(categories).map(category => ({
    category,
    items: (items || []).filter(i => i.categoryId === category.id),
  }));
  const orphans = (items || []).filter(i => !known.has(i.categoryId));
  if (orphans.length) groups.push({ category: UNCATEGORISED, items: orphans });
  return groups.filter(g => g.items.length > 0);
}

/* ==================================================================== *
 * Fulfilment — pure
 * ==================================================================== */

/**
 * Resolve what an item provisions, against the collections that own the target:
 * hardware points at `assetModels`, software at the `assets` rows with
 * `kind === 'software'`.
 *
 * The intake is the source of truth, because that declaration is what the
 * portal walkthrough reads too. `item.assetModelId` is a fallback rather than a
 * second source: it is the item's OWN declared provision, and without it an
 * item that creates an asset record would sort under "nothing to provision"
 * while its Provisions panel names a model. A target id that resolves to
 * nothing is reported as missing — never swallowed, never replaced.
 */
function fulfilmentOf(item, subforms, assetModels, licences) {
  const intake = (subforms || []).find(s => s.id === item?.subformId);
  const target = intake?.fulfils || null;

  if (target?.kind === 'hardware') {
    const model = (assetModels || []).find(m => m.id === target.modelId) || null;
    return { kind: 'hardware', targetId: target.modelId, model, licence: null, missing: !model };
  }
  if (target?.kind === 'software') {
    const licence = (licences || []).find(l => l.id === target.licenceId) || null;
    return { kind: 'software', targetId: target.licenceId, model: null, licence, missing: !licence };
  }
  if (item?.assetModelId) {
    const model = (assetModels || []).find(m => m.id === item.assetModelId) || null;
    return { kind: 'hardware', targetId: item.assetModelId, model, licence: null, missing: !model };
  }
  return { kind: 'none', targetId: null, model: null, licence: null, missing: false };
}

function modelLabel(model) {
  if (!model) return '';
  return model.manufacturer ? `${model.manufacturer} ${model.name}` : model.name;
}

function licenceLabel(licence) {
  if (!licence) return '';
  const product = licence.product || licence.id;
  // A product that already leads with its vendor is not prefixed with it again:
  // the Figma licence read "Figma Figma Organization".
  if (!licence.vendor || String(product).toLowerCase().startsWith(licence.vendor.toLowerCase())) return product;
  return `${licence.vendor} ${product}`;
}

/**
 * Seats spare, derived from `allocations` exactly as the assets screen derives
 * them — never stored, so the two cannot disagree. Null for a site licence or
 * one with no seat count, where "spare" means nothing.
 */
function seatPosition(licence) {
  if (!licence || licence.licenseModel === 'site' || licence.seatsOwned == null) return null;
  const used = (licence.allocations || []).reduce((n, al) => n + (al.seats || 1), 0);
  return { used, owned: licence.seatsOwned, spare: licence.seatsOwned - used };
}

function seatLabel(position) {
  if (!position) return null;
  if (position.spare < 0) return `${Math.abs(position.spare)} over ${position.owned}`;
  return `${position.spare} spare of ${position.owned}`;
}

function seatAccent(position) {
  if (!position) return 'gray';
  if (position.spare < 0) return 'red';
  if (position.spare === 0) return 'amber';
  return 'lime';
}

/** Group items by what they provision, in FULFIL_KINDS order, dropping empties. */
function groupByFulfilment(items, resolve) {
  return FULFIL_KINDS.map(kind => ({
    kind,
    items: (items || []).filter(i => resolve(i).kind === kind.value),
  })).filter(g => g.items.length > 0);
}

/* ==================================================================== *
 * The old addresses
 * ==================================================================== */

/**
 * Where an old `#/servicecatalog…` address lives now.
 *
 *   #/servicecatalog                  → #/catalog/services
 *   #/servicecatalog/items            → #/catalog/services
 *   #/servicecatalog/fulfilment       → #/catalog/services?view=provisions
 *   #/servicecatalog/categories       → #/catalog/services?view=categories
 *   #/servicecatalog/<view>/<itemId>  → …?card=serviceitem:<itemId>
 *   #/servicecatalog/<itemId>         → …?card=serviceitem:<itemId>
 *
 * The last one is what global search wrote: the id sat where this module read a
 * view, so the list showed and nothing opened. Any query on the old address is
 * carried, so a card already named there still opens.
 */
function legacyAddress(r, items) {
  const OLD_VIEW = { items: 'items', fulfilment: 'provisions', provisions: 'provisions', categories: 'categories' };
  const params = { ...(r.params || {}) };
  const isItem = (id) => !!id && (items || []).some(i => i.id === id);
  const view = OLD_VIEW[r.sub] || null;
  if (view && view !== 'items') params.view = view;
  const itemId = isItem(r.id) ? r.id : (!view && isItem(r.sub) ? r.sub : null);
  if (itemId && !params.card) params.card = `serviceitem:${itemId}`;
  return catalogHref('services', null, params);
}

/**
 * The module that used to be here. It forwards and draws nothing of its own —
 * replacing the address rather than pushing one, so the Back button does not
 * land on a page whose only act is to bounce you forward again.
 */
export default function ServiceCatalog({ route }) {
  const liveRoute = useRoute();
  const r = route || liveRoute;
  const items = useStore(s => s.serviceItems);
  const target = legacyAddress(r, items);

  useEffect(() => {
    if (r.section === 'servicecatalog') window.location.replace(target);
  }, [r.section, target]);

  // Seen only if the browser refuses the redirect: say where it went.
  return (
    <div className="flex-1 flex items-center justify-center">
      <EmptyState
        icon={ShoppingCart}
        title="The service catalog is now Services"
        hint="It is the second menu of Products & Services."
        action={<Button variant="solid" accent={ITEM_HUE} onClick={() => navigate('catalog', 'services')}>Open Services</Button>}
      />
    </div>
  );
}

/* ==================================================================== *
 * SERVICES — the page under the Products & Services menu
 * ==================================================================== */

export function ServicesPanel({ route, menu }) {
  const liveRoute = useRoute();
  const r = route || liveRoute;

  const categories = useStore(s => s.serviceCategories);
  const items = useStore(s => s.serviceItems);
  const queues = useStore(s => s.queues);
  const subforms = useStore(s => s.subforms);
  const policies = useStore(s => s.approvalPolicies);
  const assetModels = useStore(s => s.assetModels);
  const assets = useStore(s => s.assets);

  /* The view is in the address, so a reload or a shared link keeps it. It was
   * local state: every refresh returned to Items. */
  const view = VIEW_IDS.includes(r.params?.view) ? r.params.view : 'items';
  const setView = useCallback((next) => {
    navigate('catalog', 'services', null, next === 'items' ? undefined : { view: next });
  }, []);

  const [query, setQuery] = useState('');
  // Multi-select, because "hardware or software" and "draft or internal" are
  // ordinary questions here and a single-select dropdown cannot express either.
  const [filters, setFilters] = useState({});

  const [creatingItem, setCreatingItem] = useState(null);       // { categoryId } — a new item's name and shelf
  const [editingCategory, setEditingCategory] = useState(null); // { category } | { category: null }
  const [confirming, setConfirming] = useState(null);           // { kind, record }

  const list = items || [];
  const cats = categories || [];

  // Software targets are asset rows, not their own collection.
  const licences = useMemo(() => (assets || []).filter(a => a.kind === 'software'), [assets]);
  const resolve = useCallback(
    (item) => fulfilmentOf(item, subforms, assetModels, licences),
    [subforms, assetModels, licences],
  );
  const itemsView = view !== 'categories';

  const totals = useMemo(() => {
    const published = list.filter(i => i.status === 'published');
    return {
      published: published.length,
      drafts: list.length - published.length,
      approvals: published.filter(i => !!i.approvalPolicyId).length,
      monthly: Math.round(published.reduce((sum, i) => sum + monthlyEquivalent(i), 0)),
    };
  }, [list]);

  /**
   * Filter options carry counts over the WHOLE collection, never the filtered
   * view — counting the view makes options appear to vanish as you work.
   */
  const FILTER_DEFS = useMemo(() => {
    const byCategory = optionCounts(list, i => i.categoryId);
    const byAudience = optionCounts(list, audiencesOf);
    const byStatus = optionCounts(list, i => i.status || 'draft');
    const byFulfilment = optionCounts(list, i => resolve(i).kind);
    const byApproval = optionCounts(list, approvalOf);
    return [
      {
        id: 'category', label: 'Category', icon: Folder,
        options: sortCategories(cats).map(c => ({
          value: c.id, label: c.name, count: byCategory.get(c.id) || 0,
        })),
      },
      {
        id: 'fulfils', label: 'Provisions', icon: Boxes,
        options: FULFIL_KINDS.map(o => ({
          value: o.value, label: o.label, count: byFulfilment.get(o.value) || 0,
        })),
      },
      {
        id: 'audience', label: 'Audience', icon: Users,
        options: AUDIENCE_TILES.map(o => ({
          value: o.value, label: o.label, count: byAudience.get(o.value) || 0,
        })),
      },
      {
        id: 'status', label: 'Status', icon: BadgeCheck,
        options: STATUS_TILES.map(o => ({
          value: o.value, label: o.label, count: byStatus.get(o.value) || 0,
        })),
      },
      {
        id: 'approval', label: 'Approval', icon: Stamp,
        options: [
          { value: 'required', label: 'Needs approval', count: byApproval.get('required') || 0 },
          { value: 'none', label: 'No approval', count: byApproval.get('none') || 0 },
        ],
      },
    ];
  }, [list, cats, resolve]);

  const filtered = useMemo(() => list.filter(i => (
    matchesQuery(i, query)
    && passes(filters.category, i.categoryId)
    && passes(filters.fulfils, resolve(i).kind)
    && passes(filters.audience, audiencesOf(i))
    && passes(filters.status, i.status || 'draft')
    && passes(filters.approval, approvalOf(i))
  )), [list, query, filters, resolve]);

  const shownCats = useMemo(
    () => sortCategories(cats).filter(c => matchesQuery(c, query)),
    [cats, query],
  );

  const groups = useMemo(() => groupByCategory(filtered, cats), [filtered, cats]);
  const fulfilGroups = useMemo(() => groupByFulfilment(filtered, resolve), [filtered, resolve]);

  const activeFilters = countActive(filters);
  const clearFilters = useCallback(() => { setFilters({}); setQuery(''); }, []);
  const filtering = itemsView && (!!query.trim() || activeFilters > 0);

  /** How many orderable things actually hand something over. */
  const targeted = useMemo(
    () => list.filter(i => resolve(i).kind !== 'none').length,
    [list, resolve],
  );

  /* THE TILES ARE THE FILTERS, SPELLED AS NUMBERS. Each one sets exactly the
   * filter that makes the list show the count on its face, and lights while
   * that is what the list is showing. They used to be buttons that did nothing. */
  const only = (key, value) => (filters[key] || []).length === 1 && filters[key][0] === value;
  const publishedOn = only('status', 'published') && !(filters.approval || []).length;
  const approvalOn = only('status', 'published') && only('approval', 'required');
  const showPublished = () => setFilters(f => (
    publishedOn ? { ...f, status: [] } : { ...f, status: ['published'], approval: [] }
  ));
  const showApprovals = () => setFilters(f => (
    approvalOn ? { ...f, status: [], approval: [] } : { ...f, status: ['published'], approval: ['required'] }
  ));

  /* ---------- writes ---------- */

  /** A new item is a DRAFT with a name and a shelf. Everything else is edited on its card. */
  const createItem = useCallback(({ name, categoryId }) => {
    const record = { ...blankItem(categoryId, sortCategories(cats)), id: uid('svc'), name: name.trim() };
    addTo('serviceItems', record);
    setCreatingItem(null);
    openCard('serviceitem', record.id);
  }, [cats]);

  const saveCategory = useCallback((draft) => {
    const record = {
      id: draft.id || uid('svc-cat'),
      name: draft.name.trim(),
      description: draft.description.trim(),
      icon: draft.icon || 'Folder',
      audience: draft.audience || 'internal',
      order: Number.isFinite(Number(draft.order))
        ? Number(draft.order)
        : (cats.reduce((max, c) => Math.max(max, c.order ?? 0), 0) + 1),
    };
    if (draft.id) patchIn('serviceCategories', draft.id, record);
    else addTo('serviceCategories', record);
    setEditingCategory(null);
  }, [cats]);

  /**
   * Reorder by moving the record one place in the sorted list and renumbering
   * from zero. Swapping the two `order` values looks equivalent and is not: two
   * categories seeded with the same order (or none at all) swap to themselves,
   * and the arrow reports a move that did not happen. Renumbering makes the
   * positions distinct, so the next press always moves.
   *
   * Categories keep their ids, so nothing that points at a category is
   * disturbed by a move.
   */
  const moveCategory = useCallback((id, direction) => {
    const ordered = sortCategories(cats);
    const index = ordered.findIndex(c => c.id === id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= ordered.length) return;
    const [moved] = ordered.splice(index, 1);
    ordered.splice(next, 0, moved);
    ordered.forEach((c, position) => {
      if (c.order !== position) patchIn('serviceCategories', c.id, { order: position });
    });
  }, [cats]);

  const removeRecord = useCallback((pending) => {
    if (!pending?.record) return;
    deleteRecord(pending.kind === 'category' ? 'servicecategory' : 'serviceitem', pending.record.id);
    setConfirming(null);
  }, []);

  /** A category leads to its items: the Items view, narrowed to that shelf. */
  const showCategoryItems = useCallback((categoryId) => {
    setEditingCategory(null);
    setQuery('');
    setFilters({ category: [categoryId] });
    setView('items');
  }, [setView]);

  const bare = cats.length === 0 && list.length === 0;
  const newItem = (categoryId) => setCreatingItem({ categoryId: categoryId || (filters.category || [])[0] || '' });

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* The same module as the tree next door — same tile, same title, same
          menu — because it is one nav item now. What differs is the list. */}
      <ModuleHeader
        icon={Package}
        module="catalog"
        accent={CATEGORY_HUE}
        title="Products & Services"
        /* The subtitle always tells the truth about what is on screen: the
         * resting label when nothing narrows the list, "9 of 24 shown" when
         * something does. */
        subtitle={view === 'categories'
          ? subsetLabel(
            shownCats.length,
            cats.length,
            plural(cats.length, 'service category', 'service categories'),
          )
          : view === 'provisions'
            ? subsetLabel(
              filtered.length,
              list.length,
              `${targeted} of ${plural(list.length, 'service', 'services')} provision something`,
            )
            : subsetLabel(
              filtered.length,
              list.length,
              `${plural(list.length, 'orderable service', 'orderable services')} · ${totals.drafts} in draft`,
            )}
        /* The centred control is the module's ONE menu — Products · Services ·
         * Release. This page's own Items / Provisions / Categories switch is a
         * way of drawing the list, so it sits in the filter row below. */
        nav={menu}
        primary={
          view === 'categories'
            ? (
              <Button variant="grad" module="catalog" icon={Plus} onClick={() => setEditingCategory({ category: null })}>
                New category
              </Button>
            )
            : (
              <Button variant="grad" module="catalog" icon={Plus} onClick={() => newItem('')}>
                New service item
              </Button>
            )
        }
        filterBar={
          <FilterBar
            accent={CATEGORY_HUE}
            /* The filters narrow the ITEM list, so they are offered only on the
             * views they act on — a control that changes nothing on the screen
             * in front of you is worse than no control. The search field is on
             * every view, which is why the band itself is never conditional. */
            filters={itemsView ? FILTER_DEFS : []}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <>
                <ViewSwitcher inline items={VIEWS} value={view} onChange={setView} className="flex-shrink-0" />
                {/* Names its own scope, so it can never be mistaken for the
                    global field in the bar above. The scope moves with the view. */}
                <ScopedSearch
                  value={query}
                  onChange={setQuery}
                  scope={view === 'categories'
                    ? plural(cats.length, 'service category', 'service categories')
                    : plural(list.length, 'service item', 'service items')}
                  accent={CATEGORY_HUE}
                />
              </>
            }
          />
        }
      />

      <PageBody width="max-w-6xl">
        {!bare && itemsView && (
          <div className="mb-3 flex flex-wrap gap-2">
            <Stat label="published items" value={totals.published} accent={ITEM_HUE} icon={BadgeCheck}
              active={publishedOn} onClick={showPublished} />
            <Stat label="need approval" value={totals.approvals} accent={totals.approvals ? APPROVAL_HUE : 'gray'} icon={Stamp}
              active={approvalOn} onClick={showApprovals} />
            {/* A sum of money, not a count of rows — there is no list for it to
                narrow, so it is a figure and not a button. One number over a
                catalog that prices some things monthly and some annually only
                means something if the normalisation is stated. */}
            <Figure icon={Repeat} value={money(totals.monthly)} label="recurring a month"
              title="Published items; an annual charge is divided by twelve" />
          </div>
        )}

        {bare ? (
          <EmptyState
            icon={ShoppingCart}
            title="There are no services yet"
            hint="Start with a category; items live inside one."
            action={
              <Button variant="solid" accent={CATEGORY_HUE} icon={Plus} onClick={() => setEditingCategory({ category: null })}>
                New category
              </Button>
            }
          />
        ) : view === 'categories' ? (
          <CategoriesTab
            categories={shownCats}
            items={list}
            searching={!!query.trim()}
            onEdit={(category) => setEditingCategory({ category })}
            onDelete={(category) => setConfirming({ kind: 'category', record: category })}
            onMove={moveCategory}
            onNewItem={newItem}
            onNew={() => setEditingCategory({ category: null })}
          />
        ) : view === 'provisions' ? (
          <FulfilmentTab
            groups={fulfilGroups}
            queues={queues}
            policies={policies}
            resolve={resolve}
            filtering={filtering}
            onDelete={(item) => setConfirming({ kind: 'item', record: item })}
            onNew={newItem}
            hasCategories={cats.length > 0}
          />
        ) : (
          <ItemsTab
            groups={groups}
            queues={queues}
            policies={policies}
            resolve={resolve}
            filtering={filtering}
            onDelete={(item) => setConfirming({ kind: 'item', record: item })}
            onNew={newItem}
            hasCategories={cats.length > 0}
          />
        )}
      </PageBody>

      {creatingItem && (
        <NewItemDialog
          categories={sortCategories(cats)}
          initialCategoryId={creatingItem.categoryId}
          onClose={() => setCreatingItem(null)}
          onCreate={createItem}
        />
      )}

      {editingCategory && (
        <CategoryEditor
          key={editingCategory.category?.id || 'new-category'}
          category={editingCategory.category}
          categories={cats}
          items={list}
          onClose={() => setEditingCategory(null)}
          onSave={saveCategory}
          onShowItems={showCategoryItems}
        />
      )}

      <ConfirmDelete
        open={!!confirming}
        name={confirming?.record?.name || ''}
        kind={confirming?.kind === 'category' ? 'category' : 'service item'}
        cascadeNote={cascadeNote(confirming, list)}
        onCancel={() => setConfirming(null)}
        onConfirm={() => removeRecord(confirming)}
      />
    </div>
  );
}

/** A figure that is only a figure — the look of a tile without being a button. */
function Figure({ icon: Icon, value, label, title }) {
  const { t } = useTheme();
  return (
    <span title={title} className={cx('flex items-center gap-2 px-3 py-2 rounded-xl border', t.bgCard, t.borderLight)}>
      {Icon && <Icon size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />}
      <span className={cx('text-sm font-semibold tabular-nums', t.text)}>{value}</span>
      <span className={cx('text-xs', t.textMuted)}>{label}</span>
    </span>
  );
}

function cascadeNote(pending, items) {
  if (!pending) return '';
  if (pending.kind === 'category') {
    const held = (items || []).filter(i => i.categoryId === pending.record.id).length;
    if (!held) return 'No items point at this category.';
    return `${plural(held, 'item points', 'items point')} at this category. They become uncategorized, not deleted.`;
  }
  return usedInLine(deleteImpact('serviceitem', pending.record.id)) || 'Only this item is removed.';
}

/* ==================================================================== *
 * ITEMS TAB
 * ==================================================================== */

function ItemsTab({ groups, queues, policies, resolve, filtering, onDelete, onNew, hasCategories }) {
  return (
    <>
      {groups.length === 0 ? (
        <EmptyState
          icon={filtering ? Search : ShoppingCart}
          title={filtering ? 'Nothing matches' : 'No service items yet'}
          hint={filtering
            ? 'Clear a filter or widen the audience.'
            : hasCategories
              ? undefined
              : 'Create a category first; every item lives inside one.'}
          action={hasCategories
            ? <Button variant="solid" accent={ITEM_HUE} icon={Plus} onClick={() => onNew('')}>New service item</Button>
            : null}
        />
      ) : (
        <div className="space-y-4">
          {groups.map(group => (
            <CategoryGroup
              key={group.category.id}
              category={group.category}
              items={group.items}
              queues={queues}
              policies={policies}
              resolve={resolve}
              onDelete={onDelete}
              onNew={onNew}
            />
          ))}
        </div>
      )}
    </>
  );
}

/* ==================================================================== *
 * PROVISIONS TAB — the same items, shelved by what they hand over
 * ==================================================================== */

function FulfilmentTab({ groups, queues, policies, resolve, filtering, onDelete, onNew, hasCategories }) {
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={filtering ? Search : Boxes}
        title={filtering ? 'Nothing matches' : 'No service items yet'}
        hint={filtering
          ? 'Clear a filter or widen the audience.'
          : hasCategories
            ? undefined
            : 'Create a category first; every item lives inside one.'}
        action={hasCategories
          ? <Button variant="solid" accent={ITEM_HUE} icon={Plus} onClick={() => onNew('')}>New service item</Button>
          : null}
      />
    );
  }

  return (
    <div className="space-y-4">
      {groups.map(group => (
        <FulfilmentGroup
          key={group.kind.value}
          kind={group.kind}
          items={group.items}
          queues={queues}
          policies={policies}
          resolve={resolve}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function FulfilmentGroup({ kind, items, queues, policies, resolve, onDelete }) {
  const { t } = useTheme();
  // Distinct targets, not rows: two items can order the same laptop model.
  const targets = new Set(items.map(i => resolve(i).targetId).filter(Boolean));

  return (
    <section>
      <div className="flex items-center gap-2 mb-2">
        <IconTile icon={kind.icon} accent={kind.hue} size="sm" />
        <div className="min-w-0">
          <h3 className={cx('text-sm font-semibold truncate', t.text)}>{kind.label}</h3>
          <p className={cx('text-[11px] tabular-nums', t.textMuted)}>
            {plural(items.length, 'item', 'items')}
            {targets.size ? ` · ${plural(targets.size, 'target', 'targets')}` : ''}
          </p>
        </div>
      </div>

      <div className={DENSITY.rowGap}>
        {items.map(item => (
          <ServiceItemRow
            key={item.id}
            item={item}
            queues={queues}
            policies={policies}
            fulfilment={resolve(item)}
            onDelete={onDelete}
          />
        ))}
      </div>
    </section>
  );
}

function CategoryGroup({ category, items, queues, policies, resolve, onDelete, onNew }) {
  const { t } = useTheme();
  const orphaned = category.id === UNCATEGORISED.id;
  const hue = orphaned ? 'red' : CATEGORY_HUE;
  const Glyph = iconFor(category.icon);
  const aud = audienceMeta(category.audience);
  const monthly = Math.round(items.reduce((sum, i) => sum + monthlyEquivalent(i), 0));

  return (
    <section>
      <div className="flex items-center gap-2 mb-2">
        <IconTile icon={orphaned ? AlertCircle : Glyph} accent={hue} size="sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className={cx('text-sm font-semibold truncate', t.text)}>{category.name}</h3>
            {!orphaned && <Chip accent={aud.hue} icon={aud.icon}>{aud.label}</Chip>}
          </div>
          <p className={cx('text-[11px] tabular-nums', t.textMuted)}>
            {plural(items.length, 'item', 'items')}
            {monthly > 0 ? ` · ${money(monthly)} recurring a month` : ''}
          </p>
        </div>
        <span className="flex-1" />
        {!orphaned && (
          <IconButton
            icon={Plus}
            label={`New item in ${category.name}`}
            accent={ITEM_HUE}
            onClick={() => onNew(category.id)}
          />
        )}
      </div>

      {orphaned && (
        <Banner accent="red" icon={AlertCircle} title="These items point at a category that does not exist" className="mb-2">
          Open each one and move it to a category, or delete it.
        </Banner>
      )}

      <div className={DENSITY.rowGap}>
        {items.map(item => (
          <ServiceItemRow
            key={item.id}
            item={item}
            queues={queues}
            policies={policies}
            fulfilment={resolve(item)}
            onDelete={onDelete}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * A row OPENS THE RECORD — `openCard('serviceitem', id)`, the same card from
 * this list, from search and from anything else that names a service. The page
 * no longer mounts a modal of its own, so the open card is in the address.
 */
function ServiceItemRow({ item, queues, policies, fulfilment, onDelete }) {
  const { t } = useTheme();
  const Glyph = iconFor(item.icon);
  const aud = audienceMeta(item.audience);
  const queue = (queues || []).find(q => q.id === item.fulfilmentQueueId);
  const policy = item.approvalPolicyId
    ? (policies || []).find(p => p.id === item.approvalPolicyId)
    : null;

  return (
    <ListRow
      accent={ITEM_HUE}
      icon={Glyph}
      title={item.name || item.id}
      subtitle={item.shortDescription || 'No short description.'}
      onClick={() => openCard('serviceitem', item.id)}
      meta={<StatusPill status={item.status || 'draft'} />}
      actions={
        <IconButton
          icon={Trash2}
          label="Delete this item"
          accent="red"
          onClick={(ev) => { ev.stopPropagation(); onDelete(item); }}
        />
      }
    >
      <div className="flex items-center gap-1.5 flex-wrap mt-1">
        <span className={cx('text-xs font-medium tabular-nums', t.text)}>{priceCompact(item)}</span>
        <span className={cx('inline-flex items-center gap-1 text-xs', t.textMuted)}>
          <Clock size={ICON.xs} />
          {deliveryCompact(item.deliveryDays)}
        </span>

        {/* A queue owns its hue, so the colour means the same thing here as it
            does in Business Rules and the workspace. */}
        {queue ? (
          <Chip accent={queue.hue || QUEUE_HUE} icon={Inbox} title={`Fulfilled by ${queue.name}`}>
            {queue.name}
          </Chip>
        ) : (
          <Chip accent="amber" icon={AlertCircle} title="No fulfillment queue — nobody owns this work">
            No fulfillment queue
          </Chip>
        )}

        <FulfilChips fulfilment={fulfilment} />

        {item.approvalPolicyId && (
          policy
            ? (
              <Chip accent={APPROVAL_HUE} icon={Stamp} title={`Approval required — ${policy.name}`}>
                {policy.name}
              </Chip>
            )
            : (
              <Chip accent="red" icon={AlertCircle} title={`Policy ${item.approvalPolicyId} not found`}>
                Policy not found
              </Chip>
            )
        )}

        <Chip accent={aud.hue} icon={aud.icon}>{aud.label}</Chip>
        {item.popular && <Chip accent="amber" icon={Star}>Popular</Chip>}
      </div>
    </ListRow>
  );
}

/**
 * What ordering hands over, on the row: the model, or the licence and where it
 * stands on seats. An item with no target renders nothing here — it is a
 * service request all the same, and an absence is not a state worth a chip.
 */
function FulfilChips({ fulfilment }) {
  if (!fulfilment || fulfilment.kind === 'none') return null;

  if (fulfilment.missing) {
    return (
      <Chip accent="red" icon={AlertCircle} title={`${fulfilment.targetId} is not in the assets list`}>
        Target not found
      </Chip>
    );
  }

  if (fulfilment.kind === 'hardware') {
    return (
      <Chip accent={ASSET_HUE} icon={Monitor} title="Ordering provisions this model">
        {modelLabel(fulfilment.model)}
      </Chip>
    );
  }

  const seats = seatPosition(fulfilment.licence);
  const label = seatLabel(seats);
  return (
    <>
      <Chip accent={LICENCE_HUE} icon={Key} title="Ordering provisions a seat on this license">
        {licenceLabel(fulfilment.licence)}
      </Chip>
      {label && (
        <Chip accent={seatAccent(seats)} icon={Users} title="Seats owned against seats allocated">
          {label}
        </Chip>
      )}
    </>
  );
}

/* ==================================================================== *
 * CATEGORIES TAB
 * ==================================================================== */

function CategoriesTab({ categories, items, searching, onEdit, onDelete, onMove, onNewItem, onNew }) {
  if (!categories.length) {
    return (
      <EmptyState
        icon={searching ? Search : Folder}
        title={searching ? 'No category matches' : 'No categories yet'}
        hint={searching
          ? 'Clear the search to see every category.'
          : undefined}
        action={searching
          ? null
          : <Button variant="solid" accent={CATEGORY_HUE} icon={Plus} onClick={onNew}>New category</Button>}
      />
    );
  }

  return (
    <div className={DENSITY.rowGap}>
      {/* Reordering is hidden while a search narrows the list: the arrows move a
          shelf one place in the REAL order, and next to a filtered list they
          would appear to jump it past rows that are merely hidden. */}
      {categories.map((category, index) => (
        <CategoryRow
          key={category.id}
          category={category}
          held={items.filter(i => i.categoryId === category.id)}
          reorderable={!searching}
          first={index === 0}
          last={index === categories.length - 1}
          onEdit={onEdit}
          onDelete={onDelete}
          onMove={onMove}
          onNewItem={onNewItem}
        />
      ))}
    </div>
  );
}

function CategoryRow({ category, held, reorderable, first, last, onEdit, onDelete, onMove, onNewItem }) {
  const { t } = useTheme();
  const Glyph = iconFor(category.icon);
  const aud = audienceMeta(category.audience);
  const published = held.filter(i => i.status === 'published').length;

  return (
    <ListRow
      accent={CATEGORY_HUE}
      icon={Glyph}
      title={category.name || category.id}
      subtitle={category.description || 'No description.'}
      onClick={() => onEdit(category)}
      meta={
        <>
          <span className={cx('text-xs tabular-nums', t.textMuted)}>
            {plural(held.length, 'item', 'items')} · {published} published
          </span>
          <Chip accent={aud.hue} icon={aud.icon}>{aud.label}</Chip>
          {reorderable && (
            <>
              <IconButton
                icon={ArrowUp}
                label="Move up"
                disabled={first}
                className={first ? 'opacity-30 pointer-events-none' : undefined}
                onClick={(ev) => { ev.stopPropagation(); onMove(category.id, -1); }}
              />
              <IconButton
                icon={ArrowDown}
                label="Move down"
                disabled={last}
                className={last ? 'opacity-30 pointer-events-none' : undefined}
                onClick={(ev) => { ev.stopPropagation(); onMove(category.id, 1); }}
              />
            </>
          )}
        </>
      }
      actions={
        <>
          <IconButton
            icon={Plus}
            label={`New item in ${category.name}`}
            accent={ITEM_HUE}
            onClick={(ev) => { ev.stopPropagation(); onNewItem(category.id); }}
          />
          <IconButton
            icon={Pencil}
            label="Edit this category"
            onClick={(ev) => { ev.stopPropagation(); onEdit(category); }}
          />
          <IconButton
            icon={Trash2}
            label="Delete this category"
            accent="red"
            onClick={(ev) => { ev.stopPropagation(); onDelete(category); }}
          />
        </>
      }
    >
      {/* Chips carry VALUES: the item names themselves, with an overflow badge.
          The count lives in the meta text, where a number belongs. */}
      <div className="mt-1">
        <ChipGroup
          accent={ITEM_HUE}
          icon={ShoppingCart}
          max={3}
          items={held}
          render={(i) => i.name || i.id}
          empty={<Chip accent="gray">No items yet</Chip>}
        />
      </div>
    </ListRow>
  );
}

/* ==================================================================== *
 * NEW SERVICE ITEM
 *
 * Two answers make the record real: what it is called and which shelf it sits
 * on. It is created as a DRAFT — nobody can order it — and its card opens at
 * once, where everything else about it is read and edited in place.
 * ==================================================================== */

function blankItem(categoryId, categories) {
  return {
    id: null,
    categoryId: categoryId || categories[0]?.id || '',
    name: '',
    shortDescription: '',
    description: '',
    icon: 'Package',
    audience: 'internal',
    subformId: '',
    knowledgeIds: [],
    approvalPolicyId: null,
    fulfilmentQueueId: '',
    price: null,
    recurringPrice: null,
    recurrence: null,
    deliveryDays: 3,
    assetModelId: null,
    popular: false,
    status: 'draft',
  };
}

function NewItemDialog({ categories, initialCategoryId, onClose, onCreate }) {
  const { t } = useTheme();
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(initialCategoryId || categories[0]?.id || '');
  const ready = name.trim().length > 0 && !!categoryId;
  const submit = () => { if (ready) onCreate({ name, categoryId }); };

  return (
    <Modal
      open
      onClose={onClose}
      accent={ITEM_HUE}
      icon={Package}
      size="modalMd"
      title="New service item"
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            {!name.trim() ? 'A name is required.' : !categoryId ? 'Pick a category.' : 'Created as a draft. Its card opens next.'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="solid" accent={ITEM_HUE} icon={Plus} disabled={!ready} onClick={submit}>Create item</Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required>
          <Input
            autoFocus
            accent={ITEM_HUE}
            value={name}
            placeholder="e.g. New laptop"
            onChange={(ev) => setName(ev.target.value)}
            onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submit(); } }}
          />
        </Field>
        <Field label="Category" required hint={categories.length ? undefined : 'No categories exist yet — create one first.'}>
          <Select
            accent={CATEGORY_HUE}
            value={categoryId}
            onChange={(ev) => setCategoryId(ev.target.value)}
            placeholder="Choose a category…"
            options={categories.map(c => ({ value: c.id, label: c.name }))}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * THE SERVICE ITEM IS A POP-UP CARD — `openCard('serviceitem', id)`
 *
 * It was an edit form: six panels of inputs, the request form fourth and the
 * knowledge fifth, and neither of them a link. An admin opening "New laptop"
 * to see what it asks and what it tells people had to read a select box.
 *
 * It is READ-FIRST now, in the ticket card's anatomy — a tinted header, a strip
 * of state and the pills that change it, stacked blocks, one decision in the
 * footer — and it leads with WHAT IS ATTACHED, in the order the model says it:
 *
 *   the request form          the one thing without which nobody can order it
 *   before you order          the knowledge atoms a requester should read first
 *   who fulfils it            the queue, and the approval policy if there is one
 *   what it hands over        the asset model or licence that ordering provisions
 *   price and delivery        the sentence the portal will print
 *   what the requester reads  name, descriptions, icon
 *
 * Every record it names is a row that opens that record's card over this page:
 * the form, each atom, the queue, the policy, the licence. Nothing navigates.
 *
 * EDITING IS IN PLACE AND WRITES AT ONCE. There is no draft and no Save: a pill
 * changes one property, a block's Edit turns its sentence into its fields, and
 * each change lands in the store as it is made — which is also what closes the
 * old fault where an atom written from an unsaved editor outlived the Cancel as
 * an orphan. A link made here is made.
 *
 * NEVER A SILENT DEFAULT. Two fallbacks in this domain are load-bearing and both
 * are stated on the card rather than assumed: an item with no approval policy
 * is fulfilled without sign-off, and an item with no queue lands in General.
 * ==================================================================== */

export function ServiceItemCard({ id, onClose }) {
  const items = useStore(s => s.serviceItems);
  const item = (items || []).find(i => i.id === id) || null;
  if (!item) return <CardMissing kind="serviceitem" id={id} />;
  return <ServiceItemRecord item={item} onClose={onClose} />;
}

function ServiceItemRecord({ item, onClose }) {
  const { t } = useTheme();
  const categories = useStore(s => s.serviceCategories);
  const queues = useStore(s => s.queues);
  const subforms = useStore(s => s.subforms);
  const policies = useStore(s => s.approvalPolicies);
  const assetModels = useStore(s => s.assetModels);
  const assets = useStore(s => s.assets);
  const [editing, setEditing] = useState(null);     // 'price' | 'details' | null — one block open at a time

  const patch = (fields) => patchIn('serviceItems', item.id, fields);
  const cats = sortCategories(categories || []);
  const category = cats.find(c => c.id === item.categoryId) || null;
  const aud = audienceMeta(item.audience);
  const queue = (queues || []).find(q => q.id === item.fulfilmentQueueId) || null;
  const general = (queues || []).find(q => q.id === Q.GENERAL);
  const policy = item.approvalPolicyId
    ? (policies || []).find(p => p.id === item.approvalPolicyId) || null
    : null;
  const intake = (subforms || []).find(s => s.id === item.subformId) || null;
  const licences = (assets || []).filter(a => a.kind === 'software');
  const fulfilment = fulfilmentOf(item, subforms, assetModels, licences);
  const published = item.status === 'published';
  const Glyph = iconFor(item.icon);

  /**
   * When no policy is chosen, check whether one WOULD have matched on this
   * item's price. The suggestion is offered, never applied — a threshold policy
   * silently attaching itself is exactly the behaviour this card refuses.
   */
  const wouldMatch = !item.approvalPolicyId && hasCharge(item.price)
    ? matchingPolicies(policies, { answers: { amount: Number(item.price) } })
    : [];

  const toggleEdit = (block) => setEditing(now => (now === block ? null : block));
  const editButton = (block, label) => (
    <Button
      variant={editing === block ? 'solid' : 'outline'} accent={ITEM_HUE} size="sm"
      icon={editing === block ? Check : Pencil}
      onClick={() => toggleEdit(block)}
    >
      {editing === block ? 'Done' : label}
    </Button>
  );

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={ITEM_HUE}
      size="modalXl"
      icon={Glyph}
      title={item.name || 'Untitled service item'}
      /* The condensed top: which shelf, what it costs, how long it takes —
         what identifies the item, in the header that stays on screen. */
      subtitle={[category ? category.name : 'Uncategorized', pricePhrase(item), deliveryPhrase(item.deliveryDays)].join(' · ')}
      bodyClassName="p-0"
      footer={
        /* W17.10.12.3: Delete on the card too, with the same where-used line the list row gives. */
        <RecordFooter
          kind="service item"
          name={item.name || 'Untitled service item'}
          cascadeNote={() => cascadeNote({ kind: 'item', record: item }, null)}
          onDelete={() => { deleteRecord('serviceitem', item.id); onClose(); }}
          note={published
            ? (item.subformId ? LIVE_FOR[aud.value] : 'Published, but nobody can order it — it has no request form')
            : 'Draft — nobody can order it'}
          onClose={onClose}
          primary={
            /* ONE DECISION IN THE FOOTER: is it on offer or not. */
            published ? (
              <Button variant="outline" accent={ITEM_HUE} icon={EyeOff} onClick={() => patch({ status: 'draft' })}>
                Unpublish
              </Button>
            ) : (
              <Button variant="grad" module="catalog" icon={BadgeCheck} onClick={() => patch({ status: 'published' })}>
                Publish
              </Button>
            )
          }
        />
      }
    >
      {/* ---------- 1 · WHERE IT STANDS ---------- */}
      <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>
        <div className="flex items-center gap-2 flex-wrap">
          <StatusPill status={item.status || 'draft'} />
          {/* D25: audience and category are each shown once, as the dropdown
              that changes them — no chip above a "Change audience" pill. */}
          <TilePicker
            label="Audience"
            valueName="Audience"
            icon={Users}
            value={item.audience || 'internal'}
            onChange={(v) => patch({ audience: v })}
            columns={3}
            accent={ITEM_HUE}
            width="w-80"
            options={AUDIENCE_TILES.map(a => ({ ...a, pillHue: a.accent }))}
          />
          <TilePicker
            label="Category"
            valueName="Category"
            emptyLabel="Choose a category"
            icon={Folder}
            value={item.categoryId}
            onChange={(v) => patch({ categoryId: v })}
            columns={2}
            accent={CATEGORY_HUE}
            width="w-80"
            options={cats.map(c => ({ value: c.id, label: c.name, icon: iconFor(c.icon), accent: CATEGORY_HUE, pillHue: CATEGORY_HUE }))}
          />
          {item.popular && <Chip accent="amber" icon={Star}>Popular</Chip>}
          {item.grantsAccess && <Chip accent="slate" icon={KeyRound}>Grants access</Chip>}
          {!item.subformId && <Chip accent="amber" icon={AlertCircle}>Cannot be ordered yet</Chip>}
          <span className={cx('ml-auto text-sm font-medium tabular-nums', t.text)}>{priceCompact(item)}</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" icon={Star} onClick={() => patch({ popular: !item.popular })}>
            {item.popular ? 'Stop featuring' : 'Feature in the portal'}
          </Button>
        </div>

        <p className={cx('text-sm', item.shortDescription ? t.textSecondary : t.textMuted)}>
          {item.shortDescription || 'No short description yet.'}
        </p>
      </div>

      {/* ---------- 2 · WHAT IT ASKS ---------- */}
      <AtomBlock
        variant="card"
        kind="form"
        single
        title="Request form"
        ids={item.subformId ? [item.subformId] : []}
        ownerName={item.name}
        audience={item.audience || 'internal'}
        raises="service_request"
        emptyTitle="No request form. Without one, nobody can order this."
        onAttach={(formId) => patch({ subformId: formId })}
        onDetach={() => patch({ subformId: '' })}
      />

      {/* ---------- 3 · WHAT TO READ FIRST ---------- */}
      <AtomBlock
        variant="card"
        kind="knowledge"
        title="Before you order"
        ids={item.knowledgeIds || []}
        ownerName={item.name}
        audience={item.audience || 'internal'}
        emptyTitle="Nothing to read first."
        onAttach={(kbId) => patchIn('serviceItems', item.id, (cur) => (
          (cur.knowledgeIds || []).includes(kbId) ? {} : { knowledgeIds: [...(cur.knowledgeIds || []), kbId] }
        ))}
        onDetach={(kbId) => patchIn('serviceItems', item.id, (cur) => ({
          knowledgeIds: (cur.knowledgeIds || []).filter(x => x !== kbId),
        }))}
      />

      {/* ---------- 4 · WHO FULFILS IT ---------- */}
      <div className={cx('px-5 py-4 border-b space-y-3', t.border)}>
        <BlockHead
          label="Fulfillment"
          note={policy ? 'Signed off, then delivered' : 'Delivered as soon as it is requested'}
          action={
            <div className="flex items-center gap-2">
              <OptionPicker
                label="Fulfillment queue"
                pillLabel={item.fulfilmentQueueId ? 'Change queue' : 'Choose a queue'}
                icon={Inbox}
                value={item.fulfilmentQueueId || ''}
                onChange={(v) => patch({ fulfilmentQueueId: v })}
                options={(queues || []).map(q => ({ value: q.id, label: q.name, hint: q.description || q.inbox || '' }))}
              />
              <OptionPicker
                label="Approval policy"
                pillLabel={item.approvalPolicyId ? 'Change approval' : 'Require approval'}
                icon={Stamp}
                value={item.approvalPolicyId || ''}
                onChange={(v) => patch({ approvalPolicyId: v || null })}
                none={{ label: 'No approval', hint: 'Fulfill as soon as it is requested' }}
                options={(policies || []).map(p => ({ value: p.id, label: p.name, hint: p.description || '' }))}
              />
            </div>
          }
        />

        <div className={cx('rounded-xl border divide-y px-2', t.bgCard, t.borderLight, t.divideSoft)}>
          {queue ? (
            <LinkRow
              kind="queue" id={queue.id} icon={Inbox} accent={queue.hue || QUEUE_HUE}
              title={queue.name}
              subtitle={queue.description || 'The team that owns delivering this'}
              meta={<Chip accent={queue.hue || QUEUE_HUE} icon={Inbox}>Fulfillment queue</Chip>}
            />
          ) : item.fulfilmentQueueId ? (
            <LinkRow missing icon={AlertCircle} title="That queue no longer exists"
              subtitle={`This item points at ${item.fulfilmentQueueId}. Choose a real queue.`} />
          ) : (
            <LinkRow icon={Inbox} accent="amber" title="No queue owns this yet"
              subtitle={`Orders land in ${labelOf(general, 'General')} until a queue is chosen.`} />
          )}

          {policy ? (
            <LinkRow
              kind="policy" id={policy.id} icon={Stamp} accent={APPROVAL_HUE}
              title={policy.name}
              subtitle={`Applies when ${summarize(policy.appliesWhen)} · ${plural((policy.stages || []).length, 'stage', 'stages')}`}
              meta={<Chip accent={APPROVAL_HUE} icon={Stamp}>Approval policy</Chip>}
            />
          ) : item.approvalPolicyId ? (
            <LinkRow missing icon={AlertCircle} title="That approval policy no longer exists"
              subtitle={`This item points at ${item.approvalPolicyId}. Choose a real policy, or none.`} />
          ) : (
            <LinkRow icon={Stamp} accent="blue" title="No sign-off"
              subtitle="This is fulfilled as soon as it is requested." />
          )}
        </div>

        {wouldMatch.length > 0 && (
          <Banner accent="amber" icon={AlertCircle} title="A policy exists that matches this price">
            <span className="flex items-center gap-2 flex-wrap mt-1">
              {wouldMatch.slice(0, 3).map(p => (
                <Button key={p.id} variant="soft" accent={APPROVAL_HUE} size="xs" icon={Stamp}
                  onClick={() => patch({ approvalPolicyId: p.id })}>
                  {`Use ${p.name}`}
                </Button>
              ))}
            </span>
          </Banner>
        )}
      </div>

      {/* ---------- 5 · WHAT IT HANDS OVER ---------- */}
      <div className={cx('px-5 py-4 border-b space-y-3', t.border)}>
        <BlockHead
          label="Provisions"
          note={fulfilment.kind === 'none'
            ? 'Ordering this creates no asset record'
            : intake?.fulfils ? 'Declared by the request form' : 'Declared on this item'}
          action={
            <OptionPicker
              label="Asset model"
              pillLabel={item.assetModelId ? 'Change model' : 'Set a model'}
              icon={Server}
              value={item.assetModelId || ''}
              onChange={(v) => patch({ assetModelId: v || null })}
              none={{ label: 'No model', hint: 'Ordering this creates no asset record' }}
              options={(assetModels || []).map(m => ({ value: m.id, label: modelLabel(m), hint: m.category || '' }))}
            />
          }
        />
        {fulfilment.kind === 'none' ? (
          <p className={cx('text-sm', t.textMuted)}>
            Nothing to provision — a service request all the same.
          </p>
        ) : (
          <div className={cx('rounded-xl border divide-y px-2', t.bgCard, t.borderLight, t.divideSoft)}>
            {fulfilment.missing ? (
              <LinkRow missing icon={AlertCircle} title="Target not found"
                subtitle={`${fulfilment.targetId} is not in the assets list.`} />
            ) : fulfilment.kind === 'software' ? (
              <LinkRow
                kind="asset" id={fulfilment.licence.id} icon={Key} accent={LICENCE_HUE}
                title={licenceLabel(fulfilment.licence)}
                subtitle="Ordering provisions a seat on this license"
                meta={seatLabel(seatPosition(fulfilment.licence))
                  ? <Chip accent={seatAccent(seatPosition(fulfilment.licence))} icon={Users}>{seatLabel(seatPosition(fulfilment.licence))}</Chip>
                  : null}
              />
            ) : (
              <LinkRow
                icon={Monitor} accent={ASSET_HUE}
                title={modelLabel(fulfilment.model)}
                subtitle={[
                  'Ordering creates a unit of this model',
                  hasCharge(fulfilment.model.defaults?.cost) ? `list ${money(fulfilment.model.defaults.cost)}` : null,
                ].filter(Boolean).join(' · ')}
                meta={fulfilment.model.category ? <Chip accent={ASSET_HUE} icon={Package}>{fulfilment.model.category}</Chip> : null}
              />
            )}
          </div>
        )}
        {intake?.fulfils && item.assetModelId && intake.fulfils.modelId !== item.assetModelId && (
          <p className={cx('text-[11px]', t.textMuted)}>
            The request form names its own target, and the form is what the portal reads. The model set on this item is a fallback.
          </p>
        )}
      </div>

      {/* ---------- 6 · PRICE AND DELIVERY ---------- */}
      <div className={cx('@container px-5 py-4 border-b space-y-3', t.border)}>
        <BlockHead label="Price and delivery" note="What the portal will say" action={editButton('price', 'Edit price')} />
        <p className={cx('text-sm', t.text)}>{commercialLine(item)}</p>
        {editing === 'price' && <PriceFields item={item} onPatch={patch} />}
      </div>

      {/* ---------- 7 · WHAT THE REQUESTER READS ---------- */}
      <div className={cx('px-5 py-4 border-b space-y-3', t.border)}>
        <BlockHead label="What the requester reads" note="Shown on the request screen, under the name" action={editButton('details', 'Edit details')} />
        {editing === 'details' ? (
          <DetailFields item={item} onPatch={patch} />
        ) : (
          <p className={cx('text-sm leading-relaxed whitespace-pre-wrap', item.description ? t.textSecondary : t.textMuted)}>
            {item.description || 'No full description yet.'}
          </p>
        )}
      </div>

      {/* ---------- 8 · WHAT PEOPLE SAID — last in the scroll (W17.9) ---------- */}
      <div className="px-5 py-4 space-y-3">
        <BlockHead label="Comments" />
        <CommentThread kind="serviceitem" id={item.id} accent={ITEM_HUE} />
      </div>
    </Modal>
  );
}

/**
 * A pill that names what it changes and opens a list of the records to choose
 * from — a queue, a policy, a model. The in-card picker, so choosing a record
 * is never a second dialog over the card. `none` adds the explicit empty choice,
 * because "no approval" is a decision and has to be sayable.
 */
function OptionPicker({ label, pillLabel, icon, value, options, onChange, none }) {
  const [open, setOpen] = useState(false);
  const pick = (v) => { onChange(v); setOpen(false); };
  return (
    <div className="relative">
      <FilterPill icon={icon} label={pillLabel} active={false} open={open} onClick={() => setOpen(o => !o)} />
      <Menu open={open} onClose={() => setOpen(false)} align="right" width="w-72">
        <MenuLabel>{label}</MenuLabel>
        <div className="max-h-64 overflow-auto">
          {none && <MenuItem label={none.label} hint={none.hint} selected={!value} accent={ITEM_HUE} onClick={() => pick('')} />}
          {options.map(o => (
            <MenuItem key={o.value} label={o.label} hint={o.hint} selected={value === o.value} accent={ITEM_HUE} onClick={() => pick(o.value)} />
          ))}
        </div>
      </Menu>
    </div>
  );
}

/**
 * A field that writes as you type. No Save button exists on the card, so a value
 * that waited for one would be lost to a press outside the card; this one is in
 * the store the moment it changes. `required` is the exception that proves it:
 * an empty name is never written, and the field puts the old one back on blur.
 */
function LiveField({ value, onCommit, required, multiline, ...rest }) {
  const [draft, setDraft] = useState(value ?? '');
  const focused = useRef(false);
  // Follow the record when something else changes it — but never while typing.
  useEffect(() => { if (!focused.current) setDraft(value ?? ''); }, [value]);

  const change = (ev) => {
    const next = ev.target.value;
    setDraft(next);
    if (!required || String(next).trim()) onCommit(next);
  };
  const props = {
    ...rest,
    value: draft,
    onChange: change,
    onFocus: () => { focused.current = true; },
    onBlur: () => {
      focused.current = false;
      if (required && !String(draft).trim()) setDraft(value ?? '');
    },
  };
  return multiline ? <Textarea {...props} /> : <Input {...props} />;
}

function PriceFields({ item, onPatch }) {
  const recurring = hasCharge(item.recurringPrice);
  return (
    <div className="grid grid-cols-2 @lg:grid-cols-4 gap-3">
      <Field label="One-off price" hint="Blank when there is no up-front charge.">
        <LiveField
          accent="lime" type="number" min="0" placeholder="0"
          value={item.price ?? ''}
          onCommit={(raw) => onPatch({ price: positiveOrNull(raw) })}
        />
      </Field>
      <Field label="Recurring price">
        <LiveField
          accent="lime" type="number" min="0" placeholder="0"
          value={item.recurringPrice ?? ''}
          onCommit={(raw) => {
            const value = positiveOrNull(raw);
            onPatch({ recurringPrice: value, recurrence: value == null ? null : (item.recurrence || 'monthly') });
          }}
        />
      </Field>
      <Field label="Recurrence" hint={recurring ? undefined : 'Set a recurring price first.'}>
        <Select
          accent="lime"
          value={item.recurrence || ''}
          disabled={!recurring}
          onChange={(ev) => onPatch({ recurrence: ev.target.value || null })}
          placeholder="No recurring charge"
          options={RECURRENCE_OPTIONS}
        />
      </Field>
      <Field label="Delivery" hint="Working days. Zero means same day.">
        <LiveField
          accent="lime" type="number" min="0"
          value={item.deliveryDays ?? 0}
          onCommit={(raw) => onPatch({ deliveryDays: numberOrZero(raw) })}
        />
      </Field>
    </div>
  );
}

function DetailFields({ item, onPatch }) {
  return (
    <div className="space-y-3">
      <Field label="Name" required>
        <LiveField
          autoFocus required accent={ITEM_HUE} placeholder="e.g. New laptop"
          value={item.name || ''}
          onCommit={(name) => onPatch({ name })}
        />
      </Field>
      <Field label="Short description" hint="One line, shown on the catalog card.">
        <LiveField
          accent={ITEM_HUE} placeholder="e.g. A standard-issue machine, configured and shipped to you"
          value={item.shortDescription || ''}
          onCommit={(shortDescription) => onPatch({ shortDescription })}
        />
      </Field>
      <Field label="Full description" hint="Shown on the request screen, under the name.">
        <LiveField
          multiline rows={3} accent={ITEM_HUE}
          placeholder="What is included, what is not, and anything the requester should decide before starting."
          value={item.description || ''}
          onCommit={(description) => onPatch({ description })}
        />
      </Field>
      <Field label="Icon">
        <TileGroup
          value={item.icon || 'Package'}
          onChange={(icon) => onPatch({ icon })}
          options={iconOptions(item.icon, ITEM_HUE)}
          columns={8}
        />
      </Field>
    </div>
  );
}

/** A charge, or nothing. Zero and blank are both "no charge", stored as null. */
function positiveOrNull(raw) {
  if (raw === '' || raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function numberOrZero(raw) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/* ==================================================================== *
 * CATEGORY EDITOR
 * ==================================================================== */

function blankCategory(categories) {
  return {
    id: null,
    name: '',
    description: '',
    icon: 'Folder',
    audience: 'internal',
    order: (categories || []).reduce((max, c) => Math.max(max, c.order ?? 0), 0) + 1,
  };
}

function CategoryEditor({ category, categories, items, onClose, onSave, onShowItems }) {
  const { t, a } = useTheme();
  const chip = a(ITEM_HUE);
  const [draft, setDraft] = useState(() => (
    category
      ? {
        ...blankCategory(categories),
        ...category,
        name: category.name || '',
        description: category.description || '',
        icon: category.icon || 'Folder',
        audience: category.audience || 'internal',
        order: Number.isFinite(Number(category.order)) ? Number(category.order) : 0,
      }
      : blankCategory(categories)
  ));

  const patch = (p) => setDraft(d => ({ ...d, ...p }));
  const ready = draft.name.trim().length > 0;
  const held = category ? (items || []).filter(i => i.categoryId === category.id) : [];

  return (
    <Modal
      open
      onClose={onClose}
      accent={CATEGORY_HUE}
      icon={iconFor(draft.icon)}
      size="modalMd"
      title={category ? draft.name || 'Category' : 'New category'}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            {ready ? `Position ${draft.order} · ${plural(held.length, 'item', 'items')}` : 'A name is required.'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="solid" accent={CATEGORY_HUE} disabled={!ready} onClick={() => ready && onSave(draft)}>
              {category ? 'Save category' : 'Create category'}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        {/* WHAT IS ON THIS SHELF, FIRST — and each one opens. A category used to
            lead nowhere: its row opened this form, and the item names inside it
            were chips that did nothing. */}
        {category && (
          <Card className={cx(DENSITY.cardPad, 'space-y-2')}>
            <div className="flex items-center gap-2">
              <GroupLabel>{plural(held.length, 'item on this shelf', 'items on this shelf')}</GroupLabel>
              <span className="flex-1" />
              {held.length > 0 && (
                <Button variant="soft" accent={ITEM_HUE} size="xs" icon={ShoppingCart} onClick={() => onShowItems(category.id)}>
                  Show them in the list
                </Button>
              )}
            </div>
            {held.length === 0 ? (
              <span className={cx('text-xs', t.textMuted)}>Nothing here yet.</span>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {held.map(i => (
                  <button
                    key={i.id}
                    onClick={() => { onClose(); openCard('serviceitem', i.id); }}
                    title={`Open ${i.name || i.id}`}
                    className={cx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium max-w-full',
                      chip.soft, chip.softHover, chip.fgOnSoft)}
                  >
                    <ShoppingCart size={ICON.xs} className="flex-shrink-0" />
                    <span className="truncate">{i.name || i.id}</span>
                  </button>
                ))}
              </div>
            )}
          </Card>
        )}

        <Field label="Name" required>
          <Input
            autoFocus={!category}
            accent={CATEGORY_HUE}
            value={draft.name}
            placeholder="e.g. Hardware"
            onChange={(ev) => patch({ name: ev.target.value })}
          />
        </Field>

        <Field label="Description" hint="One line under the category heading in the portal.">
          <Textarea
            accent={CATEGORY_HUE}
            rows={2}
            value={draft.description}
            placeholder="e.g. Laptops, monitors, headsets and phones — everything you can be issued."
            onChange={(ev) => patch({ description: ev.target.value })}
          />
        </Field>

        <Field label="Icon">
          <TileGroup
            value={draft.icon}
            onChange={(value) => patch({ icon: value })}
            options={iconOptions(draft.icon, CATEGORY_HUE)}
            columns={6}
          />
        </Field>

        <Field label="Audience" hint="A category that is not External is hidden from the customer portal, whatever its items say.">
          <TileGroup
            value={draft.audience}
            onChange={(value) => patch({ audience: value })}
            options={AUDIENCE_TILES}
            columns={3}
          />
        </Field>

        <Field label="Order" hint="Lower sorts first.">
          <div className="w-32">
            <Input
              accent={CATEGORY_HUE}
              type="number"
              min="0"
              value={draft.order ?? 0}
              onChange={(ev) => patch({ order: numberOrZero(ev.target.value) })}
            />
          </div>
        </Field>
      </div>
    </Modal>
  );
}
