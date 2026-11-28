# Journey map — RelayHQ

*2026-08-23/24. The index over the eight cluster files in this directory. Every count below was
made by reading those files or by re-deriving it from the seed; the command is given wherever a
number could be doubted.* **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** (1) findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27). (2) findings that the `class` and `category` tiers do not exist: `plan.md` W12.1 was withdrawn on 2026-11-27 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). (3) the finding that modules have "no in-page exit": since 2026-11-27 a linked record opens as a card over the current page and never by navigating to another module (`CLAUDE.md`, "Restated 2026-11-27"). Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

The eight cluster files are the evidence. **This file is the thing to act on**, and the two ranked
backlogs in §5 are the point of the whole exercise.

---

## The set, counted

| What | Count | How measured |
|---|---|---|
| Journey cluster files | 8 | `ls docs/design/journeys/2026-08-23-*.md` minus this one |
| **Journeys** | **48** | `grep -c '^### J[A-H][0-9]' *.md` — 6 per cluster |
| — of them TRIPLEs (internal × external × learner) | **8** | `grep -c '^TRIPLE:'` — one per cluster, as the contract requires |
| **Steps** | **370** | `grep -c '^STEP '` |
| **Steps whose screen does not exist** (`SCREEN NONE`) | **95 — 25.7%** | `grep -c 'SCREEN   NONE'` |
| BREAKS bullets written | 469 | parsed from the eight `## BREAKS in this cluster` sections |
| **Distinct defects after dedup** | **369** | grouped by primary `file:line` citation |
| Defects named by more than one cluster | **47** | same grouping, `len(set(clusters)) > 1` |
| Journey-hit tags parsed | 661 | the `Hit by: J..` tags, deduplicated per defect |

**One quarter of this product's user journeys pass through a screen nobody has drawn or specced.**
That is the single largest fact in the set, and §6 says where those 95 steps concentrate.

---

## 1. How ENTERED and LEFT are defined here

Three different definitions were in use across the eight files, which made the coverage tables
incomparable. This map uses **one**, applied mechanically to the steps themselves rather than to
the authors' own tables:

> A journey **ENTERS** module *M* if any of its steps has `MODULE M`.
> A journey **LEAVES** module *M* if it has a step in *M* immediately followed by a step in a
> different module — that is, **the journey continues out of M**.

Sidebar navigation is deliberately **not** counted as leaving. The sidebar reaches all 15 sections
from everywhere (`src/App.jsx:215`), so counting it would make every row green and the metric
worthless. What the bar measures is whether the *work* carries onward — which is what the playbook
means by a module that is entered and never left.

Cells below were computed from the files, not copied from them. Where a cluster's own table
disagreed with its own journeys, this table governs and the difference is listed in §7.

---

## 2. The coverage matrix

The bar: every module **entered by ≥2 journeys and left by ≥1**.

