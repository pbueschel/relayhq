# RelayHQ — standing rulings on navigation and IA

Compiled 2026-11-27 from the written record of `/Users/philbueschel/Developer/relayhq` (read-only pass; no build, no browser).
Abbreviations: **C** `CLAUDE.md` · **P** `plan.md` · **D** `docs/decisions.md` · **W** `docs/worklog.md` · **JM** `docs/design/journeys/2026-08-23-journey-map.md` · **CR** `docs/design/2026-08-23-critiques.md` · **PS** `docs/design/specs/2026-08-25-portal.md` · **RR** `test/record-rule.js`.
Both journals run oldest-first (C:122). "Measured 2026-11-27" means a grep or file read I ran today; every other number is as written on the date shown and **not re-measured** (D:746-758 records that these go stale).
Quotes attributed to Phil are copied exactly from the cited line. Where the record says only "Phil's call" with no quotation, the column says "not quoted".

## 1. Standing rulings that constrain navigation (25)

| # | Date | Ruling | Phil's words (exact) | Enforced by | Superseded? |
|---|---|---|---|---|---|
| R1 | 2026-08-16 | Knowledge atoms and subforms are top-level collections; catalog items reference them by id (`item.knowledgeIds`, `item.subformIds`), course modules by `module.lessonIds`; never copied (Rule 0). D:24-38, C:15-27 | not quoted | `test/smoke.js` referential integrity + `ENTITIES.lesson.hue === ENTITIES.article.hue` (C:26-27) | No |
| R2 | 2026-08-16 | Hash routing; every screen deep-linkable and reload-safe. P:22, P:40, C:42-43 | not quoted | `test/render-check.js` over routes (C:81) | No |
| R3 | 2026-08-17 | The landing page is the empty hash route; the app is one click away at `#/workspace`. D:188-203 | "a sleek super sexy landing page on GitHub Pages before we share this out to anyone." D:190-191 | prose | No. Page is HELD for sharing (P:423-427) |
| R4 | 2026-08-17 | Catalog leaves are faults, not topics; every subcategory ends in a "Not listed" item and every product in a "Not listed" subcategory. "The category → subcategory → item model only beats a search box if the leaves match the words in the requester's head." D:231-248 | not quoted | none found (grep for "not listed" in `test/smoke.js` → 0, measured 2026-11-27) | Its counts (7 products) superseded by commit `b964f44`; see R11 |
| R5 | 2026-08-17 | Portal has two front doors (Get Help, Service Catalog) and the whole drill happens inside one contained card; the page behind never moves. P:80-81 (W8.3, W8.4) | not quoted; W:124 says "on Phil's note that full-page navigation was jarring" | prose (acceptance criteria only) | No. **No D entry** |
| R6 | 2026-08-17 | Portal home shows the requester's own work and nothing else; browse grid and "most requested" removed; both doors reach the same drill. D:475-494, P:117-119 | not quoted ("Phil's read", D:215) | prose | D:207-227 (teaser panel) superseded same day by D:475 |
| R7 | 2026-08-17 | Module header is two fixed-height bands that never wrap: identity · centred view control · primary action, then a permanent filter bar with scoped search first and `Clear all` pinned. D:276-338. "the lens is the module's primary navigation" (D:313) | "the search bar should go with the other filter options on the same line." D:319 | `test/width-check.js` + smoke header conformance (P:107-110) | No |
| R8 | 2026-08-17 | Page body is width-capped and left-aligned. D:362-379 | not quoted ("Phil asked for everything left-aligned", D:366) | prose; styleguide Rules tab `src/views/DesignSystem.jsx:801` | Reverses the earlier "Centre the content" rule 8 |
| R9 | 2026-08-17 | Workspace groups by due date by default; group-by is its own control. D:383-395 | "items by due date, not by section" D:385 | prose | No |
| R10 | 2026-08-17 | On-screen copy reports a real state or names the next action; a card's breadcrumb stops one short of the current level. D:451-471, P:115-116 | "remove the explainer fluff from the entire site. it's causing us to not accurately display our boxes at their chosen sizes." D:453-454 | partial: smoke portal-string guard `test/smoke.js:1585-1623` | No |
| R11 | 2026-08-17 | Technology's roots are four — Devices & Hardware, Applications & Software, Microsoft 365, Network & Security; seven roots became six. Commit `b964f44` | "your products for Technology are badly structured... Devices and Hardware, Applications and Software, Microsoft 365, Network & Security should be the categories" (commit `b964f44` message) | none | No. **Commit message only** |
| R12 | 2026-08-17 | A catalog leaf sits in exactly one place and has one breadcrumb; where it belongs in two places the leaf is copied and linked by `copyOf` (atoms stay referenced). Commit `f40f79e` | "we can't have that. It has to follow the appropriate breadcrumb. Instead of multi-placing it, it may be better to just copy it to that location. this would allow us to add new forms that may be specific to that particular location." (commit `f40f79e` message) | `test/smoke.js:741-784` | Supersedes `b964f44`, six minutes earlier, which quoted Phil: "this platform is designed to allow the same item to be stored in multiple locations, as they are applicable in multiple areas." **Commit message only** |
| R13 | 2026-08-23 | A `class` tier sits above `product`; "the address is Class › Product › Category › (Subcategory) › Item"; class is admin-side and not shown in the portal drill. D:542-553 | not quoted ("Phil's call", D:544) | none; unbuilt (W12.1, P:196-199) | Not in writing. See T1 |
| R14 | 2026-08-23 | Audience control reads Internal / External / Both; "customer" is derived, never a field. D:555-563 | "make sure we're listing things as External, not Customers. Customers is derived by adding payment to an item, specifically a course." D:557-558 | smoke audience guards (P:163) | No |
| R15 | 2026-08-23 | The shipped guide carousel is not redesigned; new capability goes below it; the portal never announces that an atom is also a lesson. D:565-576 | "I do not like that you changed the layout of our slide deck, it needs to be changed back to what we have on the github page, but with the comments options built in appropriately." D:567-569 | announcement half: `test/smoke.js:1168-1170`, `:1585-1623`; carousel half prose | No |
| R16 | 2026-08-23 | Completeness is a derived strip on the record; a separate "health" or "coverage" module is rejected. D:578-586 | not quoted | none; unbuilt (W12.3) | No |
| R17 | 2026-08-23 | Knowledge + Learning merge into "Library" with "Studio" as the authoring side; Approvals becomes a Workspace lens. D:597-607, P:212-214 | "what other names for Academy can we think of. I'm not a huge fan of Academy." D:599 | none; unbuilt (W12.6) | No — but P:416-417 still lists "Library" as an open naming question |
| R18 | 2026-08-23 | Shared DS components land before any area is built. D:609-617 | not quoted | none; unbuilt (W12.7) | No |
| R19 | 2026-08-23 | American spelling "center". D:619-624 | not quoted ("Phil's call", D:621) | none; unbuilt (W12.8) | No |
| R20 | 2026-08-24 | When measuring whether a module is left, sidebar navigation does not count. D:641-656 | not quoted | none (method rule) | No |
| R21 | 2026-08-25 | A record is list → pop-up card → scroll; never a three-panel page; the same card serves the issuer and the agent. D:688-707, C:45-64 | "Never NEVER agree to build a three panel page like these to display ticket/task information again." D:690-691 · "simplicity is our gift to the end user" D:694-695 | since 10-26: R24's gates; also `test/smoke.js:1418`, `:1439-1443` | Supersedes "records are pages, not modals" and every three-pane record spec (D:696-699) |
| R22 | 2026-08-26 | The ticket card carries only that ticket's facts; the company allowance lives on the Time desk. D:723-732 | "Why are we showing... Time spent on other tickets for this user. This is irrelevant information to this ticket." D:725-726 | none found | No |
| R23 | 2026-08-26 | The "What we already know" block is cut from the ticket card; it survives as a closed pill by the composer. P:326-331 | not quoted | none; `test/smoke.js:1083` asserts the opposite read, per P:328 | No. **No D entry** |
| R24 | 2026-10-26 | Every sidebar module is held to the record rule or is a named exception. Held: the item opens as a card within three clicks of the module's list without leaving the module. Exceptions: Products & Services (tree editor), Automations (canvas), Design System (no records). No new exception or `KNOWN_VIOLATIONS` entry without Phil. D:762-780, C:66-71 | "the iPhone philosophy" (as quoted at P:362) | RR (`MAX_CLICKS = 3`, RR:20) read by `test/smoke.js:1452-1475` and `test/card-check.js`; CI `.github/workflows/deploy.yml:57` | No |
| R25 | 2026-10-26 | E15 goes one module at a time, and Phil sees a mockup of the card before code. P:364-365 | not quoted | prose | No |

