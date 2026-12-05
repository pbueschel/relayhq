# Decision log — RelayHQ

Append-only. Newest last.

---

## 2026-08-16 — Keep React and add a build step, rather than porting to vanilla JS

**Context.** PostParade (v1/v2/v3) is vanilla JS with zero build, deployed straight from the repo
root. The RelayHQ prototype is ~7,500 lines of React + Tailwind.

**Decision.** Keep React. Build with Vite + Tailwind v4 on bun, deploy `dist/` to Pages via Actions.

**Why.** Porting to vanilla would discard the existing asset and, more importantly, would put the
established visual language at risk — and preserving that look and feel was an explicit requirement.
A build step also lets Tailwind compile a real design system (generated accent classes, container
queries) instead of shipping the CDN runtime.

**Cost.** Deviates from the PostParade zero-build convention, and requires Actions rather than
branch-deploy. Accepted.

---

## 2026-08-16 — Lift knowledge and subforms out of catalog nodes into top-level collections

**Context.** v1 nested content inside catalog items: `item.actions = { subforms, knowledgeBases }`.
That makes an article the private property of exactly one catalog item.

**Decision.** `knowledge` and `subforms` are top-level collections. Catalog items reference them by
id. Course modules reference the same atoms by id.

**Why.** This is the single change that makes the training layer possible rather than bolted on.
The product thesis is that one authored atom serves deflection, agent enablement and training
simultaneously; a nested article cannot be a lesson in two courses and a help topic under two
catalog items at once. Everything else about the catalog is unchanged.

**Consequence.** Catalog "import/copy" now copies *references*, not content — copying an item into
another product reuses the same atoms. Referential integrity is enforced by `test/smoke.js`.

---

## 2026-08-16 — Generate the accent class map instead of writing colour classes inline

**Context.** Tailwind resolves classes by scanning source text, so a class built at runtime is
invisible to it. v1 contained `` focus:border-${type}-500 `` in the asset editor, which never
compiled — a real latent bug.

**Decision.** `scripts/gen-accents.js` emits `src/ds/accents.js`: 18 hues × 12 roles, every class a
literal string. Components resolve accents through `useTheme().a(hue)`. `test/smoke.js` fails the
build on any interpolated colour class.

**Why.** It makes the entire bug class structurally impossible rather than a thing to remember.
It also gives the design system one file where every colour decision lives.

**Cost.** The generated file is verbose (282 lines). Regenerate rather than hand-patch.

---

## 2026-08-16 — Adopt `localStorage` persistence, which v1 could not have

**Context.** v1 was explicitly barred from browser storage by its render target, so all state was
ephemeral.

**Decision.** RelayHQ ships to GitHub Pages, where storage is available. The store persists to
`relayhq.demo.v1` behind a schema version, with the seed as fallback and a "Reset demo data" action
in the account menu.

**Why.** A prototype people demo is much stronger when edits survive a reload. The seed is never
mutated in place, so reset is always available.

**Guard.** Persistence degrades silently to in-memory if the quota is exceeded or storage is
disabled, rather than breaking the app.

---

## 2026-08-16 — Two people models, not one

**Context.** RelayHQ runs internal ITSM and external customer service on one instance. Internal
service management resolves "requester's manager" from a corporate directory; external customer
service has no such directory.

**Decision.** Keep both: `directory` (employees, with `managerId` and `locationId`) and
`contacts` + `organizations` (external customers, with plan, seats and CSM). A ticket carries
`isExternal` and points at one or the other.

**Why.** Collapsing them would force one of the two modes to fake its identity model, and the
manager chain is load-bearing for the approval engine's most common dynamic approver.

---

## 2026-08-16 — The abandoned RelayHQ was moved to Trash, not deleted

**Context.** `~/Documents/GitHub/relayhq` already held a Bun/Elysia/React/SQLite RelayHQ from
February 2026 with the same product lineage. It was not a git repo and had no remote — deleting it
would have been unrecoverable. Phil confirmed that version is abandoned.

**Decision.** Moved to `~/.Trash/relayhq-abandoned-2026-08-16` rather than `rm -rf`.

**Why.** It honours "delete" in the normal macOS sense while leaving a Finder-level undo for
untracked work that has no other copy.

---

## 2026-08-16 — Colour encodes the thesis: `lesson` is blue, the same as `article`

**Context.** Every entity type gets exactly one hue. The learning domain is indigo.

**Decision.** `curriculum`, `course` and `courseModule` are indigo, but `lesson` is **blue** — the
same hue as `article`.

**Why.** A lesson *is* a knowledge atom. Giving it the knowledge hue rather than the learning hue
makes the reuse visible in the interface itself: you can see the same atom keeping its identity as
it moves between the help centre and a course. `test/smoke.js` asserts this equality so it cannot
be "tidied up" later.

---

## 2026-08-16 — The claim is "the article is the lesson's *body*", not "the KB becomes a course"

**Context.** `docs/research/2026-08-16-customer-service-and-training.md` tested the author-once
thesis against DITA, the LMS market and the customer-education market. Verdict: the architecture
buys **distribution** of content across three surfaces for free, and buys **no pedagogy**. Five
named failure modes — voice/isolation, missing motivation, granularity (a lesson is usually several
atoms, never 1:1), assessment cannot be inferred from a procedure, and sequence.

**Decision.** A `Lesson` is a **placement**, not content: `{ knowledgeId, role, framing }` with **no
body field at all**. The atom keeps its reference voice; a thin authored framing block on the
placement — intro, why-it-matters, check-yourself, skip-if-known — supplies the teaching voice.
`prerequisiteIds` therefore belongs on the placement too, not on the atom: a prerequisite is a
property of a position in a sequence, not of an article.

**Why.** This is DITA's map/topic split, and it is what "author once" honestly means. The pitch
"our knowledge base automatically becomes a course" fails on first contact with a buyer who has an
L&D function. "The article is the lesson's body, and the wrapper is thin" survives a skeptic.

**Guard rails.** A lesson cannot publish unless its atom has an objective and an estimated time.
Author-time lint rejects isolation-breaking phrases ("as described above", "in the previous step"),
because that is exactly what breaks when an atom moves surfaces.

---

## 2026-08-16 — Completion is recorded against the atom, not the course placement

**Decision.** `LessonRecord` is keyed by `knowledgeId`, carries
`source: 'course' | 'deflection' | 'agent_context' | 'manual_admin'`, and survives removal from any
course. Course progress is **derived, never stored**, counting each required lesson as exactly one
unit — never weighted by minutes, because an unpredictable progress bar is worse than none.

**Why.** An agent who opened a runbook while working a ticket has demonstrably consumed that
content, so the lesson is already satisfied when onboarding is assigned. No competitor's help centre
and LMS share a record store, so none of them can do this. Render it green **with provenance**
("Completed 12 Mar · read while working TKT-4471") and a "Review anyway" link — never silently skip,
because a learner who cannot see why a lesson is green will not trust the score.

---

## 2026-08-16 — Call it "assisted resolution", never "tickets deflected"

**Context.** Four research passes found **no disinterested third-party statistic** on self-service
deflection. Zendesk's own published formula is a population ratio that observes no counterfactual.
Vendor case studies span 5%–80%, all self-reported and uncontrolled; the 80% (Jamf) links to a case
study whose Results section renders "No items found". The structural "48% of support inquiries are
how-to" figure is quoted by Skilljar with no attribution at all.

**Decision.** RelayHQ never displays a borrowed deflection statistic. It instruments its own —
it owns both the drill path and the form, so it can log the actual sequence of atoms a requester saw
before submitting or abandoning, which a two-system stack cannot. The metric is labelled **assisted
resolution**, with its definition printed under the tile and an explicit note that no system can
observe a request that was never made.

**Why.** Being the only tool in the category that says that out loud is worth more than a borrowed
40%. It also keeps us honest in front of exactly the buyer most likely to check.

---

## 2026-08-16 — Keep `format: 'guide'` rather than renaming to `'slides'`

**Context.** The research recommended renaming `KnowledgeItem.format` `'guide'` → `'slides'` on the
grounds that "guide" collides with container vocabulary in some LMS products.

**Decision.** Keep `'guide'`. Declined.

**Why.** RelayHQ's container nouns are curriculum / course / module / lesson — "guide" names no
container here, so the collision is theoretical for this product. It is also the word Phil used when
specifying the feature ("Instagram-style how-to guides"), and matching the vocabulary the product
owner actually uses beats matching a competitor's schema. Recorded rather than silently ignored.

## 2026-08-17 — The landing page lives on the empty hash route, not a second site

**Context.** Phil asked for "a sleek super sexy landing page on GitHub Pages before we share this
out to anyone." The obvious builds are a second Pages site, or a `/landing.html` entry point.

**Decision.** The empty hash (`https://pbueschel.github.io/relayhq/`) IS the landing page. The app
starts one click away at `#/workspace`. `src/lib/router.js` returns `section: 'home'` for an empty
hash; `Landing.jsx` renders there.

**Why.** One deploy, one build, one set of gates. A second site would need its own pipeline and
would drift from the product it is selling — and the landing page reads live seed data (`useCounts`)
so every number on it is computed from the same store the app runs on. Nobody can update the pitch
and forget the product.

