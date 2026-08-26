/**
 * PROPOSALS — a priced offer to one company.
 *
 * A proposal LINE REFERENCES a service item by id and stamps the price it was
 * offered at. It never copies the item's name, description or current price.
 * That is Rule 0 applied to money: `serviceItems` stays the single authored
 * catalog, the proposal stays a record of what was offered on a given day, and
 * a price rise next quarter cannot rewrite what a client already accepted.
 *
 * `priceAtSend` is therefore not a denormalisation — it is the term of the
 * offer. `recurrence: null` means the line is a one-off and `priceAtSend` is
 * its price; `'monthly'` or `'annual'` means `priceAtSend` is the per-period
 * price, and `qty` multiplies either.
 *
 * `subtotal` and `recurringTotal` are stored rather than derived for the same
 * reason: they are what the document said. A guard in test/smoke.js checks
 * they still agree with the lines, so a stored total cannot quietly drift from
 * the lines it claims to sum.
 *
 * THE ONE CHAIN THE DEMO WALKS. PRO-1001 went to Fernbrook Studios on 14
 * August with three lines. Cole Brennan accepted it at 08:55 on 16 August with
 * a condition — the seat charge on the August invoice, which is TKT-4810,
 * raised at 07:10 the same morning. The acceptance wrote ctr-fernbrook-2026.
 * A proposal, a ticket and a contract, all pointing at each other, is the
 * client space working.
 */

import { ORG, SVC, USR, CON, PRO, CTR_SOLD } from './ids.js';

/**
 * @typedef {Object} ProposalLine
 * @property {string} serviceItemId   references `serviceItems` — never a copy
 * @property {number} qty
 * @property {number} priceAtSend     the price this was offered at, stamped
 * @property {'monthly'|'annual'|null} recurrence  null = one-off
 */

export const PROPOSALS = [
  {
    id: PRO.FERNBROOK_GROWTH,
    key: 'PRO-1001',
    orgId: ORG.FERNBROOK,
    title: 'Fernbrook Studios — launch support and seats',
    status: 'accepted',
    /* v1 went out on 10 August with four lines. v2 dropped Sandbox tenant,
     * because that item is still a draft in Northwind's own catalog and an
     * offer of something unpublished is an offer that cannot be filled. */
    lines: [
      { serviceItemId: SVC.ONBOARDING_HELP, qty: 1, priceAtSend: 4500, recurrence: null },
      { serviceItemId: SVC.PREMIUM_SUPPORT, qty: 1, priceAtSend: 1200, recurrence: 'monthly' },
      { serviceItemId: SVC.EXTRA_SEATS,     qty: 8, priceAtSend: 29,   recurrence: 'monthly' },
    ],
    subtotal: 4500,
    recurringTotal: 1432,
    sentAt: '2026-08-14T11:20:00',
    decidedAt: '2026-08-16T08:55:00',
    ownerId: USR.LISA,
    contactId: CON.COLE,
    decisionNote: 'Happy to go ahead. Please sort the seat charge on the August invoice first.',
    contractId: CTR_SOLD.FERNBROOK_PREMIUM,
  },
  {
    id: PRO.HALCYON_SOW,
    key: 'PRO-1002',
    orgId: ORG.HALCYON,
    title: 'Halcyon Clinical — clinical import work and device refresh',
    status: 'draft',
    lines: [
      { serviceItemId: SVC.ONBOARDING_HELP, qty: 1,  priceAtSend: 4500, recurrence: null },
      { serviceItemId: SVC.NEW_LAPTOP,      qty: 12, priceAtSend: 1749, recurrence: null },
    ],
    subtotal: 25488,
    recurringTotal: 0,
    sentAt: null,
    decidedAt: null,
    ownerId: USR.LISA,
    contactId: CON.OWEN,
    decisionNote: null,
    contractId: null,
  },
  {
    id: PRO.LUMEN_REFRESH,
    key: 'PRO-1003',
    orgId: ORG.LUMEN,
    title: 'Lumen Retail Group — store systems refresh, 24 sites',
    status: 'sent',
    lines: [
      { serviceItemId: SVC.NEW_LAPTOP,      qty: 24, priceAtSend: 1749, recurrence: null },
      { serviceItemId: SVC.MONITOR,         qty: 24, priceAtSend: 579,  recurrence: null },
      { serviceItemId: SVC.PHONE,           qty: 24, priceAtSend: 1099, recurrence: null },
      { serviceItemId: SVC.PREMIUM_SUPPORT, qty: 1,  priceAtSend: 1200, recurrence: 'monthly' },
    ],
    subtotal: 82248,
    recurringTotal: 1200,
    sentAt: '2026-08-12T15:40:00',
    decidedAt: null,
    ownerId: USR.LISA,
    contactId: CON.DANA,
    decisionNote: null,
    contractId: null,
  },
  {
    id: PRO.PARKWAY_SUPPORT,
    key: 'PRO-1004',
    orgId: ORG.PARKWAY,
    title: 'Parkway Logistics — move to Premium support',
    status: 'declined',
    lines: [
      { serviceItemId: SVC.PREMIUM_SUPPORT, qty: 1, priceAtSend: 1200, recurrence: 'monthly' },
      { serviceItemId: SVC.ONBOARDING_HELP, qty: 1, priceAtSend: 4500, recurrence: null },
    ],
    subtotal: 4500,
    recurringTotal: 1200,
    sentAt: '2026-07-28T10:15:00',
    decidedAt: '2026-08-04T16:02:00',
    ownerId: USR.DEVON,
    contactId: CON.BEA,
    decisionNote: 'Not this budget year. Ask us again after the peak season review in November.',
    contractId: null,
  },
];
