# Round three — the builders' contract

**Written by the lead, 2026-12-04. Read this whole file before you touch anything.** It adds to
`CLAUDE.md` and to `docs/playbooks/phase3-build.md` (§1–§8 still hold: how a record opens, what you
may touch, how to prove a click path, how to hand over). Where this file and that one disagree,
this one wins. The work items are in `plan.md` → **E17**; the survey with every `file:line` is
`docs/design/2026-12-04-round-three-inventory.md`.

You are one of several Opus agents. You know only what is written here and in your own brief. If
something you need is not written, **ask the lead (SendMessage to `team-lead`) — do not guess, and
do not design.** A question costs a minute; a wrong guess is repeated in every module.

## 1. How we work

- **Your own worktree and branch.** `git -C ~/Developer/relayhq worktree add ~/Developer/relayhq-wt/<name> -b r3/<name>`
  from the commit your brief names. Work only there. Never edit `~/Developer/relayhq` itself.
- **Commit as you go**, small commits, each message ending
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. A stop must lose nothing.
- **Do not merge, rebase onto, or push anything.** One integrator merges. Do not edit `plan.md`,
  `CLAUDE.md`, `docs/worklog.md` or `docs/decisions.md` — those are the lead's. (The journals agent
  is the one exception, for the two journals only.)
- **Stay in your files.** Your brief lists the files you own. If the fix you need is in someone
  else's file or a shared one, message the lead with the exact change; do not make it.
- **bun, not node/npm. There is no `timeout` command.** Never suppress stderr. Never pipe a gate
  into `tail`/`head` and then read `$?` — run it plainly, redirect to a file, read the exit code.
- **Chrome runs one at a time, across all agents.** `render-check`, `width-check`, `card-check`,
  `gen-shots` and any Chrome you start yourself go through `bun scripts/chrome-lock.js <command>`.
  **`scripts/nav-replay.js` and `test/nav-check.js` take the same lock themselves — run them
  directly, never under `chrome-lock`**, or the wrapper holds the lock while the replayer waits on
  it: a deadlock that blocks every agent for 45 minutes (found the hard way, 2026-12-04).
  Closing a card with `key:Escape` is fine again as of the `r3/escape` fix: the replayer no
  longer stalls about five seconds per click after an Escape, Enter or space press (2026-12-05).
- **Never end your turn waiting for a background job's notice.** In this session those notices
  were lost again and again: agents sat idle for twenty minutes to two hours beside a finished run
  (2026-12-04 and 12-05). Run a gate in the foreground with a long tool timeout (up to ten
  minutes). If a job must run longer than that, start it in the background and check its output
  file yourself every couple of minutes until it has its `exit=` line.
- **Never weaken a guard to get green**: no `probe: false`, no `KNOWN_VIOLATIONS` entry, no deleted
  assertion, no lengthened wait. If a guard is wrong, say so to the lead with the evidence.
- **Three products.** Every change must make sense for internal service management, external
  customer service and training. Rule 0 (an atom is referenced, never copied) stands.

## 2. Proving your work

Before you report, run in your worktree and keep the full output of each in
`<scratchpad>/<your-name>/` (the scratchpad path is in your brief; use only your own subfolder):

```
bun test/smoke.js      > smoke.txt   2>&1; echo "exit=$?" >> smoke.txt
bun test/engines.js    > engines.txt 2>&1; echo "exit=$?" >> engines.txt
bun run build          > build.txt   2>&1; echo "exit=$?" >> build.txt
bun scripts/chrome-lock.js bun test/render-check.js > render.txt 2>&1; echo "exit=$?" >> render.txt
bun scripts/chrome-lock.js bun test/width-check.js  > width.txt  2>&1; echo "exit=$?" >> width.txt
bun scripts/chrome-lock.js bun test/card-check.js   > card.txt   2>&1; echo "exit=$?" >> card.txt
```

Then replay **your own maps only** — every map in `test/nav/` you changed — with
`bun scripts/nav-replay.js --strict --shots <a scratch dir> test/nav/<map>.json` (the form in
`phase3-build.md` §7; **not** under `chrome-lock`, see §1), output to a file the same way. The integrator runs the complete `nav-check`.

**Every behaviour you add gets a replay path that would fail without it.** A path that presses a
thing and checks only that "something opened" proves nothing; assert the text that only the right
result shows. Empty output is not a pass: open the file and read the count.

