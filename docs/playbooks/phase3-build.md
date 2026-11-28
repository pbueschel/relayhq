# Phase 3 build — the contract every module agent works to

Read this whole file, then `CLAUDE.md`, then `docs/design/2026-11-27-navigation-audit.md` (§1, §4,
§6, §7), then your own cluster's map in `docs/design/nav-audit/maps/` — its `fit`, `dead_ends`,
`inconsistencies` and `top_findings` are your defect list.

## What Phil decided (2026-11-27)

> three clicks from navigation bar item, menu selection if required, then selecting an item from
> the list, which would show us the atom in the pop-up card style that we have with tickets that is
> so well defined. We should not bring the user out of the current page to show them an atom of a
> menu they have already entered.

He then approved all thirteen recommendations and the module map (audit §6, §7; `plan.md` E16) and
asked for them to be built overnight, on an evaluation build that **shows the sample company only**
("removing the multiple company option for now") with the **external customer portal kept
testable**. He reviews the live build in the morning, so there is no mockup step: build the real
thing in the ticket card's idiom and list anything that is genuinely his call in your report.

## 1. A record opens as a card over the page you are on

The foundation is built (commit `f0b32aa`). Use it; do not rebuild it.

```js
import { openCard, closeCard, useCard } from '@/lib/router.js';
openCard('change', 'chg-1046');     // puts ?card=change:chg-1046 on the CURRENT page. The path never changes.
```

- `src/cards/registry.js` lists every kind and the **named export** its card must have
  (`ticket → Workspace.jsx › TicketCard`, `knowledge → Knowledge.jsx › KnowledgeCard`, …). The kinds
  are declared already, including ones whose card is not built — so call `openCard` for another
  module's record freely. Until that module lands, the host shows "cannot be opened here yet".
- **A card is** `export function XCard({ id, onClose })` at module scope in its view file. It finds
  its own record in the store from `id` (accept the record's key as well where one exists) and
  renders `<CardMissing kind="x" id={id} />` (from `@/cards/CardHost.jsx`) when there is none.
- Its outer `<Modal>` carries the prop **`record`**. That is what lets the frame show the one-step
  back link when the card was opened from another card. Dialogs opened *from* a card never carry it.
- `src/cards/CardHost.jsx` mounts the card. **Your module no longer mounts its own record modal.**
  A row click is `openCard(kind, id)`; so is every chip, link and reference that names a record —
  in your own module and in anyone else's. **Never `navigate()` to another module to show a
  record.** `navigate()` is for changing page: the nav bar, and a module's own menu.
- Old addresses keep working: if your module used to open a record from a path segment
  (`#/changes/list/chg-1046`), detect it on mount and replace it with the page plus `openCard`.
- One card on screen. A card opened from a card replaces it (the host does this). Prefer an in-card
  picker (`Menu`, the people and tile pickers the ticket card uses) to a second dialog. A second
  dialog is safe now — `useDismiss` keeps a stack — but it is a second kind of step.
- Card anatomy is the ticket card's (`Workspace.jsx`): tinted header · pill and action strip ·
  read-first body in stacked blocks · footer with one primary action. Read first; edit in place.
  What is attached to the record — its atoms, its linked records — is visible on arrival and every
  one of them is a link.

## 2. One address

`#/module/menu` names the page; `?card=kind:id` the card. The second segment is **only ever the
menu**. Put your menu in the address so a reload and a shared link keep it. Filters, search text
and view toggles do not need an address.

## 3. One menu row

The centred control in `ModuleHeader` is the module's menu — click two — and the only thing that
changes which list is showing. No second row of switches in the page body. A display choice (board,
calendar, grouping) is a control in the filter row. A stat tile shows the count its list will show.

## 4. Single-company mode

```js
import { useMultiCompany, ownRecords } from '@/lib/tenancy.js';
const multiCompany = useMultiCompany();   // false in the evaluation build; ?mc=1 turns it on
```

When it is **off**, your module shows no company scope switch, no company column, filter, group-by
or monogram, and no link into Companies or Proposals. Lists of client-**owned** records (estate,
contracts, time, proposals) show the operator's own only — `ownRecords(list, multiCompany,
selfOrgId)`. **Tickets are not filtered**: a customer is a requester, and a customer ticket still
names the customer's organisation, plan and SLA — that is the external customer-service product.
When it is **on**, everything multi-company must still work: three gates run with `?mc=1`. Guard,
do not delete.

## 5. Three products, and Rule 0

Every change must hold for internal service management, external customer service and training
(`CLAUDE.md`). A knowledge atom or a form is referenced, never copied — a card that shows an atom
shows *the* atom.

## 6. What you may touch

- **Yours:** the view files named in your task, your map `test/nav/<your name>.json`, and new files you create.
- **Shared addresses fixed in advance** so agents can link to each other's pages without asking:
  `#/library/<knowledge|forms|courses|curricula|learners>` · `#/catalog/<products|services|release>`
  with a selected tree node as `#/catalog/products/<nodeId>` · `#/workspace/<everything|tickets|
  tasks|approvals|learning|time>` · `#/rules/<queues|routing|rules|approvals|sla>` ·
  `#/assets/<hardware|software|locations|contracts|compliance>` · `#/problems/<open|known|resolved|
  all>` · `#/changes/<list|board|calendar>` · `#/projects/<all|projectId>` ·
  `#/automations/flow/<id>` for the canvas (a granted exception — it is a page).
