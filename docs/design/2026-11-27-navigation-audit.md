# Navigation audit — three clicks from the nav bar (2026-11-27)

**Status.** Findings are measured. Recommendations R1–R13 are **proposed and awaiting Phil's
response** in the review artifact (URL under *Held* in `plan.md`). Nothing here is built. The
artifact is a readable presentation of this file; this file is the authoritative copy. **Status update — 2026-11-28.** Phil answered the review artifact on the night of 2026-11-27: Approve on R1–R13, on all twelve rows of the module map (§7) and on the build order (`docs/decisions.md` 2026-11-28). "Proposed" in the headings of §6 and §7 therefore reads "approved". The measurements in §3–§5 are of commit `66d2192` and are not updated here; what has been built since is in `plan.md` E16 and `docs/worklog.md`. The last line of §6, "Mockup before code per module", does not apply to phase 3 — the same decisions entry says so.

Audited commit: `66d2192` (local `main`, three commits ahead of `origin/main`).

## 1. The rule being measured

Phil, 2026-11-27, first message:

> The overarching goal is to make everything as simple as possible to navigate to. For example, as
> we have in products and services Category, Sub-category, Item, then the Form and Knowledge atoms,
> I want to make sure that as we navigate through the entire platform, that we are following a
> method that matches this simplicity. Everything should be accessible within three clicks.

Phil, 2026-11-27, second message:

> Ideally we are moving towards a system that allows us these three clicks from navigation bar
> item, menu selection if required, then selecting an item from the list, which would show us the
> atom in the pop-up card style that we have with tickets that is so well defined. We should not
> bring the user out of the current page to show them an atom of a menu they have already entered.

Read as two rules:

1. **Three clicks, counted from the nav bar:** nav item → menu selection (only if the module needs
   one) → item from the list → the pop-up card.
2. **In place:** anything opened from where you are — an atom, a linked record — opens as a card
   over the current page. It never navigates to another module.

This is wider than the 2026-10-26 gate (`test/record-rule.js`), which counts from the module's own
list, stops when a card opens, and exempts three modules entirely.

## 2. Method

- **Nine agents.** Eight each mapped one cluster of modules from the code and the seed
  (work · clients · service · catalog · library · estate · portal · shell); one compiled the standing
  rulings from the written record (`nav-audit/rulings.md`). The shared brief is
  `nav-audit/mapping-brief.md`.
- **Each destination is a claim that can be replayed:** a start route, the click labels in order, and
  a string that is on screen only once the destination is reached (`nav-audit/maps/*.json`).
- **Every claim was then replayed in one headless Chrome, serially** (`scripts/nav-replay.js`): a
  fresh page load with storage cleared per path, 1440×900, and **real mouse presses** at the
  control's on-screen position (`Input.dispatchMouseEvent`), with an occlusion check. Not
  `element.click()`.
- **Why the mouse matters.** `test/card-check.js` clicks by script, which fires no `mousedown`. Four
  of the faults in §5 only exist for a real press. All six gates were green on this commit:
  smoke 2096 · engines 136 · build clean · render-check 30 routes · width-check 12 · card-check 11
  passed, 5 owed.
- **Press length.** The main run releases the button at once. Two dialog faults behave differently when the
  button is held 120 ms, as a person holds it; those were re-run with `hold_ms` (`maps/hold.json`, ids `h.*`).
- **Counting.** Depth is clicks from the module's landing screen; "from the nav bar" adds one. A
  native `<select>` counts as two clicks. Typing, keys and scrolling are not clicks.
- Result file: `nav-audit/replay-2026-11-27.json`. Re-derive every figure below with
  `bun scripts/nav-aggregate.js`.

## 3. The numbers