| Module | Entered by (n) | Left by (n) | Bar met |
|---|---|---|---|
| `Portal` | 24 — JA1, JA2, JA4, JA5, JB2, JB3, JB4, JB5 +16 more | 20 — JA1, JA2, JA4, JA5, JB2, JB4, JB5, JC1 +12 more | ✅ |
| `Workspace` | 33 — JA1, JA2, JA3, JA6, JB1, JB2, JB4, JB5 +25 more | 29 — JA1, JA2, JA3, JA6, JB1, JB5, JB6, JC1 +21 more | ✅ |
| `Products` | 20 — JA3, JA4, JC1, JC3, JC5, JC6, JD1, JD3 +12 more | 16 — JC1, JC5, JC6, JD1, JD3, JE1, JE2, JE3 +8 more | ✅ |
| `Library` | 27 — JA5, JA6, JB2, JB4, JB5, JB6, JC1, JC6 +19 more | 24 — JA5, JA6, JB2, JB4, JB5, JB6, JC1, JC6 +16 more | ✅ |
| `Studio` | 9 — JD1, JD2, JD3, JD6, JE2, JE5, JE6, JG6 +1 more | 8 — JD2, JD3, JD6, JE2, JE5, JE6, JG6, JH3 | ✅ |
| `Problems` | 7 — JA6, JB1, JB2, JB3, JB5, JB6, JH3 | 7 — JA6, JB1, JB2, JB3, JB5, JB6, JH3 | ✅ |
| `Changes` | 3 — JB3, JB6, JG3 | 3 — JB3, JB6, JG3 | ✅ |
| `Projects` | 9 — JC2, JG1, JG2, JG3, JG4, JG5, JG6, JH2 +1 more | 9 — JC2, JG1, JG2, JG3, JG4, JG5, JG6, JH2 +1 more | ✅ |
| `Assets` | 13 — JB3, JB6, JC1, JC2, JC3, JC4, JC5, JC6 +5 more | 13 — JB3, JB6, JC1, JC2, JC3, JC4, JC5, JC6 +5 more | ✅ |
| `Business Rules` | 12 — JA1, JA3, JC2, JE1, JE3, JF1, JF2, JF3 +4 more | 11 — JA1, JA3, JE1, JE3, JF1, JF2, JF3, JF4 +3 more | ✅ |
| `Automations` | 4 — JC4, JC5, JF4, JF6 | 3 — JC4, JF4, JF6 | ✅ |

**All eleven modules meet the bar.** That is a real result and it should be read carefully,
because it is a statement about the *journeys*, not about the *product*.

### The distinction that matters

The journeys leave these modules **because the work genuinely continues** — a request becomes a
ticket, an incident becomes a problem, a gap becomes an atom. **The shipped product mostly cannot
follow them.** Measured directly from the code:

> **6 of the 15 shipped modules have no in-page exit at all** — Projects, Learning, Automations,
> Assets, ServiceCatalog and DesignSystem. Every `navigate(` call in those files targets the module
> itself. Leaving requires the sidebar or ⌘K. [Superseded on this point — noted 2026-11-28. Since 2026-11-27 a linked record opens as a card over the page the reader is on, "never by navigating to another module" (CLAUDE.md, "Restated 2026-11-27"). A module whose navigate() calls all stay inside it is no longer a defect in itself; the defect is a reference that cannot be opened in place. The same applies to the rows of §5b that rank this finding.]

So the honest reading of the matrix is: **the journeys cross boundaries the product does not.**
Two rows make this concrete rather than abstract:

- **`Assets`** — 13 journeys enter and 13 continue onward, yet `src/views/Assets.jsx` contains
  **18 `navigate(` calls and every one targets `'assets'`**. Ranked #7 in the unbuilt backlog.
- **`Business Rules`** — 12 journeys enter. The module's only in-page exit is a
  `navigate('catalog')` **inside an EmptyState** (`src/views/BusinessRules.jsx:800`), and its only
  inbound edge in the entire product is on the marketing page (`src/views/Landing.jsx:431`).
  Ranked #3 in the unbuilt backlog.

### Thin rows, named honestly

- **`Changes` — 3 journeys.** The lowest in the set. Changes is reached almost entirely through
  Problems (JB3, JB6) with one delivery route (JG3). Nothing raises a change from an *asset*, and
  nothing raises one from a *customer commitment*. That is a coverage gap in this set and it is
  also the shape of the product: `change` has no asset key at all (defect ranked below).
- **`Automations` — 4 journeys, 3 exits.** The module a person visits least, and the one whose
  runtime claims are weakest: its header sums **989 runs** against a log holding **11**.
- **`Studio` — 9 journeys.** Adequate, but seven of the nine come from two clusters (D and E), so
  the authoring side is proved narrowly.

---

## 3. The joins that work

Taken from the code-measured join tables rather than from the journey prose, because two clusters
filed several of the same pairs in different buckets. **works** = resolves *and* a surface reads it.

