import React, { useEffect, useMemo, useState } from 'react';
import {
  Receipt, Search, FileText, Send, CircleCheck, CircleSlash, Building2, Store,
  Plus, Minus, Trash2, Ban, FileSignature, PenLine,
  CircleDollarSign, Check, TriangleAlert, Package, Tag, Handshake, RotateCcw, MessageSquare,
} from 'lucide-react';
import {
  useTheme, cx, ICON,
  Button, Chip, EmptyState, ListRow, GroupLabel, Panel, Banner, Stat,
  Modal, SubTabs, PageBody,
  ModuleHeader, ScopedSearch, FilterBar,
  Field, Input, Textarea, Select, subsetLabel, optionCounts, passes, useHeaderFilters,
} from '@/ds';
import {
  useStore, getState, update, addTo, patchIn, findIn, uid, nowISO,
} from '@/store/store.js';
import { navigate } from '@/lib/router.js';
import { deleteRecord, deleteImpact, usedInLine } from '@/lib/deleteRecord.js';
import { RecordFooter, EditToggle } from '@/service/recordCard.jsx';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { CommentThread } from '@/components/CommentThread.jsx';
import { offerable } from '@/lib/people.js';
import { SVC, ORG, USR, CAT, CTR_SOLD } from '@/store/seed/ids.js';

/**
 * ============================================================================
 * PROPOSALS — a priced offer to one company, and the shelf it is drawn from.
 * ============================================================================
 *
 * TWO SPACES, ONE MODULE, and the second is what makes the first honest:
 *
 *   Proposals                  the documents. List → POP-UP CARD → scroll.
 *   What clients can be sold   which catalog items a given client may be
 *                              offered, and at what price.
 *
 * RULE 0, APPLIED TO MONEY. A proposal line REFERENCES a `serviceItems` row by
 * id and stamps the price it was offered at. It never copies the item's name,
 * description or live price, so a price rise next quarter cannot rewrite what a
 * client already accepted, and "what did Fernbrook buy" still resolves to a real
 * catalog row forever. `priceAtSend` is not a denormalisation — it is the term
 * of the offer, and a signed document is not a living thing.
 *
 * A CHILD'S OFFER ROW IS A `childNodes` ROW WITH `kind: 'service'`. It stores
 * only what the child OVERRODE; every field it does not override reads through
 * to Northwind's catalog live. `sellable` is a field on the row, NOT a key
 * inside `overrides` — if offering an item were itself a modification then no
 * row could ever read *Inherited* and the tag would stop meaning anything. The
 * overridable key set is six: price · recurringPrice · includedIn · name ·
 * shortDescription · deliveryDays. That is why every chip reads "n of 6".
 *
 * WHAT THIS IS NOT. No pipeline stages, no probability, no forecast, no quota,
 * no commission, no lead score, no invoice. The status ladder is a lifecycle,
 * not a pipeline: there is no stage a human drags a card between. Accepting
 * writes a CONTRACT — an existing kind of record — and the card prints what it
 * wrote, and what it deliberately did not.
 *
 * THE RECORD IS A POP-UP CARD. Never a three-panel page. `CLAUDE.md`, and
 * ARTBOARDS §0.19, which supersedes every pane instruction in that file
 * wherever a record is drawn.
 */

const HUE = 'green';          // the proposals module colour
const SELL_HUE = 'emerald';   // the shelf

/** Overridable keys on a child's service row. Six, and every chip counts them. */
const OVERRIDABLE = ['price', 'recurringPrice', 'includedIn', 'name', 'shortDescription', 'deliveryDays'];

const STATES = {
  draft:    { label: 'Draft',    accent: 'gray',    icon: FileText },
  sent:     { label: 'Sent',     accent: 'blue',    icon: Send },
  accepted: { label: 'Accepted', accent: 'emerald', icon: CircleCheck },
  declined: { label: 'Declined', accent: 'rose',    icon: CircleSlash },
};

const TABS = [
  { value: 'proposals', label: 'Proposals',              icon: Receipt, accent: HUE },
  { value: 'sellable',  label: 'What clients can be sold', icon: Store,  accent: SELL_HUE },
];

/* ------------------------------------------------------------------ *
 * THE SHELF FIXTURE — which items each client is offered today.
 *
 * These are the rows a child stores: one per item OFFERED, and three quarters
 * of them store nothing but the offer itself. They are written into
 * `childNodes` the first time this module mounts, once per company, and never
 * again — every later edit is an ordinary store write against the same rows.
 *
 * Measured against the seed rather than against the artboard where the two
 * disagree: `pro-1002` offers Halcyon twelve laptops, so `svc-new-laptop` is on
 * Halcyon's shelf. A proposal line for an item the client was never cleared to
 * buy would be a document the product failed to warn about.
 * ------------------------------------------------------------------ */

/** One overridden field: the value, and the stamp that says who and when.
 *  The same shape `src/store/seed/childnodes.js` uses, because it is the same
 *  collection — one resolver, one vocabulary, two kinds of row. */
const over = (value, at, byId = USR.LISA) => ({ value, at, byId });

const OFFER_FIXTURE = {
  [ORG.LUMEN]: [
    { itemId: SVC.NEW_LAPTOP, overrides: { price: over(1649, '2026-06-02T10:40:00') } },
    { itemId: SVC.MONITOR },
    { itemId: SVC.PHONE },
    { itemId: SVC.PREMIUM_SUPPORT },
    { itemId: SVC.ONBOARDING_HELP, overrides: { includedIn: over(CTR_SOLD.LUMEN_PREMIUM, '2026-02-02T14:10:00') } },
    { itemId: SVC.EXTRA_SEATS },
  ],
  [ORG.HALCYON]: [
    { itemId: SVC.EXTRA_SEATS, overrides: { recurringPrice: over(24, '2026-08-04T09:12:00') } },
    { itemId: SVC.ONBOARDING_HELP, overrides: { includedIn: over(CTR_SOLD.HALCYON_PREMIUM, '2026-08-04T09:20:00') } },
    { itemId: SVC.PREMIUM_SUPPORT },
    { itemId: SVC.SANDBOX_TENANT },
    { itemId: SVC.MONITOR },
    { itemId: SVC.NEW_LAPTOP },
    /* A client-only line. `inheritedFrom: null` is the whole of what makes it
     * local — no new collection, no new record shape. Derived from a real
     * Halcyon need: their access review is on site the first week of September. */
    /* A local row has nothing to read through to, so every field it needs is
     * stored — in the same `overrides` map, under the same keys, so one
     * resolver serves both kinds of row. */
    {
      local: true,
      overrides: {
        name: over('Quarterly access review export', '2026-08-11T16:05:00'),
        shortDescription: over('A signed export of who could reach what, produced at the end of each quarter.', '2026-08-11T16:05:00'),
        recurringPrice: over(850, '2026-08-11T16:05:00'),
        recurrence: over('quarterly', '2026-08-11T16:05:00'),
        deliveryDays: over(5, '2026-08-11T16:05:00'),
      },
    },
  ],
  [ORG.PARKWAY]: [
    { itemId: SVC.PREMIUM_SUPPORT },
    { itemId: SVC.ONBOARDING_HELP },
  ],
  [ORG.FERNBROOK]: [
    { itemId: SVC.ONBOARDING_HELP },
    { itemId: SVC.PREMIUM_SUPPORT },
    { itemId: SVC.EXTRA_SEATS },
    { itemId: SVC.SANDBOX_TENANT },
    { itemId: SVC.NEW_LAPTOP },
  ],
};

/* ------------------------------------------------------------------ *
 * Money and dates
 * ------------------------------------------------------------------ */

