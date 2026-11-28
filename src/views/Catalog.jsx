import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Package, Folder, Layers, Circle, ChevronRight, ChevronDown, Plus, Pencil, Copy, Trash2,
  BookOpen, LayoutGrid, FileQuestion, Inbox, AlertCircle, Monitor, Key, Link2,
  GraduationCap, Building2, Globe, Users, Check, X, Star, Clock, Search,
  Upload, GitBranch, History, Unlink, Eye, EyeOff, RotateCcw,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES, entityHue, tint,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill, EntityTag, Avatar,
  EmptyState, Card, Panel, GroupLabel, Stat, Banner, ListRow,
  Field, Input, Textarea, Select, SearchInput, TileGroup, Checkbox,
  Modal, ConfirmDelete, Menu, MenuItem, MenuDivider, MenuLabel,
  PageBody, Breadcrumbs, SubTabs,
  ModuleHeader, ScopedSearch, FilterBar, subsetLabel, optionCounts, passes,
} from '@/ds';
import { useStore, setCollection, addTo, uid, nowISO, selfOrgId } from '@/store/store.js';
import { useRoute, navigate } from '@/lib/router.js';
import { Q } from '@/store/seed/ids.js';
import {
  logCatalog, revertField, setNodeHidden, detachNode, publishRelease, takeRelease,
  addLocalItem, GRANT_WORDS,
} from '@/lib/pushdown.js';
import {
  OVERRIDABLE_FIELDS, FIELD_ORDER, FIELD_LABELS, TAGS,
  rowsFor, resolveTree, flattenTree, provenanceCounts, tierCounts, contentCounts,
  audienceCounts, resolveFields, readsThroughCount, previewPush,
  lineageOf, latestVersion, valueAtVersion, revisionsSince, arrivalsSince,
} from '@/lib/inheritance.js';

/**
 * Products & Services — the catalog.
 *
 * Three levels, always: Product › Subcategory › Item. Items are leaves and the
 * only nodes that carry content, and even then they carry it BY REFERENCE:
 * `knowledgeIds` and `subformIds` point at top-level collections. That is the
 * change from v1 (see src/store/schema.js) and it is what the item detail pane
 * is built to show — an atom attached here can also be a lesson in a course,
 * and the "Used in N courses" chip makes that visible where the author works.
 *
 * Two rename states, deliberately: `editingNode` (tree row) and
 * `editingNodeInPane` (detail header). v1 shared one and the two inputs fought
 * over the value whenever both were mounted.
 *
 * CREATE BESIDE ATTACH (restored from v1). An admin building the catalog finds
 * content gaps while building it, so both verbs live on the item's Knowledge and
 * Request forms panels, side by side and equally visible:
 *   CREATE  authors a NEW record (a draft), links it to this item, and opens it
 *           in its own editor — no round trip through another module.
 *   ATTACH  references a record that already exists. This is the verb that makes
 *           the catalog reusable, so it is never demoted to a branch of Create.
 */

/* ==================================================================== *
 * Node vocabulary
 * ==================================================================== */

const NODE_ICON = { product: Folder, subcategory: Layers, item: Circle };
const NODE_KIND = { product: 'product', subcategory: 'subcategory', item: 'item' };
const CHILD_TYPE = { product: 'subcategory', subcategory: 'item' };

/* `external`, never "Customers": the stored value was always `external`, and a
 * customer is a state derived from a purchase rather than an audience a node is
 * published to. `unset` is not a fourth choice — it is the absence of one, and
 * it is listed here so a node that declares nothing can be NAMED on screen and
 * in the filter instead of being folded into Internal. */
const AUDIENCE = {
  internal: { value: 'internal', label: 'Internal',  hue: 'slate',  icon: Building2,  hint: 'Employees' },
  external: { value: 'external', label: 'External',  hue: 'green',  icon: Globe,      hint: 'Help centre' },
  both:     { value: 'both',     label: 'Both',      hue: 'violet', icon: Users,      hint: 'Staff + customers' },
  unset:    { value: 'unset',    label: 'Not set',   hue: 'amber',  icon: AlertCircle, hint: 'No audience declared' },
};

const AUDIENCE_TILES = [AUDIENCE.internal, AUDIENCE.external, AUDIENCE.both].map(a => ({
  value: a.value, label: a.label, icon: a.icon, hint: a.hint, accent: a.hue,
}));

function audienceMeta(value) {
  return AUDIENCE[value] || AUDIENCE.unset;
}

/**
 * The audience a node can be FILTERED and COUNTED by. An undeclared node is
 * `unset` and nothing else: coercing it to Internal made the editor and the
 * filter agree with each other and disagree with the runtime, where an
 * undeclared node was shown to everyone — so an author filtering by Internal
 * was shown rows the help centre was publishing. `audienceMatch()` in Portal.jsx
 * now fails an undeclared record toward hidden, so all three surfaces agree
 * again; they agree because this one NAMES the absence rather than inventing a
 * value for it, which is what the filter and the chip need to say out loud.
 */
function audienceValue(node) {
  return node.audience || 'unset';
}

/* The two knowledge formats, spelled the same way the Knowledge module spells
 * them so an atom created here is indistinguishable from one created there. */
const FORMAT = {
  article: { value: 'article', label: 'Article', icon: BookOpen,   hue: entityHue('article'), hint: 'Rich text' },
  guide:   { value: 'guide',   label: 'Guide',   icon: LayoutGrid, hue: entityHue('guide'),   hint: 'Slides' },
};

const FORMAT_TILES = [FORMAT.article, FORMAT.guide].map(f => ({
  value: f.value, label: f.label, icon: f.icon, hint: f.hint, accent: f.hue,
}));

function formatMeta(value) {
  return FORMAT[value] || FORMAT.article;
}

/* ==================================================================== *
 * Tree helpers — pure, module scope, no store access.
 * ==================================================================== */

function findNode(nodes, id) {
  for (const n of nodes || []) {
    if (n.id === id) return n;
    const hit = findNode(n.children, id);
    if (hit) return hit;
  }
  return null;
}

/** The chain of nodes from a root down to `id`, inclusive. */
function findTrail(nodes, id, trail = []) {
  for (const n of nodes || []) {
    const next = [...trail, n];
    if (n.id === id) return next;
    const hit = findTrail(n.children, id, next);
    if (hit) return hit;
  }
  return null;
}

/**
 * Who owns a node. Ownership INHERITS: a node without an `ownerId` of its own
 * belongs to the nearest ancestor that has one, which is how the estate already
 * reads `managedById` (`responsibleFor()` in Assets.jsx). `from` is the ancestor
 * it came from, and it is what the pill names — an owner shown with no
 * indication that it was inherited reads as a local assignment nobody made.
 */
function ownerOf(trail) {
  const chain = trail || [];
  const self = chain[chain.length - 1];
  if (self?.ownerId) return { id: self.ownerId, from: null };
  for (let i = chain.length - 2; i >= 0; i -= 1) {
    if (chain[i].ownerId) return { id: chain[i].ownerId, from: chain[i] };
  }
  return { id: null, from: null };
}

function updateNode(nodes, id, patch) {
  return (nodes || []).map(n => {
    if (n.id === id) return { ...n, ...(typeof patch === 'function' ? patch(n) : patch) };
    if (n.children) return { ...n, children: updateNode(n.children, id, patch) };
    return n;
  });
}

function removeNode(nodes, id) {
  return (nodes || [])
    .filter(n => n.id !== id)
    .map(n => (n.children ? { ...n, children: removeNode(n.children, id) } : n));
}

function addChildTo(nodes, parentId, child) {
  return (nodes || []).map(n => {
    if (n.id === parentId) return { ...n, children: [...(n.children || []), child] };
    if (n.children) return { ...n, children: addChildTo(n.children, parentId, child) };
    return n;
  });
}

/** Flatten to `{ node, depth, parent }` in display order. */
function flatten(nodes, depth = 0, parent = null, out = []) {
  for (const n of nodes || []) {
    out.push({ node: n, depth, parent });
    if (n.children) flatten(n.children, depth + 1, n, out);
  }
  return out;
}

function countTree(node) {
  let subcategories = 0, items = 0;
  for (const ch of node?.children || []) {
    if (ch.type === 'subcategory') subcategories += 1;
    if (ch.type === 'item') items += 1;
    const inner = countTree(ch);
    subcategories += inner.subcategories;
    items += inner.items;
  }
  return { subcategories, items };
}

/** Every knowledge / subform id referenced anywhere under a node. */
function collectRefs(node, acc = { knowledge: new Set(), subforms: new Set(), gaps: 0, items: 0 }) {
  if (node.type === 'item') {
    acc.items += 1;
    if (!(node.knowledgeIds || []).length) acc.gaps += 1;
    for (const id of node.knowledgeIds || []) acc.knowledge.add(id);
    for (const id of node.subformIds || []) acc.subforms.add(id);
  }
  for (const ch of node.children || []) collectRefs(ch, acc);
  return acc;
}

const ID_PREFIX = { product: 'cat-p', subcategory: 'cat-s', item: 'cat-i' };

/**
 * Deep copy with fresh ids. The copy REFERENCES the same knowledge atoms and
 * request forms — arrays of ids are cloned, the atoms themselves are not. This
 * is the whole point: "Password Reset" repeats across products without anyone
 * re-authoring the article.
 */
function copyNode(node, suffix = ' (Copy)') {
  const clone = { ...node, id: uid(ID_PREFIX[node.type] || 'cat'), name: node.name + suffix };
  if (node.knowledgeIds) clone.knowledgeIds = [...node.knowledgeIds];
  if (node.subformIds) clone.subformIds = [...node.subformIds];
  if (node.children) clone.children = node.children.map(ch => copyNode(ch, ''));
  return clone;
}

/**
 * What an ITEM carries. A list, not a single value, because an item can hold a
 * knowledge atom AND a request form — and the filter has to be able to say so.
 */
function contentOf(node) {
  const out = [];
  if ((node.knowledgeIds || []).length) out.push('knowledge');
  if ((node.subformIds || []).length) out.push('form');
  return out.length ? out : ['none'];
}

/** Whether any asset record points at this item. */
function assetLinkOf(node, assets) {
  return (assets || []).some(a => (a.catalogItemIds || []).includes(node.id)) ? 'linked' : 'unlinked';
}

/**
 * Keep a node when it matches, or when any descendant does — and keep the whole
 * subtree of a node that matches the TEXT, because searching “Storefront” should
 * reveal what is under Storefront. The FILTERS are never relaxed that way: a node
 * hidden from customers stays hidden even when its parent matched the search.
 */
function filterTree(nodes, query, matchNode) {
  const q = query.trim().toLowerCase();
  const out = [];
  for (const n of nodes || []) {
    const textHit = !q || `${n.name} ${n.description || ''}`.toLowerCase().includes(q);
    const selfHit = textHit && matchNode(n);
    const children = filterTree(n.children, textHit ? '' : query, matchNode);
    if (selfHit || children.length) out.push(n.children ? { ...n, children } : n);
  }
  return out;
}

/** Course titles whose modules use this knowledge atom as a lesson. */
function coursesUsing(courses, knowledgeId) {
  const hits = [];
  for (const c of courses || []) {
    const used = (c.modules || []).some(m => (m.lessonIds || []).includes(knowledgeId));
    if (used) hits.push(c.title || c.name || c.id);
  }
  return hits;
}

function labelOf(record, fallback) {
  return record?.title || record?.name || record?.label || fallback;
}

/**
 * What an asset is CALLED. No asset carries a title, a name or a label, so
 * `labelOf` returned the raw id for every one of the 52 — a licence row read
 * `lic-figma` on both of its lines. A licence is its product, a unit is its
 * asset tag and the model it is an instance of, and both are spelled here the
 * way `Assets.jsx` spells them so a row means the same thing in both modules.
 */
function assetLabel(asset, models) {
  if (asset.kind === 'software') return asset.product || asset.id;
  const model = (models || []).find(m => m.id === asset.modelId);
  return [asset.assetTag, model ? `${model.manufacturer} ${model.name}` : null]
    .filter(Boolean).join(' · ') || asset.id;
}

/* ==================================================================== *
 * View
 * ==================================================================== */

/**
 * WHOSE CATALOG. One module, two readings of it.
 *
 * `#/catalog` and `#/catalog/node/<id>` are Northwind's own tree — the authoring
 * surface, unchanged. `#/catalog/release` is the push-down act over it.
 * `#/catalog/<orgId>/<nodeId>` is a CLIENT COMPANY's tree, resolved out of
 * Northwind's nodes plus the handful of fields that company overrode. There is
 * no second collection of nodes and no copy: see src/lib/inheritance.js.
 *
 * The scope is a route segment rather than a component flag so a company's
 * catalog is a URL somebody can send.
 */
export default function Catalog({ route }) {
  const liveRoute = useRoute();
  const r = route || liveRoute;
  const settings = useStore(s => s.settings);
  const self = settings?.selfOrgId || null;
  const scope = r.sub && r.sub !== 'node' && r.sub !== 'release' ? r.sub : self;
  return scope && self && scope !== self
    ? <CompanyCatalog key={scope} orgId={scope} nodeId={r.id} />
    : <OperatorCatalog route={r} />;
}

