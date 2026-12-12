import React, { useMemo, useState } from 'react';
import {
  Settings2, SlidersHorizontal, GripVertical, ArrowUp, ArrowDown, Plus, Pencil, Lock, Archive,
  ArchiveRestore, Eye, Trash2, LayoutTemplate, Check,
} from 'lucide-react';
import {
  useTheme, cx, ICON,
  Button, IconButton, Chip, Card, GroupLabel, Banner, Divider,
  Field, Input, Textarea, Select, Toggle, TileGroup,
  Modal, SubTabs, PageBody, ModuleHeader, ListRow, DENSITY, entityHue,
} from '@/ds';
import { useStore, update, uid, getState } from '@/store/store.js';
import { navigate, openCard } from '@/lib/router.js';
import { useMultiCompany } from '@/lib/tenancy.js';
import { isAdministrator, signedInPerson } from '@/lib/roles.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { navGroups } from '@/App.jsx';
import { MODULE_SECTIONS, KIND_LABEL, sectionsOf } from '@/config/sections/index.js';
import {
  FIELD_TYPES, TYPE_LABEL, CARRYING_KINDS, canCarry, hasChoices, placementsOn, kindsOf, usage, inUse,
  withAddedField, withMovedPlacement, withPatchedField, withRemovedPlacement, nameProblem, keyProblem, suggestKey,
} from '@/lib/fields.js';
import { RETENTION_KEY } from '@/lib/renewals.js';
import { portalLook, lookSummary } from '@/lib/portalLook.js';
import { NewRecordModal } from '@/views/Forms.jsx';
import {
  CHOICE_LISTS, listsForCard, listEntries, carriedLine, renameRefusal, deleteRefusal, nameProblem as listNameProblem,
  addEntryIn, renameEntryIn,
} from '@/lib/choiceLists.js';
import { deleteRecord } from '@/lib/deleteRecord.js';

/**
 * Configuration — what each module's cards let people edit, and the custom fields
 * placed on them (round three, W17.12, 2026-12-04).
 *
 * Phil (F1): *"a top-level menu bar that takes us through each left side panel
 * item and what can be configured/added. Imagine a panel that shows you what is
 * user editable, then a section below that shows custom fields. the custom field
 * will then produce a pop-up that asks what section of the panel item you want to
 * add a custom field to, then a drag and drop item to add the field, name it, and
 * add the common eight"*. And (F6): required is *"administrator toggled when
 * added in the configuration panel"*.
 *
 *   - The menu (click two) has one entry per sidebar item, in sidebar order, at
 *     #/configuration/<module>. Configuration itself is left out — it has no cards.
 *   - For the chosen module, one block per card kind it owns: WHAT PEOPLE CAN EDIT
 *     (from src/config/sections/<module>.js — it describes the card, read only),
 *     then CUSTOM FIELDS grouped by section. A row opens the field as its card,
 *     `?card=field:<id>` (three clicks: Configuration › module › field). Rows
 *     drag to reorder within and between sections; Move up / Move down do the
 *     same from the keyboard.
 *   - "Add custom field" is a pop-up: the section, then a new field (name, one of
 *     the eight types, choices, help, Required) or an existing one, then its
 *     position. Save writes the definition and the placement together.
 *   - Only an Administrator changes anything. Everyone else reads the page.
 *   - The Assets entry also holds the one setting W17.11 needs: how long the
 *     record of an ended agreement is kept.
 *   - The Portals entry (W17.10.3), after Library, is not a sidebar item: it lists
 *     every portal with a summary of its home page's look, and a row opens that
 *     portal's card (`?card=portalform:<id>`), where the look is changed.
 *
 * In the single-company build the Companies module is not in the sidebar, but a
 * company still carries fields (Customer tier) — the contacts on Users belong to
 * companies — so the Users entry describes the company card too.
 */

const MODULE = 'rules';
const HUE = 'slate';

/** The setting W17.11 reads: years to keep an ended agreement's record, or null for forever.
 * Defined beside the function that honors it (`applyEndedAgreements`), so the two cannot drift. */
export { RETENTION_KEY };
const RETENTION_OPTIONS = [
  { value: '', label: 'Forever' },
  ...[1, 2, 3, 5, 7, 10].map(n => ({ value: String(n), label: `${n} year${n === 1 ? '' : 's'}` })),
];

const selectState = s => s;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Is the signed-in person an Administrator? */
function useAdmin() {
  const currentUser = useStore(s => s.currentUser);
  const directory = useStore(s => s.directory);
  return isAdministrator(signedInPerson({ currentUser, directory }));
}

/** The Portals entry (W17.10.3): not a sidebar item, so it is placed by hand, after Library. */
const PORTALS_ENTRY = { id: 'portals', label: 'Portals' };

/** The menu: the sidebar's items, in its order, without this page — and Portals after Library. */
function useMenu() {
  const multiCompany = useMultiCompany();
  return useMemo(() => navGroups(multiCompany).flatMap(g => g.items)
    .filter(item => item.id !== 'configuration' && MODULE_SECTIONS[item.id])
    .flatMap(item => (item.id === 'library' ? [item, PORTALS_ENTRY] : [item])), [multiCompany]);
}

/** The card kinds a menu entry describes. */
function kindsFor(moduleId, multiCompany) {
  const kinds = Object.keys(MODULE_SECTIONS[moduleId] || {});
  if (moduleId === 'users' && !multiCompany) kinds.push('company');
  return kinds;
}

const write = (fn) => update(s => ({ ...s, ...fn(s) }));

/* ==================================================================== *
 * The page
 * ==================================================================== */