**Rejected.** A separate marketing repo (drift, second pipeline). A `/landing.html` outside the SPA
(cannot read the store, so every stat becomes a hand-maintained lie).

---

## 2026-08-17 — The portal home shows the requester's own open work, never "most requested"

**Context.** The portal hero carried a "Most requested" / "Ordered most often" strip under the
search — the pattern every help centre ships.

**Decision.** Removed. Replaced with `OpenWork`: approvals awaiting THIS person's decision first,
then their unresolved tickets. The panel hides entirely when nothing is in flight.

**Why.** Phil's read, and it is right: to anyone who has already raised something, a list of what
other people ask for is catalog trivia. The question a returning requester arrives with is "where
is my thing". The browse grid below already covers discovery for first-timers.

**Two senses of "my approvals", one section.** An approval can be waiting on *you*, or holding up
something *you asked for*. Only the first gets a row — the second is folded into the ticket row as
"waiting on an approval". A requester's question is whether their thing is moving, not which record
type it is stuck in.

**Implementation note.** The approval filter calls `canDecide()` from `lib/approvals.js` — the same
predicate the Approvals module uses — so the portal can never disagree with the agent console about
whose turn it is. Seed carries `tkt-4823` + `apr-7` specifically so the demo user has an approval
pending on load; nothing awaited Sarah Johnson before, so the panel could never prove itself.

---

## 2026-08-17 — Catalog items are faults, not topics

**Context.** The Get Help tree read like a table of contents: "Multi-factor authentication",
"Email", "VPN". A requester scanning it has to translate their problem into our taxonomy.

**Decision.** Every leaf item is phrased as the thing that went wrong — "Multi-factor code not
arriving", not "Multi-factor authentication". 7 products / 33 subcategories / 193 items, averaging
5.8 items per subcategory. Every subcategory ends with a "Not listed" item, and every product ends
with a "Not listed" subcategory.

**Why.** The category → subcategory → item model only beats a search box if the leaves match the
words in the requester's head. A topic list makes them do the mapping; a fault list does it for
them. "Not listed" everywhere means the drill never dead-ends — the escape hatch is part of the
structure, not a fallback.

**Also added.** A new `Application & Software` product (`cat-p-applications`) where subcategory =
the app and item = the fault, because "Slack won't load" belongs under Slack, not under a generic
software category.

---

## 2026-08-17 — The header is two bands plus a tray, and the rotation runs once

**Context.** Two separate rounds of feedback on chrome. (a) Module top-bars used four bands at
mixed sizes and read as disorganised. (b) The landing headline's rotating audience word looped
forever.

**Decision.** (a) `ds/header.jsx` — `ModuleHeader` renders identity + tools in two bands with an
optional filter tray; filters became multi-select controls that display their VALUES with per-option
counts (`Queue · Customer Support +1`), and the old filter box became a scoped in-page search that
names its own scope. Applied across every module. (b) `RotatingWord` cycles once at 1000ms and
settles on "Everything", skips entirely under `prefers-reduced-motion`, and hides the cycling span
from screen readers behind a static `aria-label`.

