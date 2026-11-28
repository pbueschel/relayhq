import { NOW, nowISO, uid } from '@/store/store.js';

/**
 * Raising a change — the part of it two modules need.
 *
 * Change Management raises a change from its own "New change" dialog. Problem
 * Management raises the FIXING change from the problem card, so the reader is
 * not sent away to another module to create it and back again to link it
 * (audit 2026-11-27). Both must number the record the same way and give it the
 * same shape, so that lives here rather than in either view.
 *
 * Field names are the seed's (src/store/seed/service.js): the customer portal
 * reads `linkedProblemIds` and `affectedCatalogItemIds` off a change to tell a
 * requester their fix is coming, and the estate reads `assetIds`.
 */

export function nextChangeKey(changes) {
  let max = 1041;
  for (const c of changes || []) {
    const m = /CHG-(\d+)/.exec(String(c.key || ''));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `CHG-${max + 1}`;
}

/** The next Saturday 22:00 after the demo clock — the default proposed window. */
export function defaultChangeWindow() {
  const start = new Date(NOW);
  start.setDate(start.getDate() + ((6 - start.getDay() + 7) % 7 || 7));
  start.setHours(22, 0, 0, 0);
  const end = new Date(start);
  end.setHours(end.getHours() + 4);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** Everything a new change carries whatever its type. The caller adds the rest. */
export function changeBase({ existing, title, description = '', changeType = 'normal', requestedById = null, assigneeId = null, orgId = null }) {
  const at = nowISO();
  return {
    id: uid('chg'),
    key: nextChangeKey(existing),
    title,
    description,
    changeType,
    orgId,
    requestedById,
    assigneeId,
    affectedCatalogItemIds: [],
    affectedServices: [],
    affectedLocationIds: [],
    assetIds: [],
    links: [],
    linkedProblemIds: [],
    linkedTicketIds: [],
    approvalId: null,
    outcome: null,
    reviewNotes: '',
    actualStart: null,
    actualEnd: null,
    createdAt: at,
    updatedAt: at,
  };
}