const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('en-US')}`;

const PER = { monthly: ' / mo', quarterly: ' / quarter', annual: ' / yr' };
const per = (r) => PER[r] || '';

/* A date-only string is a LOCAL day, not UTC midnight. `new Date('2026-08-04')`
 * parses as UTC and prints as 3 August in Chicago — a stamp that says somebody
 * acted the day before they did. */
const asDate = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : new Date(v));
const day = (iso) => (iso ? asDate(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : null);
const stamp = (iso) => (iso
  ? `${day(iso)} ${asDate(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}`
  : null);

/** Three buckets, because a document says three things and never one. */
function totalsOf(lines = []) {
  let once = 0, monthly = 0, quarterly = 0;
  for (const l of lines) {
    const amt = (Number(l.priceAtSend) || 0) * (Number(l.qty) || 1);
    if (l.recurrence === 'monthly') monthly += amt;
    else if (l.recurrence === 'quarterly') quarterly += amt;
    else if (l.recurrence === 'annual') once += amt;
    else once += amt;
  }
  return { once, monthly, quarterly, year: once + monthly * 12 + quarterly * 4 };
}

/* ------------------------------------------------------------------ *
 * The shelf — reading a child's own service rows
 * ------------------------------------------------------------------ */

const offerRowId = (orgId, key) => `cn-svc-${orgId}-${key}`;

/**
 * Write the shelf rows for every client the first time this module is opened.
 *
 * Idempotent twice over: a company that already stores a service row is
 * skipped entirely, and each row's id is derived from the company and the item
 * rather than minted, so a second pass cannot double it. `childNodes` is a
 * shared collection — rows of other kinds are left exactly as they are.
 */
function ensureShelf() {
  const s = getState();
  const existing = s.childNodes || [];
  const have = new Set(existing.filter(n => n.kind === 'service').map(n => n.orgId));
  const rows = [];
  for (const [orgId, fixture] of Object.entries(OFFER_FIXTURE)) {
    if (have.has(orgId)) continue;
    fixture.forEach((f, i) => {
      rows.push(offerRow(orgId, f.itemId || null, f.overrides || {}, !!f.local, i + 1));
    });
  }
  if (!rows.length) return;
  update(st => ({ ...st, childNodes: [...(st.childNodes || []), ...rows] }));
}

/**
 * One shelf row, in the shape `childNodes` already ships for catalog rows:
 * `local` is a boolean, lineage is stored, and every override carries its own
 * value / when / who. `sellable` is a FIELD on the row and never a key inside
 * `overrides` — if offering an item were itself a modification, no row could
 * ever read *Inherited* and the tag would stop meaning anything.
 */
function offerRow(orgId, itemId, overrides, local, n) {
  return {
    id: offerRowId(orgId, itemId || `local-${n}`),
    kind: 'service',
    orgId,
    /* `nodeId` is what the parent row is called everywhere else in this
     * collection; the service alias sits beside it so either name resolves. */
    nodeId: itemId,
    serviceItemId: itemId,
    parentNodeId: null,
    local,
    hidden: false,
    hiddenAt: null,
    hiddenById: null,
    hiddenReason: null,
    sellable: true,
    overrides,
    inheritedFrom: local ? null : ORG.NORTHWIND,
    inheritedVersion: null,
    detachedAt: null,
  };
}

const ovValue = (row, k) => row?.overrides?.[k]?.value;
const hasOv = (row, k) => row?.overrides?.[k] !== undefined;

/** The stamp on the most recently set field, or null when nothing is stored. */
function lastSet(row) {
  const all = Object.values(row?.overrides || {}).filter(Boolean);
  if (!all.length) return null;
  return all.slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0];
}

/** What a client actually sees for one shelf row: the parent's fields, overridden. */
function resolveOffer(row, item) {
  const base = row.local ? {} : (item || {});
  const pick = (k) => (hasOv(row, k) ? ovValue(row, k) : (base[k] ?? null));
  return {
    name: pick('name') || 'Item no longer in the catalog',
    shortDescription: pick('shortDescription') || '',
    price: pick('price'),
    recurringPrice: pick('recurringPrice'),
    recurrence: row.local ? (ovValue(row, 'recurrence') || null) : (item?.recurrence || null),
    deliveryDays: pick('deliveryDays'),
    includedIn: ovValue(row, 'includedIn') || null,
    status: row.local ? 'published' : (item?.status || 'published'),
    approvalPolicyId: row.local ? null : (item?.approvalPolicyId || null),
  };
}

const overriddenKeys = (row) => OVERRIDABLE.filter(k => hasOv(row, k));

/** Inherited · Inherited, modified · Local — the three the shelf can be in. */
function provenanceOf(row) {
  if (row.local) return { label: 'Local', accent: 'emerald' };
  const n = overriddenKeys(row).length;
  return n === 0
    ? { label: 'Inherited', accent: 'slate' }
    : { label: `Inherited, modified · ${n} of ${OVERRIDABLE.length} fields`, accent: 'amber' };
}

/**
 * Why a row cannot be sold yet. Derived from the parent catalog, never stored —
 * publish the item and the row unblocks itself.
 *
 * The second reason is the one the whole shelf exists to surface: an internal
 * spend policy signs off NORTHWIND'S money. On a sold line the money is the
 * client's, and the policy has no business evaluating it.
 */
function blockedReason(row, item, policyName) {
  if (row.local) return null;
  if (!item) return 'This item is no longer in Northwind\'s catalog.';
  if (item.status !== 'published') {
    return 'Still a draft in Northwind\'s catalog. Publish it, or stop offering it.';
  }
  if (policyName) {
    return `${policyName} applies to this item. That policy signs off Northwind's own spend — on a sold line the money is the client's.`;
  }
  return null;
}

/* ==================================================================== *
 * THE MODULE
 * ==================================================================== */

export default function Proposals({ route }) {
  const { t } = useTheme();

  const proposals = useStore(s => s.proposals || []);
  const orgs = useStore(s => s.organizations || []);
  const selfId = useStore(s => s.settings?.selfOrgId || null);
  const items = useStore(s => s.serviceItems || []);
  const shelf = useStore(s => (s.childNodes || []).filter(n => n.kind === 'service'));
  const tickets = useStore(s => s.tickets || []);
  const contacts = useStore(s => s.contacts || []);
  const directory = useStore(s => s.directory || []);

  /* The shelf rows are written once, on first mount, and are ordinary store
   * records from that moment on. */
  useEffect(() => { ensureShelf(); }, []);

  const clients = useMemo(
    () => orgs.filter(o => o.parentId != null).sort((a, b) => a.name.localeCompare(b.name)),
    [orgs],
  );
  const orgOf = useMemo(() => new Map(orgs.map(o => [o.id, o])), [orgs]);
  const itemOf = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);

  /* `#/proposals` · `#/proposals/<proposalId>` · `#/proposals/sellable/<orgId>`.
   * `navigate(section, null, id)` renders as `#/section/<id>`, which the router
   * reads back into `sub` — never into `id`. Read the segment, not the name. */
  const seg1 = route?.sub || null;
  const seg2 = route?.id || null;
  const tab = seg1 === 'sellable' ? 'sellable' : 'proposals';

  const [fallbackOrg, setFallbackOrg] = useState(null);
  const shelfOrgId = (tab === 'sellable' && seg2) || fallbackOrg || clients[0]?.id || null;
  const shelfOrg = orgOf.get(shelfOrgId) || null;

  const openProposal = tab === 'proposals' && seg1
    ? proposals.find(p => p.id === seg1 || p.key === seg1) || null
    : null;

  const filters = useHeaderFilters();
  const [strip, setStrip] = useState(null);      // which readiness tile is switched on
  const [composing, setComposing] = useState(false);
  const [shelfPick, setShelfPick] = useState(null);   // shelf row open as a card

  /* ---------------- the readiness strip, five derived counts ---------------- */

  const live = useMemo(() => proposals.filter(p => p.status === 'draft' || p.status === 'sent'), [proposals]);

  const disputeOrgIds = useMemo(() => new Set(
    tickets
      .filter(k => k.catalogItemId === CAT.I_BILLING && !['resolved', 'closed'].includes(k.status))
      .map(k => k.orgId),
  ), [tickets]);

  const gateOf = useMemo(() => {
    const map = new Map();
    for (const p of proposals) {
      const org = orgOf.get(p.orgId);
      const unpriced = (p.lines || []).filter(l => l.priceAtSend == null);
      const unpublished = (p.lines || []).filter(l => {
        const it = itemOf.get(l.serviceItemId);
        return it && it.status !== 'published';
      });
      map.set(p.id, {
        unpriced,
        unpublished,
        dispute: disputeOrgIds.has(p.orgId),
        noOwner: !!org && !org.csm,
        noSigner: !p.contactId,
      });
    }
    return map;
  }, [proposals, orgOf, itemOf, disputeOrgIds]);

  /* THE BASIS IS EVERY PROPOSAL AND EVERY CLIENT ONE NAMES, not just the open
   * ones. Fernbrook has no owner and an open billing dispute today, and the
   * proposal that names them is already signed — which is exactly the state a
   * strip that only counted open documents would hide. */
  const tiles = useMemo(() => {
    const over = (pick) => proposals.filter(p => pick(gateOf.get(p.id) || {}));
    const unpricedLines = proposals.reduce((n, p) => n + (gateOf.get(p.id)?.unpriced.length || 0), 0);
    const unpublishedLines = proposals.reduce((n, p) => n + (gateOf.get(p.id)?.unpublished.length || 0), 0);
    const disputes = new Set(over(g => g.dispute).map(p => p.orgId));
    const ownerless = new Set(over(g => g.noOwner).map(p => p.orgId));
    const signerless = over(g => g.noSigner);
    return [
      { id: 'unpriced', label: `${unpricedLines === 1 ? 'Line' : 'Lines'} with no price`,
        value: unpricedLines, tone: 'amber', match: (p) => (gateOf.get(p.id)?.unpriced.length || 0) > 0 },
      { id: 'unpublished', label: `${unpublishedLines === 1 ? 'Line' : 'Lines'} on an item that is not live`,
        value: unpublishedLines, tone: 'amber', match: (p) => (gateOf.get(p.id)?.unpublished.length || 0) > 0 },
      { id: 'disputes', label: `${disputes.size === 1 ? 'Client' : 'Clients'} with an open billing dispute`,
        value: disputes.size, tone: 'amber', match: (p) => !!gateOf.get(p.id)?.dispute },
      { id: 'ownerless', label: `${ownerless.size === 1 ? 'Client' : 'Clients'} with no owner`,
        value: ownerless.size, tone: 'red', match: (p) => !!gateOf.get(p.id)?.noOwner },
      { id: 'signerless', label: `Unnamed ${signerless.length === 1 ? 'signer' : 'signers'}`,
        value: signerless.length, tone: 'amber', match: (p) => !!gateOf.get(p.id)?.noSigner },
    ];
  }, [proposals, gateOf]);

  /* ---------------- band 2 ---------------- */

  const FILTER_DEFS = useMemo(() => {
    const byOrg = optionCounts(proposals, p => p.orgId);
    const byStatus = optionCounts(proposals, p => p.status);
    const byOwner = optionCounts(proposals, p => p.ownerId);
    return [
      {
        id: 'org', label: 'Company', icon: Building2,
        options: clients.map(o => ({ value: o.id, label: o.name, count: byOrg.get(o.id) || 0 })),
      },
      {
        id: 'status', label: 'Status', icon: Tag,
        options: Object.entries(STATES).map(([k, v]) => ({ value: k, label: v.label, count: byStatus.get(k) || 0 })),
      },
      {
        id: 'owner', label: 'Owner', icon: PenLine,
        options: [...byOwner.keys()].map(id => ({
          value: id, label: directory.find(d => d.id === id)?.name || 'Unassigned', count: byOwner.get(id) || 0,
        })),
      },
    ];
  }, [proposals, clients, directory]);

  const rows = useMemo(() => {
    const needle = filters.query.trim().toLowerCase();
    const tile = strip ? tiles.find(x => x.id === strip) : null;
    return proposals
      .filter(p => passes(filters.values.org, p.orgId))
      .filter(p => passes(filters.values.status, p.status))
      .filter(p => passes(filters.values.owner, p.ownerId))
      .filter(p => !tile || tile.match(p))
      .filter(p => !needle
        || `${p.key} ${p.title} ${orgOf.get(p.orgId)?.name || ''}`.toLowerCase().includes(needle))
      .sort((a, b) => (b.sentAt || b.decidedAt || '').localeCompare(a.sentAt || a.decidedAt || ''));
  }, [proposals, filters.values, filters.query, strip, tiles, orgOf]);

  /* ---------------- the shelf ---------------- */

  const shelfRows = useMemo(
    () => shelf.filter(n => n.orgId === shelfOrgId),
    [shelf, shelfOrgId],
  );
  const offeredIds = useMemo(() => new Set(shelfRows.map(n => n.serviceItemId).filter(Boolean)), [shelfRows]);
  const notOffered = useMemo(
    () => items.filter(i => !offeredIds.has(i.id)).sort((a, b) => a.name.localeCompare(b.name)),
    [items, offeredIds],
  );
  const everything = items.length + shelfRows.filter(n => n.local).length;

  const shelfNeedle = filters.query.trim().toLowerCase();
  const shelfShown = useMemo(() => {
    if (!shelfNeedle) return shelfRows;
    return shelfRows.filter(n => {
      const r = resolveOffer(n, itemOf.get(n.serviceItemId));
      return `${r.name} ${r.shortDescription}`.toLowerCase().includes(shelfNeedle);
    });
  }, [shelfRows, shelfNeedle, itemOf]);

  /* ---------------- header ---------------- */

  const title = tab === 'sellable' && shelfOrg ? `What ${shelfOrg.name} can be sold` : 'Proposals';
  const subtitle = tab === 'sellable'
    ? [shelfOrg?.plan, shelfOrg?.seats ? `${shelfOrg.seats.toLocaleString('en-US')} seats` : null,
      `${shelfRows.length} of ${everything} offered`].filter(Boolean).join(' · ')
    : subsetLabel(rows.length, proposals.length,
      `${proposals.length} ${proposals.length === 1 ? 'proposal' : 'proposals'} · ${live.length} still open`);

  const scope = tab === 'sellable'
    ? `${shelfRows.length} offered`
    : `${proposals.length} ${proposals.length === 1 ? 'proposal' : 'proposals'}`;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={tab === 'sellable' ? Store : Receipt}
        accent={tab === 'sellable' ? SELL_HUE : HUE}
        title={title}
        subtitle={subtitle}
        nav={
          <SubTabs
            inline
            items={TABS.map(x => ({
              ...x,
              count: x.value === 'proposals' ? proposals.length : shelfRows.length,
            }))}
            value={tab}
            onChange={(v) => {
              filters.clearAll();
              setStrip(null);
              if (v === 'sellable') navigate('proposals', 'sellable', shelfOrgId);
              else navigate('proposals');
            }}
          />
        }
        primary={
          tab === 'proposals'
            ? (
              <Button variant="grad" module="workspace" size="sm" icon={Plus}
                onClick={() => setComposing(true)}>
                New proposal
              </Button>
            )
            : (
              <Button variant="grad" module="workspace" size="sm" icon={Plus}
                onClick={() => setShelfPick({ mode: 'offer' })}>
                Offer another item
              </Button>
            )
        }
        filterBar={
          <FilterBar
            accent={tab === 'sellable' ? SELL_HUE : HUE}
            filters={tab === 'proposals' ? FILTER_DEFS : []}
            value={filters.values}
            onChange={filters.setValues}
            onClearAll={() => { filters.clearAll(); setStrip(null); }}
            search={
              <ScopedSearch
                value={filters.query}
                onChange={filters.setQuery}
                scope={scope}
                accent={tab === 'sellable' ? SELL_HUE : HUE}
              />
            }
          >
            {tab === 'sellable' && (
              <SubTabs
                inline
                items={clients.map(o => ({ value: o.id, label: o.name, accent: o.hue || 'slate' }))}
                value={shelfOrgId}
                onChange={(id) => { setFallbackOrg(id); navigate('proposals', 'sellable', id); }}
              />
            )}
          </FilterBar>
        }
      />

      {tab === 'proposals' ? (
        <PageBody className="@container">
          <ReadinessStrip
            tiles={tiles}
            active={strip}
            onToggle={(id) => setStrip(s => (s === id ? null : id))}
            basis={`Across all ${proposals.length} proposals and the companies they name · ${live.length} still open.`}
          />

          {rows.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Nothing here yet"
              hint="Clear the search, the filters or the switched-on count to see every proposal."
            />
          ) : (
            <div className="space-y-2 mt-4">
              <GroupLabel>
                {strip ? tiles.find(x => x.id === strip)?.label : 'Offers to client companies'}
              </GroupLabel>
              {rows.map(p => (
                <ProposalRow
                  key={p.id}
                  proposal={p}
                  org={orgOf.get(p.orgId)}
                  gate={gateOf.get(p.id)}
                  onOpen={() => navigate('proposals', p.id)}
                />
              ))}
            </div>
          )}
        </PageBody>
      ) : (
        <PageBody className="@container">
          <Shelf
            org={shelfOrg}
            rows={shelfShown}
            stored={shelfRows}
            notOffered={notOffered}
            everything={everything}
            itemOf={itemOf}
            onPick={(row) => setShelfPick({ mode: 'price', rowId: row.id })}
          />
        </PageBody>
      )}

      {openProposal && (
        <ProposalCard
          proposal={openProposal}
          org={orgOf.get(openProposal.orgId)}
          gate={gateOf.get(openProposal.id)}
          shelfRows={shelf.filter(n => n.orgId === openProposal.orgId)}
          itemOf={itemOf}
          contacts={contacts}
          directory={directory}
          onClose={() => navigate('proposals')}
        />
      )}

      {composing && !openProposal && (
        <ComposeCard
          clients={clients}
          contacts={contacts}
          onClose={() => setComposing(false)}
        />
      )}

      {tab === 'sellable' && shelfPick?.mode === 'price' && (
        <PriceCard
          row={shelf.find(n => n.id === shelfPick.rowId) || null}
          org={shelfOrg}
          itemOf={itemOf}
          onClose={() => setShelfPick(null)}
        />
      )}

      {tab === 'sellable' && shelfPick?.mode === 'offer' && (
        <OfferCard
          org={shelfOrg}
          candidates={notOffered}
          onClose={() => setShelfPick(null)}
        />
      )}
    </div>
  );
}

