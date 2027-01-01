# RelayHQ

**Live: https://pbueschel.github.io/relayhq/**

A service management platform prototype that is three products on one substrate.

| | |
|---|---|
| **Internal service management** | Tickets, approvals, change enablement, problems, assets — ITSM-shaped |
| **External customer service** | Contacts, organizations, plans, SLA, omnichannel intake |
| **Training platform** | Knowledge atoms compose into courses that teach a job function completely |

---

## The idea

Most service tools make you author the same thing three times. The help-centre article, the
crib sheet a specialist reads while working a ticket, and the training lesson for a new hire are the
same knowledge — written three times, in three places, drifting apart from the day they are written.

RelayHQ treats that knowledge as a single **atom** with one identity, referenced wherever it is
needed:

```
                        ┌──────────────────────┐
                        │  "Reset a password"  │
                        │   one authored atom  │
                        └──────────┬───────────┘
                     ┌─────────────┼─────────────┐
                     ▼             ▼             ▼
              DEFLECTION     ENABLEMENT       TRAINING
        Customer drills   Specialist sees  Lesson 3 of the
        the catalog and   it in context    Support Specialist
        reads it before   on the ticket    curriculum
        the form appears
```

Author once. Serve three surfaces. That reuse is the product, not an optimisation — and the app
shows it: open any knowledge atom and it tells you the catalog items and courses it appears in.

The colour system encodes it too. The learning domain is indigo, but a **lesson is blue — the same
hue as an article** — because a lesson *is* a knowledge atom. `test/smoke.js` asserts that equality
so it cannot be quietly tidied away.

## How you move through it

One rule, in Phil's words (2026-11-27): *"three clicks from navigation bar item, menu selection if
required, then selecting an item from the list, which would show us the atom in the pop-up card style
that we have with tickets… We should not bring the user out of the current page to show them an atom
of a menu they have already entered."*

```
 nav bar item  →  menu (only if the module needs one)  →  item in the list  →  the pop-up card
      1                        2                                 3
```

- **A record is a pop-up card, never a three-panel page** (2026-08-25). A ticket, a task, a request —
  any record — is list → card → scroll, and the same card serves the issuer and the specialist.
- **Nothing you open takes you off the page.** An atom or a linked record opens as a card over the
  page you are on; it never navigates to another module. A card opened from a card replaces it, and
  the frame offers one step back.
- **The address has two parts.** `#/module/menu` names the page; `?card=kind:id` names the card open
  over it — `#/changes/board?card=change:chg-1046`. Opening a record never changes the path, so a
  reload or a pasted link lands on the same page with the same card.
- **One card frame.** `src/cards/registry.js` lists every kind of record and the one card that shows
  it; `src/cards/CardHost.jsx`, mounted once in the shell, reads the address and mounts it.
  `openCard(kind, id)` from `src/lib/router.js` is the one way to show a record.
- **Two granted exceptions are pages:** the Products & Services tree editor and the Automations
  canvas.

The rule and its history are in `CLAUDE.md`. The module map it produces — twelve rows, each a nav
item, its menu, its items and their card — was approved on 2026-11-27 and is §7 of
`docs/design/2026-11-27-navigation-audit.md`. Phase 3 rebuilds the modules to that map one branch at a
time; `plan.md` E16 says what has landed.

### Single-company mode

The evaluation build shows **one company — the sample operator, Northwind Systems**. The
multi-company layer added in v2 (Companies, Proposals, the grant grid, client catalogs, the company
scope switch, company columns and groupings) is switched off, not deleted: `settings.multiCompany` is
`false` in the seed (`src/lib/tenancy.js`).

- `?mc=1` **before the hash** switches it on, `?mc=0` off: `/relayhq/?mc=1#/companies`. The setting
  is saved with the rest of the demo state in that browser's `localStorage`, so it stays on until
  `?mc=0` or "Reset demo data".
