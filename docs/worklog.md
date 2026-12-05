# Worklog — RelayHQ

Append-only. Newest last.

---

## 2026-08-16 — Founding session: v1 prototype → design system → thirteen modules → live

**Where this started.** Phil's `customer-service-tool (4).jsx` — a 7,498-line single-file React
prototype — plus a hand-off brief. The ask: analyse it, fill the gaps against market research,
build a design system around the existing look, use that system to build out the rest, and publish
to GitHub Pages the way PostParade was.

**Two clarifications arrived mid-session and both changed the work:**
1. The product is **RelayHQ**, not ServiceHub.
2. RelayHQ is not ITSM-only. It is also an **external customer service platform** and a **training
   platform** — knowledge base items stitch into classes that teach a job function completely.

The second reframing landed after the first research workflow was already running, so a second
workflow was launched to cover external CS and LMS/customer-education rather than retro-fitting
ITSM findings onto a different product.

### What was built

**Design system first**, as asked, extracted from v1's visual language rather than redesigned:
- `scripts/gen-accents.js` emits `src/ds/accents.js` — 18 hues × 12 roles, every Tailwind class a
  literal string.
- Surface tokens, a 30-entry entity colour registry, shared status/priority, frozen density
  constants, layout constants.
- Primitives / forms / overlays / navigation, all at module scope.
- A living styleguide at `#/design` that renders the real components, so it cannot drift.

**Architecture.** External store with per-slice subscriptions; hash routing; lazy views;
`localStorage` persistence with the seed as an immutable fallback.

**Engines.** `lib/conditions.js` (typed operators, nested all/any groups, `explain()` traces) and
`lib/approvals.js` (ordered stages, all/any/quorum, dynamic approvers, timeout escalation).
99 assertions, passing on the first run.

**Thirteen modules** built in parallel against the design-system contract, each with its own seed
slice, then independently reviewed for conformance. ~10,600 lines of seed data.

**Verification.** 389 smoke checks (content guards + DS invariants + referential integrity +
Rule 0), 99 engine assertions, and a headless-Chrome render check over all 14 routes. All wired
into CI ahead of deploy.

### What went wrong, and what it cost

- **The repo name was taken.** `~/Documents/GitHub/relayhq` held an abandoned Bun/Elysia/SQLite
  RelayHQ from February. Phil confirmed it was dead; moved to `~/.Trash/relayhq-abandoned-2026-08-16`
  rather than `rm -rf`, since it was untracked and had no other copy.
- **`~/Documents` is iCloud-synced**, which is why that move took minutes rather than seconds. Built
  in the scratchpad on local disk instead and cloned into place at the end.
- **The render gate was flaky and both causes were mine.** The readiness signal used a double nested
  `requestAnimationFrame`; under Chrome's headless virtual-time mode a static page produces exactly
  one frame, so the inner callback never ran. Busier routes produced a second frame and masked it,
  which is why failures moved between runs. Fixed to one frame plus a timeout, added retry for
  genuinely transient failures, and disabled Chrome's background networking (its component-update
  fetches were printing SSL errors that read as page failures).
- **One research sub-agent read the trashed repo** instead of the live one and wrote its critique
  against a schema we had already fixed. The synthesis agent caught it and corrected the framing.
- **The ITSM synthesis wrote to a stray path** (`~/Documents/GitHub/RelayHQ/`) because of the session
  cwd at launch time. Recovered into the repo, verified identical, stray removed.

### Decisions worth remembering

Recorded in full in `docs/decisions.md`. The load-bearing ones:

- **Knowledge and subforms are top-level collections**, referenced by id. This is what makes the
  training layer possible rather than bolted on — a nested article cannot be a lesson in two courses
  and a help topic under two catalog items at once.
- **The honest claim is "the article is the lesson's *body*, and the wrapper is thin"** — not "the
  KB becomes a course". Research tested the thesis against DITA and the LMS market: the architecture
  buys distribution across surfaces for free and buys no pedagogy. So a Lesson is a placement with
  no body field, and the teaching voice lives on the placement.
- **No borrowed deflection statistic, ever.** Four research passes found no disinterested source;
  published figures run 5–80%, all vendor self-reported. RelayHQ measures its own and calls it
  **assisted resolution**, with the caveat printed on screen.
- **`format: 'guide'` kept** rather than renamed to `'slides'` — a recommendation explicitly
  declined and recorded, because "guide" names no container here and it is Phil's own word.

### State at end of session

- Live: **https://pbueschel.github.io/relayhq/** — CI green, all gates running before deploy.
- Both research syntheses committed: 2,366 lines across ten dimensions, each independently
  fact-checked.
- Nothing is Held. Phil authorised the Pages deployment in the original request.

### Where the next session should start

1. Read `plan.md` and `docs/decisions.md`.
2. The two research documents contain more "must" recommendations than were built. The ITSM
   synthesis §4 has a 66-step dependency-aware build order; the CS/training synthesis §5 has a
   priority table. Neither has been fully worked through — that is the obvious next queue.
3. Specific items already identified and not yet built: `LessonRecord` keyed by `knowledgeId` with
   `source: 'course' | 'deflection' | 'agent_context'` (deflection reading counts toward training —
   the mechanic no competitor can copy), the catalog-derived **coverage matrix** and "generate
   starter curriculum" screen, approval delegation surfaced in more places, and moving
   `prerequisiteIds` off the atom onto the lesson placement.

---

## 2026-08-17 — Design feedback session: gradients restored, header unified, portal rebuilt twice, landing page

Everything this session came from Phil looking at the live site and reacting. No new epics were
invented; the work was making what exists correct.

### Changed

**Gradients restored as a first-class token role** (`src/ds/tokens.js`). The founding build had
flattened v1's gradient treatment to a plain off-white. Added `MODULE_GRADIENT` / `moduleGradient()`,
`TINT` / `tint()`, `HEAD_WASH` / `headWash()` and swept every module onto them. Shown to Phil as a
Claude artifact before implementing.

**Header architecture** (`src/ds/header.jsx`, new). Four mixed-size bands → two bands plus a filter
tray. `ModuleHeader`, `ScopedSearch`, `FilterToggle`, `FilterTray`, `MultiSelectFilter`,
`useHeaderFilters`. Filters became multi-select and display their values with per-option counts; the
old filter box became a scoped in-page search. Applied to every module. Two artifacts were used to
agree the design before code.

**Portal rebuilt, twice** (`src/views/Portal.jsx`, ~3,900 lines).
- First pass: SaaS landing shape with two explicit front doors — **Get Help** ("something is wrong")
  and **Service Catalog** ("I want something").
- Second pass, on Phil's note that full-page navigation was jarring: the entire drill now happens
  inside a contained card (`LeafCard`, `createPortal`, fixed overlay). The page never moves.
- Long-pill option rows restored over stacked pills; the Stories guide viewer reverted to the
  original style with **no timer** — the reader pages themselves.
- Knowledge rows in the drill now open the atom (they were dead).
- "Most requested" removed in favour of `OpenWork` — the requester's pending approvals and open
  tickets. See `docs/decisions.md`.

**The service catalog became its own record type.** `serviceCategories` + `serviceItems`, separate
from the Get Help `catalog` tree, with `grantsAccess` on the item. Documented in
`src/store/schema.js`.

**Catalog content reworked to fault voice.** 7 products / 33 subcategories / 193 items. New
`Application & Software` product. "Not listed" as the last item of every subcategory and last
subcategory of every product.

