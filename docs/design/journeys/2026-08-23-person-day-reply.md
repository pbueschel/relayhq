# Journeys — H · The person, the day, the reply

Authored 2026-08-23 against the seed at `src/store/seed/` and the views at `src/views/`. Cluster H of
eight. Every count below is either quoted verbatim from
`measure/00-reconciled.md` or re-derived here with the command printed beside it. Every `file:line`
in a BREAKS line was opened with `sed -n 'Np'` before it was written down. **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** (1) findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27); the same applies to steps that need the Work Record's three panes. (2) findings that the `class` and `category` tiers do not exist: `plan.md` W12.1 was withdrawn on 2026-11-27 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

Two clocks are named explicitly throughout, because they disagree: the **app clock** is frozen at
`2026-08-16T09:00:00` (`src/store/store.js:189`) and **today** is 2026-08-23. No countdown appears
below without the clock that produced it.

---

## What this cluster proves

RelayHQ claims a person as a subject in four places — the desk assigns work to one, the estate issues
hardware to one, the curriculum places courses on one, and the approval chain resolves a manager from
one. This cluster walks all four and finds that **the subject itself has no record**: `src/App.jsx:31-47`
has 16 route sections and none is a person, `src/components/ActivityFeed.jsx:123-148` maps 24 target
kinds and none is a person, `src/views/Approvals.jsx:179-191` maps 11 approval targets and none is a
person, and 42 screen specs draw 42 screens of which none is a person. Three views carry three private,
mutually incompatible person resolvers instead (`src/views/Workspace.jsx:324`, `:338`,
`src/views/Learning.jsx:242`).

Three joins it proves **work**, and they are worth as much as the failures. A public reply stamps
`firstResponseAt` and an internal note deliberately does not (`src/views/Workspace.jsx:1505`) — the
audience split on the reply is correct and no gate asserts it. The desk merges tickets, tasks,
approvals **and** enrollments into one list (`src/views/Workspace.jsx:706-709`), which is the strongest
three-product join shipped anywhere in the product. And problem↔ticket links are symmetric 6 of 6, so
an agent standing on TKT-4802 reaches PRB-202 and back.

Four it expects to find missing, and does. **Identity is a constant and there are three different
constants** — the desk is always Alex Rivera (`src/store/seed/index.js:26`), the external portal is
always Dana Whitmore (`src/views/Portal.jsx:590`), the internal portal is always Sarah Johnson (`:593`)
— so "Devon's day" and "Mei's portal" are unreachable states of the shipped product. **The reply exists
and the context around it does not**: a correct two-lane composer ships
(`src/views/Workspace.jsx:1389`, used at `:1665`) on a record that never reads the requester's own
intake answers and never reads the catalog address that would supply the guidance. **The joiner and the
leaver are strings in a ticket title**, and the asymmetry is exactly the one you would predict from a
product that can dismiss a person it cannot create: `off-person` is a `user` reference
(`src/store/seed/forms.js:404`) while `nh-name` is free text (`:371`). And **nothing in the product has
a time of day**, so JH4's day cannot be drawn on today's model at all.

JH6 runs JH1 backwards over the same modules to test whether each join survives reversal. It does not.

---

## Coverage

Eleven modules, six journeys. `MODULE` names follow contract §3 — `Approvals.jsx` is written as
**Workspace** (W12.6 makes it a lens), and `Forms.jsx` / `Catalog.jsx` are written as **Products**.

| Module | ENTERED by | LEFT by | Note |
|---|---|---|---|
| `Portal` | JH1, JH3, JH5, JH6 | JH1, JH3, JH5, JH6 | |
| `Workspace` | JH1, JH2, JH3, JH4, JH5, JH6 | JH1, JH2, JH3, JH4, JH5, JH6 | the hub of the cluster |
| `Problems` | JH3 | JH3 | **entered once.** Cluster B owns the escalation chain; H only proves the reply cannot reach the answer the problem is holding |
| `Changes` | — | — | **entered zero times.** B owns the change chain and G owns the release; faking a crossing to green this row would violate contract §3. Stated, not hidden |
| `Projects` | JH2, JH4 | JH2, JH4 | |
| `Assets` | JH1, JH2, JH6 | JH1 (carried), JH2 (no carrier), JH6 (no carrier) | the two uncarried exits are the finding — see Joins |
| `Products` | JH1, JH6 | JH1, JH6 | |
| `Library` | JH1, JH2, JH3, JH4, JH5, JH6 | JH1, JH2, JH3 (no carrier), JH4 | **JH5 and JH6 end inside Library.** The learner leg has no onward record and the leaver's enrolments have no closing verb |
| `Studio` | JH3 | — | **entered once, left never.** Cluster D owns authoring. The dead end is the finding: there is no verb that promotes a reply into an atom |
| `Business Rules` | JH1, JH6 | JH1, JH6 | |
| `Automations` | — | — | **entered zero times.** Cluster F owns the automation runtime |

Four modules are reported as gaps rather than covered: **Changes** and **Automations** are entered by
no journey in this cluster, **Studio** is entered and never left, and **Problems** is entered by one
journey. Contract §3 calls a module entered and never exited a finding; two entered by nobody here are
a deliberate boundary, not an omission.

---

## Corrections the planner's brief required, each re-verified

Contract §2 and §7 make a corrected cite a deliverable. Sixteen were found; each was opened with
`sed -n 'Np'` or re-derived with the command shown.

1. **TKT-4805 is Sam's ticket, not Devon's.** The cluster brief pairs Devon Okafor with Mei Tanaka for
   the reply journey. `src/store/seed/service.js:178` sets `assigneeId: USR.SAM`, and Lisa Park's
   internal note at `:189` addresses Sam by name. Devon's two external tickets are TKT-4802 and
   TKT-4811, both **Ravi Menon** `con-2` (Store Systems Lead, Lumen Retail Group, Enterprise, 420
   seats, CSM Lisa Park, not VIP — `src/store/seed/people.js:108`). JH3 is written on Devon + TKT-4802
   + Ravi Menon; Mei stays with Sam in JH1 and holds the external leg of JH5.
2. **Mei Tanaka is a learner.** `enr-mei-admin` — `crs-customer-admin`, `in_lesson`, current lesson
   `kb-account-locked`, due 2026-09-20, `learnerKind: 'contact'` — exists at
   `src/store/seed/learning.js:1141`. The external leg of the TRIPLE therefore has a real learning row
   in the data, which makes "the portal has no learner surface" a finding about a reader, not about a
   missing record.
3. **The Work Record renders more than two sections.** The planner's "exactly two sections" is wrong.
   `src/views/Workspace.jsx:1571-1667` renders a MiniHeader, a `PartyRow` with an expandable Details
   grid (`:1152-1176`) that does show org, plan, seats, CSM, VIP, timezone, phone and customer-since,
   a three-tab chip bar Properties / People / **Intake** (`:1200-1250`), four pickers, Description
   (`:1637`), an SLA panel (`:1645`), Linked items (`:1647`) and Conversation with the composer
   (`:1655`, `:1665`). What it does **not** render is precise and worse: the Intake tab prints the
   form's *name* (`:1242`) and never the answers, and the catalog address is read nowhere.
4. **`grep -n catalogItemId src/views/Workspace.jsx` returns one hit, not three** — a write of `null`
   on the agent create path at `:2330`. `grep -n answers src/views/Workspace.jsx` returns one hit, a
   write at `:2212`.
5. **`prb-sync-334`'s workaround is `null`, not absent.** `src/store/seed/service.js:830`. It also
   carries a full RCA timeline at `:832-843` whose first statement *is* the answer — so the answer
   exists twice inside the product and neither copy can reach the customer.
6. **"Aisha Rahman" appears six times in `src/`, "Marcus Bell" once.**
   `grep -rn "Marcus Bell\|Aisha Rahman" src/` → `service.js:483` (title), `service.js:627` (title),
   `service.js:1610` (apr-3 subject), `activity.js:170`, `:173`, `:221`. The joiner has a name in an
   approval subject and three activity rows; the leaver has one string. Neither is a record.
7. **The queue filter drops every non-ticket row, not only approvals.** `taskItem` sets
   `queueId: null` (`src/views/Workspace.jsx:455`), `approvalItem` at `:492`, `learningItem` at `:542`;
   `passes` returns false for `null` against a non-empty selection (`src/ds/header.jsx:398-401`).
8. **`learningItem` fabricates the priority at `:541`, not `:534`.**
9. **`matchesAssignment` is defined at `:578`; `sortItems` at `:651`.**
10. **`Portal.submit()` resolves the queue across three lines**, `:883-885` — `wantedQueueId`,
    `routed`, then `queue = routed || defaultQueue`. It writes `slaPolicyId: null` at `:917`.
11. **TKT-4819 is `resolved`, not open**, and Alex's internal note reads "the onboarding curriculum
    should cover **macros in week one**" (`src/store/seed/service.js:616`).
12. **`s.currentUser` has two writers**, `src/store/schema.js:221` (null) and
    `src/store/seed/index.js:26` (the only one that sets a person).
13. **The Assets module holds 19 person-assigned units, not 18.**
    `bun -e "…ASSETS.filter(a=>a.assignedToId).length"` → 19, across 15 distinct holders.
14. **`docs/design/specs/2026-08-23-workspace.md:155` miscounts the `Stat` tiles.** It says Workspace
    and Approvals are "the only two of fifteen with zero `<Stat` tiles". Measured
    `for f in src/views/*.jsx; do echo "$(grep -cE '<Stat($|[ />])' $f) $f"; done | sort -rn` →
    **6 of 16 view files use `Stat` (Catalog 9, Problems 4, Learning 4, DesignSystem 4, BusinessRules
    4, ServiceCatalog 3) and 10 do not**, Assets, Changes, Projects, Approvals and Workspace among
    them. The spec's substantive claim — that the desk derives six counts and prints one — holds and is
    used below; its arithmetic does not.
15. **R1-6's grep is true as written and misleading as read.** `grep -rln DIRECTORY src/views/`
    returns one file — `src/views/Changes.jsx`, and the hit at `:2680` is a **code comment**. The store
    slice `s.directory` is read by **13 of 16 view files** (`grep -ln "s\.directory" src/views/*.jsx`);
    only Landing, DesignSystem and ServiceCatalog do not. The finding is not that nobody reads the
    directory — it is that thirteen views read it as a name lookup and none of them opens a person.
16. **The Workspace's location fallback is dead code.** `src/views/Workspace.jsx:101` renders "Austin
    support centre", but `resolveRequester` reads `data.locations` first (`:358-360`) and
    `src/store/seed/index.js:59` always populates it, so the string that reaches a screen is
    `loc-aus.name` = "Austin Support Center" (`src/store/seed/assets.js:108`). The three-spelling
    finding stands and is sharper: one place, three spellings, only one of which belongs to an id.

Numbers used verbatim from `00-reconciled.md`: 267 catalog nodes (product 6 · subcategory 35 · item
226 · **class 0** · category 0) · 44 dead ends · 37 items and 26 subcategories with no `audience` key ·
31 atoms, **29 of them referenced by both a catalog item and a course module** · 23 tickets (11
external / 12 internal), **6 breaching at the app clock** (TKT-4801, 4802, 4808, 4809, 4813, 4820) · 5
problems · 9 changes · 7 approvals · 17 directory people · 6 contacts · 4 organizations · 11 job
functions · 52 assets (38 hardware / 14 software) · 11 asset models · 9 locations · 13 contracts · 53
tasks · 4 projects · 37 enrollments · 12 rules (`on_create` 9 · `scheduled` 2 · `on_status_change` 1,
11 enabled) · 38 subforms at runtime, all 38 routed · 42 screen specs, 6 drawn, 36 remaining · **0 of
6 W12.7 shared DS components exist**.

Measured here, with the command:

| What | n | Command |
|---|---|---|
| Alex Rivera's default desk (`assignment: ['mine']`) | **20** = 5 tickets + 11 tasks + 2 approvals + 2 enrollments | replicated `matchesAssignment(['mine'])` over the four row builders |
| Devon Okafor's desk, if it could be opened | **9** = 2 + 2 + 0 + 5 | same |
| Sam Whitfield's desk | **6** = 1 + 0 + 0 + 5, of which 5 outstanding | same |
| Patricia Davis's desk | **2** = 2 + 0 + 0 + 0 | same |
| Distinct learners with an enrollment | **15** (9 employees, 6 contacts) | `new Set(ENROLLMENTS.map(e=>e.learnerId)).size` |
| Assets with `assignedToId` / distinct holders | **19 / 15** | `ASSETS.filter(a=>a.assignedToId)` |
| Person-level licence allocations / distinct people holding one | **22 / 11** | tally `allocations[].type === 'person'` |
| Named seats held by `usr-sam` | **0** | same predicate, filtered |
| Tasks assigned to `usr-sam` | **0** | `TASKS.filter(t=>t.assigneeId==='usr-sam')` |
| Tasks carrying a `kb-` reference | **0 of 53** | `TASKS.filter(t=>JSON.stringify(t).includes('kb-'))` |
| Tasks carrying `links` | **0 of 53** | `TASKS.filter(t=>t.links?.length)` |
| Tasks carrying a time of day | **0 of 53** | `String(t.dueDate).includes('T')` |
| Task estimate vs time spent | **474h / 178h** | sums of `estimateHours`, `timeSpentHours` |
| Catalog leaves referencing `kb-import-catalog` / `kb-laptop-setup` / `kb-storefront-setup` | **6 / 7 / 8** | recursive walk of `CATALOG` |
| Distinct atoms used as a course lesson | **29 of 31** | `new Set(COURSES[].modules[].lessonIds)` |
| `STATE_KEYS` collections | **33**, with no `blocks`, no `busy` and no unified person | `src/store/schema.js:194-215` |

---

### JH1 — Work my first enterprise ticket, from the kit on my desk to the reply I owe

The highest-crossing journey in the set: six modules, ten steps, nine boundary crossings. Deliberately
titled around Sam's first *enterprise* ticket rather than his first day, because three records date his
first day differently and step 1 is where that shows.