**Why.** (a) A header that changes shape per module makes the app feel assembled rather than
designed; one component makes conformance checkable. (b) An infinite loop in the hero is a
distraction that never resolves — a single pass reads as a statement ("Customer, HR, IT, Finance —
Everything") rather than an animation.

**Rejected.** Leaving the filter control on its own line (Phil: "doesn't feel right"). A
timer-driven carousel in the portal guide viewer — reverted to user-driven paging on Phil's
instruction, because an auto-advancing how-to takes control away from someone following steps.

---

## 2026-08-17 — The module header's shape is fixed, and that is now a rule

**Context.** The header was one `flex-wrap` row carrying identity, the primary action and every
control. It measured 56px at a 1728px window, 103px at 1400px and 141px at 1024px on Workspace — and
144px / 106px / 61px on Assets, which only reached its compact state above 1728px, meaning it was
permanently wrapped on every laptop.

**Decision.** Two bands of FIXED height (`h-[52px]` + `h-[44px]`), neither of which may wrap. Row 2
shrinks by scrolling. `min-h-` is banned in the header — a floor is what let the row grow.

**Why.** The width-driven reflow was only half the fault. The other half is invisible from a
screenshot: the wrap threshold MOVES WHILE YOU TYPE. `subsetLabel()` swaps a long resting subtitle for
"20 of 118 shown" whenever a filter is active, and because `truncate` implies `white-space: nowrap`,
flexbox breaks lines against the FULL untruncated string. So at one fixed window width the header
could unwrap when you started filtering and wrap again when you cleared it. A header that changes
shape while you use it reads as broken, and no amount of responsive tuning fixes that class of bug —
only a fixed shape does.

**Rejected.** Keeping one band and letting it scroll (loses the search and filters off the right edge
at common widths). Container queries (they tighten continuously, which is the right idiom for a lens
bar but still yields a height that depends on width). Shortening the subtitle (treats the symptom;
the next long subtitle brings it back).

---

## 2026-08-17 — The view control is centred with a grid, never a flex spacer

**Context.** Phil asked for the New button on the left and the view lens "in the middle". The obvious
implementation is `<identity/> <spacer/> <lens/> <spacer/> <primary/>`.

**Decision.** Row 1 is `grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]` with the lens in the centre track.

**Why.** A flex spacer centres the lens against its NEIGHBOURS, not against the pane — so the lens
would drift sideways every time the subtitle changed length, which is the same `subsetLabel` swing
that caused the original bounce, just expressed horizontally instead of vertically. Equal side tracks
hold the centre still regardless of what flanks it. The cost is that the module title truncates earlier
at narrow widths; that is the right thing to give up, because the title is also the highlighted sidebar
item and the breadcrumb, while the lens is the module's primary navigation.

---

## 2026-08-17 — The filter bar is permanent, and the filter toggle is gone

**Context.** Phil: "the search bar should go with the other filter options on the same line." The
existing filter tray only rendered when something was active (`tray={showTray ? … : null}` plus
`if (!open) return null` inside `FilterTray`).

**Decision.** The filter bar is always rendered. `FilterToggle` and `FilterTray` are deleted, and
`useHeaderFilters` no longer carries a tray flag.

**Why.** Putting a text field inside the old tray would have been a hard regression: the filter
button's own handler called `clearFilters()`, which did `setTrayOpen(false)` AND `setSearch('')`, so
one click would have unmounted the search field and thrown away what was being typed into it. A
control you type in cannot live in a container another control can dismiss. Once the band is
permanent there is nothing left for a toggle to open.

**What this gives up.** "A band that only exists when it is doing something" was the best idea in the
previous header, and it is now gone. The resting header is 97px rather than 56px. That is the price of
search and filters sharing a line, and it was paid deliberately.

**Also.** `Clear all` sits OUTSIDE the scrolling region. The first cut scrolled the whole row, which at
1100px pushed `Clear all` off the end — leaving a filtered list with no visible way to unfilter it,
which is the same class of fault as a filter whose control is hidden.

---

## 2026-08-17 — Filter menus are positioned `fixed`, not `absolute`

**Context.** Row 2 scrolls horizontally so the header's height can stay fixed. An
`overflow-x: auto` box clips its children in BOTH axes, so the `absolute` dropdown on every
`MultiSelectFilter` would have been sliced off at the band's bottom edge.

**Decision.** The panel is `position: fixed`, placed from the button's `getBoundingClientRect()` and
re-placed on `resize` and on capture-phase `scroll`.

**Why.** A fixed element escapes ancestor overflow clipping, and no ancestor in the app shell
establishes a containing block for it (no `transform`, `filter`, `backdrop-filter` or `contain` on the
path from `#root` to the header — checked before committing to this). It also stays a DOM descendant
of the wrapper, so the existing `useDismiss` outside-click ref still covers it.

**Rejected.** Rendering the menu through a portal (works, but breaks `useDismiss`'s `contains()` check
and needs a second ref). Letting row 2 wrap instead of scroll (reintroduces the variable height this
whole change exists to remove).

---

## 2026-08-17 — Standing rule 8 reversed: cap the width, align it LEFT

**Context.** Rule 8 read "Centre the content, cap the width", and the styleguide's Layout section
argued for it explicitly: "wide viewports should produce balanced margins, not a left-hugging layout
with a dead right half." Phil asked for everything left-aligned, tickets included.

**Decision.** `PageBody` aligns left by default; `align="centre"` is kept for reading surfaces. The
rule and the Layout demo on `#/design` were rewritten in the same commit.

**Why.** The header spans the pane at `px-4` while the body centred itself under a cap, so the list sat
on a different left edge from the module title — 152px apart at a 1600px window, 216px at 1728px. On
Assets it was worse: three tabs used `max-w-6xl` and two used `max-w-5xl`, so the list edge JUMPED 64px
sideways when you changed tab within one module. A list that does not share an edge with its own header
reads as two screens stacked. The old rule was defending against a dead right half; the new one defends
against the body disagreeing with the chrome, and the chrome is the thing that has to be agreed with.

**Note for whoever reads this next.** This reverses a documented rule that was rendered live in the
app. It was Phil's call, made with the conflict put in front of him rather than around him.

---

## 2026-08-17 — Workspace grouping is its own state, defaulting to due date

**Context.** Phil asked for the default view to be "items by due date, not by section". Grouping was
derived from the lens alone: `lens === 'all'` sectioned by record type, every other lens by due bucket.
So four of five lenses already did what he wanted, and "Everything" — the default — was the exception.

**Decision.** A `groupBy` state defaulting to `'due'`, with a `GroupByToggle` on the filter bar.

**Why.** Simply deleting the `if (lens === 'all')` branch is a four-line change and was tempting, but
`lens` was the sole grouping input — there is no other code path that renders the "TICKETS 5 /
APPROVALS 2" view, so deleting it removes from the product the only view that answers "how many
approvals are on me right now". Since a stable second band was being built anyway, the control cost
almost nothing. Precedent already existed at `Projects.jsx:1418`.

---

## 2026-08-17 — A gate that cannot fail is not a gate: `test/width-check.js`

**Context.** The header reflow shipped through a fully green suite. smoke.js asserted nothing about
layout, and `render-check.js` never passes `--window-size`, so it runs at Chrome's 800×600 default —
permanently BELOW the reflow threshold. The wrapped state was the only state it had ever seen.

**Decision.** A fifth gate that loads four routes at 1024 / 1280 / 1440 / 1728px and fails if the
header's height or control-row count differs between them. Wired into CI after `render-check`, never
alongside it. `bun test/engines.js` was also added to CLAUDE.md's gate list, having run in CI unlisted.

**Why.** The bug class is "the app looks wrong at a size nobody tested", and it is invisible to every
existing gate by construction. The gate was proved by reinstating the old header and confirming it
exits 1 with the real symptom, then restoring.

**Three things the probe must do**, each of which cost a debugging round and is commented in the file:
no `setTimeout` polling (under `--virtual-time-budget` a timer chain burns the budget before React
mounts, and once the budget is spent a pending timer never fires at all); the MutationObserver must
disconnect around its own write (appending the result node is itself a mutation, and re-entering
forever starves the event loop so the page never settles); and the result marker must be assembled at
runtime, because `--dump-dom` echoes the probe's own source back out and a literal marker matches the
source first. `ModuleHeader` carries `data-module-header` because finding the band by walking up from
the `<h2>` stops at row 1 and silently measures half the header.

---

## 2026-08-17 — E9's premise was wrong in two ways (investigated, not built)

**Context.** E9 was queued as "add a general subform; ~90 catalog items dead-end", plus "add a
PRODUCT_ICON entry for `cat-p-applications`". Both were investigated before Phil redirected to the
header work. Recording the findings so the next session does not re-derive them.

**Finding 1 — the count is 29, not ~90.** Of 192 catalog items, 120 carry both an atom and an intake,
35 an intake only, 8 an atom only, and 29 neither. 28 of the 29 are in Application & Software, 1 in
Workplace & Facilities, all `audience: internal`. Eight are "Not listed" escape hatches. No existing
subform fits any of them — the nearest candidates either book a physical repair (`sf-laptop-repair`)
or raise a purchase order behind a spend approval (`sf-software-request`) for what is a software fault.

**Finding 2 — the icon fix is moot, because the product never renders.** No FORM lists
`cat-p-applications` in `productIds`, and `Portal.jsx:618` filters the help tree to `form.productIds`
whenever that array is non-empty. All three published forms have non-empty arrays, so the fallback
branch is dead code and the entire 44-item product is unreachable to a portal visitor. It is reachable
by an admin via the Forms editor, which is why nothing looked broken.

**Root cause of both.** `cat-p-applications` is the only root product declared as a bare string literal
(`catalog.js:941`), because `ids.js` has no `P_APPLICATIONS` constant — so `forms.js` had nothing to
reference and the product was never wired up. That is hard rule 6 earning its keep.

**Consequence for the plan.** A new W9.0 is inserted ahead of W9.1 and W9.2, and a smoke guard should
assert that every root product is reachable from at least one published form — nothing checks that today.

---

## 2026-08-17 — On-screen copy explains state or the next action, and nothing else

**Context.** Phil: "remove the explainer fluff from the entire site. it's causing us to not accurately
display our boxes at their chosen sizes." The app carried ~200 banners and ~300 hint strings, a large
share of which taught the reader how the product works rather than helping them work.

**Decision.** One test, applied to every string in every view: does it report a REAL CURRENT STATE of the
data, or tell the user what to do next? If yes it stays, trimmed to the fact. If it teaches the model,
justifies a design decision, or mentions the demo, it goes. 629 removals across 14 views.

**Why.** The prose was not free. A banner explaining why assigned seats are derived pushed the licence
table below the fold; a paragraph on why tickets have no subtasks made a modal scroll. Phil's framing is
the right one — the copy was overriding the sizes the layouts were designed at.

**Kept deliberately.** `DesignSystem.jsx`, because a styleguide's explanations ARE its content, and
`Landing.jsx`, because the pitch is the product there — and it is HELD.

**Casualty worth naming.** The portal's `WhyPanel` / `computeFacts` argument panel (~900 lines, W5.13)
went with it. It is the purest instance of the category being removed — a panel that exists to argue for
the catalog model — so it could not survive the test. Recorded because it was a named deliverable, and
it is one revert away if Phil wants it back.

---

## 2026-08-17 — The portal home shows the requester's own work, and nothing else

**Context.** The space under the two front doors held "Every area we support" — a grid of the five help
products — with a four-row teaser of the requester's open work above it in the hero.

**Decision.** The grid is gone. The whole space is now `MyWork`: every approval waiting on this person,
every open request, every closed one, uncapped. The hero's teaser was removed from BOTH doors.

**Why.** Three separate reasons pointed the same way. The grid was a THIRD route into a drill that both
doors already open, so it bought no reach. It pushed the one thing a returning requester came for — where
is my thing — off the first screen. And a four-row teaser sitting directly above a complete list is the
same rows rendered twice, which is the redundancy Phil had just objected to in the card header.

**Rejected.** Keeping the teaser and putting the full list below it (the duplication above). Capping the
list (the caps were `.slice(0, 3)` and `.slice(0, 4)`, which is what made it a teaser rather than an
answer).

**Open.** The Service Catalog tab now has no view of the requester's work at all, for symmetry with Get
Help. If that reads as a loss, the fix is to give that door its own MyWork rather than to restore the
teaser.

---

## 2026-08-17 — Brace-match a function body from after its parameter list

**Context.** A script removing two components matched the first `{` following the function name. For
`function OpenWork({ tickets, approvals })` that brace opens the DESTRUCTURED PARAMETER LIST, so the
matcher closed on the parameters, cut the signature, and left the body orphaned behind a bare `) {`.
Both files then failed to build with a bare "Unexpected token".

**Decision.** Never brace-match a JS function body from the first `{` after the name. Find the end of the
parameter list first. And after ANY scripted edit to a view, run a Bun.Transpiler parse sweep over
`src/views`, `src/ds` and `src/components` — it names the failing FILE, which `bun run build` does not.

**Why.** The build error gave no file and no line. The parse sweep found it in seconds and is four lines
of script. Worth keeping as a habit whenever an edit is applied by script rather than by hand.

---

## 2026-08-17 — The neutral ramp is `stone`, not `gray`, and the header is one flat surface

**Context.** Phil pointed at a ServiceHub screenshot: "I want this to be the background color for the
agent workspace." Sampling both images settled it — the page background was ALREADY identical, `#f9fafb`
in each. Then: "why does the github page feel colder? we need to warm the color pallet slightly."

**Decision.** Two changes, from two measurements.

1. The `FilterBar` no longer paints `t.bgSubtle` (gray-100) or draws its own rule. A vertical pixel scan
   down the right margin showed RelayHQ banding its chrome — header `#f9fafb`, filter bar `#f3f4f6`,
   content `#f9fafb` — where the reference was one uninterrupted surface from the top bar to the first
   card. The header is now one flat surface.
2. The neutral ramp moved from Tailwind `gray` to `stone` across `tokens.js` (41 class refs) plus the two
   strays in `forms.jsx` and `primitives.jsx`.

**Why.** "Colder" was not the background — it was every border, muted label and body string on the page.
Tailwind's `gray` is blue-biased: sampled muted text measured R−B = −23. On `stone` the same pixel reads
+14, a 37-point swing toward warm, while the page itself barely moves (`#f9fafb` → `#fafaf9`). That is
what "warm it slightly" should mean: leave the surfaces alone, take the blue out of the ink.

**Rejected.** `neutral`, which removes the blue without adding any warmth — it would have read as a bug
fix rather than a change. Tinting the page background instead, which moves the one value that was already
correct and leaves the cold ink in place.

**Note.** The `slate` and `gray` ACCENT hues in the generated `accents.js` are untouched, so muted chips
keep a cool cast. If that reads wrong next to warm chrome, the fix is `scripts/gen-accents.js` and a
regenerate, not a hand-edit — `accents.js` is generated.

## 2026-08-23 — A `class` tier sits above `product`; the address is Class › Product › Category › (Subcategory) › Item

- **Why:** Phil's call. The six roots in `CATALOG` are not products in the sense a person means the
  word — Devices & Hardware, Applications & Software, Microsoft 365 and Network & Security are all
  products *of one class*, Technology. Adding the tier makes "Technology" and "People & HR" first-class
  and gives every branch an owner, which is what makes a backlog assignable. The subcategory tier
  becomes optional in the same change: `CHILD_TYPE` is a 1:1 map today, so a product can only ever hold
  a subcategory, and Microsoft 365 › Outlook & Teams carries 18 items in one flat list because of it.
- **Rejected:** Reading "cat/subcat/item" as today's three tiers with no new level — it leaves the
  flat 18-item branch unfixable and leaves the roots mis-named. Also rejected: showing the class in the
  portal drill, which would make a customer's journey five taps instead of three. Class is an
  admin-side grouping.

## 2026-08-23 — The audience control says Internal / External / Both; "customer" becomes a derived state

- **Why:** Phil: "make sure we're listing things as External, not Customers. Customers is derived by
  adding payment to an item, specifically a course." The stored value was always `external`
  (`Catalog.jsx:53`); only the label lied. Making *customer* a computed relationship — someone who has
  bought something — means it can never drift from the truth, and it stops an audience field from being
  asked to carry a commercial fact.
- **Rejected:** Keeping "Customers" as the label because the portal calls them customers. An external
  user who has bought nothing is not a customer, and the paid-course work needs the distinction.

## 2026-08-23 — The shipped guide carousel is not to be redesigned

- **Why:** Phil rejected a two-column redesign of the Stories viewer: "I do not like that you changed
  the layout of our slide deck, it needs to be changed back to what we have on the github page, but
  with the comments options built in appropriately." The carousel in `Portal.jsx` — 16:9
  `object-contain` media, round chevrons, the "3 / 6" counter, caption underneath, dots, hint line,
  no timer — is settled. New capability goes *below* it, not through it.
- **Rejected:** The two-column layout (slide left, step list right) and, with it, an invented
  "counts toward this course" banner on the atom frame. That banner also broke a standing decision:
  the portal deliberately drops the view count, the objective and the "also a lesson in" banner,
  because the reader arrived holding a problem. Reading is still recorded as
  `LessonRecord{ source: 'deflection' }`; it is simply not announced to the reader.

## 2026-08-23 — Completeness is a derived strip on the record, not a report at the end

- **Why:** The first pass at the catalog lifecycle put its only completeness reckoning on the last
  screen, as a pre-publish gate. That is backwards: it is the reckoning that should order the work.
  Four or five derived counts now sit on the node card at every tier, each one a filter switch, and the
  publish gate is those same counts with verbs and an owner attached. Backlogs are ordered by
  submissions a month that hit the gap, not alphabetically — 44 equal amber chips is a wall of nags.
- **Rejected:** A separate "health" or "coverage" module. The numbers are only useful standing next to
  the thing you can fix.

## 2026-08-23 — Publishing promotes a version and renders a delta

- **Why:** Exposure is a difference question — what will a stranger see tomorrow that they cannot see
  today. Promoting a version rather than flipping `form.published` means a blocking gate is shippable
  against 44 real dead ends on day one, because refusing v5 never takes v4 down.
- **Rejected:** Rendering the absolute state of the draft with "Compare with v4" behind a text button,
  which is what the team's first spec did; and a disabled primary, which hides the blocker count
  instead of printing it on the button.

## 2026-08-23 — Knowledge + Learning merge into "Library", with "Studio" as the authoring side

- **Why:** Phil: "what other names for Academy can we think of. I'm not a huge fan of Academy."
  Library is the only candidate true of all four things the module holds — posts, stories, collections
  *and* courses — it pairs with Studio as reader/author, it carries no school baggage, and it reads the
  same to a staff member and to someone who paid $249. The name is one variable; the portal tab, the
  space name and the `Northwind Library Launch` project follow it.
- **Rejected:** *Courses* (undersells the standalone posts and stories), *Learn* (a verb in a list of
  nouns, and silent about the half of the module that answers a question fast), *Knowledge* (zero
  migration but cold as a front door, and it drops the training half back out of the name), and
  *Academy* (Phil's objection).

## 2026-08-23 — Shared DS components land before any area is built

- **Why:** Both adversarial critics, independently, found that all six area specs "reuse" a node card,
  a readiness strip, an attach drawer, a delta panel, a selection bar and a trace rail — and that
  `grep -rn "NodeCard|Readiness|AttachDrawer|SelectionBar|DeltaPanel" src/` returns essentially
  nothing. Left alone, five specs order the same change to `Breadcrumbs` with four different collapse
  thresholds, and the attach drawer ships as three different surfaces.
- **Rejected:** Building area by area and extracting the components afterwards. The first critique
  showed the divergence already present in the specs, before a line was written.

## 2026-08-23 — American spelling of "center"

- **Why:** Phil's call. Applied across the mockups (187 instances). The repo's own strings still say
  *centre* — "Employee Help Centre", "help centre" in `seed/forms.js` and `Portal.jsx` — and should
  follow when W12.8 is built.
- **Rejected:** Leaving the mockups British to match the current seed.

## 2026-08-24 — The BREAKS backlog splits into `defect` and `unbuilt`, and dedupes on the citation

- **Why:** Both journey-layer critics found the same thing: ~469 BREAKS bullets in which one defect
  appeared under as many as five names, which made the list unrankable and therefore unusable as a
  fix queue. Two rules fixed it. **Dedup on the primary `file:line` citation**, not on the prose —
  it is objective, needs no judgement call, and collapsed 469 bullets to 369 distinct defects with
  47 found independently by more than one cluster. And **split the list in two**: a leak that exists
  today (`defect`) and a screen that was never drawn (`unbuilt`) are different kinds of work and
  ranking them against each other produces a list nobody can act on.
- **Rejected:** One merged list ordered by journeys hit, which is what the first pass produced —
  it put "the class tier does not exist" (a design decision already carried by W12.1) directly
  above "reading is never recorded" (a live defect), as though they were the same call. Also
  rejected: deduping by having each author rename their own bullets, which is how eight parallel
  authors created the problem in the first place.

## 2026-08-24 — The coverage matrix is computed from the journeys, and the sidebar does not count as leaving

- **Why:** Three different definitions of "LEFT" were in use across the eight cluster files, so the
  coverage tables could not be compared or merged. One definition was imposed and applied
  mechanically to the `MODULE` lines themselves rather than to the authors' own tables: a journey
  leaves a module when a step in it is followed by a step in a different module. **Sidebar
  navigation is deliberately excluded** — it reaches all 15 sections from everywhere
  (`src/App.jsx:215`), so counting it would make every row green and the metric meaningless.
- **What it revealed:** all eleven modules meet the bar, which is a statement about the *journeys*
  and not about the *product*. Measured against the code, **6 of the 15 shipped modules have no
  in-page exit at all** — Projects, Learning, Automations, Assets, ServiceCatalog, DesignSystem.
  The journeys cross boundaries the product cannot. That gap is W13.9, and it would have been
  invisible under a definition that counted the sidebar.
- **Rejected:** Trusting the authors' own coverage tables (they disagreed with their own journeys in
  several places); and counting a narrative that moves on without a record carrying context, which
  would have scored the missing joins as present.

## 2026-08-24 — A journey-layer finding is withdrawn when measurement disproves it

- **Why:** Cluster A reported that the catalog specs contradict themselves on the size of the
  dead-end problem — 44, 43 and 47 across three screens of one area. Re-derived from the seed, **all
  three are correct for their own scope**: 44 authored catalog-wide, 43 the Technology-class subtotal
  (of 175 items), 47 the `/help` runtime count (of 197) after `publishedAtom()` and `audienceMatch()`
  run. The specs are right. The finding was deleted and replaced with the real, smaller one — the
  number is printed without a scope label, so an owner reading two screens cannot tell whether the
  work grew — and reclassified from `defect` to `unbuilt`.
- **Why it is worth recording:** a critique pass that only ever *adds* findings is not adversarial,
  it is accumulative. Reviewer 1 caught this by opening the three cites and doing the arithmetic,
  and defending a correct spec against a wrong finding is as valuable as catching a real bug. The
  same pass corrected ten off-by-one cite anchors, an asset-event count (41→42), a badge
  overstatement (14/4→10/3) and a claim that every ticket carries `answers: {}` when 0 of 23 carry
  the key at all.
- **Rejected:** Shipping the finding because it was already written and looked plausible.

## 2026-08-24 — The playbook's persona list was wrong; the seed is the authority

- **Why:** `docs/playbooks/user-journeys.md` named Sam Whitfield a "Support Team Lead, the creator in
  Studio", Lisa Park an "employee requester", and Priya Raman an "approver". The seed has Sam as
  **Support Agent (new)** — he is the seeded day-one hire, so there is no need to invent one — Lisa
  as the **Support Team Lead**, and Priya as an **Engineer** who is not in `AGENTS` at all, which is
  exactly what makes her the right internal *requester*: her manager approves. The playbook has been
  corrected to a verified table, because eight agents read it simultaneously and would each have
  inherited the same three errors.
- **Rejected:** Letting the journeys follow the playbook for consistency with the brief. A journey
  written on a persona the seed does not have is unusable as evidence, and the whole exercise rests
  on being able to re-derive every claim from a file.

## 2026-08-25 — The record is a pop-up card. Never a three-panel page.

- **Why:** Phil's call, and he was emphatic: *"Never NEVER agree to build a three panel page like
  these to display ticket/task information again."* The model is **list → pop-up card → scroll as
  needed**, and **the same card serves both the issuer and the agent**. One card carries the whole
  record. His reasoning: three-panel record pages are dated industry-standard convention, and
  RelayHQ is extracting and boiling every surface down to its bare essence — *simplicity is our gift
  to the end user*.
- **What it supersedes:** the E12 mockup-direction line "records are pages, not modals", and every
  screen spec that specifies three panes for a record. `grep -c "three panes|PANE 3|PANE C"` over
  `docs/design/specs/` returns hits in six files — workspace 9, portal 17, library 10, assets 6,
  projects 6, config 2. Those specs are wrong on this point.
- **How it got in:** the 2026-08-23 screen specs were written by agent teams working from
  "records are pages, not modals", which reads as a rejection of modals and was implemented as a
  three-pane page. The 166 journey mockups then rendered those specs faithfully, and nobody asked
  whether three panes was the right answer — including me. The rule now lives in `CLAUDE.md` rather
  than in a spec, because a spec is what got this wrong.
- **Rejected:** keeping three panes for the agent and the card for the customer. Phil named both
  audiences explicitly — the card is how the record is delivered to whoever opens it, and a second
  layout for agents would reintroduce the convention the rule exists to kill.

## 2026-08-26 — v2 ships alongside v1 from one Pages artifact, not from a second workflow

- **Why:** GitHub Pages serves **one artifact per repo**. The first attempt was a separate
  `deploy-v2.yml` running `upload-artifact` — a build artifact, not a Pages one — so nothing would
  ever have appeared at `/relayhq/v2/`; and had it used `upload-pages-artifact`, the two workflows
  would have raced for the same deployment and one would have clobbered the other. One workflow now
  builds v2 FIRST into `dist-v2` (vite empties its `outDir`, so building v1 into `dist/` afterwards
  would delete it), then v1, then copies v2 underneath. The assemble step asserts both `index.html`
  files exist and each carries its own base, so a silent base regression fails the build.
- **Consequence worth knowing:** v1 and v2 are now **the same code** at two URLs. The pre-v2 product
  only exists in git history (`900537f`). Phil compared v2 against a remembered v1 on 2026-08-26 and
  the comparison could not be made live. W14.7 carries the decision to pin v1 or retire the URL.
- **Rejected:** two workflows (they race); replacing v1 (the URL is already in circulation).

## 2026-08-26 — The monthly contract allowance is a company fact, not a ticket fact

- **Why:** Phil, on the ticket card: *"Why are we showing... Time spent on other tickets for this
  user. This is irrelevant information to this ticket."* He was right and the arithmetic proves it:
  `coverageFor` filters `t.orgId === orgId`, so the card's "4h 10m of 10h included" summed **250
  minutes across three Halcyon tickets when this ticket held 145** — it was showing 105 minutes of
  work done elsewhere. The reading is true and useful; its home is the Time desk, where a row IS a
  company. The ticket card now carries only this ticket's entries.
- **Rejected:** keeping it as context for whether to mark an entry chargeable. The default already
  names the contract, which is the fact that decides it; the allowance is a different question.

## 2026-08-26 — A line that cannot vary is furniture, not a fact

- **Why:** `slaBasisNote` printed "stamped on the ticket" on every card. That was a **consequence of
  our own W13.5 fix**: making intake derive and stamp a policy means all 23 tickets carry
  `slaPolicyId`, so the basis is `'record'` universally and the line carries zero information. It
  now returns nothing for `'record'`; the two fallbacks still speak, because they mean the stamp was
  missing and something else had to choose.
- **The general rule, worth keeping:** when a fix makes a value universal, every surface that
  reported that value as a distinction becomes noise. Check the readers when you change a writer.
- **Rejected:** deleting the note outright — the fallbacks are real signal on a ticket that missed
  the stamp.

## 2026-08-27 — Numbers in the design record go stale, and must be re-measured before they are cited

- **Why:** "9 of 18 tickets name an intake their own catalog item does not declare" was quoted from
  `docs/design/journeys/2026-08-23-escalation-chain.md` and repeated to Phil as justification for
  cutting a block. Re-measured on 2026-08-26 it is **4 of 18** — TKT-4807, TKT-4817, TKT-4822,
  TKT-4823. The seed moved under the doc during the remediation wave; the doc is append-only and
  correct as of the day it was written.
- **What this means in practice:** the journey layer's counts were the most valuable thing that pass
  produced, and they have a shelf life. **Any figure taken from `docs/design/` and used to justify a
  change must be re-run first**, with the command shown. The playbook already says "measure, do not
  estimate"; this extends it to "re-measure what a document measured for you".
- **Rejected:** correcting the journey doc in place. It is append-only and it was true when written;
  the correction belongs here and in `plan.md` W14.2, where the work item lives.

---

## 2026-10-26 — The record rule is data, with two granted exceptions

**Context.** The 08-25 rule (list → pop-up card, never a three-panel page) lived only in CLAUDE.md
and two per-module smoke guards. The 08-27 build shipped Knowledge, Learning and Forms as full
pages anyway; Phil reviewed it as unsuccessful for exactly that reason.

**Decision.** `test/record-rule.js` names every sidebar module as held to the rule or as an
exception. Smoke fails on a module named in neither. A new headless gate, `test/card-check.js`,
clicks each held module's path and fails unless a `[role=dialog]` opens within three clicks without
leaving the module. Current violations are listed against work items (W15.2–W15.4) and the gate
fails when one is fixed but still listed, so the list only shrinks.

**Exceptions, granted by Phil 2026-10-26:** Products & Services (the tree beside the node is the
feature) and Automations (a workflow is a canvas). The styleguide is exempt because it has no
records. This settles W14.3: Knowledge's atom page is a record and becomes a card.

**Why a browser gate, not another source grep.** The old guards asserted spellings (`size="modalXl"`,
no `ChangeDetail`). A page can be built under any name; what Phil sees is whether clicking a row
opens a card, so that is what is asserted.

## 2026-11-27 — Three clicks are counted from the nav bar, and an atom opens in place

**Context.** Phil asked for the demo's navigation to be audited before any infrastructure is built,
holding the whole platform to the simplicity of Products & Services: "Category, Sub-category, Item,
then the Form and Knowledge atoms… Everything should be accessible within three clicks."

**Decision (Phil's words, 2026-11-27).** "Ideally we are moving towards a system that allows us these
three clicks from navigation bar item, menu selection if required, then selecting an item from the
list, which would show us the atom in the pop-up card style that we have with tickets that is so well
defined. We should not bring the user out of the current page to show them an atom of a menu they
have already entered."

**What this changes.** The 2026-10-26 rule counted from the module's own list and stopped when a card
opened. The count now starts at the nav bar: the nav item is click one, a menu is click two *only if
the module needs one*, the item is click three. And there is a second rule the earlier one did not
have: opening an atom or a linked record never takes the user to another module — it opens as a card
over the page they are on.

**Why a new gate will be needed.** All six gates were green on `66d2192` while a replay of 562 click
paths with real mouse presses found eleven faults, four of which only exist for a real press
(`docs/design/2026-11-27-navigation-audit.md` §5). `card-check` clicks by script and proves 16 paths.

**Not decided here.** How to get there. Thirteen recommendations (E16 in `plan.md`) are proposed and
await Phil's response in the review artifact. Three would reverse or touch earlier entries in this
file and are not decisions until he answers them: the tier count (2026-08-23 — the class tier, which
this restatement reads against), the portal home (2026-08-17), and the separate Service Catalog
(W8.5).

**Rejected.** Reading "three clicks" as the existing gate already satisfied — it never counted the
nav click, anything inside the card, or the three exempt modules.

## 2026-11-28 — Phil approved all thirteen recommendations; phase 3 is built on a single-company evaluation build

**Decision.** Phil answered the review artifact on the night of 2026-11-27: **Approve** on R1–R13, on
all twelve rows of the module map, and on the build order. Two notes, in his words:

- On R2 (the card frame): "I agree with your addition of the backlink".
- On the build order: "This will be published to github pages to allow us an evaluation platform to
  work through the ui/ux changes that we will be implementing. Please make sure that all tickets and
  user information are our internal sample company, removing the multiple company option for now. We
  would also like to test the external customer service portals as well, so lets be sure to include
  this as well".

He then asked for the whole of it to be worked through overnight with as many agents as required,
with anything needing his input listed in a second artifact for the morning.

**What this settles, each of which reverses or amends an earlier entry in this file.**

- **Products & Services is three tiers — Category › Sub-category › Item — and W12.1 is withdrawn**
  (R6). This reverses the 2026-08-23 entry that fixed a five-tier address with a `class` tier and
  rejected the three-tier reading. "Technology" becomes a filter on the tree, never a level; the
  open question about a hue for `class` and the "brand as a root" note are closed the same way.
- **The portal home shows each door's first tier** (R9). This amends the 2026-08-17 entry: the
  requester's own work stays; the two doors are no longer bare.
- **Service Catalog is the Services menu of Products & Services** (R5). The record types W8.5 made
  separate stay separate; only the navigation merges.
- **Knowledge, Learning and Forms are one module, Library** (R5, R8). The 2026-08-23 "Library" entry
  is confirmed and the Held question about its name is closed; Forms joining it is new.
- **Mockup before code (2026-10-26) does not apply to this phase.** The evaluation build on GitHub
  Pages is the thing Phil reacts to; the modules are built for real, in the ticket card's idiom, and
  reviewed live.
- **A card opened from a card replaces it, with a one-step back link** — not a stack of cards.

**Single-company mode — the reading taken, and why.** "Removing the multiple company option" is read
as switching off the multi-company *layer* added in v2 (Companies, Proposals, the grant grid, client
catalogs, the company scope switch, company columns and groupings), behind `settings.multiCompany`,
not deleting it: he said "for now", and three gates keep proving it with `?mc=1`. "External customer
service portals" is read as keeping the external product whole: a customer is a contact with an
organisation, a plan and an SLA, their tickets are on the desk, and `#/portal/support` works end to
end. So a customer ticket still names the customer's organisation. That last point is the one part
of this reading Phil has not seen; it is asked in the morning artifact.

**Publishing.** The Pages deployment was authorised on 2026-08-16 and is not a held item; tonight's
note says the build "will be published to github pages". Read as his word to push once the gates
are green and the single-company requirement is met. The landing pitch on the empty hash route
remains held for *sharing*, unchanged.

**Rejected.** Deleting the multi-company code (irreversible, against "for now", and it would have
discarded 600 smoke assertions); stripping customers' organisations from tickets (it removes the
plan and SLA the external product is built on); waiting for per-module mockups (contradicts the
instruction to work through everything overnight).

## 2026-11-28 — Technology has four roots, and seven roots became six (backfilled; ruled 2026-08-17)

**Backfilled from commit `b964f44` (2026-08-17 21:01). No entry was written at the time; the ruling
lived only in that commit message.**

**Context.** Phil, as the commit message quotes him: "your products for Technology are badly
structured... Devices and Hardware, Applications and Software, Microsoft 365, Network & Security
should be the categories".

**Decision.** Technology's roots are those four. Seven root products became six: Accounts & Access,
Email & Calendar and Software & Licensing stopped being top-level and their items were re-filed. This
replaces the "7 products" of the entry "2026-08-17 — Catalog items are faults, not topics".

**What did not survive.** The same commit let one item sit under several parents by reference,
quoting Phil: "this platform is designed to allow the same item to be stored in multiple locations,
as they are applicable in multiple areas." That half was reversed six minutes later — next entry.

**The word "categories".** Phil's word for the four roots here is "categories"; the code's `type` for
them is `product`. The 2026-08-23 entry that reserved "category" for a new middle tier was reversed
on 2026-11-28, so the two agree again: the roots are the Category tier of Category › Sub-category ›
Item.

**Counts.** The commit message's counts are as of 2026-08-17. Re-measure before citing (2026-08-27).

## 2026-11-28 — A catalog leaf sits in one place and has one breadcrumb; where it belongs in two, it is copied (backfilled; ruled 2026-08-17)

**Backfilled from commit `f40f79e` (2026-08-17 21:07). No entry was written at the time.**

**Context.** `b964f44`, six minutes earlier, had placed items by reference so that one item could sit
under several parents. The portal keys its trail by item id, so a multi-placed item resolved to one
breadcrumb and the last walk won. Phil, on the trail being wrong, as the commit message quotes him:
"we can't have that. It has to follow the appropriate breadcrumb. Instead of multi-placing it, it may
be better to just copy it to that location. this would allow us to add new forms that may be specific
to that particular location."

**Decision.** A leaf sits in exactly one place. Where a symptom belongs in two, the leaf is copied and
the copy names its original with `copyOf`. The two records may then carry different intakes.

**Not a Rule 0 breach.** Rule 0 governs knowledge atoms and subforms. Both copies reference the same
atoms by id; what is duplicated is a navigational leaf.

**Enforced by.** `test/smoke.js`, "GUARD — one leaf, one parent, one breadcrumb": every catalog item
has one breadcrumb, and every `copyOf` resolves to a real item that is not itself.

**Supersedes.** The multi-placement half of `b964f44`, and with it the quotation that commit carried:
"this platform is designed to allow the same item to be stored in multiple locations, as they are
applicable in multiple areas."

**Not taken.** Keeping multi-placement and building the trail from the door the reader came through,
which `b964f44` had named as the fix it owed.

## 2026-11-28 — The portal drill happens inside one contained card, and the page behind never moves (backfilled; built 2026-08-17)

**Backfilled from commit `70d88f2` (2026-08-17 01:17), `plan.md` W8.4 and the 2026-08-17 worklog
entry. No decisions entry was written at the time.**

**Context.** The first rebuild opened only the last step — the article or the form — in a card;
picking a product replaced the whole page. The worklog records the change as made "on Phil's note
that full-page navigation was jarring". **No quotation of Phil survives for this ruling**: the commit
message, the plan and the worklog all paraphrase him.

**Decision.** The card opens on the first selection and holds the whole journey — product,
subcategory, item, then the article, guide, form or receipt — with the breadcrumb in its header and
Back popping one level. One stack of frames is the drill. W8.4's criterion: "the page behind never
moves; every level from door to receipt is in the card".

**Enforced by.** Prose only. The commit message reports a check over CDP at the time ("the page
behind is byte-identical before and after opening and drilling"); it has not been re-run.

**Related.** The rule Phil set for the whole product on 2026-11-27 — nothing opened from where you
are takes you off the page. R9 of that audit changes what the portal home shows; it does not mention
the card.

## 2026-11-28 — "What we already know" is off the ticket card (backfilled; ruled 2026-08-26)

**Backfilled from commit `10e6b92` (2026-08-26 17:02), `plan.md` W14.1 and the 2026-08-25/27 worklog
entry.** That worklog entry sends the reader to "`docs/decisions.md` 2026-08-26" for this; neither
entry of that date mentions the block.

**Context.** Phil, on the live v2, as the commit message quotes him: "Why are we showing 'What we
already know' and Time spent on other tickets for this user... We're again seeing a lot of duplicate
information. If you refer back to the v1, all of this ticket information was condensed into the top
of the ticket." (The entry "2026-08-26 — The monthly contract allowance is a company fact, not a ticket
fact" quotes the same remark in different words. The record holds both; which is verbatim is not
known.)

**Decision.** The block that listed the atoms a ticket's catalog item points at is off the ticket
card. The allowance half of the same remark is the 2026-08-26 entry named above.

**What it left open — W14.1, still open.** `test/smoke.js` asserts that Workspace reads `knowledgeIds`
("GUARD — the agent can reach the ticket's catalog address"), so the read was kept behind a closed
pill by the composer, and W13.14's criterion still describes the block that was cut.

**In tension with 2026-11-27.** R7, approved, has "the same two cards" — the knowledge card and the
request-form card — "open from a service item, a ticket, a lesson and a portal form" (`plan.md`
W16.7), and the phase-3 card contract says what is attached to a record "is visible on arrival and
every one of them is a link".

**As merged on 2026-11-28** (`IntakeAnswers`, `src/views/Workspace.jsx`): the block is still off the
card. A closed pill beside the composer lists the atoms filed under the ticket's catalog item, and
each opens its knowledge card over the page. So a ticket does open the atom's card, and the atoms are
not visible on arrival. Whether that is enough, or the ticket card should name them on arrival, is
Phil's to say; it is asked in the morning list and is **not answered here**.

## 2026-11-28 — The Clients group holds Companies and Proposals (backfilled; built 2026-08-26)

**Backfilled from commit `475f92f` (2026-08-26 00:49) and `src/App.jsx`. No entry was written at the
time, and the commit message gives no reason.**

**Context.** The brief of 2026-08-25 recommended one destination: "Clients enters as one of the 12,
in the Work group beside Projects — it does not enter as a sixteenth"
(`docs/research/2026-08-25-crm-client-space-multi-company.md:993`).

**What was built.** A new sidebar group, "Clients", with two destinations — Companies and
Proposals. The only reason on record is a code comment on the group's position, not its existence:
"Above Content because a proposal is answered before a catalog is published."

**Standing.** The module map Phil approved on 2026-11-27 lists Companies and Proposals as two rows
(`docs/design/2026-11-27-navigation-audit.md` §7). In the single-company evaluation build the group
is hidden and returns with `?mc=1` (`when: 'multiCompany'`, `src/App.jsx`). W12.6's "15 items to 12"
predates the group and is replaced by W16.5's count.

## 2026-11-28 — Phil answered the phase 3 questions: 44 approved, three changed

**Decision.** Of the 47 decisions the build agents flagged, Phil approved 44 as built. Three he
changed, in his words:

- **X2, save as you edit:** "Comments/Notes should have a save/submit button, but all other changes
  I agree with". A comment or a note is submitted; every other field still writes as it changes.
  One shared control, `NoteField` (`src/ds/forms.jsx`), so no module decides this for itself.
- **AS1, the renewal decision:** "I like it raising a task instead of a ticket".
- **X5, people:** "This should be solved with a page in administration for users. Here, we'll have
  menu options for Internal and External users, with a card showing the information that has been
  manually/bulk imported or synced over from an IDP. Inside of this menu, there will need to be a
  SAML/SCIM identity sync functionality". So a person is a record (`person`, `src/views/Users.jsx`),
  the module is Users under administration with Internal, External and Identity sync as its menu,
  and the card shows where each person's information came from. With a person record in existence,
  a name anywhere is a link to it (`PersonLink`).

On publishing (X6): "Once we have applied all changes, lets publish to github, but we also need to
ensure that we're updating our landing page accordingly. we've made some pretty sweeping changes and
the landing pitch needs to make sure to highlight these changes."

**What follows.**

- The landing page is rewritten to say what the product now is and its screenshots are regenerated
  from the build, and it deploys with the rest. That is Phil's instruction for this change; whether
  the link is *shared* with anyone remains his call, as before.
- The identity sync is a prototype of the shape, like everything else here: there is no backend, so
  a sync is simulated against seeded changes "waiting at the identity provider". It exists so the
  model — which fields an IdP owns, what an import overwrites, what a leaver's deprovisioning does
  to their tickets, units and enrolments — is settled before infrastructure makes it real.

**Rejected.** Making a person findable only through Library's learner card (the state Phil was
asked about): it left eight staff and any customer with no enrolment with nothing to open.