export default function Configuration({ route }) {
  const { t } = useTheme();
  const menu = useMenu();
  const multiCompany = useMultiCompany();
  const admin = useAdmin();
  const state = useStore(selectState);
  const [adding, setAdding] = useState(null);   // the kind a field is being added to
  const [creatingPortal, setCreatingPortal] = useState(false);

  const sub = menu.some(m => m.id === route?.sub) ? route.sub : menu[0]?.id;
  const current = menu.find(m => m.id === sub);
  const kinds = kindsFor(sub, multiCompany);
  const placed = kinds.filter(canCarry).reduce((n, k) => n + placementsOn(state, k).filter(x => !x.def.archived).length, 0);
  const portals = state.forms || [];
  const subtitle = sub === 'portals'
    ? `Portals · ${plural(portals.length, 'portal')} · each one's home page look`
    : current ? `${current.label} · ${plural(kinds.length, 'card')} · ${plural(placed, 'custom field')}` : 'Nothing to configure';

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0">
      <ModuleHeader
        icon={Settings2}
        module={MODULE}
        title="Configuration"
        subtitle={subtitle}
        nav={
          <SubTabs inline value={sub} onChange={(v) => navigate('configuration', v)}
            /* No icons: ten entries is the longest menu row in the app, and the sidebar
             * beside it already pairs each name with its icon. */
            items={menu.map(m => ({ value: m.id, label: m.label }))} />
        }
        primary={sub === 'portals'
          ? <Button variant="grad" module="forms" icon={Plus} className="whitespace-nowrap" onClick={() => setCreatingPortal(true)}>New portal</Button>
          : undefined}
      />
      <PageBody width="max-w-5xl">
        <div className="space-y-4">
          {!admin && (
            <Banner accent="sky" icon={Eye} title="You are reading Configuration">
              Only an Administrator can add, change, reorder or archive fields and change settings.
            </Banner>
          )}
          {sub === 'assets' && <RetentionSetting admin={admin} value={state.settings?.[RETENTION_KEY] ?? null} />}
          {sub === 'portals' ? <PortalsList portals={portals} /> : (
            <>
              {kinds.map(kind => (
                <KindBlock key={kind} kind={kind} state={state} admin={admin} onAdd={() => setAdding(kind)} />
              ))}
              {!kinds.length && <p className={cx('text-sm', t.textMuted)}>This module has no cards to configure.</p>}
            </>
          )}
        </div>
      </PageBody>
      {/* The same creation flow Library › Forms uses; on Create the new portal's card opens. */}
      <NewRecordModal kind={creatingPortal ? 'portal' : null} onClose={() => setCreatingPortal(false)} />
      {adding && <AddFieldDialog kind={adding} moduleId={sub} state={state} onClose={() => setAdding(null)} />}
    </div>
  );
}

/* ==================================================================== *
 * Portals — each portal's home page look (W17.10.3)
 * ==================================================================== */

const AUDIENCE_LABEL = { internal: 'Internal — employees', external: 'External — customers', both: 'Everyone' };

function PortalsList({ portals }) {
  const { t } = useTheme();
  if (!portals.length) return <p className={cx('text-sm', t.textMuted)}>There are no portals yet. Add one under Library › Forms.</p>;
  return (
    <Card className="overflow-hidden">
      <div className={cx('px-4 py-3 border-b flex items-center gap-2', t.border, t.bgSubtle)}>
        <h3 className={cx('text-sm font-semibold', t.text)}>Portal home pages</h3>
      </div>
      <div className={DENSITY.rowGap}>
        {portals.map(p => <PortalLookRow key={p.id} portal={p} />)}
      </div>
    </Card>
  );
}

function PortalLookRow({ portal }) {
  const { t } = useTheme();
  const look = portalLook(portal);
  return (
    <ListRow
      accent={entityHue('form')}
      icon={LayoutTemplate}
      title={portal.name}
      subtitle={`${AUDIENCE_LABEL[portal.audience] || AUDIENCE_LABEL.internal} · ${lookSummary(portal)}`}
      meta={(
        <span className="flex items-center gap-3">
          {look.brandHue && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className={cx('w-3.5 h-3.5 rounded-sm flex-shrink-0', look.brandFill)} />
              <span className={cx('text-xs', t.textMuted)}>{look.brandLabel}</span>
            </span>
          )}
          <span className={cx('text-xs w-16 text-right', portal.published ? t.textSecondary : t.textMuted)}>
            {portal.published ? 'Published' : 'Draft'}
          </span>
        </span>
      )}
      onClick={() => openCard('portalform', portal.id)}
    />
  );
}

/* ==================================================================== *
 * Assets › the record of an ended agreement (W17.11)
 * ==================================================================== */

function RetentionSetting({ admin, value }) {
  const { t } = useTheme();
  const set = (v) => update(s => ({ ...s, settings: { ...s.settings, [RETENTION_KEY]: v === '' ? null : Number(v) } }));
  return (
    <Card className="p-4 space-y-2">
      <div className="flex items-center gap-2">
        <GroupLabel>Settings</GroupLabel>
        <Divider className="flex-1" />
      </div>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <p className={cx('text-sm font-medium', t.text)}>Keep the record of an ended agreement</p>
          <p className={cx('text-xs', t.textMuted)}>
            When an agreement ends, its seats are released and one audit record says who held what. This is how long that record is kept.
          </p>
        </div>
        {admin ? (
          <Select accent={HUE} className="w-40" aria-label="Keep the record of an ended agreement"
            value={value == null ? '' : String(value)} options={RETENTION_OPTIONS}
            onChange={(e) => set(e.target.value)} />
        ) : (
          <span className={cx('text-sm font-medium', t.text)}>{value == null ? 'Forever' : plural(value, 'year')}</span>
        )}
      </div>
    </Card>
  );
}

/* ==================================================================== *
 * One card kind: what people can edit, then its custom fields
 * ==================================================================== */

