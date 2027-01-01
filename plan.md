# Plan — RelayHQ

## Goal

RelayHQ is a service-management platform prototype that spans **three products on one substrate**:
internal service management (ITSM), external customer service, and a training platform. The
unifying thesis is that a **knowledge atom is authored once and serves three surfaces** —
deflection in the customer portal, enablement for the agent working a ticket, and a lesson inside
a course that teaches a job function.

"Done" for this build means: the v1 single-file React prototype is re-founded on a real design
system, the gaps Phil named are filled (running approvals, finished change + project management,
hardware/software asset management with user *and* location ownership, an n8n-style automation
workspace, and a customer portal that argues for the category→subcategory→item model), and the
whole thing is live on GitHub Pages with verification gates in CI.

## Constraints & assumptions

- **Client-side only.** No backend, no auth. State is in-memory with a `localStorage` overlay.
  Anything requiring a server is out of scope.
- **bun toolchain**, Vite + React + Tailwind v4, deployed to GitHub Pages from `main` via Actions.
- **Hash routing**, because Pages has no server-side rewrite.
- The v1 visual language is **preserved, not redesigned**. The design system is an extraction of
  what already existed, with new entities added in the same idiom.
- Predecessor: the abandoned Bun/Elysia/SQLite RelayHQ was moved to `~/.Trash/relayhq-abandoned-2026-08-16`
  on Phil's instruction (2026-08-16). Nothing depends on it.

## Epics

### E1 — Design system  ✅
- [x] W1.1 — Generated accent map, 18 hues × 12 roles, as literal Tailwind classes — **AC:** no interpolated colour class anywhere; smoke gate enforces it
- [x] W1.2 — Surface tokens, entity registry, status/priority, density, layout — **AC:** every entity has a registered hue; no hardcoded greys outside `tokens.js`
- [x] W1.3 — Primitives, forms, overlays, navigation, all at module scope — **AC:** no component declared inside another component
- [x] W1.4 — Living styleguide at `#/design` rendering the real components — **AC:** cannot drift from the app; documents the standing rules
- [x] W1.5 — Container-query lens bar as the reference condensing control — **AC:** sizes off its own width, not the viewport

### E2 — Architecture  ✅
- [x] W2.1 — External store with per-slice subscriptions — **AC:** editing a ticket does not re-render the asset table
- [x] W2.2 — Knowledge + subforms lifted to top-level collections — **AC:** one atom referenced by a catalog item *and* a course module; smoke asserts integrity
- [x] W2.3 — Hash router, lazy-loaded views — **AC:** every screen deep-linkable and reload-safe on Pages
- [x] W2.4 — `localStorage` persistence with seed fallback and a reset action — **AC:** demo edits survive reload; seed never mutated

### E3 — Engines  ✅
- [x] W3.1 — Condition engine: field catalogue, typed operators, nested all/any groups, `explain()` trace — **AC:** a rule tester can show why a rule did or did not fire
- [x] W3.2 — Approval engine: policies, ordered stages, all/any/quorum, dynamic approvers (manager, skip-level, queue, department head, role), timeout escalation — **AC:** approvals *run*, not just model; approvers frozen at creation

### E4 — Verification  ✅
- [x] W4.1 — Smoke gate: content guards, DS invariants, seed referential integrity — **AC:** catches interpolated classes, hardcoded greys, `<form>`, dangling ids, missing slide alt text
- [x] W4.2 — Headless Chrome render check over every route — **AC:** fails on unmounted views and on `undefined`/`NaN`/`[object Object]` in the DOM
- [x] W4.3 — GitHub Actions running both gates before deploy — **AC:** green on `main`; site live

### E5 — Modules  ✅
- [x] W5.1 — Catalog: three-level tree, shared-atom attachment, import/copy, cascade delete
- [x] W5.2 — Knowledge: article + Instagram-style guide authoring, lesson metadata, reuse panel
- [x] W5.3 — Forms: subform builder, 13 field types, conditional display, routing, approval policy
- [x] W5.4 — Business Rules: queues, derived routing, condition builder, rule tester, approval policy editor, SLA
- [x] W5.5 — Approvals: inbox, stage ladder, decide/advance, timeout demo, delegation
- [x] W5.6 — Changes: three change types, ITIL lifecycle, derived risk, CAB, calendar with freeze windows and conflict detection, PIR
- [x] W5.7 — Problems: RCA, known-error workaround enforcement, incident links, permanent fix via change
- [x] W5.8 — Workspace: stats, lens bar, composing filters, ticket card with SLA and internal/external requester, task modal gating
- [x] W5.9 — Projects: ClickUp-style List/Board/Calendar/Timeline, group-by, custom fields and statuses, dependencies, milestones
- [x] W5.10 — Assets: model/asset split, person *and* location ownership, check-in/out history, license allocations, compliance position, contracts and renewals
- [x] W5.11 — Automations: n8n-style canvas, node taxonomy over RelayHQ's domain, expressions, execution log
- [x] W5.12 — Learning: curriculum → course → module → lesson from knowledge atoms, learners rollup, lesson player
- [x] W5.13 — Portal: drill-down, KB-before-form, accessible Stories guide viewer, real submission, academy, the argument panel

### E6 — Research  ✅
- [x] W6.1 — ITSM/PM/automation market research, fact-checked — **AC:** dated synthesis in `docs/research/` with a gap-analysis table
- [x] W6.2 — External customer service + training/LMS research, fact-checked — **AC:** dated synthesis; the tri-modal thesis tested honestly
- [x] W6.3 — Research-informed refinement pass over the modules — **AC:** every "must" recommendation either built or explicitly declined in `docs/decisions.md`
  **Re-measured 2026-11-28:** one "must" was neither built nor declined when this was ticked —
  *Brand as a root dimension above Product*
  (`docs/research/2026-08-16-customer-service-and-training.md:367`). It was closed with the tier
  decision (`docs/decisions.md` 2026-11-28). The other "must" rows were not re-audited.

### E7 — Documentation
- [x] W7.1 — CLAUDE.md, plan.md, worklog, decisions
- [x] W7.2 — Design system playbook
- [x] W7.3 — README with the product story and local dev instructions
- [ ] W7.4 — **Roll the journals** — **AC:** `docs/worklog.md` (870+ lines), `docs/decisions.md`
  (1,130+) and this file (690+) are each past the ~500-line mark of the global rule; the older half
  of each journal moves to `docs/archive/<name>-<period>.md` with a pointer left behind, order
  unchanged (oldest first), and this file keeps open and recently closed work only. Noticed
  2026-11-28; not done in that session because a push would have cancelled a replay being read.

### E8 — Design refinement, from Phil's review of the live site (2026-08-17)
- [x] W8.1 — Restore v1's gradient treatment as first-class token roles — **AC:** `moduleGradient()`, `tint()`, `headWash()` in `tokens.js`; no module paints its own gradient
- [x] W8.2 — Unified module header: two bands plus a filter tray — **AC:** every module uses `ModuleHeader`; filters are multi-select and show values with counts; the filter box is a scoped in-page search
- [x] W8.3 — Portal front doors: Get Help vs Service Catalog, visibly distinct — **AC:** a first-time visitor can tell which door leads to their request without reading body copy
- [x] W8.4 — The portal drill happens inside a contained card, not a page navigation — **AC:** the page behind never moves; every level from door to receipt is in the card
- [x] W8.5 — Service catalog as its own record type — **AC:** `serviceCategories` + `serviceItems` separate from the help tree; `grantsAccess` on the item
- [x] W8.6 — Service approvals actually fire from portal submissions — **AC:** 15/15 seeded service requests match a policy; smoke guards it
- [x] W8.7 — Catalog content in fault voice — **AC:** every leaf names what went wrong; "Not listed" ends every subcategory and every product
- [x] W8.8 — Long-pill option rows and the original user-driven guide viewer — **AC:** no timer anywhere in the Stories viewer
- [x] W8.9 — Knowledge rows in the portal drill open the atom — **AC:** every knowledge row is clickable
- [x] W8.10 — Landing page on the empty hash route — **AC:** rotating audience word settles on "Everything"; every figure computed from seed; reduced-motion respected
- [x] W8.11 — Portal home shows the requester's own open work — **AC:** approvals awaiting their decision, then their open tickets; nothing about what other people request; panel hides when empty

### E10 — Header consistency, from Phil's review of the live site (2026-08-17)  ✅
- [x] W10.1 — `ModuleHeader` restructured into two bands of FIXED height that never wrap — **AC:** the header's
  height and control-row count are identical at 1024 / 1280 / 1440 / 1728px, and do not change when a filter is
  applied; `test/width-check.js` proves it and fails if reverted
- [x] W10.2 — Row 1 is a three-column grid: identity left, view control CENTRED, primary action right —
  **AC:** the centred control does not move when the subtitle changes length (a flex spacer centres against its
  neighbours, equal `minmax(0,1fr)` tracks do not)
- [x] W10.3 — Scoped search moved onto the filter line, which is now permanent — **AC:** search and filters sit
  on one row; no control can dismiss the row the search field lives in; `Clear all` is pinned and never scrolls
  out of reach
- [x] W10.4 — `SubTabs` gains an `inline` variant at `CONTROL_H` that shrinks by scrolling — **AC:** Assets'
  Compliance tab is reachable below a 938px viewport instead of being clipped by `main`'s `overflow-hidden`
- [x] W10.5 — `PageBody` aligns left by default, with `align="centre"` kept for reading surfaces — **AC:** the
  list shares its left edge with the module title at every width; Assets uses one width cap across all five tabs
  so the edge no longer jumps between tabs
- [x] W10.6 — Workspace groups by DUE DATE by default, with a group-by control preserving the by-type view —
  **AC:** grouping is its own state rather than derived from the lens; both readings remain reachable
- [x] W10.7 — All 32 `ModuleHeader` call sites across 14 views migrated together — **AC:** smoke fails if any
  view still passes the legacy `tools`/`tray` props or references `FilterToggle`/`FilterTray`
- [x] W10.8 — `test/width-check.js` added and wired into CI; `engines.js` added to the documented gate list —
  **AC:** the header-shape gate fails (exit 1) when the old wrapping header is reinstated

### E11 — Copy and portal home, from Phil's review of the live site (2026-08-17)  ✅
- [x] W11.1 — Resolve prompt moved onto the card footer bar — **AC:** "Did this resolve your issue?" shares
  the bar with Back; `ResolvePrompt` and the demo `cardNote` are deleted
- [x] W11.2 — Card header stops repeating itself — **AC:** the breadcrumb stops one short of the current
  level, and only the door screen carries a subtitle
- [x] W11.3 — Portal home shows the requester's own work in place of the browse grid — **AC:** every
  approval, open request and closed request, uncapped; `BrowseGrid` and `OpenWork` removed; both doors
  reach the same drill inside the card
- [x] W11.4 — Explainer copy removed site-wide — **AC:** 629 removals across 14 views; on-screen copy either
  reports a real current state or names the next action. `DesignSystem.jsx` and `Landing.jsx` excluded
- [x] W11.5 — Portal argument panel (`WhyPanel` / `computeFacts`) removed as the largest instance of the
  category — **AC:** W5.13's argument panel is gone; recorded in `docs/decisions.md`, revertable

### E9 — Discovered, not yet built

**Investigated 2026-08-17. Status 2026-11-28: seven of the thirteen items below are ticked**
(`grep -c '^- \[x\] W9\.' plan.md`). The findings below are measured, not estimated — see
`docs/decisions.md` for the two corrections to what this epic originally assumed.
- [x] W9.0 — **Wire `cat-p-applications` to a portal form.** DONE; the gate half of the AC was written
  later, as W9.7. `P_APPLICATIONS` is in `src/store/seed/ids.js` and `cat-p-applications` is listed on both
  `form-employee-help` and `form-technology`; all six root products are covered by a published form.
  The guard is in `test/smoke.js` ("GUARD — W9.7"); `grep -c productIds test/smoke.js` → 7 on
  2026-11-28.
- [ ] W9.1 — General "this application is broken" subform in `src/store/seed/forms.js` — **AC:** no catalog leaf
  drills to a dead end; every item without its own intake falls back to this one. **44 items are affected, not the 29 previously
  recorded** (measured 2026-08-23 against the current seed: 226 authored items, 52 with no intake, 44 with
  neither an atom nor an intake). **The breakdown below was corrected on 2026-08-24** — it had been left in its
  old 29-item shape when the total was corrected to 44, and all three sub-claims were wrong. Measured:
  **23 in Applications & Software · 15 in Microsoft 365 · 5 in Network & Security · 1 in Workplace & Facilities**;
  **29 are `audience: internal` and 15 carry no `audience` key at all** (so they are simultaneously a dead end
  and a W9.8 leak); and **12 of them are "Not listed" escape hatches**, not 8 — including `cat-i-apps-not-listed`,
  the last stop in the whole Application & Software branch. A thirteenth, `cat-i-dev-tooling-not-listed`, is a
  dead end only at runtime, because its one intake is `audience: 'external'` and is filtered out of every internal
  form — no static check sees it. At runtime on `/help` the figure is **47 of 197 reachable items**, after
  `publishedAtom()` and `audienceMatch()` run. No existing subform fits any of them: the nearest candidates either book a
  physical repair (`sf-laptop-repair`) or raise a purchase order (`sf-software-request`) for what is a software
  fault. The fallback must be audience-aware, or an external item without an intake would be offered an internal form.
- [x] W9.2 — `PRODUCT_ICON` entry for `cat-p-applications` in `src/views/Portal.jsx` — **AC:** the Application &
  Software product renders its own glyph, not the generic Folder. Blocked behind W9.0; the glyph cannot render
  while the product is unreachable.
  **Found done 2026-11-27 — `[CAT.P_APPLICATIONS]: AppWindow` at `src/views/Portal.jsx:144`. It was never ticked.**
- [x] W9.3 — `LessonRecord` keyed by `knowledgeId` with `source: 'course' | 'deflection' | 'agent_context'` — **AC:** reading an article for deflection counts toward training; the Learning rollup shows where completion came from
  **DONE 2026-08-26 — `lessonRecords` is a collection; 169 seeded records, the 123 course reads DERIVED from `ENROLLMENTS.completedLessonIds`. Reading in the portal writes `source: deflection` and is never announced.**
- [ ] W9.4 — Catalog-derived coverage matrix and "generate starter curriculum" — **AC:** shows which catalog items have no atom, and can seed a course from the gaps
- [ ] W9.5 — Move `prerequisiteIds` off the knowledge atom onto the lesson placement — **AC:** the same atom can be a prerequisite in one course and not another
- [x] W9.7 — Smoke guard: every root product is reachable from at least one published form — **AC:** the
  guard exists in `test/smoke.js` and fails when a product is dropped from every form's `productIds`.
  This is the unwritten half of W9.0's acceptance criteria.
  **Found done 2026-11-27 — the guard is at `test/smoke.js:827`, commented "GUARD — W9.7". W9.0's note above
  ("`grep productIds test/smoke.js` returns nothing") is stale.**
- [x] W9.8 — **A missing `audience` reads as visible to everyone.** 37 of 226 catalog items carry no
  `audience` key. `Catalog.jsx:869` renders the control as `node.audience || 'internal'` so the editor
  says Internal; `Portal.jsx:178` returns `true` for a missing value so the runtime shows the item to
  every audience including external. `test/smoke.js` has zero audience assertions. **AC:** every seeded
  item carries an explicit audience, `audienceMatch` stops defaulting to visible, and smoke fails on a
  missing value. Default the failure toward hidden, not leaked.
  **DONE 2026-08-25 — 267 of 267 catalog nodes declare an audience; `audienceMatch` fails toward hidden; `audience` is a required argument of the seed's `sub()` helper and throws without it. The drill now filters children at every level.**
- [ ] W9.9 — **Every "Preview in portal" button is dead.** `Forms.jsx:527` navigates to
  `#/portal?form=<id>` and `:927` to `#/portal?subform=<id>`; `Portal.jsx` never reads `r.params`
  (grep: zero hits), so it always falls through to the first published form. A draft form cannot be
  previewed at all. **AC:** the portal honours both params, including for an unpublished draft.
- [ ] W9.10 — **The subform Builder has no draft.** `Forms.jsx:871` patches the store on every
  keystroke, so adding a required field to `sf-storefront-bug` takes effect for the next real
  submission. **AC:** subforms gain the draft/version model knowledge and courses already have.
- [x] W9.11 — **Business rules never run on a real record.** The only executor is the rule tester in
  `BusinessRules.jsx` — `runRules` (`:204`) has exactly one caller, a `useMemo` at `:1879` over a
  hand-built sample. `Portal.submit()` sets a queue from the subform and stops. **AC:** portal
  submissions run the rule pass, and the record carries the `explain()` trace that produced its queue.
  **Premise corrected 2026-08-24:** this item said "All 12 rules are `trigger: 'on_create'`". Measured,
  it is **9 `on_create`, 2 `scheduled`, 1 `on_status_change`**, with 11 of 12 enabled. The correction
  makes the item bigger, not smaller: `setInterval` appears **0 times** in `src/`, so neither
  scheduled rule can fire even in principle, and `rule-offboarding-revoke` is the only
  `on_status_change` rule — the one an offboarding journey depends on. Replayed over the 23 seeded
  tickets, the 9 enabled `on_create` rules would change **9 of them**: 2 queue, 3 priority, 3 labels,
  plus 1 approval, 2 tasks and 1 automation run that do not exist. Note also that 3 of the 5
  `start_approval` actions key on `answers.*` paths, and **0 of 23 tickets carry an `answers` key**.
  **DONE 2026-08-26 — the executor lifted to `src/lib/rules.js` with one spelling; portal submissions run the pass and carry the trace. Scoped to NEW records: the 23 seeded tickets are deliberately not reclassified.**
- [x] W9.12 — **Found done 2026-11-27:** `CatalogLinkModal` (`src/views/Assets.jsx:1247`) edits the link from
  the asset and the licence card, two clicks in; replayed in Chrome (`assets.edit.catalog-links`). Original text:
  **`asset.catalogItemIds` has no editor.** It is authored only in
  `src/store/seed/assets.js`; `Assets.jsx:855` renders it read-only and the Catalog panel tells the
  user links are edited "on the asset record, in the Assets module", which is a screen that does not
  exist. **AC:** the link is editable from at least one side.
- [ ] W9.6 — Promote the `SVCSF` service-subform ids into `src/store/seed/ids.js` — **AC:** no service subform id written as a bare string


### E12 — Mockup direction, from Phil's review (2026-08-23)

Twenty screens drawn and reviewed with Phil in a private artifact; six lifecycle plans and 36 screen
specs produced by product teams. See `docs/design/2026-08-23-*`.

**Status 2026-11-28: W12.5 is done in Products & Services, W12.1 is withdrawn, W12.6 is superseded
by E16; the other six items are unticked.** The design record this epic cites is superseded on the
points marked in each file — three panes, the record as a page, the class tier.

- [x] W12.1 — **Withdrawn 2026-11-28** (audit R6, approved 2026-11-27; `docs/decisions.md`
  2026-11-28). Products & Services stays Category › Sub-category › Item; `CHILD_TYPE` stays the 1:1
  map it is and no `class` entity is registered. The specs, journeys and mockups that draw the tier
  carry a dated note. ~~**A `class` tier above `product`** — **AC:** `CatalogNode.type` gains
  `'class'`; `CHILD_TYPE` stops being a 1:1 map so a product may hold categories directly and the
  subcategory tier is optional; `ENTITIES.class` registered (proposed hue `slate`, all 18 hues are
  otherwise spoken for); breadcrumbs collapse from the middle past four crumbs.~~
- [ ] W12.2 — **`node.ownerId` set on create and shown as inherited** — **AC:** the owner pill renders
  muted with the parent's name until set locally. The chip exists in `Catalog.jsx:930` and has never
  rendered, because no seed node carries an owner.
- [ ] W12.3 — **The readiness strip** — a derived completeness index on the node card at every tier
  (items · dead ends · audience not set · no intake · no guidance), each count a filter switch —
  **AC:** computed, never stored; the same five counts drive the pre-publish gate.
- [ ] W12.4 — **Forms publish as versions and show a delta** — **AC:** publishing promotes v(n) and
  refusing it never takes v(n−1) down; the screen renders what a stranger gains and loses, not the
  absolute state; blockers are addressed to the owner who can clear them.
- [x] W12.5 — **Audience label `Customers` → `External`** in `AUDIENCE` (`Catalog.jsx:53`) — **AC:**
  one-word change; the stored value was always `external`. *Customer* becomes a derived state computed
  from a purchase, never a field.
  **Found done 2026-11-27 in Products & Services (`Catalog.jsx:69`). NOT done in Service Catalog, which still
  labels the same audience "Customers" (`ServiceCatalog.jsx:76`) — carried into E16.**