**Landing page** (`src/views/Landing.jsx`, new) on the empty hash route. Three directions were
proposed as an artifact, Phil picked one and then asked to blend all three; the final shape is his
brief verbatim — rotating audience word ("Customer · HR · IT · Finance · Everything") over
"Service Management", then the portal view, then a walkthrough of queues, knowledge/training and
automations. Every number is computed from the seed. The rotation runs once, settles on
"Everything", and is skipped under `prefers-reduced-motion`.

### Bugs found and fixed

- **13 of 14 service approvals never fired.** Three causes: forked intake copies meant policies
  keying on canonical subform ids never matched; spend policies compared a MONTHLY figure against an
  annual threshold; `pol-access-grant` required a form field most access intakes do not have. Fixed
  with `annualCost()` in `lib/servicerequest.js`, `grantsAccess` moved onto the ITEM, a restructured
  policy — and a smoke guard so it cannot regress. Now 15/15.
- **A hole in the interpolated-class guard.** I wrote `'group-hover:' + c.fg` and smoke passed.
  Scanning found a second instance in `ds/nav.jsx` that had never rendered. Guard widened to catch
  concatenated variant prefixes as well as template interpolation.
- **34 asset `catalogItemIds` pointed at PRODUCT ids** — resolvable, so no dangling error, but the
  links were invisible. Fixed, plus a guard that the id must resolve to an ITEM.
- **`max-w-[18ch]` on the landing h1** with font-size set on its children: `ch` resolved against the
  inherited 16px, clamping the headline to ~144px. Removed the constraint.
- **`container-type: inline-size` CONTAINS the inline axis**, so a lens bar could not size itself to
  its own contents. Added an `inline` mode that does.
- **A GitHub Pages 503** failed the deploy of the landing-hero commit (and the rerun API). Not code;
  the next push carried it forward and is live.

### Verification

smoke **414 passed** · `bun run build` clean · `bun test/render-check.js` **15/15 routes** ·
Actions green · **https://pbueschel.github.io/relayhq/** returns 200.

### Next

Work through the omissions the catalog rework left behind, in this order:
1. `src/store/seed/forms.js` needs a general "this application is broken" subform — roughly 90 of
   the new catalog items currently carry neither a knowledge atom nor an intake form, so they drill
   to a dead end.
2. `PRODUCT_ICON` in `src/views/Portal.jsx` has no entry for `cat-p-applications`, so that product
   renders the generic Folder glyph.