| Join | The record that carries it | Note |
|---|---|---|
| Portal → Workspace | the ticket itself: `catalogItemId`, `subformId`, `serviceItemId`, `formId`, `answers`, and either `requesterId` or `contactId`+`orgId`+`isExternal` | `src/views/Portal.jsx:891-921`. **The strongest join in the product** — a portal ticket is indistinguishable from one raised anywhere else |
| Portal → Approvals | `approval.targetType` + `targetId`, started for real at submit | `src/views/Portal.jsx:924`. The **only engine that runs on a real record** |
| catalog → knowledge | `item.knowledgeIds` — 127 items, 218 refs, 31 distinct, 0 dangling | gated by `test/smoke.js:216` |
| catalog → forms | `item.subformIds` — 174 items, 0 dangling | — |
| learning → knowledge | `module.lessonIds` — 31 modules, 47 refs, 29 distinct | **the Rule 0 spine** |
| problems ↔ tickets | `linkedTicketIds` ↔ `ticket.links`, 6/6 symmetric | the only symmetric link pair in the seed |
| Approvals → 8 modules | `TARGETS` (`src/views/Approvals.jsx:179-191`) | the widest live hub in the app |
| forms → config | `subform.routing.queueId` — **38 of 38** | no unrouted intake exists |
| assets → people / locations | `assignedToId`, `managedById`, `locationId`, history | person *and* place, as designed |

**Rule 0 is true in data today**, and this is the fact the journeys lean on hardest: **29 of 31
knowledge atoms are referenced by both a catalog item and a course module, with 0 orphans.** One
atom, one id, serving deflection and training at once. `test/smoke.js:301` only asserts ≥50%.

---

## 4. The joins that are missing

Ordered by how many journeys are blocked by the absence.

| Missing join | What the field would be, and where | Journeys blocked |
|---|---|---|
| **ticket → asset** | `ticket.assetId` / a `LINK_META.asset` entry at `src/views/Workspace.jsx:107-113` | 6 |
| **change → asset** | `change.assetIds[]`, symmetric with the unit's HistoryTrail | 5 |
| **Assets → anywhere** | any outbound `navigate(` in `src/views/Assets.jsx` | 5 |
| **Projects → anywhere** | any outbound `navigate(` in `src/views/Projects.jsx` | 6 |
| **Business Rules → Workspace** | the trace record that says which rule classified this ticket | 5 |
| **deflection → training** | `LessonRecord{ knowledgeId, source: 'deflection' }` — does not exist anywhere in `src/` | 9 |
| **Portal → problems / changes / status** | the portal store slice carries neither (`src/views/Portal.jsx:455-462`) | 9 |
| **Automations → Assets** | an automation node that touches a unit or a seat | 3 |
| **Library → Portal (with the atom)** | an atom id on the navigate; today it lands on `published[0]` | 3 |
| **notification → every person** | *no notification record exists at all* — see §6 | not counted; see below |

`change` carries `affectedServices`, `affectedLocationIds` and `affectedCatalogItemIds` and **no
asset key** — so a change can say which sites and which catalog items it touches, and never which
units. That is why ticket→asset and change→asset both sit near the top.

---

## 5. The build backlog

**Two lists, not one.** A leak that exists today and a screen that was never drawn are different
kinds of work and cannot be ranked against each other.

- **Defect** — the product does something wrong today: a leak, a lie on screen, a write that does
  not happen, a link that resolves to the wrong record.
- **Unbuilt** — a capability that was never built: a `SCREEN NONE`, a W12.x item, a W12.7 component.

Both ordered by **journeys hit**, tie-broken by **clusters spanned** (breadth = a substrate problem
rather than a module bug). `J` = journeys hit. `CL` = clusters that independently found it.