- [ ] W12.6 — **Knowledge + Learning merge into `Library`, with `Studio` as the authoring side** —
  **AC:** one module in the Content nav group; Approvals stops being a module and becomes a Workspace
  lens; nav goes from 15 items to 12.
  **Superseded 2026-11-28 by W16.5 and W16.8** (audit R5, R8; `docs/decisions.md` 2026-11-28): Forms
  joins Library, Approvals is a Workspace menu, and the count is W16.5's, not "15 to 12". The
  approved module map has no separate Studio; the record does not say whether the name survives.
- [ ] W12.7 — **Shared DS components before any area work** — `NodeCard`, `ReadinessStrip`,
  `AttachDrawer`, `DeltaPanel`, `SelectionBar`, `TraceRail` — **AC:** they exist in `src/ds` with one
  spelling each. Both critics independently flagged that every area "reuses" components that do not
  exist, and that without this they get built six times with six different thresholds.
- [ ] W12.8 — **American spelling of *center*** throughout — **AC:** no `centre` in `src/`.
- [ ] W12.9 — Draw the remaining **36** screen specs (12 ranked first by the coherence critic) — **AC:**
  each drawn screen matches its spec in `docs/design/specs/` or the spec is amended to say why not.
  **Count corrected 2026-08-24: 36, not 24.** `grep -h '^## ' docs/design/specs/*.md | wc -l` → **42**
  specs (exactly 6 in each of the 7 files), of which 6 are drawn. `docs/archive/worklog-2026-08-16-to-2026-08-24.md:367` already said
  42 = 6 + 36 and was right. Separately, "36 screen specs" in `plan.md:176` and `critiques.md:2` is
  correct for *what the critics reviewed* and wrong as a total — it drops the 6 catalog specs.
  **And the 42 do not include the Portal at all** — see W13.1, which is the larger gap.
  **2026-11-28: not ticked, and no longer the work as written.** 166 journey screens were drawn on
  2026-08-25 (`docs/design/mockups/`), but they follow journey steps, not the 36 undrawn specs, and
  nobody has matched one set to the other. The specs' three-pane layouts and class-tier breadcrumbs
  are now superseded (a dated note in each), so drawing them as written would draw superseded
  screens. Overtaken by E16.

### E13 — From the user-journey layer (2026-08-23/24)

48 journeys across 8 clusters, 370 steps, two adversarial critiques and a second pass. The full
evidence is in `docs/design/journeys/`; the ranked backlog is
`docs/design/journeys/2026-08-23-journey-map.md` §5.
**Status 2026-11-28: partly done — ten of the sixteen items below are ticked, for work done on
2026-08-25/26** (`grep -c '^- \[x\] W13\.' plan.md`).

Ordered by **how many of the 48 journeys hit each item**, which is what the exercise measured.
`J` = journeys hit. Items already covered by an E9/E12 work item are named rather than duplicated.

**The headline.** 95 of 370 steps (25.7%) pass through a screen that does not exist, and they
concentrate on one surface: the Portal's three highest-volume forms carry **2,282 submissions a
month** (`src/store/seed/forms.js:623`, `:641`, `:657`) and the Portal appears in **none of the 20
drawn screens and none of the 42 screen specs**.

- [x] W13.1 — **Draw the Portal.** Door, drill, address card, intake, receipt, my-requests, Academy —
  **AC:** each has a spec in `docs/design/specs/` and a drawn screen; the busiest surface in the
  product stops being the only one with no design. (J=4 as a named finding; it is the *cause* of 95
  `SCREEN NONE` steps.) Extends W12.9, which counted 36 remaining specs and did not include these.
  **Found done 2026-11-28, as it stood on 2026-08-25:** the spec is
  `docs/design/specs/2026-08-25-portal.md` (eight screens, headed "W13.1") and 35 portal fragments are
  drawn in `docs/design/mockups/portal-a.html` and `portal-b.html`. Each of the seven surfaces this AC
  names has at least one — matched by reading each fragment's text, not its rendering: door S144,
  drill S145, address card S146, intake S148, receipt S149, My requests S150, Academy S156. It was
  never ticked. §7 My requests and §8 the Academy of that spec are superseded on layout by the card
  rule — see the note at its top; building them as cards is W16.9.
- [x] W13.2 — **`LessonRecord{ knowledgeId, source, at }`, written on every read** — **AC:** reading
  an atom in the portal records `source: 'deflection'` and is **not announced to the reader**; the
  Learning rollup shows where completion came from. **This is W9.3**, and the journeys raise it from
  a nice-to-have to the single most-hit item in the set. (J=9, 5 clusters.)
  **DONE 2026-08-26 — see W9.3.**
- [ ] W13.3 — **The portal store slice carries problems, changes, enrolments and SLA** — **AC:** a
  customer in an outage can be shown that a fix is scheduled, and a learner sees their own progress;
  `grep -n "enrollment" src/views/Portal.jsx` stops returning 0. `src/views/Portal.jsx:455-462`. (J=9.)
- [x] W13.4 — **The answer badge counts what will actually open** — **AC:** the count above a leaf
  applies the same `publishedAtom()` + `audienceMatch()` gates as the list below it. Measured today:
  **10 nodes overstate and 3 promise answers and deliver none on `/support`; 22 and 7 on `/help`.**
  `src/views/Portal.jsx:170` vs `:672`. (J=8, 6 clusters — the widest-found defect in the set.)
  **DONE 2026-08-25 — `nodeStats` takes the same gate context the list uses, so a badge can no longer promise an answer the drill filters out.**
- [x] W13.5 — **An SLA is derived at intake** — **AC:** `Portal.submit()` stops writing
  `slaPolicyId: null` (`src/views/Portal.jsx:917`); the clock a plan promises actually starts.
  Pairs with W9.11, which names only the queue. (J=8.)
  **DONE 2026-08-26 — `Portal.submit()` derives the policy through the shared `resolveSlaPolicy` in `src/lib/sla.js` and stamps it. NOTE: all 23 tickets now carry `slaPolicyId`, which made `slaBasisNote` a constant — fixed in 10e6b92.**
- [x] W13.6 — **Unfreeze the clock** — **AC:** `NOW` stops being pinned to `2026-08-16`
  (`src/store/store.js:189`), or every surface that prints a day-count says which clock it used.
  Every warranty, renewal and notice figure in Assets is currently 7 days stale. (J=8.)
  **DONE 2026-08-25 — the pin stays (the seed is authored against it) and the REAL bug is fixed: the store shipped two clocks, so `nowISO()` is now anchored to `NOW` and advances with elapsed time.**
- [x] W13.7 — **Assets can write** — **AC:** the module gains create/delete; a renewal decision
  produces a work item and a seat can be added or released. `src/views/Assets.jsx:984` — 0
  `addTo`/`removeFrom` calls today. (J=7.)
  **DONE 2026-08-26 — Assets gained create/delete: a seat can be added and an allocation released.**
  **Re-measured 2026-11-27: the AC's "a renewal decision produces a work item" was never built — a contract
  card's only control is Done — and there is no create flow for an asset, licence, location or contract. The
  tick stands for seats only; the rest is carried into E16 (Assets).**
- [ ] W13.8 — **`ticket.assetId` and `change.assetIds[]`** — **AC:** TKT-4813 "MacBook Pro screen
  flickers when docked" reaches the MacBook, its warranty and its AppleCare contract; a change can
  name the units it touches. `LINK_META` (`src/views/Workspace.jsx:107-113`) gains an `asset` entry.
  Both critics of the lifecycle set flagged change→asset; the journeys add the ticket side. (J=6+5.)
- [ ] W13.9 — **Give the six exit-less modules an in-page exit** — **AC:** Projects, Learning,
  Automations, Assets, ServiceCatalog and DesignSystem each gain at least one outbound edge that is
  not the sidebar. Today `src/views/Assets.jsx` has 18 `navigate(` calls and every one targets
  `'assets'`; `src/views/Projects.jsx` has 7, all `'projects'`; Business Rules' only exit is inside
  an EmptyState (`:800`) and its only inbound edge is the marketing page. (J=7+6+5.)
  **Re-read 2026-11-28 against the rule of 2026-11-27.** "An outbound edge that is not the
  sidebar" was written when leaving a module meant navigating. A linked record now opens as a card
  over the current page and never by navigating to another module, so the criterion is W16.2's:
  every reference a module prints to another module's record opens that record's card in place, and
  no replayed path ends in another module. Carried by W16.2.
- [x] W13.10 — **The portal has an identity** — **AC:** the requester stops being hardcoded
  (`src/views/Portal.jsx:590` — Sarah Johnson internally, Dana Whitmore externally), so a Starter
  founder's ticket is no longer filed against an Enterprise org and given an Enterprise clock.
  Without this, no plan-derived behaviour can be demonstrated at all. (J=5.)
  **DONE 2026-08-26 — the portal resolves a real requester instead of hardcoding Sarah Johnson / Dana Whitmore, so plan-derived behaviour can be demonstrated.**
- [x] W13.11 — **A requester cannot approve their own request** — **AC:** `canDecide()`
  (`src/lib/approvals.js:202`) excludes the requester; `bun test/engines.js` covers it. Today Mike
  Chen can authorise his own emergency change alone under rule `any`. (J=3, and it is a correctness
  hole in **the one engine that runs on real records**.)
  **DONE 2026-08-26 — `canDecide()` runs through `eligibleApprovers(stage, requesterId)`, and the fix also lands at RESOLUTION time: `startApproval` filters the requester out before freezing `approverIds`, and timeout escalation no longer escalates to them. Covered in `test/engines.js`.**
- [x] W13.12 — **The Academy stops rendering what the help centre hides** — **AC:** the lesson path
  applies `publishedAtom()` and `audienceMatch()` (`src/views/Portal.jsx:3804-3807`), so the customer
  being *trained* on a fix and the customer *reporting* that fault see consistent content. One of
  `crs-customer-admin`'s 7 placements points at a draft atom while the course is published. (J=3.)
  **DONE 2026-08-26 — the Academy lesson path applies `publishedAtom()` and `audienceMatch()`; a course certifies on its checks rather than on lessons alone and no longer invents a score of 100.**
- [x] W13.13 — **Close the resolution record** — **AC:** resolving writes `resolvedAt` and the
  resolution, not `status` alone (`src/views/Workspace.jsx:253`, `:1563`); `slaFor` stops
  substituting `updatedAt`, so a later comment cannot flip a historical SLA verdict. (J=4.)
  **DONE 2026-08-25 — resolving writes `resolvedAt`; `slaFor` stops the clock on it instead of substituting `updatedAt`, so a later comment cannot flip a historical verdict.**
- [ ] W13.14 — **The agent reads the ticket's address** — **AC:** the work record renders the atoms
  its `catalogItemId` points at. `src/views/Workspace.jsx` has **zero** references to `knowledgeIds`
  today, so the address that is the reason the agent knows anything is never opened. (J=4.)
- [ ] W13.15 — **Write the two journeys nobody wrote** — the **approver's** journey, on the approval
  engine (7 approvals, 7 policies, 13 stages, genuinely started by `Portal.submit()`), and the
  **notification**, which would be the join reaching every person in the product and which appears in
  no join table because **no notification record exists** — 9 seeded rule actions are `notify` with
  nothing to write to. **AC:** both exist in `docs/design/journeys/`, and the notification gets a
  record shape. This is the first work of the next journey pass.
- [ ] W13.16 — **Merge the four duplicated journeys** — **AC:** the ownership rulings in the map's §5
  note are applied (H keeps the Sam traversal, E the ranked desk backlog, C the estate half of the
  leaver, and JE5 re-spines onto `kb-import-catalog`), so no defect's hit-count is double-counted.

**Corrections this pass made to this file** — all re-derived from the seed, see the map's §7:
W9.1's breakdown (was "28 + 1 = 29" against a corrected total of 44; measured **23 · 15 · 5 · 1**
across four roots, **15 of the 44 carry no `audience` key**, and **12** are "Not listed" escape
hatches, not 8); W9.11's premise (`plan.md:163` said all 12 rules are `on_create`; measured **9
`on_create`, 2 `scheduled`, 1 `on_status_change`** — and `setInterval` appears **0 times** in
`src/`, so no scheduled rule can ever fire); and W12.9's remaining-spec count (said 24, measured
**36** — 42 written, 6 drawn).

### E14 — v2, and what the demo left open (2026-08-26/27)

v2 is **live at https://pbueschel.github.io/relayhq/v2/**, built from `main` alongside v1 in one
Pages artifact. Multi-company mode, the pop-up card record, billable time and proposals all ship.
These are what the build and Phil's live review left open.

- [ ] W14.1 — **Close out W13.14, or the block comes back.** Its acceptance criterion still reads
  "the work record renders the atoms its `catalogItemId` points at" — the block Phil had cut on
  2026-08-26. `test/smoke.js:1083` also asserts Workspace reads `knowledgeIds`, so the read could
  not be deleted; it survives behind a closed pill by the composer. **AC:** either the guard is
  re-pointed and the read deleted, or W13.14 is re-spined to say what the pill should show. Leaving
  both as they are means the next session re-adds "What we already know".
- [ ] W14.2 — **The ticket address is wrong on 4 of 18 tickets** — TKT-4807, TKT-4817, TKT-4822,
  TKT-4823 name an intake their own catalog item does not declare. **AC:** each ticket's
  `catalogItemId` names an item that declares its `subformId`, and smoke guards it. *(Measured
  2026-08-26. The escalation-chain journey doc says 9 of 18; that figure is stale — the seed moved
  under it during the remediation wave. Re-measure before citing.)*
- [x] W14.3 — **Ruled 2026-10-26:** Automations is an exception (a canvas); Knowledge is not, and becomes a card under W15.2. ~~Two authoring surfaces are still full pages~~: `Knowledge`'s `AtomDetail` and the
  `Automations` canvas. Read as authoring rather than records, since Phil's rule names "a ticket, a
  task, a request". **AC:** Phil confirms the reading, or they become cards. This is an
  interpretation of the rule, not a measurement.
- [ ] W14.4 — **Inside the change card, Affected / Linked / People are three stacked panels.** Each
  carries its own write path, so compressing them means rewriting three editors — not a demo-eve
  change. **AC:** one compressed block, or a stated reason they stay three.
- [ ] W14.5 — **Ten smaller duplications survive the card pass**, listed by the verifier: the
  catalog item name twice in block 3 on all 18 addressed tickets; TKT-4806's opening sentence
  verbatim twice; "Read only" twice on read-only tickets; the granter named twice in one sentence.
  **AC:** each either cut or given a reason it is two statements rather than one repeated.
- [ ] W14.6 — **The push-down override model is the thinnest part of v2.** A child stores only
  overridden fields and lineage, but the three-way delta Phil chose (D3) is not built. **AC:** the
  parent updating a node a child customised resolves field by field, per artboard 14.
  **2026-11-28:** "D3" is defined in no committed file, and "artboard 14" is in the
  multi-company spec W14.8 says lived in a session scratchpad. That spec is not in the repo and was
  not found on this machine. Until Phil restates the choice, this criterion cannot be checked
  against its source. `src/views/Proposals.jsx:53` cites the same lost file ("ARTBOARDS §0.19").
- [ ] W14.7 — **v1 and v2 are the same code.** Both build from `main`, so the "v1" URL is not the
  pre-v2 product and cannot be compared against. **AC:** either v1 is pinned to a commit and built
  from it, or the URL is retired and the comparison lives in git history. Phil compared against a
  remembered v1 on 2026-08-26; the pre-v2 ticket card is at `900537f`.
- [ ] W14.8 — **The multi-company canvas was never drawn.** 26 artboards are fully specified in the
  scratchpad and verified ready to draw; the demo took priority. **AC:** the artboards are drawn, or
  the spec is moved into `docs/design/specs/` so it survives the scratchpad.

### E15 — The record rule, module by module (2026-10-26)

Phil's review: the 08-27 build did not hold to the agent workspace's design — items in a list,
opened as the pop-up card, everything in three clicks ("the iPhone philosophy"). Audited by clicking
every module in headless Chrome; the rule is now data (`test/record-rule.js`) checked by smoke and
by a new browser gate (`test/card-check.js`). Work goes one module at a time: Phil sees a mockup of
the card before code.

- [x] W15.1 — **The rule is executable** — **AC:** every sidebar module is held or a dated exception
  (smoke fails otherwise); card-check opens a card on every held module within 3 clicks; known
  violations are tied to a work item and fail the gate the moment they are fixed but still listed.
  Negative-tested both ways.
- [ ] W15.2 — **Knowledge: the atom opens as a card.** Today a row replaces the list with a page of
  three panels (Deflection / Training / Published externally) and stacked editors. **AC:** card-check
  passes for `knowledge` with it removed from `KNOWN_VIOLATIONS`; reuse, slides/body and properties
  are inside the card; Phil approved the mockup first. **Mockup (private, awaiting Phil):**
  https://claude.ai/artifact/QgzZQRVZrp8WEjDQeK2x29 — drawn with the app's compiled CSS and the
  ticket card's anatomy, real seed content for `kb-reset-password`.
- [ ] W15.3 — **Learning: curriculum → course → lesson as cards**, three clicks at most. Today three
  full pages, the course one a two-pane outline + settings layout. **AC:** `learning` and
  `learning:course` pass card-check.
- [ ] W15.4 — **Forms: the row opens the card, and the request-form builder is a card.** Portal-form
  rows only open from the pencil; the builder takes the whole screen with a preview pane beside it.
  **AC:** `forms` and `forms:request-form` pass card-check.
- [ ] W15.5 — **One card anatomy.** The cards that pass vary: Changes and Problems open into editable
  fields and boxed sub-panels; Projects, Business Rules and Service Catalog open as edit forms.
  **AC:** a shared `RecordCard` in `src/ds/` with the ticket card's anatomy (tinted header · pill +
  action strip · read-first body · footer with one primary action), every record card built on it,
  and a smoke guard that a record Modal goes through it.
- [ ] W15.6 — **Probe the portal's own records** (My requests → request card, Academy → course)
  in card-check; only the approval card is probed today.

### E16 — Phase 3: three clicks from the nav bar, one card frame (2026-11-27)

Phil restated the navigation rule (`docs/decisions.md`, 2026-11-27): **nav bar item → menu selection
if required → item from the list → the pop-up card**, and nothing opened from where you are takes you
off the page. Nine agents mapped 596 destinations; each click path was replayed in Chrome with real
mouse presses. Evidence and the full findings: `docs/design/2026-11-27-navigation-audit.md`.

**Approved.** Phil answered the review artifact on the night of 2026-11-27: Approve on R1–R13, on
all twelve rows of the module map, and on the build order (`docs/decisions.md` 2026-11-28). Phase 3
builds them on a single-company evaluation build, and "mockup before code" does not apply to this
phase (same entry). The contract each module is built to is `docs/playbooks/phase3-build.md`. `R`
numbers are the artifact's.
Approved order: W16.12 + W16.1 → W16.2 + W16.3 proved on W16.7 → W16.4 + W16.5 → modules one at a
time → W16.9 → W16.13's freeze → infrastructure. The modules were then built in parallel overnight,
at Phil's request (same entry).

- [x] W16.1 (R1) — *(closed by W17.5, 2026-12-05)* **The rule is the gate, counted from the nav bar** — **AC:** `scripts/nav-replay.js`
  runs under the gate command and in CI over the full map in `docs/design/nav-audit/maps/`; misses are
  listed against work items and the list only shrinks; counting starts at the sidebar click.
  **BUILT 2026-11-28, not yet a blocking gate.** `bun test/nav-check.js` replays every map in
  `test/nav/` (eleven modules, 900 destinations) plus the audit's regression paths, with real
  presses, and fails on any miss; it is in the local gate list. In CI it runs as an ADVISORY step
  (`continue-on-error`) because it was proven on macOS Chrome only — make it blocking once one run on
  the runner is green. Counting from the sidebar is not asserted; the maps count from the module
  landing.
  **2026-11-28, later:** the first run on GitHub's runner was green — 907 of 907 replayable paths
  across 12 maps in 27 minutes (the deploy of `31c902c`). Kept advisory for the round-two push,
  which adds about two hundred paths. **Next:** read that push's `nav-replay` job; if it is green
  too, remove `continue-on-error` and make `deploy` need it (`.github/workflows/deploy.yml`), and
  tick this item. A deploy then takes about 35 minutes.
  **2026-11-28, the round-two push (`4537464`): NOT green — 1,067 of 1,068.** Listed miss:
  `catalog.company.card.person` (`test/nav/catalog.json`; multi-company layer; ended with no card
  open on the runner; passes locally at any CPU speed; cause not established). The replayer now
  waits for lazily loaded content and web fonts, and a failing path prints where it ended
  (`docs/decisions.md`, last entry of 2026-11-28). **Next:** read the next push's `nav-replay` job;
  two clean runs with the new replayer before the job stops being advisory. Whether a miss should
  also stop the deploy is asked of Phil (H2).
  **2026-11-28 15:28, `eddeedd`: green on the runner with the new replayer — 1,068 of 1,068.** One
  clean run of the two.