3. Then the founding session's queue: `LessonRecord` with `source: 'course' | 'deflection' |
   'agent_context'`, the catalog-derived coverage matrix, and moving `prerequisiteIds` off the atom
   onto the lesson placement.

### Held

**The landing page is built and live at the URL, but not cleared for sharing.** Phil's framing was
"before we share this out to anyone" — he has seen it and asked for changes, but has not said go.
Do not send the link onward without his explicit word.

### Addendum — design artifacts shown to Phil this session

Three designs were put in front of Phil as Claude artifacts before any of them was implemented.
Recording the URLs because the decisions above reference "shown as an artifact" and a future
session would otherwise have no way back to what he actually approved.

- **Gradient restoration** — v1's gradient treatment reapplied to the current build:
  https://claude.ai/code/artifact/d971e55c-0db4-43a2-a770-6a0607770bac
- **Header architecture** — the options for the module top-bar, including Option B-2 with
  multi-select dropdowns and an in-page search, which is what shipped:
  https://claude.ai/code/artifact/9d7a8cc8-bafd-4cd7-84e4-d2ed9e932aa5
- **Landing page directions** — three directions; Phil picked option 2, then asked to blend all
  three, then specified the rotating-audience headline himself:
  https://claude.ai/code/artifact/d8a48de0-ec60-4d90-b1c8-972154cf87b2

**The working pattern worth keeping:** every visual change this session went artifact → Phil's
reaction → implementation. None of the three was built as specced; each got a correction that only
surfaced because he had something concrete to react to. Propose visually before writing the view.

---

## 2026-08-17 (second session) — The header stopped moving, and the gates learned to see it

Phil resized the browser window, watched the module top bar change shape, and said so. Everything
below came out of that one observation.

### Changed

**`ModuleHeader` is two bands of fixed height that never wrap** (`src/ds/header.jsx`, rewritten).

- ROW 1 — `h-[52px]`, a three-column grid: identity left, the view control (lens / SubTabs) CENTRED,
  `actions` + `primary` right. Phil chose this arrangement from three options and then moved the New
  button from the left of the row to the right.
- ROW 2 — `h-[44px]`, the new `FilterBar`: the scoped search, then the filters, then `Clear all`.
- The old `tools` and `tray` props are GONE, along with `FilterToggle` and `FilterTray`.

Row 1 is a grid, not a flex row with spacers, for a specific reason: a spacer centres against whatever
flanks it, so the lens would have slid sideways every time the subtitle changed length — the same bug
in a quieter form. Equal `minmax(0,1fr)` tracks hold the centre still.

**All 32 call sites across 14 views migrated in one pass**, eleven of them by parallel subagents
working one file each. `PoliciesTab` and `SlaTab` in BusinessRules have a search but no filters, so
they render a `FilterBar` carrying only the search rather than dropping to one band — flagged by the
agent as a deliberate deviation and kept.

**`SubTabs` gained an `inline` variant** (`src/ds/nav.jsx`) at `CONTROL_H` that shrinks by scrolling,
copying `ViewSwitcher`'s existing precedent.

**`PageBody` now aligns left by default**, with `align="centre"` kept for reading surfaces. No view
currently needs the centred variant — the article and lesson prose is already capped at `max-w-2xl`
internally, so it reads correctly inside a left-aligned column. Assets moved to one width cap across
all five tabs.

**Workspace groups by due date by default** (`src/views/Workspace.jsx`). Grouping is now its own state
(`groupBy`) instead of being derived from the lens, with a `GroupByToggle` on the filter bar preserving
the by-type view. `sortItems` already ordered rows overdue-first by due date inside every section, so
only the section boundaries changed.

**The living styleguide changed in the same commit** (`src/views/DesignSystem.jsx`): the header banner
rewritten, the two header demos migrated, the `FilterToggle` demo replaced with a `FilterBar` demo, and
standing rule 8 reversed from "Centre the content, cap the width" to "Cap the width, align it left".

### Bugs found and fixed

- **The header re-wrapped without the window moving.** The reflow trigger was never the tools cluster —
  it was the SUBTITLE. `truncate` implies `white-space: nowrap`, so flexbox breaks lines against the
  full untruncated string, and `subsetLabel()` swaps a ~289px resting label for a ~68px one the moment a
  filter is set. Typing in the search could unwrap the header; clearing it could wrap it back.
- **Assets clipped its own Compliance tab.** `SubTabs` had no `min-w-0` and no overflow, so it was a
  ~641px hard floor; below roughly a 938px viewport `main`'s `overflow-hidden` cut the last tab off with
  nothing to say it had gone.
- **`Clear all` scrolled out of reach.** First cut put the whole filter row in one scroll container, so
  at 1100px a filtered list had no visible way to unfilter it. `Clear all` is now pinned outside the
  scrolling region.
- **`width-check` measured only half the header.** Finding the band by walking up from the `<h2>` stops
  at the first full-width ancestor, which is row 1 — the gate reported a constant 52px and would have
  passed a filter bar that wrapped. `ModuleHeader` now carries `data-module-header` as an explicit hook.
- **CI ran a gate CLAUDE.md did not list.** `bun test/engines.js` has always run in the workflow; the
  documented gate list omitted it, so every local "gates pass" was one gate short.

### Verification

smoke **503 passed** (was 414; +76 assertions incl. header conformance) · engines **99 passed** ·
`bun run build` clean · `bun test/render-check.js` **15/15 routes** · `bun test/width-check.js`
**4 routes at 97px / 2 control rows, unchanged across 1024–1728px**.

The new gate was verified by REINSTATING the old wrapping header: it fails with exit code 1 and prints
the real symptom (`1024:148px/3r  1280:101px/2r`). A gate that has never failed is not a gate.

### Next

Start E9 at **W9.0**, not W9.1. The whole `Application & Software` product (44 items) is unreachable in
the portal because no FORM lists `cat-p-applications` in `productIds`, and `Portal.jsx:618` scopes the
help tree to that array. Add `P_APPLICATIONS` to `src/store/seed/ids.js`, list it on `form-employee-help`,
and add a smoke guard that every root product is reachable from at least one published form. W9.1 and
W9.2 are both moot until that lands — the icon cannot render on a product that never renders.

### Held/blocked

- The landing page is still HELD for sharing.
- **New:** the landing page's three hand-drawn `<Shot>` mockups now depict a header and list alignment
  the product no longer has. Redrawing them is a change to a held outward-facing deliverable — build,
  then stop and show Phil.

---

## 2026-08-17 (third session) — The explainer copy came out, and the portal home became the requester's own

Phil, looking at the live portal: the resolve prompt should ride the footer bar, the card header repeats
itself, the browse grid should be his own work instead — and, the instruction that governed the rest,
"remove the explainer fluff from the entire site. it's causing us to not accurately display our boxes at
their chosen sizes."

### Changed

**The portal card, three fixes** (`src/views/Portal.jsx`).
- "Did this resolve your issue?" now rides the footer bar beside Back. `ResolvePrompt` deleted, and with
  it the `cardNote` line ("Nothing here submits until you choose a form.") which was pure demo narration.
- The card header printed the same two facts three times — eyebrow, title, subtitle, then a trail whose
  last crumb WAS the title and whose second-to-last WAS the subtitle. The trail now stops one short of
  where you are, and only the door screen keeps a subtitle, because its question appears nowhere else.
- The browse grid under the hero is gone, replaced by `MyWork`: every approval waiting on the requester,
  every open request, every closed one. `myApprovals` lost its `.slice(0, 3)` and `openTickets` its
  `.slice(0, 4)` — a teaser above a full list is the same rows twice, so the hero's `OpenWork` panel came
  out of BOTH doors and `BrowseGrid` went with it. Discovery is unharmed: both front doors already open
  the same product drill inside the card, so the grid was a third route to a two-route place.

**629 pieces of on-screen copy removed across 14 views** — 1,958 lines deleted against 658 added, by one
subagent per file working to a fixed keep/remove test: copy that reports a real current state or tells you
what to do next stays and gets trimmed to the fact; copy that teaches the model, justifies a design
decision or references the demo goes. Biggest cuts: Changes 75, Portal 72, BusinessRules 59, Assets 51.

**The portal's argument panel is gone** — `WhyPanel` and `computeFacts`, roughly 900 lines. It was a panel
whose whole job was to argue for the category→subcategory→item model, which is the definition of the thing
being removed. It is a named deliverable (W5.13), so it is called out here rather than left to be noticed.

### Deliberately kept

The living styleguide (`DesignSystem.jsx`) and the landing page (`Landing.jsx`) were excluded from the
sweep. The styleguide's explanatory text IS its content, and the landing page's prose is the pitch, not
fluff — and it is HELD.

### Bugs found and fixed

- **Self-inflicted, worth recording.** The script that removed `OpenWork` and `BrowseGrid` matched the
  first `{` after the function name — which is the opening brace of the DESTRUCTURED PARAMETER LIST, not
  the body. It cut both signatures and orphaned both bodies, producing `Unexpected )`. Caught by a
  Bun.Transpiler parse sweep over every view, repaired, and `PortalHero`'s doc comment (taken by the
  repair) rewritten. Brace-match a function body from the brace AFTER the parameter list closes.
- `RequestRow` was being handed a `blocked` prop it did not accept, silently losing the "waiting on an
  approval" signal that `OpenWork` used to show. Wired through.

### Verification

smoke **503 passed** · engines **99 passed** · `bun run build` clean · `bun test/render-check.js`
**15/15 routes** · `bun test/width-check.js` **4 routes at 97px / 2 control rows across 1024–1728px**.
Portal bundle 108.7 kB → 84.4 kB.

### Next

Two judgement calls are waiting on Phil rather than on code:
1. Whether the portal's **argument panel** should come back. It is one `git revert` of this commit's
   Portal hunk away; nothing else depends on it.
2. Whether the **Service Catalog** door should regain a view of the requester's work. Its hero panel was
   removed for symmetry with Get Help, so that tab now shows none — My requests is one click away.

Then E9, starting at **W9.0** (wire `cat-p-applications` to a form), not W9.1.

### Held/blocked

- The landing page is still HELD for sharing, and its three hand-drawn `<Shot>` mockups are now further
  out of date: they depict the old header, the old alignment AND the old portal home.

## 2026-08-23 — Twenty mockup screens, six lifecycle plans, and eight verified bugs

- **Changed:** No `src/` changes. Design work only, all of it landed in `docs/design/`:
  `2026-08-23-mockups.md` (the 20 drawn screens and what each argues), `2026-08-23-lifecycle-plans.md`
  (six product areas: stages, owners, done-means, what is broken today), `specs/2026-08-23-*.md`
  (42 screen specs — 6 catalog + 36 across the other six areas), `2026-08-23-critiques.md`
  (two adversarial reviewers over the set). `plan.md` gains **E12** (the mockup direction, nothing
  built) and **W9.7–W9.12** (bugs measured and verified against the seed this session), and W9.0 is
  checked off with its missing gate split out as W9.7. W9.1's item count corrected from 29 to 44.
- **Next:** Draw the 12 screens the coherence critic ranked, in its order, starting with
  *One atom, three surfaces* (`docs/design/specs/2026-08-23-itil.md`, screen 3) — it draws Rule 0 as
  geometry and is the one screen the reviewer said should survive if only one did. Before any of it
  is **built**, land W12.7: the shared DS components (`NodeCard`, `ReadinessStrip`, `AttachDrawer`,
  `DeltaPanel`, `SelectionBar`, `TraceRail`) exist in no form today and every area's spec assumes them.
- **Held/blocked:** The mockup artifact is private to Phil and not cleared for sharing — URL in
  plan.md's Held section, do not send it onward. Two naming questions open: the `class` tier's hue
  (`slate` proposed; all 18 hues are now doubled at least once) and "Library" as the merged
  Knowledge + Learning module name.

---

## 2026-08-23/24 — The user-journey layer: 48 journeys, a ranked backlog, and eleven corrections

**What this was.** The third layer of the design record. The repo had lifecycle plans (what stages
a *thing* passes through) and 42 screen specs (what is on *one screen*); this adds journeys — what
**one named person** does, **across modules**, to get **one thing** done. Journeys are where the
joins between modules are proved or found missing, which was the coherence critic's standing
objection to the lifecycle sets.

- **Changed:**
  - `docs/design/journeys/` — nine new files. Eight cluster files (A–H) carrying **48 journeys,
    370 steps, 8 TRIPLEs, 469 BREAKS bullets**, plus `2026-08-23-journey-map.md` — the coverage
    matrix, the joins, and **the ranked build backlog**, which is the point of the exercise.
  - `plan.md` — new **E13** (16 work items with acceptance criteria, ordered by how many of the 48
    journeys hit each). Three existing items corrected in place: **W9.1**'s breakdown, **W9.11**'s
    premise, **W12.9**'s count. Three artifacts added to **Held**.
  - `docs/playbooks/user-journeys.md` — the persona table corrected (it had three roles wrong, and
    eight agents would have inherited them), and the cost/method notes rewritten from what actually
    happened.
  - No `src/` change. `bun test/smoke.js` 842 passed, `bun test/engines.js` 99 passed.

- **The headline finding.** **95 of 370 steps (25.7%) pass through a screen that does not exist**,
  and they concentrate on one surface: the Portal's three highest-volume forms carry **2,282
  submissions a month** (`src/store/seed/forms.js:623`, `:641`, `:657`) and the Portal appears in
  **none of the 20 drawn screens and none of the 42 screen specs**. That is W13.1.

- **Method that worked, and should be repeated.** Measure first in its own pass (7 agents, 1.31M
  tokens) and write the numbers to a shared file every author then quotes verbatim — that is what
  kept 48 journeys arithmetically consistent. Dedup the BREAKS by **primary `file:line` citation**,
  not by name: it is objective, it needs no judgement, and it collapsed 469 bullets to **369
  distinct defects** with 47 found by more than one cluster. Compute the coverage matrix from the
  `MODULE` lines themselves, never from the authors' own coverage tables.

- **Both critics were right again, as the playbook predicted.** Reviewer 1 `ship-with-changes`
  (11 blocking, 18 bad cites), Reviewer 2 `rework` (13 blocking). Their top four findings were one
  problem: eight parallel authors named one defect up to five ways, filed 22 module pairs in
  contradictory join buckets, and used three definitions of "LEFT". Reviewer 1 also **defended a
  spec against a false finding** — cluster A had reported the catalog specs as self-contradicting on
  44/43/47, and all three are correct for their own scope. That finding was withdrawn rather than
  shipped.

- **Next:** Build **W13.1 — draw the Portal**. Seven screens (door, drill, address card, intake,
  receipt, my-requests, Academy), each with a spec in `docs/design/specs/` and a drawn screen. It is
  first because it is the cause of most of the 95 undrawn steps and it is the busiest surface in the
  product. Read `docs/design/journeys/2026-08-23-journey-map.md` §1 and §5 first, then cluster A
  (`2026-08-23-raise-and-resolve.md`), whose every Portal step is currently `SCREEN NONE`.

- **Held/blocked:** Three new artifacts (Journey Map, Forty-Eight Journeys, Epic E13 Work Items),
  private to Phil, **URLs in plan.md's Held section — do not send onward**, same standing as the
  mockup deck. Two journeys the set still needs and nobody wrote, both assigned in W13.15: the
  **approver's** journey (on the one engine that runs on real records) and the **notification**
  (the join that would reach every person, absent because no notification record exists — 9 seeded
  rule actions are `notify` with nothing to write to).

- **Cost, for the next estimate:** ~7.5M subagent tokens over 4 workflow invocations against a 2–3M
  budget. Most of the overrun was re-running work lost to API 529s, not extra scope. Two whole
  phases died mid-run and one `resumeFromRunId` lost agents that had already succeeded. What made
  that survivable: **agents wrote their files to disk rather than returning them**, so nothing had
  to be regenerated. Budget 4M for a clean run.

## 2026-08-25/26 — The v2 round's gate and seam pass: the last three-panel record page, and four collapsed duplicates

Eight agents built the multi-company round in parallel (companies + grants, workspace + time,
portal card, proposals + shelf, catalog push-down, estate, projects). This entry covers the closing
pass that ran every gate, hunted the seams that only appear once the parallel work is combined, and
walked the demo in headless Chrome.

**All six gates green, in the order CLAUDE.md sets:** `smoke 2035 passed` · `engines 136 passed` ·
`bun run build` clean · `render-check 30 routes ok` · `width-check 12 routes hold their shape` ·
`BASE=/relayhq/v2/ bun run build` clean. `public/shots/` regenerated (6 shots).

- **The last three-panel record page is gone.** `src/views/Changes.jsx` still rendered a change as a
  full-page takeover — an early `if (selectedId) return <ChangeDetail …>` that replaced the register,
  whose body was `@3xl:grid-cols-3`: two columns of substance and a right rail of schedule, affected
  items, links and people. That is exactly the shape Phil's standing rule rejects, and a change IS a
  record. It is now `ChangeCard`, a `Modal` over the register, one scrolling column ordered
  *where it stands → what it is → how risky → when → how → who signs it → what it touches → what
  happened*, with the lifecycle transition as the single footer decision and the other three actions
  behind the footer's overflow. `Window` was promoted out of the right rail because "when" is the
  second question anyone opening a change asks. Four new smoke guards keep it a card; one new
  render-check route (`#/changes/list/chg-1046` → "What is changing") proves the deep link opens the
  card and not the page. Each guard was negative-tested.
  **Not done, deliberately:** Affected / Linked records / People are three panels rather than one
  read-only Facts grid, because each carries its own write path. Boiling them down means rewriting
  three editors, which is not a demo-eve change.