- **Customers stay.** An external customer is a contact with an organisation, a plan and an SLA —
  that is the external customer-service product, not multi-company. Customer tickets are on the desk
  and the customer portal works (**Open portal** in the top bar).
- The three Chrome gates run with `?mc=1`, so the hidden layer keeps being proven.

## What is in here

Described by capability. The sidebar groups them differently — see the module map above.

**Products & Services** — Category › Sub-category › Item (in the data: `product` › `subcategory` ›
`item`). Items are leaves and carry the content. A leaf sits in exactly one place and has one
breadcrumb; copying an item to a second place reuses the same atoms rather than duplicating them.

**Knowledge** — Two formats. *Articles* are rich text. *Guides* are a carousel: an ordered run of
image/video slides in a 16:9 box, with round chevrons, a "3 / 5" counter, the caption underneath and
dots. The reader moves themselves — arrows, dots, a click on either half of the media, or the
keyboard — and there is no timer anywhere in it. Alt text on every image and a read-as-text view stay.

**Learning** — Curricula of courses whose lessons are knowledge atoms placed by reference, never
copied. Completion is recorded against the atom, so reading it in the portal to solve a problem counts
toward the course it is a lesson in — and the portal never announces that.

**Forms** — Multiple request forms per catalog item, which is the point: "report a problem" and
"request access" are different intakes on the same item, routing to different queues. Thirteen
field types, conditional display, per-form routing and approval policy.

**Business Rules** — Queues, derived routing (computed from each form, so there is one source of
truth and no drift), and a real condition builder: typed operators, nested all/any groups, and a
**rule tester** that shows the evaluation trace with actual values so you can see *why* a rule fired.

