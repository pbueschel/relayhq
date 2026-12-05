# Journeys — Cluster A, Raise and resolve

*2026-08-23. The runtime spine: a request arriving with an address, acquiring a classification,
being committed to a person and a clock, worked with guidance drawn from its address, answered,
and verdicted. Written against the seed and the shipped views, not against the docs.* **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** Findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27); the same applies to the Work Record "as a three-pane page". Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

---

## What this cluster proves

It proves three joins the product depends on, and lists fourteen that are missing. **Portal → Workspace works**: a submission writes the
full address and identity — `catalogItemId`, `subformId`, `serviceItemId`, `formId`, `answers`, and
either `requesterId` or `contactId` + `orgId` + `isExternal` (`src/views/Portal.jsx:891-921`). **The
approval engine really runs at intake** (`:986`), and a subform's attached policy is evaluated while
a service item's declared one simply starts — credit both. **Rule 0 holds in the runtime data**: one
atom id serves a requester, an agent and a learner at three different addresses on three different
clocks, and the cluster names the ids — `kb-sla-explained` (29 of 31 atoms are dual-purpose, 0
orphans) and `kb-import-catalog`, which is simultaneously the guide Lisa Park cites on TKT-4805 and
`enr-sam-academy.currentLessonId`.

It expects, and finds, five absences at the heart of the spine. **Nothing evaluates `s.rules` on a
real record** — `runRules` has one caller, a `useMemo` over a hand-built sample, and 9 of the 23
seeded tickets would classify differently if it ran. **The agent has no guidance pane at all** —
`src/views/Workspace.jsx` contains zero references to `knowledgeIds` and reads `catalogItemId` at
exactly one site, where it writes `null`. **The requester cannot reply** — the portal's ticket page
is a modal whose only footer control is Close, and it renders replies without an author. **The
resolution is not recorded** — 0 of 23 tickets carry `resolvedAt`, and resolving writes `status` and
nothing else, so `slaFor` substitutes `updatedAt` and one later comment flips a historical verdict.
**Nobody has an identity** — the portal hardcodes its requester to Sarah Johnson internally and Dana
Whitmore externally, so a Starter founder's ticket is filed against an Enterprise org and gets an
Enterprise clock.

The sharpest structural finding is that this cluster's own front door is undesigned. The three
highest-volume published forms carry **2,282 submissions a month** (612 + 486 + 1,184;
`src/store/seed/forms.js:623`, `:641`, `:657`; a fourth published form adds 23 at `:673`), and the
portal's door, drill, address card, intake, receipt, my-requests and Academy appear in **none of the
20 drawn screens** and **none of the 42 screen specs**. Every Portal step below therefore reads
`SCREEN NONE`.

---

## Coverage

| Module | Entered by | Left by | Note |
|---|---|---|---|
| `Portal` | JA1, JA2, JA4, JA5 | JA1 (→ Workspace, → Business Rules), JA2 (→ Workspace), JA4 (→ Products, **no record**), JA5 (→ Library) | The one module with no spec and no drawn screen |
| `Workspace` | JA1, JA2, JA3, JA6 | JA1 (→ Portal), JA2 (→ Portal), JA3 (→ Business Rules, → Products), JA6 (→ Library, → Problems) | |
| `Products` | JA3, JA4 | **nobody** | Honest dead end: `Catalog.jsx` has four `navigate(` call sites and three distinct targets — `catalog`, `knowledge`, `forms`. Nothing navigates from Products toward Workspace or Portal. Cluster E owns Products→Portal and Products→Library |
| `Business Rules` | JA1, JA3 | JA1, JA3 (both → Workspace, **no record**) | The only inbound edge in the whole product is the marketing page (`src/views/Landing.jsx:431`); the only in-page exit is `navigate('catalog')` inside an EmptyState (`src/views/BusinessRules.jsx:800`) |
| `Library` | JA5, JA6 | JA5 (→ Portal), JA6 (→ Workspace, **no record**) | |
| `Problems` | JA6 | **nobody** | Deliberate: cluster B owns problem → known error → change → PIR. JA6 names the boundary and stops |

`Changes`, `Projects`, `Assets`, `Automations` and `Studio` are not entered by this cluster.
B, G, C, F and D own them.

---

## Conventions, corrections and measurements used below

**SCREEN.** Workspace steps cite `docs/design/specs/2026-08-23-workspace.md#<spec name>`. Products
steps cite the drawn screens 15–20 and `docs/design/specs/2026-08-23-catalog.md#01-class` / `#02-tree`.
Business Rules steps cite `docs/design/specs/2026-08-23-config.md#4. Replay`. Every Portal step is
`NONE`, with the name the screen would carry. Screen 4 of the deck ("The guide as it ships",
`docs/design/2026-08-23-mockups.md:16`) draws the shipped carousel that the portal also renders, as a
comments argument; no other portal surface is drawn anywhere.

**Hand-offs.** A `HAND-OFF` line names the crossing it belongs to — `from → to` — and sits beside
the step that realises it, which is sometimes the last step in the origin module and sometimes the
first step in the destination, whichever is the step where the record does or does not travel.

**Module names.** `Products` = `src/views/Catalog.jsx` (+ `Forms.jsx`, `ServiceCatalog.jsx`);
`Library` = `src/views/Knowledge.jsx` + the reader side of `src/views/Learning.jsx`; `Workspace`
absorbs `src/views/Approvals.jsx` as a lens (W12.6). Nav is 15 items today (`src/App.jsx:51-92`); the
12 in W12.6 is a plan.

**Persona corrections, verified against `src/store/seed/people.js`.** Lisa Park is **Support Team
Lead** (`:31`), not an employee requester. Sam Whitfield is **Support Agent (new)** with manager
`usr-lisa` (`:34`, `:49`), not a team lead and not a Studio author. Priya Raman is an **Engineer in
Product**, `kind: 'employee'`, **directory-only and absent from `AGENTS`** (`:77`) — yet
`queue-engineering.memberIds` names her (`src/store/seed/rules.js:110`) and TKT-4804 is assigned to
her. A person who is not an agent holds a queue seat and a ticket. **The cluster brief itself is
wrong on one point**: it asks for "Devon Okafor works it" on Mei Tanaka's incident; the seed assigns
TKT-4805 to **Sam Whitfield** (`src/store/seed/service.js:178`), Halcyon's CSM is **Lisa Park**
(`src/store/seed/people.js:102`), and Devon is CSM for `org-parkway` (`:101`). The seed wins; Devon
gets the bench in JA3, where he is a real `queue-support` member (`src/store/seed/rules.js:60`).

**Numbers used verbatim from `00-reconciled.md`.** 267 catalog nodes = 6 product + 35 subcategory +
226 item + **0 class + 0 category**; 52 items with no intake; 99 with no guidance; **44 dead ends**
(Applications & Software 23 · Microsoft 365 15 · Network & Security 5 · Workplace & Facilities 1;
internal 29 · audience key absent 15 · external 0 · both 0; 12 of them "Not listed"); item audience
internal 154 · external 28 · both 7 · **missing 37**; subcategory audience internal 4 · external 5 ·
**missing 26**; 23 tickets (11 external / 12 internal), 18 carrying `catalogItemId` → 7 distinct,
**0 with `serviceItemId`, 0 with `formId`**; 6 breaching at the app clock; 31 atoms, 26 published /
4 draft / 1 archived, 29 dual-purpose, 0 orphans; 38 subforms at runtime, **38 of 38 routed**;
12 rules — 9 `on_create`, 2 `scheduled`, 1 `on_status_change`, 11 enabled; replay over the 23 seeded
tickets = **9 match · 2 queue changes · 3 priority changes · 3 new labels · 1 approval · 2 tasks ·
9 notifications · 1 automation run** (`docs/design/specs/2026-08-23-config.md:396`, correct in all
eight values; `docs/design/2026-08-23-lifecycle-plans.md:304` is wrong on three).

**Measured fresh for this cluster, with the command.** All three are recursive walks of `CATALOG`
under `bun -e`, plus one tally of `TICKETS`:

- **8 items in 226 carry knowledge and no intake, and 5 of the 8 sit in one subcategory** —
  Workplace & Facilities › Ways of working (`cat-i-working-a-queue`, `cat-i-customer-comms`,
  `cat-i-escalation-sla`, `cat-i-wrong-queue`, `cat-i-knowledge-gap`); the other three are
  `cat-i-crm-sync`, `cat-i-lob-integration`, `cat-i-lob-slow`.
  *Predicate:* `knowledgeIds.length && !subformIds.length` over the walk.
- **The `cat-p-storefront` branch is 5 subcategories + 29 items, holds 0 of the 44 dead ends, and has
  5 items with an intake and no guidance** — `cat-i-getting-started-not-listed`,
  `cat-i-payments-not-listed`, `cat-i-integrations-not-listed`, `cat-i-problems-not-listed`,
  `cat-i-storefront-not-listed`. *Same walk, filtered to the storefront root.*
- **`cat-i-storefront-setup` carries 6 of the 18 addressed tickets** — TKT-4811 (1 Aug), TKT-4809
  (13 Aug), TKT-4802 (14 Aug), TKT-4807 (14 Aug), TKT-4801 (15 Aug), TKT-4805 (16 Aug) — and is the
  right address for none of them. *Tally of `TICKETS` by `catalogItemId`.*

**Five cite corrections to report.**

1. The contract §8 puts `slaPolicyId: null` at `src/views/Portal.jsx:916`; the line is **`:917`**
   (`:916` is the closing line of the comment above it). Verified with `sed -n '916,917p'`.
2. `plan.md:163` (W9.11) states *"All 12 rules in `src/store/seed/rules.js` are `trigger:
   'on_create'`"* — measured 9 / 2 / 1. The correction makes the finding worse: the two `scheduled`
   rules cannot fire even in principle (`grep -rn setInterval src/` → 0).
3. **`cat-i-storefront-setup`'s only intake is `sf-integration-help`** (→ `queue-engineering`), not
   `sf-storefront-bug`. `sf-storefront-bug` hangs off 15 other storefront items and never off this
   one. TKT-4805 carries the pair `cat-i-storefront-setup` + `sf-storefront-bug`
   (`src/store/seed/service.js:183-184`), which no portal drill can produce.
4. The planner's seed-line cites for the personas are off: Priya's DIRECTORY row is
   `src/store/seed/people.js:77` (not `:74`), `MANAGERS['usr-priya']` is `:53` (not `:47`),
   `LOCATION_OF` is `:64` (not `:62`); `con-5` is `:111`, `con-6` is `:112`, `org-halcyon` is `:102`,
   `org-fernbrook` is `:103`.
5. The organization record's keys are `csm` and `since`, not `csmId`/`customerSince`
   (`src/store/seed/people.js:100-103`).

**One naming correction inside the design record.** `docs/design/specs/2026-08-23-workspace.md:274`
calls the five-count strip on the work record a **RESOLUTION STRIP**, which
`docs/design/2026-08-23-critiques.md:22` explicitly kills: two nouns only — READINESS STRIP where it
is a row of switches, **THE GATE** where the same five counts carry verbs and an owner. The journeys
below say *the gate*.

---

### JA1 — Raise a fault from the address that answers it, and get an answer back

```
JOURNEY: Get signed back in after the device holding my MFA codes was wiped
PERSONA: Priya Raman · Engineer · Product, Northwind Systems · employee, directory-only and not in
         AGENTS · manager Jennifer Lopez `usr-jen` · loc-aus
         (src/store/seed/people.js:77, :53, :64)
TRIGGER: Her authenticator was wiped over the weekend. Monday 09:00, no code arrives, and she
         cannot sign in to anything.