## 2026-11-28 — Round two as built: a person is one record, a note waits for Save, a renewal raises a task

Phil's three changes (entry above) were built by the same module agents plus one new one for Users,
and merged the same day. These are the choices made while building. Those marked **asked** are in
the round-two questions artifact (`plan.md` Held) and stand as built until he answers.

- **A person is one record with one card.** The kind `person` covers directory staff, agents,
  customer contacts and the signed-in user; `findRecord` resolves all four. `LearnerCard` stays the
  learning view of the same person and each links to the other. **Rejected:** separate cards for
  employees and contacts — three products share one substrate, and a contact who is also a learner
  would have had two records.
- **Users is a tenth sidebar item, under a new Administration group.** Phil said "a page in
  administration for users"; no administration area existed. **Rejected:** putting it under
  Configure — rules and automations configure the product; people are records.
- **Identity sync is simulated, on the page, and says so.** Changes are seeded as "waiting at the
  identity provider"; Sync now applies them to the store and writes a log. A smoke guard holds that
  nothing in Users opens a connection. **Rejected:** a mocked network call — it would claim a
  backend this prototype does not have.
- **What an identity provider owns is set per field on the provider's mapping, not per person**,
  and matching is by directory id, then email (**asked:** U2, U3). Deprovisioning moves nothing; the
  card and the sync log list what the leaver still holds (**asked:** U1). Nothing outside Users
  reads a person's `status` yet (**asked:** U6 — recommended next).
