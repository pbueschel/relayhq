/**
 * TIME ENTRIES — one person, one ticket, one stretch of work.
 *
 * THIS EXTENDS THE EXISTING MODEL, IT DOES NOT FORK IT. `tasks` already carry
 * `estimateHours` and `timeSpentHours` (474h estimated / 178h tracked across
 * the 53 seeded tasks), and that pair stays exactly where it is: project work
 * is planned in hours against a plan, and a roll-up that wants project effort
 * reads the tasks. What had no home at all was SERVICE time — the 40 minutes an
 * agent spent on one customer's ticket, whether it is chargeable, and which
 * agreement it counts against. A task's two numbers cannot answer that, because
 * a ticket is not a task and the question is per-person and per-occasion.
 *
 * A TIME ENTRY HAS NO `orgId`. It reaches its company through
 * `ticketId → ticket.orgId`, so the hours a client is shown and the ticket they
 * were booked against can never disagree. That is also the rule that makes the
 * Time lens work: five entries stand behind Halcyon Clinical's three tickets,
 * seventeen across all five companies.
 *
 * `billable` is a claim about the WORK, not about whether an invoice exists.
 * Time spent correcting Northwind's own billing error is real work and is not
 * chargeable; internal staff work is never chargeable. `contractId` is set only
 * where an agreement was actually in force on the day — Fernbrook's contract
 * starts on 16 August, so the pre-sales help on the 11th books against nothing,
 * and Parkway holds no support agreement at all.
 */

import { CTR_SOLD, TKT, USR } from './ids.js';

/**
 * @typedef {Object} TimeEntry
 * @property {string} id
 * @property {string} ticketId      the record the time was spent on
 * @property {string} personId      a `usr-` id from `directory`
 * @property {number} minutes
 * @property {string} at            ISO timestamp, on the demo clock
 * @property {string} note          what was done, in one line
 * @property {boolean} billable
 * @property {string|null} contractId  the agreement it counts against, if any
 */

