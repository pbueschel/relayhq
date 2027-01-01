# Playbook — extending RelayHQ without breaking the look

Read this before adding a screen. The live counterpart is `#/design`, which renders the real
components; this file is the prose that does not fit on a page.

## The one-minute version

A module is a header, a list, and a card. The header is `ModuleHeader` — every module view opens
with it and `test/smoke.js` fails one that does not. A row opens its record as a card over the page;
it never navigates.

```jsx
import React from 'react';
import {
  DENSITY, ENTITIES,
  ModuleHeader, FilterBar, ScopedSearch, SubTabs, PageBody, ListRow,
  Button, Modal, subsetLabel,
} from '@/ds';
import { useStore } from '@/store/store.js';
import { navigate, openCard } from '@/lib/router.js';
import { CardMissing } from '@/cards/CardHost.jsx';
import { Inbox, Plus } from 'lucide-react';

const HUE = ENTITIES.ticket.hue;   // rose — `accent` takes a HUE, so resolve the entity's once
const MENU = [{ value: 'open', label: 'Open' }, { value: 'all', label: 'All' }];

export default function MyView({ route }) {
  const items = useStore(s => s.tickets);
  const [search, setSearch] = React.useState('');
  const menu = MENU.some(m => m.value === route.sub) ? route.sub : 'open';   // the menu is in the address
  const shown = items.filter(x => (menu === 'all' || x.status === 'open') && x.title.includes(search));

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ModuleHeader
        icon={Inbox} module="workspace" accent={HUE} title="Tickets"
        subtitle={subsetLabel(shown.length, items.length, `${items.length} tickets`)}
        nav={<SubTabs inline items={MENU} value={menu} onChange={(v) => navigate('myview', v)} />}
        primary={<Button variant="grad" module="workspace" icon={Plus}>New ticket</Button>}
        filterBar={
          <FilterBar accent={HUE}
            search={<ScopedSearch value={search} onChange={setSearch} scope={`${items.length} tickets`} accent={HUE} />} />
        }
      />
      <PageBody>
        <div className={DENSITY.rowGap}>
          {shown.map(x => (
            <ListRow key={x.id} accent={HUE} title={x.title} onClick={() => openCard('ticket', x.id)} />
          ))}
        </div>
      </PageBody>
    </div>
  );
}

// The record's card: a NAMED export at module scope, mounted by the card host — not by MyView.
export function TicketCard({ id, onClose }) {
  const ticket = useStore(s => s.tickets.find(x => x.id === id || x.key === id));
  if (!ticket) return <CardMissing kind="ticket" id={id} />;
  return (
    <Modal record open onClose={onClose} accent={HUE} size="modalXl" title={ticket.title}>
      …
    </Modal>
  );
}
```

`PageHeader` still exists in `src/ds/nav.jsx` and is not the module header: it carries no menu and
no filter row. Do not open a module with it.

## Where colour comes from

Three layers, and you should almost always be at the top one.

1. **Entity kind** — `const HUE = ENTITIES.ticket.hue;` at module scope, then `<ListRow accent={HUE}>`,
   `<IconTile accent={HUE}>`. The registry in `tokens.js` maps kind → hue (`entityHue(kind)` does the
   same lookup, and `useTheme().e(kind)` returns the class set). Use this whenever the thing on
   screen *is* an entity. **`accent` takes a hue, not a kind:** `accent="ticket"` is not one of the
   eighteen hues and silently falls back to gray (`accentSet` in `src/ds/accents.js`).
2. **Raw hue** — `const c = a('amber')`. For UI that is not an entity: a warning banner, a
   highlight. `c` then gives you `soft`, `softStrong`, `softHover`, `fg`, `fgOnSoft`, `border`,
   `borderStrong`, `solid`, `solidHover`, `dot`, `rail`, `ring`.
3. **Surfaces** — `t.bg`, `t.bgCard`, `t.bgInput` (checkboxes and code only), `t.text`, `t.textSecondary`, `t.textMuted`,
   `t.border`, `t.borderLight`, `t.modal`, `t.overlay`. Everything neutral comes from here.

**Never** interpolate. `` `bg-${hue}-500` `` compiles to nothing — Tailwind resolves classes by
scanning source text and cannot see a runtime string. `test/smoke.js` fails the build if you do.

If you need a neutral surface `t` does not have, that is a token gap: add it to both `LIGHT` and
`DARK` in `tokens.js`. Do not inline a grey — the smoke gate rejects it, and rightly, because a
hardcoded grey is invisible in one of the two themes.

## Controls: raised or a well

Phil, 2026-12-28, on the soft-controls mockups: *"I like these changes, lets go ahead and implement
them throughout the platform."* Two surfaces replace the 1px outline a control used to wear.