- **Four duplicates collapsed.** (1) `src/views/Workspace.jsx` carried its own `GRANT_LABEL`,
  `GRANT_RANK` and `GRANT_TYPE_LABEL` beside `src/lib/grants.js`'s `RUNG`/`TYPE_LABEL` — so the desk
  called the third grant "Catalog" while the company card called it "Catalog & config", and coloured
  `count` gray where two other screens coloured it slate. All three now derive from `RUNG`, and
  `accessFor()` asks `canSee()` instead of reading `org.grants` a second time. (2) `pushdown.js`'s
  `GRANT_WORDS` was a third spelling of the same four rungs; derived now. (3) `Monogram` and
  `CompanyCell` — the company column — were written byte for byte in both `Workspace.jsx` and
  `Projects.jsx`; they moved into `src/ds/primitives.jsx`, where visual construction belongs.
  (4) `src/lib/grants.js` imported through the `@/` alias, which only Vite resolves; a gate importing
  a lib file directly under bun could not, so it is relative like every other module in `src/lib/`.

- **A writer with no reader.** `src/components/ActivityFeed.jsx` shipped complete — actor resolution
  across the directory, the contact roster and the automations, day grouping, entity colouring — and
  **nothing in `src/` imported it**, while the grant grid, the push-down, the workspace and the
  proposals module all grew an `addTo('activity', …)`. It is now mounted as the company card's last
  block, *What changed here*. Which company an audit line is about is DERIVED (target id → the
  record → its `orgId`), never stored: stamping a company on the log would be the same fact written
  twice, and the copies would disagree the first time a record moved.

- **A live cross-company leak, closed.** `Portal.jsx`'s `asset` intake field falls back to
  `assets.slice(0, 40)` when the requester holds no device. That was written when all 52 assets were
  Northwind's; the estate now holds 60 across four companies, and indices 38–39 are Lumen kit — two
  Lumen asset tags reachable in a dropdown. The pool is now scoped to the requester's company at the
  boundary rather than in the leaf, so no field type added later can reintroduce it.