export const TIME_ENTRIES = [
  /* ---- Halcyon Clinical · 5 entries · 4h 10m against 10h included ---- */
  {
    id: 'tme-0001', ticketId: TKT.HALCYON_WEBHOOKS, personId: USR.PRIYA, minutes: 45,
    at: '2026-08-16T07:45:00', note: 'Traced the failing webhook deliveries to the rotated signing secret.',
    billable: true, contractId: CTR_SOLD.HALCYON_PREMIUM,
  },
  {
    id: 'tme-0002', ticketId: TKT.HALCYON_WEBHOOKS, personId: USR.DEVON, minutes: 25,
    at: '2026-08-16T08:20:00', note: 'Replayed the held deliveries and confirmed receipt with Owen.',
    billable: true, contractId: CTR_SOLD.HALCYON_PREMIUM,
  },
  {
    id: 'tme-0003', ticketId: TKT.HALCYON_IMPORT, personId: USR.SAM, minutes: 35,
    at: '2026-08-16T08:50:00', note: 'Reproduced the stall at 40% with a 31,000-row file.',
    billable: true, contractId: CTR_SOLD.HALCYON_PREMIUM,
  },
  {
    id: 'tme-0004', ticketId: TKT.HALCYON_ACCESS_REV, personId: USR.ADMIN, minutes: 90,
    at: '2026-08-13T10:30:00', note: 'Rebuilt the access review export and checked it against three quarters.',
    billable: true, contractId: CTR_SOLD.HALCYON_PREMIUM,
  },
  {
    id: 'tme-0005', ticketId: TKT.HALCYON_ACCESS_REV, personId: USR.NADIA, minutes: 55,
    at: '2026-08-14T14:10:00', note: 'Walked Mei through the deactivated-account column.',
    billable: true, contractId: CTR_SOLD.HALCYON_PREMIUM,
  },

  /* ---- Lumen Retail Group · 4 entries ---- */
  {
    id: 'tme-0006', ticketId: TKT.LUMEN_CHECKOUT_502, personId: USR.ADMIN, minutes: 120,
    at: '2026-08-15T22:40:00', note: 'Saturday peak incident — held the bridge until checkout recovered.',
    billable: true, contractId: CTR_SOLD.LUMEN_PREMIUM,
  },
  {
    id: 'tme-0007', ticketId: TKT.LUMEN_CHECKOUT_502, personId: USR.DEVON, minutes: 75,
    at: '2026-08-16T06:30:00', note: 'Post-incident timeline and the 502 sample set for the problem record.',
    billable: true, contractId: CTR_SOLD.LUMEN_PREMIUM,
  },
  {
    id: 'tme-0008', ticketId: TKT.LUMEN_STORE_SYNC, personId: USR.DEVON, minutes: 40,
    at: '2026-08-14T11:15:00', note: 'Re-paired store 214 and cleared the stuck sync queue.',
    billable: true, contractId: CTR_SOLD.LUMEN_PREMIUM,
  },
  {
    id: 'tme-0009', ticketId: TKT.LUMEN_EXPORT_REQ, personId: USR.ADMIN, minutes: 20,
    at: '2026-08-14T14:00:00', note: 'Wrote up the scheduled-export request for the product review.',
    billable: false, contractId: CTR_SOLD.LUMEN_PREMIUM,
  },

  /* ---- Parkway Logistics · 2 entries · no support agreement in force ---- */
  {
    id: 'tme-0010', ticketId: TKT.PARKWAY_DUP_CHARGE, personId: USR.NADIA, minutes: 30,
    at: '2026-08-15T14:05:00', note: 'Confirmed the duplicate charge on INV-20418 and raised the credit.',
    billable: false, contractId: null,
  },
  {
    id: 'tme-0011', ticketId: TKT.PARKWAY_SHIPMENTS, personId: USR.MIKE, minutes: 95,
    at: '2026-08-15T17:20:00', note: 'Drained the exhausted retry queue and released the stuck shipments.',
    billable: true, contractId: null,
  },

  /* ---- Fernbrook Studios · 2 entries · contract starts 16 August ---- */
  {
    id: 'tme-0012', ticketId: TKT.FERNBROOK_STRIPE, personId: USR.NADIA, minutes: 25,
    at: '2026-08-11T10:40:00', note: 'Connected Stripe with Cole on a screen share.',
    billable: false, contractId: null,
  },
  {
    id: 'tme-0013', ticketId: TKT.FERNBROOK_SEATS, personId: USR.ADMIN, minutes: 15,
    at: '2026-08-16T07:35:00', note: 'Checked the trial end date against the seat charge before the proposal call.',
    billable: false, contractId: null,
  },

  /* ---- Northwind Systems · 4 entries · staff work is never chargeable ---- */
  {
    id: 'tme-0014', ticketId: TKT.NW_MFA_CONSOLE, personId: USR.EMMA, minutes: 30,
    at: '2026-08-16T08:05:00', note: 'Reset the reporting console MFA enrollment.',
    billable: false, contractId: null,
  },
  {
    id: 'tme-0015', ticketId: TKT.NW_DOCK_FLICKER, personId: USR.EMMA, minutes: 45,
    at: '2026-08-13T11:00:00', note: 'Swapped the dock and logged the firmware version for the problem record.',
    billable: false, contractId: null,
  },
  {
    id: 'tme-0016', ticketId: TKT.NW_NEW_HIRE, personId: USR.PATTI, minutes: 150,
    at: '2026-08-11T09:20:00', note: 'Built the onboarding pack for the 1 September start.',
    billable: false, contractId: null,
  },
  {
    id: 'tme-0017', ticketId: TKT.NW_OFFBOARDING, personId: USR.PATTI, minutes: 60,
    at: '2026-08-14T10:20:00', note: 'Offboarding checklist and the access revocation list.',
    billable: false, contractId: null,
  },
];