- [x] W16.2 (R2) — **One card frame** — **AC:** every record kind registers one card; a row, chip,
  link or search result opens it over the current page; a card opened from a card swaps in with a
  one-step back link; no replayed path ends in another module and none stacks a dialog on a dialog.
  Carries W15.2–W15.5.
  **DONE 2026-11-28.** `openCard(kind, id)` + `src/cards/` (registry, host, back link); 24 kinds
  registered, every module's records are named exports marked `record`. On the merged build no module
  path ends in another module except the two granted pages (the automation canvas; the catalog tree).
  One stacked dialog remains, multi-company only: the typed Detach confirmation over a client item
  card. `company` and `proposal` have no card yet (multi-company, hidden).
- [x] W16.3 (R3) — **One address** — **AC:** `#/module/menu` for the page, `?card=kind:id` for the
  card; `sub` is only ever a menu; one kind→card table replaces the five in `search.js`,
  `ActivityFeed`, Approvals, Workspace and Changes; every search result opens its record. Carries W9.9.
  **DONE 2026-11-28.** `?card=kind:id` on every page; the second segment is the menu in every module
  (the catalog tree keeps its selected node as a third segment, the portal its tab). One registry
  replaced the five link tables. Search opens the right record for 570 of 570 indexed (590 of 590
  with `?mc=1`) — `bun test/search.js`. Old record addresses forward.
- [ ] W16.4 (R4) — **One menu row per module** — **AC:** the header's centred control is the only
  thing that changes which list is shown; view toggles live in the filter row; every menu is in the
  address; a stat tile shows the count its list will.
  **DONE for the nine visible modules 2026-11-28**; Companies and Proposals (multi-company, hidden)
  still have their own drawing switches and are untouched.
- [x] W16.5 (R5) — **Sidebar 17 → 11, all visible at 1440×900** — **AC:** Approvals is a Workspace
  menu; Knowledge + Learning + Forms are Library; Service Catalog is the Services menu of Products &
  Services; the portal opens from the top bar; Design System from the account menu; Assets sits under
  Service. Supersedes W12.6's count. Touches W8.5 (the record types stay separate).
  **DONE 2026-11-28 — nine items** in the single-company build (eleven with `?mc=1`), all visible at
  1440×900: My Workspace, Projects · Changes, Problems, Assets · Products & Services, Library ·
  Business Rules, Automations. The old sections stay routable as forwarders.
- [x] W16.6 (R6) — **Products & Services stays Category › Sub-category › Item; W12.1 withdrawn** —
  **AC:** the decision is recorded, W12.1 closed as withdrawn, and the screen uses those three words.
  Reverses `docs/decisions.md` 2026-08-23 — Phil's word was given 2026-11-27.
  **2026-11-28:** the decision is recorded (`docs/decisions.md` 2026-11-28) and W12.1 is closed as
  withdrawn. `src/views/Catalog.jsx` words the three tiers Category, Sub-category and Item (its `TIER`
  table — read in source on `p3/integrate`, not looked at in a browser for this note).
  **DONE 2026-11-28.** Decision recorded; every label reads Category › Sub-category › Item; W12.1
  withdrawn.
- [x] W16.7 (R7) — **Both atoms open from the item, in place** — **AC:** on a Products & Services
  item the Knowledge row and the Request form row each open that atom's card over the catalog; the
  same two cards open from a service item, a ticket, a lesson and a portal form. Carries W15.2, W15.4.
  **DONE 2026-11-28.** `KnowledgeCard`, `RequestFormCard`, `PortalFormCard`; the item pane,
  `CatalogItemCard`, `ServiceItemCard`, the ticket's pill, a lesson row and a portal all open the
  same two atom cards in place.
- [x] W16.8 (R8) — **Library: Curriculum › Course › Lesson** — **AC:** a course is a card listing
  lessons under module headings; a lesson opens the atom card showing the lesson; a learner has a
  record; training rows in My Workspace open the lesson, not the builder. Carries W15.3, W12.6.
  **DONE 2026-11-28.** `CourseCard`, `CurriculumCard`, `LearnerCard`; module is a heading; a lesson
  row is `openCard('knowledge', atomId)`; a curriculum can be created and edited; training rows on
  the desk open the course card.
- [x] W16.9 (R9) — **Portal: an item in three clicks** — **AC:** each door shows its first tier on
  the home; every step below the brand has an address; the Academy lists the signed-in person's
  courses. **Touches `docs/decisions.md` 2026-08-17.** Carries W15.6, W9.1.
  **DONE 2026-11-28.** Employee: item 3 clicks (was 4), answer 4, receipt 9. Customer: item 2 (was
  4). Every step is in the address; the Academy lists the signed-in person's courses; requests,
  approvals, courses and lessons open in the contained card; no item dead-ends (one general request,
  `sf-not-listed`). Not done: file fields, the problem or change behind a request, reads from a
  pasted link.
- [x] W16.10 (R10) — **Business Rules: every row opens a card** — **AC:** one row behaviour across
  all five menus; the card is one scroll with no inner tabs; every queue, rule, policy and SLA has
  an address.
  **DONE 2026-11-28.** One row behaviour on all five menus; four cards, each one scroll; every record
  addressable. One condition: 3 clicks, saved (was 4 and 5).
- [x] W16.11 (R11) — **Search finds every record kind that has a card** — **AC:** companies,
  proposals, contracts, request forms, curricula, queues, rules and policies are indexed by name and
  key; assets show a title; exact matches sort first.
  **DONE 2026-11-28**, with one gap that is Phil's call: a person is findable only if they have a
  learner card.
- [x] W16.12 (R12) — **Fix the eleven faults replay found** — **AC:** each row of §5 of the audit has
  a replay path that passes: Reuse map blank page · task inside a project · CAB vote · change action
  menu clipped · Delegate · six search routes · Preview in portal · Open the contract · client-catalog
  company switch · Revert all · ⌘K left open.
  **DONE 2026-11-28 — all eleven**, each with a regression path in
  `docs/design/nav-audit/maps/fixes.json` or its module's map; the two dialog faults are replayed
  with a 120 ms press.
- [ ] W16.13 (R13) — **Clean the record and agree the freeze** — **AC:** the gaps listed in
  `docs/design/nav-audit/rulings.md` §6 are closed or dated; the superseded "records are pages" line
  is struck from `docs/playbooks/user-journeys.md`; the freeze list (addresses, card kinds, tiers,
  module map, portal identity) is in `docs/decisions.md`. Carries W14.7.
  **2026-11-28:** the playbook line is struck and replaced with today's rule; eight specs, nine
  journey files and six other documents carry dated notes where a later ruling supersedes them; the
  styleguide lists both rules; README and the design-system playbook are current. Each of the twenty
  gaps is closed or dated in `docs/design/nav-audit/record-cleanup.md`, and its drafted text was
  applied to this file, `docs/decisions.md`, `docs/worklog.md` and `CLAUDE.md` the same day. **Still
  open:** G1 (the push), G17 (the lost multi-company spec), four questions for Phil (§9 of that
  file), and **the freeze list** — addresses, card kinds, tiers, module map, portal identity — which
  is not yet in `docs/decisions.md`.
  **PARTLY 2026-11-28.** The record is cleaned (see `docs/design/nav-audit/record-cleanup.md`). The
  freeze list is not yet written into `docs/decisions.md`.

**Round two (2026-11-28).** Phil answered the 47 questions the build raised: 44 approved, three
changed, and the landing page to be brought up to date before publishing (`docs/decisions.md`
2026-11-28, two entries). Contract: `docs/playbooks/phase3-build.md` §9.

- [x] W16.14 (X2) — **A note waits for Save; everything else saves as you edit** — **AC:** every
  notes / comment field that used to write on change or blur is the shared `NoteField` (Save,
  Cancel, "Not saved yet"); each module's map has a path that saves a note and finds it on
  reopening, and one that closes without saving and finds nothing stored.
  **DONE 2026-11-28** in Projects, Changes, Problems, Learning and Users; Workspace, Approvals,
  Assets, Business Rules, Products & Services and Library had no such field (each agent's reasons
  are in its handover and in the questions artifact, N1–N2).
- [x] W16.15 (AS1) — **A renewal decision raises a task, not a ticket** — **AC:** deciding a renewal
  on a contract card creates one task, the card links to it, and deciding again updates the same
  task. **DONE 2026-11-28** (`test/nav/assets.json`: the path ends on the task card).
- [x] W16.16 (X5) — **Users: people are records** — **AC:** a module under Administration with
  Internal, External and Identity sync as its menu; a row opens the person's card; the card says
  where the person's information came from (by hand, import, identity provider) and locks what the
  provider owns; add by hand; bulk import with a create / update / skip preview; SAML and SCIM
  settings readable and editable; a sync that visibly changes people; a name anywhere in the
  product opens the person's card over the page; search finds every person.
  **DONE 2026-11-28** — `src/views/Users.jsx`, `src/lib/identity.js`, `src/store/seed/identity.js`,
  `src/components/PersonLink.jsx`; 100 paths in `test/nav/users.json`, and 42 name-press paths in
  nine other maps each assert the person card's own section. The sync is simulated and says so.
- [x] W16.17 (X6) — **The landing pitch says what phase 3 made the product** — **AC:** the page leads
  with the rule; every figure is computed from the seed; its pictures are real captures of the
  build at the new addresses; it has been looked at in a browser.
  **DONE 2026-11-28** — eleven screens × two themes from `scripts/gen-shots.js`, which now fails by
  name on a card that did not open or a blank picture. Still **held for sharing** (below).
- [ ] W16.18 — **Other modules read a person's status** — **AC:** assignee, approver and member
  pickers leave out anyone suspended or deprovisioned; an existing assignment to such a person
  shows a marker; a map path proves each. Asked as U6; recommended next.
  **Approved 2026-12-04; planned as W17.1–W17.3 in E17.**
- [x] W16.19 — *(`e08b055`, with W17.11)* **A task can link an agreement** — **AC:** `TaskCard` reads a `contract` link and
  opens the contract card; the renewal task links its agreement and not only the covered kit.
- [ ] W16.20 — **Roles and deletion in Users** — **AC:** a role picker for people the directory does
  not manage; a delete for a person with nothing attached. Asked as U5; build only if he says so.
  **Not built: Phil approved U5 as built on 2026-12-04.** A role may come back through W17.9.

### E17 — Round three: Phil's answers to round two, and his UI review (2026-12-04)

Phil answered all 17 round-two questions (`docs/decisions.md`, two entries of 2026-12-04, quoted).
Built under the arrangement in `CLAUDE.md` → **Who does the work**: Opus agents at medium effort
build, one Opus integrator merges and runs the gates, the lead plans and reads the raw gate output,
and a merged green round is pushed without asking. The survey every item below leans on is
`docs/design/2026-12-04-round-three-inventory.md`.

**Not held any more.** Phil, 2026-12-04: *"lets move forward with all planned changes"* — the
round is built now and his UI list (W17.10) is a later pass.

**Where the round stands (2026-12-05, `main` at `3f9eb8e`, nothing pushed):**
- Group 1 merged at `17beda9`: W17.1, W17.6, the shared parts of W17.9.
- Group 2 merged at `3f9eb8e`: W17.3 (engines), W17.4 (pop-up), the shared parts of W17.12 and the
  W17.13 guard. Gates on the merged tree, read by the lead from the integrator's files
  (`<scratchpad>/r3-integrator/g2/`): smoke 2606, engines 191, build, render-check 49 routes,
  width-check 19 routes + 2 pop-ups, card-check 26 / 0 owed, replays configuration 16/16, service
  144/144, users 101/101, workspace 107/107 — every one exit 0.
- Module pass merged on `r3/integrate` at `d62501a` (2026-12-05, not yet on `main`): ten branches
  `r3/m-*`, each green in its own files (smoke, engines, build, card-check, its own map), merged one
  at a time with smoke, engines and build after each — smoke 2621, engines 191 on the merged tree.
  W17.2, the W17.3 hand-offs, W17.9, W17.12 slots/sections/`canClose`, F5 and W17.13 per module.
- After the module pass, three more branches from `d62501a`, merged one at a time: `r3/spelling`
  (`e261bfe`; the guard now holds every file in `src/` against whole word families),
  `r3/escape` (`e7c5da5`; the replayer's key dispatch and an atomic Chrome lock — tooling, no
  product change), `r3/renewals` (`f5d8ddb`; W17.11 and W16.19).
- **Final pass, `r3/integrate` at `b8ea037` (2026-12-05), read by the lead from
  `<scratchpad>/r3-integrator/final/`, every one exit 0:** smoke 2637, engines 246, build,
  render-check 49 routes, width-check 19 routes + 2 pop-ups, card-check 26 / 0 owed, `nav-check`
  1211 paths reached across 14 maps (1215 mapped; the 4 others are the known not-replayable ones),
  46m 38s. W17.5 applied (`a6d7bf8`); the 22 landing pictures regenerated (`b8ea037`).
- **Pushed 2026-12-05 as `a7d2d1b`** (`d8b2581..a7d2d1b`, fast-forward). CI run 47599208298:
  build, deploy and `nav-replay` all success — the replay with the same 1211 of 1215 on the Linux
  runner. Live; the detail is in `docs/worklog.md`.

Ready to build, from his words:

- [x] W17.1 — *(merged `17beda9`)* **One answer to "is this person active?"** (supersedes W16.18, with W17.2 and W17.3)
  — **AC:** a helper in `src/lib/` (`isActive(person)`; a function that returns the people a picker
  may offer, keeping any id already stored on the record) and a small status marker component in
  `src/components/`; `Users.jsx` uses the helper in place of its local `statusOf`; smoke fails if a
  second definition of "active" appears in `src/`.
- [x] W17.2 — *(module pass, merged `d62501a`)* **No picker offers a suspended or deprovisioned person** (U6) — **AC:** every control
  in the inventory's table A.1 goes through W17.1's helper; the lists it names as "must keep every
  status" are unchanged; a person already assigned who is no longer active still shows, with the
  marker, and stays selectable on that record only; for each module one replay path runs the
  sample sync (which deprovisions Devon Okafor) and then proves he is absent from a picker, and one
  proves the marker on something he still holds.
- [x] W17.3 — *(engine part merged `3f9eb8e`; module hand-offs ride with the module pass)* **Nothing assigns to a leaver automatically** — **AC:** `resolveApprovers`,
  `eligibleApprovers` and `canDecide` (`src/lib/approvals.js`) leave out anyone not active and the
  approval says who was skipped and why; a rule or automation action that names a person who is not
  active leaves the record unassigned and writes that on its timeline; Learning's automatic roster
  leaves them out; `test/engines.js` covers each. **The lead's recommendation, told to Phil
  2026-12-04; U6 as asked covered pickers and the marker only** — drop this item if he says so.
