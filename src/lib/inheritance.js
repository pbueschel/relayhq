/**
 * INHERITANCE — how a child company's catalog resolves, and what a push writes.
 *
 * Pure functions, no store access, no React. Everything here is a DERIVATION
 * over two stored things: the parent's `catalog` tree (with its release log)
 * and the child's `childNodes` rows (only the fields it overrode). Nothing in
 * this file copies a knowledge atom or an intake form, and nothing stores a
 * drift number — every tag, every count and every conflict below is computed
 * at render time from those two inputs.
 *
 * THE ELEVEN FIELDS, and the three answers to "can this be changed here":
 *   overridable (7) — name, description, audience, popular, fulfillment,
 *                     knowledgeIds, subformIds
 *   structural  (2) — type, address. The address is the breadcrumb, and it is
 *                     the reason customising a node never moves it.
 *   neither     (2) — order, hidden. Order belongs to the parent's arrangement;
 *                     hidden is a state the child sets without overriding a
 *                     value, which is why it is a column on the row.
 *
 * THE FIVE TAGS PARTITION THE TREE. `inherited` means "came from the parent and
 * has not been changed here" — not "came from the parent". Every row counts
 * once, in exactly one of inherited / modified / local / hidden / detached.
 */

export const OVERRIDABLE_FIELDS = ['name', 'description', 'audience', 'popular', 'fulfillment', 'knowledgeIds', 'subformIds'];
export const STRUCTURAL_FIELDS = ['type', 'address'];
export const FIELD_ORDER = ['type', 'address', 'name', 'description', 'audience', 'popular', 'fulfillment', 'knowledgeIds', 'subformIds', 'order', 'hidden'];

/**
 * The product's own noun for each field. A client's catalog editor that printed
 * `knowledgeIds` at a client would be the same defect as printing `none` where
 * the screen means "Not shared".
 */
export const FIELD_LABELS = {
  type: 'Type',
  address: 'Address',
  name: 'Name',
  description: 'Description',
  audience: 'Audience',
  popular: 'Popular',
  fulfillment: 'Fulfillment',
  knowledgeIds: 'Articles',
  /* The app's own noun for a `subforms` row is "Request form" — it is what
   * ENTITIES.subform registers and what eight views print. The multi-company
   * vocabulary sheet says "Intake form"; one thing named twice is exactly what
   * that sheet exists to stop, so the shipped noun wins. */
  subformIds: 'Request form',
  order: 'Order',
  hidden: 'Hidden',
};

/** The five tags, in the order every strip and every tree footer prints them. */
export const TAGS = [
  { value: 'inherited', label: 'Inherited', hue: 'slate' },
  { value: 'modified',  label: 'Modified',  hue: 'amber' },
  { value: 'local',     label: 'Local',     hue: 'emerald' },
  { value: 'hidden',    label: 'Hidden',    hue: 'gray' },
  { value: 'detached',  label: 'Detached',  hue: 'gray' },
];

export const TAG_LABEL = Object.fromEntries(TAGS.map(x => [x.value, x.label]));
export const TAG_HUE = Object.fromEntries(TAGS.map(x => [x.value, x.hue]));

/* ==================================================================== *
 * The release log — reading a parent value AS OF a version
 * ==================================================================== */

/**
 * The value of one field as the holder of `heldVersion` sees it.
 *
 * Start from the parent's current value and walk BACK every revision newer
 * than the version this child holds, newest first, taking the value each one
 * moved away from. A child on the current version rewinds nothing, which is
 * the common case and costs one filter over an empty array.
 */
export function valueAtVersion(node, field, heldVersion) {
  const revs = (node.revisions || [])
    .filter(r => r.field === field && r.version > heldVersion)
    .sort((a, b) => b.version - a.version);
  let value = node[field];
  /* A revision that records no `from` cannot be rewound — degrade to the
   * current value rather than to `undefined`, which would render as a blank
   * field on a client's screen. test/smoke.js fails the seed that produced it. */
  for (const r of revs) if (r.from !== undefined) value = r.from;
  return value;
}

/** A node that arrived with a version the child does not hold yet is not there. */
export function existsAtVersion(node, heldVersion) {
  return (node.sinceVersion || 1) <= heldVersion;
}

/** Every revision in the parent's log newer than `heldVersion`. */
export function revisionsSince(product, heldVersion) {
  const out = [];
  walk(product, (n) => {
    for (const r of n.revisions || []) {
      if (r.version > heldVersion) out.push({ ...r, nodeId: n.id, node: n });
    }
  });
  return out.sort((a, b) => a.version - b.version);
}

/** Every node in the branch that arrived after `heldVersion`. */
export function arrivalsSince(product, heldVersion) {
  const out = [];
  walk(product, (n) => {
    const since = n.sinceVersion || 1;
    if (since > heldVersion) out.push(n);
  });
  return out;
}

