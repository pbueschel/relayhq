/**
 * Hardware import — bulk-adding units to Assets from a CSV file (W21.7).
 *
 * The people import's shape (src/lib/identity.js), for hardware:
 *
 *   `parseHardwareCsv`     reads the file with the shared reader (src/lib/csv.js)
 *   `planHardwareImport`   says, row by row, whether the row adds a unit or is
 *                          skipped — and every problem with it, in words
 *   `applyHardwareImport`  writes exactly the plan that was shown, plus the
 *                          import record, and nothing when no row is good
 *
 * THIS IMPORT ONLY ADDS. An asset tag or serial number that is already on a
 * unit, or that repeats inside the file, is a row problem — never an update.
 * A unit is a physical thing with a history; quietly overwriting one from a
 * spreadsheet would rewrite that history with nobody looking.
 *
 * WHERE A VALUE CAME FROM. Every unit written here carries `source: 'import'`
 * and `importId` (the person card's pattern), and `fieldSources`: one stamp
 * per field the file supplied, `{ source: 'import', importId, at }`, keyed by
 * the unit's own field name. W21.6 reads it to lock an imported serial number
 * and price and to say where they came from. A value the file left empty and
 * the import filled from the model (vendor, warranty) is NOT stamped.
 *
 * Pure functions: the caller passes the state, the clock, the ids and the company.
 */

import { readTable } from './csv.js';
import { isActive } from './people.js';

/* ------------------------------------------------------------------ *
 * The columns
 * ------------------------------------------------------------------ */

/**
 * The columns, in template order, and the unit field each fills. Required
 * follows the "New unit" card: a model and an asset tag, nothing else.
 */
export const HARDWARE_IMPORT_COLUMNS = [
  { key: 'asset_tag',      field: 'assetTag',        required: true,  hint: 'Unique to this unit, e.g. NW-LT-0301' },
  { key: 'model',          field: 'modelId',         required: true,  hint: 'A model already under Assets › Models, by name' },
  { key: 'serial',         field: 'serial',          required: false, hint: 'Unique to this unit when given' },
  { key: 'status',         field: 'status',          required: false, hint: 'In Stock, Deployed, In Repair or In Transit; empty is In Stock, or Deployed when assigned_to is given' },
  { key: 'location',       field: 'locationId',      required: false, hint: 'A site under Assets › Locations, by name' },
  { key: 'assigned_to',    field: 'assignedToId',    required: false, hint: 'The email of the person who has it' },
  { key: 'purchase_date',  field: 'purchaseDate',    required: false, hint: '2025-03-14 or 3/14/2025' },
  { key: 'purchase_price', field: 'cost',            required: false, hint: 'A number, e.g. 1299.00' },
  { key: 'warranty_ends',  field: 'warrantyExpires', required: false, hint: 'A date; empty uses the model’s warranty from the purchase date' },
  { key: 'vendor',         field: 'vendor',          required: false, hint: 'Empty uses the model’s vendor' },
  { key: 'po_number',      field: 'poNumber',        required: false, hint: 'The purchase order' },
  { key: 'notes',          field: 'notes',           required: false, hint: 'Anything else about the unit' },
];

const ALIASES = {
  asset_tag: ['asset_tag', 'asset tag', 'assettag', 'tag', 'asset number', 'asset no'],
  model: ['model', 'model name'],
  serial: ['serial', 'serial number', 'serial no', 'serialnumber', 'sn'],
  status: ['status'],
  location: ['location', 'site', 'office'],
  assigned_to: ['assigned_to', 'assigned to', 'assignee', 'assigned email', 'user email', 'email'],
  purchase_date: ['purchase_date', 'purchase date', 'purchased', 'date purchased'],
  purchase_price: ['purchase_price', 'purchase price', 'price', 'cost'],
  warranty_ends: ['warranty_ends', 'warranty ends', 'warranty end', 'warranty expires', 'warranty'],
  vendor: ['vendor', 'supplier'],
  po_number: ['po_number', 'po number', 'po', 'purchase order'],
  notes: ['notes', 'note', 'comments'],
};