```
JOURNEY: Get from the laptop on my desk to a reply Mei Tanaka can act on
PERSONA: Sam Whitfield `usr-sam` · Support Agent (new) · Support, Northwind Systems · role `agent` ·
         jobFunction `support-agent` · loc-aus · manager `usr-lisa` Lisa Park
         [verified `src/store/seed/people.js:34` (AGENTS), `:49` (MANAGERS), `:62` (LOCATION_OF)]
TRIGGER: TKT-4805 "Bulk catalog import stalls at 40% for files over 20,000 rows" is assigned to Sam at
         2026-08-16T08:40 (`src/store/seed/service.js:178`, `:194`) and Lisa Park adds an internal note
         twelve minutes later naming the guide he should read first: "Sam, this is a good first
         enterprise ticket for you — the import guide (Import your catalog) covers the row-count
         ceiling and Mei has already done the workaround. Read it before you reply."
         (`src/store/seed/service.js:189`, internal, author `usr-lisa`, 2026-08-16T08:52)

STEP 1
  MODULE   Assets
  SCREEN   docs/design/specs/2026-08-23-assets.md#1. The estate node card
  DOES     "Before I answer anybody I want to know what I am holding. Where did this laptop come from
            and who owns it if it breaks?"
  SYSTEM   Resolves `ast-lt-0158` by `assignedToId: usr-sam`; derives the manager of record from
           `asset.managedById` (null) falling through to `mdl-mbp14.managedById` = `usr-emma`; resolves
           `contractId: ctr-applecare`; renders the two-event `history[]`.
  SEES     "NW-LT-0158 · MacBook Pro 14\" (M3 Pro) · C02WD5KJP0YR · deployed · Austin Support Center ·
            managed by Emma Williams · AppleCare for Enterprise to 14 Jan 2028 · next-business-day
            on-site in Austin · warranty to 22 Jun 2029."
           "Received 29 Jun 2026 by James Brown to Bolingbrook Warehouse · checked out 1 Jul 2026 by
            Emma Williams to Sam Whitfield — New hire kit issued at Austin onboarding."
  BREAKS   The estate says Sam started on 1 July, the curriculum says 4 August, and Sam himself says
           "second week" on 7 August. Three records date one person's first day and nothing reconciles
           them, because nothing joins them: `src/store/seed/assets.js:303` (checkout 2026-07-01),
           `src/store/seed/learning.js:887` (`assignedAt: '2026-08-04'` on all five of Sam's
           enrollments), `src/store/seed/service.js:614` (Sam's own comment "Sorry if this is obvious —
           second week.", 2026-08-07). No record in the seed carries a `startDate`, `hireDate` or
           `joinedAt` for a person — `grep -c "startDate\|hireDate\|joinedAt" src/store/seed/people.js`
           returns 0 — so there is no field the answer could live in.
  BREAKS   The AppleCare card names Chicago and New York for four-hour response and Sam is in Austin,
           but the contract is a scalar on the asset (`asset.contractId`, 33 of 52) and the site is a
           different scalar (`asset.locationId`), and no surface reads them together. Cluster C owns
           the paper; H records that the person the cover is *for* is the one record that cannot hold
           both.

HAND-OFF  Assets → Products, carried by `asset.catalogItemIds[]` — `ast-lt-0158` carries
          `CI_LAPTOP = ['cat-i-laptop-issue','cat-i-new-laptop']` (`src/store/seed/assets.js:299`,
          constant at `:59`). Resolves as data for 52 of 52 assets to 6 distinct items.

STEP 2
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#05-assets
  DOES     "The asset record says this machine belongs to two catalog items. I want to stand on one and
            see what the help center would tell me about it."
  SYSTEM   Resolves `cat-i-laptop-issue`; walks the parent chain for the address; reads
           `knowledgeIds: ['kb-screen-flicker','kb-laptop-setup']` and
           `subformIds: ['sf-laptop-repair']`; renders the reverse asset list from every asset whose
           `catalogItemIds` include this node.
  SEES     "Devices & Hardware › Laptops & desktops › Laptop not powering on · Internal · 2 answers ·
            1 request form · popular."
  BREAKS   The reverse row is inert and unnamed. `AssetRow` is a plain `<div>` with no `onClick`
           (`src/views/Catalog.jsx:1273`) — unlike `KnowledgeRow`, whose row button navigates at `src/views/Catalog.jsx:1197` — and it
           titles each row `labelOf(asset, asset.id)` (`:1277`) against **0 of 52 assets carrying a
           `title`, `name` or `label`**, so both lines of every row read `ast-lt-0158`. Sam can see
           that some asset is attached here and cannot learn which.
  BREAKS   The panel tells him to go and edit a field on a screen that has no editor for it. Verbatim:
           "Links are edited on the asset record, in the Assets module." (`src/views/Catalog.jsx:1166`)
           — while `grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` returns **0**, so the Assets
           module can create and delete nothing at all.
  BREAKS   Every spec breadcrumb for this node opens with a class tier that does not exist. `CATALOG`
           has 6 roots, all `type:'product'`, and `CHILD_TYPE = { product:'subcategory',
           subcategory:'item' }` (`src/views/Catalog.jsx:49`), so the real address is three tiers and
           `Technology › …` is unrenderable. Cluster E owns the tier (W12.1); this journey prints the
           three tiers that exist and no more. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]

HAND-OFF  Products → Portal, carried by `form.productIds[]` (`form-employee-help` → `cat-p-devices`)
          plus `item.knowledgeIds` → `kb-laptop-setup`. Works: `form.productIds` roots the drill
          (`src/views/Portal.jsx:604-606`) and `leafAtoms` resolves the atom for the reader.

STEP 3
  MODULE   Portal
  SCREEN   docs/design/specs/2026-08-23-library.md#5. The atom's afterlife
  DOES     "Day one, I read the setup guide off the help center like any other employee would."
  SYSTEM   Filters the atom through `publishedAtom` (`src/views/Portal.jsx:182`) and `audienceMatch`
           (`:672`); renders the six-slide guide carousel — 16:9 `object-contain` media, round chevrons,
           a "3 / 6" counter, caption underneath, dots, hint line, no timer. Records nothing.
  SEES     "Set up your new laptop on day one · Guide · 8 min · 3 / 6 · 'This triggers automatic
            enrolment. The machine will restart once on its own. Leave it plugged in — an interrupted
            enrolment is the number one reason a day-one setup becomes a day-two ticket.'"
           Then: "Did this resolve your issue?"
  BREAKS   Whatever he answers is thrown away. "Did this resolve your issue?" calls `onArticleYes`
           (`src/views/Portal.jsx:865`), which changes the frame and writes nothing — no `views`
           increment, no `helpfulYes`, no record. `grep -rn "patchIn('knowledge'" src/` returns one hit
           and it is the author's own edit helper (`src/views/Knowledge.jsx:217`). The 2,740 views and
           261 helpful votes on this atom are frozen seed constants.
  BREAKS   `kb-laptop-setup` is also lesson 1 of a module in `crs-it-endpoints`
           (`src/store/seed/learning.js:392`), and reading it here counts toward nothing. The record
           that would join the two surfaces — `LessonRecord{ source: 'deflection' }`, W9.3 and
           `docs/archive/decisions-2026-08-16-to-2026-08-27.md:144` — does not exist: `grep -rn "LessonRecord" src/ test/` returns **0
           matches**. Per contract §6 the portal correctly does not announce the lesson; the finding is
           that it also does not record it.

HAND-OFF  Portal → Library. MISSING. The carrier would be `LessonRecord{ knowledgeId, personId,
          source }` beside `enrollments` in `src/store/schema.js:194-215`. Both ends exist; the edge
          does not.

STEP 4
  MODULE   Portal
  SCREEN   NONE — "Agent self-service: the help center from the inside". No spec in the 42 covers a
           staff member using the portal as a reader of *agent* documentation.
  DOES     "Lisa said there is a saved set of replies for refunds. I look for it in the help center,
            cannot find it, and ask in chat instead."
  SYSTEM   The employee drill roots on `form-employee-help.productIds`; `kb-using-macros` is published
           and internal but sits on no catalog leaf that the refund question would reach, so there is
           no address to arrive at. The question leaves the product as a chat message and becomes
           TKT-4819 with `subformId: null`, `catalogItemId: null`, `source: 'chat'`.
  SEES     "TKT-4819 · Where do I find the macro library for refund replies? · General · low ·
            raised 7 Aug 13:50."
  BREAKS   The ticket fell to the catch-all by silence and the desk cannot say why. `submit()` resolves
           the queue as `svc?.fulfilmentQueueId || intake.routing?.queueId || defaultQueue`
           (`src/views/Portal.jsx:883-885`) — and TKT-4819 has no intake at all
           (`src/store/seed/service.js:609`), so there was no routing to read and no rule ran. It is
           the only 1 of 23 tickets in `queue-general`, which is `isDefault: true` and which **0
           subforms, 0 service items and 0 rule `assign_queue` actions target**.
  BREAKS   No ticket records the portal it came from. `ticket.formId` is written on the portal path
           (`src/views/Portal.jsx:908`) and is **0 of 23** in the seed, so "which front door did this
           arrive at" has no answer for any seeded record.

HAND-OFF  Portal → Workspace, carried by `ticket.requesterId` (`usr-sam`) and nothing else. The
          identity crosses; the address, the intake and the answers do not, because none was set.

STEP 5
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Alex Rivera picks TKT-4819 up, answers Sam publicly, then writes a note to the desk about
           the pattern: "This arrived through chat with no request form, so it landed in General. Third
           one this month from a new agent — the onboarding curriculum should cover macros in week one."
  SYSTEM   `addComment` appends both messages and stamps `firstResponseAt` from the public one only
           (`src/views/Workspace.jsx:1505`). `resolveRequester`'s internal branch (`:361-370`) resolves
           Sam's department, manager and location for the `PartyRow`.
  SEES     "Sam Whitfield · Employee · Support Agent (new) · Support · sam.w@northwind.example ·
            manager Lisa Park · Austin Support Center." "First reply 7 Aug 14:05."
  BREAKS   "The onboarding curriculum should cover macros in week one" is a sentence in a comment with
           nowhere to go. No field on a ticket, a queue or a catalog node points at a course:
           `task.courseId` exists on 3 of 53 tasks and is the only Projects→Library edge in the seed,
           and there is no ticket→course field at all. `src/store/seed/service.js:616`.
  BREAKS   Sam is a VIP nowhere and cannot be. `resolveRequester` hardcodes `vip: false` on the
           internal branch (`src/views/Workspace.jsx:369`) while the external branch reads
           `!!contact?.vip` (`:352`). Dana Whitmore is a VIP; no employee of Northwind can be.

HAND-OFF  Workspace → Business Rules, carried by `ticket.queueId` (`queue-general`) and the ABSENCE of
          `ticket.subformId`. The destination resolves; the trace that would explain it is not on the
          record.

STEP 6
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     Alex replays the rule set against TKT-4819 to see which rule should have caught it.
  SYSTEM   `runRules(rules, ctx, event)` evaluates 11 enabled rules with the real
           `src/lib/conditions.js` evaluator and returns matched actions.
  SEES     "9 of 23 seeded tickets match at least one enabled on_create rule · 2 would change queue ·
            3 priority · 3 would gain a label · 1 approval · 2 tasks · 9 notifications · 1 automation
            run." (values from `docs/design/specs/2026-08-23-config.md:396`, re-derived in
            `00-reconciled.md` Correction 9)
  BREAKS   None of it has ever touched a record. `runRules` (`src/views/BusinessRules.jsx:204`) has
           exactly one caller — the tester's `useMemo` at `:1879`, against a hand-built `sample`. The
           three paths that create tickets (`src/views/Portal.jsx:922`, `src/views/Workspace.jsx:2222`,
           `:2316`) never call it. 47 actions across 12 rules, 0 dangling, 0 executed.
  BREAKS   Two of the twelve cannot fire even in principle. `rule-sla-at-risk` and
           `rule-auto-close-resolved` are `trigger: 'scheduled'` and `grep -rn "setInterval" src/`
           returns **0**, against a clock that is a frozen constant (`src/store/store.js:189`).

HAND-OFF  Business Rules → Workspace, carried by `rule.actions[].assign_queue{queueId}` and
          `create_task{title, assigneeId}`. Every action resolves against a real queue and a real
          person; nothing writes them.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "Now the real one. Lisa says read the import guide before I reply. I open TKT-4805 and look
            for it."
  SYSTEM   `slaFor` resolves `sla-enterprise` from `ticket.slaPolicyId`, basis `record`, and reads
           `targets.medium = { first: 4, resolve: 24 }`. `resolveRequester`'s external branch
           (`src/views/Workspace.jsx:344-354`) assembles Mei, Halcyon Clinical, the plan, the seats and the
           CSM. `MetaTabs` (`:1189`) offers Properties / People / Intake.
  SEES     "TKT-4805 · Open · Medium · Portal · Customer Support." "Mei Tanaka · Customer · Clinical
            Systems · Halcyon Clinical · mei.t@halcyonclinical.example." Details: "Halcyon Clinical · Enterprise ·
            1,200 seats · Lisa Park · not VIP · EST · +1 (617) 555-0133 · customer since 20 Jan 2022."
           "First response — 4h target · due 12:40 · 3h 40m left" (app clock). Intake tab: "Portal ·
            Report a Storefront bug · Opened 20 minutes ago · No first reply yet."
  BREAKS   The Intake tab names the form and never shows what Mei filled in. `src/views/Workspace.jsx:1242`
           renders `subform?.name`; `grep -n answers src/views/Workspace.jsx` returns one hit and it is
           a write at `:2212`. Meanwhile the requester sees her own answers back in the portal
           (`src/views/Portal.jsx:3650-3665`). The person who filed it can read them; the person
           working it cannot.
  BREAKS   The record never reads its own address. `grep -n catalogItemId src/views/Workspace.jsx`
           returns one hit and it is a write of `null` at `:2330`. 18 of 23 tickets carry a
           `catalogItemId` reaching 7 distinct items and 25 atom references, one lookup away, and no
           surface consumes any of it.
  BREAKS   The record is a modal, against the settled rule that records are pages.
           `src/views/Workspace.jsx:1541` with `size="modalXl"` at `:1545`. It is one of 12
           record-detail modals in the product. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
  BREAKS   The SLA panel prints a clock it does not compute. `src/views/Workspace.jsx:1303` renders
           "business-hours clock" whenever `policy.clock !== 'calendar'`, while `addHours`
           (`:157-159`) adds plain milliseconds. `sla-enterprise` is `calendar` so TKT-4805 is right by
           luck; `sla-internal` and `sla-business` both declare `business` and every deadline computed
           from them is a 24×7 deadline wearing a business-hours label.

HAND-OFF  Workspace → Products, carried by `ticket.catalogItemId` = `cat-i-storefront-setup`. Resolves
          as data for 18 of 23 tickets; **no reader exists in `Workspace.jsx`**. The join exists and no
          surface consumes it.

STEP 8
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#02-tree
  DOES     "The ticket says it is about setting up a storefront. It is about an import that stalls.
            I go and look at what the address I was given actually holds."
  SYSTEM   Resolves `cat-i-storefront-setup`; walks the parent chain; reads
           `knowledgeIds: ['kb-storefront-setup']`. The leaf the ticket *should* carry,
           `cat-i-import-catalog`, holds `['kb-import-catalog','kb-storefront-setup']`.
  SEES     "Northwind Storefront › Getting started › Set up your storefront · External · 1 answer ·
            1 request form." Beside it: "Northwind Storefront › Getting started › Product import
            failed or dropped rows · External · 2 answers."
  BREAKS   The address on the ticket is the wrong leaf, so even a working guidance pane would show Sam
           the wrong guide. The Triage Bench spec already knows and makes the reclassification its
           subject — "Alex Rivera reclassified TKT-4805 · Set up your storefront → Product import
           failed or dropped rows · 16 Aug 08:57"
           (`docs/design/specs/2026-08-23-workspace.md:41`). Cluster A owns the fix; this journey
           inherits the consequence.
  BREAKS   No catalog node has an owner, so there is nobody to tell. `node.ownerId` is unset on all 267
           nodes and the owner lookup at `src/views/Catalog.jsx:929` always resolves to nothing and the chip it feeds has never rendered (W12.2). Cluster
           E owns the desk; H records that a misaddressed ticket has no addressee.

HAND-OFF  Products → Library, carried by `item.knowledgeIds[]` — 127 items, 218 refs, 31 distinct
          atoms, 0 dangling, gated by `test/smoke.js:216`. Works.

STEP 9
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#4. Compose from the catalog
  DOES     "I open the guide Lisa named and find I am already halfway through it — as a lesson."
  SYSTEM   Resolves `kb-import-catalog`: guide, **status `draft`**, `audience: external`, owner Nadia
           Haddad, 7 min, 5 slides, 615 views, 41 helpful / 9 not, `prerequisiteIds:
           ['kb-storefront-setup']`. Resolves its placements: 6 catalog leaves, lesson 2 of
           `crs-customer-onboarding`, and `enr-sam-academy.currentLessonId`.
  SEES     "Import your product catalog · Guide · Draft · Nadia Haddad · 7 min · 615 views · 41
            helpful, 9 not." "After this you can import a product catalog from CSV, read the validation
            report, and roll back a bad import without losing orders." "Prerequisite · Launch your
            first Northwind storefront." "Referenced by 6 catalog leaves · lesson 2 of Northwind
            Storefront: launch in a week · your current lesson, due 11 Sep."
  BREAKS   One atom, two surfaces in one view, opposite verdicts. Because it is `status: 'draft'` the
           help path filters it out — `publishedAtom` at `src/views/Portal.jsx:182` — while the Academy
           path resolves the same lesson with no `publishedAtom` and no `audienceMatch` guard at
           `src/views/Portal.jsx:798`. Sam can read it in full as a learner and cannot reach it as a
           reader, and Mei — an unauthenticated visitor to an external form — can read it too.
  BREAKS   The badge on the address promises answers the drill will not deliver. `nodeStats().help`
           prints `(node.knowledgeIds || []).length` (`src/views/Portal.jsx:170`) while `leafAtoms`
           filters by published AND audience before rendering. On the internal portal **22** nodes
           overstate and **7** promise answers and deliver none.
  BREAKS   The prerequisite the atom declares gates nothing. 13 atoms carry `prerequisiteIds`; the only
           enforcement (`src/views/Learning.jsx:231`) reads `course.lessonPrereqs`, a different field,
           and `grep -rn "prerequisiteIds" src/views/Learning.jsx src/views/Portal.jsx` returns nothing.
           This is W9.5 and cluster D owns the fix.

HAND-OFF  Library → Workspace, carried by `enrollment.learnerId` + `enrollment.dueAt` → a `learning`
          row on the desk (`src/views/Workspace.jsx:709`, builder at `:506`). **Works.** The row's
          `keyLabel` is the curriculum name (`:531`), so the address survives the crossing, and
          `openRecord` navigates back into Library at `:783`.

STEP 10
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "I write the reply. Mei needs the row-count ceiling, the dry run and the 24-hour revert —
            three things the guide says and my reply has to say in my own words, because I cannot cite
            it."
  SYSTEM   `Composer` (`src/views/Workspace.jsx:1389`) opens on the public lane; `addComment` appends
           the message and stamps `firstResponseAt` from the non-internal branch of `:1505`.
  SEES     "Public reply · The requester sees this." Placeholder: "Write a reply the requester will
            read…" Button: "Send reply." After sending: "First reply a few seconds ago" on the Intake
            tab, and the SLA chip moves off "No first reply yet."
  BREAKS   **This one works and no gate asserts it.** `firstResponseAt: current.firstResponseAt ||
           (internal ? current.firstResponseAt : at)` (`src/views/Workspace.jsx:1505`) — an internal
           note can never satisfy a first-response target, which is exactly right and is the single
           correct audience decision in the reply path. `test/smoke.js` (842 assertions) contains no
           assertion on it.
  BREAKS   The composer cannot cite the atom Sam just read. `Composer` takes `{ onSend, accent }` only
           (`src/views/Workspace.jsx:1389`) — no atom picker, no citation chip, no attach affordance —
           so the only way the guide's content reaches Mei is by Sam retyping it, which is the Rule 0
           violation the whole product is built to prevent. The Work Record spec already draws the fix
           ("Cites · Import your product catalog", `docs/design/specs/2026-08-23-workspace.md:272`) and
           it needs `AttachDrawer`, which does not exist.
  BREAKS   Mei cannot answer him. Her view of her own ticket is a read-only modal
           (`src/views/Portal.jsx:3613`); `grep -c Composer src/views/Portal.jsx` returns **0**.
ENDS      TKT-4805 shows "First reply" on its Intake tab and the first-response chip is no longer
          amber. Sam knows it worked because the chip changed and the reply is in the thread above his
          own cursor. What he does not know, and the record cannot tell him, is whether the answer he
          typed matches the guide he was told to read.
```

---

### JH2 — Open one person and find everything that is true of them

The cluster's headline missing join, walked as a journey. `s.directory` is read by 13 of 16 view files as a
name lookup and opened by none of them.

