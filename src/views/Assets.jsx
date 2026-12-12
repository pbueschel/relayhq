import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Server, Monitor, Key, MapPin, FileSignature, Laptop, Smartphone, Printer,
  Network, Tablet, HardDrive, Package, PackageOpen, ArrowRightLeft, User,
  Building2, Warehouse, Home, AlertTriangle, AlertCircle, CalendarClock,
  Scale, ChevronRight, ChevronDown, Plus, Minus, Wrench, History, ShieldCheck,
  ShieldAlert, TrendingDown, Layers, Tag, Link2, Recycle, Gauge,
  CircleDollarSign, LogOut, LogIn, Users, Boxes, Inbox, GitBranch, Check,
  Share2, Eye, EyeOff, Building, RefreshCw, Send, Hourglass, LayoutList, CheckSquare,
  PencilLine, CircleOff, Archive, LifeBuoy, ClipboardList, X,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, FLAT, CONTROL_H, CONTROL_R, useDismiss,
  Button, IconButton, IconTile, Chip, StatusPill, Avatar,
  EmptyState, Card, Panel, Section, GroupLabel, ListRow, Banner, Divider,
  TileGroup, SearchInput,
  Modal, Menu, MenuItem, MenuLabel, FilterPill,
  SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
  NoteField, Field, Input, Textarea, Select, Checkbox, ValuePill, STATUS,
} from '@/ds';
import { useStore, patchIn, addTo, getState, update, selfOrgId, uid, nowISO, NOW } from '@/store/store.js';
import { navigate, openCard, closeCard } from '@/lib/router.js';
import { deleteRecord, deleteImpact, usedInLine, refusal } from '@/lib/deleteRecord.js';
import { RecordFooter, InlinePicker } from '@/service/recordCard.jsx';
import { useMultiCompany, ownRecords } from '@/lib/tenancy.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { PersonLink } from '@/components/PersonLink.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
import { CustomFieldSlot, useCloseBlock, CloseBlockedLine } from '@/components/CustomFieldSlot.jsx';
import { offerable, isActive, statusLabel as personStatusLabel } from '@/lib/people.js';
import {
  isEnding, isRenewing, nextEndDate, coveredBy, agreementsCovering, releasePlan, releaseWords,
  supportGroupOf, supportGroupsFor, exitFormOf, visibleExitFields, missingExitAnswers,
  needsExtraction, exitAnswerLines, exitTicketDraft, auditRecordsFor, seatsHeld, RETENTION_KEY,
  renewalPlan, renewalWords, renewalLinesFor,
} from '@/lib/renewals.js';
import { PrefilledTicketModal } from '@/views/Workspace.jsx';
import { nextTicketKey } from '@/lib/servicerequest.js';
import { createTicket } from '@/lib/rules.js';
import { Q } from '@/store/seed/ids.js';
import {
  rungOf, estateRung, estateAsSeenBy, companyOf,
  dependencyIndex, impactOf,
} from '@/lib/estate.js';

/**
 * Assets — hardware, software licensing, locations and vendor contracts.
 *
 * THE IDEAS THIS MODULE IS BUILT AROUND
 *
 * 1. MODEL vs ASSET. A model is the kind of thing ("MacBook Pro 14 (M3 Pro)",
 *    Apple, laptop, 36-month warranty by default). An asset is one instance of
 *    it with its own asset tag and serial. Snipe-IT gets this right and every
 *    spreadsheet-based estate gets it wrong, which is why the same laptop ends
 *    up under four different names. A model is not a level above the list: it
 *    is a filter on it, and a way of grouping it.
 *
 * 2. USED BY vs RESPONSIBLE FOR. An asset is assigned to EITHER a person OR a
 *    place — a laptop belongs to Devon, the copy-room printer belongs to the
 *    Chicago office and to nobody in particular. Separately, somebody is
 *    RESPONSIBLE for it (`managedById`, inherited from the model unless the
 *    asset overrides it). Both are shown, always, because collapsing them is
 *    how an estate loses track of who to call.
 *
 * 3. WHOSE IT IS vs WHO SEES IT. Every unit carries one company. In the
 *    multi-company build eight of the 60 belong to clients, racked in the
 *    operator's cage under a support agreement, and what each client may see
 *    of its own kit is the Estate rung on its own row. In the single-company
 *    build (`useMultiCompany()` false) the estate is the operator's own and
 *    nothing on these screens mentions a company at all — `useEstate()` is the
 *    one place that boundary is drawn.
 *
 * 4. OWNERSHIP vs IMPACT. A configuration item is not a second collection. It
 *    is these same rows read through `dependsOnIds` — the units a unit needs to
 *    work. `src/lib/estate.js` holds every one of those derivations.
 *
 * HOW IT IS NAVIGATED (Phil, 2026-11-27 — audit R2, R3, R4)
 *
 *   #/assets/<hardware|software|locations|contracts|compliance>   the page
 *   ?card=asset:<id> · ?card=location:<id> · ?card=contract:<id>  the card
 *
 * One menu — the five tabs centred in the header — and nothing else changes
 * which list is showing. How the hardware list is DRAWN (flat, grouped, by
 * impact) is one View control in the filter row. A row opens its card with
 * `openCard`, and so does every record a card names: its contract, its site,
 * the units it needs, its catalog items, its tickets and changes. Nothing in
 * this file navigates to show a record, so the list behind a card is always
 * the list the reader opened it from.
 */

/* ------------------------------------------------------------------ *
 * Static maps
 * ------------------------------------------------------------------ */

const TABS = [
  { value: 'hardware',   label: 'Hardware',   icon: Monitor,       accent: 'cyan' },
  /* The kinds of hardware (W17.10.12): each unit names one, and a service item provisions one. */
  { value: 'models',     label: 'Models',     icon: Tag,           accent: 'cyan' },
  { value: 'software',   label: 'Software',   icon: Key,           accent: 'pink' },
  { value: 'locations',  label: 'Locations',  icon: MapPin,        accent: 'emerald' },
  { value: 'contracts',  label: 'Contracts',  icon: FileSignature, accent: 'lime' },
  { value: 'compliance', label: 'Compliance', icon: Scale,         accent: 'amber' },
];

/* What a record id in the old `#/assets/<tab>/<id>` address was. Compliance
 * never read its id segment, so it has no kind here. */
const LEGACY_KIND = { hardware: 'asset', software: 'asset', locations: 'location', contracts: 'contract', models: 'assetmodel' };

const CATEGORY = {
  laptop:  { label: 'Laptop',  plural: 'Laptops',  icon: Laptop },
  phone:   { label: 'Phone',   plural: 'Phones',   icon: Smartphone },
  monitor: { label: 'Monitor', plural: 'Monitors', icon: Monitor },
  network: { label: 'Network', plural: 'Network',  icon: Network },
  server:  { label: 'Server',  plural: 'Servers',  icon: Server },
  printer: { label: 'Printer', plural: 'Printers', icon: Printer },
  tablet:  { label: 'Tablet',  plural: 'Tablets',  icon: Tablet },
};

function categoryMeta(key) {
  return CATEGORY[key] || { label: key || 'Other', plural: 'Other', icon: HardDrive };
}

const LOCATION_TYPE = {
  region:     { label: 'Region',      icon: Layers,    accent: 'slate' },
  office:     { label: 'Office',      icon: Building2, accent: 'emerald' },
  warehouse:  { label: 'Warehouse',   icon: Warehouse, accent: 'amber' },
  datacenter: { label: 'Data center', icon: Server,    accent: 'cyan' },
  remote:     { label: 'Remote',      icon: Home,      accent: 'violet' },
};

function locationTypeMeta(key) {
  return LOCATION_TYPE[key] || { label: key || 'Site', icon: MapPin, accent: 'emerald' };
}

const CONTRACT_TYPE = {
  software_subscription: 'Software subscription',
  hardware_maintenance: 'Hardware maintenance',
  support: 'Support',
  service: 'Service',
  lease: 'Lease',
};

const LICENSE_MODEL = {
  per_seat:   { label: 'Per seat',   hint: 'One seat per named person' },
  per_device: { label: 'Per device', hint: 'One license per machine, not per person' },
  concurrent: { label: 'Concurrent', hint: 'N people may use it at the same time' },
  site:       { label: 'Site',       hint: 'Unlimited within the organization' },
};

/** How the licence is bought. Never render the raw enum — it leaks lowercase. */
const LICENSE_TERM = {
  subscription: 'Subscription',
  perpetual:    'Perpetual',
};

function licenseTerm(key) {
  return LICENSE_TERM[key] || key;
}

const ACTION = {
  received: { label: 'Received into stock', icon: PackageOpen,     hue: 'blue' },
  checkout: { label: 'Checked out',         icon: LogOut,          hue: 'emerald' },
  checkin:  { label: 'Checked in',          icon: LogIn,           hue: 'blue' },
  transfer: { label: 'Transferred',         icon: ArrowRightLeft,  hue: 'violet' },
  repair:   { label: 'Sent for repair',     icon: Wrench,          hue: 'amber' },
  retire:   { label: 'Retired',             icon: Recycle,         hue: 'gray' },
  lost:     { label: 'Reported lost',       icon: AlertTriangle,   hue: 'red' },
};

/**
 * The three ways a unit leaves service, as the card's menu offers them. Every
 * movement a person can perform writes an ACTION above, so the vocabulary the
 * history trail reads is the vocabulary this module can produce.
 *
 * `received` is not on this menu: stock arrives by CREATING a unit, and the
 * new-unit card (W17.10.12) writes it as the trail's first line.
 */
const OUT_OF_SERVICE = [
  { value: 'repair', label: 'Send for repair',  icon: Wrench,        hint: 'It comes back to whoever holds it' },
  { value: 'retire', label: 'Retire this unit', icon: Recycle,       hint: 'Final — no further movement' },
  { value: 'lost',   label: 'Report lost',      icon: AlertTriangle, hint: 'The last holder stays on record' },
];

const POSITION = {
  compliant: { label: 'Compliant',     hue: 'emerald' },
  over:      { label: 'Over-deployed', hue: 'red' },
  under:     { label: 'Under-used',    hue: 'amber' },
  site:      { label: 'Site license',  hue: 'slate' },
  /* An agreement that ended took its seats back (W17.11, R4 C). A retired
   * license holds nothing and owes nothing, so it is no finding. */
  retired:   { label: 'Retired',       hue: 'gray' },
};

/* Assignment, warranty and renewal are all MULTI-SELECT. "Unassigned or
 * shared" and "expired or expiring" are the questions an estate review actually
 * asks, and a single-select control could not express either of them. There is
 * no "all" option in any of these lists: an empty selection already means
 * everything, so an explicit one would be a second way to say nothing. */
const ASSIGNMENT_OPTIONS = [
  { value: 'person',     label: 'Assigned to a person' },
  { value: 'location',   label: 'Assigned to a place (shared)' },
  { value: 'unassigned', label: 'Unassigned' },
];

const WARRANTY_OPTIONS = [
  { value: 'expired', label: 'Warranty expired' },
  { value: 'soon',    label: 'Expiring in 90 days' },
  { value: 'covered', label: 'In warranty' },
  { value: 'unknown', label: 'No warranty on file' },
];

const RENEWAL_OPTIONS = [
  { value: 'd30',     label: 'Renews in 30 days' },
  { value: 'd90',     label: 'Renews in 90 days' },
  { value: 'expired', label: 'Renewal date passed' },
  { value: 'later',   label: 'Renews later' },
  { value: 'none',    label: 'No renewal date' },
];

/**
 * HOW THE HARDWARE LIST IS DRAWN — one control, in the filter row.
 *
 * This used to be three: a By ownership / By impact / Models switch in the page
 * body, and a Group-by row whose labels (Company, Status, Location, Model)
 * repeated the filter pills standing beside them. They were all the same kind
 * of choice — the same rows, drawn another way — so they are one list now, and
 * the bar at rest names each thing once.
 *
 * Models is not a view of its own any more. A model is a filter (the Model
 * pill) and a grouping (By model, whose group headers carry what the old
 * models grid printed on its cards).
 *
 * `company` only exists in the multi-company build.
 */
const VIEW_OPTIONS = [
  { value: 'list',     label: 'Flat list',   icon: LayoutList, hint: 'Every unit in one list' },
  { value: 'category', label: 'By category', icon: Boxes,      hint: 'Laptops, servers, network…' },
  { value: 'location', label: 'By location', icon: MapPin,     hint: 'Grouped under the site each sits at' },
  { value: 'status',   label: 'By status',   icon: Gauge,      hint: 'Deployed, in stock, in repair…' },
  { value: 'model',    label: 'By model',    icon: Tag,        hint: 'With each model’s defaults' },
  { value: 'company',  label: 'By company',  icon: Building,   hint: 'With what each company may see', multiCompany: true },
  { value: 'impact',   label: 'By impact',   icon: Share2,     hint: 'What stops when a unit does' },
];

/**
 * The renewal decision (Phil, round three R1 B).
 *
 * Three answers on every agreement: renew it as it is, renew it with changes
 * (a new end date and, where it covers seats, a new seat count — terms that take
 * effect at the renewal date), or end it, which opens the exit form. How the
 * paper renews still decides what the owner's task says: on an auto-renewing
 * agreement, ending means serving notice by the deadline; on a manual one it
 * means letting it lapse.
 *
 * `notice` and `lapse` were the answers before round three. A decision stored
 * with one of them still reads, and still ends the agreement on its end day;
 * neither is offered again.
 */
const RENEWAL_DECISION = {
  renew:         { label: 'Renew as it is',     icon: RefreshCw,  accent: 'emerald', hint: 'Same terms' },
  renew_changes: { label: 'Renew with changes', icon: PencilLine, accent: 'blue',    hint: 'New date or seats' },
  end:           { label: 'End it',             icon: CircleOff,  accent: 'red',     hint: 'Opens the exit form' },
  notice:        { label: 'Serve notice',       icon: Send,       accent: 'amber',   hint: 'Tell them it will not renew' },
  lapse:         { label: 'Let it lapse',       icon: Hourglass,  accent: 'slate',   hint: 'Do nothing and let it end' },
};

const RENEWAL_CHOICES = ['renew', 'renew_changes', 'end'].map(value => ({ value, ...RENEWAL_DECISION[value] }));

/* ------------------------------------------------------------------ *
 * Small pure helpers
 * ------------------------------------------------------------------ */

const DAY_MS = 86400000;

function daysUntil(date) {
  if (!date) return null;
  return Math.round((new Date(`${date}T00:00:00`) - NOW) / DAY_MS);
}

function fmtDate(date) {
  if (!date) return '—';
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtMoney(n) {
  if (n == null) return '—';
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function addDays(date, days) {
  /* An agreement may be entered with no end date; it has no clock rather than a crash. */
  if (!date) return null;
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function today() {
  return NOW.toISOString().slice(0, 10);
}

function byId(list, id) {
  return (list || []).find(r => r.id === id) || null;
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

function joinDots(parts) {
  return parts.filter(Boolean).join(' · ');
}

function personName(directory, id) {
  return byId(directory, id)?.name || 'Unknown person';
}

function locationName(locations, id) {
  return byId(locations, id)?.name || 'Unknown location';
}

function modelLabel(model) {
  return model ? `${model.manufacturer} ${model.name}` : 'Unknown model';
}

/** Who is RESPONSIBLE for the asset — the asset's own owner, else the model's. */
function responsibleFor(asset, model) {
  return { id: asset.managedById || model?.managedById || null, inherited: !asset.managedById };
}

function warrantyState(asset) {
  const days = daysUntil(asset.warrantyExpires);
  if (days == null) return null;
  if (days < 0) return { key: 'expired', hue: 'red', days, label: `Warranty expired ${Math.abs(days)}d ago` };
  if (days <= 90) return { key: 'soon', hue: 'amber', days, label: `Warranty ends in ${days}d` };
  return { key: 'ok', hue: 'emerald', days, label: `Warranty to ${fmtDate(asset.warrantyExpires)}` };
}

/** Warranty position as one filterable value. "Nothing on file" is a state too. */
function warrantyBucket(asset) {
  const w = warrantyState(asset);
  if (!w) return 'unknown';
  return w.key === 'expired' ? 'expired' : w.key === 'soon' ? 'soon' : 'covered';
}

/**
 * Which renewal windows a licence falls in. A licence renewing in 20 days is in
 * BOTH the 30-day and the 90-day window — these are questions a buyer asks, not
 * slots a record occupies, so one licence can answer more than one of them.
 */
function renewalBuckets(license) {
  const days = daysUntil(license.renewalDate);
  if (days == null) return ['none'];
  if (days < 0) return ['expired'];
  const out = [];
  if (days <= 30) out.push('d30');
  if (days <= 90) out.push('d90');
  return out.length ? out : ['later'];
}

/** Seats consumed. Derived from allocations — never stored, so they cannot disagree. */
function seatsUsed(license) {
  return (license.allocations || []).reduce((n, al) => n + (al.seats || 1), 0);
}

/**
 * The licence position. Under-used needs BOTH a meaningful absolute gap and a
 * meaningful proportion, otherwise every licence with a couple of spare seats
 * would shout, and the screen would stop being read.
 */
function licensePosition(license) {
  if (license.status === 'retired') return { key: 'retired', assigned: 0, owned: null, delta: 0, exposure: 0 };
  const assigned = seatsUsed(license);
  if (license.licenseModel === 'site' || license.seatsOwned == null) {
    return { key: 'site', assigned, owned: null, delta: 0, exposure: 0 };
  }
  const delta = license.seatsOwned - assigned;
  const rate = license.costPerSeat || 0;
  if (delta < 0) return { key: 'over', assigned, owned: license.seatsOwned, delta, exposure: Math.abs(delta) * rate };
  if (delta >= 3 && delta / license.seatsOwned >= 0.2) {
    return { key: 'under', assigned, owned: license.seatsOwned, delta, exposure: delta * rate };
  }
  return { key: 'compliant', assigned, owned: license.seatsOwned, delta, exposure: 0 };
}

function annualSpend(license) {
  if (license.status === 'retired') return 0;
  if (license.annualValue != null) return license.annualValue;
  if (license.seatsOwned == null || license.costPerSeat == null) return 0;
  return license.seatsOwned * license.costPerSeat;
}

/** Every descendant of a location, plus itself. */
function withDescendants(locations, id) {
  const out = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const loc of locations) {
      if (loc.parentId && out.has(loc.parentId) && !out.has(loc.id)) {
        out.add(loc.id);
        grew = true;
      }
    }
  }
  return out;
}

function childrenOf(locations, id) {
  return locations.filter(l => (l.parentId || null) === id);
}

/** Where each agreement stands against the clock: days left, and the last day notice can be served. */
function contractClock(contract) {
  const noticeBy = addDays(contract.endDate, -(contract.noticeDays || 0));
  return { days: daysUntil(contract.endDate), noticeBy, noticeDays: daysUntil(noticeBy) };
}

function statusLabel(key) {
  const map = {
    in_stock: 'In Stock', deployed: 'Deployed', in_repair: 'In Repair',
    in_transit: 'In Transit', retired: 'Retired', lost: 'Lost / Stolen',
  };
  return map[key] || key;
}

/* ------------------------------------------------------------------ *
 * The estate this build shows
 * ------------------------------------------------------------------ */

/**
 * ONE PLACE DRAWS THE COMPANY BOUNDARY.
 *
 * The page and every card read the estate through here, so a list, the count
 * above it and the card a row opens can never disagree about whose records are
 * on screen. In the single-company build that is the operator's own units,
 * licences and agreements — `ownRecords` — and the dependency graph is built
 * over the same rows, so a blast radius never counts a unit the reader cannot
 * open. With `?mc=1` it is everything, exactly as before.
 *
 * Locations are not filtered: a site is a place, not a possession.
 */
function useEstate() {
  const allAssets = useStore(s => s.assets);
  const allContracts = useStore(s => s.contracts);
  const models = useStore(s => s.assetModels);
  const locations = useStore(s => s.locations);
  const directory = useStore(s => s.directory);
  const currentUser = useStore(s => s.currentUser);
  const organizations = useStore(s => s.organizations);
  const selfId = useStore(s => s.settings?.selfOrgId) || null;
  /* How long an ended agreement's audit record is kept — Configuration › Assets. */
  const retentionYears = useStore(s => s.settings?.[RETENTION_KEY] ?? null);
  const multiCompany = useMultiCompany();

  return useMemo(() => {
    const assets = ownRecords(allAssets, multiCompany, selfId);
    const contracts = ownRecords(allContracts, multiCompany, selfId);
    return {
      assets,
      contracts,
      hardware: assets.filter(a => a.kind === 'hardware'),
      licenses: assets.filter(a => a.kind === 'software'),
      /* Built over the WHOLE estate on show, never over a filtered list: a
       * switch that has been filtered off the screen still carries the host
       * that survived the filter. */
      index: dependencyIndex(assets),
      models, locations, directory, currentUser, organizations, selfId, multiCompany, retentionYears,
    };
  }, [allAssets, allContracts, models, locations, directory, currentUser, organizations, selfId, multiCompany, retentionYears]);
}

/* ------------------------------------------------------------------ *
 * Root
 * ------------------------------------------------------------------ */

/**
 * OLD ADDRESSES STILL OPEN THE RIGHT CARD.
 *
 * A record used to be a path segment — `#/assets/hardware/ast-lt-0142` — and
 * those links are in bookmarks, in the activity feed and in other modules
 * until they are rebuilt. The second segment is only ever the menu now, so an
 * old address is REPLACED (not pushed: Back must not bounce off it) with the
 * page plus the card. `#/assets/<id>` with no menu at all is resolved from the
 * record itself.
 */
function legacyAddress(route, tab) {
  const isTab = TABS.some(x => x.value === route?.sub);
  let page = tab;
  let card = null;

  if (isTab && route.id) {
    if (LEGACY_KIND[tab]) card = `${LEGACY_KIND[tab]}:${route.id}`;
  } else if (!isTab && route?.sub) {
    const st = getState();
    const asset = byId(st.assets, route.sub);
    if (asset) { page = asset.kind === 'software' ? 'software' : 'hardware'; card = `asset:${asset.id}`; }
    else if (byId(st.locations, route.sub)) { page = 'locations'; card = `location:${route.sub}`; }
    else if (byId(st.contracts, route.sub)) { page = 'contracts'; card = `contract:${route.sub}`; }
  } else {
    return null;
  }

  const params = { ...(route.params || {}) };
  if (card && !params.card) params.card = card;
  const query = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%3A/gi, ':')}`)
    .join('&');
  return `#/assets/${page}${query ? `?${query}` : ''}`;
}

export default function Assets({ route }) {
  const estate = useEstate();
  const { hardware, licenses, locations, contracts } = estate;

  const tab = TABS.some(x => x.value === route?.sub) ? route.sub : 'hardware';

  const legacy = legacyAddress(route, tab);
  useEffect(() => {
    if (legacy) window.location.replace(legacy);
  }, [legacy]);

  /* Each count is the length of the list its tab will show — in the
   * single-company build, the operator's own. */
  const tabItems = useMemo(() => TABS.map(x => ({
    ...x,
    count: x.value === 'hardware' ? hardware.length
      : x.value === 'software' ? licenses.length
      : x.value === 'locations' ? locations.filter(l => l.type !== 'region').length
      : x.value === 'contracts' ? contracts.length
      : x.value === 'models' ? estate.models.length
      : undefined,
  })), [hardware.length, licenses.length, locations, contracts.length, estate.models.length]);

  /**
   * THE MENU — click two, and the only control that changes which list shows.
   *
   * Hardware, software, locations, contracts and the compliance report are
   * five different collections: they change WHAT you are looking at. They ride
   * CENTRED in the header's first band and each owns the filter bar below,
   * because the filters that make sense for a laptop are not the ones for a
   * licence. `navigate()` is right here and nowhere else in this file — this
   * is changing page, which is what it is for.
   *
   * `inline` matters here more than anywhere else in the app. The standalone
   * SubTabs cannot shrink — no min-w-0, no overflow, nowrap buttons — so this
   * bar was a ~641px hard floor, and below roughly a 938px viewport `main`'s
   * overflow-hidden simply cut the Compliance tab off the end with nothing to
   * say it had gone.
   */
  const tabBar = <SubTabs items={tabItems} value={tab} onChange={(v) => navigate('assets', v)} inline />;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {tab === 'hardware' && <HardwareTab estate={estate} tabs={tabBar} />}
      {tab === 'models' && <ModelsTab estate={estate} tabs={tabBar} />}
      {tab === 'software' && <SoftwareTab estate={estate} tabs={tabBar} />}
      {tab === 'locations' && <LocationsTab estate={estate} tabs={tabBar} />}
      {tab === 'contracts' && <ContractsTab estate={estate} tabs={tabBar} />}
      {tab === 'compliance' && <ComplianceTab estate={estate} tabs={tabBar} />}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Shared display pieces
 * ------------------------------------------------------------------ */

/** A definition grid. The dense fact table every card carries. */
function Facts({ items, columns = 3, children }) {
  const { t } = useTheme();
  return (
    <div className="grid gap-x-6 gap-y-2.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {items.filter(Boolean).map(item => (
        <div key={item.label} className="min-w-0">
          <GroupLabel>{item.label}</GroupLabel>
          <div className={cx('text-sm mt-0.5 flex items-center gap-1.5 flex-wrap', t.text)}>{item.value}</div>
          {item.hint && <p className={cx('text-[11px] mt-0.5', t.textMuted)}>{item.hint}</p>}
        </div>
      ))}
      {/* Custom fields placed in the facts section sit in this same grid,
          after the built-in facts (W17.12) — a bare CustomFieldSlot. */}
      {children}
    </div>
  );
}

/**
 * A CARD SECTION AND THE CUSTOM FIELDS PLACED IN IT (W17.12).
 *
 * The block itself (dependencies, catalog items, work, custody, seats…) is
 * the child; the slot follows it, last in the section. `empty:hidden` keeps a
 * block that renders nothing, with no field placed under it, from leaving a gap
 * in the card's spacing.
 */
function SlotSection({ kind, record, sectionId, collection, accent, children }) {
  return (
    <div className="empty:hidden">
      {children}
      <CustomFieldSlot kind={kind} record={record} sectionId={sectionId} accent={accent} className="mt-2"
        onChange={(patch) => patchIn(collection, record.id, patch)} />
    </div>
  );
}

/**
 * A RECORD'S NOTES, EDITABLE, WITH THEIR HISTORY (W17.9).
 *
 * Phil, 2026-12-04: "Notes should be editable, but have version history." The
 * unit's, the license's, the site's and the agreement's notes were printed as
 * read-only text. They still READ as text — the card is read-first, and a note
 * is something the reader came to see — and "Edit notes" turns them into a
 * NoteField: submitted with Save, never saved as you type. Every Save is a
 * version, and NoteHistory sits beneath, outside the toggle, listing them.
 */
function NotesField({ kind, record, collection, accent }) {
  const { t } = useTheme();
  const [editing, setEditing] = useState(false);
  const text = record.notes || '';
  return (
    <div className={cx('mt-4 pt-3 border-t', t.borderLight)}>
      <div className="flex items-center gap-2">
        <GroupLabel>Notes</GroupLabel>
        <Button variant="ghost" size="xs" className="ml-auto" onClick={() => setEditing(v => !v)}>
          {editing ? 'Stop editing' : text ? 'Edit notes' : 'Add notes'}
        </Button>
      </div>
      {editing ? (
        <NoteField className="mt-1" rows={3} accent={accent} value={text} autoFocus
          aria-label="Notes" placeholder="What anyone looking after this should know"
          onSave={(next) => { patchIn(collection, record.id, { notes: next }); setEditing(false); }}
          history={{ kind, id: record.id, field: 'notes' }} />
      ) : text ? (
        <p className={cx('text-sm mt-1 leading-relaxed whitespace-pre-line', t.textSecondary)}>{text}</p>
      ) : (
        <p className={cx('text-xs mt-1', t.textMuted)}>No notes.</p>
      )}
      <NoteHistory kind={kind} id={record.id} field="notes" className="mt-1" />
    </div>
  );
}

