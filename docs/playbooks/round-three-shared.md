# Round three — adding comments and note history to a card (W17.9)

Written by `r3-notes`, 2026-12-04. Worked example: `ProblemCard` in `src/views/Problems.jsx`.
Every card kind you own in `src/cards/registry.js` gets both, **except `ticket`** (its replies
and internal notes are its notes — do not touch `TicketCard`).

## 1. Imports

```js
import { CommentThread } from '@/components/CommentThread.jsx';
import { NoteHistory } from '@/components/NoteHistory.jsx';
// NoteField is unchanged in where it comes from: import { NoteField } from '@/ds';
```

## 2. The comment thread — last in the card's scroll

`CommentThread` is content only; wrap it in your card's own block so it matches the card.

```jsx
<CardBlock title="Comments">
  <CommentThread kind="problem" id={problem.id} accent={HUE} />
</CardBlock>
```

`kind` is the registry kind; `id` is the record's stored `id` (not its key). It reads and writes
`comments` itself: posting, the signed and dated list, and Remove for an Administrator (inline
confirm). Write nothing to `comments` yourself — smoke fails if any other file does.

## 3. Note history — two props, one line

Tell every `NoteField` which record and field it belongs to. That alone records a `noteVersions`
entry on each Save, after your `onSave` has written the note:

```jsx
<NoteField value={record.notes} onSave={(text) => patch({ notes: text })}
  history={{ kind: 'asset', id: record.id, field: 'notes' }} />
<NoteHistory kind="asset" id={record.id} field="notes" className="mt-1" />
```

`field` is the property name the note lives in. Put `NoteHistory` directly under the note, and
**outside** any edit/read toggle, so the history is reachable while the note reads as prose too.
It renders nothing until the first Save, then a "N versions" button that opens the versions in
place, newest first (marked Current), each signed and dated. Without `history`, a `NoteField`
behaves exactly as it did.

## 4. Who is an Administrator

`import { isAdministrator, signedInPerson } from '@/lib/roles.js'` — `role === 'admin'`, the role
Users already shows as "Administrator". You should not need it: `CommentThread` applies it. (The
integrator may move it into `src/lib/people.js`; follow the import that is on `main`.)

## 5. Prove it — four paths on one of your cards

Copy `problems.comment.post`, `problems.comment.no-edit`, `problems.comment.remove` and
`problems.note.history` from `test/nav/service.json` and change the start, the record and the
note's label. What each asserts:

- **post** — `aria:Write a comment` → `type:…` → `Post comment`; `expect_text` the body,
  `expect_card_text` `"alex rivera · aug 16, 2026"` (the signature exists only if it posted).
- **no-edit** — the same presses, then
  `"expect_absent": { "within": "[data-relayhq-comment]", "text": "edit" }`. It fails
  `absent-scope-missing` if no comment is in the card on top (so it cannot pass on an empty thread)
  and `text-present` if a comment reads, or has an aria-label/title starting with, "edit". The key
  takes one object or an array of them; `within` is any CSS selector inside the top dialog.
- **remove** — then `Remove` → `Remove comment`; `expect_card_text` `"removed by alex rivera"`.
- **history** — save the note twice (`Save …` twice), press `2 versions`;
  `expect_card_text` the FIRST wording in curly quotes, e.g. `"“Restart the sync agent.”"`. The
  quotes are what make it strict: the second version prints with a different closing quote.
  Use a note that starts empty so the caret lands at the end both times.

All four mutate; give each `"hold_ms": 120`.