## 2. Decisions and plan items in tension with "three levels, three clicks"

Not resolved here. Each lays out both sides.

**T1 — Tier count: five decided, three restated, three built.**
- Decided (R13): "the address is Class › Product › Category › (Subcategory) › Item" (D:542). "**Rejected:** Reading "cat/subcat/item" as today's three tiers with no new level — it leaves the flat 18-item branch unfixable and leaves the roots mis-named." (D:550-551). Planned as W12.1: "`CatalogNode.type` gains `'class'` … breadcrumbs collapse from the middle past four crumbs" (P:196-199). Every 2026-08-23 spec breadcrumb is five crumbs (JM:219).
- Restated goal: "Category, Sub-category, Item, then the Form and Knowledge atoms" — the reading D:550 rejected.
- Built: `CHILD_TYPE = { product: 'subcategory', subcategory: 'item' }` (`src/views/Catalog.jsx:60`, measured 2026-11-27). W12.1 is unchecked.
- Naming collision on the root tier: Phil's 08-17 words call the four Technology roots "the categories" (R11); the code calls them `product`; D:544-546 calls them "products *of one class*" and reserves "category" for a new middle tier.
- How it conflicts: W12.1 adds a tier above the root and one in the middle. It also makes the subcategory tier optional, which shortens some branches.

