import React, { useMemo, useState } from 'react';
import {
  Server, Monitor, Key, MapPin, FileSignature, Laptop, Smartphone, Printer,
  Network, Tablet, HardDrive, Package, PackageOpen, ArrowRightLeft, User,
  Building2, Warehouse, Home, AlertTriangle, AlertCircle, CalendarClock,
  Scale, Trash2, ChevronRight, Plus, Wrench, History, ShieldCheck,
  ShieldAlert, TrendingDown, Layers, Tag, Link2, Recycle, Gauge,
  CircleDollarSign, LogOut, LogIn, Users, Boxes, Inbox, GitBranch, Check,
  Share2, Eye, EyeOff, Building,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, LAYOUT, GRADIENT,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill, EntityTag, Avatar,
  EmptyState, Card, Panel, Section, GroupLabel, ListRow, Banner, Divider,
  Field, Input, Select, Textarea, TileGroup, SearchInput,
  Modal, ConfirmDelete,
  SubTabs, ViewSwitcher, PageBody,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, patchIn, addTo, getState, selfOrgId, uid, nowISO, NOW } from '@/store/store.js';
import { navigate } from '@/lib/router.js';
import { nextTicketKey } from '@/lib/servicerequest.js';
import { Q } from '@/store/seed/ids.js';
import {
  rungOf, estateRung, estateAsSeenBy, companyOf,
  dependencyIndex, impactOf,
} from '@/lib/estate.js';

/**
 * Assets — hardware, software licensing, locations and vendor contracts.
 *
 * THE TWO IDEAS THIS MODULE IS BUILT AROUND
 *
 * 1. MODEL vs ASSET. A model is the kind of thing ("MacBook Pro 14 (M3 Pro)",
 *    Apple, laptop, 36-month warranty by default). An asset is one instance of
 *    it with its own asset tag and serial. Snipe-IT gets this right and every
 *    spreadsheet-based estate gets it wrong, which is why the same laptop ends
 *    up under four different names.
 *
 * 2. USED BY vs RESPONSIBLE FOR. An asset is assigned to EITHER a person OR a
 *    place — a laptop belongs to Devon, the copy-room printer belongs to the
 *    Chicago office and to nobody in particular. Separately, somebody is
 *    RESPONSIBLE for it (`managedById`, inherited from the model unless the
 *    asset overrides it). Facilities owns print; IT owns endpoints; the
 *    infrastructure engineer owns the cage. Both are shown, always, because
 *    collapsing them is how an estate loses track of who to call.
 *
 * 3. WHOSE IT IS vs WHO SEES IT. Every unit carries one company. Eight of the
 *    60 belong to clients, racked in Northwind's cage under a support
 *    agreement, and what each of those clients may see of its own kit is the
 *    Estate rung on its own row — Work, Read, Count only or Not shared. The
 *    operator always sees everything; the rung is what the CLIENT sees, and the
 *    list says so out loud rather than filtering the operator's own screen.
 *
 * 4. OWNERSHIP vs IMPACT. A configuration item is not a second collection. It
 *    is these same rows read through `dependsOnIds` — the units a unit needs to
 *    work — which is the one question ownership cannot answer. The By impact
 *    lens is that reading, and because client hosts hang off Northwind's
 *    switches, the blast radius crosses the company boundary that ownership
 *    stops at. `src/lib/estate.js` holds every one of those derivations.
 *
 * The Compliance tab is the payoff: seats owned minus seats actually allocated,
 * priced, sorted by exposure. That single screen is what a SAM tool is for.
 */

/* ------------------------------------------------------------------ *
 * Static maps
 * ------------------------------------------------------------------ */

const TABS = [
  { value: 'hardware',   label: 'Hardware',   icon: Monitor,       accent: 'cyan' },
  { value: 'software',   label: 'Software',   icon: Key,           accent: 'pink' },
  { value: 'locations',  label: 'Locations',  icon: MapPin,        accent: 'emerald' },
  { value: 'contracts',  label: 'Contracts',  icon: FileSignature, accent: 'lime' },
  { value: 'compliance', label: 'Compliance', icon: Scale,         accent: 'amber' },
];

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
  datacenter: { label: 'Data centre', icon: Server,    accent: 'cyan' },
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
  per_device: { label: 'Per device', hint: 'One licence per machine, not per person' },
  concurrent: { label: 'Concurrent', hint: 'N people may use it at the same time' },
  site:       { label: 'Site',       hint: 'Unlimited within the organisation' },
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
 * The movements a person can perform, and the label the commit button wears for
 * each. Every one of them writes an ACTION above, so the vocabulary the history
 * trail reads is the vocabulary this module can produce — `commit()` used to
 * write two of the seven, which left 42 seeded events the app could render and
 * never make.
 *
 * `received` is deliberately not here. Stock arrives by CREATING an asset, and
 * this module has no create-asset screen for the act to hang on; it stays a
 * display label for the 38 seeded arrivals until there is one.
 */
const MOVE_TARGETS = [
  { value: 'person',   label: 'A person',        icon: User,          accent: 'blue',    hint: 'One named holder',  commit: 'Confirm move' },
  { value: 'location', label: 'A place',         icon: MapPin,        accent: 'emerald', hint: 'Shared device',     commit: 'Confirm move' },
  { value: 'stock',    label: 'Back to stock',   icon: PackageOpen,   accent: 'gray',    hint: 'No owner',          commit: 'Check in' },
  { value: 'repair',   label: 'The vendor depot', icon: Wrench,      accent: 'amber',   hint: 'Returns to its holder', commit: 'Send for repair' },
  { value: 'retire',   label: 'Out of service',  icon: Recycle,       accent: 'gray',    hint: 'No further movement',   commit: 'Retire this unit' },
  { value: 'lost',     label: 'Lost or stolen',  icon: AlertTriangle, accent: 'red',     hint: 'Last holder on record', commit: 'Report lost' },
];

const POSITION = {
  compliant: { label: 'Compliant',     hue: 'emerald' },
  over:      { label: 'Over-deployed', hue: 'red' },
  under:     { label: 'Under-used',    hue: 'amber' },
  site:      { label: 'Site licence',  hue: 'slate' },
};

/* Assignment, warranty and renewal are all MULTI-SELECT now. "Unassigned or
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

const GROUP_OPTIONS = [
  { value: 'none',     label: 'No grouping' },
  { value: 'company',  label: 'Company' },
  { value: 'status',   label: 'Status' },
  { value: 'location', label: 'Location' },
  { value: 'category', label: 'Category' },
  { value: 'model',    label: 'Model' },
];

/* The two readings of the estate, and the models catalogue behind them. The
 * first two are the same rows through different questions — ownership answers
 * "whose is it", impact answers "what goes down with it" — which is why they
 * are a ViewSwitcher and not a SubTab. */
const VIEW_OPTIONS = [
  { value: 'list',   label: 'By ownership', icon: Boxes },
  { value: 'impact', label: 'By impact',    icon: Share2 },
  { value: 'models', label: 'Models',       icon: Tag },
];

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

/**
 * Modal dismissal is DOM-containment based, so a nested modal rendered through
 * its own portal counts as "outside" its parent — one click inside the seat
 * picker would otherwise close the licence behind it. Handing the parent a
 * no-op close while a child is open freezes it in place until the child is
 * done. Problems.jsx keeps the same guard for the same reason.
 */
function noop() {}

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

/* ------------------------------------------------------------------ *
 * Root
 * ------------------------------------------------------------------ */

export default function Assets({ route }) {
  const assets = useStore(s => s.assets);
  const models = useStore(s => s.assetModels);
  const locations = useStore(s => s.locations);
  const contracts = useStore(s => s.contracts);
  const directory = useStore(s => s.directory);
  const currentUser = useStore(s => s.currentUser);
  /* The company dimension. `organizations` is a tree whose root is this
   * instance's own company, so `selfId` is what separates "ours" from "a
   * client's" everywhere below — the same derivation that replaced the stored
   * `isExternal` flag on tickets. */
  const organizations = useStore(s => s.organizations);
  const selfId = useStore(s => s.settings?.selfOrgId) || null;

  const tab = TABS.some(x => x.value === route?.sub) ? route.sub : 'hardware';
  const openId = route?.id || null;

  const hardware = useMemo(() => assets.filter(a => a.kind === 'hardware'), [assets]);
  const licenses = useMemo(() => assets.filter(a => a.kind === 'software'), [assets]);

  const tabItems = useMemo(() => TABS.map(x => ({
    ...x,
    count: x.value === 'hardware' ? hardware.length
      : x.value === 'software' ? licenses.length
      : x.value === 'locations' ? locations.filter(l => l.type !== 'region').length
      : x.value === 'contracts' ? contracts.length
      : undefined,
  })), [hardware.length, licenses.length, locations, contracts.length]);

  /**
   * These stay SubTabs. Hardware, software, locations, contracts and the
   * compliance report are five different collections — they change WHAT you are
   * looking at, not how one list is drawn, which is a lens's job. They ride
   * CENTRED in the header's first band; each tab owns the filter bar below,
   * because the filters that make sense for a laptop are not the ones for a
   * licence.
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
      {tab === 'hardware' && (
        <HardwareTab assets={hardware} models={models} locations={locations} contracts={contracts}
          directory={directory} currentUser={currentUser} organizations={organizations} selfId={selfId}
          openId={openId} tabs={tabBar} />
      )}
      {tab === 'software' && (
        <SoftwareTab licenses={licenses} locations={locations} contracts={contracts}
          directory={directory} organizations={organizations} selfId={selfId}
          openId={openId} tabs={tabBar} />
      )}
      {tab === 'locations' && (
        <LocationsTab locations={locations} assets={assets} models={models}
          directory={directory} organizations={organizations} openId={openId} tabs={tabBar} />
      )}
      {tab === 'contracts' && (
        <ContractsTab contracts={contracts} assets={assets} models={models}
          directory={directory} organizations={organizations} selfId={selfId}
          openId={openId} tabs={tabBar} />
      )}
      {tab === 'compliance' && (
        <ComplianceTab licenses={licenses} hardware={hardware} models={models}
          contracts={contracts} locations={locations} tabs={tabBar} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Shared display pieces
 * ------------------------------------------------------------------ */

/** A definition grid. The dense fact table used on every detail modal. */
function Facts({ items, columns = 2 }) {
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
    </div>
  );
}