- **A layout bug both gates were blind to.** `ModuleHeader`'s band 1 is a three-column grid whose
  centre track was `auto`, so it sized to the view control's max-content and never yielded: at 1024
  `#/workspace` measured **19 / 690 / 19** — the scope control clipped to a sliver, the primary
  action squeezed to nothing — while `width-check` reported a steady 97px and two control rows,
  because it measures HEIGHT and control-row count. Tracks are now
  `minmax(150px,1fr) minmax(0,auto) minmax(150px,1fr)`: the same header measures **150 / 428 / 150**
  at 1024 with the LensBar scrolling, and 1440 is byte-for-byte what it was (227 / 690 / 227).
  `width-check` now measures the track widths too and fails a starved side track; reverting the
  header makes it report 3 failures.

- **One guard was rewritten rather than satisfied, and this is the reasoning.** Smoke asserted the
  header's track list as a single literal string under the name "centres its nav with equal grid
  tracks". That asserted more than it meant — the invariant is that the two SIDES are equal, not that
  the centre is spelled `auto` — and `auto` was the bug. The guard now asserts the three things it
  actually means, including that the centre can shrink and that the sides carry a floor. It is
  strictly stronger: it catches the old string, which the old guard required.

- **Fixture facts re-verified against the combined seed**, because six agents moved it: SLA outcomes
  still **6 breaching · 1 at risk · 3 paused · 5 stopped · 8 within target**; Rule 0 intact —
  `knowledge 31`, `subforms 38`, unchanged after smoke drives every push-down writer; every record
  in every company-scoped collection carries an `orgId`; assets are **60** (52 NW · 3 LR · 3 HC ·
  2 PL) and every surface that prints an estate count derives it.

- **The demo was walked by clicking, in headless Chrome, not asserted from source.** All seven steps
  work. The one worth knowing: the `count` rung had never been exercised by the fixture. Flipping
  Halcyon's Tickets grant to Count on the company card writes
  `Alex Rivera changed Tickets · Work → Count · agreed by Owen Fitzgerald · Aug 16, 2026`, the card's
  visibility line becomes *"3 records — the number only. We cannot open them or act on them."*, and
  the ticket desk **drops TKT-4809 and prints "Halcyon Clinical · Tickets · 3 records · content not
  shared."** Restoring the rung brings the row back. Time logs and rolls up (2 entries 1h 10m → 3
  entries 1h 30m on the card; 17 → 18 entries and 15h 55m → 16h 15m on the Time lens). Accepting
  PRO-1003 wrote contract 17.

- **Next / still open:** the change card's Affected·Links·People boil-down; a `Changes` view over the
  activity rows now that something renders them; `Monogram` is still spelled three more ways
  (`Companies.jsx`, `Catalog.jsx`'s `CompanyMark`, `Assets.jsx`'s `CompanyChip`) — those are genuinely
  different designs of one idea and want a decision, not a merge; `plan.md` was not updated this round.

---

## 2026-08-25/27 — v2: multi-company mode shipped, and the record became a card

**The session that turned the journey layer into a product.** It began with 48 journeys and ended
with a live v2 Phil demoed, by way of a design rule he set partway through that invalidated a lot
of what had already been built.

- **Changed:**
  - **v2 is live** — `https://pbueschel.github.io/relayhq/v2/`, built alongside v1 from one Pages
    artifact. Multi-company (`organizations` as a 5-row tree with `parentId`, `settings.selfOrgId`,
    `orgId` required across nine collections, a 4×4 grant grid on the child's own row), the pop-up
    card record, billable time (`timeEntries`), and `proposals`.
  - **166 screen mockups** in `docs/design/mockups/`, all composing from one `kit.css`.
  - **Eight Portal screen specs** (`docs/design/specs/2026-08-25-portal.md`), and the CRM /
    multi-company brief in `docs/research/`.
  - **Twelve E13 items closed** (W9.3, W9.8, W9.11, W13.2, W13.4–W13.7, W13.10–W13.13).
  - **Vireo Health → Halcyon Clinical**, 519 replacements, renamed not deleted so referential
    integrity held.
  - Gates: **smoke 842 → 2037**, engines 99 → 136, render-check 15 → 30 routes, width-check 4 → 12.

- **The rule that reshaped the session.** Phil, on seeing three-panel record screens: *"Never NEVER
  agree to build a three panel page like these to display ticket/task information again."* The
  record is **list → pop-up card → scroll**, and the same card serves the issuer and the agent. It
  is in `CLAUDE.md`, not in a spec, **because a spec is what got it wrong** — the 2026-08-23 screen
  specs read E12's "records are pages, not modals" as a rejection of modals and built three panes,
  and 166 mockups rendered them faithfully. 44 mockups were rebuilt; the app's one real violation
  (`Changes.jsx`, a literal `@3xl:grid-cols-3`) is now a card.

- **Bugs found by looking rather than by testing.** Phil's eye caught two the gates could not:
  row dividers rendering in the TEXT colour (Tailwind v4's preflight is `border: 0 solid`, so
  `divide-y` with a `border-*` class falls through to `currentColor` — 22 call sites), and a
  cluttered header saying "Company" twice. Both now have guards.

- **Next:** Close **W14.1**. `plan.md` W13.14's acceptance criterion still describes the "What we
  already know" block Phil had cut, and `test/smoke.js:1083` still asserts Workspace reads
  `knowledgeIds` — so the next session will re-add the block believing it is required. Either
  re-point the guard and delete the read, or re-spine W13.14 to describe the closed pill that
  replaced it. Read `docs/decisions.md` 2026-08-26 first.

- **Held/blocked:** Nothing blocked. **v2 is authorised and live** — Phil pushed it. The landing
  pitch on the empty hash route stays held, unchanged. Four artifacts (Journey Map, Forty-Eight
  Journeys, E13 Work Items, CRM brief, Journey Walkthroughs) are private to Phil with URLs in
  plan.md's Held section. The multi-company canvas is specified and undrawn (W14.8); its 26
  artboards live in the session scratchpad and **will not survive it** unless moved into
  `docs/design/specs/`.

---

## 2026-10-26 — The record rule became data (backfilled 2026-11-27)

**Backfilled from commits `cd56c19` and `66d2192`; no entry was written at the time.** Phil reviewed
the 08-27 build as not holding to the workspace's design in Knowledge, Learning and Forms. The rule
moved from prose into `test/record-rule.js`, read by smoke and by a new browser gate,
`test/card-check.js`; two exceptions were granted (Products & Services, Automations); E15 was opened
in `plan.md`; the Knowledge card mockup went up for Phil's review and has not been answered. Decision
recorded in `docs/decisions.md` the same day.

---

## 2026-11-27 — Navigation audit: three clicks from the nav bar, and what a real mouse found

**An analysis session. No file under `src/` or `test/` changed.** Phil asked for the demo's
navigation to be measured against the simplicity of Products & Services before any infrastructure
is built, and restated the rule partway through: nav bar item → menu if required → item from the
list → the pop-up card, and never off the page to show an atom (`docs/decisions.md`, 2026-11-27).

- **Changed:**
  - **The audit** — `docs/design/2026-11-27-navigation-audit.md`, with its evidence in
    `docs/design/nav-audit/`: eight code maps (596 destinations across 16 modules, plus 23 shell
    paths), a rulings sheet, and the replay result for every path.
  - **Two tools** — `scripts/nav-replay.js` replays a map's click paths in one headless Chrome with
    real mouse presses, a fresh load and cleared storage per path; `scripts/nav-aggregate.js` turns
    a replay into the audit's table. Neither is a gate yet.
  - **`CLAUDE.md`** carries the restated rule. **`plan.md`** gains E16 (thirteen proposed items) and
    has W9.2, W9.7, W9.12 and W12.5 ticked as found already built; W13.7 is annotated as only partly
    met.
  - **A private review artifact for Phil** with the thirteen recommendations and a twelve-module
    target map, each answerable in place. URL in `plan.md` Held.

- **How it was done.** Nine agents: eight each read one cluster of modules and wrote every
  destination as a replayable click path; one compiled the standing rulings. The lead then replayed
  all of it serially. 554 of 562 replayable paths reached their destination; the eight that did not
  are seven real faults and one undiagnosed.

- **What it found.** 74.5% of destinations are within three clicks of the nav bar. Of 76 mapped ways
  of opening a record, 49 give a card in place, 25 replace the page and 2 land elsewhere. 45 paths
  end in a different module from where they began. The address's second segment means six things;
  search opens the right record for 201 of the 517 it indexes. The yardstick itself is half built:
  a catalog item's knowledge row leaves the module and its request-form row cannot be opened.

- **The gates were green throughout** (smoke 2096 · engines 136 · build · render-check 30 ·
  width-check 12 · card-check 11 passed, 5 owed) **while replay found eleven faults.** Four only
  exist for a real press, which `card-check`'s `element.click()` never makes: the Reuse map blanks
  the whole app (`a` the atom shadows `a()` the accent helper, `Knowledge.jsx:527`, and there is no
  error boundary); a task inside a project will not open (`Projects.jsx:1011` passes the task id as
  `params`); a CAB vote and a Delegate both close their card, and at a person's press length
  (120 ms) neither is recorded. A first pass with instant presses recorded both and hid that — the
  press length is now a probe option.

- **Next:** read Phil's answers from the artifact (`ArtifactData`, collection `responses`) and turn
  the approved ones into E16 work. Proposed first step is W16.12 (the eleven fixes) with W16.1 (the
  replay as a gate).

- **Held/blocked:** every E16 item waits on Phil's answer; three of them (R6 tier count, R9 portal
  home, R5 Service Catalog nav) reverse or touch earlier decisions. Four commits are now unpushed —
  pushing deploys, and waits for his word. One portal path (`portal.action.ticket-reply`) did not
  replay and was not diagnosed. `docs/design/nav-audit/rulings.md` §6 lists twenty record-keeping
  gaps; only the four plan ticks and the 10-26 backfill above were closed this session.