/* ==================================================================== *
 * THE READINESS STRIP — five derived completeness counts, one basis, each a
 * switch. Magnitudes and ratios live in the footer, never in a tile.
 * ==================================================================== */

function ReadinessStrip({ tiles, active, onToggle, basis }) {
  const { t } = useTheme();
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {tiles.map(x => (
          <Stat
            key={x.id}
            label={x.label}
            value={x.value}
            accent={x.value === 0 ? 'emerald' : x.tone}
            icon={x.value === 0 ? Check : TriangleAlert}
            active={active === x.id}
            onClick={x.value === 0 ? undefined : () => onToggle(x.id)}
          />
        ))}
      </div>
      <p className={cx('mt-2 text-[11px]', t.textMuted)}>{basis}</p>
    </div>
  );
}

/* ==================================================================== *
 * THE LIST
 * ==================================================================== */

function ProposalRow({ proposal, org, gate, onOpen }) {
  const st = STATES[proposal.status] || STATES.draft;
  const totals = totalsOf(proposal.lines);
  const blockers = gate
    ? [gate.unpriced.length, gate.unpublished.length, gate.dispute ? 1 : 0,
      gate.noOwner ? 1 : 0, gate.noSigner ? 1 : 0].filter(Boolean).length
    : 0;
  const open = proposal.status === 'draft' || proposal.status === 'sent';

  return (
    <ListRow
      accent={st.accent}
      icon={st.icon}
      title={`${proposal.key} · ${proposal.title}`}
      subtitle={[
        org?.name,
        `${proposal.lines.length} ${proposal.lines.length === 1 ? 'line' : 'lines'}`,
        proposal.decidedAt ? `decided ${day(proposal.decidedAt)}`
          : proposal.sentAt ? `sent ${day(proposal.sentAt)}` : 'not sent',
      ].filter(Boolean).join(' · ')}
      onClick={onOpen}
      meta={
        <>
          {open && blockers > 0 && (
            <Chip accent="amber" icon={TriangleAlert}>
              {blockers} {blockers === 1 ? 'blocker' : 'blockers'}
            </Chip>
          )}
          <Chip accent="green">{money(totals.year)} over 12 months</Chip>
          <Chip accent={st.accent}>{st.label}</Chip>
        </>
      }
    />
  );
}

