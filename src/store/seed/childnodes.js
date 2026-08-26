/**
 * `childNodes` — what a CHILD COMPANY stores about the parent's catalog.
 *
 * ONE FLAT COLLECTION, one discriminator (`kind: 'catalog' | 'service' |
 * 'course'`), and a row exists ONLY WHERE THE CHILD DID SOMETHING. A company
 * that took the parent's tree and left it alone stores nothing at all — Lumen
 * Retail Group resolves 36 rows out of zero stored ones.
 *
 * WHY NOT INSIDE `catalog`. `catalog` is a nested tree walked recursively by
 * the portal drill, by the audience guard and by the smoke reference check.
 * Child rows inside it change every count and every walker on day one. The
 * precedent for a flat side collection of one party's own facts over content it
 * does not own already ships: `lessonRecords`, 169 rows.
 *
 * RULE 0, WHICH THIS COLLECTION EXISTS TO OBEY. What pushes down is the
 * PLACEMENT — a node's name, description, audience, ordering and which atoms
 * and intake form it points at. `knowledge` and `subforms` NEVER fork. Halcyon
 * Clinical's own local item cites `kb-import-catalog`, Northwind's article, and
 * the library is 31 rows before that row exists and 31 rows after.
 *
 * THE CHILD STORES ONLY WHAT IT OVERRODE. Every other field reads through to
 * the parent live, at the version the child holds. So `overrides` carries three
 * keys on the node Halcyon has customised most, and the other eight fields on
 * that node are still Northwind's and improve on their own.
 *
 * WHAT IS STORED AND WHAT IS DERIVED:
 *   stored   — `overrides` (value + who + when, per field), `hidden`,
 *              `inheritedFrom`, `inheritedVersion`, `detachedAt`, and the whole
 *              payload of a LOCAL row, which has no parent to read through to.
 *   derived  — every tag (`inherited` / `modified` / `local` / `hidden` /
 *              `detached`), every count, `behind by N`, and every conflict.
 *              Drift is never stored: see src/lib/inheritance.js.
 *
 * THE FIXTURE. Halcyon Clinical: 4 rows — 2 modified, 1 hidden, 1 local, which
 * resolve to 36 tree rows at v3 and 37 once v4 is taken. Lumen: 0 rows,
 * 36 resolved. Parkway and Fernbrook hold no catalog grant, so neither has a
 * tree and neither has a row.
 */

import { ORG, CAT, KB, SF } from './ids.js';

/** Alex Rivera resolves in the child's space — the parent's operator does the work. */
const BY = 'usr-admin';

/** One overridden field: the value, and the stamp that says who and when. */
const over = (value, at, byId = BY) => ({ value, at, byId });

export const CHILD_NODES = [
  /* ------------------------------------------------------------------ *
   * HALCYON CLINICAL — 2 modified, 1 hidden, 1 local
   * ------------------------------------------------------------------ */

  /**
   * The node the whole push-down argument turns on. Three of its seven
   * overridable fields are stored here; the other eight of its eleven fields
   * read through. Northwind rewrote the description at v4 and Halcyon had
   * rewritten it two days earlier — that single collision is why Halcyon is
   * still on v3 while Lumen is on v4.
   */
  {
    id: 'cn-hc-import-catalog',
    kind: 'catalog',
    orgId: ORG.HALCYON,
    nodeId: CAT.I_IMPORT_CATALOG,
    parentNodeId: null,
    local: false,
    hidden: false,
    hiddenAt: null,
    hiddenById: null,
    hiddenReason: null,
    overrides: {
      name: over('Clinical catalog import failed or dropped rows', '2026-07-14T11:20:00'),
      subformIds: over([SF.STOREFRONT_BUG], '2026-07-14T11:20:00'),
      /* Sourced from Halcyon's own brief v2, line 8 — "Bulk catalog import for
       * files over 20,000 rows", imported 14 Aug, authored by Owen Fitzgerald.
       * TKT-4805 confirms it two days later; it is not where it came from. */
      description: over(
        'Rows rejected on validation, SKUs collapsed into one variant, product images that never attached, or an import that stalls above 20,000 rows — splitting the file is the known workaround.',
        '2026-08-14T14:40:00',
      ),
    },
    inheritedFrom: ORG.NORTHWIND,
    inheritedVersion: 3,
    detachedAt: null,
  },

  /** The only item in the branch whose description names the operator by name. */
  {
    id: 'cn-hc-billing',
    kind: 'catalog',
    orgId: ORG.HALCYON,
    nodeId: CAT.I_BILLING,
    parentNodeId: null,
    local: false,
    hidden: false,
    hiddenAt: null,
    hiddenById: null,
    hiddenReason: null,
    overrides: {
      description: over('Read your Halcyon Clinical invoice, or query a line you do not recognise.', '2026-07-14T11:24:00'),
    },
    inheritedFrom: ORG.NORTHWIND,
    inheritedVersion: 3,
    detachedAt: null,
  },

  /**
   * HIDDEN, WITH LINEAGE INTACT. The row is not deleted and not absent: it is
   * struck through in Halcyon's tree, because hiding it properly would make
   * "why does Northwind's branch have 30 items and ours have 29" unanswerable.
   */
  {
    id: 'cn-hc-feature-request',
    kind: 'catalog',
    orgId: ORG.HALCYON,
    nodeId: CAT.I_FEATURE_REQUEST,
    parentNodeId: null,
    local: false,
    hidden: true,
    hiddenAt: '2026-07-14T11:31:00',
    hiddenById: BY,
    hiddenReason: 'Halcyon routes feature requests through Owen Fitzgerald, not through the portal.',
    overrides: {},
    inheritedFrom: ORG.NORTHWIND,
    inheritedVersion: 3,
    detachedAt: null,
  },

  /**
   * LOCAL — authored at Halcyon, with no parent node behind it. It cites
   * Northwind's article and Northwind's intake form, which is the Rule 0
   * answer to "give the client its own item": the placement is the client's,
   * the content is still authored once.
   */
  {
    id: 'cn-hc-supply-codes',
    kind: 'catalog',
    orgId: ORG.HALCYON,
    nodeId: null,
    parentNodeId: CAT.S_GETTING_STARTED,
    local: true,
    hidden: false,
    hiddenAt: null,
    hiddenById: null,
    hiddenReason: null,
    /* A local row has nothing to read through to, so every field it needs is
     * stored — and it is stored in the same `overrides` map, under the same
     * keys, so one resolver serves both kinds of row. */
    overrides: {
      name: over('Clinical supply codes rejected on import', '2026-07-14T15:02:00'),
      description: over('NDC and UNSPSC codes rejected on validation even when the supplier file is unchanged.', '2026-07-14T15:02:00'),
      audience: over('external', '2026-07-14T15:02:00'),
      knowledgeIds: over([KB.IMPORT_CATALOG], '2026-07-14T15:02:00'),
      subformIds: over([SF.STOREFRONT_BUG], '2026-07-14T15:02:00'),
    },
    inheritedFrom: null,
    inheritedVersion: null,
    detachedAt: null,
  },
];