| Module | Mapped | Replayable | Reached | 0 | 1 | 2 | 3 | 4+ | Record → card | → page | → elsewhere | Paths that leave | Dialog on dialog |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| My Workspace | 51 | 46 | 46 | 1 | 19 | 18 | 7 | 1 | 6 | 0 | 0 | 7 | 0 |
| Approvals | 25 | 25 | 25 | 1 | 14 | 8 | 2 | 0 | 2 | 0 | 0 | 3 | 1 |
| Projects | 41 | 40 | 36 | 1 | 14 | 16 | 4 | 1 | 0 | 2 | 0 | 0 | 3 |
| Proposals | 26 | 26 | 26 | 1 | 10 | 11 | 3 | 1 | 2 | 0 | 0 | 2 | 0 |
| Companies | 19 | 19 | 19 | 2 | 11 | 4 | 2 | 0 | 2 | 0 | 0 | 1 | 0 |
| Changes | 46 | 42 | 41 | 1 | 18 | 18 | 3 | 1 | 4 | 0 | 0 | 4 | 4 |
| Problems | 33 | 30 | 30 | 1 | 14 | 14 | 1 | 0 | 2 | 0 | 0 | 3 | 4 |
| Business Rules | 39 | 34 | 34 | 1 | 7 | 12 | 9 | 5 | 4 | 0 | 0 | 0 | 0 |
| Products & Services | 54 | 50 | 50 | 4 | 17 | 12 | 11 | 6 | 1 | 8 | 0 | 6 | 1 |
| Service Catalog | 23 | 22 | 22 | 2 | 11 | 7 | 2 | 0 | 3 | 1 | 0 | 2 | 0 |
| Forms | 24 | 23 | 23 | 1 | 8 | 7 | 5 | 2 | 1 | 2 | 0 | 3 | 0 |
| Knowledge | 28 | 28 | 26 | 3 | 10 | 13 | 0 | 0 | 0 | 2 | 0 | 3 | 0 |
| Learning | 50 | 49 | 49 | 2 | 6 | 13 | 20 | 8 | 0 | 8 | 0 | 3 | 0 |
| Assets | 46 | 43 | 43 | 2 | 15 | 17 | 7 | 2 | 9 | 0 | 1 | 5 | 4 |
| Automations | 33 | 28 | 28 | 3 | 3 | 14 | 6 | 2 | 0 | 1 | 1 | 1 | 0 |
| Customer Portal | 58 | 57 | 56 | 4 | 12 | 10 | 5 | 25 | 13 | 1 | 0 | 2 | 0 |
| **Total** | **596** | **562** | **554** | **30** | **189** | **194** | **87** | **54** | **49** | **25** | **2** | **45** | **17** |

Columns 0–4+ are clicks from the module's landing screen, for the paths that reached their destination. The portal has no nav bar; its counts are from the portal home.

- **554 of 562** replayable paths reached their destination (596 mapped;
  34 need a drag, a hover-only or an unnamed control).
- **413 (74.5%)** are within three clicks of the nav bar; 500 (90.3%)
  within three of the module landing.
- Of **76** mapped ways of opening a record, **49** give a card in place,
  **25** replace the page, **2** land in another module.
- **45** paths end in a different module from the one they started in. **17** put a
  dialog on a dialog. **89** needed a scroll to reach the control.
- Global search opens the right record for **201 of the 517** it indexes (shell map; routes resolved
  by running `searchAll()` over the seed, six of them then confirmed in Chrome).

## 4. Findings by theme

**4.1 Opening something takes you somewhere else.** From a ticket card, the linked problem, change,
approval and asset each navigate to their own module, and Close does not return
(`Workspace.jsx:1750`). Workspace approval rows go to `#/approvals/request/<id>`, training rows to
the course *builder*. A knowledge atom opened from a Products & Services item lands on the Knowledge
page, whose back button goes to the Knowledge list (`Knowledge.jsx:587`). In Assets, seven
record-to-record hops re-route to another tab (`Assets.jsx:2418, :2661, :1813, :2779, :2881, :2809,
:2833`). Problem → its fixing change opens in Changes and strands the reader there.

**4.2 References that cannot be followed at all.** The request form on a catalog item
(`Catalog.jsx:1440` — 175 of 227 items carry one); an asset's contract, site, holder and dependent
units (`Assets.jsx:1118, :1141, :595-605`); a proposal's contract and lines (`Proposals.jsx:924`);
everything a company card counts (`Companies.jsx` — three `navigate` calls, all to `companies`); a
service item's form and knowledge (`ServiceCatalog.jsx:1855`).

**4.3 The address has no grammar.** `buildHref()` drops empty segments (`router.js:60`), so
`navigate(section, null, id)` is written `#/section/<id>` and read back with the id in `sub`. Across
modules `sub` means six things: a menu, a record kind, a record id, a company, a fixed keyword, a
portal brand. Seven modules tolerate `#/section/<id>`; seven do not. Five kind→route tables disagree
(`search.js`, `ActivityFeed`, Approvals `TARGETS`, Workspace `LINK_META`, Changes `resolveLink`).
No Business Rules record, no portal screen below the brand, and most menus have any address.

**4.4 More than one menu.** Assets takes its first step with three controls (`Assets.jsx:399, :845,
:831`). My Workspace has six lenses, five stat tiles acting as filters, a cycling group-by, and a
default `Assigned to me` filter (`Workspace.jsx:1606`): 20 of 120 records on arrival, and the
"Breached 6" tile opens 2 rows (confirmed in Chrome). Projects has two drawing switches. Business
Rules has a second tab row inside its cards. The Problems lens, the Service Catalog lens and the
Companies drawing are not in the address.