/** Who uses the thing: a person gets a face, a place gets an emerald chip. */
function AssignedTo({ asset, directory, locations, size = 'sm' }) {
  const { t } = useTheme();
  if (asset.assignmentType === 'person' && asset.assignedToId) {
    const name = personName(directory, asset.assignedToId);
    return (
      <span className="inline-flex items-center gap-1.5 min-w-0">
        <Avatar name={name} size={size} />
        <span className={cx('text-sm truncate', t.text)}>{name}</span>
      </span>
    );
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
    : position.key === 'site' ? 'Site licence'
    : position.delta === 0 ? 'At limit' : `${position.delta} spare`;
  return <Chip accent={meta.hue} icon={position.key === 'over' ? ShieldAlert : position.key === 'under' ? TrendingDown : ShieldCheck}>{label}</Chip>;
}

function DaysChip({ days, label }) {
  const hue = days < 0 ? 'red' : days <= 30 ? 'red' : days <= 90 ? 'amber' : 'emerald';
  const text = days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`;
  return <Chip accent={hue} icon={CalendarClock} title={label}>{text}</Chip>;
}

/* ------------------------------------------------------------------ *
 * The company dimension
 * ------------------------------------------------------------------ */

/**
 * Whose unit this is.
 *
 * The colour is the company's own `hue` field, not a hash of its name: two
 * clients that hashed to the same colour would be worse than no colour at all,
 * and the name was always the identifier. `compact` prints the monogram alone
 * for a list row, where the full name would push the meta cluster off the end.
 */
function CompanyChip({ org, compact = false }) {
  if (!org) return null;
  return (
    <Chip accent={org.hue || 'slate'} icon={Building} title={org.name}>
      {compact ? org.abbr : org.name}
    </Chip>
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
  const granted = by && stamp?.at
    ? ` Granted by ${by.name}, ${fmtDate(stamp.at)}.`
    : '';

  const sentence = seen.level === 'work'
    ? (stamp
      ? `${org.name} works these units in their own space — they can move and update them.`
      : `${org.name} is this instance's own company. Everything here is theirs.`)
    : seen.level === 'read'
      ? `${org.name} can read these units. Changing one goes through this desk.`
      : seen.level === 'count'
        ? `${org.name} sees the number — ${seen.owned.length} ${seen.owned.length === 1 ? 'unit' : 'units'} — and none of the rows.`
        : `${org.name} sees nothing of this. The estate is not shared with them.`;

  return (
    <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
      <Chip accent={seen.rung.hue} icon={seen.rung.rows ? Eye : EyeOff}>{seen.rung.label}</Chip>
      <span className="ml-2">{sentence}{granted}</span>
    </p>
  );
}

/* ------------------------------------------------------------------ *
 * The configuration-item lens
 * ------------------------------------------------------------------ */

/**
 * One unit's edges, both directions.
 *
 * Downward is stored (`dependsOnIds`), upward is derived. The sentence beneath
 * counts the whole blast radius rather than the direct dependents, because
 * "two things are plugged into this" and "six things stop" are different
 * numbers and only the second one is the answer to "can I reboot it".
 */
function DependencyBlock({ asset, index, organizations, models }) {
  const { t } = useTheme();
  const impact = impactOf(index, asset.id);
  if (!impact.dependsOn.length && !impact.supports.length) return null;

  const label = (unit) => `${unit.assetTag} · ${modelLabel(byId(models, unit.modelId))}`;

  return (
    <Card className={DENSITY.cardPad}>
      <div className="space-y-2.5">
        {impact.dependsOn.length > 0 && (
          <div>
            <GroupLabel>Needs</GroupLabel>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              {impact.dependsOn.map(unit => (
                <Chip key={unit.id} accent="cyan" icon={Network} title={label(unit)}>{unit.assetTag}</Chip>
              ))}
            </div>
          </div>
        )}
        {impact.supports.length > 0 && (
          <div>
            <GroupLabel>Carries</GroupLabel>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              {impact.supports.map(unit => (
                <Chip key={unit.id} accent="violet" icon={Share2} title={label(unit)}>{unit.assetTag}</Chip>
              ))}
            </div>
          </div>
        )}
        <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
          {impact.downstream.length === 0
            ? 'Nothing in the estate depends on this unit.'
            : impact.crossesCompanies
              ? `${impact.downstream.length} ${impact.downstream.length === 1 ? 'unit stops' : 'units stop'} if this one does, across ${impact.companies.length} companies: ${impact.companies.map(id => companyOf(organizations, id)?.abbr).filter(Boolean).join(' · ')}.`
              : `${impact.downstream.length} ${impact.downstream.length === 1 ? 'unit stops' : 'units stop'} if this one does.`}
        </p>
      </div>
    </Card>
  );
}

/** One row of the impact list: the same unit, read through what it carries. */
function ImpactRow({ asset, index, models, organizations, onOpen }) {
  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  const impact = impactOf(index, asset.id);
  const org = companyOf(organizations, asset.orgId);

  return (
    <ListRow
      accent="violet"
      icon={meta.icon}
      onClick={onOpen}
      alert={impact.crossesCompanies}
      title={`${asset.assetTag} · ${modelLabel(model)}`}
      subtitle={impact.dependsOn.length
        ? `Needs ${impact.dependsOn.map(u => u.assetTag).join(', ')}`
        : 'Needs nothing else in the estate'}
      meta={
        <>
          {impact.crossesCompanies && (
            <Chip accent="amber" icon={Building}>{impact.companies.length} companies</Chip>
          )}
          <Chip accent="violet" icon={Share2}>
            {impact.downstream.length} downstream
          </Chip>
          <CompanyChip org={org} compact />
          <StatusPill status={asset.status} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * HARDWARE
 * ------------------------------------------------------------------ */

function HardwareTab({ assets, models, locations, contracts, directory, currentUser, organizations, selfId, openId, tabs }) {
  const { t } = useTheme();
  /* One header state: the multi-select filter values and the in-page query.
   * There is no tray flag any more — the filter bar is always on screen, so a
   * filter can never be active with its control hidden. */
  const [filters, setFilters] = useState({});
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('none');
  const [view, setView] = useState('list');

  const clearFilters = () => { setFilters({}); setQ(''); };

  const open = openId ? byId(assets, openId) : null;

  /* Picking a location includes every site beneath it, and picking several
   * unions their subtrees — the tree is the point of the location model. */
  const locScope = useMemo(() => {
    const chosen = filters.location || [];
    if (!chosen.length) return null;
    const out = new Set();
    for (const id of chosen) for (const x of withDescendants(locations, id)) out.add(x);
    return out;
  }, [filters.location, locations]);

  /* The dependency graph is built over the WHOLE estate, never over the
   * filtered rows: a switch that has been filtered off the screen still carries
   * the host that survived the filter, and an impact count that changed when
   * you typed in the search box would be worthless. */
  const index = useMemo(() => dependencyIndex(assets), [assets]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return assets.filter(asset => {
      const model = byId(models, asset.modelId);
      if (!passes(filters.company, asset.orgId)) return false;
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
        companyOf(organizations, asset.orgId)?.name || '',
        asset.assignedToId ? personName(directory, asset.assignedToId) : '',
        asset.locationId ? locationName(locations, asset.locationId) : '',
      ].join(' ').toLowerCase();
      return hay.includes(needle);
    });
  }, [assets, models, directory, locations, organizations, q, filters, locScope]);

  /* The four figures the subtitle prints. The stat strip's other numbers — in
   * stock, in repair, warranty ending — are not gone: they are the counts on
   * the status and warranty filter options, where they cost something to act on
   * rather than sitting in a band nobody could click. */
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

  const groups = useMemo(() => groupHardware(rows, group, { models, locations, organizations }),
    [rows, group, models, locations, organizations]);

  /* The companies the Company pill currently names, in the order the roster
   * holds them. Selecting one is how an agent asks "and what can THEY see of
   * this?", which is the question the sharing note answers. */
  const chosenCompanies = useMemo(() => (filters.company || [])
    .map(id => companyOf(organizations, id))
    .filter(Boolean), [filters.company, organizations]);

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

  /* Counts are computed over the WHOLE estate, not the filtered view — an option
   * that reported how many survive the filters already set would read as choices
   * vanishing as you work. They are also where the old stat strip's numbers went:
   * "in repair 4" and "warranty expired 7" are now costed choices, not a band. */
  const FILTER_DEFS = useMemo(() => {
    const byStatus = optionCounts(assets, a => a.status);
    const byAssignment = optionCounts(assets, a => a.assignmentType || 'unassigned');
    const byLocation = optionCounts(assets, a => a.locationId);
    const byWarranty = optionCounts(assets, warrantyBucket);
    const byModel = optionCounts(assets, a => a.modelId);
    const byCompany = optionCounts(assets, a => a.orgId);
    return [
      /* Company leads, and it is the one pill that never collapses: on a
       * cross-company desk it is the difference between a list and a leak. Only
       * companies that actually own something appear — an option that can only
       * ever return nothing is a promise the data cannot keep. */
      {
        id: 'company', label: 'Company', icon: Building,
        options: (organizations || [])
          .filter(org => (byCompany.get(org.id) || 0) > 0)
          .map(org => ({ value: org.id, label: org.name, count: byCompany.get(org.id) || 0 })),
      },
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
      {
        id: 'model', label: 'Model', icon: Tag,
        options: models.map(m => ({ value: m.id, label: modelLabel(m), count: byModel.get(m.id) || 0 })),
      },
    ];
  }, [assets, statusOptions, locations, models, organizations]);

  const stockroom = locations.find(l => l.type === 'warehouse');
  const filtered = rows.length !== assets.length;

  return (
    <>
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="cyan"
        title="Assets"
        /* The subtitle tells the truth about what is on screen, and carries the
         * estate figures the stat strip used to print above the list. */
        /* The subtitle tells the truth about what is on screen, and the estate
         * is no longer one company's: the split is the first thing an agent
         * needs, because the answer to "can they see this" depends on it. */
        subtitle={subsetLabel(rows.length, assets.length,
          `${stats.total} tracked units · ${stats.ours} ours · ${stats.clientUnits} held for ${stats.clientCompanies} client companies · ${stats.unassigned} unassigned · ${fmtMoney(stats.value)} at purchase`)}
        nav={tabs}
        filterBar={
          <FilterBar
            accent="cyan"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={<ScopedSearch value={q} onChange={setQ} scope={`${assets.length} assets`} accent="cyan" />}
          >
            {/* Grouping shapes the list rather than narrowing it, so it sits on
                the filter bar beside the filters but outside the active count. */}
            <span className="flex items-center gap-1.5 flex-shrink-0">
              <span className={cx('text-[10px] font-semibold uppercase tracking-wider', t.textMuted)}>Group by</span>
              <SubTabs value={group} onChange={setGroup} items={GROUP_OPTIONS} inline />
            </span>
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

          <ViewSwitcher value={view} onChange={setView} inline
            items={VIEW_OPTIONS.map(item => ({
              ...item,
              label: item.value === 'list' ? `${item.label}${filtered ? ` (${rows.length})` : ''}`
                : item.value === 'impact' ? `${item.label} (${impactRows.length})`
                : `${item.label} (${models.length})`,
            }))} />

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

          {view === 'models' ? (
            <ModelsGrid models={models} assets={assets} directory={directory}
              onPick={(id) => { setFilters(f => ({ ...f, model: [id] })); setView('list'); }} />
          ) : view === 'impact' ? (
            <div className="space-y-3">
              <p className={cx('text-xs leading-relaxed', t.textSecondary)}>
                The same {rows.length} units, read through what they carry rather than who owns them.
                A unit is a configuration item here and a possession on the other tab — one record, two questions.
              </p>
              {impactRows.length === 0 ? (
                <EmptyState icon={Share2} title="Nothing on screen records a dependency"
                  hint="Widen the filters, or open a unit to record what it needs."
                  action={<Button variant="soft" accent="cyan" onClick={clearFilters}>Clear filters</Button>} />
              ) : (
                <>
                  <div className={DENSITY.rowGap}>
                    {impactRows.map(({ asset }) => (
                      <ImpactRow key={asset.id} asset={asset} index={index} models={models}
                        organizations={organizations}
                        onOpen={() => navigate('assets', 'hardware', asset.id)} />
                    ))}
                  </div>
                  <p className={cx('text-xs', t.textMuted)}>
                    {rows.length - impactRows.length} of these units record no dependency in either direction.
                  </p>
                </>
              )}
            </div>
          ) : (
            <>
              {rows.length === 0 ? (
                <EmptyState icon={Package} title="No assets match"
                  action={<Button variant="soft" accent="cyan" onClick={clearFilters}>Clear filters</Button>} />
              ) : (
                <div className="space-y-4">
                  {groups.map(g => (
                    <div key={g.key}>
                      {group !== 'none' && (
                        <div className="flex items-center gap-2 mb-1.5">
                          <GroupLabel>{g.label}</GroupLabel>
                          <span className={cx('text-[11px] tabular-nums', t.textMuted)}>{g.items.length}</span>
                          {/* Grouping by company puts the boundary on the group
                              header, where the rows it governs start. */}
                          {g.orgId && <RungChip orgId={g.orgId} organizations={organizations} selfId={selfId} />}
                          <Divider className="flex-1" />
                        </div>
                      )}
                      <div className={DENSITY.rowGap}>
                        {g.items.map(asset => (
                          <HardwareRow key={asset.id} asset={asset} models={models}
                            locations={locations} directory={directory}
                            org={companyOf(organizations, asset.orgId)}
                            onOpen={() => navigate('assets', 'hardware', asset.id)} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </PageBody>

      {open && (
        <AssetDetail asset={open} models={models} locations={locations} contracts={contracts}
          directory={directory} currentUser={currentUser} organizations={organizations}
          selfId={selfId} index={index}
          onClose={() => navigate('assets', 'hardware')} />
      )}
    </>
  );
}

function statusLabel(key) {
  const map = {
    in_stock: 'In Stock', deployed: 'Deployed', in_repair: 'In Repair',
    in_transit: 'In Transit', retired: 'Retired', lost: 'Lost / Stolen',
  };
  return map[key] || key;
}

function groupHardware(rows, group, { models, locations, organizations }) {
  if (group === 'none') return [{ key: 'all', label: 'All', items: rows }];
  const buckets = new Map();
  for (const asset of rows) {
    const model = byId(models, asset.modelId);
    const key = group === 'company' ? (asset.orgId || 'none')
      : group === 'status' ? asset.status
      : group === 'location' ? (asset.locationId || 'none')
      : group === 'category' ? (model?.category || 'other')
      : asset.modelId;
    const label = group === 'company' ? (companyOf(organizations, asset.orgId)?.name || 'No company on record')
      : group === 'status' ? statusLabel(asset.status)
      : group === 'location' ? locationName(locations, asset.locationId)
      : group === 'category' ? categoryMeta(model?.category).plural
      : modelLabel(model);
    /* `orgId` rides on the bucket only when the grouping IS the company, so the
     * header can print that company's rung without every other grouping having
     * to carry a field it would never read. */
    if (!buckets.has(key)) buckets.set(key, { key, label, items: [], orgId: group === 'company' ? asset.orgId : null });
    buckets.get(key).items.push(asset);
  }
  return [...buckets.values()].sort((a, b) => b.items.length - a.items.length);
}

function HardwareRow({ asset, models, locations, directory, org, onOpen }) {
  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  const warranty = warrantyState(asset);
  const owner = responsibleFor(asset, model);

  return (
    <ListRow
      accent="cyan"
      icon={meta.icon}
      onClick={onOpen}
      alert={asset.status === 'lost'}
      title={`${asset.assetTag} · ${modelLabel(model)}`}
      subtitle={[
        `S/N ${asset.serial}`,
        asset.locationId ? locationName(locations, asset.locationId) : null,
        owner.id ? `managed by ${personName(directory, owner.id)}` : null,
      ].filter(Boolean).join(' · ')}
      meta={
        <>
          {warranty && warranty.key !== 'ok' && (
            <Chip accent={warranty.hue} icon={ShieldAlert} title={`Warranty expires ${fmtDate(asset.warrantyExpires)}`}>
              {warranty.key === 'expired' ? 'Out of warranty' : `${warranty.days}d cover`}
            </Chip>
          )}
          {/* Whose it is, on every row and not only the client ones: a list that
              marks the exceptions teaches the reader that unmarked means ours,
              and that is the assumption a leak is made of. */}
          <CompanyChip org={org} compact />
          <span className="hidden sm:flex items-center">
            <AssignedTo asset={asset} directory={directory} locations={locations} />
          </span>
          <StatusPill status={asset.status} />
        </>
      }
    />
  );
}

function ModelsGrid({ models, assets, directory, onPick }) {
  const { t } = useTheme();
  return (
    <div className="grid sm:grid-cols-2 gap-2">
      {models.map(model => {
        const owned = assets.filter(a => a.modelId === model.id);
        const meta = categoryMeta(model.category);
        return (
          <Card key={model.id} className={cx(DENSITY.cardPad, 'flex gap-3 cursor-pointer', 'transition-colors')}
            onClick={() => onPick(model.id)}>
            <IconTile icon={meta.icon} accent="cyan" />
            <div className="min-w-0 flex-1">
              <p className={cx('text-sm font-medium truncate', t.text)}>{modelLabel(model)}</p>
              <p className={cx('text-xs truncate', t.textMuted)}>
                {meta.label} · default {fmtMoney(model.defaults?.cost)} from {model.defaults?.vendor} ·{' '}
                {model.defaults?.warrantyMonths}-month warranty
              </p>
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                <Chip accent="cyan" icon={Boxes}>{owned.length} units</Chip>
                <Chip accent="emerald">{owned.filter(a => a.status === 'deployed').length} deployed</Chip>
                <Chip accent="blue">{owned.filter(a => a.status === 'in_stock').length} in stock</Chip>
                {model.managedById && (
                  <Chip accent="violet" icon={User}>managed by {personName(directory, model.managedById)}</Chip>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Asset detail + check-in / check-out
 * ------------------------------------------------------------------ */

/**
 * THE UNIT, AS ONE CARD.
 *
 * List → pop-up card → scroll as needed, and the same card serves the agent
 * moving the machine and the person who asked about it. It is boiled down on
 * purpose: what the thing IS, then what is true of it, then what it carries,
 * then what has been said and done about it, and one decision in the footer.
 *
 * What was cut, and why. The two-column Assigned/Managed panel drew two large
 * avatars to say what two lines of the fact grid already say — a fact that
 * merely describes does not get a column of its own. The Unassigned banner was
 * a fact, not an alert, so it is a fact now; the lost banner stays, because
 * that one is a state somebody has to act on. The chain of custody opens at
 * three events rather than all eleven: a card that scrolls is fine, a card you
 * have to scroll past to reach the next block is not.
 */
function AssetDetail({ asset, models, locations, contracts, directory, currentUser, organizations, selfId, index, onClose }) {
  const { t } = useTheme();
  const [moving, setMoving] = useState(null);
  const [linking, setLinking] = useState(false);
  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  const warranty = warrantyState(asset);
  const owner = responsibleFor(asset, model);
  const contract = byId(contracts, asset.contractId);
  const site = byId(locations, asset.locationId);
  const org = companyOf(organizations, asset.orgId);
  const rung = rungOf(estateRung(org, selfId));
  const external = !!org && org.id !== selfId;
  const movable = asset.status !== 'retired';
  const locked = !!moving || linking;

  return (
    <>
      <Modal
        open
        onClose={locked ? noop : onClose}
        accent="cyan"
        size="modalLg"
        icon={meta.icon}
        title={`${asset.assetTag} — ${modelLabel(model)}`}
        subtitle={`Serial ${asset.serial} · ${meta.label}${org ? ` · ${org.name}` : ''}`}
        footer={
          <>
            <span className={cx('text-xs', t.textMuted)}>
              {(asset.history || []).length} movements on record
            </span>
            <div className="flex gap-2">
              {movable && asset.assignmentType && (
                <Button variant="outline" icon={LogIn} onClick={() => setMoving('checkin')}>Check in</Button>
              )}
              {/* Hardware wears the cyan→blue half of the module's gradient; the
                  software half is purple→pink. Spelling the gradient rather than
                  the module key is what keeps the two apart. */}
              {movable && (
                <Button variant="grad" gradient={GRADIENT.hardware} icon={LogOut} onClick={() => setMoving('checkout')}>
                  {asset.assignmentType ? 'Move / reassign' : 'Check out'}
                </Button>
              )}
              {!movable && <Chip accent="gray" icon={Recycle}>Retired — no further movement</Chip>}
            </div>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <EntityTag kind="hardware" />
            <StatusPill status={asset.status} />
            <CompanyChip org={org} />
            {warranty && <Chip accent={warranty.hue} icon={ShieldCheck}>{warranty.label}</Chip>}
            {contract && <Chip accent="lime" icon={FileSignature}>{contract.name}</Chip>}
          </div>

          {asset.status === 'lost' && (
            <Banner accent="red" icon={AlertTriangle} title="Recorded as lost or stolen">
              Last known holder: {personName(directory, asset.assignedToId)}.
            </Banner>
          )}

          <Card className={DENSITY.cardPad}>
            <Facts columns={3} items={[
              { label: 'Held by', value: <AssignedTo asset={asset} directory={directory} locations={locations} />,
                hint: asset.assignmentType === 'person' ? (byId(directory, asset.assignedToId)?.title || 'Employee')
                  : asset.assignmentType === 'location' ? 'Shared device' : 'In stock' },
              { label: 'Managed by', value: owner.id
                ? <span className="flex items-center gap-1.5"><Avatar name={personName(directory, owner.id)} size="sm" />{personName(directory, owner.id)}</span>
                : <span className={t.textMuted}>Nobody</span>,
                hint: owner.id ? (owner.inherited ? 'Inherited from the model default' : 'Set on this unit') : null },
              { label: 'Company', value: <CompanyChip org={org} />,
                hint: external ? `Their access: ${rung.label}` : 'Our own unit' },
              { label: 'Asset tag', value: <span className="font-mono">{asset.assetTag}</span> },
              { label: 'Serial', value: <span className="font-mono">{asset.serial}</span> },
              { label: 'Model', value: modelLabel(model), hint: model ? `${categoryMeta(model.category).label} · EOL ${fmtDate(model.eol)}` : null },
              { label: 'Location', value: site ? <Chip accent="emerald" icon={MapPin}>{site.name}</Chip> : '—', hint: site?.address },
              { label: 'Purchased', value: fmtDate(asset.purchaseDate), hint: asset.poNumber },
              { label: 'Cost', value: fmtMoney(asset.cost), hint: asset.vendor },
              { label: 'Warranty', value: fmtDate(asset.warrantyExpires), hint: warranty?.label },
              { label: 'Contract', value: contract ? <Chip accent="lime" icon={FileSignature}>{contract.name}</Chip> : <span className={t.textMuted}>None on file</span>, hint: contract ? `Ends ${fmtDate(contract.endDate)}` : null },
              { label: 'Catalog', value: <CatalogLinks ids={asset.catalogItemIds} onEdit={() => setLinking(true)} /> },
            ]} />
            {asset.notes && (
              <p className={cx('text-sm mt-4 pt-3 border-t leading-relaxed', t.borderLight, t.textSecondary)}>
                {asset.notes}
              </p>
            )}
            {external && (
              <div className={cx('mt-4 pt-3 border-t', t.borderLight)}>
                <GrantLine org={org} selfId={selfId} />
              </div>
            )}
          </Card>

          <DependencyBlock asset={asset} index={index} organizations={organizations} models={models} />

          <WorkAboutAsset assetId={asset.id} />

          <HistoryTrail asset={asset} directory={directory} locations={locations} />
        </div>
      </Modal>

      {moving && (
        <MoveModal
          asset={asset}
          mode={moving}
          locations={locations}
          directory={directory}
          currentUser={currentUser}
          onClose={() => setMoving(null)}
        />
      )}

      {linking && <CatalogLinkModal asset={asset} onClose={() => setLinking(false)} />}
    </>
  );
}

/**
 * The catalog items this record answers for — the address a requester reaches it
 * through. Each chip opens that node in the catalog, and the link button opens
 * the editor.
 *
 * W9.12: the list was read-only here while the catalog's own panel told the
 * reader that links are "edited on the asset record, in the Assets module".
 * This is the screen that sentence pointed at.
 */
function CatalogLinks({ ids, onEdit }) {
  const catalog = useStore(s => s.catalog);
  const { t } = useTheme();
  const nodes = useMemo(() => {
    const out = [];
    const walk = (list) => {
      for (const node of list || []) {
        if ((ids || []).includes(node.id)) out.push(node);
        if (node.children) walk(node.children);
      }
    };
    walk(catalog);
    return out;
  }, [catalog, ids]);

  return (
    <span className="inline-flex items-center gap-1 flex-wrap min-w-0">
      {nodes.length === 0 && <span className={t.textMuted}>Not linked</span>}
      {nodes.map(node => (
        <button key={node.id} className="min-w-0 max-w-full"
          onClick={() => navigate('catalog', 'node', node.id)}
          title={`Open ${node.name} in the catalog`}>
          <Chip accent="amber" icon={Package}>{node.name}</Chip>
        </button>
      ))}
      {onEdit && <IconButton icon={Link2} label="Edit catalog links" accent="amber" onClick={onEdit} />}
    </span>
  );
}

/** Every leaf item in the catalog, with the trail that addresses it. */
function catalogItemIndex(catalog) {
  const out = [];
  const walk = (list, trail) => {
    for (const node of list || []) {
      if (node.type === 'item') out.push({ node, path: trail.join(' › ') });
      if (node.children) walk(node.children, [...trail, node.name]);
    }
  };
  walk(catalog, []);
  return out;
}

/**
 * Attach the catalog items a unit or a licence answers for.
 *
 * The link lives on the asset — `asset.catalogItemIds` — and this is the side it
 * is edited from, which is what W9.12 asks for. Attaching writes a reference and
 * nothing is copied, the same contract the catalog's own attach panel keeps.
 *
 * It matters beyond tidiness: the seed applies one two-item default to every
 * non-laptop, so "Keyboard, mouse or headset not working" currently lists three
 * data-centre servers. A person can now correct that where they find it.
 */
function CatalogLinkModal({ asset, onClose }) {
  const { t } = useTheme();
  const catalog = useStore(s => s.catalog);
  const [q, setQ] = useState('');

  const linked = asset.catalogItemIds || [];
  const items = useMemo(() => catalogItemIndex(catalog), [catalog]);

  const needle = q.trim().toLowerCase();
  /* Linked first, so what this record already claims is never below the fold. */
  const results = useMemo(() => items
    .filter(x => !needle || `${x.node.name} ${x.path}`.toLowerCase().includes(needle))
    .sort((x, y) => (linked.includes(y.node.id) ? 1 : 0) - (linked.includes(x.node.id) ? 1 : 0)),
    [items, needle, linked]);

  const shown = results.slice(0, 30);

  const toggle = (id) => {
    patchIn('assets', asset.id, current => {
      const list = current.catalogItemIds || [];
      return {
        ...current,
        catalogItemIds: list.includes(id) ? list.filter(x => x !== id) : [...list, id],
      };
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent="amber"
      size="modalLg"
      z={LAYOUT.zNestedModal}
      icon={Package}
      title="Catalog links"
      subtitle={`${asset.assetTag || asset.product} · ${linked.length} linked`}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            Linking creates a reference. Nothing is copied.
          </span>
          <Button variant="solid" accent="amber" icon={Check} onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="space-y-3">
        <SearchInput value={q} onChange={setQ} accent="amber" placeholder="Search catalog items…" />

        {shown.length === 0 ? (
          <EmptyState icon={Package} title="No catalog items match" hint="Try a shorter search." />
        ) : (
          <div className={DENSITY.rowGap}>
            {shown.map(({ node, path }) => {
              const on = linked.includes(node.id);
              return (
                <ListRow
                  key={node.id}
                  accent="amber"
                  icon={Package}
                  selected={on}
                  title={node.name}
                  subtitle={path || 'Top level'}
                  meta={on
                    ? <Chip accent="amber" icon={Check}>Linked</Chip>
                    : <Chip accent="gray" icon={Plus}>Link</Chip>}
                  onClick={() => toggle(node.id)}
                />
              );
            })}
          </div>
        )}

        {results.length > shown.length && (
          <p className={cx('text-xs', t.textMuted)}>
            {results.length - shown.length} more items — search to narrow the list.
          </p>
        )}
      </div>
    </Modal>
  );
}

/**
 * What the rest of the product holds about this record.
 *
 * A ticket names the thing it is about through `links` — `{ type: 'asset', id }`
 * — and a change names the units it touches through `assetIds`. Reading both
 * here is what stops the estate being a dead end: thirteen journeys enter this
 * module and every `navigate` in it used to land back inside it.
 */
function WorkAboutAsset({ assetId }) {
  const tickets = useStore(s => s.tickets);
  const changes = useStore(s => s.changes);

  const raised = useMemo(() => (tickets || []).filter(
    tk => (tk.links || []).some(l => l.type === 'asset' && l.id === assetId)), [tickets, assetId]);
  const touching = useMemo(() => (changes || []).filter(
    ch => (ch.assetIds || []).includes(assetId)), [changes, assetId]);

  if (!raised.length && !touching.length) return null;

  return (
    <Section
      title="Work about this record"
      hint={`${raised.length} ${raised.length === 1 ? 'ticket' : 'tickets'} · ${touching.length} ${touching.length === 1 ? 'change' : 'changes'}`}
    >
      <div className={DENSITY.rowGap}>
        {raised.map(tk => (
          <ListRow
            key={tk.id}
            accent="rose"
            icon={Inbox}
            title={`${tk.key} · ${tk.title}`}
            subtitle={`Raised ${fmtDate((tk.createdAt || '').slice(0, 10))}`}
            meta={<StatusPill status={tk.status} />}
            onClick={() => navigate('workspace', 'ticket', tk.id)}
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
            onClick={() => navigate('changes', 'list', ch.id)}
          />
        ))}
      </div>
    </Section>
  );
}

/**
 * The chain of custody, newest first, opening at three.
 *
 * A unit with eleven movements pushed everything below it — the work about the
 * record, the dependency block — off the bottom of the card. The recent
 * movements are what somebody opening the record needs; the rest is history in
 * the ordinary sense and stays one click away.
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
    <Card>
      <div className={cx('flex items-center gap-2 px-4 pt-3 pb-1')}>
        <GroupLabel>Chain of custody</GroupLabel>
        <span className={cx('text-[11px] tabular-nums', t.textMuted)}>
          {events.length} {events.length === 1 ? 'movement' : 'movements'}
        </span>
        <span className="flex-1" />
        {events.length > initial && (
          <Button variant="ghost" size="xs" onClick={() => setAll(x => !x)}>
            {all ? 'Show recent' : `Show all ${events.length}`}
          </Button>
        )}
      </div>
      <div className={cx('divide-y', t.divideSoft)}>
        {shown.map(event => {
          const meta = ACTION[event.action] || { label: event.action, icon: History, hue: 'gray' };
          const c = a(meta.hue);
          const to = event.toType === 'person' ? personName(directory, event.toId)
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
              <div className="flex items-center gap-2 flex-shrink-0">
                <Avatar name={personName(directory, event.byId)} size="sm" />
                <span className={cx('text-xs tabular-nums', t.textMuted)}>{fmtDate(event.at)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/**
 * Movement — check-out, check-in, transfer, repair, retirement and loss.
 *
 * One control for all six, because they are the same operation: the unit changes
 * hands, changes state, or both, and the record says who did it and where it
 * went. Every one of them appends to the history.
 */
function MoveModal({ asset, mode, locations, directory, currentUser, onClose }) {
  const { t } = useTheme();
  const sites = locations.filter(l => l.type !== 'region');
  const stockroom = sites.find(l => l.type === 'warehouse') || sites[0];
  const [target, setTarget] = useState(mode === 'checkin' ? 'stock' : (asset.assignmentType === 'location' ? 'location' : 'person'));
  const [personId, setPersonId] = useState(asset.assignedToId || '');
  const [locId, setLocId] = useState(asset.assignmentType === 'location' ? asset.locationId : '');
  const [note, setNote] = useState('');

  const ready = target === 'person' ? !!personId : target === 'location' ? !!locId : true;
  const chosen = MOVE_TARGETS.find(o => o.value === target) || MOVE_TARGETS[0];
  const held = !!asset.assignmentType;

  /**
   * One switch, so the patch and the history entry can never disagree about what
   * just happened. Moving a unit that somebody already holds writes `transfer`,
   * not `checkout` — the record said checkout for both, which reads as if the
   * machine had come out of the stockroom rather than off a colleague's desk.
   */
  function movement() {
    const person = byId(directory, personId);
    const stockId = stockroom?.id || asset.locationId;

    if (target === 'person') return {
      action: held ? 'transfer' : 'checkout',
      toType: 'person',
      toId: personId,
      fallbackNote: held ? `Reassigned to ${personName(directory, personId)}.` : 'Checked out.',
      patch: {
        assignmentType: 'person',
        assignedToId: personId,
        locationId: person?.locationId && byId(locations, person.locationId) ? person.locationId : asset.locationId,
        status: 'deployed',
      },
    };

    if (target === 'location') return {
      action: held ? 'transfer' : 'checkout',
      toType: 'location',
      toId: locId,
      fallbackNote: held ? `Moved to ${locationName(locations, locId)}.` : 'Checked out.',
      patch: { assignmentType: 'location', assignedToId: null, locationId: locId, status: 'deployed' },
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

  function commit() {
    if (!ready) return;
    const move = movement();

    const event = {
      id: uid('hev'),
      at: today(),
      action: move.action,
      byId: currentUser?.id || null,
      toType: move.toType,
      toId: move.toId,
      note: note.trim() || move.fallbackNote,
    };

    patchIn('assets', asset.id, current => ({
      ...current,
      ...move.patch,
      history: [...(current.history || []), event],
    }));
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      accent="cyan"
      size="modalMd"
      z={LAYOUT.zNestedModal}
      icon={ArrowRightLeft}
      title={mode === 'checkin' ? `Check in ${asset.assetTag}` : `Record a movement — ${asset.assetTag}`}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            Currently {asset.assignmentType === 'person' ? `with ${personName(directory, asset.assignedToId)}`
              : asset.assignmentType === 'location' ? `at ${locationName(locations, asset.locationId)}`
              : 'in stock'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" gradient={GRADIENT.hardware} icon={chosen.icon} disabled={!ready} onClick={commit}>
              {chosen.commit}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="What is happening to it?" required>
          <TileGroup value={target} onChange={setTarget} columns={3} options={MOVE_TARGETS} />
        </Field>

        {target === 'person' && (
          <Field label="Holder" required>
            <Select accent="cyan" value={personId} onChange={(e) => setPersonId(e.target.value)}
              placeholder="Choose a person…"
              options={directory.map(p => ({ value: p.id, label: `${p.name} — ${p.title}` }))} />
          </Field>
        )}

        {target === 'location' && (
          <Field label="Site" required>
            <Select accent="emerald" value={locId} onChange={(e) => setLocId(e.target.value)}
              placeholder="Choose a site…"
              options={sites.map(l => ({ value: l.id, label: `${l.name} — ${locationTypeMeta(l.type).label}` }))} />
          </Field>
        )}

        <Field label="Note">
          <Textarea accent="cyan" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Refresh — old unit returned and wiped" />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * SOFTWARE
 * ------------------------------------------------------------------ */

function SoftwareTab({ licenses, locations, contracts, directory, organizations, selfId, openId, tabs }) {
  const [filters, setFilters] = useState({});
  const [q, setQ] = useState('');
  const open = openId ? byId(licenses, openId) : null;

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
   * as if the whole estate were over-deployed (1,136 allocated against 1,032
   * owned) when nothing of the sort is true. Site licences are excluded from
   * BOTH seat figures, which is exactly what the compliance screen says
   * happens. Their spend still counts, because that money is real.
   *
   * Over- and under-deployment are not counted here any more: they are the
   * counts on the Compliance filter's options, one place rather than two.
   */
  const totals = useMemo(() => {
    let owned = 0, assigned = 0, spend = 0;
    for (const lic of licenses) {
      const pos = licensePosition(lic);
      spend += annualSpend(lic);
      if (pos.key === 'site') continue;
      owned += lic.seatsOwned || 0;
      assigned += pos.assigned;
    }
    return { owned, assigned, spend };
  }, [licenses]);

  const FILTER_DEFS = useMemo(() => {
    const byPosition = optionCounts(licenses, lic => licensePosition(lic).key);
    const byContract = optionCounts(licenses, contractTypeOf);
    const byRenewal = optionCounts(licenses, renewalBuckets);
    const contractTypes = [...new Set(licenses.map(contractTypeOf))];
    return [
      {
        id: 'position', label: 'Compliance', icon: Scale,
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
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="pink"
        title="Assets"
        subtitle={subsetLabel(rows.length, licenses.length,
          `${licenses.length} licensed products · ${totals.assigned} of ${totals.owned} seats allocated · ${fmtMoney(totals.spend)} a year`)}
        /* The software half of the module has its own gradient — purple→pink,
         * the pair a licence wears everywhere else — rather than the cyan→blue
         * the module map hands out for hardware. */
        primary={
          <Button variant="grad" gradient={GRADIENT.software} icon={Scale}
            onClick={() => navigate('assets', 'compliance')}>
            Licence position
          </Button>
        }
        nav={tabs}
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
            <EmptyState icon={Key} title="No licences match"
              action={<Button variant="soft" accent="pink" onClick={clearFilters}>Clear filters</Button>} />
          ) : (
            <div className={DENSITY.rowGap}>
              {rows.map(({ lic, pos }) => (
                <LicenseRow key={lic.id} license={lic} position={pos} contracts={contracts}
                  onOpen={() => navigate('assets', 'software', lic.id)} />
              ))}
            </div>
          )}
        </div>
      </PageBody>

      {open && (
        <LicenseDetail license={open} position={licensePosition(open)} locations={locations}
          contracts={contracts} directory={directory} organizations={organizations} selfId={selfId}
          onClose={() => navigate('assets', 'software')} />
      )}
    </>
  );
}

function LicenseRow({ license, position, contracts, onOpen }) {
  const { t } = useTheme();
  const meta = POSITION[position.key];
  const renewal = daysUntil(license.renewalDate);
  const contract = byId(contracts, license.contractId);
  return (
    <ListRow
      accent="pink"
      icon={Key}
      onClick={onOpen}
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
          <PositionChip position={position} />
          {renewal != null && <DaysChip days={renewal} label={`Renews ${fmtDate(license.renewalDate)}`} />}
        </>
      }
    />
  );
}

/**
 * THE LICENCE, AS ONE CARD.
 *
 * Boiled down where it was saying the same thing twice: the position was a chip
 * in the header row, a fact in the grid and a banner above both. One statement
 * per fact — the chip names it, the banner is kept only when there is money at
 * stake and an action to take about it, and the grid drops the duplicate.
 */
function LicenseDetail({ license, position, locations, contracts, directory, organizations, selfId, onClose }) {
  const { t } = useTheme();
  const meta = POSITION[position.key];
  const contract = byId(contracts, license.contractId);
  const renewal = daysUntil(license.renewalDate);
  const [buying, setBuying] = useState(false);
  const [linking, setLinking] = useState(false);
  /* The allocation pending release. It lives here rather than in the editor
   * because it is a third overlay above this modal, and this is the modal that
   * has to stop dismissing itself while one is open. */
  const [releasing, setReleasing] = useState(null);
  const locked = buying || linking || !!releasing;
  const org = companyOf(organizations, license.orgId);

  return (
    <>
      <Modal
        open
        onClose={locked ? noop : onClose}
        accent="pink"
        size="modalLg"
        icon={Key}
        title={`${license.product}`}
        subtitle={`${license.vendor} · ${license.version} · ${LICENSE_MODEL[license.licenseModel]?.label}`}
        footer={
          <>
            <span className={cx('text-xs', t.textMuted)}>
              {position.assigned} of {license.seatsOwned ?? '∞'} seats allocated
            </span>
            <div className="flex gap-2">
              {contract && (
                <Button variant="outline" icon={FileSignature} onClick={() => navigate('assets', 'contracts', contract.id)}>
                  Open contract
                </Button>
              )}
              {/* A site licence has no seat count to raise. */}
              {position.key !== 'site' && (
                <Button variant="grad" gradient={GRADIENT.software} icon={Plus} onClick={() => setBuying(true)}>
                  Add seats
                </Button>
              )}
              <Button variant="soft" accent="pink" onClick={onClose}>Done</Button>
            </div>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <EntityTag kind="software" />
            <PositionChip position={position} />
            <CompanyChip org={org} />
            <Chip accent="violet">{LICENSE_MODEL[license.licenseModel]?.label}</Chip>
            <Chip accent="blue">{licenseTerm(license.contractType)}</Chip>
            {renewal != null && <DaysChip days={renewal} label={`Renews ${fmtDate(license.renewalDate)}`} />}
          </div>

          {position.key === 'over' && (
            <Banner accent="red" icon={ShieldAlert} title={`Over-deployed by ${Math.abs(position.delta)} seats`}>
              <strong className={t.text}>{fmtMoney(position.exposure)}</strong> of unlicensed use. Reclaim{' '}
              {Math.abs(position.delta)} allocations or buy up before the {fmtDate(license.renewalDate)} renewal.
            </Banner>
          )}
          {position.key === 'under' && (
            <Banner accent="amber" icon={TrendingDown} title={`${position.delta} seats paid for and never allocated`}>
              <strong className={t.text}>{fmtMoney(position.exposure)}</strong> a year. Drop the seat count
              at renewal on {fmtDate(license.renewalDate)}{contract?.autoRenew ? ` — notice must be served by ${fmtDate(addDays(contract.endDate, -contract.noticeDays))}` : ''}.
            </Banner>
          )}

          <Card className={DENSITY.cardPad}>
            <Facts columns={3} items={[
              { label: 'Seats owned', value: license.seatsOwned == null ? 'Unlimited' : license.seatsOwned },
              { label: 'Seats assigned', value: position.assigned,
                hint: position.key === 'site' ? 'Recorded for visibility — a site licence has no seat limit' : null },
              { label: 'Cost per seat', value: fmtMoney(license.costPerSeat), hint: 'Annual' },
              { label: 'Annual spend', value: fmtMoney(annualSpend(license)), hint: license.seatsOwned == null ? 'Flat site fee' : 'Seats × cost' },
              { label: 'Renews', value: fmtDate(license.renewalDate), hint: renewal != null ? `${renewal} days away` : null },
              { label: 'Licence model', value: LICENSE_MODEL[license.licenseModel]?.label, hint: LICENSE_MODEL[license.licenseModel]?.hint },
              { label: 'Owner', value: license.managedById ? <span className="flex items-center gap-1.5"><Avatar name={personName(directory, license.managedById)} size="sm" />{personName(directory, license.managedById)}</span> : '—' },
              { label: 'Contract', value: contract ? <Chip accent="lime" icon={FileSignature}>{contract.name}</Chip> : <span className={t.textMuted}>None on file</span>, hint: contract ? `Ends ${fmtDate(contract.endDate)}` : null },
              { label: 'Catalog', value: <CatalogLinks ids={license.catalogItemIds} onEdit={() => setLinking(true)} /> },
            ]} />
            {license.notes && (
              <p className={cx('text-sm mt-4 pt-3 border-t leading-relaxed', t.borderLight, t.textSecondary)}>
                {license.notes}
              </p>
            )}
          </Card>

          <AllocationEditor license={license} position={position} locations={locations} directory={directory}
            releasing={releasing} onRelease={setReleasing} />

          <WorkAboutAsset assetId={license.id} />
        </div>
      </Modal>

      {buying && <SeatPurchaseModal license={license} position={position} onClose={() => setBuying(false)} />}
      {linking && <CatalogLinkModal asset={license} onClose={() => setLinking(false)} />}
    </>
  );
}

/**
 * Allocations — who holds a seat.
 *
 * A seat can go to a person or to a place (a lab of machines, a support floor,
 * a rack of hosts). Editing here is the only way seatsAssigned changes, which
 * is the point: the number is always the sum of things somebody can point at.
 */
function AllocationEditor({ license, position, locations, directory, releasing, onRelease }) {
  const { t } = useTheme();
  const [kind, setKind] = useState('person');
  const [who, setWho] = useState('');
  const [seats, setSeats] = useState('1');
  const [note, setNote] = useState('');
  const sites = locations.filter(l => l.type !== 'region');

  const holderName = (al) => (al.type === 'person'
    ? personName(directory, al.personId)
    : locationName(locations, al.locationId));

  function add() {
    if (!who) return;
    const entry = {
      id: uid('alc'),
      type: kind,
      personId: kind === 'person' ? who : null,
      locationId: kind === 'location' ? who : null,
      seats: Math.max(1, parseInt(seats, 10) || 1),
      since: today(),
      note: note.trim() || (kind === 'person' ? 'Named user' : 'Bulk site allocation'),
    };
    patchIn('assets', license.id, current => ({
      ...current,
      allocations: [...(current.allocations || []), entry],
    }));
    setWho('');
    setSeats('1');
    setNote('');
  }

  /* Taking a seat off a named person is destructive and it is confirmed, because
   * the estate has no undo: the allocation is the only record that they had it. */
  function release(id) {
    patchIn('assets', license.id, current => ({
      ...current,
      allocations: (current.allocations || []).filter(al => al.id !== id),
    }));
    onRelease(null);
  }

  const allocations = license.allocations || [];

  return (
    <Section
      title="Allocations"
      hint={`${allocations.length} allocations · ${position.assigned} seats`}
    >
      <Card>
        <div className={cx('divide-y', t.divideSoft)}>
          {allocations.length === 0 && (
            <div className="px-4 py-6">
              <EmptyState icon={Users} title="No seats allocated" />
            </div>
          )}
          {allocations.map(al => (
            <div key={al.id} className="group flex items-center gap-3 px-4 py-2.5">
              {al.type === 'person' ? (
                <>
                  <Avatar name={personName(directory, al.personId)} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className={cx('text-sm truncate', t.text)}>{personName(directory, al.personId)}</p>
                    <p className={cx('text-xs truncate', t.textMuted)}>{al.note} · since {fmtDate(al.since)}</p>
                  </div>
                </>
              ) : (
                <>
                  <IconTile icon={MapPin} accent="emerald" size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className={cx('text-sm truncate', t.text)}>{locationName(locations, al.locationId)}</p>
                    <p className={cx('text-xs truncate', t.textMuted)}>{al.note} · since {fmtDate(al.since)}</p>
                  </div>
                </>
              )}
              <Chip accent="pink">{al.seats} {al.seats === 1 ? 'seat' : 'seats'}</Chip>
              <span className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <IconButton icon={Trash2} label="Release this seat" accent="red" onClick={() => onRelease(al)} />
              </span>
            </div>
          ))}
        </div>

        <div className={cx('border-t p-4 space-y-3', t.borderLight)}>
          <GroupLabel>Allocate a seat</GroupLabel>
          <TileGroup value={kind} onChange={(v) => { setKind(v); setWho(''); }} columns={2}
            options={[
              { value: 'person', label: 'To a person', icon: User, accent: 'blue' },
              { value: 'location', label: 'To a place', icon: MapPin, accent: 'emerald' },
            ]} />
          <div className="grid sm:grid-cols-[2fr_1fr_2fr_auto] gap-2 items-end">
            <Field label={kind === 'person' ? 'Person' : 'Site'}>
              <Select accent="pink" value={who} onChange={(e) => setWho(e.target.value)}
                placeholder={kind === 'person' ? 'Choose a person…' : 'Choose a site…'}
                options={kind === 'person'
                  ? directory.map(p => ({ value: p.id, label: p.name }))
                  : sites.map(l => ({ value: l.id, label: l.name }))} />
            </Field>
            <Field label="Seats">
              <Input accent="pink" type="number" min="1" value={seats} onChange={(e) => setSeats(e.target.value)} />
            </Field>
            <Field label="Note">
              <Input accent="pink" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Support floor" />
            </Field>
            {/* A row-level control inside an editor, not the module's primary
                action — the signature gradient stays on the header tile and the
                commit buttons. */}
            <Button variant="solid" accent="pink" icon={Plus} disabled={!who} onClick={add}>Add</Button>
          </div>
        </div>
      </Card>

      {releasing && (
        <ConfirmDelete
          open
          name={holderName(releasing)}
          kind="allocation"
          cascadeNote={`${license.product} drops to ${position.assigned - (releasing.seats || 1)} of ${license.seatsOwned ?? '∞'} seats allocated.`}
          onCancel={() => onRelease(null)}
          onConfirm={() => release(releasing.id)}
        />
      )}
    </Section>
  );
}

/**
 * Add seats.
 *
 * TWO writes, and the modal names both before it commits: the entitlement on the
 * licence goes up, and a purchase lands in Procurement's queue carrying a link
 * back to this licence. Nothing in this module could create a record until now —
 * the compliance screen has been telling its reader to "add 6 seats at $540
 * each" since it was drawn, and neither half of that sentence could be done.
 *
 * The entitlement moves here rather than when Procurement closes the ticket
 * because this IS the buying decision; the ticket is the paperwork behind it.
 * The over-deployment therefore clears the moment the decision is taken, which
 * is what the finding card promises.
 */
function SeatPurchaseModal({ license, position, onClose }) {
  const { t } = useTheme();
  const shortfall = position.key === 'over' ? Math.abs(position.delta) : 1;
  const [seats, setSeats] = useState(String(shortfall));
  const [note, setNote] = useState('');

  const count = Math.max(1, parseInt(seats, 10) || 1);
  const rate = license.costPerSeat || 0;
  const owned = license.seatsOwned || 0;
  const after = owned + count;
  const spend = count * rate;

  function commit() {
    const st = getState();
    const now = nowISO();
    const ticket = {
      id: uid('tkt'),
      key: nextTicketKey(st.tickets),
      title: `Buy ${count} more ${license.product} ${count === 1 ? 'seat' : 'seats'}`,
      description:
        `${license.product} is allocated on ${position.assigned} seats. Entitlement raised from ${owned} to ${after} `
        + `on the licence record; this request is the purchase.\n\n`
        + `${count} × ${fmtMoney(rate)} a seat is ${fmtMoney(spend)} a year. Renews ${fmtDate(license.renewalDate)}.`
        + (note.trim() ? `\n\n${note.trim()}` : ''),
      status: 'open',
      priority: 'medium',
      queueId: Q.PROCUREMENT,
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
      labels: ['software', 'renewal'],
      cc: [],
      comments: [],
      /* The same link the seed writes from a ticket to a unit, so the licence's
       * own "Work about this record" reads it straight back. */
      links: [{ type: 'asset', id: license.id }],
      slaPolicyId: null,
      firstResponseAt: null,
      /* Written even though it is empty: an absent key and "not resolved yet"
       * are different claims, and the SLA reads this field. */
      resolvedAt: null,
      raisedById: st.currentUser?.id || null,
      createdAt: now,
      updatedAt: now,
    };

    patchIn('assets', license.id, current => ({ ...current, seatsOwned: (current.seatsOwned || 0) + count }));
    addTo('tickets', ticket);
    onClose();
    navigate('workspace', 'ticket', ticket.id);
  }

  return (
    <Modal
      open
      onClose={onClose}
      accent="pink"
      size="modalMd"
      z={LAYOUT.zNestedModal}
      icon={Plus}
      title={`Add seats to ${license.product}`}
      subtitle={`${position.assigned} allocated against ${owned} owned`}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            Raises a purchase with Procurement · {fmtMoney(spend)} a year
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" gradient={GRADIENT.software} icon={Plus} onClick={commit}>
              Add {count} {count === 1 ? 'seat' : 'seats'}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Seats to add" required>
          <Input accent="pink" type="number" min="1" value={seats} onChange={(e) => setSeats(e.target.value)} />
        </Field>

        <Card className={DENSITY.cardPad}>
          <Facts columns={3} items={[
            { label: 'Owned now', value: owned },
            { label: 'Allocated', value: position.assigned },
            { label: 'Owned after', value: after, hint: after >= position.assigned ? 'Covers every allocation' : `Still ${position.assigned - after} short` },
          ]} />
        </Card>

        <Field label="Note for Procurement">
          <Textarea accent="pink" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Buy against the existing agreement rather than at list price" />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * LOCATIONS
 * ------------------------------------------------------------------ */

function LocationsTab({ locations, assets, models, directory, organizations, openId, tabs }) {
  const [collapsed, setCollapsed] = useState({});
  const [q, setQ] = useState('');
  const open = openId ? byId(locations, openId) : null;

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

  const counts = useMemo(() => {
    const direct = new Map();
    for (const loc of locations) direct.set(loc.id, { here: 0, shared: 0, people: 0, stock: 0, value: 0 });
    for (const asset of assets) {
      if (asset.kind !== 'hardware' || !asset.locationId) continue;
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
  }, [locations, assets]);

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
                  onToggle={(id) => setCollapsed(c => ({ ...c, [id]: !c[id] }))}
                  onOpen={(id) => navigate('assets', 'locations', id)} />
              ))}
            </div>
          )}
        </div>
      </PageBody>

      {open && (
        <LocationDetail location={open} locations={locations} assets={assets} models={models}
          directory={directory} organizations={organizations} counts={counts}
          onClose={() => navigate('assets', 'locations')} />
      )}
    </>
  );
}

function LocationBranch({ node, locations, counts, depth, collapsed, visible, onToggle, onOpen }) {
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
        onClick={() => onOpen(node.id)}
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
                label={isOpen ? 'Collapse' : 'Expand'}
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
              collapsed={collapsed} visible={visible} onToggle={onToggle} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * THE SITE, AS ONE CARD.
 *
 * Boiled down from three stacked lists — shared, held by people, in stock — to
 * one list of what is here, in that order, with the split stated once above it.
 * Three headings for one collection was the vertical three-pane page in
 * disguise: the reader had to hold three lists in their head to answer "what is
 * at this site", which is the only question the card is open to answer.
 *
 * The cage is now the clearest example of why the company chip is on every row:
 * Elk Grove holds Northwind's own hosts and eight units belonging to three
 * clients, in the same cabinets.
 */
function LocationDetail({ location, locations, assets, models, directory, organizations, counts, onClose }) {
  const { t } = useTheme();
  const meta = locationTypeMeta(location.type);
  const scope = withDescendants(locations, location.id);
  const here = assets.filter(a => a.kind === 'hardware' && a.locationId === location.id);
  const below = assets.filter(a => a.kind === 'hardware' && a.locationId !== location.id && scope.has(a.locationId));
  const shared = here.filter(a => a.assignmentType === 'location');
  const personal = here.filter(a => a.assignmentType === 'person');
  const stock = here.filter(a => !a.assignmentType);
  const kids = childrenOf(locations, location.id);
  const rolled = counts.rolled.get(location.id) || { total: 0, value: 0 };

  /* Shared, then held, then stock — the same order the three headings used to
   * impose, kept as an ordering rather than as three lists. */
  const ordered = [...shared, ...personal, ...stock];

  const companiesHere = [...new Set(here.map(a => a.orgId).filter(Boolean))]
    .map(id => companyOf(organizations, id))
    .filter(Boolean);

  return (
    <Modal
      open
      onClose={onClose}
      accent="emerald"
      size="modalLg"
      icon={meta.icon}
      title={location.name}
      subtitle={`${meta.label} · ${location.address}`}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            {here.length} here · {below.length} at sites below · {fmtMoney(rolled.value)} at purchase cost
          </span>
          <Button variant="soft" accent="emerald" onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Card className={DENSITY.cardPad}>
          <Facts columns={3} items={[
            { label: 'Type', value: <Chip accent={meta.accent} icon={meta.icon}>{meta.label}</Chip> },
            { label: 'Parent', value: location.parentId ? locationName(locations, location.parentId) : 'Top level' },
            { label: 'Site lead', value: location.siteLeadId
              ? <span className="flex items-center gap-1.5"><Avatar name={personName(directory, location.siteLeadId)} size="sm" />{personName(directory, location.siteLeadId)}</span>
              : <span className={t.textMuted}>None</span> },
            { label: 'Timezone', value: location.timezone || '—' },
            { label: 'Desks', value: location.seats == null ? '—' : location.seats },
            { label: 'Sites below', value: kids.length ? <ChipGroup items={kids.map(k => k.name)} accent="emerald" icon={MapPin} max={3} /> : <span className={t.textMuted}>None</span> },
            /* Which companies have kit at this site. On every Northwind office
             * it reads as one chip and costs nothing; on the cage it is the
             * whole point. */
            { label: 'Companies here',
              value: companiesHere.length
                ? <span className="flex items-center gap-1.5 flex-wrap">{companiesHere.map(org => <CompanyChip key={org.id} org={org} compact />)}</span>
                : <span className={t.textMuted}>None</span>,
              hint: companiesHere.length > 1 ? `${here.length} units across ${companiesHere.length} companies` : null },
          ]} />
          {location.notes && (
            <p className={cx('text-sm mt-4 pt-3 border-t leading-relaxed', t.borderLight, t.textSecondary)}>
              {location.notes}
            </p>
          )}
        </Card>

        {here.length === 0 ? (
          <EmptyState icon={Boxes} title="Nothing parked here"
            hint={kids.length ? 'The assets sit at the sites beneath it.' : null} />
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <GroupLabel>What sits here</GroupLabel>
              <span className={cx('text-[11px]', t.textMuted)}>
                {shared.length} shared · {personal.length} held by people · {stock.length} in stock
              </span>
            </div>
            <div className={DENSITY.rowGap}>
              {ordered.map(asset => (
                <MiniAssetRow key={asset.id} asset={asset} models={models} directory={directory}
                  org={companyOf(organizations, asset.orgId)} />
              ))}
            </div>
          </div>
        )}

        {below.length > 0 && (
          <p className={cx('text-xs', t.textMuted)}>
            {below.length} more {below.length === 1 ? 'unit sits' : 'units sit'} at the sites beneath this one.
          </p>
        )}
      </div>
    </Modal>
  );
}

function MiniAssetRow({ asset, models, directory, org }) {
  const model = byId(models, asset.modelId);
  const meta = categoryMeta(model?.category);
  return (
    <ListRow
      accent="cyan"
      icon={meta.icon}
      title={`${asset.assetTag} · ${modelLabel(model)}`}
      subtitle={asset.assignmentType === 'person'
        ? `Held by ${personName(directory, asset.assignedToId)}`
        : asset.assignmentType === 'location' ? (asset.notes || 'Shared device') : 'In stock'}
      meta={
        <>
          <CompanyChip org={org} compact />
          <StatusPill status={asset.status} />
        </>
      }
      onClick={() => navigate('assets', 'hardware', asset.id)}
    />
  );
}

/* ------------------------------------------------------------------ *
 * CONTRACTS
 * ------------------------------------------------------------------ */

function ContractsTab({ contracts, assets, models, directory, organizations, selfId, openId, tabs }) {
  const [q, setQ] = useState('');
  const open = openId ? byId(contracts, openId) : null;

  const needle = q.trim().toLowerCase();
  const matches = (contract) => !needle
    || [contract.name, contract.vendor, CONTRACT_TYPE[contract.type]].join(' ').toLowerCase().includes(needle);

  const decorated = useMemo(() => contracts.map(contract => {
    const days = daysUntil(contract.endDate);
    const noticeBy = addDays(contract.endDate, -(contract.noticeDays || 0));
    return { contract, days, noticeBy, noticeDays: daysUntil(noticeBy) };
  }).sort((a, b) => a.days - b.days), [contracts]);

  /* The search narrows BOTH bands. Filtering the list below while the renewal
   * cards above still showed everything read as a bug. */
  const renewals = decorated.filter(d => d.days >= 0 && d.days <= 90 && matches(d.contract));
  const visible = decorated.filter(d => !(d.days >= 0 && d.days <= 90) && matches(d.contract));

  const dueSoon = decorated.filter(d => d.days >= 0 && d.days <= 90);
  const exposure = dueSoon.reduce((n, d) => n + (d.contract.value || 0), 0);

  /* Sold and bought, derived from the company on the row — a support agreement
   * with a client and a support agreement with a vendor are the same shape of
   * paper pointing in opposite directions, and the list has to say which. */
  const soldCount = contracts.filter(c => c.orgId && c.orgId !== selfId).length;

  return (
    <>
      <ModuleHeader
        icon={Server}
        module="assets"
        accent="lime"
        title="Assets"
        subtitle={subsetLabel(renewals.length + visible.length, contracts.length,
          `${contracts.length} agreements · ${contracts.length - soldCount} bought · ${soldCount} sold to clients · ${dueSoon.length} renewing in 90 days · ${fmtMoney(exposure)} at renewal`)}
        nav={tabs}
        filterBar={
          <FilterBar
            accent="lime"
            search={<ScopedSearch value={q} onChange={setQ} scope={`${contracts.length} agreements`} accent="lime" />}
          />
        }
      />

      <PageBody width="max-w-6xl">
        <div className="space-y-5">
          <Section title="Renewing in the next 90 days" hint={`Measured from ${fmtDate(today())}.`}>
            {renewals.length === 0 ? (
              <EmptyState icon={CalendarClock}
                title={needle ? 'No renewals match that search' : 'Nothing renews in the next 90 days'}
                hint={needle ? 'Clear the search to see every agreement falling due.' : null} />
            ) : (
              <div className="grid sm:grid-cols-2 gap-2">
                {renewals.map(({ contract, days, noticeBy, noticeDays }) => (
                  <RenewalCard key={contract.id} contract={contract} days={days} noticeBy={noticeBy}
                    noticeDays={noticeDays} directory={directory}
                    onOpen={() => navigate('assets', 'contracts', contract.id)} />
                ))}
              </div>
            )}
          </Section>

          <Section title="All agreements">
            <div className={DENSITY.rowGap}>
              {visible.map(({ contract, days }) => (
                <ListRow
                  key={contract.id}
                  accent="lime"
                  icon={FileSignature}
                  onClick={() => navigate('assets', 'contracts', contract.id)}
                  title={contract.name}
                  subtitle={`${contract.orgId && contract.orgId !== selfId ? 'Sold to' : 'Bought from'} ${contract.vendor} · ${CONTRACT_TYPE[contract.type] || contract.type} · ${fmtDate(contract.startDate)} → ${fmtDate(contract.endDate)}`}
                  meta={
                    <>
                      {contract.orgId && contract.orgId !== selfId && (
                        <CompanyChip org={companyOf(organizations, contract.orgId)} compact />
                      )}
                      <Chip accent="lime" icon={CircleDollarSign}>{fmtMoney(contract.value)}</Chip>
                      {contract.autoRenew
                        ? <Chip accent="violet">Auto-renews</Chip>
                        : <Chip accent="gray">Manual renewal</Chip>}
                      <DaysChip days={days} label={`Ends ${fmtDate(contract.endDate)}`} />
                    </>
                  }
                />
              ))}
              {visible.length === 0 && <EmptyState icon={FileSignature} title="No agreements match" hint="Clear the search to see them all." />}
            </div>
          </Section>
        </div>
      </PageBody>

      {open && (
        <ContractDetail contract={open} assets={assets} models={models} directory={directory}
          organizations={organizations} selfId={selfId}
          onClose={() => navigate('assets', 'contracts')} />
      )}
    </>
  );
}

function RenewalCard({ contract, days, noticeBy, noticeDays, directory, onOpen }) {
  const { t, a } = useTheme();
  const hue = days <= 30 ? 'red' : 'amber';
  const c = a(hue);
  const noticePassed = noticeDays < 0;
  return (
    <Card accent={hue} hover className={cx(DENSITY.cardPad, 'cursor-pointer space-y-2.5', c.border)} onClick={onOpen}>
      <div className="flex items-start gap-3">
        <IconTile icon={CalendarClock} accent={hue} />
        <div className="min-w-0 flex-1">
          <p className={cx('text-sm font-medium truncate', t.text)}>{contract.name}</p>
          <p className={cx('text-xs truncate', t.textMuted)}>{contract.vendor} · {CONTRACT_TYPE[contract.type] || contract.type}</p>
        </div>
        <span className={cx('text-right flex-shrink-0')}>
          <span className={cx('block text-lg font-semibold tabular-nums leading-tight', c.fg)}>{days}</span>
          <span className={cx('block text-[10px] uppercase tracking-wider', t.textMuted)}>days left</span>
        </span>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <Chip accent="lime" icon={CircleDollarSign}>{fmtMoney(contract.value)}</Chip>
        {contract.autoRenew ? <Chip accent="violet">Auto-renews</Chip> : <Chip accent="gray">Manual</Chip>}
        <Chip accent="blue" icon={User}>{personName(directory, contract.ownerId)}</Chip>
      </div>
      {contract.autoRenew && (
        <p className={cx('text-xs leading-relaxed', noticePassed ? a('red').fg : t.textSecondary)}>
          {noticePassed
            ? `Notice window closed ${Math.abs(noticeDays)} days ago — renews ${fmtDate(contract.endDate)}.`
            : `Serve notice by ${fmtDate(noticeBy)} (${noticeDays} days).`}
        </p>
      )}
    </Card>
  );
}

/**
 * THE AGREEMENT, AS ONE CARD.
 *
 * Two lists became one. "Licences covered" and "Assets covered" were two
 * headings over the same question — what is this paper responsible for — and a
 * reader counting the exposure had to add two numbers up themselves. One list,
 * one count, and the row's own accent still says which kind it is.
 *
 * The card also states which SIDE of the agreement this is. There is no
 * `direction` field and there does not need to be one: an agreement whose
 * company is a client is one we sold, an agreement whose company is our own is
 * one we bought. The counterparty is the other party either way.
 */
function ContractDetail({ contract, assets, models, directory, organizations, selfId, onClose }) {
  const { t } = useTheme();
  const days = daysUntil(contract.endDate);
  const noticeBy = addDays(contract.endDate, -(contract.noticeDays || 0));
  const noticeDays = daysUntil(noticeBy);
  const covered = (contract.assetIds || []).map(id => byId(assets, id)).filter(Boolean);
  const licenses = (contract.licenseIds || []).map(id => byId(assets, id)).filter(Boolean);
  const org = companyOf(organizations, contract.orgId);
  const sold = !!org && org.id !== selfId;

  return (
    <Modal
      open
      onClose={onClose}
      accent="lime"
      size="modalLg"
      icon={FileSignature}
      title={contract.name}
      subtitle={`${sold ? 'Sold to' : 'Bought from'} ${contract.vendor} · ${CONTRACT_TYPE[contract.type] || contract.type}`}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            {covered.length + licenses.length} {covered.length + licenses.length === 1 ? 'record' : 'records'} covered
          </span>
          <Button variant="soft" accent="lime" onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <EntityTag kind="contract" />
          <StatusPill status={contract.status === 'active' ? 'published' : 'archived'} />
          {sold && <CompanyChip org={org} />}
          <DaysChip days={days} label={`Ends ${fmtDate(contract.endDate)}`} />
          {contract.autoRenew ? <Chip accent="violet">Auto-renews</Chip> : <Chip accent="gray">Manual renewal</Chip>}
        </div>

        {contract.autoRenew && (
          <Banner accent={noticeDays < 0 ? 'red' : noticeDays <= 45 ? 'amber' : 'blue'} icon={CalendarClock}
            title={noticeDays < 0
              ? `Notice window closed ${Math.abs(noticeDays)} days ago`
              : `Notice deadline ${fmtDate(noticeBy)} — ${noticeDays} days from today`}>
            Ends {fmtDate(contract.endDate)} · {contract.noticeDays}-day notice period.
          </Banner>
        )}

        <Card className={DENSITY.cardPad}>
          <Facts columns={3} items={[
            { label: sold ? 'Client' : 'Vendor', value: contract.vendor,
              hint: sold ? 'We sold this agreement' : 'We bought this agreement' },
            { label: 'Type', value: CONTRACT_TYPE[contract.type] || contract.type },
            { label: 'Owner', value: <span className="flex items-center gap-1.5"><Avatar name={personName(directory, contract.ownerId)} size="sm" />{personName(directory, contract.ownerId)}</span> },
            { label: 'Term', value: `${fmtDate(contract.startDate)} → ${fmtDate(contract.endDate)}` },
            { label: 'Value', value: fmtMoney(contract.value) },
            { label: 'Notice period', value: `${contract.noticeDays} days`, hint: `Decide by ${fmtDate(noticeBy)}` },
            contract.includedHoursPerMonth
              ? { label: 'Time included', value: `${contract.includedHoursPerMonth}h a month`, hint: 'Work beyond it is billable' }
              : null,
          ]} />
          {contract.notes && (
            <p className={cx('text-sm mt-4 pt-3 border-t leading-relaxed', t.borderLight, t.textSecondary)}>
              {contract.notes}
            </p>
          )}
        </Card>

        {covered.length + licenses.length === 0 ? (
          <EmptyState icon={Link2} title="Nothing linked to this agreement"
            hint="Link the assets or licences it covers." />
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <GroupLabel>What it covers</GroupLabel>
              <span className={cx('text-[11px]', t.textMuted)}>
                {covered.length} {covered.length === 1 ? 'unit' : 'units'} · {licenses.length} {licenses.length === 1 ? 'licence' : 'licences'}
              </span>
            </div>
            <div className={DENSITY.rowGap}>
              {licenses.map(lic => {
                const pos = licensePosition(lic);
                return (
                  <ListRow key={lic.id} accent="pink" icon={Key}
                    title={`${lic.product} · ${lic.vendor}`}
                    subtitle={`${pos.assigned} of ${lic.seatsOwned ?? '∞'} seats allocated`}
                    meta={<PositionChip position={pos} />}
                    onClick={() => navigate('assets', 'software', lic.id)} />
                );
              })}
              {covered.map(asset => (
                <MiniAssetRow key={asset.id} asset={asset} models={models} directory={directory}
                  org={companyOf(organizations, asset.orgId)} />
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * COMPLIANCE — the screen a SAM tool exists for
 * ------------------------------------------------------------------ */

function ComplianceTab({ licenses, hardware, models, contracts, locations, tabs }) {
  const { t, a } = useTheme();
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

  const outOfWarranty = hardware.filter(a => {
    const w = warrantyState(a);
    return w && w.key === 'expired' && a.status !== 'retired';
  });
  const uncovered = hardware.filter(a => !a.contractId && a.status !== 'retired');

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
          {/* Not the stat strip this module used to open with: these are the
              module's finding, priced, and the report IS this screen. */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <ExposureTile label="Total exposure" value={fmtMoney(totals.exposure)} accent="amber" icon={Scale} />
            <ExposureTile label="Unlicensed use" value={fmtMoney(totals.risk)} accent="red" icon={ShieldAlert}
              hint={`${overs.length} products deployed beyond entitlement`} />
            <ExposureTile label="Reclaimable" value={fmtMoney(totals.reclaim)} accent="emerald" icon={TrendingDown}
              hint={`${unders.length} products with idle seats`} />
            <ExposureTile label="Annual licence spend" value={fmtMoney(totals.spend)} accent="lime" icon={CircleDollarSign}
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

          <Section title="Licence position by product">
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[52rem]">
                <thead>
                  <tr className={cx('border-b', t.border)}>
                    {['Product', 'Model', 'Owned', 'Allocated', 'Position', 'Per seat', 'Exposure', 'Renews'].map(h => (
                      <th key={h} className={cx('px-3 py-2 text-[11px] font-semibold uppercase tracking-wider', t.textMuted)}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ lic, pos, contract }) => (
                    <tr key={lic.id} className={cx('border-b last:border-0 cursor-pointer', t.borderLight, t.bgHover)}
                      onClick={() => navigate('assets', 'software', lic.id)}>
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
            <div className="grid sm:grid-cols-2 gap-2">
              <Panel icon={ShieldAlert} accent="red" title="Out of warranty"
                subtitle={`${outOfWarranty.length} units still in service`}>
                <div className={cx('divide-y', t.divideSoft)}>
                  {outOfWarranty.slice(0, 6).map(asset => (
                    <button key={asset.id} onClick={() => navigate('assets', 'hardware', asset.id)}
                      className={cx('w-full flex items-center gap-3 px-4 py-2 text-left', t.bgHover)}>
                      <span className={cx('text-sm font-mono', t.text)}>{asset.assetTag}</span>
                      <span className={cx('flex-1 text-xs truncate', t.textMuted)}>
                        {modelLabel(byId(models, asset.modelId))}
                      </span>
                      <Chip accent="red">{Math.abs(daysUntil(asset.warrantyExpires))}d over</Chip>
                    </button>
                  ))}
                  {outOfWarranty.length > 6 && (
                    <p className={cx('px-4 py-2 text-xs', t.textMuted)}>
                      +{outOfWarranty.length - 6} more out of warranty.
                    </p>
                  )}
                  {outOfWarranty.length === 0 && (
                    <p className={cx('px-4 py-3 text-sm', t.textMuted)}>Everything in service is inside its warranty.</p>
                  )}
                </div>
              </Panel>

              <Panel icon={FileSignature} accent="amber" title="No maintenance contract"
                subtitle={`${uncovered.length} units with no agreement linked`}>
                <div className={cx('divide-y', t.divideSoft)}>
                  {uncovered.slice(0, 6).map(asset => (
                    <button key={asset.id} onClick={() => navigate('assets', 'hardware', asset.id)}
                      className={cx('w-full flex items-center gap-3 px-4 py-2 text-left', t.bgHover)}>
                      <span className={cx('text-sm font-mono', t.text)}>{asset.assetTag}</span>
                      <span className={cx('flex-1 text-xs truncate', t.textMuted)}>
                        {modelLabel(byId(models, asset.modelId))}
                      </span>
                      <Chip accent="gray">{locationName(locations, asset.locationId)}</Chip>
                    </button>
                  ))}
                  {uncovered.length > 6 && (
                    <p className={cx('px-4 py-2 text-xs', t.textMuted)}>
                      +{uncovered.length - 6} more with no agreement linked.
                    </p>
                  )}
                  {uncovered.length === 0 && (
                    <p className={cx('px-4 py-3 text-sm', t.textMuted)}>Every unit is covered by an agreement.</p>
                  )}
                </div>
              </Panel>
            </div>
          </Section>
        </div>
      </PageBody>
    </>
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
  const noticeBy = contract ? addDays(contract.endDate, -(contract.noticeDays || 0)) : null;
  return (
    <Card className={cx(DENSITY.cardPad, 'space-y-2.5 border', c.border, 'cursor-pointer')}
      onClick={() => navigate('assets', 'software', license.id)}>
      <div className="flex items-start gap-3">
        <IconTile icon={Key} accent={hue} />
        <div className="min-w-0 flex-1">
          <p className={cx('text-sm font-medium truncate', t.text)}>{license.product}</p>
          <p className={cx('text-xs truncate', t.textMuted)}>{license.vendor} · renews {fmtDate(license.renewalDate)}</p>
        </div>
        <span className="text-right flex-shrink-0">
          <span className={cx('block text-lg font-semibold tabular-nums leading-tight', c.fg)}>{fmtMoney(position.exposure)}</span>
          <span className={cx('block text-[10px] uppercase tracking-wider', t.textMuted)}>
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