STEP 1
  MODULE   Portal
  SCREEN   NONE — "The help center door" (ships at src/views/Portal.jsx:1090-1198; drawn in none of
           the 20 screens, specced in none of the 42)
  DOES     "Nothing lets me in. Whatever IT calls this, I need it."  She opens the Employee Help
           Centre.
  SYSTEM   The form is resolved from the route's `sub` slot and falls back to the first published
           form (:533). `products` is the five roots named by `form.productIds` — Devices &
           Hardware, Applications & Software, Microsoft 365, Network & Security, Workplace &
           Facilities (src/store/seed/forms.js:616) — and the audience filter beside it is bypassed
           because `productIds` is set (:602-606).
  SEES     Five product cards. In the footer: "This portal requires an Northwind Systems sign-in.
           You are signed in as Sarah Johnson."
  BREAKS   She is not Priya on this screen and cannot be. Every internal submission is written as
           Sarah Johnson, Senior Marketing Manager, whoever is at the keyboard, so the manager any
           approval would resolve is David Wong rather than Jennifer Lopez. `src/views/Portal.jsx:593`.

STEP 2
  MODULE   Portal
  SCREEN   NONE — "The drill"
  DOES     Network & Security, then Sign-in & passwords.
  SYSTEM   `LeafHelpBrowse` renders `frameNode.node.children` (:1421) and each row prints
           `nodeStats` — categories, services, answers, forms (:2163-2173).
  SEES     Six rows under Sign-in & passwords, hers reading "Multi-factor code not arriving ·
           2 answers · 1 form".
  BREAKS   Nothing is filtered on the way down: the drill applies no audience test below the root,
           so what she is shown is whatever her form's roots happen to contain — adding
           `cat-p-storefront` to `form-employee-help` would put all 29 customer items on this
           screen — while the empty state one level down promises "no published children for your
           audience". `src/views/Portal.jsx:1421`, copy at `:2206`.

STEP 3
  MODULE   Portal
  SCREEN   NONE — "The address card"
  DOES     Opens "Multi-factor code not arriving".
  SYSTEM   `leafAtoms` resolves `node.knowledgeIds` and filters by `publishedAtom` and
           `audienceMatch` (:672) — `kb-mfa-setup` (guide, published, audience both, Emma Williams,
           5 min, 6 slides, 6,120 views) and `kb-account-locked` (article, published, both, 4 min).
           `leafForms` resolves `node.subformIds` the same way (:680) — `sf-mfa-reset`. The answers
           block renders above the intake block and nothing in the portal can reorder it (:2659-2672).
  SEES     "Answers first · Try these before you raise anything", then "Still stuck? · Raise a
           request".
  BREAKS   nothing

STEP 4
  MODULE   Portal
  SCREEN   NONE — "The atom frame" (the shipped carousel, the one portal surface the deck draws —
           docs/design/2026-08-23-mockups.md:16)
  DOES     Reads all six slides of "Set up multi-factor authentication", finds it assumes she still
           holds the old device, and answers "Did this resolve your issue?" with No.
  SYSTEM   `onArticleNo` truncates the frame stack back to the item and sets `emphasise` (:861-864),
           which draws "Pick the intake that fits" over the forms block (:2681).
  SEES     The card again, with the request form lit.
  BREAKS   Her answer is thrown away. `onArticleNo` (:861) changes a frame and `onArticleYes` (:865)
           swaps one; neither writes `views`, `helpfulNo` or any record, so the 8,489 helpful votes
           across the library are a frozen seed constant and `LessonRecord{ source: 'deflection' }`
           has no upstream event — `grep -rn "LessonRecord" src/ test/` returns 0.
           `src/views/Portal.jsx:865`.

STEP 5
  MODULE   Portal
  SCREEN   NONE — "The intake"
  DOES     Fills "Reset multi-factor authentication": What happened? = Phone wiped or reset · New
           device = iPhone · a number to verify her on · ticks "I understand every existing session
           will be signed out".
  SYSTEM   `visibleFields` hides "When did you lose the device?", whose `showIf` requires the reason
           to be "Phone lost or stolen" (src/store/seed/forms.js:127-129); submit is blocked while a
           visible required field is empty (:872-874).
  SEES     Four fields, the destination "IT Support", and the intake's own confirmation: "An IT
           engineer will call the number on your directory record to verify it is you before
           resetting." (src/store/seed/forms.js:119)
  BREAKS   The confirmation promises a call to a number that does not exist. `DIRECTORY` rows carry
           id, name, email, title, department, kind, jobFunction, managerId and locationId and no
           phone — the six phone numbers in the seed all belong to external contacts — so the
           verification the form describes cannot be performed from the record it names.
           `src/store/seed/people.js:73-80`.

STEP 6
  MODULE   Portal
  SCREEN   NONE — "The receipt"
  DOES     Submits.
  SYSTEM   One ticket is written (:891-921): `key` from `nextTicketKey` (:888), `queueId` from
           `intake.routing.queueId` = IT Support (:883), `subformId` = `sf-mfa-reset`,
           `catalogItemId` = `cat-i-mfa`, `formId` = `form-employee-help`, `answers`,
           `requesterId`, `source: 'portal'`, `priority` from `derivePriority(answers)` (:897) and
           `slaPolicyId: null` (:917). `sf-mfa-reset` names no approval policy, so the approval
           branch at :931 does not run.
  SEES     "TKT-48xx · IT Support", her answers, and two buttons — "See my requests" and "Open it in
           the agent workspace".
  BREAKS   Three writes are wrong at the moment of the write. (a) Priority is a regex over her
           answer strings — `derivePriority` joins every string answer and looks for "blocking my
           work|cannot complete|orders are failing|safety hazard"; none of `sf-mfa-reset`'s five
           option labels contains any of them, so a total lockout is Medium, always
           (`src/views/Portal.jsx:346`). (b) No clock is stamped: `slaPolicyId` is written null, so
           her target is re-derived on every render from the org plan and then the internal policy
           (`:917`, read at `src/views/Workspace.jsx:233-241`). (c) The record is stamped with the
           real wall clock while the desk measures against a frozen one — `const now = new
           Date().toISOString()` at `src/views/Portal.jsx:887` against `const now = NOW` at
           `src/views/Workspace.jsx:692`, where `NOW` is pinned to 2026-08-16T09:00
           (`src/store/store.js:189`) — so a request raised today arrives on the bench seven days in
           the future, showing a first-response target a week away and no possibility of turning
           amber.
HAND-OFF  Portal → Workspace, carried by the ticket record written at `src/views/Portal.jsx:891-921`:
          `catalogItemId`, `subformId`, `formId`, `queueId`, `requesterId`, `answers`. This join
          works and is the strongest thing in the cluster.

STEP 7
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     Nobody does anything. This is the step the product skips.
  SYSTEM   Nothing evaluates `s.rules` against her record. `runRules` (src/views/BusinessRules.jsx:204)
           has exactly one caller — the tester's `useMemo` at :1879, over a hand-built `sample`. The
           queue on her ticket was declared by the intake, not decided.
  SEES     Nothing. There is no trace on the record and no screen that would carry one.
  BREAKS   One of the 9 enabled `on_create` rules reads her address and stops on a field her intake
           never collects: `rule-admin-access-review` matches `ticket.catalogItemId is cat-i-mfa`,
           but its sibling row requires `answers.accessLevel` to be write or admin and
           `sf-mfa-reset` has no such field, so an `all` match fails on data the form was never
           asked for (`src/store/seed/rules.js:226-239`). Nobody can see that, because the pass
           never runs: `src/views/BusinessRules.jsx:1879`. Replayed over the 23 seeded tickets the
           same 9 rules produce 9 matches, 2 queue changes, 3 priority changes, 3 new labels, 1
           approval, 2 tasks, 9 notifications and 1 automation run that do not exist
           (docs/design/specs/2026-08-23-config.md:396).
HAND-OFF  Portal → Business Rules, carried by NOTHING. `Portal.submit()` sets the queue from
          `intake.routing.queueId` and stops (`src/views/Portal.jsx:883`); the executor is never
          called (`src/views/BusinessRules.jsx:1879`). Nothing carries a trace back out either, so
          the record reaches the bench in STEP 8 wearing a queue nobody decided. There is no
          navigation from any module to Business Rules; the single inbound edge in the product is on
          the marketing page (`src/views/Landing.jsx:431`, `to={['rules']}`).

STEP 8
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Emma Williams, IT Manager and a member of IT Support (`src/store/seed/rules.js:43-50`),
           opens the ticket from her list.
  SYSTEM   `slaFor` finds no policy on the record, no org, and falls to the internal policy, naming
           the basis on screen as "internal staff policy" (:233-241, :286). Medium on
           `sla-internal` is 8h first response, 40h resolution (`src/store/seed/rules.js:748-761`).
  SEES     TKT-48xx · IT Support · Medium · Unassigned, the description composed from her answers,
           and an SLA panel giving the basis.
  BREAKS   Emma cannot see what Priya typed. `answers` appears once in the whole of
           `src/views/Workspace.jsx` — at :2212, where an agent writes them for a new service
           request — and the ticket body never renders `ticket.answers`, while the portal renders
           them back to Priya (`src/views/Portal.jsx:3650-3665`). The person who filed it can read
           her own answers; the person fixing it cannot. `src/views/Workspace.jsx:2212`. And the
           whole record — conversation, links, resolve — sits inside `<Modal size="modalXl">`
           against the settled records-are-pages rule: `src/views/Workspace.jsx:1541`. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]

STEP 9
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict
  DOES     Emma resets the factor, writes a public reply, and resolves.
  SYSTEM   `addComment` appends `{ id, authorId, body, internal, at }` and stamps
           `firstResponseAt` on the first public send (:1501-1507). "Resolve ticket" calls
           `patch({ status: 'resolved' })` (:1563).
  SEES     The comment in the thread, the SLA chip flipping to Met, "Updated a moment ago".
  BREAKS   The resolution is not recorded. No `resolvedAt`, no `resolvedById`, no resolution, no
           rating — so `slaFor` substitutes `updatedAt` as the met-at (`:253`), and the next comment
           anyone adds recomputes a met clock as breached. Across 23 tickets `resolvedAt` is present
           0 times. And the seat the intake promised is never allocated: `sf-mfa-reset.fulfils`
           names `lic-duo` (src/store/seed/forms.js:113), while `fulfilmentLabel`
           (src/views/Workspace.jsx:2290) prints a sentence and is called only from the agent's
           New-service-request modal, never on a portal-raised ticket — cluster C owns the estate
           half of that. `src/views/Workspace.jsx:1563`.
HAND-OFF  Workspace → Portal, carried by `ticket.comments[]` where `internal === false` — written at
          `src/views/Workspace.jsx:1504`, read at `src/views/Portal.jsx:3616`.

STEP 10
  MODULE   Portal
  SCREEN   NONE — "My request" (ships as a `<Modal>` at src/views/Portal.jsx:3613)
  DOES     Priya opens My requests to read the answer, and wants to say the reset worked but the
           reporting console still refuses her.
  SYSTEM   `myTickets` filters `s.tickets` by `requesterId` (:761-766). `TicketModal` renders the
           description, the answers and the public comments (:3636-3679).
  SEES     "Resolved", what she told them, her six answers, and one reply.
  BREAKS   The reply has no author — each public comment renders as a timestamp and a body, with no
           name and no role, so the answer arrives from nobody (`src/views/Portal.jsx:3673`). And
           she cannot answer it: the record is a modal whose only footer control is Close, with no
           composer, no clock, no rating and no reopen (`:3633`).
ENDS      Priya can sign in, and the ticket reads Resolved on her own list. She knows it worked
          because the code arrives. Nothing she learned in the last five minutes — that the guide
          assumes a device she no longer has, that the fix left the reporting console broken — is
          anywhere in the product.
```

### JA2 — Raise an incident as a customer and wait for somebody to write back

```
JOURNEY: Report a catalog import that has failed three times this month, and get a written answer
PERSONA: Mei Tanaka `con-5` · Clinical Systems · Halcyon Clinical `org-halcyon` · Enterprise · 1,200 seats
         · CSM Lisa Park · EST · not VIP · customer since 20 Jan 2022
         (src/store/seed/people.js:111, :102)
TRIGGER: The third failed 31,000-SKU catalog import this month. Sunday 16 August, 08:40 EST.