**T2 — How deep the portal drill is.**
- D:551-553: "Also rejected: showing the class in the portal drill, which would make a customer's journey five taps instead of three."
- PS:185: "Levels are numbered 1 door · 2 product · 3 subcategory · 4 item · 5 atom, intake or receipt."
- How it conflicts: D counts today's customer drill as three taps; the portal spec numbers the same drill as five levels, with the Form or Knowledge atom at level five. The record never states where a count of three starts or ends.

**T3 — What the three-click gate measures.**
- RR:6-7: "Everything about a record is reachable in three clicks or fewer from the module's list." The probe loads the module's hash route directly and passes when a `[role=dialog]` opens (RR:23-27).
- Restated goal: "Everything should be accessible within three clicks."
- How it conflicts: the gate does not count the sidebar click, counts nothing inside the card, and has no click path at all for the three exceptions. Open items show depth inside passing cards: "Inside the change card, Affected / Linked / People are three stacked panels" (P:341); "Changes and Problems open into editable fields and boxed sub-panels; Projects, Business Rules and Service Catalog open as edit forms" (P:383-385).

**T4 — The reference module is the exempt one.**
- RR:56-59: catalog exception, "Products & Services is a tree editor: the hierarchy beside the node is the feature." Granted 2026-10-26 (D:774-775).
- Restated goal names Products and Services as the pattern everything else should match.
- How it conflicts: no executable gate describes or protects the Category › Sub-category › Item › atom path; it exists only as the smoke one-breadcrumb guard (R12).

**T5 — Tab layers between the sidebar and a list.**
- RR:49-52: two held probes need a tab click before the row — `['Request forms', 'Report a sign-in problem']` and `['Courses', 'Support Foundations']`.
- W15.3: "curriculum → course → lesson as cards, three clicks at most" (P:377) against W5.12's "curriculum → course → module → lesson" (P:64), four entity levels.
- Assets has "five tabs" (P:103-104). CR:25-26 and CR:86-88 found the header's centre control carrying four meanings across the specs (lens, sub-tabs, view switcher, stage ladder).
- How it conflicts: a tab is a level the click gate counts but a "three levels" model does not name.