---

## 2026-08-17/18 — Nine commits after the third session's entry (backfilled 2026-11-28)

**Backfilled from commits `6a0429e` to `e186e46` (2026-08-17 18:38 to 2026-08-18 10:44); no entry was
written at the time.** Figures are as each commit message reports them, not re-run.

- **Changed:**
  - **Palette** (`6a0429e`) — the neutral ramp moved from `gray` to `stone` and the header became one
    flat surface. The decision was recorded that day.
  - **Workspace rows** (`1a854bb`) — every row names its service type as a chip and its queue;
    `queueName` and `typeLabel` became fields on the item.
  - **Three fixes** (`3086e8d`) — the "Hangs off" chip overflowing its cell; an approval panel
    showing a failing condition on a running approval (`apr-2` and `apr-5` gained `annualAmount`,
    with a smoke guard); and the catalog editor, where audience became an inline control,
    `AudiencePanel` was removed and the description became click-to-edit on every node type.
  - **Priority** (`1df924e`) — four escalating marks on the `PRIORITY` map; two glyphs drawn in the
    new `src/ds/glyphs.jsx`.
  - **Subforms** (`68c480a`) — `raises` and `fulfils` on all 38 subforms; `MDL` and `LIC` promoted to
    `src/store/seed/ids.js`. Smoke 515 → 612.
  - **Service requests** (`b16cee7`) — the catalog lists by what an item provisions;
    `raiseServiceRequest()` in `src/lib/servicerequest.js` raises one by hand through the same
    approval path as the portal; `nextTicketKey` moved to the shared lib.
  - **Catalog structure** (`b964f44`, `f40f79e`) — Technology's four roots and seven roots to six;
    multi-placement introduced, then replaced six minutes later by copy-and-link (`copyOf`), with the
    guard "one leaf, one parent, one breadcrumb". Smoke 612 → 842. Both rulings were backfilled into
    `docs/decisions.md` on 2026-11-28.
  - **Landing** (`e186e46`) — the headline's cut descender; the three product shots became real
    screenshots (`scripts/gen-shots.js` → `public/shots/`, both themes). The captures exposed two
    bugs, both fixed: the portal's default form, and queue cards listing an intake once per item.

---

## 2026-11-27/28 — Phase 3 built: every record a card in place, nine nav items, one address

**Phil approved all thirteen recommendations of the navigation audit** (`docs/decisions.md`,
2026-11-28) and asked for them to be built overnight on a single-company evaluation build, with the
external customer portal kept testable and anything needing his word listed for the morning.

- **Changed:**
  - **The foundation, by the lead** — `?card=kind:id` in the router (`openCard`, `closeCard`,
    `backCard`, `useCard`); `src/cards/` (one registry of 24 record kinds, one host, the frame's
    back link); an `ErrorBoundary` round every screen; `useDismiss` as a stack, which is what fixed
    the lost CAB vote and the lost Delegate; `settings.multiCompany` (`src/lib/tenancy.js`, `?mc=1`
    turns it on); the sidebar; `docs/playbooks/phase3-build.md`, the contract every agent built to.
  - **Eleven modules, each by one agent in its own git worktree** — My Workspace with Approvals
    folded in as one inbox · Projects (the project is the menu; `TaskCard` is the one task card) ·
    Changes and Problems (read-first cards on one shared anatomy, `src/service/`) · Business Rules
    (four cards, one scroll each) · Assets (one menu, every reference a link, the renewal decision) ·
    Automations (`RunCard`, runs seeded with step data) · Products & Services (atoms open in place,
    Services menu, Category › Sub-category › Item) · Library (`KnowledgeCard`, `RequestFormCard`,
    `PortalFormCard`) · Learning (`CourseCard`, `CurriculumCard`, `LearnerCard`) · the Portal (an item
    in three clicks, every step addressable, the Academy for whoever is signed in) · Search (one
    ranked list, every kind, results open the card in place).
  - **The record** — a twelfth agent applied R13: 125 dated "superseded" notes across the old specs
    and journeys, the styleguide's Rules tab, README, five backfilled decisions and a backfilled
    worklog entry (`docs/design/nav-audit/record-cleanup.md`).
  - **Gates** — `test/nav-check.js` replays every map in `test/nav/` (900 destinations) with real
    presses; `test/search.js` (249), `test/portal-addresses.js` (76) and `test/catalog-guards.js` (36)
    are new browser-less checks, the first imported by smoke. `KNOWN_VIOLATIONS` is empty.

- **Verified on the merged build** — smoke 2283 · engines 136 · build clean · render-check 42 of 42 ·
  width-check 15 of 15 · card-check 23 passed, 0 owed · every module map replays in full with the
  other modules' cards present: portal 86, automations 54, workspace 95, search 55, assets 68,
  catalog 118, learning 71, library 75, projects 82, rules 68, service 124, and the audit's 11
  regression paths. Four destinations cannot be clicked (three drags and an SVG path). Presses
  inside dialogs are held 120 ms.