> **A known distortion in the `J` column, disclosed rather than hidden.** Four journeys are written
> twice under two cluster letters, because eight authors worked in parallel: **JA6 ≈ JH1 steps 5–7**
> (both Sam Whitfield on TKT-4805), **JD1 ≈ JE1** (both rank the same 44 dead ends by demand),
> **JC6 ≈ JH6** (both the leaver, triggered by TKT-4820), and **JB5 / JE5** (two TRIPLEs running on
> the same atom, `kb-webhook-setup`, making the same finding). Where both members of a pair hit one
> defect, its `J` is one too high — this affects rows 6, 8 and 15 below, each by one, and changes no
> ordering. The ownership ruling for a future pass: **H** keeps the Sam traversal and A cuts JA6 to
> its Products→Library half; **E** keeps the ranked desk backlog and D cuts JD1 to the authoring
> queue; **C** keeps the estate half of the leaver and H the subject half; and **JE5** re-spines onto
> `kb-import-catalog`, which is also draft and also external and makes the branch-publish argument
> without re-running JB5's.

### 5a. Defects — the product does something wrong today

| # | J | CL | Defect | What the person experiences | Cite | Existing item |
|---|---|---|---|---|---|---|
| 1 | 9 | 5 | **Reading is never recorded** | A customer reads the guide that answers their question and nothing counts it — not toward the course it is a lesson in, not toward deflection. `LessonRecord` does not exist in `src/`. | `src/views/Portal.jsx:865` | **W9.3** |
| 2 | 9 | 3 | **The portal store slice carries no problems, changes, enrolments or SLA** | A customer in an outage cannot be told a fix is scheduled; a learner sees the same page whether they are four lessons in or none. | `src/views/Portal.jsx:455-462` | new |
| 3 | 8 | 6 | **The answer badge counts references, not visible answers** | A row promises "2 answers" and opens one, or none. On `/support` **10 nodes overstate and 3 deliver nothing**; on `/help`, 22 and 7. | `src/views/Portal.jsx:170` vs `:672` | new |
| 4 | 8 | 5 | **No SLA is derived at intake** | Every portal submission writes `slaPolicyId: null`. The clock a customer was promised by their plan never starts. | `src/views/Portal.jsx:917` | new *(W9.11 names only the queue)* |
| 5 | 8 | 4 | **The clock is frozen a week before today** | `NOW` is pinned to `2026-08-16`. Every warranty countdown, renewal band and notice deadline is 7 days stale. | `src/store/store.js:189` | new |
| 6 | 7 | 3 | **Assets can create and delete nothing** | The estate module has 0 `addTo`/`removeFrom` calls. A renewal decision produces no work, and a seat cannot be added or released. | `src/views/Assets.jsx:984` | new |
| 7 | 6 | 3 | **No ticket can point at an asset** | TKT-4813 "MacBook Pro screen flickers when docked" cannot reach the MacBook, its warranty or its AppleCare contract. | `src/views/Workspace.jsx:107-113` | new |
| 8 | 5 | 3 | **The work record is a modal** | Against the settled records-are-pages rule. 12 record types open as modals, so a record and its context cannot be on screen together. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.] | `src/views/Workspace.jsx:1541` | new |
| 9 | 5 | 2 | **No rule executor on any real path** | `runRules` has exactly one caller — the tester. 11 enabled rules with 47 actions have never touched a record. | `src/views/BusinessRules.jsx:204` | **W9.11** |
| 10 | 5 | 2 | **The portal has no identity** | The internal requester is hardcoded to Sarah Johnson and the external one to Dana Whitmore, so **a Starter founder's ticket is filed against an Enterprise org and gets an Enterprise clock**. | `src/views/Portal.jsx:590` | new |
| 11 | 4 | 4 | **Prerequisites gate nothing** | Two prerequisite systems exist; only the weaker-scoped one runs. 13 atoms carry `prerequisiteIds` that stop nobody. | `src/views/Learning.jsx:231` | **W9.5** |
| 12 | 4 | 3 | **A course can certify without the quiz** | Completion closes on lessons alone and invents a score of 100. | `src/views/Learning.jsx:380` | new |
| 13 | 4 | 2 | **The dead end is a single blue banner** | 44 authored dead ends (47 at `/help` runtime) end in "No request form attached" — authoring vocabulary, no body, no next step, shown to an end user. | `src/views/Portal.jsx:2697` | **W9.1** |
| 14 | 4 | 2 | **On-create rules never run on a real submission** | Replayed over the 23 seeded tickets, **9 would classify differently** — 2 change queue, 3 priority, 3 gain a label, plus 1 approval and 2 tasks that do not exist. | `src/views/BusinessRules.jsx:1879` | **W9.11** |
| 15 | 4 | 2 | **The ticket's catalog address is never read by the agent** | `src/views/Workspace.jsx` has zero references to `knowledgeIds`. The address is the reason the agent knows anything, and the agent side never opens it. | `src/views/Workspace.jsx:2330` | new |
| 16 | 4 | 2 | **Resolving writes one field; there is no `resolvedAt`** | 0 of 23 tickets carry it, so `slaFor` substitutes `updatedAt` and one later comment silently flips a historical SLA verdict. | `src/views/Workspace.jsx:253`, `:1563` | new |
| 17 | 4 | 1 | **Effort is collected and thrown away** | Estimates are entered and never compared to tracked hours (474h estimated vs 178h tracked). | `src/views/Projects.jsx:285-289` | new |
| 18 | 3 | 3 | **Catalog's linked-asset rows are inert and unlabelled** | The rows do not click, and 0 of 52 assets carry a `name`, so all 14 rows read `lic-figma`, `lic-ms365-e3` on both lines. | `src/views/Catalog.jsx:1273` | **W9.12** |
| 19 | 3 | 3 | **A missing audience is visible to everyone** | `Portal.jsx:178` returns `true` for an undeclared audience; the editor and its filter both say Internal. 37 items and 26 of 35 subcategories are undeclared. | `src/views/Portal.jsx:178` vs `Catalog.jsx:869`, `:440` | **W9.8** |
| 20 | 3 | 2 | **The gate counts drafts and misses archives** | A draft atom is hidden in the help centre and rendered in full on the Academy — the customer being *trained* on a fix reads it while the customer *reporting* that fault gets a blank card. | `src/views/Portal.jsx:182`, `:3804-3807` | new |
| 21 | 3 | 2 | **A requester can approve their own request** | `canDecide()` checks stage membership and prior decision only. Mike Chen can authorise his own emergency change alone under rule `any`. | `src/lib/approvals.js:202` | new |
| 22 | 3 | 2 | **The subform Builder has no draft** | Every keystroke patches the store, so adding a required field takes effect for the next real submission. | `src/views/Forms.jsx:871` | **W9.10** |
| 23 | 3 | 2 | **The reuse index is blind to the service catalog** | 17 service items carrying 24 atom references appear in no reuse panel and no delete-cascade warning. | `src/views/Knowledge.jsx:236` | new |
| 24 | 3 | 2 | **The library's portal exit loses the atom** | "Open customer portal" navigates with no atom id, landing on `published[0]` — the internal help centre. | `src/views/Knowledge.jsx:755` | new |
| 25 | 3 | 2 | **Who assigned the work is discarded** | `enrollment.assignedById` is present on all 37 and rendered nowhere. | `src/views/Learning.jsx:976` | new |
| 26 | 3 | 2 | **The editor defaults audience the opposite way to the runtime** | Two sites say Internal, one says everyone. Whichever an author trusts, the other is wrong. | `src/views/Catalog.jsx:869`, `:440` | **W9.8** |
| 27 | 3 | 2 | **No owner on a catalog node** | 0 of 267 nodes carry `ownerId`, so the owner pill at `Catalog.jsx:929` has never rendered and no backlog row can be addressed to anyone. | `src/views/Catalog.jsx:929` | **W12.2** |