**T6 — Module count.**
- W12.6: "nav goes from 15 items to 12" (P:214).
- `docs/research/2026-08-25-crm-client-space-multi-company.md:993`: "Clients enters as one of the 12, in the Work group beside Projects — it does not enter as a sixteenth".
- Built: 17 destinations in 6 groups, including a new "Clients" group holding Companies and Proposals (`src/App.jsx:55-104`, measured 2026-11-27). RR names the same 17 (14 held + 3 exceptions).

**T7 — A possible root above class.**
- `docs/research/2026-08-16-customer-service-and-training.md:367` lists as a must: "Brand as a root dimension above Product".
- CRM brief question 6 (`…crm-client-space-multi-company.md:1046-1051`): unblocks "whether W12.1's tree gains a root above class"; same passage: "company is never a navigable level".
- How it conflicts: a sixth tier is on the table and unanswered.

**T8 — Other modules specify longer addresses.**
- CR:132: Assets draws "Class › Product › Category › Item › Unit". `docs/design/specs/2026-08-23-assets.md:8`: "one card at every tier — class, product, category, model, unit, site, agreement".
- `docs/design/specs/2026-08-23-projects.md:67`: "Portfolio › Project › Epic › Work item".

**T9 — The portal's own records are specified as pages.**
- PS:1141 (My requests): "records are pages, not modals. So this is the only portal screen with **two panes**, and the only one where opening something does not open a card."
- PS:1342 (Academy): "**This screen is not a card.** … Three levels (Academy → course → lesson/check) are three page states of one three-pane body".
- Against: C:47 "overrides every screen spec that predates it"; RR:42 holds `portal`; W15.6 would probe "My requests → request card, Academy → course" (P:388-389).
- How it conflicts: the only spec for these screens specifies a page layer and three panes. It was committed at 19:07 (`894fa64`) and the rule at 21:46 (`f7bc03d`) on the same day, 2026-08-25; it has not been amended.

**T10 — Two hierarchies and separate atom modules, by decision.**
- W8.5: "`serviceCategories` + `serviceItems` separate from the help tree" (P:82) — a second, two-tier tree with its own sidebar module (Service Catalog) beside the three-tier one (Products & Services).
- Forms and Knowledge are separate sidebar modules for the atoms the restated goal attaches to the item. `docs/design/2026-08-23-mockups.md:15` drew the opposite: "Forms stop being a module; a product owns its forms" — no work item, no D entry.

**T11 — Two standing rules about convention.**
- Styleguide Rules tab, `src/views/DesignSystem.jsx:804`: "Borrow known patterns … If a mature product has solved this interaction, match it."
- C:58-60: "three-panel record pages are dated industry-standard convention. RelayHQ is extracting and boiling every surface down to its bare essence".

## 3. Decisions that already point the same way and are not built

| Item | What it would do | Where | Status in plan.md |
|---|---|---|---|
| W12.6 | Knowledge + Learning become one module (Library/Studio); Approvals becomes a Workspace lens; three fewer sidebar items | P:212-214, D:597-607 | open |
| W15.2 | Knowledge atom opens as a card instead of a three-panel page | P:371-376 | open; mockup awaiting Phil |
| W15.3 | Learning: curriculum → course → lesson as cards | P:377-379 | open |
| W15.4 | Forms: row opens the card; request-form builder is a card | P:380-382 | open |
| W15.5 | One shared `RecordCard` anatomy for every record card | P:383-387 | open |
| W15.6 | Hold the portal's own records (request, course) to the card rule | P:388-389 | open |
| W14.4 | Compress the change card's three stacked panels into one block | P:341-343 | open |
| W13.9 | Give the exit-less modules at least one in-page outbound edge | P:275-279 | open |
| W9.1 | No catalog leaf drills to a dead end (fallback intake) | P:133-146 | open |
| W9.9 | "Preview in portal" lands on the form it was asked for | P:164-167 | open |
| W9.12 | The asset ↔ catalog link is editable from at least one side | P:184-187 | open |
| W12.3 | Readiness counts on the node card; no separate coverage module | P:203-205, D:578-586 | open |
| — | Portal tab strip cut to three (Home · My requests · Academy); the Service Catalog tab deleted, its door kept | PS:96-104 | spec only; no work item |
| — | Portal trail is the catalog address; "The deepest trail this file produces is three crumbs" | PS:21-39 | spec only; no work item |
| — | Forms stop being a module; a product owns its forms | `docs/design/2026-08-23-mockups.md:15` | drawn 08-23; no work item, no D entry |
| — | Business Rules, approval policies, SLA and Automations as one "Configuration" module with one record card | `docs/design/2026-08-23-lifecycle-plans.md:277-278`, `:321` | specced; no work item, no D entry |
| — | Reviewer 2: "Forms → Configuration … Service Catalog → Products. Portal → its own area." | CR:96 | recommendation only; never decided |

