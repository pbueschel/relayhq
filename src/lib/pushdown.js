/**
 * PUSH-DOWN — the writers.
 *
 * Every act on this page writes its own audit line in the same call that
 * performs it. `activity` is the substrate six surfaces read; a grant's "who
 * and when" that nothing writes is decoration, so the writer ships with the
 * feature or the feature does not ship.
 *
 * NOTHING HERE COPIES AN ATOM. A push moves placements. `knowledge` and
 * `subforms` are never read, never written and never counted by these
 * functions — the only number they print about atoms is zero, and it is a fact
 * about the algorithm rather than a policy a caller can pass in.
 *
 * They live here rather than in a view because they are the write half of
 * src/lib/inheritance.js's read half, and because a gate can drive them.
 */

import { addTo, patchIn, removeFrom, uid, nowISO, selfOrgId } from '../store/store.js';
import { RUNG } from './grants.js';
import {
  OVERRIDABLE_FIELDS, FIELD_ORDER, FIELD_LABELS,
  rowsFor, previewPush, landsImmediately,
} from './inheritance.js';

/**
 * The four rungs and the two push modes, as a person reads them.
 *
 * The rung words are DERIVED from `./grants.js`, never typed a second time. A
 * boundary spelled once per screen is a boundary that disagrees with itself on
 * whichever screen nobody checked, and there is exactly one right place for
 * what a rung is called.
 */
export const GRANT_WORDS = Object.fromEntries(
  Object.entries(RUNG).map(([k, v]) => [k, v.label]),
);
export const MODE_WORDS = { suggest: 'Suggest', require: 'Require' };

export function logCatalog({ actorId, verb, targetType, targetId, targetLabel, detail }) {
  addTo('activity', {
    id: uid('act'),
    at: nowISO(),
    actorId: actorId || 'usr-admin',
    verb,
    targetType,
    targetId,
    targetLabel,
    detail,
  });
}

/**
 * Stop storing one field. It DELETES A KEY — it does not write the parent's
 * value into the child — which is why it is safe, why it needs no confirm, and
 * why the tally moves 3 → 2 rather than staying at 3 with a new value in it.
 * A row that stores nothing and hides nothing is removed: an empty row would
 * read as `Modified · 0 fields`, which is not a state.
 */
export function revertField(row, field, actorId, orgName, nodeName) {
  if (!row) return;
  const next = { ...(row.overrides || {}) };
  delete next[field];
  const empty = Object.keys(next).length === 0 && !row.hidden && !row.local && !row.detachedAt;
  if (empty) removeFrom('childNodes', row.id);
  else patchIn('childNodes', row.id, { overrides: next });
  logCatalog({
    actorId,
    verb: 'reverted',
    targetType: 'item',
    targetId: row.nodeId || row.id,
    targetLabel: nodeName,
    detail: `${orgName} stopped storing ${FIELD_LABELS[field]}. It reads from Northwind Systems again.`,
  });
}

/** Remove a node from one company's tree, lineage intact. Never a delete. */
export function setNodeHidden({ orgId, nodeId, row, hidden, reason, actorId, orgName, nodeName, heldVersion }) {
  if (row) {
    const cleared = !hidden && Object.keys(row.overrides || {}).length === 0 && !row.local && !row.detachedAt;
    if (cleared) removeFrom('childNodes', row.id);
    else patchIn('childNodes', row.id, {
      hidden,
      hiddenAt: hidden ? nowISO() : null,
      hiddenById: hidden ? (actorId || 'usr-admin') : null,
      hiddenReason: hidden ? reason || null : null,
    });
  } else if (hidden) {
    addTo('childNodes', {
      id: uid('cn'),
      kind: 'catalog',
      orgId,
      nodeId,
      parentNodeId: null,
      local: false,
      hidden: true,
      hiddenAt: nowISO(),
      hiddenById: actorId || 'usr-admin',
      hiddenReason: reason || null,
      overrides: {},
      inheritedFrom: selfOrgId(),
      inheritedVersion: heldVersion,
      detachedAt: null,
    });
  }
  logCatalog({
    actorId,
    verb: hidden ? 'hid' : 'restored',
    targetType: 'item',
    targetId: nodeId,
    targetLabel: nodeName,
    detail: hidden
      ? `Removed from ${orgName}'s tree. Where it came from is kept.`
      : `Back in ${orgName}'s tree, still inherited from Northwind Systems.`,
  });
}

/**
 * DETACH — the expensive, available way out. The eight fields that read through
 * are copied ONCE, now, at the version held; after this the row receives
 * nothing further and `Behind by N` stops being computable for it. Where it
 * came from is recorded and never cleared, which is what makes re-attaching a
 * new node rather than an undo.
 */
export function detachNode({ row, orgId, nodeId, resolved, heldVersion, actorId, orgName, nodeName }) {
  const at = nowISO();
  const overrides = { ...(row?.overrides || {}) };
  for (const f of OVERRIDABLE_FIELDS) {
    if (overrides[f] === undefined) overrides[f] = { value: resolved?.[f] ?? null, at, byId: actorId || 'usr-admin' };
  }
  if (row) patchIn('childNodes', row.id, { overrides, detachedAt: at });
  else {
    addTo('childNodes', {
      id: uid('cn'), kind: 'catalog', orgId, nodeId, parentNodeId: null,
      local: false, hidden: false, hiddenAt: null, hiddenById: null, hiddenReason: null,
      overrides, inheritedFrom: selfOrgId(), inheritedVersion: heldVersion, detachedAt: at,
    });
  }
  logCatalog({
    actorId,
    verb: 'detached',
    targetType: 'item',
    targetId: nodeId,
    targetLabel: nodeName,
    detail: `${orgName} owns all ${FIELD_ORDER.length} fields outright. It receives no further Northwind change. Where it came from is kept.`,
  });
}