```
JOURNEY: Open Sam Whitfield and see his estate, his learning, his work and his projects in one place
PERSONA: Alex Rivera `usr-admin` · Service Operations Lead · Operations, Northwind Systems · role
         `admin` · jobFunction `service-ops` · loc-chi. Also `CURRENT_USER`.
         [verified `src/store/seed/people.js:15-22` (CURRENT_USER), `:26` (AGENTS)]
TRIGGER: Alex sees Sam's name three times in one morning on his own 20-row desk — as the assignee of
         TKT-4805, as the requester of TKT-4819 in his own General queue, and on his own personal task
         `tsk-me-03` "Prep for the 30-day check-in with Sam Whitfield", due 17 Aug, whose first talking
         point is already ticked: "Course completion vs. first-contact resolution"
         (`src/store/seed/work.js:928-942`). He clicks the name.

STEP 1
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day
  DOES     "Sam's name is on three of my rows this morning. I click it."
  SYSTEM   `findPerson(data, 'usr-sam')` (`src/views/Workspace.jsx:324`) resolves the directory record
           and returns `{...employee, external: false}`. `personName` (`:333`) takes `.name` off it and
           discards the rest. Nothing is navigable.
  SEES     "Sam Whitfield" as a string on three rows, and an avatar with his initials.
  BREAKS   There is nowhere for the click to land. `VIEWS` has 16 route sections
           (`src/App.jsx:31-47`) and none is a person, and an unknown section renders the Workspace
           rather than a 404 (`src/App.jsx:111`) — so `#/person/usr-sam` silently returns Alex to the
           desk he is standing on, looking like a working link to the wrong screen.
  BREAKS   The most complete cross-module join map in the repo has 24 target kinds and none is a
           person. `src/components/ActivityFeed.jsx:123-148` — ticket, conversation, task, projectTask,
           problem, change, approval, project, article, guide, lesson, course, curriculum, enrollment,
           hardware, software, location, contract, automation, form, subform, item, product,
           subcategory. And the file is imported by nothing: `grep -rn ActivityFeed src/ test/` returns
           only its own definition, its export and a comment at `src/store/seed/activity.js:26`.
  BREAKS   An approval can be about nine kinds of record and never about a person.
           `src/views/Approvals.jsx:179-191` — 11 rows to 8 destination sections, no person. So `apr-3`
           "New hire onboarding — Aisha Rahman, start 1 September"
           (`src/store/seed/service.js:1610`) targets a **ticket**, because the thing it is actually
           about has no record type.

HAND-OFF  Workspace → NONE. The carrier is `ticket.assigneeId` / `ticket.requesterId` = `usr-sam`,
          which resolves against `s.directory` in 13 of 16 view files and opens in none of them. This is the
          cluster's headline missing join and the map should rank it first.

STEP 2
  MODULE   Workspace
  SCREEN   NONE — **the Person Record**. Named here so every cluster spells it the same way: a
           `NodeCard` whose breadcrumb is the ADDRESS of the person — `Support › Austin Support Center ·
           Sam Whitfield` — never the route Alex took to get there (constraint §5.8), over a
           `ReadinessStrip` of exactly five derived counts, and a body of four joined sections.
  DOES     "I want one page: what he holds, what he owes, what he is learning, and who he reports to."
  SYSTEM   Would derive, from records that already resolve: 1 ticket assigned + 1 raised
           (`ticket.assigneeId`, `ticket.requesterId`), 0 tasks (`task.assigneeId`), 0 approvals
           (`stage.approverIds`), 5 enrollments (`enrollment.learnerId`), 1 hardware unit
           (`asset.assignedToId`), 0 named seats (`allocations[].type === 'person'`), 2 project
           memberships (`project.memberIds`), 1 manager (`person.managerId`), 1 site
           (`person.locationId`).
  SEES     Would see: "Sam Whitfield · Support Agent (new) · Support · Austin Support Center ·
            reports to Lisa Park · sam.w@northwind.example." Readiness strip, five counts:
            "Unheld entitlements 0 · Overdue enrolments 1 · Open work 2 · Unscheduled work 2 ·
            Unreconciled access 0."
  BREAKS   Nine rows across four collections and no surface adds them up. Measured with the real
           predicates: `usr-sam` → 1 ticket assigned, 1 ticket raised, 0 tasks, 0 approvals, 5
           enrollments, 1 asset, 0 seats, 2 project memberships. Nine of those rows are reachable today
           and each from a different module index.
  BREAKS   Three views carry three private person resolvers with three different shapes, and none is
           exported. `findPerson` (`src/views/Workspace.jsx:324`) returns the whole record plus
           `external`. `resolveRequester` (`:338`) returns two **disjoint** key sets — the external
           branch at `:344-354` gives `{external,id,name,title,email,phone,timezone,vip,org,csm}`, the
           internal branch at `:361-370` gives `{external,id,name,title,email,department,manager,
           location,vip}`. `personRecord` (`src/views/Learning.jsx:242`) returns a third shape,
           `{id,name,title,jobFunction,kind,org}`, and drops everything else. Not one of the three
           lives in `src/lib` or `src/ds`.
  BREAKS   `DIRECTORY` marks all 17 people `kind: 'employee'` (`src/store/seed/people.js:74`) and
           `CONTACTS` carry no `kind` key at all (`:107-113`), so `personRecord` has to infer the kind
           from which index the id was found in (`src/views/Learning.jsx:243-251`). An external person
           can never have a manager, a location or a department; an internal person can never have a
           phone, a timezone, an org or a CSM.
  BREAKS   Three of the seventeen directory people carry no `role` key at all — Sarah Johnson, Tom
           Alvarez and Priya Raman are the three literals appended at `src/store/seed/people.js:75-77`
           and `role` is not among their keys. `resolveApprovers`'s `role` and `department_head` kinds
           filter on `p.role` (`src/lib/approvals.js:110`, `:114`), so those three are invisible to two
           of the six approver kinds.
  BREAKS   The one question a person record would settle — which of three dates is Sam's start date —
           has no field to live in. `src/store/seed/people.js:73-82` composes ten keys per person and
           not one of them is a date.

HAND-OFF  NONE → Assets, carried by `asset.assignedToId` (`ast-lt-0158` → `usr-sam`). Resolves for 19
          of 52 assets across 15 holders; there is no screen keyed by the person, so Alex crosses by
          changing modules in the sidebar and re-finding Sam by hand.

STEP 3
  MODULE   Assets
  SCREEN   docs/design/specs/2026-08-23-assets.md#4. The position — 31 held, 25 owned, 5 named
  DOES     "What has he got out of us? One laptop, and I want to know whether he is on any of the paid
            tools."
  SYSTEM   Filters hardware by `assignmentType: 'person'` (`src/views/Assets.jsx:131`) and finds
           `ast-lt-0158`. Filters software by `allocations[].type === 'person'` and finds nothing for
           him.
  SEES     "NW-LT-0158 · MacBook Pro 14\" (M3 Pro) · deployed · Austin Support Center." And, on the
           Software tab, no row bearing his name at all.
  BREAKS   Assets has five tabs — Hardware, Software, Locations, Contracts, Compliance
           (`src/views/Assets.jsx:49-55`) — and no per-person view, so "everything Sam holds" is two
           searches in two tabs joined in Alex's head. The assignment filter at `:131` can say
           "assigned to a person"; it cannot say "assigned to *this* person".
  BREAKS   Sam holds 0 named seats. Measured: **22 of 1,136 allocated seats sit on a person at all**,
           across 11 distinct people, and Sam is not one of them — 1,114 sit on a location. So the
           question "is this new agent licensed for the tools his curriculum teaches" cannot be asked,
           let alone answered. Cluster C owns the seat arithmetic (JC3, JC6); the boundary this cluster
           hands over is: **C owns `licence.allocations[]` and the pool; H owns the claim that the
           subject the allocation is held BY has no record to hold it.**
  BREAKS   Nothing can be written here even if it were wrong. `grep -c "addTo(\|removeFrom("
           src/views/Assets.jsx` returns **0**; the only mutations are three `patchIn('assets', …)`
           calls at `:984`, `:1323` and `:1333`, none of which touches an allocation.

HAND-OFF  Assets → Library. **MISSING.** The carrier would be the person id itself. There is no record
          that holds "everything `usr-sam` is entitled to" across hardware, seats and course places —
          which is exactly the shape `docs/design/specs/2026-08-23-assets.md#4. The position` argues is
          one card with one arithmetic: "a licence over-deployment, a customer exceeding their plan and
          a cohort on a course are the same card with the same five counts."