STEP 1
  MODULE   Portal
  SCREEN   NONE — "The customer help center door"
  DOES     Opens Northwind Storefront Support without signing in.
  SYSTEM   `form-storefront-support` is `audience: external`, `requireSignIn: false`,
           `showKnowledge: true`, `productIds: [cat-p-storefront]`, 1,184 submissions in 30 days
           (src/store/seed/forms.js:643-658). `products` resolves to the single storefront root
           (:602-606).
  SEES     One product card, a search box, and the footer line "Anyone can read and search without
           signing in. A sign-in is only asked for when you raise a request."
  BREAKS   The sign-in the footer promises never happens. `form.requireSignIn` is read at exactly one
           place in the product — that footer paragraph — and the external requester is hardcoded to
           `CON.DANA`, so whatever Mei raises is filed as Dana Whitmore of Lumen Retail Group.
           `src/views/Portal.jsx:3900`, identity at `:590`.

STEP 2
  MODULE   Portal
  SCREEN   NONE — "The drill"
  DOES     Northwind Storefront, then Getting started.
  SYSTEM   `LeafHelpBrowse` renders the subcategory's children unfiltered (:1421); each row prints
           its raw reference counts (:2172).
  SEES     Seven rows, hers reading "Set up your storefront · 1 answer · 1 form" and, one row below,
           "Product import failed or dropped rows · 2 answers · 1 form".
  BREAKS   The row that names her fault promises two answers and opens one. `kb-import-catalog` is
           `status: 'draft'`, so `publishedAtom()` removes it from the body while the badge counts
           the raw reference. On the external portal 10 nodes overstate this way and 3 promise
           answers and deliver none. `src/views/Portal.jsx:170` against `:672`.

STEP 3
  MODULE   Portal
  SCREEN   NONE — "The address card"
  DOES     Picks "Set up your storefront" — the phrase closest to what she was doing — and reads
           "Launch your first Northwind storefront".
  SYSTEM   `leafAtoms` → `kb-storefront-setup` (guide, published, external, Lisa Park, 9 min,
           12,480 views). `leafForms` → `sf-integration-help`, the only intake this node carries.
  SEES     One guide, then "Still stuck? · Raise a request · Integration and API help · Engineering
           Escalations".
  BREAKS   The answer she needed exists and is one row away and unpublished. `kb-import-catalog` —
           7 minutes, 5 slides, 615 views, 41 helpful against 9 — sits on `cat-i-import-catalog` and
           on five other items, and the drill filters it out of every one of them because it is a
           draft. That is why this is the third time this month. `src/views/Portal.jsx:672`.