/**
 * PUBLISH — the only writer that touches more than one company.
 *
 * Under `require` the parent's value lands and the child's override is DELETED,
 * which is a real loss and is written to the log as one. Under `suggest` the
 * conflicting fields are left alone and the version does not advance: the child
 * stays where it is until somebody answers. Everything that is not a conflict
 * needs no write at all — it already reads through, and moving the version is
 * what makes it visible.
 *
 * No article and no request form is written. That is not a policy this function
 * takes as an argument.
 */
export function publishRelease({ orgs, product, toVersion, modes, childNodes, actorId }) {
  for (const org of orgs) {
    const mode = modes[org.id] || org.catalogHeld?.mode || 'suggest';
    const held = org.catalogHeld?.version || 0;
    const rows = rowsFor(childNodes, org.id);
    const preview = previewPush({ product, rows, heldVersion: held, toVersion, mode });

    for (const d of preview.deletions) {
      const next = { ...(d.row.overrides || {}) };
      delete next[d.field];
      const empty = Object.keys(next).length === 0 && !d.row.hidden && !d.row.local && !d.row.detachedAt;
      if (empty) removeFrom('childNodes', d.row.id);
      else patchIn('childNodes', d.row.id, { overrides: next });
      logCatalog({
        actorId,
        verb: 'deleted',
        targetType: 'item',
        targetId: d.nodeId,
        targetLabel: d.node.name,
        detail: `${FIELD_LABELS[d.field]} was overridden by ${org.name}. Published under Require, so Northwind's value landed and the override was deleted.`,
      });
    }

    const advances = landsImmediately(preview);
    patchIn('organizations', org.id, {
      catalogHeld: {
        ...(org.catalogHeld || { productId: product.id, mode, pushedAt: nowISO(), pushedById: actorId }),
        productId: product.id,
        mode,
        version: advances ? toVersion : held,
        pushedAt: nowISO(),
        pushedById: actorId || 'usr-admin',
        ...(advances ? { takenAt: nowISO(), takenById: actorId || 'usr-admin' } : {}),
      },
    });

    logCatalog({
      actorId,
      verb: 'published',
      targetType: 'organization',
      targetId: org.id,
      targetLabel: org.name,
      detail: `${product.name} v${toVersion} to ${org.name} · ${MODE_WORDS[mode]} · ${preview.merges.length} merged, ${preview.decisions.length} left to decide, ${preview.arrivals.length} new. No article and no request form was written.`,
    });
  }
}

/** Answer the release's conflicting fields and move the company onto it. */
export function takeRelease({ org, product, toVersion, choices, rows, actorId }) {
  let kept = 0;
  let taken = 0;
  for (const [key, choice] of Object.entries(choices)) {
    const [nodeId, field] = key.split('::');
    const row = rows.find(r => r.nodeId === nodeId);
    if (!row) continue;
    if (choice === 'parent') {
      const next = { ...(row.overrides || {}) };
      delete next[field];
      const empty = Object.keys(next).length === 0 && !row.hidden && !row.local && !row.detachedAt;
      if (empty) removeFrom('childNodes', row.id);
      else patchIn('childNodes', row.id, { overrides: next });
      taken += 1;
    } else {
      kept += 1;
    }
  }
  patchIn('organizations', org.id, {
    catalogHeld: { ...(org.catalogHeld || {}), productId: product.id, version: toVersion, takenAt: nowISO(), takenById: actorId || 'usr-admin' },
  });
  logCatalog({
    actorId,
    verb: 'updated',
    targetType: 'organization',
    targetId: org.id,
    targetLabel: org.name,
    detail: `${product.name} v${toVersion} taken · ${taken} field${taken === 1 ? '' : 's'} handed back to Northwind, ${kept} kept here.`,
  });
}

/** A new item authored at the client, citing the parent's atoms rather than copies. */
export function addLocalItem({ orgId, parentNodeId, actorId, orgName }) {
  const id = uid('cn');
  const at = nowISO();
  addTo('childNodes', {
    id,
    kind: 'catalog',
    orgId,
    nodeId: null,
    parentNodeId,
    local: true,
    hidden: false,
    hiddenAt: null,
    hiddenById: null,
    hiddenReason: null,
    overrides: {
      name: { value: 'New local item', at, byId: actorId || 'usr-admin' },
      description: { value: '', at, byId: actorId || 'usr-admin' },
      audience: { value: 'external', at, byId: actorId || 'usr-admin' },
      knowledgeIds: { value: [], at, byId: actorId || 'usr-admin' },
      subformIds: { value: [], at, byId: actorId || 'usr-admin' },
    },
    inheritedFrom: null,
    inheritedVersion: null,
    detachedAt: null,
  });
  logCatalog({
    actorId,
    verb: 'created',
    targetType: 'item',
    targetId: id,
    targetLabel: 'New local item',
    detail: `Authored at ${orgName}. Northwind's branch is unchanged and no article was copied.`,
  });
  return id;
}

