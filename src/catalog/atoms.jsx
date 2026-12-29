import React, { useState } from 'react';
import {
  BookOpen, LayoutGrid, FileQuestion, Inbox, AlertCircle, Monitor, Key, Link2,
  GraduationCap, Clock, Plus, X, Check, ChevronRight,
} from 'lucide-react';
import {
  useTheme, cx, ICON, DENSITY, ENTITIES, entityHue,
  Button, IconButton, Chip, ChipGroup, StatusPill, GroupLabel, Divider, Panel, Banner,
  Field, Input, SearchInput, TileGroup, Menu, MenuLabel, FilterPill, ValuePill,
} from '@/ds';
import { useStore, addTo, uid, nowISO } from '@/store/store.js';
import { openCard } from '@/lib/router.js';
import { Q } from '@/store/seed/ids.js';

/**
 * THE TWO ATOMS, AS THEY APPEAR ON ANYTHING THAT CARRIES THEM.
 *
 * Phil's model for the whole product is "Category, Sub-category, Item, then the
 * Form and Knowledge atoms". An item carries its atoms BY REFERENCE (Rule 0), so
 * what an item shows is a row that names the atom — and the row OPENS the atom,
 * as its card, over whatever page you are on (`openCard`, audit 2026-11-27 R7).
 *
 * This file is that row, written once. A Products & Services item, the same item
 * as a pop-up card, a service item's card and a client company's item all render
 * these components, so the knowledge row and the request-form row behave the
 * same everywhere: the audit found the knowledge row navigating to another
 * module, the request-form row inert, and a third and fourth spelling of both in
 * the service catalog.
 *
 * It lives outside src/views/ because it is not a module — it has no page and no
 * header of its own.
 *
 * ATTACH BESIDE CREATE, IN PLACE. Both verbs open INSIDE the block they belong
 * to — a search list, or a title field — rather than as a second dialog, so the
 * same control works on a page and inside a card without stacking a dialog on a
 * dialog. CREATE authors a new TOP-LEVEL draft, links it by id, and then opens
 * the new atom's card right here; it never sends the author to another module.
 */

export const ATOM = {
  knowledge: {
    card: 'knowledge', hue: entityHue('article'), icon: BookOpen,
    one: 'atom', many: 'atoms', search: 'Search articles and guides…',
    attachTitle: 'Attach existing knowledge', createTitle: 'Create new knowledge',
  },
  form: {
    card: 'form', hue: entityHue('subform'), icon: FileQuestion,
    one: 'form', many: 'forms', search: 'Search request forms…',
    attachTitle: 'Attach an existing request form', createTitle: 'Create a new request form',
  },
};

/* The two knowledge formats, spelled the way the Knowledge module spells them so
 * an atom created here is indistinguishable from one created there. */
const FORMAT = {
  article: { value: 'article', label: 'Article', icon: BookOpen,   hue: entityHue('article'), hint: 'Rich text' },
  guide:   { value: 'guide',   label: 'Guide',   icon: LayoutGrid, hue: entityHue('guide'),   hint: 'Slides' },
};

const FORMAT_TILES = [FORMAT.article, FORMAT.guide].map(f => ({
  value: f.value, label: f.label, icon: f.icon, hint: f.hint, accent: f.hue,
}));

function labelOf(record, fallback) {
  return record?.title || record?.name || record?.label || fallback;
}

/** Course titles whose modules use this knowledge atom as a lesson. */
export function coursesUsing(courses, knowledgeId) {
  const hits = [];
  for (const c of courses || []) {
    const used = (c.modules || []).some(m => (m.lessonIds || []).includes(knowledgeId));
    if (used) hits.push(c.title || c.name || c.id);
  }
  return hits;
}

/**
 * What an asset is CALLED. No asset carries a title, a name or a label: a
 * licence is its product, a unit is its asset tag and the model it is an
 * instance of — spelled the way `Assets.jsx` spells them so a row means the same
 * thing in both modules.
 */
export function assetLabel(asset, models) {
  if (asset.kind === 'software') return asset.product || asset.id;
  const model = (models || []).find(m => m.id === asset.modelId);
  return [asset.assetTag, model ? `${model.manufacturer} ${model.name}` : null]
    .filter(Boolean).join(' · ') || asset.id;
}