function KindBlock({ kind, state, admin, onAdd }) {
  const { t } = useTheme();
  const sections = sectionsOf(kind);
  const label = KIND_LABEL[kind] || kind;
  return (
    <Card className="overflow-hidden" data-relayhq-config-kind={kind}>
      <div className={cx('px-4 py-3 border-b flex items-center gap-2', t.border, t.bgSubtle)}>
        <h3 className={cx('text-sm font-semibold', t.text)}>{label} card</h3>
        <span className={cx('text-xs', t.textMuted)}>{plural(sections.length, 'section')}</span>
      </div>
      <EditableBlock kind={kind} sections={sections} />
      {listsForCard(kind).map(list => (
        <ChoiceListBlock key={list} kind={list} state={state} admin={admin} />
      ))}
      <CustomFieldsBlock kind={kind} sections={sections} state={state} admin={admin} onAdd={onAdd} />
    </Card>
  );
}

function BlockHead({ title, note, action }) {
  const { t } = useTheme();
  return (
    <div className="flex items-center gap-2 min-w-0">
      <GroupLabel className="flex-shrink-0">{title}</GroupLabel>
      {note && <span className={cx('text-xs truncate min-w-0', t.textMuted)}>{note}</span>}
      <Divider className="flex-1 min-w-4" />
      {action}
    </div>
  );
}

/* ==================================================================== *
 * Lists of choices (W17.10.12.3) — the words a card offers in a picker:
 * ticket labels, task tags, departments, job functions. One row each: the
 * name, how many records carry it, Rename and Delete. Rename rewrites every
 * record in one write and says how many; Delete is a two-step confirm on the
 * row with the count, through deleteRecord. A word a directory supplies is
 * refused in one sentence naming the directory.
 * ==================================================================== */