- **One card per kind.** `task` is `TaskCard` in `Projects.jsx` — it serves project work items and
  personal tasks alike; My Workspace opens it, it does not build its own.
- **Not yours:** `src/App.jsx`, `src/lib/router.js`, `src/cards/*`, `src/components/*`, `src/ds/*`,
  `src/store/*`, every other view file, `.github/`, `plan.md`, `docs/worklog.md`,
  `docs/decisions.md`. If you truly need a change there, make the smallest additive one and name it
  in your report — the lead merges ten branches and every shared edit is a conflict.
- The lead flips the sidebar for your module at merge. Do not edit `NAV_GROUPS`.
- **Tests:** you may update a guard in `test/smoke.js` that is about your own files when an approved
  recommendation deliberately changes what it asserts — make it assert the new truth, at least as
  strictly, and say so in your report. Never weaken a Rule 0 guard, never delete a guard to get past
  it. **Do not edit `test/record-rule.js`, `test/render-check.js`, `test/width-check.js` or
  `test/card-check.js`** — ten branches all touching those route lists cannot be merged. Instead
  list in your report every route or expected text of yours that changed (old → new), and the lead
  applies them at merge.

## 7. Proving it

Your worktree has no `node_modules`: run `bun install` first.

```
bun test/smoke.js && bun test/engines.js && bun run build
bun scripts/nav-replay.js --strict --shots <a scratch dir> test/nav/<your name>.json
```

- `nav-replay` drives Chrome with real mouse presses and takes a machine-wide lock, so it may wait
  for another agent's run. **Never run `render-check`, `width-check` or `card-check`** — the lead
  runs those. Never start a dev server or another Chrome.
- **Write your map to `test/nav/<your name>.json`** — the name your task gives you. Start from a
  copy of your module's entries in the audit map (`docs/design/nav-audit/maps/`, which stays as the
  frozen record of 2026-11-27 — do not edit it) and rewrite it for the UI you built: keep an id
  where the destination survives, drop the ones that are gone, add the new ones. `start` is your module's landing as the sidebar
  opens it; for a module that moved, the new address. Mark `probe: false` only for a drag.
- Done means: every `kind: "record"` destination opens a `[role=dialog]` within two clicks of the
  landing with the path unchanged apart from `?card=`; no path ends in another module; your whole map
  exits 0 under `--strict`; and you have **looked at** the screenshots of your cards (Read the PNG).
  Use `"hold_ms": 120` on any path that presses inside a dialog opened from a card.
- A claim you did not run is not done. Say what you ran and what you could not.

## 8. Handing over

You are in your own git worktree on your own branch. Commit there (message ends with
`Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`). Do not push, merge, or touch `main`.

Reply in at most 30 lines: your branch and commit · what you built against each recommendation ·
gate and replay results as numbers · every shared-file edit · what you could not finish · and
**questions for Phil** — each a decision you had to make that is really his, phrased so he can
answer Approve / Change it, with the choice you made and why.

## 9. Round two — Phil's answers of 2026-11-28

He approved 44 of the 47 decisions and changed three (`docs/decisions.md`, 2026-11-28, second entry).
Two of them touch every module, so each has ONE shared component. Use it; do not write your own.

**Start by bringing your branch up to date:** `git merge main` in your worktree. `main` holds every
module, merged and verified.

**A comment or a note is submitted, never saved as you type.** Phil: *"Comments/Notes should have a
save/submit button, but all other changes I agree with."* So: every free-text field in which a
person composes commentary about a record — notes, comments, remarks, a justification, a reason —
that today writes on change or on blur becomes a `NoteField` (`import { NoteField } from '@/ds'`):
`<NoteField value={record.notes} onSave={(text) => patch({ notes: text })} placeholder="…" />`. It
shows Save and Cancel once the text differs and saves on ⌘↵. **Everything else keeps saving as you
edit** — names, titles, descriptions, pickers, toggles, dates are properties, not notes. A composer
that already has its own Send or Submit button is already this rule; leave it. A comment that is
submitted together with a decision (an approval's comment) is already this rule too.

**A person's name is a link.** There is a person record now: `openCard('person', id)`, built on
the Users branch. Wherever your lists and cards print a person whose id you hold — requester,
assignee, holder, owner, manager, approver, member, author, learner — render
`<PersonLink id={personId} />` (`import { PersonLink } from '@/components/PersonLink.jsx'`). It
finds the name, opens the card over the current page, and prints plain text when the id matches
nobody. Inside a clickable row it does not trigger the row. Do not add links where you only have a
name string and no id.

**Prove it** as §7 says, and add to your map: one path that types into a note and saves it with the
button (assert it is stored — reopen the card), one that types and closes without saving (assert it
is NOT stored), and one that presses a person's name (assert the address `?card=person:<id>` and
that the page beneath did not change; the card itself arrives with the Users branch).

This is a delta on finished work: keep it small, commit on your branch, and hand over in a few lines
— commit, what changed, gate and replay numbers, anything you could not do.