/**
 * WHAT PEOPLE SAID ABOUT THE RECORD — last in every card's scroll (W17.9).
 * Signed, dated and never editable; an Administrator may remove one.
 */
function CommentsBlock({ kind, id, accent }) {
  return (
    <div>
      <BlockHead label="Comments" />
      <CommentThread kind={kind} id={id} accent={accent} />
    </div>
  );
}

/**
 * A RECORD NAMED ON A CARD IS A LINK TO THAT RECORD'S CARD.
 *
 * The asset card used to print its contract, its site and the units it depends
 * on as inert chips — the reader could see the name and go nowhere with it.
 * This is the same chip, as a button. The arrow is what tells a link from a
 * plain value at a glance, because a chip that opens something and a chip that
 * only states something must not look the same.
 */
function LinkChip({ onOpen, accent = 'gray', icon, title, children }) {
  return (
    <button onClick={onOpen} title={title} className="inline-flex min-w-0 max-w-full rounded-full cursor-pointer">
      <Chip accent={accent} icon={icon} className="hover:brightness-95">
        {/* The name truncates; the arrow never does. A long agreement name
            used to push it out of the chip, which left a link looking like a
            plain value — the one thing the arrow is there to prevent. */}
        <span className="flex items-center gap-0.5 min-w-0">
          <span className="truncate">{children}</span>
          <ChevronRight size={ICON.xs} className="flex-shrink-0 opacity-60" aria-hidden="true" />
        </span>
      </Chip>
    </button>
  );
}

/**
 * A PERSON'S NAME IS A LINK TO THE PERSON (Phil, 2026-11-28).
 *
 * Names were plain text while no person record existed. There is one now, so
 * a holder, a manager, an owner, a site lead and whoever made a movement open
 * their card over this page like any other record a card names. `PersonLink`
 * finds the name itself and prints nothing for an id it cannot find — so an id
 * that points at nobody is given the words to say so, rather than a blank.
 */
function Who({ directory, id }) {
  /* A LEAVER IS MARKED WHEREVER THEY ARE NAMED (W17.2). A unit, a seat or an
   * agreement a deprovisioned person still holds is exactly what an estate
   * review is looking for, so the status rides after the name. Nothing renders
   * for an active person. */
  return (
    <>
      <PersonLink id={id} name={byId(directory, id) ? undefined : 'Unknown person'} />
      <PersonStatusMark id={id} className="ml-1" />
    </>
  );
}

/** The same person, with a face. */
function Person({ directory, id, size = 'sm' }) {
  return (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      <Avatar name={personName(directory, id)} size={size} />
      <Who directory={directory} id={id} />
    </span>
  );
}

/** Who uses the thing: a person gets a face, a place gets its site's name. */
function AssignedTo({ asset, directory, locations }) {
  const { t } = useTheme();
  if (asset.assignmentType === 'person' && asset.assignedToId) {
    return <span className={cx('text-sm min-w-0', t.text)}><Person directory={directory} id={asset.assignedToId} /></span>;
  }
  if (asset.assignmentType === 'location' && asset.locationId) {
    return <Chip accent="emerald" icon={MapPin}>{locationName(locations, asset.locationId)}</Chip>;
  }
  return <Chip accent="gray" icon={PackageOpen}>Unassigned</Chip>;
}

function SeatBar({ owned, assigned, hue }) {
  const { t, a } = useTheme();
  const c = a(hue);
  const denom = Math.max(owned || 0, assigned || 0, 1);
  const fill = Math.min(100, Math.round(((assigned || 0) / denom) * 100));
  const entitled = owned == null ? 100 : Math.min(100, Math.round((owned / denom) * 100));
  return (
    <span className={cx('relative block h-2 w-full rounded-full overflow-hidden', t.bgSubtle)} title={`${assigned} of ${owned ?? '∞'} seats`}>
      <span className={cx('absolute inset-y-0 left-0 rounded-full', c.solid)} style={{ width: `${fill}%` }} />
      {owned != null && (
        <span className={cx('absolute inset-y-0 w-0.5', t.rule)} style={{ left: `${entitled}%` }} />
      )}
    </span>
  );
}

function PositionChip({ position }) {
  const meta = POSITION[position.key];
  const label = position.key === 'over' ? `Over by ${Math.abs(position.delta)}`
    : position.key === 'under' ? `${position.delta} idle`
    : position.key === 'site' ? 'Site license'
    : position.key === 'retired' ? 'Retired'
    : position.delta === 0 ? 'At limit' : `${position.delta} spare`;
  return <Chip accent={meta.hue} icon={position.key === 'over' ? ShieldAlert : position.key === 'under' ? TrendingDown : position.key === 'retired' ? Archive : ShieldCheck}>{label}</Chip>;
}

function DaysChip({ days, label }) {
  const hue = days < 0 ? 'red' : days <= 30 ? 'red' : days <= 90 ? 'amber' : 'emerald';
  const text = days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`;
  return <Chip accent={hue} icon={CalendarClock} title={label}>{text}</Chip>;
}

/** What has been decided about an agreement's renewal, as the chip a list row wears. */
function DecisionChip({ contract }) {
  if (contract.status === 'ended') return <Chip accent="gray" icon={Archive}>Ended {fmtDate(contract.endDate)}</Chip>;
  const meta = RENEWAL_DECISION[contract.renewal?.decision];
  if (!meta) return null;
  return <Chip accent={meta.accent} icon={meta.icon}>Decided: {meta.label.toLowerCase()}</Chip>;
}

/* ------------------------------------------------------------------ *
 * Renewals on the things an agreement covers (W17.11)
 * ------------------------------------------------------------------ */

/** "Oct 31, 2027 · 20 seats from Nov 1, 2026" — the new terms as a covered license or unit reads them. */
function termsWords(contract, record) {
  const renewal = contract.renewal || {};
  const from = fmtDate(addDays(contract.endDate, 1));
  if (renewal.decision !== 'renew_changes' || !renewal.terms) return `Renewing as it is: another term from ${from}`;
  const seats = record?.kind === 'software' ? renewal.terms.seats?.[record.id] : null;
  return joinDots([
    `Renewing to ${fmtDate(renewal.terms.endDate)}`,
    seats != null ? `${plural(seats, 'seat', 'seats')} from ${from}` : `from ${from}`,
  ]);
}

/**
 * What the agreements covering a license or unit mean for it, as the label its
 * list row wears. The first that says something wins: an ended agreement's
 * record, then an ending, then a renewal.
 */
function coverLabel(record, contracts) {
  const unit = record.kind !== 'software';
  if (!unit && record.status === 'retired') {
    return { text: `Retired ${fmtDate(record.retiredOn)}`, accent: 'gray', icon: Archive };
  }
  const covering = agreementsCovering(record, contracts);
  const ended = covering.find(c => c.status === 'ended');
  if (ended && unit) return { text: `Cover ended ${fmtDate(ended.endDate)}`, accent: 'gray', icon: Archive };
  const ending = covering.find(c => c.status !== 'ended' && isEnding(c.renewal?.decision));
  if (ending) {
    return { text: `${unit ? 'Cover ending' : 'Ending'} ${fmtDate(ending.endDate)}`, accent: 'red', icon: CircleOff };
  }
  const renewing = covering.find(c => c.status !== 'ended' && isRenewing(c.renewal?.decision));
  if (renewing) {
    const to = renewing.renewal.decision === 'renew_changes' && renewing.renewal.terms?.endDate;
    return { text: `${unit ? 'Cover renewing' : 'Renewing'}${to ? ` to ${fmtDate(to)}` : ''}`, accent: 'emerald', icon: RefreshCw };
  }
  return null;
}

function CoverChip({ record, contracts }) {
  const label = coverLabel(record, contracts);
  if (!label) return null;
  return <Chip accent={label.accent} icon={label.icon}>{label.text}</Chip>;
}

/**
 * WHAT A DECISION MEANS FOR THIS LICENSE OR UNIT — a banner at the top of its
 * card, one per agreement that has decided something about it. Ending says the
 * date, who decided, and what happens to access on the day; renewing says the
 * new terms; an ended agreement shows its audit record.
 */
function CoverNotices({ record, estate }) {
  const { contracts, directory, assets } = estate;
  const unit = record.kind !== 'software';
  const notices = [];
  for (const c of agreementsCovering(record, contracts)) {
    const renewal = c.renewal || {};
    const by = renewal.byId ? <>Decided {fmtDate(renewal.at)} by <Who directory={directory} id={renewal.byId} />.</> : null;
    const link = (
      <LinkChip accent="lime" icon={FileSignature} title={`Open ${c.name}`} onOpen={() => openCard('contract', c.id)}>{c.name}</LinkChip>
    );

    if (c.status === 'ended') {
      const audit = auditRecordsFor(record.id, [c])[0] || null;
      notices.push(
        <Banner key={c.id} accent="gray" icon={Archive}
          title={unit ? `Cover ended ${fmtDate(c.endDate)} — ${c.name} was not renewed` : `Ended ${fmtDate(c.endDate)} — not renewed`}>
          <div className="space-y-2">
            <p>{by} {unit
              ? (audit?.entry?.coverRemoved ? 'On the end day this unit lost its cover from it; nothing else about it changed.' : 'This unit was named on it; its own cover was another agreement’s.')
              : 'On the end day its seats were released and the license was retired.'}</p>
            {audit ? <AuditRecord contract={c} only={record.id} estate={estate} />
              : <p>The record of what it released was removed on {fmtDate(c.endRecordRemovedOn)}, as the retention setting in Configuration asks.</p>}
            <div>{link}</div>
          </div>
        </Banner>,
      );
      continue;
    }

    if (isEnding(renewal.decision)) {
      const plan = releasePlan(c, assets);
      const dataBy = renewal.exit?.answers?.['exit-by'];
      notices.push(
        <Banner key={c.id} accent="red" icon={CircleOff}
          title={unit
            ? `Cover ends ${fmtDate(c.endDate)} — ${c.name} is not being renewed`
            : `Ending ${fmtDate(c.endDate)} — not renewing`}>
          <div className="space-y-1.5">
            <p>
              {by}{dataBy ? ` Data out by ${fmtDate(dataBy)}.` : ''}{' '}
              {unit
                ? `On ${fmtDate(c.endDate)} this unit loses its cover from it; nothing else about it changes. After that, a fault is a paid repair.`
                : `On ${fmtDate(c.endDate)}: ${plural(seatsHeld(record), 'seat', 'seats')} released, license retired. Access for whoever holds one goes with it.`}
            </p>
            {!unit && plan.licenses.length > 1 && <p>Everything it covers: {releaseWords(plan)}.</p>}
            <div>{link}</div>
          </div>
        </Banner>,
      );
      continue;
    }

    if (isRenewing(renewal.decision)) {
      const plan = renewalPlan(c, assets);
      const mine = plan.seats.find(x => x.id === record.id);
      notices.push(
        <Banner key={c.id} accent="emerald" icon={RefreshCw} title={termsWords(c, record)}>
          <div className="space-y-1.5">
            <p>{by} {unit ? 'Its cover carries on under the renewed agreement.' : 'Seats and access carry on as they are.'}</p>
            <p>On {fmtDate(c.endDate)}: renews to {fmtDate(plan.endDate)}{mine ? `, ${plural(mine.to, 'seat', 'seats')}` : ''}.
              {mine && mine.held > mine.to ? ` ${plural(mine.held, 'seat is', 'seats are')} held, so it will be over its new count by ${mine.held - mine.to}; nobody's seat is taken away.` : ''}</p>
            <div>{link}</div>
          </div>
        </Banner>,
      );
    }
  }
  /* A RENEWAL THAT HAS TAKEN EFFECT — the line the renewal day wrote. */
  if (!unit) {
    for (const { contract: c, line, seats } of renewalLinesFor(record.id, contracts)) {
      const over = seats && seatsHeld(record) > (record.seatsOwned ?? Infinity) ? seatsHeld(record) - record.seatsOwned : 0;
      notices.push(
        <Banner key={`${c.id}-${line.appliedOn}-${line.new.endDate}`} accent={over ? 'amber' : 'emerald'} icon={RefreshCw}
          title={`Renewed ${fmtDate(line.new.startDate)} — runs to ${fmtDate(line.new.endDate)}`}>
          <RenewalLine contract={c} line={line} directory={directory} only={record.id} />
          {over > 0 && <p className="mt-1">It is over its new count by {over}: nobody’s seat was taken away, so release {over === 1 ? 'one' : over} or buy up.</p>}
        </Banner>,
      );
    }
  }
  return notices.length ? <div className="space-y-2">{notices}</div> : null;
}

/** One line of an agreement's renewal log: who decided, old terms, new terms, when applied. */
function RenewalLine({ contract, line, directory, only = null }) {
  const seats = (line.seats || []).filter(x => !only || x.id === only);
  const decision = RENEWAL_DECISION[line.decision]?.label || 'Renew';
  return (
    <p data-relayhq-renewal-line={contract.id}>
      Under “{decision}”{line.byId && <>, decided {fmtDate(line.at)} by <Who directory={directory} id={line.byId} /></>}.
      {' '}Term {fmtDate(line.old.startDate)} → {fmtDate(line.old.endDate)} became {fmtDate(line.new.startDate)} → {fmtDate(line.new.endDate)}
      {seats.map(x => `; ${x.product} ${x.from ?? 'unlimited'} → ${plural(x.to, 'seat', 'seats')}`).join('')}.
      {' '}Applied {fmtDate(line.appliedOn)}.
    </p>
  );
}

/**
 * THE AUDIT RECORD OF AN ENDED AGREEMENT (Phil, R4 C: "we will want to keep a
 * historical record of the asset"). Written once on the end day by
 * `applyEndedAgreements`, read here on the agreement, the license and each unit.
 * `only` narrows it to one license or unit.
 */
function AuditRecord({ contract, only = null, estate }) {
  const { t } = useTheme();
  const { directory, locations } = estate;
  const rec = contract.endRecord;
  if (!rec) return null;
  const licenses = (rec.licenses || []).filter(l => !only || l.id === only);
  const units = (rec.units || []).filter(u => !only || u.id === only);
  const decision = RENEWAL_DECISION[rec.decision?.decision]?.label || 'End it';
  return (
    <div className={cx('rounded-lg border px-3 py-2 space-y-1.5', t.bgCard, t.borderLight)} data-relayhq-audit={contract.id}>
      <p className={cx('text-xs font-medium', t.text)}>
        Audit record · released {fmtDate(rec.releasedOn)} · under “{decision}”
        {rec.decision?.byId && <>, decided {fmtDate(rec.decision.at)} by <Who directory={directory} id={rec.decision.byId} /></>}
      </p>
      {licenses.map(l => (
        <div key={l.id}>
          <p className={cx('text-xs', t.textSecondary)}>
            {l.product}: {plural(l.holders.reduce((n, h) => n + (h.seats || 1), 0), 'seat', 'seats')} released of {l.seatsOwned ?? 'unlimited'}, license retired.
          </p>
          <ul className={cx('text-xs mt-0.5 space-y-0.5', t.textMuted)}>
            {l.holders.map((h, i) => (
              <li key={i}>
                {h.type === 'person' ? <Who directory={directory} id={h.personId} /> : locationName(locations, h.locationId)}
                {' '}held {plural(h.seats || 1, 'seat', 'seats')}{h.since ? ` since ${fmtDate(h.since)}` : ''}
              </li>
            ))}
            {l.holders.length === 0 && <li>Nobody held a seat.</li>}
          </ul>
        </div>
      ))}
      {units.map(u => (
        <p key={u.id} className={cx('text-xs', t.textSecondary)}>
          {u.assetTag}: {u.coverRemoved ? 'cover removed' : 'named on it, covered by another agreement'}.
        </p>
      ))}
      <p className={cx('text-[11px]', t.textMuted)}>
        Kept {estate.retentionYears == null ? 'forever' : `for ${plural(estate.retentionYears, 'year', 'years')} after the end`}, as set in Configuration.
      </p>
    </div>
  );
}

/**
 * THE SUPPORT GROUP (Phil, R2 A) — the group responsible for a license or a
 * unit, beside the person responsible for it. A unit uses its model's group
 * unless it names its own, the way the responsible person already works.
 */
function SupportGroupPicker({ record, models, accent }) {
  const queues = useStore(s => s.queues);
  const group = supportGroupOf(record, models);
  const unit = record.kind !== 'software';
  const model = unit ? byId(models, record.modelId) : null;
  const name = byId(queues, group.id)?.name || null;
  const items = [
    ...(queues || []).map(q => ({ value: q.id, label: q.name, icon: LifeBuoy, selected: q.id === group.id })),
    ...(unit && record.supportQueueId
      ? [{ value: '', label: 'Use the model’s group', hint: byId(queues, model?.supportQueueId)?.name || 'The model names none' }]
      : []),
    ...(!unit && record.supportQueueId ? [{ value: '', label: 'No support group', hint: 'Clear it' }] : []),
  ];
  return (
    <MenuPicker icon={LifeBuoy} label={name || 'No support group set'} heading="Supported by" accent={accent}
      items={items} onPick={(v) => patchIn('assets', record.id, { supportQueueId: v || null })} />
  );
}

function supportGroupHint(record, models) {
  const from = supportGroupOf(record, models).from;
  if (from === 'license') return 'Set on this license';
  if (from === 'unit') return 'Chosen for this unit, over the model’s';
  if (from === 'model') return 'From the model’s default';
  return 'Nothing names one yet';
}

/* ------------------------------------------------------------------ *
 * The card frame's inner parts — the ticket card's anatomy
 *
 *   header   what the record IS (the Modal's own tinted header)
 *   strip    where it stands, and the controls that change that
 *   body     read-first blocks, each headed the same way, every record a link
 *   footer   one decision
 * ------------------------------------------------------------------ */

function CardStrip({ children }) {
  const { t } = useTheme();
  return <div className={cx('px-5 py-2.5 border-b space-y-2', t.border, t.bgSubtle)}>{children}</div>;
}

/** A block's heading: label, a muted count or sentence, a rule, and the block's own action. */
function BlockHead({ label, hint, action }) {
  const { t } = useTheme();
  return (
    <div className="flex items-center gap-2 mb-2">
      <GroupLabel className="flex-shrink-0">{label}</GroupLabel>
      {hint && <span className={cx('text-xs truncate', t.textMuted)}>{hint}</span>}
      <Divider className="flex-1 min-w-4" />
      {action}
    </div>
  );
}

/**
 * A pill that opens a list to pick from — the in-card picker.
 *
 * Moving a unit, allocating a seat and putting a unit out of service were each
 * a second dialog over the card, with a native `<select>` inside it. A pick
 * from a short list does not need a dialog: the pill opens its menu in the
 * card, and the choice is the commit. `trigger="primary"` draws the same
 * picker as the footer's gradient button and opens it upward, because a menu
 * that drops below a card's footer is clipped by the card.
 */
function MenuPicker({
  label, icon, heading, items, onPick, accent = 'cyan',
  trigger = 'pill', gradient, align = 'left', width = 'w-64', empty,
}) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const up = trigger === 'primary';
  return (
    <div className="relative">
      {up ? (
        <Button variant="grad" gradient={gradient} icon={icon} aria-expanded={open} onClick={() => setOpen(o => !o)}>
          {label}
        </Button>
      ) : (
        <FilterPill icon={icon} label={label} open={open} onClick={() => setOpen(o => !o)} />
      )}
      <Menu open={open} onClose={() => setOpen(false)} align={up ? 'right' : align} side={up ? 'top' : 'bottom'} width={width}>
        <MenuLabel>{heading || label}</MenuLabel>
        <div className="max-h-72 overflow-y-auto">
          {items.length === 0 && <p className={cx('px-3 py-3 text-xs', t.textMuted)}>{empty || 'Nothing to choose from.'}</p>}
          {items.map(item => (
            <MenuItem
              key={item.value}
              icon={item.icon}
              label={item.label}
              hint={item.hint}
              selected={!!item.selected}
              accent={accent}
              onClick={() => { setOpen(false); onPick(item.value); }}
            />
          ))}
        </div>
      </Menu>
    </div>
  );
}

