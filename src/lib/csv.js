/**
 * Reading a pasted or uploaded table — the one CSV parser every import uses.
 *
 * The people import (src/lib/identity.js) and the hardware import
 * (src/lib/hardwareImport.js) both read their files here, so a quoted cell, a
 * byte-order mark or a spreadsheet's tab-separated clipboard behaves the same
 * way in both. What a column MEANS stays with each import: it passes the
 * headings it understands (with the spellings people actually type) and the
 * ones it cannot do without.
 *
 * Pure functions: no store, no clock.
 */

/** Split delimited text into cells. Quoted cells may hold the delimiter, a newline and "" for a quote. */
export function splitRows(text, delimiter) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const src = String(text || '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell);
  rows.push(row);
  return rows.map(r => r.map(c => c.trim()));
}

const norm = (s) => String(s ?? '').trim().toLowerCase();

/** "E-mail", "e_mail" and "e mail" are one heading. */
export function headingKey(h) {
  return norm(h).replace(/[\s_-]+/g, ' ');
}

/**
 * Read a table whose first row names the columns. Commas, tabs (what a
 * spreadsheet puts on the clipboard) and semicolons all work, and a leading
 * byte-order mark (what Excel writes at the front of a "CSV UTF-8" file) is
 * dropped. Headings are matched case-insensitively against `aliases`.
 *
 * @param {string} text
 * @param {{aliases: Record<string, string[]>, required: string[], requiredError: string}} spec
 * @returns {{columns:string[], unknown:string[], rows:{line:number, cells:object}[], error:string|null}}
 */
export function readTable(text, { aliases, required, requiredError }) {
  const src = String(text || '').replace(/^﻿/, '');
  if (!src.trim()) return { columns: [], unknown: [], rows: [], error: null };
  const head = src.replace(/\r\n?/g, '\n').split('\n').find(l => l.trim()) || '';
  const delimiter = head.includes('\t') ? '\t' : (head.split(';').length > head.split(',').length ? ';' : ',');
  const table = splitRows(src, delimiter).filter(r => r.some(c => c !== ''));
  if (!table.length) return { columns: [], unknown: [], rows: [], error: null };

  const header = table[0].map(headingKey);
  const keys = header.map(h => Object.keys(aliases).find(k => aliases[k].some(alias => headingKey(alias) === h)) || null);
  const columns = keys.filter(Boolean);
  const unknown = table[0].filter((_, i) => !keys[i] && table[0][i] !== '');
  if (required.some(k => !columns.includes(k))) {
    return { columns, unknown, rows: [], error: requiredError };
  }
  /* A row's line is its place among the non-empty rows, the header being 1 —
   * which is the row number a spreadsheet shows when the file has no blank lines. */
  const rows = table.slice(1).map((cells, i) => {
    const out = {};
    keys.forEach((k, c) => { if (k && out[k] === undefined) out[k] = cells[c] || ''; });
    return { line: i + 2, cells: out };
  });
  return { columns, unknown, rows, error: null };
}