/** The highest version any revision or arrival in the branch names. */
export function latestVersion(product) {
  let v = product?.version || 1;
  walk(product, (n) => {
    for (const r of n.revisions || []) if (r.version > v) v = r.version;
    if ((n.sinceVersion || 1) > v) v = n.sinceVersion;
  });
  return v;
}

function walk(node, fn, trail = []) {
  if (!node) return;
  fn(node, trail);
  for (const c of node.children || []) walk(c, fn, [...trail, node]);
}

/** Depth-first walk of a resolved tree, including the root. */
export function walkTree(node, fn, trail = []) {
  walk(node, fn, trail);
}

/* ==================================================================== *
 * Resolution — parent node + the child's overrides, in that order
 * ==================================================================== */

/** The rows one company stores, indexed by the parent node they stand for. */
export function rowsFor(childNodes, orgId, kind = 'catalog') {
  return (childNodes || []).filter(r => r.orgId === orgId && r.kind === kind);
}

function overrideValue(row, field) {
  const o = row?.overrides?.[field];
  return o === undefined ? undefined : o.value;
}

/** Which of the seven overridable fields this row actually stores. */
export function overriddenFields(row) {
  if (!row || row.local) return [];
  return OVERRIDABLE_FIELDS.filter(f => row.overrides?.[f] !== undefined);
}

/** The tag this row carries. The five partition the tree — one row, one tag. */
export function tagOf(row) {
  if (!row) return 'inherited';
  if (row.detachedAt) return 'detached';
  if (row.local) return 'local';
  if (row.hidden) return 'hidden';
  return overriddenFields(row).length ? 'modified' : 'inherited';
}

/** A local row carries its whole payload, so it resolves out of `overrides`. */
function localNode(row, order) {
  return {
    id: row.id,
    type: 'item',
    name: overrideValue(row, 'name') || 'Untitled item',
    description: overrideValue(row, 'description') || '',
    audience: overrideValue(row, 'audience') || 'external',
    popular: overrideValue(row, 'popular') || false,
    fulfillment: overrideValue(row, 'fulfillment') || null,
    knowledgeIds: overrideValue(row, 'knowledgeIds') || [],
    subformIds: overrideValue(row, 'subformIds') || [],
    children: undefined,
    order,
  };
}

/**
 * Resolve one company's whole tree over one parent product.
 *
 * Returns a tree of nodes that each carry a `prov` block — the tag, the stored
 * row behind it (or null), the parent node it reads through to, and the fields
 * it overrides. The ids do not change: a customised node keeps the parent's id
 * and therefore keeps its address, which is what stops the breadcrumb moving.
 */
export function resolveTree(product, rows, heldVersion) {
  if (!product) return null;
  const byNode = new Map((rows || []).filter(r => r.nodeId).map(r => [r.nodeId, r]));
  const localsBy = new Map();
  for (const r of (rows || []).filter(r => r.local && r.parentNodeId)) {
    if (!localsBy.has(r.parentNodeId)) localsBy.set(r.parentNodeId, []);
    localsBy.get(r.parentNodeId).push(r);
  }

  const build = (node, order) => {
    if (!existsAtVersion(node, heldVersion)) return null;
    const row = byNode.get(node.id) || null;
    const out = { id: node.id, order };
    for (const f of ['type']) out[f] = node[f];
    for (const f of OVERRIDABLE_FIELDS) {
      const own = overrideValue(row, f);
      out[f] = own === undefined ? valueAtVersion(node, f, heldVersion) : own;
    }
    out.prov = {
      tag: tagOf(row),
      row,
      parent: node,
      overridden: overriddenFields(row),
      arrivedAt: node.sinceVersion || 1,
      changed: (node.revisions || []).filter(r => r.version === heldVersion).map(r => r.field),
    };
    const kids = [];
    let i = 0;
    for (const c of node.children || []) {
      const built = build(c, i);
      if (built) { kids.push(built); i += 1; }
    }
    for (const lr of localsBy.get(node.id) || []) {
      kids.push({
        ...localNode(lr, i),
        prov: { tag: 'local', row: lr, parent: null, overridden: [], arrivedAt: null, changed: [] },
      });
      i += 1;
    }
    if (node.children) out.children = kids;
    else if (kids.length) out.children = kids;
    return out;
  };

  return build(product, 0);
}

/** Every row of a resolved tree, flat, in tree order. */
export function flattenTree(root) {
  const out = [];
  walk(root, (n, trail) => out.push({ node: n, trail, depth: trail.length }));
  return out;
}

/** The five tag counts over a resolved tree. Every row counted once. */
export function provenanceCounts(root) {
  const counts = { inherited: 0, modified: 0, local: 0, hidden: 0, detached: 0 };
  walk(root, (n) => { counts[n.prov?.tag || 'inherited'] += 1; });
  return counts;
}