Already built in the same direction, for reference: the drill inside one card (W8.4); the browse grid removed as "a third route to a two-route place" (W:314); the Changes full page replaced by `ChangeCard` (W:453-463).

## 4. Open navigation findings from the journey layer and the critiques

Every count below is **as written on the date shown, not re-measured**. Status is what plan.md says today.

| # | Finding | Source (written) | Work item | plan.md |
|---|---|---|---|---|
| F1 | "6 of the 15 shipped modules have no in-page exit at all" — Projects, Learning, Automations, Assets, ServiceCatalog, DesignSystem. Assets: 18 `navigate(` calls, all to `'assets'`; Projects 7 of 7; Automations 5 of 5 | JM:78-86, D:650-652 (2026-08-24). The sidebar has since grown to 17 | W13.9 | open |
| F2 | Business Rules' only exit is `navigate('catalog')` inside an EmptyState (`BusinessRules.jsx:800`) that 199 routing rows make unreachable; its only inbound edge is the marketing page | JM:87-90; `…/2026-08-23-configuration.md:1463` (2026-08-24) | W13.9 (named in its text) | open |
| F3 | "no routing row opens anything — 199 rows and not one is actionable" | `…configuration.md:1460` (2026-08-24) | none | — |
| F4 | Both "Preview in portal" buttons land on `published[0]`; a draft cannot be previewed | P:164-167; `…/2026-08-23-build-the-catalog.md:1151` (2026-08-23) | W9.9 | open |
| F5 | Catalog's linked-asset rows do not click and all read as ids; the panel sends the user to "a screen that does not exist" | JM:196; P:184-187 (2026-08-23) | W9.12 | open |
| F6 | Library's "Open customer portal" passes no atom id and lands on the internal help centre | JM:202 (2026-08-24) | none | — |
| F7 | "global search cannot open the record for 6 of its 15 target types, and all 267 catalog hits open the same wrong node"; every task hit routes to the Workspace | JM:211-212; `…/2026-08-23-delivery.md:848` (2026-08-24) | none | — |
| F8 | "portal has three exits into the internal desk … none of it audience-gated" (`Portal.jsx:1238`, `:1500`, `:2605`) | `…/2026-08-23-person-day-reply.md:1601`; JM:276-277; PS:1044, PS:1321 (2026-08-24/25). Commit `bca757c` (08-26) touched the portal approval; not re-measured | none | — |
| F9 | The portal's only exit to Products sits inside an empty state four published forms make unrenderable | `…build-the-catalog.md:1230` (2026-08-24) | none | — |
| F10 | "no person route" — a name is a string everywhere; `#/person/<id>` silently renders the Workspace | `…person-day-reply.md:1582` (2026-08-24) | none | — |
| F11 | Chips that name a linked record are `<span>`s and cannot be followed | `…delivery.md:828` (2026-08-24) | none | — |
| F12 | The Workspace sends an approval row to the Approvals module and a training row to Learning | `docs/design/2026-08-23-lifecycle-plans.md:45` (2026-08-23) | W12.6 (approval half) | open |
| F13 | 95 of 370 journey steps (25.7%) land on a screen that does not exist; 48 of them are Portal steps | JM:20; PS:1603 (2026-08-24/25) | W13.1 | open, though eight Portal specs and portal mockups now exist (see G11) |
| F14 | 44 authored dead-end leaves (47 at `/help` runtime) end in "No request form attached" | JM:191; P:133-146 (2026-08-24) | W9.1 | open |
| F15 | Knowledge: a row replaces the list with a three-panel page. Learning: three full pages. Forms: rows open only from the pencil; the builder takes the whole screen | P:371-382 (audited 2026-10-26); RR:76-82 | W15.2–W15.4 | open |
| F16 | The atom detail page uses `PageHeader`, not the two-band `ModuleHeader` | `…/2026-08-23-escalation-chain.md:598` (2026-08-24) | none (W15.2 would replace the screen) | — |
| F17 | "the breadcrumb means two different things" across the specs — catalog address in some areas, route plus lens name in others | CR:16-18 (2026-08-23) | none; PS:21 adopts "address" for the portal only | — |
| F18 | Stage ladders occupy the header's view-control slot; "on Assets screens 2/3/5/6 the module's own tabs vanish, so there is no way out of a receiving operation" | CR:25-26, CR:86-88 (2026-08-23; specs, not built screens) | none | — |
| F19 | The portal's Service Catalog tab and door are "four controls for two destinations" | PS:98 (2026-08-25) | none | — |