STEP 4
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#6. One access rule
  DOES     "Learners is the nearest thing to a directory this product has. I open it and expand him."
  SYSTEM   `Learners` (`src/views/Learning.jsx:2107`) groups all 37 enrollments by `learnerId` into 15
           rows (`:2118-2127`), resolves each id through `personRecord` and sorts by name. Expanding a
           row is `useState` (`:2114`), not a route.
  SEES     "15 people with at least one enrollment · 4 overdue · 5 certificates issued." Expanded:
           "Sam Whitfield · Support Agent (new) · Support Agent curriculum · Support Foundations passed
            92 · Working the queue in_lesson, due 21 Aug · Writing to customers enrolled, due 28 Aug ·
            Escalation enrolled, due 4 Sep · Northwind Storefront: launch in a week in_lesson, due
            11 Sep."
  BREAKS   It is the closest thing to a person index in the product and it is filed under Learning, it
           knows nothing but enrollments, and it cannot be linked to — the expansion is local state at
           `src/views/Learning.jsx:2114`, so there is no URL for "Sam Whitfield".
  BREAKS   The list mixes employees and contacts as equals — 9 employees and 6 contacts among the 15 —
           which is the substrate thesis proved in data, and it is the only surface in the product where
           that is visible. Crediting it and naming the cost in one breath: `personRecord` gets them
           into one list by throwing away the department, the manager, the location, the email and the
           org plan.
  BREAKS   `enrollment.assignedById` is set on all 37 (Lisa Park placed all five of Sam's) and is
           rendered nowhere, and `enrollment.attempts` is written once as 0 and never incremented. So
           "who put this on him" and "how many times has he tried" are both authored and both invisible.

HAND-OFF  Library → Projects, carried by `project.curriculumId` (`prj-academy-launch` →
          `cur-support-agent`, the only instance in the seed) plus `project.memberIds` including
          `usr-sam`.

STEP 5
  MODULE   Projects
  SCREEN   docs/design/specs/2026-08-23-projects.md#3. Done is a criteria check
  DOES     "He is on the Academy launch. What is he actually doing on it?"
  SYSTEM   Resolves `prj-academy-launch` (owner Lisa Park, `audience: 'both'`, `curriculumId:
           cur-support-agent`, 7 members including `usr-sam`) and `prj-mobile-release` (owner Jennifer
           Lopez, `audience: 'external'`, 6 members including `usr-sam`). Filters 11 project tasks by
           `assigneeId`.
  SEES     "Northwind Academy Launch · in progress · 11 tasks · Lisa Park." Filtered to Sam: nothing.
  BREAKS   Sam is a member of two projects and carries no work on either — **0 of 53 tasks are assigned
           to `usr-sam`** — and the project side cannot tell you that. `project.memberIds` resolves and
           `Projects.jsx` has no member-load reading, so membership is a name on a settings tab.
  BREAKS   Effort is captured and never rolled up: **474 estimated hours against 178 tracked** across 53
           tasks, and no per-person total anywhere.
  BREAKS   `prj-academy-launch` is `audience: 'both'` — customer-facing — and reads as internal, because
           `project.audience` is honoured for only one of its three values. Cluster G owns Projects; H
           records that the project a new agent's whole curriculum hangs off cannot say who is carrying
           it.

HAND-OFF  Projects → Workspace, carried by `task.projectId` — 53 of 53 seeded tasks carry one and the
          Workspace renders the project name on the row (`src/views/Workspace.jsx:445`). One direction
          only: `Projects.jsx` never reads `task.links`, and **0 of 53 seeded tasks carry `links`**.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day
  DOES     "I have his laptop, his five courses, his one ticket and his two memberships written on a
            sticky note. I go back to my own desk and tick the first talking point."
  SYSTEM   `tsk-me-03`'s checklist `ck-me-03a` has three items, one done. `patchIn('tasks', …)` marks a
           second.
  SEES     "Prep for the 30-day check-in with Sam Whitfield · high · due 17 Aug · Talking points 2 of 3."
  BREAKS   Alex had to leave four modules and assemble nine records by hand to prepare one conversation,
           and the artifact he produced lives in a checklist on a personal task that nothing else can
           read. The whole journey's finding is the absence of step 2.
ENDS      `tsk-me-03` shows "2 of 3" on its checklist. Alex knows the preparation is done because he can
          see the ticks — and cannot show anybody else what he found, because there is no page for it.
```

---

### JH3 — Write the reply that turns an internal note into an answer

The reply is the surface external customer service uses most and it is the surface with the least
context around it. This journey stops at every place the answer already exists inside the product and
cannot get out.

```
JOURNEY: Turn the engineer's internal note into something Ravi Menon can act on
PERSONA: Devon Okafor `usr-devon` · Support Agent · Support, Northwind Systems · role `agent` ·
         jobFunction `support-agent` · loc-aus · manager `usr-lisa` · CSM for `org-parkway`
         [verified `src/store/seed/people.js:32`, `:47`, `:61`, `:101`]
TRIGGER: Priya Raman posts an internal note on TKT-4802 at 2026-08-15T11:02: "Confirmed: the 3.4
         migration left the cursor table with a null watermark for tenants created before 2023. Fix is
         a one-line backfill, going into the next patch train."
         (`src/store/seed/service.js:94`, `internal: true`, author `usr-priya`). The answer to the
         customer's question now exists inside the record and the customer cannot see it.

STEP 1
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "Ravi has been waiting since Friday. Priya has just told me what is wrong. I open the ticket
            to write it up for him."
  SYSTEM   `slaFor` resolves `sla-enterprise` from the record, basis `record`, `targets.high =
           { first: 1, resolve: 8 }`; first response was met at 2026-08-14T10:12, 32 minutes in; the
           8-hour resolution target expired 2026-08-14T17:40. `CommentBubble` (`:1366`) draws the four
           messages — public replies on the card background with an emerald `Globe` chip, internal notes
           in amber soft with a `Lock` chip, and Ravi's own messages with a `Building2` "Customer" chip.
  SEES     "TKT-4802 · Store 214 register cannot sync inventory after the 3.4 upgrade · Open · High ·
            Email · Customer Support." "Ravi Menon · Customer · Store Systems Lead · Lumen Retail
            Group." "First response — met with 28m to spare. Resolution — breached 1d 15h ago"
            (app clock; against today it is 8 days). Basis line: "stamped on the ticket · Lumen Retail
            Group is on Enterprise · 24×7 calendar clock."
  BREAKS   The four things `kb-reading-a-ticket` slide 4 tells every new agent to read are not on the
           screen it is teaching. Verbatim, from the guide Devon himself passed with 96 in
           `enr-devon-foundations`: "Recent tickets from the same organisation, their assets, and their
           open changes. A 'new' problem that is the third one this week from one customer is a
           different problem." The Work Record shows the requester's own facts and no history: Lumen
           has 4 tickets in the seed and this screen names one. The curriculum teaches a context rail
           the record does not have.
  BREAKS   The record is a modal (`src/views/Workspace.jsx:1541`, `size="modalXl"` at `:1545`), so the
           three working columns the Work Record spec needs — record, guidance, conversation — cannot
           fit; `test/width-check.js` proves the header at 1024px, which is narrower than three panes. [Superseded on this point — noted 2026-11-28. The three-pane Work Record is superseded and the record stays a pop-up card (rule of 2026-08-25 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page."): "One card carries everything."]

HAND-OFF  Workspace → Problems, carried by `ticket.links[{type:'problem', id:'prb-sync-334'}]`
          (`src/store/seed/service.js:97`) and back by `problem.linkedTicketIds: ['tkt-4802']`
          (`:829`). **Symmetric 6 of 6 — the only symmetric link pair in the seed.** Works.

STEP 2
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "The note says it is a known cause. If there is a workaround on the problem I will send that
            and buy engineering some time."
  SYSTEM   Resolves `prb-sync-334` = PRB-202: `status: 'investigating'`, owner Priya Raman, priority
           high, category "Data integrity", `linkedTicketIds: ['tkt-4802']`, `resolvedByChangeId: null`.
           Reads `workaround`.
  SEES     "PRB-202 · Register sync silently drops updates for tenants created before 2023 ·
            Investigating · Priya Raman · Engineering Escalations." "Impact — Three enterprise tenants,
            roughly 640 retail locations showing stale stock to shoppers." "No workaround recorded."
  BREAKS   The answer is in this record twice and neither copy is publishable. `workaround: null`
           (`src/store/seed/service.js:830`) — so there is no summary, no steps and no `knowledgeId` —
           while the RCA timeline three lines below it opens with the diagnosis itself: "11 Aug 02:00 —
           3.4 migration ran, adding a watermark column with no backfill for legacy rows."
           (`src/store/seed/service.js:835`). PRB-202 is the one of five problems with no workaround
           object; the other four have one.
  BREAKS   Where a workaround does exist, one keystroke destroys it. `normalize()` flattens the
           structured object to text (`src/views/Problems.jsx:180`) and the editor patches it back as a
           string (`:740`), after which `workaroundAtomIds()` returns `[]` and `workaroundPublished`
           becomes false. Typing one character into PRB-201 silently detaches `kb-escalation-paths`.
           Cluster B owns the fix; this journey inherits the reason there is nothing to send.
  BREAKS   Nothing a customer sees could carry it anyway. The portal's store slice has 18 keys
           (`src/views/Portal.jsx:455-462`) and neither `problems` nor `changes` is among them.

HAND-OFF  Problems → Library, carried by `problem.workaround.knowledgeId` — present on 4 of 5 problems
          and **absent on this one**. Where it exists it holds its own prose AND its own `steps[]` AND a
          pointer to an atom, which is the Rule 0 violation in the data model that cluster B owns.

STEP 3
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#1. Coverage, ordered by demand
  DOES     "If there is no workaround on the problem, maybe somebody has written the answer up as an
            atom. I search the shelf."
  SYSTEM   Searches 31 atoms. The address on the ticket, `cat-i-storefront-setup`, supplies exactly one:
           `kb-storefront-setup` "Launch your first Northwind storefront", published, external, 9 min,
           12,480 views. Nothing in the library addresses a sync cursor.
  SEES     "31 atoms · 26 published · 4 draft · 1 archived. 0 results for 'delta cursor'." And on the
           address: "Northwind Storefront › Getting started › Set up your storefront · 1 answer ·
           Launch your first Northwind storefront."
  BREAKS   Devon has no atom to cite, and the composer could not cite one if he had. `Composer` takes
           `{ onSend, accent }` only (`src/views/Workspace.jsx:1389`) — no atom picker, no citation
           chip, no attach affordance — so the fix R1 asks for ("citing an atom inserts a citation chip,
           never body text") has no surface to land on. `AttachDrawer` is one of the six W12.7
           components and `grep -rnE 'NodeCard|ReadinessStrip|AttachDrawer|SelectionBar|DeltaPanel|TraceRail' src/`
           returns exactly one hit, a private portal tile at `src/views/Portal.jsx:2078`.
  BREAKS   The atom that *is* on the address does not answer the question, and nothing on either record
           can say so. `ticket.catalogItemId` resolves for 18 of 23 tickets and several are
           semantically wrong — TKT-4823, an access request, is addressed to the MFA item
           (`src/store/seed/service.js:733`). Guidance derived from a wrong address is worse than none,
           and there is no field that records "this address was checked and rejected".

HAND-OFF  Library → Studio. **MISSING.** The carrier would be `atom.promotedFromTicketId` plus an
          address inherited from `ticket.catalogItemId`, living beside the atom keys in
          `src/store/seed/knowledge.js`. There is no field, no verb and no screen.

STEP 4
  MODULE   Studio
  SCREEN   NONE — "Promote a resolution into an atom". Cluster D owns authoring; the gap this cluster
           names is the *entry point*: an atom that is born already knowing what it answers and where
           it lives.
  DOES     "Fine. I will write it up so the next person does not have to ask Priya. New atom."
  SYSTEM   `NewAtomModal` (`src/views/Knowledge.jsx:1588`) collects a title, a format and an objective
           and calls `addTo('knowledge', …)` at `:1625` with `prerequisiteIds: []`, `check: []`, and no
           placement of any kind. The only two paths that give a new atom an address live in other
           modules: `src/views/Catalog.jsx:336` + `:345` (create then `patchNode` the `knowledgeIds`)
           and `src/views/ServiceCatalog.jsx:612` + `:1772`.
  SEES     "New knowledge atom · Starts as a draft." Then the atom's own page, with no address on it.
  BREAKS   An atom born in Studio has no address, so it is invisible from the ticket that caused it and
           from the catalog leaf that needs it. Orphan atoms are 0 of 31 today only because every
           seeded atom was authored with a placement; the create path in the authoring module cannot
           produce one.
  BREAKS   There is no "promote this reply" verb anywhere in the product, so the only way the answer in
           Priya's note becomes reusable is Devon retyping it — a copy, which contract §5.1 forbids and
           which is the exact failure Rule 0 exists to prevent.

STEP 5
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "I am not going to leave Ravi waiting while I invent a content model. I write the reply in my
            own words."
  SYSTEM   `Composer` opens on `public`; `addComment` (`src/views/Workspace.jsx:1501`) appends the
           message with `internal: false` and evaluates
           `firstResponseAt: current.firstResponseAt || (internal ? current.firstResponseAt : at)` at
           `:1505` — already set to 2026-08-14T10:12, so it is left alone.
  SEES     "Public reply · The requester sees this." After sending: the new bubble on the card
           background with an emerald "Public reply" chip, and "First response — met with 28m to spare"
           unchanged.
  BREAKS   **This works and is the correct decision.** Devon's earlier internal note at 2026-08-14T16:30
           did not stamp `firstResponseAt`, and his public reply four hours earlier did. An internal
           note can never satisfy an SLA, by construction, at `src/views/Workspace.jsx:1505`. Credit it,
           and note that `test/smoke.js`'s 842 assertions contain nothing that would catch a regression.
  BREAKS   The reply carries no provenance. Nothing on the record says the answer came from Priya's
           note, from PRB-202's RCA, or from Devon's own reproduction, so when the patch train ships and
           the wording turns out to be wrong there is no trace to correct. `TraceRail` is the W12.7
           component that would carry it and it does not exist.

HAND-OFF  Workspace → Portal, carried by `comment.internal === false`. The read side resolves:
          `publicComments = (ticket.comments || []).filter(c => !c.internal)`
          (`src/views/Portal.jsx:3616`). The write side is one-directional — `grep -c Composer
          src/views/Portal.jsx` returns 0.

STEP 6
  MODULE   Portal
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record — the requester's half, which
           the spec draws as one thread with a rail per message rather than two surfaces.
  DOES     Ravi opens the ticket in the customer portal to read what Devon sent, and to ask the one
            follow-up he has: does the fix need a store visit.
  SYSTEM   `TicketModal` (`src/views/Portal.jsx:3613`) filters to public comments and renders each as a
           timestamp over a body (`:3673-3674`). `answers` renders above it when present (`:3650`).
  SEES     "TKT-4802 · raised 14 Aug." "What you told us — Since the 3.4 rollout on Tuesday…"
           "Replies — 14 Aug 10:12 · 'Thanks Ravi — I can reproduce this against your sandbox…'"
           and Devon's new reply beneath it. Footer: "Customer Support" and a single "Close" button.
  BREAKS   Ravi cannot tell who wrote to him. The portal renders the timestamp and the body and never
           the author (`src/views/Portal.jsx:3673-3674`), while the agent side draws an avatar, a name
           and a "Customer" chip for the same messages (`src/views/Workspace.jsx:1374-1379`). The
           customer's half of one conversation is anonymous; the staff half is not.
  BREAKS   Ravi cannot reply. There is no composer on this modal and no write path of any kind — the
           only affordance is Close. The ticket is `status: 'open'` on an Enterprise account whose
           resolution clock breached eight days ago at today's date, and the requester's only route back
           into it is email, which the product does not model either.
  BREAKS   The row he clicked never told him the promise being made to him. `RequestRow`
           (`src/views/Portal.jsx:3582`) prints `{key} · {queue} · raised {when}` at `:3601` — the queue
           name and the raise date, never the clock — and the portal's store slice does not even carry
           `slaPolicies` (`:455-462`), so it could not compute one.
  BREAKS   The portal offers him three clicks into the internal desk: `onApproval={() =>
           navigate('approvals')}` (`src/views/Portal.jsx:1238`), "Back to the RelayHQ workspace"
           (`:1500`) and a direct jump to the agent-side ticket (`:2605`). None is audience-gated.

HAND-OFF  Portal → Workspace, carried by `ticket.contactId` + `ticket.orgId` → `resolveRequester`'s
          external branch (`src/views/Workspace.jsx:344-354`), the only place the org, the plan, the CSM
          and the VIP flag arrive together. Works.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict
  DOES     "Ravi has no way to tell me he is happy, so I mark it however I like."
  SYSTEM   The footer's "Resolve ticket" button patches `{ status: 'resolved' }`
           (`src/views/Workspace.jsx:1563`). `slaFor` then treats the record as `stopped` and substitutes
           `updatedAt` for the resolution timestamp (`:253`, read at `:264`).
  SEES     "Resolved." The SLA chip flips from "Breached" to a met/unmeasured state computed from the
           moment the button was pressed.
  BREAKS   There is no `resolvedAt` field on a ticket — **0 of 23 carry one** — so
           `closedAt = stopped ? parseDate(ticket.updatedAt) : null` (`src/views/Workspace.jsx:253`)
           means any later edit of any field silently rewrites when the ticket was resolved, and the
           resolution clock is measured against it.
  BREAKS   Nothing asks Ravi. There is no verdict, no CSAT, no confirmation step, and the one reception
           signal the product does collect — "Did this resolve your issue?" on an atom — writes nothing
           (`src/views/Portal.jsx:865`).
ENDS      TKT-4802 reads "Resolved" on Devon's desk and PRB-202 still reads "Investigating" with no
          workaround. Devon knows the ticket is closed because the row left his Everything lens. Ravi
          knows nothing except that a message appeared from nobody.
```

---

### JH4 — Give my day a shape when three clocks want the same hour

The one journey in this cluster that cannot be walked on today's model at all. Every other journey finds
a reader missing; this one finds the records missing. It is written anyway, because
`docs/design/specs/2026-08-23-workspace.md#2. The Day` is settled direction and the journey is what
that screen is for.

```
JOURNEY: Decide what I am actually doing between 09:00 and 17:00 when a customer clock, a project date
         and a course date all land today
PERSONA: Devon Okafor `usr-devon` · Support Agent · Support, Northwind Systems · role `agent` ·
         jobFunction `support-agent` · loc-aus · manager `usr-lisa` Lisa Park
         [verified `src/store/seed/people.js:32`, `:47`, `:61`]
TRIGGER: The morning of the app clock, 2026-08-16T09:00. Devon holds one breaching Enterprise ticket
         (TKT-4802, resolution target expired 2026-08-14T17:40), one project task nine days from its
         due date and already over its estimate (`tsk-aca-02`, due 2026-08-12, 3h of 5h spent), and one
         course of his own that went overdue nine days ago (`enr-devon-escalation`, `dueAt`
         2026-08-07). Three bases, one hour.

STEP 1
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day
  DOES     "Open my desk and see what today looks like."
  SYSTEM   Builds one list from four collections — `ticketItem` (`src/views/Workspace.jsx:391`),
           `taskItem` (`:428`), `approvalItem` (`:469`), `learningItem` (`:506`) — pushed into a single
           array at `:706-709`. Applies the default filter `{ assignment: ['mine'] }` (`:700`) through
           `matchesAssignment` (`:578`), which answers "waiting on me" across all four kinds: approver
           membership for approvals (`:582`), `assigneeId` for everything else (`:583`).
  SEES     Would see, if the desk were his: "Devon Okafor · Support Agent · 9 assigned to you."
           Measured: 2 tickets + 2 tasks + 0 approvals + 5 enrollments = **9 rows**.
  BREAKS   **This merge is the strongest join in the shipped product and it should be credited before
           anything else.** One list, one predicate, four collections, three products —
           `src/views/Workspace.jsx:706-709`. It is what makes the readiness strip in the spec possible
           at all.
  BREAKS   Devon's desk cannot be opened, because the desk is always Alex Rivera's.
           `s.currentUser = CURRENT_USER` (`src/store/seed/index.js:26`) is the only writer that sets a
           person — the other is `src/store/schema.js:221`, which sets it to `null` — and
           `meId = data.currentUser?.id` at `src/views/Workspace.jsx:691`. There is no switcher, no
           impersonation and no "acting as". The one "View as" control that ships is `useState` on a
           single Learning tab (`src/views/Learning.jsx:2357`) and does not survive a route change.
           So the 9 rows above are a measurement, not a screen: what renders is Alex's 20.
  BREAKS   The clock the whole day is measured against is a frozen constant a week behind today.
           `src/store/store.js:189` — `export const NOW = new Date('2026-08-16T09:00:00');`. Every
           countdown on the desk is seven days optimistic, and `src/views/Assets.jsx:1713` is honest
           enough to label its own section `Measured from ${fmtDate(today())}` — which renders "Aug 16,
           2026" — while the Workspace prints no date at all.

STEP 2
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day
  DOES     "Show me the five numbers that decide the day, and let me click one."
  SYSTEM   `stats` (`src/views/Workspace.jsx:741`) derives six counts over the whole desk rather than
           the filtered view: `open`, `in_progress`, `my_approval`, `open_tasks`, `overdue`, `total`.
  SEES     One number, as text, inside the header subtitle: "Alex Rivera · Service Operations Lead ·
           20 assigned to you" (`src/views/Workspace.jsx:848`).
  BREAKS   Five of the six derived counts never reach a screen. Measured
           `for f in src/views/*.jsx; do echo "$(grep -cE '<Stat($|[ />])' $f) $f"; done | sort -rn` →
           10 of 16 view files render zero `Stat` tiles, Workspace and Approvals among them, so the
           module that owns the runtime lifecycle is the one with no readiness strip. The spec's own
           arithmetic on this point is wrong (correction 14 above); its argument is right.
  BREAKS   The strip the spec draws needs five counts that are the same five for every person so
           records are comparable (constraint §5.6), and the six the code derives are not those five:
           `open`, `in_progress` and `open_tasks` are kind-specific, so a person holding no tickets has
           three empty switches. `ReadinessStrip` is a W12.7 dependency and does not exist.

STEP 3
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day
  DOES     "Narrow it to Customer Support so I can see the customer work on its own."
  SYSTEM   `preLens` applies `passes(filters.queue, item.queueId)` (`src/views/Workspace.jsx:718`);
           `passes` (`src/ds/header.jsx:398-401`) returns false when the record value is `null` and the
           selection is non-empty.
  SEES     Tickets only. Every task, every approval and every enrolment disappears.
  BREAKS   Selecting any queue drops every non-ticket row from the day. `taskItem` sets
           `queueId: null` (`src/views/Workspace.jsx:455`), `approvalItem` at `:492` and `learningItem`
           at `:542`, so the one filter a queue lead reaches for first destroys the three-product merge
           that step 1 credited. It also drops `apr-2`, whose awaiting stage is literally
           `queue-finance`.
  BREAKS   And the Unassigned filter catches all seven approvals as phantoms, because
           `approvalItem` sets `assigneeId: null` at `:493` while `matchesAssignment`'s `unassigned`
           branch is `!item.assigneeId` (`:586`).
  BREAKS   The desk cannot filter to the breaching work. `FILTER_DEFS` (`:800`) offers assignment,
           queue, status, priority and due-bucket; the **6 breaching tickets** land in the `overdue`
           bucket alongside overdue tasks and approvals, and there is no label filter and no label
           editor for the 36 ticket labels that exist.

HAND-OFF  Workspace → Projects, carried by `task.projectId` — `tsk-aca-02` → `prj-academy-launch`. The
          Workspace renders the project name on the row (`src/views/Workspace.jsx:445`).

STEP 4
  MODULE   Projects
  SCREEN   docs/design/specs/2026-08-23-projects.md#4. Critical path and who has to move
  DOES     "The SLA lesson is four days over. Is anything waiting on me finishing it?"
  SYSTEM   Resolves `prj-academy-launch`; reads `tsk-aca-02`'s `dependencies: []` and `parentId: null`;
           reads the project's custom fields — `cf-aca-audience: 'agents'`, `cf-aca-minutes: 12`,
           `cf-aca-sme: 'usr-lisa'`, `cf-aca-captions: false`.
  SEES     "Draft the SLA lesson · drafting · high · due 12 Aug · 3h of 5h · Lisa Park watching ·
            audience agents · 12 min · captions off." Description, verbatim: "The atom serves three
            surfaces: help center article, agent side panel, and lesson three of Support Foundations.
            Write it once."
  BREAKS   The task that says "write it once" cannot name the atom. **0 of 53 tasks carry any `kb-`
           reference** — `bun -e "TASKS.filter(t=>JSON.stringify(t).includes('kb-'))"` returns nothing —
           and only 3 of 53 carry a `courseId` (`tsk-aca-01`, `tsk-aca-03`, `tsk-aca-09`), so the only
           Projects→Library edge in the seed is course-grained. The one task in the product that states
           Rule 0 in its own description is the one task that cannot obey it.
  BREAKS   A task raised from a ticket can never join this board. `createLinkedTask`
           (`src/views/Workspace.jsx:1510`) writes `projectId: null` at `:1514` and
           `links: [{type:'ticket', id}]` at `:1529`, and `Projects.jsx` never reads `task.links` — so
           the back-link is invisible from the project side. **0 of 53 seeded tasks carry `links`.**
  BREAKS   Nothing on the board has a time of day. **0 of 53 tasks** carry one, so "when will I do this"
           has no field. `dueBucket` (`src/views/Workspace.jsx:593`) rounds to whole days.

HAND-OFF  Projects → Library, carried by `project.curriculumId` (`prj-academy-launch` →
          `cur-support-agent`, the only instance) and by `task.courseId` on 3 of 53 tasks. Resolves; the
          course-build shape it implies is drawn in none of the 42 specs. **The atom-grain edge is
          missing** — the field would be `task.knowledgeId`, or `task.produces: {kind:'atom', id}`, on
          the tasks in `src/store/seed/work.js`.

STEP 5
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#4. Compose from the catalog
  DOES     "Before I write it, check nobody has already written it."
  SYSTEM   Resolves `kb-sla-explained`: article, **published**, `audience: 'both'`, owner Alex Rivera,
           8 min, 2,405 views, 231 helpful / 19 not, 3 check questions,
           `prerequisiteIds: ['kb-reading-a-ticket']`. Resolves its placements: the sole lesson of
           module `mod-sf-clock` in `crs-support-foundations`, and one of the five lessons
           `enr-devon-foundations` records Devon completing on 2026-03-12 with a score of 96
           (`src/store/seed/learning.js:921-923`).
  SEES     "SLAs explained: what the clock is actually measuring · Article · Published · Both audiences
            · Alex Rivera · 8 min · 3 check questions." "Referenced by · The clock everyone is watching
            — Support Foundations: your first week on the queue."
  BREAKS   `tsk-aca-02` is drafting an atom that is already published and already taught, and Devon has
           already passed the course that teaches it. `src/store/seed/learning.js:134` places
           `KB.SLA_EXPLAINED` as the sole lesson of `mod-sf-clock`, and
           `src/store/seed/learning.js:922` records Devon completing `KB.SLA_EXPLAINED` five months ago.
           Nothing on either record can see the other, so the duplicate is invisible from both ends —
           which is precisely the Rule 0 failure the task's own description warns about.
  BREAKS   Knowledge's reuse index cannot see the whole picture even where it looks.
           `buildReuseIndex(catalog, courses, curricula)` is called without `s.serviceItems`, so 17
           service items carrying 24 knowledge references appear in no reuse count, no delete-cascade
           note and no external-publication check. Cluster D owns the index; H records that a
           duplicate-detection surface that under-counts is worse than none, because it reads as
           "nobody else uses this".

HAND-OFF  Library → Workspace, carried by `enrollment.learnerId` + `enrollment.dueAt` → a `learning`
          row (`src/views/Workspace.jsx:709`). **Works.** `openRecord` navigates back into Library at
          `:783`.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day
  DOES     "So I have three things and one morning. Rank them for me."
  SYSTEM   `sortItems` (`src/views/Workspace.jsx:651`) orders overdue first, then not-done, then by due
           date ascending, then by priority rank.
  SEES     "Overdue — Escalation, change and the money questions · Training · Support Agent · 2 of 4
            lessons · due 7 Aug · Medium. Draft the SLA lesson · Project Task · Northwind Academy Launch
            · due 12 Aug · High. TKT-4802 · Store 214 register cannot sync inventory after the 3.4
            upgrade · Incident · Lumen Retail Group · due 14 Aug · High."
  BREAKS   The 16-day-overdue course sorts above the breaching Enterprise ticket on a priority the
           product invented. `learningItem` sets `priority: 'medium'` unconditionally
           (`src/views/Workspace.jsx:541`), so an enrolment enters the same comparator as an SLA breach
           carrying a value nobody chose. Neither row states its basis: the ticket's clock comes from
           `sla-enterprise` via `slaPolicyId`, the task's from `task.dueDate`, the course's from
           `enrollment.dueAt`, and the row model has no field for which.
  BREAKS   Grouping by due date answers "when did this go late", not "when will I do it". `dueBucket`
           (`src/views/Workspace.jsx:593`) is the only alternative to grouping by type
           (`GROUP_MODES`, `:624`), and neither says what today looks like.

STEP 7
  MODULE   Workspace
  SCREEN   NONE — **the Day Canvas**, named in `docs/design/specs/2026-08-23-workspace.md:104` and in
           none of the six W12.7 components. Two day columns over an 07:00–19:00 gutter at 30-minute
           rules, RelayHQ blocks solid in the entity hue, Google/Outlook busy hatched and labelled
           read-only.
  DOES     "Put the three of them on the clock and tell me what I have to drop."
  SYSTEM   Would need two collections that do not exist: `blocks`, which RelayHQ owns and writes back —
           `{ id, ownerId, start, end, targetType, targetId, source: 'relayhq' }` — and `busy`, a
           read-only mirror of Google/Outlook that can be drawn and never edited.
  SEES     Would see: "Sun 16 Aug · today · 4h booked · 1h 30m held · 6h 30m free."
  BREAKS   `STATE_KEYS` (`src/store/schema.js:194-215`) lists 33 collections and has no calendar, no
           block and no capacity collection, so there is nothing to write and nothing to read. Combined
           with 0 of 53 tasks and 0 of 23 tickets carrying a time of day, assignment in this product is
           a wish rather than a commitment, exactly as the spec's thesis states.
  BREAKS   `DayCanvas` is a seventh shared component the specs assume and W12.7 does not list. Naming
           it once, here, so no other cluster invents a second spelling for it.
ENDS      Nothing observable. This is the one journey in the cluster whose end state cannot be reached:
          the person can rank three items and cannot commit any of them to an hour, and no screen tells
          them that is what happened. Contract §1 says a journey made entirely of NONE steps means the
          module is undesigned; this journey has one NONE step and six that run on records with no time
          in them, which is the same finding one layer down.
```

---

### JH5 — TRIPLE · See everything that is waiting on me

One question at three addresses on the same morning. The identical part is not decoration: all three
legs ask for a row with a title, an owner, a due moment and a state, and all three resolve the clock the
same way — `slaFor` resolves record → plan → internal in that order (`src/views/Workspace.jsx:228-242`),
so "breaching in under four hours" is one predicate over an Enterprise contract, an internal staff
policy and — in the settled direction — a course due date. What differs is the address, the clock's base
and the audience. What breaks differs per leg, and that is the finding.

```
JOURNEY: Find out what is waiting on me, and which clock it is on
TRIPLE: See everything that is waiting on me
  INTERNAL  Devon Okafor `usr-devon` · Support Agent · Support, Northwind Systems · role `agent` ·
            support-agent · loc-aus · manager Lisa Park
            · address: Workspace, `Everything` lens, Assignment = Assigned to me
              (`src/views/Workspace.jsx:578`)
            · clock: `sla-enterprise` high (first 1h / resolve 8h, calendar) on TKT-4802 ·
              `task.dueDate` 2026-08-12 on `tsk-aca-02` · `enrollment.dueAt` 2026-08-07 on
              `enr-devon-escalation`
            · audience internal · rows returned: 9 across four collections
  EXTERNAL  Mei Tanaka `con-5` · Clinical Systems · Halcyon Clinical `org-halcyon` · Enterprise · 1,200 seats
            · CSM Lisa Park · EST · not VIP  [`src/store/seed/people.js:111`, `:102`]
            · address: `form-storefront-support` (`audience: external`, `published: true`,
              `productIds: ['cat-p-storefront']`) → the `requests` tab
            · clock: `sla-enterprise` on TKT-4805, medium, first 4h from 2026-08-16T08:40,
              `firstResponseAt: null` — 3h 40m left at the app clock, seven days gone at today's
            · audience external · rows returned: 1 of hers, plus 2 more from her organization
  LEARNER   Sam Whitfield `usr-sam` · Support Agent (new) · Support · role `agent` · support-agent ·
            loc-aus · manager Lisa Park
            · address: Library → `My learning` → curriculum `cur-support-agent` (Support Agent, owner
              Lisa Park, `targetDays: 30`, 5 courses)
            · clock: `enrollment.dueAt` — 21 Aug, 28 Aug, 4 Sep, 11 Sep
            · audience internal staff as learner, on a curriculum whose last course
              (`crs-customer-onboarding`) is itself `audience: external`
            · rows returned: 4 outstanding of 5
TRIGGER: 2026-08-16, first thing. Devon opens the desk, Mei opens the customer portal, Sam opens his
         curriculum.

STEP 1
  MODULE   Workspace | Portal | Library
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day | NONE — "My requests, with the promise
           on the row" | docs/design/specs/2026-08-23-library.md#6. One access rule
  DOES     INTERNAL "What is on me today." | EXTERNAL "Is my import ticket moving." | LEARNER "What have
           I still got to do this month."
  SYSTEM   IDENTICAL across the three: each surface groups records by the person they are held by, sorts
           overdue first, and derives a due moment from a policy rather than storing it. WHAT VARIES:
           the internal leg reads four collections keyed by `assigneeId` / `approverIds` / `learnerId` /
           `ownerId` through `matchesAssignment` (`src/views/Workspace.jsx:578`); the external leg reads
           one collection keyed by `contactId` (`src/views/Portal.jsx:762-764`); the learner leg reads
           one keyed by `learnerId` (`src/views/Learning.jsx:2362` onward). Three different answers to
           "is this mine".
  SEES     INTERNAL "9 assigned to you · Overdue 3." | EXTERNAL "TKT-4805 · Customer Support · raised 20
           minutes ago · Open · Medium." | LEARNER "Support Agent · 5 courses · 1 passed · 4
           outstanding · next due 21 Aug."
  BREAKS   INTERNAL leg — nothing. The merge works and is credited in JH4.
  BREAKS   EXTERNAL leg — Mei can never be the portal's identity. The external requester is hardcoded:
           `return list.find(c => c.id === CON.DANA) || list[0] || null;`
           (`src/views/Portal.jsx:590`). Every external portal session in the product is Dana Whitmore
           of Lumen Retail Group, so what actually renders is Dana's two Lumen requests and TKT-4805 is
           unreachable from the surface it was raised on.
  BREAKS   EXTERNAL leg — and the internal portal is a third constant again:
           `return dir.find(p => p.id === USR.SARAH) || …` (`src/views/Portal.jsx:593`). Sarah Johnson
           raises internal requests, Alex Rivera works them, and neither is the other. Three identity
           constants in one product, in two files.
  BREAKS   LEARNER leg — the number on the tab and the list under it are about two different people,
           always. `tabCount('my', s)` counts
           `s.enrollments.filter(e => e.learnerId === s.currentUser?.id)`
           (`src/views/Learning.jsx:508`) — Alex Rivera's **2** — while the tab it labels renders
           `demoLearnerId = USR.SAM` (`:2356`), Sam's **5**.

HAND-OFF  Workspace → Library, carried by `enrollment.learnerId` + `enrollment.dueAt` → a `learning`
          row on the desk (`src/views/Workspace.jsx:709`, builder at `:506`). **Works**, and it is what
          makes the internal leg a three-product answer rather than a ticket list. Portal → Workspace,
          carried by `ticket.contactId` + `ticket.orgId` → `resolveRequester`'s external branch
          (`src/views/Workspace.jsx:344-354`). Works.

STEP 2
  MODULE   Workspace | Portal | Library
  SCREEN   docs/design/specs/2026-08-23-workspace.md#3. The Gate | NONE — "My requests" | NONE — "The
           placement, taken" (R1: the learner is drawn in none of the 42 specs)
  DOES     INTERNAL "Which of these is waiting on my signature rather than my hands." | EXTERNAL "Is
           anything of mine stuck waiting for a signature." | LEARNER "Which lesson am I in the middle
           of."
  SYSTEM   IDENTICAL: each surface separates "waiting on me to decide" from "waiting on somebody else",
           and both legs that model it put the blocked state on the row rather than in a second list.
           WHAT VARIES: the internal leg resolves approver membership through `canDecide`
           (`src/lib/approvals.js:202`) wrapped in `isDecidable` (`src/views/Workspace.jsx:562`); the
           external leg calls the same `canDecide` with a contact id (`src/views/Portal.jsx:770-772`)
           and separately computes `blockedTickets` from awaiting approvals (`:779-783`); the learner leg
           reads `enrollment.currentLessonId`.
  SEES     INTERNAL "apr-7 · Privileged access grant · Stage 1 of 1 · 1 of 2 approved · raised by you ·
           stage closes 17:40." | EXTERNAL nothing at all. | LEARNER "Working the queue: tools, macros
           and the questions you get daily · 3 of 6 lessons · 50% · current lesson: Why accounts lock,
           and how to get back in · due 21 Aug."
  BREAKS   EXTERNAL leg — the external approvals list is structurally empty and always will be. All six
           approver kinds resolve against `ctx.directory` only (`src/lib/approvals.js:84-118`), and
           `CONTACTS` carry no `managerId` (`src/store/seed/people.js:107-113`) so even the `manager`
           kind returns `[]`. There is no `contact` and no `org_admin` approver kind, so
           `canDecide(r, 'con-5')` cannot return true for any of the seven seeded approvals.
  BREAKS   EXTERNAL leg — `blockedTickets` is computed and can never fire for a customer.
           `src/views/Portal.jsx:779-783` reads approvals with `targetType === 'ticket'`; of the seven
           seeded approvals five target tickets and **all five target internal tickets** (tkt-4814,
           4815, 4821, 4822, 4823). No external ticket in the seed is ever gated, so the one piece of
           "waiting on someone else" the external leg does model has no instance. The design is right
           and the data cannot exercise it — `src/views/Portal.jsx:3600` renders
           `{key} · waiting on an approval` and nothing reaches it.
  BREAKS   INTERNAL leg — `apr-7` is on Devon's desk twice over and neither reading is "waiting on me".
           He is the **requester** (`src/store/seed/service.js:1806`) and the awaiting stage's approvers
           are Sarah Johnson and Lisa Park (`:1819`), of whom Lisa has already decided (`:1830`). So
           `matchesAssignment(['mine'])` excludes it and `matchesAssignment(['created'])` includes it,
           and the desk offers no reading of "raised by me and stuck".
  BREAKS   LEARNER leg — the only "View as" control in the product is `useState` on one tab
           (`src/views/Learning.jsx:2357`), listing all 15 people with enrollments, employees and
           contacts together (`:2427-2438`). It does not survive a route change and does not affect the
           Workspace, the Portal or Approvals — so the one place a person's own view of RelayHQ can be
           inspected is a dropdown on a single Learning tab.

HAND-OFF  Portal → Workspace, carried by `approval.targetId` → `navigate('approvals')`
          (`src/views/Portal.jsx:1238`). It resolves and it should not exist: it takes an external
          customer one click into the internal Approvals module with no audience gate.

STEP 3
  MODULE   Workspace | Portal | Library
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day | NONE — "My requests" | NONE — "The
           placement, taken"
  DOES     INTERNAL "How long have I actually got." | EXTERNAL "How long have you got." | LEARNER "How
           long have I got, and does anybody else know."
  SYSTEM   IDENTICAL in intent, and this is where the three legs diverge hardest. The internal leg
           computes both clocks from the policy and renders them with their basis
           (`src/views/Workspace.jsx:1289` onward, basis note at `:283-289`). The external leg renders
           no clock. The learner leg renders a date with no policy behind it — `enrollment.dueAt` is a
           stored string, not a target derived from `curriculum.targetDays`.
  SEES     INTERNAL "First response — 1h target · met with 28m to spare. Resolution — 8h target ·
           breached 1d 15h ago. Enterprise — 24×7 · stamped on the ticket · Lumen Retail Group is on
           Enterprise." | EXTERNAL "TKT-4805 · Customer Support · raised 20 minutes ago." | LEARNER
           "due 21 Aug."
  BREAKS   EXTERNAL leg — Mei's ticket has no first response and the portal will not say so.
           `TKT-4805.firstResponseAt` is `null` (`src/store/seed/service.js:193`) against a 4-hour
           Enterprise target from 08:40. `RequestRow` prints
           `{key} · {queue?.name || 'Unrouted'} · raised {when}` (`src/views/Portal.jsx:3601`), and the
           portal's store slice does not carry `slaPolicies` at all
           (`src/views/Portal.jsx:455-462`), so the requester cannot see the promise being made to her
           and the surface could not compute it if it wanted to.
  BREAKS   LEARNER leg — a course due date is not derived from anything. `cur-support-agent` declares
           `targetDays: 30` and Lisa placed all five courses on 2026-08-04; the four due dates are 21
           Aug, 28 Aug, 4 Sep, 11 Sep — 17, 24, 31 and 38 days out — so `targetDays` describes none of
           them. The clock the third product runs on is a stored string with no policy, which is why it
           cannot join the other two in one predicate.
  BREAKS   LEARNER leg — the learner surface is drawn in none of the 42 specs. The six library specs are
           coverage, the atom being written, promote-a-version, compose-from-the-catalog, the atom's
           afterlife and one access rule. R1's blocking finding holds: the person taking the placement
           has no screen.

STEP 4
  MODULE   Portal
  SCREEN   NONE — "My requests, and my account's"
  DOES     EXTERNAL "Is anybody else at Halcyon already asking about this."
  SYSTEM   `orgTickets` (`src/views/Portal.jsx:785-788`) filters `tk.orgId === org.id && tk.contactId
           !== requester?.id`, and renders it as a second section under the requester's own list.
  SEES     "Also open at Halcyon Clinical — Colleagues on the same account."
           (`src/views/Portal.jsx:3567-3568`) Would list TKT-4804 and TKT-4809, both raised by Owen
           Fitzgerald `con-4`.
  BREAKS   **This works and is worth crediting**: a contact sees their organization's other requests,
           joined by `ticket.orgId`, on 4 organizations and 6 contacts. It is the only place in the
           product where an external identity is treated as a member of something.
  BREAKS   And Mei cannot reach it, because the identity is Dana Whitmore
           (`src/views/Portal.jsx:590`). What renders is Lumen's list, not Halcyon's.

STEP 5
  MODULE   Library
  SCREEN   NONE — "The placement, taken"
  DOES     LEARNER "Open the lesson I am in the middle of." | EXTERNAL Mei tries the same thing on the
           Academy, because she is enrolled too.
  SYSTEM   The internal Library path resolves `enr-sam-academy.currentLessonId = kb-import-catalog` and
           opens the atom with its framing. The Portal Academy path resolves a lesson at
           `src/views/Portal.jsx:798` with neither `publishedAtom()` nor `audienceMatch()` applied,
           although both are applied on the help path at `:672` and `:725`.
  SEES     LEARNER "Import your product catalog · lesson 2 of Northwind Storefront: launch in a week ·
           5 slides · 7 min." | EXTERNAL the same atom, in full, with no progress and no quiz.
  BREAKS   EXTERNAL leg — the learner leg does not exist in the portal at all.
           `grep -c enrollment src/views/Portal.jsx` returns **0**, and `enrollments` is not in the
           portal's store slice (`:455-462`). Mei holds `enr-mei-admin` — `crs-customer-admin`,
           in_lesson, 2 of 7 lessons done, current lesson `kb-account-locked`, due 20 Sep
           (`src/store/seed/learning.js:1141-1145`) — and the portal shows her exactly the page Cole
           Brennan sees having done nothing. Dana Whitmore, who *is* the portal's identity, holds
           `enr-dana-admin` four lessons into seven and sees the same page.
  BREAKS   EXTERNAL leg — a customer can never finish the course that offers her a certificate.
           `crs-customer-admin` is `certificate: true`, `passingScore: 85`, and `CourseScreen` renders
           the module quiz as a non-interactive `<div>`. The certificate is advertised on a surface that
           cannot issue it.
  BREAKS   EXTERNAL leg — the portal Academy renders DRAFT atoms to customers. `src/views/Portal.jsx:798`
           applies no `publishedAtom` guard, so `kb-import-catalog` (draft) and `kb-webhook-setup`
           (draft, owner Priya Raman) are both readable in full by an unauthenticated visitor, while the
           help path two hundred lines above filters both out.
  BREAKS   LEARNER leg — a contact's enrolment can appear on the internal desk and never on the
           contact's own. `learningItem` sets `assigneeId: learnerId` (`src/views/Workspace.jsx:543`)
           and `matchesAssignment` compares it to `meId` from `s.currentUser`, which is always an
           employee — so **8 of 37 enrolments belong to contacts** and none of them can ever be "mine"
           on any surface.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#3. The Gate
  DOES     INTERNAL "One of these is a decision, not a job. Make it."
  SYSTEM   `canDecide` (`src/lib/approvals.js:202`) checks stage membership and that the person has not
           already decided, and nothing else.
  SEES     "apr-1 · Change Advisory Board · CHG-1045 · quorum 2 of 3 in."
  BREAKS   A requester can approve their own request. `canDecide` checks membership only, so `apr-1`'s
           requester Priya Raman — one of the five CAB approvers — returns true and appears in the
           "Acting as" picker, and so does `apr-6`'s requester Mike Chen via `queue-engineering`.
           Cluster F owns the policy engine; H records that the gate's subject and its decider are the
           same field with no separation.
ENDS      INTERNAL Devon's Everything lens shows 9 rows, 3 of them overdue, each with a due date and a
          state — observable, and correct except that it is Alex's list. EXTERNAL Mei's portal shows one
          row with a queue name and a raise date and no clock, and Dana Whitmore's name in the corner.
          LEARNER Sam's curriculum shows 4 of 5 outstanding under a tab badge reading 2. All three
          answered the same question; only one of them got an answer about themselves.
```

---

### JH6 — Take a person out of the estate, the desk and the curriculum on their last day

JH1 walked six modules forward. This journey walks the same six backwards over the leaver, to test
whether each join survives reversal. Every one of them needs the same thing — "every record naming this
person" — and that is the record the product does not have.

```
JOURNEY: Close every account, recover every unit and end every enrolment for a person leaving on 21 Aug
PERSONA: Patricia Davis `usr-patti` · HR Director · People, Northwind Systems · role `agent` ·
         jobFunction `people-ops` · loc-chi · manager `usr-admin` Alex Rivera
         [verified `src/store/seed/people.js:29`, `:56`, `:64`]
TRIGGER: Robert Smith (VP Sales, `role: 'manager'`, `managerId: null`) submitted `sf-offboarding`
         through the internal portal on 2026-08-14T09:35. Patricia picked TKT-4820 up and moved it to
         `in_progress` (`src/store/seed/service.js:631`) — which is the exact condition
         `rule-offboarding-revoke` is written to fire on.

STEP 1
  MODULE   Portal
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     Robert: "Marcus resigned Tuesday. Sales, Chicago, reports to me. Access off at end of day on
           the 21st, laptop and badge collected, pipeline reassigned."
  SYSTEM   `sf-offboarding` collects seven fields: `off-person` **type `user`, required**
           (`src/store/seed/forms.js:404`), `off-last-day` date, `off-reason` select over five,
           `off-immediate` checkbox, `off-escort` textarea shown only when `off-immediate` is true
           (`:410-412`), `off-mailbox` **type `user`, required** (`:413`), `off-equipment` select over
           four (`:414`). `submit()` writes the answers (`src/views/Portal.jsx:909`), resolves the queue
           from `intake.routing.queueId = queue-people` (`:883-885`), and starts the declared approval
           policy for real (`:924` onward).
  SEES     "Start offboarding." Confirmation: "Access is revoked at 17:00 on the last day unless HR
           tells us otherwise." (`src/store/seed/forms.js:398`)
  BREAKS   The routing works and nothing that depends on it does. **38 of 38 subforms carry
           `routing.queueId`** and none is unrouted, so the destination is never in doubt; what is
           missing is an executor for everything the destination was supposed to trigger.
  BREAKS   The confirmation promises a 17:00 revocation, and Emma Williams's note four days later
           schedules it for **18:00** (`src/store/seed/service.js:646`). Two times, one process, no
           field either of them lives in.

HAND-OFF  Portal → Workspace, carried by `ticket.subformId` (`sf-offboarding`) + `ticket.source:
          'portal'` + `subform.routing.queueId` (`queue-people`). Works.

STEP 2
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Patricia: "Mine. Who is it and what has he got?"
  SYSTEM   Resolves the requester (Robert Smith), the queue (People Ops), the intake (Offboarding) and
           `sla-internal` high — first 4h, resolve 16h, `clock: 'business'`. `MetaTabs`'s Intake tab
           (`src/views/Workspace.jsx:1239-1249`) prints the source, the form name, the open time, the
           first-reply state and the update time.
  SEES     "TKT-4820 · Offboarding: Marcus Bell, last working day 21 August · In progress · High ·
           Portal · People Ops." "Robert Smith · Employee · VP Sales · Sales." Intake tab: "Portal ·
           Offboarding · Opened 2 days ago · First reply 2 days ago."
  BREAKS   The person being offboarded does not exist. `grep -rn "Marcus Bell" src/` returns **one**
           hit — a substring of a ticket title at `src/store/seed/service.js:627`. No directory record,
           no assets, no enrolments, no approvals, no seats.
  BREAKS   The intake asked for him as a `user` reference and the record kept no answer.
           `TKT-4820` has no `answers` key at all (`src/store/seed/service.js:625-654`), and it would
           not matter if it did: `grep -n answers src/views/Workspace.jsx` returns one hit and it is a
           write at `:2212`. The one required field that would have named the subject cannot be read on
           the screen where the work happens.
  BREAKS   The SLA on this record is wrong in a way a human already noticed and cannot fix. Alex
           Rivera's internal note at 2026-08-16T08:40, verbatim: "Resolution target went past on the
           15th. It is not really late — the work is date-bound to the 21st — but the record says late,
           and I would rather fix the SLA policy for offboarding than quietly ignore the flag."
           (`src/store/seed/service.js:647`) There is no field for a date-bound target, **0 of 23
           tickets carry `resolvedAt`** so `slaFor` substitutes `updatedAt`
           (`src/views/Workspace.jsx:253`), and `sla-internal` declares `clock: 'business'` while
           `addHours` (`:157-159`) computes a 24×7 deadline — so the panel reading
           "business-hours clock" (`:1303`) is measuring calendar hours.
  BREAKS   Nothing on the ticket can point at a laptop. **0 of 23 tickets carry any asset reference**,
           and `LINK_META` (`src/views/Workspace.jsx:107-113`) has five kinds — problem, change,
           ticket, approval, task — and no `asset`. The only bridge is `ticket.catalogItemId`, which
           reaches an asset-linked item for 4 of 23 tickets and is `null` on this one
           (`src/store/seed/service.js:640`).

HAND-OFF  Workspace → Business Rules, carried by the status transition `pending → in_progress` on a
          ticket whose `subformId` a rule names. Both conditions resolve; **no executor exists**, so the
          edge is declared and never traversed.

STEP 3
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     Patricia: "The desk is supposed to fan this out. Show me what fired."
  SYSTEM   `rule-offboarding-revoke` (`src/store/seed/rules.js:364`) is the **only
           `on_status_change` rule in the product** (`:368`). Its conditions are `all` of
           `[ticket.subformId is sf-offboarding` (`:372`), `ticket.status is in_progress` (`:373`)`]` —
           both true of TKT-4820 right now. Its five actions (`:377-381`): `assign_queue queue-people`,
           `start_approval pol-offboarding`, `create_task "Revoke SSO, MFA and privileged access" →
           usr-emma`, `create_task "Collect laptop, badge and any loaned equipment" → usr-linda`,
           `notify {kind:'manager'}` "Offboarding has started for your report — confirm the last working
           day."
  SEES     "Offboarding starts the revoke chain · enabled · on status change · 2 conditions ·
           5 actions." Its own description: "Fires when People Ops picks the ticket up rather than on
           submission, so a cancelled resignation does not revoke anybody."
  BREAKS   The one rule of its kind matches this exact record and has never run. `runRules`
           (`src/views/BusinessRules.jsx:204`) has exactly one caller, the tester's `useMemo` at
           `:1879`, against a hand-built sample, and there is no status-change executor anywhere in
           `src/`. Two tasks, one approval and one notification that should exist do not.
  BREAKS   So Emma Williams did the rule's job by hand and the product cannot tell. Her internal note at
           2026-08-15T11:30: "Privileged access list pulled: Salesforce admin, the reporting console and
           the shared sales drive. All three scheduled for 21 August 18:00."
           (`src/store/seed/service.js:646`) That is exactly what
           `create_task "Revoke SSO, MFA and privileged access" → usr-emma` would have created, and the
           two facts have no field in common.

HAND-OFF  Business Rules → Workspace, carried by `rule.actions[].create_task {title, assigneeId}` → two
          tasks on Emma Williams's and Linda Martinez's desks. The action shape resolves against real
          people; nothing writes it. **Business Rules → Workspace (Approvals lens)**, carried by
          `rule.actions[].start_approval {policyId: 'pol-offboarding'}` and independently by
          `subform.approvalPolicyId` (`src/store/seed/forms.js:396`) — two declarations of the same
          gate.

STEP 4
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#3. The Gate
  DOES     Patricia: "Where is the clearance chain? Robert has to confirm the date before IT touches
           anything."
  SYSTEM   `pol-offboarding` (`src/store/seed/rules.js:644`) declares three stages: "Manager confirms
           the last working day" — `approvers: [{ kind: 'manager' }]` (`:659`), 24h, `onTimeout:
           'escalate'`, `escalateTo: { kind: 'department_head', department: 'People' }` (`:664`);
           "People Ops clearance" — `{ kind: 'queue', queueId: queue-people }`, 24h; "Access revocation
           sign-off" — `{ kind: 'queue', queueId: queue-it }`, `rule: 'all'`, 8h.
  SEES     Nothing. `TKT-4820.links` is `[]` (`src/store/seed/service.js:649`) and the Approvals inbox
           holds seven requests, none of them this one.
  BREAKS   `pol-offboarding` has three named stages and **zero instances**. The subform declares it and
           the rule would start it; the seven seeded approvals are apr-1 (chg-1045), apr-2 (tkt-4814),
           apr-3 (tkt-4815), apr-4 (tkt-4822), apr-5 (tkt-4821), apr-6 (chg-1044), apr-7 (tkt-4823).
           Compare `sf-new-hire` → `apr-3`, which exists. One of the two People Ops policies fires and
           one does not, for no reason visible on either record.
  BREAKS   And if it did start, stage 1 would resolve to nobody. `resolveApprovers({kind:'manager'},
           ctx)` returns `me?.managerId && person(me.managerId) ? [me.managerId] : []`
           (`src/lib/approvals.js:97-100`), and the requester is Robert Smith, who has no entry in
           `MANAGERS` (`src/store/seed/people.js:44-56`) and therefore `managerId: null`. Four of the
           seventeen directory people have no manager — Alex Rivera, Robert Smith, David Wong, Jennifer
           Lopez — and three of the four are the people most likely to raise an offboarding.
  BREAKS   And the escalation resolves to nobody either. `department_head` filters
           `p.department === dept && p.role === 'manager'` (`src/lib/approvals.js:110`); the only
           `role: 'manager'` people in the directory are in Sales, Marketing and Product, so
           `{ department: 'People' }` returns `[]`. Patricia Davis, the HR Director, is `role: 'agent'`
           (`src/store/seed/people.js:29`) and cannot be her own department's head. "Apply timeout" adds
           zero approvers and the request would stay stuck — and `applyTimeout`'s own doc comment
           (`src/lib/approvals.js:309-311`) cites "the automation runtime's scheduled tick", which does
           not exist.

HAND-OFF  Workspace → Products, carried by `ticket.subformId` back to the intake that raised it. This is
          the reversal JH1 never needed: to undo a person you must read the form that created one.

STEP 5
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#03-attach
  DOES     Patricia: "If we can dismiss him with a `user` reference, why did we hire him with a text
           box? Open both forms side by side."
  SYSTEM   Resolves `sf-new-hire` (`src/store/seed/forms.js:356-386`, `submissions30d: 9`,
           `approvalPolicyId: pol-new-hire`, `fulfils: null` at `:358`) and `sf-offboarding`
           (`:388-417`, `submissions30d: 6`).
  SEES     "New hire onboarding · 8 fields · People Ops · Patricia Davis · 9 submissions in 30 days."
           "Offboarding · 7 fields · People Ops · Patricia Davis · 6 submissions in 30 days."
  BREAKS   **The mirror image is the cluster's sharpest finding: onboarding cannot name a person
           because RelayHQ cannot create one.** `nh-name` is `type: 'text'` with the placeholder "As it
           appears on the contract" (`src/store/seed/forms.js:371`); `off-person` is `type: 'user'`,
           required (`:404`). A product that can dismiss a person it cannot hire has no person
           lifecycle, and the asymmetry is authored, not accidental — the same owner wrote both forms.
  BREAKS   The field that decides the curriculum is a label string against a vocabulary of ids.
           `nh-function` offers **9 labels** (`src/store/seed/forms.js:375`) against **11
           `JOB_FUNCTIONS` ids** (`src/store/seed/people.js:128-140`), omitting `service-ops` and
           `customer`, and its own help text promises "Determines the access bundle and the training
           curriculum they are enrolled on." (`:376`) Meanwhile `addTo('enrollments')` appears once in
           `src/`, at `src/views/Learning.jsx:970`, driven by a manual picker — and **8 of 11 job
           functions have no curriculum at all**.
  BREAKS   The laptop ordered on the new-hire form resolves to no model — **0 of 4 options**.
           `src/store/seed/forms.js:380` offers `['MacBook Pro 14"', 'MacBook Air 15"', 'Dell Latitude
           7450', 'ThinkPad X1 Carbon']`; `ASSET_MODELS` holds `MacBook Pro 14" (M3 Pro)`,
           `MacBook Pro 16" (M3 Max)`, `Latitude 7440` and `ThinkPad X1 Carbon Gen 11`. Two do not
           exist at all and two do not match a model `name` verbatim. `sf-new-hire.fulfils` is `null`
           (`:358`) while `sf-svc-new-laptop` declares
           `fulfils: { kind: 'hardware', modelId: MDL.LAT7440 }` (`src/store/seed/servicecatalog.js:677`)
           — the service catalog can provision and the people intake cannot. **7 of 11 models and 9 of
           14 licences are reachable from no intake.**
  BREAKS   The site is a string, not a place. `nh-site` reads `SITES`
           (`src/store/seed/forms.js:34`), six display strings against nine `LOCATIONS` records, so
           "Austin Support Centre" can never become `loc-aus` — whose own `name` is "Austin Support
           **Center**" (`src/store/seed/assets.js:108`) while `src/views/Workspace.jsx:101` carries a
           third spelling, "Austin support centre", as a now-unreachable fallback. One place, three
           spellings, one of which is the only one attached to an id. W12.8 settles the spelling as
           *center*; **94 lines across 30 files in `src/` still say `centre`**, including the DS prop
           value `align === 'centre'` at `src/ds/nav.jsx:285`.

HAND-OFF  Products → Assets. **MISSING at the record level.** The carrier would be
          `ticket.assetIds[]` on the tickets in `src/store/seed/service.js` plus an `asset` row in
          `LINK_META` (`src/views/Workspace.jsx:107`). Today Patricia crosses by opening the Assets
          module and searching a name that is not in it.

STEP 6
  MODULE   Assets
  SCREEN   docs/design/specs/2026-08-23-assets.md#6. Leaving — return, wipe, dispose
  DOES     Patricia: "What is he holding? Laptop, badge, and whatever seats Sales bought him."
  SYSTEM   Filters hardware by `assignmentType: 'person'` (`src/views/Assets.jsx:131`) — 19 units across
           15 holders — and software by `allocations[].type === 'person'` — 22 seats across 11 people.
  SEES     For Marcus Bell: nothing, in either tab. For Robert Smith, who raised it: one hardware unit
           and one named seat.
  BREAKS   The reverse of every join JH1 walked is absent, and they all fail for the same reason. JH1
           went Assets → Products via `asset.catalogItemIds`, Products → Portal via `form.productIds`,
           Library → Workspace via `enrollment.learnerId`, Portal → Workspace via `ticket.requesterId`.
           Running any of them backwards needs "every record naming this person", and there is no index,
           no route and no target type for one — `src/App.jsx:31-47`,
           `src/components/ActivityFeed.jsx:123-148`, `src/views/Approvals.jsx:179-191`.
  BREAKS   And the Assets module could not act on it if the person existed.
           `grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` returns **0**; the only mutations are
           three `patchIn('assets', …)` calls at `:984`, `:1323` and `:1333`, none of which touches an
           allocation. No return, no wipe attestation, no certificate of destruction and no seat release
           can be recorded. Cluster C owns the seat arithmetic and the attestation (JC6); **the boundary
           this cluster hands over is one sentence: Assets → the person, carried by
           `asset.assignedToId` and `licence.allocations[].personId`, both of which resolve to an id
           that opens nothing.**

HAND-OFF  Assets → Library. **MISSING.** Returning a person's seats and closing their enrolments are the
          same act on the same subject, and there is no subject. The carrier would be the person id.

STEP 7
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#6. One access rule
  DOES     Patricia: "Close his training. He is not going to finish the escalation course from his new
           job."
  SYSTEM   `enrollment.learnerId` resolves for all 37 enrolments with 0 dangling ids. The Learners tab
           groups them by person into 15 rows.
  SEES     15 learners, none of them Marcus Bell.
  BREAKS   There is no verb that closes, voids or transfers an enrolment. The only `removeFrom
           ('enrollments', …)` in the product is inside the **course** delete confirm
           (`src/views/Learning.jsx:1316`), keyed on `courseId` — so the only way to end one person's
           enrolment is to delete the course for everybody on it, and the confirm's own cascade note
           says so: "Enrollments on this course are deleted with it." (`:1311`)
  BREAKS   `enrollment.attempts` is written once as 0 and never incremented, and
           `enrollment.assignedById` is set on all 37 and rendered nowhere — so an enrolment carries no
           history of who placed it or what the learner did, which is exactly what a leaver's record
           needs to be closed honestly rather than deleted.
  BREAKS   And a person who leaves with an incomplete certified course leaves an artifact nobody owns.
           `completeStep` closes a course on lessons alone and invents a score:
           `const finished = remaining.length === 0;` (`src/views/Learning.jsx:380`) computed from
           lessons only, and `score: finished ? (score ?? enrollment.score ?? 100) : …` (`:388`). In a
           `sequencing: 'free'` course the quiz gate is side-steppable, so a certificate can be minted
           for a person on their way out with a score of 100 that nobody scored.
ENDS      TKT-4820 reads "In progress" with a breached resolution clock that Alex has already written a
          note about, four days after Emma did the revocation work by hand. Patricia knows the
          offboarding is happening because two colleagues told her so in comments. Nothing in the
          product records that a person left, because nothing in the product recorded that one arrived.
```

---

## Joins

### Joins that work

| From → To | Carried by | Where it is read | Hit by |
|---|---|---|---|
| Library → Workspace | `enrollment.learnerId` + `enrollment.dueAt` → a `learning` row | `src/views/Workspace.jsx:709`, builder at `:506`, back out at `:783` | JH1, JH4, JH5 |
| Workspace (4 collections) → one desk | tickets, tasks, approvals **and** enrollments pushed into one array | `src/views/Workspace.jsx:706-709`, one predicate at `:578` | JH4, JH5 |
| Workspace → Portal (the reply's audience split) | `comment.internal === false`; **and the public lane stamps `firstResponseAt` while the internal lane does not** | write `src/views/Workspace.jsx:1505`, read `src/views/Portal.jsx:3616` | JH1, JH3 |
| Workspace ↔ Problems | `ticket.links[{type:'problem'}]` ↔ `problem.linkedTicketIds[]` — **6 of 6 symmetric, the only symmetric link pair in the seed** | `src/store/seed/service.js:97` / `:829`; navigated at `src/views/Workspace.jsx:1355` | JH3 |
| Portal → Workspace | `ticket.contactId` + `ticket.orgId` + `isExternal` (11 external) or `ticket.requesterId` (12 internal) | write `src/views/Portal.jsx:896-909`, read `src/views/Workspace.jsx:338` | JH1, JH3, JH5, JH6 |
| Portal → Portal (the account) | `ticket.orgId` → "Also open at {org}" | `src/views/Portal.jsx:785-788`, rendered at `:3567-3568` | JH5 |
| Products → Library | `item.knowledgeIds[]` — 127 items, 218 refs, 31 distinct atoms, 0 dangling | gated by `test/smoke.js:216` | JH1 |
| Products → Portal | `form.productIds[]` roots the drill | `src/views/Portal.jsx:604-606` | JH1 |
| Assets → people / locations | `assignedToId`, `managedById`, `locationId`, `history[]` — all resolve | `src/views/Assets.jsx` | JH1, JH2, JH6 |
| Forms → config | `subform.routing.queueId` — **38 of 38, none unrouted** | `src/views/Portal.jsx:883-885` | JH6 |
| Learning → knowledge | `module.lessonIds` — 31 modules, 47 refs, **29 distinct atoms, 29 of 31 dual-purpose** | `src/store/seed/learning.js` | JH1, JH4 |

### Joins that are partial — the record resolves and a reader drops it

| From → To | Carried by | What drops it | Hit by |
|---|---|---|---|
| Workspace → Products | `ticket.catalogItemId` — 18 of 23 tickets, 7 distinct items | no reader: `grep -n catalogItemId src/views/Workspace.jsx` → one hit, a write of `null` at `:2330` | JH1, JH3 |
| Portal → Workspace (the answers) | `ticket.answers` written at `src/views/Portal.jsx:909` | never read by the desk: one hit in `Workspace.jsx`, a write at `:2212`; the requester sees them at `src/views/Portal.jsx:3650-3665` and the agent does not | JH1, JH6 |
| Assets → Products | `asset.catalogItemIds[]` — 52 of 52 assets → 6 distinct items | read-only Facts cell (`src/views/Assets.jsx:855`); the reverse row is an inert `<div>` (`src/views/Catalog.jsx:1273`) titled `labelOf(asset, asset.id)` (`:1277`) against 0 of 52 named assets; the copy names an editor that does not exist (`:1166`) | JH1 |
| Problems → Library | `problem.workaround.knowledgeId` — 4 of 5 problems | `null` on PRB-202 (`src/store/seed/service.js:830`); on the other four, one edit flattens the object to a string and severs the atom (`src/views/Problems.jsx:740`) | JH3 |
| Workspace → Projects | `task.projectId` — 53 of 53 | reverse is inert: `createLinkedTask` writes `projectId: null` (`src/views/Workspace.jsx:1514`) and `Projects.jsx` never reads `task.links`; 0 of 53 seeded tasks carry `links` | JH2, JH4 |
| Projects → Library | `project.curriculumId` (1 instance) and `task.courseId` (3 of 53) | both resolve; the course-build shape is drawn in none of the 42 specs, and no task can name an **atom** | JH2, JH4 |
| Business Rules → Workspace (Approvals lens) | `subform.approvalPolicyId` (17 of 38) and `rule.actions[].start_approval` | the subform path works on portal submit (`src/views/Portal.jsx:924`); the rule path never runs, so `pol-offboarding` is declared twice and has 0 instances | JH6 |
| Enrollments → courses / people | `courseId`, `learnerId`, `curriculumId` — 0 dangling | `assignedById` rendered nowhere, `attempts` never incremented, no per-person close verb | JH2, JH5, JH6 |

### Joins that are missing — the field, and where it would live

| From → To | What the field would be called | Where it would live | Hit by |
|---|---|---|---|
| **every module → the person** | a `person` route section, a `person` target kind, and one exported resolver | `src/App.jsx:31-47` (16 sections, no person) · `src/components/ActivityFeed.jsx:123-148` (24 kinds, no person) · `src/views/Approvals.jsx:179-191` (11 targets, no person) · the resolver in `src/lib/`, replacing `src/views/Workspace.jsx:324`, `:338` and `src/views/Learning.jsx:242` | JH1, JH2, JH6 |
| **the person → identity** | a writable `s.currentUser` and one "acting as" control | `src/store/seed/index.js:26` is the only writer that sets a person; `src/views/Portal.jsx:590` and `:593` override it with two more constants; the only switcher is `useState` at `src/views/Learning.jsx:2357` | JH2, JH4, JH5 |
| **the person → a start date** | `person.startDate` | `src/store/seed/people.js:73-82` composes ten keys per person and none is a date | JH1, JH2 |
| Workspace → Library (agent guidance) | no new field — `item.knowledgeIds` reached through `ticket.catalogItemId`, 18 tickets to 25 atom references | the reader, in the Work Record's centre pane (`docs/design/specs/2026-08-23-workspace.md#4`) | JH1, JH3 |
| Workspace → Studio | `atom.promotedFromTicketId` plus an address inherited from `ticket.catalogItemId` | `src/store/seed/knowledge.js` atom keys; the verb beside `src/views/Knowledge.jsx:1625` | JH3 |
| Workspace → Assets | `ticket.assetIds[]` plus an `asset` row in `LINK_META` | `src/store/seed/service.js` tickets; `src/views/Workspace.jsx:107-113` | JH6 |
| Assets → Library | the person id, as the subject of one entitlement record spanning hardware, seats and course places | argued as one shape at `docs/design/specs/2026-08-23-assets.md#4. The position` | JH2, JH6 |
| Portal → Library | no new field — `enrollment.learnerId` already holds contact ids for **8 of 37** enrolments | the reader: `enrollments` is absent from the portal's store slice (`src/views/Portal.jsx:455-462`) and `grep -c enrollment src/views/Portal.jsx` returns 0 | JH5 |
| Portal → Workspace (external approvals) | an approver spec of kind `contact` or `org_role`, resolving against `ctx.contacts` | the switch at `src/lib/approvals.js:88-118`, all six of whose kinds read `ctx.directory` | JH5 |
| Portal → Library (deflection) | `LessonRecord{ knowledgeId, personId, source: 'course' \| 'deflection' \| 'agent_context' }` | a new collection beside `enrollments` in `src/store/schema.js:194-215`; W9.3. `grep -rn LessonRecord src/ test/` → **0** | JH1 |
| Projects → Library (atom grain) | `task.knowledgeId`, or `task.produces: {kind:'atom', id}` | the tasks in `src/store/seed/work.js`; **0 of 53 carry a `kb-` reference** | JH4 |
| Workspace → a day | `blocks` (RelayHQ writes: `{id, ownerId, start, end, targetType, targetId, source}`) and `busy` (read-only mirror of Google/Outlook) | beside `tasks` in `src/store/schema.js:194-215`, which lists 33 collections and neither of these | JH4 |
| intake → Assets / Library | `nh-laptop` as a `modelId`, `nh-site` as a `locationId`, `nh-function` as a `JOB_FUNCTIONS` id | `src/store/seed/forms.js:375`, `:378` (against `SITES` at `:34`), `:380`; `sf-new-hire.fulfils` is `null` at `:358` | JH6 |
| a ticket → a course | `ticket.curriculumGap` or the reverse `course.raisedByTicketIds` | there is no ticket→course field of any kind; the only Projects→Library edge is `task.courseId` on 3 of 53 | JH1 |

---

## BREAKS in this cluster

Deduplicated across the six journeys. Format is uniform so the map can merge it.

- **no person route** — a person's name is a string on every surface and a click on it lands nowhere; `#/person/<id>` silently renders the Workspace instead of a 404. `src/App.jsx:31-47`, `src/App.jsx:111`. Hit by: JH1, JH2, JH6.
- **no person target kind** — the repo's most complete cross-module join map has 24 target kinds and none is a person, and the file that holds it is imported by nothing; an approval about a new hire has to target a ticket. `src/components/ActivityFeed.jsx:123-148`, `src/views/Approvals.jsx:179-191`, `src/store/seed/service.js:1610`. Hit by: JH2.
- **three private person resolvers** — three views resolve a person three different ways and none is exported; two branches of one function return disjoint key sets, so an external person can never have a manager and an internal person can never have a phone. `src/views/Workspace.jsx:324`, `:338` (`:344-354` vs `:361-370`), `src/views/Learning.jsx:242`. Hit by: JH2.
- **internal requester can never be a VIP** — `vip: false` is hardcoded on the internal branch while the external branch reads the contact's flag, so the IT Director of Northwind cannot be a VIP and Dana Whitmore can. `src/views/Workspace.jsx:369` vs `:352`. Hit by: JH1, JH2.
- **three of seventeen people carry no role** — Sarah Johnson, Tom Alvarez and Priya Raman are invisible to the `role` and `department_head` approver kinds. `src/store/seed/people.js:75-77`, `src/lib/approvals.js:110`, `:114`. Hit by: JH2.
- **identity is a seed constant** — the desk is always Alex Rivera; there is no switcher, no impersonation and no "acting as", so Devon's day and Sam's desk are unreachable states. `src/store/seed/index.js:26`, read at `src/views/Workspace.jsx:691`. Hit by: JH2, JH4, JH5.
- **portal identity is two more constants** — every external portal session is Dana Whitmore and every internal one is Sarah Johnson, so Mei Tanaka cannot reach the ticket she raised. `src/views/Portal.jsx:590`, `:593`. Hit by: JH5.
- **view-as is local state on one tab** — the only place a person's own view of RelayHQ can be inspected is a dropdown that does not survive a route change and affects no other module. `src/views/Learning.jsx:2357`. Hit by: JH2, JH5.
- **my-learning badge counts a different person** — the tab badge counts the signed-in user's 2 enrolments and the list under it renders Sam Whitfield's 5, always. `src/views/Learning.jsx:508` vs `:2356`. Hit by: JH5.
- **no person start date** — three records date Sam's first day differently (checkout 1 Jul, curriculum 4 Aug, his own "second week" on 7 Aug) and there is no field the answer could live in. `src/store/seed/assets.js:303`, `src/store/seed/learning.js:887`, `src/store/seed/service.js:614`, `src/store/seed/people.js:73-82`. Hit by: JH1, JH2.
- **nine rows and no total** — one person's work spans four collections and two more modules, and no surface adds them up; the nearest thing to a person index is filed under Learning, knows only enrolments, and cannot be linked to. `src/views/Learning.jsx:2107`, `:2114`. Hit by: JH2.
- **intake answers never reach the desk** — the requester sees her own answers back in the portal and the agent working the ticket sees only the form's name. `src/views/Workspace.jsx:1242`, `src/views/Portal.jsx:3650-3665`; `grep -n answers src/views/Workspace.jsx` → one hit, a write at `:2212`. Hit by: JH1, JH6.
- **ticket address never read** — 18 of 23 tickets carry a `catalogItemId` reaching 25 atom references and the Work Record reads it nowhere, so the guidance column has data and no surface. `src/views/Workspace.jsx:2330` (the only hit, a write of `null`). Hit by: JH1, JH3.
- **work record is a modal** — three working columns cannot fit `size="modalXl"` at the 1024px width the header is proved at, so the guidance pane the record exists for has nowhere to go. `src/views/Workspace.jsx:1541`, `:1545`. Hit by: JH1, JH3. [Superseded on this point — noted 2026-11-28. The three-pane Work Record is superseded and the record stays a pop-up card (rule of 2026-08-25 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page."): "One card carries everything."]
- **composer cannot cite an atom** — the reply composer takes `{onSend, accent}` only, so the only way an atom's content reaches a customer is the agent retyping it, which is the copy Rule 0 forbids. `src/views/Workspace.jsx:1389`. Hit by: JH1, JH3.
- **public reply stamps first response, internal note does not** — **this works and no gate asserts it.** `src/views/Workspace.jsx:1505`; `test/smoke.js` has 842 assertions and none on it. Hit by: JH1, JH3.
- **requester cannot reply** — the customer's view of their own ticket is a read-only modal with one Close button; `grep -c Composer src/views/Portal.jsx` returns 0. `src/views/Portal.jsx:3613`. Hit by: JH1, JH3.
- **portal reply has no author** — the customer sees a timestamp and a body and cannot tell whether an agent or a bot wrote it, while the same messages carry an avatar, a name and a role chip on the staff side. `src/views/Portal.jsx:3673-3674` vs `src/views/Workspace.jsx:1374-1379`. Hit by: JH3.
- **requester never sees the clock** — the request row prints the queue name and the raise date, and the portal's store slice does not carry `slaPolicies` at all, so the promise made to the customer is uncomputable on the surface she is looking at. `src/views/Portal.jsx:3601`, `:455-462`. Hit by: JH3, JH5.
- **portal has three exits into the internal desk** — an external customer is one click from Approvals, from the workspace and from the agent-side ticket, none of it audience-gated. `src/views/Portal.jsx:1238`, `:1500`, `:2605`. Hit by: JH3, JH5.
- **no workaround to publish on PRB-202** — the answer exists twice in the record, as an internal comment and as the first line of the RCA timeline, and neither is publishable. `src/store/seed/service.js:830`, `:835`, `:94`. Hit by: JH3.
- **workaround edit severs the atom** — typing one character into a problem's workaround flattens the object to a string, returns `workaroundAtomIds()` to `[]` and flips the portal flag to false. `src/views/Problems.jsx:180`, `:740`. Hit by: JH3.
- **no promote-to-atom verb** — an atom born in the authoring module has no address, and there is no verb anywhere that promotes a resolution into one. `src/views/Knowledge.jsx:1588`, `:1625`; the only address-setting paths are `src/views/Catalog.jsx:336`+`:345` and `src/views/ServiceCatalog.jsx:612`+`:1772`. Hit by: JH3.
- **deflection reception is discarded** — "Did this resolve your issue?" changes the frame and writes nothing; the 8,489 helpful votes across the library are frozen seed constants. `src/views/Portal.jsx:865`; `grep -rn "patchIn('knowledge'" src/` → one hit, `src/views/Knowledge.jsx:217`. Hit by: JH1, JH3.
- **LessonRecord does not exist** — reading an atom for deflection counts toward nothing, so the deflection→training join named in W9.3 has no upstream event. `grep -rn LessonRecord src/ test/` → **0**. Hit by: JH1.
- **draft atom hidden in help, shown in full on the Academy** — one atom, two surfaces in one view, opposite verdicts; an unauthenticated visitor reads two unpublished guides. `src/views/Portal.jsx:182` vs `:798`. Hit by: JH1, JH5.
- **help badge overstates the answers** — the address badge counts references and the drill filters by published and audience, so 22 internal nodes overstate and 7 promise answers and deliver none. `src/views/Portal.jsx:170`. Hit by: JH1.
- **prerequisites gate nothing** — 13 atoms carry `prerequisiteIds` and the only enforcement reads a different field, so an author invests in the one that does nothing. `src/views/Learning.jsx:231`. Hit by: JH1.
- **queue filter drops every non-ticket row** — selecting a queue destroys the three-product merge, because tasks, approvals and enrolments all carry `queueId: null`, and it drops `apr-2` whose awaiting stage is literally Finance. `src/views/Workspace.jsx:718`, `:455`, `:492`, `:542`; `src/ds/header.jsx:398-401`. Hit by: JH4.
- **unassigned filter catches all seven approvals** — `approvalItem` sets `assigneeId: null`, so every approval reads as unassigned work. `src/views/Workspace.jsx:493`, `:586`. Hit by: JH4.
- **learning row priority is fabricated** — every enrolment enters the ranking comparator as `medium`, so a 16-day-overdue course sorts against an Enterprise breach on a value nobody chose, and no row carries its basis. `src/views/Workspace.jsx:541`, `:651`. Hit by: JH4.
- **desk prints one of six derived counts** — five of the six counts the desk already derives never reach a screen, and the module that owns the runtime lifecycle is the one with no readiness strip. `src/views/Workspace.jsx:741`, `:848`; measured 10 of 16 view files render zero `Stat` tiles. Hit by: JH4.
- **desk cannot filter to the breaching work** — the six breaching tickets land in `overdue` beside overdue tasks and courses, and the 36 ticket labels are searchable but not filterable. `src/views/Workspace.jsx:800`. Hit by: JH4.
- **no day canvas and no blocks collection** — `STATE_KEYS` lists 33 collections with no calendar, block or capacity among them, and 0 of 53 tasks and 0 of 23 tickets carry a time of day, so assignment cannot become a commitment. `src/store/schema.js:194-215`. Hit by: JH4.
- **frozen clock** — every countdown in the product is seven days optimistic against today, and only the Assets renewal section says which day it is measuring from. `src/store/store.js:189`, `src/views/Assets.jsx:1713`. Hit by: JH1, JH4, JH5, JH6.
- **business-hours clock is printed and never computed** — the SLA panel labels a policy "business-hours clock" while the deadline is `date.getTime() + hours * 3600000`, so every `sla-internal` and `sla-business` target on screen is a 24×7 target wearing the wrong label. `src/views/Workspace.jsx:1303` vs `:157-159`. Hit by: JH1, JH6.
- **no resolvedAt field** — 0 of 23 tickets carry one, so the resolution clock is measured against `updatedAt` and any later edit silently rewrites when the ticket was resolved. `src/views/Workspace.jsx:253`, read at `:264`. Hit by: JH3, JH6.
- **catch-all reached by silence** — the one ticket in the default queue got there because its intake did not exist, and no rule ran to put it there or to say so. `src/views/Portal.jsx:883-885`, `src/store/seed/service.js:609`; `queue-general` is `isDefault` and 0 subforms, 0 service items and 0 rule actions target it. Hit by: JH1.
- **no ticket records its front door** — `ticket.formId` is written on the portal path and is 0 of 23 in the seed, so "which portal did this arrive at" has no answer for any seeded record. `src/views/Portal.jsx:908`. Hit by: JH1.
- **no rule executor** — 47 actions across 12 rules resolve against real queues and real people and have never touched a record; `runRules` has one caller and it is the tester. `src/views/BusinessRules.jsx:204`, `:1879`. Hit by: JH1, JH6.
- **no scheduled tick** — the two `scheduled` rules cannot fire even in principle, and `applyTimeout`'s own doc comment cites a runtime that does not exist. `grep -rn setInterval src/` → **0**; `src/lib/approvals.js:309-311`. Hit by: JH1, JH6.
- **the one on_status_change rule has never run** — its two conditions are both true of TKT-4820 right now, and Emma Williams did its work by hand in a comment instead. `src/store/seed/rules.js:364`, `:372-373`, `:377-381`; `src/store/seed/service.js:646`. Hit by: JH6.
- **pol-offboarding has zero instances** — a three-stage clearance chain is declared twice, by the subform and by the rule, and `TKT-4820.links` is `[]`. `src/store/seed/forms.js:396`, `src/store/seed/rules.js:644`, `src/store/seed/service.js:649`. Hit by: JH6.
- **offboarding stage 1 resolves to nobody** — the `manager` approver kind returns `[]` for a requester with no manager, and 4 of 17 directory people have none, including three of the four most likely to raise an offboarding. `src/lib/approvals.js:97-100`, `src/store/seed/people.js:44-56`. Hit by: JH6.
- **department_head escalation resolves to nobody** — the People department has no `role: 'manager'` person, so the HR Director cannot be her own department's head and "Apply timeout" adds zero approvers. `src/lib/approvals.js:110`, `src/store/seed/people.js:29`. Hit by: JH6.
- **a requester can approve their own request** — `canDecide` checks stage membership and nothing else, so two of the seven seeded approvals can be signed by the person who raised them. `src/lib/approvals.js:202`. Hit by: JH5.
- **the leaver has no record** — "Marcus Bell" is a substring of one ticket title and nothing else in `src/`; the joiner fares little better, appearing as a title, an approval subject and three activity rows. `src/store/seed/service.js:627`, `:483`, `:1610`. Hit by: JH6.
- **the joiner is free text and the leaver is a reference** — `nh-name` is `type: 'text'` and `off-person` is `type: 'user'`, required; a product that can dismiss a person it cannot hire has no person lifecycle. `src/store/seed/forms.js:371` vs `:404`. Hit by: JH6.
- **intake writes labels where the estate needs ids** — nine job-function labels against eleven ids, six site strings against nine locations, four laptop labels of which zero resolve to an asset model, and `fulfils: null` on the one form that provisions a whole person. `src/store/seed/forms.js:375`, `:378`, `:34`, `:380`, `:358`; `src/store/seed/servicecatalog.js:677`. Hit by: JH6.
- **no ticket can point at an asset** — 0 of 23 tickets carry an asset reference and `LINK_META` has five kinds and no `asset`, so an offboarding cannot name the laptop it is recovering. `src/views/Workspace.jsx:107-113`, `src/store/seed/service.js:640`. Hit by: JH6.
- **assets module cannot write an allocation** — no return, no wipe attestation, no certificate and no seat release can be recorded; the only mutations are three `patchIn` calls that touch no allocation. `grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` → **0**; `src/views/Assets.jsx:984`, `:1323`, `:1333`. Hit by: JH1, JH2, JH6.
- **no per-person view in Assets** — five tabs, none keyed by a person; the assignment filter can say "assigned to a person" and not "assigned to this person", and Sam holds 0 of the 22 person-level seats. `src/views/Assets.jsx:49-55`, `:131`. Hit by: JH2, JH6.
- **catalog-side asset row is inert and unnamed** — a plain `<div>` with no `onClick`, titled `labelOf(asset, asset.id)` against 0 of 52 assets carrying a name, so both lines of every row read the same id. `src/views/Catalog.jsx:1273`, `:1277` (contrast `:1197`, which navigates). Hit by: JH1.
- **catalog copy names an editor that does not exist** — "Links are edited on the asset record, in the Assets module", pointing at a module with zero create or delete paths. `src/views/Catalog.jsx:1166`. Hit by: JH1.
- **no catalog node has an owner** — a misaddressed ticket has no addressee, because the owner lookup on every one of 267 nodes resolves to nothing. `src/views/Catalog.jsx:929`. Hit by: JH1.
- **class tier does not exist** — every spec breadcrumb opens with a tier the data does not have, so a five-tier address is unrenderable and the real address is three tiers. `src/views/Catalog.jsx:49`; inherited from cluster E / W12.1. Hit by: JH1. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **Austin has three spellings and one id** — the location record says "Austin Support Center", the intake offers "Austin Support Centre" as a free string that can never become `loc-aus`, and the Workspace carries a third spelling as unreachable fallback. `src/store/seed/assets.js:108`, `src/store/seed/forms.js:34`, `src/views/Workspace.jsx:101`; 94 lines across 30 files still say `centre`, including `src/ds/nav.jsx:285`. Hit by: JH1, JH6.
- **portal slice has no enrolments and no SLA** — the portal subscribes to 18 store keys and neither `enrollments` nor `slaPolicies` is among them, so the learner leg and the clock are not merely unrendered, they are unreachable. `src/views/Portal.jsx:455-462`. Hit by: JH3, JH5.
- **no learner surface in the portal** — Mei Tanaka is two of seven lessons into a certified external course and the portal shows her the page a brand-new visitor sees; the module quiz is a non-interactive `<div>`. `grep -c enrollment src/views/Portal.jsx` → **0**; `src/store/seed/learning.js:1141-1145`. Hit by: JH5.
- **external approver kind does not exist** — all six approver kinds resolve against `ctx.directory` and contacts carry no `managerId`, so `canDecide` can never return true for a customer and the external approvals list is structurally empty. `src/lib/approvals.js:84-118`, `src/store/seed/people.js:107-113`. Hit by: JH5.
- **blocked-ticket state has no external instance** — all five ticket-targeting approvals target internal tickets, so the one "waiting on someone else" the external leg models can never render. `src/views/Portal.jsx:779-783`, `:3600`. Hit by: JH5.
- **a contact's enrolment can never be theirs** — `learningItem` sets `assigneeId: learnerId` and `matchesAssignment` compares it to a `currentUser` who is always an employee, so 8 of 37 enrolments can appear on the internal desk and on no surface belonging to the person holding them. `src/views/Workspace.jsx:543`, `:583`. Hit by: JH5.
- **course due dates are stored strings with no policy** — `cur-support-agent` declares `targetDays: 30` and its five placements fall 17, 24, 31 and 38 days out, so the third product's clock has no basis and cannot join the other two in one predicate. `src/store/seed/learning.js:886-915`. Hit by: JH5.
- **the learner is drawn in none of the 42 specs** — the six library specs cover coverage, authoring, publishing, composition, afterlife and access, and not the person taking the placement. `docs/design/specs/2026-08-23-library.md`. Hit by: JH5.
- **project tasks cannot name an atom** — 0 of 53 tasks carry a `kb-` reference, including the one task whose own description reads "Write it once." `src/store/seed/work.js` (`tsk-aca-02`). Hit by: JH4.
- **a published atom is being drafted again** — `kb-sla-explained` is published, `audience: both`, and the sole lesson of a module Devon passed in March, while `tsk-aca-02` is still "drafting" it; neither record can see the other. `src/store/seed/learning.js:134`, `:922`. Hit by: JH4.
- **task raised from a ticket can never join a board** — `createLinkedTask` writes `projectId: null` and `Projects.jsx` never reads `task.links`; 0 of 53 seeded tasks carry `links`. `src/views/Workspace.jsx:1514`, `:1529`. Hit by: JH2, JH4.
- **reuse index is blind to the service catalog** — `buildReuseIndex` is called without `s.serviceItems`, so 17 items carrying 24 references read as "nobody else uses this", which is worse than no duplicate check. `src/views/Learning.jsx:436`. Hit by: JH4.
- **effort is captured and never rolled up** — 474 estimated hours against 178 tracked across 53 tasks, and no per-person total anywhere; project membership is a name on a settings tab. `src/store/seed/work.js`; `Projects.jsx` has no member-load reading. Hit by: JH2.
- **no verb closes one person's enrolment** — the only removal path is the course delete confirm, keyed on `courseId`, so ending one leaver's training means deleting the course for everybody on it. `src/views/Learning.jsx:1316`, cascade note at `:1311`. Hit by: JH6.
- **a certificate can be minted with an invented score** — a free-sequencing course closes on lessons alone and substitutes 100 when no score exists, so a leaver can walk out certified at a score nobody scored. `src/views/Learning.jsx:380`, `:388`. Hit by: JH6.
- **enrolment history is authored and invisible** — `assignedById` is set on all 37 and rendered nowhere; `attempts` is written once as 0 and never incremented. Hit by: JH2, JH6.
- **the reverse of every join is absent** — running JH1's four crossings backwards each needs "every record naming this person", and there is no index, no route and no target type for one. `src/App.jsx:31-47`, `src/components/ActivityFeed.jsx:123-148`, `src/views/Approvals.jsx:179-191`. Hit by: JH6.
- **two clearance times for one process** — the offboarding intake's confirmation promises 17:00 and the IT note four days later schedules 18:00, and neither is a field. `src/store/seed/forms.js:398`, `src/store/seed/service.js:646`. Hit by: JH6.
- **no verdict is ever asked for** — resolving a ticket is one button with no confirmation step, no CSAT and no requester acknowledgement, and the one reception signal the product collects writes nothing. `src/views/Workspace.jsx:1563`, `src/views/Portal.jsx:865`. Hit by: JH3.
- **spec miscounts its own Stat tiles** — `docs/design/specs/2026-08-23-workspace.md:155` says Workspace and Approvals are the only two of fifteen views with zero `Stat` tiles; measured, **6 of 16 view files use `Stat` and 10 do not**. The argument survives; the arithmetic does not. Reported per contract §0. Hit by: JH4.

---

## What this cluster asks the build for

### Exists today and can be relied on

- The four row builders and the single merged list — `ticketItem` / `taskItem` / `approvalItem` /
  `learningItem` and `src/views/Workspace.jsx:706-709`. Every journey here stands on it.
- `matchesAssignment` (`src/views/Workspace.jsx:578`) as the one "waiting on me" predicate across four
  record kinds.
- `slaFor`'s resolution order — record → plan → internal — and `slaBasisNote`, which already names which
  policy produced a deadline (`src/views/Workspace.jsx:228-242`, `:283-289`).
- The two-lane `Composer` with correct copy, correct accents and the correct first-response stamp
  (`src/views/Workspace.jsx:1389`, `:1505`), and `CommentBubble`'s three-way author treatment (`:1366`).
- `PartyRow`'s two-shape requester disclosure (`src/views/Workspace.jsx:1114-1176`) — the external half
  is the only place org, plan, seats, CSM, VIP, timezone and customer-since arrive together.
- `orgTickets` and `blockedTickets` on the portal (`src/views/Portal.jsx:785-788`, `:779-783`) — the
  right two designs, one of which has no data to exercise it.
- `resolveApprovers`'s six kinds and its explicit "returns `[]` when it cannot resolve — the caller must
  treat that as a problem" contract (`src/lib/approvals.js:75-118`).

### Specced but not built

- **The Work Record's three panes** — `docs/design/specs/2026-08-23-workspace.md#4. The Work Record`.
  JH1 and JH3 need all three: the record with the address and the intake answers, the guidance column
  reading `item.knowledgeIds` through `ticket.catalogItemId`, and the one conversation thread with a
  visibility rail per message and a citation chip on the composer. It also needs the record to stop
  being a modal (`src/views/Workspace.jsx:1541`). [Superseded on this point — noted 2026-11-28. The three-pane Work Record is superseded and the record stays a pop-up card (rule of 2026-08-25 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page."): "One card carries everything."]
- **The Day** — `docs/design/specs/2026-08-23-workspace.md#2. The Day`. JH4 needs the readiness strip
  wired back to the six counts already derived at `:741`, and the `DayCanvas` named at spec line 104.
- **The Gate** — `docs/design/specs/2026-08-23-workspace.md#3. The Gate`. JH5's internal leg and JH6's
  clearance chain both need the five-count gate with verbs and named owners.
- **One access rule** — `docs/design/specs/2026-08-23-library.md#6. One access rule`. JH5's learner leg
  needs the internal/external/paid rule resolving two ways on one course, which
  `crs-customer-onboarding` already demonstrates in data (9 enrolments = 4 employees + 5 contacts).
- **Leaving** — `docs/design/specs/2026-08-23-assets.md#6. Leaving — return, wipe, dispose`. JH6 hands
  the estate half to cluster C's JC6 and keeps only the claim that the subject has no record.
- **W12.7 shared components**, all six of which this cluster's journeys assume and none of which exists
  (`grep -rnE 'NodeCard|ReadinessStrip|AttachDrawer|SelectionBar|DeltaPanel|TraceRail' src/` → one hit,
  a private portal tile at `src/views/Portal.jsx:2078`): **`NodeCard`** for the person as a node card
  whose breadcrumb is the address `Support › Austin Support Center · Sam Whitfield`;
  **`ReadinessStrip`** for the five counts on a person; **`AttachDrawer`** for the reply's citation
  picker; **`TraceRail`** for a cited atom's provenance and for the day's placement trace.
  A journey may assume them; a build plan may not.
- **W12.1's class tier**, without which every full breadcrumb printed in a spec is unrenderable. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **W12.8's spelling**, which this file follows (*center*) against 94 lines of `src/` that do not.

### Not yet designed anywhere

- **The Person Record.** One page per person, reachable from every name in the product: a `person` route
  section in `src/App.jsx:31-47`, a `person` target kind in `src/components/ActivityFeed.jsx:123-148`
  and `src/views/Approvals.jsx:179-191`, one exported resolver in `src/lib/` replacing the three private
  ones, and `person.startDate` so the three dates that describe Sam's first day have somewhere to
  reconcile. Its readiness strip: **unheld entitlements · overdue enrolments · open work · unscheduled
  work · unreconciled access.** This is the cluster's single highest-leverage ask and it appears in no
  work item in `plan.md`.
- **A writable identity.** One "acting as" control, one `s.currentUser` writer that is not the seed, and
  the removal of `src/views/Portal.jsx:590` and `:593`. Without it no journey in this cluster can be
  demonstrated on the persona it is written for.
- **The Day Canvas and its two collections** — `blocks` (RelayHQ writes, and writes back to Google or
  Outlook) and `busy` (read-only mirror) — beside `tasks` in `src/store/schema.js:194-215`, plus a time
  of day on a task and a ticket. Named once here so no other cluster invents a second spelling.
- **`LessonRecord`** (W9.3) as the record that makes reading count, with `source: 'course' |
  'deflection' | 'agent_context'` and no announcement to the reader (contract §6).
- **A promote-to-atom verb** with `atom.promotedFromTicketId` and an address inherited from
  `ticket.catalogItemId`, so the answer in an internal note becomes reusable without being retyped.
- **An external approver kind** — `contact` or `org_role` — in `src/lib/approvals.js`'s switch, resolving
  against `ctx.contacts`, without which the external leg of every approval journey is empty by
  construction.
- **A status-change executor**, and a clock that moves. `rule-offboarding-revoke` is the one
  `on_status_change` rule in the product, its conditions are true of a seeded record right now, and
  nothing will ever run it.
- **`ticket.assetIds[]` and an `asset` row in `LINK_META`**, so a ticket about a laptop can name the
  laptop.
- **`task.knowledgeId`** (or `task.produces`), so the task that says "write it once" can say which atom
  it is writing.
