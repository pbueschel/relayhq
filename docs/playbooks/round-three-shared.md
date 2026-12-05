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