Inverted by a later ruling, so no longer a defect: JM:186 (#8, "The work record is a modal — Against the settled records-are-pages rule") and the same finding at `…escalation-chain.md:588`, `…configuration.md:649`, `…person-day-reply.md:370`. R21 made the modal the rule. The journey files are append-only and carry no note.

## 5. Questions put to Phil and still unanswered (navigation or naming)

| # | Question | Where asked | Since |
|---|---|---|---|
| Q1 | The `class` tier's hue: `slate` proposed, already used by `release` and `organization` | P:414-416 | 2026-08-23 |
| Q2 | "Library" as the name for merged Knowledge + Learning; runners-up Courses, Learn, Knowledge | P:416-417 (D:597 records it as decided) | 2026-08-23 |
| Q3 | Should the Service Catalog door regain a view of the requester's work? | P:428-430, D:492-494. PS:96-104 proposes an answer; no journal records Phil confirming it | 2026-08-17 |
| Q4 | Should the portal's argument panel come back? | P:428-429 | 2026-08-17 |
| Q5 | Approve the Knowledge card mockup (gates W15.2): https://claude.ai/artifact/QgzZQRVZrp8WEjDQeK2x29 | P:374-376 "private, awaiting Phil" | 2026-10-26 |
| Q6 | Change card: one compressed block, or a stated reason Affected / Linked / People stay three | P:341-343 | 2026-08-27 |
| Q7 | Brand and company: one axis or two — "whether W12.1's tree gains a root above class" | `docs/research/2026-08-25-crm-client-space-multi-company.md:1046-1051` (one of seven open questions, `:1005-1058`) | 2026-08-25 |
| Q8 | The company mark is spelled three more ways (`Companies.jsx`, `CompanyMark`, `CompanyChip`): "want a decision, not a merge" | W:527-529 | 2026-08-26 |
| Q9 | v1 URL: pin to a commit or retire it | P:351-354 | 2026-08-27 |

Answered and closed: whether authoring surfaces count as records (W14.3) — "Ruled 2026-10-26" (P:337).

## 6. Record-keeping gaps (facts only)

- **G1** — Local `main` is three commits ahead of the remote-tracking branch: `git status -sb` → `main...origin/main [ahead 3]` (measured 2026-11-27, no fetch run). The three are `3d7ece4` (08-27 wrap), `cd56c19` and `66d2192` (10-26). E14, E15, R24's gate, four decisions and the last worklog entry are in those commits.
- **G2** — No worklog entry for 2026-10-26. `cd56c19` and `66d2192` changed `CLAUDE.md`, `plan.md`, `docs/decisions.md`, `test/` and CI; the last worklog entry is headed "2026-08-25/27" (W:533) and the last commit touching the file is `3d7ece4`.
- **G3** — Nine commits from 2026-08-17 18:38 to 08-18 10:44 have no worklog entry: `6a0429e` (touched D only), `1a854bb`, `3086e8d`, `1df924e`, `68c480a`, `b16cee7`, `b964f44`, `f40f79e`, `e186e46`. The worklog goes from W:295 straight to W:362 (2026-08-23).
- **G4** — R11 and R12, both carrying Phil's quoted words on catalog structure, exist only in commit messages and `test/smoke.js:741-784`. `grep -i 'copyOf\|multi-plac'` over C, P, D and W returns nothing (measured 2026-11-27).
- **G5** — R5 (drill inside a card) has no D entry: P:81 and W:124-125 only.
- **G6** — R23 (block cut) has no D entry: P:326-331 and W:565-569 only. W:569 points the reader to "`docs/decisions.md` 2026-08-26", whose two entries (D:723-744) do not mention it.
- **G7** — The superseded rule is still printed as a hard constraint: `docs/playbooks/user-journeys.md:139` "**Records are pages, not modals.**", and `:15-17` calls the 08-23 direction "settled". That rule never had a D entry of its own; D:696 supersedes it by name.
- **G8** — No spec was amended. C:55-56 says "build the card and amend the spec"; a grep of `docs/design/specs/` for "superseded", "amended" or "pop-up card" finds no amendment (measured 2026-11-27). "three panes" still stands at `2026-08-23-workspace.md:16`, `:252`, `:331`, `2026-08-23-library.md:16`, `2026-08-23-config.md:227`, `2026-08-23-projects.md:83`, and PS:1141, PS:1342.
- **G9** — The record rule is missing from the styleguide. C:114-115 says the standing rules are listed on its Rules tab; `src/views/DesignSystem.jsx:793-809` lists 15 and none is the card rule or three clicks.
- **G10** — Open in plan.md but present in code (measured 2026-11-27): W9.2 (P:147) vs `src/views/Portal.jsx:142-149`; W9.7 (P:154) vs `test/smoke.js:827-842`, commented "GUARD — W9.7"; W12.5 (P:209) vs `src/views/Catalog.jsx:69`. P:132 still says "`grep productIds test/smoke.js` returns nothing".
- **G11** — W13.1 is unchecked (P:242) with no note, while PS:2 is headed "W13.1" and `docs/design/mockups/portal-a.html` and `portal-b.html` exist (W:544-546). W12.9 (P:220) is likewise unchecked against 166 drawn mockups (`docs/design/mockups/README.md:1`).
- **G12** — Epic headers contradict their items: P:194 (E12) and P:232 (E13) both say "Nothing in this epic is built"; E13 has nine checked items. P:125-127 (E9) says "not yet built … not started" above four checked items.
- **G13** — A Held question was answered inside a spec and Held was not updated: PS:98 "Answering the Held open question from 2026-08-17" vs P:428-430.
- **G14** — "Library" is recorded both as decided (D:597) and as an open question (P:416-417).
- **G15** — The Clients sidebar group has no decision entry, and W12.6's "15 items to 12" (P:214) predates it; the only written position is the CRM brief's "does not enter as a sixteenth" (`:993`).
- **G16** — W6.3 is checked with the criterion "every "must" recommendation either built or explicitly declined in `docs/decisions.md`" (P:70). The Brand-root must (T7) appears in neither D nor P (`grep -i brand` → 0, measured 2026-11-27).
- **G17** — P:349 cites "the three-way delta Phil chose (D3)"; `D3` is defined in no committed file. P:355-357 (W14.8) records that the 26-artboard multi-company spec lived in a session scratchpad; commit `f7bc03d` cites its §0.18 and §0.19, which are not in the repo.
- **G18** — `docs/playbooks/design-system.md:139-143` lists three gates; C:77-84 lists six. Its example at `:25` uses `PageHeader`; P:79 says every module uses `ModuleHeader`.
- **G19** — Stale path: `docs/playbooks/user-journeys.md:9` says "Work in ~/Documents/GitHub/relayhq"; the working copy is `/Users/philbueschel/Developer/relayhq` and `ls` finds nothing at the old path (measured 2026-11-27). C:136-140 still describes the repo as under iCloud-synced `~/Documents`.
- **G20** — Journey findings inverted by R21 carry no annotation (list at the end of §4).