- **What went wrong, and what it cost.**
  - **The agents hit the Fable usage limit at about 23:50 and sat dead until 08:20.** The build
    finished roughly eight hours late. Two agents had large uncommitted diffs at the time; nothing
    was lost only because the worktrees were on disk. Agents are now told to commit early.
  - **The replayer scored false passes.** A control below a card's fold counted as "in view"; a
    press there hit the overlay, closed the card, and passed. Two agents found it independently.
    Fixed (`5ea9b61`): a press must land on the control. Every map was re-run after it.
  - **One scratchpad, twelve agents.** Generic names collided: one agent's `rm -rf shots` deleted
    another's screenshots mid-replay, and one agent's probes were run against another's build.
  - **The one-Chrome lock is not a queue.** The lead's back-to-back runs starved the agents' for up
    to 45 minutes. It is a lock by `mkdir`; whoever polls first wins.
  - **Merging was not the problem.** Eleven branches, one conflict (two agents edited adjacent
    lines of `test/smoke.js`), because the shared files and addresses were fixed in advance and the
    gates' route lists were kept off limits to the agents.

- **Next:** read Phil's answers from the questions artifact (`ArtifactData`, collection
  `responses`, URL in `plan.md` Held) and act on each "Change it". Then make `nav-check` blocking in
  CI once one run on the runner is green, and regenerate the landing shots.

- **Held/blocked:** 47 decisions await Phil. Not built and waiting on those answers: a person card;
  create flows in Assets; a card for a company or a proposal (multi-company, hidden); file fields in
  the portal. The landing pitch on the empty hash route stays held for sharing. The freeze list of
  W16.13 is not written.

---

## 2026-11-28 — Phase 3 published; two pushes failed first

- **Changed:** `main` is pushed (`0e8782e`) and the evaluation build is live at
  `https://pbueschel.github.io/relayhq/`. Checked in headless Chrome against the live URL: the desk
  renders with nine nav items, Library and the Open portal button, no Companies and no Service
  Catalog; `#/portal/support` renders the Storefront portal with its preview strip.

- **Two pushes failed before it, and neither deployed anything.**
  - **A `node_modules` symlink was committed.** The integration worktree linked `node_modules` to
    the main checkout's; `.gitignore` said `node_modules/`, which matches a directory and not a
    symlink, so `git add -A` tracked it. Fast-forwarding `main` then replaced the real directory
    with a link to itself, and CI's install failed in 15 seconds. `.gitignore` now names
    `node_modules` without the slash.
  - **The push went out past a failing local check.** `bun test/smoke.js | tail -1 && … && git push`
    — the pipe returns `tail`'s exit status, so a smoke run that could not even start did not stop
    the chain. Gate commands before a push are now run unpiped, with the exit code printed.
  - **`card-check` had a race it had never been asked about.** Its first poll read
    `document.body.innerText` before the page had a body; on GitHub's slower runner that threw, and
    the gate reported `workspace: threw: Uncaught` for a card that opens. It had never run on GitHub
    — every commit since 2026-10-26 was unpushed. `waitFor` now treats a throw as "not yet".

- **Also learned:** the advisory `nav-replay` job shares the workflow's concurrency group, so a
  later push sits "pending" until the earlier run is cancelled. It was; it took a few minutes.

- **Next:** read the advisory `nav-replay` job's first result on the runner and, if green, make it
  blocking (W16.1). Then Phil's answers, as in the entry above.

- **Held/blocked:** unchanged from the entry above.

## 2026-11-28 — Round two: Phil's three changes built, the pitch rewritten, published

Phil answered the 47 questions (44 approved, three changed — `docs/decisions.md`, two entries of this
date) and said to publish once everything was merged and green.

- **Changed:**
  - **Users (X5)** — `src/views/Users.jsx`, `src/lib/identity.js`, `src/store/seed/identity.js`,
    people stamped with a status and a source in `src/store/seed/people.js`, four identity
    collections in `src/store/schema.js`. Menu Internal · External · Identity sync; `PersonCard`
    (kind `person`); add by hand; bulk import with a preview; SAML and SCIM settings, field
    ownership, group → role, a simulated sync and its log. Sidebar item under a new Administration
    group (`src/App.jsx`). Saved demo data is version 4 (`src/store/store.js`).
  - **Names are links** — `src/components/PersonLink.jsx`, used by every module; search indexes all
    23 people (`src/lib/search.js`); the learner card and the person card link to each other.
  - **Notes wait for Save (X2)** — `NoteField` in `src/ds/forms.jsx`; applied in Projects, Changes,
    Problems, Learning and Users. The other modules had no field that saved as typed.
  - **A renewal raises a task (AS1)** — `ContractCard` in `src/views/Assets.jsx`.
  - **Landing pitch (X6)** — `src/views/Landing.jsx` rewritten; `scripts/gen-shots.js` takes eleven
    screens at the new addresses and fails by name on a bad capture; 22 pictures in `public/shots/`.
  - **Faults fixed on the way:** `PersonLink` named the previous person after a reassign (a
    `useStore` selector closed over a prop); the top bar's name wrapped at 1024 and 1280px and
    pushed search over the module header — live since the morning's publish, now measured by
    `test/width-check.js`; the Users header wrapped at 1024px; Library reported the portal's
    general request as unused; Enter on a name inside a row opened the row.
  - **Replayer:** `expect_hash`, `expect_dialogs`, `expect_card_text` (`scripts/nav-replay.js`); 42
    name-press paths in nine maps assert the person card itself.
  - **Docs:** `plan.md` W16.14–W16.20; `docs/playbooks/phase3-build.md` §9; `CLAUDE.md` shots
    paragraph.

- **Verified on the merged tree, each run on its own with its exit code read:** smoke 2385 ·
  engines 136 · build clean · render-check 46 routes · width-check 17 routes × 4 widths ·
  card-check 24, 0 owed · nav-check 1068 of 1068 replayable paths across 13 maps (1072 mapped, 4
  drags) · search 263 guards, 578 of 578 records (598 of 598 with `?mc=1`). All eleven landing
  screenshots and the landing page itself were looked at in Chrome; every picture loads.
  Pushed to `main` after these passed, on Phil's instruction ("publish to github when everything
  is merged and green"). What GitHub's run did is the next entry.

- **How it went:** the eleven module agents were reused by name rather than restarted, each merging
  `main` into its worktree first; one new agent built Users; `p3-docs` rewrote the pitch. The usage
  limit stopped Users, Projects and Assets mid-task at about 11:00; Phil reset it and each resumed
  from its last commit. Thirteen branches merged into `p3/integrate` with no conflicts.

- **Next:** read the `nav-replay` job of this push on GitHub (`gh run list`, then
  `gh run view <id> --job <job> --log | grep nav-check`). If it says all replayable paths were
  reached, remove `continue-on-error` from that job in `.github/workflows/deploy.yml`, make `deploy`
  need it, and tick W16.1. Then read Phil's answers to the round-two questions (ArtifactData,
  collection `responses`, ids `U1`… `H1`) before building W16.18.

- **Held/blocked:** the round-two questions artifact awaits Phil (`https://claude.ai/artifact/R6W2eiYZL8e2wK6oLaT9EK`). The landing pitch
  is live and still not cleared for sharing (question L4). The fourteen worktrees in
  `~/Developer/relayhq-wt/` and their `p3/` branches are merged and still on disk; removal waits for
  his word (H1). W16.18–W16.20 are open; W16.4 (Companies, Proposals) and W16.13's freeze list are
  unchanged.

## 2026-11-28 — Round two is live; GitHub's replay missed one path of 1,068