**Approvals** — Policies with ordered stages, unanimous / any-one / quorum, and dynamic approvers
(the requester's manager, their skip-level, a queue, a department head, a role) resolved and frozen
at creation. Timeouts escalate. v1 modelled approvals; these run.

**Changes** — Standard / normal / emergency with genuinely different paths, the ITIL lifecycle as a
stepper, risk derived from an assessment questionnaire rather than typed into a dropdown, CAB voting,
and a change calendar with freeze windows and overlap conflict detection.

**Problems** — Root-cause analysis, known errors that must carry a workaround, incident links, and
the permanent fix raised as a change.

**Projects** — ClickUp-shaped: List (default), Board, Calendar and Timeline; group by status,
assignee or priority; per-project custom fields and custom statuses; dependencies and milestones.

**Assets** — Hardware and software. Hardware separates the *model* from the *instance* and can be
owned by **a person or a location**, with check-in/check-out history. Software tracks entitlements
against allocations and reports a real **compliance position** — over-deployed, under-used, and the
dollar exposure.

**Automations** — An n8n-style canvas: draggable nodes, SVG bezier connections, triggers and logic
and RelayHQ-domain actions, `{{ $json.field }}` expressions, and an execution log with per-node
timings.

**Portal** — The customer-facing side, and where the argument gets made: progressive drill-down,
help shown above request forms, working guides, real submissions that land as tickets, and an
academy surface for external learners.

**Design system** — At [`#/design`](https://pbueschel.github.io/relayhq/#/design). It renders the
real components, so it cannot drift from the app.

## Running it

bun, not node/npm.

```bash
bun install
bun run dev            # Vite prints the address; with the Pages base it is http://localhost:5173/relayhq/
```

The bare address is the landing page. The app starts at `#/workspace`; add `?mc=1` before the hash for
the multi-company layer.

**Gates — all six must pass before anything is called done.** `CLAUDE.md` (*Verification gates*) is
the authority for this list, and CI runs all of them:

```bash
bun test/smoke.js          # content guards, DS invariants, seed referential integrity, header conformance
bun test/engines.js        # condition + approval engine behaviour
bun run build              # must be clean
bun test/render-check.js   # headless Chrome over all routes — RUN THIS ALONE
bun test/width-check.js    # header shape across four widths — RUN THIS ALONE
bun test/card-check.js     # every record opens as a pop-up card in ≤3 clicks — RUN THIS ALONE
```

The last three each start their own static server and drive headless Chrome. Run them one at a time:
a second headless Chrome against the same profile hangs the run. `bun run check` runs the first four
in order and stops there — it does not run `width-check` or `card-check`.

**Replaying navigation with a real mouse.** `card-check` clicks by script, which fires no
`mousedown`; the 2026-11-27 audit found faults that only exist for a real press.

```bash
bun run build
bun scripts/nav-replay.js --strict --shots <dir> docs/design/nav-audit/maps/fixes.json   # RUN THIS ALONE
```

`scripts/nav-replay.js` replays each click path in a map — a start address, the labels to press, the
text that proves arrival — in one headless Chrome at 1440×900, with a fresh page load and cleared
storage per path. `--strict` exits 1 when any path does not replay. It takes a machine-wide lock, so
it waits for any other replay; wrap a Chrome gate in `bun scripts/chrome-lock.js <command>` to make it
wait the same way. `maps/fixes.json` holds the regression paths for the audit's faults and for the
card frame. The maps under `docs/design/nav-audit/maps/` are the frozen record of 2026-11-27; phase 3
keeps each module's living map in `test/nav/` (`docs/playbooks/phase3-build.md` §7). The
replay is not wired into the gate command yet (`plan.md` W16.1).

## How it is built

Vite + React + Tailwind v4 on bun. No backend: state lives in a small external store with per-slice
subscriptions and a `localStorage` overlay, so demo edits survive a reload and "Reset demo data" in
the account menu restores the seed. Routing is hash-based because GitHub Pages has no server-side
rewrite, which also makes every screen deep-linkable.

```
src/
  ds/          the design system — tokens, generated accent map, primitives, overlays, nav
  cards/       the card frame — the registry of record kinds, and the host that mounts a card
  lib/         pure engines: conditions (rules), approvals, router (page + card address), search, tenancy
  store/       schema, store, seed/ (one file per domain, shared ids in seed/ids.js)
  views/       one file per module; a module's record cards are named exports of its view file
  components/  shared chrome — top bar, command palette, activity feed, error boundary
scripts/       gen-accents, gen-shots, nav-replay, nav-aggregate, chrome-lock
test/          the gates
```

`src/ds/accents.js` is **generated** (`bun scripts/gen-accents.js`) so that every Tailwind colour
class exists as a literal string. A class built at runtime is invisible to Tailwind's scanner and
renders unstyled — the previous prototype shipped exactly that bug, and the smoke gate now makes it
impossible.

## Reading further

- `CLAUDE.md` — the hard rules, the record-card rule and the gates
- `plan.md` — epics, work items, acceptance criteria, and what is held
- `docs/decisions.md` — why the significant choices were made
- `docs/worklog.md` — the session journal
- `docs/playbooks/design-system.md` — how to extend the app without breaking the look, and how a
  record card is built
- `docs/playbooks/phase3-build.md` — the contract every module is rebuilt to: the card, the address,
  one menu row, single-company mode
- `docs/design/2026-11-27-navigation-audit.md` — the navigation audit: the rule, the measurements,
  the faults replay found, the thirteen recommendations and the module map
- `docs/design/nav-audit/` — its evidence: the click-path maps, the replay result, the standing
  rulings (`rulings.md`), and what was done about the record-keeping gaps (`record-cleanup.md`)
- `docs/design/specs/`, `docs/design/journeys/` — the dated design record of 2026-08-23/25. Where a
  passage is marked "Superseded on this point", the rule the note names governs
- `docs/research/` — dated, fact-checked market research behind the feature set

---

*Prototype. No auth, no persistence beyond your own browser, sample data only. Northwind Systems and
its customers are fictional.*