**Your report** (under 250 words): branch and last commit; what you built, by work item; each gate's
exit code and its count line, copied from the file; every choice you made that the owner might want
to make differently, one line each, with what you chose and why; anything you did not finish. Say
plainly what failed. Do not write "all gates pass" — give the numbers.

## 3. What is being built

### W17.1 — one answer to "is this person active?"  (agent: `r3-people`)

`src/lib/people.js`, new:
- `isActive(person)` — true unless `person.status` is `'suspended'` or `'deprovisioned'`. A person
  with no status is active (as `statusOf` in `Users.jsx` treats it today).
- `offerable(people, keepIds = [])` — the people a picker may offer: the active ones, **plus** any
  whose id is in `keepIds` (the person already stored on this record stays selectable on this
  record, so opening a card never silently changes its value). Order preserved.
- `statusLabel(person)` — `''` for active, otherwise the same words Users shows.

`src/components/PersonStatusMark.jsx`, new: a small marker that renders nothing for an active
person and, for anyone else, the status in the same visual language Users already uses for it
(reuse its tokens; never a hardcoded colour). Props `{ person }` or `{ id }`.

`Users.jsx` uses these in place of its local `statusOf` logic where they are the same thing. Smoke
gets a guard: `'suspended'`/`'deprovisioned'` are compared against `status` nowhere in `src/`
outside `src/lib/people.js`, `src/lib/identity.js` and `src/store/` (so a second definition of
"active" cannot appear).

### W17.2 — no picker offers someone who is not active  (module agents, after W17.1 is merged)

Every control in the inventory's table A.1, in your module, builds its options with
`offerable(list, [idAlreadyStored])`. The lists the inventory names as **"must keep every status"**
do not change. Wherever a record shows a person who is not active — a row, a card, a chip — the
name is followed by `<PersonStatusMark>`. Rules and Automations keep `withCurrent`, which already
does the "keep the stored id" half; the stored person who is not active shows the marker in the
dropdown's label text (plain text, e.g. "Devon Okafor (deprovisioned)", since a native option
cannot hold a component).

Proof, per module: one replay path that goes to Users → Identity sync → **Sync now** (which
deprovisions Devon Okafor), then opens one of your pickers and asserts he is **not** offered; and
one that asserts the marker beside his name on something he still holds. If your module has
nothing Devon holds, say so in your report instead of inventing data.

### W17.3 — nothing assigns to a leaver automatically  (agent: `r3-engines`, after W17.1)

`src/lib/approvals.js`: `resolveApprovers`, `eligibleApprovers` and `canDecide` leave out anyone
not active. The approval records who was skipped and why, and the approval card shows it ("Devon
Okafor was skipped: deprovisioned"). If skipping leaves a step with **no** approver, the step does
not auto-approve: it waits, and says it has nobody to decide it. `src/lib/rules.js`: `assign_user`
and `create_task` naming a person who is not active leave the assignee empty and add a line to the
record's timeline saying so. `test/engines.js` covers each case. The module-side pieces
(Automations outputs, Learning's `rosterOf`, the renewal task's assignee) belong to those modules'
agents and follow the same rule: skip, and say so on the record.

**W17.3 hand-offs to the module agents** (from `r3-engines`' report, 2026-12-05 — its engine
functions take the live `directory` as an optional argument, and without it they behave as before):
- **Portal** — after the ticket is added (`Portal.jsx`, about line 1840), write the rule pass's
  skips to the record's history: `notAssignedLines(rulePass.outcome, { targetType: 'ticket',
  targetId: ticket.id, targetLabel: `${ticket.key} · ${ticket.title}`, at: now, actorId: null })
  .forEach(l => addTo('activity', { id: uid('act'), ...l }))` (import from `@/lib/rules.js`).
  Until then a skipped assignment shows only on `ticket.ruleRun`.
- **Every caller of `canDecide` / `pendingFor` passes the live directory**, or a person suspended
  after a request started still counts as an approver there: `src/lib/identity.js:127` (Users
  agent); `Portal.jsx:1114`, `:1389`, `:2905` (Portal); `Changes.jsx:2578` (Service);
  `Workspace.jsx:1029` and `Approvals.jsx:236`, `:242`, `:290`, `:844`, `:1175` plus `decide()`
  in `recordDecision` (Workspace and Approvals agent). Line numbers are as of `r3/engines`.
- Choices `r3-engines` made, which hold for your module too: a rule naming a leaver leaves an
  earlier rule's assignment in place and does not blank it; `create_task` keeps the task and empties
  its assignee; a timeout does not auto-approve a stage that leavers emptied; an approver who
  decided and then left keeps their decision.

### W17.4 — a light pop-up on a person's name  (agent: `r3-popover`, after W17.1)

Phil: *"a light pop-up on the click of a person that shows name, job title, department, email, and
phone, as well as a link to see their full profile."*

- `Popover` in `src/ds/overlays.jsx`: anchored to an element, `position: fixed`, not clipped by a
  scrolling card, flips when it would leave the window, closes on Escape and outside press through
  `useDismiss`. Promote `FloatMenu`/`usePopup` out of `Projects.jsx` rather than writing a third
  one, and make Projects use the promoted one. Shown on the styleguide (`#/design`).