/** The statuses a new unit may arrive in: what "New unit" offers, plus Deployed for a unit someone already has. */
export const IMPORT_STATUSES = ['in_stock', 'deployed', 'in_repair', 'in_transit'];
const STATUS_WORDS = { in_stock: 'In Stock', deployed: 'Deployed', in_repair: 'In Repair', in_transit: 'In Transit' };

/** A template the dialog offers to download or copy: the headings and one made-up example row. */
export function hardwareTemplate() {
  return [
    HARDWARE_IMPORT_COLUMNS.map(c => c.key).join(','),
    'EX-LT-0001,Latitude 7440,EXAMPLE123,Deployed,Chicago HQ,someone@example.com,2025-03-14,1749.00,,,PO-0001,Replace this row with your own',
  ].join('\n');
}

/** Read the file. A header row is required; asset_tag and model must be among its headings. */
export function parseHardwareCsv(text) {
  return readTable(text, {
    aliases: ALIASES,
    required: ['asset_tag', 'model'],
    requiredError: 'The first row has to name the columns, and two of them must be asset_tag and model. Copy the template to see every heading.',
  });
}

/* ------------------------------------------------------------------ *
 * Reading one cell
 * ------------------------------------------------------------------ */

const norm = (s) => String(s ?? '').trim().toLowerCase();

function modelName(m) {
  return `${m.manufacturer} ${m.name}`;
}