**Also verified and worth naming even though they sit below the cut:** the two `scheduled` rules
can never fire because `setInterval` appears **0 times** in `src/`; `derivePriority` only reads
answers where `typeof v === 'string'`, so the checkbox whose help text promises "anything blocking
revenue is treated as urgent" is invisible to it; both "Preview in portal" buttons navigate with
params `Portal.jsx` never reads (**W9.9**); global search cannot open the record for 6 of its 15
target types, and all 267 catalog hits open the same wrong node; and `ActivityFeed.jsx` — 24
cross-module edges, the best join map in the repo — is imported by nothing.

### 5b. Unbuilt — capabilities that were never built

| # | J | CL | Capability | Cite | Existing item |
|---|---|---|---|---|---|
| 1 | 9 | 5 | **The `class` and `category` tiers do not exist.** Every breadcrumb in all 42 specs is five crumbs; the seed has three (`product → subcategory → item`) and `CHILD_TYPE` is a 1:1 map [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.] | `src/views/Catalog.jsx:49` | **W12.1** |
| 2 | 9 | 3 | **0 of the 6 shared DS components exist** — `NodeCard`, `ReadinessStrip`, `AttachDrawer`, `DeltaPanel`, `SelectionBar`, `TraceRail`. One private local in `Portal.jsx` | `src/views/Portal.jsx:2078` | **W12.7** |
| 3 | 7 | 2 | **Business Rules has no in-page exit** — its one outbound edge is inside an EmptyState; its one inbound edge is the marketing page | `src/views/BusinessRules.jsx:800` | new |
| 4 | 6 | 1 | **Projects has no in-page exit** — all 7 `navigate(` calls target `'projects'` (e.g. `:1034`) | `src/views/Projects.jsx` | new |
| 5 | 5 | 4 | **There is no triage bench** — the desk cannot filter to the breaching work; 6 tickets are breaching and nothing surfaces them together | `src/views/Workspace.jsx:800` | new |
| 6 | 5 | 2 | **There is no meeting record** — no field on a project holds notes, and no action becomes a scheduled task | `src/views/Projects.jsx` | new |
| 7 | 5 | 1 | **Assets has zero outbound navigations** — 18 `navigate(` calls, all to `'assets'` | `src/views/Assets.jsx` | new |
| 8 | 4 | 1 | **No configuration record carries a version, owner, audience or timestamp** — so publish-as-delta cannot be built on rules, policies or automations | `src/store/seed/rules.js:124-142` | **W12.4** |
| 9 | 4 | 1 | **Six of the seven Delivery screens are specced and undrawn** | `docs/design/specs/2026-08-23-projects.md` | **W12.9** |
| 10 | 4 | 1 | **No portal screen exists anywhere in the design record** — see §6 | `docs/design/2026-08-23-mockups.md:13-26` | **W12.9** |
| 11 | 3 | 2 | **No intake can raise delivery work** — nothing in the catalog routes to a project | `src/store/seed/forms.js` | new |
| 12 | 3 | 2 | **There is no closure record** — a project cannot be closed as a publish, only stopped | `src/store/schema.js:194-215` | new |

