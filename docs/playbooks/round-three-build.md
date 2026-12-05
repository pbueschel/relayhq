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

## 4. Order

1. **Now, in parallel:** `r3-people` (W17.1), `r3-notes` (W17.9 shared parts), `r3-journals`
   (W17.6). They own disjoint files.
2. **When `r3-people` is merged:** `r3-popover` (W17.4) and `r3-engines` (W17.3).
3. **When 1 and 2 are merged:** the module agents, one per group of view files, each applying
   W17.2 and W17.9 to its own module and adding its paths.
4. **The integrator:** merges, applies W17.5, regenerates the landing screenshots if a pictured
   screen changed (`CLAUDE.md` → Landing-page shots), runs every gate including the complete
   `nav-check`, each on its own with its output and exit code in a file, and — only if all are
   green — pushes `main`.