- **Raised** — a thing you press. A button, a filter, a menu's trigger, the active segment.
- **Well** — a thing you type in, or the track a segmented set sits in.

Use the component first: `Button` (`outline` is the neutral raised one), `FilterPill`, `ValuePill`,
`MultiSelectFilter`, `SubTabs inline`, `TileGroup`, `Input`, `Textarea`, `Select`, `SearchInput`,
`ScopedSearch`, `Tooltip`, and `AssigneeControl` (`src/components/`) for who a record is with. When a
control has to be built by hand, it takes its surface from `t`:

| Token | For |
|---|---|
| `t.press` | a button: raised, with its hover and its keyboard outline |
| `t.raised` | the raised surface alone: a box that HOLDS buttons, the active segment, a tooltip |
| `t.field` | an input: the well, with its hover and placeholder. Add `a(hue).ring` for focus |
| `t.well` | the well alone: a segmented track, a box of checkboxes |
| `t.segment` | a segment at rest, inside a well |
| `t.drop` | the dashed target. It means "this takes a file" and nothing else |
| `t.focus` | the keyboard outline, for a pressed thing with a surface of its own |

They set colour, not width: pair them with `border` so a control is the same size as its neighbours.
A box that holds a field (a search with an icon in it) uses `a(hue).ringWithin` instead of `ring`.
The light or night version is chosen in `tokens.js` like every other token; the shadows are
`--shadow-raised` and its siblings in `src/index.css`, and only `tokens.js` names those.

A raised shadow is about 6px deep. Inside a box that scrolls it is clipped, so give that box room
(`FilterBar` shows how: full height, side padding, the same negative margin).

What is **not** a control keeps its line: a card, a list row, code, a checkbox, a read-only value, a
lifecycle step. A status chip keeps its own fill. The one place a search box is raised rather than a
well is a portal's home page, where it sits on a color wash or a picture and a gray well goes muddy.

`test/smoke.js` (guard 2b) fails any control that brings the outline back, and `test/contrast.js`
holds text on both surfaces to 4.5:1.

## Choosing a hue for a new entity

Add it to `ENTITIES` in `tokens.js`. Pick a hue no sibling entity already uses in the same view.
If two entities share a hue, that must *mean* something — `lesson` and `article` share blue because
a lesson is a knowledge atom, and `project` and `projectTask` share violet because a project task
belongs to a project. Sharing by accident is a bug.

## Words: staff are Specialists

Support staff are called **Specialist**; **Agent** only ever means software (Phil, 2027-01-01). The
stored role value stays `'agent'`, so print a role through `ROLE_LABEL` (`src/lib/roles.js`), and
`test/smoke.js` fails on text that calls staff an agent: allow software wording in its `AGENT_ALLOW`.

## Density

Start from the constants; do not pick a padding.

- Rows in a list: `DENSITY.rowGap` between, `DENSITY.rowPad` inside.
- Cards and panels: `DENSITY.cardPad`.
- Icons: `ICON.base` (14) inline, `ICON.md`/`ICON.lg` in headers, `ICON.tile` (24) in a large tile,
  `ICON.empty` (40) in an empty state.

The direction of travel is always tighter. v1 went `p-6`→`p-4`, `p-5`→`p-3.5`, icons 18–20→14,
`space-y-3`→`space-y-2`, `line-clamp-2`→`line-clamp-1`. These constants are the end state of that,
so a new surface should start dense rather than needing the same pass again.

## Chips show values, not counts

`<ChipGroup items={people} render={p => p.name} max={2} />` renders the real names and an overflow
badge whose tooltip lists the rest. Never render "3 CC'd". This came up repeatedly in v1 and applies
broadly — queues, labels, members, affected services, everything.

## Condensing inside a nested pane

Use **container queries**, not `md:`/`lg:`. Viewport breakpoints respond to the window and fire at
the wrong moment when the element sits inside a sub-pane that is narrower than the window.

The reference implementation is the lens bar, in `index.css`:

```css
.lens-shell { container-type: inline-size; }
.lens-track, .lens-group { gap: clamp(2px, 1.3cqw, 8px); }
.lens-pill { padding-left: clamp(8px, 2cqw, 18px); padding-right: clamp(8px, 2cqw, 18px); }
```

Tighten continuously first; wrap only as a last resort.

## The record card

**A record is a pop-up card, never a three-panel page, and it opens over the page you are on.** The
rule and its history are in `CLAUDE.md` ("The record is a pop-up card. Never a three-panel page.");
this is how it is built. The contract every module works to is `docs/playbooks/phase3-build.md` §1–§3.