**4.5 The sidebar.** Seventeen items in six groups (`App.jsx:55-107`). At 1440×900 Customer Portal
and Design System are below the fold; 984px of height is needed to show all of them (measured in
Chrome). W12.6 planned "15 → 12". The Approvals lens in Workspace exists and the Approvals module
never left: the same seven requests have two inboxes.

**4.6 The yardstick is half built.** Fresh `#/catalog`: every product unfolded, the first item
pre-selected. An item is 2 clicks from the landing for 217 of 227 items and shows its Knowledge and
Request-form panels on arrival. Opening a knowledge atom is a third click and leaves the module;
opening a form is not possible. With W12.1's class tier the item becomes 3–4 clicks and the atom 4–5
(same load rule).

**4.7 Learning.** From `#/learning`: curriculum 1, course 2, lesson 3 — which lands on the lesson's
settings — content 4. The module tier narrows nothing: 17 of 31 modules hold one lesson, 29 hold two
or fewer. A learner has no record; learner rows open the course builder.

**4.8 Portal.** From `#/portal`: item 4, answer 5, first form field 5, receipt 10. The item card
already shows answers and forms together. Only `r.sub` is read (`Portal.jsx:599-612`); nothing below
the brand has an address. The Academy lists external courses only (`Portal.jsx:1028-1035`): 7 of 9
published courses are unreachable. 47 of 197 items dead-end (W9.1, re-measured).

**4.9 Business Rules.** Five record types behind one nav item. Rows open on click (Queues, Rules),
only from a pencil (Approval policies, SLA), or not at all (201 Routing rows). From `#/rules`,
changing one condition is 4–5 clicks and saving it 5–6.

## 5. Faults found by replay

Seen in Chrome on `66d2192` unless marked.