/** Product / subcategory / item, over a resolved tree. */
export function tierCounts(root) {
  const counts = { product: 0, subcategory: 0, item: 0 };
  walk(root, (n) => { counts[n.type] = (counts[n.type] || 0) + 1; });
  return counts;
}

/** Has an article / has an intake form / neither, over a resolved tree. */
export function contentCounts(root) {
  const counts = { article: 0, intake: 0, neither: 0 };
  walk(root, (n) => {
    if (n.type !== 'item') return;
    const a = (n.knowledgeIds || []).length > 0;
    const f = (n.subformIds || []).length > 0;
    if (a) counts.article += 1;
    if (f) counts.intake += 1;
    if (!a && !f) counts.neither += 1;
  });
  return counts;
}

/** External / both / internal, over a resolved tree. */
export function audienceCounts(root) {
  const counts = { external: 0, both: 0, internal: 0 };
  walk(root, (n) => { counts[n.audience] = (counts[n.audience] || 0) + 1; });
  return counts;
}

/* ==================================================================== *
 * The record — how one node resolves, field by field
 * ==================================================================== */

/**
 * The eleven rows of "How this node resolves", in the order the card prints
 * them. `source` is one of:
 *   'through'    — the parent's value, read live at the version held
 *   'stored'     — a value this company stores
 *   'structural' — never overridable
 *   'neither'    — order and hidden
 * `movedAt` names a version newer than the one held, which is what makes a
 * field a merge waiting to happen; `conflict` is a merge on a field this
 * company has already overridden, which is what makes it a decision.
 */
export function resolveFields({ parentNode, row, resolved, heldVersion, address, releaseVersion }) {
  const to = releaseVersion == null ? heldVersion : releaseVersion;
  return FIELD_ORDER.map((field) => {
    const stored = row?.overrides?.[field];
    const structural = STRUCTURAL_FIELDS.includes(field);
    const neither = field === 'order' || field === 'hidden';
    const pending = parentNode
      ? (parentNode.revisions || []).filter(r => r.field === field && r.version > heldVersion && r.version <= to)
      : [];
    let value;
    if (field === 'type') value = resolved?.type;
    else if (field === 'address') value = address;
    else if (field === 'order') value = resolved?.order;
    else if (field === 'hidden') value = !!row?.hidden;
    else value = resolved?.[field];

    return {
      field,
      label: FIELD_LABELS[field],
      value,
      source: structural ? 'structural' : neither ? 'neither' : stored ? 'stored' : 'through',
      stamp: stored ? { at: stored.at, byId: stored.byId } : null,
      wasValue: stored && parentNode ? valueAtVersion(parentNode, field, heldVersion) : undefined,
      overridable: OVERRIDABLE_FIELDS.includes(field),
      moved: pending.length > 0,
      movedTo: pending.length ? pending[pending.length - 1].to : undefined,
      conflict: pending.length > 0 && !!stored,
    };
  });
}

/** 8 of 11 read through — the denominator is every field on the resolved node. */
export function readsThroughCount(row) {
  return FIELD_ORDER.length - overriddenFields(row).length;
}

/* ==================================================================== *
 * The push — what a release does to each destination, before it writes
 * ==================================================================== */

/**
 * What publishing `toVersion` of `product` would do to ONE company.
 *
 * Four buckets, and their sum is the whole release as that company meets it:
 *   merges    — a field changed upstream that this company has not overridden.
 *               It lands with nobody doing anything.
 *   decisions — a field changed upstream that this company HAS overridden.
 *               Under `suggest` it is a question; under `require` the override
 *               is deleted and the loss is real.
 *   arrivals  — nodes that did not exist at the version this company holds.
 *   untouched — rows this company stores that the release did not touch, which
 *               is the half of the picture that proves the fork is partial.
 *
 * `atomsCopied` is zero and is returned so the screen can print it. It is not
 * a policy the caller can change: a push moves placements, never content.
 */