/** A count with a button either side. No typing, no native control. */
function Stepper({ value, onChange, min = 1, fewer, more }) {
  const { t } = useTheme();
  const btn = cx('p-1.5 rounded-md transition-colors', t.bgHover, t.textSecondary);
  return (
    <span className={cx('inline-flex items-center rounded-lg border flex-shrink-0', t.bgInput, t.borderLight)}>
      <button aria-label={fewer} title={fewer} disabled={value <= min}
        className={cx(btn, value <= min && 'opacity-40 cursor-not-allowed')}
        onClick={() => value > min && onChange(value - 1)}>
        <Minus size={ICON.sm} />
      </button>
      <span className={cx('text-xs font-medium tabular-nums min-w-7 text-center', t.text)}>{value}</span>
      <button aria-label={more} title={more} className={btn} onClick={() => onChange(value + 1)}>
        <Plus size={ICON.sm} />
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ *
 * The company dimension — multi-company build only
 * ------------------------------------------------------------------ */

/**
 * Whose unit this is.
 *
 * The colour is the company's own `hue` field, not a hash of its name: two
 * clients that hashed to the same colour would be worse than no colour at all,
 * and the name was always the identifier. `compact` prints the monogram alone
 * for a list row, where the full name would push the meta cluster off the end.
 *
 * Callers render it only when `multiCompany` is on. In the single-company
 * build there is one company, and marking every row with it says nothing.
 */
function CompanyChip({ org, compact = false }) {
  if (!org) return null;
  return (
    <Chip accent={org.hue || 'slate'} icon={Building} title={org.name}>
      {compact ? org.abbr : org.name}
    </Chip>
  );
}

/** The same company, on a card, as a link to the company's own card. */
function CompanyLink({ org }) {
  if (!org) return null;
  return (
    <LinkChip accent={org.hue || 'slate'} icon={Building} title={`Open ${org.name}`}
      onOpen={() => openCard('company', org.id)}>
      {org.name}
    </LinkChip>
  );
}

/** The rung one company holds over its own estate, as a chip. */
function RungChip({ orgId, organizations, selfId }) {
  const rung = rungOf(estateRung(companyOf(organizations, orgId), selfId));
  return <Chip accent={rung.hue} icon={rung.rows ? Eye : EyeOff}>{rung.label}</Chip>;
}

/**
 * What the OWNING company may see of these units, in a sentence.
 *
 * This screen belongs to the operator, who sees the whole estate — so the rung
 * never hides a row here. It states the boundary instead: an agent who is about
 * to tell a client to check their own dashboard needs to know whether that
 * client can see anything at all. The stamp is named because a permission
 * nobody consented to is not a grant.
 */
function GrantLine({ org, selfId }) {
  const { t } = useTheme();
  const contacts = useStore(s => s.contacts);
  const assets = useStore(s => s.assets);
  /* The whole estate, not the hardware the tab happens to be showing: the
   * number a client is told it holds cannot depend on which tab an agent is
   * standing on. */
  const seen = estateAsSeenBy(assets, org, selfId);
  if (!org) return null;
  const stamp = seen.stamp;
  const by = stamp?.by ? (contacts || []).find(c => c.id === stamp.by) : null;
  const sentence = seen.level === 'work'
    ? (stamp
      ? `${org.name} works these units in their own space — they can move and update them.`
      : `${org.name} is this instance's own company. Everything here is theirs.`)
    : seen.level === 'read'
      ? `${org.name} can read these units. Changing one goes through this desk.`
      : seen.level === 'count'
        ? `${org.name} sees the number — ${plural(seen.owned.length, 'unit', 'units')} — and none of the rows.`
        : `${org.name} sees nothing of this. The estate is not shared with them.`;

  return (
    <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
      <Chip accent={seen.rung.hue} icon={seen.rung.rows ? Eye : EyeOff}>{seen.rung.label}</Chip>
      <span className="ml-2">
        {sentence}
        {by && stamp?.at && <> Granted by <PersonLink id={by.id} /><PersonStatusMark id={by.id} className="ml-1" />, {fmtDate(stamp.at)}.</>}
      </span>
    </p>
  );
}

/* ------------------------------------------------------------------ *
 * The configuration-item lens
 * ------------------------------------------------------------------ */

/**
 * One unit's edges, both directions — and every one of them a link.
 *
 * Downward is stored (`dependsOnIds`), upward is derived. The chips name other
 * units by asset tag and used to be inert, so the graph could be read on a card
 * and never walked; each now opens that unit's card in the frame, with a step
 * back to this one. The sentence beneath counts the whole blast radius rather
 * than the direct dependents, because "two things are plugged into this" and
 * "six things stop" are different numbers and only the second one is the
 * answer to "can I reboot it".
 */
function DependencyBlock({ asset, estate }) {
  const { t } = useTheme();
  const { index, organizations, models, multiCompany } = estate;
  const impact = impactOf(index, asset.id);
  if (!impact.dependsOn.length && !impact.supports.length) return null;

  const label = (unit) => `${unit.assetTag} · ${modelLabel(byId(models, unit.modelId))}`;
  const stops = `${plural(impact.downstream.length, 'unit stops', 'units stop')} if this one does`;

  return (
    <div>
      <BlockHead label="What it needs and carries"
        hint={`${impact.dependsOn.length} needed · ${impact.supports.length} carried directly`} />
      <Card className={cx(DENSITY.cardPad, 'space-y-2.5')}>
        {impact.dependsOn.length > 0 && (
          <div>
            <GroupLabel>Needs</GroupLabel>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              {impact.dependsOn.map(unit => (
                <LinkChip key={unit.id} accent="cyan" icon={Network} title={label(unit)}
                  onOpen={() => openCard('asset', unit.id)}>
                  {unit.assetTag}
                </LinkChip>
              ))}
            </div>
          </div>
        )}
        {impact.supports.length > 0 && (
          <div>
            <GroupLabel>Carries</GroupLabel>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              {impact.supports.map(unit => (
                <LinkChip key={unit.id} accent="violet" icon={Share2} title={label(unit)}
                  onOpen={() => openCard('asset', unit.id)}>
                  {unit.assetTag}
                </LinkChip>
              ))}
            </div>
          </div>
        )}
        <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
          {impact.downstream.length === 0
            ? 'Nothing in the estate depends on this unit.'
            : multiCompany && impact.crossesCompanies
              ? `${stops}, across ${impact.companies.length} companies: ${impact.companies.map(id => companyOf(organizations, id)?.abbr).filter(Boolean).join(' · ')}.`
              : `${stops}.`}
        </p>
      </Card>
    </div>
  );
}

/** One row of the impact list: the same unit, read through what it carries. */
function ImpactRow({ asset, estate }) {
  const { index, models, organizations, multiCompany } = estate;
  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  const impact = impactOf(index, asset.id);
  const crosses = multiCompany && impact.crossesCompanies;

  return (
    <ListRow
      accent="violet"
      icon={meta.icon}
      onClick={() => openCard('asset', asset.id)}
      alert={crosses}
      title={`${asset.assetTag} · ${modelLabel(model)}`}
      subtitle={impact.dependsOn.length
        ? `Needs ${impact.dependsOn.map(u => u.assetTag).join(', ')}`
        : 'Needs nothing else in the estate'}
      meta={
        <>
          {crosses && (
            <Chip accent="amber" icon={Building}>{impact.companies.length} companies</Chip>
          )}
          <Chip accent="violet" icon={Share2}>
            {impact.downstream.length} downstream
          </Chip>
          {multiCompany && <CompanyChip org={companyOf(organizations, asset.orgId)} compact />}
          <StatusPill status={asset.status} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * The View control
 * ------------------------------------------------------------------ */

/**
 * How the list is drawn — a single-choice menu in the filter row.
 *
 * It looks like the filter pills beside it and shows its VALUE, the rule they
 * follow. The panel is `fixed`, not `absolute`, for the reason
 * `MultiSelectFilter` gives: the filter row scrolls sideways, and a scrolling
 * box clips an absolutely-placed child in both axes.
 */
function ViewPicker({ value, onChange, options, accent = 'cyan' }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const btnRef = useRef(null);
  const [pos, setPos] = useState(null);

  const place = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = 256; // w-64
    setPos({
      left: Math.round(Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - width - 8))),
      top: Math.round(r.bottom + 6),
    });
  }, []);

  useLayoutEffect(() => { if (open) place(); }, [open, place]);

  useEffect(() => {
    if (!open) return undefined;
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  const current = options.find(o => o.value === value) || options[0];

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        ref={btnRef}
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cx('flex items-center gap-1.5 px-2.5 border transition-colors',
          CONTROL_H, CONTROL_R, t.bgInput, t.borderLight, t.textSecondary)}
      >
        <current.icon size={ICON.base} className={cx('flex-shrink-0', c.fg)} />
        <span className="text-xs whitespace-nowrap">View · {current.label}</span>
        <ChevronDown size={ICON.sm} className={cx('flex-shrink-0', t.textMuted, open && 'rotate-180')} />
      </button>

      {open && pos && (
        <div
          role="listbox"
          aria-label="View"
          style={{ left: pos.left, top: pos.top }}
          className={cx('fixed w-64 rounded-xl border shadow-2xl overflow-hidden z-50', t.modal, t.borderLight)}
        >
          <div className={cx('px-3 py-2 border-b', t.borderLight)}>
            <span className={cx('text-xs font-medium', t.textMuted)}>
              The same units, drawn as
            </span>
          </div>
          <div className="py-0.5">
            {options.map(o => {
              const on = o.value === current.value;
              return (
                <button
                  key={o.value}
                  role="option"
                  aria-selected={on}
                  onClick={() => { onChange(o.value); setOpen(false); }}
                  className={cx('w-full flex items-center gap-2.5 px-3 py-1.5 text-left transition-colors', on ? c.soft : t.bgHover)}
                >
                  <o.icon size={ICON.base} className={cx('flex-shrink-0', on ? c.fg : t.textMuted)} />
                  <span className="flex-1 min-w-0">
                    <span className={cx('text-xs block truncate', t.text)}>{o.label}</span>
                    <span className={cx('text-[10px] block truncate', t.textMuted)}>{o.hint}</span>
                  </span>
                  {on && <Check size={ICON.sm} className={cx('flex-shrink-0', c.fg)} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * HARDWARE
 * ------------------------------------------------------------------ */

function HardwareTab({ estate, tabs }) {
  const { t } = useTheme();
  const { hardware: assets, models, locations, directory, organizations, selfId, multiCompany, index } = estate;
  /* One header state: the multi-select filter values, the in-page query and
   * how the rows are drawn. None of it needs an address — the menu does. */
  const [filters, setFilters] = useState({});
  const [q, setQ] = useState('');
  const [view, setView] = useState('list');

  const clearFilters = () => { setFilters({}); setQ(''); };

  const viewOptions = useMemo(() => VIEW_OPTIONS.filter(o => multiCompany || !o.multiCompany), [multiCompany]);

  /* Picking a location includes every site beneath it, and picking several
   * unions their subtrees — the tree is the point of the location model. */
  const locScope = useMemo(() => {
    const chosen = filters.location || [];
    if (!chosen.length) return null;
    const out = new Set();
    for (const id of chosen) for (const x of withDescendants(locations, id)) out.add(x);
    return out;
  }, [filters.location, locations]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return assets.filter(asset => {
      const model = byId(models, asset.modelId);
      if (multiCompany && !passes(filters.company, asset.orgId)) return false;
      if (!passes(filters.status, asset.status)) return false;
      if (locScope && !locScope.has(asset.locationId)) return false;
      if (!passes(filters.model, asset.modelId)) return false;
      if (!passes(filters.assignment, asset.assignmentType || 'unassigned')) return false;
      if (!passes(filters.warranty, warrantyBucket(asset))) return false;
      // Search narrows what the filters left rather than replacing them.
      if (!needle) return true;
      const hay = [
        asset.assetTag, asset.serial, asset.poNumber, asset.notes, asset.vendor,
        modelLabel(model),
        multiCompany ? (companyOf(organizations, asset.orgId)?.name || '') : '',
        asset.assignedToId ? personName(directory, asset.assignedToId) : '',
        asset.locationId ? locationName(locations, asset.locationId) : '',
      ].join(' ').toLowerCase();
      return hay.includes(needle);
    });
  }, [assets, models, directory, locations, organizations, multiCompany, q, filters, locScope]);

  /* The figures the subtitle prints. In stock, in repair, warranty ending are
   * not gone: they are the counts on the status and warranty filter options,
   * where they cost something to act on. */
  const stats = useMemo(() => {
    const clients = new Set(assets.filter(x => x.orgId && x.orgId !== selfId).map(x => x.orgId));
    return {
      total: assets.length,
      ours: assets.filter(x => x.orgId === selfId).length,
      clientUnits: assets.filter(x => x.orgId && x.orgId !== selfId).length,
      clientCompanies: clients.size,
      unassigned: assets.filter(x => !x.assignmentType && x.status !== 'retired').length,
      value: assets.reduce((n, x) => n + (x.cost || 0), 0),
    };
  }, [assets, selfId]);

  const groups = useMemo(() => groupHardware(rows, view, { models, locations, organizations }),
    [rows, view, models, locations, organizations]);

  /* The companies the Company pill currently names, in the order the roster
   * holds them. Selecting one is how an agent asks "and what can THEY see of
   * this?", which is the question the sharing note answers. */
  const chosenCompanies = useMemo(() => (multiCompany ? (filters.company || []) : [])
    .map(id => companyOf(organizations, id))
    .filter(Boolean), [filters.company, organizations, multiCompany]);

  /* The impact reading: every unit that records an edge in either direction,
   * heaviest blast radius first. The rest of the estate is not hidden — its
   * count is printed beneath, because "34 units depend on nothing" is a real
   * answer to the same question. */
  const impactRows = useMemo(() => rows
    .map(asset => ({ asset, impact: impactOf(index, asset.id) }))
    .filter(({ impact }) => impact.dependsOn.length || impact.supports.length)
    .sort((a, b) => b.impact.downstream.length - a.impact.downstream.length
      || a.asset.assetTag.localeCompare(b.asset.assetTag)),
    [rows, index]);

  const statusOptions = useMemo(() => {
    const seen = [];
    for (const asset of assets) if (!seen.includes(asset.status)) seen.push(asset.status);
    return seen;
  }, [assets]);

  /* Counts are computed over the WHOLE estate on show, not the filtered view —
   * an option that reported how many survive the filters already set would
   * read as choices vanishing as you work. */
  const FILTER_DEFS = useMemo(() => {
    const byStatus = optionCounts(assets, a => a.status);
    const byAssignment = optionCounts(assets, a => a.assignmentType || 'unassigned');
    const byLocation = optionCounts(assets, a => a.locationId);
    const byWarranty = optionCounts(assets, warrantyBucket);
    const byModel = optionCounts(assets, a => a.modelId);
    const byCompany = optionCounts(assets, a => a.orgId);
    return [
      /* Company leads in the multi-company build: on a cross-company desk it is
       * the difference between a list and a leak. Only companies that actually
       * own something appear. In the single-company build there is no such
       * pill — one company is not a choice. */
      multiCompany ? {
        id: 'company', label: 'Company', icon: Building,
        options: (organizations || [])
          .filter(org => (byCompany.get(org.id) || 0) > 0)
          .map(org => ({ value: org.id, label: org.name, count: byCompany.get(org.id) || 0 })),
      } : null,
      {
        id: 'status', label: 'Status', icon: Gauge,
        options: statusOptions.map(s => ({ value: s, label: statusLabel(s), count: byStatus.get(s) || 0 })),
      },
      {
        id: 'assignment', label: 'Assignment', icon: User,
        options: ASSIGNMENT_OPTIONS.map(o => ({ ...o, count: byAssignment.get(o.value) || 0 })),
      },
      {
        id: 'location', label: 'Location', icon: MapPin,
        options: locations.map(loc => ({ value: loc.id, label: loc.name, count: byLocation.get(loc.id) || 0 })),
      },
      {
        id: 'warranty', label: 'Warranty', icon: ShieldAlert,
        options: WARRANTY_OPTIONS.map(o => ({ ...o, count: byWarranty.get(o.value) || 0 })),
      },
      /* A model is a filter. The Models grid used to be a third view whose
       * cards did exactly this and looked like a level of navigation. */
      {
        id: 'model', label: 'Model', icon: Tag,
        options: models
          .filter(m => (byModel.get(m.id) || 0) > 0)
          .map(m => ({ value: m.id, label: modelLabel(m), count: byModel.get(m.id) || 0 })),
      },
    ].filter(Boolean);
  }, [assets, statusOptions, locations, models, organizations, multiCompany]);

  const stockroom = locations.find(l => l.type === 'warehouse');

  const resting = multiCompany
    ? `${stats.total} tracked units · ${stats.ours} ours · ${stats.clientUnits} held for ${stats.clientCompanies} client companies · ${stats.unassigned} unassigned · ${fmtMoney(stats.value)} at purchase`
    : `${stats.total} tracked units · ${stats.unassigned} unassigned · ${fmtMoney(stats.value)} at purchase`;

  return (
    <>
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="cyan"
        title="Assets"
        /* The subtitle tells the truth about what is on screen, and carries the
         * estate figures the stat strip used to print above the list. */
        subtitle={subsetLabel(rows.length, assets.length, resting)}
        nav={tabs}
        primary={<Button variant="grad" module="assets" icon={Plus} onClick={() => openCard('asset', DRAFT_UNIT)}>New unit</Button>}
        filterBar={
          <FilterBar
            accent="cyan"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={<ScopedSearch value={q} onChange={setQ} scope={`${assets.length} assets`} accent="cyan" />}
          >
            {/* How the list is drawn shapes it rather than narrowing it, so it
                sits on the filter bar beside the filters but outside the
                active count — and it is the ONLY such control. */}
            <ViewPicker value={view} onChange={setView} options={viewOptions} accent="cyan" />
          </FilterBar>
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-4">
          {stats.unassigned > 0 && stockroom && (
            <Banner accent="blue" icon={AlertCircle} title={`${stats.unassigned} units have no owner`}>
              They sit in stock at <strong className={t.text}>{stockroom.name}</strong>.
            </Banner>
          )}

          {/* What the selected companies can see of their own units. The rung
              never filters this screen — the operator owns the desk — so the
              boundary has to be stated, or an agent reads a list and assumes
              the client is reading the same one. */}
          {chosenCompanies.length > 0 && (
            <Card className={cx(DENSITY.cardPad, 'space-y-2')}>
              <GroupLabel>What these companies see of their own units</GroupLabel>
              {chosenCompanies.map(org => (
                <GrantLine key={org.id} org={org} selfId={selfId} />
              ))}
            </Card>
          )}

          {view === 'impact' ? (
            <div className="space-y-3">
              <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
                The same {rows.length} units, read through what they carry rather than who holds them.
                A unit is a configuration item in this view and a possession in the others — one record, two questions.
              </p>
              {impactRows.length === 0 ? (
                <EmptyState icon={Share2} title="Nothing on screen records a dependency"
                  hint="Widen the filters, or open a unit to see what it needs."
                  action={<Button variant="soft" accent="cyan" onClick={clearFilters}>Clear filters</Button>} />
              ) : (
                <>
                  <div className={DENSITY.rowGap}>
                    {impactRows.map(({ asset }) => (
                      <ImpactRow key={asset.id} asset={asset} estate={estate} />
                    ))}
                  </div>
                  <p className={cx('text-xs', t.textMuted)}>
                    {rows.length - impactRows.length} of these units record no dependency in either direction.
                  </p>
                </>
              )}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState icon={Package} title="No assets match"
              action={<Button variant="soft" accent="cyan" onClick={clearFilters}>Clear filters</Button>} />
          ) : (
            <div className="space-y-4">
              {groups.map(g => (
                <div key={g.key}>
                  {view !== 'list' && (
                    <div className="flex items-center gap-2 mb-1.5 min-w-0">
                      <GroupLabel className="flex-shrink-0">{g.label}</GroupLabel>
                      <span className={cx('text-[11px] tabular-nums flex-shrink-0', t.textMuted)}>{g.items.length}</span>
                      {/* Grouping by company puts the boundary on the group
                          header, where the rows it governs start. */}
                      {g.orgId && <RungChip orgId={g.orgId} organizations={organizations} selfId={selfId} />}
                      {/* Grouping by model puts the model's own facts there —
                          what the Models grid printed on a card that opened
                          nothing. */}
                      {g.model && (
                        <span className={cx('text-[11px] truncate', t.textMuted)}>
                          {modelFacts(g.model)}
                          {g.model.managedById && <> · managed by <Who directory={directory} id={g.model.managedById} /></>}
                        </span>
                      )}
                      <Divider className="flex-1 min-w-4" />
                    </div>
                  )}
                  <div className={DENSITY.rowGap}>
                    {g.items.map(asset => (
                      <HardwareRow key={asset.id} asset={asset} estate={estate} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PageBody>
    </>
  );
}

/** A model's defaults in one line — what a unit of it starts with unless it says otherwise. */
function modelFacts(model) {
  return joinDots([
    categoryMeta(model.category).label,
    model.defaults?.cost != null ? `default ${fmtMoney(model.defaults.cost)}${model.defaults?.vendor ? ` from ${model.defaults.vendor}` : ''}` : null,
    model.defaults?.warrantyMonths ? `${model.defaults.warrantyMonths}-month warranty` : null,
    model.eol ? `end of life ${fmtDate(model.eol)}` : null,
  ]);
}

function groupHardware(rows, view, { models, locations, organizations }) {
  if (view === 'list' || view === 'impact') return [{ key: 'all', label: 'All', items: rows }];
  const buckets = new Map();
  for (const asset of rows) {
    const model = byId(models, asset.modelId);
    const key = view === 'company' ? (asset.orgId || 'none')
      : view === 'status' ? asset.status
      : view === 'location' ? (asset.locationId || 'none')
      : view === 'category' ? (model?.category || 'other')
      : asset.modelId;
    const label = view === 'company' ? (companyOf(organizations, asset.orgId)?.name || 'No company on record')
      : view === 'status' ? statusLabel(asset.status)
      : view === 'location' ? locationName(locations, asset.locationId)
      : view === 'category' ? categoryMeta(model?.category).plural
      : modelLabel(model);
    /* `orgId` and `model` ride on the bucket only when the grouping IS that
     * thing, so the header can print what it knows without every other
     * grouping carrying a field it would never read. */
    if (!buckets.has(key)) {
      buckets.set(key, {
        key, label, items: [],
        orgId: view === 'company' ? asset.orgId : null,
        model: view === 'model' ? model : null,
      });
    }
    buckets.get(key).items.push(asset);
  }
  return [...buckets.values()].sort((a, b) => b.items.length - a.items.length);
}

function HardwareRow({ asset, estate }) {
  const { models, locations, directory, organizations, multiCompany, contracts } = estate;
  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  const warranty = warrantyState(asset);
  const owner = responsibleFor(asset, model);

  return (
    <ListRow
      accent="cyan"
      icon={meta.icon}
      onClick={() => openCard('asset', asset.id)}
      alert={asset.status === 'lost'}
      title={`${asset.assetTag} · ${modelLabel(model)}`}
      subtitle={
        <>
          {joinDots([`S/N ${asset.serial}`, asset.locationId ? locationName(locations, asset.locationId) : null])}
          {owner.id && <> · managed by <Who directory={directory} id={owner.id} /></>}
        </>
      }
      meta={
        <>
          {warranty && warranty.key !== 'ok' && (
            <Chip accent={warranty.hue} icon={ShieldAlert} title={`Warranty expires ${fmtDate(asset.warrantyExpires)}`}>
              {warranty.key === 'expired' ? 'Out of warranty' : `${warranty.days}d cover`}
            </Chip>
          )}
          {/* What a renewal decision means for this unit's cover (W17.11). */}
          <CoverChip record={asset} contracts={contracts} />
          {/* Whose it is, on every row and not only the client ones: a list that
              marks the exceptions teaches the reader that unmarked means ours,
              and that is the assumption a leak is made of. With one company on
              show there is nothing to mark. */}
          {multiCompany && <CompanyChip org={companyOf(organizations, asset.orgId)} compact />}
          <span className="hidden sm:flex items-center">
            <AssignedTo asset={asset} directory={directory} locations={locations} />
          </span>
          <StatusPill status={asset.status} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * THE ASSET CARD — one card for any row of `assets`
 * ------------------------------------------------------------------ */

/**
 * `?card=asset:<id>` — a hardware unit or a software licence.
 *
 * They are one collection and one kind of card address, because everything
 * that points at one (a ticket's link, a change's units, a catalog item, a
 * contract's cover) points at `assets` without caring which half it is. The
 * card then presents each as what it is: a unit has a holder, a site and a
 * chain of custody; a licence has seats, allocations and a position.
 *
 * `id` may be the record's id or a unit's asset tag — the key people type.
 */
export function AssetCard({ id, onClose }) {
  /* A draft holds no hooks of the record's, so the address changing from the
   * draft to the created record never changes which hooks this frame runs. */
  if (id === DRAFT_UNIT) return <UnitDraft onClose={onClose} />;
  if (id === DRAFT_LICENSE) return <LicenseDraft onClose={onClose} />;
  return <AssetRecord id={id} onClose={onClose} />;
}

function AssetRecord({ id, onClose }) {
  const estate = useEstate();
  const asset = estate.assets.find(a => a.id === id || (a.assetTag && a.assetTag === id)) || null;
  if (!asset) return <CardMissing kind="asset" id={id} />;
  return asset.kind === 'software'
    ? <LicenceCard license={asset} estate={estate} onClose={onClose} />
    : <UnitCard asset={asset} estate={estate} onClose={onClose} />;
}

/**
 * One movement, as the patch and the history entry it writes.
 *
 * One switch, so the two can never disagree about what just happened. Moving a
 * unit that somebody already holds writes `transfer`, not `checkout` — the
 * record said checkout for both, which reads as if the machine had come out of
 * the stockroom rather than off a colleague's desk.
 */
function movementOf(asset, target, toId, { directory, locations }) {
  const held = !!asset.assignmentType;
  const sites = locations.filter(l => l.type !== 'region');
  const stockId = (sites.find(l => l.type === 'warehouse') || sites[0])?.id || asset.locationId;

  if (target === 'person') {
    const person = byId(directory, toId);
    return {
      action: held ? 'transfer' : 'checkout',
      toType: 'person',
      toId,
      fallbackNote: held ? `Reassigned to ${personName(directory, toId)}.` : 'Checked out.',
      patch: {
        assignmentType: 'person',
        assignedToId: toId,
        locationId: person?.locationId && byId(locations, person.locationId) ? person.locationId : asset.locationId,
        status: 'deployed',
      },
    };
  }

  if (target === 'location') return {
    action: held ? 'transfer' : 'checkout',
    toType: 'location',
    toId,
    fallbackNote: held ? `Moved to ${locationName(locations, toId)}.` : 'Checked out.',
    patch: { assignmentType: 'location', assignedToId: null, locationId: toId, status: 'deployed' },
  };

  if (target === 'stock') return {
    action: 'checkin',
    toType: 'location',
    toId: stockId,
    fallbackNote: 'Returned to stock.',
    patch: { assignmentType: null, assignedToId: null, locationId: stockId, status: 'in_stock' },
  };

  /* Repair keeps the holder. The unit is coming back to the same desk, and
   * clearing the assignment would lose who is waiting for it. */
  if (target === 'repair') return {
    action: 'repair',
    toType: 'vendor',
    toId: null,
    fallbackNote: 'Collected by the vendor depot.',
    patch: { status: 'in_repair' },
  };

  if (target === 'retire') return {
    action: 'retire',
    toType: 'location',
    toId: stockId,
    fallbackNote: 'Withdrawn from service.',
    patch: { assignmentType: null, assignedToId: null, locationId: stockId, status: 'retired' },
  };

  /* Lost keeps the assignment too — the last known holder IS the finding. */
  return {
    action: 'lost',
    toType: asset.assignmentType === 'person' ? 'person' : 'location',
    toId: asset.assignmentType === 'person' ? asset.assignedToId : asset.locationId,
    fallbackNote: 'Reported lost or stolen.',
    patch: { status: 'lost' },
  };
}

/** Write a movement: the unit changes hands, state or both, and the trail says who did it. */
function recordMovement(asset, target, toId, estate, note) {
  const move = movementOf(asset, target, toId, estate);
  const event = {
    id: uid('hev'),
    at: today(),
    action: move.action,
    byId: estate.currentUser?.id || null,
    toType: move.toType,
    toId: move.toId,
    note: (note || '').trim() || move.fallbackNote,
  };
  patchIn('assets', asset.id, current => ({
    ...move.patch,
    history: [...(current.history || []), event],
  }));
}

/**
 * THE UNIT, AS ONE CARD.
 *
 * List → pop-up card → scroll as needed, and the same card serves the agent
 * moving the machine and the person who asked about it.
 *
 *   header   tag and model · serial · category
 *   strip    WHERE IT STANDS — state and warranty, then the controls that
 *            move it: to a person, to a place, out of service
 *   body     the facts (its site and its contract are links) · what it needs
 *            and carries · the catalog items it answers for · the work about
 *            it · the chain of custody
 *   footer   one decision: check it in, or check it out
 *
 * ONE FACT, ONE PLACE. The tag and model are the title and the serial is the
 * subtitle, so the grid no longer repeats them; the contract was printed as a
 * chip and again as a fact, and is printed once, as a link.
 *
 * MOVEMENT IS IN THE CARD. It was a second dialog with a tile grid, a native
 * select and a confirm button — five clicks to hand a laptop to somebody. A
 * movement is a pick from a short list, so the pickers sit in the strip and
 * the pick is the commit; the note beside them rides on whichever movement is
 * made next.
 */
function UnitCard({ asset, estate, onClose }) {
  const { t, a } = useTheme();
  const { models, locations, contracts, directory, organizations, selfId, multiCompany } = estate;
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);

  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  const warranty = warrantyState(asset);
  const owner = responsibleFor(asset, model);
  const contract = byId(contracts, asset.contractId);
  const site = byId(locations, asset.locationId);
  const org = companyOf(organizations, asset.orgId);
  const rung = rungOf(estateRung(org, selfId));
  const external = multiCompany && !!org && org.id !== selfId;
  const movable = asset.status !== 'retired';
  const held = !!asset.assignmentType;
  const sites = locations.filter(l => l.type !== 'region');

  /* RETIRING IS CLOSING THE RECORD (W17.12): a required custom field left
   * empty refuses it, and says which. Repair and lost are not final, so they
   * are not stopped. W17.17: Retire this unit stays in the menu as it is; the
   * press changes nothing and the strip's line names the field. */
  const closeCheck = useCloseBlock('asset', asset);

  const move = (target, toId) => {
    if (target === 'retire' && !closeCheck.tryClose()) return;
    recordMovement(asset, target, toId, estate, note);
    setNote('');
  };
  const outOfService = OUT_OF_SERVICE;
  const patchUnit = (patch) => patchIn('assets', asset.id, patch);

  /* ONLY ACTIVE PEOPLE ARE OFFERED (W17.2). A unit cannot be handed to a
   * leaver; whoever already holds it stays in the list, so the tick beside the
   * current holder never silently disappears. */
  const holderId = asset.assignmentType === 'person' ? asset.assignedToId : null;
  const people = offerable(directory, [holderId]).map(p => ({
    value: p.id, label: p.name, hint: p.title, icon: User,
    selected: asset.assignmentType === 'person' && asset.assignedToId === p.id,
  }));
  const places = sites.map(l => ({
    value: l.id, label: l.name, hint: locationTypeMeta(l.type).label, icon: locationTypeMeta(l.type).icon,
    selected: asset.assignmentType === 'location' && asset.locationId === l.id,
  }));
  /* Picking the holder it already has is not a movement. */
  const toPerson = (id) => { if (!(asset.assignmentType === 'person' && asset.assignedToId === id)) move('person', id); };
  const toPlace = (id) => { if (!(asset.assignmentType === 'location' && asset.locationId === id)) move('location', id); };

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="cyan"
      size="modalLg"
      icon={meta.icon}
      title={`${asset.assetTag} — ${modelLabel(model)}`}
      subtitle={joinDots([`Serial ${asset.serial}`, meta.label, multiCompany ? org?.name : null])}
      bodyClassName="p-0"
      footer={
        /* Delete on the left (W17.10.12) — typed, and the dry run says what
           loses the unit. ONE DECISION on the right, and it depends on where
           the unit is: a unit somebody holds can come back, a unit in stock can
           go out. Hardware wears the cyan→blue half of the module's gradient;
           the software half is purple→pink. */
        <RecordFooter
          kind="unit"
          name={asset.assetTag}
          onClose={onClose}
          cascadeNote={() => usedInLine(deleteImpact('asset', asset.id)) || 'Nothing else names this unit.'}
          onDelete={() => { deleteRecord('asset', asset.id); onClose(); }}
          note={`${plural((asset.history || []).length, 'movement', 'movements')} on record`}
          primary={!movable ? (
            <Chip accent="gray" icon={Recycle}>Retired — no further movement</Chip>
          ) : held ? (
            <Button variant="grad" gradient={FLAT.hardware} icon={LogIn} onClick={() => move('stock')}>
              Check in
            </Button>
          ) : (
            <MenuPicker trigger="primary" gradient={FLAT.hardware} icon={LogOut}
              label="Check out" heading="Check out to" items={people} onPick={toPerson} />
          )}
        />
      }
    >
      {/* ---------- WHERE IT STANDS ---------- */}
      <CardStrip>
        <div className="flex items-center gap-2 flex-wrap">
          <StatusPill status={asset.status} />
          {warranty && <Chip accent={warranty.hue} icon={ShieldCheck}>{warranty.label}</Chip>}
          {multiCompany && <CompanyLink org={org} />}
          {external && <Chip accent={rung.hue} icon={rung.rows ? Eye : EyeOff}>Their access: {rung.label}</Chip>}
        </div>

        {movable && (
          <div className="flex items-center gap-2 flex-wrap">
            {held && (
              <MenuPicker icon={User} label="Reassign" heading="Hand it to" items={people} onPick={toPerson} />
            )}
            <MenuPicker icon={MapPin} label={held ? 'Move to a place' : 'Assign to a place'}
              heading="A shared device at" items={places} onPick={toPlace} accent="emerald" />
            <MenuPicker icon={Wrench} label="Take out of service" heading="Out of service"
              items={outOfService} onPick={(v) => move(v)} accent="amber" width="w-72" />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-label="Note for the next movement"
              placeholder="Note for the next movement"
              className={cx('flex-1 min-w-[12rem] rounded-lg px-3 py-1.5 text-sm outline-none border transition-colors',
                t.bgInput, t.borderLight, t.text, a('cyan').ring)}
            />
          </div>
        )}
        {/* A NOTE IS SUBMITTED, NEVER SAVED AS YOU TYPE (Phil, 2026-11-28).
            This one never was: it is held here and written with the movement
            it describes, so the pick is its submit — the rule's own case of a
            comment submitted together with a decision. What it lacked was the
            warning the shared NoteField gives, so a typed note says, in the
            same words, that it is not on the record yet. */}
        {movable && note.trim() && (
          <p className={cx('text-xs', t.textMuted)}>
            Not saved yet — the note is recorded with the next movement you make.
          </p>
        )}
        {movable && <CloseBlockedLine block={closeCheck} />}
        <CustomFieldSlot kind="asset" record={asset} sectionId="strip" accent="cyan" onChange={patchUnit} />
      </CardStrip>

      <div className="px-5 py-4 space-y-5">
        <CoverNotices record={asset} estate={estate} />
        {asset.status === 'lost' && (
          <Banner accent="red" icon={AlertTriangle} title="Recorded as lost or stolen">
            Last known holder: {asset.assignmentType === 'person'
              ? <Who directory={directory} id={asset.assignedToId} />
              : locationName(locations, asset.locationId)}.
          </Banner>
        )}

        {/* ---------- THE FACTS ---------- */}
        <div>
        <BlockHead label="Details" action={<EditToggle editing={editing} onToggle={() => setEditing(v => !v)} />} />
        <Card className={DENSITY.cardPad}>
          {editing ? (
            <UnitFields asset={asset} estate={estate}>
              <CustomFieldSlot bare kind="asset" record={asset} sectionId="facts" accent="cyan" onChange={patchUnit} />
            </UnitFields>
          ) : <Facts columns={3} items={[
            /* A shared device is held by its site, and the site is the very
             * next fact — as a link. Printing it here too put one name in two
             * cells of the same row. */
            { label: 'Held by',
              value: asset.assignmentType === 'location'
                ? 'Nobody in particular'
                : <AssignedTo asset={asset} directory={directory} locations={locations} />,
              hint: asset.assignmentType === 'person' ? (byId(directory, asset.assignedToId)?.title || 'Employee')
                : asset.assignmentType === 'location' ? 'A shared device — it belongs to its site' : 'In stock' },
            { label: 'Managed by', value: owner.id
              ? <Person directory={directory} id={owner.id} />
              : <span className={t.textMuted}>Nobody</span>,
              hint: owner.id ? (owner.inherited ? 'Inherited from the model default' : 'Set on this unit') : null },
            /* Beside the person responsible: the group that supports it, and
             * the group the exit ticket goes to when its cover ends (W17.11). */
            { label: 'Support group',
              value: <SupportGroupPicker record={asset} models={models} accent="cyan" />,
              hint: supportGroupHint(asset, models) },
            { label: 'Location',
              value: site
                ? <LinkChip accent="emerald" icon={MapPin} title={`Open ${site.name}`}
                    onOpen={() => openCard('location', site.id)}>{site.name}</LinkChip>
                : '—',
              hint: site?.address },
            { label: 'Contract',
              value: contract
                ? <LinkChip accent="lime" icon={FileSignature} title={`Open ${contract.name}`}
                    onOpen={() => openCard('contract', contract.id)}>{contract.name}</LinkChip>
                : <span className={t.textMuted}>None on file</span>,
              hint: contract ? `Ends ${fmtDate(contract.endDate)}` : null },
            { label: 'Warranty', value: fmtDate(asset.warrantyExpires) },
            { label: 'End of life', value: fmtDate(asset.eol || model?.eol),
              hint: asset.eol ? 'Set on this unit' : model?.eol ? 'Set on the model' : null },
            { label: 'Purchased', value: fmtDate(asset.purchaseDate), hint: asset.poNumber },
            { label: 'Cost', value: fmtMoney(asset.cost), hint: asset.vendor },
          ]}>
            <CustomFieldSlot bare kind="asset" record={asset} sectionId="facts" accent="cyan" onChange={patchUnit} />
          </Facts>}
          <NotesField kind="asset" record={asset} collection="assets" accent="cyan" />
          {external && (
            <div className={cx('mt-4 pt-3 border-t', t.borderLight)}>
              <GrantLine org={org} selfId={selfId} />
            </div>
          )}
        </Card>
        </div>

        <SlotSection kind="asset" record={asset} sectionId="needs-carries" collection="assets" accent="cyan">
          <DependencyBlock asset={asset} estate={estate} />
        </SlotSection>

        <SlotSection kind="asset" record={asset} sectionId="catalog-items" collection="assets" accent="cyan">
          <CatalogBlock record={asset} />
        </SlotSection>

        <SlotSection kind="asset" record={asset} sectionId="work" collection="assets" accent="cyan">
          <WorkAboutAsset assetId={asset.id} />
        </SlotSection>

        <SlotSection kind="asset" record={asset} sectionId="custody" collection="assets" accent="cyan">
          <HistoryTrail asset={asset} directory={directory} locations={locations} />
        </SlotSection>

        <CommentsBlock kind="asset" id={asset.id} accent="cyan" />
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * Blocks both halves of the asset card share
 * ------------------------------------------------------------------ */

/** Every node in the catalog, with the trail that addresses it. */
function catalogIndex(catalog) {
  const out = [];
  const walk = (list, trail) => {
    for (const node of list || []) {
      out.push({ node, path: trail.join(' › ') });
      if (node.children) walk(node.children, [...trail, node.name]);
    }
  };
  walk(catalog, []);
  return out;
}

/**
 * The catalog items this record answers for — the address a requester reaches
 * it through — each one a link, and the picker that edits them.
 *
 * The link lives on the asset (`asset.catalogItemIds`) and this is the side it
 * is edited from, which is what W9.12 asked for. It was a second dialog; it is
 * a search-and-pick menu in the block it edits now. Attaching writes a
 * REFERENCE and nothing is copied — the same contract the catalog's own attach
 * panel keeps, and the reason the item opens as its own card rather than as a
 * summary printed here.
 *
 * It matters beyond tidiness: the seed applies one two-item default to every
 * non-laptop, so "Keyboard, mouse or headset not working" lists data-centre
 * servers. A person can correct that where they find it.
 */
function CatalogBlock({ record }) {
  const { t } = useTheme();
  const catalog = useStore(s => s.catalog);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  /* The block sits mid-card, so its menu opened half under the footer. The
   * card body scrolls; this brings the foot of the menu into it. */
  const foot = useRef(null);
  useEffect(() => {
    if (open) foot.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  const linked = record.catalogItemIds || [];
  const all = useMemo(() => catalogIndex(catalog), [catalog]);
  const nodes = all.filter(x => linked.includes(x.node.id));

  const needle = q.trim().toLowerCase();
  /* Linked first, so what this record already claims is never below the fold. */
  const results = useMemo(() => all
    .filter(x => x.node.type === 'item')
    .filter(x => !needle || `${x.node.name} ${x.path}`.toLowerCase().includes(needle))
    .sort((x, y) => (linked.includes(y.node.id) ? 1 : 0) - (linked.includes(x.node.id) ? 1 : 0)),
    [all, needle, linked]);
  const shown = results.slice(0, 12);

  const toggle = (id) => {
    patchIn('assets', record.id, current => {
      const list = current.catalogItemIds || [];
      return { catalogItemIds: list.includes(id) ? list.filter(x => x !== id) : [...list, id] };
    });
  };

  return (
    <div>
      <BlockHead label="Catalog items it answers for" hint={`${nodes.length} linked`}
        action={
          <div className="relative flex-shrink-0">
            <FilterPill icon={Link2} label="Link an item" open={open} onClick={() => setOpen(o => !o)} />
            <Menu open={open} onClose={() => setOpen(false)} align="right" width="w-96">
              <MenuLabel>Catalog items</MenuLabel>
              <div className="px-2 pb-1.5">
                <SearchInput value={q} onChange={setQ} accent="amber" placeholder="Search catalog items…" />
              </div>
              <div className="max-h-60 overflow-y-auto">
                {shown.length === 0 && <p className={cx('px-3 py-3 text-xs', t.textMuted)}>No catalog items match.</p>}
                {shown.map(({ node, path }) => (
                  <MenuItem
                    key={node.id}
                    icon={Package}
                    label={node.name}
                    hint={path || 'Top level'}
                    selected={linked.includes(node.id)}
                    accent="amber"
                    onClick={() => toggle(node.id)}
                  />
                ))}
              </div>
              <p ref={foot} className={cx('px-3 py-2 border-t text-[11px]', t.borderLight, t.textMuted)}>
                {results.length > shown.length ? `${results.length - shown.length} more — search to narrow. ` : ''}
                Linking creates a reference. Nothing is copied.
              </p>
            </Menu>
          </div>
        }
      />
      {nodes.length === 0 ? (
        <p className={cx('text-xs', t.textMuted)}>Not linked to the catalog, so no request can be raised against it.</p>
      ) : (
        <div className="flex items-center gap-1.5 flex-wrap">
          {nodes.map(({ node, path }) => (
            <LinkChip key={node.id} accent="amber" icon={Package} title={path ? `${path} › ${node.name}` : node.name}
              onOpen={() => openCard('catalogitem', node.id)}>
              {node.name}
            </LinkChip>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * What the rest of the product holds about this record.
 *
 * A ticket or a task names the thing it is about through `links` —
 * `{ type: 'asset', id }` — and a change names the units it touches through
 * `assetIds`. A renewal task links every unit and licence its agreement covers,
 * so the laptop whose cover is being let lapse says so on its own card. Reading them
 * here is what stops the estate being a dead end. Each row opens that record's
 * own card over this page; it used to navigate to Workspace or Changes, and
 * Close then landed on a list the reader had never opened.
 */
function WorkAboutAsset({ assetId }) {
  const tickets = useStore(s => s.tickets);
  const tasks = useStore(s => s.tasks);
  const changes = useStore(s => s.changes);

  const about = (record) => (record.links || []).some(l => l.type === 'asset' && l.id === assetId);
  const raised = useMemo(() => (tickets || []).filter(about), [tickets, assetId]);
  const todo = useMemo(() => (tasks || []).filter(about), [tasks, assetId]);
  const touching = useMemo(() => (changes || []).filter(
    ch => (ch.assetIds || []).includes(assetId)), [changes, assetId]);

  if (!raised.length && !todo.length && !touching.length) return null;

  return (
    <div>
      <BlockHead label="Work about this record"
        hint={joinDots([
          plural(raised.length, 'ticket', 'tickets'),
          todo.length ? plural(todo.length, 'task', 'tasks') : null,
          plural(touching.length, 'change', 'changes'),
        ])} />
      <div className={DENSITY.rowGap}>
        {raised.map(tk => (
          <ListRow
            key={tk.id}
            accent="rose"
            icon={Inbox}
            title={`${tk.key} · ${tk.title}`}
            subtitle={`Raised ${fmtDate((tk.createdAt || '').slice(0, 10))}`}
            meta={<StatusPill status={tk.status} />}
            onClick={() => openCard('ticket', tk.id)}
          />
        ))}
        {todo.map(tk => (
          <ListRow
            key={tk.id}
            accent="teal"
            icon={CheckSquare}
            title={tk.title}
            subtitle={tk.dueDate ? `Due ${fmtDate(tk.dueDate)}` : 'No due date'}
            meta={<StatusPill status={tk.status} />}
            onClick={() => openCard('task', tk.id)}
          />
        ))}
        {touching.map(ch => (
          <ListRow
            key={ch.id}
            accent="orange"
            icon={GitBranch}
            title={`${ch.key} · ${ch.title}`}
            subtitle={`Planned ${fmtDate((ch.plannedStart || '').slice(0, 10))}`}
            meta={<StatusPill status={ch.status} />}
            onClick={() => openCard('change', ch.id)}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The chain of custody, newest first, opening at three.
 *
 * A unit with eleven movements pushed everything below it off the bottom of
 * the card. The recent movements are what somebody opening the record needs;
 * the rest is history in the ordinary sense and stays one click away.
 */
function HistoryTrail({ asset, directory, locations, initial = 3 }) {
  const { t, a } = useTheme();
  const [all, setAll] = useState(false);
  const events = [...(asset.history || [])].reverse();
  if (!events.length) {
    return <EmptyState icon={History} title="No movements recorded" />;
  }
  const shown = all ? events : events.slice(0, initial);
  return (
    <div>
      <BlockHead label="Chain of custody" hint={plural(events.length, 'movement', 'movements')}
        action={events.length > initial && (
          <Button variant="ghost" size="xs" onClick={() => setAll(x => !x)}>
            {all ? 'Show recent' : `Show all ${events.length}`}
          </Button>
        )} />
      <Card>
        <div className={cx('divide-y', t.divideSoft)}>
          {shown.map(event => {
            const meta = ACTION[event.action] || { label: event.action, icon: History, hue: 'gray' };
            const c = a(meta.hue);
            const to = event.toType === 'person' ? <Who directory={directory} id={event.toId} />
              : event.toType === 'location' ? locationName(locations, event.toId)
              : event.toType === 'vendor' ? 'the vendor depot'
              : null;
            return (
              <div key={event.id} className="flex items-start gap-3 px-4 py-2.5">
                <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
                <meta.icon size={ICON.md} className={cx(c.fg, 'flex-shrink-0 mt-0.5')} />
                <div className="min-w-0 flex-1">
                  <p className={cx('text-sm', t.text)}>
                    {meta.label}
                    {to && <> → <strong>{to}</strong></>}
                  </p>
                  {event.note && <p className={cx('text-xs mt-0.5', t.textSecondary)}>{event.note}</p>}
                </div>
                {/* Who recorded it, by name: an avatar alone was a face with
                    nothing to follow. */}
                <div className="flex items-center gap-1.5 flex-shrink-0 text-xs">
                  <Avatar name={personName(directory, event.byId)} size="sm" />
                  <Who directory={directory} id={event.byId} />
                  <span className={cx('tabular-nums', t.textMuted)}>· {fmtDate(event.at)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * SOFTWARE
 * ------------------------------------------------------------------ */

function SoftwareTab({ estate, tabs }) {
  const { licenses, contracts } = estate;
  const [filters, setFilters] = useState({});
  const [q, setQ] = useState('');

  const clearFilters = () => { setFilters({}); setQ(''); };

  /** The agreement a licence is bought under. "No contract on file" is a state. */
  const contractTypeOf = (lic) => byId(contracts, lic.contractId)?.type || 'none';

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return licenses
      .map(lic => ({ lic, pos: licensePosition(lic) }))
      .filter(({ lic, pos }) => {
        if (!passes(filters.position, pos.key)) return false;
        if (!passes(filters.contract, contractTypeOf(lic))) return false;
        if (!passes(filters.renewal, renewalBuckets(lic))) return false;
        if (!needle) return true;
        return [lic.product, lic.vendor, lic.version, lic.notes].join(' ').toLowerCase().includes(needle);
      })
      .sort((a, b) => b.pos.exposure - a.pos.exposure);
  }, [licenses, contracts, q, filters]);

  /**
   * A site licence has no seat position — its allocations are recorded for
   * visibility only. Counting those allocations in `assigned` while its
   * unbounded entitlement contributes nothing to `owned` made the subtitle read
   * as if the whole estate were over-deployed when nothing of the sort is true.
   * Site licences are excluded from BOTH seat figures, which is exactly what
   * the compliance screen says happens. Their spend still counts, because that
   * money is real.
   */
  const totals = useMemo(() => {
    let owned = 0, assigned = 0, spend = 0;
    for (const lic of licenses) {
      const pos = licensePosition(lic);
      spend += annualSpend(lic);
      if (pos.key === 'site' || pos.key === 'retired') continue;
      owned += lic.seatsOwned || 0;
      assigned += pos.assigned;
    }
    return { owned, assigned, spend };
  }, [licenses]);
  /* An agreement that ended retired its license (W17.11). It stays in the list,
   * because its card holds the audit record, but it is no longer a product held. */
  const retiredCount = licenses.filter(l => l.status === 'retired').length;

  const FILTER_DEFS = useMemo(() => {
    const byPosition = optionCounts(licenses, lic => licensePosition(lic).key);
    const byContract = optionCounts(licenses, contractTypeOf);
    const byRenewal = optionCounts(licenses, renewalBuckets);
    const contractTypes = [...new Set(licenses.map(contractTypeOf))];
    return [
      /* "Position", not "Compliance": Compliance is a menu one band up, and a
       * filter wearing a menu's name reads as a second way to get there. */
      {
        id: 'position', label: 'Position', icon: Scale,
        options: Object.entries(POSITION).map(([key, meta]) => ({
          value: key, label: meta.label, count: byPosition.get(key) || 0,
        })),
      },
      {
        id: 'contract', label: 'Contract type', icon: FileSignature,
        options: contractTypes.map(type => ({
          value: type,
          label: type === 'none' ? 'No contract on file' : (CONTRACT_TYPE[type] || type),
          count: byContract.get(type) || 0,
        })),
      },
      {
        id: 'renewal', label: 'Renewal', icon: CalendarClock,
        options: RENEWAL_OPTIONS.map(o => ({ ...o, count: byRenewal.get(o.value) || 0 })),
      },
    ];
  }, [licenses, contracts]);

  return (
    <>
      {/* The one primary is "New license" (W17.10.12). "Licence position" used to
          sit here and navigate to the Compliance tab — a second control changing
          the menu. The menu is the menu. */}
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="pink"
        title="Assets"
        subtitle={subsetLabel(rows.length, licenses.length,
          joinDots([
            `${licenses.length - retiredCount} licensed products`,
            retiredCount ? `${retiredCount} retired` : null,
            `${totals.assigned} of ${totals.owned} seats allocated`,
            `${fmtMoney(totals.spend)} a year`,
          ]))}
        nav={tabs}
        primary={<Button variant="grad" module="assets" icon={Plus} onClick={() => openCard('asset', DRAFT_LICENSE)}>New license</Button>}
        filterBar={
          <FilterBar
            accent="pink"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={<ScopedSearch value={q} onChange={setQ} scope={`${licenses.length} products`} accent="pink" />}
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-4">
          {rows.length === 0 ? (
            <EmptyState icon={Key} title="No licenses match"
              action={<Button variant="soft" accent="pink" onClick={clearFilters}>Clear filters</Button>} />
          ) : (
            <div className={DENSITY.rowGap}>
              {rows.map(({ lic, pos }) => (
                <LicenseRow key={lic.id} license={lic} position={pos} contracts={contracts} />
              ))}
            </div>
          )}
        </div>
      </PageBody>
    </>
  );
}

function LicenseRow({ license, position, contracts }) {
  const { t } = useTheme();
  const meta = POSITION[position.key];
  const renewal = daysUntil(license.renewalDate);
  const contract = byId(contracts, license.contractId);
  return (
    <ListRow
      accent="pink"
      icon={Key}
      onClick={() => openCard('asset', license.id)}
      alert={position.key === 'over'}
      title={`${license.product} · ${license.vendor}`}
      subtitle={`${LICENSE_MODEL[license.licenseModel]?.label || license.licenseModel} · ${licenseTerm(license.contractType)} · ${contract ? contract.name : 'no contract on file'}`}
      meta={
        <>
          <span className="hidden md:block w-28">
            <SeatBar owned={license.seatsOwned} assigned={position.assigned} hue={meta.hue} />
            <span className={cx('block text-[10px] mt-1 tabular-nums text-center', t.textMuted)}>
              {position.assigned} / {license.seatsOwned ?? '∞'} seats
            </span>
          </span>
          {position.exposure > 0 && (
            <Chip accent={meta.hue} icon={CircleDollarSign}>{fmtMoney(position.exposure)}</Chip>
          )}
          {/* A retired license says so once, with its date, in the label below. */}
          {position.key !== 'retired' && <PositionChip position={position} />}
          <CoverChip record={license} contracts={contracts} />
          {renewal != null && position.key !== 'retired' && <DaysChip days={renewal} label={`Renews ${fmtDate(license.renewalDate)}`} />}
        </>
      }
    />
  );
}

/**
 * A ticket raised from the estate, for somebody else's queue.
 *
 * Buying seats is a request for Procurement to act on, so it is a ticket. (A
 * renewal decision is one person's dated job, so it is a task — see
 * `decideRenewal`.) The links are `{ type: 'asset', id }`, the same link the
 * seed writes from a ticket to a unit, so each record's own "Work about this
 * record" reads the ticket straight back.
 */
function estateTicket({ title, description, queueId, labels, assetIds = [], priority = 'medium' }) {
  const st = getState();
  const now = nowISO();
  return {
    id: uid('tkt'),
    key: nextTicketKey(st.tickets),
    title,
    description,
    status: 'open',
    priority,
    queueId,
    assigneeId: null,
    isExternal: false,
    requesterId: st.currentUser?.id || null,
    contactId: null,
    /* EVERY RECORD LANDS IN EXACTLY ONE COMPANY. A staff request is not a
     * ticket with no company — it is one of the operator's own, and writing
     * null here is the old `isExternal` flag coming back as an absence. */
    orgId: selfOrgId(),
    /* Typed by the person holding the estate, not submitted through the
     * portal — the record must not claim to be a portal submission. */
    source: 'agent',
    subformId: null,
    catalogItemId: null,
    serviceItemId: null,
    formId: null,
    answers: {},
    labels,
    cc: [],
    comments: [],
    links: assetIds.map(id => ({ type: 'asset', id })),
    slaPolicyId: null,
    firstResponseAt: null,
    /* Written even though it is empty: an absent key and "not resolved yet"
     * are different claims, and the SLA reads this field. */
    resolvedAt: null,
    raisedById: st.currentUser?.id || null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Add seats — TWO writes, and the footer names both before it commits: the
 * entitlement on the licence goes up, and a purchase lands in Procurement's
 * queue carrying a link back to this licence.
 *
 * The entitlement moves here rather than when Procurement closes the ticket
 * because this IS the buying decision; the ticket is the paperwork behind it.
 * The over-deployment therefore clears the moment the decision is taken, which
 * is what the finding card promises.
 *
 * It returns the ticket rather than navigating to it. The card stays where it
 * is and its "Work about this record" block gains the ticket as a link — the
 * reader decided something about a licence and is still looking at the licence.
 */
function buySeats(license, position, count) {
  const rate = license.costPerSeat || 0;
  const owned = license.seatsOwned || 0;
  const ticket = estateTicket({
    title: `Buy ${count} more ${license.product} ${count === 1 ? 'seat' : 'seats'}`,
    description:
      `${license.product} is allocated on ${position.assigned} seats. Entitlement raised from ${owned} to ${owned + count} `
      + `on the license record; this request is the purchase.\n\n`
      + `${count} × ${fmtMoney(rate)} a seat is ${fmtMoney(count * rate)} a year. Renews ${fmtDate(license.renewalDate)}.`,
    queueId: Q.PROCUREMENT,
    labels: ['software', 'renewal'],
    assetIds: [license.id],
  });
  patchIn('assets', license.id, current => ({ seatsOwned: (current.seatsOwned || 0) + count }));
  /* A ticket a person raised runs the routing rules (W17.15), through the
   * helper the portal and the desk use. Procurement is set by this press, so
   * it counts as chosen and a rule does not move it; the rest applies. */
  const st = getState();
  const me = (st.directory || []).find(p => p.id === st.currentUser?.id) || null;
  const { ticket: raised } = createTicket({
    draft: ticket,
    rules: st.rules || [],
    ctx: {
      requesterId: me?.id,
      directory: st.directory || [],
      queues: st.queues || [],
      answers: {},
      ticket: { ...ticket, serviceCategoryId: null, grantsAccess: false },
      requester: { department: me?.department || null, isExternal: false, vip: !!me?.vip },
      org: { plan: null },
    },
    chosen: { queueId: true },
    now: ticket.createdAt,
    write: { addTo, uid },
  });
  return raised;
}

/**
 * THE LICENCE, AS ONE CARD.
 *
 *   header   product · vendor · version · licence model
 *   strip    WHERE IT STANDS — the position, the term, the renewal — then the
 *            controls that allocate a seat
 *   body     the priced finding, if there is money at stake · the facts (its
 *            contract is a link) · who holds a seat · the catalog items it
 *            answers for · the work about it
 *   footer   one decision: buy seats
 *
 * Everything that changes a licence happens in the card now. Adding seats was
 * a dialog and is the footer; allocating was a form with two native selects
 * and is two pickers; releasing a seat hid behind an icon that only appeared
 * on hover, over a dialog that made you type a name, and is a button on the
 * row that asks once.
 */
function LicenceCard({ license, estate, onClose }) {
  const { t } = useTheme();
  const { contracts, directory, organizations, multiCompany, models } = estate;
  const position = licensePosition(license);
  const contract = byId(contracts, license.contractId);
  const retired = position.key === 'retired';
  const renewal = retired ? null : daysUntil(license.renewalDate);
  const org = companyOf(organizations, license.orgId);
  /* A retired license has no seats to buy or give: its agreement ended. */
  const seated = position.key !== 'site' && !retired;
  const shortfall = position.key === 'over' ? Math.abs(position.delta) : 1;
  /* How many to buy. Until the reader steps it, the number FOLLOWS the
   * shortfall — so on an over-deployed licence the footer already says the
   * number that clears the finding, and still says the right one after a seat
   * is released or allocated on this same card. A number chosen by hand stays
   * chosen until the purchase is made. */
  const [chosen, setChosen] = useState(null);
  const [editing, setEditing] = useState(false);
  const buy = chosen ?? shortfall;
  const rate = license.costPerSeat || 0;

  const purchase = () => {
    buySeats(license, position, buy);
    setChosen(null);
  };

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="pink"
      size="modalLg"
      icon={Key}
      title={license.product}
      subtitle={joinDots([license.vendor, license.version, LICENSE_MODEL[license.licenseModel]?.label])}
      bodyClassName="p-0"
      footer={
        <RecordFooter
          kind="license"
          name={license.product}
          onClose={onClose}
          cascadeNote={() => [
            position.assigned ? `Its ${plural(position.assigned, 'seat is', 'seats are')} released.` : '',
            usedInLine(deleteImpact('asset', license.id)),
          ].filter(Boolean).join(' ') || 'Nothing else names this license.'}
          onDelete={() => { deleteRecord('asset', license.id); onClose(); }}
          note={retired
            ? `Retired ${fmtDate(license.retiredOn)} when its agreement ended`
            : seated
              ? `Adding ${plural(buy, 'seat', 'seats')} raises a purchase with Procurement · ${fmtMoney(buy * rate)} a year`
              : `${position.assigned} seats in use · a site license has no limit to raise`}
          /* A site licence has no seat count to raise. */
          primary={seated ? (
            <>
              <Stepper value={buy} onChange={setChosen} fewer="Buy one seat fewer" more="Buy one seat more" />
              <Button variant="grad" gradient={FLAT.software} icon={Plus} onClick={purchase}>
                Add {plural(buy, 'seat', 'seats')}
              </Button>
            </>
          ) : null}
        />
      }
    >
      {/* ---------- WHERE IT STANDS ---------- */}
      <CardStrip>
        <div className="flex items-center gap-2 flex-wrap">
          <PositionChip position={position} />
          <Chip accent="blue">{licenseTerm(license.contractType)}</Chip>
          {renewal != null && <DaysChip days={renewal} label={`Renews ${fmtDate(license.renewalDate)}`} />}
          {multiCompany && <CompanyLink org={org} />}
          <span className={cx('ml-auto text-xs tabular-nums', t.textMuted)}>
            {retired ? 'No seats held' : `${position.assigned} of ${license.seatsOwned ?? '∞'} seats allocated`}
          </span>
        </div>
        {!retired && <AllocatePickers license={license} estate={estate} />}
        <CustomFieldSlot kind="asset" record={license} sectionId="strip" accent="pink"
          onChange={(patch) => patchIn('assets', license.id, patch)} />
      </CardStrip>

      <div className="px-5 py-4 space-y-5">
        <CoverNotices record={license} estate={estate} />
        {position.key === 'over' && (
          <Banner accent="red" icon={ShieldAlert} title={`Over-deployed by ${Math.abs(position.delta)} seats`}>
            <strong className={t.text}>{fmtMoney(position.exposure)}</strong> of unlicensed use. Reclaim{' '}
            {Math.abs(position.delta)} allocations or buy up before the {fmtDate(license.renewalDate)} renewal.
          </Banner>
        )}
        {position.key === 'under' && (
          <Banner accent="amber" icon={TrendingDown} title={`${position.delta} seats paid for and never allocated`}>
            <strong className={t.text}>{fmtMoney(position.exposure)}</strong> a year. Drop the seat count
            at renewal on {fmtDate(license.renewalDate)}{contract?.autoRenew ? ` — notice must be served by ${fmtDate(contractClock(contract).noticeBy)}` : ''}.
          </Banner>
        )}

        {/* ---------- THE FACTS ---------- */}
        <div>
        <BlockHead label="Details" action={<EditToggle editing={editing} onToggle={() => setEditing(v => !v)} />} />
        <Card className={DENSITY.cardPad}>
          {editing ? (
            <LicenseFields license={license} estate={estate}>
              <CustomFieldSlot bare kind="asset" record={license} sectionId="facts" accent="pink"
                onChange={(patch) => patchIn('assets', license.id, patch)} />
            </LicenseFields>
          ) : <Facts columns={3} items={[
            { label: 'Seats owned', value: license.seatsOwned == null ? 'Unlimited' : license.seatsOwned },
            { label: 'Cost per seat', value: fmtMoney(license.costPerSeat), hint: 'Annual' },
            { label: 'Annual spend', value: fmtMoney(annualSpend(license)), hint: license.seatsOwned == null ? 'Flat site fee' : 'Seats × cost' },
            { label: 'Renews', value: fmtDate(license.renewalDate), hint: renewal != null ? `${renewal} days away` : null },
            { label: 'License model', value: LICENSE_MODEL[license.licenseModel]?.label, hint: LICENSE_MODEL[license.licenseModel]?.hint },
            { label: 'Owner', value: license.managedById ? <Person directory={directory} id={license.managedById} /> : '—' },
            /* Beside the person responsible: the group that supports the
             * application, and the group the exit ticket goes to (W17.11). */
            { label: 'Support group',
              value: <SupportGroupPicker record={license} models={models} accent="pink" />,
              hint: supportGroupHint(license, models) },
            { label: 'Contract',
              value: contract
                ? <LinkChip accent="lime" icon={FileSignature} title={`Open ${contract.name}`}
                    onOpen={() => openCard('contract', contract.id)}>{contract.name}</LinkChip>
                : <span className={t.textMuted}>None on file</span>,
              hint: contract ? `Ends ${fmtDate(contract.endDate)}` : 'Paper it before the next renewal' },
          ]}>
            {/* A software asset is placement kind `license`; the slot reads
                that from record.kind, so it is given the card kind. */}
            <CustomFieldSlot bare kind="asset" record={license} sectionId="facts" accent="pink"
              onChange={(patch) => patchIn('assets', license.id, patch)} />
          </Facts>}
          <NotesField kind="asset" record={license} collection="assets" accent="pink" />
        </Card>
        </div>

        <SlotSection kind="asset" record={license} sectionId="seat-holders" collection="assets" accent="pink">
          <Allocations license={license} position={position} estate={estate} />
        </SlotSection>

        <SlotSection kind="asset" record={license} sectionId="catalog-items" collection="assets" accent="pink">
          <CatalogBlock record={license} />
        </SlotSection>

        <SlotSection kind="asset" record={license} sectionId="work" collection="assets" accent="pink">
          <WorkAboutAsset assetId={license.id} />
        </SlotSection>

        <CommentsBlock kind="asset" id={license.id} accent="pink" />
      </div>
    </Modal>
  );
}

/**
 * Give a seat to a person or to a place — two pickers, and the pick commits.
 *
 * A person takes one named seat and cannot hold two, so people who already
 * have one are not offered — and nor is anyone who is not active (W17.2): a
 * seat is never given to a leaver. A place holds seats in bulk (a lab of machines, a
 * support floor, a rack of hosts): picking one adds a seat to the allocation
 * it already has rather than opening a second row for the same site, and the
 * row's own stepper takes it from there.
 */
function AllocatePickers({ license, estate }) {
  const { directory, locations } = estate;
  const allocations = license.allocations || [];
  const seatedPeople = new Set(allocations.filter(al => al.type === 'person').map(al => al.personId));
  const sites = locations.filter(l => l.type !== 'region');

  const toPerson = (personId) => {
    const entry = {
      id: uid('alc'), type: 'person', personId, locationId: null,
      seats: 1, since: today(), note: 'Named user',
    };
    patchIn('assets', license.id, current => ({ allocations: [...(current.allocations || []), entry] }));
  };

  const toPlace = (locationId) => {
    patchIn('assets', license.id, current => {
      const list = current.allocations || [];
      const existing = list.find(al => al.type === 'location' && al.locationId === locationId);
      if (existing) {
        return { allocations: list.map(al => al.id === existing.id ? { ...al, seats: (al.seats || 1) + 1 } : al) };
      }
      return {
        allocations: [...list, {
          id: uid('alc'), type: 'location', personId: null, locationId,
          seats: 1, since: today(), note: 'Bulk site allocation',
        }],
      };
    });
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <MenuPicker icon={User} label="Allocate to a person" heading="Give a seat to" accent="pink"
        items={offerable(directory).filter(p => !seatedPeople.has(p.id)).map(p => ({ value: p.id, label: p.name, hint: p.title, icon: User }))}
        empty="Everyone active in the directory already holds a seat."
        onPick={toPerson} />
      <MenuPicker icon={MapPin} label="Allocate to a place" heading="Add a seat at" accent="emerald"
        items={sites.map(l => ({
          value: l.id, label: l.name, icon: locationTypeMeta(l.type).icon,
          hint: allocations.some(al => al.type === 'location' && al.locationId === l.id) ? 'Adds one to its seats' : locationTypeMeta(l.type).label,
        }))}
        onPick={toPlace} />
    </div>
  );
}

/**
 * Allocations — who holds a seat.
 *
 * Editing here is the only way the seats-in-use figure changes, which is the
 * point: the number is always the sum of things somebody can point at. A site
 * that holds seats is a link to that site's card.
 *
 * RELEASE IS A BUTTON ON THE ROW. It was an icon at zero opacity until the row
 * was hovered — invisible to touch and to anyone who did not already know it
 * was there. Taking a seat off somebody is still confirmed, because the
 * allocation is the only record that they had it; the row asks once, in place.
 */
function Allocations({ license, position, estate }) {
  const { t } = useTheme();
  const { directory, locations } = estate;
  const [releasing, setReleasing] = useState(null);
  const allocations = license.allocations || [];

  const holderName = (al) => (al.type === 'person'
    ? personName(directory, al.personId)
    : locationName(locations, al.locationId));

  const setSeats = (id, seats) => {
    patchIn('assets', license.id, current => ({
      allocations: (current.allocations || []).map(al => al.id === id ? { ...al, seats } : al),
    }));
  };

  const release = (id) => {
    patchIn('assets', license.id, current => ({
      allocations: (current.allocations || []).filter(al => al.id !== id),
    }));
    setReleasing(null);
  };

  return (
    <div>
      <BlockHead label="Who holds a seat"
        hint={`${plural(allocations.length, 'allocation', 'allocations')} · ${plural(position.assigned, 'seat', 'seats')}`} />
      <Card>
        <div className={cx('divide-y', t.divideSoft)}>
          {allocations.length === 0 && (
            <div className="px-4 py-6">
              <EmptyState icon={Users} title="No seats allocated" hint="Allocate one from the top of this card." />
            </div>
          )}
          {allocations.map(al => {
            const name = holderName(al);
            const seats = al.seats || 1;
            if (releasing === al.id) {
              return (
                <div key={al.id} className="flex items-center gap-3 px-4 py-2.5">
                  <p className={cx('flex-1 min-w-0 text-sm', t.text)}>
                    Release {name}’s {plural(seats, 'seat', 'seats')}?
                    <span className={cx('block text-xs', t.textMuted)}>
                      {license.product} drops to {position.assigned - seats} of {license.seatsOwned ?? '∞'} allocated.
                    </span>
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setReleasing(null)}>Keep it</Button>
                  <Button variant="solid" accent="red" size="sm" onClick={() => release(al.id)}>
                    Release {seats === 1 ? 'seat' : 'seats'}
                  </Button>
                </div>
              );
            }
            return (
              <div key={al.id} className="flex items-center gap-3 px-4 py-2.5">
                {al.type === 'person' ? (
                  <>
                    <Avatar name={name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className={cx('text-sm truncate', t.text)}><Who directory={directory} id={al.personId} /></p>
                      <p className={cx('text-xs truncate', t.textMuted)}>{al.note} · since {fmtDate(al.since)}</p>
                    </div>
                    <Chip accent="pink">{plural(seats, 'seat', 'seats')}</Chip>
                  </>
                ) : (
                  <>
                    <IconTile icon={MapPin} accent="emerald" size="sm" />
                    <div className="min-w-0 flex-1">
                      <LinkChip accent="emerald" title={`Open ${name}`}
                        onOpen={() => openCard('location', al.locationId)}>{name}</LinkChip>
                      <p className={cx('text-xs truncate mt-0.5', t.textMuted)}>{al.note} · since {fmtDate(al.since)}</p>
                    </div>
                    <Stepper value={seats} onChange={(n) => setSeats(al.id, n)}
                      fewer={`One seat fewer at ${name}`} more={`One seat more at ${name}`} />
                    <span className={cx('text-xs w-9', t.textMuted)}>{seats === 1 ? 'seat' : 'seats'}</span>
                  </>
                )}
                <Button variant="outline" size="sm" onClick={() => setReleasing(al.id)}>Release</Button>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * LOCATIONS
 * ------------------------------------------------------------------ */

/** Units per site, directly and with everything beneath it. One derivation for the tree and the card. */
function locationCounts(locations, hardware) {
  const direct = new Map();
  for (const loc of locations) direct.set(loc.id, { here: 0, shared: 0, people: 0, stock: 0, value: 0 });
  for (const asset of hardware) {
    if (!asset.locationId) continue;
    const bucket = direct.get(asset.locationId);
    if (!bucket) continue;
    bucket.here += 1;
    bucket.value += asset.cost || 0;
    if (asset.assignmentType === 'location') bucket.shared += 1;
    else if (asset.assignmentType === 'person') bucket.people += 1;
    else bucket.stock += 1;
  }
  const rolled = new Map();
  for (const loc of locations) {
    const scope = withDescendants(locations, loc.id);
    let total = 0, value = 0;
    for (const id of scope) {
      const bucket = direct.get(id);
      if (bucket) { total += bucket.here; value += bucket.value; }
    }
    rolled.set(loc.id, { total, value });
  }
  return { direct, rolled };
}

function LocationsTab({ estate, tabs }) {
  const { locations, hardware } = estate;
  const [collapsed, setCollapsed] = useState({});
  const [q, setQ] = useState('');

  const sites = locations.filter(l => l.type !== 'region');

  /* Searching a TREE keeps the ancestors of every match, otherwise a matching
   * site would be hidden under a region that does not match its own name. */
  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return null;
    const byIdMap = new Map(locations.map(l => [l.id, l]));
    const keep = new Set();
    for (const loc of locations) {
      const hay = [loc.name, loc.address, locationTypeMeta(loc.type).label].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(needle)) continue;
      let node = loc;
      while (node) { keep.add(node.id); node = node.parentId ? byIdMap.get(node.parentId) : null; }
    }
    return keep;
  }, [locations, q]);

  const shownSites = visible ? sites.filter(l => visible.has(l.id)).length : sites.length;
  const counts = useMemo(() => locationCounts(locations, hardware), [locations, hardware]);
  const roots = childrenOf(locations, null).filter(l => !visible || visible.has(l.id));

  return (
    <>
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="emerald"
        title="Assets"
        subtitle={subsetLabel(shownSites, sites.length,
          `${sites.length} sites in ${locations.filter(l => l.type === 'region').length} regions`)}
        nav={tabs}
        primary={<Button variant="grad" module="assets" icon={Plus} onClick={() => openCard('location', NEW_ID)}>New location</Button>}
        filterBar={
          <FilterBar
            accent="emerald"
            search={<ScopedSearch value={q} onChange={setQ} scope={`${sites.length} sites`} accent="emerald" />}
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-4">
          {roots.length === 0 ? (
            <EmptyState icon={MapPin} title="No sites match"
              action={<Button variant="soft" accent="emerald" onClick={() => setQ('')}>Clear search</Button>} />
          ) : (
            <div className="space-y-1.5">
              {roots.map(root => (
                <LocationBranch key={root.id} node={root} locations={locations} counts={counts} depth={0}
                  collapsed={collapsed} visible={visible}
                  onToggle={(id) => setCollapsed(c => ({ ...c, [id]: !c[id] }))} />
              ))}
            </div>
          )}
        </div>
      </PageBody>
    </>
  );
}

function LocationBranch({ node, locations, counts, depth, collapsed, visible, onToggle }) {
  const { t } = useTheme();
  // `visible` is null when nothing is searched — the whole tree draws.
  const kids = childrenOf(locations, node.id).filter(l => !visible || visible.has(l.id));
  const meta = locationTypeMeta(node.type);
  const direct = counts.direct.get(node.id) || { here: 0, shared: 0, people: 0, stock: 0 };
  const rolled = counts.rolled.get(node.id) || { total: 0, value: 0 };
  const isOpen = !collapsed[node.id];

  return (
    <div style={{ paddingLeft: depth ? 20 : 0 }}>
      <ListRow
        accent={node.type === 'region' ? 'slate' : 'emerald'}
        icon={meta.icon}
        onClick={() => openCard('location', node.id)}
        title={node.name}
        subtitle={node.address}
        meta={
          <>
            {direct.shared > 0 && <Chip accent="emerald" icon={Boxes}>{direct.shared} shared</Chip>}
            {direct.stock > 0 && <Chip accent="blue" icon={PackageOpen}>{direct.stock} in stock</Chip>}
            <span className={cx('text-xs tabular-nums text-right', t.textMuted)}>
              <span className={cx('block font-medium', t.text)}>{direct.here} here</span>
              {kids.length > 0 && <span className="block">{rolled.total} with sites below</span>}
            </span>
            <Chip accent="lime">{fmtMoney(rolled.value)}</Chip>
            {kids.length > 0 && (
              <IconButton
                icon={ChevronRight}
                label={isOpen ? `Collapse ${node.name}` : `Expand ${node.name}`}
                className={isOpen ? 'rotate-90' : ''}
                onClick={(e) => { e.stopPropagation(); onToggle(node.id); }}
              />
            )}
          </>
        }
      />
      {isOpen && kids.length > 0 && (
        <div className="mt-1.5 space-y-1.5">
          {kids.map(kid => (
            <LocationBranch key={kid.id} node={kid} locations={locations} counts={counts} depth={depth + 1}
              collapsed={collapsed} visible={visible} onToggle={onToggle} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * THE SITE, AS ONE CARD — `?card=location:<id>`.
 *
 *   header   name · type · address
 *   strip    what kind of place it is, and the place it sits inside (a link)
 *   body     the facts · what sits here, one list, every unit a link · the
 *            sites beneath it, each a link
 *   footer   the counts, and Close — a site has no decision of its own
 *
 * One list of what is here, in the order shared → held → stock, with the split
 * stated once above it. Three headings for one collection was the vertical
 * three-pane page in disguise.
 *
 * The parent, the sites below and "N more units sit beneath this one" were all
 * text. The first two are links now and the third became the second: each
 * site beneath is a row that says how many units it holds and opens its card.
 */
export function LocationCard({ id, onClose }) {
  if (id === NEW_ID) return <LocationDraft onClose={onClose} />;
  return <LocationRecord id={id} onClose={onClose} />;
}

function LocationRecord({ id, onClose }) {
  const { t } = useTheme();
  const estate = useEstate();
  const { locations, hardware, models, directory, organizations, multiCompany } = estate;
  const location = byId(locations, id);
  const counts = useMemo(() => locationCounts(locations, hardware), [locations, hardware]);
  const [editing, setEditing] = useState(false);
  if (!location) return <CardMissing kind="location" id={id} />;

  const meta = locationTypeMeta(location.type);
  const scope = withDescendants(locations, location.id);
  const here = hardware.filter(a => a.locationId === location.id);
  const below = hardware.filter(a => a.locationId !== location.id && scope.has(a.locationId));
  const shared = here.filter(a => a.assignmentType === 'location');
  const personal = here.filter(a => a.assignmentType === 'person');
  const stock = here.filter(a => !a.assignmentType);
  const kids = childrenOf(locations, location.id);
  const parent = byId(locations, location.parentId);
  const rolled = counts.rolled.get(location.id) || { total: 0, value: 0 };

  /* Shared, then held, then stock — kept as an ordering rather than as three lists. */
  const ordered = [...shared, ...personal, ...stock];

  const companiesHere = multiCompany
    ? [...new Set(here.map(a => a.orgId).filter(Boolean))].map(orgId => companyOf(organizations, orgId)).filter(Boolean)
    : [];

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="emerald"
      size="modalLg"
      icon={meta.icon}
      title={location.name}
      subtitle={joinDots([meta.label, location.address])}
      bodyClassName="p-0"
      footer={
        <RecordFooter
          kind="location"
          name={location.name}
          onClose={onClose}
          cascadeNote={() => [
            here.length ? `${plural(here.length, 'unit is', 'units are')} left with no location.` : '',
            kids.length ? `${plural(kids.length, 'site beneath it is', 'sites beneath it are')} left with no parent.` : '',
            usedInLine(deleteImpact('location', location.id)),
          ].filter(Boolean).join(' ') || 'Nothing else names this location.'}
          onDelete={() => { deleteRecord('location', location.id); onClose(); }}
          note={joinDots([
            `${here.length} here`,
            kids.length ? `${below.length} at sites below` : null,
            `${fmtMoney(rolled.value)} at purchase cost`,
          ])}
        />
      }
    >
      <CardStrip>
        <div className="flex items-center gap-2 flex-wrap">
          <Chip accent={meta.accent} icon={meta.icon}>{meta.label}</Chip>
          {parent ? (
            <>
              <span className={cx('text-xs', t.textMuted)}>in</span>
              <LinkChip accent="slate" icon={locationTypeMeta(parent.type).icon} title={`Open ${parent.name}`}
                onOpen={() => openCard('location', parent.id)}>{parent.name}</LinkChip>
            </>
          ) : (
            <Chip accent="gray">Top level</Chip>
          )}
          {companiesHere.map(org => <CompanyLink key={org.id} org={org} />)}
        </div>
      </CardStrip>

      <div className="px-5 py-4 space-y-5">
        <div>
        <BlockHead label="Details" action={<EditToggle editing={editing} onToggle={() => setEditing(v => !v)} />} />
        <Card className={DENSITY.cardPad}>
          {editing && <LocationFields location={location} locations={locations} />}
          {!editing && <Facts columns={3} items={[
            { label: 'Site lead', value: location.siteLeadId
              ? <Person directory={directory} id={location.siteLeadId} />
              : <span className={t.textMuted}>None</span> },
            { label: 'Timezone', value: location.timezone || '—' },
            { label: 'Desks', value: location.seats == null ? '—' : location.seats },
          ]} />}
          <NotesField kind="location" record={location} collection="locations" accent="emerald" />
        </Card>
        </div>

        <div>
          <BlockHead label="What sits here"
            hint={here.length
              ? `${shared.length} shared · ${personal.length} held by people · ${stock.length} in stock`
              : null} />
          {here.length === 0 ? (
            <p className={cx('text-xs', t.textMuted)}>
              Nothing is parked here{kids.length ? ' — the units sit at the sites beneath it.' : '.'}
            </p>
          ) : (
            <div className={DENSITY.rowGap}>
              {ordered.map(asset => (
                <MiniAssetRow key={asset.id} asset={asset} models={models} directory={directory}
                  org={multiCompany ? companyOf(organizations, asset.orgId) : null} />
              ))}
            </div>
          )}
        </div>

        {kids.length > 0 && (
          <div>
            <BlockHead label="Sites beneath it" hint={`${plural(below.length, 'unit', 'units')} between them`} />
            <div className={DENSITY.rowGap}>
              {kids.map(kid => {
                const kidMeta = locationTypeMeta(kid.type);
                const total = counts.rolled.get(kid.id)?.total || 0;
                return (
                  <ListRow key={kid.id} accent="emerald" icon={kidMeta.icon}
                    title={kid.name}
                    subtitle={joinDots([kidMeta.label, kid.address])}
                    meta={<Chip accent="cyan" icon={Boxes}>{plural(total, 'unit', 'units')}</Chip>}
                    onClick={() => openCard('location', kid.id)} />
                );
              })}
            </div>
          </div>
        )}

        <CommentsBlock kind="location" id={location.id} accent="emerald" />
      </div>
    </Modal>
  );
}

/** A unit, as a row inside another record's card. It opens the unit's card in the frame. */
function MiniAssetRow({ asset, models, directory, org, remove = null }) {
  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  return (
    <ListRow
      accent="cyan"
      icon={meta.icon}
      title={`${asset.assetTag} · ${modelLabel(model)}`}
      subtitle={asset.assignmentType === 'person'
        ? <>Held by <Who directory={directory} id={asset.assignedToId} /></>
        : asset.assignmentType === 'location' ? (asset.notes || 'Shared device') : 'In stock'}
      meta={
        <>
          {org && <CompanyChip org={org} compact />}
          <StatusPill status={asset.status} />
          {remove}
        </>
      }
      onClick={() => openCard('asset', asset.id)}
    />
  );
}

/* ------------------------------------------------------------------ *
 * CONTRACTS
 * ------------------------------------------------------------------ */

function ContractsTab({ estate, tabs }) {
  const { contracts, directory, organizations, selfId, multiCompany } = estate;
  const [q, setQ] = useState('');

  const needle = q.trim().toLowerCase();
  const matches = (contract) => !needle
    || [contract.name, contract.vendor, CONTRACT_TYPE[contract.type]].join(' ').toLowerCase().includes(needle);

  const decorated = useMemo(() => contracts
    .map(contract => ({ contract, ...contractClock(contract) }))
    .sort((a, b) => a.days - b.days), [contracts]);

  const dueSoon = decorated.filter(d => d.days >= 0 && d.days <= 90);

  /* The search narrows BOTH bands. Filtering the list below while the renewal
   * cards above still showed everything read as a bug.
   *
   * ALL MEANS ALL. The second band is titled "All agreements" and used to
   * leave out the ones drawn as cards above it — 13 of 16 under a heading that
   * promised every one. The band above is a reading of the same list (what
   * needs deciding soonest); it does not take rows away from it. */
  const renewals = dueSoon.filter(d => matches(d.contract));
  const visible = decorated.filter(d => matches(d.contract));

  const exposure = dueSoon.reduce((n, d) => n + (d.contract.value || 0), 0);
  const undecided = dueSoon.filter(d => !d.contract.renewal).length;

  /* Sold and bought, derived from the company on the row — a support agreement
   * with a client and a support agreement with a vendor are the same shape of
   * paper pointing in opposite directions. Only the multi-company build holds
   * the sold kind, so only it says which. */
  const soldCount = contracts.filter(c => c.orgId && c.orgId !== selfId).length;
  const resting = multiCompany
    ? `${contracts.length} agreements · ${contracts.length - soldCount} bought · ${soldCount} sold to clients · ${dueSoon.length} renewing in 90 days · ${fmtMoney(exposure)} at renewal`
    : `${contracts.length} agreements · ${dueSoon.length} renewing in 90 days · ${undecided} still to decide · ${fmtMoney(exposure)} at renewal`;

  return (
    <>
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="lime"
        title="Assets"
        subtitle={subsetLabel(visible.length, contracts.length, resting)}
        nav={tabs}
        primary={<Button variant="grad" module="assets" icon={Plus} onClick={() => openCard('contract', NEW_ID)}>New agreement</Button>}
        filterBar={
          <FilterBar
            accent="lime"
            search={<ScopedSearch value={q} onChange={setQ} scope={`${contracts.length} agreements`} accent="lime" />}
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-5">
          <Section title="Renewing in the next 90 days" hint={`Measured from ${fmtDate(today())}. Open one to decide it.`}>
            {renewals.length === 0 ? (
              <EmptyState icon={CalendarClock}
                title={needle ? 'No renewals match that search' : 'Nothing renews in the next 90 days'}
                hint={needle ? 'Clear the search to see every agreement falling due.' : null} />
            ) : (
              <div className="grid sm:grid-cols-2 gap-2">
                {renewals.map(({ contract, days, noticeBy, noticeDays }) => (
                  <RenewalCard key={contract.id} contract={contract} days={days} noticeBy={noticeBy}
                    noticeDays={noticeDays} directory={directory} />
                ))}
              </div>
            )}
          </Section>

          <Section title="All agreements" hint={`${plural(visible.length, 'agreement', 'agreements')}, soonest to end first.`}>
            <div className={DENSITY.rowGap}>
              {visible.map(({ contract, days }) => {
                const sold = multiCompany && contract.orgId && contract.orgId !== selfId;
                return (
                  <ListRow
                    key={contract.id}
                    accent="lime"
                    icon={FileSignature}
                    onClick={() => openCard('contract', contract.id)}
                    title={contract.name}
                    subtitle={joinDots([
                      multiCompany ? `${sold ? 'Sold to' : 'Bought from'} ${contract.vendor}` : contract.vendor,
                      CONTRACT_TYPE[contract.type] || contract.type,
                      `${fmtDate(contract.startDate)} → ${fmtDate(contract.endDate)}`,
                    ])}
                    meta={
                      <>
                        {sold && <CompanyChip org={companyOf(organizations, contract.orgId)} compact />}
                        <DecisionChip contract={contract} />
                        <Chip accent="lime" icon={CircleDollarSign}>{fmtMoney(contract.value)}</Chip>
                        {contract.status !== 'ended' && (contract.autoRenew
                          ? <Chip accent="violet">Auto-renews</Chip>
                          : <Chip accent="gray">Manual renewal</Chip>)}
                        {contract.status !== 'ended' && <DaysChip days={days} label={`Ends ${fmtDate(contract.endDate)}`} />}
                      </>
                    }
                  />
                );
              })}
              {visible.length === 0 && <EmptyState icon={FileSignature} title="No agreements match" hint="Clear the search to see them all." />}
            </div>
          </Section>
        </div>
      </PageBody>
    </>
  );
}

function RenewalCard({ contract, days, noticeBy, noticeDays, directory }) {
  const { t, a } = useTheme();
  const hue = days <= 30 ? 'red' : 'amber';
  const c = a(hue);
  const noticePassed = noticeDays < 0;
  const open = () => openCard('contract', contract.id);
  return (
    <Card accent={hue} hover className={cx(DENSITY.cardPad, 'cursor-pointer space-y-2.5', c.border)}
      role="button" tabIndex={0} onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      <div className="flex items-start gap-3">
        <IconTile icon={CalendarClock} accent={hue} />
        <div className="min-w-0 flex-1">
          <p className={cx('text-sm font-medium truncate', t.text)}>{contract.name}</p>
          <p className={cx('text-xs truncate', t.textMuted)}>{contract.vendor} · {CONTRACT_TYPE[contract.type] || contract.type}</p>
        </div>
        <span className={cx('text-right flex-shrink-0')}>
          <span className={cx('block text-lg font-semibold tabular-nums leading-tight', c.fg)}>{days}</span>
          <span className={cx('block text-xs font-medium', t.textMuted)}>days left</span>
        </span>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <Chip accent="lime" icon={CircleDollarSign}>{fmtMoney(contract.value)}</Chip>
        {contract.autoRenew ? <Chip accent="violet">Auto-renews</Chip> : <Chip accent="gray">Manual</Chip>}
        {contract.renewal ? <DecisionChip contract={contract} /> : <Chip accent="gray">Not decided</Chip>}
        {/* The owner is a link, so it is a name beside the chips rather than a
            chip: a chip that opens a person and chips that state a fact must
            not look alike. */}
        <span className={cx('inline-flex items-center gap-1 text-xs', t.textSecondary)}>
          <User size={ICON.xs} className="flex-shrink-0" />
          <Who directory={directory} id={contract.ownerId} />
        </span>
      </div>
      {contract.autoRenew && (
        <p className={cx('text-xs leading-relaxed', noticePassed ? a('red').fg : t.textSecondary)}>
          {noticePassed
            ? `Notice window closed ${Math.abs(noticeDays)} days ago — renews ${fmtDate(contract.endDate)}.`
            : `Serve notice by ${fmtDate(noticeBy)} (${noticeDays} days).`}
        </p>
      )}
      {!contract.autoRenew && (
        <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
          Ends {fmtDate(contract.endDate)} unless it is renewed.
        </p>
      )}
    </Card>
  );
}

/**
 * The work a renewal decision raises, in words.
 *
 * The title is the instruction and the description is everything the person
 * picking it up would otherwise have to open the agreement to find: the dates
 * that bind them, the money, what loses cover — and, since round three, the
 * new terms or the exit form's answers, and what the end day releases.
 */
function renewalWork(contract, decision, estate, extra = {}) {
  const { noticeBy } = contractClock(contract);
  const covered = [...(contract.assetIds || []), ...(contract.licenseIds || [])]
    .filter(id => estate.assets.some(a => a.id === id));
  const units = (contract.assetIds || []).length;
  const licences = (contract.licenseIds || []).length;
  const cover = units + licences === 0
    ? 'Nothing is recorded against it.'
    : `It covers ${joinDots([units ? plural(units, 'unit', 'units') : null, licences ? plural(licences, 'license', 'licenses') : null])}.`;
  const end = fmtDate(contract.endDate);
  const from = fmtDate(addDays(contract.endDate, 1));
  const money = `${fmtMoney(contract.value)} over the current term.`;

  if (decision === 'renew') return {
    covered,
    title: `Renew ${contract.name}`,
    description: `Decision: renew ${contract.name} with ${contract.vendor} as it is, for another term.\n\n`
      + (contract.autoRenew
        ? `It renews by itself on ${end}. Confirm the quantities and the price before ${fmtDate(noticeBy)}, the last day notice could be served.`
        : `It does not renew by itself — place the renewal with ${contract.vendor} before it ends on ${end}.`)
      + `\n\n${money} ${cover}`,
  };

  if (decision === 'renew_changes') {
    const terms = extra.terms || {};
    const { licenses } = coveredBy(contract, estate.assets);
    const seatLines = licenses
      .filter(l => terms.seats?.[l.id] != null)
      .map(l => `${l.product}: ${plural(terms.seats[l.id], 'seat', 'seats')} (${l.seatsOwned ?? 'unlimited'} now, ${seatsHeld(l)} in use).`);
    return {
      covered,
      title: `Renew ${contract.name} with new terms`,
      description: `Decision: renew ${contract.name} with ${contract.vendor} on new terms, from ${from}.\n\n`
        + `New end date: ${fmtDate(terms.endDate)}.`
        + (seatLines.length ? `\n${seatLines.join('\n')}` : '')
        + '\n\n'
        + (contract.autoRenew
          ? `It renews by itself on ${end} at the current terms, so agree the new ones with ${contract.vendor} before ${fmtDate(noticeBy)}.`
          : `It does not renew by itself — place the renewal on these terms before it ends on ${end}.`)
        + `\n\n${money} ${cover}`,
    };
  }

  /* Ending. How the paper renews decides the instruction: notice on an
   * agreement that renews by itself, nothing to send on one that does not. */
  const plan = releasePlan(contract, estate.assets);
  const form = extra.form || null;
  const answers = form ? exitAnswerLines(form, extra.exit?.answers || {}) : [];
  const exitText = answers.length
    ? `\n\nThe exit form:\n${answers.map(l => `${l.label.replace(/\bthe vendor\b/, contract.vendor)} ${l.text}`).join('\n')}`
    : '';
  const dayText = `\n\nOn ${end}: ${releaseWords(plan)}.`;
  if (contract.autoRenew) return {
    covered,
    title: `Serve notice on ${contract.name}`,
    description: `Decision: do not renew ${contract.name}.\n\n`
      + `Notice has to reach ${contract.vendor} by ${fmtDate(noticeBy)} — a ${contract.noticeDays}-day notice period — or it renews on ${end}.`
      + `\n\n${money} ${cover} Plan what replaces that cover before ${end}.${dayText}${exitText}`,
  };
  return {
    covered,
    title: `Let ${contract.name} lapse`,
    description: `Decision: let ${contract.name} run out on ${end}. Nothing is sent to ${contract.vendor}.`
      + `\n\n${money} ${cover} Plan what replaces that cover before ${end}.${dayText}${exitText}`,
  };
}

/**
 * DECIDE A RENEWAL — and the decision produces work.
 *
 * plan.md W13.7 promised this and what shipped was a card whose only control
 * was Done. A decision that lives only on the agreement is a note; somebody
 * has to place the order or send the letter. So deciding writes two things:
 * the decision on the contract (`contract.renewal`), and a TASK for the person
 * who owns the agreement, due on the last day the answer is still possible,
 * which the card then links to.
 *
 * A TASK, NOT A TICKET. Phil, 2026-11-28: "I like it raising a task instead of
 * a ticket". A renewal is one person's job with a date on it — the agreement's
 * owner, by its deadline — and that is what a task is. The support group's
 * extraction ticket is the one exception, and it is raised by a person on the
 * desk's own pop-up (`RenewalBlock`), never written here.
 *
 * Changing the answer UPDATES that same task while it is still open, and the
 * task says what it was changed from — one renewal, one piece of work,
 * whatever the answer ends up being. Only once the task is finished does a new
 * decision raise a new one.
 *
 * `extra` carries what the answer needs: `terms` for Renew with changes
 * (`{ endDate, from, seats: { [licenseId]: n } }`), `exit` and `form` for End
 * it (`{ answers }` keyed by the form's field ids). Both are stored on the
 * decision, so the card and the covered records can say them back.
 *
 * NOBODY IS ASSIGNED A LEAVER (W17.3). An owner who is suspended or
 * deprovisioned is not given the task: it is raised with nobody on it, and its
 * description says who was skipped and why.
 *
 * It is stamped like every other task: the operator's company (the labour is
 * ours even when the agreement was sold to a client), no project, and links to
 * the agreement itself and to every unit and license it covers (W16.19).
 * Returns the task's id.
 */
function decideRenewal(contract, decision, estate, extra = {}) {
  const st = getState();
  const me = st.currentUser?.id || null;
  const work = renewalWork(contract, decision, estate, extra);
  const { noticeDays, days } = contractClock(contract);
  const left = contract.autoRenew ? noticeDays : days;
  const priority = left != null && left <= 30 ? 'high' : 'medium';
  const dueDate = renewalDue(contract);
  const links = [{ type: 'contract', id: contract.id }, ...work.covered.map(id => ({ type: 'asset', id }))];

  const ownerId = contract.ownerId || me;
  const owner = byId(st.directory, ownerId);
  const skipped = owner && !isActive(owner) ? owner : null;
  const assigneeId = skipped ? null : ownerId;
  const skipNote = skipped
    ? `\n\n${skipped.name} was not assigned: ${personStatusLabel(skipped).toLowerCase()}. Give this task to whoever looks after ${contract.name} now.`
    : '';

  const existing = contract.renewal?.taskId ? byId(st.tasks, contract.renewal.taskId) : null;
  const live = existing && !existing.completedAt;
  let taskId = live ? existing.id : null;

  if (live) {
    const was = RENEWAL_DECISION[contract.renewal.decision]?.label || 'undecided';
    patchIn('tasks', existing.id, {
      title: work.title,
      description: `${work.description}${skipNote}\n\n> Changed from “${was}” on ${fmtDate(today())}.`,
      dueDate,
      priority,
      links,
      ...(skipped ? { assigneeId: null } : {}),
      updatedAt: today(),
    });
  } else {
    const task = {
      id: uid('tsk'),
      projectId: null,
      parentId: null,
      /* EVERY RECORD LANDS IN EXACTLY ONE COMPANY, and a task's is the
       * operator's: the work is ours to do whoever the agreement is with. */
      orgId: selfOrgId(),
      title: work.title,
      description: `${work.description}${skipNote}`,
      status: 'todo',
      priority,
      assigneeId,
      createdById: me,
      watcherIds: [],
      tags: ['contract', 'renewal'],
      startDate: null,
      dueDate,
      completedAt: null,
      estimateHours: null,
      timeSpentHours: 0,
      milestone: false,
      dependencies: [],
      checklists: [],
      fields: {},
      links,
      createdAt: today(),
      updatedAt: today(),
    };
    addTo('tasks', task);
    taskId = task.id;
  }

  /* The ticket a person raised from an earlier exit form stays this
   * renewal's: it exists, and the card keeps listing it. */
  const keep = contract.renewal?.exitTicketId ? { exitTicketId: contract.renewal.exitTicketId } : {};
  patchIn('contracts', contract.id, {
    renewal: {
      decision, at: today(), byId: me, taskId, ...keep,
      ...(decision === 'renew_changes' ? { terms: extra.terms } : {}),
      ...(decision === 'end' ? { exit: { at: today(), byId: me, formId: extra.form?.id || null, answers: extra.exit?.answers || {} } } : {}),
    },
  });
  return taskId;
}

/**
 * The last day a renewal can still be answered: the notice deadline on an
 * agreement that renews by itself, the end of the term on one that does not.
 * It is the task's due date.
 */
function renewalDue(contract) {
  return contract.autoRenew ? contractClock(contract).noticeBy : contract.endDate;
}

/**
 * RENEW WITH CHANGES — the new terms, in the card. A new end date (the same
 * term length again, to start with) and, for each license it covers that is
 * counted in seats, a new seat count; empty keeps today's.
 */
function TermsEditor({ contract, estate, onCancel }) {
  const { t } = useTheme();
  const { licenses } = coveredBy(contract, estate.assets);
  const seated = licenses.filter(l => l.seatsOwned != null && l.status !== 'retired');
  const was = contract.renewal?.decision === 'renew_changes' ? contract.renewal.terms : null;
  const [endDate, setEndDate] = useState(was?.endDate || nextEndDate(contract) || '');
  const [seats, setSeats] = useState(() => Object.fromEntries(
    seated.map(l => [l.id, was?.seats?.[l.id] != null ? String(was.seats[l.id]) : '']),
  ));
  const valid = !!endDate && endDate > contract.endDate
    && Object.values(seats).every(v => v === '' || (Number.isInteger(Number(v)) && Number(v) >= 0));

  const save = () => {
    const chosen = {};
    for (const [id, v] of Object.entries(seats)) if (v !== '') chosen[id] = Number(v);
    decideRenewal(contract, 'renew_changes', estate, {
      terms: { endDate, from: addDays(contract.endDate, 1), seats: chosen },
    });
    onCancel();
  };

  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-3')}>
      <p className={cx('text-xs', t.textMuted)}>
        The new terms take effect at the renewal, on {fmtDate(addDays(contract.endDate, 1))}.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="New end date" hint={`Ends ${fmtDate(contract.endDate)} now`}>
          <Input accent="blue" type="date" aria-label="New end date" value={endDate} min={addDays(contract.endDate, 1)}
            onChange={(e) => setEndDate(e.target.value)} />
        </Field>
        {seated.map(l => (
          <Field key={l.id} label={seated.length > 1 ? `Seats · ${l.product}` : 'Seats'}
            hint={`${l.seatsOwned} now · ${seatsHeld(l)} in use · empty keeps ${l.seatsOwned}`}>
            <Input accent="blue" type="number" min={0} aria-label={`New seat count for ${l.product}`}
              placeholder={String(l.seatsOwned)} value={seats[l.id]}
              onChange={(e) => setSeats(v => ({ ...v, [l.id]: e.target.value }))} />
          </Field>
        ))}
      </div>
      {endDate && endDate <= contract.endDate && (
        <p className={cx('text-xs', t.textMuted)}>The new end date has to fall after {fmtDate(contract.endDate)}.</p>
      )}
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onCancel}>Not now</Button>
        <Button variant="solid" accent="blue" size="sm" icon={PencilLine} disabled={!valid} onClick={save}>
          Renew with these terms
        </Button>
      </div>
    </Card>
  );
}

/** One question of the exit form, as the control its type calls for. */
function ExitQuestion({ field, label, value, onChange, directory }) {
  if (field.type === 'checkbox') {
    return <Checkbox accent="red" label={label} hint={field.help} checked={!!value} onChange={onChange} />;
  }
  /* A short choice is a row of tiles — Yes / No / Not sure in one glance and
   * one press. A long one is a list. */
  const short = field.type === 'select' && (field.options || []).length <= 4;
  return (
    <Field label={label} required={field.required} hint={field.help}>
      {short && (
        <TileGroup value={value || null} onChange={onChange} columns={(field.options || []).length} accent="red"
          options={(field.options || []).map(o => ({ value: o, label: o }))} />
      )}
      {field.type === 'select' && !short && (
        <Select accent="red" value={value || ''} placeholder="Choose…" options={field.options || []}
          onChange={(e) => onChange(e.target.value)} />
      )}
      {field.type === 'multiselect' && (
        <div className="flex flex-wrap gap-1.5">
          {(field.options || []).map(o => {
            const on = Array.isArray(value) && value.includes(o);
            return (
              <button key={o} className="cursor-pointer" aria-pressed={on}
                onClick={() => onChange(on ? value.filter(v => v !== o) : [...(value || []), o])}>
                <Chip accent={on ? 'red' : 'gray'} icon={on ? Check : undefined}>{o}</Chip>
              </button>
            );
          })}
        </div>
      )}
      {field.type === 'textarea' && (
        <Textarea accent="red" rows={2} value={value || ''} placeholder={field.placeholder} aria-label={label}
          onChange={(e) => onChange(e.target.value)} />
      )}
      {field.type === 'user' && (
        <Select accent="red" value={value || ''} placeholder="Choose a person…"
          options={offerable(directory, [value]).map(p => ({ value: p.id, label: p.name }))}
          onChange={(e) => onChange(e.target.value)} />
      )}
      {!['checkbox', 'select', 'multiselect', 'textarea', 'user'].includes(field.type) && (
        <Input accent="red" aria-label={label}
          type={field.type === 'date' ? 'date' : (field.type === 'number' || field.type === 'currency') ? 'number' : 'text'}
          value={value ?? ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

/**
 * END IT — the "Ending an agreement" form, opened in the agreement card (Phil,
 * R3 A). It is the request form an Administrator edits in Library › Forms, read
 * live, so a question added there is asked here. Saving records the decision
 * and the answers, raises the owner's task, and — when data has to come out —
 * hands the support group's ticket, filled in, to the desk's pop-up.
 */
function ExitFormEditor({ contract, estate, form, onCancel, onEnded }) {
  const { t, a } = useTheme();
  const was = contract.renewal?.exit?.answers || {};
  const [answers, setAnswers] = useState(was);
  const fields = visibleExitFields(form, answers);
  const missing = missingExitAnswers(form, answers);
  const plan = releasePlan(contract, estate.assets);
  const named = (label) => label.replace(/\bthe vendor\b/, contract.vendor);
  /* ENDING IS CLOSING THE AGREEMENT (W17.12): a required custom field placed
   * on agreements and left empty refuses it, and says which. W17.17: the button
   * is not disabled for it (the form's own unanswered questions still disable
   * it); a press changes nothing and the line names the field. */
  const closeCheck = useCloseBlock('contract', contract);

  const save = () => {
    const taskId = decideRenewal(contract, 'end', estate, { exit: { answers }, form });
    onEnded({ answers, taskId });
  };

  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-3')}>
      <div className="flex items-center gap-2">
        <IconTile icon={ClipboardList} accent="red" size="sm" />
        <div className="min-w-0">
          <p className={cx('text-sm font-medium', t.text)}>{form.name}</p>
          <p className={cx('text-xs', t.textMuted)}>Edited in Library › Forms</p>
        </div>
      </div>
      {fields.map(f => (
        <ExitQuestion key={f.id} field={f} label={named(f.label)} value={answers[f.id]} directory={estate.directory}
          onChange={(v) => setAnswers(x => ({ ...x, [f.id]: v }))} />
      ))}
      <p className={cx('text-xs', a('red').fg)}>On {fmtDate(contract.endDate)}: {releaseWords(plan)}.</p>
      {missing.length > 0 && (
        <p className={cx('text-xs', t.textMuted)}>Answer “{named(missing[0])}” to end it.</p>
      )}
      <CloseBlockedLine block={closeCheck} />
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onCancel}>Not now</Button>
        <Button variant="solid" accent="red" size="sm" icon={CircleOff} disabled={missing.length > 0}
          onClick={() => { if (closeCheck.tryClose()) save(); }}>
          {form.submitLabel || 'End it and raise the work'}
        </Button>
      </div>
    </Card>
  );
}

/**
 * END IT WITHOUT ITS FORM (lead's ruling, 2026-12-05). If "Ending an
 * agreement" has been deleted from Library › Forms, or has stopped accepting
 * submissions, End it does not end the agreement with no questions asked: the
 * card says the form is missing and where to restore it, and nothing is written.
 */
function ExitFormMissing({ form, onCancel }) {
  return (
    <Banner accent="amber" icon={AlertTriangle}
      title={form ? 'The exit form is closed — reopen it in Library › Forms' : 'The exit form is missing — restore it in Library › Forms'}>
      <div className="space-y-2">
        <p>{form
          ? '“Ending an agreement” has stopped accepting submissions. An agreement is not ended without its questions: press Accept submissions on the form, then End it here.'
          : '“Ending an agreement” is no longer in Library › Forms. An agreement is not ended without its questions: restore the form, then End it here.'}</p>
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={onCancel}>Not now</Button>
        </div>
      </div>
    </Banner>
  );
}

/** The renewal block of the agreement card: the deadline, the decision, and the work it raised. */
function RenewalBlock({ contract, estate }) {
  const { t, a } = useTheme();
  const tasks = useStore(s => s.tasks);
  const tickets = useStore(s => s.tickets);
  const subforms = useStore(s => s.subforms);
  const queues = useStore(s => s.queues);
  const { directory, assets, models } = estate;
  const { days, noticeBy, noticeDays } = contractClock(contract);
  const renewal = contract.renewal || null;
  const [mode, setMode] = useState(null);
  const [draft, setDraft] = useState(null);
  const form = exitFormOf(subforms);
  const task = renewal?.taskId ? byId(tasks, renewal.taskId) : null;
  /* A renewal decided before 2026-11-28 raised a ticket. It is still that
   * decision's work, so it is still the link — a card that forgot it would
   * show a decision with nothing behind it. A new answer raises a task. */
  const ticket = !task && renewal?.ticketId ? byId(tickets, renewal.ticketId) : null;
  const exitTicket = renewal?.exitTicketId ? byId(tickets, renewal.exitTicketId) : null;
  /* A task can be deleted from its own card. The decision then stands with
   * nothing behind it, so the same answer may be chosen again to raise the
   * work again — otherwise the only way to get a task back would be to decide
   * something else first. */
  const orphaned = !!renewal && !task && !ticket;
  const ended = contract.status === 'ended';
  const ending = isEnding(renewal?.decision);
  const plan = releasePlan(contract, assets);
  const extraction = ending && form && needsExtraction(form, renewal?.exit?.answers || {});

  /* The support group's ticket, written from the answers — a draft until a
   * person presses Create. */
  const openDraft = (answers, taskId) => {
    const { licenses } = coveredBy(contract, assets);
    setDraft(exitTicketDraft({
      contract, form, answers, plan,
      groups: supportGroupsFor(contract, assets, models),
      licenses, taskId,
    }));
  };

  const choose = (decision) => {
    if (decision === 'renew_changes' || decision === 'end') { setMode(decision); return; }
    setMode(null);
    if (decision !== renewal?.decision || orphaned) decideRenewal(contract, decision, estate);
  };

  if (ended) {
    return (
      <div>
        <BlockHead label="Renewal"
          hint={renewal?.byId ? <>Decided {fmtDate(renewal.at)} by <Who directory={directory} id={renewal.byId} /></> : null} />
        <div className="space-y-2.5">
          <Banner accent="gray" icon={Archive} title={`Ended ${fmtDate(contract.endDate)} — not renewed`}>
            On the end day RelayHQ released what it covered and wrote one record of who held what. Nothing else was changed.
          </Banner>
          {contract.endRecord
            ? <AuditRecord contract={contract} estate={estate} />
            : <p className={cx('text-xs', t.textMuted)}>Its audit record was removed on {fmtDate(contract.endRecordRemovedOn)}, as the retention setting in Configuration asks.</p>}
          {renewal?.exit && form && <ExitAnswers contract={contract} form={form} />}
        </div>
      </div>
    );
  }

  return (
    <div>
      <BlockHead label="Renewal"
        hint={renewal
          ? <>Decided {fmtDate(renewal.at)} by <Who directory={directory} id={renewal.byId} /></>
          : 'Not decided yet'} />
      <div className="space-y-2.5">
        {contract.autoRenew ? (
          <Banner accent={noticeDays < 0 ? 'red' : noticeDays <= 45 ? 'amber' : 'blue'} icon={CalendarClock}
            title={noticeDays < 0
              ? `Notice window closed ${Math.abs(noticeDays)} days ago`
              : `Notice deadline ${fmtDate(noticeBy)} — ${noticeDays} days from today`}>
            Ends {fmtDate(contract.endDate)} · {contract.noticeDays}-day notice period. It renews by itself, so doing nothing is renewing.
          </Banner>
        ) : (
          <Banner accent={days < 0 ? 'red' : days <= 90 ? 'amber' : 'blue'} icon={CalendarClock}
            title={days < 0
              ? `Ended ${Math.abs(days)} days ago`
              : `Ends ${fmtDate(contract.endDate)} — ${days} days from today`}>
            Manual renewal: it ends unless it is renewed, so there is no notice to serve.
          </Banner>
        )}

        {/* The tiles sit in a tray: an unchosen tile is the card's own colour,
            and on the card's own ground it read as a caption, not a button. */}
        <div className={cx('rounded-2xl p-1.5', t.bgSubtle)}>
          <TileGroup value={mode || (ending ? 'end' : renewal?.decision) || null} columns={3} options={RENEWAL_CHOICES}
            onChange={choose} />
        </div>

        {mode === 'renew_changes' && <TermsEditor contract={contract} estate={estate} onCancel={() => setMode(null)} />}
        {mode === 'end' && (form && form.enabled !== false ? (
          <ExitFormEditor contract={contract} estate={estate} form={form} onCancel={() => setMode(null)}
            onEnded={({ answers, taskId }) => {
              setMode(null);
              if (needsExtraction(form, answers) && !exitTicket) openDraft(answers, taskId);
            }} />
        ) : (
          <ExitFormMissing form={form} onCancel={() => setMode(null)} />
        ))}

        {/* WHAT THE DECISION MEANS, before the day. */}
        {!mode && isRenewing(renewal?.decision) && (
          <p className={cx('text-xs font-medium', a('emerald').fg)} data-relayhq-renewal>
            On {fmtDate(contract.endDate)}: {renewalWords(renewalPlan(contract, assets))}.
          </p>
        )}
        {!mode && ending && (
          <p className={cx('text-xs font-medium', a('red').fg)} data-relayhq-release>
            On {fmtDate(contract.endDate)}: {releaseWords(plan)}.
          </p>
        )}
        {!mode && ending && renewal?.exit && form && <ExitAnswers contract={contract} form={form} />}

        {/* THE WORK THIS DECISION RAISED — the owner's task and the group's ticket. */}
        {(task || ticket || exitTicket) && <GroupLabel>Work this decision raised</GroupLabel>}
        {task ? (
          <ListRow
            accent="teal"
            icon={CheckSquare}
            title={task.title}
            subtitle={task.assigneeId
              ? <>The task this decision raised · for <Who directory={directory} id={task.assigneeId} /> · due {fmtDate(task.dueDate)}</>
              : <>The task this decision raised · nobody assigned · due {fmtDate(task.dueDate)}</>}
            meta={<StatusPill status={task.status} />}
            onClick={() => openCard('task', task.id)}
          />
        ) : ticket ? (
          <ListRow
            accent="rose"
            icon={Inbox}
            title={`${ticket.key} · ${ticket.title}`}
            subtitle="The work this decision raised."
            meta={<StatusPill status={ticket.status} />}
            onClick={() => openCard('ticket', ticket.id)}
          />
        ) : null}
        {exitTicket && (
          <ListRow
            accent="rose"
            icon={Inbox}
            title={`${exitTicket.key} · ${exitTicket.title}`}
            subtitle={`The support group’s ticket · ${byId(queues, exitTicket.queueId)?.name || 'no group'}`}
            meta={<StatusPill status={exitTicket.status} />}
            onClick={() => openCard('ticket', exitTicket.id)}
          />
        )}
        {!mode && extraction && !exitTicket && (
          <div className="flex items-center gap-2 flex-wrap">
            <p className={cx('text-xs flex-1 min-w-0', t.textMuted)}>Data has to come out of {contract.vendor}, and no ticket has been raised for it.</p>
            <Button variant="soft" accent="rose" size="sm" icon={Inbox}
              onClick={() => openDraft(renewal.exit.answers || {}, renewal.taskId)}>
              Raise the extraction ticket
            </Button>
          </div>
        )}
        <p className={cx('text-xs', t.textMuted)}>
          {task
            ? 'Choosing another answer updates that same task.'
            : orphaned
              ? 'The task this decision raised has been deleted. Choose the answer again to raise it again.'
              : <>{ticket ? 'A new answer raises' : 'Deciding raises'} the work as a task for <Who directory={directory} id={contract.ownerId} />, due {fmtDate(renewalDue(contract))}, and this card links to it.</>}
        </p>

        {/* RENEWALS THAT HAVE TAKEN EFFECT, newest first — one line each. */}
        {(contract.renewalLog || []).length > 0 && (
          <div className={cx('rounded-lg border px-3 py-2 space-y-1 text-xs', t.bgCard, t.borderLight, t.textSecondary)}>
            <GroupLabel>Renewals applied</GroupLabel>
            {[...contract.renewalLog].reverse().map(line => (
              <RenewalLine key={`${line.appliedOn}-${line.new.endDate}`} contract={contract} line={line} directory={directory} />
            ))}
          </div>
        )}
      </div>

      {draft && (
        <PrefilledTicketModal prefill={draft} onClose={() => setDraft(null)}
          onCreated={(id) => {
            patchIn('contracts', contract.id, current => ({ renewal: { ...(current.renewal || {}), exitTicketId: id } }));
            setDraft(null);
          }} />
      )}
    </div>
  );
}

/** The exit form's answers, as stored on the agreement. */
function ExitAnswers({ contract, form }) {
  const { t } = useTheme();
  const lines = exitAnswerLines(form, contract.renewal?.exit?.answers || {});
  if (!lines.length) return null;
  return (
    <div className={cx('rounded-lg border px-3 py-2', t.bgCard, t.borderLight)}>
      <GroupLabel>Before it ends — the exit form</GroupLabel>
      <dl className="mt-1 space-y-0.5">
        {lines.map(l => (
          <div key={l.id} className="text-xs flex gap-1.5 flex-wrap">
            <dt className={t.textMuted}>{l.label.replace(/\bthe vendor\b/, contract.vendor)}</dt>
            <dd className={t.text}>{l.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * THE AGREEMENT, AS ONE CARD — `?card=contract:<id>`.
 *
 *   header   name · counterparty · type
 *   strip    WHERE IT STANDS — in force, days left, how it renews, what was decided
 *   body     the renewal, and the decision · the facts · what it covers, one
 *            list, every unit and licence a link
 *   footer   the count, and Close
 *
 * The decision sits in the body, beside the deadline it answers, rather than
 * in the footer: it is a choice between answers, not one button, and the
 * reader needs the dates in the same glance.
 *
 * "Licences covered" and "Assets covered" were two headings over the same
 * question — what is this paper responsible for — so they are one list.
 *
 * In the multi-company build the card also states which SIDE of the agreement
 * this is. There is no `direction` field and there does not need to be one: an
 * agreement whose company is a client is one we sold.
 */
export function ContractCard({ id, onClose }) {
  if (id === NEW_ID) return <AgreementDraft onClose={onClose} />;
  return <ContractRecord id={id} onClose={onClose} />;
}

function ContractRecord({ id, onClose }) {
  const { t } = useTheme();
  const estate = useEstate();
  const { contracts, assets, models, directory, organizations, selfId, multiCompany } = estate;
  const contract = byId(contracts, id);
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState(false);
  if (!contract) return <CardMissing kind="contract" id={id} />;

  const { days, noticeBy } = contractClock(contract);
  const covered = (contract.assetIds || []).map(x => byId(assets, x)).filter(Boolean);
  const licenses = (contract.licenseIds || []).map(x => byId(assets, x)).filter(Boolean);
  const org = companyOf(organizations, contract.orgId);
  const sold = multiCompany && !!org && org.id !== selfId;
  const count = covered.length + licenses.length;
  const patchContract = (patch) => patchIn('contracts', contract.id, patch);

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="lime"
      size="modalLg"
      icon={FileSignature}
      title={contract.name}
      subtitle={joinDots([
        multiCompany ? `${sold ? 'Sold to' : 'Bought from'} ${contract.vendor}` : contract.vendor,
        CONTRACT_TYPE[contract.type] || contract.type,
      ])}
      bodyClassName="p-0"
      footer={
        <RecordFooter
          kind="agreement"
          name={contract.name}
          onClose={onClose}
          cascadeNote={() => {
            const task = contract.renewal?.taskId ? byId(getState().tasks, contract.renewal.taskId) : null;
            return [
              count ? `${plural(count, 'record loses', 'records lose')} its cover.` : '',
              task && !task.completedAt ? 'Its open renewal task is closed.' : '',
              usedInLine(deleteImpact('contract', contract.id)),
            ].filter(Boolean).join(' ') || 'Nothing else names this agreement.';
          }}
          onDelete={() => { deleteRecord('contract', contract.id); onClose(); }}
          note={`${plural(count, 'record', 'records')} covered`}
        />
      }
    >
      <CardStrip>
        <div className="flex items-center gap-2 flex-wrap">
          {contract.status === 'active' && <Chip accent="emerald" icon={Check}>In force</Chip>}
          {contract.status !== 'ended' && <DaysChip days={days} label={`Ends ${fmtDate(contract.endDate)}`} />}
          {contract.status !== 'ended' && (contract.autoRenew ? <Chip accent="violet">Auto-renews</Chip> : <Chip accent="gray">Manual renewal</Chip>)}
          {sold && <CompanyLink org={org} />}
          <DecisionChip contract={contract} />
        </div>
        <CustomFieldSlot kind="contract" record={contract} sectionId="strip" accent="lime" onChange={patchContract} />
      </CardStrip>

      <div className="px-5 py-4 space-y-5">
        <SlotSection kind="contract" record={contract} sectionId="renewal" collection="contracts" accent="lime">
          <RenewalBlock contract={contract} estate={estate} />
        </SlotSection>

        <div>
        <BlockHead label="Details" action={<EditToggle editing={editing} onToggle={() => { setEditing(v => !v); setPicking(false); }} />} />
        <Card className={DENSITY.cardPad}>
          {editing ? (
            <AgreementFields contract={contract} estate={estate} sold={sold}>
              <CustomFieldSlot bare kind="contract" record={contract} sectionId="facts" accent="lime" onChange={patchContract} />
            </AgreementFields>
          ) : <Facts columns={3} items={[
            { label: sold ? 'Client' : 'Vendor', value: contract.vendor,
              hint: multiCompany ? (sold ? 'We sold this agreement' : 'We bought this agreement') : null },
            { label: 'Owner', value: <Person directory={directory} id={contract.ownerId} /> },
            { label: 'Value', value: fmtMoney(contract.value) },
            { label: 'Term', value: `${fmtDate(contract.startDate)} → ${fmtDate(contract.endDate)}` },
            { label: 'Notice period', value: `${contract.noticeDays} days`, hint: `Decide by ${fmtDate(noticeBy)}` },
            contract.includedHoursPerMonth
              ? { label: 'Time included', value: `${contract.includedHoursPerMonth}h a month`, hint: 'Work beyond it is billable' }
              : null,
          ]}>
            <CustomFieldSlot bare kind="contract" record={contract} sectionId="facts" accent="lime" onChange={patchContract} />
          </Facts>}
          <NotesField kind="contract" record={contract} collection="contracts" accent="lime" />
        </Card>
        </div>

        <SlotSection kind="contract" record={contract} sectionId="covers" collection="contracts" accent="lime">
          <BlockHead label="What it covers"
            hint={count ? `${plural(covered.length, 'unit', 'units')} · ${plural(licenses.length, 'license', 'licenses')}` : null}
            action={editing ? (
              <Button variant="outline" size="xs" icon={Plus} aria-expanded={picking} onClick={() => setPicking(p => !p)}>
                Add a unit or license
              </Button>
            ) : null} />
          {editing && picking && (
            <div className="mb-2">
              <CoverPicker contract={contract} estate={estate} onClose={() => setPicking(false)} />
            </div>
          )}
          {count === 0 ? (
            <p className={cx('text-xs', t.textMuted)}>No unit or license names this agreement as its cover.</p>
          ) : (
            <div className={DENSITY.rowGap}>
              {licenses.map(lic => {
                const pos = licensePosition(lic);
                return (
                  <ListRow key={lic.id} accent="pink" icon={Key}
                    title={`${lic.product} · ${lic.vendor}`}
                    subtitle={`${pos.assigned} of ${lic.seatsOwned ?? '∞'} seats allocated`}
                    meta={<>
                      <PositionChip position={pos} />
                      {editing && <RemoveCover contract={contract} record={lic} />}
                    </>}
                    onClick={() => openCard('asset', lic.id)} />
                );
              })}
              {covered.map(asset => (
                <MiniAssetRow key={asset.id} asset={asset} models={models} directory={directory}
                  org={multiCompany ? companyOf(organizations, asset.orgId) : null}
                  remove={editing ? <RemoveCover contract={contract} record={asset} /> : null} />
              ))}
            </div>
          )}
        </SlotSection>

        <CommentsBlock kind="contract" id={contract.id} accent="lime" />
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * COMPLIANCE — the screen a SAM tool exists for
 * ------------------------------------------------------------------ */

function ComplianceTab({ estate, tabs }) {
  const { t, a } = useTheme();
  const { hardware, models, contracts, locations } = estate;
  /* A license retired when its agreement ended holds no seats and owes nothing:
   * it is history, not a position (W17.11). */
  const licenses = useMemo(() => estate.licenses.filter(l => l.status !== 'retired'), [estate.licenses]);
  const [q, setQ] = useState('');

  const needle = q.trim().toLowerCase();
  const rows = useMemo(() => licenses
    .map(lic => ({ lic, pos: licensePosition(lic), contract: byId(contracts, lic.contractId) }))
    .filter(({ lic }) => !needle || [lic.product, lic.vendor].join(' ').toLowerCase().includes(needle))
    // Sorted worst-first. Named x/y so the accent accessor `a` from useTheme
    // is not shadowed inside the comparator.
    .sort((x, y) => y.pos.exposure - x.pos.exposure), [licenses, contracts, needle]);

  const totals = useMemo(() => {
    let risk = 0, reclaim = 0, spend = 0, unpapered = 0;
    for (const { lic, pos, contract } of rows) {
      spend += annualSpend(lic);
      if (pos.key === 'over') risk += pos.exposure;
      if (pos.key === 'under') reclaim += pos.exposure;
      if (!contract) unpapered += 1;
    }
    return { risk, reclaim, spend, unpapered, exposure: risk + reclaim };
  }, [rows]);

  const overs = rows.filter(r => r.pos.key === 'over');
  const unders = rows.filter(r => r.pos.key === 'under');

  const outOfWarranty = hardware.filter(unit => {
    const w = warrantyState(unit);
    return w && w.key === 'expired' && unit.status !== 'retired';
  });
  const uncovered = hardware.filter(unit => !unit.contractId && unit.status !== 'retired');

  /* A report holds no records of its own: every row here is about a licence or
   * a unit, and opens THAT record's card over this report. They used to
   * navigate to the Software or Hardware tab to do it, so closing the card left
   * the reader on a list they had never opened. */
  const openRow = (id) => openCard('asset', id);

  return (
    <>
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="amber"
        title="Assets"
        subtitle={subsetLabel(rows.length, licenses.length,
          `${licenses.length} licensed products · ${fmtMoney(totals.exposure)} of exposure · ${totals.unpapered} with no contract on file`)}
        nav={tabs}
        filterBar={
          <FilterBar
            accent="amber"
            search={<ScopedSearch value={q} onChange={setQ} scope={`${licenses.length} products`} accent="amber" />}
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-5">
          {/* These are the module's finding, priced, and the report IS this screen. */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <ExposureTile label="Total exposure" value={fmtMoney(totals.exposure)} accent="amber" icon={Scale} />
            <ExposureTile label="Unlicensed use" value={fmtMoney(totals.risk)} accent="red" icon={ShieldAlert}
              hint={`${overs.length} products deployed beyond entitlement`} />
            <ExposureTile label="Reclaimable" value={fmtMoney(totals.reclaim)} accent="emerald" icon={TrendingDown}
              hint={`${unders.length} products with idle seats`} />
            <ExposureTile label="Annual license spend" value={fmtMoney(totals.spend)} accent="lime" icon={CircleDollarSign}
              hint={`${licenses.length} products · ${totals.unpapered} with no contract on file`} />
          </div>

          {overs.length > 0 && (
            <Section title="Over-deployed — fix or buy up">
              <div className="grid sm:grid-cols-2 gap-2">
                {overs.map(({ lic, pos, contract }) => (
                  <FindingCard key={lic.id} license={lic} position={pos} contract={contract} hue="red"
                    action={`Reclaim ${Math.abs(pos.delta)} allocations, or add ${Math.abs(pos.delta)} seats at ${fmtMoney(lic.costPerSeat)} each.`} />
                ))}
              </div>
            </Section>
          )}

          {unders.length > 0 && (
            <Section title="Under-used — money already spent">
              <div className="grid sm:grid-cols-2 gap-2">
                {unders.map(({ lic, pos, contract }) => (
                  <FindingCard key={lic.id} license={lic} position={pos} contract={contract} hue="amber"
                    action={`Drop to ${pos.assigned} seats at renewal and save ${fmtMoney(pos.exposure)} a year.`} />
                ))}
              </div>
            </Section>
          )}

          <Section title="License position by product">
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[52rem]">
                <thead>
                  <tr className={cx('border-b', t.border)}>
                    {['Product', 'Model', 'Owned', 'Allocated', 'Position', 'Per seat', 'Exposure', 'Renews'].map(h => (
                      <th key={h} className={cx('px-3 py-2 text-xs font-medium', t.textMuted)}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ lic, pos, contract }) => (
                    <tr key={lic.id} tabIndex={0}
                      className={cx('border-b last:border-0 cursor-pointer', t.borderLight, t.bgHover)}
                      onClick={() => openRow(lic.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter') openRow(lic.id); }}>
                      <td className="px-3 py-2">
                        <p className={cx('font-medium truncate', t.text)}>{lic.product}</p>
                        <p className={cx('text-xs truncate', t.textMuted)}>
                          {lic.vendor}{contract ? '' : ' · no contract on file'}
                        </p>
                      </td>
                      <td className={cx('px-3 py-2 text-xs', t.textSecondary)}>{LICENSE_MODEL[lic.licenseModel]?.label}</td>
                      <td className={cx('px-3 py-2 tabular-nums', t.text)}>{lic.seatsOwned ?? '∞'}</td>
                      <td className={cx('px-3 py-2 tabular-nums', t.text)}>{pos.assigned}</td>
                      <td className="px-3 py-2"><PositionChip position={pos} /></td>
                      <td className={cx('px-3 py-2 tabular-nums', t.textSecondary)}>{fmtMoney(lic.costPerSeat)}</td>
                      <td className={cx('px-3 py-2 tabular-nums font-medium',
                        pos.exposure > 0 ? a(POSITION[pos.key].hue).fg : t.textMuted)}>
                        {pos.exposure > 0 ? fmtMoney(pos.exposure) : '—'}
                      </td>
                      <td className={cx('px-3 py-2 text-xs whitespace-nowrap', t.textSecondary)}>{fmtDate(lic.renewalDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </Section>

          <Section title="Hardware cover">
            <div className="grid sm:grid-cols-2 gap-2 items-start">
              <CoverPanel icon={ShieldAlert} accent="red" title="Out of warranty"
                subtitle={`${outOfWarranty.length} units still in service`}
                units={outOfWarranty} models={models}
                empty="Everything in service is inside its warranty."
                chip={(unit) => <Chip accent="red">{Math.abs(daysUntil(unit.warrantyExpires))}d over</Chip>} />
              <CoverPanel icon={FileSignature} accent="amber" title="No maintenance contract"
                subtitle={`${uncovered.length} units with no agreement linked`}
                units={uncovered} models={models}
                empty="Every unit is covered by an agreement."
                chip={(unit) => <Chip accent="gray">{locationName(locations, unit.locationId)}</Chip>} />
            </div>
          </Section>
        </div>
      </PageBody>
    </>
  );
}

/**
 * One finding about the hardware, as a list of the units it is about.
 *
 * A LIST AS LONG AS ITS TITLE. The panel is headed "13 units with no agreement
 * linked" and used to print six of them and then "+7 more" as plain text —
 * with no filter anywhere in the module that could produce the other seven.
 * It opens at six because the two panels sit side by side, and the rest are
 * one button away, in place.
 */
function CoverPanel({ icon, accent, title, subtitle, units, models, empty, chip, initial = 6 }) {
  const { t } = useTheme();
  const [all, setAll] = useState(false);
  const shown = all ? units : units.slice(0, initial);
  return (
    <Panel icon={icon} accent={accent} title={title} subtitle={subtitle}
      action={units.length > initial && (
        <Button variant="ghost" size="xs" onClick={() => setAll(x => !x)}>
          {all ? `Show the first ${initial}` : `Show all ${units.length}`}
        </Button>
      )}>
      <div className={cx('divide-y', t.divideSoft)}>
        {shown.map(unit => (
          <button key={unit.id} onClick={() => openCard('asset', unit.id)}
            className={cx('w-full flex items-center gap-3 px-4 py-2 text-left', t.bgHover)}>
            <span className={cx('text-sm font-mono', t.text)}>{unit.assetTag}</span>
            <span className={cx('flex-1 text-xs truncate', t.textMuted)}>
              {modelLabel(byId(models, unit.modelId))}
            </span>
            {chip(unit)}
          </button>
        ))}
        {units.length === 0 && (
          <p className={cx('px-4 py-3 text-sm', t.textMuted)}>{empty}</p>
        )}
      </div>
    </Panel>
  );
}

function ExposureTile({ label, value, hint, accent, icon: Icon }) {
  const { t, a } = useTheme();
  const c = a(accent);
  return (
    <Card className={cx(DENSITY.cardPad, 'flex items-start gap-3')}>
      <IconTile icon={Icon} accent={accent} />
      <div className="min-w-0">
        <p className={cx('text-xl font-semibold tabular-nums leading-tight', c.fg)}>{value}</p>
        <p className={cx('text-xs font-medium mt-0.5', t.text)}>{label}</p>
        {hint && <p className={cx('text-[11px] mt-0.5 leading-snug', t.textMuted)}>{hint}</p>}
      </div>
    </Card>
  );
}

function FindingCard({ license, position, contract, hue, action }) {
  const { t, a } = useTheme();
  const c = a(hue);
  const noticeBy = contract ? contractClock(contract).noticeBy : null;
  const open = () => openCard('asset', license.id);
  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-2.5 border', c.border, 'cursor-pointer')}
      role="button" tabIndex={0} onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      <div className="flex items-start gap-3">
        <IconTile icon={Key} accent={hue} />
        <div className="min-w-0 flex-1">
          <p className={cx('text-sm font-medium truncate', t.text)}>{license.product}</p>
          <p className={cx('text-xs truncate', t.textMuted)}>{license.vendor} · renews {fmtDate(license.renewalDate)}</p>
        </div>
        <span className="text-right flex-shrink-0">
          <span className={cx('block text-lg font-semibold tabular-nums leading-tight', c.fg)}>{fmtMoney(position.exposure)}</span>
          <span className={cx('block text-xs font-medium', t.textMuted)}>
            {position.key === 'over' ? 'unlicensed' : 'per year'}
          </span>
        </span>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <Chip accent={hue}>{position.assigned} allocated</Chip>
        <Chip accent="blue">{license.seatsOwned} owned</Chip>
        <PositionChip position={position} />
      </div>
      <p className={cx('text-xs leading-relaxed', t.textSecondary)}>{action}</p>
      {contract?.autoRenew && (
        <p className={cx('text-xs leading-relaxed', a('amber').fg)}>
          {contract.name} auto-renews — notice must be served by {fmtDate(noticeBy)}.
        </p>
      )}
      {!contract && (
        <p className={cx('text-xs leading-relaxed', t.textMuted)}>
          No contract on file — paper it before the next renewal.
        </p>
      )}
    </Card>
  );
}

/* ==================================================================== *
 * CREATE, EDIT AND DELETE — W17.10.12
 *
 * Phil, 2026-12-11: "we need to have the full CRUD functions available on
 * page/item for this product to be viable to show as a demo." Until then a
 * unit, a license, a site and an agreement could only be read and moved.
 *
 *   create   a "New …" primary on each tab opens the kind's card as a DRAFT
 *            (`?card=asset:new-unit`, `asset:new-license`, `location:new`,
 *            `contract:new`, `assetmodel:new`). Nothing exists until Create —
 *            a half-typed unit would turn up in every picker — and Create is
 *            disabled until the required fields are filled. The person card's
 *            pattern (`Users.jsx`, PersonDraft).
 *   edit     "Edit details" on each card turns its facts into a three-across
 *            grid. A typed value saves when you leave the field; a picked
 *            value saves when picked — the person card's way.
 *   delete   the shared typed confirmation (`RecordFooter`), and
 *            `src/lib/deleteRecord.js` cleans every reference: a deleted unit
 *            leaves its holder, tickets, changes and agreements; a license
 *            releases its seats; an agreement uncovers what it covered and
 *            closes its open renewal task; a site leaves its units with no
 *            location and its child sites with no parent. An asset model a
 *            unit still uses is refused, and says how many.
 * ==================================================================== */

const DRAFT_UNIT = 'new-unit';
const DRAFT_LICENSE = 'new-license';
const NEW_ID = 'new';

/* A received unit is in stock, on its way, or straight off to the depot — never deployed to nobody. */
const RECEIVED_STATUSES = ['in_stock', 'in_transit', 'in_repair'];

function addMonths(date, months) {
  if (!date || !months) return null;
  const d = new Date(`${date}T00:00:00`);
  d.setMonth(d.getMonth() + Number(months));
  return d.toISOString().slice(0, 10);
}

function numberOrNull(v) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Another record already wears this asset tag. Read across every company's units: a tag is unique everywhere. */
function tagTaken(tag, exceptId = null) {
  const want = String(tag || '').trim().toLowerCase();
  if (!want) return null;
  return (getState().assets || []).find(x => x.id !== exceptId && String(x.assetTag || '').toLowerCase() === want) || null;
}

/* The pick lists the edit grids and the drafts share. */
function statusItems(keys) {
  return keys.map(k => ({ value: k, label: statusLabel(k), hue: STATUS[k]?.hue }));
}
function modelItems(models) {
  return models.map(m => ({ value: m.id, label: modelLabel(m), hint: categoryMeta(m.category).label, icon: categoryMeta(m.category).icon }));
}
function siteItems(locations, { none = 'No location', exclude = null } = {}) {
  return [
    { value: null, label: none },
    ...locations.filter(l => !exclude || !exclude.has(l.id))
      .map(l => ({ value: l.id, label: l.name, hint: locationTypeMeta(l.type).label, icon: locationTypeMeta(l.type).icon })),
  ];
}
function peopleItems(directory, keep = [], none = 'Nobody') {
  return [
    { value: null, label: none },
    ...offerable(directory, keep.filter(Boolean)).map(p => ({ value: p.id, label: p.name, hint: p.title, icon: User })),
  ];
}
function contractItems(contracts) {
  return [
    { value: null, label: 'None on file' },
    ...contracts.filter(c => c.status !== 'ended').map(c => ({ value: c.id, label: c.name, hint: c.vendor, icon: FileSignature })),
  ];
}

/* ---------- the pieces ---------- */

/** Edit details / Done — the neutral outline: the card's one colored action is its footer's. */
function EditToggle({ editing, onToggle, label = 'Edit details' }) {
  return (
    <Button size="xs" variant="outline" icon={editing ? Check : PencilLine} aria-pressed={editing} onClick={onToggle}>
      {editing ? 'Done' : label}
    </Button>
  );
}

/** Field grids run three across. */
function EditGrid({ children }) {
  return <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">{children}</div>;
}

/**
 * A typed value on a record that exists — saved when the reader leaves the
 * field (or presses Enter), never per keystroke. A value that cannot be saved
 * says so in words and keeps what was typed.
 */
function CommitInput({ label, value, onCommit, accent, type = 'text', required, hint, placeholder, validate, min }) {
  const shown = value == null ? '' : String(value);
  const [text, setText] = useState(shown);
  const [error, setError] = useState(null);
  useEffect(() => { setText(shown); setError(null); }, [shown]);
  const commit = () => {
    const raw = text.trim();
    if (raw === shown) { setError(null); return; }
    if (required && !raw) { setError(`${label} cannot be empty. Not saved.`); return; }
    const next = type === 'number' ? numberOrNull(raw) : (raw || null);
    if (type === 'number' && raw && next == null) { setError('Enter a number. Not saved.'); return; }
    if (type === 'number' && next != null && min != null && next < min) { setError(`At least ${min}. Not saved.`); return; }
    const problem = validate ? validate(next) : null;
    if (problem) { setError(`${problem} Not saved.`); return; }
    setError(null);
    onCommit(next);
  };
  return (
    <Field label={label} hint={hint} required={required} error={error}>
      <Input accent={accent} aria-label={label} type={type} value={text} placeholder={placeholder} min={min}
        onChange={(e) => setText(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    </Field>
  );
}

/** A typed value in a draft — held in the draft until Create. */
function DraftInput({ label, value, onChange, accent, type = 'text', required, hint, error, placeholder, autoFocus, min }) {
  return (
    <Field label={label} hint={hint} required={required} error={error}>
      <Input accent={accent} aria-label={label} type={type} value={value} placeholder={placeholder} autoFocus={autoFocus} min={min}
        onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

/**
 * A value that can be changed, shown once: a dropdown showing the value
 * (`ValuePill`), a status filled in its color. The pick is the save.
 */
function ValueField({ label, value, items, onPick, accent, required, hint, placeholder = 'Not set' }) {
  const [open, setOpen] = useState(false);
  const current = items.find(i => i.value === value) || null;
  return (
    <Field label={label} hint={hint} required={required}>
      <div className="relative">
        <ValuePill name={label} label={current ? current.label : placeholder} icon={current?.icon}
          hue={current?.hue} filled={!!current?.hue} open={open} onClick={() => setOpen(o => !o)} className="w-full" />
        <Menu open={open} onClose={() => setOpen(false)} width="w-72">
          <MenuLabel>{label}</MenuLabel>
          <div className="max-h-72 overflow-y-auto">
            {items.map(i => (
              <MenuItem key={String(i.value)} icon={i.icon} label={i.label} hint={i.hint} accent={accent}
                selected={i.value === value} onClick={() => { setOpen(false); onPick(i.value); }} />
            ))}
          </div>
        </Menu>
      </div>
    </Field>
  );
}

/**
 * THE DRAFT CARD — one frame for the five drafts. The title is what has been
 * typed; the footer line says nothing is saved yet, or what is still missing;
 * Create is the one colored action and stays disabled until it can succeed.
 * A create whose write did not land says so and keeps every entry.
 */
function DraftCard({ accent, icon, title, subtitle, noun, problem, touched, failed, gradient, onCreate, onClose, children }) {
  return (
    <Modal
      record
      open
      onClose={onClose}
      accent={accent}
      size="modalLg"
      icon={icon}
      title={title}
      subtitle={subtitle}
      bodyClassName="p-0"
      footer={
        <>
          <DraftNote failed={failed} problem={touched ? problem : null} noun={noun} />
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onClose}>Close</Button>
            <Button variant="grad" module="assets" gradient={gradient} icon={Check} disabled={!!problem} onClick={onCreate}>
              Create {noun}
            </Button>
          </div>
        </>
      }
    >
      <div className="px-5 py-4">
        <EditGrid>{children}</EditGrid>
      </div>
    </Modal>
  );
}

function DraftNote({ failed, problem, noun }) {
  const { t } = useTheme();
  if (failed) return <span role="alert" className={cx('text-xs min-w-0 truncate', t.text)}>{failed}</span>;
  return <span className={cx('text-xs min-w-0 truncate', t.textMuted)}>{problem || `Nothing is saved until you create the ${noun}.`}</span>;
}

/** Write a new record and confirm it landed. Returns true when it is in the store. */
function writeNew(collection, record) {
  addTo(collection, record);
  return (getState()[collection] || []).some(r => r.id === record.id);
}

/** The draft's address becomes the record's own, so Back and a reload land on a real record. */
function openCreated(kind, id) {
  closeCard();
  openCard(kind, id);
}

/* ---------- cover: a unit or license and the agreement over it ----------
 *
 * Cover is stored both ways today — `asset.contractId` (the agreement a unit
 * names) and `contract.assetIds` / `licenseIds` (what an agreement lists) — and
 * the renewal engine reads either. Every edit here writes both, in one update,
 * so the unit card and the agreement card never disagree. A unit can sit in
 * more than one agreement's list; only the one it names is moved. */

function coverList(record) {
  return record.kind === 'software' ? 'licenseIds' : 'assetIds';
}

/** The agreement a unit or license names, changed from its own card. */
function setCover(record, contractId) {
  const list = coverList(record);
  const was = record.contractId || null;
  update(s => ({
    ...s,
    assets: (s.assets || []).map(x => (x.id === record.id ? { ...x, contractId: contractId || null } : x)),
    contracts: (s.contracts || []).map(c => {
      const ids = c[list] || [];
      if (c.id === contractId && !ids.includes(record.id)) return { ...c, [list]: [...ids, record.id] };
      if (c.id === was && c.id !== contractId && ids.includes(record.id)) return { ...c, [list]: ids.filter(x => x !== record.id) };
      return c;
    }),
  }));
}

/** Add a unit or license to what an agreement covers, from the agreement's card. */
function addCover(contract, record) {
  const list = coverList(record);
  update(s => ({
    ...s,
    contracts: (s.contracts || []).map(c => (c.id === contract.id && !(c[list] || []).includes(record.id)
      ? { ...c, [list]: [...(c[list] || []), record.id] } : c)),
    assets: (s.assets || []).map(x => (x.id === record.id && !x.contractId ? { ...x, contractId: contract.id } : x)),
  }));
}

function removeCover(contract, record) {
  const list = coverList(record);
  update(s => ({
    ...s,
    contracts: (s.contracts || []).map(c => (c.id === contract.id ? { ...c, [list]: (c[list] || []).filter(x => x !== record.id) } : c)),
    assets: (s.assets || []).map(x => (x.id === record.id && x.contractId === contract.id ? { ...x, contractId: null } : x)),
  }));
}

function RemoveCover({ contract, record }) {
  const name = record.kind === 'software' ? record.product : record.assetTag;
  return (
    <IconButton icon={X} label={`Remove ${name} from this agreement`} accent="red"
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); removeCover(contract, record); }} />
  );
}

/** The change card's affected-asset picker, pointed at an agreement's cover. */
function CoverPicker({ contract, estate, onClose }) {
  const { assets, models } = estate;
  const listed = new Set([...(contract.assetIds || []), ...(contract.licenseIds || [])]);
  const rows = useMemo(() => assets.filter(x => !listed.has(x.id) && x.status !== 'retired').map(x => {
    if (x.kind === 'software') {
      return { id: x.id, icon: Key, accent: 'pink', title: x.product, subtitle: joinDots(['License', x.vendor]),
        search: `${x.product} ${x.vendor || ''} license`.toLowerCase() };
    }
    const model = byId(models, x.modelId);
    const meta = categoryMeta(model?.category);
    return { id: x.id, icon: meta.icon, accent: 'cyan', title: `${x.assetTag} · ${modelLabel(model)}`, subtitle: joinDots([meta.label, x.serial]),
      search: `${x.assetTag} ${modelLabel(model)} ${x.serial || ''} ${meta.label}`.toLowerCase() };
  }), [assets, models, contract.assetIds, contract.licenseIds]);
  return (
    <InlinePicker accent="lime" verb="Add" title="Add a unit or license" hint="Something this agreement covers"
      placeholder="Search the estate…" rows={rows} empty="Everything in the estate is already on this agreement."
      onPick={(id) => { const rec = byId(assets, id); if (rec) addCover(contract, rec); }}
      onClose={onClose} />
  );
}

/* ---------- the edit grids ---------- */

function UnitFields({ asset, estate, children }) {
  const { models, directory, contracts } = estate;
  const model = byId(models, asset.modelId);
  const patch = (p) => patchIn('assets', asset.id, p);
  return (
    <EditGrid>
      <CommitInput label="Asset tag" required accent="cyan" value={asset.assetTag} onCommit={(v) => patch({ assetTag: v })}
        validate={(v) => { const other = tagTaken(v, asset.id); return other ? `${other.assetTag} is already the tag of another unit.` : null; }} />
      <CommitInput label="Serial" accent="cyan" value={asset.serial} onCommit={(v) => patch({ serial: v })} />
      <ValueField label="Model" accent="cyan" value={asset.modelId} items={modelItems(models)} onPick={(v) => patch({ modelId: v })} />
      <CommitInput label="Purchased" type="date" accent="cyan" value={asset.purchaseDate} onCommit={(v) => patch({ purchaseDate: v })} />
      <CommitInput label="Cost" type="number" min={0} accent="cyan" value={asset.cost} onCommit={(v) => patch({ cost: v })} />
      <CommitInput label="Warranty ends" type="date" accent="cyan" value={asset.warrantyExpires} onCommit={(v) => patch({ warrantyExpires: v })} />
      <CommitInput label="End of life" type="date" accent="cyan" value={asset.eol}
        hint={asset.eol ? 'Set on this unit' : model?.eol ? `Empty uses the model’s, ${fmtDate(model.eol)}` : null}
        onCommit={(v) => patch({ eol: v })} />
      <ValueField label="Managed by" accent="cyan" value={asset.managedById || null}
        items={peopleItems(directory, [asset.managedById],
          model?.managedById ? `${personName(directory, model.managedById)}, from the model` : 'Nobody')}
        onPick={(v) => patch({ managedById: v })} />
      <ValueField label="Contract" accent="cyan" value={asset.contractId || null} items={contractItems(contracts)}
        onPick={(v) => setCover(asset, v)} />
      {children}
    </EditGrid>
  );
}

function LicenseFields({ license, estate, children }) {
  const { directory, contracts } = estate;
  const patch = (p) => patchIn('assets', license.id, p);
  return (
    <EditGrid>
      <CommitInput label="Product" required accent="pink" value={license.product} onCommit={(v) => patch({ product: v })} />
      <CommitInput label="Vendor" accent="pink" value={license.vendor} onCommit={(v) => patch({ vendor: v })} />
      <CommitInput label="Cost per seat" type="number" min={0} accent="pink" value={license.costPerSeat} hint="Annual"
        onCommit={(v) => patch({ costPerSeat: v })} />
      <CommitInput label="Renews" type="date" accent="pink" value={license.renewalDate} onCommit={(v) => patch({ renewalDate: v })} />
      <ValueField label="Term" accent="pink" value={license.contractType || null}
        items={Object.entries(LICENSE_TERM).map(([value, label]) => ({ value, label }))}
        onPick={(v) => patch({ contractType: v })} />
      <ValueField label="License model" accent="pink" value={license.licenseModel || null}
        items={Object.entries(LICENSE_MODEL).map(([value, m]) => ({ value, label: m.label, hint: m.hint }))}
        onPick={(v) => patch(v === 'site' ? { licenseModel: v, seatsOwned: null } : { licenseModel: v, seatsOwned: license.seatsOwned ?? Math.max(1, seatsUsed(license)) })} />
      <ValueField label="Owner" accent="pink" value={license.managedById || null}
        items={peopleItems(directory, [license.managedById])} onPick={(v) => patch({ managedById: v })} />
      <ValueField label="Contract" accent="pink" value={license.contractId || null} items={contractItems(contracts)}
        onPick={(v) => setCover(license, v)} />
      {children}
    </EditGrid>
  );
}

function AgreementFields({ contract, estate, sold, children }) {
  const { directory } = estate;
  const patch = (p) => patchIn('contracts', contract.id, p);
  return (
    <EditGrid>
      <CommitInput label="Name" required accent="lime" value={contract.name} onCommit={(v) => patch({ name: v })} />
      <CommitInput label={sold ? 'Client' : 'Vendor'} required accent="lime" value={contract.vendor} onCommit={(v) => patch({ vendor: v })} />
      <ValueField label="Owner" accent="lime" value={contract.ownerId || null}
        items={peopleItems(directory, [contract.ownerId])} onPick={(v) => patch({ ownerId: v })} />
      <CommitInput label="Value" type="number" min={0} accent="lime" value={contract.value} onCommit={(v) => patch({ value: v })} />
      <CommitInput label="Starts" type="date" accent="lime" value={contract.startDate} onCommit={(v) => patch({ startDate: v })}
        validate={(v) => (v && contract.endDate && v > contract.endDate ? 'It cannot start after it ends.' : null)} />
      <CommitInput label="Ends" type="date" accent="lime" value={contract.endDate} onCommit={(v) => patch({ endDate: v })}
        validate={(v) => (v && contract.startDate && v < contract.startDate ? 'It cannot end before it starts.' : null)} />
      <CommitInput label="Notice period" type="number" min={0} accent="lime" value={contract.noticeDays} hint="Days before the end"
        onCommit={(v) => patch({ noticeDays: v ?? 0 })} />
      <ValueField label="Type" accent="lime" value={contract.type || null}
        items={Object.entries(CONTRACT_TYPE).map(([value, label]) => ({ value, label }))}
        onPick={(v) => patch({ type: v })} />
      {children}
    </EditGrid>
  );
}

function LocationFields({ location, locations }) {
  const patch = (p) => patchIn('locations', location.id, p);
  /* A site cannot sit inside itself or inside a site beneath it. */
  const own = withDescendants(locations, location.id);
  return (
    <EditGrid>
      <CommitInput label="Name" required accent="emerald" value={location.name} onCommit={(v) => patch({ name: v })} />
      <ValueField label="Kind" accent="emerald" value={location.type || null}
        items={Object.entries(LOCATION_TYPE).map(([value, m]) => ({ value, label: m.label, icon: m.icon }))}
        onPick={(v) => patch({ type: v })} />
      <ValueField label="Parent site" accent="emerald" value={location.parentId || null}
        items={siteItems(locations, { none: 'Top level', exclude: own })} onPick={(v) => patch({ parentId: v })} />
      <CommitInput label="Address" accent="emerald" value={location.address} onCommit={(v) => patch({ address: v })} />
      <CommitInput label="Time zone" accent="emerald" value={location.timezone} onCommit={(v) => patch({ timezone: v })} />
      <CommitInput label="Desks" type="number" min={0} accent="emerald" value={location.seats} onCommit={(v) => patch({ seats: v })} />
    </EditGrid>
  );
}

/* ---------- the drafts ---------- */

function UnitDraft({ onClose }) {
  const estate = useEstate();
  const { models, locations, currentUser } = estate;
  const [d, setD] = useState({ modelId: null, assetTag: '', serial: '', status: 'in_stock', locationId: null, purchaseDate: '', cost: '', warrantyExpires: '' });
  const [failed, setFailed] = useState(null);
  const set = (p) => setD(x => ({ ...x, ...p }));
  const model = byId(models, d.modelId);
  const sites = locations.filter(l => l.type !== 'region');
  const taken = tagTaken(d.assetTag);
  const problem = !d.modelId ? 'Choose a model.'
    : !d.assetTag.trim() ? 'Give it an asset tag.'
      : taken ? `${taken.assetTag} is already the tag of another unit.`
        : null;
  const warrantyFromModel = addMonths(d.purchaseDate, model?.defaults?.warrantyMonths);

  const create = () => {
    if (problem) return;
    const id = uid('ast');
    const locationId = d.locationId || null;
    const record = {
      kind: 'hardware', id, assetTag: d.assetTag.trim(), serial: d.serial.trim() || null, modelId: d.modelId,
      status: d.status, assignmentType: null, assignedToId: null, locationId, managedById: null, supportQueueId: null,
      notes: '', catalogItemIds: [], contractId: null, dependsOnIds: null,
      purchaseDate: d.purchaseDate || null, cost: numberOrNull(d.cost), vendor: model?.defaults?.vendor || null,
      warrantyExpires: d.warrantyExpires || warrantyFromModel || null, poNumber: null, custom: {}, orgId: selfOrgId(),
      /* Stock arrives by being created, and the trail's first line says so. */
      history: [{ id: uid('hev'), at: today(), action: 'received', byId: currentUser?.id || null,
        toType: locationId ? 'location' : null, toId: locationId, note: 'Received and entered by hand.' }],
    };
    if (!writeNew('assets', record)) { setFailed('Not created — the save failed. Your entries are still here.'); return; }
    openCreated('asset', id);
  };

  return (
    <DraftCard accent="cyan" icon={PackageOpen} gradient={FLAT.hardware} noun="unit"
      title={d.assetTag.trim() ? `${d.assetTag.trim()}${model ? ` — ${modelLabel(model)}` : ''}` : 'New unit'}
      subtitle={model ? categoryMeta(model.category).label : 'Hardware'}
      problem={problem} touched={!!(d.modelId || d.assetTag)} failed={failed} onCreate={create} onClose={onClose}>
      <ValueField label="Model" required accent="cyan" value={d.modelId} items={modelItems(models)} placeholder="Choose a model"
        onPick={(v) => set({ modelId: v })} />
      <DraftInput label="Asset tag" required accent="cyan" value={d.assetTag} placeholder="e.g. NW-LT-0201" autoFocus
        error={taken ? `${taken.assetTag} is already the tag of another unit.` : null} onChange={(v) => set({ assetTag: v })} />
      <DraftInput label="Serial" accent="cyan" value={d.serial} onChange={(v) => set({ serial: v })} />
      <ValueField label="Status" accent="cyan" value={d.status} items={statusItems(RECEIVED_STATUSES)} onPick={(v) => set({ status: v })} />
      <ValueField label="Location" accent="cyan" value={d.locationId} items={siteItems(sites)} onPick={(v) => set({ locationId: v })} />
      <DraftInput label="Purchased" type="date" accent="cyan" value={d.purchaseDate} onChange={(v) => set({ purchaseDate: v })} />
      <DraftInput label="Cost" type="number" min={0} accent="cyan" value={d.cost} placeholder={model?.defaults?.cost ? String(model.defaults.cost) : ''}
        onChange={(v) => set({ cost: v })} />
      <DraftInput label="Warranty ends" type="date" accent="cyan" value={d.warrantyExpires}
        hint={!d.warrantyExpires && warrantyFromModel ? `Empty uses the model’s ${model.defaults.warrantyMonths} months: ${fmtDate(warrantyFromModel)}` : null}
        onChange={(v) => set({ warrantyExpires: v })} />
    </DraftCard>
  );
}

function LicenseDraft({ onClose }) {
  const { directory } = useEstate();
  const [d, setD] = useState({ product: '', vendor: '', seatsOwned: '', costPerSeat: '', licenseModel: 'per_seat', renewalDate: '', managedById: null });
  const [failed, setFailed] = useState(null);
  const set = (p) => setD(x => ({ ...x, ...p }));
  const site = d.licenseModel === 'site';
  const seats = numberOrNull(d.seatsOwned);
  const problem = !d.product.trim() ? 'Name the product.'
    : !site && !(seats >= 1) ? 'Seats owned must be at least 1.'
      : null;

  const create = () => {
    if (problem) return;
    const id = uid('lic');
    const record = {
      kind: 'software', id, product: d.product.trim(), vendor: d.vendor.trim() || null, version: null, status: 'deployed',
      licenseModel: d.licenseModel, contractType: 'subscription', seatsOwned: site ? null : Math.floor(seats),
      costPerSeat: numberOrNull(d.costPerSeat), renewalDate: d.renewalDate || null, managedById: d.managedById || null,
      supportQueueId: null, contractId: null, catalogItemIds: [], allocations: [], notes: '', custom: {}, orgId: selfOrgId(),
    };
    if (!writeNew('assets', record)) { setFailed('Not created — the save failed. Your entries are still here.'); return; }
    openCreated('asset', id);
  };

  return (
    <DraftCard accent="pink" icon={Key} gradient={FLAT.software} noun="license"
      title={d.product.trim() || 'New license'} subtitle={joinDots([d.vendor.trim() || 'Software', LICENSE_MODEL[d.licenseModel]?.label])}
      problem={problem} touched={!!(d.product || d.seatsOwned)} failed={failed} onCreate={create} onClose={onClose}>
      <DraftInput label="Product" required accent="pink" value={d.product} placeholder="e.g. Figma Organization" autoFocus
        onChange={(v) => set({ product: v })} />
      <DraftInput label="Vendor" accent="pink" value={d.vendor} onChange={(v) => set({ vendor: v })} />
      <ValueField label="License model" accent="pink" value={d.licenseModel}
        items={Object.entries(LICENSE_MODEL).map(([value, m]) => ({ value, label: m.label, hint: m.hint }))}
        onPick={(v) => set({ licenseModel: v })} />
      {!site && (
        <DraftInput label="Seats owned" required type="number" min={1} accent="pink" value={d.seatsOwned}
          onChange={(v) => set({ seatsOwned: v })} />
      )}
      <DraftInput label="Cost per seat" type="number" min={0} accent="pink" value={d.costPerSeat} hint="Annual"
        onChange={(v) => set({ costPerSeat: v })} />
      <DraftInput label="Renews" type="date" accent="pink" value={d.renewalDate} onChange={(v) => set({ renewalDate: v })} />
      <ValueField label="Owner" accent="pink" value={d.managedById} items={peopleItems(directory)} onPick={(v) => set({ managedById: v })} />
    </DraftCard>
  );
}

function AgreementDraft({ onClose }) {
  const { directory, currentUser } = useEstate();
  const [d, setD] = useState({ name: '', vendor: '', type: 'support', ownerId: currentUser?.id || null, value: '', startDate: today(), endDate: '', noticeDays: '30' });
  const [failed, setFailed] = useState(null);
  const set = (p) => setD(x => ({ ...x, ...p }));
  const backwards = d.startDate && d.endDate && d.endDate < d.startDate;
  const problem = !d.name.trim() ? 'Name the agreement.'
    : !d.vendor.trim() ? 'Name the vendor.'
      : backwards ? 'It cannot end before it starts.'
        : null;

  const create = () => {
    if (problem) return;
    const id = uid('ctr');
    const record = {
      id, name: d.name.trim(), vendor: d.vendor.trim(), type: d.type, startDate: d.startDate || null, endDate: d.endDate || null,
      value: numberOrNull(d.value), currency: 'USD', autoRenew: false, noticeDays: numberOrNull(d.noticeDays) ?? 0,
      ownerId: d.ownerId || null, status: 'active', assetIds: [], licenseIds: [], notes: '', custom: {}, orgId: selfOrgId(),
    };
    if (!writeNew('contracts', record)) { setFailed('Not created — the save failed. Your entries are still here.'); return; }
    openCreated('contract', id);
  };

  return (
    <DraftCard accent="lime" icon={FileSignature} noun="agreement"
      title={d.name.trim() || 'New agreement'} subtitle={joinDots([d.vendor.trim() || 'Agreement', CONTRACT_TYPE[d.type]])}
      problem={problem} touched={!!(d.name || d.vendor)} failed={failed} onCreate={create} onClose={onClose}>
      <DraftInput label="Name" required accent="lime" value={d.name} placeholder="e.g. Zoom Business Plan" autoFocus onChange={(v) => set({ name: v })} />
      <DraftInput label="Vendor" required accent="lime" value={d.vendor} onChange={(v) => set({ vendor: v })} />
      <ValueField label="Owner" accent="lime" value={d.ownerId} items={peopleItems(directory, [d.ownerId])} onPick={(v) => set({ ownerId: v })} />
      <DraftInput label="Value" type="number" min={0} accent="lime" value={d.value} onChange={(v) => set({ value: v })} />
      <DraftInput label="Starts" type="date" accent="lime" value={d.startDate} onChange={(v) => set({ startDate: v })} />
      <DraftInput label="Ends" type="date" accent="lime" value={d.endDate} error={backwards ? 'It cannot end before it starts.' : null}
        onChange={(v) => set({ endDate: v })} />
      <DraftInput label="Notice period" type="number" min={0} accent="lime" value={d.noticeDays} hint="Days before the end"
        onChange={(v) => set({ noticeDays: v })} />
      <ValueField label="Type" accent="lime" value={d.type}
        items={Object.entries(CONTRACT_TYPE).map(([value, label]) => ({ value, label }))} onPick={(v) => set({ type: v })} />
    </DraftCard>
  );
}

function LocationDraft({ onClose }) {
  const { locations } = useEstate();
  const [d, setD] = useState({ name: '', type: 'office', parentId: null, address: '' });
  const [failed, setFailed] = useState(null);
  const set = (p) => setD(x => ({ ...x, ...p }));
  const problem = !d.name.trim() ? 'Name the location.' : null;
  const meta = locationTypeMeta(d.type);

  const create = () => {
    if (problem) return;
    const id = uid('loc');
    const record = { id, name: d.name.trim(), type: d.type, parentId: d.parentId || null, address: d.address.trim() || null,
      timezone: null, siteLeadId: null, seats: null, notes: '' };
    if (!writeNew('locations', record)) { setFailed('Not created — the save failed. Your entries are still here.'); return; }
    openCreated('location', id);
  };

  return (
    <DraftCard accent="emerald" icon={meta.icon} noun="location"
      title={d.name.trim() || 'New location'} subtitle={joinDots([meta.label, d.address.trim()])}
      problem={problem} touched={!!d.name} failed={failed} onCreate={create} onClose={onClose}>
      <DraftInput label="Name" required accent="emerald" value={d.name} placeholder="e.g. Denver office" autoFocus onChange={(v) => set({ name: v })} />
      <ValueField label="Kind" accent="emerald" value={d.type}
        items={Object.entries(LOCATION_TYPE).map(([value, m]) => ({ value, label: m.label, icon: m.icon }))}
        onPick={(v) => set({ type: v })} />
      <ValueField label="Parent site" accent="emerald" value={d.parentId} items={siteItems(locations, { none: 'Top level' })}
        onPick={(v) => set({ parentId: v })} />
      <DraftInput label="Address" accent="emerald" value={d.address} onChange={(v) => set({ address: v })} />
    </DraftCard>
  );
}

/* ---------- models ---------- */

/**
 * MODELS — the kinds of hardware the estate buys (W17.10.12). A unit names
 * one; a service item's "provisions" reads the same `assetModels` collection.
 * List → card, like every other list in the module.
 */
function ModelsTab({ estate, tabs }) {
  const { models, hardware } = estate;
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const units = useMemo(() => optionCounts(hardware, a => a.modelId), [hardware]);
  const rows = models
    .filter(m => !needle || [m.name, m.manufacturer, categoryMeta(m.category).label].join(' ').toLowerCase().includes(needle))
    .sort((x, y) => modelLabel(x).localeCompare(modelLabel(y)));

  return (
    <>
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="cyan"
        title="Assets"
        subtitle={subsetLabel(rows.length, models.length, `${plural(models.length, 'model', 'models')} · ${plural(hardware.length, 'unit', 'units')} between them`)}
        nav={tabs}
        primary={<Button variant="grad" module="assets" icon={Plus} onClick={() => openCard('assetmodel', NEW_ID)}>New model</Button>}
        filterBar={
          <FilterBar accent="cyan"
            search={<ScopedSearch value={q} onChange={setQ} scope={plural(models.length, 'model', 'models')} accent="cyan" />} />
        }
      />
      <PageBody width="max-w-6xl">
        {rows.length === 0 ? (
          <EmptyState icon={Tag} title="No models match"
            action={<Button variant="outline" onClick={() => setQ('')}>Clear search</Button>} />
        ) : (
          <div className={DENSITY.rowGap}>
            {rows.map(m => {
              const meta = categoryMeta(m.category);
              const n = units.get(m.id) || 0;
              return (
                <ListRow key={m.id} accent="cyan" icon={meta.icon} onClick={() => openCard('assetmodel', m.id)}
                  title={modelLabel(m)}
                  subtitle={joinDots([meta.label, plural(n, 'unit', 'units'),
                    m.defaults?.warrantyMonths ? `${m.defaults.warrantyMonths}-month warranty` : null])} />
              );
            })}
          </div>
        )}
      </PageBody>
    </>
  );
}

export function AssetModelCard({ id, onClose }) {
  if (id === NEW_ID) return <ModelDraft onClose={onClose} />;
  return <ModelRecord id={id} onClose={onClose} />;
}

function ModelRecord({ id, onClose }) {
  const { t } = useTheme();
  const estate = useEstate();
  const { models, hardware, directory, organizations, multiCompany } = estate;
  const [editing, setEditing] = useState(false);
  const model = byId(models, id);
  if (!model) return <CardMissing kind="assetmodel" id={id} />;
  const meta = categoryMeta(model.category);
  const units = hardware.filter(a => a.modelId === model.id);
  const patch = (p) => patchIn('assetModels', model.id, p);

  return (
    <Modal
      record
      open
      onClose={onClose}
      accent="cyan"
      size="modalLg"
      icon={meta.icon}
      title={modelLabel(model)}
      subtitle={joinDots([meta.label, plural(units.length, 'unit', 'units')])}
      bodyClassName="p-0"
      footer={
        <RecordFooter
          kind="model"
          name={model.name}
          onClose={onClose}
          refusal={() => refusal(getState(), 'assetmodel', model.id)}
          cascadeNote={() => usedInLine(deleteImpact('assetmodel', model.id)) || 'No unit or service item uses this model.'}
          onDelete={() => { deleteRecord('assetmodel', model.id); onClose(); }}
          note={plural(units.length, 'unit', 'units')}
        />
      }
    >
      <div className="px-5 py-4 space-y-5">
        <div>
          <BlockHead label="Details" action={<EditToggle editing={editing} onToggle={() => setEditing(v => !v)} />} />
          <Card className={DENSITY.cardPad}>
            {editing ? (
              <EditGrid>
                <CommitInput label="Name" required accent="cyan" value={model.name} onCommit={(v) => patch({ name: v })} />
                <CommitInput label="Manufacturer" accent="cyan" value={model.manufacturer} onCommit={(v) => patch({ manufacturer: v })} />
                <ValueField label="Category" accent="cyan" value={model.category || null}
                  items={Object.entries(CATEGORY).map(([value, c]) => ({ value, label: c.label, icon: c.icon }))}
                  onPick={(v) => patch({ category: v })} />
                <CommitInput label="Default warranty" type="number" min={0} accent="cyan" value={model.defaults?.warrantyMonths} hint="Months"
                  onCommit={(v) => patch({ defaults: { ...(model.defaults || {}), warrantyMonths: v } })} />
                <CommitInput label="End of life" type="date" accent="cyan" value={model.eol} onCommit={(v) => patch({ eol: v })} />
                <ValueField label="Managed by" accent="cyan" value={model.managedById || null}
                  items={peopleItems(directory, [model.managedById])} onPick={(v) => patch({ managedById: v })} />
              </EditGrid>
            ) : (
              <Facts columns={3} items={[
                { label: 'Manufacturer', value: model.manufacturer || '—' },
                { label: 'Category', value: meta.label },
                { label: 'Default warranty', value: model.defaults?.warrantyMonths ? `${model.defaults.warrantyMonths} months` : '—' },
                { label: 'End of life', value: fmtDate(model.eol) },
                { label: 'Managed by', value: model.managedById ? <Person directory={directory} id={model.managedById} /> : <span className={t.textMuted}>Nobody</span> },
                { label: 'Typical cost', value: fmtMoney(model.defaults?.cost), hint: model.defaults?.vendor },
              ]} />
            )}
            {model.notes && <p className={cx('text-sm mt-4 pt-3 border-t', t.borderLight, t.textSecondary)}>{model.notes}</p>}
          </Card>
        </div>

        <div>
          <BlockHead label="Units of this model" hint={units.length ? plural(units.length, 'unit', 'units') : null} />
          {units.length === 0 ? (
            <p className={cx('text-xs', t.textMuted)}>No unit is this model yet.</p>
          ) : (
            <div className={DENSITY.rowGap}>
              {units.map(asset => (
                <MiniAssetRow key={asset.id} asset={asset} models={models} directory={directory}
                  org={multiCompany ? companyOf(organizations, asset.orgId) : null} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function ModelDraft({ onClose }) {
  const [d, setD] = useState({ name: '', manufacturer: '', category: 'laptop', warrantyMonths: '' });
  const [failed, setFailed] = useState(null);
  const set = (p) => setD(x => ({ ...x, ...p }));
  const problem = !d.name.trim() ? 'Name the model.' : null;
  const meta = categoryMeta(d.category);

  const create = () => {
    if (problem) return;
    const id = uid('mdl');
    const record = { id, name: d.name.trim(), manufacturer: d.manufacturer.trim() || null, category: d.category,
      managedById: null, supportQueueId: null, eol: null, defaults: { warrantyMonths: numberOrNull(d.warrantyMonths) }, notes: '' };
    if (!writeNew('assetModels', record)) { setFailed('Not created — the save failed. Your entries are still here.'); return; }
    openCreated('assetmodel', id);
  };

  return (
    <DraftCard accent="cyan" icon={meta.icon} gradient={FLAT.hardware} noun="model"
      title={[d.manufacturer.trim(), d.name.trim()].filter(Boolean).join(' ') || 'New model'} subtitle={meta.label}
      problem={problem} touched={!!d.name} failed={failed} onCreate={create} onClose={onClose}>
      <DraftInput label="Name" required accent="cyan" value={d.name} placeholder="e.g. Latitude 7450" autoFocus onChange={(v) => set({ name: v })} />
      <ValueField label="Category" accent="cyan" value={d.category}
        items={Object.entries(CATEGORY).map(([value, c]) => ({ value, label: c.label, icon: c.icon }))} onPick={(v) => set({ category: v })} />
      <DraftInput label="Manufacturer" accent="cyan" value={d.manufacturer} onChange={(v) => set({ manufacturer: v })} />
      <DraftInput label="Default warranty" type="number" min={0} accent="cyan" value={d.warrantyMonths} hint="Months"
        onChange={(v) => set({ warrantyMonths: v })} />
    </DraftCard>
  );
}
