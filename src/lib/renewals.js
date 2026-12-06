/**
 * Renewals — what a renewal decision means for the things an agreement covers
 * (W17.11). Pure: no React, no store. Every function takes the records it reads
 * and, where time matters, the clock, so `test/engines.js` can run them on any
 * day it likes while the demo's own clock stays pinned.
 *
 * THE DECISION (Phil, R1 B). An agreement is renewed as it is, renewed with
 * changes (a new end date and, where it covers seats, a new seat count — terms
 * that take effect at the renewal date), or ended. Ending asks the questions in
 * the "Ending an agreement" form, an ordinary request form in Library › Forms
 * that an Administrator edits (R3 A).
 *
 * THE SUPPORT GROUP (R2 A). `supportQueueId` on a license and on a hardware
 * model; a unit uses its model's unless it sets its own — the inheritance the
 * responsible person already has.
 *
 * THE END DAY (R4 C). Phil: "removing the license from the assigned asset would
 * not cause any issues. We will want to keep a historical record of the asset,
 * to make sure that we have auditable records available. The timeframe for this
 * should be defaulted to be kept forever, but should be editable by an
 * administrator in the configuration panel." `applyEndedAgreements` is that:
 * every seat on a covered license is released, the license is retired, a
 * covered unit loses its cover and nothing else, and ONE audit record is
 * written on the agreement — who held what, released when, under which
 * decision. The license and unit cards read it from there. It runs at start-up
 * (`initStore`), so it is idempotent: an agreement already ended is skipped.
 */

import { evaluateRow } from './conditions.js';

/** The Configuration setting (Assets): years to keep an ended agreement's record; null keeps it forever. */
export const RETENTION_KEY = 'endedAgreementRecordYears';

/** Marks the seeded "Ending an agreement" request form, so no view writes its id. */
export const EXIT_FORM_PURPOSE = 'agreement_exit';

/** The first question's id in the seeded exit form. An edited form falls back to its first question. */
export const EXIT_DATA_FIELD = 'exit-data';

/* `notice` and `lapse` are the answers before round three. A decision recorded
 * with them still ends the agreement, so the end day treats them as `end`. */
const ENDING = new Set(['end', 'notice', 'lapse']);
const RENEWING = new Set(['renew', 'renew_changes']);

export const isEnding = (decision) => ENDING.has(decision);
export const isRenewing = (decision) => RENEWING.has(decision);

/* ------------------------------------------------------------------ *
 * Dates — ISO days, compared as strings
 * ------------------------------------------------------------------ */

export function dayOf(now) {
  return (now instanceof Date ? now : new Date(now)).toISOString().slice(0, 10);
}

export function addDaysTo(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addYearsTo(date, years) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.toISOString().slice(0, 10);
}

