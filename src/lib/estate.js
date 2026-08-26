/**
 * THE ESTATE, READ TWO WAYS.
 *
 * One collection, `assets`, and two questions a service desk asks of it:
 *
 *   BY OWNERSHIP  whose unit is this, and what is that company allowed to see
 *                 of its own estate?
 *   BY IMPACT     what else stops working when this one does?
 *
 * The second question is what every other tool answers by shipping a second
 * collection called configuration items, duplicating the estate and then
 * spending its life reconciling the two. There is no second collection here.
 * A configuration item is an `assets` row read through `dependsOnIds` — one
 * nullable field naming the units this one needs in order to work. Everything
 * else on this page is derived from those edges, including the direction that
 * matters most: WHAT DEPENDS ON THIS, which is never stored, because a stored
 * back-reference is a second copy of the same fact and copies drift.
 *
 * Pure functions over collections handed in, exactly like `resolveSlaPolicy` —
 * so the same answers serve the list, the card and any gate that wants to
 * check them, and none of them can quietly read a different store.
 */

import { RUNG as GRANT_RUNG, GRANT_LEVELS } from './grants.js';

/** Re-exported so a caller never has two rung maps to choose between. */
export { GRANT_RUNG as RUNG };

/* ------------------------------------------------------------------ *
 * The grant, as the estate sees it
 * ------------------------------------------------------------------ */

/**
 * ONE RUNG MAP FOR THE WHOLE APP, and it is not this file's.
 *
 * `src/lib/grants.js` owns how a rung reads and colours, because a rung that
 * is amber on the company screen and blue on the estate is two designs of one
 * permission. What this file adds is the pair of booleans the estate actually
 * branches on — does this rung hand over the ROWS, or only the COUNT — which
 * is the whole difference between a list and a number, and which nothing else
 * needed until the estate held more than one company's kit.
 *
 * `hue` is the same value under the name the DS components take.
 */
export function rungOf(level) {
  const key = GRANT_LEVELS.includes(level) ? level : 'none';
  const cell = GRANT_RUNG[key];
  return {
    ...cell,
    key,
    hue: cell.accent,
    rows: key === 'read' || key === 'work',
    count: key !== 'none',
  };
}

/**
 * The rung a company holds over its OWN estate.
 *
 * The operator answers `work` without carrying a grant: a company does not
 * grant itself access to its own records, and a stored self-grant would be a
 * second place for the answer to live.
 *
 * The signature takes the row rather than the whole state, because every caller
 * in the estate already holds the row it is drawing — a list that has resolved
 * 46 companies to draw 46 chips should not resolve each one twice.
 */
export function estateRung(org, selfOrgId) {
  if (!org) return 'none';
  if (org.id === selfOrgId || org.parentId == null) return 'work';
  const level = org.grants?.estate?.level;
  return GRANT_LEVELS.includes(level) ? level : 'none';
}

/** Who granted it and when — `{ level, by, at }`, or null for the operator. */
export function estateStamp(org) {
  return org?.grants?.estate || null;
}

/** One company row, by id. */
export function companyOf(organizations, orgId) {
  return (organizations || []).find(o => o.id === orgId) || null;
}

/** Every unit one company owns. */
export function estateOf(assets, orgId) {
  return (assets || []).filter(a => a.orgId === orgId);
}

/**
 * What a company sees of its own estate, and what is withheld from it.
 *
 * `withheld` is the honest half: at `count` the number is shared and the rows
 * are not, so a screen that prints `2` and no list is reporting a real state
 * rather than failing to load.
 */
export function estateAsSeenBy(assets, org, selfOrgId) {
  const level = estateRung(org, selfOrgId);
  const rung = rungOf(level);
  const owned = estateOf(assets, org?.id);
  return {
    level,
    rung,
    owned,
    count: rung.count ? owned.length : 0,
    rows: rung.rows ? owned : [],
    withheld: !rung.rows && owned.length > 0,
    stamp: estateStamp(org),
  };
}

/**
 * The estate split by company, for the operator's own list.
 *
 * The operator sorts with everyone rather than being special-cased to the top:
 * it is a row in the same tree, and a list that pins it is a list that has
 * started to believe it is a different kind of thing.
 */
export function estateByCompany(assets, organizations, selfOrgId) {
  return (organizations || [])
    .map(org => ({ org, ...estateAsSeenBy(assets, org, selfOrgId) }))
    .filter(row => row.owned.length > 0)
    .sort((a, b) => a.org.name.localeCompare(b.org.name));
}

/* ------------------------------------------------------------------ *
 * The configuration-item lens
 * ------------------------------------------------------------------ */

/**
 * Both directions of the dependency graph, built once.
 *
 * Dangling edges are dropped rather than rendered: a unit that names a
 * dependency nothing resolves has a data problem, and drawing it as a live
 * edge would make the impact count lie.
 */
export function dependencyIndex(assets) {
  const rows = assets || [];
  const byId = new Map(rows.map(a => [a.id, a]));
  const down = new Map();
  const up = new Map();
  for (const asset of rows) {
    const deps = (asset.dependsOnIds || []).filter(id => byId.has(id) && id !== asset.id);
    down.set(asset.id, deps);
    for (const id of deps) {
      if (!up.has(id)) up.set(id, []);
      up.get(id).push(asset.id);
    }
  }
  return {
    byId,
    /** The units this one needs. */
    dependsOn: (id) => down.get(id) || [],
    /** The units that need this one. Derived, never stored. */
    supports: (id) => up.get(id) || [],
    /** True when anything in the estate records an edge at all. */
    edges: [...down.values()].reduce((n, list) => n + list.length, 0),
  };
}

/**
 * Everything that goes down with this unit — direct dependents and theirs,
 * to any depth. Breadth-first with a seen set, so a mis-entered cycle costs a
 * wrong answer rather than a hung tab.
 */
export function blastRadius(index, id) {
  const seen = new Set();
  const queue = [...index.supports(id)];
  while (queue.length) {
    const next = queue.shift();
    if (seen.has(next) || next === id) continue;
    seen.add(next);
    for (const child of index.supports(next)) queue.push(child);
  }
  return [...seen];
}

/**
 * One unit read through impact.
 *
 * `companies` counts the companies in the blast radius INCLUDING this unit's
 * own, because that is the number the operator has to act on: a switch whose
 * failure reaches three companies is a different conversation from one that
 * reaches only its own.
 */
export function impactOf(index, id) {
  const asset = index.byId.get(id);
  const downstream = blastRadius(index, id);
  const companies = new Set(downstream.map(x => index.byId.get(x)?.orgId).filter(Boolean));
  if (asset?.orgId) companies.add(asset.orgId);
  return {
    dependsOn: index.dependsOn(id).map(x => index.byId.get(x)).filter(Boolean),
    supports: index.supports(id).map(x => index.byId.get(x)).filter(Boolean),
    downstream: downstream.map(x => index.byId.get(x)).filter(Boolean),
    companies: [...companies],
    crossesCompanies: companies.size > 1,
  };
}