function OperatorCatalog({ route }) {
  const liveRoute = useRoute();
  const r = route || liveRoute;

  const catalog = useStore(s => s.catalog);
  const knowledge = useStore(s => s.knowledge);
  const subforms = useStore(s => s.subforms);
  const courses = useStore(s => s.courses);
  const assets = useStore(s => s.assets);
  // Hardware names itself through its model — the unit carries a tag and a
  // serial, never a product name.
  const assetModels = useStore(s => s.assetModels);
  const queues = useStore(s => s.queues);
  const directory = useStore(s => s.directory);
  // The company dimension. Read here so band 1's scope control and the release
  // act see the same rows the tree does.
  const organizations = useStore(s => s.organizations);
  const childNodes = useStore(s => s.childNodes);
  // The author owns what they create here. Read it from state rather than
  // spelling a person id into a view — those live in seed/ids.js.
  const currentUser = useStore(s => s.currentUser);

  /* One header state: the multi-select filter values and the in-page query.
   * There is no tray flag any more — the filter bar is always on screen, so a
   * filter can never be on while its control is hidden. */
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [expanded, setExpanded] = useState(() => new Set((catalog || []).map(p => p.id)));

  // TWO rename states, never one. Tree row and detail header edit the same
  // record but must not share a buffer — that was the v1 fight.
  const [editingNode, setEditingNode] = useState(null);        // { id, value } — tree
  const [editingNodeInPane, setEditingNodeInPane] = useState(null); // { id, value } — detail

  const [confirming, setConfirming] = useState(null);          // node pending delete
  const [importing, setImporting] = useState(null);            // { sourceId, targetId }
  const [attaching, setAttaching] = useState(null);            // { kind, itemId } — reference something that exists
  const [creating, setCreating] = useState(null);              // { kind, itemId } — author something new, here

  const selected = useMemo(() => {
    const hit = findNode(catalog, r.id);
    if (hit) return hit;
    const firstItem = flatten(catalog).find(x => x.node.type === 'item');
    return firstItem?.node || (catalog || [])[0] || null;
  }, [catalog, r.id]);

  const trail = useMemo(() => (selected ? findTrail(catalog, selected.id) || [] : []), [catalog, selected]);

  // Keep the selected node's ancestors open, so a deep link or a jump from
  // another module lands with the branch already unfolded.
  useEffect(() => {
    if (!trail.length) return;
    setExpanded(prev => {
      const next = new Set(prev);
      let changed = false;
      for (const n of trail.slice(0, -1)) if (!next.has(n.id)) { next.add(n.id); changed = true; }
      return changed ? next : prev;
    });
  }, [trail]);

  const select = useCallback((id) => navigate('catalog', 'node', id), []);

  const toggle = useCallback((id) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const rename = useCallback((id, value) => {
    const name = value.trim();
    if (!name) return;
    setCollection('catalog', list => updateNode(list, id, { name }));
  }, []);

  const patchNode = useCallback((id, patch) => {
    setCollection('catalog', list => updateNode(list, id, patch));
  }, []);

  /**
   * CREATE, then LINK — the v1 capability the rebuild dropped.
   *
   * The record is authored as a TOP-LEVEL draft in `knowledge` / `subforms`,
   * in exactly the shape the Knowledge and Forms modules produce, and the item
   * gets a reference to it. Nothing is nested and nothing is copied, so an atom
   * created here can be attached to four other items and taught as a lesson
   * tomorrow. Then hand the author to the editor: a draft with no body deflects
   * nothing, and the link is already saved either way.
   */
  const createAndLink = useCallback(({ kind, itemId, title, format }) => {
    const item = findNode(catalog, itemId);
    const name = (title || '').trim();
    if (!item || !name) return;

    if (kind === 'knowledge') {
      const id = uid('kb');
      const isGuide = format === 'guide';
      const base = {
        id,
        title: name,
        summary: 'No summary yet.',
        format: isGuide ? 'guide' : 'article',
        status: 'draft',
        audience: item.audience || 'internal',
        tags: [],
        ownerId: currentUser?.id || null,
        updatedAt: nowISO(),
        views: 0,
        helpfulYes: 0,
        helpfulNo: 0,
        objective: '',
        minutes: isGuide ? 4 : 5,
        prerequisiteIds: [],
        check: [],
      };
      addTo('knowledge', isGuide
        ? {
          ...base,
          slides: [{
            id: uid('sl'), type: 'text', heading: 'First screen', seconds: 5,
            caption: 'Say what the reader will be able to do by the end.',
          }],
        }
        : { ...base, body: '<p></p>' });
      patchNode(itemId, (n) => ({ knowledgeIds: [...(n.knowledgeIds || []), id] }));
      setCreating(null);
      navigate('knowledge', 'drafts', id);
      return;
    }

    const id = uid('sf');
    addTo('subforms', {
      id,
      name,
      description: '',
      audience: item.audience || 'internal',
      routing: {},
      fields: [],
      submitLabel: 'Submit request',
      confirmation: '',
      ownerId: currentUser?.id || null,
      updatedAt: nowISO(),
      submissions30d: 0,
      enabled: true,
    });
    patchNode(itemId, (n) => ({ subformIds: [...(n.subformIds || []), id] }));
    setCreating(null);
    navigate('forms', 'requests', id);
  }, [catalog, currentUser, patchNode]);

  const addChild = useCallback((parent) => {
    const type = CHILD_TYPE[parent.type];
    if (!type) return;
    const child = {
      id: uid(ID_PREFIX[type]),
      name: type === 'subcategory' ? 'New subcategory' : 'New item',
      type,
      audience: parent.audience || 'internal',
      /* Null, not the author: a child is OWNED BY ITS PARENT until someone says
         otherwise, and stamping the creator here would make every new node a
         local assignment and the inherited state unreachable. */
      ownerId: null,
      description: '',
      ...(type === 'subcategory' ? { children: [] } : { knowledgeIds: [], subformIds: [] }),
    };
    setCollection('catalog', list => addChildTo(list, parent.id, child));
    setExpanded(prev => new Set(prev).add(parent.id));
    select(child.id);
    setEditingNode({ id: child.id, value: child.name });
  }, [select]);

  const addProduct = useCallback(() => {
    const product = {
      id: uid(ID_PREFIX.product),
      name: 'New product',
      type: 'product',
      audience: 'internal',
      // A root has nothing to inherit from, so the author owns what they made.
      ownerId: currentUser?.id || null,
      description: '',
      children: [],
    };
    setCollection('catalog', list => [...(list || []), product]);
    setExpanded(prev => new Set(prev).add(product.id));
    select(product.id);
    setEditingNode({ id: product.id, value: product.name });
  }, [currentUser, select]);

  const removeSelected = useCallback((node) => {
    const parent = (findTrail(catalog, node.id) || []).slice(-2, -1)[0];
    setCollection('catalog', list => removeNode(list, node.id));
    setConfirming(null);
    if (selected && (selected.id === node.id || (findTrail([node], selected.id) || []).length)) {
      select(parent ? parent.id : '');
    }
  }, [catalog, selected, select]);

  const runCopy = useCallback((sourceId, targetId) => {
    const source = findNode(catalog, sourceId);
    if (!source || !targetId) return;
    const clone = copyNode(source);
    setCollection('catalog', list => addChildTo(list, targetId, clone));
    setExpanded(prev => new Set(prev).add(targetId));
    setImporting(null);
    select(clone.id);
  }, [catalog, select]);

  const activeFilters = Object.values(filters).reduce((n, v) => n + (v?.length || 0), 0);
  const clearFilters = () => { setFilters({}); setQuery(''); };

  /* Items are the leaves — the only nodes that carry content — so they are what
   * the subtitle counts, what the search names as its scope, and what every
   * option count is computed over. */
  const allItems = useMemo(
    () => flatten(catalog).filter(x => x.node.type === 'item').map(x => x.node),
    [catalog],
  );

  /**
   * Audience is asked of EVERY node; content and asset links are properties of
   * items alone. So while an item filter is set a branch never matches directly —
   * it survives only because a descendant item did, which is exactly what
   * filterTree does with its children.
   */
  const matchNode = useCallback((node) => {
    if (!passes(filters.audience, audienceValue(node))) return false;
    const itemFilters = (filters.content?.length || 0) + (filters.assets?.length || 0);
    if (node.type !== 'item') return itemFilters === 0;
    if (!passes(filters.content, contentOf(node))) return false;
    if (!passes(filters.assets, assetLinkOf(node, assets))) return false;
    return true;
  }, [filters, assets]);

  const visible = useMemo(() => filterTree(catalog, query, matchNode), [catalog, query, matchNode]);
  const shownItems = useMemo(
    () => flatten(visible).filter(x => x.node.type === 'item').length,
    [visible],
  );
  const searching = query.trim().length > 0;

  /* Counts are computed over the WHOLE catalog, not the filtered tree, so an
   * option tells you how many items exist rather than how many survive the
   * filters you have already set — the latter reads as options vanishing. */
  const FILTER_DEFS = useMemo(() => {
    const byAudience = optionCounts(allItems, audienceValue);
    const byContent = optionCounts(allItems, n => contentOf(n));
    const byAssets = optionCounts(allItems, n => assetLinkOf(n, assets));
    return [
      {
        id: 'audience', label: 'Audience', icon: Users,
        /* "Not set" is an option because it is a real state of the catalog and
         * the one an author has to clear before publishing. */
        options: [AUDIENCE.internal, AUDIENCE.external, AUDIENCE.both, AUDIENCE.unset].map(a => ({
          value: a.value, label: a.label, count: byAudience.get(a.value) || 0,
        })),
      },
      {
        id: 'content', label: 'Content', icon: BookOpen,
        options: [
          { value: 'knowledge', label: 'Has knowledge',      count: byContent.get('knowledge') || 0 },
          { value: 'form',      label: 'Has a request form', count: byContent.get('form') || 0 },
          { value: 'none',      label: 'Has neither',        count: byContent.get('none') || 0 },
        ],
      },
      {
        id: 'assets', label: 'Linked assets', icon: Monitor,
        options: [
          { value: 'linked',   label: 'Linked',   count: byAssets.get('linked') || 0 },
          { value: 'unlinked', label: 'Unlinked', count: byAssets.get('unlinked') || 0 },
        ],
      },
    ];
  }, [allItems, assets]);

  /* The one versioned product — the only branch a client company has ever been
   * given, and therefore the only one a release can be published from. */
  const releaseProduct = (catalog || []).find(p => p.version) || null;
  const releasing = r.sub === 'release' && !!releaseProduct;
  const selfOrg = (organizations || []).find(o => o.parentId === null) || null;

  /* The release, as a list of rows a person can search. Band 2 is permanent on
   * every module surface, so the publish act gets its own scoped search and its
   * own pill rather than a blank second band. */
  const releaseRows = useMemo(() => {
    if (!releaseProduct) return [];
    const to = latestVersion(releaseProduct);
    const changed = revisionsSince(releaseProduct, to - 1).map(rev => ({
      key: `${rev.nodeId}-${rev.field}`,
      kind: 'changed',
      name: rev.node.name,
      field: FIELD_LABELS[rev.field],
      value: rev.to,
      fieldKey: rev.field,
    }));
    const added = arrivalsSince(releaseProduct, to - 1).map(n => ({
      key: n.id, kind: 'new', name: n.name, field: null, value: n.description, fieldKey: null,
    }));
    return [...changed, ...added];
  }, [releaseProduct]);

  const RELEASE_FILTERS = useMemo(() => [{
    id: 'change', label: 'In this release', icon: GitBranch,
    options: [
      { value: 'changed', label: 'Changed', count: releaseRows.filter(x => x.kind === 'changed').length },
      { value: 'new', label: 'New', count: releaseRows.filter(x => x.kind === 'new').length },
    ],
  }], [releaseRows]);

  const shownRelease = useMemo(() => releaseRows.filter(x => {
    if (!passes(filters.change, x.kind)) return false;
    const q = query.trim().toLowerCase();
    return !q || `${x.name} ${x.field || ''}`.toLowerCase().includes(q);
  }), [releaseRows, filters, query]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        lead={
          <CompanyChip
            organizations={organizations || []}
            value={selfOrg?.id}
            onChange={(id) => navigate('catalog', id === selfOrg?.id ? 'node' : id, null)}
          />
        }
        icon={Package}
        module="catalog"
        accent="amber"
        title="Products & Services"
        /* The subtitle always tells the truth about what is on screen: the
         * resting label when nothing narrows the tree, "9 of 40 shown" when
         * something does. */
        subtitle={subsetLabel(
          shownItems,
          allItems.length,
          `${(catalog || []).length} products · ${allItems.length} items`,
        )}
        nav={releaseProduct ? (
          <SubTabs
            inline
            items={[
              { value: 'node', label: 'Tree' },
              { value: 'release', label: `${releaseProduct.name} v${latestVersion(releaseProduct)}` },
            ]}
            value={releasing ? 'release' : 'node'}
            onChange={(v) => navigate('catalog', v, null)}
          />
        ) : null}
        primary={releasing
          ? <Button variant="ghost" icon={ChevronRight} onClick={() => navigate('catalog', 'node', null)}>Back to the tree</Button>
          : <Button variant="grad" module="catalog" icon={Plus} onClick={addProduct}>New product</Button>}
        filterBar={releasing ? (
          <FilterBar
            accent="amber"
            filters={RELEASE_FILTERS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              <ScopedSearch
                value={query}
                onChange={setQuery}
                scope={`${releaseRows.length} rows in this release`}
                accent="amber"
              />
            }
          />
        ) : (
          <FilterBar
            accent="amber"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={clearFilters}
            search={
              /* Names its own scope, so it can never be mistaken for the global
               * field in the bar above. It filters the TREE, as it always has. */
              <ScopedSearch
                value={query}
                onChange={setQuery}
                scope={`${allItems.length} catalog items`}
                accent="amber"
              />
            }
          />
        )}
      />

      {releasing ? (
        <PageBody>
          <ReleaseView
            product={releaseProduct}
            organizations={organizations || []}
            childNodes={childNodes || []}
            currentUser={currentUser}
            rows={shownRelease}
            totalRows={releaseRows.length}
            onLeave={() => navigate('catalog', 'node', null)}
          />
        </PageBody>
      ) : (
      <div className="flex-1 flex overflow-hidden min-h-0">
        <TreePane
          nodes={visible}
          expanded={expanded}
          forceOpen={searching || activeFilters > 0}
          selectedId={selected?.id}
          onToggle={toggle}
          onSelect={select}
          onAddChild={addChild}
          onCopy={(node) => setImporting({ sourceId: node.id, targetId: '' })}
          onImportInto={(node) => setImporting({ sourceId: '', targetId: node.id })}
          onDelete={setConfirming}
          editing={editingNode}
          setEditing={setEditingNode}
          onRename={rename}
        />

        <PageBody className="@container">
          {selected ? (
            <NodeDetail
              node={selected}
              trail={trail}
              catalog={catalog}
              knowledge={knowledge}
              subforms={subforms}
              courses={courses}
              assets={assets}
              assetModels={assetModels}
              queues={queues}
              directory={directory}
              editingInPane={editingNodeInPane}
              setEditingInPane={setEditingNodeInPane}
              onRename={rename}
              onPatch={patchNode}
              onSelect={select}
              onAddChild={addChild}
              onCopy={(node) => setImporting({ sourceId: node.id, targetId: '' })}
              onImportInto={(node) => setImporting({ sourceId: '', targetId: node.id })}
              onDelete={setConfirming}
              onAttach={(kind, itemId) => setAttaching({ kind, itemId })}
              onCreate={(kind, itemId) => setCreating({ kind, itemId })}
            />
          ) : (
            <EmptyState
              icon={Package}
              title="The catalog is empty"
              action={<Button variant="grad" module="catalog" icon={Plus} onClick={addProduct}>New product</Button>}
            />
          )}
        </PageBody>
      </div>
      )}

      <ConfirmDelete
        open={!!confirming}
        name={confirming?.name || ''}
        kind={confirming ? NODE_KIND[confirming.type] : 'node'}
        cascadeNote={confirming ? cascadeNote(confirming) : ''}
        onCancel={() => setConfirming(null)}
        onConfirm={() => confirming && removeSelected(confirming)}
      />

      {importing && (
        <ImportModal
          catalog={catalog}
          initial={importing}
          onClose={() => setImporting(null)}
          onConfirm={runCopy}
        />
      )}

      {attaching && (
        <AttachModal
          kind={attaching.kind}
          item={findNode(catalog, attaching.itemId)}
          knowledge={knowledge}
          subforms={subforms}
          queues={queues}
          courses={courses}
          onClose={() => setAttaching(null)}
          onPatch={patchNode}
          onSwitchToCreate={(kind, itemId) => { setAttaching(null); setCreating({ kind, itemId }); }}
        />
      )}

      {creating && (
        <CreateModal
          kind={creating.kind}
          item={findNode(catalog, creating.itemId)}
          onClose={() => setCreating(null)}
          onCreate={createAndLink}
          onSwitchToAttach={(kind, itemId) => { setCreating(null); setAttaching({ kind, itemId }); }}
        />
      )}
    </div>
  );
}

function cascadeNote(node) {
  const { subcategories, items } = countTree(node);
  if (node.type === 'item') return '';
  const parts = [];
  if (subcategories) parts.push(`${subcategories} subcategor${subcategories === 1 ? 'y' : 'ies'}`);
  if (items) parts.push(`${items} item${items === 1 ? '' : 's'}`);
  return parts.length ? `This also deletes ${parts.join(' and ')} beneath it.` : '';
}

/* ==================================================================== *
 * Left pane — the tree
 * ==================================================================== */

function TreePane({
  nodes, expanded, forceOpen, selectedId, onToggle, onSelect,
  onAddChild, onCopy, onImportInto, onDelete, editing, setEditing, onRename,
}) {
  const { t } = useTheme();
  return (
    <aside className={cx('w-80 flex-shrink-0 flex flex-col overflow-hidden border-r', t.border, t.bgSidebar)}>
      {/* No second search box here: the header's scoped field is the one that
          filters this tree, so there is only ever one place to type. */}
      <div className="flex-1 overflow-auto p-2">
        {nodes.length === 0 ? (
          <EmptyState icon={Search} title="Nothing matches" hint="Clear the search, or a filter in the header." className="py-8" />
        ) : (
          nodes.map(node => (
            <TreeNode
              key={node.id}
              node={node}
              depth={0}
              expanded={expanded}
              forceOpen={forceOpen}
              selectedId={selectedId}
              onToggle={onToggle}
              onSelect={onSelect}
              onAddChild={onAddChild}
              onCopy={onCopy}
              onImportInto={onImportInto}
              onDelete={onDelete}
              editing={editing}
              setEditing={setEditing}
              onRename={onRename}
            />
          ))
        )}
      </div>
    </aside>
  );
}

function TreeNode({
  node, depth, expanded, forceOpen, selectedId, onToggle, onSelect,
  onAddChild, onCopy, onImportInto, onDelete, editing, setEditing, onRename,
}) {
  const { t, e, dark } = useTheme();
  const c = e(node.type);
  const Icon = NODE_ICON[node.type] || Circle;
  const hasChildren = !!(node.children && node.children.length);
  const open = forceOpen || expanded.has(node.id);
  const selected = selectedId === node.id;
  const isEditing = editing?.id === node.id;
  const aud = audienceMeta(node.audience);

  const commit = () => {
    if (editing?.id === node.id) onRename(node.id, editing.value);
    setEditing(null);
  };

  return (
    <div>
      {/* The selected node is the signature of this screen: v1 tinted it
          purple→amber with a purple border rather than washing it in the entity
          hue. The entity colour still speaks through the icon, so nothing is lost. */}
      <div
        onClick={() => onSelect(node.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(ev) => { if (ev.key === 'Enter') onSelect(node.id); }}
        className={cx('group/row flex items-center gap-1 rounded-lg pr-1 py-1 cursor-pointer border transition-colors',
          selected ? cx(tint('catalog', dark), t.text) : cx('border-transparent', t.bgHover))}
      >
        <button
          onClick={(ev) => { ev.stopPropagation(); if (hasChildren) onToggle(node.id); }}
          aria-label={hasChildren ? (open ? 'Collapse' : 'Expand') : undefined}
          className={cx('w-5 h-5 flex items-center justify-center flex-shrink-0 rounded', hasChildren ? t.textMuted : 'opacity-0 pointer-events-none')}
        >
          <ChevronRight size={ICON.sm} className={cx('transition-transform', open && 'rotate-90')} />
        </button>

        <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />

        {isEditing ? (
          <Input
            autoFocus
            accent="amber"
            value={editing.value}
            onChange={(ev) => setEditing({ id: node.id, value: ev.target.value })}
            onClick={(ev) => ev.stopPropagation()}
            onBlur={commit}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
              if (ev.key === 'Escape') { ev.preventDefault(); setEditing(null); }
            }}
            className="py-0.5 px-1.5 text-xs"
          />
        ) : (
          <>
            <span className={cx('flex-1 min-w-0 truncate text-sm', selected ? t.text : t.textSecondary)}>
              {node.name}
            </span>

            {node.popular && <Star size={ICON.xs} className={cx('flex-shrink-0', t.textMuted)} />}
            {node.audience === 'external' && <Globe size={ICON.xs} className={cx('flex-shrink-0', t.textMuted)} />}
            {node.audience === 'both' && <Users size={ICON.xs} className={cx('flex-shrink-0', t.textMuted)} />}
            {hasChildren && (
              <span className={cx('text-[10px] tabular-nums px-1.5 rounded-full flex-shrink-0',
                'group-hover/row:hidden group-focus-within/row:hidden', t.bgSubtle, t.textMuted)}
                title={`${node.children.length} ${node.type === 'product' ? 'subcategories' : 'items'}`}>
                {node.children.length}
              </span>
            )}

            {/* Hover cluster. Revealed on focus-within too, so the row's actions
                are reachable from the keyboard rather than mouse-only. */}
            <span className="hidden group-hover/row:flex group-focus-within/row:flex items-center gap-0.5 flex-shrink-0">
              <TreeAction icon={Pencil} label="Rename" onClick={() => setEditing({ id: node.id, value: node.name })} />
              {CHILD_TYPE[node.type] && (
                <TreeAction icon={Plus} label={`Add ${CHILD_TYPE[node.type]}`} onClick={() => onAddChild(node)} />
              )}
              {node.type === 'product' ? (
                <TreeAction icon={Copy} label="Import a subcategory into this product" onClick={() => onImportInto(node)} />
              ) : (
                <TreeAction icon={Copy} label="Copy into another parent" onClick={() => onCopy(node)} />
              )}
              <TreeAction icon={Trash2} label="Delete" accent="red" onClick={() => onDelete(node)} />
            </span>
          </>
        )}

        <span className="sr-only">{aud.label}</span>
      </div>

      {open && hasChildren && (
        <div className={cx('ml-[13px] pl-1.5 border-l', t.border)}>
          {node.children.map(child => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              forceOpen={forceOpen}
              selectedId={selectedId}
              onToggle={onToggle}
              onSelect={onSelect}
              onAddChild={onAddChild}
              onCopy={onCopy}
              onImportInto={onImportInto}
              onDelete={onDelete}
              editing={editing}
              setEditing={setEditing}
              onRename={onRename}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TreeAction({ icon, label, accent, onClick }) {
  return (
    <IconButton
      icon={icon}
      label={label}
      accent={accent}
      size={ICON.sm}
      className="p-1"
      onClick={(ev) => { ev.stopPropagation(); onClick(); }}
    />
  );
}

/* ==================================================================== *
 * Detail pane
 * ==================================================================== */

function NodeDetail(props) {
  const { node } = props;
  return node.type === 'item' ? <ItemDetail {...props} /> : <BranchDetail {...props} />;
}

function DetailHeader({ node, trail, onSelect, editingInPane, setEditingInPane, onRename, onCopy, onDelete, onPatch, extra }) {
  const { t, e } = useTheme();
  const c = e(node.type);
  const Icon = NODE_ICON[node.type] || Circle;
  const editing = editingInPane?.id === node.id;
  const [editingDesc, setEditingDesc] = useState(false);
  const [draftDesc, setDraftDesc] = useState('');

  const commitDesc = () => {
    onPatch(node.id, { description: draftDesc.trim() });
    setEditingDesc(false);
  };

  const commit = () => {
    if (editingInPane?.id === node.id) onRename(node.id, editingInPane.value);
    setEditingInPane(null);
  };

  return (
    <Card className={cx(DENSITY.cardPad, 'mb-3')}>
      <Breadcrumbs
        items={trail.map(n => ({ id: n.id, name: n.name }))}
        onNavigate={(item) => onSelect(item.id)}
        className="mb-2"
      />
      <div className="flex items-start gap-3">
        <IconTile icon={Icon} accent={entityHue(node.type)} />
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="flex items-center gap-2">
              <Input
                autoFocus
                accent={entityHue(node.type)}
                value={editingInPane.value}
                onChange={(ev) => setEditingInPane({ id: node.id, value: ev.target.value })}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
                  if (ev.key === 'Escape') { ev.preventDefault(); setEditingInPane(null); }
                }}
                className="py-1"
              />
              <IconButton icon={Check} label="Save name" accent="emerald" onClick={commit} />
              <IconButton icon={X} label="Cancel rename" onClick={() => setEditingInPane(null)} />
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <h3 className={cx('text-base font-semibold truncate', t.text)}>{node.name}</h3>
              <IconButton icon={Pencil} label="Rename" onClick={() => setEditingInPane({ id: node.id, value: node.name })} />
            </div>
          )}
          <div className="flex items-center gap-2 flex-wrap mt-1.5">
            <EntityTag kind={node.type} />
            {/* Audience is a THREE-WAY CHOICE, not a fact, so it is a control —
                and at 30px it belongs on the identity row rather than in a panel
                of its own the height of a card. And no fallback value: a node
                that declares no audience shows NO tile selected, because a
                control saying Internal without a write is the editor asserting
                something the record does not say. */}
            <SubTabs
              inline
              value={node.audience || null}
              onChange={(value) => onPatch(node.id, { audience: value })}
              items={AUDIENCE_TILES.map(x => ({ value: x.value, label: x.label, icon: x.icon, accent: x.accent }))}
            />
            {node.popular && <Chip accent="amber" icon={Star}>Popular</Chip>}
            {node.fulfillment && <Chip accent="gray" icon={Clock}>{node.fulfillment}</Chip>}
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {node.type !== 'product' && <IconButton icon={Copy} label="Copy into another parent" onClick={() => onCopy(node)} />}
          <IconButton icon={Trash2} label="Delete" accent="red" onClick={() => onDelete(node)} />
        </div>
      </div>
      {/* The description used to be read-only prose baked into the seed, which
          made it un-editable by the person whose catalog it is. Every node type
          — product, subcategory and item — gets the same click-to-edit field. */}
      {editingDesc ? (
        <div className="mt-2 flex items-start gap-2">
          <Textarea
            autoFocus
            rows={2}
            accent={entityHue(node.type)}
            value={draftDesc}
            onChange={(ev) => setDraftDesc(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Escape') { ev.preventDefault(); setEditingDesc(false); }
              if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); commitDesc(); }
            }}
            placeholder="Describe this node in a sentence…"
          />
          <IconButton icon={Check} label="Save description" accent="emerald" onClick={commitDesc} />
          <IconButton icon={X} label="Cancel" onClick={() => setEditingDesc(false)} />
        </div>
      ) : (
        <button
          onClick={() => { setDraftDesc(node.description || ''); setEditingDesc(true); }}
          className={cx('mt-2 w-full text-left text-sm rounded px-1 -mx-1 py-0.5', t.bgHover,
            node.description ? t.textSecondary : t.textMuted)}
          title="Edit description"
        >
          {node.description || 'Add a description…'}
        </button>
      )}
      {extra}
    </Card>
  );
}