/** "Oct 31, 2026" — the app's date format, so a sentence written here reads like the card around it. */
export function longDate(date) {
  if (!date) return '—';
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** The length of the current term, so "renew with changes" can offer the same length again. */
export function nextEndDate(contract) {
  if (!contract?.endDate) return null;
  if (!contract.startDate) return addYearsTo(contract.endDate, 1);
  const start = new Date(`${contract.startDate}T00:00:00Z`);
  const end = new Date(`${contract.endDate}T00:00:00Z`);
  const years = Math.max(1, Math.round((end - start) / (365.25 * 86400000)));
  return addYearsTo(contract.endDate, years);
}

/* ------------------------------------------------------------------ *
 * What an agreement covers
 * ------------------------------------------------------------------ */

const byId = (list, id) => (list || []).find(r => r.id === id) || null;

export function seatsHeld(license) {
  return (license?.allocations || []).reduce((n, al) => n + (al.seats || 1), 0);
}

/** The licenses and units an agreement covers, as records (missing ids dropped). */
export function coveredBy(contract, assets) {
  return {
    licenses: (contract?.licenseIds || []).map(id => byId(assets, id)).filter(Boolean),
    units: (contract?.assetIds || []).map(id => byId(assets, id)).filter(Boolean),
  };
}

/** Every agreement that covers this license or unit — named on its list, or named by the record itself. */
export function agreementsCovering(record, contracts) {
  if (!record) return [];
  const list = record.kind === 'software' ? 'licenseIds' : 'assetIds';
  return (contracts || []).filter(c => (c[list] || []).includes(record.id) || record.contractId === c.id);
}

/**
 * What the end day will do, counted before it comes: the seats released and the
 * licenses retired, and the units whose cover goes. A license already retired
 * releases nothing.
 */
export function releasePlan(contract, assets) {
  const { licenses, units } = coveredBy(contract, assets);
  const live = licenses.filter(l => l.status !== 'retired');
  return {
    on: contract?.endDate || null,
    seats: live.reduce((n, l) => n + seatsHeld(l), 0),
    licenses: live.map(l => ({ id: l.id, product: l.product, seats: seatsHeld(l) })),
    units: units.map(u => ({ id: u.id, assetTag: u.assetTag || u.id })),
  };
}

/** "18 seats released, license retired" — what the end day does, in the card's words. */
export function releaseWords(plan) {
  const parts = [];
  if (plan.licenses.length) {
    parts.push(`${plan.seats} ${plan.seats === 1 ? 'seat' : 'seats'} released`);
    parts.push(plan.licenses.length === 1 ? 'license retired' : `${plan.licenses.length} licenses retired`);
  }
  if (plan.units.length) {
    parts.push(plan.units.length === 1 ? `${plan.units[0].assetTag} loses its cover` : `${plan.units.length} units lose their cover`);
  }
  return parts.length ? parts.join(', ') : 'nothing it covers changes';
}

/* ------------------------------------------------------------------ *
 * The support group
 * ------------------------------------------------------------------ */

/**
 * The group that supports a license or unit, and where that answer came from:
 * `license` (set on the license), `unit` (set on the unit), `model` (the unit's
 * model default) or null when nothing names one.
 */
export function supportGroupOf(record, models) {
  if (!record) return { id: null, from: null };
  if (record.kind === 'software') return { id: record.supportQueueId || null, from: record.supportQueueId ? 'license' : null };
  if (record.supportQueueId) return { id: record.supportQueueId, from: 'unit' };
  const model = byId(models, record.modelId);
  return { id: model?.supportQueueId || null, from: model?.supportQueueId ? 'model' : null };
}

/** The groups the covered things name, licenses first, each once, in order. */
export function supportGroupsFor(contract, assets, models) {
  const { licenses, units } = coveredBy(contract, assets);
  const out = [];
  for (const r of [...licenses, ...units]) {
    const g = supportGroupOf(r, models).id;
    if (g && !out.includes(g)) out.push(g);
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * The exit form
 * ------------------------------------------------------------------ */

export function exitFormOf(subforms) {
  return (subforms || []).find(f => f.purpose === EXIT_FORM_PURPOSE) || null;
}

/** The fields a person sees, given the answers so far — the builder's rule: conditions point backwards. */
export function visibleExitFields(form, answers = {}) {
  const shown = new Set();
  const out = [];
  for (const f of form?.fields || []) {
    if (!f.showIf?.fieldId) { shown.add(f.id); out.push(f); continue; }
    if (!shown.has(f.showIf.fieldId)) continue;
    if (evaluateRow({ field: f.showIf.fieldId, op: f.showIf.op, value: f.showIf.value }, answers)) {
      shown.add(f.id); out.push(f);
    }
  }
  return out;
}

const blank = (v) => v == null || v === '' || v === false || (Array.isArray(v) && v.length === 0);

/** The required questions still unanswered, by label. */
export function missingExitAnswers(form, answers = {}) {
  return visibleExitFields(form, answers).filter(f => f.required && blank(answers[f.id])).map(f => f.label);
}

/** The data question: the field the seed names, or the form's first question once an Administrator has edited it. */
export function dataQuestion(form) {
  const fields = form?.fields || [];
  return fields.find(f => f.id === EXIT_DATA_FIELD) || fields[0] || null;
}

/** Yes or Not sure to the data question opens the support group's ticket. */
export function needsExtraction(form, answers = {}) {
  const q = dataQuestion(form);
  const v = String(q ? answers[q.id] ?? '' : '').trim().toLowerCase();
  return v === 'yes' || v === 'not sure';
}

function answerText(field, value) {
  if (Array.isArray(value)) return value.join(', ');
  if (value === true) return 'Yes';
  if (field?.type === 'date') return longDate(value);
  return String(value);
}

/** Every answered question, in the form's order: [{ label, text }]. */
export function exitAnswerLines(form, answers = {}) {
  return visibleExitFields(form, answers)
    .filter(f => !blank(answers[f.id]))
    .map(f => ({ id: f.id, label: f.label, text: answerText(f, answers[f.id]) }));
}

/**
 * The support group's ticket, written from the form's answers. It is a draft:
 * nothing exists until a person presses Create on the new-ticket pop-up.
 */
export function exitTicketDraft({ contract, form, answers, plan, groups, licenses, taskId }) {
  const q = dataQuestion(form);
  const lines = exitAnswerLines(form, answers).filter(l => l.id !== q?.id);
  const unsure = String(answers?.[q?.id] ?? '').trim().toLowerCase() === 'not sure';
  const description = [
    `${contract.name} ends ${longDate(contract.endDate)} and will not renew.`,
    unsure
      ? `Whether data has to come out of ${contract.vendor} is not settled yet: find out, and extract it if it does.`
      : `Data has to be extracted from ${contract.vendor} before it ends.`,
    ...lines.map(l => `${l.label} ${l.text}`),
    `On ${longDate(plan.on)}: ${releaseWords(plan)}.`,
  ].join('\n');
  return {
    title: unsure ? `Check whether our data must come out of ${contract.vendor}` : `Extract our data from ${contract.vendor}`,
    description,
    queueIds: groups,
    queueId: groups[0] || null,
    requireQueue: true,
    labels: ['contract', 'renewal'],
    links: [
      ...licenses.map(l => ({ type: 'asset', id: l.id })),
      { type: 'contract', id: contract.id },
      ...(taskId ? [{ type: 'task', id: taskId }] : []),
    ],
    from: `From the exit form on ${contract.name}`,
  };
}

/* ------------------------------------------------------------------ *
 * The end day (R4 C)
 * ------------------------------------------------------------------ */

/** Is this agreement past its end with an ending decision, and not yet applied? */
export function isDue(contract, now) {
  return !!contract
    && isEnding(contract.renewal?.decision)
    && contract.status !== 'ended'
    && !!contract.endDate
    && contract.endDate < dayOf(now);
}

/**
 * Apply ONE ended agreement to the state. Returns the new state; the input is
 * never mutated. The audit record is written on the agreement and names every
 * license and unit it touched, so each of their cards can show it.
 */
export function applyEndedAgreement(state, contractId, { now }) {
  const contract = byId(state.contracts, contractId);
  if (!isDue(contract, now)) return state;

  const releasedOn = contract.endDate;
  const { licenses, units } = coveredBy(contract, state.assets);
  const licenseIds = new Set(licenses.filter(l => l.status !== 'retired').map(l => l.id));
  const unitIds = new Set(units.map(u => u.id));

  const record = {
    releasedOn,
    writtenOn: dayOf(now),
    decision: {
      decision: contract.renewal.decision,
      at: contract.renewal.at || null,
      byId: contract.renewal.byId || null,
    },
    licenses: licenses.filter(l => licenseIds.has(l.id)).map(l => ({
      id: l.id,
      product: l.product,
      vendor: l.vendor,
      seatsOwned: l.seatsOwned ?? null,
      holders: (l.allocations || []).map(al => ({
        type: al.type,
        personId: al.personId || null,
        locationId: al.locationId || null,
        seats: al.seats || 1,
        since: al.since || null,
      })),
    })),
    /* A unit "loses its cover" only where this agreement IS its cover. One
     * covered by another agreement too keeps that one, and the record says so. */
    units: units.map(u => ({ id: u.id, assetTag: u.assetTag || u.id, coverRemoved: u.contractId === contract.id })),
  };

  return {
    ...state,
    assets: state.assets.map(a => {
      if (licenseIds.has(a.id)) return { ...a, allocations: [], status: 'retired', retiredOn: releasedOn };
      if (unitIds.has(a.id) && a.contractId === contract.id) return { ...a, contractId: null };
      return a;
    }),
    contracts: state.contracts.map(c => (c.id === contract.id ? { ...c, status: 'ended', endRecord: record } : c)),
  };
}

/**
 * Has the retention setting run out on this record? `keepYears` null or
 * absent keeps it forever (Phil's default).
 */
export function recordExpired(record, { now, keepYears }) {
  if (!record?.releasedOn || keepYears == null || keepYears === '') return false;
  return addYearsTo(record.releasedOn, Number(keepYears)) < dayOf(now);
}

/**
 * The start-up pass: apply every agreement whose end has passed with an ending
 * decision, then drop any audit record the retention setting has run out on.
 * Returns the SAME state object when nothing changes, so running it twice
 * changes nothing.
 */
export function applyEndedAgreements(state, { now, keepYears = state?.settings?.[RETENTION_KEY] ?? null } = {}) {
  if (!state || !Array.isArray(state.contracts) || !Array.isArray(state.assets)) return state;
  let next = state;
  for (const c of state.contracts) {
    if (isDue(c, now)) next = applyEndedAgreement(next, c.id, { now });
  }
  if (next.contracts.some(c => c.endRecord && recordExpired(c.endRecord, { now, keepYears }))) {
    next = {
      ...next,
      contracts: next.contracts.map(c => (c.endRecord && recordExpired(c.endRecord, { now, keepYears })
        ? { ...c, endRecord: null, endRecordRemovedOn: dayOf(now) }
        : c)),
    };
  }
  return next;
}

/* ------------------------------------------------------------------ *
 * The renewal day — a Renew decision takes effect
 * ------------------------------------------------------------------ */

/** Is this agreement past its end with a renewing decision, not yet applied? */
export function isRenewalDue(contract, now) {
  return !!contract
    && isRenewing(contract.renewal?.decision)
    && contract.status !== 'ended'
    && !!contract.endDate
    && contract.endDate < dayOf(now);
}

/**
 * What the renewal day will do, before it comes: the new end date and each
 * seated license's new count. Renew as it is runs the same term again;
 * Renew with changes runs the recorded terms.
 */
export function renewalPlan(contract, assets) {
  const renewal = contract?.renewal || {};
  const changes = renewal.decision === 'renew_changes' && renewal.terms;
  const endDate = changes ? renewal.terms.endDate : nextEndDate(contract);
  const { licenses } = coveredBy(contract, assets);
  return {
    on: contract?.endDate || null,
    from: contract?.endDate ? addDaysTo(contract.endDate, 1) : null,
    endDate,
    seats: licenses
      .filter(l => changes && renewal.terms.seats?.[l.id] != null)
      .map(l => ({ id: l.id, product: l.product, from: l.seatsOwned ?? null, to: renewal.terms.seats[l.id], held: seatsHeld(l) })),
  };
}

/** "renews to Oct 31, 2027, 20 seats" — the renewal day in the card's words. */
export function renewalWords(plan) {
  const seats = plan.seats.map(x => (plan.seats.length > 1 ? `${x.product} ${x.to} seats` : `${x.to} ${x.to === 1 ? 'seat' : 'seats'}`));
  return [`renews to ${longDate(plan.endDate)}`, ...seats].join(', ');
}

/**
 * Apply ONE renewal whose day has passed: the term moves on, each seated
 * license takes its new count, and one line is added to the agreement's
 * `renewalLog` — who decided, the old terms, the new, and when applied. Nobody's
 * seat is taken away: a license renewed below the seats it holds keeps them
 * and is over its new count, which its card says.
 */
export function applyRenewedAgreement(state, contractId, { now }) {
  const contract = byId(state.contracts, contractId);
  if (!isRenewalDue(contract, now)) return state;
  const plan = renewalPlan(contract, state.assets);
  if (!plan.endDate || plan.endDate <= contract.endDate) return state;
  const seatsTo = new Map(plan.seats.map(x => [x.id, x.to]));
  const { licenses } = coveredBy(contract, state.assets);
  const covered = new Set(licenses.map(l => l.id));

  const line = {
    appliedOn: dayOf(now),
    decision: contract.renewal.decision,
    at: contract.renewal.at || null,
    byId: contract.renewal.byId || null,
    old: { startDate: contract.startDate || null, endDate: contract.endDate },
    new: { startDate: plan.from, endDate: plan.endDate },
    seats: plan.seats.map(x => ({ id: x.id, product: x.product, from: x.from, to: x.to, held: x.held })),
  };

  return {
    ...state,
    assets: state.assets.map(a => {
      if (!covered.has(a.id)) return a;
      const next = { ...a };
      if (seatsTo.has(a.id)) next.seatsOwned = seatsTo.get(a.id);
      if (a.renewalDate === contract.endDate) next.renewalDate = plan.endDate;
      return next;
    }),
    contracts: state.contracts.map(c => (c.id !== contract.id ? c : {
      ...c,
      startDate: plan.from,
      endDate: plan.endDate,
      renewal: null,
      renewalLog: [...(c.renewalLog || []), line],
    })),
  };
}

/** Every renewal whose day has passed. Returns the same object when nothing changes. */
export function applyRenewedAgreements(state, { now } = {}) {
  if (!state || !Array.isArray(state.contracts) || !Array.isArray(state.assets)) return state;
  let next = state;
  for (const c of state.contracts) {
    if (isRenewalDue(c, now)) next = applyRenewedAgreement(next, c.id, { now });
  }
  return next;
}

/** The start-up pass: renewals take effect, then ended agreements are applied and old records dropped. */
export function applyRenewalDay(state, opts = {}) {
  return applyEndedAgreements(applyRenewedAgreements(state, opts), opts);
}

/** The renewal lines that name this license: [{ contract, line, seats }]. */
export function renewalLinesFor(recordId, contracts) {
  const out = [];
  for (const c of contracts || []) {
    for (const line of c.renewalLog || []) {
      if ((c.licenseIds || []).includes(recordId) || (c.assetIds || []).includes(recordId)) {
        out.push({ contract: c, line, seats: (line.seats || []).find(x => x.id === recordId) || null });
      }
    }
  }
  return out;
}

/** The audit records that name this license or unit: [{ contract, record, entry }]. */
export function auditRecordsFor(recordId, contracts) {
  const out = [];
  for (const c of contracts || []) {
    const rec = c.endRecord;
    if (!rec) continue;
    const entry = (rec.licenses || []).find(l => l.id === recordId) || (rec.units || []).find(u => u.id === recordId);
    if (entry) out.push({ contract: c, record: rec, entry });
  }
  return out;
}