/* ==================================================================== *
 * THE PROPOSAL, AS A POP-UP CARD.
 *
 * Boiled down, not a three-pane page stacked vertically. What it IS, then what
 * was said, then the one decision in the footer. Facts that merely describe
 * compress into one block and never get a column.
 * ==================================================================== */

function ProposalCard({ proposal, org, gate, shelfRows, itemOf, contacts, directory, onClose }) {
  const { t } = useTheme();
  const [decision, setDecision] = useState(null);   // 'accepted' | 'declined'
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingFacts, setEditingFacts] = useState(false);

  const st = STATES[proposal.status] || STATES.draft;
  const contact = contacts.find(c => c.id === proposal.contactId) || null;
  const owner = directory.find(d => d.id === proposal.ownerId) || null;
  const totals = totalsOf(proposal.lines);
  const editable = proposal.status === 'draft';
  const contract = proposal.contractId ? findIn('contracts', proposal.contractId) : null;

  const unpriced = gate?.unpriced.length || 0;
  const blockers = gate
    ? [gate.unpublished.length, gate.dispute ? 1 : 0, gate.noOwner ? 1 : 0, gate.noSigner ? 1 : 0]
      .filter(Boolean).length
    : 0;

  const candidates = shelfRows.filter(n => !proposal.lines.some(l => l.serviceItemId && l.serviceItemId === n.serviceItemId));

  const commit = () => {
    if (decision === 'declined' && !note.trim()) return;
    recordDecision(proposal, decision, note.trim());
    setDecision(null);
    setNote('');
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent={st.accent}
      size="modalLg"
      icon={Receipt}
      title={`${proposal.key} · ${proposal.title}`}
      subtitle={[
        org?.name, org?.plan, st.label,
        proposal.sentAt ? `sent ${day(proposal.sentAt)}` : 'not sent yet',
        owner ? owner.name : null,
      ].filter(Boolean).join(' · ')}
      footer={editable ? (
        /* W17.10.12.3: a draft deletes with the typed confirmation; Send stays the one decision. */
        <RecordFooter
          kind="proposal"
          name={proposal.key}
          cascadeNote={() => usedInLine(deleteImpact('proposal', proposal.id))}
          onDelete={() => { deleteRecord('proposal', proposal.id); onClose(); }}
          note={[
            `${money(totals.once)} today`,
            totals.monthly > 0 ? `${money(totals.monthly)} a month` : null,
            `${money(totals.year)} over 12 months`,
            blockers > 0 ? `${blockers} ${blockers === 1 ? 'blocker' : 'blockers'}` : null,
          ].filter(Boolean).join(' · ')}
          primary={
            <Button
              variant="grad" module="workspace" icon={Send}
              disabled={unpriced > 0 || proposal.lines.length === 0}
              onClick={() => sendProposal(proposal)}
            >
              {unpriced > 0
                ? `${unpriced} ${unpriced === 1 ? 'line has' : 'lines have'} no price`
                : proposal.lines.length === 0
                  ? 'Add a line first'
                  : `Send to ${contact ? contact.name : 'the client'} · ${money(totals.year)}`}
            </Button>
          }
        />
      ) : (
        <>
          <div className="min-w-0">
            <p className={cx('text-sm font-medium tabular-nums', t.text)}>
              {money(totals.once)} today
              {totals.monthly > 0 ? ` · ${money(totals.monthly)} a month` : ''}
            </p>
            <p className={cx('text-[11px]', t.textMuted)}>
              {money(totals.year)} over 12 months
              {blockers > 0 && (proposal.status === 'draft' || proposal.status === 'sent')
                ? ` · ${blockers} ${blockers === 1 ? 'blocker' : 'blockers'}`
                : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {proposal.status === 'sent' && !decision && (
              <>
                <Button variant="outline" icon={CircleSlash} onClick={() => setDecision('declined')}>
                  They declined
                </Button>
                <Button variant="grad" module="workspace" icon={Handshake} onClick={() => setDecision('accepted')}>
                  They accepted
                </Button>
              </>
            )}
            {proposal.status === 'sent' && decision && (
              <>
                <Button variant="outline" onClick={() => { setDecision(null); setNote(''); }}>Cancel</Button>
                <Button
                  variant="grad" module="workspace" icon={Check}
                  disabled={decision === 'declined' && !note.trim()}
                  onClick={commit}
                >
                  {decision === 'accepted' ? 'Record the acceptance' : 'Record the decline'}
                </Button>
              </>
            )}
            {proposal.status === 'accepted' && contract && (
              <Button variant="outline" icon={FileSignature} onClick={() => navigate('assets', 'contracts', contract.id)}>
                Open the contract
              </Button>
            )}
            {proposal.status === 'declined' && (
              <span className={cx('text-xs', t.textMuted)}>
                A declined proposal is superseded by a new one, never edited.
              </span>
            )}
          </div>
        </>
      )}
    >
      <div className="space-y-4">
        {/* WHAT WAS SAID — the decision, verbatim, attributed and timed. */}
        {proposal.decidedAt && (
          <Banner
            accent={st.accent}
            icon={st.icon}
            title={`${st.label} by ${contact ? `${contact.name} · ${contact.title}` : 'the client'} · ${stamp(proposal.decidedAt)}`}
          >
            {proposal.decisionNote
              ? <span className="italic">“{proposal.decisionNote}”</span>
              : 'Recorded with a name and a time. RelayHQ does not collect a signature.'}
          </Banner>
        )}

        {decision && (
          <Panel
            icon={decision === 'accepted' ? Handshake : CircleSlash}
            accent={decision === 'accepted' ? 'emerald' : 'rose'}
            title={decision === 'accepted' ? 'Record what they accepted' : 'Record why they declined'}
          >
            <Field
              label={decision === 'accepted' ? 'What they said' : 'Why — required'}
              hint={decision === 'accepted'
                ? 'Accepting writes a contract for the twelve-month term. It does not write an invoice.'
                : 'A decline with no reason cannot be answered with a better offer.'}
              required={decision === 'declined'}
            >
              <Textarea
                accent={decision === 'accepted' ? 'emerald' : 'rose'}
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={decision === 'accepted'
                  ? 'Happy to go ahead. Please sort the seat charge on the August invoice first.'
                  : 'Not this budget year. Ask us again after the peak season review.'}
              />
            </Field>
          </Panel>
        )}

        {/* WHAT THE RECORD IS. */}
        <Panel icon={Package} accent={st.accent} title="What was offered"
          subtitle={`${proposal.lines.length} ${proposal.lines.length === 1 ? 'line' : 'lines'}, each naming a service in the catalog`}>
          {proposal.lines.length === 0 ? (
            <p className={cx('text-sm', t.textMuted)}>
              Nothing on this document yet. Add a line from what {org?.name || 'this client'} can be sold.
            </p>
          ) : (
            <div className={cx('divide-y', t.divide)}>
              {proposal.lines.map((line, i) => (
                <LineRow
                  key={`${line.serviceItemId || 'line'}-${i}`}
                  line={line}
                  item={itemOf.get(line.serviceItemId)}
                  editable={editable}
                  onQty={(q) => setQty(proposal, i, q)}
                  onRemove={() => removeLine(proposal, i)}
                />
              ))}
            </div>
          )}

          {editable && (
            <div className="mt-3">
              {!adding ? (
                <Button variant="soft" accent="green" size="sm" icon={Plus} onClick={() => setAdding(true)}>
                  Add a line — {candidates.length} {candidates.length === 1 ? 'item' : 'items'} {org?.name || 'this client'} can be sold
                </Button>
              ) : (
                <div className={cx('rounded-xl border p-2 space-y-1', t.borderLight)}>
                  <div className="flex items-center justify-between px-1 pb-1">
                    <GroupLabel>From what {org?.name} can be sold</GroupLabel>
                    <Button variant="ghost" size="xs" onClick={() => setAdding(false)}>Close</Button>
                  </div>
                  {candidates.length === 0 && (
                    <p className={cx('text-xs px-1 py-2', t.textMuted)}>
                      Every item on this client's shelf is already on the document.
                    </p>
                  )}
                  {candidates.map(row => {
                    const r = resolveOffer(row, itemOf.get(row.serviceItemId));
                    return (
                      <button
                        key={row.id}
                        onClick={() => { addLine(proposal, row, itemOf.get(row.serviceItemId)); setAdding(false); }}
                        className={cx('w-full flex items-center gap-3 px-2 py-1.5 rounded-lg text-left', t.bgHover)}
                      >
                        <Plus size={ICON.base} className={t.textMuted} />
                        <span className={cx('text-sm flex-1 truncate', t.text)}>{r.name}</span>
                        <span className={cx('text-xs tabular-nums', t.textSecondary)}>
                          {r.includedIn ? 'Included' : priceOf(r)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <p className={cx('mt-3 text-[11px]', t.textMuted)}>
            Every line names a service in the catalog and holds the price it was offered at. Nothing about
            the service itself is copied here, so a price rise cannot rewrite what a client already accepted.
          </p>
        </Panel>

        {/* THE THREE TOTALS, and never one. */}
        <Panel icon={CircleDollarSign} accent="green" title="Totals">
          <div className={cx('divide-y', t.divide)}>
            <TotalLine label="Today" value={money(totals.once)} />
            <TotalLine label="Every month" value={money(totals.monthly)} />
            {totals.quarterly > 0 && <TotalLine label="Every quarter" value={money(totals.quarterly)} />}
            <TotalLine label="Over 12 months" value={money(totals.year)} strong />
          </div>
          <p className={cx('mt-3 text-[11px]', t.textMuted)}>
            12-month term · USD · every price is stamped the moment this is sent, and held for the term.
          </p>
        </Panel>

        {/* THE GATE — the same five counts with a verb and an owner, because a
            count with no owner is a complaint. Only what is unmet is drawn. */}
        {(proposal.status === 'draft' || proposal.status === 'sent') && gate && (
          <GateList proposal={proposal} org={org} gate={gate} owner={owner} contact={contact} itemOf={itemOf} />
        )}

        {/* WHAT ACCEPTANCE WROTE, and what it deliberately did not. */}
        {proposal.status === 'accepted' && (
          <Panel icon={FileSignature} accent="emerald" title="What acceptance wrote">
            {contract ? (
              <ListRow
                accent="lime"
                icon={FileSignature}
                title={contract.name}
                subtitle={`${money(contract.value)} · ${contract.currency} · ${day(contract.startDate)} → ${day(contract.endDate)} · ${contract.autoRenew ? 'auto-renews' : 'does not renew'} · ${contract.noticeDays} days' notice`}
                meta={<Chip accent="lime">Contract</Chip>}
              />
            ) : (
              <p className={cx('text-sm', t.textMuted)}>No contract is attached to this acceptance.</p>
            )}
            <p className={cx('mt-3 text-[11px]', t.textMuted)}>
              No invoice exists. RelayHQ does not bill — the contract is what a logged hour charges
              against and what a finance system reads. The client's plan did not change either: the
              service target on a ticket is the one stamped when it was raised.
            </p>
          </Panel>
        )}

        {/* FACTS. One block, never a column. */}
        {/* W17.10.12.3: while a draft, company, who it is sent to and owner edit here.
            A sent, accepted or declined proposal shows the facts and no control. */}
        <Panel icon={Building2} accent="slate" title="Facts"
          action={editable && <EditToggle editing={editingFacts} onToggle={() => setEditingFacts(v => !v)} />}>
          {editable && editingFacts ? (
            <DraftFacts proposal={proposal} contacts={contacts} directory={directory} />
          ) : (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
              <Fact label="Company">{org?.name || '—'}</Fact>
              <Fact label="Plan">{org?.plan || '—'}</Fact>
              <Fact label="Sent to">{contact ? <>{contact.name} · {contact.title}{' '}<PersonStatusMark person={contact} /></> : 'Nobody named'}</Fact>
              <Fact label="Owner">{owner ? <>{owner.name}{' '}<PersonStatusMark person={owner} /></> : 'Nobody named'}</Fact>
              <Fact label="Sent">{stamp(proposal.sentAt) || 'Not yet'}</Fact>
              <Fact label="Decided">{stamp(proposal.decidedAt) || 'Not yet'}</Fact>
            </dl>
          )}
        </Panel>

        {/* COMMENTS — what people said about this proposal, last in the scroll (W17.9). */}
        <Panel icon={MessageSquare} accent="slate" title="Comments" subtitle="Signed and dated; never edited">
          <div className="p-4">
            <CommentThread kind="proposal" id={proposal.id} accent={HUE} />
          </div>
        </Panel>
      </div>
    </Modal>
  );
}

function TotalLine({ label, value, strong }) {
  const { t } = useTheme();
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={cx('text-sm', strong ? t.text : t.textSecondary)}>{label}</span>
      <span className={cx('text-sm tabular-nums', strong ? cx(t.text, 'font-semibold') : t.text)}>{value}</span>
    </div>
  );
}

function LineRow({ line, item, editable, onQty, onRemove }) {
  const { t } = useTheme();
  const amount = (Number(line.priceAtSend) || 0) * (Number(line.qty) || 1);
  const draftItem = item && item.status !== 'published';
  const free = line.priceAtSend === 0;

  return (
    <div className="py-2">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className={cx('text-sm font-medium truncate', t.text)}>
            {item?.name || line.stampedName || 'Item no longer in the catalog'}
          </p>
          {item?.shortDescription && (
            <p className={cx('text-xs truncate', t.textMuted)}>{item.shortDescription}</p>
          )}
        </div>

        {editable ? (
          <div className="flex items-center gap-1 flex-shrink-0">
            <Button variant="ghost" size="xs" icon={Minus} onClick={() => onQty(Math.max(1, (line.qty || 1) - 1))}
              aria-label="One fewer" />
            <span className={cx('text-xs tabular-nums w-6 text-center', t.text)}>{line.qty}</span>
            <Button variant="ghost" size="xs" icon={Plus} onClick={() => onQty((line.qty || 1) + 1)}
              aria-label="One more" />
          </div>
        ) : (
          <span className={cx('text-xs tabular-nums flex-shrink-0', t.textMuted)}>×{line.qty}</span>
        )}

        <Chip accent={line.recurrence ? 'teal' : 'slate'}>
          {line.recurrence === 'monthly' ? 'Monthly'
            : line.recurrence === 'quarterly' ? 'Quarterly'
              : line.recurrence === 'annual' ? 'Yearly' : 'One-off'}
        </Chip>

        <span className={cx('text-sm tabular-nums w-28 text-right flex-shrink-0', t.text)}>
          {line.includedIn ? 'Included' : free ? 'Free' : `${money(amount)}${per(line.recurrence)}`}
        </span>

        {editable && (
          <Button variant="ghost" size="xs" icon={Trash2} onClick={onRemove} aria-label="Remove this line" />
        )}
      </div>

      {draftItem && (
        <p className="mt-1 text-[11px] text-red-500">
          {item.name} is a draft in Northwind's catalog. A client cannot be sold something that is not
          live yet — publish it, or drop this line.
        </p>
      )}
      {line.priceAtSend != null && line.qty > 1 && !line.includedIn && !free && (
        <p className={cx('mt-1 text-[11px]', t.textMuted)}>
          {money(line.priceAtSend)}{per(line.recurrence)} each, offered {day(line.stampedAt) ? `on ${day(line.stampedAt)}` : 'at the price on the day it was sent'}.
        </p>
      )}
    </div>
  );
}

function GateList({ proposal, org, gate, owner, contact, itemOf }) {
  const { t } = useTheme();
  const ownerName = owner?.name || 'Nobody';

  const rows = [
    {
      id: 'priced',
      ok: gate.unpriced.length === 0,
      done: `Every line is priced — ${proposal.lines.length} of ${proposal.lines.length}.`,
      todo: `Price ${gate.unpriced.length} ${gate.unpriced.length === 1 ? 'line' : 'lines'}.`,
      who: ownerName,
    },
    {
      id: 'published',
      ok: gate.unpublished.length === 0,
      done: 'Every line is on an item that is live in the catalog.',
      todo: gate.unpublished.length
        ? `Publish ${itemOf.get(gate.unpublished[0].serviceItemId)?.name || 'the item'}, or drop that line.`
        : '',
      who: ownerName,
    },
    {
      id: 'dispute',
      ok: !gate.dispute,
      done: `No open billing dispute on ${org?.name || 'this client'}.`,
      todo: `${org?.name} has an open billing dispute. Settle it before quoting them again.`,
      who: ownerName,
    },
    {
      id: 'owner',
      ok: !gate.noOwner,
      done: `${org?.name || 'This client'} has an owner.`,
      todo: `Name an owner for ${org?.name}. A firm that can quote a client it has assigned nobody to is a firm the product failed to warn.`,
      who: ownerName,
    },
    {
      id: 'signer',
      ok: !gate.noSigner,
      done: `The signer is named — ${contact ? `${contact.name}, ${contact.title}` : ''}.`,
      todo: 'Name the person who decides.',
      who: ownerName,
    },
  ];

  const openRows = rows.filter(r => !r.ok);

  return (
    <Panel
      icon={openRows.length ? TriangleAlert : Check}
      accent={openRows.length ? 'amber' : 'emerald'}
      title={openRows.length ? 'Before this is sent' : 'Nothing is blocking this'}
      subtitle={openRows.length
        ? `${openRows.length} of 5 checks want an answer`
        : 'All five checks are clear'}
    >
      <div className={cx('divide-y', t.divide)}>
        {(openRows.length ? openRows : rows).map(r => (
          <div key={r.id} className="flex items-start gap-2.5 py-2">
            {r.ok
              ? <Check size={ICON.base} className="text-emerald-500 flex-shrink-0 mt-0.5" />
              : <TriangleAlert size={ICON.base} className="text-amber-500 flex-shrink-0 mt-0.5" />}
            <p className={cx('text-sm flex-1 min-w-0', t.textSecondary)}>{r.ok ? r.done : r.todo}</p>
            {!r.ok && (
              <span className={cx('text-[11px] flex-shrink-0', t.textMuted)}>
                {r.who}{owner && <>{' '}<PersonStatusMark person={owner} /></>}
              </span>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}

/**
 * A draft's company, who it is sent to and its owner (W17.10.12.3). A pick is
 * the save. A new company takes the draft's lines with it — the gate reads them
 * against that company's shelf — and a contact who is not at the new company is
 * cleared, so the draft never names someone it cannot be sent to.
 */
function DraftFacts({ proposal, contacts, directory }) {
  const organizations = useStore(s => s.organizations) || [];
  const selfId = useStore(s => s.settings?.selfOrgId) || null;
  const clients = organizations.filter(o => o.id !== selfId).sort((a, b) => a.name.localeCompare(b.name));
  const people = offerable(contacts.filter(c => c.orgId === proposal.orgId), [proposal.contactId]);
  const staff = offerable(directory, [proposal.ownerId]).sort((a, b) => a.name.localeCompare(b.name));
  const patch = (fields) => patchIn('proposals', proposal.id, fields);
  const setCompany = (orgId) => {
    if (!orgId || orgId === proposal.orgId) return;
    const keeps = contacts.some(c => c.id === proposal.contactId && c.orgId === orgId);
    patch({ orgId, contactId: keeps ? proposal.contactId : null });
  };
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">
      <Field label="Company">
        <Select accent={HUE} aria-label="Company" value={proposal.orgId || ''}
          options={clients.map(o => ({ value: o.id, label: o.name }))}
          onChange={(e) => setCompany(e.target.value)} />
      </Field>
      <Field label="Sent to">
        <Select accent={HUE} aria-label="Sent to" value={proposal.contactId || ''} placeholder="Nobody named"
          options={people.map(c => ({ value: c.id, label: `${c.name} · ${c.title}` }))}
          onChange={(e) => patch({ contactId: e.target.value || null })} />
      </Field>
      <Field label="Owner">
        <Select accent={HUE} aria-label="Owner" value={proposal.ownerId || ''} placeholder="Nobody named"
          options={staff.map(p => ({ value: p.id, label: p.name }))}
          onChange={(e) => patch({ ownerId: e.target.value || null })} />
      </Field>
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
 * THE SHELF — what one company can be sold, and at what price.
 * ==================================================================== */

function Shelf({ org, rows, stored, notOffered, everything, itemOf, onPick }) {
  const { t } = useTheme();
  const policies = useStore(s => s.approvalPolicies || []);
  const [showRest, setShowRest] = useState(false);

  const priced = stored.filter(n => overriddenKeys(n).length > 0).length;

  if (!org) {
    return <EmptyState icon={Store} title="No client selected" hint="Pick a company in the bar above." />;
  }

  return (
    <div className="space-y-4">
      <Banner accent={SELL_HUE} icon={Store} title={`${stored.length} of ${everything} items are offered to ${org.name}`}>
        One row is stored for every item offered, and {stored.length - priced} of them store nothing but the
        offer itself — those read Northwind's price live. Nothing here is hidden from {org.name}: an item
        that is not offered was never pushed to them.
      </Banner>

      <div className="space-y-2">
        <GroupLabel>Offered · {rows.length}</GroupLabel>
        {rows.length === 0 && (
          <EmptyState icon={Search} title="Nothing matches that" hint="Clear the search to see the whole shelf." />
        )}
        {rows.map(row => (
          <ShelfRow
            key={row.id}
            row={row}
            item={itemOf.get(row.serviceItemId)}
            policies={policies}
            onPick={() => onPick(row)}
          />
        ))}
      </div>

      <div className="space-y-2">
        <button
          onClick={() => setShowRest(v => !v)}
          className={cx('text-xs font-medium', t.textMuted)}
        >
          Not offered · {notOffered.length} {showRest ? '▾' : '▸'}
        </button>
        {showRest && (
          <>
            <p className={cx('text-xs', t.textMuted)}>
              {notOffered.length} of Northwind's {itemOf.size} items are not offered to {org.name}.
            </p>
            {notOffered.map(item => (
              <ListRow
                key={item.id}
                accent="gray"
                icon={Package}
                title={item.name}
                subtitle={item.shortDescription}
                meta={
                  <Button variant="soft" accent={SELL_HUE} size="xs" icon={Plus}
                    onClick={() => offerItem(org.id, item)}>
                    Offer it
                  </Button>
                }
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function priceOf(r) {
  const bits = [];
  if (r.price != null && r.price !== 0) bits.push(money(r.price));
  if (r.recurringPrice != null && r.recurringPrice !== 0) bits.push(`${money(r.recurringPrice)}${per(r.recurrence)}`);
  if (!bits.length) return 'Free';
  return bits.join(' + ');
}

function ShelfRow({ row, item, policies, onPick }) {
  const { t } = useTheme();
  const resolved = resolveOffer(row, item);
  const prov = provenanceOf(row);
  const policy = resolved.approvalPolicyId
    ? policies.find(p => p.id === resolved.approvalPolicyId) : null;
  const spendPolicy = policy && /spend/i.test(policy.name) ? policy.name : null;
  const blocked = blockedReason(row, item, spendPolicy);
  const set = lastSet(row);
  const setter = set?.byId ? findIn('directory', set.byId) : null;

  const listPrice = row.local ? null : priceOf({
    price: item?.price, recurringPrice: item?.recurringPrice, recurrence: item?.recurrence,
  });
  const clientPrice = resolved.includedIn
    ? `Included in ${findIn('contracts', resolved.includedIn)?.name || 'an agreement'}`
    : priceOf(resolved);
  const changed = overriddenKeys(row).some(k => k === 'price' || k === 'recurringPrice' || k === 'includedIn');

  return (
    <ListRow
      accent={blocked ? 'red' : prov.accent === 'gray' ? 'slate' : prov.accent}
      icon={row.local ? Store : Package}
      title={resolved.name}
      subtitle={resolved.shortDescription}
      onClick={onPick}
      meta={
        <>
          {listPrice && (
            <span className={cx('text-xs tabular-nums', changed ? cx(t.textMuted, 'line-through') : t.textMuted)}>
              {listPrice}
            </span>
          )}
          <span className={cx('text-sm tabular-nums font-medium', t.text)}>{clientPrice}</span>
          <Chip accent={prov.accent}>{prov.label}</Chip>
          {blocked && <Chip accent="red" icon={Ban}>Blocked</Chip>}
        </>
      }
    >
      {blocked && (
        <p className="mt-1 text-[11px] text-red-500">{blocked}</p>
      )}
      {setter && (
        <p className={cx('mt-1 text-[11px]', t.textMuted)}>
          {setter.name} set this on {day(set.at)}.
        </p>
      )}
      {!setter && !blocked && !row.local && (
        <p className={cx('mt-1 text-[11px]', t.textMuted)}>
          Nobody has set a price here. It reads Northwind's, live.
        </p>
      )}
    </ListRow>
  );
}

/* ==================================================================== *
 * THE PRICE EDITOR — a pop-up card over one shelf row. Three options and a
 * line that says what the save will record.
 * ==================================================================== */

function PriceCard({ row, org, itemOf, onClose }) {
  const { t } = useTheme();
  const contracts = useStore(s => s.contracts || []);
  const item = row ? itemOf.get(row.serviceItemId) : null;
  const resolved = row ? resolveOffer(row, item) : null;

  const initial = !row ? 'list'
    : hasOv(row, 'includedIn') ? 'included'
      : (hasOv(row, 'price') || hasOv(row, 'recurringPrice')) ? 'client' : 'list';

  const [mode, setMode] = useState(initial);
  const [amount, setAmount] = useState(() => {
    if (!row) return '';
    return String(ovValue(row, 'recurringPrice') ?? ovValue(row, 'price')
      ?? item?.recurringPrice ?? item?.price ?? '');
  });
  const [coveredBy, setCoveredBy] = useState(ovValue(row, 'includedIn') || '');

  useEffect(() => { setMode(initial); }, [initial]);

  if (!row) return null;

  const recurring = row.local ? ovValue(row, 'recurringPrice') != null : item?.recurringPrice != null;
  const listValue = recurring ? item?.recurringPrice : item?.price;
  const clientContracts = contracts.filter(c => c.orgId === org?.id);
  const n = Number(amount);
  const delta = listValue && n ? Math.round(((n - listValue) / listValue) * 100) : null;
  const nOver = overriddenKeys(row).length;

  const save = () => {
    setOfferPrice(row, mode, { amount: n, includedIn: coveredBy, recurring });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      accent={SELL_HUE}
      size="modalMd"
      icon={Tag}
      title={resolved.name}
      subtitle={`${org?.name} · ${provenanceOf(row).label}`}
      footer={
        <>
          <span className={cx('text-[11px]', t.textMuted)}>
            {nOver} of {OVERRIDABLE.length} fields overridden. The other {OVERRIDABLE.length - nOver} read
            through to Northwind, live.
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" icon={RotateCcw} onClick={() => { stopOffering(row); onClose(); }}>
              Stop offering it
            </Button>
            <Button variant="grad" module="workspace" icon={Check} onClick={save}>
              Save this price
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-3">
        <OptionRow
          selected={mode === 'list'}
          onSelect={() => setMode('list')}
          title="Northwind's price"
          hint={row.local
            ? 'This item is only sold to this company, so there is no Northwind price behind it.'
            : `${priceOf({ price: item?.price, recurringPrice: item?.recurringPrice, recurrence: item?.recurrence })} — reads through live, so a change in the catalog reaches this client the same day.`}
          disabled={!!row.local}
        />

        <OptionRow
          selected={mode === 'client'}
          onSelect={() => setMode('client')}
          title={`A price for ${org?.name || 'this company'}`}
          hint={mode === 'client' && n > 0 && delta != null
            ? `${money(n)}${recurring ? per(item?.recurrence || 'monthly') : ''} · ${delta > 0 ? '+' : ''}${delta}% against Northwind's ${money(listValue)}`
            : 'Stored on this company\'s own row. Every other field still reads through.'}
        >
          {mode === 'client' && (
            <div className="mt-2 flex items-center gap-2">
              <span className={cx('text-sm', t.textMuted)}>$</span>
              <Input
                accent={SELL_HUE}
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-40"
              />
              <span className={cx('text-xs', t.textMuted)}>{recurring ? 'per month' : 'one-off'}</span>
            </div>
          )}
        </OptionRow>

        <OptionRow
          selected={mode === 'included'}
          onSelect={() => setMode('included')}
          title="Covered by an agreement they already hold"
          hint="Renders on a proposal as the words, never as $0 — a thing worth nothing and a thing already paid for are different claims."
          disabled={clientContracts.length === 0}
        >
          {mode === 'included' && (
            <div className="mt-2">
              <Select
                accent={SELL_HUE}
                value={coveredBy}
                onChange={(e) => setCoveredBy(e.target.value)}
                placeholder="Which agreement?"
                options={clientContracts.map(c => ({ value: c.id, label: c.name }))}
              />
            </div>
          )}
        </OptionRow>

        <p className={cx('text-[11px]', t.textMuted)}>
          Saving records who set it and when, on {org?.name}'s own row. Northwind's catalog is untouched.
        </p>
      </div>
    </Modal>
  );
}

function OptionRow({ selected, onSelect, title, hint, disabled, children }) {
  const { t, a } = useTheme();
  const c = a(SELL_HUE);
  return (
    <div
      role="button"
      tabIndex={disabled ? undefined : 0}
      onClick={disabled ? undefined : onSelect}
      onKeyDown={disabled ? undefined : (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } }}
      className={cx('rounded-xl border-2 p-3 transition-colors',
        selected ? cx(c.borderStrong, c.soft) : cx(t.bgCard, t.borderLight, !disabled && t.bgHover),
        disabled ? 'opacity-50 pointer-events-none' : 'cursor-pointer')}
    >
      <div className="flex items-center gap-2.5">
        <span className={cx('w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0',
          selected ? cx(c.borderStrong) : t.borderLight)}>
          {selected && <span className={cx('w-2 h-2 rounded-full', c.solid)} />}
        </span>
        <span className={cx('text-sm font-medium', t.text)}>{title}</span>
      </div>
      {hint && <p className={cx('text-xs mt-1 ml-6', t.textMuted)}>{hint}</p>}
      {children}
    </div>
  );
}

/* ==================================================================== *
 * OFFER ANOTHER ITEM — a pop-up card over the shelf.
 * ==================================================================== */

function OfferCard({ org, candidates, onClose }) {
  const { t } = useTheme();
  const [q, setQ] = useState('');
  const shown = candidates.filter(i => !q.trim() || i.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Modal
      open
      onClose={onClose}
      accent={SELL_HUE}
      size="modalMd"
      icon={Plus}
      title={`Offer another item to ${org?.name || 'this company'}`}
      subtitle={`${candidates.length} of Northwind's items are not offered to them yet`}
      footer={<><span className={cx('text-[11px]', t.textMuted)}>
        Offering stores one row on {org?.name}'s side. It copies nothing.
      </span><Button variant="outline" onClick={onClose}>Done</Button></>}
    >
      <div className="space-y-2">
        <Input accent={SELL_HUE} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Northwind's catalog…" />
        <div className={cx('divide-y', t.divide)}>
          {shown.map(item => (
            <div key={item.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className={cx('text-sm truncate', t.text)}>{item.name}</p>
                <p className={cx('text-xs truncate', t.textMuted)}>
                  {priceOf({ price: item.price, recurringPrice: item.recurringPrice, recurrence: item.recurrence })}
                  {item.status !== 'published' ? ' · draft in Northwind\'s catalog' : ''}
                </p>
              </div>
              <Button variant="soft" accent={SELL_HUE} size="xs" icon={Plus}
                onClick={() => offerItem(org.id, item)}>
                Offer it
              </Button>
            </div>
          ))}
          {shown.length === 0 && (
            <p className={cx('text-xs py-4 text-center', t.textMuted)}>Nothing left to offer.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * NEW PROPOSAL — a company, a title, a signer. The lines come from the shelf.
 * ==================================================================== */

function ComposeCard({ clients, contacts, onClose }) {
  const { t } = useTheme();
  const [orgId, setOrgId] = useState(clients[0]?.id || '');
  const [title, setTitle] = useState('');
  const [contactId, setContactId] = useState('');

  /* W17.2: only active contacts are offered as the person who decides. */
  const people = offerable(contacts.filter(c => c.orgId === orgId));
  const org = clients.find(o => o.id === orgId) || null;
  const ready = orgId && title.trim();

  return (
    <Modal
      open
      onClose={onClose}
      accent={HUE}
      size="modalSm"
      icon={Receipt}
      title="New proposal"
      subtitle="A document with a price and a decision. It opens as a draft."
      footer={
        <>
          <span className={cx('text-[11px]', t.textMuted)}>Nothing is sent until you send it.</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button
              variant="grad" module="workspace" icon={Plus} disabled={!ready}
              onClick={() => { const id = createProposal(orgId, title.trim(), contactId || null); onClose(); navigate('proposals', id); }}
            >
              Create the draft
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Company" required>
          <Select
            accent={HUE}
            value={orgId}
            onChange={(e) => { setOrgId(e.target.value); setContactId(''); }}
            options={clients.map(o => ({ value: o.id, label: `${o.name} · ${o.plan}` }))}
          />
        </Field>
        <Field label="What this is for" required hint="What the client will read at the top of the document.">
          <Input
            accent={HUE}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={org ? `${org.name} — implementation and support` : 'Implementation and support'}
          />
        </Field>
        <Field label="Who decides" hint={people.length ? 'The person whose name the decision is recorded under.' : 'This company has no contacts on file yet.'}>
          <Select
            accent={HUE}
            aria-label="Who decides"
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
            placeholder="Name them later"
            options={people.map(c => ({ value: c.id, label: `${c.name} · ${c.title}` }))}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * WRITES
 *
 * Every one of these stamps the activity log as well as the record. A grant,
 * a price or a decision whose "who and when" is not written down is
 * decoration — ARTBOARDS §0.11, and this module is one of its six consumers.
 * ==================================================================== */

function logIt(verb, targetType, targetId, targetLabel, detail) {
  addTo('activity', {
    id: uid('act'),
    at: nowISO(),
    actorId: getState().currentUser?.id || USR.ADMIN,
    verb,
    targetType,
    targetId,
    targetLabel,
    detail,
  });
}

/** Re-derive the two stored totals so they can never drift from the lines. */
function withTotals(lines) {
  const t = totalsOf(lines);
  return { lines, subtotal: t.once, recurringTotal: t.monthly };
}

function createProposal(orgId, title, contactId) {
  const id = uid('pro');
  const keys = (getState().proposals || []).map(p => Number(/(\d+)\s*$/.exec(p.key || '')?.[1] || 0));
  const key = `PRO-${Math.max(1000, ...keys) + 1}`;
  addTo('proposals', {
    id, key, orgId, title,
    status: 'draft',
    lines: [], subtotal: 0, recurringTotal: 0,
    sentAt: null, decidedAt: null,
    ownerId: getState().currentUser?.id || USR.ADMIN,
    contactId,
    decisionNote: null,
    contractId: null,
  });
  logIt('created', 'proposal', id, `${key} · ${title}`, 'Opened as a draft. Nothing is stamped until it is sent.');
  return id;
}

function addLine(proposal, offerRow, item) {
  const r = resolveOffer(offerRow, item);
  const recurring = r.includedIn ? null : (r.recurringPrice != null ? r.recurrence || 'monthly' : null);
  const price = r.includedIn ? 0 : (recurring ? r.recurringPrice : (r.price ?? 0));
  const lines = [...proposal.lines, {
    serviceItemId: offerRow.serviceItemId || null,
    stampedName: r.name,
    qty: 1,
    priceAtSend: price,
    recurrence: recurring,
    includedIn: r.includedIn || null,
    stampedAt: nowISO(),
  }];
  patchIn('proposals', proposal.id, withTotals(lines));
}

function setQty(proposal, index, qty) {
  const lines = proposal.lines.map((l, i) => (i === index ? { ...l, qty } : l));
  patchIn('proposals', proposal.id, withTotals(lines));
}

function removeLine(proposal, index) {
  const lines = proposal.lines.filter((_, i) => i !== index);
  patchIn('proposals', proposal.id, withTotals(lines));
}

/**
 * Sending stamps every price and makes the version read-only. It re-reads the
 * shelf at this instant, because the term of the offer is the price on the day
 * it went out — not the price on the day the draft was started.
 */
function sendProposal(proposal) {
  const s = getState();
  const shelf = (s.childNodes || []).filter(n => n.kind === 'service' && n.orgId === proposal.orgId);
  const items = s.serviceItems || [];
  const at = nowISO();

  const lines = proposal.lines.map(l => {
    const row = shelf.find(n => n.serviceItemId && n.serviceItemId === l.serviceItemId);
    if (!row) return { ...l, stampedAt: at };
    const r = resolveOffer(row, items.find(i => i.id === l.serviceItemId));
    const recurring = r.includedIn ? null : (r.recurringPrice != null ? r.recurrence || 'monthly' : null);
    return {
      ...l,
      priceAtSend: r.includedIn ? 0 : (recurring ? r.recurringPrice : (r.price ?? 0)),
      recurrence: recurring,
      includedIn: r.includedIn || null,
      stampedAt: at,
    };
  });

  patchIn('proposals', proposal.id, { ...withTotals(lines), status: 'sent', sentAt: at });
  const total = totalsOf(lines);
  logIt('sent', 'proposal', proposal.id, `${proposal.key} · ${proposal.title}`,
    `Every price stamped and held for the term. ${money(total.year)} over 12 months.`);
}

/**
 * Acceptance is a write, not a status change. It produces a CONTRACT — an
 * existing kind of record — and nothing else. No invoice: RelayHQ does not
 * bill, and the contract is what a logged hour charges against.
 */
function recordDecision(proposal, decision, note) {
  const at = nowISO();
  const org = findIn('organizations', proposal.orgId);
  const contact = findIn('contacts', proposal.contactId);
  const label = `${proposal.key} · ${proposal.title}`;

  if (decision !== 'accepted') {
    patchIn('proposals', proposal.id, { status: 'declined', decidedAt: at, decisionNote: note || null });
    logIt('declined', 'proposal', proposal.id, label,
      `${contact?.name || 'The client'} declined. ${note}`);
    return;
  }

  const totals = totalsOf(proposal.lines);
  const start = at.slice(0, 10);
  /* The term ends the day BEFORE the anniversary — a contract that runs to the
   * same date next year has 366 days in it. */
  const e = asDate(start);
  e.setFullYear(e.getFullYear() + 1);
  e.setDate(e.getDate() - 1);
  const pad = (n) => String(n).padStart(2, '0');
  const end = `${e.getFullYear()}-${pad(e.getMonth() + 1)}-${pad(e.getDate())}`;
  const contractId = uid('ctr');
  /* The proposal title usually already names the client. Prefixing it again
     produced "Lumen Retail Group — Lumen Retail Group — …". */
  const name = org?.name && proposal.title.startsWith(org.name)
    ? proposal.title
    : `${org?.name || 'Client'} — ${proposal.title}`;

  addTo('contracts', {
    id: contractId,
    name,
    vendor: org?.name || 'Client',
    orgId: proposal.orgId,
    type: 'service',
    startDate: start,
    endDate: end,
    value: totals.year,
    currency: 'USD',
    autoRenew: true,
    noticeDays: 30,
    ownerId: proposal.ownerId,
    status: 'active',
    assetIds: [],
    licenseIds: [],
    notes: `Written when ${contact?.name || 'the client'} accepted ${proposal.key} on ${day(at)}. `
      + `${money(totals.once)} today and ${money(totals.monthly)} a month for a twelve-month term.`,
  });

  patchIn('proposals', proposal.id, {
    status: 'accepted', decidedAt: at, decisionNote: note || null, contractId,
  });

  logIt('accepted', 'proposal', proposal.id, label,
    `${contact?.name || 'The client'} accepted. ${note}`);
  logIt('created', 'contract', contractId, name,
    `Written by the acceptance of ${proposal.key}. ${money(totals.year)} over twelve months. No invoice exists; RelayHQ does not bill.`);
}

/* ---------------- the shelf ---------------- */

function offerItem(orgId, item) {
  const id = offerRowId(orgId, item.id);
  if (findIn('childNodes', id)) return;
  addTo('childNodes', offerRow(orgId, item.id, {}, false, 0));
  const org = findIn('organizations', orgId);
  logIt('offered', 'service', item.id, item.name,
    `${item.name} can now be sold to ${org?.name || 'the client'} at Northwind's price. Nothing was copied.`);
}

function stopOffering(row) {
  update(s => ({ ...s, childNodes: (s.childNodes || []).filter(n => n.id !== row.id) }));
  const org = findIn('organizations', row.orgId);
  const item = row.serviceItemId ? findIn('serviceItems', row.serviceItemId) : null;
  logIt('withdrew', 'service', row.serviceItemId || row.id, item?.name || ovValue(row, 'name') || 'a client-only item',
    `No longer offered to ${org?.name || 'the client'}. Northwind's catalog is unchanged.`);
}

function setOfferPrice(row, mode, { amount, includedIn, recurring }) {
  const at = nowISO();
  const actor = getState().currentUser?.id || USR.ADMIN;
  const next = { ...(row.overrides || {}) };
  delete next.price; delete next.recurringPrice; delete next.includedIn;

  if (mode === 'client' && amount > 0) {
    if (recurring) next.recurringPrice = over(amount, at, actor);
    else next.price = over(amount, at, actor);
  } else if (mode === 'included' && includedIn) {
    next.includedIn = over(includedIn, at, actor);
  }

  patchIn('childNodes', row.id, { overrides: next });

  const org = findIn('organizations', row.orgId);
  const item = row.serviceItemId ? findIn('serviceItems', row.serviceItemId) : null;
  const name = item?.name || ovValue(row, 'name') || 'an item';
  logIt('priced', 'service', row.serviceItemId || row.id, name,
    mode === 'client' ? `${org?.name}'s price for ${name} is ${money(amount)}.`
      : mode === 'included' ? `${name} is covered by ${findIn('contracts', includedIn)?.name || 'an agreement'} for ${org?.name}.`
        : `${name} reads Northwind's price for ${org?.name} again.`);
}