- **The note test.** Commentary a person composes waits for Save (`NoteField`): task notes, a
  project's description, a change's planning documents and review notes, a problem's symptom, root
  cause and workaround, a curriculum's note, a person's notes. A property — a title, the short
  description of a rule, queue, policy, SLA, portal or item — still saves as it changes. A field
  that already had its own submit was left alone. The project description is the one stretch
  (**asked:** N1). Read-only notes on asset cards were not made editable (**asked:** N2).
- **Names are links; avatars, names inside a control, and names inside a sentence are not**
  (**asked:** N3).
- **A renewal decision raises a task**: no project, the agreement's owner, due on the notice
  deadline (or term end), linking the covered units and licences; re-deciding patches the same task
  and a decision made earlier keeps its ticket (**asked:** A1). The task links the covered kit and
  not the agreement because `TaskCard` has no `contract` link reader — open, in `plan.md`.
- **A selector passed to `useStore` must not close over a prop that can change while the component
  stays mounted.** The hook caches a selector's answer per state object, and React takes a snapshot
  from the subscription before it re-renders — so the new state was answered with the old prop and
  cached. `PersonLink` named, and would have opened, the previous assignee after a reassign (found
  in Chrome by the Projects agent, and independently by the Service agent's replay). Fixed in
  `PersonLink`: select the collections, look the person up in render. Cards are not exposed — the
  host remounts a card per address. **Rejected:** also keying the hook's cache on the selector. An
  inline selector has a new identity on every render, so every snapshot would miss, and one that
  returns fresh nested objects would hand React a new reference each time. That is a judgement
  about risk, not an observed failure: the non-browser gates passed with it in.
- **Saved demo data is version 4.** Every person now carries a status and a source and four
  identity collections exist; a version 3 blob has neither and is dropped for the seed.
- **The top bar is one 48px row and `width-check` measures it.** At 1024 and 1280px the signed-in
  user's title wrapped to three lines, the bar's row grew to 93px and the search box slid over the
  module header. No gate looked at the bar; it was seen in the landing screenshots. Below 1400px
  the avatar stands alone (**asked:** T1). The guard was proved against the old bar first: 17 of 17
  routes failed.
- **The replayer can assert where a path ends** — `expect_hash`, `expect_dialogs`, and
  `expect_card_text` for text inside the card on top. `expect_text` alone is satisfied by the page
  beneath, so a name that opened the frame's "cannot be opened here yet" passed. Every name-press
  path now asserts the person card's own section, compared without regard to case because
  `innerText` follows CSS.
- **The landing pitch leads with the rule and the desk**, and its first step is headed "Three
  clicks, no more". The draft used Phil's phrase "The iPhone philosophy"; it was changed before
  publishing because it names another company's product on a public page (**asked:** L1–L3). The
  page deployed with the rest on his instruction; it is still not cleared for sharing (**asked:**
  L4).
- **`nav-check` stays advisory in CI for this push.** Its first run on GitHub's runner was green
  (907 of 907 replayable paths, 27 minutes, deploy of `31c902c`). One green run is not a record of
  stability and this push adds about two hundred paths; it becomes blocking after the second.

## 2026-11-28 — The replay stays advisory in CI: its second run on GitHub missed one path

The entry above said `nav-check` becomes blocking after a second green run on GitHub's runner. The
second run (the round-two push, `4537464`) was not green: 1,067 of 1,068, the miss being
`catalog.company.card.person` in the hidden multi-company layer. It passes locally every time, at
any CPU speed, and the cause is not established.

- **Decided:** the job stays `continue-on-error`. W16.1 is not ticked, and the miss is listed against
  it — which is what its acceptance criterion asks for ("misses are listed against work items and
  the list only shrinks").
- **Decided:** "the page has started" in the replayer means the app's own content has loaded, not
  that the shell has drawn. The app marks what is still loading (`data-relayhq-loading`), and the
  replayer waits for that and for web fonts. A failing path prints where it ended and what it
  pressed, so a miss on a machine nobody can watch can be diagnosed from its log.
- **Rejected:** removing the path, marking it `probe: false`, or lengthening every wait until the
  run went green. Each would turn the gate green without knowing why it was red.
- **Rejected:** making the job blocking now with the one path excused. A gate with a known
  unexplained miss teaches people to re-run it.
- **Open, and Phil's:** whether a miss should stop the deploy at all. A blocking replay makes every
  publish take about 35 minutes; for an evaluation build that he is iterating on, a red mark on the
  run with the deploy still going out may serve better. Asked as H2 in the round-two artifact.

## 2026-12-04 — The lead plans and talks; Opus agents build, merge and verify; push when green is standing

Phil: *"From now on, I want you to orchestrate a team of Opus 5.5 agents to perform all tasks that
are spawned from this project. Your job will be speaking with me and building the plan. The Opus
agents will perform all build operations."* Three points were asked back the same day and answered.

- **Decided (Phil):** the lead session writes only the plan — `plan.md`, the journals, `CLAUDE.md`,
  the agents' briefs, the wording of questions pages. Everything else is an agent's, however small:
  code, tests, artifact pages, merges, gate runs, CI.
- **Decided (Phil):** one Opus integrator merges and runs the gates on the merged tree. The lead
  reads each gate's raw output and exit code before calling anything done, because the global rule
  stands: an agent's "tests pass" is a claim, not evidence.
- **Decided (Phil):** push when a round is merged and every gate is green, without asking each
  time. This is the durable go-ahead for pushing this repo; it is not a go-ahead to share a link.
- **Decided (Phil):** as many agents at once as the work requires. Rounds one and two each stopped
  on the usage limit; the mitigation is that agents commit as they go, not a cap.
- **Why:** he wants the session he talks to kept for conversation and planning, and expects Opus
  agents to draw less from his usage limit than the lead's model does.
- **Rejected:** the lead merging and running gates itself, as in rounds one and two. It was offered
  and not chosen.
- **Rejected:** a cap of five concurrent agents (the lead's recommendation). Not chosen.
- **Consequence:** a brief is now the only thing an agent knows. Anything the lead learned in
  conversation that a builder needs goes into the brief or the plan, not into chat.

## 2026-12-04 — Build agents run on Opus 5.5 at medium effort; the lead runs at high

- **Decided (Phil):** *"Let's use Opus 5.5 on medium for all build tasks as these should be fairly
  straightforward builds from your task list."* Every agent is spawned with `model: "opus"`,
  `effort: "medium"`. He set the lead session to high effort the same day (the lead's
  recommendation).
- **Why:** Phil confirmed that it was the **Fable limit** that stopped the team in rounds one and
  two — the agents then inherited the lead's model. Opus agents do not draw on that limit, so the
  cause of both stops is removed; only the lead session still uses Fable.
- **Consequence:** at medium effort an agent should not be left to work out what to build. The
  task list carries the decisions: each item names the files, the behaviour, the acceptance check
  and what is out of scope. An item that needs a design judgement is settled by the lead with Phil
  before it is briefed, or is briefed as a question to bring back, not as a build.
- **Rejected:** leaving agents at their default effort (the lead's earlier default). Superseded by
  Phil's instruction.

## 2026-12-04 — Phil's answers to the round-two questions (16 of 17; H2 not yet answered)

Read from the artifact's store on this date. The "Your changes" list was empty. His notes are
quoted as written.

- **Approved as built, no note:** U1, U3, U4, U5, N1, T1.
- **U6 approved** — "build it next": other modules read a person's status (W16.18).
- **H1 approved** — remove the fourteen build worktrees and their local `p3/` branches.
- **L1, L2, L3, L4 — "Not now".** The landing pitch stays as published and stays not cleared for
  sharing.
- **U2 approved, with a new requirement:** *"We should have the ability to have additional/custom
  fields to be synced from their IDP. This will probably need to be an option in a Configuration
  page to be listed under Administration. Similarly we will want the ability to add ccustom fields
  to things like Assets, tickets, changes, projects, etc..."*
- **N2 approved, with a new requirement:** *"I think there should be a differentiation between
  Notes and Comments. Comments should be uneditable, except to be deleted by an approved permission
  level, and Notes hsould be editable, but have version history. Notes should only apply to
  tickets. Notes and comments should be availabel on all other items. Let me know if that makes
  sense."* The last two sentences contradict each other as written; asked back, not guessed.
- **N3 changed:** *"I think we should have a light pop-up on the click of a person that shows name,
  job title, department, email, and phone, as well as a link to see their full profile."*
- **A1 changed:** *"I want to see a few options for how this could extend or terminate an
  agreement and how it would appear in the software/hardware asset. If terminate, we should have a
  questionnaire built that asks if data needs to be extracted from the vendor, this would then open
  a ticket creation pop-up that would be auto-assigned to the support group responsible for this
  application."*
- **Sorted by the lead:** ready to build from these words — U6, N3, H1. Needs something shown to
  Phil or answered by him first — A1 (he asked for options), U2 (custom fields are a new feature
  with a Configuration page), N2 (the scoping sentence, and who may delete a comment).

## 2026-12-04 — H2 approved; the "Your changes" section stays on every questions page

- **H2 approved (Phil), no note.** As the question was worded: publishes stay fast, and now that
  the replay has had two clean runs on GitHub, a missed path turns the run red without stopping the
  deploy. To build: remove `continue-on-error` from the `nav-replay` job in
  `.github/workflows/deploy.yml`; `deploy` keeps needing only `build`. That closes W16.1. All 17
  round-two questions are now answered.
- **Decided (Phil):** *"Lets make sure to keep the your changes module for further questions."*
  Every later questions page carries the same "Your changes" list (collection `changes`). Read by
  the lead as: reuse the section as built, on each new page.
- **Decided (Phil):** his list of UI changes for this round comes **in chat**, not on the page:
  *"I will submit them in this chat rather than the changes page."* The page's list was empty when
  read on this date. Chat is the source for round three's change list; the lead writes each item
  into `plan.md` as it arrives, because chat is not the record.
- **H1 done:** an Opus agent removed the fourteen worktrees and local `p3/` branches (all clean,
  all ancestors of `main`, nothing forced, no remote touched). The lead read its command log and
  the repo state: `main` is the only worktree, `~/Developer/relayhq-wt` no longer exists.

## 2026-12-04 — Notes and comments: a ticket keeps its notes as they are; everything else gets both

- **Decided (Phil), answering the lead's question on his N2 note:** *"Tickets get Notes only as
  currently configured, with the option to do public and private notes, everything else gets
  both."*
- **Read by the lead as:** a ticket's thread does not change — its public replies and internal
  notes are its notes — and a ticket gets no separate comment thread. Every other record gets a
  comment thread (signed, dated, not editable, deletable only with permission) and notes (editable,
  with version history), per his N2 note of the same date.
- **Read by the lead, not said by Phil:** the fields that already wait for Save become the "notes
  with history"; the four read-only asset notes become editable notes of the same kind. Written as
  W17.9's acceptance criteria so he can correct it there.
- **Open:** who may delete a comment. Proposed: a new Administrator role. Used as the build
  default until he answers.

## 2026-12-04 — An Administrator role may delete comments; a deployable version for UAT is next

- **Decided (Phil):** *"Administrator role is fine for deleting comments, we can expand this
  later."* W17.9 builds that role and nothing wider.
- **Asked (Phil):** *"Once we finish these changes and the UI changes I will submit, I will want a
  deployable version of this application to begin using and performing UAT."*
- **Decided (Phil), in answer to four questions:** UAT is him and a small team on shared data; it
  runs in Azure; sign-in must be real on day one — email, identity sync and attachments were
  offered and not chosen; it starts empty, with no sample data and no separate demo space.
- **Consequence:** the plan's "client-side only, no backend, no auth" constraint is lifted for a
  new epic, E18. The Pages demo is unchanged. Per the standing rule, a dated synthesis comes before
  any code (W18.1); Phil chooses the shape from it (W18.2).
- **Not decided:** which Azure subscription, the address it is served from, the server stack, the
  database, how the sample data relates to an empty start. All are W18.1's to lay out.
- **Noted:** an earlier server-side RelayHQ (Bun, Elysia, SQLite) was abandoned and moved to the
  Trash on 2026-08-16. Nothing depends on it and W18.1 does not assume it.

## 2026-12-04 — Go: build everything planned; UAT goes in a separate Azure subscription Phil will provide

- **Decided (Phil):** *"lets move forward with all planned changes."* Round three (E17) starts now
  and no longer waits for his UI list; that list becomes a later pass on top.
- **Decided (Phil):** the UAT deployment is **not** to go in the TrueVet subscription; it goes into
  a separate one *"that I will provide"*. Nothing is created in Azure until he names it.
- **Asked (Phil):** what Azure will cost. W18.1's synthesis carries the figures.
- **How the round is run:** `docs/playbooks/round-three-build.md` is the builders' contract:
  shared pieces first (`r3-people`, `r3-notes`, then `r3-popover`, `r3-engines`), module agents
  after, one integrator last.

## 2026-12-04 — Sequence: the 17 answers first, then Phil's UI/UX evaluation, then the Azure build

- **Decided (Phil):** *"Before we start building out the azure plan, I want to make sure that we
  have the 17 items complete, then I can complete my UI/UX evaluation."*
- **Consequence:** no E18 build item is briefed until E17 is finished and his evaluation's changes
  are built. The architecture synthesis (W18.1) is done and waits; choosing its shape (W18.2) is
  not asked of him again until then.
- **Where the 17 stand on this date:** ten need no work (U1, U3, U4, U5, N1, T1 approved as built;
  L1–L4 parked); H1 is done; U6, N2, N3 and H2 are being built in round three; A1 and U2 need his
  pick from an options page before they can be built.

## 2026-12-04 — Phil's picks on the round-three options page (renewals R1–R4, custom fields F1–F7)

Read from the artifact's store on this date; the "Your changes" list was empty. His notes are
quoted as written.

- **R1 → B:** renew as it is, renew with changes (new end date or seat count), or end it with an
  exit form; the decision raises the owner's task and the support group's ticket.
- **R2 → A:** a support group on each license and each hardware model.
- **R3 → A:** the exit questions are a form in Library › Forms that Administrators edit.
- **R4 → C (released automatically), with a note:** *"As the term is ending regardless, removing
  the license from the assigned asset would not cause any issues. We will want to keep a historical
  record of the asset, to make sure that we have auditable records available. The timeframe for
  this should be defaulted to be kept forever, but should be editable by an administrator in the
  configuration panel"*
- **F1 → Something else:** *"We're going to want a top-level menu bar that takes us through each
  left side panel item and what can be configured/added. Imagine a panel that shows you what is
  user editable, then a section below that shows custom fields. the custom field will then produce
  a pop-up that asks what section of the panel item you want to add a custom field to, then a drag
  and drop item to add the field, name it, and add the common eight"*
- **F2 → B:** the records he named, plus people and companies.
- **F3 → A, with a note that applies to the whole product:** *"I was going to cover this in the
  UI/UX submission, but I want to make it clear here, We need to use the american english spelling
  for this tool."*
- **F4 → A, with a note:** *"Lets make sure that if it is editable that it can be changed."*
- **F5 → A:** a directory attribute maps to a custom field as a row in the existing mapping.
- **F6 → Something else:** *"It should be administrator toggled when added in the configuration
  panel to be required or not"*
- **F7 → Something else:** *"read my comment in F1 for the answer to this question"*
- **Read by the lead, not said by Phil** (written into W17.8 so he can correct it):
  - The page is **Configuration**, under Administration. Its menu row has one entry per sidebar
    item. For each, a panel lists that module's records, their card sections and which built-in
    fields people can edit; below it, the custom fields on those records.
  - "Add custom field" opens a pop-up: pick the section of the card, name the field, pick one of
    the eight types, and drag it into position in that section.
  - Under F2 = B only the named kinds carry custom fields. A module whose records are not on that
    list still gets its panel of what is editable, with a line saying custom fields are not offered
    there yet.
  - "Required" (F6) is one switch per field. It stops staff saving the record's close or resolve
    while the field is empty. It never stops a requester on the portal.
  - American English applies to everything a user reads: the app, the portal, the landing page,
    the sample data. Store keys and code identifiers are not renamed.