/* ------------------------------------------------------------------ *
 * Product / subcategory
 * ------------------------------------------------------------------ */

function BranchDetail({
  node, trail, catalog, knowledge, subforms, directory, onSelect, onAddChild, onCopy,
  onImportInto, onDelete, editingInPane, setEditingInPane, onRename, onPatch,
}) {
  const { t } = useTheme();
  const childType = CHILD_TYPE[node.type];
  const counts = countTree(node);
  const refs = collectRefs(node);
  const owned = ownerOf(trail);
  const owner = (directory || []).find(p => p.id === owned.id);

  return (
    <>
      <DetailHeader
        node={node} trail={trail} onSelect={onSelect}
        editingInPane={editingInPane} setEditingInPane={setEditingInPane}
        onRename={onRename} onCopy={onCopy} onDelete={onDelete} onPatch={onPatch}
        extra={
          <div className="flex items-center gap-2 flex-wrap mt-3">
            <Stat label={node.type === 'product' ? 'subcategories' : 'items'}
              value={node.type === 'product' ? counts.subcategories : counts.items}
              accent={node.type === 'product' ? 'purple' : 'emerald'}
              icon={node.type === 'product' ? Layers : Circle} />
            {node.type === 'product' && <Stat label="items" value={counts.items} accent="emerald" icon={Circle} />}
            <Stat label="knowledge atoms" value={refs.knowledge.size} accent="blue" icon={BookOpen} />
            <Stat label="request forms" value={refs.subforms.size} accent="purple" icon={FileQuestion} />
            {refs.gaps > 0 && <Stat label="items with no knowledge" value={refs.gaps} accent="amber" icon={AlertCircle} />}
            {/* Muted, and named as the parent's, while it is inherited — the
                pill has to say where the name came from or a whole branch reads
                as individually assigned. */}
            {owner && (
              <span className={cx('flex items-center gap-2 px-3 py-2 rounded-xl border', t.bgCard, t.borderLight)}>
                <Avatar name={owner.name} size="sm" />
                <span className={cx('text-xs', t.textMuted)}>owner</span>
                <span className={cx('text-sm', owned.from ? t.textMuted : t.text)}>{owner.name}</span>
                {owned.from && <span className={cx('text-xs', t.textMuted)}>via {owned.from.name}</span>}
              </span>
            )}
          </div>
        }
      />

      <div className="space-y-3">

        <Panel
          icon={childType === 'subcategory' ? Layers : Circle}
          accent={childType === 'subcategory' ? 'purple' : 'emerald'}
          title={childType === 'subcategory' ? 'Subcategories' : 'Items'}
          subtitle={
            childType === 'subcategory'
              ? `${(node.children || []).length} under this product`
              : `${(node.children || []).length} under this subcategory`
          }
          action={<Button variant="soft" accent={childType === 'subcategory' ? 'purple' : 'emerald'} size="sm" icon={Plus} onClick={() => onAddChild(node)}>
            Add {childType}
          </Button>}
        >
          {(node.children || []).length === 0 ? (
            <EmptyState
              icon={childType === 'subcategory' ? Layers : Circle}
              title={`No ${childType === 'subcategory' ? 'subcategories' : 'items'} yet`}
              className="py-8"
            />
          ) : (
            <div className={cx('divide-y px-4', t.divideSoft)}>
              {node.children.map(child => (
                <ChildRow key={child.id} node={child} knowledge={knowledge} subforms={subforms} onSelect={onSelect} />
              ))}
            </div>
          )}
        </Panel>

        <Panel
          icon={Copy}
          accent="amber"
          title="Import from elsewhere in the catalog"
          subtitle={`Copy an existing ${childType} into ${node.name}`}
          action={<Button variant="soft" accent="amber" size="sm" icon={Copy} onClick={() => onImportInto(node)}>Import</Button>}
        />
      </div>
    </>
  );
}