- [x] W17.4 — *(merged `3f9eb8e`)* **A light pop-up on a person's name** (N3: *"a light pop-up on the click of a person
  that shows name, job title, department, email, and phone, as well as a link to see their full
  profile"*) — **AC:** a `Popover` in `src/ds/overlays.jsx` (fixed-position, not clipped by a
  scrolling card — promote `FloatMenu`/`usePopup` out of `Projects.jsx`), shown on the styleguide;
  `PersonLink` opens it on click, Enter or Space, Escape closes it and returns focus to the name;
  it shows name, title, department (for a customer contact, their organisation — contacts have no
  department), email and phone (a field with no value is left out, not shown empty), the status
  marker from W17.1, and "Open full profile", which opens the person card over the current page;
  the pop-up is not a `role=dialog`; the 42 name-press paths (inventory B.1) become two presses
  with `clicks` one higher and still assert the card; one path per map asserts the pop-up's own
  content; `width-check` passes with a pop-up open at 1024px.
  **Built on `r3/popover` `0857b15` (2026-12-05), merged at `3f9eb8e`.** 37 name-press paths gained the press (the five search paths open the card
  directly — a search result is not a `PersonLink`). **Told to Phil 12-05, who answered *"The pop-up reading is correct, move forward"*:** a
  person's full card reached from a name inside another record is now one press further — 43
  paths exceed three presses from the nav bar (24 at four, 12 at five, 6 at six, one at eight; the
  list is in `r3-popover`'s report). The pop-up itself arrives in the count the card used to, and a
  person's own card from Users is still two. `card-check` (primary records in ≤3) is unaffected.
- [x] W17.5 — *(`a6d7bf8`)* **A missed click path turns the run red** (H2 approved; closes W16.1) — **AC:**
  `continue-on-error` is removed from the `nav-replay` job in `.github/workflows/deploy.yml`;
  `deploy` still needs only `build`; the next push shows the job as a required-looking check that
  does not hold the deploy.
- [x] W17.6 — *(merged `17beda9`)* **Roll the journals** (W7.4) — **AC:** as W7.4.

Needs something shown to Phil, or an answer, before it can be briefed:

- [x] W17.7 — **Renewal: options for extending or ending an agreement** *(options shown and picked 2026-12-04; built as W17.11)* (A1: *"I want to see a few
  options for how this could extend or terminate an agreement and how it would appear in the
  software/hardware asset. If terminate, we should have a questionnaire built that asks if data
  needs to be extracted from the vendor, this would then open a ticket creation pop-up that would
  be auto-assigned to the support group responsible for this application."*) — **AC:** an options
  page (private artifact, with the "Your changes" section) showing two or three ways the decision,
  the questionnaire and the hand-off ticket could work, and how each reads on a unit and on a
  licence; Phil picks; then a build item is written. Carries W16.19 (a task can link an agreement).
- [x] W17.8 — **Custom fields** *(research and options done, picked 2026-12-04; built as W17.12)* (U2: *"additional/custom fields to be synced from their IDP… an
  option in a Configuration page to be listed under Administration. Similarly we will want the
  ability to add custom fields to things like Assets, tickets, changes, projects, etc..."*) —
  **AC:** a dated synthesis in `docs/research/` first (a major feature); then its design choices on
  the same options page as W17.7 — what a field definition is, which records can carry one, where
  it shows on a card, how an identity-provider attribute maps to one; Phil picks; then build items.
- [x] W17.9 — *(shared parts `17beda9`, module pass `d62501a`)* **Notes and comments are two things** (N2) — scope answered by Phil 2026-12-04:
  *"Tickets get Notes only as currently configured, with the option to do public and private notes,
  everything else gets both."* **AC:** (a) a ticket's thread is **unchanged** — its public replies
  and internal notes are its notes, public or private, and it gets no comment thread; (b) every
  other record card gets a **comment thread**: a comment is signed and dated, cannot be edited once
  posted, and can be deleted only by a permitted person, leaving "removed by <name>, <when>" in its
  place; (c) every other record card gets **notes that keep their history**: the fields that
  already wait for Save (`NoteField`: task notes, project description, a change's planning
  documents and review notes, a problem's symptom, root cause and workaround, a curriculum's note,
  a person's notes) record each saved version with who and when, and an earlier version can be
  read; the four read-only asset notes (unit, licence, site, agreement) become such notes; (d) one
  shared comments block and one shared history view, in `src/components/` or `src/ds/`, used by
  every card — no per-module copy; (e) replay paths post a comment, fail to edit it, and read a
  note's earlier version, in at least one module per nav group.
  **Who may delete a comment — answered 2026-12-04:** *"Administrator role is fine for deleting
  comments, we can expand this later."* A new Administrator role (Requester and Agent are the only
  roles today), held by the signed-in demo user; no wider permission model in this item.
- [x] W17.11 — *(`r3/renewals` `f5d8ddb`, merged `e76b257`)* **Renewals, as Phil picked them** (R1 B, R2 A, R3 A, R4 C; replaces W17.7's
  options step; carries W16.19) — **AC:** as `docs/playbooks/round-three-build.md` → W17.11: three
  answers on an agreement (renew as it is, renew with changes, end it); a support group on every
  license and hardware model; the exit questions are a form Administrators edit in Library; ending
  raises the owner's task and opens a pre-filled ticket for the support group; units and licenses
  say what is happening and by when; on the end day seats are released and the license retired
  automatically, with an audit record kept forever unless an Administrator sets a period in
  Configuration. Replay paths and `test/engines.js` prove each.
- [x] W17.12 — *(shared parts `3f9eb8e`, module pass and F5 `d62501a`; two names per field, Phil 12-05)* **Custom fields and the Configuration page, as Phil picked them** (F1–F7; replaces
  W17.8's options step) — **AC:** as the playbook → W17.12: Administration › Configuration with one
  menu entry per sidebar item; per module, what people can edit and, below it, its custom fields;
  an add pop-up that picks the card section, names the field, picks one of eight types and places
  it by drag and drop; a required switch per field; fields defined once and placed on tickets,
  changes, units, licenses, agreements, project tasks, people, companies and contacts; values
  editable on the card wherever the record is; a directory attribute mapped to a custom person
  field in Identity sync. Replay paths prove each.
- [x] W17.13 — *(module pass `d62501a`, sweep `e261bfe`)* **American English everywhere a user reads** (Phil, in his F3 note: *"We need to
  use the american english spelling for this tool."*) — **AC:** the app, the portal, the landing
  page and the sample data use American spelling ("license", "organization", "center", "catalog",
  "enroll", "canceled"…); store keys and identifiers are not renamed; click maps follow the new
  labels; smoke fails on a listed British spelling in any user-visible string in `src/`.
- **Open questions for Phil from the module pass** (to go on the round-three questions page; none
  blocks the build):
  1. *Should a ticket created on the desk run the routing rules, as one raised on the portal does?*
     Today only the portal runs them (`runRules` is called from `Portal.jsx` alone), so a rule's
     assignment — and the "was not assigned" line when the person has left — never happens for a
     desk-created ticket. Found by `m-workspace`, 12-05; left as it is.
  2. *Should custom fields ever show on the portal?* Not shown this round (the lead's choice).
  3. *Should the learner card carry its own comment thread?* It does not (the lead's choice): it is
     a view of a person, whose comments are on the person card.
  4. *Should a run that skipped a leaver still read "Success"?* It does; the skip is an amber banner
     on the step (`m-rules`).
  5. *Is canceling a change a close?* It does not check required custom fields (`m-service`).
  6. *Should a customer see that a staff member who replied has left?* Not shown on the portal
     (`m-portal`); the portal's "read as" switcher hides leavers.
  7. *A leaver in a queue / a project's members:* stays listed and marked until removed; not offered
     for a new pick (`m-rules`, `m-projects`).
  8. *Asset notes read as text with an "Edit notes" button* rather than an always-open box
     (`m-assets`); a blocked Retire stays in the menu saying "Not yet".
  9. *A new directory mapping onto a custom field starts owned by the directory; an archived field
     cannot be a target* (`m-users`).
  10. *A leaver is dropped from a curriculum's readiness counts*, history kept (`m-learning`).
  11. *Renewals, where the spec was silent* (`r3-renewals`; the lead's rules marked †): renewed
      terms apply on the renewal day by themselves†; a new seat count below the seats held releases
      nobody and the license says it is over by N†; End it refuses while the exit form is missing
      or closed; deleting an in-use form is a warning, not a refusal (as for every form); every
      hardware model was given a support group (printers → Facilities, the rest → IT).
  12. *The pop-up on a name* (`r3-popover`): 288px, under the name; a contact shows their
      organization where staff show a department; Escape closes the pop-up first, then the card.
  **Put to Phil 2026-12-07 on the round-three questions page** (see **Held**) as sixteen choices
  (`P1`–`P5`, `N1`–`N3`, `F1`–`F4`, `R1`–`R4`) and three yes/no items (`H1`–`H3`). Each "Change it"
  becomes a build item here with an acceptance check; then W17.10 (his UI list).
  **Answered 2026-12-07** (all nineteen, read back from the page's store; no notes, no "Your
  changes" entries): *Change it* on `P1`, `P2`, `F3` → W17.15–W17.17 below. *Approve* on the other
  thirteen choices — they stay as built and are closed. `H1` *Remove them* → W17.18. `H2` *Pin it*
  → W17.14. `H3` *I'm starting* — his UI/UX evaluation has begun on the live build → W17.10.
- [x] W17.14 — *(`r3b/b-pin-bun` `ee480b5`, merged `fbdef8d`, live 12-09. The pin works — CI run
  48399404631: "Obtained version 1.3.6 from .bun-version" — **but the names still differ**: local
  `index-CfbnzHLM.js` 755,441 bytes, live `index-oFkJ9X-M.js` 755,439 bytes, same commit, same bun,
  macOS arm64 against linux x64. The acceptance check's second branch — reported with the
  evidence — is what was met; the title's goal was not. Carried on as W17.19.)*
  **The build that ships is the build that was checked** (Phil, H2, 12-07: *Pin it*)
  — **AC:** one file, `.bun-version`, holds the version (1.3.6, the one every local gate ran on);
  both `setup-bun` steps in the workflow read it (`bun-version-file`), neither says `latest`; smoke
  fails when the workflow says `latest` or the running bun is not the pinned version; `CLAUDE.md`
  names the file; after the push, the live bundle's name equals the local build's — or, if the
  two operating systems still build different names, that is reported with the evidence. Found
  2026-12-05: CI built with bun 1.4.5, this machine with 1.3.6 — same source, same size, different
  hash.
- [x] W17.15 — *(`r3b/b-desk-rules` `4826a72`, merged `fbdef8d`, live 12-09)* **A ticket a person creates anywhere runs the routing rules** (Phil, P1, 12-07) —
  **AC:** one helper creates a ticket and runs the `on_create` rules; the portal, the desk's New
  ticket form and the pre-filled ticket (`PrefilledTicketModal`) all call it, and nothing else
  calls `runRules` for a new ticket. A desk-created ticket shows the same rule trace as a portal
  one, and the same "was not assigned this record: deprovisioned" line when a rule names a leaver.
  **The lead's call, to tell Phil:** an assignee or a group the creator chose by hand on the form
  is kept — a rule fills those two only where they were left empty, and the trace says it kept the
  choice; every other action applies as on the portal. Tickets created by an automation or by a
  rule are out of scope and unchanged. **Widened 12-07** after `b-desk-rules` found two more doors:
  the desk's New service request (`raiseServiceRequest`) and Assets › Buy seats (`estateTicket`)
  go through the helper too; a group the person sees preselected and can change counts as chosen
  by hand; a smoke guard fails when a ticket-creating call site in `src/` bypasses the helper.
  Proofs: engine tests for the helper (fills empty, keeps a
  hand-picked assignee, names a leaver); click paths in `test/nav/workspace.json` (desk ticket is
  routed; desk ticket whose rule names Devon Okafor after the sync shows the line) and one for the
  pre-filled ticket; `portal.json` still green unchanged. No `SCHEMA_VERSION` change.
  **As built:** `createTicket()` in `src/lib/rules.js` is the only writer of a new ticket (five
  doors: portal, New ticket, pre-filled ticket, New service request, Buy seats); a kept choice is a
  history line on the ticket — "Rule “…” would have sent this to Customer Support; IT Support, set
  when the ticket was created, was kept."; the pre-filled ticket's footer reads "Lands in IT
  Support. A routing rule may assign it."; the smoke guard has a commented allow list (`rules.js`,
  `src/store/`). Choices made building it are in `docs/decisions.md` 2026-12-09.
- [x] W17.16 — *(`r3b/b-run-status` `d532007`, merged `fbdef8d`, live 12-09)* **A run that skipped someone does not read "Success"** (Phil, P2, 12-07) — **AC:** a
  third run status, shown as "Completed with skips" (amber), wherever a run's status is shown: the
  run itself, the run list, the automation's card and any count or filter that groups runs by
  status. It applies when the run finished without an error and at least one step skipped a
  person; an error still reads Error. One function decides it; the label and color are a token in
  `src/ds/tokens.js`. The step's amber banner stays. Proofs: an engine or smoke test for the
  function (no skips → Success; a skip → Completed with skips; a skip and an error → Error); a
  click path in `test/nav/automations.json` that syncs the directory, runs the automation that
  assigns Devon Okafor and reads "Completed with skips". No `SCHEMA_VERSION` change.
- [x] W17.17 — *(`r3b/b-blocked-close` `7a2c082`, merged `fbdef8d`, live 12-09; shared piece `src/components/CloseBlockedLine.jsx` + `useCloseBlock`; a license has no close of its own that checks, so nothing changed there)* **A blocked close looks the same everywhere** (Phil, F3, 12-07: make them behave like
  the task) — **AC:** wherever a required custom field that is empty stops a record being closed —
  ticket (Resolve, and Resolved / Closed in the status menu), task, unit (Retire), change (close),
  license and agreement where they check — the closing action stays visible and enabled; pressing
  it changes nothing and shows, on the record's card, a line naming each empty required field; from
  a list or a board the same press opens the card, which shows that line. No action is disabled,
  removed from a menu or relabeled "Not yet" because of a required field. One shared piece renders
  the line. Canceling a change still does not check (F2, approved). Proofs: one click path per
  record kind in its own map (press the closing action with a required field empty → status
  unchanged, the line names the field; fill it → the action works); existing paths that asserted a
  disabled button or a missing menu entry are rewritten to the new behavior, not deleted.
- [x] W17.18 — *(done 12-07 by `b-cleanup`: twenty `r3/*` worktrees and branches removed, none forced; `r3/spelling` left as expected; Phil, 12-10: *"yes, remove the r3b worktrees and r3/integrate"* — the six `r3b/*` worktrees, their seven branches and `r3/integrate` were removed the same way on 12-10 (none forced; `integrate` last, after CI run 48619854571 finished); only `~/Developer/relayhq-wt/spelling` and `r3/spelling` remain — deleting that branch would need a force, so it stays until Phil says)* **Remove round three's worktrees and branches** (Phil, H1, 12-07: *Remove them*) —
  **AC:** every worktree under `~/Developer/relayhq-wt/` on an `r3/*` branch whose tree is clean
  and whose tip is an ancestor of `main` is removed with `git worktree remove` (never `--force`)
  and its branch deleted with `git branch -d` (never `-D`); `r3/integrate` stays until this pass
  is pushed; anything dirty or not merged is left and reported by name (`r3/spelling` is expected:
  its tip `30667c0` is a duplicate playbook edit left out on purpose). Nothing remote is touched
  (there are no remote `r3/*` branches).
- [x] W17.19 — *(`r3b/b-bundle-diff` `8bb2861`, merged `9509f22`, live 12-10. Cause: CI ran Vite
  under Node — its bin asks for `node` and the runner has one — and this Mac under Bun;
  `preload.toString()` differs by runtime. Fix: every vite call carries `--bun`, with a smoke
  guard. Proved after the push: live `index-CfbnzHLM.js` and `index-Cor7T41G.css` are byte-identical
  to the local build of `9509f22` — `cmp` exit 0, run by the integrator and again by the lead.
  `docs/decisions.md` 2026-12-09.)*
  **Why the same commit and the same bun build two different bundles** (found
  2026-12-09 closing W17.14) — **AC:** the differing bytes between the local and the live bundle
  of one commit are named and traced to their source; then either a change makes the two builds
  byte-identical (proved by the live bundle's name equalling the local one after a push), or the
  reason they cannot reasonably be made identical is written in `docs/decisions.md` together with
  what stands in for it (the gates that run in CI against the bytes that ship). Investigation
  started 12-09 (`b-bundle-diff`, read-only); no change is made before the lead has read its
  finding.
- [x] W17.20 — *(`r3b/b-awake` `5eb49d1`, merged `9509f22`, live 12-10: `scripts/awake.js`; void =
  exit 4; `nav-check` stops at the first void map and prints the command for the rest, and takes
  map names. Proved on a real lid-close the same day it merged: the 12-09 run voided itself at
  `rules` and the six maps owed were replayed on 12-10. Known limits: a gate typed without
  `chrome-lock` is not held or checked; an unreadable power log is reported as unverified, not
  void.)*
  **A replay knows when the machine let it down** (found 2026-12-07–09: two nav-check
  runs void from lid-close sleep, one map failed with the display off on battery) — **AC:**
  `scripts/nav-replay.js` and `test/nav-check.js` hold a display and idle-sleep assertion for as
  long as they run (`caffeinate -d -i` bound to their own process; a no-op where there is no
  `caffeinate`, as on GitHub's runner); when a run ends on macOS they read the power log for their
  own window, and a Sleep line or "Display is turned off" inside it makes the result void — a
  distinct exit code and a last line saying which, never a pass and never an ordinary failure; the
  same for the three Chrome gates run through `scripts/chrome-lock.js`. A lid-close sleep cannot
  be prevented on battery; the check is what makes it visible. `CLAUDE.md` says so in one line.
  Proofs: a unit test for the log-window reader on a recorded log; one map replayed clean; CI
  unaffected (the replay job still green).
- [ ] W17.10 — **Phil's UI change list** — arriving in chat; each item is written here as
  `W17.10.n` with its acceptance check as it arrives.
  - [ ] W17.10.1 — **A value is shown once, and the value is the control** *(Phil, 2026-12-11, on
    the ticket card's band: "These items should be listed in the menu with a dropdown allowing
    the user to change them. Having them in two separate places is redundant.")* — being built on
    `design/after` as `D24` (ticket card) and `D25` (every other card), shown on the before/after
    page. **AC:** for someone who can work a ticket, status, priority and queue each appear once,
    as a dropdown showing the current value in the value's own color; the read-only chips and the
    "Change status / Change priority / Move queue" buttons are gone and the band is one row; the
    queue is not repeated in the subtitle; a requester's view is unchanged; the assignee stays a
    name that opens the person's card with Reassign beside it, unless Phil asks for a dropdown
    there too; the same rule holds on every other card that has a picker; merged only through
    every gate including the replay.
  - [ ] W17.10.2 — **Status and priority pills carry their color** *(Phil, 2026-12-11: "we should
    have the status and priority pills be a color associated with the status and priority
    (lighter hues of blue, green, yellow, orange, & red)")* — being built on `design/after` as
    `D26`. **AC:** every status or priority dropdown from W17.10.1 is filled with the soft tint of
    its value's hue from `statusMeta` / `priorityMeta`, in both themes, through `accentSet` (no
    interpolated class); the STATUS map is unchanged (Open blue, In Progress and Pending amber,
    Resolved emerald, Blocked red, Closed and On Hold gray); `PRIORITY.low` moves from gray to
    emerald so priority runs green → yellow → orange → red everywhere Low is drawn; queue and other
    dropdowns stay neutral. **His to confirm on the page:** Low as green, and gray for Closed and
    On Hold.
  - [ ] W17.10.3 — **Each portal's home page can be given its own look** *(Phil, 2026-12-11, on
    `D14`: "I want to make sure we have a background for our customer. Did we have homepage
    customization as part of the configuration dashboard? If not, we need to add it.")* — there is
    none today: a portal record holds its name, headline, subhead and audience
    (`src/store/seed/forms.js`), Configuration has no portal section (`src/config/sections/`), and
    every portal draws one hard-coded purple-to-amber wash (`HeroBackdrop`, `Portal.jsx`).
    **Shape — Phil said "go on the home page customization", 2026-12-11:** three optional fields
    on the portal record — `homeBackground` (`wash`, the default and today's look; `plain`;
    `tint`, a soft wash in the brand color), `brandHue` (none, or one of eight existing hues; it
    colors the portal's own mark and the tint, never the doors or record kinds) and `showSubhead`
    (off unless set, per his `D17` note) — set in a new "Home page" section on the portal's card,
    with a Configuration › Portals list whose rows open that card. A logo and a background picture
    wait for E18: an upload needs a server. Being built by `portal-home` on `w17/portal-home`
    (worktree `relayhq-wt/portal-home`, branched from `design/after`). **AC:** each setting is per
    portal, saves like the card's other controls, shows in the card's own preview and on the live
    portal, in both themes; absent fields change nothing about an existing portal except the
    supporting line; a smoke guard holds the allowed values; click paths in `test/nav/` prove the
    list, the card and one change; merged only through every gate including the replay.
  - [ ] W17.10.4 — **Phil's answers on the before/after page, first pass (2026-12-11)** — approved
    as built: `D1`–`D12`, `D15`, `D16`, `D17`, `D19`, `D22`. Follow-ups being built on
    `design/after`: `D14` withdrawn (the wash stays until W17.10.3); `D21` withdrawn (the
    Published pill stays — "an assurance for the worker"); `D18` Status column back as it was,
    Source stays quiet; `D17` also drops the Service Catalog card's footer, the question line in
    each door card and the sentence under the headline; `D19` Details fields fill three columns;
    `D20` the chip bar goes and its avatar and chips move into the header. All 26 were answered by
    00:50 UTC 12-12: `D13` and `D23`–`D26` approved as built, `D18` formally "Change it". **AC:** each follow-up is a commit on the branch, shown on the
    republished page, and merged with the approved set only through every gate including the replay.
  - [ ] W17.10.5 — **Round two of the before/after review: the customer-facing views** *(Phil,
    2026-12-11, entry `C1` in the page's "Your changes" list: "We did not [cover the] slideshow, or
    the customer service views of the service catalog, get help, or knowledge base or slide show
    views. I want to review those next.")* — **AC:** a second private page in the same form —
    real before and after pictures, both themes, each change answerable with a note, the "Your
    changes" list — covering the slideshow card and its editing state, and in the portal: Service
    Catalog (landing, a category, a request form), Get Help (a category, a topic), an article and a
    slideshow as a requester reads them, My requests, and the same in the external support portal.
    Changes are numbered on from `D27`, built on `design/after` one commit each, decided by the
    lead from pictures of those screens on `main` and on the branch as it stands.
    **Also in round two (Phil, 2026-12-11: "fold the new-person card into round two"):** the
    new-person card loses its gray chip band the way the person card did under `D20` — its chips
    move into the header — and the external person's header, which wraps with five chips, is
    looked at in the same pass.
    **Pictures taken and read 2026-12-11; sixteen changes `D27`–`D42` briefed to `design-after`:**
    portal lists as rows and no box inside a card (`D27`); nothing above a card's title (`D28`);
    section eyebrows and explainer lines gone (`D29`); one colored action (`D30`); quiet markers
    (`D31`); "Popular" / "Most requested" gone (`D32`); an even catalog grid with a one-fact footer
    (`D33`); the routing box as one line (`D34`); "topics" not "services" and no duplicate path
    (`D35`); no Facts table on a request (`D36`); one heading per list (`D37`); a footer without
    the repeated links (`D38`); the slideshow fits its card (`D39`); **slide pictures from the
    app's own files instead of `picsum.photos`, with a smoke guard against any external image
    host (`D40`)**; the agent's slideshow card (`D41`); the new-person card and a wrapping header
    (`D42`). The second page also carries the home page customization pictures (W17.10.3).
  - [ ] W17.10.6 — **Phil's round-two answers (2026-12-11, all 20, plus `C1`–`C4`)** — approved as
    built: `D27`–`D31`, `D35`, `D38`, `D40`–`D44`, and `H1`. Follow-ups on `design/after`: `D34`
    withdrawn (the routing box stays); `D32` — list rows in the employee portal carry no price, no
    lead time, no spend hint, no turnaround ("the selectable option will change that… we don't want
    our agents to be held responsible"); **in both portals — Phil, same day: "apply the D32 change to
    the customer support portal too";** `D36` — key, real raised date and time, and updated on one
    line, gaps tightened; `D39` — no descriptor, no read time or updated, helpful count into the
    footer, no "Read as text", landscape placeholders so a picture fills its frame. **AC:** each a
    commit, shown on a third page, merged only through every gate including the replay.
  - [ ] W17.10.7 — **The portal on one page** *(his `D33` "Change it" and `D37` note: "I don't see
    the need for a Service Request tab if it's displayed in the main Get Help page and then
    expands… Help, Requests and Approvals should all be on a single page")* — **AC:** the tab strip
    keeps the home tab and Academy; Service Catalog, My requests and Approvals are sections of the
    home page, with "Closed · N" and "Decided by you · N" expanding in place; the home search
    covers services; every old address still lands (the three tab addresses on the home page, every
    card address on its card); no click path is dropped without a replacement or a stated reason;
    `test/nav/portal.json` is replayed in full. **This supersedes the 2026-11-27 module map's
    Service Catalog portal entry, and closes the open question of 2026-08-17 / 2026-11-28 in Held.**
  - [ ] W17.10.8 — **Portal pop-up cards: Back in the header, hug the content, snap** *(his `C1`,
    `C3`, `C4`)* — **AC:** one "Back" at the top-left at every level, close at the top-right, no
    Back in the footer and no empty footer; a card is as tall as its content between a minimum and
    the window, its width fixed; the height animates on each step (about a quarter second, none
    under reduced motion), implemented once in the card frame.
  - [ ] W17.10.9 — **Catalog text can be edited where the catalog is built** *(his `C2`)* — **AC:**
    the description the portal prints for a category, subcategory, item, service category and
    service is editable on that thing's card in Products & Services; a table in the worklog of
    where each is edited; any missing field added and declared in `src/config/sections/`.
  - [ ] W17.10.10 — **A picture, a logo, and "New portal"** *(his `H1` note: "image upload and
    preview that can be assigned to each portal… I'm also not seeing how I can add a portal")* —
    on `w17/portal-home`. **AC:** a background picture and a logo per portal, uploaded, downscaled
    and size-checked in the browser, previewed on the card, drawn on the live portal with readable
    text in both themes, removable; a failed save restores the record and says so; "New portal" on
    Configuration › Portals; smoke guards on the values and against seeded data URLs. **This
    reverses the 12-11 decision to wait for E18 — the demo needs it; storage moves server-side at
    E18.**
  - [ ] W17.10.13 — **When the browser refuses a save, the app says so** *(found 2026-12-11 by
    `portal-home` while building uploads)* — `persist()` in `src/store/store.js` catches a refused
    `localStorage` write and only switches saving off (`persistEnabled = false`); every edit after
    that looks saved and is gone on reload. It is the bug class Phil has named before — an
    operation reporting success it did not achieve — and pictures stored in the browser make a
    full store more likely. Pictures and logos already go through a write that lands first
    (`patchInDurably`); nothing else does. **AC:** from the first refused write the app shows a
    standing line that changes are no longer being saved in this browser and why, with a way to
    free space (remove pictures, reset demo data); an engines test fills storage and asserts the
    line appears and that no write after it is reported as saved. **Recommended before W17.10.10
    merges.** At E18 this path is replaced by the server's answer.
  - [ ] W17.10.14 — **A dark theme that is not nearly black** *(Phil, 2026-12-11: "I think we need
    to make the dark theme a little less dark. It's nearly black; we should look to VS Code for
    their standard dark color palette.")* — a proposal on `w17/dark-theme` (worktree
    `relayhq-wt/dark-theme`, agent `dark-theme`, branched from `design/after`). The lead's reading:
    "standard" is VS Code's classic default, **Dark+** (page `#1E1E1E`, surfaces `#252526`,
    inputs `#3C3C3C`) — its newer default, Dark Modern, is darker, which is the opposite of what
    he asked. Neutrals only; accent hues and the light theme untouched. **AC:** the palette is
    read from VS Code's own theme files and cited in `tokens.js`; one named ramp in an `@theme`
    block and the `DARK` token object repointed at it; nothing dark bypasses the tokens (the held
    landing page listed, not changed); a new `test/contrast.js` gate holds the three text levels
    at 4.5:1 or better on every dark surface; before and after dark pictures of the eleven
    standard screens plus the portal home, a portal card and Configuration.
    **Built and wrapped 2026-12-11** (code `f7db7b3`, wrap `7baf063`; the agent's entry is on the
    branch): a `night-100…950` ramp, `DARK` repointed; colors read from microsoft/vscode at
    `b761d86` — Dark+ includes `dark_vs.json`, so values are from that file and the color
    registry; Dark Modern fetched, not used. Two departures, in its decisions entry: muted text
    `#858585`→`#A6A6A6` and secondary `#CCCCCC`→`#BBBBBB` (contrast). Gates on `f7db7b3`, read by
    the lead: smoke 3019, engines 280, contrast 17/17, build, render 49, card 26 / 0, width 19.
    **Owed at the merge:** regenerate `public/shots/` (the landing page's dark pictures go stale);
    Phil's call on the portal hero wash, which reads muddier on gray; `Landing.jsx` (held) keeps
    its hard-coded dark colors. On the round-four page as `T1`–`T3`.
  - **Wrapped 2026-12-11 by `portal-home`** (its own entry is in `docs/worklog.md` on
    `w17/portal-home`, wrap commit `532d6aa`, build tip `526805c`): W17.10.3 and W17.10.10 are
    built — look fields, the Home page card section, Configuration › Portals with New portal and
    Published / Draft, picture and logo upload through `src/lib/imageUpload.js` and
    `patchInDurably`. Gates on `526805c`, read by the lead: smoke 3045, engines 288, build clean,
    render-check 49, card-check 26 / 0, width-check 19, nav-check configuration + library 109 of
    109. Owed: two explainer hints on the card to remove (Phil's round-one rule); the merge with
    `design/after`, which also edits `Portal.jsx`; upload cannot be driven by the click-path
    runner. **W17.10.11 is built as far as a proposal needs** on `w17/admin-nav` at `3b2b1b5`
    (sidebar areas in `src/App.jsx`, tab strips gone from Configuration and Users, pictures in
    `scratchpad/portal-home/shots3/`): smoke 3048, engines 288, build, render 49, card 26 / 0,
    width 19 pass; **nav-check users fails 3 of 118** (multi-company paths that click the main
    sidebar from an area page — the fix is a `nav:Back` step) and nine rewritten maps are not
    replayed. Nothing more is spent on it until Phil has seen the pictures; if he approves, a fresh
    agent finishes the maps from that wrap entry's six notes on guards.
  - [ ] W17.10.11 — **Configuration and Administration as two left-side menus** *(his `H2`: "We may
    need to separate Configuration and Administration into two separate left-side menus with each
    one called out appropriately as this will be more complex")* — a proposal on `w17/admin-nav`,
    to photograph and put to him. **AC:** the main sidebar ends in two set-apart entries; choosing
    one swaps the sidebar for that area's menu with a Back row and its name called out, and the
    tab strip goes from those pages; Business Rules and Automations sit in Configuration;
    addresses unchanged; before and after pictures; no guard weakened.
  - [ ] W17.10.12 — **Create, edit and delete everywhere it belongs** *(his `H1` note: "we need to
    have the full CRUD functions available on page/item for this product to be viable to show as a
    demo" — he saw the gap in Assets)* — **AC:** first a read-only audit (agent `crud-audit`):
    every kind of record × create / edit / delete, with evidence, the gaps ranked for a demo,
    Assets called out, deliberate absences listed apart. Then one work item per gap, written here
    with its acceptance check, built by module. Nothing is built from the audit before Phil has
    seen the ranked list.
    **Audit done 2026-12-11:** `docs/design/2026-12-11-crud-audit.md` — 21 ranked gaps; Assets has
    no create on any of its tabs and most of its facts are read-only; portals could be created
    all along, behind a toggle. Recommended to Phil in three batches (Assets; everyday records;
    lists of choices and the multi-company layer), with tickets and people kept without a delete;
    **awaiting his word.** **Owed first, whatever he picks:** find out what a delete leaves behind —
    deleting an atom, form, queue, policy or SLA removes only the record, and nothing was seen
    cleaning up the ids that point at it; smoke checks the seed only. **AC for that:** an engines
    test that deletes one of each kind from a seeded store and asserts no reader throws and no
    dangling id remains (or the delete is refused while referenced), before any new delete ships.
    **Phil, 2026-12-11: "I agree with building them in batches, do them sequentially as you've
    ordered them."** Agent `crud` on `w17/crud` (worktree `relayhq-wt/crud`, branched from
    `design/after`): `W17.10.12.0` the delete test and one shared delete helper that cleans
    references; `W17.10.12.1` Assets — create, edit and delete for units, licenses, agreements and
    locations, and an asset models list and card; then `W17.10.12.2` everyday records (ticket
    title, description, labels; task tags; time-entry delete; a person's role by hand) and
    `W17.10.12.3` lists of choices and the multi-company layer, each briefed when the one before
    is read. The lead's reading of his agreement: tickets and people stay without a delete
    (resolve / close, deactivate) — he was told so twice and did not object; confirm on the page.
    **`W17.10.12.0` and `.1` built and wrapped 2026-12-11** (tip `940add0`; the agent's two
    entries and two decisions are on the branch). Step 0 found 14 of the existing delete kinds
    left dangling ids (a queue: 61); `src/lib/deleteRecord.js` now cleans every kind, a queue's
    references fall back to the default queue, logs keep names, and `test/deletes.js` (24 kinds,
    run inside `engines.js`) holds it. Assets: New on five tabs through one `DraftCard`, Edit
    details, typed delete with the count of what loses the record, a Models tab and card kind
    (a model in use refuses delete). Gates read by the lead: smoke 3032, engines 330, build,
    render 49, width 19, nav assets 136/136, catalog 126/126, automations 59, library 89, rules
    83. **Two inherited failures, both from `design/after`'s round three, to clear before the
    merge:** card-check `portal:request` (fixed at `07971c7`) and `projects.facet.task-identity`
    (the path expects "Status:", which the design round removed — `crud2` repoints it). On the
    round-four page as `A1`–`A5`. **`W17.10.12.2` in progress** — fresh agent `crud2`, same
    branch, scratch `…/scratchpad/crud2/`: ticket title / description / labels, task tags, time
    entry edit and delete, a person's role by hand (hand-set survives a sync; way back to the
    mapping). `W17.10.12.3` goes to another fresh agent after that.
    **`W17.10.12.2` built and wrapped 2026-12-11 23:29** (code `4a9d553`, wrap `9fd3557`; the
    agent's entry is on the branch): ticket title and description edit on the staff card, each
    edit one activity line with from / to, the requester's first comment never touched, the
    portal's view still read-only; labels and task tags through one `LabelEditor`; a time entry
    edits in place and deletes with a two-step confirm through `deleteRecord`; a person's role is
    a dropdown for an administrator, remembered as set by hand, left alone by a sync, with "Use
    the mapping" as the way back, logged in the identity sync log. Gates on `4a9d553`, read by
    the lead: smoke 3032, engines 358, build, render 49, card 27 / 0 (the inherited failure gone
    with the merge of `07971c7`), width 19, nav projects 104/104, users 122/122, assets 136/136;
    **workspace 125/128, exit 1 — three paths inherited from `design/after`'s D24** (status and
    queue left the card's words), repointed by `crud3` as its Step 0. Not yet on a review page:
    pictures in `…/scratchpad/crud2/shots/`. **`W17.10.12.3` in progress** — fresh agent `crud3`,
    scratch `…/scratchpad/crud3/`: managed lists (ticket labels, task tags, departments, job
    functions) on the Configuration page of the module that uses them; identity provider add
    and remove; company Edit details and a delete refused while anything belongs to it; draft
    proposal edit and delete; `RecordFooter` on the service item card. **Lesson for the merge:**
    `design/after` was never replayed beyond the portal map after D24 — the full replay will
    find more paths like these four; budget for repointing them.
    **`W17.10.12.3` built and wrapped 2026-12-12 00:33** (code `401d208`, wrap `20201f5`; the
    agent's entry and decisions are on the branch): the three inherited workspace paths
    repointed; managed lists in `src/lib/choiceLists.js` on Configuration › Workspace / Projects
    / Users (a rename also rewrites rules that test for the word; a delete is refused while a
    rule tests for it; every seeded department is directory-supplied and so locked); identity
    provider add (draft) and remove (people kept as entered by hand); company Edit details and a
    delete refused while anything belongs to it; draft proposal edit and delete; the service
    item card deletes. Gates on `401d208`, read by the lead: smoke 3042, engines 404 (delete
    table 38 rows), build, render 49, card 27 / 0, width 19, nav workspace 128/128,
    configuration 29/29, users 138/138, catalog 128/128, projects 104/104, assets 136/136 — all
    exit 0. **Open, to Phil on the round-five page:** `E5` a sync now re-applies roles through
    the mapping (builder's decision in batch two); `L3` all eight departments locked; `K2` no
    company can be deleted in practice, because a contact can be neither moved nor deleted
    (recommended: let a contact move). Batches two and three go on the round-five page
    (`review-page5`, scratch `…/scratchpad/review-page5/page5/`).
    **Round five answered 2026-12-12** (13 of 13; `docs/decisions.md` of that day): eleven
    approved, `E4` to change, `E5` not now. Follow-ups are W17.10.15–17 below.
  - [ ] W17.10.15 — **A directory never sets a role** *(his `E5`: "Role and Perm assignments stay
    in our platform only")*. On `w17/crud`. **AC:** an identity provider's card has no
    group-to-role mapping and no default role; a sync never changes a role, whatever groups the
    change carries, and says nothing about roles in its preview or its log; a person a sync
    creates is a Requester; the role is changed only by an Administrator on the person card, and
    that change is logged; `roleSource`, `roleMapped`, `roleGroup` and "Use the mapping" are gone
    from code and seed; `test/engines.js` proves a sync change carrying an administrators group
    leaves the role alone, and smoke fails if a provider in the seed carries a role mapping. A
    sync still updates the other fields and still deactivates a person the directory removed.
    **Built and wrapped 2026-12-12** by `r5-roles` (code `c980df8`, wrap `17144ac`; its entry
    and eight decisions are on the branch). Gates on `c980df8`, read by the lead from the files:
    smoke 3043, engines 402, build, render 49, card 27 / 0, width 19, nav users 136/136 and
    configuration 29/29 — all exit 0, no sleep or display-off. The lead looked at the two
    "after" pictures: the provider shows one line in place of the mapping; the person card keeps
    the role dropdown with no origin label. No group list was kept at all. **Not run:** the
    other click-path maps; `public/shots/` not regenerated (owed at the merge). Goes to Phil as
    `A7` on the round-six page.
  - [ ] W17.10.16 — **Round five's small follow-ups** *(after W17.10.15, fresh agent, same
    branch)*. **AC:** `E3` — a time entry's edit is one line, with chargeable a switch at the
    right end of it (where chargeable is configured is W20, not here); `K2` — a contact can be
    moved to another company from its card, its tickets and enrollments keep pointing at the
    contact, and a company with nothing left belonging to it deletes; the refusal's "Move or
    delete them first" is then true; `L3` — the demo data has one department made in RelayHQ, so
    the list shows a row that can be renamed and deleted beside the locked ones; `Q1` — the
    proposal editor is built from the same parts as the other edit cards (`DraftCard`,
    `EditGrid`, the design system's inputs), with a before and after picture; the agent says what
    was off-style.
    **Built and wrapped 2026-12-12** by `r5-small` (code `e2ea805`, wrap `c344d83`; its entry and
    decisions are on the branch). Gates on `e2ea805`, read by the lead from the files: smoke 3044,
    engines 421 (delete table 40 kinds), build, render 49, card 27 / 0, width 19, nav workspace
    128/128, users 138/138, configuration 30/30, assets 136/136 — all exit 0. One users replay
    was VOID (the display went off 11:34–11:38) and one failed 137/138 on the earlier tip; both
    outputs kept, the path fixed in `e2ea805`. The lead looked at `E3-after` and `Q1-after`.
    **Calls the builder made, to tell Phil:** the chargeable default's reason became the switch's
    tooltip; tickets and enrollments never move with a contact, so no seeded company can be
    emptied and the refusal now says they "stay with the company they were raised under"; the
    whole proposal card was restyled, not only its edit state; locked department rows look like
    the free one until pressed. Pictures in `…/scratchpad/r5-small/shots/` for the next page.
    **Not verified:** dark theme; a company delete by click.
  - [ ] W17.10.17 — **Role is a license; permissions are separate** *(his `E4`)*. A person is an
    Agent or a Requester; what an Agent may do is a set of permissions an Administrator gives
    them in a pop-up from the person card; the permissions are defined in Administration.
    **Design first:** the questions go on the round-six page with E20's (what the permissions
    are, whether they are given one by one or as named sets, what "Administrator" and "Manager"
    become, whether a permission can be limited to some companies). **AC:** written after his
    answers. Touches round four's `N1`, unanswered.

Parked by Phil ("Not now"): L1–L4, the landing page's wording and whether it is cleared for sharing.

### E18 — A deployable RelayHQ for UAT (asked 2026-12-04)

Phil: *"Once we finish these changes and the UI changes I will submit, I will want a deployable
version of this application to begin using and performing UAT."* His answers the same day: used by
**him and a small team** on shared data; hosted in **Azure**; **sign-in must be real** on day one
(email, identity-provider sync and file attachments may stay simulated or absent at first); it
starts **empty**, with no sample data.

**This lifts the "Client-side only. No backend, no auth." constraint at the top of this file — for
E18 only.** The GitHub Pages demo stays what it is. Today every browser holds its own copy of the
data (`localStorage`), there is no login, and roles are not enforced by anything.

Order: E17 and Phil's UI list first; the research below runs alongside because it changes no code.

**Sequence set by Phil, 2026-12-04:** *"Before we start building out the azure plan, I want to make
sure that we have the 17 items complete, then I can complete my UI/UX evaluation."* So: (1) the 17
round-two answers are finished (E17); (2) Phil completes his UI/UX evaluation and that list is
built; (3) only then does any E18 build item start. W18.1 is written (`r3/uat-arch`, `c7828c3`,
recommending one container on Azure Container Apps with PostgreSQL, about $26 a month); W18.2, his
choice of shape, is not needed until step 3. No agent is to be given a W18 build item before then.

- [x] W18.1 — *(on `main` since `17beda9`)* **Architecture synthesis** — **AC:** `docs/research/2026-12-04-deployable-uat-architecture.md`:
  what in the current build is a seam a server can sit behind and what is not (store, schema, seed,
  ids, engines, identity, search), what is simulated today, two or three Azure shapes with their
  monthly cost from Azure's own pricing pages, one recommendation, the order of work, the risks,
  and what is needed from Phil (which subscription, a domain name, who the first users are). Facts
  cited to `file:line` or a URL. No code.
- [ ] W18.2 — **Phil picks the shape** — **AC:** his choice and the reasons are in
  `docs/decisions.md`; the build items W18.3+ are written from it, each with an acceptance check.
- [ ] W18.3+ — not written until W18.2.

### E19 — Product readiness: legal, security, planning, design (asked 2026-12-11)

Phil, 2026-12-11: *"take a look at the following items and ensure that we have appropriate coverage
in each of these areas as we move towards an actual product"* — eight links under four headings.
The same day, mid-session: *"The Design guidelines will require some work, I would like to see
those as before and after claude artifacts for our most common screens."*

**What the sources say** — every reel was read in full on 2026-12-11 (video downloaded, audio
transcribed, on-screen text read frame by frame); the lists behind "comment for the link" were
recovered from the frames. Method, the full lists and the RelayHQ mapping:
`docs/research/2026-12-11-product-readiness-sources.md`. Only the authors' direct-message hand-outs
were not obtained.

| Area | Source | What it asks for |
|---|---|---|
| Legal | reel `DgyH-vUpukz` (Kocher) | five one-page sheets before anyone uses the app: security rules, login rules, data rules, a threat map, and a launch checklist that links each to its proof and is signed |
| Legal | reel `DfGYOhIu9Ga` (Brown) | terms that actually cover you; a read/write load test on the main record; a security audit with every P0/P1 fixed; a backup you have restored; a live payment test; budgets on anything that auto-scales |
| Legal | reel `DfqOgGco3yg` (Aroca) | twenty checks so a site does not get sued: privacy, terms, cookie and refund pages; consent; data minimization; analytics and embeds; accessibility (alt text, contrast, keyboard forms, button labels); no fake reviews or unsupported claims; business details; image rights; local law |
| Security | reel `DfsWbkrB6vN` (Murphy; listed twice) | twenty public attacks, each with its source — all twenty are in the research file with RelayHQ's answer |
| Planning | reel `DgVcQvHhy7Z` (Ta) | a feature map per repo and a check that drives the app as a user would; behind it, five layers: code structure, types and lint, rules and skills, independent review, verification with evidence |
| Planning | reel `Dgvvi5Txj8U` (Heitmann) | install four third-party tool sets for Claude Code (gstack, pstack, mattpocock/skills, an "LLM wiki" pattern) |
| Design | gist `birep/bb865b27…` "LLM UI Smells" | eight smells — small-caps eyebrows, the build explaining itself in copy, badges for normal states, purple gradients, boxes in boxes, emoji, marketing copy, the "tasteful" over-correction — and a seven-row checklist |

**Where RelayHQ stands** (checked against the tree at `fbc6133`): today it is a static page with no
server, no sign-in and one browser's `localStorage`, so most of this bites at E18, when data becomes
shared. E18's research already covers platform sign-in, server-checked roles with a table-driven
test (U4), an audit table, and an export / restore drill (U7). **Not covered anywhere before today:**
a threat model; stored HTML (five `dangerouslySetInnerHTML` sinks render an atom's body and slide
captions unsanitized — harmless in one browser, a stored cross-site-scripting hole the day two
people share data); dependency and secret scanning; a load test; a spend cap; any legal document;
and the repo is **public with no license** (`gh repo view`: `visibility: PUBLIC`,
`licenseInfo: null`), against the global private-remote rule. Planning: the click-path replay
(`test/nav/`, 1,229 paths, real mouse) is already the "drive it as a user" check; there is no
feature map, and this file is 1,000+ lines against a 500-line rule. Design: zero emoji and zero
marketing verbs in the app, but small-caps labels in 21 files, gradients as a token role, a box per
list row, and badges for normal states ("Active", "Synced", "Published") on every row.

Each item says **when it must be true**: *now* (no dependency), *before UAT* (E18 goes live),
*before an outside user* (anyone beyond Phil's team), *before a paying customer*. Phil's 12-04
sequence stands — no E18 build item starts before his UI/UX evaluation; nothing here changes that.

**Security**

- [ ] W19.1 — **The five sheets** *(before UAT; documents, can be written now)* — **AC:**
  `docs/security/` holds Kocher's five, written for the E18 shape Phil picks, each rule a numbered
  statement naming the test or setting that enforces it or marked "not enforced yet":
  `01-security-rules.md` (what each input accepts and rejects; where secrets live; lockout, HTTPS,
  patch cadence), `02-login-rules.md` (who signs in; idle sign-out; the role × collection grid that
  U4's test is generated from), `03-data-rules.md` (every kind of personal data RelayHQ holds —
  kept, encrypted, shortened or never stored; retention and deletion; which country's rules apply),
  `04-threat-map.md` (every way in, its risk, tested or not — including one row for each of
  Murphy's twenty attacks, from the research file), `05-launch-checklist.md` (each sheet → the
  link that proves it; a dated sign-off line for Phil). A penetration test by someone other than
  the builders is on the checklist before an outside user.
- [ ] W19.2 — **Stored HTML is sanitized in one place** *(before UAT; client code, buildable now)* —
  **AC:** one sanitizer in `src/lib/` with an allow-list of tags and attributes; the five sinks
  (`Portal.jsx` ×3, `Knowledge.jsx` ×2) and the article editor go through it; `bun test/engines.js`
  feeds it `<script>`, `onerror=`, `javascript:` links and an `<iframe>` and asserts none survive;
  smoke fails any `dangerouslySetInnerHTML` outside the one component that wraps it.
- [ ] W19.3 — **Scanning in CI and on GitHub** *(now)* — **AC:** a dependency audit step in
  `deploy.yml` that fails on a known-vulnerable package; secret scanning and Dependabot alerts
  switched on for the repo; `/security-review` run on every E18 pull request and its findings
  recorded in the worklog; a `SECURITY.md` saying where to report.
- [ ] W19.4 — **Roles and tenants, checked on the server** *(before UAT — this is E18's U4, extended)*
  — **AC:** U4's `bun test/server-roles.js` (role × collection × create/update/delete) also covers
  company × company once multi-company is on, and the deployed probe (U6) sends a forged identity
  header and is refused — the one thing W18.1 marked "not verified". A signed-in person is matched
  to their RelayHQ record on the token's immutable id and tenant, never on its email (attack 4,
  "nOAuth"); a test signs in with a second account carrying the first one's email and is refused.
- [ ] W19.5 — **Restore drill, load test, spend cap** *(before UAT; restore is E18's U7)* — **AC:**
  U7's drill run against the deployed database, not only a local one; a load script that reads and
  writes tickets at ten times the UAT team's expected rate and reports latency and errors; an Azure
  budget alert and a replica ceiling, both shown in the worklog.
- [ ] W19.17 — **Server guards the twenty attacks call for** *(before UAT; built with E18's server,
  not before)* — **AC:** each is a test in `bun test/server.js`: a document or custom-field name
  with `__proto__`, `constructor` or `prototype` is refused (attack 16); anything that grants
  access is drawn from the crypto generator and smoke fails `Math.random` in server code (13);
  `/api` answers carry `no-store` and no address is built from a request header (10); the
  forwarding header is trusted from the platform hop only (11); a batch is capped in operations
  and every field in length (5, 7); secrets are compared in constant time (14); emails and
  usernames pass through one normalization function wherever they are compared (20).

**Legal** — drafts are mine; none is final until an attorney has read it.

- [ ] W19.6 — **Decide what the repo's visibility should be** *(now — Phil's decision)* — the
  product's whole source is public and unlicensed. **AC:** his choice in `docs/decisions.md`:
  make it private (check first what that does to the Pages demo on his GitHub plan), or leave the
  demo public and start the deployable product in a new private repo.
- [ ] W19.7 — **Terms, privacy policy, data-processing agreement, sub-processor list** *(before an
  outside user)* — **AC:** drafts in `docs/legal/` written from RelayHQ's real data flows (W19.1's
  data rules), covering who owns customer data, what a customer's users may post, liability limits,
  dispute terms and how data leaves; an attorney's review recorded; **held** — outward-facing.
- [ ] W19.8 — **The product can do what the documents promise** *(before an outside user)* — **AC:**
  per-company export, per-company deletion, a retention setting and the audit table are each a
  tested feature, listed against the clause that depends on it.
- [ ] W19.9 — **Three things only Phil can settle** *(before a paying customer)* — which legal entity
  owns and sells RelayHQ now that he has left Wired CIO; whether the name is free to use as a
  trademark; errors-and-omissions / cyber cover. **AC:** his answers in `docs/decisions.md`.
- [ ] W19.10 — **A live payment test** *(before a paying customer)* — nothing to test until billing
  exists; listed so it is not forgotten. **AC:** a real card charged and refunded in production.
- [ ] W19.18 — **An accessibility gate** *(before an outside user; the customer portal is public-facing)*
  — **AC:** an automated check in the Chrome gates over every route and every card, in both
  themes: images have alt text, text meets contrast, every form control has a label and is
  reachable and operable by keyboard, every button has a name. Failures are named by route. The
  first run's findings become work items; nothing is waived without Phil.
- [ ] W19.19 — **Aroca's twenty, on the public pages** *(before the pitch is shared — it is held)* —
  **AC:** a table in `docs/legal/site-checklist.md`, one row per item, each "done — where",
  "not applicable — why" or "owed": the pitch and portal link to the terms and privacy pages
  (W19.7); every claim and figure on the pitch is true of the build or removed; business details
  are shown; no third-party embed, tracker or image without rights (none today — keep it checked
  by a smoke guard on external addresses); cookie consent re-decided the day analytics is added.

**Planning**

- [ ] W19.11 — **A feature map the agents read** *(now)* — **AC:** `docs/feature-map.md`, generated
  by a script from `src/cards/registry.js`, the module list and `test/nav/` — every module, its
  records, what each can do, the click paths that prove it; smoke fails when the file is older than
  its sources; `CLAUDE.md` Memory points at it.
- [ ] W19.20 — **CI's actions off Node.js 20** *(now; seen on run 49016911151, 2026-12-12)* —
  GitHub warns that `actions/checkout@v4`, `configure-pages@v5`, `upload-artifact@v4` and
  `deploy-pages@v4` target Node.js 20 and are being forced onto 24. **AC:** each action moved to
  a release that targets a supported Node; one push proves the run still deploys the same bundle.
  **In flight 2026-12-13 06:24:** agent `ci-node` (`w19/ci-actions`, worktree
  `~/Developer/relayhq-wt/ci-node`); versions looked up from each action's own repository and
  written to `scratchpad/ci-node/versions.txt`; workflow file only; smoke, engines, build, then
  the lead reads and it pushes (the CI run is the proof). Marker `scratchpad/ci-node/done.txt`.
- [ ] W19.12 — **Roll this file** *(now)* — **AC:** closed epics move to
  `docs/archive/plan-2026-08-to-11.md` with a pointer; `plan.md` is under 500 lines and still
  carries every open item and the whole Held section.
- [ ] W19.13 — **The four tool sets from the Heitmann reel — recommended: install none** *(Phil's
  decision)* — `garrytan/gstack`, `pstack` in `cursor/plugins`, `mattpocock/skills`, Karpathy's
  "LLM wiki". The repo already has what they sell (plan and journals as memory, gates, the replay,
  `/code-review`, `/security-review`), the global rule forbids installing on a recommendation
  alone, and none of the four was opened. What is worth taking is taken natively: a feature map
  (W19.11), types and lint (W19.20), a fresh-eyes review (W19.21). **AC:** his decision in
  `docs/decisions.md`; if he wants one evaluated, its hooks and servers are listed first and it is
  vendored at a recorded commit.
- [ ] W19.14 — **From UAT to a first customer** *(before an outside user)* — **AC:** a dated synthesis
  in `docs/research/`: sign-up and company provisioning, billing, support and status, monitoring
  and alerting, what a customer asks for in a security questionnaire — each as a later epic or
  "not yet", with the reason.
- [ ] W19.20 — **A linter and a type check as gates** *(now for lint; types with E18's server)* —
  there is neither today; `test/smoke.js` carries hand-written structural guards instead. **AC:**
  one linter with a committed config, run in CI and listed under Verification gates, clean on
  `main` without blanket ignores; the E18 server is written in TypeScript and type-checked in CI;
  whether the existing JSX is type-checked too is a recommendation brought to Phil with the count
  of errors a first run reports.
- [ ] W19.21 — **A fresh-eyes review before every push** *(now)* — **AC:** the round playbook has a
  step where an agent that built nothing in the round runs `/code-review` on the merged diff; its
  findings and what was done about each are in the worklog entry; a round is not pushed with an
  unanswered finding.

**Design**

- [x] W19.15 — **Before and after, on the seven most-used screens** *(done 2026-12-11)* —
  branch `design/after` (worktree `relayhq-wt/design-after`, tip `575624c`, unmerged, a proposal)
  applies 23 numbered changes `D1`–`D23`, one commit each (`D4` and `D8` have a follow-up commit)
  so any can be dropped; real screenshots of the desk, the ticket card, the portal, Users, the
  person card, Library and the knowledge card were taken from `main` and from the branch with
  `gen-shots`, both themes. On the branch at `575624c`: smoke 3016, engines 280, build clean,
  render-check 49 of 49 routes, no sleep in any Chrome window (outputs read by the lead).
  **Not run:** width-check, card-check and the click-path replay — owed before any merge. Tests
  changed on the branch only where a pinned word was one the proposal removes (`test/nav/*.json`,
  `test/render-check.js`; listed on the page). The page is in **Held**, below.
  **Extended the same day from Phil's first reactions** (W17.10.1, W17.10.2): `D24`–`D26` added,
  tip now `70e08ea`; on that tip smoke 3016, engines 280, build clean, render-check 49 of 49,
  card-check 26 passed and none owed, width-check 19 routes at four widths — all read by the
  lead; the replay still not run, and the nav steps repointed to the new dropdown names are
  unverified until it is. The page was republished with 26 items (version `1797036398-4a34`).
- [ ] W19.16 — **Build what he approves; make the adopted rules executable** — **AC:** each approved
  `D` item is merged as a `W17.10.n` item (this is his UI/UX pass) through every gate including the
  replay; each rule he adopts from the guideline is a smoke guard, a line on the styleguide's Rules
  tab and in `docs/playbooks/design-system.md`; the gist is kept at
  `docs/design/2026-12-11-llm-ui-smells.md` with its address and revision. **Standing rules the
  guideline does not override without his word:** "the v1 visual language is preserved, not
  redesigned" (Constraints, above), signature gradients as a token role (`src/ds/tokens.js`), the
  entity color map (Rule 0), the record card.

### E21 — After round four: the merge, the menus, and a second pass on Assets (2026-12-12)

Round four answered 2026-12-12 (12 approved, `N2` to change; `docs/decisions.md` of that day).

- [x] W21.1 — **Integrate and push what is approved** *(LIVE 2026-12-12: CI run 49016911151 on
  `1762b25` succeeded at 14:25 — `nav-replay`, `build`, `deploy` all green; the live page serves
  `index-DNcQ-K5N.js` / `index-O_IBIIzI.css`, the same names as the local build of `1762b25`.
  Nobody has looked at the live product by eye.)* — one Opus integrator. **AC:**
  `w17/integrate` cut from `main`; merged in this order: `design/after`, `w17/portal-home`
  (wrap `532d6aa`), `w17/crud` (W17.10.16's wrap), `w17/dark-theme` (`7baf063`),
  `docs/mc-audit`, `docs/msp-research`; saved demo data from before the merge cannot break the
  app (schema bump or reset, his `D40`); the two explainer hints on the portal card removed;
  `Landing.jsx` untouched; all seven gates run alone on the merged tree, each with its output
  and exit code in a file, including the full click-path replay with no sleep or display-off;
  paths broken by an approved change are repointed, each listed; `public/shots/` regenerated;
  then `main` fast-forwarded and pushed only after the lead has read the files.
  **Merged and read 2026-12-12 (lead read every gate file and exit code; tested tree `c826b94`,
  wrap `862fad9`):** smoke 3073, engines 432, build clean, render 49 routes, width 19 routes + 2
  pop-ups, card 27/0, search 275, portal-addresses 76, contrast 17/17, deletes 40 kinds,
  catalog-guards 38 — all exit 0. Click paths: 1297 of 1297 replayable reached across 14 maps
  (1301 mapped), no VOID, no sleep or display-off in the power log from 12:20 to 13:26.
  **Two things short of the AC as written, accepted:** (a) the replay ran as fourteen one-map
  runs, not one no-argument run (the agent's shell stops a foreground command at ten minutes);
  seven maps ran on `a124ca2` and seven on `1c36dda`, and `git diff --stat a124ca2 c826b94`
  lists only `test/nav/service.json` and `public/shots/*.png`; (b) one path was repointed —
  `problems.facet.header-controls` expected "Priority:", which round three's `D25` made an
  aria-label only; it now expects the visible "Reassign", and its `eval` records the two named
  dropdowns but **does not assert them** (`nav-replay.js:492` only prints an eval). Owed in
  W21.2: make that path fail when either dropdown loses its name. Integrator's fixes, one
  commit each: `61ab47e` (portal's collapsed section really inert under React 19), `2086bd5`
  (`SCHEMA_VERSION` 7 → 8), `a124ca2` (two hints gone), `1c36dda` (the repoint), `c826b94`
  (22 pictures). **Not verified:** a real picture or logo upload on the merged tree; the
  "57 addresses" count in the schema comment; nobody has looked at the merged product by eye.
  **Pushed 2026-12-12 13:34:** `main` = `origin/main` = `1762b25` (the merged tree plus two
  `plan.md` commits; smoke 3073, engines 432, build clean again on `1762b25`, files in
  `scratchpad/integrate/gates/final-*`). CI result to be written here when the run finishes.
  **In flight after the push:** agent `menus` on W21.2 (`w21/menus`, worktree
  `~/Developer/relayhq-wt/menus`) and agent `journey` on W21.5's fact-finding (`w21/journey`).
- [x] W21.2 — **The two left-side menus, finished on the merged tree** *(LIVE 2026-12-13 at `f9a2f6e`; his `N1`, approved)* —
  fresh agent after W21.1. **AC:** W17.10.11's change reapplied on top of `main` as merged (not
  a merge of `3b2b1b5`'s click-path maps: the maps are rewritten again from the merged ones);
  every map replays; W17.10.11's AC holds; before and after pictures retaken.
  **Built and read by the lead 2026-12-13 01:05** (agent `menus`, `w21/menus`, tested `50e4a09`,
  wrap `80f1c7e`). First pass on `573be02`, all exit 0: smoke 3081, engines 432, build, render
  49, width 19 + 2, card 27/0, 1297 of 1297 click paths over 14 maps, five extras. 50 paths
  repointed for the menu (47 by the three rules, 3 by hand — list in
  `scratchpad/menus/navfix-list.txt`); the old smoke check on the sidebar's shape replaced by
  seven; no path deleted. **W21.1's owed fix is in:** `expect_eval: true` in
  `scripts/nav-replay.js` makes `problems.facet.header-controls` fail when either dropdown
  loses its name (proved with a wrong label: exit 1, `nav-evalproof-fail.txt`). **Sent back
  once by the lead:** the breadcrumb ran under the search box at 1280 px on the area pages —
  no gate saw it, the after-pictures did. Fixed (`f675a03`, `8b7b2e8`: the breadcrumb keeps its
  own track, an earlier crumb shortens, the last stays whole; Configuration's trail is two
  crumbs) and guarded in `width-check` (`adbb3ec`; the guard failed 19 routes before the fix,
  `width-breadcrumb-fail.txt`). Second pass on `50e4a09`, exit 0: smoke 3081, engines 432,
  build, render 49, width 19 + 2, card 27/0, maps configuration 33/33, users 138/138, workspace
  128/128. **Not verified on the fixed commit:** the other eleven maps (the integrator replays
  all fourteen on the merged tree). **Open, by design:** Business Rules and Automations appear
  twice in the Configuration menu and the people page is titled "Users" — that is W21.3.
  **Merged and pushed 2026-12-13 02:02** (agent `integrator2`, `w21/integrate`, worktree
  `~/Developer/relayhq-wt/integrate2`): `81ce46f` merges `w21/menus`, `414c861` merges
  `w21/journey` (documents), `31bca87` puts the union-merged worklog entries in time order (no
  entry lost: the lead compared the headers). On `31bca87`, 26 gate files read by the lead, all
  exit 0: smoke 3081, engines 432, build, render 49, width 19 + 2, card 27/0, 1297 of 1297
  click paths over 14 one-map runs (none VOID; display on and unlocked since 23:06), search 275,
  portal-addresses 76, contrast 17/17, deletes 40, catalog-guards 38. Outside `docs/` and
  `plan.md` the merged code is identical to `80f1c7e`. `f9a2f6e` merges `main`'s one plan
  commit; smoke 3081, engines 432, build clean on it; `main` fast-forwarded and pushed
  (`1762b25..f9a2f6e`, exit 0; files in `scratchpad/integrate2/gates/`). CI run 49084936235:
  **success** at 02:55 (nav-replay 52m49s, build, deploy; `gh run watch --exit-status` exit 0,
  read by the lead). The live page serves `index-DB3STA8j.js` / `index-HH44bm02.css`, the same
  names as the local build of `f9a2f6e`. **Not verified:** the live product by eye; the top
  bar with the sidebar collapsed (no gate measures it). CI still warns about Node.js 20
  actions (W19.20).
- [ ] W21.3 — **`N2` asked again, with the screens** — **AC:** on its own branch from W21.2, the
  recommendation built (each entry under "Cards and fields" named for its cards, so Business
  Rules and Automations no longer appear twice; the people page titled "People"); one before and
  one after picture of the Configuration menu with the two duplicates marked, and one pair for
  the page title; goes on the next questions page. Not merged before his answer.
  **In flight 2026-12-13 02:04:** agent `names` (`w21/names`, worktree
  `~/Developer/relayhq-wt/names`, from `f9a2f6e`), three separately revertable commits: A the
  entries under "Cards and fields" named for their cards, B the people page titled "People"
  (identifiers and addresses unchanged), C area pages show only the last breadcrumb crumb (the
  lead's recommendation for the tight "Confi… › My Workspace" at 1280 px that W21.2 left).
  Pictures and `facts.json` in `scratchpad/names/shots/`; marker `scratchpad/names/done.txt`.
  **Built and read by the lead 2026-12-13 05:00** (tested `383158b`, wrap `fa3494d`; B `d59f397`,
  C `7ac5217`, A `70679de` + `427a4b5`). Sent back once: the lead's label rule was wrong and its
  correction arrived late, so the first pass had "Projects cards", "Assets cards" and a subtitle
  that repeated "cards". Labels now, one explicit `cards:` value per module: My Workspace cards,
  Project cards, Change cards, Problem cards, Asset cards, Products & Services cards, Library
  cards, Rule cards, Automation cards, Person cards (+ Company cards, Proposal cards with the
  multi-company switch). Subtitle names the module; search shows these pages under the new
  labels and the old names still find them. Gate files `scratchpad/names/gates/*-b.*`, all
  exit 0 on `383158b`: smoke 3087, engines 432, build, search 284, render 49, width 19 + 2,
  card 27/0, maps configuration 33/33, search 61/61, assets 136/136, users 138/138. First
  pass on `70679de` also had rules 83/83, automations 59/59, workspace 128/128. Four click
  paths repointed, none deleted. The lead looked at the before and after menu pictures and the
  People title. **Not verified:** the other seven maps on this branch; any merge. **To put to
  him with the pictures:** every entry ends in "cards" under a heading that already says
  "Cards and fields"; "Person cards" although the single-company page also shows a Company
  block. **Not merged before his answer.**
- [ ] W21.4 — **Preview a portal's look before saving** *(his `U1` note)* — **AC:** on the portal
  card, a Preview control shows the portal's home page with the unsaved name, headline, picture
  and logo, in place, without saving; closing it returns to the card with the draft intact.
  **In flight 2026-12-13 02:05:** agent `preview` (`w21/preview`, worktree
  `~/Developer/relayhq-wt/preview`). The brief adds: the preview renders the real portal home
  with the draft passed in (no look-alike), is read-only, and a test proves the store is
  unchanged by opening and closing it. Marker `scratchpad/preview/done.txt`.
  **Changed 02:10 (decisions, 2026-12-13):** the card saves as you type today, so the look
  fields become a draft with Save home page / Discard / Preview, and closing with unsaved look
  changes asks first. That alters what he approved as `U1`, so the branch is **not merged when
  green**: it goes on the next questions page with before and after pictures.
  **Built and read by the lead 2026-12-13 05:16** (tested `2996886`, wrap `2b681b0`): `17c6143`
  the portal view can draw a record it is handed; `b64734d` the look is a draft with Save home
  page / Discard / Preview; `abfaf8a` + `2996886` a router leave guard asks "Save the home page
  changes?" before an unsaved look is dropped (a first mixed build is reverted in history, not
  rewritten). 22 gate files in `scratchpad/preview/gates/`, all exit 0: smoke 3081, engines 448,
  build, render 49, width 19, card 27, portal-addresses 76, contrast 17/17, and all fourteen
  maps (1310 paths; configuration 33 → 46), every map because the guard touches the router. The
  lead looked at the card, the preview and the prompt. **Not verified:** the browser's Back
  button and a typed address bypass the guard (an unsaved look is lost unasked); a picture
  upload into the draft (no file chooser in the checks); any merge (`w21/asset-link` also
  touches `Portal.jsx`). Asked as `P1` on round seven. To back out: revert `2996886`,
  `abfaf8a`, `b64734d`.
- [ ] W21.5 — **The journey: a request tied to the hardware or software it is about** *(his `A1`
  note: "I'd like to see an artifact created that walks me through the end user journey for how
  this is done")* — **AC:** a private walkthrough page, built from the merged product with real
  screenshots: an employee asks for hardware, for software, and reports a fault on a device they
  hold; each step shows the screen and names the record written and what links to what (request,
  approval, the unit or license, the person); where a link is missing or only implied, the page
  says so. Facts from the code, cited in a note at the end. Held like the others.
  **Fact-finding done 2026-12-12 (agent `journey`, `w21/journey`):** findings in
  `docs/design/2026-12-12-request-asset-journey-findings.md` on that branch (scratch copy
  `scratchpad/journey/findings.md`); the lead checked four code claims against source and two
  pictures — all hold. **The short of it:** six internal forms ask "which machine?"; the answer
  is kept as a raw id in the ticket's answers and the ticket is written with no link
  (`Portal.jsx:1858`), so the ticket card, the unit's card, search and the person card never see
  it; the picker labels every device "undefined · <tag>"; the requester's own card prints
  "ast-lt-0138"; the four seeded tickets that show an asset are linked by hand in the seed. An
  agent cannot add an asset to a ticket (a change can); nothing raises a ticket from an asset;
  fulfilling a request assigns no unit and no seat (`fulfils` only draws a label); search does
  not follow the link; no customer-facing form asks for a device though eight customer-owned
  units exist. **Pictures are provisional** (taken while the screen was locked) and are retaken
  once it is unlocked. **Next:** the lead writes the walkthrough's wording
  (`docs/design/2026-12-12-request-asset-journey-walkthrough.md`), W21.10's after-pictures are
  added, the same agent builds the page, the lead publishes it privately.
- [ ] W21.10 — **A request keeps the link to the device or license it is about** *(his `A1` note:
  "We need to figure out a way for Service Requests to be tied to Software and Hardware Assets
  where applicable"; the three outright defects from W21.5's findings)* — agent `assetlink`,
  `w21/asset-link`. **AC:** every intake route that shows a form writes one
  `{ type: 'asset', id }` link per asset answered, through one shared function; an asset answer
  is printed as the asset's name and tag everywhere, never an id; the picker names each device
  (no "undefined"); engines tests for the link, the reader, a missing id and a duplicate; a smoke
  guard on picker labels; click paths from the portal form to the ticket's Linked items to the
  unit's "Work about this record", hardware and software; gates in files. **Not merged before he
  has seen the walkthrough.** Out of scope, put to him as questions on the walkthrough: which
  assets the picker offers (lost units; licenses for license fields); an agent adding or
  removing an asset on a ticket; raising a ticket from an asset card; fulfilment assigning a
  unit or a seat; the approval under Linked items; search by linked asset; a customer form that
  asks for a device (waits on round six).
  **Built, gated and read by the lead 2026-12-13 00:20** (tested `d16b491`, wrap `b20ed68`): the
  link is written inside `createTicket()` (`src/lib/rules.js`) through `src/lib/assetLinks.js`,
  which also holds the one naming rule (`assetTitle`) and the reader behind "Work about this
  record". Gate files in `scratchpad/assetlink/gates/`, all exit 0, no sleep or display-off:
  smoke 3084, engines 452, build, render 49, width 19 + 2, card 27/0, click paths portal 95/95
  (seven new), workspace 128/128, assets 136/136, service 153/153, search 275, portal-addresses
  76, contrast 17/17, deletes 40, catalog-guards 38. The seven new paths failed 2 of 7 on their
  first run (the paths were wrong: an encoded address, two click counts) — kept as
  `try-w21-paths-1.txt`. The lead looked at `after-ticket-linked.png` and
  `after-request-card.png`. **Not verified:** the other ten maps on this branch, dark theme,
  the multi-company switch, any merge. The Adobe request links the machine named, not the
  license (that is `R4`). Waits for his `F1`.
- [ ] W21.6 — **Hardware is retired, not deleted; imported facts are locked** *(his `A3` and `A2`
  notes)* — **AC:** a unit that has ever been assigned, linked or ticketed cannot be deleted; it
  is retired with a date, a reason and who did it, leaves the everyday lists, and stays findable
  under a Retired filter with its whole history; delete remains for a unit nothing has ever
  pointed at. A serial number or purchase price that arrived by import shows a lock and its
  source and cannot be edited on the card.
- [x] W21.7 — **Bulk import of hardware** *(LIVE 2026-12-13 at `450e2a2`; his `A1` note)* — **AC:** a CSV import on Assets on
  the pattern of the people import (preview, row errors in words, nothing written until
  confirmed), stamping each imported field with its source for W21.6. His sentence "We may need to work out an import from" was a leftover
  (Phil, 2026-12-12: "ignore it"): CSV is the import.
  **In flight 2026-12-13 02:05:** agent `importer` (`w21/hw-import`, worktree
  `~/Developer/relayhq-wt/importer`). The brief adds: add-only (an existing or repeated tag or
  serial is a row problem, never an overwrite); an unknown model or email is a row problem; one
  CSV parser shared with the people import; an import record and per-field source stamps for
  W21.6; the stored-data version raised. It will conflict with `w21/asset-link` in
  `Assets.jsx` at merge (the integrator's job). Marker `scratchpad/importer/done.txt`.
  **Built and read by the lead 2026-12-13 03:05** (tested `6b4b216`, wrap `59edb8e`). First pass
  on `a32d821`, all exit 0: smoke 3113, engines 481, build, render 49, width 19 + 2, card 27/0,
  assets 141/141 (five new paths), users 138/138, search 275, deletes 40, contrast 17/17; one
  width run failed first and is kept (the labelled button wrapped the Assets header with the
  multi-company switch on; it is an icon below 1600 px). **Sent back once:** the unit card said
  8 values came from the file for a row that supplied 7; `assignmentType`, a worked-out field,
  was stamped as imported. Fixed in `6b4b216` with a test on that row; smoke 3113, engines 482,
  build, assets 141/141 rerun, exit 0. Columns: `asset_tag`, `model` required; `serial`,
  `status`, `location`, `assigned_to`, `purchase_date`, `purchase_price`, `warranty_ends`,
  `vendor`, `po_number`, `notes` optional. Stored-data version 8 → 9, a v8 save is migrated.
  The control has no role gate because New unit has none. **Not verified:** dark theme; a real
  file through the file picker, the template download and copy (headless); the other twelve
  maps. **Now:** agent `integrator3` merges it alone on `w21/integrate-import`
  (`~/Developer/relayhq-wt/integrate3`) and runs every gate; pushed after the lead reads them.
  **Merged and pushed 2026-12-13 05:28:** merge `1138c9a`, 25 gate files on it read by the
  lead, all exit 0: smoke 3113, engines 482, build, render 49, width 19 + 2, card 27/0, 1302 of
  1302 click paths over 14 one-map runs (none VOID; four maps ran past the shell's 10 minutes
  in the background and finished exit 0), search 275, portal-addresses 76, contrast 17/17,
  deletes 40, catalog-guards 38; merged code identical to `6b4b216` outside `docs/` and
  `plan.md`. `450e2a2` merges `main`'s docs commits; smoke 3113, engines 482, build clean on it
  (the integrator sent those three in one batch, so they may have overlapped; none uses
  Chrome); pushed `f9a2f6e..450e2a2`, exit 0 (`scratchpad/integrate3/gates/`). CI run
  49103904780: **success** at 06:21 (nav-replay 53m40s, build, deploy; `gh run watch
  --exit-status` exit 0, read by the lead); the live page serves `index-y6VSeg76.js` /
  `index-itmwWI8B.css`, the same names as the local build of `450e2a2`. Shown to him as `H1`
  and `H2` on round seven. **Not verified:** the live product by eye; a real file through the
  file picker, the template download and copy; dark theme. `public/shots/` not regenerated (the
  pitch does not show the import). **Seen by `integrator3`, not caused by it:** six entries
  dated 12-11 sit after 12-12 entries in each journal on `main` (merge order, not date order);
  nothing missing or duplicated (worklog 42 of 42, decisions 42 of 42). For W19.12's roll.
- [ ] W21.8 — **Documents on assets and agreements** *(his `A1` note: invoices, agreements,
  contracts)* — **Design first:** where the files live in a browser-only build (the picture
  upload's size-capped approach does not stretch to PDFs), what is shown (name, type, who, when),
  and what the deployable version changes. One question for him on the next page.
- [ ] W21.9 — **Consumables** *(his `A1` note: mice, keyboards, headphones, monitors without
  serial numbers or asset tags)* — **Design first:** counted stock per location rather than
  units, issued to a person or a request, with a reorder level. One question for him on the next
  page (whether an issued item is recorded against the person).

### E22 — Soft controls: raised and sunken, everywhere (approved 2026-12-28)

Phil, 2026-12-28, on the mockups at slug `b1e5d800-fc33-4b8e-87d5-60eda1bb51c6`: *"I like these
changes, lets go ahead and implement them throughout the platform."* Two surfaces replace the 1px
outline on controls: a **raised** control you press and a **well** you type in or that holds a
segmented set. The mockup patch covered five screens; this carries it through every module, both
portals and both themes. Settled on the mockups 12-27: **no Ask AI** anywhere (tagging agents is
the next phase), no gradient in the app, the assignee is one control beside the queue, labels sit
at the end of the SLA line.

- [x] W22.1 — **Build it** — **AC:** the approved patch is applied and finished as product code: the two
  surfaces are design-system tokens that follow the theme by the app's own mechanism; every
  hand-built control in `src/` that looks like a control uses them, so no screen mixes old
  outlined controls with new; keyboard focus is visible on every raised and sunken control in
  both themes; an active filter with several values still reads its values and clears in one
  press; nothing on screen is dead: the time control's arrows step the duration, and **Upload on
  replies is left out** until replies can hold a file; `#/design` shows the new controls and its
  Rules tab states the two surfaces; a smoke guard keeps the old outlined recipe out.
- [x] W22.2 — **Gate it** — **AC:** every gate in `CLAUDE.md` exit 0 on the finished tree, each
  run alone, output and exit code in files; click paths repointed only where a control really
  moved; landing shots regenerated and looked at; before/after pictures of the workspace, ticket
  card, article editor, Assets and portal in light and dark. Ends in a pull request, not a push
  to `main`: this one is built in the cloud, where only its own branch may be pushed.
  **Built and gated 2026-12-28**, code tip `067c99a`, shots `0d49596`; gate files read by the lead,
  all exit 0: smoke 3462, engines 482, contrast 29, build, render 49, width 19 + 2, card 27/0,
  1,291 of 1,295 paths (the other 4 are marked not replayable by clicking), four extras. The landing
  shots were taken on Linux, whose system font is wider than the Mac's (the desk title is cut to
  "My Workspa…"): **retake them on the Mac** before the pitch is shared.

### E23 — Agents beside people (opened 2026-12-29)

Phil, 2026-12-27: the next phase makes RelayHQ "an hub for human and agent work". Mockups published
privately 2026-12-29, slug `9f068ce7-21be-4cde-bd2a-b7a0956eacd0`; nothing in them is approved yet.
**Answered 2027-01-01:** support staff are called **Specialist**; "Agent" only ever means the
software. **Open with him:** whether an agent can own a ticket, or only be tagged on one.

- [x] W23.1 — **Staff are Specialists** — **AC:** no text a user can read, search or hear calls a
  member of staff an agent: the role in Users, job titles, curricula and the role they teach, help
  articles, forms, rules, automations, hints, labels read aloud, and the landing page; no stored value or id changes, so
  saved data and shared links keep working, and a saved browser copy shows the new words too; "an
  agent" that is not staff (a software agent, a user agent, a carrier's agent) is left alone; a
  smoke guard holds it; every gate in `CLAUDE.md` exit 0.
  **Built and gated 2027-01-01** at `4d3f8ad`; gate files read by the lead, all exit 0: smoke 3476,
  engines 489, contrast 29, build, render 49, width 19 + 2, card 27/0, 1,291 of 1,295 paths (4
  marked not replayable by clicking), four extras. Role value `agent` and every id are unchanged.
- [ ] W23.2+ — not written until his answer on ownership.

### E20 — Multi-company, managed service provider, consultancy: settle the model (reopened 2026-12-12)

Phil, 2026-12-12, after round five: the client-specific items "are going to lead into
multi-company/Managed Service Provider/Consultancy questions that we need to iron out that we've
sidelined." The state it is reopened in: the layer (Companies, Proposals, the grant grid, client
catalogs, chargeable time) was built for v2 on 08-26/27 and **switched off** on 11-27
(`settings.multiCompany`, `src/lib/tenancy.js`; `?mc=1` turns it on); the brief behind it
(`docs/research/2026-08-25-crm-client-space-multi-company.md`) recommended one firm working
across many client companies and put **seven questions to Phil that were never answered**; its
screen spec was lost with a scratchpad (W14.8, W14.6). Round five added three more: where
chargeable is switched on and off (`E3`), license versus permission (`E4`), and nothing about
access coming from a directory (`E5`). Nothing in this layer is built before his answers.

- [ ] W20.1 — **What the switched-off layer does today** — **AC:**
  `docs/design/2026-12-12-multi-company-audit.md`, facts cited to `file:line` on `w17/crud`: each
  screen and record the switch hides, what it can and cannot do, how a record gets its company,
  what chargeable time reads (company, agreement, project), what a role or the signed-in person
  changes, which of the 08-25 brief's decisions were built, which were not, and which the code
  contradicts; the brief's seven questions restated with what the code assumes for each. No code.
- [ ] W20.2 — **How the market does the three things his notes raise** — **AC:**
  `docs/research/2026-12-12-msp-billing-access.md`, each claim with a URL and a confidence
  marker: where service-desk and PSA products for MSPs and consultancies set chargeable defaults
  (company, agreement, project, work type) and what overrides what; how they separate a paid
  agent seat from what the agent may do; whether and how they let a directory assign access, and
  the documented attacks when they do. One page of findings, then the detail.
  **W20.1 written and wrapped 2026-12-12** (`docs/mc-audit` at `7572734`, cut from `20201f5`;
  474 lines; smoke only). Read in full by the lead, four code claims checked against the source.
  What it found that shapes round six: customer and client are one record and the global switch
  reclassifies all of them (switched on, customers' tickets go read-only or vanish); the grant
  grid is set by the operator, guarded by nothing, and read two opposite ways; chargeable has one
  default source (an agreement in force) and no off switch; time is logged on tickets only; no
  rate, no invoice; five things hang on the Administrator role and everything else on nothing;
  no agent can be limited to a company; the portal reads none of the layer; a customer company
  cannot be added in the standard build. **W20.2 written and wrapped** (`docs/msp-research` at
  `3704867`; 577 lines). The lead spot-checked three quotes on the vendors' pages: Microsoft and
  Zendesk hold word for word; the Autotask sentence "time with no work type is treated as
  billable" is not on the page cited and is not relied on. ConnectWise, HaloPSA, Atera and
  Harvest are second-hand throughout.
- [ ] W20.3 — **Round six: the questions** — **AC:** one private page, the lead's wording and one
  recommendation per question, built from W20.1 and W20.2 and carrying W17.10.17's questions; the
  "Your changes" section; the store declared. Held like the others.
- [ ] W20.4+ — not written until his answers.

## Held — awaiting Phil's go-ahead

- **Blocked on the Mac, not on a decision (2026-12-12 15:30):** the screen has been locked with
  the display off since 13:33, so no Chrome gate or picture counts. Three branches wait on it,
  none merged, none pushed: `w21/menus` (W21.2 — source, rewritten maps and the `expect_eval`
  check committed; all Chrome gates and pictures owed), `w21/asset-link` (W21.10 — built and
  wrapped at `0fc3d6a`, tested `1a5dfe4`: smoke 3084, engines 452, build, search 275,
  portal-addresses 76, contrast 17/17, deletes 40, catalog-guards 38 read by the lead, all exit
  0; render, width, card, the click paths for portal / workspace / assets / service and the five
  after-pictures owed), `w21/journey` (W21.5 — findings committed at `7e62395`; every picture to
  be retaken). **What unblocks it:** Phil unlocks the Mac and leaves the display on for about
  two hours; the lead then messages `menus`, `journey` and `assetlink` to run what is owed.
  **Unblocked 2026-12-12 23:06** (he unlocked it; the lead holds `caffeinate -d -i` until about
  02:40). Since then: `w21/journey` retaken and its page published (next entry);
  `w21/asset-link` fully gated (W21.10's note); `w21/menus` still replaying its maps at 00:25.
  **Closed 2026-12-13 02:02:** `w21/menus` and `w21/journey` are merged and pushed at
  `f9a2f6e` (W21.2's note); only `w21/asset-link` still waits, on his `F1`, not on the Mac.
  The lead holds `caffeinate -d -i` until about 06:35 for `names`, `preview` and `importer`.
- **Round seven (questions page)** — **published 2026-12-13 05:32, private (`read: owner`),
  store declared:** `https://claude.ai/artifact/AtNXbxsQheVRvs9yv9EDm6`, slug
  `500e7274-3d72-4278-a2b9-4eb9e9bb1455`, version `1797161541-2bdd`, 35 files (index.html
  `2e96d0d95294`, 34 pictures); collections `responses` and `changes`; `responses` empty at
  publish. Read by the lead: the file check ("all held (final)": 15 ids in order, 43 of 43
  recommendation and reading sentences verbatim, six corrected passages, nothing pending) and
  the four-view capture ("all checks held": light and dark at 1280 and 390, no overflow, no
  page errors, nothing fetched from outside, lowest contrast 4.97); two light-1280 slices
  looked at. The page builder found three of the lead's sentences contradicted by a picture or
  the code (the import's statuses, where `S1`'s switch sits, what `S3`'s second picture shows);
  all three corrected in the wording (`e364def`) and the page rebuilt (only `index.html`
  changed). `S1`–`S4`'s pictures date from 12-12, before the menus went live, and the page
  says so. **Not checked:** nobody has opened the published page on claude.ai; saving cannot be
  tested locally. **Not to be sent onward.** Built 2026-12-13 05:20–05:31 — wording by the lead in
  `docs/design/2026-12-13-round-seven-questions.md`, fifteen items: `M1`–`M3` (W21.3, branch
  `w21/names`), `P1` (W21.4, `w21/preview`), `H1`–`H2` (W21.7 as built, and who may import),
  `D1` documents (W21.8), `D2` consumables (W21.9), `S1`–`S4` (round five's follow-ups and the
  builder's calls), `C1`–`C3` (the lead's readings of his `E1`, `A3`, `E5`). Agent `page7`
  builds it in `scratchpad/round7/page/`; the lead publishes it privately and records the URL
  here. **What it unblocks:** `M1`–`M3` and `P1` approved → those branches go to an integrator;
  `D1`/`D2` → W21.8 and W21.9 get acceptance criteria; `C2` → W21.6 is built.
- **The request-and-asset walkthrough (W21.5)** — published 2026-12-13 00:23, private (`read:
  owner`), store declared: `https://claude.ai/artifact/9RQTSgAjHHLuKJaCinGXwk`, slug
  `44316a3b-ee25-40ef-a7bb-2961006d6da7`, version `1797143159-b191` (republished 00:26 with
  three wording corrections the page builder flagged; only `index.html` changed, checks rerun
  and read, the store was empty), 38 files. Wording by the
  lead in `docs/design/2026-12-12-request-asset-journey-walkthrough.md`; page built by agent
  `journey` (`w21/journey` `30419e5`; build script and checks in `scratchpad/journey/`). Ids
  `F1` (put W21.10 on the demo) and `R1`–`R7`; collections `responses` and `changes`. Read by
  the lead: the file check ("all held": eight ids in order, 37 pictures all used, twenty
  sentences verbatim) and the four-view capture ("all checks held", no overflow, no page
  errors, clean power window); two slices looked at. **Not checked:** nobody has opened the
  published page on claude.ai; saving cannot be tested locally. **Not to be sent onward.**
  **What it unblocks:** `F1` → `w21/asset-link` goes to an integrator and is pushed when green;
  each approved `R` becomes a work item under E21 with acceptance criteria.

- **The round-six artifact — companies, time and access** (published 2026-12-12 10:55, private,
  store declared; wording by the lead in `docs/design/2026-12-12-round-six-questions.md`, page
  built by `review-page6`, its file check and four-view capture read by the lead, one slice
  looked at): 25 decisions — `C1`–`C5` what a company is, `T1`–`T5` time and money, `A1`–`A8`
  who may do what (`A7` is W17.10.15 as built, with pictures), `P1`–`P4` what a company has of
  its own, `O1`–`O3` repairs, what stays out, the order.
  `https://claude.ai/artifact/JpDg593oKBAQvmUE7s3THF`, slug
  `90431ff4-3c6a-4ea3-a424-530e3a07bb46`, version `1797094547-0c05`, 5 files. Collections
  `responses` (those 25 ids) and `changes`. The page agent corrected one of the lead's facts
  (`P3`: a contact does see the company's assets, as choices when raising a request); the lead
  corrected two sentences (`C2`, `A7`). **Not checked:** nobody has opened it on claude.ai; the
  `A7` pictures are light-theme only. **Not to be sent onward. Unblocks:** his answers, from
  which W20.4+ and W17.10.17's acceptance criteria are written.

- **The round-three design artifact — his round-two answers, built** (published 2026-12-11
  22:52, private, store declared; wording and pictures read by the lead): seven items on
  `design/after` — `P3` one-page portal, `P1` Back at the top left, `P2` cards hug their content,
  `D32` no price or timing in list rows **in both portals**, `D39` readers start with the
  content, `D36` a request in one line, `P4` catalog text is editable (verified in the running
  app, nothing needed adding). `https://claude.ai/artifact/DrH8ewfZTvK4xH55GgM5Qa`, slug
  `680f0ce2-58a0-47bb-88c8-924746751bd7`, 47 files. Collections `responses` (ids `P3`, `P1`,
  `P2`, `D32`, `D39`, `D36`, `P4`) and `changes`. Gates on code tip `9b620ae` (wrap `f1afa96`),
  read by the lead: smoke 3019, engines 280, build, render 49, card 26 / 0, width 19,
  portal-addresses 76, portal map 88 of 88. **Not checked:** nobody has opened it on claude.ai;
  the height animation (`P2`) cannot be shown in a still. **Unblocks:** his seven answers.
  **ANSWERED 2026-12-12 10:44: all seven approved, no notes, `changes` empty.** `design/after`
  (`f1afa96`) is cleared to merge. It is not merged alone: the four click paths D24 broke are
  repointed only on `w17/crud` (`0196a43`, `632eaac`), and crud waits on round four's `A1`–`A5`.
  The integrator takes it with the rest once round four is in; if round four is slow, it merges
  `design/after` first with those two test commits picked across.
- **The round-four design artifact — four proposals on four branches** (published 2026-12-11
  22:54, private, store declared; item wording by the lead, page built by `review-page`, its
  file check and two full-page screenshots read by the lead): thirteen items — `U1`–`U3` portal
  picture, logo, New portal, the refused upload (`w17/portal-home`); `N1`–`N2` Configuration and
  Administration as left-side menus, and two names to settle (`w17/admin-nav`, unfinished on
  purpose); `A1`–`A5` Assets create / edit / delete, the delete clean-up, the Models tab, and
  the question "tickets and people stay without a delete" (`w17/crud`); `T1`–`T3` the dark
  theme, its two text grays, the portal wash (`w17/dark-theme`).
  `https://claude.ai/artifact/MDJZxpuukjpMeP92PBQe8A`, slug
  `a3ae867a-2425-4d8d-a260-ce8438d65a0b`, 89 files. Collections `responses` (those ids) and
  `changes`. Page source only in scratch (`…/scratchpad/review-page/page4/`) and on the
  artifact. **Not checked:** nobody has opened it on claude.ai. **Unblocks:** his answers; `A5`
  decides whether batches two and three need a delete for tickets or people; `N1` decides
  whether `w17/admin-nav` is finished or dropped.
- **The round-five design artifact — create / edit / delete, batches two and three** (published
  2026-12-12 00:40, private, store declared; item wording by the lead, page built by
  `review-page5`, its file check and Chrome capture read by the lead): thirteen items on
  `w17/crud` (code `401d208`, wrap `20201f5`) — `E1`–`E5` ticket title and description, labels
  and tags, time entries, a role by hand, and **a sync now re-applies roles** (builder's
  decision); `L1`–`L3` managed lists, rename follows the word into rules, **all eight
  departments locked**; `I1` identity providers; `K1`–`K2` company details and **why no company
  can be deleted yet** (recommended: let a contact move); `Q1` draft proposals; `S1` a service's
  card. `https://claude.ai/artifact/9Vru7YbBQ95weh7Sui8ogZ`, slug
  `44d0af95-ecce-4d47-be37-11a531dff5d6`, 51 files. Collections `responses` (those ids) and
  `changes`. **Not checked:** nobody has opened it on claude.ai. **Unblocks:** his answers;
  `K2` approved means one more small work item (move a contact; delete a company once empty).
- **None of the three URLs is to be sent onward**, as with rounds one and two. At 00:41 on
  2026-12-12 the `responses` collections of rounds three and four were empty.
- **For the integrator, from the round-three wrap:** `.gitattributes` (`merge=union` on the two
  journals) and `docs/playbooks/agent-wrap.md` exist only on `main` — cut the integration branch
  from `main` and merge the proposal branches into it, or the journals will conflict. Two calls
  in `design/after`'s decisions entry not put to Phil as items: request-form rows inside a topic
  card keep their approval and queue chips in both portals (that is where a request is raised);
  a service category's text is edited in an Edit dialog from its list row, not on a card
  (W17.10.9's AC says "on that thing's card").

- **The round-two design artifact — customer views** (published 2026-12-11, private; changes and
  wording by the lead, built by `design-after`, pictures and gate outputs read by the lead; page
  content read in full): eighteen changes `D27`–`D44` on `design/after` (tip `b18a5ce`) across
  the portal's Service Catalog, Get Help, article, slideshow and request views, the agent's
  slideshow card and the new-person card, each with real before and after pictures in both
  themes; a "Home page customization" section with six pictures from `w17/portal-home` (tip
  `e857adb`) and two items, `H1` (as built) and `H2` (a question: Configuration's menu no longer
  fits — recommended, one dropdown when the entries do not fit); the checks; "Your changes".
  Store as on round one — collection `responses`, document ids `D27`…`D44`, `H1`, `H2`;
  collection `changes`. Read with the artifact `db_list` tool, slug
  `e5699115-a8eb-4d52-98ca-525dbb5d3867`. **Not checked:** nobody has opened it on claude.ai yet.
  Not cleared for sharing; the URL is not to be sent onward:
  `https://claude.ai/artifact/VL59Er3SKTA4Kcr45NcdDQ`
  **What it unblocks:** the merge. Once answered: rework and revert on the two branches, then
  one integrator merges `w17/portal-home` into `design/after` (both touch `Portal.jsx`), runs all
  seven gates including the replay on the merged tree, and only then merges to `main` and pushes.
  **Owed at that merge:** bump the store's schema version or otherwise reset saved demo data —
  `D40` replaced 57 slide picture addresses in the seed, and a browser that already saved demo
  data keeps the old `picsum.photos` addresses until it is reset.

- **The design before/after artifact** (published 2026-12-11, private; changes and wording by the
  lead, built by `design-after`, read in full by the lead before publishing): seven screens, each
  a real before and after picture in both themes, and the 26 changes `D1`–`D26` on branch
  `design/after` (`D24`–`D26` are Phil's own notes of 12-11, built and added the same day), each Approve / Change it / Not now with a note; a section on where the guideline
  collides with a standing rule (`D1` flat color and `D14` the portal's plain background go
  against "the v1 visual language is preserved"); the checks run; and the "Your changes" list.
  Saved to the artifact's store — collection `responses`, document id = `D1`…`D26`, `decision` =
  `approve` | `change` | `notnow`, `note`, `title`, `at`; collection `changes`, fields `n`, `text`,
  `at`, `edited`. Read both with the artifact `db_list` tool (slug
  `f4aecaf1-f577-4b87-8cce-f3d2ca4226fd`). Both collections were empty at publish. Its source is
  the artifact itself — the scratchpad copy does not survive a reboot. **Not checked:** nobody has
  opened it on claude.ai yet; the files and the store were confirmed from the server side only.
  Not cleared for sharing; the URL is not to be sent onward:
  `https://claude.ai/artifact/XDSVKbcEL39FZcdN1FVL92`
  **What it unblocks:** W19.16 — each approved `D` item is merged as a `W17.10.n` item through
  every gate including the replay; each "Change it" is reworked on the branch first; each
  "Not now" is reverted there. Nothing from `design/after` reaches `main` before his answers.
- **Three recommendations from E19 await his word** (2026-12-11): the repo's visibility (W19.6 —
  recommended: this demo stays public, the deployable product starts in a new private repo); the
  four tool sets from the Heitmann reel (W19.13 — recommended: install none); who owns and sells
  RelayHQ, the name as a trademark, insurance (W19.9).

- **The round-three questions artifact** (published 2026-12-07, private; wording by the lead, page
  built by `r3-questions`, read in full by the lead before publishing): what round three built
  against each of his round-two answers, how it was checked, and nineteen items that are his —
  sixteen choices made on his behalf (`P1`–`P5` people who have left, `N1`–`N3` the pop-up, comments
  and notes, `F1`–`F4` custom fields, `R1`–`R4` renewals), each Approve / Change it / Not now with
  a note, and three yes/no items: `H1` remove round three's ~26 merged worktrees and branches, `H2`
  pin the build tool's version (W17.14), `H3` he is starting his UI/UX evaluation on this build.
  Plus the "Your changes" list. Saved to the artifact's store — collection `responses`, document
  id = the question id, `decision` = `approve` | `change` | `notnow` (`yes` | `no` for `H1`–`H3`),
  `note`, `title`, `at`; collection `changes`, fields `n`, `text`, `at`, `edited`. Read both with
  `ArtifactData`. Both collections were empty at publish. Not cleared for sharing; the URL is not
  to be sent onward: `https://claude.ai/artifact/Smwa3FxWJfyYPNFaDC1NmL`
  **What it unblocks:** each "Change it" becomes a W17 build item; `H1` yes → remove the worktrees
  by the safe procedure (clean tree, tip an ancestor of `main`, never forced); `H2` yes → W17.14;
  `H3` → W17.10 and, after it, E18. Everything unanswered stays as built. Nothing in E18 (Azure)
  starts before his UI/UX evaluation is in (his sequence, 2026-12-04).

- **The round-three options artifact** (2026-12-04, private, built for Phil at his request — "Create
  an artifact for A1 and U2 for me to review options"): three ways a renewal decision could work
  (R1) and three smaller renewal choices (R2–R4); seven custom-field choices (F1–F7); and the "Your
  changes" list. Each item has one button per option plus "Something else"; the answer is saved to
  the artifact's store — collection `responses`, document id `R1`…`R4`, `F1`…`F7`, `decision`
  holding the option's letter (`A`, `B`, `C` or `else`) — and free-text changes to collection
  `changes`. Read both with `ArtifactData`. Not cleared for sharing; the URL is not to be sent
  onward: `https://claude.ai/artifact/D2AhEGavz1Bkf4iypLt52q`
  Drafted by `r3-options` (research note on branch `r3/options`, `e8c4092`); the lead reviewed the
  wording and replaced day-and-week estimates with relative sizes before publishing.
  **What it unblocks:** W17.7 and W17.8 — each pick becomes a build item with an acceptance check.

- **The round-two questions artifact** (2026-11-28, private, built for Phil at his standing request
  — "create another artifact that lists them exactly as we have here"): what round two built, how
  it was verified, and 17 decisions that are his — `U1`–`U6` Users and identity sync, `N1`–`N3`
  notes and names, `A1` the renewal task, `L1`–`L4` the landing page, `T1` the top bar, `H1`
  removing the build worktrees, `H2` whether a replay miss should stop a deploy (17 with H2, added
  after the first publish). Each is answerable Approve / Change it / Not now with a note, saved
  to the artifact's own store (collection `responses`, document id = the question id). Read them
  with the `ArtifactData` tool at the start of the next session. Not cleared for sharing; the URL
  is not to be sent onward: `https://claude.ai/artifact/R6W2eiYZL8e2wK6oLaT9EK`
  **What it unblocks:** W16.18 (U6 — approve means build it next), W16.20 (U5), clearing the landing
  page for sharing (L4), removing `~/Developer/relayhq-wt/` (H1). Everything unanswered stays as
  built.
  **Added 2026-12-04 at Phil's request — a "Your changes" list at the bottom of the same page**
  (artifact version 4): free-text entries for anything no question covers, each added with a
  button, editable and removable. They are saved to a second collection, **`changes`** (one
  document per entry: `n` — shown as `C1`, `C2`… — `text`, `at`, `edited`). Read `changes` together
  with `responses`; an entry there is an instruction from Phil with the same standing as a "Change
  it" note. The page's source is the artifact itself (`Artifact` read, then `path: "index.html"`) —
  the scratchpad copy does not survive a reboot.
  **Answered in full 2026-12-04** (all 17; `docs/decisions.md`), and the worktrees are removed
  (H1). The page stays held only in the sense that its URL is not to be sent onward. Phil is
  sending his own change list in chat, not through the page's list, and wants the "Your changes"
  section kept on every later questions page. What follows from his answers is E17.

- **The phase 3 questions artifact** (2026-11-28, private, built for Phil at his request): what was
  built, how it was verified, and 47 decisions the build agents made that are his — each answerable
  Approve / Change it / Not now with a note, saved to the artifact's own store (collection
  `responses`, document ids `X1`…, `WS1`…, `PR1`…). Read them with the `ArtifactData` tool at the
  start of the next session. Not cleared for sharing; the URL is not to be sent onward:
  `https://claude.ai/artifact/YGEfTBRZb4oT6uX2KFXUWp`
  **What it unblocks:** anything answered "Change it"; everything unanswered stays as built.
  **Answered 2026-11-28:** 44 approved, three changed (X2, X5, AS1), X6 extended to the landing
  page (`docs/decisions.md` 2026-11-28). All four are built — W16.14–W16.17. It blocks nothing now.

- **The navigation review artifact** (2026-11-27, private, built for Phil at his request). **Answered
  2026-11-27: Approve on all thirteen recommendations, the twelve-row module map and the build
  order** (`docs/decisions.md` 2026-11-28; his answers are in the artifact's own store, collection
  `responses`). It no longer blocks E16. Still not cleared for sharing; the URL is not to be sent
  onward: `https://claude.ai/artifact/Ua2eNVrheDKn1B6JkTaRwb`
  The repo copy of the content is `docs/design/2026-11-27-navigation-audit.md`.
- **Round two is pushed and live** (2026-11-28 13:33, `4537464`): Users and identity sync, names as
  links, notes that wait for Save, the renewal task, and the rewritten landing pitch. GitHub's runner
  passed all six gates before deploying, and the live site was checked afterwards (worklog, same
  date). The pitch is still **not cleared for sharing** (question L4).
- **Phase 3 is pushed and live** (2026-11-28, `0e8782e`): `https://pbueschel.github.io/relayhq/` —
  the app at `#/workspace`, the customer portal at `#/portal/support`. GitHub's runner passed all six
  gates before deploying. This closes the gap that had left everything since `10e6b92` (2026-08-26)
  off GitHub. The landing pitch on the empty hash route went out in the same deploy, as it always
  does, and is still **not cleared for sharing** (below).

- **The mockup artifact** (private, 20 screens + 6 lifecycle plans) is built and shared with Phil in
  this session only. It is not cleared for wider sharing and its URL should not be sent onward:
  `https://claude.ai/code/artifact/12949b78-e9e0-41f9-81e3-846079e11a93`

- **The journey-layer and walkthrough artifacts** (2026-08-24/25, private, built for Phil). Same
  standing as the mockup deck: shared with Phil, **not cleared for wider sharing, URLs not to be
  sent onward.**
  The repo copies in `docs/design/journeys/` are the authoritative versions; these are readable
  presentations of them.
  - Journey Map — coverage matrix, joins, the two ranked backlogs:
    `https://claude.ai/code/artifact/c042c7ee-2318-4f79-914b-c23fad0f9421`
  - Forty-Eight Journeys — the journey set, browsable by cluster:
    `https://claude.ai/code/artifact/5a51aaed-74b3-4737-806f-286da0f6e577`
  - Epic E13 — Work Items — the plan.md proposal with acceptance criteria:
    `https://claude.ai/code/artifact/99fb1bbe-fddb-489a-a107-8306a4d69c66`
  - Journeys and Their Screens — the join: every step, and the screen it lands on:
    `https://claude.ai/code/artifact/efe242cd-2fba-45b3-8829-b9fc31120da2`
  - **Journey Walkthroughs** — all 48 journeys walked step by step with every screen drawn.
    The one to review: `https://claude.ai/code/artifact/419179d2-185a-498a-add7-3215723c3a24`
  - CRM / Client space and multi-company mode — the brief:
    `https://claude.ai/code/artifact/11b9e0d7-6092-4b42-bbea-cf7b6f5f032b`
- **Closed 2026-11-28** (`docs/decisions.md` 2026-11-28): the hue for a `class` tier — the tier is
  withdrawn — and "Library" as the name of the merged module, confirmed.

- **v2 IS LIVE AND WAS DEMOED.** `https://pbueschel.github.io/relayhq/v2/` — Phil asked for it and
  pushed it himself, so the deployment is authorised. v1 stays at `/relayhq/` from the same build.
  **The v2 URL is not held.** What remains held is the *pitch* on the empty hash route, unchanged.

- **The landing page** (`https://pbueschel.github.io/relayhq/`) is built, live and passing gates,
  but **not cleared for sharing**. Phil's framing was "before we share this out to anyone" — he has
  reviewed it and asked for changes, but has not given go. Do not send the link onward without his
  explicit word. (The app itself was authorised for Pages on 2026-08-16; it is the *pitch* that is
  held, and it sits at the same URL.)
- **One open question for Phil, not a blocker:** whether the portal's argument panel should come back
  (removed 2026-08-17 and open since; the decisions entry of that day called it one revert away,
  which has not been re-checked).
- **Asked 2026-11-28, not answered:** whether the Service Catalog door should regain a view of the
  requester's work (open since 2026-08-17). The portal spec proposed deleting the Service Catalog tab
  instead (2026-08-25, Rule 5); no journal records Phil confirming that, and the module map he
  approved on 2026-11-27 keeps Service Catalog as a portal menu entry beside My requests.
  Recommended reading, for him to confirm: closed by the module map — the requester's work has its
  own entry. The record cleanup's other three questions — the ticket card's atoms, where the repo
  lives, styleguide rule 11 — are in `docs/design/nav-audit/record-cleanup.md` §9, also unanswered.
- **The landing page's hand-drawn screenshots are now out of date** (`Landing.jsx`, the three `<Shot>`
  mockups at ~363 / ~423 / ~538). They are static markup, not real components, so the E10 header rework
  could not move them — and nothing compares them to the app. They now depict a header and a list
  alignment the product no longer has. Redrawing them is itself an outward-facing change to a held
  deliverable: build it, then stop and show Phil.

## Done

- Design system, architecture, engines and verification gates (E1–E4).
- Repo created at `github.com/pbueschel/relayhq`, Pages live at
  **https://pbueschel.github.io/relayhq/**, CI green.
- Design refinement pass from Phil's live review, 2026-08-17 (E8) — gradients, header, portal
  rebuild, service catalog, approvals fix, catalog content, landing page.