- `PersonLink`: click, Enter or Space opens the pop-up; Escape closes it and returns focus to the
  name. It still stops the press from reaching a clickable row around it. Props unchanged, so none
  of its 61 call sites change.
- The pop-up shows: name; title; department (for a customer contact, their organisation's name —
  contacts have no department); email; phone; `<PersonStatusMark>`; and a link **"Open full
  profile"** that closes the pop-up and calls `openCard('person', id)`. A field with no value is
  left out, not shown empty. Email and phone are selectable text.
- It is **not** a `role="dialog"` (the replayer reads the topmost dialog as "the card"); give it
  `role="group"` with an `aria-label`, and mark it `data-relayhq-popover`.
- The 42 paths with `"expect_card_text": "Where this came from"` (inventory B.1, nine map files)
  become two presses — the name, then "Open full profile" — with `clicks` one higher. Edit the map
  files as text; do not re-serialise them. Add one path per map that asserts the pop-up's own
  content (an email address) without opening the card. If the replayer needs a way to assert text
  inside the pop-up, add `expect_popover_text` to `scripts/nav-replay.js` beside
  `expect_card_text`.
- `test/width-check.js`: a pop-up opened near the right edge at 1024px stays inside the window.
- **Three clicks:** a person's card reached from a name is now name → "Open full profile". Count
  it and tell the lead any path that goes over three from the nav bar; do not hide it.

### W17.9 — notes and comments are two things  (agent: `r3-notes` builds the shared parts, then module agents apply them)

Phil: *"Comments should be uneditable, except to be deleted by an approved permission level, and
Notes should be editable, but have version history."* — *"Tickets get Notes only as currently
configured, with the option to do public and private notes, everything else gets both."* —
*"Administrator role is fine for deleting comments, we can expand this later."*

- **A ticket does not change.** Its public replies and internal notes are its notes. No comment
  thread on a ticket. Do not touch `TicketCard`'s thread.
- **Comments** — a top-level store collection `comments`: `{ id, on: { kind, id }, authorId, at,
  body, removedBy, removedAt }`, where `kind` is the card kind from `src/cards/registry.js`. One
  shared `CommentThread` component (`src/components/`), props `{ kind, id }`: the comments on that
  record oldest first, each signed (a `PersonLink`) and dated; a box with a **Post comment**
  button; no edit control anywhere. An Administrator sees **Remove** on each, which asks first and
  then replaces the body with "Removed by <name>, <when>" — the entry stays, the text is gone from
  the store. Nobody else sees Remove.
- **Notes with history** — `NoteField` keeps saving as it does. Add a top-level collection
  `noteVersions`: `{ id, on: { kind, id, field }, authorId, at, text }`, one entry per Save, and a
  shared `NoteHistory` control beside a note ("3 versions") that opens the earlier versions,
  newest first, read-only, each with who and when. Restoring an old version is **not** in this
  item.
- **Administrator** — find how roles are represented today before adding anything
  (`src/store/seed/people.js` already has a `role` on each person; the signed-in demo user is
  `'admin'`). Reuse it if it is the same idea; report what you found either way. One helper,
  `isAdministrator(person)`, in `src/lib/people.js` if `r3-people` has merged, otherwise your own
  file that the integrator will fold in — say which.
- `SCHEMA_VERSION` goes up by one, once, in `r3-notes`' branch only.
- `r3-notes` proves the shared parts on **one** card, `ProblemCard`, with replay paths: post a
  comment and see it signed; find no edit control on it; remove it as Administrator and read
  "Removed by"; save a note twice and read the first version in its history. It then writes
  `docs/playbooks/round-three-shared.md`: exactly how a module adds the thread and the history to
  a card, in under 60 lines, with the import lines.