#### Merges

469 bullets collapsed to 369 distinct defects by grouping on the primary `file:line`. The largest
merges, where one defect had been given a different name in every cluster that found it:

- `Portal.jsx:170` — **6 clusters, 4 names**: "the help badge counts references" (E) · "help badge
  counts references, not visible answers" (G) · "answer badge counts references, not visible
  answers" (B) · "the leaf answer badge overstates" (D).
- `Catalog.jsx:49` — **5 clusters**: "the class tier does not exist" (E) · "the category tier does
  not exist" (E) · "the routing address is three tiers where every spec breadcrumb is five" (F) ·
  "the five-tier address does not exist" (D).
- `Portal.jsx:917` — **5 clusters, 4 names**: "no SLA is derived at intake" / "no clock is derived
  at intake" / "portal submission derives no SLA" / "No SLA is set at intake".
- `Portal.jsx:865` — **5 clusters**: "reading in the portal is recorded nowhere" · "reading is never
  recorded" · "reading is not recorded anywhere" · "deflection reception is discarded".
- `Learning.jsx:231` — **4 clusters**: "two prerequisite systems exist and only the weaker-scoped
  one runs" / "…only the weaker one runs" / "prerequisites gate nothing" / "atom prerequisites gate
  nothing".
- `store.js:189` — **4 clusters**: "a seeded record is stamped after the frozen clock" · "the clock
  is frozen a week before today" · "frozen clock" · "every day-count in Assets is seven too high".