function ChoiceListBlock({ kind, state, admin }) {
  const { t } = useTheme();
  const def = CHOICE_LISTS[kind];
  const entries = listEntries(state, kind);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [addError, setAddError] = useState(null);
  const [renaming, setRenaming] = useState(null);   // entry id
  const [deleting, setDeleting] = useState(null);   // entry id
  const [said, setSaid] = useState(null);            // the last thing done, in words

  const add = () => {
    const name = draft.trim();
    const problem = listNameProblem(getState(), kind, name);
    if (problem) { setAddError(`${problem} Not added.`); return; }
    update(s => addEntryIn(s, kind, name, { makeId: () => uid('jf') }).state);
    const landed = listEntries(getState(), kind).some(e => e.name === name);
    setSaid(landed ? `Added “${name}”.` : `“${name}” was not saved. Try again.`);
    if (landed) { setDraft(''); setAddError(null); setAdding(false); }
  };

  return (
    <section className={cx('px-4 py-3 space-y-2 border-b', t.border)} data-relayhq-choice-list={kind}>
      <BlockHead title={def.title}
        note={`${plural(entries.length, def.noun, `${def.noun}s`)} offered on the ${def.card} card`}
        action={admin && !adding && (
          <Button size="sm" variant="outline" icon={Plus} onClick={() => { setAdding(true); setSaid(null); }}>
            {`Add ${def.noun}`}
          </Button>
        )} />
      {said && <p role="status" className={cx('text-xs', t.textSecondary)}>{said}</p>}
      {adding && (
        <div className="flex items-start gap-2">
          <Field error={addError} className="flex-1 max-w-sm">
            <Input autoFocus accent={HUE} aria-label={`New ${def.noun}`} placeholder={`New ${def.noun}`} value={draft}
              onChange={(e) => { setDraft(e.target.value); setAddError(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') setAdding(false); }} />
          </Field>
          <Button size="sm" variant="outline" icon={Check} disabled={!draft.trim()} onClick={add}>Add</Button>
          <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setDraft(''); setAddError(null); }}>Cancel</Button>
        </div>
      )}
      {entries.length === 0 ? (
        <p className={cx('text-sm', t.textMuted)}>{`No ${def.noun}s yet.`}</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-0.5">
          {entries.map(entry => (
            <ChoiceRow key={entry.id} kind={kind} entry={entry} state={state} admin={admin}
              renaming={renaming === entry.id} deleting={deleting === entry.id}
              onRename={() => { setDeleting(null); setRenaming(entry.id); setSaid(null); }}
              onDelete={() => { setRenaming(null); setDeleting(entry.id); setSaid(null); }}
              onDone={(words) => { setRenaming(null); setDeleting(null); if (words) setSaid(words); }} />
          ))}
        </div>
      )}
    </section>
  );
}

function ChoiceRow({ kind, entry, state, admin, renaming, deleting, onRename, onDelete, onDone }) {
  const { t } = useTheme();
  const def = CHOICE_LISTS[kind];
  const carried = carriedLine(state, kind, entry.id);
  const [name, setName] = useState(entry.name);
  const [error, setError] = useState(null);

  const save = () => {
    const to = name.trim();
    if (to === entry.name) { onDone(null); return; }
    const before = getState();
    const refused = renameRefusal(before, kind, entry.id) || listNameProblem(before, kind, to, entry.id);
    if (refused) { setError(`${refused} Not renamed.`); return; }
    let result = null;
    update(s => { result = renameEntryIn(s, kind, entry.id, to); return result.state; });
    const landed = listEntries(getState(), kind).some(e => e.name === to);
    if (!landed || !result || result.refused) { setError(result?.refused ? `${result.refused} Not renamed.` : 'The rename was not saved. Try again.'); return; }
    const also = result.logic ? ` and ${plural(result.logic, 'rule that tests for it', 'rules that test for it')}` : '';
    onDone(result.carried ? `Renamed on ${result.carried}${also}.` : `Renamed “${entry.name}” to “${to}”.`);
  };

  const remove = () => {
    const summary = deleteRecord(kind, entry.id);
    if (summary?.refused) { setError(summary.refused); return; }
    const gone = !listEntries(getState(), kind).some(e => e.id === entry.id);
    onDone(gone ? `Deleted “${entry.name}”${carried ? `; ${carried} lost it` : ''}.` : `“${entry.name}” was not deleted. Try again.`);
  };

  if (renaming) {
    return (
      <div className="flex items-start gap-2 py-1 sm:col-span-2">
        <Field error={error} className="flex-1 max-w-sm">
          <Input autoFocus accent={HUE} aria-label={`Rename ${def.noun} ${entry.name}`} value={name}
            onFocus={(e) => e.target.select()}
            onChange={(e) => { setName(e.target.value); setError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') onDone(null); }} />
        </Field>
        <Button size="sm" variant="outline" icon={Check} onClick={save}>Save name</Button>
        <Button size="sm" variant="ghost" onClick={() => onDone(null)}>Cancel</Button>
      </div>
    );
  }

  /* A delete the list cannot take is said when it is asked, before anything is offered. */
  const refused = deleting ? deleteRefusal(state, kind, entry.id) : null;

  return (
    <div className={cx('flex items-center gap-2 py-1 min-w-0', (deleting || error) && 'sm:col-span-2')}>
      <span className={cx('text-sm font-medium truncate', t.text)}>{entry.name}</span>
      <span className={cx('text-xs truncate min-w-0', t.textMuted)}>{carried ? `On ${carried}` : 'Not used yet'}</span>
      <span className="flex-1" />
      {deleting ? (
        refused ? (
          <span className="flex items-center gap-1.5 min-w-0" role="group" aria-label="Cannot delete">
            <span role="alert" className={cx('text-xs min-w-0', t.text)}>{refused}</span>
            <Button variant="outline" size="xs" onClick={() => onDone(null)}>Keep it</Button>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 flex-shrink-0" role="group" aria-label="Confirm delete">
            <span className={cx('text-xs', t.text)}>{carried ? `On ${carried}; they will lose it.` : 'Nothing carries it.'}</span>
            <Button variant="outline" size="xs" onClick={() => onDone(null)}>Keep</Button>
            <Button variant="solid" accent="red" size="xs" icon={Trash2} onClick={remove}>{`Delete ${def.noun}`}</Button>
          </span>
        )
      ) : error ? (
        <span className="flex items-center gap-1.5 min-w-0">
          <span role="alert" className={cx('text-xs min-w-0', t.text)}>{error}</span>
          <Button variant="outline" size="xs" onClick={() => { setError(null); onDone(null); }}>Keep it</Button>
        </span>
      ) : admin && (
        <span className="flex items-center gap-0.5 flex-shrink-0">
          <Button variant="ghost" size="xs" icon={Pencil} aria-label={`Rename ${def.noun} ${entry.name}`} onClick={() => { setName(entry.name); setError(null); onRename(); }}>
            Rename
          </Button>
          <Button variant="ghost" size="xs" icon={Trash2} aria-label={`Delete ${def.noun} ${entry.name}`} onClick={onDelete}>
            Delete
          </Button>
        </span>
      )}
    </div>
  );
}

/** What people can edit — read only: it describes the card. */
function EditableBlock({ kind, sections }) {
  const { t } = useTheme();
  const noun = (KIND_LABEL[kind] || kind).toLowerCase();
  return (
    <section className={cx('px-4 py-3 space-y-2 border-b', t.border)}>
      <BlockHead title="What people can edit" note={`The ${noun} card, section by section`} />
      <p className={cx('text-xs flex items-center gap-3 flex-wrap', t.textMuted)}>
        <span className="inline-flex items-center gap-1"><Pencil size={ICON.xs} /> Editable: anyone who can work the record changes it on the card</span>
        <span className="inline-flex items-center gap-1"><Lock size={ICON.xs} /> Fixed: shown, worked out from other records, or set by an action</span>
      </p>
      <div className="space-y-1.5">
        {sections.map(sec => (
          <div key={sec.id} className="grid grid-cols-[10rem_minmax(0,1fr)] gap-3 items-start">
            <span className={cx('text-xs font-medium pt-1', t.textSecondary)}>{sec.label}</span>
            <span className="flex items-center gap-1.5 flex-wrap min-w-0">
              {sec.fields.map(fl => (
                <Chip key={fl.label} accent={fl.editable ? 'emerald' : 'gray'} icon={fl.editable ? Pencil : Lock}
                  title={fl.editable ? 'Editable' : 'Fixed'}>
                  {fl.label}
                </Chip>
              ))}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The custom fields placed on a kind, grouped by section, with drag and Move up / Move down. */
function CustomFieldsBlock({ kind, sections, state, admin, onAdd }) {
  const { t, a } = useTheme();
  const [dragging, setDragging] = useState(null);
  const many = (CARRYING_KINDS[kind]?.many || '').toLowerCase();

  if (!canCarry(kind)) {
    return (
      <section className="px-4 py-3 space-y-2">
        <BlockHead title="Custom fields" />
        <p className={cx('text-sm', t.textMuted)}>
          Custom fields are not offered on this card yet. This round they go on tickets, changes, units, licenses, agreements, tasks, people and companies.
        </p>
      </section>
    );
  }

  const all = placementsOn(state, kind);
  const live = all.filter(x => !x.def.archived);
  const archived = all.filter(x => x.def.archived);
  /* Card order, then anything placed in a section the card no longer has, so nothing is lost. */
  const known = new Set(sections.map(s => s.id));
  const groups = [
    ...sections.map(s => ({ id: s.id, label: s.label, rows: live.filter(x => x.placement.sectionId === s.id) })),
    ...[...new Set(live.map(x => x.placement.sectionId).filter(id => !known.has(id)))]
      .map(id => ({ id, label: `${id} (not on the card)`, rows: live.filter(x => x.placement.sectionId === id) })),
  ];
  const order = groups.map(g => g.id);

  const move = (placementId, sectionId, position) => write(s => withMovedPlacement(s, placementId, sectionId, position));
  /* Move up at the top of a section goes to the end of the section before it; Move down
   * at the bottom, to the start of the next. The keyboard reaches every place a drag can. */
  const step = (row, dir) => {
    const g = groups.findIndex(x => x.id === row.placement.sectionId);
    const at = groups[g].rows.findIndex(r => r.placement.id === row.placement.id);
    if (dir < 0 && at > 0) return move(row.placement.id, groups[g].id, at - 1);
    if (dir > 0 && at < groups[g].rows.length - 1) return move(row.placement.id, groups[g].id, at + 1);
    const next = groups[g + dir];
    if (next) move(row.placement.id, next.id, dir < 0 ? next.rows.length : 0);
  };
  const first = (row) => order.indexOf(row.placement.sectionId) === 0 && groups[0].rows[0]?.placement.id === row.placement.id;
  const last = (row) => {
    const g = groups[groups.length - 1];
    return g.id === row.placement.sectionId && g.rows[g.rows.length - 1]?.placement.id === row.placement.id;
  };
  const dropOn = (sectionId, position) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    const id = dragging || e.dataTransfer.getData('text/plain');
    if (id) move(id, sectionId, position);
    setDragging(null);
  };

  const shown = dragging ? groups : groups.filter(g => g.rows.length);

  return (
    <section className="px-4 py-3 space-y-3">
      <BlockHead title="Custom fields"
        note={live.length ? `${plural(live.length, 'field')} on ${many}` : `None on ${many} yet`}
        action={admin && <Button size="sm" variant="soft" accent={HUE} icon={Plus} onClick={onAdd}>Add custom field</Button>} />
      {!live.length && !dragging && (
        <p className={cx('text-sm', t.textMuted)}>
          {admin ? 'Add one, and it shows on every card of this kind, in the section you choose.' : 'Nothing has been added here.'}
        </p>
      )}
      {shown.map(g => (
        <div key={g.id} className="space-y-1"
          onDragOver={(e) => { if (dragging) e.preventDefault(); }}
          onDrop={dropOn(g.id, g.rows.length)}>
          <p className={cx('text-xs font-medium', t.textSecondary)}>{g.label}</p>
          {g.rows.map((row, i) => (
            <FieldRow key={row.placement.id} row={row} state={state} admin={admin}
              dragging={dragging === row.placement.id}
              onDragStart={(e) => { setDragging(row.placement.id); e.dataTransfer.setData('text/plain', row.placement.id); e.dataTransfer.effectAllowed = 'move'; }}
              onDragEnd={() => setDragging(null)}
              onDrop={dropOn(g.id, i)}
              onUp={first(row) ? null : () => step(row, -1)}
              onDown={last(row) ? null : () => step(row, 1)} />
          ))}
          {!g.rows.length && (
            <div className={cx('text-xs px-3 py-2 rounded-lg border border-dashed', t.borderLight, t.textMuted)}>Drop a field here</div>
          )}
        </div>
      ))}
      {archived.length > 0 && (
        <div className="space-y-1">
          <p className={cx('text-xs font-medium', t.textSecondary)}>Archived — hidden from the card, every value kept</p>
          {archived.map(row => <FieldRow key={row.placement.id} row={row} state={state} admin={false} />)}
        </div>
      )}
      {dragging && <p className={cx('text-xs', a(HUE).fg)}>Drop it on a field to take that place, or on a section to go last in it.</p>}
    </section>
  );
}

function FieldRow({ row, state, admin, dragging, onDragStart, onDragEnd, onDrop, onUp, onDown }) {
  const { t } = useTheme();
  const { def } = row;
  const others = kindsOf(state, def.id).filter(k => k !== row.placement.kind).map(k => CARRYING_KINDS[k]?.many).filter(Boolean);
  const filled = Object.values(usage(state, def)).reduce((n, x) => n + x, 0);
  return (
    <div
      draggable={admin}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(e) => { if (admin) e.preventDefault(); }}
      onDrop={onDrop}
      data-relayhq-field-row={def.key}
      className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border', t.borderLight, t.bgCard, dragging && 'opacity-50')}>
      {admin && <GripVertical size={ICON.base} aria-hidden="true" className={cx('flex-shrink-0 cursor-grab', t.textMuted)} />}
      <button type="button" onClick={() => openCard('field', def.id)}
        className="flex-1 min-w-0 text-left rounded">
        <span className={cx('text-sm font-medium block truncate', t.text)}>{def.name}</span>
        <span className={cx('text-xs block truncate', t.textMuted)}>
          {[TYPE_LABEL[def.type], others.length && `also on ${others.join(', ')}`, `filled on ${plural(filled, 'record')}`].filter(Boolean).join(' · ')}
        </span>
      </button>
      {def.required && <Chip accent="amber">Required</Chip>}
      {def.archived && <Chip accent="gray" icon={Archive}>Archived</Chip>}
      {admin && (
        <span className="flex items-center gap-0.5 flex-shrink-0">
          <IconButton icon={ArrowUp} label={`Move ${def.name} up`} disabled={!onUp} onClick={onUp || undefined}
            className={!onUp ? 'opacity-30' : ''} />
          <IconButton icon={ArrowDown} label={`Move ${def.name} down`} disabled={!onDown} onClick={onDown || undefined}
            className={!onDown ? 'opacity-30' : ''} />
        </span>
      )}
    </div>
  );
}

/* ==================================================================== *
 * Add custom field — the pop-up
 * ==================================================================== */

const NEW_ROW = '__new__';

function AddFieldDialog({ kind, moduleId, state, onClose }) {
  const { t, a } = useTheme();
  const sections = sectionsOf(kind);
  const noun = CARRYING_KINDS[kind]?.one || kind;
  const [sectionId, setSectionId] = useState(null);
  const [mode, setMode] = useState('new');           // 'new' | 'existing'
  const [name, setName] = useState('');
  const [type, setType] = useState('text');
  const [choices, setChoices] = useState('');
  const [help, setHelp] = useState('');
  const [required, setRequired] = useState(false);
  const [existingId, setExistingId] = useState(null);
  const [position, setPosition] = useState(null);    // null = last
  const [failed, setFailed] = useState(null);
  const [tried, setTried] = useState(false);         // Add field was pressed: say what is missing
  const [keyText, setKeyText] = useState(null);      // null = follow the suggestion

  const onKind = new Set(placementsOn(state, kind).map(x => x.def.id));
  const reusable = (state.fieldDefs || []).filter(d => !d.archived && !onKind.has(d.id));
  const existing = reusable.find(d => d.id === existingId) || null;
  const choiceList = choices.split('\n').map(s => s.trim()).filter(Boolean);
  /* Two names (Phil, 12-05): the display name a person reads, and the canonical name a record
   * stores the value under — suggested as <sidebar item>_<card kind>_<display name> until the
   * Administrator types their own. Each is checked as it is typed once it has anything in it,
   * and on Add field always. */
  const key = keyText == null ? suggestKey(state, moduleId, kind, name) : keyText;
  const nameError = mode === 'new' && (tried || name !== '') ? nameProblem(state, name, null, [kind]) : null;
  const keyError = mode === 'new' && (tried || keyText != null) ? keyProblem(state, key) : null;
  const choicesError = mode === 'new' && tried && hasChoices(type) && !choiceList.length ? 'Give it at least one choice' : null;

  const fieldName = mode === 'existing' ? existing?.name : name.trim();
  const canTry = !!sectionId && (mode === 'existing' ? !!existing : true);
  const ready = !!sectionId && (mode === 'existing'
    ? !!existing
    : !nameProblem(state, name, null, [kind]) && !keyProblem(state, key) && (!hasChoices(type) || choiceList.length > 0));

  const sectionRows = sectionId
    ? placementsOn(state, kind).filter(x => !x.def.archived && x.placement.sectionId === sectionId)
    : [];
  const at = position == null ? sectionRows.length : Math.min(position, sectionRows.length);
  const rows = [...sectionRows.map(x => ({ id: x.placement.id, name: x.def.name })), ];
  rows.splice(at, 0, { id: NEW_ROW, name: fieldName || 'The new field' });

  const save = () => {
    setTried(true);
    if (!ready) return;
    try {
      write(s => withAddedField(s, {
        kind, sectionId, position: at,
        field: mode === 'existing' ? { fieldId: existing.id } : { name, key, type, choices: choiceList, help, required },
        ids: { fieldId: uid('fld'), placementId: uid('fpl') },
      }));
    } catch (err) {
      setFailed(String(err?.message || err));
      return;
    }
    onClose();
  };

  return (
    <Modal open onClose={onClose} accent={HUE} size="modalLg" icon={SlidersHorizontal}
      title="Add custom field" subtitle={`On every ${noun} card`}
      footer={
        <>
          <span role={failed ? 'alert' : undefined} className={cx('text-xs min-w-0 truncate', t.textMuted)}>
            {failed ? `Not added — ${failed}` : ready ? `${fieldName} goes in ${sections.find(s => s.id === sectionId)?.label}, position ${at + 1}.` : 'Choose a section and a field.'}
          </span>
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="grad" module={MODULE} icon={Plus} disabled={!canTry} onClick={save}>Add field</Button>
          </div>
        </>
      }
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <GroupLabel>1 · Which section of the {noun} card</GroupLabel>
          <div className="grid gap-1.5 grid-cols-2">
            {sections.map(sec => {
              const on = sec.id === sectionId;
              return (
                <button key={sec.id} type="button" aria-pressed={on}
                  onClick={() => { setSectionId(sec.id); setPosition(null); }}
                  className={cx('text-left px-3 py-2 rounded-lg border text-sm transition-colors',
                    on ? cx(a(HUE).soft, a(HUE).borderStrong, t.text) : cx(t.borderLight, t.textSecondary, t.bgHover))}>
                  {sec.label}
                </button>
              );
            })}
          </div>
        </div>

        {sectionId && (
          <div className="space-y-3">
            <GroupLabel>2 · The field</GroupLabel>
            <SubTabs value={mode} onChange={(v) => setMode(v)}
              items={[{ value: 'new', label: 'A new field' }, { value: 'existing', label: 'Use an existing field', count: reusable.length }]} />
            {mode === 'new' ? (
              <div className="space-y-3">
                <div className="grid gap-3 grid-cols-2">
                  <Field label="Display name" hint="What people read on the card." error={nameError}>
                    <Input accent={HUE} aria-label="Field name" value={name} autoFocus
                      placeholder="e.g. Data owner" onChange={(e) => setName(e.target.value)} />
                  </Field>
                  <Field label="Canonical name" error={keyError}
                    hint={keyText == null ? 'Suggested: sidebar item, card, field. Fixed once a record holds a value.' : 'Fixed once a record holds a value.'}>
                    <Input accent={HUE} aria-label="Canonical name" value={key} className="font-mono"
                      onChange={(e) => setKeyText(e.target.value)} />
                  </Field>
                </div>
                <Field label="Type" hint="Set once. A field's type cannot change after it is added.">
                  <TileGroup accent={HUE} columns={4} value={type} onChange={setType}
                    options={FIELD_TYPES.map(x => ({ value: x.value, label: x.label, hint: x.hint }))} />
                </Field>
                {hasChoices(type) && (
                  <Field label="Choices" hint="One per line." error={choicesError}>
                    <Textarea accent={HUE} rows={4} aria-label="Choices" value={choices}
                      onChange={(e) => setChoices(e.target.value)} />
                  </Field>
                )}
                <Field label="Help text" hint="Shown under the field while it is being filled in.">
                  <Input accent={HUE} aria-label="Help text" value={help} onChange={(e) => setHelp(e.target.value)} />
                </Field>
                <Toggle accent={HUE} checked={required} onChange={setRequired} label="Required to close" />
                <p className={cx('text-xs -mt-1', t.textMuted)}>
                  Staff cannot close or resolve a record while a required field is empty. Nobody on the portal is ever stopped by it.
                </p>
              </div>
            ) : reusable.length ? (
              <div className="space-y-1">
                {reusable.map(d => {
                  const on = d.id === existingId;
                  const where = kindsOf(state, d.id).map(k => CARRYING_KINDS[k]?.many).filter(Boolean);
                  return (
                    <button key={d.id} type="button" aria-pressed={on} onClick={() => setExistingId(d.id)}
                      className={cx('w-full text-left px-3 py-2 rounded-lg border transition-colors',
                        on ? cx(a(HUE).soft, a(HUE).borderStrong) : cx(t.borderLight, t.bgHover))}>
                      <span className={cx('text-sm font-medium block', t.text)}>{d.name}</span>
                      <span className={cx('text-xs block', t.textMuted)}>
                        {[d.key, TYPE_LABEL[d.type], where.length ? `on ${where.join(', ')}` : 'not placed anywhere', d.required && 'required to close'].filter(Boolean).join(' · ')}
                      </span>
                    </button>
                  );
                })}
                <p className={cx('text-xs', t.textMuted)}>It is the same field: one name, one list of choices, wherever it shows.</p>
              </div>
            ) : (
              <p className={cx('text-sm', t.textMuted)}>Every field is already on this card.</p>
            )}
          </div>
        )}

        {sectionId && (
          <PositionStep rows={rows} at={at} sectionLabel={sections.find(s => s.id === sectionId)?.label}
            onMove={(to) => setPosition(Math.max(0, Math.min(to, sectionRows.length)))} />
        )}
      </div>
    </Modal>
  );
}

/** Step 3: drag the new field among the section's fields, or move it with the buttons. */
function PositionStep({ rows, at, sectionLabel, onMove }) {
  const { t, a } = useTheme();
  const [over, setOver] = useState(null);
  return (
    <div className="space-y-2">
      <GroupLabel>3 · Its place in {sectionLabel}</GroupLabel>
      <div className="space-y-1">
        {rows.map((r, i) => {
          const mine = r.id === NEW_ROW;
          return (
            <div key={r.id}
              draggable={mine}
              onDragStart={(e) => { if (mine) e.dataTransfer.setData('text/plain', NEW_ROW); }}
              onDragOver={(e) => { e.preventDefault(); setOver(i); }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); setOver(null); onMove(i > at ? i - 1 : i); }}
              className={cx('flex items-center gap-2 px-2 py-1.5 rounded-lg border',
                mine ? cx(a(HUE).soft, a(HUE).borderStrong) : cx(t.borderLight, t.bgCard),
                over === i && !mine && a(HUE).ring)}>
              <GripVertical size={ICON.base} aria-hidden="true" className={cx('flex-shrink-0', mine ? 'cursor-grab' : 'opacity-30', t.textMuted)} />
              <span className={cx('text-sm flex-1 min-w-0 truncate', mine ? cx('font-medium', t.text) : t.textSecondary)}>{r.name}</span>
              {mine && (
                <>
                  <Chip accent={HUE}>New</Chip>
                  <IconButton icon={ArrowUp} label="Move the new field up" disabled={i === 0} onClick={() => onMove(at - 1)}
                    className={i === 0 ? 'opacity-30' : ''} />
                  <IconButton icon={ArrowDown} label="Move the new field down" disabled={i === rows.length - 1} onClick={() => onMove(at + 1)}
                    className={i === rows.length - 1 ? 'opacity-30' : ''} />
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className={cx('text-xs', t.textMuted)}>The card shows a section's custom fields after its built-in ones, in this order.</p>
    </div>
  );
}

/* ==================================================================== *
 * A field, opened as a card — `?card=field:<id>`
 * ==================================================================== */

export function FieldCard({ id, onClose }) {
  const state = useStore(selectState);
  const def = (state.fieldDefs || []).find(d => d.id === id || d.key === id) || null;
  if (!def) return <CardMissing kind="field" id={id} />;
  return <FieldCardBody def={def} state={state} onClose={onClose} />;
}

function FieldCardBody({ def, state, onClose }) {
  const { t } = useTheme();
  const admin = useAdmin();
  const used = inUse(state, def);
  const counts = usage(state, def);
  const placements = (state.fieldPlacements || []).filter(p => p.fieldId === def.id);
  const [choiceText, setChoiceText] = useState((def.choices || []).join('\n'));
  const [nameDraft, setNameDraft] = useState(def.name);
  const [nameError, setNameError] = useState(null);
  const [refused, setRefused] = useState(null);
  /* Every write goes through the store-side check; a refused one leaves the store as it was
   * and says why, beside the control that asked. */
  const patch = (fields) => {
    try { write(s => withPatchedField(s, def.id, fields)); return null; } catch (err) { return String(err?.message || err); }
  };
  const rename = (value) => {
    setNameDraft(value);
    const problem = nameProblem(state, value, def.id);
    setNameError(problem);
    if (!problem) setNameError(patch({ name: value }));
  };
  const act = (fields) => setRefused(patch(fields));
  const [keyDraft, setKeyDraft] = useState(def.key);
  const [keyError, setKeyError] = useState(null);
  const rekey = (value) => {
    setKeyDraft(value);
    const problem = keyProblem(state, value, def.id);
    setKeyError(problem);
    if (!problem) setKeyError(patch({ key: value }));
  };

  return (
    <Modal record open size="modalLg" accent={HUE} icon={SlidersHorizontal} onClose={onClose}
      title={def.name}
      /* The canonical name is read here as text: while a field holds no values it is edited in a
       * box below, and a box's value is not text a reader (or a test) sees as the card's words. */
      subtitle={`Custom field · ${TYPE_LABEL[def.type] || def.type} · ${def.key}`}
      bodyClassName="p-0"
      footer={
        <>
          <span role={refused ? 'alert' : undefined} className={cx('text-xs min-w-0 truncate', t.textMuted)}>
            {refused ? `Not done — ${refused}` : def.archived ? 'Archived: hidden from every card, every value kept.' : 'Fields are archived, never deleted.'}
          </span>
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onClose}>Close</Button>
            {admin && (def.archived
              ? <Button variant="soft" accent={HUE} icon={ArchiveRestore} onClick={() => act({ archived: false })}>Restore</Button>
              : <Button variant="soft" accent="amber" icon={Archive} onClick={() => act({ archived: true })}>Archive</Button>)}
          </div>
        </>
      }
    >
      <div className={cx('px-5 py-2.5 border-b flex items-center gap-2 flex-wrap', t.border, t.bgSubtle)}>
        {def.archived ? <Chip accent="gray" icon={Archive}>Archived</Chip> : <Chip accent="emerald">Active</Chip>}
        {def.required && <Chip accent="amber">Required to close</Chip>}
        {!admin && <Chip accent="sky" icon={Eye}>Read only</Chip>}
      </div>

      <CardSection title="The field">
        <div className="grid gap-3 grid-cols-2">
          <Field label="Display name" error={nameError}>
            {admin
              ? <Input accent={HUE} aria-label="Name" value={nameDraft} onChange={(e) => rename(e.target.value)}
                  onBlur={() => { if (nameError) { setNameDraft(def.name); setNameError(null); } }} />
              : <p className={cx('text-sm', t.text)}>{def.name}</p>}
          </Field>
          <Field label="Type" hint="Set when the field was added.">
            <p className={cx('text-sm', t.text)}>{TYPE_LABEL[def.type] || def.type}</p>
          </Field>
          <Field label="Canonical name" error={keyError}
            hint={used ? 'Fixed: records hold values under it.' : 'Can change until a record holds a value.'}>
            {admin && !used
              ? <Input accent={HUE} aria-label="Canonical name" className="font-mono" value={keyDraft}
                  onChange={(e) => rekey(e.target.value)}
                  onBlur={() => { if (keyError) { setKeyDraft(def.key); setKeyError(null); } }} />
              : <p className={cx('text-sm font-mono', t.text)}>{def.key}</p>}
          </Field>
          <Field label="Required">
            {admin
              ? <Toggle accent={HUE} checked={!!def.required} onChange={(v) => patch({ required: v })} label="Required to close" />
              : <p className={cx('text-sm', t.text)}>{def.required ? 'Required to close' : 'Not required'}</p>}
          </Field>
        </div>
        <Field label="Help text shown under it">
          {admin
            ? <Input accent={HUE} aria-label="Help text" value={def.help || ''} onChange={(e) => patch({ help: e.target.value })} />
            : <p className={cx('text-sm', t.text)}>{def.help || 'None'}</p>}
        </Field>
        {hasChoices(def.type) && (
          <Field label="Choices" hint={admin ? 'One per line. A value already given keeps its words if its choice is taken away.' : null}>
            {admin
              ? <Textarea accent={HUE} rows={4} aria-label="Choices" value={choiceText}
                  onChange={(e) => { setChoiceText(e.target.value); patch({ choices: e.target.value.split('\n') }); }} />
              : <p className={cx('text-sm', t.text)}>{(def.choices || []).join(' · ')}</p>}
          </Field>
        )}
      </CardSection>

      <CardSection title="Where it shows" last>
        {placements.length ? (
          <div className="space-y-1">
            {placements.map(p => (
              <div key={p.id} className={cx('flex items-center gap-2 px-3 py-1.5 rounded-lg border', t.borderLight)}>
                <span className={cx('text-sm flex-1 min-w-0', t.text)}>
                  {CARRYING_KINDS[p.kind]?.many || p.kind}
                  <span className={t.textMuted}> › {sectionsOf(p.kind).find(s => s.id === p.sectionId)?.label || p.sectionId}</span>
                </span>
                <span className={cx('text-xs', t.textMuted)}>filled on {plural(counts[p.kind] || 0, 'record')}</span>
                {admin && (
                  <IconButton icon={Trash2} label={`Take it off ${(CARRYING_KINDS[p.kind]?.many || p.kind).toLowerCase()}`}
                    onClick={() => write(s => withRemovedPlacement(s, p.id))} />
                )}
              </div>
            ))}
            {admin && <p className={cx('text-xs', t.textMuted)}>Taking a field off a card hides it there; the values stay on the records.</p>}
          </div>
        ) : (
          <p className={cx('text-sm', t.textMuted)}>Not placed on any card. Add it to one from Configuration.</p>
        )}
      </CardSection>
    </Modal>
  );
}

function CardSection({ title, last, children }) {
  const { t } = useTheme();
  return (
    <section className={cx('px-5 py-4 space-y-3', !last && 'border-b', !last && t.border)}>
      <div className="flex items-center gap-2"><GroupLabel>{title}</GroupLabel><Divider className="flex-1" /></div>
      {children}
    </section>
  );
}