- **Module agents** then add `CommentThread` to every card kind they own in
  `src/cards/registry.js` **except `ticket`**, placed last in the card's scroll, and `NoteHistory`
  to every `NoteField` they own. The four read-only asset notes (unit, licence, site, agreement)
  become `NoteField`s with history. Each module adds the same four proofs as paths on one of its
  cards.

### W17.5 — a missed click path turns the run red  (the integrator, last)

Remove `continue-on-error` from the `nav-replay` job in `.github/workflows/deploy.yml`. `deploy`
keeps needing only `build`. Nothing else in the workflow changes.

### W17.6 — roll the journals  (agent: `r3-journals`)

As `plan.md` W7.4 says. The older half of `docs/worklog.md` and of `docs/decisions.md` moves,
byte for byte, into `docs/archive/` with a pointer left at the top of each journal; both files
stay oldest-first. Nothing is reworded, nothing is dropped: prove it by showing that the archive
plus the remainder equals the original (a `diff` of the concatenation against the file at your
starting commit, empty). `plan.md` is the lead's and is not part of this item.

### W17.13 — American English everywhere a user reads  (every agent, in its own files)

Phil: *"We need to use the american english spelling for this tool."* Everything a user can read
— labels, messages, placeholders, sample data, the portal, the landing page — uses American
spelling: license, organization, center, catalog, color, enroll/enrollment, canceled, behavior,
favorite, program, authorize, customize, prioritize, recognize, analyze, organize, gray, labeled.
**Do not rename store keys, collection names, ids, file names, props or variables** (the `licences`
collection stays `licences`; a rename is a data migration nobody asked for). When a label you
change is pressed by a click map, change the map in the same commit — as text, not re-serialised.
`r3-fields` adds the smoke guard (a word list checked against string literals and JSX text in
`src/`, with an allow-list for identifiers); until it is merged, grep your own files for the list
above. New text you write is American from the start.

### W17.12 — custom fields and the Configuration page  (agent: `r3-fields` builds the shared parts, then module agents apply them)

Phil's picks, quoted in `docs/decisions.md` (2026-12-04, "picks on the round-three options page").
Research: `docs/research/2026-12-04-custom-fields.md` (branch `r3/options`). The drawings he
answered are in the options artifact; its source is
`<scratchpad>/r3-options/relayhq-round3-options.html` — read the "Custom fields" section of it.

**The model.**
- `fieldDefs` (top-level collection): `{ id, key, name, type, choices, help, required, archived }`.
  `type` is one of eight: `text`, `longtext`, `number`, `date`, `choice`, `multichoice`, `yesno`,
  `person`. `key` never changes once a value exists. A field is **defined once** and can be placed
  on several kinds of record. Fields are archived, never deleted; archiving hides the field and
  keeps every value.
- `fieldPlacements` (top-level collection): `{ id, fieldId, kind, sectionId, order }` — where a
  field shows: which card kind, which section of that card, in what position.
- Values live on the record: `record.custom = { [key]: value }`. No second copy anywhere.
- **Kinds that can carry a field:** `ticket`, `change`, `asset` (unit), license, `contract`
  (agreement), `task`, `person` (staff and contacts), `company`. Nothing else in this round.
- Card sections are declared, one file per module: `src/config/sections/<module>.js` exporting, per
  card kind, `[{ id, label, fields: [{ label, editable }] }]` — the card's sections in order and
  the built-in fields in each, with whether a person can edit them. `r3-fields` drafts all of them
  by reading the cards; in the module pass each module agent owns its file and makes it true.
- `SCHEMA_VERSION` goes up once, in `r3-fields`' branch.

**Shared parts (`r3-fields`).**
- `CustomFieldSlot` (`src/components/`), props `{ kind, record, sectionId, onChange }`: renders the
  fields placed in that section, after the built-in facts and in the same visual grid, each marked
  "custom". A value is edited in place with the control for its type wherever the record itself is
  editable (Phil: *"if it is editable that it can be changed"*); a person field offers
  `offerable(...)` people. An empty field shows only while the card is being edited. A required
  field that is empty shows "Required".