- **The frame is `src/cards/`.** `registry.js` lists every kind of record and the named export its
  card must have (`ticket → Workspace.jsx › TicketCard`, `knowledge → Knowledge.jsx › KnowledgeCard`,
  …) — one card per kind, one table. `CardHost.jsx` is mounted once in the shell; it reads the
  address and mounts the card. **A module does not mount its own record modal.**
- **`openCard(kind, id)`** (`src/lib/router.js`) is the one way to show a record. It puts
  `?card=kind:id` on the current page and leaves the path alone, so the page behind does not move
  and closing returns to it. A row click is `openCard`; so is every chip, link and reference that
  names a record, in your module or anyone else's. `navigate()` changes page — the nav bar and a
  module's own menu — and is never used to show a record in another module.
- **The address has two parts.** `#/module/menu` names the page; `?card=kind:id` names the card.
  The second path segment is only ever the menu.
- **A card is** `export function XCard({ id, onClose })` at module scope in its view file. It finds
  its own record in the store from `id` and renders `<CardMissing kind="x" id={id} />` (from
  `@/cards/CardHost.jsx`) when there is none. A kind whose card is not built yet still opens: the
  host says the record cannot be opened here yet instead of failing.
- **The `record` prop on `Modal`.** The card's outer `<Modal>` carries `record`. That is what lets
  the frame show the back link. A dialog opened *from* a card never carries it.
- **The back link.** One card on screen: a card opened from a card replaces it, and the frame shows
  one step back to the card it replaced, named by that record. The stack is in memory, so a reloaded
  or pasted link opens its card with nothing beneath it.
- **A card names its attachments as links.** What is attached to the record — its atoms, its linked
  records — is visible on arrival, and every one of them opens with `openCard`. A name that cannot
  be followed is a defect.
- **Anatomy** is the ticket card's: tinted header · pill and action strip · read-first body in
  stacked blocks · footer with one primary action. Read first; edit in place. Prefer an in-card
  picker to a second dialog; a second dialog is safe (`useDismiss` keeps a stack, so a press inside
  it is not a press outside the card) but it is a second kind of step.

Two modules are granted exceptions and are pages: the Products & Services tree editor and the
Automations canvas (`test/record-rule.js`). Do not add a third without Phil.

## Modals

Always `<Modal>`. It gives you the pinned header, `flex-1 overflow-auto` body, pinned footer, and a
`border-2` in the entity accent so a glance at the frame tells you what you are editing. It renders
through a portal on `document.body`, so nested modals are never clipped by a parent's overflow —
v1's `z-[110]` workaround is no longer needed.

Destructive cascades use `<ConfirmDelete>`, which requires typing the record's exact name.

## Components live at module scope

Never declare a component inside another component's body:

```jsx
// WRONG — remounts on every parent render, losing focus and local state
export default function View() {
  const Row = ({ x }) => <div>{x.name}</div>;
  …
}
```

This was v1's single biggest structural cost: every inner component was redefined per render, so
React unmounted and remounted it. Editors that held local state depended on that behaviour, which
made the pattern load-bearing and hard to unwind. Do not reintroduce it.

Local editor state is fine — just put the component at module scope and pass what it needs.

## Reading and writing state

```jsx
const tickets = useStore(s => s.tickets);          // subscribes to that slice only
const open = useStore(s => s.tickets.filter(t => t.status === 'open'));  // also fine —
                                                    // results are shallow-compared
addTo('tickets', { id: uid('tkt'), … });
patchIn('tickets', id, { status: 'resolved' });
removeFrom('tickets', id);
```

Selectors returning fresh arrays are safe: the store shallow-compares and reuses the previous
result, so you will not spin. Cross-domain seed ids come from `@/store/seed/ids.js`.

## Before you call it done

The gates are the six `CLAUDE.md` lists under *Verification gates*, and that list is the authority —
if this copy and `CLAUDE.md` differ, `CLAUDE.md` is right:

```
bun test/smoke.js          # content guards, DS invariants, seed referential integrity, header conformance
bun test/engines.js        # condition + approval engine behaviour
bun run build              # must be clean
bun test/render-check.js   # headless Chrome over all routes — RUN THIS ALONE
bun test/width-check.js    # header shape across four widths — RUN THIS ALONE
bun test/card-check.js     # every record opens as a pop-up card in ≤3 clicks — RUN THIS ALONE
```

The three Chrome gates each start their own static server; never run two at once. For navigation
there is also `bun scripts/nav-replay.js <map.json>`, which replays click paths with real mouse
presses (run it alone too; it is not a gate yet — `plan.md` W16.1).

The smoke gate is not a formality; it encodes the rules above as executable guards. If it fails,
the fix is almost always to use the design system rather than to relax the guard.