---

## 6. What the journey layer found that the lifecycle layer did not

The lifecycle plans and their two critiques already recorded a great deal. Honestly separated:

### New — nobody had these before this pass

1. **The Portal is undesigned.** Its three highest-volume published forms carry **2,282
   submissions a month** (612 + 486 + 1,184; `src/store/seed/forms.js:623`, `:641`, `:657`), and its
   door, drill, address card, intake, receipt, my-requests and Academy appear in **none of the 20
   drawn screens and none of the 42 screen specs**. The product's busiest surface has no design.
   This is why 95 of 370 steps read `SCREEN NONE`.
2. **A requester can approve their own request** (`src/lib/approvals.js:202`).
3. **The Academy renders drafts the help centre hides.** The lesson path applies neither
   `publishedAtom()` nor `audienceMatch()`, so the customer being *trained* on a fix reads it in
   full while the customer *reporting* that fault gets a blank card.
4. **The portal has no identity**, so plan-derived behaviour can never be exercised: a Starter
   founder's ticket is filed against an Enterprise org.
5. **The answer badge overstates** — measured 10/3 external, 22/7 internal.
6. **`derivePriority` ignores non-string answers**, so the urgency checkbox is inert.
7. **No SLA is derived at intake** — W9.11 named only the queue.
8. **A course certifies without the quiz, and invents a score of 100.**
9. **The portal offers an unauthenticated customer one click into the internal desk**
   (`src/views/Portal.jsx:1500`, `:2605`).
10. **`ActivityFeed.jsx` is dead code** carrying the repo's best cross-module join map.

### Confirmed — the critiques were right

`problem.workaround` holds prose *and* a `knowledgeId` (Rule 0 broken in the model);
`resolvedByChangeId` is a scalar against a real fan of three; **change→asset does not exist**; the
six W12.7 components do not exist; the `class` tier does not exist; undeclared audience is handled
inconsistently.

**Extended:** the critique said *one* workaround atom does not match its problem. Measured, it is
**three of four** — only `kb-screen-flicker` (PRB-205) genuinely answers its workaround, and that
is the one atom with `audience: both`. Separately, **PRB-204 publishes an `audience: internal` atom
to the portal**.

### Corrected — numbers that were wrong in the record

See §7.

### Still missing, and nobody wrote them

- **The approver's journey.** The approval engine is the *one* engine that runs on real records — 7
  approvals, 7 policies, 13 stages, started for real by `Portal.submit()`. No journey is written
  from the approver's side, and defect #21 (self-approval) was found from the outside.
- **The notification.** It is the join that would reach every person in the product, and it exists
  in no join table because **no notification record exists at all** — 9 of the seeded rule actions
  are `notify` and there is nothing for them to write to.

Both are the first work the next journey pass should do.

---

## 7. Corrections

Every number here was re-derived before being changed. Commands are `bun -e` imports of the seed
unless stated.

