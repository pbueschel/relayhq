import { useStore, getState } from '../store/store.js';

/**
 * Single-company mode.
 *
 * Phil, 2026-11-27: the evaluation build shows one company — the sample
 * operator, Northwind Systems — "removing the multiple company option for now".
 * The multi-company layer (Companies, Proposals, the grant grid, client
 * catalogs, company scope and company columns) is switched off, not deleted:
 * `settings.multiCompany` is false in the seed, and `?mc=1` before the hash
 * turns it back on for the gates that still prove that layer works.
 *
 * What stays in single-company mode: CUSTOMERS. An external customer is a
 * contact with an organisation, a plan and an SLA — that is the external
 * customer-service product, not multi-company. Their tickets are on the desk
 * and the customer portal works.
 */
export function useMultiCompany() {
  return useStore(s => s.settings?.multiCompany === true);
}

export function isMultiCompany() {
  return getState().settings?.multiCompany === true;
}

/**
 * The records a list should show. In single-company mode a collection that
 * holds client-OWNED records (estate, contracts, time, proposals) shows only
 * the operator's own. Tickets are not filtered with this — a customer's
 * ticket belongs on the desk.
 */
export function ownRecords(list, multiCompany, selfOrgId) {
  if (multiCompany) return list || [];
  return (list || []).filter(r => !r.orgId || r.orgId === selfOrgId);
}