- `canClose(kind, record)` in `src/lib/fields.js`: false, with the list of missing field names,
  while a required field placed on that kind is empty. It never applies to a portal requester.
- **Configuration**, a new sidebar item under Administration (`#/configuration/<module>`),
  Administrators only (others see the page read-only). Its menu row has **one entry per sidebar
  item**, in sidebar order. For the chosen module, one block per card kind that module owns:
  1. **What people can edit** — the card's sections and their built-in fields, from the sections
     file, each marked editable or fixed. Read-only; it describes the card.
  2. **Custom fields** — the fields placed on that kind, grouped by section, each row opening the
     field as a pop-up card (three clicks: Configuration › module › field). Rows drag to reorder
     within a section and between sections; the order is saved and the card follows it. For a kind
     that cannot carry fields this round the block says so in one line.
  3. **Add custom field** — a pop-up card: choose the section of the card it goes in; then either
     pick an existing field or name a new one and choose its type from the eight (with its choices
     for the two choice types, help text, and a **Required** switch); then drag it to its position
     among that section's fields. Save writes the definition and the placement together.
  Drag and drop must also work from the keyboard (move up / move down controls on each row), and
  the replayer cannot drag — prove ordering through those controls.
- The Assets entry also holds one setting for W17.11: **Keep the record of an ended agreement**,
  "Forever" by default, or a number of years.
- Seed three example fields so the demo and the proofs have something to show: **Cost center**
  (choice; people, tickets, units), **Business criticality** (choice; units, licenses, agreements),
  **Customer tier** (choice; companies, tickets), with a handful of values.
- Prove it on **one** card, `ChangeCard`, and on the Configuration page, with replay paths: add a
  field to a section and see it on the card; edit its value on the card; make it required and fail
  to close; reorder two fields and see the card follow; archive one and see it gone with its value
  kept. Then write the "custom fields" part of `docs/playbooks/round-three-shared.md` (the file
  `r3-notes` started): how a module places slots and maintains its sections file.
- The smoke guard for W17.13 is yours too.

**Module agents** place a `CustomFieldSlot` in every section of every carrying card they own, make
their sections file true, call `canClose` wherever their record is closed or resolved, and add one
path that edits a seeded custom field on one of their cards. The Users agent also adds F5: on
Identity sync, the attribute mapping can point an attribute at a custom person field, with the same
owner switch (directory owns and locks it, or RelayHQ keeps it); the sample directory sends one
such attribute (`enterprise.costCenter` → Cost center) and a sync fills it. Projects' existing
per-project fields are left as they are this round; say so in the Projects sections file.

### W17.11 — renewals  (agent: `r3-renewals`, after the module pass is merged)

Phil picked R1 B, R2 A, R3 A, R4 C. The drawings are in the options artifact's "Renewals" section
(source path above) — build what option B's four drawings show.

- **Support group (R2 A).** `supportQueueId` on a license and on a hardware model; a unit uses its
  model's unless it sets its own (the same inheritance the responsible person has). Shown and
  editable on the license and unit cards beside the responsible person. Seed: fill a license's
  group from its request form's queue where it has one; otherwise leave it empty and let the card
  say "No support group set".