| # | Fault | Evidence |
|---|---|---|
| 1 | Knowledge → **Reuse map** blanks the whole app | probe `knowledge.view.reuse-map`; `uncaught TypeError: e is not a function` — the row loop's `a` shadows the theme's `a()` (`Knowledge.jsx:527, :536`), and no error boundary exists in `App.jsx` or `main.jsx` |
| 2 | Projects: inside a project, clicking a task opens nothing. `navigate('projects', id, view, taskId)` passes the task as `params`; hash becomes `…/list?tsk-mob-01=` | `Projects.jsx:1011`; probe `projects.child.task-in-project` |
| 3 | Changes: pressing Approve in the CAB vote dialog closes the change card. With a 120 ms press (a person's) the vote is **not recorded** — reopened, the card still reads "2 of 3 approvals" (`h.cab.vote-held-press`). With an instant press it is recorded and the card still closes. | `Changes.jsx:1539`; probes `changes.action.cab-approve`, `x.cab.vote-after-approve` |
| 4 | Changes: the footer action menu (Cancel / Delete / Open the approval) opens below the card and is clipped | `overlays.jsx:175, :64`; screenshot of `changes.menu.actions` |
| 5 | Approvals: choosing a person in the Delegate dialog closes the approval card. With a 120 ms press nobody is delegated (`h.delegate.held-press`); with an instant press the delegate is recorded and the card still closes | `Approvals.jsx:1169`; probe `approvals.action.delegate-pick` |
| 6 | Search lands wrong for catalog nodes ("No such company"), changes, service items, automations, portal forms, contacts | `search.js:50, :77, :85, :103, :122, :125`; probes `shell.search.broken.*` |
| 7 | Forms: both "Preview in portal" buttons always show the Employee Help Centre (W9.9) | `Forms.jsx:527, :927`; probe `shell.url.broken.portal-form-param` |
| 8 | Proposals: "Open the contract" lands on the contracts list | `Proposals.jsx:782`; probe `shell.proposals.broken.open-contract` |
| 9 | Client catalog: the company switch throws `ReferenceError: selfOrgId is not defined` and the hash does not change; only the sidebar returns to the operator's tree | `Catalog.jsx:2128` (`selfOrgId` not imported); probe `x.catalog.company-switch` |
| 10 | Client catalog: "Revert all 3" reverts one field and logs three — found by running the writer, not by clicking | `Catalog.jsx:2534` |
| 11 | ⌘K pressed in the portal is still open on return to the app | probe `shell.palette.leak` |

Faults 3 and 5 are one cause: nested `Modal`s are portalled to `<body>` and `useDismiss`
(`ThemeContext.jsx:67`) treats a press inside the child as a press outside the parent. Problems
guards it (`Problems.jsx:249-255, :678`); Changes and Approvals do not.

## 6. Recommendations (proposed)

| R | Recommendation | Carries / touches |
|---|---|---|
| R1 | The three clicks are the rule, counted from the nav bar; `nav-replay` over the full map becomes the gate, with owed misses that only shrink | extends W15.1 |
| R2 | One card frame: any atom or record opens as its card over the current page; card-from-card swaps with a one-step back link; never a second dialog, never another module | W15.2–W15.5 |
| R3 | One address: `#/module/menu` for the page, `?card=kind:id` for the card; one kind→card table | W9.9 |
| R4 | One menu row per module — the header's centred control; view toggles move to the filter row | — |
| R5 | Sidebar 17 → 11: Approvals → Workspace menu; Knowledge + Learning + Forms → Library; Service Catalog → Services menu of Products & Services; Portal → top-bar button; Design System → account menu; Assets → Service group | W12.6; touches W8.5 |
| R6 | Products & Services stays Category › Sub-category › Item; W12.1 withdrawn | **reverses decisions 2026-08-23** |
| R7 | Both atoms open from the item, in place; the knowledge card and request-form card are built first and shared | W15.2, W15.4 |
| R8 | Library: Curriculum › Course › Lesson, the lesson opening the atom card; learner gets a record | W15.3, W12.6 |
| R9 | Portal: each door shows its first tier on the home, so item is three clicks; every step addressable; Academy for the signed-in person | W15.6, W9.1; touches decisions 2026-08-17 |
| R10 | Business Rules: every row opens a card; the card is one scroll; records get addresses | — |
| R11 | Search indexes every record kind that has a card, by name and key, exact matches first | — |
| R12 | Fix the eleven faults in §5 first | W9.9 |
| R13 | Bring plan and journals back in step with the code; agree what freezes before infrastructure (addresses, card kinds, tiers, module map, portal identity) | W14.7 |

Proposed order: R12 + R1 → R2 + R3 proved on R7 → R4 + R5 → modules one at a time (My Workspace with
Approvals, Library, Business Rules, Assets, Projects, Changes and Problems, Companies and Proposals)
→ R9 → R13's freeze → infrastructure. Mockup before code per module, as agreed 2026-10-26.

## 7. Target map (proposed)

| Nav item | Menu (click 2) | Item (click 3) | Card |
|---|---|---|---|
| My Workspace | Everything · Tickets · Tasks · Approvals · Learning · Time | a work row | ticket, task, approval or lesson |
| Projects | the project | a task | task; project settings as a card |
| Changes | List · Board · Calendar | a change | change |
| Problems | Open · Known errors · Resolved · All | a problem | problem |
| Assets | Hardware · Software · Locations · Contracts · Compliance | asset, licence, site, contract | that record |
| Companies | — | a company | company |
| Proposals | Proposals · What clients can be sold | proposal, sellable item | proposal, price |
| Products & Services | Products · Services · Release | Category › Sub-category › Item; a service item | the item beside its tree; atoms as cards |
| Library | Knowledge · Forms · Courses · Curricula · Learners | atom, form, course, curriculum, learner | that record; a lesson opens the atom card |
| Business Rules | Queues · Routing · Rules · Approval policies · SLA | queue, rule, policy, SLA | that record, one scroll |
| Automations | — | a workflow | the canvas (granted exception) |
| Customer Portal (top bar) | Get Help · Service Catalog · My requests · Academy | Category › Sub-category › Item | the item: answers, then the form |

## 8. Standing rulings this touches

From `nav-audit/rulings.md` (25 rulings, 11 tensions). The three that need Phil's word:

- **Tier count** — decisions 2026-08-23 fixed the address as Class › Product › Category ›
  (Subcategory) › Item and rejected the three-tier reading. R6 asks to withdraw it.
- **Portal home** — decisions 2026-08-17 took first-tier names off the home page. R9 puts them
  inside the two doors.
- **Two trees** — W8.5 made Service Catalog its own record type. R5 merges the nav, not the records.

Unchanged and relied on: Rule 0 (atoms by reference), the pop-up card (2026-08-25), the exemptions
for the Products & Services tree and the Automations canvas (2026-10-26), mockup before code.

## 9. Not verified

- Position above or below the fold inside a card, except where a click needed a scroll.
- Hover-only controls were pressed, not hovered. Drags were not replayed.
- Counts taken from the code maps (items with a form, modules per course, items that dead-end) come
  from importing the seed, not from counting on screen. Re-measure before citing — see decisions
  2026-08-27.
- One portal path did not replay for a reason not yet diagnosed: `portal.action.ticket-reply` (the
  reply field was reported as covered by the card footer).

## 10. Evidence

- `docs/design/nav-audit/maps/*.json` — the eight code maps and the follow-up probes
- `docs/design/nav-audit/rulings.md` — standing rulings, tensions, open questions, record-keeping gaps
- `docs/design/nav-audit/replay-2026-11-27.json` — the replay result per path
- `docs/design/nav-audit/mapping-brief.md` — the brief the mappers worked to
- `scripts/nav-replay.js`, `scripts/nav-aggregate.js` — the replayer and the table above
