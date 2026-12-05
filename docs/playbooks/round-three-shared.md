# Round three — adding comments and note history to a card (W17.9)

Written by `r3-notes`, 2026-12-04. Worked example: `ProblemCard` in `src/views/Problems.jsx`.
Every card kind you own in `src/cards/registry.js` gets both, **except `ticket`** (its replies
and internal notes are its notes — do not touch `TicketCard`).

## 1. Imports

```js
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
```

## 2. The comment thread — last in the card's scroll

`CommentThread` is content only; wrap it in your card's own block so it matches the card.

```jsx
<CardBlock title="Comments">
  <CommentThread kind="problem" id={problem.id} accent={HUE} />
</CardBlock>
```

`kind` is the registry kind; `id` the record's stored `id` (not its key). It does all the writing
(post; Remove for an Administrator, confirmed inline). Smoke fails if any other file writes `comments`.
Administrator is `isAdministrator(person)` in `src/lib/roles.js` — `role === 'admin'`, the role Users
shows as "Administrator"; follow whatever import `main` has if it moves into `src/lib/people.js`.

## 3. Note history — two props, one line

Tell every `NoteField` which record and field it belongs to. That alone records a `noteVersions`
entry on each Save, after your `onSave` has written the note:

```jsx
<NoteField value={record.notes} onSave={(text) => patch({ notes: text })}
  history={{ kind: 'asset', id: record.id, field: 'notes' }} />
<NoteHistory kind="asset" id={record.id} field="notes" className="mt-1" />
```

`field` is the note's property name. Put `NoteHistory` directly under the note and **outside** any
edit/read toggle. It renders nothing until the first Save, then "N versions", which opens them in
place, newest first. Without `history`, a `NoteField` behaves exactly as before.

## 4. Prove it — four paths on one of your cards

Copy `problems.comment.post`, `.comment.no-edit`, `.comment.remove` and `problems.note.history`
from `test/nav/service.json`; change the start, the record and the note's label. All four mutate;
give each `"hold_ms": 120`.

- **post** — `aria:Write a comment` → `type:…` → `Post comment`; `expect_text` the body,
  `expect_card_text` `"alex rivera · aug 16, 2026"` (the signature exists only if it posted).
- **no-edit** — the same presses, then
  `"expect_absent": { "within": "[data-relayhq-comment]", "text": "edit" }`. It fails
  `absent-scope-missing` if no comment is in the card on top (so it cannot pass on an empty thread)
  and `text-present` if a comment reads, or has an aria-label/title starting with, "edit". The key
  takes one object or an array of them; `within` is any CSS selector inside the top dialog.
- **remove** — then `Remove` → `Remove comment`; `expect_card_text` `"removed by alex rivera"`.
- **history** — save twice, press `2 versions`; `expect_card_text` the FIRST wording in curly
  quotes (`"“Restart the sync agent.”"`) — the quotes make it strict. Use a note that starts empty.

# Custom fields on a card (W17.12)

Written by `r3-fields`, 2026-12-05. Worked example: `ChangeCard` in `src/views/Changes.jsx`
(search `ChangeFields`). Carrying kinds this round: `ticket`, `change`, `asset` (unit), `license`
(a software asset — the `asset` card, read as `license`), `contract`, `task`, `person`, `company`.

## 1. Make your sections file true

