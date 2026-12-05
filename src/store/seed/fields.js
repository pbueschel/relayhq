/**
 * Custom fields seed (round three, W17.12).
 *
 * Three example fields so the demo and the proofs have something to show — the
 * three the options page drew and Phil answered (docs/decisions.md, 2026-12-04):
 *
 *   Cost center           choice · people, tickets, units
 *   Business criticality  choice · units, licenses, agreements
 *   Customer tier         choice · companies, tickets
 *
 * A field is defined ONCE (`FIELD_DEFS`) and placed on each kind of record that
 * carries it (`FIELD_PLACEMENTS`): which card, which section of it (an id from
 * src/config/sections/<module>.js), in what position. Values live on the record
 * as `record.custom[key]`; `stampCustomValues` writes the handful the demo
 * starts with onto records other domains own, by id from ids.js (hard rule 6),
 * so no other seed file changes.
 */

import { USR, ORG, TKT, AST, LIC } from './ids.js';

export const FLD = {
  COST_CENTER: 'fld-cost-center',
  CRITICALITY: 'fld-business-criticality',
  CUSTOMER_TIER: 'fld-customer-tier',
};

const COST_CENTERS = ['CC-100 Operations', 'CC-200 Sales', 'CC-300 Product', 'CC-400 Support'];
const CRITICALITY = ['Critical', 'High', 'Medium', 'Low'];
const TIERS = ['Premium', 'Standard', 'Basic'];

export const FIELD_DEFS = [
  {
    id: FLD.COST_CENTER, key: 'cost_center', name: 'Cost center', type: 'choice',
    choices: COST_CENTERS, help: 'The budget this is charged to.', required: false, archived: false,
  },
  {
    id: FLD.CRITICALITY, key: 'business_criticality', name: 'Business criticality', type: 'choice',
    choices: CRITICALITY, help: 'How much of the business stops if this is unavailable.', required: false, archived: false,
  },
  {
    id: FLD.CUSTOMER_TIER, key: 'customer_tier', name: 'Customer tier', type: 'choice',
    choices: TIERS, help: 'The service level this customer has bought.', required: false, archived: false,
  },
];

export const FIELD_PLACEMENTS = [
  { id: 'fpl-cc-person',    fieldId: FLD.COST_CENTER,   kind: 'person',   sectionId: 'who-they-are', order: 0 },
  { id: 'fpl-cc-ticket',    fieldId: FLD.COST_CENTER,   kind: 'ticket',   sectionId: 'requester',    order: 1 },
  { id: 'fpl-cc-asset',     fieldId: FLD.COST_CENTER,   kind: 'asset',    sectionId: 'facts',        order: 1 },
  { id: 'fpl-bc-asset',     fieldId: FLD.CRITICALITY,   kind: 'asset',    sectionId: 'facts',        order: 0 },
  { id: 'fpl-bc-license',   fieldId: FLD.CRITICALITY,   kind: 'license',  sectionId: 'facts',        order: 0 },
  { id: 'fpl-bc-contract',  fieldId: FLD.CRITICALITY,   kind: 'contract', sectionId: 'facts',        order: 0 },
  { id: 'fpl-tier-company', fieldId: FLD.CUSTOMER_TIER, kind: 'company',  sectionId: 'who-they-are', order: 0 },
  { id: 'fpl-tier-ticket',  fieldId: FLD.CUSTOMER_TIER, kind: 'ticket',   sectionId: 'requester',    order: 0 },
];

/* The values the demo starts with — a handful per field, on records a reviewer
 * meets first. Keyed by collection, then by record id, then by field key. */
const VALUES = {
  directory: {
    [USR.EMMA]:  { cost_center: 'CC-100 Operations' },
    [USR.LISA]:  { cost_center: 'CC-400 Support' },
    [USR.DEVON]: { cost_center: 'CC-400 Support' },
    [USR.SAM]:   { cost_center: 'CC-400 Support' },
    [USR.MIKE]:  { cost_center: 'CC-300 Product' },
  },
  tickets: {
    [TKT.LUMEN_STORE_SYNC]:  { customer_tier: 'Premium', cost_center: 'CC-400 Support' },
    [TKT.HALCYON_WEBHOOKS]:  { customer_tier: 'Premium' },
    [TKT.NW_MFA_CONSOLE]:    { cost_center: 'CC-100 Operations' },
  },
  assets: {
    [AST.LT_0142]:     { business_criticality: 'Medium', cost_center: 'CC-300 Product' },
    [LIC.MS365_E3]:    { business_criticality: 'Critical' },
    [LIC.SALESFORCE]:  { business_criticality: 'High' },
    [LIC.CROWDSTRIKE]: { business_criticality: 'Critical' },
  },
  organizations: {
    [ORG.LUMEN]:     { customer_tier: 'Premium' },
    [ORG.HALCYON]:   { customer_tier: 'Premium' },
    [ORG.PARKWAY]:   { customer_tier: 'Standard' },
    [ORG.FERNBROOK]: { customer_tier: 'Basic' },
  },
};

/**
 * Write the starting values onto the seeded records. The agreement that covers
 * Microsoft 365 is found by what it covers, because vendor contract ids are
 * private to assets.js.
 */
export function stampCustomValues(s) {
  const stamp = (key, values) => {
    s[key] = (s[key] || []).map(r => (values[r.id] ? { ...r, custom: { ...(r.custom || {}), ...values[r.id] } } : r));
  };
  for (const [key, values] of Object.entries(VALUES)) stamp(key, values);
  const ms365 = (s.contracts || []).find(c => (c.licenseIds || []).includes(LIC.MS365_E3));
  if (ms365) stamp('contracts', { [ms365.id]: { business_criticality: 'Critical' } });
  return s;
}