| # | What | Was | Now | Where it was wrong |
|---|---|---|---|---|
| 1 | W9.1's dead-end breakdown | "28 in Application & Software, 1 in Workplace" (= **29**) | **23 · 15 · 5 · 1 across four roots = 44** | `plan.md:136` — the *total* was corrected 29→44 in an earlier pass and the breakdown beneath it was left in its old shape |
| 2 | W9.1's audience claim | "all `audience: internal`" | **29 internal, 15 with no audience key at all** | `plan.md:138` |
| 3 | W9.1's escape hatches | "8 of them are 'Not listed'" | **12** | `plan.md:137` |
| 4 | Rule triggers | "All 12 rules are `trigger: 'on_create'`" | **9 `on_create`, 2 `scheduled`, 1 `on_status_change`**; 11 of 12 enabled | `plan.md:163`. The correction makes W9.11 *worse*: the 2 scheduled rules can never fire, because `setInterval` appears 0 times in `src/` |
| 5 | Screen specs remaining | "24" | **36** (42 written, 6 drawn) | `plan.md:203` W12.9 |
| 6 | Ticket count | "22 records … Eleven internal" | **23 / 12 internal** | `src/store/seed/service.js:28`, the seed's own header |
| 7 | Service items without a policy | "Nine of the twenty-three" | **8** — and the list given includes VPN, which *does* declare `pol-access-grant` | `src/store/seed/servicecatalog.js:20` |
| 8 | External answer-badge overstatement | 14 overstate / 4 deliver nothing | **10 / 3** on `/support` (`/help` is 22 / 7) | clusters A and B, from a stale reconciliation figure. Re-derived by replaying the real `audienceMatch` + `publishedAtom` per form |
| 9 | Asset history events unperformable | 41 of 76 | **42** (38 received + 2 repair + 1 retire + 1 lost) | cluster C |
| 10 | `ticket.answers` | "all 23 carry `answers: {}`" | **0 of 23 carry the key at all** — `'answers' in t` → 0. The only `answers` objects are on *approvals* | cluster F. The conclusion strengthens: 3 of the 5 `start_approval` actions key on paths no ticket has |
| 11 | Contracts | 3 | **13** | a measurement file quoted three examples as the total |
| 12 | ActivityFeed edges | 25 | **24**, spanning `:123-148` | a measurement file |

### Two corrections that went the other way

- **The catalog specs do not contradict themselves.** Cluster A reported 44 / 43 / 47 on three
  screens as a spec defect. Re-derived, **all three are correct for their own scope**: 44 authored
  catalog-wide, 43 the Technology-class subtotal (of 175 items, 132 answerable), 47 the `/help`
  runtime count (of 197, 150 answerable) after `publishedAtom()` and `audienceMatch()` run — 26
  Applications & Software · 15 Microsoft 365 · 5 Network & Security · 1 Workplace & Facilities, 13
  of them "Not listed". The finding was withdrawn. What *is* missing is a **scope label** on the
  number, which is now recorded as `unbuilt`.
- **The playbook's persona list is wrong and the seed is right.** `docs/playbooks/user-journeys.md`
  calls Sam Whitfield a "Support Team Lead, the creator in Studio", Lisa Park an "employee
  requester", and Priya Raman an "approver". The seed has Sam as **Support Agent (new)** — he is the
  seeded day-one hire — Lisa as **Support Team Lead**, and Priya as an **Engineer** who is not in
  `AGENTS` at all, which is exactly what makes her the right internal requester. All 48 journeys use
  the seed.

---

## 8. How to read this with the rest of the design record

| Layer | Answers | Lives in |
|---|---|---|
| Lifecycle plan | What stages does a *thing* pass through? | `docs/design/2026-08-23-lifecycle-plans.md` |
| Screen spec | What is on this one screen? | `docs/design/specs/` — 7 files, 42 specs |
| **User journey** | What does one named person do, across modules, to get one thing done? | this directory |

The cluster files, and what each proves:

| File | Cluster | Proves |
|---|---|---|
| `2026-08-23-raise-and-resolve.md` | A | The runtime spine: intake → triage → work → answer → verdict |
| `2026-08-23-escalation-chain.md` | B | incident → problem → known error → change → PIR, and Rule 0 at containment |
| `2026-08-23-provision-and-estate.md` | C | Allocation as one record: entitlement, held by somebody, under paper that expires |
| `2026-08-23-gap-to-atom-to-course.md` | D | Library + Studio: gap → atom → placement → learner |
| `2026-08-23-build-the-catalog.md` | E | The build lifecycle: class desk, dead ends, delivery, publish-as-delta |
| `2026-08-23-configuration.md` | F | Business Rules + Automations, and whether any of it actually fires |
| `2026-08-23-delivery.md` | G | Projects: charter, brief, board, schedule, repo, close |
| `2026-08-23-person-day-reply.md` | H | The person record, the reply, and the day-one traversal |