- **Published.** `4537464` went to `main` at 13:29 (48 commits). GitHub's runner passed all six gates
  and deployed at 13:33 (run 46181617612). Then checked on the live site in headless Chrome:
  `#/users` (14 synced, Identity sync, the Administration group); `#/workspace?card=person:con-4`
  (one dialog, "Where this came from", no "cannot be opened here yet"); the bare address (the new
  pitch, first step headed "Three clicks, no more"); four of the new `shots/*.png` answer 200;
  `#/portal/support`. Opened in Phil's browser at his request. The round-two questions artifact
  says so.

- **The advisory replay on GitHub was NOT green.** 12 of 13 maps passed; `test/nav/catalog.json` was
  120 of 121. The miss: `catalog.company.card.person` — in the hidden multi-company layer, pressing
  who made a change on a client's item card — ended with no card open. It passes on this machine
  every time, including with the page's CPU slowed 6× and 12×. **The cause is not established.** The
  run printed one line and nothing about where the path ended.
  - **What was changed, against the three ways it could happen:** the app now marks content that is
    still loading (`data-relayhq-loading` on the view fallback in `src/App.jsx` and on the card host
    while a card's code loads); the replayer waits for that and for web fonts before the first step
    and before it reads the result (`SETTLED` in `scripts/nav-replay.js`). Until now "started" meant
    200 characters on screen, which the sidebar and top bar satisfy alone.
  - **So the next miss explains itself:** a failing path prints where it ended and what was pressed,
    and `test/nav-check.js` passes those lines through. `--cpu N` slows the page for reproducing a
    runner's timing here.
  - Verified after the change, each run on its own: smoke 2385 · engines 136 · build clean ·
    render-check 46 · width-check 17 · card-check 24 · nav-check 1068 of 1068
    replayable paths across 13 maps.

- **Next:** read the `nav-replay` job of the push that carries this entry
  (`gh run list --limit 1`, `gh run view <id> --job <job> --log | grep -A4 -E "nav-check|FAIL"`).
  Green: that is one clean run with the new replayer — W16.1 wants two before the job stops being
  advisory. A miss: it now says where the path ended; fix from that, not from a guess. Then Phil's
  answers to the round-two questions (ArtifactData, collection `responses`), then W16.18.

- **Held/blocked:** as the entry above. Added: W16.1 stays open with this miss listed against it.

## 2026-11-28 — The replay with the new replayer is green on GitHub (one clean run of two)

- **Changed:** nothing in the product. `eddeedd` (the replayer waits for the page's own content;
  the publish record) was pushed at 14:52; GitHub's runner passed the six gates, deployed, and its
  `nav-replay` job reached **1,068 of 1,068** replayable paths across 13 maps (run 46188523136,
  finished 15:28) — including `catalog.company.card.person`, the path it missed on the push before.
  That is one clean run with the new replayer; it does not establish what caused the earlier miss.
- **Next:** read the `nav-replay` job of the push that carries THIS entry (`gh run list --limit 1`,
  then `gh run view <id> --job <job> --log | grep -A4 -E "nav-check|FAIL"`). If it is also 1,068 of
  1,068, W16.1's two clean runs are met: apply Phil's answer to H2 (round-two artifact) — by default
  remove `continue-on-error` so a miss turns the run red, and leave `deploy` needing only `build`.
  Then his other answers, then W16.18.
- **Held/blocked:** unchanged — the round-two questions artifact (17 questions), the landing pitch
  not cleared for sharing, the worktrees in `~/Developer/relayhq-wt/` awaiting H1.

## 2026-12-04 — The questions page has a list for Phil's own changes; the second replay run was green

- **Changed:** nothing in the product. Two things outside it:
  - **GitHub's replay of `d8b2581`** (the docs-only push that closed 11-28) reached **1,068 of
    1,068** across 13 maps (run 46191788405; build, deploy and `nav-replay` all green, finished
    16:05 on 11-28). With `eddeedd` that is two clean runs on the runner with the changed replayer —
    the condition W16.1 was waiting for. The workflow is unchanged: what a miss should do is H2.
  - **The round-two questions artifact, version 4** (Phil: "add a section that will allow me to
    list my changes at the bottom of the questionnaire"): a "Your changes" section after the 17
    questions, saved to a new collection `changes` in the artifact's store (`plan.md` Held has the
    shape). An entry is listed only once the store has it; a failed add, edit or remove is undone
    on the page with the text left in its box. H2's text now says the two later runs were clean,
    and the sticky bar's section links sit on their own row so the added link does not make it
    three rows. Checked before publishing in headless Chrome against a stand-in store (38 checks:
    add, edit, remove, each failure path, numbering, copy; 7 more with no store) and looked at in
    both themes. **Not checked:** a real add from Phil's browser against the live store — the first
    entry he adds is that check. After publishing, `changes` read back empty and `responses` held
    his first three answers (U1–U3, all Approve).
- **Next:** read both collections of the artifact (`ArtifactData`, `responses` and `changes`). Apply
  H2 first if answered (default in the 11-28 entry above), then the other answers and every entry in
  `changes`, then W16.18.
- **Held/blocked:** unchanged — the artifact awaits the rest of Phil's answers (14 of 17 open on
  12-04), the landing pitch is not cleared for sharing, the worktrees await H1. This entry and the
  `plan.md` note are committed but **not pushed**: a push redeploys and reruns the 35-minute replay,
  and nothing here needs either.

## 2026-12-04 — New working arrangement: the lead plans, a team of Opus agents builds

- **Changed:** nothing in the product. `CLAUDE.md` has a new section, **Who does the work**, with
  Phil's instruction of this date and his three answers (an Opus integrator merges and runs the
  gates; push when merged and green is standing; as many agents as the work requires).
  `docs/decisions.md` has the entry. No agent has been spawned under it yet.
- **Next:** read the round-two artifact's two collections (`responses`, `changes`). When Phil has
  answered, write the round-three plan in `plan.md` (W16.18 first if U6 is approved; H2's answer
  decides W16.1; W7.4, rolling the journals, rides in the same round), then brief the team: every
  agent `model: "opus"`, its own worktree, one integrator. The first integrator run also carries
  this date's docs-only commits (`git log origin/main..main`), which are not yet pushed.
- **Held/blocked:** unchanged — 14 of the 17 questions were still open when last read on this date;
  the landing pitch is not cleared for sharing; the worktrees await H1.

## 2026-12-04 — Does running the team on Opus stretch the usage limit? What the docs say

Phil asked whether Opus agents give "more bandwidth from a limit standpoint". Looked up in the
Claude Code docs and help center on this date (by an Opus agent; sources below), not assumed.

- **Changed:** nothing. For the record:
  - Session and weekly limits are **shared across all models**; on top of them each model family
    has its own weekly limit, and Max and Ultra plans have a separate weekly limit for Fable
    (`code.claude.com/docs/en/errors.md`, `support.claude.com/en/articles/11145838`).
  - A subagent's requests count toward the same limits as the main conversation
    (`code.claude.com/docs/en/sub-agents.md`).
  - So Opus agents do not draw on the Fable weekly limit, and do draw on the shared session and
    weekly limits and on the Opus limit. **The docs do not say how much less an Opus request draws
    from the shared pool than a Fable one**, nor how large the Opus limit is.
  - Not established: which limit stopped the team in rounds one and two.
- **Next:** after the first Opus round, read `/usage` (plan usage bars, with attribution to
  subagents) to see what the team actually drew, and size the next round from that.
- **Held/blocked:** unchanged.