`src/config/sections/<module>.js` exports `SECTIONS = { kind: [{ id, label, fields: [{ label, editable }] }] }`
— the card's sections in on-screen order, the built-in fields in each, `editable: true` when a
person can change it on the card. `r3-fields` drafted it by reading your card; correct it. Configuration
shows it as "What people can edit", and a section `id` is where a field is placed. Never rename an id a
placement uses (smoke: every placement's section exists).

## 2. A slot in every section of every carrying card

```js
import { CustomFieldSlot, useCanClose } from '@/components/CustomFieldSlot.jsx';
import { missingSentence } from '@/lib/fields.js';
```
```jsx
<CustomFieldSlot kind="asset" record={asset} sectionId="facts" accent={HUE}
  onChange={(patch) => patchIn('assets', asset.id, patch)} editing={editing} />
```
Last thing inside the section, after the built-in facts. `onChange(patch)` gets `{ custom }`; write it
like any property. Omit `onChange` where the record is read-only (a Read grant, the portal). Pass the
section's `editing` switch if it has one; omit it otherwise and the slot offers "Fill in N empty custom
fields". `bare` renders cells only, to sit inside your own facts grid. Required + empty always shows
"Required". `asset` works for both units and licenses — the slot reads `record.kind`.

## 3. canClose wherever the record is closed or resolved

```jsx
const closeCheck = useCanClose('ticket', ticket);                 // { ok, missing: ['Cost center'] }
// disable Close / Resolve while !closeCheck.ok, and say missingSentence(closeCheck.missing)
```
Pure form: `canClose(kind, record, { state, portal })` from `@/lib/fields.js`. Pass `{ portal: true }`
on the portal — a requester is never stopped. Rules and automations do not call it.

## 4. Prove it — one path

Edit a seeded value on one of your cards: `select:` the new choice (a select counts two clicks), press
"Done with custom fields" or leave edit mode, and `expect_card_text` the value — it shows as text only
once stored. Seeded: Cost center (people › who-they-are, tickets › requester, units › facts), Business
criticality (units, licenses, agreements › facts), Customer tier (companies › who-they-are, tickets ›
requester). Add `eval` reading `record.custom` from `relayhq.demo.v1`.

## 5. American spelling (W17.13)

Every file in `src/` is held to American spelling: smoke scans string literals and JSX text against a
list of British families (-ise, -our, -re, doubled l, licence, and so on) and fails on any hit, with
`file:line`. There is no list to add a file to. Fix the text — never a store key, id, prop or status
value, which the scanner skips. A string that truly must stay British (input matching, a quoted
name) gets one entry in `AMERICAN_ALLOW` in `test/smoke.js`: file + exact string + reason; an entry
that stops matching fails the gate. When you change words a click map or a test presses or asserts,
change that string in the same commit (`test/`, and `docs/design/nav-audit/maps/fixes.json`, which
`nav-check` also replays; the other audit maps are a dated record and are left alone).

## 6. Things that bite (found proving the change card, 2026-12-05)

- **Two names per field** (Phil, 12-05). `name` is the display name; `key` is the canonical name the
  value is stored under (`record.custom[key]`). The canonical name is suggested as
  `<sidebar item>_<card kind>_<field>`, editable until a record holds a value, unique across the
  instance. A display name may repeat across kinds of record, never twice on one kind. Never read a
  value by display name.
- `canClose` returns `{ ok, missing }`, not a boolean. Test `.ok`.
- A software asset is placement kind `license`; pass `kind="asset"` to the slot and `canClose` and
  they work it out from `record.kind`.
- **Assert what is text, not what is in a box.** An `<input>`'s value is not in the card's
  `innerText`, so `expect_card_text` cannot see it. And an open `<select>` puts EVERY option in
  `innerText`, so asserting a choice while the slot is in edit mode proves nothing — leave edit mode
  ("Done with custom fields" or the block's own switch) first; the value then shows as text.
- **Never press a disabled button in a path.** `Button` carries `pointer-events-none` when disabled,
  so the press falls through and the replayer reports "occluded". Assert the blocker sentence
  (`missingSentence`) with `expect_card_text`, and read `button.disabled` in `eval`.
- The company card is configured under Users in the single-company build and under Companies with
  `?mc=1` — one place each, never both.
- The spelling guard treats a string that is one lower-case token with no spaces (`'cancelled'`,
  `'name,email,organisation'`) as a key or id, and skips it. Words people read must not be
  shaped like that.
- **`locked`** (m-users, F5, 2026-12-05) — optional `{ [def.key]: 'reason' }`, keyed by canonical
  name. A locked field shows its value, a lock and the reason as text, offers no control and is not
  counted by "Fill in N"; the slot refuses to write it even if asked. The person card passes
  `{ cost_center: 'Managed by Northwind directory' }` while the directory owns that mapping row.
  Omit it and nothing changes.