STEP 4
  MODULE   Portal
  SCREEN   NONE — "The intake"
  DOES     Describes the stall at 40%, names the catalog area, leaves "Customers cannot complete a
           purchase" unticked because shoppers are fine, attaches a screenshot.
  SYSTEM   The intake offered here routes to Engineering Escalations
           (`sf-integration-help.routing.queueId`, src/store/seed/forms.js:569-600). The seeded
           record instead names `sf-storefront-bug` → Customer Support
           (src/store/seed/service.js:183, forms.js:485).
  SEES     Eight fields on the bug form, "Support will reproduce it against your account.
           Checkout-affecting reports skip the queue."
  BREAKS   Two. (a) The record the seed keeps cannot be produced by any drill: TKT-4805 carries
           `catalogItemId: cat-i-storefront-setup` and `subformId: sf-storefront-bug`, and that node
           does not offer that intake — `sf-storefront-bug` hangs off 15 storefront items and never
           off this one, and the two intakes route to different queues
           (`src/store/seed/service.js:183-184`). (b) The one field whose help text promises urgency
           cannot produce it: `bug-checkout` is a checkbox ("Anything blocking revenue is treated as
           urgent regardless of your plan", src/store/seed/forms.js:498-499) and `derivePriority`
           only reads answers where `typeof v === 'string'`, so ticking it is invisible
           (`src/views/Portal.jsx:346`). The confirmation's "skip the queue" has no implementation
           anywhere.

STEP 5
  MODULE   Portal
  SCREEN   NONE — "The receipt"
  DOES     Submits at 08:40 and adds "Third time this month. Happy to jump on a call if it helps to
           see it live."
  SYSTEM   The ticket is written with `isExternal: true`, `contactId`, `orgId`, `catalogItemId`,
           `subformId`, `formId` and `answers` (:891-921), priority Medium from the regex (:897),
           `slaPolicyId: null` (:917). No policy is attached to the intake, so no approval starts.
  SEES     "TKT-4805 · Customer Support", her answers repeated back, and the buttons "See my
           requests" and "Open it in the agent workspace".
  BREAKS   Her clock is an accident of whose record she was filed under. Because the requester is
           hardcoded to Dana Whitmore, `orgId` names Lumen Retail Group, and `slaFor` reads
           `org.plan` at render time to choose the policy — Halcyon and Lumen are both Enterprise so
           the answer is right here by luck, and wrong for any customer on a different plan
           (`src/views/Portal.jsx:590`, `:902-903`; derived at `src/views/Workspace.jsx:235-237`).
           The second button hands an unauthenticated visitor one click into the internal agent
           desk: `src/views/Portal.jsx:2605`.
HAND-OFF  Portal → Workspace, carried by the ticket: `contactId` + `orgId` + `isExternal` +
          `catalogItemId` + `subformId` + `formId` + `answers`, written at
          `src/views/Portal.jsx:891-921`. `slaPolicyId` is NOT carried — it is written null and
          re-derived at read time.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     Lisa Park sees the arrival on the Customer Support bench, assigns it to Sam Whitfield and
           writes an internal note at 08:52: "Sam, this is a good first enterprise ticket for you —
           the import guide (Import your catalog) covers the row-count ceiling and Mei has already
           done the workaround. Read it before you reply." (src/store/seed/service.js:189)
  SYSTEM   `slaFor` resolves Enterprise — 24×7 from the org plan; medium is 4h first response, 24h
           resolution, calendar clock (src/store/seed/rules.js:703-716), so first response is due
           12:40 and resolution Monday 08:40. `firstResponseAt` is null.
  SEES     TKT-4805 · Open · Medium · Customer Support · Sam Whitfield · first response due 12:40 ·
           labels import, enterprise · cc Lisa Park.
  BREAKS   The two rules that govern an Enterprise arrival are never consulted, and neither would
           have fired: `rule-vip-escalation` needs `requester.vip` and Halcyon's VIP is Owen
           Fitzgerald, not Mei; `rule-enterprise-senior-queue` matches the plan and the external
           flag and fails on `priority in [urgent, high]` and `source is phone`
           (src/store/seed/rules.js:129-134, :150-163). A triager cannot tell a rule that declined
           from a rule that does not run, because nothing evaluates `s.rules` on a record:
           `src/views/BusinessRules.jsx:1879`.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Sam writes the public reply.
  SYSTEM   `Composer` offers a two-value Public reply / Internal note control with real placeholders
           (:1389-1421); `addComment` appends the comment and stamps `firstResponseAt` on the first
           public send (:1501-1507).
  SEES     The reply in the thread; the first-response clock stops at Met against a 12:40 target.
  BREAKS   The reply surface exists — this corrects the blocking finding that "across 36 screens
           nobody ever writes to a customer": the composer, its visibility toggle and the
           first-response stamp all ship, and the spec draws them
           (docs/design/specs/2026-08-23-workspace.md:272). What is true is narrower and worse: it
           cannot cite anything. There is no way to put "Import your product catalog" in front of
           Mei except by retyping it, which breaks Rule 0 by hand. `src/views/Workspace.jsx:1408`.
HAND-OFF  Workspace → Portal, carried by `ticket.comments[]` where `internal === false`, plus
          `firstResponseAt` on the same write (`src/views/Workspace.jsx:1504-1505`), read at
          `src/views/Portal.jsx:3616`.

STEP 8
  MODULE   Portal
  SCREEN   NONE — "My request"
  DOES     Mei opens the ticket to read the answer and to say the workaround is not sustainable
           weekly.
  SYSTEM   `myTickets` matches on `contactId` (:762-764); `TicketModal` renders description,
           answers and public comments (:3636-3679).
  SEES     TKT-4805 · Open · Medium · Report a Storefront bug, what she told them, her eight
           answers, and one reply.
  BREAKS   The reply is unsigned — timestamp and body, no author, no role (`:3673`). There is no
           composer, so the only way to continue the conversation she offered to have is to raise a
           second ticket (`:3633`). And the clock she was promised is never shown to her: `slaFor`
           resolves Enterprise — 24×7 for the agent and nothing in the portal reads it
           (`src/views/Portal.jsx:3613`).
ENDS      Mei has a written answer and knows the import will still need splitting. She knows it only
          because the text arrived; the record does not tell her who wrote it, when the next move is
          owed, or that the guide behind the answer exists.
```

### JA3 — Accept or override a classification that was never derived

```
JOURNEY: Clear the morning's arrivals by accepting or overriding what the system decided
PERSONA: Devon Okafor `usr-devon` · Support Agent · Support, Northwind Systems · role `agent` ·
         jobFunction `support-agent` · loc-aus · manager Lisa Park · member of `queue-support` ·
         CSM for Parkway Logistics
         (src/store/seed/people.js:32, src/store/seed/rules.js:60, src/store/seed/people.js:101)
TRIGGER: Four arrivals on the bench at 09:00 on 16 August; the oldest has waited 14h 30m.

STEP 1
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     "What came in overnight, and what still needs a decision from me?"
  SYSTEM   The list builds tickets, tasks, approvals and enrolments into one item set and offers
           five filters — assignment, queue, status, priority, due bucket (:800-830).
  SEES     Four arrivals: TKT-4805 Mei Tanaka · Halcyon Clinical · Enterprise · portal · 20m; TKT-4810
           Cole Brennan · Fernbrook Studios · Starter · email · 1h 50m; TKT-4823 Devon Okafor ·
           portal · 5m; TKT-4818 Second monitor for the Austin support pod · portal · 14h 30m ·
           no assignee.
  BREAKS   There is no bench. The Workspace renders **0** `<Stat>` tiles — measured across all 15
           views (Catalog 9, BusinessRules 4, DesignSystem 4, Learning 4, Problems 4,
           ServiceCatalog 3, Workspace 0, Approvals 0, Portal 0) — so the five counts the critique
           fixes for this screen ("Unaccepted lines 6 · Overridden without a reason 1 · Arrivals
           with no address 0 · Proposed queue has no member 1 · Waiting over 4h 1",
           docs/design/2026-08-23-critiques.md:22) have nowhere to render, and none of source,
           audience, address or age is filterable. `src/views/Workspace.jsx:800`.

STEP 2
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     Opens TKT-4805 and reads the five lines he is supposed to accept or override — address,
           queue, priority, SLA, approval.
  SYSTEM   Of the five, exactly one was derived and it was derived from prose. The address is
           wherever Mei stopped drilling (`catalogItemId`, written at src/views/Portal.jsx:906); the
           queue is the intake's own declaration, not a decision (`:883`); priority is the regex
           (`:346`); the SLA is written null and re-derived at read time (`:917`); the approval
           genuinely runs, evaluating the attached policy's conditions before starting (`:986`) —
           credit that one.
  SEES     Address Getting started › Set up your storefront · Queue Customer Support · Priority
           Medium · SLA Enterprise — 24×7, first response due 12:40 · Approval none.
  BREAKS   The record already wears a classification no rule produced. TKT-4805 carries the labels
           `import` and `enterprise` (src/store/seed/service.js:185), and `enterprise` is exactly
           the label `rule-enterprise-senior-queue` adds — a rule that does not fire on this record
           and could not fire on any record, because nothing evaluates `s.rules`. A triager cannot
           distinguish a line that was decided from one that was typed.
           `src/views/BusinessRules.jsx:1879`.

STEP 3
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     Looks at the newest arrival, TKT-4823, his own access request.
  SYSTEM   Ages are computed against `NOW`, pinned to 2026-08-16T09:00 (src/store/store.js:189);
           the ticket's `createdAt` is 2026-08-16T09:05 and its `firstResponseAt` is 09:40
           (src/store/seed/service.js:744-745).
  SEES     A ticket dated five minutes from now, already first-responded to thirty-five minutes
           from now.
  BREAKS   Arrivals can be stamped ahead of the clock they are measured against, and nothing
           refuses them: the seed does it by hand here, and the portal does it structurally every
           time — it writes `new Date().toISOString()` (src/views/Portal.jsx:887) while the desk
           reads the frozen `NOW` (src/views/Workspace.jsx:692). A ticket raised today sorts to the
           top of the bench with a target a week out and can never turn amber.
           `src/store/seed/service.js:745`.

STEP 4
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Why is an Enterprise ticket sitting on the front line?" He goes looking for the rule.
  SYSTEM   Nothing carried him here. There is no link from a ticket to the rule that classified it,
           because no rule classified it. He uses the sidebar.
  SEES     The Rules tab: 12 rules, 11 enabled, 47 actions.
  BREAKS   Business Rules has one inbound edge in the entire product and it is on the marketing
           page (`src/views/Landing.jsx:431`, `to={['rules']}`), and its only in-page exit is
           `navigate('catalog')` inside an EmptyState (`src/views/BusinessRules.jsx:800`). The
           record that should have carried him — a `ticket.classification[]` of
           `{ field, value, source: 'rule' | 'intake' | 'override', ruleId, reason, at, byId }` —
           exists nowhere.
HAND-OFF  Workspace → Business Rules, carried by NOTHING. The nearest existing home for the trace is
          the `activity` collection (69 rows, `targetType` + `targetId`, 0 dangling), and
          `addTo('activity')` has **0** call sites in `src/`.

STEP 5
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     Replays the enabled rules against the tickets actually in the system.
  SYSTEM   `runRules` walks the rules in array order, skipping disabled ones and ones whose trigger
           does not match, and records the `explain()` trace for each (:204-223).
  SEES     Over the 23 seeded tickets, the 9 enabled `on_create` rules produce 9 matches · 2 queue
           changes · 3 priority changes · 3 new labels · 1 approval · 2 tasks · 9 notifications ·
           1 automation run (docs/design/specs/2026-08-23-config.md:396).
  BREAKS   None of it has ever touched a record. `runRules` has exactly one caller — the tester's
           `useMemo` at `src/views/BusinessRules.jsx:1879`, over a hand-built `sample` — and the
           three paths that create tickets (Portal.jsx:922, Workspace.jsx:2222, Workspace.jsx:2316)
           call it from none of them. Two of the twelve rules are `scheduled` and cannot fire even
           in principle, because `grep -rn "setInterval" src/` returns 0. `plan.md:163` states that
           all 12 rules are `trigger: 'on_create'`; measured, it is 9 `on_create`, 2 `scheduled`,
           1 `on_status_change`, which makes the gap larger than the plan describes.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     Comes back to TKT-4805 and overrides the address: this is the importer, not setup. He
           types the reason.
  SYSTEM   Nothing happens. `catalogItemId` occurs exactly once in `src/views/Workspace.jsx`, at
           :2330, as a `null` write on the agent-created path. There is no address control, no
           picker, no reason field.
  SEES     The address as the requester left it.
  BREAKS   The one line the requester authored is the one line that cannot be corrected, and the
           correction has nowhere to be recorded. `addTo('activity')` appears 0 times in `src/`, and
           `src/components/ActivityFeed.jsx` — whose `TARGET_ROUTE` map at :123-148 is the most
           complete cross-module join table in the repo, 24 edges — is imported by no file.
           `src/views/Workspace.jsx:2330`.
HAND-OFF  Business Rules → Workspace, carried by NOTHING. The accepted and overridden lines have no
          record to travel in; the person re-navigates by hand.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     Gives up on the override and raises a fresh record for the pattern instead.
  SYSTEM   `NewRecordModal` mints `key: TKT-${Math.floor(Math.random() * 9000) + 1000}` (:2318) and
           writes `source: 'portal'` (:2328), `subformId: null`, `catalogItemId: null`,
           `slaPolicyId: null`.
  SEES     A new ticket in the General queue with a four-digit key.
  BREAKS   The agent-side create path lies about where the record came from and can collide with an
           existing key: the portal uses `nextTicketKey` (src/views/Portal.jsx:888) and this path
           does not, and every record raised at the desk is labelled as arriving through the portal.
           `src/views/Workspace.jsx:2318`.

STEP 8
  MODULE   Products
  SCREEN   Screen 16 — "The branch beneath a product"
           (docs/design/specs/2026-08-23-catalog.md#02-tree)
  DOES     Opens Northwind Storefront › Getting started to see whether the address is the problem.
  SYSTEM   The catalog resolves the item, its atoms and its intakes; `collectRefs` counts items with
           no knowledge as `gaps` (:148-153).
  SEES     Six of the eighteen addressed tickets sit on "Set up your storefront" — TKT-4811 (1 Aug),
           TKT-4809 (13 Aug), TKT-4802 (14 Aug), TKT-4807 (14 Aug), TKT-4801 (15 Aug), TKT-4805
           (16 Aug) — and it is the right address for none of them. The correct addresses all exist:
           `cat-i-import-catalog`, `cat-i-checkout-failing`, `cat-i-inventory-sync`,
           `cat-i-feature-request`, `cat-i-data-export`, `cat-i-store-slow`.
  BREAKS   The node cannot show him any of that. Nothing joins a ticket count to a catalog node —
           `submissions30d` exists on a form and on a subform and on **no** catalog node (0
           occurrences in `src/store/seed/catalog.js`) — and the module's only readiness figure is
           `refs.gaps`, items with no knowledge (99 tree-wide), which is not the same question.
           `src/views/Catalog.jsx:151`.
HAND-OFF  Workspace → Products, carried by `ticket.catalogItemId` — resolves for 18 of 23 tickets and
          is read by `src/views/Workspace.jsx` at exactly one site, where it writes `null`.
ENDS      Four arrivals are still on the bench in the state they arrived in. Devon knows the
          addresses are wrong because he counted them by hand; the product has no record that he
          looked, no record of what he would have changed, and no way back out of Products —
          `Catalog.jsx` has four `navigate(` call sites and three distinct targets — `catalog`, `knowledge`,
          `forms`.
```

### JA4 — Drill the customer portal for an answer that is not there

```
JOURNEY: Find out why a finished trial was charged for twelve seats, without waiting for a human
PERSONA: Cole Brennan `con-6` · Founder · Fernbrook Studios `org-fernbrook` · Starter · 12 seats ·
         no CSM (`csm: null`) · PST · not VIP · customer since 14 Feb 2026 · healthScore `new`
         (src/store/seed/people.js:112, :103)
TRIGGER: His trial ended and the card was charged for twelve seats. He opens the help center before
         he opens a ticket.

STEP 1
  MODULE   Portal
  SCREEN   NONE — "The customer help center door"
  DOES     Opens the support site. No account, no sign-in.
  SYSTEM   `form-storefront-support`, external, `requireSignIn: false`, one root product,
           1,184 submissions in 30 days (src/store/seed/forms.js:643-658).
  SEES     One product card and a search box.
  BREAKS   He cannot be himself here. The external requester is hardcoded to `CON.DANA`, so a
           Starter founder is transacting as Dana Whitmore, IT Director at an Enterprise account
           with 420 seats. `src/views/Portal.jsx:590`.

STEP 2
  MODULE   Portal
  SCREEN   NONE — "The drill"
  DOES     Northwind Storefront → Payments & billing → "Wrong plan or seat count".
  SYSTEM   `leafAtoms` filters the node's two references and both survive — `kb-invoice-questions`
           (article, published, external, 5 min, 7,205 views) and `kb-sla-explained` (article,
           published, audience both, 8 min, 2,405 views). `leafForms` → `sf-billing-question`.
  SEES     "2 answers", and two answers open.
  BREAKS   nothing

STEP 3
  MODULE   Portal
  SCREEN   NONE — "The atom frame"
  DOES     Reads "Reading your Northwind invoice", which explains line items and not trial
           conversion. Answers "Did this resolve your issue?" with No, then tries Getting started ›
           "Team member cannot be invited or signed in" in case seats are an invitation problem.
  SYSTEM   `onArticleNo` truncates the frame stack (:861). On the invite node, the badge prints
           `(node.knowledgeIds || []).length` = 2 while `leafAtoms` drops `kb-sso-explained`,
           whose own audience is `internal`.
  SEES     "2 answers" on the row, one answer on the card.
  BREAKS   The card promises answers it will not open. On the external portal 10 nodes overstate and
           4 deliver nothing at all; `cat-i-invite-team` says 2 and opens 1. `src/views/Portal.jsx:170`
           against `:672`, rendered at `:2172`.

STEP 4
  MODULE   Portal
  SCREEN   NONE — "The last stop"
  DOES     Takes the option people take when nothing fits: Payments & billing › Not listed.
  SYSTEM   `cat-i-payments-not-listed` carries an intake and no guidance, like the four other "Not
           listed" leaves on this branch (`cat-i-getting-started-not-listed`,
           `cat-i-integrations-not-listed`, `cat-i-problems-not-listed`,
           `cat-i-storefront-not-listed`).
  SEES     No answers, one form.
  BREAKS   The 44 dead ends are not his problem and that is itself the finding: **0 of the 44 are
           reachable from any external form** — they sit under Applications & Software 23,
           Microsoft 365 15, Network & Security 5, Workplace & Facilities 1, all internal or
           undeclared. What a customer gets instead is a form with no answer above it. The blank
           card the internal portal draws — `<Banner accent="blue" icon={Info} title="No request
           form attached" />`, no body, no next step, authoring vocabulary shown to an end user —
           is one `productIds` edit away from him: 15 of the 44 carry no `audience` key and
           `audienceMatch` returns true for a missing value, and the drill applies no audience
           filter below the root. `src/views/Portal.jsx:2697`, `:178`, `:1421`.

STEP 5
  MODULE   Portal
  SCREEN   NONE — "The intake"
  DOES     Gives up and raises a billing question: An unexpected charge · the amount · his email ·
           what he expected to see.
  SYSTEM   `sf-billing-question` declares `routing.queueId = queue-finance`
           (src/store/seed/forms.js:517), and the ticket is written with the requester's identity
           and org from the hardcoded contact (:900-903).
  SEES     "Billing answers within one business day. Nothing is charged while a query is open."
  BREAKS   Two. (a) The intake routes to a queue that does not serve him: `sf-billing-question` is
           `audience: external` and points at Finance, whose own `audience` is `internal` and whose
           members are Michael Garcia and Alex Rivera — and the seed's own two
           `sf-billing-question` tickets, TKT-4803 and TKT-4810, both sit in Customer Support
           instead, so the data contradicts the declaration
           (`src/store/seed/rules.js:92-101`). (b) Because he is filed as Dana Whitmore of Lumen
           Retail Group, `slaFor` reads `org.plan` and gives a Starter customer an **Enterprise —
           24×7** clock instead of his Starter next-business-day one — his real ticket TKT-4810 is
           correctly on `sla-starter` only because the seed stamped it by hand.
           `src/views/Portal.jsx:590`, derived at `src/views/Workspace.jsx:235-237`.

STEP 6
  MODULE   Portal
  SCREEN   NONE — "The Academy"
  DOES     Notices the Academy tab and opens it, wondering whether the onboarding course covers
           billing.
  SYSTEM   `academyCourses` filters on `course.audience === 'external' && course.status !== 'draft'`
           (:790-792) and applies neither `publishedAtom()` nor `audienceMatch()` to the lessons
           inside (:3804-3807).
  SEES     Two curricula and their courses, including "Northwind Storefront: launch in a week", with
           every module and lesson listed.
  BREAKS   Two. (a) The course he is already enrolled on, and thirteen days overdue —
           `enr-cole-launch`, `crs-customer-onboarding`, status `enrolled`, 0 lessons done, due
           2026-08-10, assigned by Nadia Haddad — is invisible to him: `grep -n "enrollment"
           src/views/Portal.jsx` returns **0 matches**, so the Academy shows him the page it shows a
           stranger. (b) Two draft atoms are published to him anyway: `kb-import-catalog` and
           `kb-webhook-setup` are readable in full by an unauthenticated visitor here, while the
           help path at `:672` correctly filters them out. `src/views/Portal.jsx:791`.

STEP 7
  MODULE   Products
  SCREEN   Screen 15 — "A class is a desk, not a folder"
           (docs/design/specs/2026-08-23-catalog.md#01-class)
  DOES     Nobody does anything. This is where the gap Cole left would arrive.
  SYSTEM   Nothing arrives. There is no record of a person reaching a node and leaving without an
           answer. The field would be a per-node demand figure — `node.submissions30d`, or a derived
           tally of `tickets` grouped by `catalogItemId` — beside the readiness strip on the node
           card; `submissions30d` exists on `form` and on `subform` and on 0 of the 267 catalog
           nodes, and 0 nodes carry an `ownerId` to address the row to.
  SEES     The Readiness filter as the spec draws it: "Answerable (182) · Dead end (44)"
           (docs/design/specs/2026-08-23-catalog.md:33).
  BREAKS   There is no coverage desk to send the gap to — `grep -n 'dead\|coverage\|backlog'
           src/views/Catalog.jsx` returns nothing, and the module's only readiness figure is
           `refs.gaps`, items with no knowledge (99 tree-wide), not dead ends (44).
           `src/views/Catalog.jsx:151`. The dead-end count is also SCOPED, and no screen says which
           scope it is printing: re-measured, 44 is the authored count catalog-wide, 43 (of 175
           items, 132 answerable) is the Technology-class subtotal at `catalog.md:129`, and 47 (of
           197, 150 answerable) is the `/help` RUNTIME count at `:604` after `publishedAtom()` and
           `audienceMatch()` run — 26 Applications & Software · 15 Microsoft 365 · 5 Network &
           Security · 1 Workplace & Facilities, 13 of them "Not listed". Every spec screen is right
           for its own scope; what is missing is a scope label on the number, so an owner reading
           two screens cannot tell whether the work grew.
HAND-OFF  Portal → Products, carried by NOTHING. The only edge that exists in the other direction is
          `form.productIds`, which decides what a stranger can reach and carries nothing back.
ENDS      Cole has a ticket, a charge he still does not understand, and a course he does not know he
          is enrolled on. He knows the ticket exists because a key came back. Nothing anywhere
          records that "Wrong plan or seat count" was read by a customer who then raised a ticket
          anyway — which is the one fact that would order the backlog.
```

### JA5 — THE TRIPLE: get an answer to the question I am holding — when will somebody get back to me?

```
JOURNEY: Understand what the clock on my request is actually measuring
PERSONA: Three, one per product — Devon Okafor `usr-devon` · Support Agent · Support, Northwind
         Systems · `support-agent` (src/store/seed/people.js:32) | Mei Tanaka `con-5` · Clinical
         Systems · Halcyon Clinical · Enterprise (src/store/seed/people.js:111, :102) | Dana Whitmore
         `con-1` · IT Director · Lumen Retail Group · Enterprise · VIP
         (src/store/seed/people.js:107, :100). Each leg's address, clock and audience below.
TRIPLE: One question — "when will somebody get back to me?" — asked from three addresses, against
        three clocks, by three audiences, and answered by ONE atom: `kb-sla-explained`, "SLAs
        explained: what the clock is actually measuring" · article · published · audience BOTH ·
        owner Alex Rivera · 8 min · 2,405 views · prerequisite `kb-reading-a-ticket` · carries a
        knowledge check.
  INTERNAL  Devon Okafor `usr-devon` · Support Agent · address Workplace & Facilities › Ways of
            working › "Not sure who to escalate to" (`cat-i-escalation-sla`, audience internal,
            knowledgeIds [`kb-escalation-paths`, `kb-sla-explained`], **subformIds none**) on
            `form-employee-help` · clock `sla-internal`, medium 8h first / 40h resolve — which can
            never start, because the address has no intake · audience internal
  EXTERNAL  Mei Tanaka `con-5` · Halcyon Clinical · Enterprise · address Northwind Storefront ›
            Problems & feedback › "An incident breached your SLA" (`cat-i-sla-credit`, audience
            external, knowledgeIds [`kb-sla-explained`, `kb-invoice-questions`], subformIds
            [`sf-billing-question`]) on `form-storefront-support` · clock `sla-enterprise`, medium
            4h first / 24h resolve, calendar · audience external
  LEARNER   Dana Whitmore `con-1` · IT Director · Lumen Retail Group · Enterprise · VIP · address
            `crs-customer-admin` "Storefront Administrator certification" module 4 "What support
            promises you" → lessonIds [`kb-sla-explained`], reached through `cur-customer-admin` ·
            clock `enr-dana-admin.dueAt` 2026-08-30, seven days out, 4 of 7 lessons done, current
            lesson `kb-webhook-setup` · audience external, and a *customer* only because of the
            purchase behind the curriculum, never because of a field (docs/archive/decisions-2026-08-16-to-2026-08-27.md:555-563)
TRIGGER: One Sunday morning, three people holding the same question against three different clocks:
         an agent who does not know who to escalate to, a customer whose incident has run past its
         target, and a learner who has to be able to explain the promise to her own board.

STEP 1
  MODULE   Portal
  SCREEN   NONE — "The help center door" / "The customer help center door" / "The Academy"
  DOES     INTERNAL Devon opens the Employee Help Centre. | EXTERNAL Mei opens Northwind Storefront
           Support. | LEARNER Dana opens the Academy tab on the same customer portal.
  SYSTEM   Identical: one component, one store slice, one `form` record chosen by slug. What varies
           is `form.productIds` — five internal roots for `/help`, one storefront root for
           `/support` — and `form.audience`, which is the only value `audienceMatch` is given
           (:602-606).
  SEES     INTERNAL five product cards. | EXTERNAL one product card. | LEARNER two curricula and
           nine courses, of which the external ones are listed.
  BREAKS   Only the learner leg. The Academy list filters on `course.audience` and `course.status`
           and nothing else (:790-792), so a learner's position is not read: `grep -n "enrollment"
           src/views/Portal.jsx` → **0 matches**. Dana is 4 of 7 lessons into a certificate course
           and sees the page a stranger sees. `src/views/Portal.jsx:791`.

STEP 2
  MODULE   Portal
  SCREEN   NONE — "The address card" / "The course card"
  DOES     INTERNAL drills Workplace & Facilities › Ways of working › "Not sure who to escalate to".
           | EXTERNAL drills Northwind Storefront › Problems & feedback › "An incident breached your
           SLA". | LEARNER opens module 4 of the Storefront Administrator certification.
  SYSTEM   The same id arrives by two different reference fields: `node.knowledgeIds[]` on both
           catalog legs, `module.lessonIds[]` on the learner leg. Both resolve into the one
           `knowledge` collection; 0 dangling either way, gated at `test/smoke.js:216` and `:303`.
           The atom is stored once. This is the join the cluster proves.
  SEES     INTERNAL "2 answers", no form. | EXTERNAL "2 answers · 1 form". | LEARNER module 4, one
           lesson, one knowledge check.
  BREAKS   Only the internal leg, and structurally. `cat-i-escalation-sla` is one of only **8 items
           in 226** carrying knowledge and no intake, and **5 of those 8 sit in the same
           subcategory** — Workplace & Facilities › Ways of working, the service desk's own
           enablement branch. Devon can read and cannot ask. `src/views/Portal.jsx:2697`.
HAND-OFF  Portal → Library, carried by the atom id — `node.knowledgeIds[]` on the two catalog legs
          (`src/views/Portal.jsx:672`) and `module.lessonIds[]` on the learner leg
          (`src/views/Portal.jsx:3804`). One id, one stored record, three surfaces. This is the join
          the cluster proves.

STEP 3
  MODULE   Library
  SCREEN   NONE — "The atom frame" (the shipped carousel, docs/design/2026-08-23-mockups.md:16)
  DOES     All three open "SLAs explained: what the clock is actually measuring" and read the same
           eight minutes of text.
  SYSTEM   Identical on all three legs: `byKb.get(id)` returns one record. On the two catalog legs
           it passes `publishedAtom()` and `audienceMatch()` (:672); on the learner leg neither is
           applied (:3804). The atom carries its own owner, status, minutes and helpful counts and
           is never copied into the node, the course or the ticket — the same id is also module 2 of
           `crs-support-foundations` ("The clock everyone is watching") and module 3 of
           `crs-change-management` ("Telling people"): one atom, one catalog branch, one external
           course, two internal courses.
  SEES     INTERNAL / EXTERNAL / LEARNER the same body, the same 8 minutes.
  BREAKS   The atom's own prerequisite is decorative on all three legs. `kb-sla-explained`
           declares `prerequisiteIds: ['kb-reading-a-ticket']`; the only enforcement in the product
           reads `course.lessonPrereqs`, a different field, and `crs-customer-admin.lessonPrereqs`
           does not mention it. 13 atoms carry a prerequisite that gates nothing.
           `src/views/Learning.jsx:231`.

STEP 4
  MODULE   Library
  SCREEN   NONE — "The knowledge check". The six Library specs are all authoring surfaces —
           coverage, writing, promoting, composing, afterlife, access — so the reader taking a check
           is drawn nowhere; the nearest is docs/design/specs/2026-08-23-library.md#4. Compose from
           the catalog, which draws the placement from the author's side. Cluster D owns it.
  DOES     INTERNAL "That answers what the clock measures, not who I escalate to." → No. |
           EXTERNAL "So the 24×7 target is calendar hours, not business hours." → Yes. | LEARNER
           takes the module's knowledge check, because the certificate depends on it.
  SYSTEM   On the two catalog legs the answer changes a frame and writes nothing (`onArticleNo`
           :861, `onArticleYes` :865). On the learner leg the check is not a control at all.
  SEES     INTERNAL the card again with the intake block lit — and no intake in it. | EXTERNAL a
           "resolved" frame. | LEARNER "Knowledge check · 1 question · pass at 85%".
  BREAKS   All three legs lose the read. No `views`, no `helpfulYes`, no `LessonRecord{ source:
           'deflection' }` — the record type is decided at `docs/archive/decisions-2026-08-16-to-2026-08-27.md:576` and planned at
           `plan.md:144` and has no upstream event; `grep -rn "LessonRecord" src/ test/` → 0. The
           learner leg loses more: the quiz is a plain `<div>` advertising its question count and
           pass mark, with no handler (`src/views/Portal.jsx:3810`), so Dana cannot finish from the
           surface that offers her the certificate — and `completeStep` computes `finished` from
           lessons alone and invents `score: 100`, so `crs-customer-admin` (`sequencing: 'free'`,
           `passingScore: 85`, `certificate: true`) can certify her without a single quiz taken
           (`src/views/Learning.jsx:380`). `src/views/Portal.jsx:865`.
HAND-OFF  Library → Portal, carried by the atom id in `node.knowledgeIds[]` (both catalog legs) and
          `module.lessonIds[]` (the learner leg). It carries the reader back on the two catalog
          legs. It is BROKEN for the learner: the reader's progress has no return path —
          `enrollment` appears 0 times in `src/views/Portal.jsx` and `LessonRecord` 0 times in
          `src/` and `test/`.

STEP 5
  MODULE   Portal
  SCREEN   NONE — "The intake" / "The last stop"
  DOES     INTERNAL still stuck, looks for a way to ask a human. | EXTERNAL raises the SLA credit
           request the node offers. | LEARNER looks for the next module.
  SYSTEM   INTERNAL `leafForms` returns an empty array and the card falls to the no-intake banner
           (:2697). EXTERNAL `sf-billing-question` is offered and declares `routing.queueId =
           queue-finance`. LEARNER `sequencing: 'free'` lets any module be opened in any order.
  SEES     INTERNAL a blue banner reading "No request form attached". | EXTERNAL "Billing answers
           within one business day." | LEARNER modules 1–4, all open.
  BREAKS   Each leg breaks differently, and the differences are the finding. INTERNAL: the escape
           hatch for this subcategory is `cat-i-ways-not-listed`, 0 atoms and 0 intakes — the single
           Workplace & Facilities dead end of the 44 — and the one sibling that does carry an intake,
           "A change needs raising", is bound to `sf-expense-approval` ("Expense pre-approval",
           `queue-finance`, `pol-spend-500`), so raising a change asks Finance to approve a spend
           (`src/views/Portal.jsx:2697`). EXTERNAL: the intake is `audience: external` and routes to
           a queue whose own `audience` is `internal`, staffed by Michael Garcia and Alex Rivera,
           and both seeded `sf-billing-question` tickets sit in Customer Support instead
           (`src/store/seed/rules.js:92-101`). LEARNER: nothing records that she opened module 4 at
           all (`src/views/Portal.jsx:791`).
STEP 6
  MODULE   Portal
  SCREEN   NONE — "My requests" / "My learning"
  DOES     INTERNAL "Where do my own two requests stand?" | EXTERNAL "Where does TKT-4805 stand
           against the four hours I was promised?" | LEARNER "How much of the certification is
           left?"
  SYSTEM   `myTickets` filters `s.tickets` by `requesterId` for an internal reader and `contactId`
           for an external one (:761-766) — against the hardcoded requester, not the person. There
           is no equivalent list for learning: `enrollment` appears 0 times in the file.
  SEES     INTERNAL one ticket, and it is not his. | EXTERNAL TKT-4805 · Open · Medium · Report a
           Storefront bug, one unsigned reply. | LEARNER the same four modules a stranger sees.
  BREAKS   Each leg is shown somebody else's state or none. INTERNAL: because the internal requester
           is pinned to Sarah Johnson, "My requests" lists TKT-4812, her MFA ticket, while Devon's
           own TKT-4818 and TKT-4823 are invisible to him — and everyone at Northwind sees the same
           list (`src/views/Portal.jsx:593`, `:762-764`). EXTERNAL: the 4h target `slaFor` resolves
           for the agent is never read anywhere in the portal (`src/views/Portal.jsx:3613`).
           LEARNER: 4 of 7 lessons done and no surface reports it (`src/views/Portal.jsx:791`).

ENDS      INTERNAL Devon can quote the policy and still cannot start a clock against it; his own
          escalation course, `enr-devon-escalation`, has been overdue since 7 August and the portal
          does not mention it. EXTERNAL Mei has a request in a queue whose members are two internal
          finance staff, and no view of the 4h/24h target it is measured against. LEARNER Dana can
          read every lesson of a certification due 30 August and cannot answer one question of it.
          All three read the same 2,405-view atom, stored once, and the product learned nothing from
          any of the three readings.
```

### JA6 — Take a first ticket and lean on the atoms its address already holds

```
JOURNEY: Answer my first enterprise ticket using what the catalog already knows
PERSONA: Sam Whitfield `usr-sam` · Support Agent (new) · Support, Northwind Systems · role `agent` ·
         jobFunction `support-agent` · loc-aus · manager Lisa Park · member of `queue-support`
         (src/store/seed/people.js:34, :49, src/store/seed/rules.js:60)
TRIGGER: Lisa Park's internal note lands on TKT-4805 at 08:52 — read the import guide before you
         reply. First response is due at 12:40.

STEP 1
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Opens his desk on his first Sunday on the queue.
  SYSTEM   The item set mixes tickets, tasks, approvals and enrolments; his five are TKT-4805 and
           four enrolments — `enr-sam-foundations` (passed, 92, due 14 Aug), `enr-sam-tooling`
           (in_lesson, current lesson `kb-account-locked`, due 21 Aug), `enr-sam-comms` (due 28 Aug)
           and `enr-sam-academy` (in_lesson, current lesson `kb-import-catalog`, due 11 Sep).
  SEES     Everything 5 · Tickets 1 · Learning 4.
  BREAKS   His overdue lesson and his first ticket cannot be seen against each other in time.
           `enr-sam-tooling` was due 21 August and nothing in the product can book either item — the
           Workspace renders 0 `<Stat>` tiles and `grep -rn "setInterval" src/` returns 0, so no
           clock moves anything. `src/views/Workspace.jsx:800`.

STEP 2
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Opens TKT-4805 and reads Lisa's note.
  SYSTEM   `slaFor` resolves Enterprise — 24×7 from Halcyon's plan and names the basis on screen
           (:233-241, :286); medium is 4h first response, so the target is 12:40 on the app clock.
           The record opens as `<Modal size="modalXl">` (:1541).
  SEES     TKT-4805 · Open · Medium · Customer Support · first response due 12:40 · Mei Tanaka's
           comment at 08:40 and Lisa's internal note at 08:52.
  BREAKS   He cannot read what Mei filled in. The eight answers from "Report a Storefront bug" are
           on the record and rendered to her in the portal (`src/views/Portal.jsx:3650-3665`) and
           never to him — `answers` occurs once in `src/views/Workspace.jsx`, at :2212, on the
           agent-side create path. `src/views/Workspace.jsx:2212`.

STEP 3
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record — PANE 2, "Guidance from the
           address"
  DOES     Looks for the guide Lisa named, expecting the record to carry it.
  SYSTEM   Nothing looks it up. `grep -n "knowledge" src/views/Workspace.jsx` returns exactly one
           hit, a comment about enrolments at :519. `grep -rn "knowledgeIds" src/views/` returns 0
           hits in `Workspace.jsx` against Catalog 11, Problems 10, ServiceCatalog 7, Portal 5,
           Learning 3, Knowledge 1, Landing 1.
  SEES     A description, a status, a queue, a thread. No guidance column.
  BREAKS   The join this cluster was asked to prove does not exist on the agent side: the answer to
           "does the guidance pane read the same atom ids the portal deflects with, or a different
           collection?" is **neither** — the agent side reads no atom collection at all. 18 of 23
           tickets carry an address holding 25 atom references across 10 distinct atoms, one lookup
           away, and nothing looks. `src/views/Workspace.jsx:519`.

STEP 4
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Reads the breadcrumb instead: Northwind Storefront › Getting started › Set up your
           storefront.
  SYSTEM   `cat-i-storefront-setup.knowledgeIds` is `[kb-storefront-setup]` and nothing else.
           `kb-import-catalog` — the guide Lisa means — sits on `cat-i-import-catalog`,
           `cat-i-tax-shipping`, `cat-i-orders-not-syncing`, `cat-i-inventory-sync`,
           `cat-i-data-export` and `cat-i-test-data`: six placements, none of them this ticket's
           address.
  SEES     One atom on the address, and it is the wrong one.
  BREAKS   Even a guidance pane built exactly to the spec would show him the wrong guide, because
           the spec draws this record at the address JA3 could not override it to. The two-atom
           pane the spec describes (`docs/design/specs/2026-08-23-workspace.md:262`) is true of
           `cat-i-import-catalog` and false of the address the record actually carries, and
           `catalogItemId` occurs once in `src/views/Workspace.jsx` — as a `null` write.
           `src/views/Workspace.jsx:2330`.
HAND-OFF  Workspace → Library, carried by `ticket.catalogItemId` → `node.knowledgeIds[]` → the atom.
          The data join is complete — 127 items, 218 references, 31 distinct atoms, 0 dangling,
          gated at `test/smoke.js:216` — and no surface on the agent side consumes it.

STEP 5
  MODULE   Library
  SCREEN   NONE — "The atom as an agent reads it". The six Library specs draw the author's side —
           the reader is drawn only as the portal carousel, which is a customer surface.
  DOES     Opens the Library by hand and searches "import".
  SYSTEM   `kb-import-catalog` · guide · **draft** · audience external · owner Nadia Haddad · 7 min
           · 5 slides · 615 views · 41 helpful against 9 · prerequisite `kb-storefront-setup`. The
           same id is `enr-sam-academy.currentLessonId` — module 2, "Load your products", of
           "Northwind Storefront: launch in a week", due 11 September, assigned by Lisa Park. One
           atom, agent enablement and training, on the same morning, stored once.
  SEES     The guide, with a draft badge and 41 helpful votes against 9.
  BREAKS   Mei could never have found it herself: `publishedAtom()` filters drafts out of the drill,
           so an atom good enough to answer her — 615 views before it was ever published — has been
           invisible on the portal the whole time. That is why she says this is the third time this
           month. `src/views/Portal.jsx:672`.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record — PANE 3
  DOES     Writes the reply, and tries to attach the guide to it.
  SYSTEM   The composer works: Public reply / Internal note, real placeholders, and `addComment`
           stamps `firstResponseAt` on the first public send (:1389-1421, :1501-1507). The comment
           shape is `{ id, authorId, body, internal, at }` and has no field for a citation.
  SEES     The reply in the thread; first response Met against 12:40.
  BREAKS   He cannot cite it. The composer is a bare `Textarea`, so the only way to put "Import your
           product catalog" in front of Mei is to retype its contents into the reply, which breaks
           Rule 0 by hand and freezes a copy of a draft into a ticket. The spec calls the missing
           control "the citation chip already carried across from pane 2"
           (`docs/design/specs/2026-08-23-workspace.md:272`) and the field would be
           `comment.citedAtomIds[]` on the existing comment shape. `src/views/Workspace.jsx:1408`.
HAND-OFF  Library → Workspace, carried by NOTHING. `comment.citedAtomIds[]` does not exist, and the
          action row the spec draws — "Cite in reply · Attach to the record · Flag a gap for Studio"
          (`docs/design/specs/2026-08-23-workspace.md:267`) — has no implementation. The third of
          those three, flagging a gap, crosses into Studio, which cluster D owns.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict — PANE 3
  DOES     "Six of these in fifteen days on one branch. Is this already a problem?"
  SYSTEM   Six tickets sit on `cat-i-storefront-setup` between 1 and 16 August — TKT-4811, TKT-4809,
           TKT-4802, TKT-4807, TKT-4801, TKT-4805. Workspace mutates tickets, tasks and approvals
           only; its single outbound creation is `createLinkedTask` (:1510).
  SEES     A linked-items panel with nothing in it.
  BREAKS   There is no attach control on a ticket at all. A record can only be joined to a problem
           from inside the other module, and `link()` there patches `problems.linkedTicketIds` and
           never touches `ticket.links`, so the back-link the Workspace draws will not be there —
           the seed's 6-of-6 symmetry was hand-authored. `src/views/Problems.jsx:1295`, and the
           absent control at `src/views/Workspace.jsx:1510`.
HAND-OFF  Workspace → Problems, carried by `problem.linkedTicketIds[]` (`src/store/seed/service.js:777`).
          It resolves as data — problem ↔ ticket is the only symmetric link pair in the seed — and
          the write is one-way from the UI.

STEP 8
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#1. Recurrence
  DOES     Reads what is already named on the branch before raising anything.
  SYSTEM   Two problems exist here: PRB-201 `prb-checkout-502` "Checkout service returns 502 under
           sustained peak load" (known error, `workaround.knowledgeId` = `kb-escalation-paths`,
           `publishedToPortal: false`) and PRB-202 `prb-sync-334` "Register sync silently drops
           updates for tenants created before 2023" (investigating, no workaround).
  SEES     Two open problems on Getting started. Neither covers a row-count ceiling.
  BREAKS   Coming back is the problem. Problems reaches Workspace, Changes and Knowledge, but
           nothing carries this ticket's context in with him and nothing carries a decision back
           out — an unhandled link type on the return trip is drawn as a ticket and navigates
           nowhere (`const meta = LINK_META[link.type] || LINK_META.ticket`,
           `src/views/Workspace.jsx:1341`). Cluster B owns what happens next — problem, known error,
           change, PIR — and this journey stops at the boundary.
HAND-OFF  Problems → Workspace, carried by NOTHING in this direction. Problems reaches Workspace,
          Changes and Knowledge by navigation (`src/views/Problems.jsx:1136`, `:1174`, `:1251`), and
          no record travels with the person: `ticket.links` is never written from the problem side
          (`src/views/Problems.jsx:1295`).

STEP 9
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict
  DOES     Sends the workaround, and resolves.
  SYSTEM   "Resolve ticket" calls `patch({ status: 'resolved' })` (:1563) and nothing else.
  SEES     Status Resolved · Updated a moment ago.
  BREAKS   The verdict is lost at the moment it is made. No `resolvedAt`, so `slaFor` substitutes
           `updatedAt` as the met-at (`:253`) and Sam's on-time close recomputes to Missed the next
           time anyone comments; no `resolvedById`, no resolution, no CSAT, no reopen window — 0 of
           23 tickets carry any of the four fields. The gate the critique fixes for this screen —
           "Resolution chosen · Answer cited or promoted · Provisioning settled · Clocks frozen ·
           Pattern named or dismissed" (docs/design/2026-08-23-critiques.md:22) — has no data to
           count and no strip to render it in; the spec calls the same component a "resolution
           strip" at `docs/design/specs/2026-08-23-workspace.md:274`, a third noun for a thing that
           is allowed two. `src/views/Workspace.jsx:1563`.
ENDS      Mei has an answer, TKT-4805 reads Resolved on Sam's list, and the clock says Met until the
          next edit. Sam knows he answered it because the thread says so. The guide that answered it
          is still a draft, still invisible to the next customer, still his own overdue lesson, and
          nothing in the record says it was ever used.
```

---

## Joins

### Joins that work — credit these

| From → To | The record that carries it | Where |
|---|---|---|
| Portal → Workspace | the ticket written at submit: `catalogItemId`, `subformId`, `serviceItemId`, `formId`, `queueId`, `answers`, and `requesterId` OR `contactId` + `orgId` + `isExternal` | `src/views/Portal.jsx:891-921` (identity `:900-908`, queue `:883`, key `:888`) |
| Portal → Workspace | the approval — a subform ATTACHES a policy whose conditions decide, a service item DECLARES one and naming it is the condition | `src/views/Portal.jsx:986`; 7 approvals, 7/7 resolve their target |
| Portal → Workspace | the receipt's `ticketId` | `src/views/Portal.jsx:2605` — works, and offers an unauthenticated customer one click into the agent desk |
| Portal → Library | `node.knowledgeIds[]` → the atom, filtered by `publishedAtom` and `audienceMatch` | `src/views/Portal.jsx:672`; 127 items, 218 refs, 31 distinct atoms, 0 dangling, gated `test/smoke.js:216` |
| Library ← Learning | `module.lessonIds[]` → the same atoms | 31 modules, 47 refs, 29 distinct, 0 orphans, gated `test/smoke.js:303` — the Rule 0 spine, and the reason JA5 and JA6 can name one id on four surfaces |
| Workspace → Portal | `ticket.comments[]` where `internal === false`, plus `firstResponseAt` on the same write | written `src/views/Workspace.jsx:1504-1505`, read `src/views/Portal.jsx:3616` — **partial**: the author is dropped on render at `:3673` and there is no reply control at `:3633` |
| Workspace → Workspace | the SLA resolution order — record, then the customer's plan, then the internal policy, with the basis printed | `src/views/Workspace.jsx:233-241`, `:286` |
| tickets → forms | `ticket.subformId`, 22 of 23 | drives the derived record type |
| Portal → Library | the node card's answer badge | `src/views/Portal.jsx:2172` — **partial**: it counts references (`:170`) and not visible answers (`:672`) |
| Workspace → Problems | `problem.linkedTicketIds[]` | `src/views/Problems.jsx:1295` — **partial**: written on one side only, and only from inside Problems |

### Joins that are missing — the field, and where it would live

| From → To | What the field would be | Where it would live |
|---|---|---|
| Portal → Workspace | `slaPolicyId` — the clock the request was accepted under, stamped at intake | `src/views/Portal.jsx:917` writes null; re-derived at read time at `src/views/Workspace.jsx:235-241`, so editing an org's plan rewrites a closed ticket's verdict |
| Portal → Workspace | a signed-in identity — there is no session record of any kind | `src/views/Portal.jsx:590` / `:593`; `form.requireSignIn` decorates a footer at `:3900` |
| Workspace → Business Rules | a classification trace — `ticket.classification[]` of `{ field, value, source: 'rule' \| 'intake' \| 'override', ruleId, reason, at, byId }` | nowhere. Nearest existing home is the `activity` collection (69 rows, 0 dangling); `addTo('activity')` has 0 call sites in `src/` and `src/components/ActivityFeed.jsx:123` is imported by nothing |
| Business Rules → Workspace | any navigation at all | `src/views/BusinessRules.jsx:800` — the only in-page exit, inside an EmptyState; the only inbound edge in the product is `src/views/Landing.jsx:431` |
| Workspace → Library | `ticket.catalogItemId` → `node.knowledgeIds[]` — the agent's guidance column | `src/views/Workspace.jsx:2330` — `catalogItemId` occurs once, as a `null` write; `knowledge` appears once in the file, in a comment at `:519` |
| Library → Workspace | `comment.citedAtomIds[]` — a citation on the reply, on the existing comment shape | `src/views/Workspace.jsx:1408`; specced at `docs/design/specs/2026-08-23-workspace.md:272` |
| Workspace → Products | `ticket.catalogItemId` as an editable address, with a required reason | no control exists on a ticket; `src/views/Workspace.jsx:2330` |
| Workspace → Workspace | the resolution — `resolvedAt`, `resolvedById`, `resolution`, `csatScore`, `reopenedAt` | `src/views/Workspace.jsx:1563`; `:253` substitutes `updatedAt`; 0 of 23 tickets carry any of them |
| Portal → Products | a demand figure per node — `node.submissions30d`, or a derived tally of `tickets` by `catalogItemId`, beside the readiness strip | `src/views/Catalog.jsx:151`; `submissions30d` exists on `form` and `subform` and on 0 of 267 catalog nodes, and 0 nodes carry `ownerId` |
| Library → Portal | a read event — `LessonRecord{ knowledgeId, source: 'deflection' }` | `src/views/Portal.jsx:865`; decided `docs/archive/decisions-2026-08-16-to-2026-08-27.md:576`, planned `plan.md:144`, `grep -rn "LessonRecord" src/ test/` → 0 |
| Portal → Library | `enrollment.currentLessonId` / `completedLessonIds` — a learner's position | `src/views/Portal.jsx:791`; `enrollment` appears 0 times in the file |
| Portal → Portal | a composer on the requester's own record, and a rating and a reopen window with it | `src/views/Portal.jsx:3633` |
| Workspace → Assets | `subform.fulfils` → an allocation | `src/views/Workspace.jsx:2290` — `fulfilmentLabel` prints a sentence and provisions nothing; 10 refs resolve to 4 models + 5 licences. Cluster C owns the estate half |
| tickets → forms / service catalog | `ticket.formId` and `ticket.serviceItemId` are written by the portal and carried by **0 of 23** seeded tickets | no seeded demand; nothing reads either field back |

---

## BREAKS in this cluster

- **portal has no identity** — whoever is at the keyboard, an internal submission is filed as Sarah Johnson and an external one as Dana Whitmore of Lumen Retail Group, so the manager an approval resolves and the org a clock is read from are both somebody else's; and because "My requests" filters on the same hardcoded person, every employee is shown Sarah Johnson's ticket and none of their own. `src/views/Portal.jsx:590`, `:593`, list at `:762-764`. Hit by: JA1, JA2, JA4, JA5.
- **requireSignIn only prints a footer sentence** — the customer portal tells a reader "a sign-in is only asked for when you raise a request", and it never is. `src/views/Portal.jsx:3900`. Hit by: JA2.
- **no SLA is stamped at intake** — the clock a request was accepted under is written null and re-derived from the org's current plan on every render, so editing a plan silently rewrites a closed ticket's verdict. `src/views/Portal.jsx:917`. Hit by: JA1, JA2, JA4.
- **priority is a regex over answer strings** — a total MFA lockout and a stalled 31,000-SKU import both come out Medium, because none of the option labels contains "blocking my work", "cannot complete", "orders are failing" or "safety hazard". `src/views/Portal.jsx:346`. Hit by: JA1, JA2, JA3.
- **the checkbox that promises urgency cannot produce it** — "Customers cannot complete a purchase" tells the customer that anything blocking revenue is urgent regardless of plan, and `derivePriority` only reads string answers, so ticking a checkbox changes nothing. `src/views/Portal.jsx:346`, field at `src/store/seed/forms.js:498`. Hit by: JA2.
- **the portal writes the wall clock, the desk reads a frozen one** — a request raised today lands on the bench seven days in the future of the clock it is measured against, showing a target a week away that can never turn amber. `src/views/Portal.jsx:887` against `src/views/Workspace.jsx:692` and `src/store/store.js:189`. Hit by: JA1, JA3.
- **an arrival can be stamped after the clock it is measured against** — TKT-4823 is dated five minutes from now and first-responded to thirty-five minutes from now, and the bench renders it as the newest arrival. `src/store/seed/service.js:745`. Hit by: JA3.
- **no rule ever runs on a real record** — the queue on every ticket was declared by its intake, not decided; replayed over the 23 seeded tickets the 9 enabled `on_create` rules would produce 9 matches, 2 queue changes, 3 priority changes, 3 new labels, 1 approval, 2 tasks, 9 notifications and 1 automation run that do not exist. `src/views/BusinessRules.jsx:1879`. Hit by: JA1, JA2, JA3.
- **the record already wears a classification no rule produced** — TKT-4805 carries the label `enterprise`, which is exactly what `rule-enterprise-senior-queue` adds and that rule cannot fire, so a triager cannot tell a decided line from a typed one. `src/store/seed/service.js:185`. Hit by: JA3.
- **a rule reads an address and stops on a field the intake never collects** — `rule-admin-access-review` matches `catalogItemId is cat-i-mfa` and then requires `answers.accessLevel`, which `sf-mfa-reset` does not ask for, so an `all` match fails on data nobody was asked for and nobody can see it fail. `src/store/seed/rules.js:226-239`. Hit by: JA1.
- **plan.md W9.11 misstates the rule triggers** — the plan says all 12 rules are `on_create`; measured, 9 are `on_create`, 2 `scheduled`, 1 `on_status_change`, and `grep -rn "setInterval" src/` returns 0, so the two scheduled rules cannot fire even in principle. `plan.md:163`. Hit by: JA3.
- **there is no bench** — the Workspace renders 0 `<Stat>` tiles (Catalog 9, BusinessRules 4, DesignSystem 4, Learning 4, Problems 4, ServiceCatalog 3, Workspace 0, Approvals 0, Portal 0) and offers no filter for source, audience, address or age. `src/views/Workspace.jsx:800`. Hit by: JA3, JA6.
- **Business Rules has one inbound edge and it is the marketing page** — an agent asking why a ticket was classified has no path from the record to the rules, and no path back. `src/views/Landing.jsx:431`, exit at `src/views/BusinessRules.jsx:800`. Hit by: JA1, JA3.
- **nothing can record a classification or an override** — the one line the requester authored is the one line that cannot be corrected, and there is nowhere to write the reason: `addTo('activity')` has 0 call sites and `ActivityFeed.jsx`, whose 24-edge `TARGET_ROUTE` map is the most complete join table in the repo, is imported by nothing. `src/components/ActivityFeed.jsx:123`. Hit by: JA3.
- **the address cannot be changed from the record** — `catalogItemId` occurs once in the Workspace, as a `null` write; six of the eighteen addressed tickets sit on "Set up your storefront" and it is the right address for none of them. `src/views/Workspace.jsx:2330`. Hit by: JA3, JA6.
- **the agent cannot see the requester's answers** — the person who filed it reads her own answers in the portal; the person fixing it never sees them. `src/views/Workspace.jsx:2212`. Hit by: JA1, JA6.
- **no guidance pane on the agent side** — `knowledgeIds` appears 0 times in `src/views/Workspace.jsx`; 18 of 23 tickets carry an address holding 25 atom references across 10 distinct atoms, one lookup away, and nothing looks. `src/views/Workspace.jsx:519`. Hit by: JA6.
- **TKT-4805's address does not offer its intake** — the record pairs `cat-i-storefront-setup` with `sf-storefront-bug`, which that node does not carry, so no portal drill could have produced it and the two intakes route to different queues. `src/store/seed/service.js:183-184`. Hit by: JA2, JA6.
- **the reply cannot cite an atom** — the composer is a bare `Textarea`, so the only way to give a customer the guide is to retype it, which breaks Rule 0 by hand. `src/views/Workspace.jsx:1408`. Hit by: JA2, JA6.
- **the requester's reply is rendered without an author** — each public comment shows a timestamp and a body, so the answer arrives from nobody. `src/views/Portal.jsx:3673`. Hit by: JA1, JA2.
- **the requester has no composer** — the record is a modal whose only footer control is Close: no reply, no clock, no rating, no reopen. `src/views/Portal.jsx:3633`. Hit by: JA1, JA2.
- **records are modals on both sides** — the whole ticket, its conversation and its resolve button live inside `<Modal size="modalXl">` for the agent and `<Modal size="modalMd">` for the requester, against the settled records-are-pages rule. `src/views/Workspace.jsx:1541`, `src/views/Portal.jsx:3621`. Hit by: JA1, JA6. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
- **resolving writes one field** — no `resolvedAt`, no `resolvedById`, no resolution, no rating; 0 of 23 tickets carry any of the four. `src/views/Workspace.jsx:1563`. Hit by: JA1, JA6.
- **the verdict recomputes from updatedAt** — because `resolvedAt` does not exist, `slaFor` substitutes `updatedAt` as the met-at, so one later comment flips an on-time close to Missed. `src/views/Workspace.jsx:253`. Hit by: JA1, JA6.
- **the readiness strip has a third name on the work record** — the spec calls the five-count strip a "resolution strip" where the critique allows exactly two nouns, READINESS STRIP and THE GATE. `docs/design/specs/2026-08-23-workspace.md:274` against `docs/design/2026-08-23-critiques.md:22`. Hit by: JA6.
- **the answers badge counts references, not visible answers** — a customer clicks "2 answers" and one opens, or none; 14 external nodes overstate and 4 deliver nothing, 22 internal overstate and 7 deliver nothing. `src/views/Portal.jsx:170` against `:672`, rendered at `:2172`. Hit by: JA2, JA4.
- **the dead end is a single blue banner** — no body, no next step, nothing but Back, in authoring vocabulary shown to an end user: "No request form attached". `src/views/Portal.jsx:2697`. Hit by: JA4, JA5.
- **the drill applies no audience filter below the root** — what a reader is shown is whatever the form's roots contain, while the empty state one level down promises a filter that never runs. `src/views/Portal.jsx:1421`, copy at `:2206`. Hit by: JA1, JA4.
- **a missing audience is visible to everyone** — 15 of the 44 dead ends carry no `audience` key and `audienceMatch` returns true for a missing value, so they are one `productIds` edit away from a customer's screen. `src/views/Portal.jsx:178`. Hit by: JA4.
- **the editor defaults audience the other way** — the catalog control renders `node.audience || 'internal'` and the catalog filter agrees, so an author reviewing by Internal sees 191 items when only 154 declare it, while the runtime treats the same records as visible to everyone. `src/views/Catalog.jsx:869`, `:440`. Hit by: JA4.
- **no coverage or backlog record exists in Products** — `grep -n 'dead\|coverage\|backlog' src/views/Catalog.jsx` returns nothing, and the module's only readiness figure counts items with no knowledge (99), not dead ends (44); nothing joins ticket volume to a node, and 0 nodes carry an owner. `src/views/Catalog.jsx:151`. Hit by: JA3, JA4.
- **the dead-end count is printed without its scope** — 44 (authored, catalog-wide), 43 (Technology-class subtotal) and 47 (`/help` runtime, after the publish and audience filters) are each correct for their own scope, and no screen labels which one it is showing, so an owner reading two screens cannot tell whether the work grew. `docs/design/specs/2026-08-23-catalog.md:33`, `:129`, `:604`. Hit by: JA4. *(Classified `unbuilt`, not `defect` — the specs are right; the scope label is missing.)*
- **an external intake routes to an internal queue** — `sf-billing-question` is `audience: external` and points at Finance, whose own audience is internal and whose members are two internal staff; both seeded billing tickets sit in Customer Support instead, so the data contradicts the declaration. `src/store/seed/rules.js:92-101`. Hit by: JA4, JA5.
- **the enablement branch can be read and cannot be asked** — 8 items in 226 carry knowledge and no intake and 5 of the 8 are in Workplace & Facilities › Ways of working, the desk's own enablement branch; its escape hatch `cat-i-ways-not-listed` is the single Workplace & Facilities dead end, and its one sibling with an intake asks Finance to approve a spend when what you wanted was to raise a change. `src/views/Portal.jsx:2697`. Hit by: JA5.
- **reading is never recorded** — "Did this resolve your issue?" changes a frame and writes nothing: no `views`, no helpful count, no `LessonRecord`, so 8,489 helpful votes are a frozen seed constant and the deflection→training join has no upstream event. `src/views/Portal.jsx:865`. Hit by: JA1, JA4, JA5.
- **the portal cannot see an enrolment** — a learner four lessons into a certificate course and a customer thirteen days overdue on a free one both see the page a stranger sees. `src/views/Portal.jsx:791`. Hit by: JA4, JA5.
- **the Academy publishes draft atoms** — an unauthenticated visitor can read `kb-import-catalog` and `kb-webhook-setup` in full on the Academy path, while the help path filters both out. `src/views/Portal.jsx:791`, lessons rendered at `:3804`. Hit by: JA4.
- **the module quiz is not interactive** — the knowledge check renders as a plain `<div>` advertising its question count and pass mark, so a customer can never finish the certification the same surface offers. `src/views/Portal.jsx:3810`. Hit by: JA5.
- **a course can certify without the quiz** — `completeStep` computes finished from lessons alone and invents `score: 100`, so a free-sequenced course with `passingScore: 85` and `certificate: true` mints a certificate for someone who opened no quiz. `src/views/Learning.jsx:380`. Hit by: JA5.
- **atom prerequisites gate nothing** — 13 atoms declare a `prerequisiteIds` that no surface enforces; the only enforcement reads `course.lessonPrereqs`, a different field. `src/views/Learning.jsx:231`. Hit by: JA5.
- **an unauthenticated customer is offered the agent desk** — the receipt's second button navigates a signed-out visitor straight into the internal workspace. `src/views/Portal.jsx:2605`. Hit by: JA2.
- **the intake's confirmation promises a call to a number that does not exist** — `sf-mfa-reset` says an engineer will call the number on the requester's directory record, and no directory row carries a phone. `src/store/seed/people.js:73-80`, string at `src/store/seed/forms.js:119`. Hit by: JA1.
- **`fulfils` promises a seat and provisions nothing** — the MFA reset intake declares that it fulfils a Duo licence, and `fulfilmentLabel` prints a sentence from the agent's New-service-request modal only; nothing allocates a seat on a portal-raised ticket. `src/views/Workspace.jsx:2290`, declaration at `src/store/seed/forms.js:113`. Hit by: JA1.
- **the agent-created ticket lies about its source and can collide** — a record raised at the desk is written `source: 'portal'` and given a random four-digit key instead of `nextTicketKey`. `src/views/Workspace.jsx:2318`, `:2328`. Hit by: JA3.
- **the problem link is written on one side only** — attaching a ticket to a problem patches `problems.linkedTicketIds` and never `ticket.links`, so the back-link the Workspace draws is not there; the seed's 6-of-6 symmetry was hand-authored. `src/views/Problems.jsx:1295`. Hit by: JA6.
- **there is no attach control on a ticket** — the Workspace mutates tickets, tasks and approvals only, and its single outbound creation is `createLinkedTask`, so a pattern can only be named from the other module. `src/views/Workspace.jsx:1510`. Hit by: JA6.
- **an unhandled link type fails open into a ticket link** — an atom link or an asset link would draw with the ticket icon, the "Ticket" label and the rose accent, then navigate nowhere. Armed, not firing: 0 knowledge links and 0 asset links exist today. `src/views/Workspace.jsx:1341`. Hit by: JA6.
- **no portal screen exists anywhere in the design record** — the front door of two of the three products carries 2,282 submissions a month across its three busiest published forms, and its door, drill, address card, intake, receipt, my-requests and Academy are drawn in none of the 20 screens and specced in none of the 42. `docs/design/2026-08-23-mockups.md:13-26`, `:32-37`. Hit by: JA1, JA2, JA4, JA5.

---

## What this cluster asks the build for

### Exists — do not rebuild it

- The portal drill and its **answers-before-forms** ordering, which nothing in the portal can reorder — `src/views/Portal.jsx:2659-2672`.
- The **full address and identity write at submit** — `catalogItemId`, `subformId`, `serviceItemId`, `formId`, `answers`, requester or contact + org + `isExternal` — `src/views/Portal.jsx:891-921`.
- **Approval evaluation at intake**, with the attach/declare distinction between a subform's policy and a service item's — `src/views/Portal.jsx:986`.
- The **agent reply composer**: a public/internal visibility control with real placeholders that stamps `firstResponseAt` on the first public send — `src/views/Workspace.jsx:1389-1421`, `:1501-1507`. The blocking finding that "nobody ever writes to a customer" is wrong about the code; what is missing is the citation, not the composer.
- **SLA resolution by record → plan → internal, with the basis named on screen** — `src/views/Workspace.jsx:233-241`, `:286`.
- The **catalog → knowledge and course → knowledge reference graph**, 0 dangling in both directions, gated at `test/smoke.js:216` and `:303`. Rule 0 is already true in the data; every journey above leans on it.

### Specced but not built — cite the spec, build the screen

- **The Triage Bench** with the five-row derived strip and the `explain()` trace rail — `docs/design/specs/2026-08-23-workspace.md#1. Triage Bench`. The five counts are fixed at `docs/design/2026-08-23-critiques.md:22`.
- **The Work Record as a three-pane page** with the guidance column and the citation chip — `docs/design/specs/2026-08-23-workspace.md#4. The Work Record`, especially `:262` and `:272`, and the action row at `:267`. [Superseded on this point — noted 2026-11-28. The three-pane Work Record is superseded and the record stays a pop-up card (rule of 2026-08-25 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page."): "One card carries everything."]
- **Close and Verdict** — `resolvedAt`, clocks frozen against it, CSAT, a reopen window, and the requester's own reply control — `docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict`. Use *the gate*, not "resolution strip".
- **The address override with a required reason and an activity write** — `docs/design/specs/2026-08-23-workspace.md#1. Triage Bench`, and the annotation at `:82` naming the override composer as the audit substrate's first writer.
- **The pattern offer made from the record** rather than from another module — `docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict`, PANE 3.
- **Rule replay against real records** — `docs/design/specs/2026-08-23-config.md#4. Replay`, whose eight replay values at `:396` are all correct and should be used verbatim.
- **The Products readiness desk and its backlog** — `docs/design/specs/2026-08-23-catalog.md#01-class`, Readiness filter "Answerable (182) · Dead end (44)" at `:33`. Each spec figure is correct for its own scope; the missing piece is a scope label on the number.

### Not yet designed anywhere

- **The portal itself, all of it** — door, drill, address card, atom frame, intake, receipt, my requests, Academy. 2,282 submissions a month and not one drawn screen or written spec.
- **The requester-side ticket page as a page**, with a composer, the clock it was accepted under, a rating and a reopen window — today a `<Modal>` with a Close button.
- **A signed-in identity for the portal.** There is no session record anywhere and `requireSignIn` decorates a footer. Everything about audience, plan and manager resolution rests on this.
- **A per-node demand figure**, so a backlog can be ordered by submissions a month that hit the gap rather than alphabetically (`docs/archive/decisions-2026-08-16-to-2026-08-27.md:578-586`).
- **The classification and override audit record** — `ticket.classification[]` or an `activity` row with a writer.
- **`LessonRecord{ knowledgeId, source: 'deflection' }`** — W9.3, with an upstream event to build it from.

### W12.7 dependencies these journeys assume

`NodeCard` (the runtime address card in JA3 and JA6), `ReadinessStrip` (the derived strip in JA3, the gate in JA6), `TraceRail` (JA3), `AttachDrawer` (JA6's atom and problem attach), `DeltaPanel` (JA6's resolve consequence). **0 of the 6 exist in `src/ds`** — the single grep hit is a private portal tile, `function NodeCard({ node, onPick })` at `src/views/Portal.jsx:2078`. These journeys may assume them; W12.7 owns building them, with one spelling each.