function ChildRow({ node, knowledge, subforms, onSelect }) {
  const { t, e } = useTheme();
  const c = e(node.type);
  const Icon = NODE_ICON[node.type] || Circle;
  const aud = audienceMeta(node.audience);
  const kb = (node.knowledgeIds || []).map(id => (knowledge || []).find(k => k.id === id)).filter(Boolean);
  const sf = (node.subformIds || []).map(id => (subforms || []).find(s => s.id === id)).filter(Boolean);

  return (
    <div
      onClick={() => onSelect(node.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(ev) => { if (ev.key === 'Enter') onSelect(node.id); }}
      className={cx('flex items-center gap-3 cursor-pointer', DENSITY.rowPad, t.bgHover)}
    >
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
      <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{node.name}</p>
        {node.description && <p className={cx('text-xs truncate', t.textMuted)}>{node.description}</p>}
      </div>
      <div className="hidden @md:flex items-center gap-1.5 flex-shrink-0">
        {node.type === 'item' ? (
          <>
            <ChipGroup accent="blue" icon={BookOpen} max={1} items={kb} render={(k) => labelOf(k, k.id)}
              empty={<Chip accent="amber" icon={AlertCircle}>No knowledge</Chip>} />
            <ChipGroup accent="purple" icon={FileQuestion} max={1} items={sf} render={(s) => labelOf(s, s.id)}
              empty={<Chip accent="gray">No form</Chip>} />
          </>
        ) : (
          // Values, not a count: the item names themselves, with an overflow badge.
          <ChipGroup accent="emerald" icon={Circle} max={1} items={node.children || []}
            render={(n) => n.name} empty={<Chip accent="gray">No items</Chip>} />
        )}
        <Chip accent={aud.hue} icon={aud.icon}>{aud.label}</Chip>
      </div>
      <ChevronRight size={ICON.base} className={cx(t.textMuted, 'flex-shrink-0')} />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Item — the only node type with content
 * ------------------------------------------------------------------ */

/**
 * The two verbs of the content panels, always both, always labelled.
 *
 * CREATE is the primary: the admin is looking at the gap right now and should
 * be able to fill it without leaving. ATTACH sits next to it at full weight —
 * demote it and the catalog quietly stops being reusable, because every author
 * takes the path of least resistance and re-writes “Password reset” per item.
 */
function ContentActions({ kind, itemId, onCreate, onAttach }) {
  const hue = entityHue(kind === 'knowledge' ? 'article' : 'subform');
  return (
    <div className="flex items-center gap-2 flex-shrink-0">
      <Button variant="soft" accent={hue} size="sm" icon={Link2} onClick={() => onAttach(kind, itemId)}>
        Attach existing
      </Button>
      <Button variant="solid" accent={hue} size="sm" icon={Plus} onClick={() => onCreate(kind, itemId)}>
        Create new
      </Button>
    </div>
  );
}

function ItemDetail({
  node, trail, knowledge, subforms, courses, assets, assetModels, queues, onSelect, onCopy,
  onDelete, onAttach, onCreate, editingInPane, setEditingInPane, onRename, onPatch,
}) {
  const { t } = useTheme();

  const atoms = (node.knowledgeIds || []).map(id => ({ id, record: (knowledge || []).find(k => k.id === id) }));
  const forms = (node.subformIds || []).map(id => ({ id, record: (subforms || []).find(s => s.id === id) }));
  const linkedAssets = (assets || []).filter(a => (a.catalogItemIds || []).includes(node.id));
  const unrouted = forms.filter(f => f.record && !f.record.routing?.queueId);
  const generalQueue = (queues || []).find(q => q.id === Q.GENERAL);

  const detach = (kind, id) => {
    const key = kind === 'knowledge' ? 'knowledgeIds' : 'subformIds';
    onPatch(node.id, (n) => ({ [key]: (n[key] || []).filter(x => x !== id) }));
  };

  return (
    <>
      <DetailHeader
        node={node} trail={trail} onSelect={onSelect}
        editingInPane={editingInPane} setEditingInPane={setEditingInPane}
        onRename={onRename} onCopy={onCopy} onDelete={onDelete} onPatch={onPatch}
      />

      <div className="space-y-3">

        {/* ---------- Knowledge ---------- */}
        <Panel
          icon={BookOpen}
          accent="blue"
          title="Knowledge"
          subtitle={`${atoms.length} atom${atoms.length === 1 ? '' : 's'} attached`}
          action={<ContentActions kind="knowledge" itemId={node.id} onCreate={onCreate} onAttach={onAttach} />}
        >
          {atoms.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No knowledge attached"
              action={<ContentActions kind="knowledge" itemId={node.id} onCreate={onCreate} onAttach={onAttach} />}
              className="py-8"
            />
          ) : (
            <div className={cx('divide-y px-4', t.divideSoft)}>
              {atoms.map(({ id, record }) => (
                <KnowledgeRow key={id} id={id} record={record} courses={courses} onDetach={() => detach('knowledge', id)} />
              ))}
            </div>
          )}
        </Panel>

        {/* ---------- Request forms ---------- */}
        <Panel
          icon={FileQuestion}
          accent="purple"
          title="Request forms"
          subtitle={`${forms.length} intake${forms.length === 1 ? '' : 's'} attached`}
          action={<ContentActions kind="subform" itemId={node.id} onCreate={onCreate} onAttach={onAttach} />}
        >
          <div className="space-y-0">
            {unrouted.length > 0 && (
              <div className={cx(DENSITY.cardPad, 'pb-0')}>
                <Banner
                  accent="amber"
                  icon={AlertCircle}
                  title={unrouted.length === 1 ? 'One form has no routing rule' : `${unrouted.length} forms have no routing rule`}
                >
                  Tickets land in <strong className={t.text}>{labelOf(generalQueue, 'General')}</strong>.
                </Banner>
              </div>
            )}
            {forms.length === 0 ? (
              <EmptyState
                icon={FileQuestion}
                title="No request form on this item"
                action={<ContentActions kind="subform" itemId={node.id} onCreate={onCreate} onAttach={onAttach} />}
                className="py-8"
              />
            ) : (
              <div className={cx('divide-y px-4', t.divideSoft)}>
                {forms.map(({ id, record }) => (
                  <SubformRow key={id} id={id} record={record} queues={queues} onDetach={() => detach('subform', id)} />
                ))}
              </div>
            )}
          </div>
        </Panel>

        {/* ---------- Linked assets ---------- */}
        <Panel
          icon={Monitor}
          accent="cyan"
          title="Linked assets"
          subtitle={`${linkedAssets.length} asset record${linkedAssets.length === 1 ? '' : 's'} point at this item`}
        >
          {linkedAssets.length === 0 ? (
            <div className={DENSITY.cardPad}>
              <p className={cx('text-xs', t.textMuted)}>
                Links are edited on the asset record, in the Assets module.
              </p>
            </div>
          ) : (
            <div className={cx('divide-y px-4', t.divideSoft)}>
              {linkedAssets.map(asset => <AssetRow key={asset.id} asset={asset} models={assetModels} />)}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

function KnowledgeRow({ id, record, courses, onDetach }) {
  const { t, a } = useTheme();
  const missing = !record;
  const format = record?.format === 'guide' ? 'guide' : 'article';
  const hue = entityHue(format);
  const c = a(hue);
  const Icon = format === 'guide' ? LayoutGrid : BookOpen;
  const usedIn = missing ? [] : coursesUsing(courses, id);

  return (
    /* The row OPENS THE ATOM. It used to be an inert div, so the one thing an
       author wants from this list — go and look at the thing — was the one
       thing it did not do. Detach stays a separate control beside it, because
       a button cannot nest a button. */
    <div className={cx('group flex items-center gap-3', DENSITY.rowPad, t.bgHover)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', missing ? a('red').rail : c.rail)} />
      <button
        onClick={() => !missing && navigate('knowledge', null, id)}
        disabled={missing}
        title={missing ? undefined : `Open ${labelOf(record, id)}`}
        className={cx('flex-1 flex items-center gap-3 min-w-0 text-left',
          missing ? 'cursor-default' : 'cursor-pointer')}
      >
      <Icon size={ICON.base} className={cx(missing ? a('red').fg : c.fg, 'flex-shrink-0')} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{labelOf(record, id)}</p>
        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
          {missing ? (
            <Chip accent="red" icon={AlertCircle}>Atom not found</Chip>
          ) : (
            <>
              <Chip accent={hue} icon={Icon}>{ENTITIES[format]?.label || format}</Chip>
              {record.status && <StatusPill status={record.status} />}
              {record.minutes ? <Chip accent="gray" icon={Clock}>{record.minutes} min</Chip> : null}
              {/* The product thesis, made visible where the author works: this atom is
                  not only a help article, it is teaching someone a job right now.
                  Course TITLES, never "used in 3 courses" — chips carry values. */}
              <ChipGroup accent="indigo" icon={GraduationCap} max={2} items={usedIn} render={(x) => x} />
            </>
          )}
        </div>
      </div>
      </button>
      {/* The chevron stays muted. An accent-on-hover would have to be built as
          `'group-hover:' + c.fg`, and a class assembled at runtime is invisible
          to Tailwind's scanner — the row's hover band is the affordance. */}
      {!missing && <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />}
      <IconButton icon={X} label="Detach from this item" onClick={onDetach} />
    </div>
  );
}

function SubformRow({ id, record, queues, onDetach }) {
  const { t, a } = useTheme();
  const missing = !record;
  const c = a(entityHue('subform'));
  const queueId = record?.routing?.queueId;
  const queue = (queues || []).find(q => q.id === queueId);
  const fieldCount = (record?.fields || []).length;

  return (
    <div className={cx('flex items-center gap-3', DENSITY.rowPad)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', missing ? a('red').rail : c.rail)} />
      <FileQuestion size={ICON.base} className={cx(missing ? a('red').fg : c.fg, 'flex-shrink-0')} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{labelOf(record, id)}</p>
        <p className={cx('text-xs truncate', t.textMuted)}>
          {missing ? id : (record.description || `${fieldCount} field${fieldCount === 1 ? '' : 's'}`)}
        </p>
      </div>
      {missing ? (
        <Chip accent="red" icon={AlertCircle}>Form not found</Chip>
      ) : queueId ? (
        // A queue owns its hue (rules.js) — borrow it so the colour means the same
        // thing here as it does in Business Rules and the workspace.
        <Chip accent={queue?.hue || entityHue('queue')} icon={Inbox}
          title={`Routes to ${labelOf(queue, queueId)}`}>{labelOf(queue, queueId)}</Chip>
      ) : (
        <Chip accent="amber" icon={AlertCircle} title="No routing rule — tickets fall to the General queue">
          General (unrouted)
        </Chip>
      )}
      <IconButton icon={X} label="Detach from this item" onClick={onDetach} />
    </div>
  );
}

function AssetRow({ asset, models }) {
  const { t, e } = useTheme();
  const kind = asset.kind === 'software' ? 'software' : 'hardware';
  const c = e(kind);
  const Icon = kind === 'software' ? Key : Monitor;
  const label = assetLabel(asset, models);
  const sub = kind === 'software'
    ? [asset.vendor, asset.version].filter(Boolean).join(' · ')
    : asset.serial ? `S/N ${asset.serial}` : '';

  return (
    /* The row OPENS THE UNIT, the same way KnowledgeRow opens the atom — the
       estate is the other half of what this item means, and an inert row made
       the panel a list of ids to go and look up by hand. */
    <div className={cx('group flex items-center gap-3', DENSITY.rowPad, t.bgHover)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
      <button
        onClick={() => navigate('assets', kind, asset.id)}
        title={`Open ${label}`}
        className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
      >
      <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{label}</p>
        <p className={cx('text-xs truncate', t.textMuted)}>{sub || asset.id}</p>
      </div>
      </button>
      {asset.status && <StatusPill status={asset.status} />}
      <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />
    </div>
  );
}
/* ==================================================================== *
 * Import / copy
 * ==================================================================== */

function ImportModal({ catalog, initial, onClose, onConfirm }) {
  const { t } = useTheme();
  const [sourceId, setSourceId] = useState(initial.sourceId || '');
  const [targetId, setTargetId] = useState(initial.targetId || '');

  const flat = useMemo(() => flatten(catalog), [catalog]);
  const pathOf = useCallback((id) => (findTrail(catalog, id) || []).map(n => n.name).join(' › '), [catalog]);

  const source = sourceId ? findNode(catalog, sourceId) : null;
  const target = targetId ? findNode(catalog, targetId) : null;

  // Gate by entity type rather than showing a disabled control: a subcategory
  // can only land in a product, an item only in a subcategory.
  const sourceOptions = flat
    .filter(x => x.node.type === 'subcategory' || x.node.type === 'item')
    .filter(x => (!target ? true : target.type === 'product' ? x.node.type === 'subcategory' : x.node.type === 'item'))
    .map(x => ({ value: x.node.id, label: `${x.node.type === 'item' ? '·' : '›'} ${pathOf(x.node.id)}` }));

  const targetOptions = flat
    .filter(x => (!source ? x.node.type !== 'item' : source.type === 'item' ? x.node.type === 'subcategory' : x.node.type === 'product'))
    .map(x => ({ value: x.node.id, label: pathOf(x.node.id) }));

  const counts = source ? countTree(source) : null;
  const refs = source ? collectRefs(source) : null;
  const ready = !!source && !!target;

  return (
    <Modal
      open
      onClose={onClose}
      accent="amber"
      icon={Copy}
      size="modalMd"
      title="Import a copy"
      subtitle="Deep-copy a subcategory or item into another parent"
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            {ready ? `“${source.name} (Copy)” will be created under ${target.name}` : 'Pick what to copy and where it lands'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="solid" accent="amber" icon={Copy} disabled={!ready} onClick={() => onConfirm(sourceId, targetId)}>
              Create copy
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Copy this" required hint="Products cannot be copied.">
          <Select
            accent="amber"
            value={sourceId}
            onChange={(ev) => setSourceId(ev.target.value)}
            placeholder="Choose a subcategory or item…"
            options={sourceOptions}
          />
        </Field>

        <Field
          label="Into this parent"
          required
          hint={source
            ? (source.type === 'item' ? 'Items live under subcategories.' : 'Subcategories live under products.')
            : 'Pick a source first.'}
        >
          <Select
            accent="amber"
            value={targetId}
            onChange={(ev) => setTargetId(ev.target.value)}
            placeholder="Choose a destination…"
            options={targetOptions}
          />
        </Field>

        {source && (
          <Card className={cx(DENSITY.cardPad, 'space-y-2')}>
            <GroupLabel>What gets created</GroupLabel>
            <div className="flex items-center gap-2 flex-wrap">
              <Chip accent={entityHue(source.type)} icon={NODE_ICON[source.type]}>{source.name} (Copy)</Chip>
            </div>
            {/* Counts live in Stat tiles; chips are reserved for values. */}
            <div className="flex items-center gap-2 flex-wrap">
              {counts.subcategories > 0 && <Stat label="subcategories" value={counts.subcategories} accent="purple" icon={Layers} />}
              {counts.items > 0 && <Stat label="items" value={counts.items} accent="emerald" icon={Circle} />}
              <Stat label="atoms referenced" value={refs.knowledge.size} accent="blue" icon={BookOpen} />
              <Stat label="forms referenced" value={refs.subforms.size} accent="purple" icon={FileQuestion} />
            </div>
          </Card>
        )}
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * Create new knowledge / request form — in place, without leaving
 *
 * The counterpart to AttachModal, and deliberately small: a title (plus a
 * format, for knowledge) is enough to make the record real and link it. The
 * body, the fields and the routing are authored in the editor this hands you
 * to. Everything created here is a TOP-LEVEL record — the item only gets a
 * reference — so it can be attached elsewhere and taught as a lesson later.
 * ==================================================================== */

function CreateModal({ kind, item, onClose, onCreate, onSwitchToAttach }) {
  const { t } = useTheme();
  const isKnowledge = kind === 'knowledge';
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState('article');

  const meta = formatMeta(format);
  const hue = isKnowledge ? meta.hue : entityHue('subform');
  const ready = title.trim().length > 0;

  const submit = () => {
    if (!ready || !item) return;
    onCreate({ kind, itemId: item.id, title, format });
  };

  if (!item) return null;

  return (
    <Modal
      open
      onClose={onClose}
      accent={hue}
      icon={isKnowledge ? meta.icon : FileQuestion}
      size="modalMd"
      title={isKnowledge ? 'Create knowledge here' : 'Create a request form here'}
      subtitle={`Linked to ${item.name}`}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            {isKnowledge
              ? 'Created as a draft, then opened in the knowledge editor.'
              : 'Created unrouted, then opened in the form builder.'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="solid" accent={hue} icon={Plus} disabled={!ready} onClick={submit}>
              {isKnowledge ? `Create ${meta.label.toLowerCase()}` : 'Create form'}
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        {isKnowledge && (
          <Field label="Format">
            <TileGroup value={format} onChange={setFormat} options={FORMAT_TILES} columns={2} />
          </Field>
        )}

        <Field label={isKnowledge ? 'Title' : 'Form name'} required>
          <Input
            autoFocus
            accent={hue}
            value={title}
            placeholder={isKnowledge ? `e.g. How to use ${item.name}` : `e.g. Report a problem with ${item.name}`}
            onChange={(ev) => setTitle(ev.target.value)}
            onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submit(); } }}
          />
        </Field>

        <Card className={cx(DENSITY.cardPad, 'flex items-center gap-3 flex-wrap')}>
          <div className="flex-1 min-w-0">
            <GroupLabel>Already written somewhere?</GroupLabel>
          </div>
          <Button
            variant="soft"
            accent={hue}
            size="sm"
            icon={Link2}
            onClick={() => onSwitchToAttach(kind, item.id)}
          >
            Attach existing
          </Button>
        </Card>
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * Attach existing knowledge / request form
 * ==================================================================== */

function AttachModal({ kind, item, knowledge, subforms, queues, courses, onClose, onPatch, onSwitchToCreate }) {
  const { t } = useTheme();
  const [query, setQuery] = useState('');
  const isKnowledge = kind === 'knowledge';
  const key = isKnowledge ? 'knowledgeIds' : 'subformIds';
  const pool = (isKnowledge ? knowledge : subforms) || [];
  const attached = new Set(item?.[key] || []);

  const q = query.trim().toLowerCase();
  const results = pool.filter(rec => {
    if (!q) return true;
    const text = `${labelOf(rec, rec.id)} ${rec.summary || rec.description || ''} ${(rec.tags || []).join(' ')}`.toLowerCase();
    return text.includes(q);
  });

  const toggle = (id) => {
    onPatch(item.id, (n) => {
      const list = n[key] || [];
      return { [key]: list.includes(id) ? list.filter(x => x !== id) : [...list, id] };
    });
  };

  if (!item) return null;

  return (
    <Modal
      open
      onClose={onClose}
      accent={isKnowledge ? 'blue' : 'purple'}
      icon={isKnowledge ? BookOpen : FileQuestion}
      size="modalLg"
      title={isKnowledge ? 'Attach knowledge' : 'Attach a request form'}
      subtitle={`${item.name} · ${attached.size} attached`}
      footer={
        <>
          <span className={cx('text-xs', t.textMuted)}>
            Attaching creates a reference. Nothing is copied.
          </span>
          <div className="flex gap-2">
            <Button variant="soft" accent={isKnowledge ? 'blue' : 'purple'} icon={Plus}
              onClick={() => onSwitchToCreate(kind, item.id)}>
              Create new instead
            </Button>
            <Button variant="solid" accent={isKnowledge ? 'blue' : 'purple'} icon={Check} onClick={onClose}>Done</Button>
          </div>
        </>
      }
    >
      <div className="space-y-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          accent={isKnowledge ? 'blue' : 'purple'}
          placeholder={isKnowledge ? 'Search articles and guides…' : 'Search request forms…'}
        />

        {results.length === 0 ? (
          <EmptyState
            icon={isKnowledge ? BookOpen : FileQuestion}
            title={pool.length ? 'Nothing matches' : `No ${isKnowledge ? 'knowledge atoms' : 'request forms'} exist yet`}
            hint={pool.length ? 'Try a shorter search.' : undefined}
            action={
              <Button variant="solid" accent={isKnowledge ? 'blue' : 'purple'} size="sm" icon={Plus}
                onClick={() => onSwitchToCreate(kind, item.id)}>
                Create new
              </Button>
            }
            className="py-8"
          />
        ) : (
          <div className={DENSITY.rowGap}>
            {results.map(rec => (
              <AttachRow
                key={rec.id}
                record={rec}
                isKnowledge={isKnowledge}
                attached={attached.has(rec.id)}
                queues={queues}
                courses={courses}
                onToggle={() => toggle(rec.id)}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

function AttachRow({ record, isKnowledge, attached, queues, courses, onToggle }) {
  const { t, a } = useTheme();
  const format = record.format === 'guide' ? 'guide' : 'article';
  const hue = entityHue(isKnowledge ? format : 'subform');
  const c = a(hue);
  const Icon = isKnowledge ? (format === 'guide' ? LayoutGrid : BookOpen) : FileQuestion;
  const queue = isKnowledge ? null : (queues || []).find(q => q.id === record.routing?.queueId);
  const usedIn = isKnowledge ? coursesUsing(courses, record.id) : [];

  return (
    <div
      onClick={onToggle}
      role="button"
      tabIndex={0}
      onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onToggle(); } }}
      className={cx('flex items-center gap-3 rounded-lg border cursor-pointer transition-colors', DENSITY.rowPad,
        attached ? cx(c.soft, c.borderStrong) : cx(t.bgCard, t.borderLight, t.bgHover))}
    >
      <span className={cx('w-4 h-4 rounded border flex items-center justify-center flex-shrink-0',
        attached ? cx(c.solid, 'border-transparent') : cx(t.bgInput, t.borderLight))}>
        {attached && <Check size={ICON.xs} className="text-white" />}
      </span>
      <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />
      <div className="flex-1 min-w-0">
        <p className={cx('text-sm font-medium truncate', t.text)}>{labelOf(record, record.id)}</p>
        <p className={cx('text-xs truncate', t.textMuted)}>
          {record.summary || record.description || record.id}
        </p>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {isKnowledge ? (
          <>
            {record.status && <StatusPill status={record.status} />}
            <ChipGroup accent="indigo" icon={GraduationCap} max={1} items={usedIn} render={(x) => x} />
          </>
        ) : (
          queue
            ? <Chip accent={queue.hue || entityHue('queue')} icon={Inbox}>{labelOf(queue, queue.id)}</Chip>
            : <Chip accent="amber" icon={AlertCircle}>General (unrouted)</Chip>
        )}
      </div>
    </div>
  );
}

/* ==================================================================== *
 * THE COMPANY DIMENSION — push-down, inheritance and lineage
 *
 * Everything below this line answers one question: what does a CLIENT
 * company's copy of Northwind's catalog look like, given that there is no copy?
 *
 * RULE 0, RESTATED WHERE IT IS ENFORCED. What pushes down is the PLACEMENT — a
 * node's name, description, audience, ordering and which atoms and intake form
 * it points at. `knowledge` and `subforms` never fork. Halcyon Clinical's own
 * local item cites Northwind's article; the library is 31 rows before it and 31
 * rows after it, and the card says so out loud in a block it cannot hide.
 *
 * THE CHILD STORES ONLY WHAT IT OVERRODE. Three fields on the node it has
 * customised most; the other eight read through live. That is why Northwind's
 * seven-change release costs Halcyon one decision instead of seven, and it is
 * the number the card leads with.
 *
 * THE FIVE TAGS PARTITION THE TREE, and they render in ONE tree at ONE address.
 * Customising a node never moves its breadcrumb: the resolved row keeps the
 * parent's id, so a ticket that stored `catalogItemId` last year still resolves.
 * The rail says where a row came from; the chip says what state it is in. They
 * are different questions and they get different marks.
 * ==================================================================== */

/** The rail colour for a provenance tag. Where it came from, never what state it is in. */
function railAccent(tag) {
  return tag === 'local' ? 'emerald' : tag === 'detached' ? 'gray' : 'slate';
}

/**
 * A date the way every stamp in this module prints it.
 *
 * A bare `YYYY-MM-DD` is parsed by `new Date()` as UTC MIDNIGHT, which in
 * Chicago renders as the day before — a grant dated 11 Apr 2023 printed as
 * 10 Apr. Date-only strings are calendar days and are split by hand.
 */
function stampDate(iso) {
  if (!iso) return '';
  const str = String(iso);
  const [datePart, timePart] = str.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return str;
  const day = new Date(y, m - 1, d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!timePart || timePart.startsWith('00:00')) return day;
  return `${day} ${timePart.slice(0, 5)}`;
}

/** A company reads as its own monogram in its own hue, never a hashed one. */
function CompanyMark({ org, className }) {
  const { t, a } = useTheme();
  const c = a(org?.hue || 'slate');
  return (
    <span className={cx('w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-semibold flex-shrink-0',
      c.softStrong, c.fgOnSoft, className)}>
      {org?.abbr || (org?.name || '?').slice(0, 2).toUpperCase()}
    </span>
  );
}

/** The breadcrumb IS the address, so it is built once and read everywhere. */
function addressOf(trail) {
  return trail.map(n => n.name).join(' › ');
}

/** A field value, rendered as a person reads it rather than as it is stored. */
function fieldText(field, value, knowledge, subforms) {
  if (value === null || value === undefined || value === '') return 'Not set';
  if (field === 'knowledgeIds') {
    const names = (value || []).map(id => (knowledge || []).find(k => k.id === id)?.title || id);
    return names.length ? names.join(' · ') : 'None';
  }
  if (field === 'subformIds') {
    const names = (value || []).map(id => (subforms || []).find(s => s.id === id)?.name || id);
    return names.length ? names.join(' · ') : 'None';
  }
  if (field === 'audience') return audienceMeta(value).label;
  if (field === 'type') return NODE_KIND[value] ? value.charAt(0).toUpperCase() + value.slice(1) : String(value);
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (field === 'order') return `${(value || 0) + 1}`;
  return String(value);
}

/* ==================================================================== *
 * The scope control — band 1 LEFT on every catalog surface
 * ==================================================================== */

function CompanyChip({ organizations, value, onChange }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const self = organizations.find(o => o.parentId === null) || null;
  const current = organizations.find(o => o.id === value) || self;
  const children = organizations.filter(o => o.parentId === self?.id);

  return (
    <div className="relative flex-shrink-0">
      <button
        onClick={() => setOpen(v => !v)}
        className={cx('flex items-center gap-2 h-[26px] px-2 rounded-lg border', t.bgInput, t.borderLight, t.text)}
      >
        <Building2 size={ICON.sm} className={t.textMuted} />
        <span className="text-xs font-medium truncate max-w-[130px]">{current?.name}</span>
        <ChevronDown size={ICON.xs} className={t.textMuted} />
      </button>
      <Menu open={open} onClose={() => setOpen(false)} width="w-72">
        <MenuLabel>Whose catalog</MenuLabel>
        {self && (
          <MenuItem
            icon={Building2}
            label={self.name}
            hint="Authored here"
            selected={value === self.id}
            accent="amber"
            onClick={() => { setOpen(false); onChange(self.id); }}
          />
        )}
        <MenuDivider />
        {children.map((o) => {
          const level = o.grants?.catalog?.level || 'none';
          const shared = level === 'read' || level === 'work';
          return (
            <MenuItem
              key={o.id}
              icon={Building2}
              label={o.name}
              hint={shared
                ? `${GRANT_WORDS[level]} · ${o.catalogHeld ? `holds v${o.catalogHeld.version}` : 'no tree yet'}`
                : `${GRANT_WORDS[level]} — nothing to show`}
              selected={value === o.id}
              accent="amber"
              onClick={shared ? () => { setOpen(false); onChange(o.id); } : undefined}
            />
          );
        })}
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * INSIDE A CLIENT COMPANY — one tree, one address, five tags
 * ==================================================================== */

const PROV_FILTER = [
  { value: 'inherited', label: 'Inherited' },
  { value: 'modified',  label: 'Modified' },
  { value: 'local',     label: 'Local' },
  { value: 'hidden',    label: 'Hidden' },
  { value: 'detached',  label: 'Detached' },
];

function CompanyCatalog({ orgId, nodeId }) {
  const { t } = useTheme();
  const organizations = useStore(s => s.organizations);
  const childNodes = useStore(s => s.childNodes);
  const catalog = useStore(s => s.catalog);
  const knowledge = useStore(s => s.knowledge);
  const subforms = useStore(s => s.subforms);
  const tickets = useStore(s => s.tickets);
  const projects = useStore(s => s.projects);
  const assets = useStore(s => s.assets);
  const currentUser = useStore(s => s.currentUser);

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [expanded, setExpanded] = useState(() => new Set());
  const [taking, setTaking] = useState(false);
  const [detaching, setDetaching] = useState(null);

  const org = useMemo(() => (organizations || []).find(o => o.id === orgId) || null, [organizations, orgId]);
  const held = org?.catalogHeld || null;
  const product = useMemo(
    () => (catalog || []).find(p => p.id === held?.productId) || null,
    [catalog, held],
  );
  const rows = useMemo(() => rowsFor(childNodes, orgId), [childNodes, orgId]);
  const heldVersion = held?.version || 0;
  const releaseVersion = product ? latestVersion(product) : 0;
  const behind = Math.max(0, releaseVersion - heldVersion);

  const tree = useMemo(
    () => (product ? resolveTree(product, rows, heldVersion) : null),
    [product, rows, heldVersion],
  );
  const flat = useMemo(() => (tree ? flattenTree(tree) : []), [tree]);
  const counts = useMemo(() => (tree ? provenanceCounts(tree) : null), [tree]);
  const tiers = useMemo(() => (tree ? tierCounts(tree) : null), [tree]);
  const content = useMemo(() => (tree ? contentCounts(tree) : null), [tree]);
  const auds = useMemo(() => (tree ? audienceCounts(tree) : null), [tree]);
  const preview = useMemo(
    () => (product ? previewPush({ product, rows, heldVersion, toVersion: releaseVersion, mode: held?.mode || 'suggest' }) : null),
    [product, rows, heldVersion, releaseVersion, held],
  );

  useEffect(() => {
    if (!tree) return;
    setExpanded(prev => (prev.size ? prev : new Set([tree.id, ...(tree.children || []).map(c => c.id)])));
  }, [tree]);

  const entry = useMemo(() => flat.find(f => f.node.id === nodeId) || null, [flat, nodeId]);
  const openItem = entry && entry.node.type === 'item' ? entry : null;
  const branch = useMemo(() => {
    if (openItem) return openItem.trail[openItem.trail.length - 1];
    if (entry) return entry.node;
    return tree;
  }, [entry, openItem, tree]);
  const branchTrail = useMemo(() => {
    const hit = flat.find(f => f.node.id === branch?.id);
    return hit ? [...hit.trail, hit.node] : (tree ? [tree] : []);
  }, [flat, branch, tree]);

  const select = useCallback((id) => navigate('catalog', orgId, id), [orgId]);
  const toggle = useCallback((id) => setExpanded(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  }), []);

  const matchNode = useCallback((node) => {
    if (!passes(filters.provenance, node.prov?.tag)) return false;
    if (!passes(filters.audience, node.audience || 'unset')) return false;
    if (!passes(filters.tier, node.type)) return false;
    if (node.type !== 'item') return !(filters.content?.length);
    return passes(filters.content, contentOf(node));
  }, [filters]);

  const visibleTree = useMemo(
    () => (tree ? filterTree([tree], query, matchNode) : []),
    [tree, query, matchNode],
  );
  const searching = query.trim().length > 0;
  const activeFilters = Object.values(filters).reduce((n, v) => n + (v?.length || 0), 0);

  const FILTER_DEFS = useMemo(() => {
    if (!counts) return [];
    return [
      {
        id: 'provenance', label: 'Provenance', icon: Link2,
        options: PROV_FILTER.map(p => ({ value: p.value, label: p.label, count: counts[p.value] || 0 })),
      },
      {
        id: 'tier', label: 'Tier', icon: Layers,
        options: [
          { value: 'product', label: 'Product', count: tiers.product || 0 },
          { value: 'subcategory', label: 'Subcategory', count: tiers.subcategory || 0 },
          { value: 'item', label: 'Item', count: tiers.item || 0 },
        ],
      },
      {
        id: 'content', label: 'Content', icon: BookOpen,
        options: [
          { value: 'knowledge', label: 'Has an article', count: content.article || 0 },
          { value: 'form', label: 'Has a request form', count: content.intake || 0 },
          { value: 'none', label: 'Has neither', count: content.neither || 0 },
        ],
      },
      {
        id: 'audience', label: 'Audience', icon: Users,
        options: [
          { value: 'external', label: 'External', count: auds.external || 0 },
          { value: 'both', label: 'Both', count: auds.both || 0 },
          { value: 'internal', label: 'Internal', count: auds.internal || 0 },
        ],
      },
    ];
  }, [counts, tiers, content, auds]);

  if (!org) return <EmptyState icon={Building2} title="No such company" />;

  if (!product || !held) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <ModuleHeader
          lead={<CompanyChip organizations={organizations} value={orgId} onChange={(id) => navigate('catalog', id === selfOrgId() ? 'node' : id, null)} />}
          icon={Package}
          module="catalog"
          accent="amber"
          title="Catalog"
          subtitle={`${org.name} · no tree of its own`}
        />
        <PageBody>
          <EmptyState
            icon={Package}
            title={`${org.name} has no catalog of its own`}
            hint={(org.grants?.catalog?.level || 'none') === 'none'
              ? 'It has not shared Catalog & config, so nothing can be published to it. Its tickets address Northwind’s own tree directly.'
              : 'Nothing has been published to it yet.'}
          />
        </PageBody>
      </div>
    );
  }

  const desk = [
    { value: 'tickets', label: `Tickets ${(tickets || []).filter(x => x.orgId === orgId).length}`, grant: 'tickets' },
    { value: 'projects', label: `Projects ${(projects || []).filter(x => x.orgId === orgId).length}`, grant: 'projects' },
    { value: 'estate', label: `Estate ${(assets || []).filter(x => x.orgId === orgId).length}`, grant: 'estate' },
    { value: 'catalog', label: `Catalog ${flat.length}`, grant: 'catalog' },
    { value: 'sharing', label: 'Sharing', grant: null },
  ].filter(x => !x.grant || (org.grants?.[x.grant]?.level || 'none') !== 'none');

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        lead={<CompanyChip organizations={organizations} value={orgId} onChange={(id) => navigate('catalog', id === selfOrgId() ? 'node' : id, null)} />}
        icon={Package}
        module="catalog"
        accent="amber"
        title="Catalog"
        subtitle={`${org.name} · ${flat.length} nodes · ${flat.length - (counts.hidden || 0)} visible · ${counts.local} local`}
        nav={<SubTabs items={desk} value="catalog" onChange={(v) => { if (v !== 'catalog') navigate('companies', orgId, null); }} />}
        /* ONE primary, never two. A second button beside it wrapped its own
         * label at 1024 and put band 1 on two control rows — authoring a local
         * item belongs on the branch it is authored into, which is where
         * artboard 11 puts it anyway. */
        primary={behind > 0
          ? (
            <Button variant="grad" module="catalog" icon={Upload} className="whitespace-nowrap" onClick={() => setTaking(true)}>
              {`Take v${releaseVersion}`}
            </Button>
          )
          : (
            <Button
              variant="grad" module="catalog" icon={Plus} className="whitespace-nowrap"
              onClick={() => addLocalItem({ orgId, parentNodeId: branch?.type === 'subcategory' ? branch.id : (tree.children || [])[0]?.id, actorId: currentUser?.id, orgName: org.name })}
            >
              New local item
            </Button>
          )}
        filterBar={
          <FilterBar
            accent="amber"
            filters={FILTER_DEFS}
            value={filters}
            onChange={setFilters}
            onClearAll={() => { setFilters({}); setQuery(''); }}
            search={<ScopedSearch value={query} onChange={setQuery} scope={`${flat.length} nodes in ${org.name}`} accent="amber" />}
          />
        }
      />

      <div className="flex-1 flex overflow-hidden min-h-0">
        <aside className={cx('w-80 flex-shrink-0 flex flex-col overflow-hidden border-r', t.border, t.bgSidebar)}>
          <div className={cx('p-2 m-2 rounded-lg', t.bgSubtle)}>
            <p className={cx('text-sm font-medium truncate', t.text)}>{product.name}</p>
            <p className={cx('text-[11px] mt-0.5', t.textMuted)}>Inherited from Northwind Systems</p>
            <div className="flex items-center gap-1.5 mt-1.5">
              <Chip accent="gray" icon={Link2}>{`Northwind v${heldVersion}`}</Chip>
              {behind > 0
                ? <Chip accent="amber" icon={Clock}>{`Behind by ${behind}`}</Chip>
                : <span className={cx('text-[11px]', t.textMuted)}>{`taken ${stampDate(held.takenAt)}`}</span>}
            </div>
          </div>
          <div className="flex-1 overflow-auto px-2 pb-2">
            {visibleTree.length === 0
              ? <EmptyState icon={Search} title="Nothing matches" hint="Clear the search, or a filter in the header." className="py-8" />
              : visibleTree.map(n => (
                <ChildTreeNode
                  key={n.id} node={n} depth={0} expanded={expanded}
                  forceOpen={searching || activeFilters > 0}
                  selectedId={nodeId || branch?.id} onToggle={toggle} onSelect={select}
                />
              ))}
          </div>
          <div className={cx('px-3 py-2 border-t text-[11px]', t.border, t.textMuted)}>
            {`${counts.inherited} inherited · ${counts.modified} modified · ${counts.local} local · ${counts.hidden} hidden · ${counts.detached} detached`}
          </div>
        </aside>

        <PageBody>
          <BranchBody
            org={org} product={product} branch={branch} branchTrail={branchTrail}
            counts={counts} flat={flat} knowledge={knowledge} subforms={subforms}
            heldVersion={heldVersion} behind={behind} preview={preview}
            filters={filters} setFilters={setFilters} onOpen={select}
            onAddLocal={(parentNodeId) => addLocalItem({ orgId, parentNodeId, actorId: currentUser?.id, orgName: org.name })}
          />
        </PageBody>
      </div>

      {openItem && (
        <ChildNodeCard
          org={org} product={product} entry={openItem} rows={rows}
          heldVersion={heldVersion} releaseVersion={releaseVersion} held={held}
          knowledge={knowledge} subforms={subforms} currentUser={currentUser}
          onClose={() => select(branch?.id === tree.id ? null : branch?.id)}
          onDetach={() => setDetaching(openItem)}
        />
      )}

      {taking && preview && (
        <TakeReleaseModal
          org={org} product={product} preview={preview} rows={rows}
          releaseVersion={releaseVersion} currentUser={currentUser}
          knowledge={knowledge} subforms={subforms}
          onClose={() => setTaking(false)}
        />
      )}

      <ConfirmDelete
        open={!!detaching}
        name={detaching?.node.name || ''}
        kind="node from Northwind Systems"
        cascadeNote={detaching
          ? `${org.name} takes all ${FIELD_ORDER.length} fields outright — the ${readsThroughCount(detaching.node.prov?.row)} that read through are copied once, now, at v${heldVersion}. It stops receiving every future Northwind change, and "behind by" stops being computable for it. Where it came from is recorded and never cleared. The articles it cites are unaffected. Re-attaching is not an undo — it creates a new inherited node.`
          : ''}
        onCancel={() => setDetaching(null)}
        onConfirm={() => {
          detachNode({
            row: detaching.node.prov?.row, orgId, nodeId: detaching.node.id,
            resolved: detaching.node, heldVersion, actorId: currentUser?.id,
            orgName: org.name, nodeName: detaching.node.name,
          });
          setDetaching(null);
        }}
      />
    </div>
  );
}

/**
 * A row in the child's tree. The RAIL says where it came from; the CHIP says
 * what state it is in. A modified row keeps the slate rail of a Northwind node
 * and gains an amber cap — a whole amber rail would say the row is the child's,
 * and it is not.
 */
function ChildTreeNode({ node, depth, expanded, forceOpen, selectedId, onToggle, onSelect }) {
  const { t, e, a, dark } = useTheme();
  const c = e(node.type);
  const Icon = NODE_ICON[node.type] || Circle;
  const tag = node.prov?.tag || 'inherited';
  const rail = a(railAccent(tag));
  const hasChildren = !!(node.children && node.children.length);
  const open = forceOpen || expanded.has(node.id);
  const selected = selectedId === node.id;

  return (
    <div>
      <div
        onClick={() => onSelect(node.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(ev) => { if (ev.key === 'Enter') onSelect(node.id); }}
        className={cx('group/row flex items-center gap-1 rounded-lg pr-1 py-1 cursor-pointer border transition-colors',
          selected ? cx(tint('catalog', dark), t.text) : cx('border-transparent', t.bgHover))}
      >
        <button
          onClick={(ev) => { ev.stopPropagation(); if (hasChildren) onToggle(node.id); }}
          aria-label={hasChildren ? (open ? 'Collapse' : 'Expand') : undefined}
          className={cx('w-5 h-5 flex items-center justify-center flex-shrink-0 rounded', hasChildren ? t.textMuted : 'opacity-0 pointer-events-none')}
        >
          <ChevronRight size={ICON.sm} className={cx('transition-transform', open && 'rotate-90')} />
        </button>

        <span className={cx('w-1 self-stretch min-h-5 rounded-full flex-shrink-0',
          tag === 'hidden' ? cx(rail.rail, 'opacity-40') : rail.rail)} />

        <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0 ml-1', tag === 'hidden' && 'opacity-50')} />

        <span className={cx('flex-1 min-w-0 truncate text-sm',
          selected ? t.text : t.textSecondary,
          tag === 'hidden' && 'line-through opacity-60')}>
          {node.name}
        </span>

        {tag === 'modified' && <span className={cx('w-1.5 h-1.5 rounded-full flex-shrink-0', a('amber').rail)} title="Modified here" />}
        {tag === 'local' && <span className={cx('w-1.5 h-1.5 rounded-full flex-shrink-0', a('emerald').rail)} title="Authored here" />}
        {tag === 'detached' && <Unlink size={ICON.xs} className={cx('flex-shrink-0', t.textMuted)} />}
        {tag === 'hidden' && <EyeOff size={ICON.xs} className={cx('flex-shrink-0', t.textMuted)} />}

        {hasChildren && (
          <span className={cx('text-[10px] tabular-nums px-1.5 rounded-full flex-shrink-0', t.bgSubtle, t.textMuted)}>
            {node.children.length}
          </span>
        )}
      </div>

      {open && hasChildren && (
        <div className={cx('ml-[13px] pl-1.5 border-l', t.border)}>
          {node.children.map(child => (
            <ChildTreeNode
              key={child.id} node={child} depth={depth + 1} expanded={expanded}
              forceOpen={forceOpen} selectedId={selectedId} onToggle={onToggle} onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The branch a person is standing in: the five tags as switches, the branch's
 * own card, and the rows beneath it. The breadcrumb is the ADDRESS — it is
 * built from the resolved tree, and it does not move when a node is customised.
 */
function BranchBody({ org, product, branch, branchTrail, counts, flat, knowledge, subforms, heldVersion, behind, preview, filters, setFilters, onOpen, onAddLocal }) {
  const { t, e } = useTheme();
  if (!branch) return null;
  const kids = branch.children || [];
  const fromParent = kids.filter(k => k.prov?.tag !== 'local').length;
  const local = kids.filter(k => k.prov?.tag === 'local').length;
  const modified = kids.filter(k => k.prov?.tag === 'modified').length;
  const hidden = kids.filter(k => k.prov?.tag === 'hidden').length;
  const c = e(branch.type);
  const Icon = NODE_ICON[branch.type] || Circle;

  const toggleTag = (value) => setFilters(prev => {
    const on = prev.provenance || [];
    return { ...prev, provenance: on.includes(value) ? on.filter(x => x !== value) : [...on, value] };
  });

  return (
    <div className="space-y-4">
      {behind > 0 && (
        <Banner accent="amber" icon={Clock} title={`${org.name} is behind by ${behind}`}>
          {`Northwind has published v${preview.toVersion}. ${preview.merges.length} change${preview.merges.length === 1 ? '' : 's'} land with nobody doing anything, ${preview.decisions.length} need${preview.decisions.length === 1 ? 's' : ''} an answer, and ${preview.arrivals.length} row${preview.arrivals.length === 1 ? ' arrives' : 's arrive'} new. No article and no request form is written.`}
        </Banner>
      )}

      <div className="flex flex-wrap gap-2">
        {TAGS.map(tag => (
          <Stat
            key={tag.value}
            value={counts[tag.value]}
            label={tag.label}
            accent={tag.hue}
            active={(filters.provenance || []).includes(tag.value)}
            onClick={() => toggleTag(tag.value)}
          />
        ))}
      </div>
      <p className={cx('text-[11px] -mt-2', t.textMuted)}>
        {`Across ${org.name}'s ${flat.length} nodes. Every row counts once.`}
      </p>

      <Card>
        <div className="p-4">
          <Breadcrumbs items={branchTrail.map(n => ({ name: n.name, id: n.id }))} onNavigate={(x) => onOpen(x.id)} />
          <div className="flex items-center gap-3 mt-2">
            <IconTile icon={Icon} accent={c.hue} size="lg" />
            <div className="min-w-0 flex-1">
              <h3 className={cx('text-base font-semibold truncate', t.text)}>{branch.name}</h3>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <EntityTag kind={branch.type} />
                <Chip accent={audienceMeta(branch.audience).hue}>{audienceMeta(branch.audience).label}</Chip>
                <ProvChips node={branch} heldVersion={heldVersion} />
              </div>
            </div>
          </div>
          {branch.description && (
            <p className={cx('text-sm mt-3 flex items-start gap-2', t.textSecondary)}>
              <Link2 size={ICON.sm} className={cx('mt-0.5 flex-shrink-0', t.textMuted)} />
              <span>
                {branch.description}
                {branch.prov?.tag === 'inherited' && (
                  <span className={cx('ml-1', t.textMuted)}>Northwind’s words, read live.</span>
                )}
              </span>
            </p>
          )}
        </div>
      </Card>

      <Panel
        icon={Circle}
        accent="emerald"
        title={`Rows in ${branch.name}`}
        subtitle={`${kids.length} row${kids.length === 1 ? '' : 's'} · ${fromParent} came from Northwind Systems · ${local} written here${modified ? ` · ${modified} modified` : ''}${hidden ? ` · ${hidden} hidden` : ''}`}
        action={branch.type === 'subcategory' && onAddLocal
          ? <Button variant="solid" accent="emerald" size="sm" icon={Plus} onClick={() => onAddLocal(branch.id)}>Add a local item</Button>
          : null}
      >
        <div className="p-4 space-y-1.5">
          {kids.length === 0 && <p className={cx('text-sm', t.textMuted)}>Nothing beneath this row.</p>}
          {kids.map(k => (
            <ChildRowLine key={k.id} node={k} knowledge={knowledge} subforms={subforms} heldVersion={heldVersion} onOpen={onOpen} />
          ))}
        </div>
      </Panel>
    </div>
  );
}

/** The two provenance chips, beside the audience chip exactly as the rule sets. */
function ProvChips({ node, heldVersion }) {
  const tag = node.prov?.tag || 'inherited';
  const overridden = node.prov?.overridden?.length || 0;
  if (tag === 'local') return <Chip accent="emerald" icon={Circle}>Local</Chip>;
  if (tag === 'detached') return <Chip accent="gray" icon={Unlink}>{`Detached · was Northwind v${node.prov?.row?.inheritedVersion ?? heldVersion}`}</Chip>;
  return (
    <>
      <Chip accent="gray" icon={Link2}>{`Inherited · Northwind v${heldVersion}`}</Chip>
      {tag === 'modified' && (
        <Chip accent="amber" icon={GitBranch}>{`Modified · ${overridden} of ${OVERRIDABLE_FIELDS.length} overridable fields`}</Chip>
      )}
      {tag === 'hidden' && <Chip accent="gray" icon={EyeOff}>Hidden · lineage kept</Chip>}
    </>
  );
}

function ChildRowLine({ node, knowledge, subforms, heldVersion, onOpen }) {
  const { t } = useTheme();
  const tag = node.prov?.tag || 'inherited';
  const Icon = NODE_ICON[node.type] || Circle;
  const arts = (node.knowledgeIds || []).map(id => (knowledge || []).find(k => k.id === id)?.title).filter(Boolean);
  const forms = (node.subformIds || []).map(id => (subforms || []).find(s => s.id === id)?.name).filter(Boolean);
  return (
    <ListRow
      accent={railAccent(tag)}
      icon={Icon}
      title={node.name}
      subtitle={node.description || undefined}
      onClick={() => onOpen(node.id)}
      className={tag === 'hidden' ? 'opacity-60' : undefined}
      meta={
        <div className="hidden @2xl:flex items-center gap-1.5">
          {tag === 'modified' && <Chip accent="amber" icon={GitBranch}>{`Modified · ${node.prov.overridden.length} fields`}</Chip>}
          {tag === 'local' && <Chip accent="emerald">Local</Chip>}
          {tag === 'hidden' && <Chip accent="gray" icon={EyeOff}>Hidden</Chip>}
          {tag === 'detached' && <Chip accent="gray" icon={Unlink}>Detached</Chip>}
          {(node.prov?.arrivedAt || 1) === heldVersion && heldVersion > 1 && (
            <Chip accent="slate">{`New · arrived with v${heldVersion}`}</Chip>
          )}
          {arts.length > 0 && <Chip accent="blue" icon={BookOpen}>{arts[0]}</Chip>}
          {forms.length > 0 && <Chip accent="purple" icon={FileQuestion}>{forms[0]}</Chip>}
        </div>
      }
    />
  );
}

/* ==================================================================== *
 * THE RECORD IS A POP-UP CARD.
 *
 * List → card → scroll. One column, five blocks, one decision in the footer,
 * and the same card serves the person who authored the override and the person
 * who has to live with it. It is deliberately NOT a three-pane page stacked
 * vertically: what this node IS, then what it stores against what it reads,
 * then what happened to it, then the one thing that could never have forked.
 * ==================================================================== */

function ChildNodeCard({ org, product, entry, rows, heldVersion, releaseVersion, held, knowledge, subforms, currentUser, onClose, onDetach }) {
  const { t, e, a } = useTheme();
  const node = entry.node;
  const row = node.prov?.row || null;
  const parentNode = node.prov?.parent || null;
  const tag = node.prov?.tag || 'inherited';
  const address = addressOf(entry.trail);
  const [tab, setTab] = useState('resolved');

  const fields = useMemo(() => resolveFields({
    parentNode, row, resolved: node, heldVersion,
    address: entry.trail[entry.trail.length - 1]?.name || product.name,
    releaseVersion,
  }), [parentNode, row, node, heldVersion, entry, product, releaseVersion]);

  const through = fields.filter(f => f.source === 'through' || f.source === 'structural' || f.source === 'neither');
  const stored = fields.filter(f => f.source === 'stored');
  const conflicts = fields.filter(f => f.conflict);
  const merging = fields.filter(f => f.moved && !f.conflict);
  const overridden = node.prov?.overridden || [];
  const arts = (node.knowledgeIds || []).map(id => (knowledge || []).find(k => k.id === id)).filter(Boolean);
  const forms = (node.subformIds || []).map(id => (subforms || []).find(s => s.id === id)).filter(Boolean);

  const lineage = useMemo(() => lineageOf({
    parentNode, row, held, product, orgName: org.name, parentName: 'Northwind Systems',
  }), [parentNode, row, held, product, org]);

  const c = e(node.type);
  const Icon = NODE_ICON[node.type] || Circle;

  return (
    <Modal
      open
      onClose={onClose}
      accent="amber"
      size="modalXl"
      icon={Icon}
      title={node.name}
      subtitle={`${org.name} · ${address}`}
      footer={
        <>
          <div className="min-w-0">
            <p className={cx('text-xs', t.textSecondary)}>
              {tag === 'local'
                ? `Written at ${org.name}. Nothing to read through to.`
                : `${readsThroughCount(row)} of ${FIELD_ORDER.length} fields read through from Northwind Systems.`}
            </p>
            <p className={cx('text-[11px]', t.textMuted)}>
              {tag === 'local'
                ? 'It cites Northwind’s article. The library did not grow.'
                : `${org.name} stores ${overridden.length} field${overridden.length === 1 ? '' : 's'}.`}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {tag !== 'local' && tag !== 'detached' && (
              <Button variant="ghost" accent="red" icon={Unlink} onClick={onDetach}>Detach lineage</Button>
            )}
            {tag === 'hidden' ? (
              <Button
                variant="grad" module="catalog" icon={Eye}
                onClick={() => { setNodeHidden({ orgId: org.id, nodeId: node.id, row, hidden: false, actorId: currentUser?.id, orgName: org.name, nodeName: node.name, heldVersion }); onClose(); }}
              >
                Put it back in the tree
              </Button>
            ) : tag === 'modified' ? (
              <Button
                variant="grad" module="catalog" icon={RotateCcw}
                onClick={() => {
                  for (const f of overridden) revertField(row, f, currentUser?.id, org.name, node.name);
                  onClose();
                }}
              >
                {`Revert all ${overridden.length}`}
              </Button>
            ) : tag === 'local' ? (
              <Button variant="grad" module="catalog" icon={Check} onClick={onClose}>Done</Button>
            ) : (
              <Button
                variant="grad" module="catalog" icon={EyeOff}
                onClick={() => { setNodeHidden({ orgId: org.id, nodeId: node.id, row, hidden: true, reason: null, actorId: currentUser?.id, orgName: org.name, nodeName: node.name, heldVersion }); onClose(); }}
              >
                Remove from this tree
              </Button>
            )}
          </div>
        </>
      }
    >
      <div className="space-y-4">
        {/* 1 · WHAT THIS IS */}
        <div>
          <p className={cx('text-[11px] truncate', t.textMuted)}>{address}</p>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <EntityTag kind={node.type} />
            <Chip accent={audienceMeta(node.audience).hue}>{audienceMeta(node.audience).label}</Chip>
            <ProvChips node={node} heldVersion={heldVersion} />
            {node.popular && <Chip accent="emerald" icon={Star}>Popular</Chip>}
          </div>
          {parentNode && node.name !== valueAtVersion(parentNode, 'name', heldVersion) && (
            <p className={cx('text-xs mt-2', t.textMuted)}>
              {`Northwind calls this node ${valueAtVersion(parentNode, 'name', heldVersion)}. The address did not move.`}
            </p>
          )}
          {node.description && (
            <p className={cx('text-sm mt-2 pl-3 border-l-[3px]', t.textSecondary,
              row?.overrides?.description ? a('amber').borderStrong : t.borderLight)}>
              {node.description}
            </p>
          )}
        </div>

        {/* 2 · THE FACTS THAT DECIDE WHAT TO DO NEXT */}
        <div className="flex flex-wrap gap-2">
          <Stat value={tag === 'local' ? '—' : `${readsThroughCount(row)} of ${FIELD_ORDER.length}`} label="read through" accent="slate" />
          <Stat value={`${overridden.length} of ${OVERRIDABLE_FIELDS.length}`} label="overridden" accent="amber" />
          <Stat value={Math.max(0, releaseVersion - heldVersion)} label="behind" accent={releaseVersion > heldVersion ? 'red' : 'emerald'} />
          <Stat value={arts.length} label={arts.length === 1 ? 'article cited' : 'articles cited'} accent="blue" />
          <Stat value={0} label="atoms copied" accent="slate" />
        </div>

        {/* 3 · HOW IT RESOLVES */}
        <Panel
          icon={Layers}
          accent="slate"
          title="How this node resolves"
          subtitle={tag === 'local'
            ? `${org.name} wrote every field on this row. There is no parent behind it.`
            : `${org.name} stores ${overridden.length}. The other ${readsThroughCount(row)} are read from Northwind Systems every time this page renders.`}
          action={
            <SubTabs
              inline
              items={[{ value: 'resolved', label: 'Resolved' }, { value: 'stored', label: 'Stored' }]}
              value={tab}
              onChange={setTab}
            />
          }
        >
          {tab === 'stored' ? (
            <div className="p-4 space-y-1.5">
              {stored.length === 0 && <p className={cx('text-sm', t.textMuted)}>{`${org.name} stores nothing on this row.`}</p>}
              {stored.map(f => (
                <FieldLine key={f.field} f={f} node={node} knowledge={knowledge} subforms={subforms} />
              ))}
              <p className={cx('text-[11px] pt-1', t.textMuted)}>
                {`${stored.length} field${stored.length === 1 ? '' : 's'} stored. ${FIELD_ORDER.length - stored.length} read from Northwind Systems. No article and no request form is stored here.`}
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {conflicts.length > 0 && (
                <div className="space-y-1.5">
                  <GroupLabel>{`Needs a decision · ${conflicts.length}`}</GroupLabel>
                  {conflicts.map(f => (
                    <FieldLine
                      key={f.field} f={f} node={node} knowledge={knowledge} subforms={subforms}
                      conflictNote={`Northwind rewrote it at v${releaseVersion}. ${org.name} rewrote it ${stampDate(f.stamp?.at)}.`}
                    />
                  ))}
                </div>
              )}
              {merging.length > 0 && (
                <div className="space-y-1.5">
                  <GroupLabel>{`Merges on its own · ${merging.length}`}</GroupLabel>
                  {merging.map(f => (
                    <FieldLine
                      key={f.field} f={f} node={node} knowledge={knowledge} subforms={subforms}
                      mergeNote={`Northwind moved it at v${releaseVersion}. Nobody here overrode it, so nobody here is asked.`}
                    />
                  ))}
                </div>
              )}
              <div className="space-y-1.5">
                <GroupLabel>{`Reads through from Northwind · ${through.filter(f => !f.moved).length}`}</GroupLabel>
                {through.filter(f => !f.moved).map(f => (
                  <FieldLine key={f.field} f={f} node={node} knowledge={knowledge} subforms={subforms} />
                ))}
              </div>
              {stored.filter(f => !f.conflict).length > 0 && (
                <div className="space-y-1.5">
                  <GroupLabel>{`Stored by ${org.name} · ${stored.filter(f => !f.conflict).length}`}</GroupLabel>
                  {stored.filter(f => !f.conflict).map(f => (
                    <FieldLine
                      key={f.field} f={f} node={node} knowledge={knowledge} subforms={subforms}
                      onRevert={tag === 'local' || tag === 'detached' ? null : () => revertField(row, f.field, currentUser?.id, org.name, node.name)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </Panel>

        {/* 4 · WHERE IT CAME FROM */}
        <Panel
          icon={History}
          accent="slate"
          title="Lineage"
          subtitle={`${lineage.length} event${lineage.length === 1 ? '' : 's'}`}
        >
          <div className="p-4 space-y-2.5">
            {lineage.map((ev, i) => (
              <div key={`${ev.kind}-${i}`} className="flex gap-2.5">
                <span className={cx('w-2 h-2 rounded-full mt-1.5 flex-shrink-0',
                  a(ev.kind === 'modified' ? 'amber' : ev.kind === 'updated' ? 'emerald' : 'slate').rail)} />
                <div className="min-w-0 flex-1">
                  <p className={cx('text-sm font-medium', t.text)}>{ev.title}</p>
                  <p className={cx('text-xs', t.textMuted)}>
                    {[ev.at ? stampDate(ev.at) : null, ev.detail].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {ev.running && <Chip accent="amber">{ev.running}</Chip>}
                {ev.version && <Chip accent={ev.current ? 'emerald' : 'gray'}>{`v${ev.version}${ev.current ? ' · current' : ''}`}</Chip>}
              </div>
            ))}
          </div>
          <p className={cx('text-[11px] px-4 pb-4 -mt-1', t.textMuted)}>
            Lineage is never cleared. This stays answerable after a detach, after an offboarding, and after the person who made the change has left.
          </p>
        </Panel>

        {/* 5 · WHAT COULD NEVER HAVE FORKED */}
        <Panel
          icon={BookOpen}
          accent="blue"
          title="What cannot fork"
          subtitle={`${arts.length} article${arts.length === 1 ? '' : 's'} cited · ${forms.length} request form${forms.length === 1 ? '' : 's'} cited · 0 copies exist anywhere`}
        >
          <div className="p-4 space-y-1.5">
            {[...arts.map(x => ({ rec: x, kind: 'article' })), ...forms.map(x => ({ rec: x, kind: 'subform' }))].map(({ rec, kind }) => (
              <ListRow
                key={rec.id}
                accent={kind === 'article' ? 'blue' : 'purple'}
                icon={kind === 'article' ? BookOpen : FileQuestion}
                title={rec.title || rec.name}
                subtitle={kind === 'article'
                  ? 'One record. Referenced wherever it is needed and copied nowhere.'
                  : 'One request form. The same intake serves every company that cites it.'}
                meta={<Chip accent="slate" icon={GitBranch}>0 derive from this</Chip>}
              />
            ))}
            {arts.length === 0 && forms.length === 0 && (
              <p className={cx('text-sm', t.textMuted)}>This row cites nothing yet.</p>
            )}
          </div>
          <p className={cx('text-[11px] px-4 pb-4 -mt-1', t.textMuted)}>
            {`Customising this node moved a placement. It did not fork an article and it did not fork a request form — ${org.name} and Northwind Systems read the same records.`}
          </p>
        </Panel>
      </div>
    </Modal>
  );
}

/** One of the eleven. The rail says whether the value is stored here or read. */
function FieldLine({ f, node, knowledge, subforms, onRevert, conflictNote, mergeNote }) {
  const { t, a } = useTheme();
  const stored = f.source === 'stored';
  return (
    <div className={cx('flex items-start gap-2.5 rounded-lg border px-2.5 py-2', t.bgCard, t.borderLight)}>
      {/* The rail says WHERE the value comes from, never what state it is in. */}
      <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0',
        a(conflictNote ? 'red' : stored ? 'amber' : 'slate').rail)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cx('text-xs font-medium', t.textMuted)}>{f.label}</span>
          <span className={cx('text-sm', t.text)}>{fieldText(f.field, f.value, knowledge, subforms)}</span>
        </div>
        {f.source === 'structural' && <p className={cx('text-[11px]', t.textMuted)}>Structural — never overridable, and the reason the breadcrumb cannot move.</p>}
        {stored && f.wasValue !== undefined && f.wasValue !== null && (
          <p className={cx('text-[11px] line-through', t.textMuted)}>{fieldText(f.field, f.wasValue, knowledge, subforms)}</p>
        )}
        {conflictNote && <p className={cx('text-[11px]', t.textSecondary)}>{conflictNote}</p>}
        {mergeNote && <p className={cx('text-[11px]', t.textSecondary)}>{mergeNote}</p>}
        {stored && f.stamp && (
          <p className={cx('text-[11px]', t.textMuted)}>{`Overridden ${stampDate(f.stamp.at)}`}</p>
        )}
      </div>
      {onRevert && (
        <Button variant="ghost" size="xs" icon={RotateCcw} onClick={onRevert}>Stop storing it</Button>
      )}
    </div>
  );
}

/**
 * TAKING A RELEASE — the other half of a `suggest` push.
 *
 * Everything that merges is listed and needs no answer; everything the company
 * has already overridden is one row with two buttons. Answering is what moves
 * the version, which is why a company under `suggest` can sit behind for days
 * and a company under `require` never can.
 */
function TakeReleaseModal({ org, product, preview, rows, releaseVersion, currentUser, knowledge, subforms, onClose }) {
  const { t, a } = useTheme();
  const [choices, setChoices] = useState(() => Object.fromEntries(
    preview.decisions.map(d => [`${d.nodeId}::${d.field}`, 'child']),
  ));
  const answered = preview.decisions.every(d => !!choices[`${d.nodeId}::${d.field}`]);

  return (
    <Modal
      open
      onClose={onClose}
      accent="amber"
      size="modalXl"
      icon={Upload}
      title={`${product.name} v${releaseVersion}`}
      subtitle={`${org.name} holds v${preview.heldVersion} · ${preview.merges.length} merge · ${preview.decisions.length} to decide · ${preview.arrivals.length} new`}
      footer={
        <>
          <p className={cx('text-xs', t.textMuted)}>
            {`${preview.atomsCopied} atoms copied. ${preview.articlesReferenced} articles and ${preview.formsReferenced} request forms are referenced by this branch, and none is written.`}
          </p>
          <Button
            variant="grad" module="catalog" icon={Check} disabled={!answered}
            onClick={() => {
              takeRelease({ org, product, toVersion: releaseVersion, choices, rows, actorId: currentUser?.id });
              onClose();
            }}
          >
            {`Take v${releaseVersion}`}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {preview.decisions.length > 0 && (
          <Panel icon={AlertCircle} accent="red" title={`Needs a decision · ${preview.decisions.length}`}
            subtitle={`${org.name} changed these fields before Northwind did.`}>
            <div className="p-4 space-y-2">
              {preview.decisions.map(d => {
                const key = `${d.nodeId}::${d.field}`;
                return (
                  <div key={key} className={cx('rounded-lg border p-3', t.bgCard, t.borderLight)}>
                    <p className={cx('text-sm font-medium', t.text)}>{`${d.node.name} · ${d.label}`}</p>
                    <div className="grid @lg:grid-cols-2 gap-2 mt-2">
                      <button
                        onClick={() => setChoices(c => ({ ...c, [key]: 'parent' }))}
                        className={cx('text-left rounded-lg border p-2.5 transition-colors',
                          choices[key] === 'parent' ? cx(a('amber').borderStrong, a('amber').soft) : cx(t.borderLight, t.bgHover))}
                      >
                        <p className={cx('text-[11px] font-medium', t.textMuted)}>Northwind Systems</p>
                        <p className={cx('text-sm', t.text)}>{fieldText(d.field, d.to, knowledge, subforms)}</p>
                        <p className={cx('text-[11px] mt-1', t.textMuted)}>Stops storing the field here. It reads through again.</p>
                      </button>
                      <button
                        onClick={() => setChoices(c => ({ ...c, [key]: 'child' }))}
                        className={cx('text-left rounded-lg border p-2.5 transition-colors',
                          choices[key] === 'child' ? cx(a('amber').borderStrong, a('amber').soft) : cx(t.borderLight, t.bgHover))}
                      >
                        <p className={cx('text-[11px] font-medium', t.textMuted)}>{org.name}</p>
                        <p className={cx('text-sm', t.text)}>{fieldText(d.field, d.childValue, knowledge, subforms)}</p>
                        <p className={cx('text-[11px] mt-1', t.textMuted)}>Keeps the override. The other fields still move.</p>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        )}

        <Panel icon={Check} accent="emerald" title={`Merges on its own · ${preview.merges.length}`}
          subtitle="Nobody here overrode these, so nobody here is asked.">
          <div className="p-4 space-y-1.5">
            {preview.merges.length === 0 && <p className={cx('text-sm', t.textMuted)}>Nothing.</p>}
            {preview.merges.map(m => (
              <div key={`${m.nodeId}-${m.field}`} className="flex items-start gap-2.5">
                <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0', a('emerald').rail)} />
                <div className="min-w-0">
                  <p className={cx('text-sm', t.text)}>{`${m.node.name} · ${m.label}`}</p>
                  <p className={cx('text-xs', t.textMuted)}>{fieldText(m.field, m.to, knowledge, subforms)}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {preview.arrivals.length > 0 && (
          <Panel icon={Plus} accent="slate" title={`Arrives new · ${preview.arrivals.length}`}
            subtitle="Lands tagged Inherited, at the address Northwind gave it.">
            <div className="p-4 space-y-1.5">
              {preview.arrivals.map(n => (
                <div key={n.id} className="flex items-start gap-2.5">
                  <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0', a('slate').rail)} />
                  <div className="min-w-0">
                    <p className={cx('text-sm', t.text)}>{n.name}</p>
                    <p className={cx('text-xs', t.textMuted)}>{n.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        )}

        {preview.untouched.length > 0 && (
          <Panel icon={Link2} accent="gray" title={`Untouched · ${preview.untouched.length}`}
            subtitle="What this company stores that the release did not reach.">
            <div className="p-4 space-y-1.5">
              {preview.untouched.map(u => (
                <p key={u.row.id} className={cx('text-xs', t.textMuted)}>
                  {u.why === 'local' ? `${u.row.overrides?.name?.value || 'A local row'} — written here. Nothing to merge.`
                    : u.why === 'hidden' ? 'A row removed from this tree stays removed.'
                      : 'An override the release did not touch stands as it is.'}
                </p>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </Modal>
  );
}

/* ==================================================================== *
 * THE PUSH-DOWN ACT — artboard 8, in the operator's own module
 *
 * Publishing is not copying: you pick a subtree, you pick companies that have
 * ACTUALLY GRANTED you their catalog, and before anything is written the screen
 * tells you per company how much merges by itself, how much needs a human, and
 * that the number of atoms copied is zero.
 *
 * The two ineligible companies are the point of the screen, not its edge case,
 * and the two reasons differ: one granted Not shared, one granted nothing at
 * all. The refusal names who refused; the absence names the working fallback.
 * ==================================================================== */

function ReleaseView({ product, organizations, childNodes, currentUser, rows, totalRows, onLeave }) {
  const { t, a } = useTheme();
  const self = organizations.find(o => o.parentId === null) || null;
  const children = organizations.filter(o => o.parentId === self?.id);
  const releaseVersion = product ? latestVersion(product) : 0;

  const rowsBy = useMemo(
    () => Object.fromEntries(children.map(o => [o.id, rowsFor(childNodes, o.id)])),
    [children, childNodes],
  );

  const eligible = children.filter(o => ['read', 'work'].includes(o.grants?.catalog?.level || 'none'));
  const [picked, setPicked] = useState(() => new Set(
    eligible.filter(o => (o.catalogHeld?.version || 0) < releaseVersion).map(o => o.id),
  ));
  const [modes, setModes] = useState(() => Object.fromEntries(children.map(o => [o.id, o.catalogHeld?.mode || 'suggest'])));

  const previews = useMemo(() => Object.fromEntries(eligible.map(o => [o.id, previewPush({
    product,
    rows: rowsBy[o.id] || [],
    heldVersion: o.catalogHeld?.version || 0,
    toVersion: releaseVersion,
    mode: modes[o.id] || 'suggest',
  })])), [eligible, product, rowsBy, releaseVersion, modes]);

  const chosen = eligible.filter(o => picked.has(o.id));
  const totalMerges = chosen.reduce((n, o) => n + previews[o.id].merges.length, 0);
  const totalDecisions = chosen.reduce((n, o) => n + previews[o.id].decisions.length, 0);
  const totalArrivals = chosen.reduce((n, o) => n + previews[o.id].arrivals.length, 0);
  const withDecisions = chosen.filter(o => previews[o.id].decisions.length > 0).length;
  const nothingToSend = chosen.every(o => {
    const p = previews[o.id];
    return p.merges.length === 0 && p.decisions.length === 0 && p.deletions.length === 0 && p.arrivals.length === 0;
  });

  const toggle = (id) => setPicked(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <div className="space-y-4">
      <Panel
        icon={Upload}
        accent="amber"
        title={`${product.name} v${releaseVersion}`}
        subtitle={`Published ${stampDate(product.publishedAt)} · ${eligible.length} of ${children.length} companies have shared Catalog & config`}
        action={
          <Button
            variant="grad" module="catalog" icon={Upload}
            disabled={chosen.length === 0 || nothingToSend}
            onClick={() => {
              publishRelease({ orgs: chosen, product, toVersion: releaseVersion, modes, childNodes, actorId: currentUser?.id });
              onLeave();
            }}
          >
            {chosen.length === 0
              ? 'Pick a company'
              : nothingToSend
                ? 'Everything is already there'
                : `Publish v${releaseVersion} to ${chosen.length} ${chosen.length === 1 ? 'company' : 'companies'}`}
          </Button>
        }
      >
        <div className="p-4">
          <p className={cx('text-xs', t.textSecondary)}>
            {`${totalMerges} change${totalMerges === 1 ? '' : 's'} merge with nobody doing anything · ${totalArrivals} row${totalArrivals === 1 ? ' arrives' : 's arrive'} new · ${withDecisions} compan${withDecisions === 1 ? 'y' : 'ies'} will have ${totalDecisions} decision${totalDecisions === 1 ? '' : 's'}.`}
          </p>
          <p className={cx('text-[11px] mt-1', t.textMuted)}>
            0 articles in this release. Articles and request forms are referenced by this branch and none is copied.
          </p>
        </div>
      </Panel>

      <Panel
        icon={GitBranch}
        accent="amber"
        title="What is in this release"
        subtitle={`${(rows || []).length} of ${totalRows} rows shown · 0 articles and 0 request forms are in it`}
      >
        <div className={cx('p-4 space-y-1.5', (rows || []).length === 0 && 'hidden')}>
          {(rows || []).map(row => (
            <div key={row.key} className="flex items-start gap-2.5">
              <span className={cx('w-1 self-stretch min-h-6 rounded-full flex-shrink-0',
                a(row.kind === 'new' ? 'emerald' : 'amber').rail)} />
              <div className="min-w-0 flex-1">
                <p className={cx('text-sm', t.text)}>{row.name}</p>
                <p className={cx('text-xs truncate', t.textMuted)}>
                  {row.field ? `${row.field} · ${String(row.value)}` : String(row.value || 'New row')}
                </p>
              </div>
              <Chip accent={row.kind === 'new' ? 'emerald' : 'amber'}>{row.kind === 'new' ? 'New' : 'Changed'}</Chip>
            </div>
          ))}
        </div>
      </Panel>

      <Panel icon={Building2} accent="slate" title="Publish to"
        subtitle={`${children.length} companies · ${eligible.length} have shared Catalog & config`}>
        <div className={cx('divide-y', t.divide)}>
          {children.map((o) => {
            const level = o.grants?.catalog?.level || 'none';
            const can = level === 'read' || level === 'work';
            const p = previews[o.id];
            const held = o.catalogHeld;
            const behind = Math.max(0, releaseVersion - (held?.version || 0));
            return (
              <DestinationRow
                key={o.id}
                org={o}
                level={level}
                can={can}
                preview={p}
                held={held}
                behind={behind}
                checked={picked.has(o.id)}
                mode={modes[o.id]}
                onToggle={() => toggle(o.id)}
                onMode={(m) => setModes(prev => ({ ...prev, [o.id]: m }))}
              />
            );
          })}
          <div className={cx('px-4 py-3 flex items-center gap-3', t.bgSubtle)}>
            <CompanyMark org={self} />
            <div className="min-w-0 flex-1">
              <p className={cx('text-sm font-medium truncate', t.text)}>{self?.name}</p>
              <p className={cx('text-[11px]', t.textMuted)}>
                {`Source · v${releaseVersion} · published ${stampDate(product.publishedAt)}`}
              </p>
            </div>
            <Chip accent="gray">Source</Chip>
          </div>
        </div>
      </Panel>

      <Panel icon={GitBranch} accent="amber" title="What pressing Publish writes"
        subtitle="Read it before you press it.">
        <div className="p-4 space-y-1.5">
          {[
            `${totalArrivals} new inherited row${totalArrivals === 1 ? ' becomes' : 's become'} visible across ${chosen.length} compan${chosen.length === 1 ? 'y' : 'ies'}.`,
            `${chosen.length - withDecisions} compan${chosen.length - withDecisions === 1 ? 'y moves' : 'ies move'} to v${releaseVersion} at once. ${withDecisions} stay${withDecisions === 1 ? 's' : ''} where ${withDecisions === 1 ? 'it is' : 'they are'} until the decision is taken.`,
            'One audit entry per company, naming who published, to whom, in which mode.',
            'No article and no request form is written. The library is the same size before and after.',
            `Nothing at all in the ${children.length - eligible.length} compan${children.length - eligible.length === 1 ? 'y' : 'ies'} that have not shared Catalog & config.`,
          ].map((line, i) => (
            <p key={i} className={cx('text-sm flex gap-2', t.textSecondary)}>
              <Check size={ICON.sm} className={cx('mt-0.5 flex-shrink-0', t.textMuted)} />
              <span>{line}</span>
            </p>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function DestinationRow({ org, level, can, preview, held, behind, checked, mode, onToggle, onMode }) {
  const { t } = useTheme();
  const grantedBy = org.grants?.catalog;
  if (!can) {
    return (
      <div className="px-4 py-3 flex items-start gap-3 opacity-60">
        <CompanyMark org={org} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={cx('text-sm font-medium line-through', t.text)}>{org.name}</span>
            <Chip accent="slate">{`${org.plan} · ${(org.seats || 0).toLocaleString()} seats`}</Chip>
            <Chip accent="red">{`Catalog & config · ${GRANT_WORDS[level]}`}</Chip>
          </div>
          <p className={cx('text-[11px] mt-0.5', t.textMuted)}>
            {level === 'none'
              ? 'Not shared. It has no tree of its own, and its tickets address Northwind’s nodes directly.'
              : 'No catalog has been shared with this company.'}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="px-4 py-3 flex items-start gap-3">
      <Checkbox checked={checked} onChange={onToggle} accent="amber" />
      <CompanyMark org={org} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={cx('text-sm font-medium', t.text)}>{org.name}</span>
          <Chip accent="slate">{`${org.plan} · ${(org.seats || 0).toLocaleString()} seats`}</Chip>
          <Chip accent={level === 'work' ? 'emerald' : 'slate'}>{`Catalog & config · ${GRANT_WORDS[level]}`}</Chip>
          {behind > 0
            ? <Chip accent="amber" icon={Clock}>{`Behind by ${behind} · v${held?.version}`}</Chip>
            : <Chip accent="emerald" icon={Check}>{`Current · v${held?.version}`}</Chip>}
        </div>
        <p className={cx('text-[11px] mt-0.5', t.textMuted)}>
          {(() => {
            const stands = preview.untouched.filter(u => u.why === 'stands').length;
            const local = preview.untouched.filter(u => u.why === 'local').length;
            const hidden = preview.untouched.filter(u => u.why === 'hidden').length;
            return `Holds v${held?.version} · pushed ${stampDate(held?.pushedAt)} · ${stands} override${stands === 1 ? ' stands' : 's stand'} · ${local} local · ${hidden} hidden`;
          })()}
        </p>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <SubTabs
            inline
            items={[{ value: 'suggest', label: 'Suggest' }, { value: 'require', label: 'Require' }]}
            value={level === 'read' ? 'require' : mode}
            onChange={(v) => { if (level !== 'read') onMode(v); }}
          />
          <span className={cx('text-[11px]', t.textMuted)}>
            {level === 'read'
              ? `A Read grant cannot author an override, so there is nothing to decline. ${grantedBy?.by ? 'Granted' : ''} ${grantedBy?.at ? stampDate(grantedBy.at) : ''}.`
              : mode === 'require'
                ? 'Northwind’s value lands and the override is deleted. That is a real loss.'
                : 'This company decides each conflicting field. Nothing else waits on it.'}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <Chip accent="emerald">{`${preview.merges.length} merge`}</Chip>
        <Chip accent={preview.decisions.length ? 'red' : 'slate'}>
          {`${preview.decisions.length + preview.deletions.length} ${mode === 'require' && preview.deletions.length ? 'deleted' : 'decision'}${(preview.decisions.length + preview.deletions.length) === 1 ? '' : 's'}`}
        </Chip>
        <Chip accent="slate">{`${preview.arrivals.length} new`}</Chip>
      </div>
    </div>
  );
}