- **The decision (R1 B).** On an agreement: **Renew as it is**, **Renew with changes** (a new end
  date and, where it covers seats, a new seat count — recorded as terms that take effect at the
  renewal date), or **End it**. The card lists the work the decision raised (the owner's task, the
  group's ticket) as links; the task links the agreement (W16.19). Choosing again updates the same
  task, as today.
- **The exit form (R3 A).** "Ending an agreement" is a seeded form in Library › Forms, built from
  the existing field types, that an Administrator can edit like any other form. End it opens that
  form in the agreement card. Its first question is whether data must be extracted from the vendor
  (Yes / No / Not sure). The answers are stored on the agreement.
- **The ticket.** When the answer is Yes or Not sure, saving opens the desk's new-ticket pop-up
  **pre-filled**: title, the support group as its queue, a description written from the answers,
  and links to the license, the agreement and the owner's task. Nothing is created until the
  person presses Create. If the covered things name more than one support group, the group control
  lists them with the first chosen; if none is set, it opens with no group and Create is refused
  until one is chosen. (`NewRecordModal` in `Workspace.jsx` must accept a pre-fill; that file is
  yours for this one change.)
- **On units and licenses.** A banner on each covered card and a label on its list row: ending
  (with the date, who decided, what happens to access) or renewing (with the new terms).
- **The end day (R4 C).** Phil: *"removing the license from the assigned asset would not cause any
  issues. We will want to keep a historical record of the asset, to make sure that we have
  auditable records available. The timeframe for this should be defaulted to be kept forever, but
  should be editable by an administrator in the configuration panel."* A pure function in
  `src/lib/` applies an ended agreement: every seat on a covered license is released, the license
  is retired, a covered unit loses its cover and nothing else, and one audit record is written —
  who held what, released when, under which decision — shown on the agreement, the license and
  each unit. The audit record is kept forever unless Configuration's setting gives a number of
  years. It runs when the app starts for any agreement whose end date has passed with an End
  decision. The demo's clock is pinned (`NOW`, `src/store/store.js`), so also show, before the
  day, exactly what will be released ("On Oct 31, 2026: 18 seats released, license retired"), and
  cover the function in `test/engines.js` with a clock argument. Tell the lead how you made the
  after-the-end state visible in the demo; do not move `NOW`.

## 4. Order

1. **Done or finishing:** `r3-people` (W17.1), `r3-notes` (W17.9 shared parts), `r3-journals`
   (W17.6). The integrator merges them.
2. **Then, in parallel:** `r3-popover` (W17.4), `r3-engines` (W17.3), `r3-fields` (W17.12 shared
   parts and the W17.13 guard). The integrator merges them.
3. **Then the module agents**, one per group of view files, each applying to its own module:
   W17.2 (pickers), W17.9 (comment thread and note history), W17.12 (slots, sections file,
   `canClose`), W17.13 (American spelling), and its replay paths. The integrator merges them.
4. **Then `r3-renewals`** (W17.11), which works in files the module pass has finished with.
5. **The integrator, last:** applies W17.5, regenerates the landing screenshots
   (`CLAUDE.md` → Landing-page shots), runs every gate including the complete `nav-check`, each on
   its own with its output and exit code in a file, and — only if all are green — pushes `main`.

At every merge the integrator runs smoke, engines, build and the three Chrome gates before the
next group starts, so a break is found by the group that made it.

## 5. The module pass

Ten agents, one per row. Each branches from `main` **after group 2 is merged** (the commit is in
your brief), in `~/Developer/relayhq-wt/m-<name>`, branch `r3/m-<name>`. Read
`docs/playbooks/round-three-shared.md` first — it is how each shared piece is used, with the import
lines — then §3 above for W17.2, W17.3's hand-offs, W17.9, W17.12 and W17.13.

| agent | view and lib files | seed files | sections file | click maps |
|---|---|---|---|---|
| `m-workspace` | `Workspace.jsx`, `Approvals.jsx` | `work.js`, `activity.js`, `time.js` | `workspace.js` | `workspace.json` |
| `m-projects` | `Projects.jsx` | — | `projects.js` | `projects.json` |
| `m-service` | `Changes.jsx`, `Problems.jsx` | `service.js` | `changes.js`, `problems.js` | `service.json` |
| `m-assets` | `Assets.jsx`, `lib/estate.js` | `assets.js` | `assets.js` | `assets.json` |
| `m-catalog` | `Catalog.jsx`, `ServiceCatalog.jsx`, `lib/servicerequest.js` | `catalog.js`, `servicecatalog.js`, `childnodes.js` | `catalog.js` | `catalog.json` |
| `m-library` | `Knowledge.jsx`, `Forms.jsx`, `Library.jsx` | `knowledge.js`, `forms.js` | `library.js` | `library.json` |
| `m-learning` | `Learning.jsx` | `learning.js`, `lessonrecords.js` | — | `learning.json` |
| `m-rules` | `BusinessRules.jsx`, `Automations.jsx` | `rules.js`, `automations.js` | `rules.js`, `automations.js` | `rules.json`, `automations.json` |
| `m-users` | `Users.jsx`, `Companies.jsx`, `Proposals.jsx`, `lib/identity.js` | `people.js`, `identity.js`, `companies.js`, `proposals.js` | `users.js`, `companies.js`, `proposals.js` | `users.json` |
| `m-portal` | `Portal.jsx`, `Landing.jsx`, `DesignSystem.jsx`, `components/SearchResults.jsx`, `components/CommandPalette.jsx`, `components/TopBar.jsx`, the one string in `ds/tokens.js` | — | — | `portal.json`, `search.json` |

View files are under `src/views/`, seed files under `src/store/seed/`, sections files under
`src/config/sections/`, maps under `test/nav/`. **Those are the only files you edit**, plus the
shared ones below, each in the one narrow way named:

- `test/smoke.js` — add your files to `AMERICAN_ENFORCED` (it only grows), nothing else. A guard of
  your own goes at the end of the file in a block headed with your agent name.
- `src/cards/registry.js` — only if a card of yours needs registering; one line.
- **A seed string another module's map presses.** When you change words in a seed file, grep
  `test/nav/` for the old words. In **your** maps, change them in the same commit. In another
  module's map, change that one string only, as a one-line text edit, and list every such edit in
  your report (file, old, new) — do not touch anything else there.
- **A seed string a test file asserts** (`test/search.js` and the like): the same rule — the one
  string, as text, listed in your report; never the assertion's logic. (Asked by `m-library`,
  12-05.)