export function previewPush({ product, rows, heldVersion, toVersion, mode = 'suggest' }) {
  const merges = [];
  const decisions = [];
  const byNode = new Map((rows || []).filter(r => r.nodeId).map(r => [r.nodeId, r]));

  for (const r of revisionsSince(product, heldVersion)) {
    if (r.version > toVersion) continue;
    if (!existsAtVersion(r.node, heldVersion)) continue;   // it arrives new instead
    const row = byNode.get(r.nodeId) || null;
    const entry = {
      nodeId: r.nodeId,
      node: r.node,
      field: r.field,
      label: FIELD_LABELS[r.field],
      from: r.from,
      to: r.to,
      at: r.at,
      byId: r.byId,
      note: r.note,
      row,
      childValue: row?.overrides?.[r.field]?.value,
    };
    if (row?.overrides?.[r.field] !== undefined) decisions.push(entry);
    else merges.push(entry);
  }

  const arrivals = arrivalsSince(product, heldVersion).filter(n => (n.sinceVersion || 1) <= toVersion);

  const touched = new Set([...merges, ...decisions].map(e => e.nodeId));
  const untouched = [];
  for (const row of rows || []) {
    if (row.local) { untouched.push({ row, why: 'local' }); continue; }
    if (row.hidden) { untouched.push({ row, why: 'hidden' }); continue; }
    if (!touched.has(row.nodeId)) untouched.push({ row, why: 'stands' });
  }

  const referenced = { knowledge: new Set(), subforms: new Set() };
  walk(product, (n) => {
    for (const id of n.knowledgeIds || []) referenced.knowledge.add(id);
    for (const id of n.subformIds || []) referenced.subforms.add(id);
  });

  return {
    merges,
    decisions: mode === 'require' ? [] : decisions,
    /* Under `require` the overrides are not questions, they are deletions —
     * and the screen must say so rather than reporting nothing happened. */
    deletions: mode === 'require' ? decisions : [],
    arrivals,
    untouched,
    atomsCopied: 0,
    articlesReferenced: referenced.knowledge.size,
    formsReferenced: referenced.subforms.size,
    heldVersion,
    toVersion,
    mode,
  };
}

/**
 * Under `suggest` the version only advances once the decisions are answered.
 * Under `require` the parent's value lands and the version advances at once.
 */
export function landsImmediately(preview) {
  return preview.mode === 'require' || preview.decisions.length === 0;
}

/* ==================================================================== *
 * Lineage — what did this come from, and what have we changed since
 * ==================================================================== */

/**
 * The events behind one node, oldest first. Every one is derived from a stored
 * stamp: the push on the company's own row, the per-field override stamps, the
 * hidden stamp, and the parent's release log. Nothing here is a stored history
 * table, which is why it survives a detach — the stamps do not move.
 */
export function lineageOf({ parentNode, row, held, product, orgName, parentName }) {
  const events = [];

  if (parentNode) {
    events.push({
      kind: 'authored',
      at: null,
      title: `${valueAtVersion(parentNode, 'name', 1)} · ${parentName}`,
      detail: 'Authored in this branch. A catalog item is an address, not a source — nothing cites it.',
      version: null,
    });
  }

  if (held && row?.inheritedFrom) {
    events.push({
      kind: 'inherited',
      at: held.pushedAt,
      byId: held.pushedById,
      title: `${product?.name} v${row.inheritedVersion} → ${orgName}`,
      detail: `Mode ${held.mode === 'require' ? 'Require' : 'Suggest'}. It arrived with all ${FIELD_ORDER.length} fields reading through.`,
      version: row.inheritedVersion,
    });
  } else if (row?.local) {
    events.push({
      kind: 'authored-local',
      at: row.overrides?.name?.at || null,
      byId: row.overrides?.name?.byId || null,
      title: `Authored at ${orgName}`,
      detail: 'Not from the parent. It cites the parent’s article, and the library did not grow.',
      version: null,
    });
  }

  if (row && !row.local) {
    const stamps = new Map();
    for (const f of overriddenFields(row)) {
      const o = row.overrides[f];
      const key = o.at;
      if (!stamps.has(key)) stamps.set(key, { at: o.at, byId: o.byId, fields: [] });
      stamps.get(key).fields.push(FIELD_LABELS[f]);
    }
    const ordered = [...stamps.values()].sort((a, b) => String(a.at).localeCompare(String(b.at)));
    let running = 0;
    for (const s of ordered) {
      running += s.fields.length;
      events.push({
        kind: 'modified',
        at: s.at,
        byId: s.byId,
        title: s.fields.length === 1 ? `${s.fields[0]} overridden` : `${s.fields.length} fields overridden — ${s.fields.join(', ')}`,
        detail: `On ${orgName}’s behalf.`,
        version: null,
        running: `${running} of ${OVERRIDABLE_FIELDS.length} overridable`,
      });
    }
  }

  if (row?.hidden) {
    events.push({
      kind: 'hidden',
      at: row.hiddenAt,
      byId: row.hiddenById,
      title: 'Removed from this company’s tree',
      detail: row.hiddenReason || '',
      version: null,
    });
  }

  if (held && row?.inheritedFrom && held.version > (row.inheritedVersion || 0)) {
    events.push({
      kind: 'updated',
      at: held.takenAt,
      byId: held.takenById,
      title: `${product?.name} v${held.version} taken`,
      detail: 'The fields this company does not store moved with it.',
      version: held.version,
      current: true,
    });
  }

  if (row?.detachedAt) {
    events.push({
      kind: 'detached',
      at: row.detachedAt,
      title: 'Detached from the parent',
      detail: 'It owns every field outright and receives nothing further.',
      version: null,
    });
  }

  return events;
}