/** A calendar date as YYYY-MM-DD, from 2025-03-14 or the American 3/14/2025; null when it is not a real date. */
export function readDate(value) {
  const v = String(value || '').trim();
  let y, m, d;
  let hit = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (hit) [, y, m, d] = hit;
  else if ((hit = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) [, m, d, y] = hit;
  else return null;
  const yy = Number(y), mm = Number(m), dd = Number(d);
  const probe = new Date(Date.UTC(yy, mm - 1, dd));
  if (probe.getUTCFullYear() !== yy || probe.getUTCMonth() !== mm - 1 || probe.getUTCDate() !== dd) return null;
  return `${String(yy).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

/** A price as a number, allowing a $ sign and thousands commas; null when it is not one. */
export function readPrice(value) {
  const v = String(value || '').trim().replace(/^\$\s*/, '').replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  return Number(v);
}

function addMonths(date, months) {
  if (!date || !months) return null;
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + Number(months));
  return d.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ *
 * The plan
 * ------------------------------------------------------------------ */

/**
 * Say what the import would do, row by row. Every problem on a row is listed,
 * so the admin fixes the file once rather than once per problem.
 *
 * @param {object} state
 * @param {ReturnType<typeof parseHardwareCsv>} parsed
 * @returns {{rows:{line:number, tag:string, verdict:'add'|'skip', problems:{column:string, text:string}[],
 *   unit:object|null, supplied:string[], notes:string[]}[], counts:{add:number, skip:number}}}
 */
export function planHardwareImport(state, parsed) {
  const assets = state.assets || [];
  const models = state.assetModels || [];
  const sites = (state.locations || []).filter(l => l.type !== 'region');
  const directory = state.directory || [];
  const tags = new Map(assets.filter(a => a.assetTag).map(a => [norm(a.assetTag), a]));
  const serials = new Map(assets.filter(a => a.kind === 'hardware' && a.serial).map(a => [norm(a.serial), a]));
  const seenTag = new Map();
  const seenSerial = new Map();
  const rows = [];

  for (const { line, cells } of parsed.rows || []) {
    const problems = [];
    const say = (column, text) => problems.push({ column, text });
    const notes = [];
    const tag = cells.asset_tag || '';
    const serial = cells.serial || '';

    /* asset_tag */
    if (!tag) say('asset_tag', 'The asset tag is empty. Every unit needs its own asset tag: fill it in.');
    else if (tags.has(norm(tag))) say('asset_tag', `Asset tag ${tag} is already on a unit here. This import only adds new units, so give this one a new tag or leave the row out.`);
    else if (seenTag.has(norm(tag))) say('asset_tag', `Asset tag ${tag} is also on row ${seenTag.get(norm(tag))} of this file. Each unit needs its own tag: change one of them.`);
    if (tag && !seenTag.has(norm(tag))) seenTag.set(norm(tag), line);

    /* model */
    let model = null;
    if (!cells.model) say('model', 'The model is empty. Write the model’s name as it appears under Assets › Models.');
    else {
      const want = norm(cells.model);
      model = models.find(m => norm(m.name) === want || norm(modelName(m)) === want) || null;
      if (!model) say('model', `There is no model called “${cells.model}”. Use a name from Assets › Models, or add the model there first.`);
    }

    /* serial */
    if (serial) {
      if (serials.has(norm(serial))) say('serial', `Serial number ${serial} is already on unit ${serials.get(norm(serial)).assetTag}. This import only adds new units: check the number, or leave the row out.`);
      else if (seenSerial.has(norm(serial))) say('serial', `Serial number ${serial} is also on row ${seenSerial.get(norm(serial))} of this file. Two units cannot share a serial number: check which is right.`);
      if (!seenSerial.has(norm(serial))) seenSerial.set(norm(serial), line);
    }

    /* assigned_to */
    let person = null;
    if (cells.assigned_to) {
      person = directory.find(p => norm(p.email) === norm(cells.assigned_to)) || null;
      if (!person) say('assigned_to', `No one here has the email ${cells.assigned_to}. Check the address, add the person under Users first, or leave assigned_to empty.`);
      else if (!isActive(person)) { say('assigned_to', `${person.name} is no longer active, so a unit cannot be handed to them. Leave assigned_to empty to import it in stock.`); person = null; }
    }

    /* status */
    let status = null;
    if (cells.status) {
      const want = norm(cells.status).replace(/[\s_-]+/g, '_');
      status = IMPORT_STATUSES.find(k => k === want) || null;
      if (!status) say('status', `“${cells.status}” is not a status this import can use. Write In Stock, Deployed, In Repair or In Transit, or leave it empty.`);
    } else {
      status = cells.assigned_to ? 'deployed' : 'in_stock';
    }
    if (status === 'deployed' && !cells.assigned_to) say('status', 'The status is Deployed but assigned_to is empty. Add the email of the person who has it, or set the status to In Stock.');
    if (status && status !== 'deployed' && cells.assigned_to) say('status', `The unit is assigned to ${cells.assigned_to} but its status is ${STATUS_WORDS[status]}. Set the status to Deployed, or leave assigned_to empty.`);

    /* location */
    let site = null;
    if (cells.location) {
      site = sites.find(l => norm(l.name) === norm(cells.location)) || null;
      if (!site) say('location', `There is no site called “${cells.location}”. Use a name from Assets › Locations, or leave location empty.`);
    }

    /* dates and price */
    const purchaseDate = cells.purchase_date ? readDate(cells.purchase_date) : null;
    if (cells.purchase_date && !purchaseDate) say('purchase_date', `“${cells.purchase_date}” is not a date. Write it as year-month-day, like 2025-03-14, or month/day/year, like 3/14/2025.`);
    const warrantyExpires = cells.warranty_ends ? readDate(cells.warranty_ends) : null;
    if (cells.warranty_ends && !warrantyExpires) say('warranty_ends', `“${cells.warranty_ends}” is not a date. Write it as year-month-day, like 2028-03-14, or month/day/year, like 3/14/2028.`);
    const cost = cells.purchase_price ? readPrice(cells.purchase_price) : null;
    if (cells.purchase_price && cost === null) say('purchase_price', `“${cells.purchase_price}” is not a price. Write a number such as 1299.00, with no letters.`);

    const row = { line, tag, verdict: 'skip', problems, unit: null, supplied: [], notes };
    rows.push(row);
    if (problems.length) continue;

    /* The fields the file supplied — these, and only these, get a source stamp. */
    const unit = {
      assetTag: tag, modelId: model.id, serial: serial || null, status,
      locationId: site?.id || null,
      assignmentType: person ? 'person' : null, assignedToId: person?.id || null,
      purchaseDate, cost, warrantyExpires,
      vendor: cells.vendor || null, poNumber: cells.po_number || null, notes: cells.notes || '',
    };
    /* One stamp per column the file filled, on the field that column names. `assignmentType`
     * ('person') follows from assigned_to and is NOT stamped: it was worked out, not supplied. */
    const supplied = HARDWARE_IMPORT_COLUMNS.filter(c => cells[c.key]).map(c => c.field);
    if (!cells.status) notes.push(`Status left empty, so it arrives as ${STATUS_WORDS[status]}`);
    if (!unit.vendor && model.defaults?.vendor) { unit.vendor = model.defaults.vendor; notes.push(`Vendor taken from the model: ${unit.vendor}`); }
    if (!unit.warrantyExpires && purchaseDate && model.defaults?.warrantyMonths) {
      unit.warrantyExpires = addMonths(purchaseDate, model.defaults.warrantyMonths);
      notes.push(`Warranty taken from the model’s ${model.defaults.warrantyMonths} months: ends ${unit.warrantyExpires}`);
    }
    row.verdict = 'add';
    row.unit = unit;
    row.supplied = supplied;
  }

  const counts = { add: 0, skip: 0 };
  for (const r of rows) counts[r.verdict] += 1;
  return { rows, counts };
}

/* ------------------------------------------------------------------ *
 * Writing it
 * ------------------------------------------------------------------ */

/**
 * Write the plan that was shown: one unit per good row, each marked as
 * imported with a stamp per supplied field, and one `hardwareImports` row.
 * When no row is good nothing at all is written and `record` is null.
 *
 * @param {object} state
 * @param {ReturnType<typeof planHardwareImport>} plan
 * @param {{name:string, now:string, byId:string|null, importId:string, orgId:string|null, makeId:(prefix:string)=>string}} opts
 */
export function applyHardwareImport(state, plan, { name, now, byId, importId, orgId, makeId }) {
  const good = plan.rows.filter(r => r.verdict === 'add');
  if (!good.length) return { state, record: null };
  const day = now.slice(0, 10);
  const stamp = { source: 'import', importId, at: now };
  const units = good.map(row => {
    const id = makeId('ast');
    const u = row.unit;
    const history = [{
      id: makeId('hev'), at: day, action: 'received', byId,
      toType: u.locationId ? 'location' : null, toId: u.locationId, note: `Imported from ${name}.`,
    }];
    if (u.assignmentType === 'person') {
      history.push({ id: makeId('hev'), at: day, action: 'checkout', byId, toType: 'person', toId: u.assignedToId, note: `Assigned in the import ${name}.` });
    }
    return {
      kind: 'hardware', id, ...u,
      managedById: null, supportQueueId: null, catalogItemIds: [], contractId: null, dependsOnIds: null,
      custom: {}, orgId,
      source: 'import', importId,
      fieldSources: Object.fromEntries(row.supplied.map(f => [f, { ...stamp }])),
      history,
    };
  });
  const record = {
    id: importId, name, at: now, byId, orgId, rows: plan.rows.length,
    createdIds: units.map(u => u.id),
    skipped: plan.rows.filter(r => r.verdict === 'skip').map(r => ({
      row: r.line, tag: r.tag || '—', problems: r.problems.map(p => `${p.column}: ${p.text}`),
    })),
  };
  return {
    state: { ...state, assets: [...(state.assets || []), ...units], hardwareImports: [...(state.hardwareImports || []), record] },
    record,
  };
}

/** The import a unit came from, or null. */
export function importOf(state, asset) {
  if (!asset?.importId) return null;
  return (state.hardwareImports || []).find(i => i.id === asset.importId) || null;
}