- Anything else outside your row: message the lead with the exact change. Do not make it.

**What each agent does, in its own files:**

1. **W17.2** — every picker in the inventory's table A.1 (`docs/design/2026-12-04-round-three-inventory.md`)
   that sits in your files offers only active people, through `offerable(list, [storedId])`; every
   place a record shows a person who is not active gets `<PersonStatusMark>`. Lists the inventory
   marks "must keep every status" do not change.
2. **W17.3 hand-offs** named for your files in §3 (pass the live directory to `canDecide` /
   `pendingFor`; Portal writes `notAssignedLines`; Automations outputs and Learning's `rosterOf`
   skip a person who is not active and say so on the record).
3. **W17.9** — `CommentThread` last in the scroll of every card kind you own **except `ticket`**;
   `NoteHistory` beside every `NoteField` you own. `m-assets`: the four read-only asset notes become
   `NoteField`s with history.
4. **W17.12** — a `CustomFieldSlot` in every section of every carrying card you own (ticket,
   change, unit, license, agreement, task, person, company); your sections file made true against
   the card as it now is; `canClose` wherever your record is closed or resolved. `m-users` also
   builds F5 (§3, last paragraph of W17.12). `m-projects` leaves per-project fields as they are and
   says so in its sections file.
5. **W17.13** — American spelling in every string a user reads in your files, then your files added
   to `AMERICAN_ENFORCED`. Never a key, id, collection name, prop or file name.
6. **The pop-up on a name (W17.4) is already merged.** Any path you write that presses a person's
   name gets the pop-up first; the card is one more press ("Open full profile").

**Proof.** One replay path per behaviour, in your own map, that would fail without it:
- Sync now deprovisions Devon Okafor → one of your pickers does **not** offer him (`expect_absent`);
- the marker beside his name on something of yours he still holds (if nothing of yours names him,
  say so — do not invent data);
- on one of your cards: post a comment and see it signed; no edit control on it; remove it as
  Administrator and read "Removed by"; save a note twice and read the first version in its history;
- edit a seeded custom field on one of your carrying cards and read the new value back;
- a required custom field left empty refuses the close, naming the field.
A module with no people picker, no carrying card, or no note says so in its report and skips that
proof. `m-portal` and `m-learning` will skip several; that is expected.

**Gates for a module agent** — Chrome is one queue shared by ten agents, so the split is:
- you run, to files in `<scratchpad>/<your-name>/` with `exit=` appended: `smoke`, `engines`,
  `build` (no Chrome), then **your own map(s)** with `nav-replay --strict` and `card-check` under
  `chrome-lock`;
- the integrator runs `render-check`, `width-check` and everything else on the merged tree.
- One Chrome job at a time. Never start a second while your first is waiting or running — a
  `chrome-lock` job queued behind your own replay waits 45 minutes and gives up. "Waited 45 minutes
  for the lock" is infrastructure, not a result: run it again, and never report it as a pass.
- Do everything that needs no browser first, commit, and only then join the Chrome queue.

**Reporting.** When you are done — or stopped — first append one line to
`<scratchpad>/<your-name>/done.txt` from the shell (`echo "<branch> <commit> done|stopped" >>
done.txt`), then send the lead the report §2 describes as a message, under 300 words, plus the
"other module's map" edits and the proofs you skipped and why. The harness refuses report files
written by an agent, so the report is the message; the one-line marker is what the lead watches for,
because messages have been lost in this session and files have not.