/* ==================================================================== *
 * Writers — a new atom is a TOP-LEVEL draft, in the shape its own module
 * produces. The caller links it by id; nothing is nested and nothing is copied.
 * ==================================================================== */

export function createKnowledgeDraft({ title, format = 'article', audience = 'internal', ownerId = null }) {
  const id = uid('kb');
  const isGuide = format === 'guide';
  const base = {
    id,
    title,
    summary: 'No summary yet.',
    format: isGuide ? 'guide' : 'article',
    status: 'draft',
    audience,
    tags: [],
    ownerId,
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
  return id;
}

/**
 * `raises` is declared at birth. The desk reads it to tell an incident from a
 * service request, and a form on something ORDERABLE is a service request by
 * definition — leaving it unset made the same form two things depending on
 * which door the requester came through.
 */
export function createRequestForm({ name, audience = 'internal', ownerId = null, raises = 'incident' }) {
  const id = uid('sf');
  addTo('subforms', {
    id,
    name,
    description: '',
    audience,
    raises,
    routing: {},
    fields: [],
    submitLabel: 'Submit request',
    confirmation: '',
    ownerId,
    updatedAt: nowISO(),
    submissions30d: 0,
    enabled: true,
  });
  return id;
}

/* ==================================================================== *
 * The rows. Each one is a button that opens the record it names.
 * ==================================================================== */

export function KnowledgeAtomRow({ id, record, courses, onDetach }) {
  const { t, a } = useTheme();
  const missing = !record;
  const format = record?.format === 'guide' ? 'guide' : 'article';
  const hue = entityHue(format);
  const c = a(hue);
  const Icon = format === 'guide' ? LayoutGrid : BookOpen;
  const usedIn = missing ? [] : coursesUsing(courses, id);

  return (
    /* The row OPENS THE ATOM, as its card, where you are. Detach stays a separate
       control beside it, because a button cannot nest a button. */
    <div className={cx('group flex items-center gap-3', DENSITY.rowPad, t.bgHover)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', missing ? a('red').rail : c.rail)} />
      <button
        onClick={() => !missing && openCard('knowledge', id)}
        disabled={missing}
        title={missing ? undefined : `Open ${labelOf(record, id)}`}
        className={cx('flex-1 flex items-center gap-3 min-w-0 text-left',
          missing ? 'cursor-default' : 'cursor-pointer')}
      >
        <Icon size={ICON.base} className={cx(missing ? a('red').fg : c.fg, 'flex-shrink-0')} />
        <span className="flex-1 min-w-0 block">
          <span className={cx('text-sm font-medium truncate block', t.text)}>{labelOf(record, id)}</span>
          <span className="flex items-center gap-1.5 flex-wrap mt-0.5">
            {missing ? (
              <Chip accent="red" icon={AlertCircle}>Atom not found</Chip>
            ) : (
              <>
                <Chip accent={hue} icon={Icon}>{ENTITIES[format]?.label || format}</Chip>
                {record.status && <StatusPill status={record.status} />}
                {record.minutes ? <Chip accent="gray" icon={Clock}>{record.minutes} min</Chip> : null}
                {/* The product thesis, made visible where the author works: this
                    atom is not only a help article, it is teaching someone a job
                    right now. Course TITLES, never a count — chips carry values. */}
                <ChipGroup accent="indigo" icon={GraduationCap} max={2} items={usedIn} render={(x) => x} />
              </>
            )}
          </span>
        </span>
        {!missing && <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />}
      </button>
      {onDetach && <IconButton icon={X} label="Detach this knowledge" onClick={onDetach} />}
    </div>
  );
}

export function FormAtomRow({ id, record, queues, onDetach }) {
  const { t, a } = useTheme();
  const missing = !record;
  const c = a(entityHue('subform'));
  const queueId = record?.routing?.queueId;
  const queue = (queues || []).find(q => q.id === queueId);
  const fieldCount = (record?.fields || []).length;

  return (
    /* The audit's headline dead end: this row named a form on 175 of 227 items
       and opened nothing. It is the same kind of row as the knowledge one now. */
    <div className={cx('group flex items-center gap-3', DENSITY.rowPad, t.bgHover)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', missing ? a('red').rail : c.rail)} />
      <button
        onClick={() => !missing && openCard('form', id)}
        disabled={missing}
        title={missing ? undefined : `Open ${labelOf(record, id)}`}
        className={cx('flex-1 flex items-center gap-3 min-w-0 text-left',
          missing ? 'cursor-default' : 'cursor-pointer')}
      >
        <FileQuestion size={ICON.base} className={cx(missing ? a('red').fg : c.fg, 'flex-shrink-0')} />
        <span className="flex-1 min-w-0 block">
          <span className={cx('text-sm font-medium truncate block', t.text)}>{labelOf(record, id)}</span>
          <span className={cx('text-xs truncate block', t.textMuted)}>
            {missing ? id : (record.description || `${fieldCount} field${fieldCount === 1 ? '' : 's'}`)}
          </span>
        </span>
        {missing ? (
          <Chip accent="red" icon={AlertCircle}>Form not found</Chip>
        ) : queueId ? (
          // A queue owns its hue (rules.js) — borrow it so the colour means the
          // same thing here as it does in Business Rules and the workspace.
          <Chip accent={queue?.hue || entityHue('queue')} icon={Inbox}
            title={`Routes to ${labelOf(queue, queueId)}`}>{labelOf(queue, queueId)}</Chip>
        ) : (
          <Chip accent="amber" icon={AlertCircle} title="No routing rule — tickets fall to the General queue">
            General (unrouted)
          </Chip>
        )}
        {!missing && <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />}
      </button>
      {onDetach && <IconButton icon={X} label="Detach this request form" onClick={onDetach} />}
    </div>
  );
}

export function AssetLinkRow({ asset, models }) {
  const { t, e } = useTheme();
  const kind = asset.kind === 'software' ? 'software' : 'hardware';
  const c = e(kind);
  const Icon = kind === 'software' ? Key : Monitor;
  const label = assetLabel(asset, models);
  const sub = kind === 'software'
    ? [asset.vendor, asset.version].filter(Boolean).join(' · ')
    : asset.serial ? `S/N ${asset.serial}` : '';

  return (
    /* The row OPENS THE UNIT — the estate is the other half of what an item
       means — as the asset's card over this page, not as a trip to Assets. */
    <div className={cx('group flex items-center gap-3', DENSITY.rowPad, t.bgHover)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
      <button
        onClick={() => openCard('asset', asset.id)}
        title={`Open ${label}`}
        className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
      >
        <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />
        <span className="flex-1 min-w-0 block">
          <span className={cx('text-sm font-medium truncate block', t.text)}>{label}</span>
          <span className={cx('text-xs truncate block', t.textMuted)}>{sub || asset.id}</span>
        </span>
        {asset.status && <StatusPill status={asset.status} />}
        <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />
      </button>
    </div>
  );
}

/**
 * Any other record a card names — a queue, an approval policy, a licence — as
 * the same kind of row. `kind` + `id` is what it opens; without them it is a
 * plain fact and draws no chevron, so a row never looks openable when it is not.
 */
export function LinkRow({ kind, id, icon: Icon, accent = 'gray', title, subtitle, meta, missing }) {
  const { t, a } = useTheme();
  const c = a(missing ? 'red' : accent);
  const opens = !!kind && !!id && !missing;
  const inner = (
    <>
      {Icon && <Icon size={ICON.base} className={cx(c.fg, 'flex-shrink-0')} />}
      <span className="flex-1 min-w-0 block">
        <span className={cx('text-sm font-medium truncate block', t.text)}>{title}</span>
        {subtitle && <span className={cx('text-xs truncate block', t.textMuted)}>{subtitle}</span>}
      </span>
      {meta}
      {opens && <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />}
    </>
  );
  return (
    <div className={cx('flex items-center gap-3', DENSITY.rowPad, opens && t.bgHover)}>
      <span className={cx('w-1 self-stretch min-h-8 rounded-full flex-shrink-0', c.rail)} />
      {opens ? (
        <button
          onClick={() => openCard(kind, id)}
          title={`Open ${title}`}
          className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
        >
          {inner}
        </button>
      ) : (
        <div className="flex-1 flex items-center gap-3 min-w-0">{inner}</div>
      )}
    </div>
  );
}

/* ==================================================================== *
 * AtomBlock — one kind of atom on one record: the rows, and the two verbs.
 * ==================================================================== */

/**
 * @param variant   'panel' on a page (the item pane) · 'card' inside a pop-up card
 * @param kind      'knowledge' | 'form'
 * @param ids       the ids the record references, in order
 * @param single    the record holds ONE of these (a service item's request form):
 *                  attaching another replaces it
 * @param onAttach  (id) => void — omit BOTH writers and the block is read-only
 * @param onDetach  (id) => void
 * @param raises    what a form created here raises ('incident' | 'service_request')
 */
export function AtomBlock({
  variant = 'panel', kind, title, ids = [], single = false,
  ownerName = '', audience = 'internal', raises = 'incident',
  onAttach, onDetach, emptyTitle, footnote,
}) {
  const { t } = useTheme();
  const knowledge = useStore(s => s.knowledge);
  const subforms = useStore(s => s.subforms);
  const queues = useStore(s => s.queues);
  const courses = useStore(s => s.courses);
  const currentUser = useStore(s => s.currentUser);
  const [mode, setMode] = useState(null);          // null | 'attach' | 'create'

  const isKnowledge = kind === 'knowledge';
  const meta = ATOM[kind];
  const pool = (isKnowledge ? knowledge : subforms) || [];
  const rows = ids.map(id => ({ id, record: pool.find(r => r.id === id) || null }));
  const editable = !!onAttach && !!onDetach;
  const unrouted = isKnowledge ? [] : rows.filter(r => r.record && !r.record.routing?.queueId);
  const general = (queues || []).find(q => q.id === Q.GENERAL);
  const count = `${rows.length} ${rows.length === 1 ? meta.one : meta.many} attached`;

  const createAndOpen = ({ name, format }) => {
    const id = isKnowledge
      ? createKnowledgeDraft({ title: name, format, audience, ownerId: currentUser?.id || null })
      : createRequestForm({ name, audience, ownerId: currentUser?.id || null, raises });
    onAttach(id);
    setMode(null);
    // The link is saved; now show the author what they just made, right here.
    openCard(meta.card, id);
  };

  const actions = editable ? (
    <div className="flex items-center gap-2 flex-shrink-0">
      <Button
        variant="soft" accent={meta.hue} size="sm" icon={Link2} title={meta.attachTitle}
        aria-expanded={mode === 'attach'}
        onClick={() => setMode(m => (m === 'attach' ? null : 'attach'))}
      >
        {single && rows.length ? 'Change' : 'Attach existing'}
      </Button>
      <Button
        variant="solid" accent={meta.hue} size="sm" icon={Plus} title={meta.createTitle}
        aria-expanded={mode === 'create'}
        onClick={() => setMode(m => (m === 'create' ? null : 'create'))}
      >
        Create new
      </Button>
    </div>
  ) : null;

  const picker = mode === 'attach' ? (
    <AttachPicker
      kind={kind} pool={pool} attachedIds={ids} single={single}
      queues={queues} courses={courses}
      onAttach={onAttach} onDetach={onDetach}
      onDone={() => setMode(null)}
      onCreateInstead={() => setMode('create')}
    />
  ) : mode === 'create' ? (
    <CreateInline
      kind={kind} ownerName={ownerName}
      onCancel={() => setMode(null)}
      onCreate={createAndOpen}
      onAttachInstead={() => setMode('attach')}
    />
  ) : null;

  const banner = unrouted.length > 0 ? (
    <Banner
      accent="amber" icon={AlertCircle}
      title={unrouted.length === 1 ? 'One form has no routing rule' : `${unrouted.length} forms have no routing rule`}
    >
      Tickets land in <strong className={t.text}>{labelOf(general, 'General')}</strong>.
    </Banner>
  ) : null;

  const list = rows.map(({ id, record }) => (
    isKnowledge
      ? <KnowledgeAtomRow key={id} id={id} record={record} courses={courses}
          onDetach={editable ? () => onDetach(id) : undefined} />
      : <FormAtomRow key={id} id={id} record={record} queues={queues}
          onDetach={editable ? () => onDetach(id) : undefined} />
  ));

  const empty = (
    <p className={cx('text-sm', t.textMuted)}>
      {emptyTitle || (isKnowledge ? 'No knowledge attached.' : 'No request form attached.')}
    </p>
  );

  if (variant === 'card') {
    return (
      <div className={cx('px-5 py-4 border-b space-y-3', t.border)}>
        <div className="flex items-center gap-2">
          <GroupLabel>{title}</GroupLabel>
          <span className={cx('text-xs', t.textMuted)}>{count}</span>
          <Divider className="flex-1" />
          {actions}
        </div>
        {picker}
        {banner}
        {rows.length === 0
          ? empty
          : <div className={cx('rounded-xl border divide-y px-2', t.bgCard, t.borderLight, t.divideSoft)}>{list}</div>}
        {footnote && <p className={cx('text-[11px]', t.textMuted)}>{footnote}</p>}
      </div>
    );
  }

  return (
    <Panel icon={meta.icon} accent={meta.hue} title={title} subtitle={count} action={actions}>
      {picker && <div className={cx(DENSITY.cardPad, 'pb-0')}>{picker}</div>}
      {banner && <div className={cx(DENSITY.cardPad, 'pb-0')}>{banner}</div>}
      {rows.length === 0
        ? <div className={DENSITY.cardPad}>{empty}</div>
        : <div className={cx('divide-y px-4', t.divideSoft)}>{list}</div>}
      {footnote && <p className={cx('text-[11px] px-4 pb-3', t.textMuted)}>{footnote}</p>}
    </Panel>
  );
}

/**
 * ATTACH — reference something that already exists. A searchable checklist that
 * opens inside the block. Every click writes at once; "Done" only closes.
 */
function AttachPicker({ kind, pool, attachedIds, single, queues, courses, onAttach, onDetach, onDone, onCreateInstead }) {
  const { t } = useTheme();
  const [query, setQuery] = useState('');
  const isKnowledge = kind === 'knowledge';
  const meta = ATOM[kind];
  const attached = new Set(attachedIds || []);

  const q = query.trim().toLowerCase();
  const results = (pool || []).filter(rec => {
    if (!q) return true;
    const text = `${labelOf(rec, rec.id)} ${rec.summary || rec.description || ''} ${(rec.tags || []).join(' ')}`.toLowerCase();
    return text.includes(q);
  });

  return (
    <div className={cx('rounded-xl border p-3 space-y-2', t.bgSubtle, t.borderLight)}>
      <div className="flex items-center gap-2">
        <SearchInput value={query} onChange={setQuery} accent={meta.hue} placeholder={meta.search} />
        <Button variant="solid" accent={meta.hue} size="sm" icon={Check} onClick={onDone}>Done</Button>
      </div>

      {results.length === 0 ? (
        <div className="flex items-center gap-2 flex-wrap py-2">
          <span className={cx('text-sm', t.textMuted)}>
            {(pool || []).length ? 'Nothing matches.' : `No ${isKnowledge ? 'knowledge atoms' : 'request forms'} exist yet.`}
          </span>
          <Button variant="soft" accent={meta.hue} size="sm" icon={Plus} onClick={onCreateInstead}>
            Create it instead
          </Button>
        </div>
      ) : (
        <div className="max-h-64 overflow-auto space-y-1.5 pr-1">
          {results.map(rec => (
            <AttachRow
              key={rec.id}
              record={rec}
              isKnowledge={isKnowledge}
              attached={attached.has(rec.id)}
              queues={queues}
              courses={courses}
              onToggle={() => (attached.has(rec.id) ? onDetach(rec.id) : onAttach(rec.id))}
            />
          ))}
        </div>
      )}

      <p className={cx('text-[11px]', t.textMuted)}>
        {single
          ? 'One request form per item — choosing another replaces it. Attaching creates a reference. Nothing is copied.'
          : 'Attaching creates a reference. Nothing is copied.'}
      </p>
    </div>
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
      role="checkbox"
      aria-checked={attached}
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
            {/* One course title, capped, so the atom's own title keeps the row:
                a long course name used to squeeze it to three words. */}
            {usedIn.length > 0 && (
              <span className="inline-flex items-center gap-1 max-w-[13rem]" title={usedIn.join(', ')}>
                <span className="inline-flex min-w-0 flex-1">
                  <Chip accent="indigo" icon={GraduationCap}>{usedIn[0]}</Chip>
                </span>
                {usedIn.length > 1 && (
                  <span className={cx('text-[10px] px-1.5 py-0.5 rounded-full font-medium flex-shrink-0', t.bgSubtle, t.textMuted)}>
                    +{usedIn.length - 1}
                  </span>
                )}
              </span>
            )}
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

/**
 * CREATE — author a new atom from the gap you are looking at. Deliberately
 * small: a title (plus a format, for knowledge) makes the record real and links
 * it; the body, the fields and the routing are edited on the atom's own card,
 * which opens the moment this commits.
 */
function CreateInline({ kind, ownerName, onCancel, onCreate, onAttachInstead }) {
  const { t } = useTheme();
  const isKnowledge = kind === 'knowledge';
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState('article');
  const meta = ATOM[kind];
  const hue = isKnowledge ? (FORMAT[format] || FORMAT.article).hue : meta.hue;
  const ready = title.trim().length > 0;

  const submit = () => { if (ready) onCreate({ name: title.trim(), format }); };

  return (
    <div className={cx('rounded-xl border p-3 space-y-3', t.bgSubtle, t.borderLight)}>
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
          placeholder={isKnowledge
            ? `e.g. How to use ${ownerName || 'this'}`
            : `e.g. Report a problem with ${ownerName || 'this'}`}
          onChange={(ev) => setTitle(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter') { ev.preventDefault(); submit(); }
            if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); onCancel(); }
          }}
        />
      </Field>

      <div className="flex items-center gap-2 flex-wrap">
        <span className={cx('text-[11px] flex-1 min-w-[12rem]', t.textMuted)}>
          {isKnowledge
            ? 'Created as a draft and linked here. Its card opens next, over this page.'
            : 'Created unrouted and linked here. Its card opens next, over this page.'}
        </span>
        <Button variant="ghost" size="sm" icon={Link2} onClick={onAttachInstead}>Attach existing instead</Button>
        <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
        <Button variant="solid" accent={hue} size="sm" icon={Plus} disabled={!ready} onClick={submit}>
          {isKnowledge ? `Create ${(FORMAT[format] || FORMAT.article).label.toLowerCase()}` : 'Create form'}
        </Button>
      </div>
    </div>
  );
}

/* ==================================================================== *
 * Card controls — the ticket card's own idiom, for the two cards built here.
 * ==================================================================== */

/**
 * A pill that names what it CHANGES and opens a tile grid of the choices — the
 * picker the ticket card uses for status, priority and queue. An in-card picker,
 * so changing a property is never a second dialog.
 */
export function TilePicker({ label, pillLabel, icon, value, options, onChange, columns = 3, accent = 'purple', width = 'w-72', valueName, emptyLabel }) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.value === value);
  return (
    <div className="relative">
      {/* D25: with `valueName` the value is the control (ValuePill). */}
      {valueName && current ? (
        <ValuePill name={valueName} label={current.label} icon={current.icon || icon} dot={current.dot} mark={current.mark}
          hue={current.pillHue} filled={current.fill} open={open} onClick={() => setOpen(o => !o)} />
      ) : (
        <FilterPill
          icon={icon}
          label={pillLabel || (valueName ? emptyLabel || label : current?.label || label)}
          active={!pillLabel && !valueName && !!current}
          open={open}
          onClick={() => setOpen(o => !o)}
        />
      )}
      <Menu open={open} onClose={() => setOpen(false)} width={width}>
        <MenuLabel>{label}</MenuLabel>
        <div className="p-2">
          <TileGroup
            value={value}
            onChange={(v) => { onChange(v); setOpen(false); }}
            options={options}
            columns={columns}
            accent={accent}
          />
        </div>
      </Menu>
    </div>
  );
}

/** The heading of one stacked block inside a card: label · what it holds · rule · action. */
export function BlockHead({ label, note, action }) {
  const { t } = useTheme();
  return (
    <div className="flex items-center gap-2">
      <GroupLabel>{label}</GroupLabel>
      {note && <span className={cx('text-xs truncate', t.textMuted)}>{note}</span>}
      <Divider className="flex-1" />
      {action}
    </div>
  );
}
