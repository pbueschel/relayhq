# Journeys — Cluster F, Configuration and automation

*2026-08-23. Business Rules and Automations: the desk, the routing, the draft, the replay, the
publish, the run log and the rollback. Written against the seed and the shipped views. Every count
below was re-derived today; every `file:line` was opened with `sed -n 'Np'`.* **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** (1) findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27). (2) findings that the `class` and `category` tiers do not exist: `plan.md` W12.1 was withdrawn on 2026-11-27 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

---

## What this cluster proves

**Configuration resolves perfectly as data and executes nowhere.** Four joins carry a real
reference and 0 dangle: `subform.routing.queueId` → `queue.id` (38 of 38), `subform.approvalPolicyId`
→ policy (17 of 38), `rule.actions[].automationId` → automation (4 refs), and
`node.config.curriculumId` → `cur-support-agent`. Not one of them runs. `runRules`
(`src/views/BusinessRules.jsx:204`) has exactly one caller in the whole repo — the tester's
`useMemo` at `:1879` — and `planRun` (`src/views/Automations.jsx:640`) reads `automation.sample`,
never the store. The three ticket-create paths (`src/views/Portal.jsx:922`,
`src/views/Workspace.jsx:2222`, `:2316`) call neither. Replaying the 9 enabled `on_create` rules
over the 23 seeded tickets, **9 tickets change**: 2 queue, 3 priority, 3 labels, **4 assignee**,
1 approval, 2 tasks, 9 notifications, 1 automation run.

**The three joins `CLUSTERS.md` asks this cluster to LEAVE by are all missing, and each is missing a
named field.** Business Rules → Workspace has no execution record — `runRules` returns a pure
in-memory `{ results, outcome }` and writes nothing, so no ticket can say which rule gave it its
queue. Automations → Assets has no picker — `assetRef` is declared free text at
`src/views/Automations.jsx:332` and `buildLookup.options` (`:594-603`) resolves queues, people,
policies, courses, curricula and subforms with no `assets` source, while `Assets.jsx` has **0**
`addTo(`/`removeFrom(` calls to receive with. Business Rules → Library has no field at all —
`FIELDS` is 28 fields in 5 groups (`src/lib/conditions.js:90-138`) and none touches a person's job
function, a course, a curriculum or an enrolment; `ACTION_TYPES` is 8 actions
(`src/views/BusinessRules.jsx:82-91`) and none enrols anybody.

**The headline finding is that the substrate for the settled lifecycle does not exist.** 0 of the 23
configuration records — 12 rules + 7 approval policies + 4 SLA policies — carry `version`, `status`,
`ownerId`, `audience`, `createdAt` or `updatedAt`. Rule keys are exactly `id, name, description,
enabled, trigger, conditions, actions` (`src/store/seed/rules.js:124-142`); policy keys are `id,
name, description, enabled, onReject, appliesWhen, stages`. Meanwhile **38 of 38 subforms carry
`ownerId`, `updatedAt` AND `audience`** (`src/store/seed/forms.js:516-521`) and 5 of 5 automations
carry owner, audience and timestamps. Two halves of one lifecycle, authored to two standards, inside
one module. There is nothing to draft from, nothing to promote, and nothing to roll back to:
`grep -n version src/views/BusinessRules.jsx src/views/Automations.jsx` returns **0 lines**, and
`grep -rn "rollback\|revert\|Revert\|Roll back" src/` returns **12 lines across 5 files, every one of
them seed prose or a comment** — 0 in any view's logic.

**One executor in the configuration layer does touch a real record, and this cluster credits it.**
`src/views/Portal.jsx:931-950` resolves the policy a subform attaches or a service item declares and
calls `startApproval` (`src/lib/approvals.js:160`), which freezes resolved approvers onto the
instance. It is the only place a configuration record changes the world.

---

## Coverage

| Module | Entered by | Left by | Note |
|---|---|---|---|
| `Business Rules` | JF1, JF2, JF3, JF4, JF5 | JF1 (→ Products), JF2 (→ Products), JF3 (→ Workspace), JF4 (→ Automations), JF5 (→ Products, → Workspace, → Library) | Every crossing carries a real record and **none carries a navigation**. The module's only out-of-module `navigate(` is `navigate('catalog')` at `src/views/BusinessRules.jsx:800`, inside an EmptyState that 199 routing rows make unreachable |
| `Automations` | JF4, JF6 | JF4 (→ Library), JF6 (→ Workspace **no record**, → Assets) | All 5 `navigate(` calls in `src/views/Automations.jsx` (`:982`, `:1086`, `:1141`, `:1361`, `:1459`) target `automations` itself. The module has **zero** out-of-module navigations |
| `Workspace` | JF1, JF3, JF4, JF5, JF6 | JF1 (→ Business Rules), JF3 (→ Business Rules, **no record**), JF4 (→ Business Rules), JF6 (→ Automations, **no record**) | `LINK_META` (`src/views/Workspace.jsx:107-113`) has entries for problem, change, ticket, approval and task and **none for a queue, a rule, a policy or an automation** — every crossing out of the Workspace toward configuration is by sidebar |
| `Products` | JF1, JF2, JF5 | JF1 (→ Workspace), JF2 (→ Business Rules) | |
| `Library` | JF4, JF5 | JF4 (→ Workspace), JF5 (→ Business Rules, **no record**) | |
| `Assets` | JF6 | JF6 (→ Workspace, **no record**) | All 18 `navigate(` calls in `src/views/Assets.jsx` target `assets`. Entered once on purpose: cluster C owns the estate. JF6 names `ctr-salesforce` and `lic-adobe-cc` and stops short of the renewal decision |

`Portal`, `Problems`, `Changes`, `Projects` and `Studio` are not entered by this cluster. A, B, G
and D own them. The Portal → Business Rules approval join is credited in **## Joins** without a
journey step, because cluster A owns the drill.

---

## Conventions, corrections and measurements used below

**SCREEN.** **Zero of the 20 drawn screens is a configuration screen** —
`docs/design/2026-08-23-mockups.md:13-26` is Products, Workspace, Calendar, Projects and
Library/Studio, and `:32-37` is the catalog build lifecycle. All six of this cluster's screens are
spec-only, so every Business Rules and Automations step below cites
`docs/design/specs/2026-08-23-config.md#<name>` or the literal word `NONE`. **No step in this file
cites a drawn screen number for a configuration surface.** Products steps cite
`docs/design/specs/2026-08-23-catalog.md#04-routing` (drawn as Screen 18); Workspace steps cite
`docs/design/specs/2026-08-23-workspace.md`; Library steps cite
`docs/design/specs/2026-08-23-library.md`; Assets steps cite `docs/design/specs/2026-08-23-assets.md`.
Four steps read `SCREEN NONE`, all of them the **automation canvas**: it is the one configuration
surface that ships (`src/views/Automations.jsx:1148`) and appears in none of the 20 drawn screens and
none of the 42 specs. The nearest spec is `docs/design/specs/2026-08-23-config.md#3`, whose fourth
record body is `nodes + connections` — a pane inside a card, not the canvas as it exists.

**Module names.** `Business Rules` = `src/views/BusinessRules.jsx`; `Automations` =
`src/views/Automations.jsx`; `Products` = `src/views/Catalog.jsx` + `Forms.jsx` +
`ServiceCatalog.jsx`; `Workspace` absorbs `src/views/Approvals.jsx` as a lens (W12.6); `Library` =
the reader side of `Knowledge.jsx` + `Learning.jsx`. The specs call the merged module
`Configuration`; the journeys below use the contract's name, `Business Rules`, and note the rename
once here.

**Personas, verified against `src/store/seed/people.js`.** Alex Rivera `usr-admin` — Service
Operations Lead · Operations · `admin` · `service-ops` · loc-chi · **no manager** · also
`CURRENT_USER`. Emma Williams `usr-emma` — IT Manager · IT · `agent` · `it-support` · loc-chi ·
manager `usr-admin`. Lisa Park `usr-lisa` — **Support Team Lead** · Support · `agent` ·
`support-agent` · loc-aus · manager `usr-admin` (the playbook's "employee requester" is wrong). Sam
Whitfield `usr-sam` — **Support Agent (new)** · Support · `agent` · `support-agent` · loc-aus ·
manager `usr-lisa`.

### Numbers used verbatim from `00-reconciled.md`

267 catalog nodes = 6 product + 35 subcategory + 226 item + **0 class + 0 category**; 52 items reach
no intake; **44 dead ends**; 38 subforms at runtime (18 `SUBFORMS` + 20 `SERVICE_SUBFORMS`), **38 of
38 routed**; 12 rules — **9 `on_create` · 2 `scheduled` · 1 `on_status_change`, 11 enabled**; 8
queues · 7 approval policies · 4 SLA policies · 5 automations · 11 automation runs; 23 tickets (11
external / 12 internal), 18 carrying `catalogItemId`, **0 with `formId`**; 6 breaching at the app
clock; 37 enrolments; 31 atoms, 29 dual-purpose, 0 orphans; `setInterval` in `src/` = **0**; 0 of 6
W12.7 shared DS components exist; replay over the 23 tickets = **9 match · 2 queue · 3 priority ·
3 labels · 1 approval · 2 tasks · 9 notifications · 1 automation run**
(`docs/design/specs/2026-08-23-config.md:396`, correct in all eight values).

### Measured fresh for this cluster, with the command

All by importing the seed modules under `bun` with absolute paths; the `@/` alias does not resolve
under `bun -e`, so views were read with `grep` and `sed`.

1. **The replay reassigns 4 tickets to a different person, and the settled Replay screen does not
   show it.** Replicating `runRules` with the real `evaluate()` from `src/lib/conditions.js` over all
   23 tickets: TKT-4801 (Alex Rivera → Lisa Park), TKT-4804 (Priya Raman → Lisa Park), TKT-4807
   (Alex Rivera → Lisa Park), TKT-4809 (Alex Rivera → Lisa Park). The six Stat tiles at
   `docs/design/specs/2026-08-23-config.md:324` show records, queue, priority, labels, approvals and
   notifications — **assignee, tasks and automation runs are omitted from the tile row**.
2. **0 of the 23 seeded tickets carry an `answers` key at all** — the key is absent, not empty.
   `TICKETS.filter(t=>'answers' in t).length` → **0**. (The predicate
   `!Object.keys(t.answers||{}).length` also returns 23, but it proves absence, not emptiness — the
   only `answers` objects in `service.js` are on APPROVALS, as `approval.context.answers`, at
   `src/store/seed/service.js:1543`, `:1618`, `:1690`, `:1732`.) So `rule-high-value-software`
   (`answers.amount gt 500`, `src/store/seed/rules.js:202`) and `rule-admin-access-review`
   (`answers.accessLevel is_one_of [write, admin]`, `:228`) — **2 of the 9 enabled `on_create` rules,
   carrying 3 of the 5 `start_approval` actions in the product** — can never fire in a replay against
   real records. TKT-4814 is literally *Request: 8 Figma Enterprise seats for the design systems work*
   at $6,400 annual, and its answers object is empty.
3. **5 of the 22 subform-carrying tickets sit in a queue their own intake does not route to.**
   TKT-4801 (`sf-storefront-bug` → Customer Support, ticket in Engineering Escalations), TKT-4803
   (Finance → Support), TKT-4806 (Engineering → Support), TKT-4807 (Engineering → Support), TKT-4810
   (Finance → Support). 17 agree; TKT-4819 carries no subform. `RoutingTab`
   (`src/views/BusinessRules.jsx:738`) never reads a ticket, so nothing counts it.
4. **0 of 23 configuration records carry `version`, `status`, `ownerId`, `audience`, `createdAt` or
   `updatedAt`; 8 of 8 queues carry `audience` and `inbox` and 0 of 8 carry `ownerId`.** Predicate
   over `RULES`, `APPROVAL_POLICIES`, `SLA_POLICIES`, `QUEUES`.
5. **`queue-general` receives 0 of 199 catalog routing rows, 0 of 23 service items and 0 of 10 rule
   `assign_queue` actions**, and holds exactly 1 of 23 tickets. Routes per destination: IT Support 88
   · Procurement 31 · Facilities 28 · Engineering Escalations 18 · Customer Support 15 · Finance 11 ·
   People Ops 8 · **General 0**.
6. **62 of 187 escalation-target × requester pairs resolve to nobody, and 16 of 221 stage × requester
   pairs do** — both re-derived here by running the real `resolveApprovers` across 13 stages (11
   carrying `escalateTo`) × the 17-person directory. The 62 are exactly four stages:
   `stg-500-manager` 14, `stg-5000-manager` 14, `stg-hire-manager` 17, `stg-off-manager` 17. The 16
   are four `{kind:'manager'}` opening stages failing for the four directory rows with no
   `managerId`: Alex Rivera, Robert Smith, David Wong, Jennifer Lopez. **`00-reconciled.md` lists
   both as unverified; they are now verified exactly.**
7. **Exactly 1 of 14 software licences renews inside 60 days of 2026-08-23** — `lic-adobe-cc` at 47
   days (2026-10-09); the next is `lic-salesforce` at 69. **0 of 14 software assets carry a `cost`
   key** (they carry `costPerSeat`), so `ren-filter`'s two rows
   (`src/store/seed/automations.js:369-370`) match **zero** — against a `demo` pin of `items: 7` at
   `:374`.
8. **20 of 28 node types are used by the 5 workflows; 8 are used by nothing** — including
   `trigger.assetRenewalDue` (`src/views/Automations.jsx:138`), `trigger.courseCompleted` (`:149`)
   and `action.updateAsset` (`:326`). **38 of 38 executable nodes carry a `demo` pin**; **0 of 75
   seeded run steps carry an `output` key.**
9. **4 of 17 directory people carry `jobFunction: support-agent` and all four already hold 5
   `cur-support-agent` enrolments each** (20 in total, 15 assigned by `usr-lisa`). A placement rule
   matches 4 and places 0.
10. **`requester.department` and `jobFunction` are not interchangeable in this directory.**
    Department Operations holds 3 people carrying 3 different job functions (Alex Rivera
    `service-ops`, James Brown `procurement`, Linda Martinez `facilities`). They happen to coincide
    for Support (4 = 4) and IT (1 = 1), which is what makes the substitution look safe.
11. **5 of 12 rules contain a nested condition group**, not 3.

### Corrections this cluster reports

1. **`CLUSTERS.md:173` and `plan.md:163` both say "All 12 rules are `on_create`" — false.**
   Measured 9 `on_create` · 2 `scheduled` · 1 `on_status_change`, 11 enabled. The correction makes
   the finding worse: `grep -rn setInterval src/` → **0**, so `rule-sla-at-risk` and
   `rule-auto-close-resolved` cannot fire even in principle, and there is no status-change hook
   anywhere for `rule-offboarding-revoke`. `docs/design/2026-08-23-lifecycle-plans.md:305` already
   caught this and is right.
2. **`docs/design/2026-08-23-lifecycle-plans.md:314` is wrong about the billing contradiction, and
   the truth is stronger.** It says *"the seed silently ships the Finance answer"*. Measured: **both**
   seeded tickets on `sf-billing-question` sit in `queue-support`, the RULE's destination —
   TKT-4803 (`src/store/seed/service.js:106`) and TKT-4810 (`:322`) — while the intake routes
   `queue-finance` (`src/store/seed/forms.js:517`). A rule that has never executed has already
   decided where every seeded billing question lives.
3. **`docs/design/specs/2026-08-23-config.md:259` is wrong on the placement math.** It reads
   *"matches Lisa Park, Devon Okafor, Nadia Haddad, Sam Whitfield · 1 already enrolled"*. Measured:
   **all 4 already hold enrolments** against `cur-support-agent`.
4. **`docs/design/2026-08-23-lifecycle-plans.md:315` cites `settings.businessHours` at
   `src/store/seed/index.js:71`; the key is at `:77`.**
5. **`docs/design/2026-08-23-lifecycle-plans.md:304` says 8 tickets match / 1 label / 6
   notifications.** Measured 9 / 3 / 9, matching `docs/design/specs/2026-08-23-config.md:396` in all
   eight values.
6. **`docs/design/specs/2026-08-23-config.md:220` and `:225` say "29 records" and "Rule 13".**
   Measured **28 records** (12 rules + 7 approval policies + 4 SLA policies + 5 automations) and
   **12 rules**. Already flagged in `00-reconciled.md` defect 1 and still unfixed.
7. **`docs/design/2026-08-23-lifecycle-plans.md:307` cites the outcome panel at
   `BusinessRules.jsx:2171`; the Approvals-started list is at `:2172-2174`** (`:2171` is the Labels
   list). The claim itself holds: the panel prints `labelIn(options.policies, ap.policyId, …)` and
   stops.
8. **The rollback grep is narrower than the cluster plan claimed.**
   `grep -rn "rollback\|revert\|Revert\|Roll back" src/` → 12 lines across 5 files:
   `src/views/Portal.jsx:2703` (a code comment) and 11 lines of seed prose in `service.js`,
   `learning.js`, `activity.js` and `knowledge.js`. **Zero in `Changes.jsx` or `Approvals.jsx`.** The
   product's only "This action cannot be undone" is the delete confirm at `src/ds/overlays.jsx:119`.

---

### JF1 — Stand up a new desk and bind an intake to it

```
JOURNEY: Give agent how-to questions a desk of their own, and point an intake at it
PERSONA: Alex Rivera · Service Operations Lead · Operations, Northwind Systems · employee, role
         `admin` · jobFunction `service-ops` · loc-chi · no manager on record · also CURRENT_USER
         (src/store/seed/people.js, DIRECTORY row 1)
TRIGGER: TKT-4819 "Where do I find the macro library for refund replies?" (src/store/seed/service.js:598)
         is the one ticket sitting in queue-general. Sam Whitfield raised it by chat in his second
         week; it carries labels how-to / deflectable / unrouted, `subformId: null` and
         `catalogItemId: null`, and Alex closed it himself.

STEP 1
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#1. Desk Readiness
  DOES     "Sam's question landed in General because nothing owns it. Show me every desk and what
           actually reaches it."
  SYSTEM   Derives, per queue, the intakes whose `routing.queueId` names it and the catalog routing
           rows those intakes fan out to. Writes nothing.
  SEES     Eight desks. General — both · help@northwind.example · Alex Rivera, Lisa Park, Emma
           Williams · `0 intakes · 0 routes` · amber chip `holds TKT-4819, labelled unrouted`. IT
           Support `7 intakes · 88 routes`. Facilities `1 intake · 28 routes`.
  BREAKS   No desk names a person accountable for it. Queue keys are `id, name, description, hue,
           isDefault, audience, inbox, memberIds` (`src/store/seed/rules.js:32-40`) — 0 of 8 carry
           `ownerId`, so the column the readiness matrix would sort by cannot be computed.
  BREAKS   The readiness matrix does not exist. `grep -rnE 'NodeCard|ReadinessStrip|AttachDrawer|
           SelectionBar|DeltaPanel|TraceRail' src/` returns exactly one hit — the private portal
           tile at `src/views/Portal.jsx:2078`. Alex reads the shipped Queues tab instead, which
           renders the same eight desks with none of the five derived counts (W12.7, unchecked).

STEP 2
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#1. Desk Readiness
  DOES     "New desk: Agent Enablement. Internal. Lisa, Nadia and me."
  SYSTEM   Writes a queue record with `id, name, description, hue, isDefault: false, audience:
           'internal', inbox, memberIds`. Memberships go from 22 to 25.
  SEES     A ninth row, rail in its own hue, `internal`, three avatars, `0 intakes · 0 routes`.
  BREAKS   The desk is live the instant Save is pressed. `src/views/BusinessRules.jsx:452` is
           `patchIn('queues', draft.id, draft)` on the live collection — there is no draft state and
           no version, so there is no moment where the desk exists and is not yet answerable.
  BREAKS   Four of the seventeen people in the directory sit in no queue at all — Robert Smith,
           David Wong, Sarah Johnson, Tom Alvarez (measured over `QUEUES[].memberIds` against
           `DIRECTORY`). The member picker offers all 17 and says nothing about which of them are
           currently reachable through any desk.

STEP 3
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#2. Routing Coverage
  DOES     "Which intake should point here? Show me the small ones."
  SYSTEM   Runs `deriveRouting(catalog, subforms)` (`src/views/BusinessRules.jsx:248-277`): walks the
           catalog tree, emits one row per item × subform. Produces **199 rows carrying 18 distinct
           intakes**, collapsed on this screen to 18, sorted by fan-out.
  SEES     `Report a facilities issue — 28 catalog items → Facilities`. At the bottom,
           `Reset multi-factor authentication — 1 catalog item → IT Support · internal`, the
           smallest intake in the tree. General reads `0`.
  BREAKS   No routing row opens anything. `RoutingRow` (`src/views/BusinessRules.jsx:856-889`) is a
           plain Card with no `onClick` and no `navigate`. Alex reads 199 rows in the shipped tab and
           cannot act on one of them.
  BREAKS   The row's address is three tiers, not five. `RoutingRow` prints `row.path` from the raw
           catalog walk, and `CHILD_TYPE = { product:'subcategory', subcategory:'item' }`
           (`src/views/Catalog.jsx:49`) makes `class` and `category` unrenderable. Every address in
           `docs/design/specs/2026-08-23-config.md#2` opens with a tier that does not exist in data
           (W12.1). [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
HAND-OFF  Business Rules → Products, carried by `subform.routing.queueId` → `queue.id`
          (38 of 38 subforms, 0 dangling; `src/store/seed/forms.js:517`, guarded by
          `test/smoke.js`). Business Rules can display all 199 routing rows and can change none of
          them: the only editor for that field in the entire product is the destination Select at
          `src/views/Forms.jsx:1123-1130`. **No navigation carries the crossing** — the module's
          single out-of-module `navigate(` is `navigate('catalog')` at
          `src/views/BusinessRules.jsx:800`, inside an EmptyState that 199 rows make unreachable.
          Alex uses the sidebar.

STEP 4
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing (drawn as Screen 18,
           docs/design/2026-08-23-mockups.md:35)
  DOES     "Point Reset multi-factor authentication at Agent Enablement instead of IT Support."
  SYSTEM   `onPatch({ routing: { queueId: 'queue-enablement' } })` from the Delivery pane
           (`src/views/Forms.jsx:1129`), through
           `patch = (p) => patchIn('subforms', subform.id, { ...p, updatedAt: nowISO() })`
           (`src/views/Forms.jsx:871`). The store is written on the change event.
  SEES     Destination reads `Agent Enablement`. Owner Emma Williams. Audience internal.
           `27 submissions in 30 days` (`src/store/seed/forms.js:122`).
  BREAKS   The intake goes live the instant it is touched. `src/views/Forms.jsx:871` writes on every
           keystroke and every select change, so the next real submission of `sf-mfa-reset` lands on
           the new desk with no draft, no version and no moment where Alex could have looked at what
           changes before it changed (plan.md W9.10).
  BREAKS   Alex cannot see who else this affects before committing. `sf-mfa-reset` is bound to 1
           catalog item, but `sf-request-access` is bound to 22 and `sf-facilities-issue` to 28 —
           and the Delivery pane shows none of it. The fan-out exists only on the Routing tab he
           just left, in another module, with no link back.
  BREAKS   The preview button lies. `src/views/Forms.jsx:927` calls
           `navigate('portal', null, null, {…})` and `src/views/Portal.jsx:533` reads `r.sub` only —
           `route.params` is read by nothing in `src/views/` or `src/components/`. Previewing
           `sf-mfa-reset` opens the default Employee Help Centre with no indication the preview
           failed.
HAND-OFF  Products → Workspace, carried by `ticket.queueId`, written at submit from
          `svc?.fulfilmentQueueId || intake.routing?.queueId || defaultQueue`
          (`src/views/Portal.jsx:883-885`). 23 of 23 seeded tickets carry a resolving `queueId`.

STEP 5
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     "Next MFA reset that comes in — does it land on the new desk?"
  SYSTEM   `submit()` (`src/views/Portal.jsx:869`) derives the queue from the intake at `:883-885`,
           derives the priority from the answers (`derivePriority(answers)`, `:897`), writes the
           full address — `subformId`, `catalogItemId`, `serviceItemId`, `formId`, `answers` — and
           writes `slaPolicyId: null` (`:917`).
  SEES     The ticket in Agent Enablement. Priority derived from the answers. Queue: Agent
           Enablement.
  BREAKS   The queue came from the form, not from a rule. `runRules`
           (`src/views/BusinessRules.jsx:204`) has one caller, the tester's `useMemo` at `:1879`;
           `src/views/Portal.jsx:922` writes the ticket and never calls it. Alex has just configured
           a routing decision on a surface that has an executor, using a mechanism that does not.
  BREAKS   No clock is stamped. `src/views/Portal.jsx:917` writes `slaPolicyId: null` on every portal
           submission, so which policy applies is re-resolved on every render by `slaFor`
           (`src/views/Workspace.jsx:228-242`) from the record, then the org plan, then internal.
           The new desk's first-response target is never recorded on the record it applies to.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "And the one that started this — put TKT-4819 on the new desk, so the reporting shows
           what the desk is for."
  SYSTEM   Patches `ticket.queueId`. Nothing else changes.
  SEES     TKT-4819 in Agent Enablement, still `resolved`, still labelled `unrouted`.
  BREAKS   The ticket cannot join the intake that would now route it. TKT-4819 carries
           `subformId: null` and `catalogItemId: null` (`src/store/seed/service.js:609-610`) and
           `source: 'chat'`, so nothing links it to `sf-mfa-reset` or to any address. The `unrouted`
           label is hand-seeded prose, not a derived state.
  BREAKS   The catch-all can never be observed working. `src/views/Portal.jsx:1011` writes
           `fellBack: !routed`, and because 38 of 38 subforms and 23 of 23 service items route
           successfully, `fellBack` is **always false** — so the receipt copy at
           `src/views/Portal.jsx:3295` ("Requests from here land in the General queue") is
           unreachable by submitting anything.
HAND-OFF  Workspace → Business Rules, carried by `ticket.queueId` → `queue.id` — the same field, read
          back. It resolves, and nothing renders the reverse: `LINK_META`
          (`src/views/Workspace.jsx:107-113`) has entries for problem, change, ticket, approval and
          task and **none for a queue, a rule or a policy**, so no ticket links to the desk that owns
          it. Alex uses the sidebar.

STEP 7
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#1. Desk Readiness
  DOES     "Retire the old routing. Delete the desk nobody uses."
  SYSTEM   Opens the delete confirm, which names a cascade.
  SEES     A modal reading, verbatim: "Request forms pointing at this queue will fall back to
           General, and rules that assign it will stop routing."
  BREAKS   The confirm promises a cascade the handler does not perform.
           `src/views/BusinessRules.jsx:551` sets that `cascadeNote`; the handler at `:553` is a
           bare `removeFrom('queues', deleting.id)`, and `removeFrom`
           (`src/store/store.js:168-170`) is a filter with no cascade. The subforms keep a dead
           `routing.queueId`.
  BREAKS   After the delete the routing row lies twice. `src/views/BusinessRules.jsx:882` renders
           `{queue?.name || 'General'}` so the row claims General, while `fallback`
           (`:860`) stays `false` because `row.queueId` is still set — which suppresses the amber
           "fallback" chip AND keeps the header's unrouted counter (`:759`) at 0. Alex sees a clean
           board over a broken reference.

ENDS      A ninth desk exists with three named members and one intake pointing at it, and the next
          submission of `Reset multi-factor authentication` arrives there. Alex knows it worked
          because the ticket is in the list. He cannot show anyone the desk's owner, its version,
          or when it changed — none of those fields exists on a queue.
```

---

### JF2 — Read routing coverage and settle the one contradiction

```
JOURNEY: Find out whether any rule sends work somewhere its own form does not, and settle it
PERSONA: Emma Williams · IT Manager · IT, Northwind Systems · employee, role `agent` · jobFunction
         `it-support` · loc-chi · manager Alex Rivera `usr-admin` (src/store/seed/people.js). She is
         `ownerId` on 7 of the 18 catalog-reachable intakes, all routing to queue-it, and a member of
         queue-it and queue-general.
TRIGGER: A billing ticket landed on Emma's desk last week that Finance thought they owned. She wants
         one question answered: is any rule overriding an intake's own destination?

STEP 1
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#2. Routing Coverage
  DOES     "Show me every intake once, with where it goes and how much of the catalog reaches it."
  SYSTEM   `deriveRouting` (`src/views/BusinessRules.jsx:248`) walks the catalog and emits **199
           rows**; the screen collapses them to **18 distinct intakes** and sorts by fan-out.
  SEES     `sf-facilities-issue 28 → Facilities` · `sf-request-access 22 → IT Support` ·
           `sf-laptop-repair 19 → IT Support` · `sf-integration-help 17 → Engineering Escalations` ·
           … · `sf-mfa-reset 1 → IT Support` · `sf-feature-request 1 → Engineering Escalations`.
           `0 unrouted`.
  BREAKS   The shipped tab renders all 199 rows, not 18. `sf-facilities-issue` appears 28 times and
           `sf-request-access` 22 times, one row per catalog item × subform
           (`src/views/BusinessRules.jsx:248-277`). Emma reads the same fact twenty-eight times to
           learn it once.
  BREAKS   `unrouted` (`src/views/BusinessRules.jsx:759`) counts rows with no `queueId`. Measured: 0
           of 199, permanently, because 38 of 38 subforms declare a destination. The counter the
           header leads with can never be anything but zero.

STEP 2
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#2. Routing Coverage
  DOES     "Filter to conflicts."
  SYSTEM   Compares each intake's `routing.queueId` against every enabled rule's `assign_queue`
           action, keyed on the rule conditions that name a `subformId`. **6 rules key on a subform;
           1 disagrees with its form.**
  SEES     One row, red rail, expanded inline:
           `Form routes    → Finance` with `sf-billing-question`
           `Rule assigns   → Customer Support` with `rule-billing-autolabel · runs 7th of 12`
           and the rule's own quoted reasoning: "Support keeps the ticket — Finance just needs to
           see it."
  BREAKS   The conflict is invisible in the shipped product. `RoutingTab`
           (`src/views/BusinessRules.jsx:738`) derives its table from the catalog and the subforms
           only; it never reads a rule's `assign_queue` action and never reads a ticket. Emma cannot
           get this answer from any screen that exists.
  BREAKS   Nothing counts the wider disagreement either. **5 of the 22 subform-carrying tickets sit
           in a queue their own intake does not route to** — TKT-4801, TKT-4803, TKT-4806, TKT-4807,
           TKT-4810 (measured against `subform.routing.queueId` from `src/store/seed/forms.js`). The
           Routing tab reads no tickets, so 17 agreements and 5 contradictions render identically:
           not at all.

STEP 3
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     "Open the rule. Who owns it, and when did it last change?"
  SYSTEM   Loads `rule-billing-autolabel` (`src/store/seed/rules.js:270`): 6 condition rows in a
           nested `any` group under `requester.isExternal is_true` (`:279-291`), 3 actions —
           `add_label billing` (`:292`), `assign_queue queue-support` (`:293`), `notify usr-michael`
           (`:294`).
  SEES     Name, description, trigger `on_create`, `runs 7th of 12`, 6 conditions, 3 actions. Owner:
           empty. Audience: empty. State: empty.
  BREAKS   The card cannot answer either question. Rule keys are exactly `id, name, description,
           enabled, trigger, conditions, actions` (`src/store/seed/rules.js:124-142`) — 0 of 12 rules
           carry `ownerId`, `audience`, `version`, `status`, `createdAt` or `updatedAt`, while the
           intake three panes away carries `ownerId: usr-michael` and
           `updatedAt: '2026-08-10T14:25:00'` (`src/store/seed/forms.js:520-521`). One lifecycle,
           two standards, one module.
  BREAKS   The External column of the settled readiness matrix cannot be computed at all. 8 of 8
           queues carry `audience` and 0 of 23 configuration records do, so rows 3–5 of the matrix at
           `docs/design/specs/2026-08-23-config.md#1` render an em-dash in all three audience columns.

STEP 4
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Replay it against the billing tickets we actually have."
  SYSTEM   Runs the 9 enabled `on_create` rules in array order over the 23 seeded tickets. The rule
           matches TKT-4803 and TKT-4810.
  SEES     TKT-4803 `Duplicate charge on August invoice INV-20418` — Beatriz Salas · Parkway
           Logistics · Business — `1 notification → Michael Garcia`, **no queue change**. TKT-4810
           `Trial ended but I was charged for 12 seats` — Cole Brennan · Fernbrook Studios · Starter
           — `1 notification → Michael Garcia`, **no queue change**.
  BREAKS   The demo's history already contradicts the demo's configuration, and nothing says so.
           Both tickets sit in `queue-support` (`src/store/seed/service.js:106`, `:322`) — the
           **rule's** destination — while `sf-billing-question` routes `queue-finance`
           (`src/store/seed/forms.js:517`). A rule that has never executed has already decided where
           every seeded billing question lives, which is why the replay shows no queue change on
           either. `docs/design/2026-08-23-lifecycle-plans.md:314` states the opposite — "the seed
           silently ships the Finance answer" — and is wrong on the seed.
HAND-OFF  Business Rules → Products, carried by `rule.conditions[].value` holding a subform id:
          `{ field: 'ticket.subformId', op: 'is', value: SF.BILLING_QUESTION }`
          (`src/store/seed/rules.js:282`). The reference resolves; no view on either side counts its
          disagreement with `subform.routing.queueId`. **No navigation carries it** — Emma leaves via
          the sidebar.

STEP 5
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     "Michael owns this intake. Finance is what he set. Which of the two is the answer?"
  SYSTEM   Opens `sf-billing-question` — audience `external`, destination `Finance`, owner Michael
           Garcia, `68 submissions in 30 days` (`src/store/seed/forms.js:522`), 7 catalog items
           reaching it.
  SEES     Destination `Finance`. Approval policy: none. Owner Michael Garcia. Updated 10 Aug 14:25.
  BREAKS   The rule half of this decision has no author and no date. The rule editor patches on Save
           (`src/views/BusinessRules.jsx:945`) and the intake patches on keystroke
           (`src/views/Forms.jsx:871`); neither writes an author, and only the intake writes a
           timestamp. "Who changed the answer, and when" is answerable for one side of the conflict
           and not the other.
  BREAKS   The 7 addresses that reach this intake are not shown here. `Delivery`
           (`src/views/Forms.jsx:1114-1131`) renders a destination select and an approval select and
           nothing about the catalog. Emma is choosing a destination for 7 catalog items and 68
           submissions a month with neither number in view.

STEP 6
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     "Support keeps it. Change the form to Customer Support and take the rule's assign_queue
           out." She changes the form.
  SYSTEM   Writes `subform.routing.queueId = 'queue-support'` and `updatedAt` through
           `src/views/Forms.jsx:871`.
  SEES     Destination reads `Customer Support`. Updated: now.
  BREAKS   No delta is rendered and no version is promoted. The change is live for the next of 68
           monthly submissions the moment the select fires, and the two options the settled screen
           offers — `Keep Finance · remove the assign_queue action` and `Keep Customer Support ·
           change the form's routing` — exist on neither surface as a commit.
  BREAKS   Emma can change one half and forget the other. Removing the rule's `assign_queue` action
           happens in a different module, through a different write model, with no link and no
           reminder from here.
HAND-OFF  Products → Business Rules, carried by `subform.routing.queueId` → `queue.id`. The Routing
          tab's derived table changes underneath the next reader with no record of who decided.

STEP 7
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#2. Routing Coverage
  DOES     "Check the conflict is gone, then look at what still has no intake at all."
  SYSTEM   Re-derives the 199 rows. The conflict count falls to 0. The coverage pane counts catalog
           items with no `subformIds`.
  SEES     `Conflict — Contradicted by a rule 0 · Clean 18`. Coverage: `226 catalog items · 174
           reach an intake · 52 reach none`, broken down as Applications & Software 26 · Microsoft
           365 15 · Workplace & Facilities 6 · Network & Security 5.
  BREAKS   The 52 cannot be ordered by demand. **0 of 23 seeded tickets carry a `formId`** and 0
           carry a `serviceItemId`, so no submission records which portal it came from and the
           backlog cannot be ordered by "submissions a month that hit the gap"
           (`docs/decisions.md`, 2026-08-23: not alphabetically). The intakes *do* carry
           `submissions30d` — `sf-storefront-bug` 212, `sf-report-signin` 148, `sf-email-problem` 91
           — but that counts the intakes that exist, never the gaps.
  BREAKS   20 further intakes are invisible here. `deriveRouting` walks the catalog only, and 20 of
           the 38 runtime subforms hang off service items rather than catalog nodes
           (`src/store/seed/index.js` composes `[...SUBFORMS, ...SERVICE_SUBFORMS]`). 18 intakes are
           reachable from the help tree; 20 only from the Service Catalog; the Routing tab can show
           the first set and not the second.

ENDS      One intake now routes where its rule always did, and the derived conflict count reads 0.
          Emma knows it worked because the row's red rail is gone. She cannot show that she made the
          change: no configuration record in this module carries an author, a timestamp or a version.
```

---

### JF3 — Draft a rule, replay it against real records, and publish a version

```
JOURNEY: Find out what eleven enabled rules have never done, and publish one of them properly
PERSONA: Lisa Park · Support Team Lead · Support, Northwind Systems · employee, role `agent` ·
         jobFunction `support-agent` · loc-aus · manager Alex Rivera (src/store/seed/people.js —
         the playbook's "employee requester" is wrong). CSM for org-lumen and org-halcyon; `ownerId`
         of auto-triage and auto-csat-followup.
TRIGGER: TKT-4807 "Feature request: scheduled export of order data to our S3 bucket"
         (src/store/seed/service.js:228) was raised by Dana Whitmore — con-1, Lumen Retail Group,
         Enterprise, 420 seats, VIP — and opened at priority `low`, labelled `feature-request` and
         `enterprise` and NOT `vip`, assigned to Alex Rivera. `rule-vip-escalation` has been enabled
         since the seed was written and would have made it urgent, pinned it to Lisa and labelled
         it `vip`. It did not.

STEP 1
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     "Open Escalate VIP customers on arrival. I want to change it without changing it yet."
  SYSTEM   Loads `rule-vip-escalation` (`src/store/seed/rules.js:124`): 2 conditions
           (`requester.vip is_true`, `requester.isExternal is_true`, `:132-133`), 5 actions
           (`set_priority urgent`, `assign_queue queue-support`, `assign_user usr-lisa`,
           `add_label vip`, `notify usr-lisa`, `:137-141`).
  SEES     `RULE` · `runs 1st of 12` · `on_create` · 2 conditions · 5 of 5 actions configured.
           State: nothing.
  BREAKS   There is no draft. `src/views/BusinessRules.jsx:944-948` — Save calls
           `patchIn('rules', draft.id, draft)` on the live collection. The identical shape is at
           `:452` (queues), `:2243` (approval policies) and `:2790` (SLA policies). Every editor in
           this module writes over the record that is answering questions right now.
  BREAKS   Reordering is worse than editing. `src/views/BusinessRules.jsx:943` calls
           `setCollection('rules', (list) => moveIn(list, index, delta))`, and the array **is** the
           run order — the seed says so at `src/store/seed/rules.js:117-119`. Dragging a row changes
           which rule wins a contested field, live, with no preview and no undo.

STEP 2
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Test it against real tickets. All 23."
  SYSTEM   Runs the 9 enabled `on_create` rules in order over the 23 seeded tickets, building each
           context from the ticket, its requester (`DIRECTORY` or `CONTACTS`) and its organization.
           **9 of 23 change.**
  SEES     Six tiles: `9 of 23 records change` · `2 queue` · `3 priority` · `3 labels` ·
           `1 approval starts` · `9 notifications`. Below them, nine rows with per-field chips.
  BREAKS   The shipped tester cannot do this. `SAMPLE_PRESETS`
           (`src/views/BusinessRules.jsx:1713-1848`) is **7 hand-authored contexts** —
           `vip-outage`, `software-spend`, `admin-access`, `new-hire`, `emergency-change`,
           `billing-starter`, `quiet-monitor` — and none of them is a record in the store. There is
           no way to load TKT-4807.
  BREAKS   The tile row shows the wrong five, and it shows six. `docs/design/specs/2026-08-23-config.md:324`
           prints SIX tiles — records, queue, priority, labels, approvals, notifications — where the
           arity is settled at exactly five, the same five for a given tier so two records are
           comparable. It is not a case for a seventh tile: it is a case for choosing better. Measured,
           the replay also **reassigns 4 tickets to a different person** — TKT-4801, TKT-4804, TKT-4807
           and TKT-4809 all move to Lisa Park — creates 2 tasks and starts 1 automation run. **Lisa is
           about to inherit four tickets and the screen does not say so**, which is the largest
           single consequence on the panel and the one a queue lead would act on. The five that earn
           the row are records changed · queue · priority · **assignee** · approvals; labels and
           notifications drop to the per-row chips where they already render.

STEP 3
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Read the nine, one at a time."
  SYSTEM   Renders one row per changed record with `explain()`'s per-row trace behind it.
  SEES     TKT-4801 — `queue Engineering Escalations → Customer Support` · `+label enterprise` ·
           `assignee Alex Rivera → Lisa Park` · `2 notifications`, fired by *Escalate VIP customers
           on arrival* + *Enterprise plan goes to the senior queue*. TKT-4804 — `priority high →
           urgent` · same queue move · `assignee Priya Raman → Lisa Park`. TKT-4807 — `priority low →
           urgent` · `+label vip` · `assignee → Lisa Park`. TKT-4809 — `priority medium → urgent` ·
           `assignee → Lisa Park`. TKT-4815 — `+approval New hire onboarding` · `+task Order laptop
           and peripherals for start date → James Brown` · `+run New hire onboarding`. TKT-4813 —
           `+task Issue a loaner laptop from the Chicago spares pool → Emma Williams`. TKT-4802,
           TKT-4803, TKT-4810 — notification only.
  BREAKS   Two of the nine enabled rules can never appear in this list. **0 of the 23 seeded tickets
           carry an `answers` key at all** (`TICKETS.filter(t=>'answers' in t).length` → 0; the only
           `answers` objects in the file sit on APPROVALS as `approval.context.answers`,
           `src/store/seed/service.js:1543`), so `rule-high-value-software` (`answers.amount gt 500`,
           `src/store/seed/rules.js:202`) and `rule-admin-access-review`
           (`answers.accessLevel is_one_of ['write','admin']`, `:228`) match nothing — and between
           them they carry **3 of the 5 `start_approval` actions in the product**. The corpus the
           settled Replay screen names cannot exercise the money gate or the access gate.
  BREAKS   The tester could not reach them either. `SAMPLE_FIELDS`
           (`src/views/BusinessRules.jsx:1849-1864`) is 14 editable paths and **does not offer
           `answers.annualAmount`** — the field `pol-spend-500` and `pol-spend-5000` both key on.

STEP 4
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Reject the two queue moves. A 502 checkout outage and a webhook 401 do not belong on the
           front line." She writes the reason on the row.
  SYSTEM   Marks TKT-4801 and TKT-4804 rejected, accepts the priority change on TKT-4804, and
           recomputes the delta from the accepted set.
  SEES     Two rows filled `Reject` with her one-line reason inline; the tiles fall to
           `7 of 23 records change · 0 queue`.
  BREAKS   The rejections come from `rule-enterprise-senior-queue`, not from the rule Lisa opened —
           and the screen has no way to send a verdict back to a rule she is not editing. A green
           tester would have shipped both moves.
HAND-OFF  Business Rules → Workspace, carried by `ticket.id` — the record the diff is per-row about.
          **Today the carrier does not exist as behaviour**: `runRules`
          (`src/views/BusinessRules.jsx:204-243`) returns `{ results, outcome }`, a pure in-memory
          object whose `outcome` has slots for `priority, queueId, assigneeId, labels, approvals,
          tasks, notifications, automations` (`:206-215`) and is thrown away when the `useMemo` at
          `:1879` re-runs. Nothing is written and no row can be opened.

STEP 5
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "Open TKT-4807 as it stands. What does it say about how it got here?"
  SYSTEM   Renders the ticket: `low`, queue Customer Support, assignee Alex Rivera, labels
           `feature-request` and `enterprise`, `slaPolicyId: sla-enterprise`, org Lumen Retail Group.
  SEES     Priority `low`. Assignee Alex Rivera. Labels feature-request, enterprise. No `vip`.
  BREAKS   The ticket cannot name the rule that classified it, because none did. `explain()` has
           exactly two call sites in the product — `src/views/BusinessRules.jsx:220`, inside
           `runRules`, and `src/views/Approvals.jsx:1549`, the approval-policy trace — and neither
           is on the submit path. There is no `ticket.classificationTrace` and no execution record
           to open.
  BREAKS   The record is a modal, not a page. `src/views/Workspace.jsx:1541` renders the ticket
           inside `<Modal>`, against the settled rule that records are pages and modals are for
           destructive confirms and the attach sheet. Lisa cannot link a colleague to what she is
           reading. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
HAND-OFF  Workspace → Business Rules, carried by `ticket.id` plus Lisa's per-record verdict. There
          is no field to carry the verdict and no navigation to carry the crossing: `LINK_META`
          (`src/views/Workspace.jsx:107-113`) has no `rule` entry, and `src/views/Workspace.jsx:1341`
          falls back to `LINK_META.ticket` for any unrecognised type. Lisa uses the sidebar.

STEP 6
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#5. Publish
  DOES     "Promote it. What changes tomorrow that does not change today?"
  SYSTEM   Renders the delta as records: 2 tickets route differently (rejected), 3 open at a
           different priority, 3 carry a new label, 1 approval and 1 automation begin firing, 2 tasks
           are created, 9 notifications land on three named recipients, 0 records stop being touched.
  SEES     `v1 → v2 · effective on the next submission`. Eight delta rows with the affected keys
           expandable beneath each.
  BREAKS   There is no version to promote. `grep -n version src/views/BusinessRules.jsx
           src/views/Automations.jsx` returns **0 lines**, and 0 of the 23 configuration records
           carries a `version` or `status` key. The primary action on this screen has nothing to
           write.

STEP 7
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#5. Publish
  DOES     "Three blockers. Whose are they?"
  SYSTEM   Re-derives the readiness counts with a verb and an owner attached.
  SEES     RED — `4 of 17 people have no manager on record` — Alex Rivera, Robert Smith, David Wong,
           Jennifer Lopez — owner Patricia Davis · HR Director. AMBER —
           `62 of 187 escalation targets resolve to nobody` — owner Alex Rivera. AMBER —
           `1 rule contradicts an intake's routing` — owner Michael Garcia · Finance Manager.
  BREAKS   Both numbers are real and neither renders anywhere today. Re-derived here by running the
           real `resolveApprovers` across 13 stages × the 17-person directory: **16 of 221 stage ×
           requester pairs resolve to nobody**, all four of them a `{kind:'manager'}` opening stage
           failing for the four people with no `managerId`; and **62 of 187 escalation-target ×
           requester pairs** — `stg-500-manager` 14, `stg-5000-manager` 14, `stg-hire-manager` 17,
           `stg-off-manager` 17. The only surface that shows any of it is `PolicyPreview`
           (`src/views/BusinessRules.jsx:2669`), one requester at a time.
  BREAKS   Escalation reports a success it did not achieve. `applyTimeout` case `escalate`
           (`src/lib/approvals.js:330-336`) appends whatever `resolveApprovers` returned, then sets
           `stage.escalated = true` (`:333`) and a fresh `dueAt` (`:334`) whether or not it found
           anybody. Sixty-two of those combinations mark themselves escalated, restart the clock and
           re-ask exactly the same people.

STEP 8
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#5. Publish
  DOES     "What is already running against v1?"
  SYSTEM   Lists the approval instances pinned to the version being replaced.
  SEES     Five awaiting requests: `apr-1 · CHG-1045` · `apr-2 · TKT-4814` · `apr-3 · TKT-4815` ·
           `apr-6 · CHG-1044` · `apr-7 · TKT-4823`. Each with a drain-or-cancel choice.
  BREAKS   Running instances cannot be pinned. `startApproval` (`src/lib/approvals.js:160-194`)
           correctly freezes resolved approvers and stage config onto the instance (`:162-178`) but
           writes a live `policyId` and a copied `policyName` string (`:182-183`) and **no version**.
           Measured: 5 of 7 approvals are `awaiting` and 0 of 7 carry a `policyVersion`, against
           policy records the editor at `src/views/BusinessRules.jsx:2243` can rewrite underneath
           them right now.

STEP 9
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#6. The Run Log
  DOES     "It's live. Show me it firing."
  SYSTEM   Would stream one entry per rule execution, each naming the record, the config version and
           the fields that changed.
  SEES     Nothing. No rule has ever produced an entry.
  BREAKS   Nothing runs on a real submission. `runRules`
           (`src/views/BusinessRules.jsx:204`) has exactly one caller — the tester's `useMemo` at
           `:1879`. The three ticket-create paths — `src/views/Portal.jsx:922`,
           `src/views/Workspace.jsx:2222` and `:2316` — never call it; the portal derives the queue
           from the intake at `src/views/Portal.jsx:883-885` and runs approvals at `:931` onward.
           Eleven enabled rules and 47 actions have never touched a record.
  BREAKS   Two of the twelve rules cannot fire even in principle. `rule-sla-at-risk`
           (`src/store/seed/rules.js:344`) and `rule-auto-close-resolved` (`:385`) are `trigger:
           'scheduled'`, and `grep -rn setInterval src/` returns **0**, while
           `src/views/BusinessRules.jsx:67` labels that trigger "Hourly tick".
  BREAKS   `on_update` is offered with no producer and no consumer.
           `src/views/BusinessRules.jsx:65` puts "On update — Any field edited" in the trigger
           picker; 0 of 12 rules use it and no code reads it.
  BREAKS   Rules have no execution log at all. The only log in the product is the per-workflow drawer
           inside the automation editor (`logTab` state at `src/views/Automations.jsx:1157`, rendered
           at `:1418-1426`), scoped to one automation.

ENDS      Lisa has read all nine records the rule touches and rejected two of them by name, with a
          written reason on each. Nothing is published, because nothing in this module can hold a
          version. She knows exactly what would have happened to TKT-4807 and cannot make it happen.
```

---

### JF4 — Place a curriculum on people with a rule, and replay it against the directory

```
JOURNEY: Get the next Support Agent placed on the curriculum by a rule instead of by hand
PERSONA: Lisa Park · Support Team Lead · Support, Northwind Systems · employee, role `agent` ·
         jobFunction `support-agent` · loc-aus. `ownerId` of cur-support-agent
         (src/store/seed/learning.js:777) and `assignedById` on 15 of the 20 seeded
         cur-support-agent enrolments.
TRIGGER: Sam Whitfield — Support Agent (new), Support, `support-agent`, loc-aus, manager usr-lisa —
         joined, and Lisa placed all five courses of the Support Agent curriculum on him by hand:
         enr-sam-foundations (passed, due 14 Aug), enr-sam-tooling (in_lesson, due 21 Aug),
         enr-sam-comms (enrolled, due 28 Aug), enr-sam-escalation (enrolled, due 4 Sep),
         enr-sam-academy (in_lesson, due 11 Sep) — a 30-day ladder matching the curriculum's
         `targetDays: 30` (src/store/seed/learning.js:779). She wants the next hire placed by a rule.

STEP 1
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     "New rule: when somebody's job function becomes Support Agent, place the Support Agent
           curriculum on them."
  SYSTEM   Opens the condition builder. `FieldSelect` reads `FIELDS` from
           `src/lib/conditions.js:90-138` and renders its optgroups with counts.
  SEES     `Request 12` · `Requester 4` · `Form answers 5` · `Change 4` · `Asset 3`. Twenty-eight
           fields. No group named Learning.
  BREAKS   A rule cannot test a person. `src/lib/conditions.js:90-138` is 28 fields in 5 groups and
           **none touches a job function, a course, a curriculum, a lesson or an enrolment**. The
           nearest is `requester.department` (`:109`), and it is a different axis: department
           Operations holds three people carrying three different job functions — Alex Rivera
           `service-ops`, James Brown `procurement`, Linda Martinez `facilities`. It coincides with
           `jobFunction` for Support and IT, which is exactly what makes the substitution look safe.
  BREAKS   There is no subject at all. Every field id is prefixed `ticket.`, `requester.`,
           `answers.`, `change.` or `asset.` — the context this engine evaluates is a *request*, so a
           rule about a **person** has no record to be about.

STEP 2
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     "Then: enrol them in the Support Agent curriculum, due in 14 days, email them."
  SYSTEM   Opens the actions editor, which reads `ACTION_TYPES`
           (`src/views/BusinessRules.jsx:82-91`).
  SEES     Eight action tiles: Set priority · Assign queue · Assign person · Add label · Notify ·
           Start approval · Create task · Run automation.
  BREAKS   A rule cannot place anybody. `src/views/BusinessRules.jsx:82-91` offers 8 actions and none
           enrols. The capability ships on the wrong surface: `action.enrollCourse`
           (`src/views/Automations.jsx:338-350`) has real `courseId` and `curriculumId` `ref` fields
           resolved through `buildLookup.options` (`:594-603`) — pickers the rule builder does not
           have.
HAND-OFF  Business Rules → Automations, carried by `rule.actions[].automationId` — 4 refs, 0
          dangling (`src/store/seed/rules.js:190`, `:266`, `:360`, `:400`). **This is the only way a
          rule can reach the training product today**: it cannot enrol, it can only call a workflow
          that contains an enrol node. No navigation carries it, in either direction.

STEP 3
  MODULE   Automations
  SCREEN   NONE — "The workflow canvas". It ships at `src/views/Automations.jsx:1148` and is drawn in
           none of the 20 screens and specced in none of the 42. The nearest spec is
           docs/design/specs/2026-08-23-config.md#3. The Configuration Card, whose fourth record body
           is `nodes + connections`
  DOES     "Onboarding already does this. Show me the node."
  SYSTEM   Opens `auto-onboarding` — 13 nodes, owner Patricia Davis, audience internal, active,
           6 runs in 7 days. Its trigger `onb-form` (`src/store/seed/automations.js:198-204`) is
           `trigger.ticketCreated { subformId: sf-new-hire, queueId: queue-people, sources:
           ['portal'], audience: 'internal' }`. Its last node `onb-course`
           (`:286-292`) is `action.enrollCourse` with
           `{ courseId: crs-support-foundations, curriculumId: cur-support-agent, dueDays: 14,
           notify: true }`.
  SEES     The node named `Enrol in role curriculum`, indigo, with a real Course picker and a real
           Curriculum picker. Beside it a sticky note reading: "Enrolment is the training platform
           doing service management's job: day one, the curriculum is already waiting."
           (`src/store/seed/automations.js:194`)
  BREAKS   The same decision has two entry points and neither knows about the other.
           `auto-onboarding`'s own trigger fires on `subformId: sf-new-hire`
           (`src/store/seed/automations.js:202`) and `rule-new-hire-people-ops` fires on
           `ticket.subformId is sf-new-hire` (`src/store/seed/rules.js:257`) and calls
           `run_automation auto-onboarding` (`:266`). Identical condition, two engines, one 13-node
           graph that creates 6 tasks and 1 enrolment. The same shape appears twice more:
           `auto-csat-followup` has a `ticketUpdated` trigger AND is called by
           `rule-auto-close-resolved` (`:400`); `auto-breach-escalate` has a `*/15` cron AND is
           called by `rule-production-down` (`:190`) and `rule-sla-at-risk` (`:360`) — three ways in.
  BREAKS   The canvas draws no inbound edge for a rule. `auto-onboarding` renders one trigger node
           and is reachable from two places; nothing on the graph says so.
  BREAKS   Editing the canvas edits the live workflow. `commitNodes`
           (`src/views/Automations.jsx:1176-1179`) calls `patchIn('automations', automation.id,
           { nodes: next, updatedAt: … })`, and `endDrag` (`:1202-1206`) does the same. All 5
           workflows are `active: true`. There is no Save and no draft — dragging a node persists.
HAND-OFF  Automations → Library, carried by `node.config.courseId` and `node.config.curriculumId` on
          `onb-course` (`src/store/seed/automations.js:290`), resolving to `crs-support-foundations`
          and `cur-support-agent`, 0 dangling. No navigation carries it: all 5 `navigate(` calls in
          `src/views/Automations.jsx` target `automations`.

STEP 4
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#4. Compose from the catalog
  DOES     "This is the curriculum the node names. What is in it?"
  SYSTEM   Opens `cur-support-agent` (`src/store/seed/learning.js:770-790`): jobFunction
           `support-agent`, audience `internal`, status `published`, owner Lisa Park, `targetDays:
           30`, certificate `Northwind Support Agent`, five `courseIds` —
           `crs-support-foundations`, `crs-support-tooling`, `crs-support-comms`,
           `crs-support-escalation`, `crs-customer-onboarding`.
  SEES     Five courses in order. Under the fifth, the curriculum's own note: "The last course is the
           external academy course customers take at signature. Agents take the same one — it is the
           fastest way to know what the customer was already told."
           (`src/store/seed/learning.js:790`)
  BREAKS   Eight of eleven job functions have no curriculum at all — procurement, people-ops,
           facilities, service-ops, finance, product, sales, marketing (set difference of
           `CURRICULA[].jobFunction` against `JOB_FUNCTIONS`). Only `support-agent`, `it-support` and
           `customer` are covered, so a placement rule keyed on job function can serve 3 of 11 roles.
  BREAKS   Two prerequisite systems exist and a placement rule could see neither.
           `atom.prerequisiteIds` is populated on 13 atoms and enforced nowhere; the only enforcement
           (`src/views/Learning.jsx:231`) reads `course.lessonPrereqs`, a different field. A rule
           that wanted to say "only place this if the prerequisite is passed" has no field for it
           (plan.md W9.5).
HAND-OFF  Library → Workspace, carried by `enrollment.learnerId` + `enrollment.dueAt` — 37
          enrolments, 0 dangling `learnerId`, all 37 carrying `assignedById`. `learningItem`
          (`src/views/Workspace.jsx:506-529`) reads exactly those fields to build the row.

STEP 5
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#2. The Day
  DOES     "Sam's ladder, as he sees it."
  SYSTEM   Builds one learning row per enrolment from `courseId`, `curriculumId`, `dueAt`, `status`
           and `completedLessonIds` (`src/views/Workspace.jsx:506-529`).
  SEES     Five rows on Sam's workspace: Support Foundations `passed`, due 14 Aug · Support Tooling
           `in_lesson`, due 21 Aug · Writing to customers `enrolled`, due 28 Aug · Escalation
           `enrolled`, due 4 Sep · the Academy course `in_lesson`, due 11 Sep.
  BREAKS   Who placed it is recorded and never shown. All 37 enrolments carry `assignedById`
           (`usr-lisa` on 15 of the 20 cur-support-agent rows), and the only appearance of the field
           anywhere in `src/views/` is a write of `null` at `src/views/Learning.jsx:976`. A
           rule-placed enrolment and one Lisa placed by hand would be indistinguishable — to Sam, and
           to Lisa.
HAND-OFF  Workspace → Business Rules, carried by `enrollment.curriculumId` → `cur-support-agent` —
          the id a placement rule would have to hold. It resolves from a workspace row and there is
          nothing on the Business Rules side to receive it: `ACTION_TYPES`
          (`src/views/BusinessRules.jsx:82-91`) has no action keyed on a curriculum.

STEP 6
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Replay the placement against the directory. Who gets it?"
  SYSTEM   Would evaluate the rule against the 17-person `DIRECTORY`, then check each match against
           the enrolments they already hold.
  SEES     `4 of 17 match · 0 placed · 4 already enrolled` — Lisa Park, Devon Okafor, Nadia Haddad,
           Sam Whitfield.
  BREAKS   The honest result is zero placements, and nothing computes it. All four
           `support-agent` people already hold 5 `cur-support-agent` enrolments each — 20 in total
           (measured over `ENROLLMENTS` by `curriculumId` and `learnerId`).
           `docs/design/specs/2026-08-23-config.md:259` says "1 already enrolled" and is wrong.
  BREAKS   `runRules` has no slot to put the answer in. Its `outcome` object
           (`src/views/BusinessRules.jsx:206-215`) carries `priority, queueId, assigneeId, labels,
           approvals, tasks, notifications, automations` — there is no enrolments slot and no
           already-holds check anywhere in the function.
  BREAKS   The replay has no people corpus. `SAMPLE_PRESETS`
           (`src/views/BusinessRules.jsx:1713-1848`) is 7 ticket-shaped contexts and `SAMPLE_FIELDS`
           (`:1849-1864`) is 14 ticket paths. Replaying a placement over 17 people is not expressible
           in the tester the product ships.
HAND-OFF  Business Rules → Automations, carried by `rule.actions[].automationId` again — the same 4
          refs, used a second time because it is the only edge that reaches a workflow. Lisa has no
          rule to hang the reference on, so she opens `auto-onboarding` directly from the sidebar.

STEP 7
  MODULE   Automations
  SCREEN   NONE — "The workflow canvas" (ships at `src/views/Automations.jsx:1148`; drawn in none of
           the 20 screens, specced in none of the 42)
  DOES     "Fine — then just run the onboarding workflow and let its enrol node do it."
  SYSTEM   `planRun(automation, startId)` (`src/views/Automations.jsx:636`) reads
           `automation?.sample || { __now: '2026-08-16T09:00:00' }` (`:640`) — the fixture, never the
           store — plays each node's pinned `demo` result, and on completion writes a run record via
           `addTo('automationRuns', record)` (`:1306`).
  SEES     Thirteen nodes light up in sequence. Six tasks. One enrolment. A new run row in the drawer
           reading `Manual test run — Alex Rivera`.
  BREAKS   Nothing was placed. All 11 store writes in `src/views/Automations.jsx` land on
           `automations` and `automationRuns`; the 8 `createTask`, 2 `startApproval`, 1
           `enrollCourse`, 2 `assignQueue`, 2 `setPriority`, 2 `postComment`, 5 `notify` and 1 `http`
           node implementations are inert. The Library's 37 enrolments are unchanged.
  BREAKS   The run is attributed by string literal. `src/views/Automations.jsx:1299` writes
           `trigger: run.partial ? 'Partial test run from a node' : 'Manual test run — Alex Rivera'`.
           Lisa pressed it; the log says Alex Rivera.
  BREAKS   The reverse edge exists in the palette and is used by nothing.
           `trigger.courseCompleted` (`src/views/Automations.jsx:149-159`) declares `courseId` and
           `result` config and is used by **0 of 5** workflows. Nothing anywhere in the product
           reacts to a learner finishing anything.

ENDS      Lisa knows the exact placement the rule would make — four matches, zero placements, four
          already enrolled — and can state the two fields that would let her write it:
          `person.jobFunction` in a Learning field group at `src/lib/conditions.js:138`, and a ninth
          `ACTION_TYPE` beside `run_automation` at `src/views/BusinessRules.jsx:90`. She places the
          next hire by hand, as she placed Sam.
```

---

### JF5 — TRIPLE: change how work is classified, safely

```
JOURNEY: Make a change to how work is classified — a queue, a customer's clock, a learner's
         placement — without breaking what is already in flight
TRIPLE: Make a change to how work is classified, safely.
  INTERNAL  Emma Williams · IT Manager · IT · `agent` · `it-support` · loc-chi ·
            address `Configuration › Records › Rules › Laptop repairs get a loaner task`
            (rule-laptop-repair-loaner, src/store/seed/rules.js:325) ·
            clock sla-internal, `clock: 'business'`, urgent 1h first / 8h resolve
            (src/store/seed/rules.js:754-756) · audience internal
  EXTERNAL  Lisa Park · Support Team Lead · Support · `agent` · `support-agent` · loc-aus · CSM for
            org-lumen and org-halcyon ·
            address `Configuration › Records › SLA policies › Enterprise — 24×7`
            (sla-enterprise, src/store/seed/rules.js:703, `clock: 'calendar'`, urgent 0.25h/4h)
            against `Starter — next business day` (sla-starter, `:733`, `clock: 'business'`,
            urgent 4h/24h) · clock = the customer's contractual clock itself · audience external
  LEARNER   Lisa Park again, as `ownerId` of both cur-support-agent (internal learners,
            `targetDays: 30`) and cur-customer-admin (external learners, `targetDays: 21`,
            src/store/seed/learning.js:829-841) ·
            address `Configuration › Records › Rules › Place the Support Agent curriculum` ·
            clock `enrollment.dueAt`, a 30-day ladder · audience internal-staff-as-learner, with the
            same record shape serving a paying external learner
PERSONA: Emma Williams and Lisa Park, both verified at src/store/seed/people.js. Lisa is the one
         person in the seed who owns a queue seat, an SLA-bearing account and a curriculum, which is
         what makes the substrate claim testable on her.
TRIGGER: A single Configuration Records list holding 28 records — 12 rules, 7 approval policies, 4
         SLA policies, 5 automations — of which 23 carry no owner and no audience. Three of them are
         opened on the same day for the same reason: something is being classified wrongly.

STEP 1
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     INTERNAL Emma opens `Laptop repairs get a loaner task`. | EXTERNAL Lisa opens
           `Enterprise — 24×7` next to `Starter — next business day`. | LEARNER Lisa opens
           `Place the Support Agent curriculum`.
  SYSTEM   **Identical across all three**: one card — breadcrumb, glyph tile, name and pencil, type
           tag, three-way audience control, owner pill, chips, description, then the same five-cell
           readiness strip. **What varies is only the body below the strip**: conditions + actions
           for a rule, `appliesWhen` + stages for an approval policy, clock + targets for an SLA,
           nodes + connections for an automation.
  SEES     INTERNAL `RULE` · `runs 9th of 12` · 2 conditions · 3 of 3 actions. | EXTERNAL
           `SLA POLICY` · `plan: Enterprise` · calendar clock · 4 priority bands · 7 tickets on this
           policy. | LEARNER `RULE` · 2 conditions · 2 of 2 actions · 4 of 17 people match.
  BREAKS   **All three legs.** The owner pill and the audience control have nothing to read or write.
           0 of 12 rules, 0 of 7 approval policies and 0 of 4 SLA policies carry `ownerId`,
           `audience`, `version`, `status`, `createdAt` or `updatedAt` — rule keys are exactly
           `id, name, description, enabled, trigger, conditions, actions`
           (`src/store/seed/rules.js:124-142`) and policy keys are `id, name, description, enabled,
           onReject, appliesWhen, stages`. Meanwhile 8 of 8 queues carry `audience`
           (`src/store/seed/rules.js:38`), 5 of 5 automations carry owner, audience and timestamps
           (`src/store/seed/automations.js:47-50`), and 38 of 38 subforms carry all three
           (`src/store/seed/forms.js:516-521`). The three legs' record types are authored to three
           different standards inside one module.
  BREAKS   **All three legs.** The node card itself does not exist.
           `grep -rnE 'NodeCard|ReadinessStrip|…' src/` returns one hit, the portal tile at
           `src/views/Portal.jsx:2078`. The card is a W12.7 dependency for every step below.

STEP 2
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     INTERNAL "Internal staff. I own it." | EXTERNAL "Customers. Lisa Park owns it." |
           LEARNER "Internal staff as learners — and the same shape has to serve the academy."
  SYSTEM   Would write `audience` and `ownerId` on the record and recompute the readiness matrix's
           three audience columns.
  SEES     INTERNAL `internal` · `Emma Williams · IT Manager`. | EXTERNAL `external` ·
           `Lisa Park · Support Team Lead`, and beside it, muted, `Customer Support (inherited from
           the queue)`. | LEARNER `internal` · `Lisa Park`.
  BREAKS   **All three legs, identically.** There is no field to set. This is the single defect that
           makes the External column of the readiness matrix at
           `docs/design/specs/2026-08-23-config.md#1` uncomputable, and it is the same absence for
           the ITSM leg, the customer-service leg and the training leg — which is the cheapest proof
           available that this is one lifecycle with one hole in it, not three products.

STEP 3
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     INTERNAL "The loaner task should go to whoever holds the spares pool, not to me by name."
           | EXTERNAL "Starter's urgent first response is 4 hours on a business clock. Move it to 2."
           | LEARNER "Place the curriculum, due in 14 days."
  SYSTEM   INTERNAL patches `rule.actions[2].assigneeId`. | EXTERNAL patches
           `slaPolicy.targets.urgent.first`. | LEARNER would patch an action type that does not exist.
  SEES     INTERNAL `create_task Issue a loaner laptop from the Chicago spares pool → Emma Williams`.
           | EXTERNAL `urgent · first 4h → 2h · resolve 24h`. | LEARNER the eight action tiles, none
           of which enrols.
  BREAKS   **All three legs.** Every editor patches the live collection on Save:
           `src/views/BusinessRules.jsx:945` (rules), `:452` (queues), `:2243` (approval policies),
           `:2790` (SLA policies); `src/views/Automations.jsx:1178` patches on every node drag of an
           `active: true` workflow. Lisa's edit re-clocks 2 live Starter tickets the instant she
           saves.
  BREAKS   **LEARNER leg only, and this is the finding.** The rule cannot express the change at all.
           `src/lib/conditions.js:90-138` has no field for a job function, a curriculum, a course or
           an enrolment, and `src/views/BusinessRules.jsx:82-91` has no action that enrols. The
           capability exists as `action.enrollCourse` (`src/views/Automations.jsx:338-350`) — on the
           canvas, used exactly once, at `src/store/seed/automations.js:286-292`. Two of the three
           products can make their change badly; the third cannot make it at all.

STEP 4
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     INTERNAL "Which tickets does this touch?" | EXTERNAL "Which accounts and which open
           tickets does this re-clock?" | LEARNER "Which people does this place?"
  SYSTEM   Replays against a corpus typed by the record's subject: tickets for the internal leg,
           organizations for the external leg, people for the learner leg.
  SEES     INTERNAL `1 of 23 records change` — TKT-4813 `MacBook Pro screen flickers when docked at
           the Chicago hot desks`, `+task Issue a loaner laptop from the Chicago spares pool`. |
           EXTERNAL `1 of 4 organizations · 2 of 23 open tickets`. | LEARNER `4 of 17 people match ·
           0 placed`.
  BREAKS   **All three legs.** The corpus is typed for one of the three.
           `SAMPLE_PRESETS` (`src/views/BusinessRules.jsx:1713-1848`) is 7 ticket contexts; there is
           no organization corpus and no people corpus, so the external and learner legs cannot be
           replayed at all in the product that ships.
  BREAKS   **INTERNAL leg.** The one ticket the rule fires on already carries the label the rule
           adds. TKT-4813 (`src/store/seed/service.js:417-431`) carries `hardware` and `chicago` and
           has no loaner task, because the label was hand-seeded and `rule-laptop-repair-loaner`
           (`src/store/seed/rules.js:325-341`) has never run.
HAND-OFF  INTERNAL: Business Rules → Products, carried by `rule.conditions[].value =
          'sf-laptop-repair'` (`src/store/seed/rules.js:333`) → the intake, whose
          `routing.queueId` is `queue-it`. Both references resolve.
          EXTERNAL: no Products step. The external record's reach is `org.plan`, not a catalog
          address — `slaFor` resolves it at `src/views/Workspace.jsx:236` — and no view fans an SLA
          policy out over the 4 organizations the way the Routing tab fans an intake out over 226
          catalog items.
          LEARNER: no Products step. Its reach is a job function, which the condition catalogue
          cannot name.

STEP 5
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     INTERNAL Emma checks how much of the catalog reaches the intake her rule is keyed on. |
           EXTERNAL — | LEARNER —
  SYSTEM   `deriveRouting` shows `sf-laptop-repair` fanning out to **19 catalog items → IT Support**,
           `44 submissions in 30 days` (`src/store/seed/forms.js`).
  SEES     INTERNAL `Laptop repair or replacement — 19 catalog items → IT Support — internal`.
  BREAKS   **INTERNAL leg.** The address the row prints is three tiers where every spec breadcrumb is
           five. `CHILD_TYPE = { product:'subcategory', subcategory:'item' }`
           (`src/views/Catalog.jsx:49`) — there are 0 `class` nodes and 0 `category` nodes in 267
           catalog nodes. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
  BREAKS   **EXTERNAL and LEARNER legs.** The absence of a step here is the finding: two of the three
           record types in this module have no coverage surface at all. An intake's reach is counted
           199 times over; an SLA policy's reach across 4 organizations and 23 tickets, and a
           curriculum's reach across 17 people, are counted nowhere.
HAND-OFF  INTERNAL: Products → Workspace, carried by `ticket.queueId` (23 of 23 resolve).
          EXTERNAL: Business Rules → Workspace, carried by `ticket.slaPolicyId` — 23 of 23 stamped
          in the seed — with `org.plan` as the fallback path (`src/views/Workspace.jsx:233-242`).

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     INTERNAL "Open TKT-4813 and see whether the loaner task is there." | EXTERNAL "Put
           TKT-4801 next to TKT-4810 and read both clocks." | LEARNER —
  SYSTEM   `slaFor` (`src/views/Workspace.jsx:228-266`) resolves the policy — record `slaPolicyId`,
           then `org.plan`, then internal — then computes both due times with
           `addHours(created, target.first)` (`:257`) and `addHours(created, target.resolve)`
           (`:263`).
  SEES     INTERNAL TKT-4813, queue IT Support, sla-internal, no loaner task. | EXTERNAL TKT-4801 —
           Dana Whitmore · Lumen Retail Group · Enterprise · 420 seats · sla-enterprise · subtitle
           `24×7 calendar clock`. TKT-4810 — Cole Brennan · Fernbrook Studios · Starter · 12 seats ·
           no CSM · sla-starter · subtitle `business-hours clock`.
  BREAKS   **EXTERNAL leg, and it is the sharpest defect in this cluster.** The clock the customer
           bought is not the clock the product runs. `slaFor` **never reads `policy.clock`** — it is
           plain calendar arithmetic at `src/views/Workspace.jsx:257` and `:263` — while the ticket
           panel prints "business-hours clock" at `:1303` and the SLA editor promises "Business hours
           only — pauses outside the working calendar" at `src/views/BusinessRules.jsx:2996`.
           `settings.businessHours` exists (`src/store/seed/index.js:77` — 09:00–17:00, Mon–Fri,
           America/Chicago) and is read only to display itself. **16 of the 23 seeded tickets are
           measured against a clock nobody implements** (sla-business 2 + sla-starter 2 +
           sla-internal 12). Cole Brennan's Starter ticket opened Friday 16:00 reads as breached on
           Monday after one business hour.
  BREAKS   **EXTERNAL leg.** No clock is derived at intake. `src/views/Portal.jsx:917` writes
           `slaPolicyId: null` on every portal submission, so which policy applied is resolved fresh
           on every render from `org.plan`. Changing Fernbrook's plan silently re-clocks every open
           ticket on that account with no delta, no version and no log entry.
  BREAKS   **INTERNAL leg.** The task the rule would create is a real, overdue, physical thing the
           estate already knows about, and no join reaches it. `ast-lt-0187` `NW-LT-0187`
           (`src/store/seed/assets.js:412-416`) is `in_stock` at the Bolingbrook warehouse with the
           note "Held as the loaner unit. Should have gone out to Nadia Haddad on 11 Aug", and
           `ast-lt-0164` (`:320-324`) reads "Left hinge cracked. At the Dell depot since 11 Aug;
           loaner NW-LT-0187 not yet issued." Twelve days late at 2026-08-23, and 0 of 23 tickets can
           point at an asset.
HAND-OFF  LEARNER: **Business Rules → Library**, carried by `rule.actions[].curriculumId` — the field
          that does not exist. The learner leg has no Products step and no Workspace step; it crosses
          from the card straight into the Library, and the crossing has no carrier. The internal and
          external legs stay in the Workspace.

STEP 7
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#6. One access rule
  DOES     INTERNAL — | EXTERNAL — | LEARNER Lisa checks the two curricula the same record shape has
           to serve: the internal ladder and the paying academy.
  SYSTEM   Loads `cur-support-agent` (internal, `targetDays: 30`, 5 courses, certificate `Northwind
           Support Agent`) and `cur-customer-admin` (external, jobFunction `customer`,
           `targetDays: 21`, courses `crs-customer-onboarding` + `crs-customer-admin`, certificate
           `Northwind Certified Storefront Administrator`,
           `src/store/seed/learning.js:829-841`). **The same atoms serve both** — the shared
           `crs-customer-onboarding` is course 5 of the internal curriculum and course 1 of the
           external one, by reference, never copied.
  SEES     LEARNER Two curricula, one shared course, three contact enrolments on the external one:
           enr-dana-admin (in_lesson, due 30 Aug) · enr-mei-admin (in_lesson, due 20 Sep) ·
           **enr-cole-launch (`enrolled` — never started — due 10 Aug)**
           (`src/store/seed/learning.js:1147-1149`).
  BREAKS   **LEARNER leg, external half.** The paying learner's clock is already 13 days past its due
           date at 2026-08-23 and nothing surfaces it. `grep -n "enrollment" src/views/Portal.jsx`
           returns **0 matches**, so the portal shows Cole Brennan the same page a learner who has
           done nothing sees. No SLA, no rule and no automation watches an enrolment clock — while
           three of them watch a ticket clock.
  BREAKS   **LEARNER leg.** Rule 0 holds in the data and is invisible in the configuration.
           `curriculum.courseIds` → `course.modules[].lessonIds` → the 29 atoms shared between a
           catalog item and a course module (29 of 31, 0 orphans). The finding is precisely that a
           rule has **no field with which to hold that reference** — one atom set, two audiences, one
           placement, and no way to configure the placement.
HAND-OFF  LEARNER: **Library → Business Rules**, carried by `curriculum.id` — the id the missing
          `rule.actions[].curriculumId` would hold. Lisa carries `cur-support-agent` back to the card
          in her head, because nothing carries it in the product. The one half of this join that does
          exist runs the other way and past this module entirely: Library → Workspace, carried by
          `enrollment.learnerId` + `enrollment.dueAt` (`src/views/Workspace.jsx:506-529`).

STEP 8
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#5. Publish
  DOES     INTERNAL, EXTERNAL and LEARNER, all three: "Publish it. What is running against the
           version I am replacing?"
  SYSTEM   Would promote v(n), render the delta as records, and list the in-flight instances pinned
           to v(n−1) with a drain-or-cancel choice on each.
  SEES     Five awaiting approvals, each with its own choice: `apr-1 · CHG-1045` (2 of 3 CAB
           approvals already in) · `apr-2 · TKT-4814` (stage 2 of 3, Finance review) ·
           `apr-3 · TKT-4815` · `apr-6 · CHG-1044` (2-hour on-call clock) · `apr-7 · TKT-4823`.
  BREAKS   **All three legs.** Running instances cannot be pinned. `startApproval`
           (`src/lib/approvals.js:160-194`) writes `policyId` and a copied `policyName` string
           (`:182-183`) and no version. Measured: 5 of 7 approvals are `awaiting` and 0 of 7 carry a
           `policyVersion`.
  BREAKS   **All three legs.** There is nothing to promote and nothing to promote from.
           `grep -n version src/views/BusinessRules.jsx src/views/Automations.jsx` → **0 lines**.
           Refusing v(n) cannot leave v(n−1) standing, because there is no v(n−1).
  BREAKS   **All three legs.** The delete confirm on a policy names no number.
           `src/views/BusinessRules.jsx:2352` warns "Rules and request forms that start this policy
           will stop requiring approval" — it does not say **2 rules and 2 awaiting requests point at
           this record**, and `removeFrom` (`src/store/store.js:168-170`) is a filter with no cascade.

ENDS      INTERNAL Emma can state exactly which ticket her change touches — one, TKT-4813 — and
          cannot make it touch it. EXTERNAL Lisa can state which two tickets her change re-clocks and
          that both are being measured against a clock the product does not implement. LEARNER Lisa
          cannot express her change at all, and can name the two fields that would let her. All three
          know it, and none of the three can publish, version or reverse anything, because the same
          six keys are missing from the same 23 records.
```

---

### JF6 — Read the run log after a failed sweep and take the escalation back a version

```
JOURNEY: Find out what a failed SLA sweep actually did to three tickets, and put it back a version
PERSONA: Alex Rivera · Service Operations Lead · Operations, Northwind Systems · employee, role
         `admin` · jobFunction `service-ops` · loc-chi · no manager on record
         (src/store/seed/people.js). `ownerId` of auto-breach-escalate; member of queue-general,
         queue-it, queue-procurement and queue-finance; the named actor on run-8720, the only manual
         run in the log.
TRIGGER: run-8836 — the 08:45 SLA breach sweep on 2026-08-16 — errored:
         "PagerDuty returned 429 Too Many Requests (rate limit: 120/min)"
         (src/store/seed/automations.js:701-719). Eight steps, three items, 2,477 ms. It is the third
         automation error in the seven-day log, after run-8802 ("Mail relay rejected the recipient
         address") and run-8762 ("Slack webhook timed out").

STEP 1
  MODULE   Automations
  SCREEN   docs/design/specs/2026-08-23-config.md#6. The Run Log
  DOES     "How bad is it? Show me the week."
  SYSTEM   The shipped list header sums `a.stats.runs7d` and `a.stats.errors7d` across the 5
           workflows (`src/views/Automations.jsx:816-820`).
  SEES     `989 runs · 12 errors · 5 active` in the header. In the log below it: eleven rows.
  BREAKS   The header quotes a volume the log cannot support. `stats.runs7d` sums to **989** and
           `errors7d` to **12**; `AUTOMATION_RUNS` holds **11 records with 3 errors**. A 90× gap, on
           the same screen, four inches apart.
  BREAKS   There is no cross-record run log. The log lives inside one workflow's editor as a drawer —
           `logTab` state at `src/views/Automations.jsx:1157`, rendered at `:1418-1426` — so Alex
           must open `auto-breach-escalate` specifically to see its runs. Rules have no execution log
           at all, approvals have 10 seeded ACTIVITY rows, and
           `src/components/ActivityFeed.jsx` — whose `TARGET_ROUTE` map at `:123-148` is 24
           cross-module edges, the most complete join table in the repo — is imported by no file.

STEP 2
  MODULE   Automations
  SCREEN   docs/design/specs/2026-08-23-config.md#6. The Run Log
  DOES     "Open the failed sweep."
  SYSTEM   Loads run-8836: `id, automationId, status, mode, trigger, startedAt, durationMs, items,
           steps` (`src/store/seed/automations.js:683-698` for the record shape). Eight steps, seven
           success, one error at `brc-page`.
  SEES     `16 Aug 08:45 · SLA breach escalation sweep · error · 3 items · 2,477 ms · failed at Page
           duty engineer (PagerDuty)`. Steps: Every 15 minutes 7ms/1 · Compute time to breach
           88ms/46 · SLA at risk (under 30 min) 132ms/3 · Alert the queue channel 388ms/3 ·
           Out-of-hours override 522ms/3 · Raise to urgent 104ms/3 · **Page duty engineer 1,240ms/0
           · error** · Log the escalation 96ms/3.
  BREAKS   Six of the eight steps report having changed three tickets, and the log cannot name one.
           Run keys carry no `recordType` and no `recordId`; `trigger` is a prose string, here
           `'Schedule — 08:45 sweep'`.

STEP 3
  MODULE   Automations
  SCREEN   docs/design/specs/2026-08-23-config.md#6. The Run Log
  DOES     "Click Raise to urgent. What did it actually set?"
  SYSTEM   The step panel renders `JSON.stringify(open.output || {}, null, 2)`
           (`src/views/Automations.jsx:2675`).
  SEES     `{}`, under a heading that reads "Pick a node to see the JSON it produced."
  BREAKS   Every step of every past run shows `{}`. The live save strips `output` and `branch` —
           `src/views/Automations.jsx:1304` maps each step to `{ nodeId, name, status, ms, items,
           error }` — and **0 of the 75 seeded run steps carry an `output` key** (predicate over
           `AUTOMATION_RUNS[].steps`). The panel promises JSON that no run has ever recorded.

STEP 4
  MODULE   Automations
  SCREEN   docs/design/specs/2026-08-23-config.md#6. The Run Log
  DOES     "Which three tickets? I need to check them by hand before the next sweep."
  SYSTEM   Reads `run.trigger`, a string.
  SEES     `Schedule — 08:45 sweep`. On the neighbouring rows: `TIC-4821 created — Lumen Retail Group
           (Enterprise)`, `TIC-4776 resolved — Parkway Logistics`, `REQ-2290 — Rosa Delgado (Support
           Agent)`.
  BREAKS   No run names a record that exists. **11 `TIC-`/`REQ-` occurrences, 8 distinct, 0 resolve**
           — every real ticket key in the store is `TKT-4801`…`TKT-4823`, and `TKT-` appears 0 times
           in `src/store/seed/automations.js`. The field that would fix it is not there: run records
           carry no `recordType` and no `recordId`.
  BREAKS   The sample identities contradict the directory. `src/store/seed/automations.js:444`
           places Ravi Menon at `parkwaylogistics.example` on the Business plan; `con-2` Ravi Menon
           is `lumenretail.example`, org-lumen, Enterprise (`src/store/seed/people.js`).
HAND-OFF  Automations → Workspace, carried by `run.recordType` + `run.recordId` — **the field does
          not exist**. Alex has three affected tickets, a timestamp and no identifier. He goes to the
          Workspace and looks for them by hand. There is also no navigation to carry him: all 5
          `navigate(` calls in `src/views/Automations.jsx` target `automations`.

STEP 5
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#6. Lifecycle Under Load
  DOES     "Which tickets were near breach at 08:45 on the sixteenth?"
  SYSTEM   `slaFor` + `clockState` (`src/views/Workspace.jsx:228`, `:206`) recompute every clock on
           every render against `NOW`.
  SEES     Six tickets breaching at the app clock — TKT-4801, 4802, 4808, 4809, 4813, 4820 — one at
           risk (TKT-4818), three paused, five stopped.
  BREAKS   The Workspace cannot filter to them. `FILTER_DEFS` offers assignment, queue, status,
           priority and due-bucket; the six breaching tickets land in the `overdue` bucket alongside
           overdue tasks and approvals, and the 36 ticket labels are searchable but not filterable.
           Alex reads six clocks by eye to reconstruct three the sweep already knew.
  BREAKS   None of the six carries a mark from the sweep. `rule-sla-at-risk`
           (`src/store/seed/rules.js:344-361`) exists to add the label `sla-at-risk` and is
           `trigger: 'scheduled'`, and `grep -rn setInterval src/` returns **0**. No ticket in the
           store carries that label.
HAND-OFF  Workspace → Automations, carried by nothing. A ticket carries `queueId`, `slaPolicyId`,
          `subformId`, `catalogItemId`, `serviceItemId` and `formId` and **no automation reference in
          either direction** — `LINK_META` (`src/views/Workspace.jsx:107-113`) has no `automation`
          entry, and `src/views/Workspace.jsx:1341` falls back to `LINK_META.ticket` for any type it
          does not recognise. Alex uses the sidebar.

STEP 6
  MODULE   Automations
  SCREEN   NONE — "The workflow canvas" (ships at `src/views/Automations.jsx:1148`; drawn in none of
           the 20 screens, specced in none of the 42)
  DOES     "Run the sweep here, so I can see it succeed."
  SYSTEM   `planRun` (`src/views/Automations.jsx:636`) reads `automation?.sample` (`:640`) and plays
           each node's pinned `demo` result in sequence.
  SEES     The graph lights up to `brc-page`, which turns red: `PagerDuty returned 429 Too Many
           Requests (rate limit: 120/min)`. The run stops.
  BREAKS   The breach sweep can never be seen succeeding. `brc-page` pins
           `demo: { items: 0, ms: 1240, outcome: 'error', error: 'PagerDuty returned 429…' }`
           (`src/store/seed/automations.js:650`), and `planRun` abandons the branch. **38 of 38
           executable nodes carry a `demo` pin**, so the test is theatre by construction — the
           outcome is authored, not computed.
  BREAKS   Nothing executes against real data. All 11 store writes in
           `src/views/Automations.jsx` land on `automations` and `automationRuns`; every action node
           is inert. And `src/views/Automations.jsx:297` returns `delivered: true` **unconditionally**
           for every notify node — including `csat-survey`, whose seeded twin run-8802 failed with a
           mail-relay rejection.

STEP 7
  MODULE   Automations
  SCREEN   NONE — "The workflow canvas" (ships at `src/views/Automations.jsx:1148`; drawn in none of
           the 20 screens, specced in none of the 42)
  DOES     "While I'm here — the renewal sweep claims seven items a week. Check its filter."
  SYSTEM   Opens `auto-renewal-alert` (7 nodes, owner James Brown, internal,
           `trigger.schedule` cron `0 7 * * 1` America/Chicago). `ren-filter`
           (`src/store/seed/automations.js:361-374`) tests
           `asset.renewalDate within_days 60` AND `asset.cost gte 1000`, and pins
           `demo: { items: 7 }` at `:374`.
  SEES     `Licence and contract renewal alerts · 1 run in 7 days · last run 7 items passed`.
  BREAKS   The filter cannot match anything. Measured against 2026-08-23: exactly **1 of 14 software
           licences renews inside 60 days** (`lic-adobe-cc`, 47 days), and **0 of 14 software assets
           carry a `cost` key at all** — they carry `costPerSeat`. Both rows together match **zero**,
           against a `demo` pin of 7 and a run record claiming 7 items passed.
  BREAKS   The purpose-built trigger is unused while a cron reimplements it badly.
           `trigger.assetRenewalDue` (`src/views/Automations.jsx:138-147`) declares `days` and `kind`
           config and is used by **0 of 5** workflows. Eight of the 28 node types are used by nothing.
  BREAKS   The workflow's own description says "licences and contracts", and a contract is not in the
           vocabulary. The condition catalogue's Asset group is 3 fields — `asset.kind`,
           `asset.cost`, `asset.renewalDate` (`src/lib/conditions.js:135-137`) — while `CONTRACTS` is
           a separate collection of 13 records with no node type and no field. The two inside 60 days
           of 2026-08-23 are unreachable from any workflow: `ctr-cisco-smartnet` (ends 2026-09-30, 38
           days, $14,400, 30-day notice, `autoRenew: false`, owner Priya Raman) and `ctr-adobe-vip`
           (ends 2026-10-09, 47 days, $8,640, 30-day notice, `autoRenew: true`, owner James Brown).
HAND-OFF  Automations → Assets, carried by `node.config.assetRef` on `action.updateAsset` — declared
          as `{ key: 'assetRef', label: 'Asset', type: 'text', expr: true, hint: 'An asset id, or an
          expression that resolves to one.' }` (`src/views/Automations.jsx:332`). It is a free-text
          box: `buildLookup.options` (`:594-603`) resolves queues, people, policies, courses,
          curricula and subforms and has **no `assets` source**. Nothing validates it and nothing
          writes back.

STEP 8
  MODULE   Assets
  SCREEN   docs/design/specs/2026-08-23-assets.md#5. The renewal decision
  DOES     "Then what should the sweep have opened this week?"
  SYSTEM   Reads the contract and licence records the workflow cannot.
  SEES     `ctr-salesforce` — $118,800 a year, ends 2026-10-31 (69 days), 45-day notice,
           `autoRenew: true`, owner Michael Garcia — covering `lic-salesforce` with 60 seats owned
           and 18 allocated: **42 idle seats at $1,980 each, $83,160 reclaimable**. Beside it
           `lic-adobe-cc`, 12 owned against 15 allocated, over by 3 at $720 a seat.
  BREAKS   The renewal produces no work. `grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` → **0**;
           the only mutations in the module are three `patchIn('assets', …)` calls (`:984`, `:1323`,
           `:1333`). No task, no ticket, no approval can be created from this card, and
           `auto-renewal-alert` — which exists precisely to open that task — has run once, on a
           fixture.
  BREAKS   The one node that could write to the estate has no picker and nothing to receive it.
           `action.updateAsset` (`src/views/Automations.jsx:326-336`) is used by 0 of 5 workflows,
           its `assetRef` is free text, and Assets has no writer for it.
HAND-OFF  Assets → Workspace, carried by the task a renewal decision would open — `task.links[]`
          holding `{ type: 'contract', id: 'ctr-salesforce' }`. **The carrier does not exist**: task
          keys are `id, projectId, parentId, title, description, status, priority, assigneeId,
          watcherIds, tags, startDate, dueDate, completedAt, estimateHours, timeSpentHours, milestone,
          dependencies, checklists, fields, createdAt, updatedAt`, and **0 of 53 tasks carry a
          `links` key**. Alex writes himself a note. Going back is no better: all **18** `navigate(`
          calls in `src/views/Assets.jsx` target `assets`, so Assets → Automations has no in-page
          route either, and he uses the sidebar.

STEP 9
  MODULE   Automations
  SCREEN   docs/design/specs/2026-08-23-config.md#6. The Run Log
  DOES     "Put the escalation back to the version before the PagerDuty node went in."
  SYSTEM   Would move the live pointer to v(n−1) and land a rollback entry in the same log.
  SEES     `Roll back a version` in the header's primary slot — the only action a log affords.
  BREAKS   There is nothing to roll back to and no way to roll back.
           `grep -rn "rollback\|revert\|Revert\|Roll back" src/` returns **12 lines across 5 files**,
           every one of them seed prose or a code comment — `src/views/Portal.jsx:2703`,
           `src/store/seed/service.js`, `learning.js`, `activity.js`, `knowledge.js`. There is not one
           line of rollback logic in any view. The product's only "This action cannot be undone" is
           the delete confirm at `src/ds/overlays.jsx:119`. No configuration record carries a
           `version` to go back to, and rollback is drawn in **none** of the 42 screen specs outside
           `docs/design/specs/2026-08-23-config.md#6`, which is itself undrawn.
  BREAKS   The workflow has been edited live since the sweep ran, and no record of the edit exists.
           `patchIn('automations', automation.id, { nodes: next, updatedAt: … })` fires from
           `commitNodes` (`src/views/Automations.jsx:1178`) and from `endDrag` (`:1205`); the only
           trace is a single `updatedAt` that the next drag overwrites.

STEP 10
  MODULE   Automations
  SCREEN   docs/design/specs/2026-08-23-config.md#6. The Run Log
  DOES     "Before I commit anything — what is in flight against the version I would retire?"
  SYSTEM   Would state the blast radius as three counts before the commit: approval instances pinned
           to the version, records already changed by it, and running automations.
  SEES     `5 approval instances pinned` · `9 tickets already changed` · `0 running automations`,
           each pinned instance with its own drain-or-cancel choice.
  BREAKS   The blast radius cannot be stated. `startApproval` (`src/lib/approvals.js:160-194`) writes
           `policyId` + a copied `policyName` (`:182-183`) and no version; 5 of 7 approvals are
           `awaiting`, and 0 of 7 carry a `policyVersion`. And the escalation half of the radius is
           itself broken: `applyTimeout` case `escalate` (`src/lib/approvals.js:330-336`) sets
           `stage.escalated = true` (`:333`) and a fresh `dueAt` (`:334`) whether or not
           `resolveApprovers` returned anybody — **62 of 187 escalation-target × requester pairs
           resolve to nobody**, and **16 of 221 stage × requester pairs** do the same at stage one.
  BREAKS   Three workflows are reachable from more than one entry point, and the radius would have to
           name all of them. `auto-breach-escalate` has a `*/15` cron AND is called by
           `rule-production-down` (`src/store/seed/rules.js:190`) AND by `rule-sla-at-risk` (`:360`).
           Nothing on the canvas or in the log says so.

ENDS      Alex knows the sweep failed at PagerDuty, that six of its eight steps claimed to touch three
          tickets, and that no surface in the product can name one of the three. He has read the
          three contracts and the one licence the renewal sweep should have raised and cannot open a
          task against any of them. Nothing is rolled back, because there is no version, no
          execution record and no rollback path in `src/`.
```

---

## Joins

### Joins that work

| From → To | The record that carries it | Cite |
|---|---|---|
| Products → Business Rules | `subform.routing.queueId` → `queue.id` — **38 of 38 subforms, 0 dangling.** Routing is declared everywhere; what is missing is an executor, not a destination | `src/store/seed/forms.js:517` |
| Products → Business Rules | `subform.approvalPolicyId` → `approvalPolicy.id` — 17 of 38; service items add 15 of 23; one mismatch (`svc-vpn-access` declares `pol-access-grant` while its intake declares none) | `src/store/seed/servicecatalog.js:389` |
| **Portal → Business Rules** | `subform.approvalPolicyId` / `serviceItem.approvalPolicyId` → a live `ApprovalRequest` with approvers frozen at creation. **The only executor in the configuration layer that touches a real record.** A subform ATTACHES a policy whose `appliesWhen` decides; a service item DECLARES one and naming it is the condition | `src/views/Portal.jsx:931-950`, `src/lib/approvals.js:160` |
| Business Rules → Workspace | `ticket.queueId` → `queue.id` (23 of 23) and `ticket.slaPolicyId` → SLA policy (23 of 23 stamped, so the plan and internal fallbacks never fire on seeded data) | `src/store/seed/rules.js:31`, `src/views/Workspace.jsx:233-242` |
| Library → Workspace | `enrollment.learnerId` + `enrollment.dueAt` → a row on the learner's day. 37 enrolments, 0 dangling `learnerId` | `src/views/Workspace.jsx:506-529` |

### Joins that resolve as data and are dropped by a reader

| From → To | The record, and what drops it | Cite |
|---|---|---|
| Business Rules → Automations | `rule.actions[].automationId` — 4 refs, 0 dangling. Resolves; the receiving canvas draws no inbound edge, and 3 of 5 workflows are reachable from both a rule and their own trigger | `src/store/seed/rules.js:266` |
| Automations → Library | `node.config.courseId` / `node.config.curriculumId` on `onb-course` → `crs-support-foundations` + `cur-support-agent`, 0 dangling, with real pickers via `buildLookup.options`. Partial because `planRun` writes nothing, so no enrolment is ever created | `src/store/seed/automations.js:290`, `src/views/Automations.jsx:594-603` |
| Business Rules → Products | `rule.conditions[].value` holding a subform id. Resolves; **1 of the 6 subform-keyed rules assigns a queue its intake does not route to**, and no view on either side counts it | `src/store/seed/rules.js:282` |
| Business Rules → Workspace | The SLA policy's declared clock. `policy.clock` is `'business'` on 3 of 4 policies and `slaFor` computes both due times with plain `addHours` and never reads it, while the ticket panel prints "business-hours clock". **16 of 23 tickets are measured against a clock nobody implements** | `src/views/Workspace.jsx:257`, `:263`, `:1303` |
| Library → Workspace | `enrollment.assignedById` — present on all 37, rendered by no view; the only appearance in `src/views/` is a write of `null` | `src/views/Learning.jsx:976` |

### Joins that are missing

| From → To | What the field would be called, and where it would live | Cite for the absence |
|---|---|---|
| **Business Rules → Workspace** | **THE EXECUTION RECORD.** `ticket.classificationTrace`, or an `ExecutionRecord { recordType, recordId, configId, configVersion, before, after, trace }` written on the create path. `runRules` returns `{ results, outcome }`, a pure in-memory object with one caller, a `useMemo` in the tester. Nothing is written, so no rule effect can be opened from a ticket and no ticket can say which rule gave it its queue | `src/views/BusinessRules.jsx:1879`, would be written at `src/views/Portal.jsx:922` |
| **Business Rules → Library** | `rule.actions[].curriculumId` / `.courseId` / `.dueDays`. `ACTION_TYPES` is 8 actions and none enrols; the ninth would sit beside `run_automation`. The capability already ships as `action.enrollCourse` on the canvas | `src/views/BusinessRules.jsx:90` |
| **Business Rules → Library** | A **Learning field group** in the condition catalogue — `person.jobFunction`, `person.enrolments`, `curriculum.id`, `course.status`, `lesson.completedAt`, `enrolment.dueAt`. `FIELDS` is 28 fields in 5 groups and zero touch a person's function or an enrolment | `src/lib/conditions.js:138` |
| **Automations → Assets** | `node.config.assetRef` needs an `assets` case in `buildLookup.options`. Declared as free text with `expr: true`; the lookup resolves queues, people, policies, courses, curricula and subforms and has no assets source. And **Assets cannot receive**: `grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` → 0 | `src/views/Automations.jsx:332`, picker would be at `:601` |
| **Automations → Assets** | A **contract** in the condition vocabulary. `auto-renewal-alert`'s own description says "licences and contracts"; the Asset field group is 3 fields, and `CONTRACTS` is a separate 13-record collection with no node type and no field. The 2 contracts inside 60 days of 2026-08-23 are unreachable from any workflow | `src/store/seed/automations.js:369`, `src/lib/conditions.js:135-137` |
| **Automations → Workspace** | `run.recordType` + `run.recordId`. Run keys are `id, automationId, status, mode, trigger, startedAt, durationMs, items, steps` — `trigger` is prose naming `TIC-4821`, which does not exist. 11 occurrences, 8 distinct, 0 resolve against the `TKT-` namespace | `src/store/seed/automations.js:688` |
| **Assets → Workspace** | `task.links[]` holding `{ type: 'contract' \| 'asset', id }`. Task keys carry no `links`; 0 of 53 tasks link a contract, an asset or a ticket, so a renewal decision cannot become work | `src/store/seed/work.js`, task keys |
| **Business Rules → Business Rules** | `config.version` / `config.status` / `config.ownerId` / `config.audience`. **0 of 23 configuration records carry any of the four**, while 38 of 38 subforms carry `ownerId`, `updatedAt` AND `audience` and 5 of 5 automations carry owner, audience and timestamps. Without it there is no draft, no delta and no rollback | `src/store/seed/rules.js:124-142` |
| **Business Rules → Workspace** | `approval.policyVersion` on the running instance. `startApproval` freezes resolved approvers and stage config but keeps a live `policyId` and a copied `policyName`; 5 of 7 approvals are `awaiting` against records the editor can rewrite underneath them | `src/lib/approvals.js:183` |
| **Library → Business Rules** | `trigger.courseCompleted` → a rule or a workflow. The node exists in the palette with `courseId` + `result` config and is used by **0 of 5** workflows; nothing anywhere reacts to a learner finishing anything | `src/views/Automations.jsx:149` |
| **NAVIGATION, both modules** | Business Rules' only out-of-module `navigate(` is `navigate('catalog')` inside an EmptyState that 199 routing rows make unreachable; Automations has **zero** out-of-module `navigate(` calls. These are the two modules in the product with no in-page exit | `src/views/BusinessRules.jsx:800`; `src/views/Automations.jsx:982`, `:1086`, `:1141`, `:1361`, `:1459` |

---

## BREAKS in this cluster

- **no configuration record carries a version, owner, audience or timestamp** — the person cannot say who owns a rule, when it changed, or which audience it serves; 0 of 23 records (12 rules + 7 approval policies + 4 SLA policies) carry any of the six keys, while every intake three panes away carries three of them. `src/store/seed/rules.js:124-142`. Hit by: JF1, JF2, JF3, JF5.
- **no rule executes on a real record** — eleven enabled rules with 47 actions have never touched anything; 9 of the 23 seeded tickets would classify differently. `src/views/BusinessRules.jsx:204`, one caller at `:1879`; create paths at `src/views/Portal.jsx:922`, `src/views/Workspace.jsx:2222`, `:2316`. Hit by: JF1, JF3, JF5.
- **no draft — every editor patches the live collection on save** — the record answering questions right now is the record being edited. `src/views/BusinessRules.jsx:945` (rules), `:452` (queues), `:2243` (approval policies), `:2790` (SLA). Hit by: JF1, JF3, JF5.
- **intake edits are live on keystroke** — re-pointing a destination takes effect for the next real submission with no draft, no version and no preview. `src/views/Forms.jsx:871`. Hit by: JF1, JF2.
- **rule reorder is run order, edited live** — dragging a row changes which rule wins a contested field, immediately, with no preview and no undo. `src/views/BusinessRules.jsx:943`. Hit by: JF3.
- **canvas edits persist on every node drag** — an `active: true` workflow is rewritten mid-thought; there is no Save and no draft. `src/views/Automations.jsx:1178`, `:1205`. Hit by: JF4, JF6.
- **there is no rollback anywhere in src/** — the primary action of the settled Run Log has no implementation; `grep -rn "rollback\|revert\|Revert\|Roll back" src/` returns 12 lines across 5 files, every one seed prose or a comment. `src/ds/overlays.jsx:119` is the product's only "cannot be undone". Hit by: JF6.
- **running approvals cannot be pinned to a version** — 5 of 7 approvals are awaiting against policy records the editor can rewrite underneath them; `startApproval` writes `policyId` + a copied `policyName` and no version. `src/lib/approvals.js:182-183`. Hit by: JF3, JF5, JF6.
- **escalation reports a success it did not achieve** — a stage marks itself escalated, restarts the clock and re-asks the same people; 62 of 187 escalation-target × requester pairs resolve to nobody. `src/lib/approvals.js:330-336`. Hit by: JF3, JF6.
- **four people have no manager, so four opening stages resolve to nobody** — 16 of 221 stage × requester pairs; Alex Rivera, Robert Smith, David Wong, Jennifer Lopez. `src/lib/approvals.js:162-172`, `src/store/seed/people.js`. Hit by: JF3.
- **delete confirm promises a cascade it does not perform** — the dialog names the fallback and the handler is a bare filter, so subforms keep a dead `routing.queueId`. `src/views/BusinessRules.jsx:551`, `:553`, `src/store/store.js:168-170`. Hit by: JF1, JF5.
- **after a queue delete the routing row lies twice** — the row claims General while the amber fallback chip is suppressed and the unrouted counter stays at 0. `src/views/BusinessRules.jsx:882`, `:860`, `:759`. Hit by: JF1.
- **no routing row opens anything** — 199 rows and not one is actionable; `RoutingRow` is a plain Card with no `onClick`. `src/views/BusinessRules.jsx:856-889`. Hit by: JF1, JF2.
- **the routing table never reads a rule or a ticket** — the one rule that overrides an intake's destination, and the 5 tickets sitting in a queue their intake does not route to, are invisible on the screen built to show routing. `src/views/BusinessRules.jsx:738`, `:759`. Hit by: JF2.
- **the seed's history already reflects a rule that has never run** — both billing tickets sit in the rule's destination, not the form's, and nothing says so; the lifecycle plan states the opposite. `src/store/seed/service.js:106`, `:322` vs `src/store/seed/forms.js:517`. Hit by: JF2.
- **Business Rules has no in-page exit** — the module's only out-of-module navigate sits in an EmptyState that 199 routing rows make unreachable. `src/views/BusinessRules.jsx:800`. Hit by: JF1, JF2, JF3, JF4, JF5.
- **no ticket can link to the configuration that classified it** — `LINK_META` has entries for problem, change, ticket, approval and task and none for a queue, a rule, a policy or an automation, and an unrecognised type falls back to the ticket icon and label. `src/views/Workspace.jsx:107-113`, `:1341`. Hit by: JF1, JF3, JF4, JF6.
- **Assets has no in-page exit either** — all 18 `navigate(` calls in the module target `assets`. `src/views/Assets.jsx:332`, `:602`. Hit by: JF6.
- **Automations has no in-page exit at all** — all 5 navigate calls target `automations` itself. `src/views/Automations.jsx:982`, `:1086`, `:1141`, `:1361`, `:1459`. Hit by: JF4, JF6.
- **the tester runs seven fictional contexts and cannot load a real record** — there is no way to test a rule against TKT-4807. `src/views/BusinessRules.jsx:1713-1848`. Hit by: JF3, JF4, JF5.
- **the tester cannot produce the field the money policies key on** — `SAMPLE_FIELDS` does not offer `answers.annualAmount`, which `pol-spend-500` and `pol-spend-5000` both test. `src/views/BusinessRules.jsx:1849-1864`. Hit by: JF3.
- **no ticket carries an answers key at all** — 2 of the 9 enabled `on_create` rules, carrying 3 of the 5 `start_approval` actions in the product, can never fire in a replay against real records. `src/store/seed/rules.js:202`, `:228`; predicate over `TICKETS`. Hit by: JF3.
- **the replay corpus is typed for tickets only** — an SLA policy's reach across 4 organizations and a curriculum's reach across 17 people cannot be replayed at all. `src/views/BusinessRules.jsx:1713`. Hit by: JF4, JF5.
- **the rule's approval claim is never checked against the policy** — the outcome panel prints the policy name and stops; `matchingPolicies` is never called on a `start_approval` action. `src/views/BusinessRules.jsx:2172-2174`. Hit by: JF3.
- **scheduled rules cannot fire even in principle** — `grep -rn setInterval src/` → 0, while the trigger picker labels the option "Hourly tick". `src/views/BusinessRules.jsx:67`, `src/store/seed/rules.js:348`, `:389`. Hit by: JF3, JF6.
- **on_update is offered with no producer and no consumer** — 0 of 12 rules use it and no code reads it. `src/views/BusinessRules.jsx:65`. Hit by: JF3.
- **a rule cannot test a person** — 28 fields in 5 groups and none touches a job function, a course, a curriculum, a lesson or an enrolment; the nearest, `requester.department`, is a different axis (Operations holds 3 people carrying 3 job functions). `src/lib/conditions.js:90-138`. Hit by: JF4, JF5.
- **a rule cannot place anybody** — 8 action types and none enrols; the capability ships on the canvas with real pickers the rule builder does not have. `src/views/BusinessRules.jsx:82-91` vs `src/views/Automations.jsx:338-350`. Hit by: JF4, JF5.
- **the outcome object has no enrolments slot and no already-holds check** — the honest replay result, 4 match / 0 placed / 4 already enrolled, is not computable. `src/views/BusinessRules.jsx:206-215`. Hit by: JF4.
- **nothing executes an automation against real data** — 8 createTask, 2 startApproval, 1 enrollCourse, 2 assignQueue, 2 setPriority, 2 postComment, 5 notify and 1 http are inert; `planRun` reads the fixture. `src/views/Automations.jsx:636`, `:640`. Hit by: JF4, JF6.
- **notify reports a delivery it did not make** — `delivered: true` unconditionally, including for the node whose seeded twin run failed with a mail-relay rejection. `src/views/Automations.jsx:297`. Hit by: JF6.
- **every node's test result is authored, not computed** — 38 of 38 executable nodes carry a `demo` pin and one pins an error, so the breach sweep can never be seen succeeding. `src/store/seed/automations.js:650`. Hit by: JF6.
- **a manual run is attributed by string literal** — the log says "Alex Rivera" whoever pressed it. `src/views/Automations.jsx:1299`. Hit by: JF4, JF6.
- **every step of every past run shows `{}`** — the live save strips `output` and 0 of 75 seeded steps carry it, under a heading promising JSON. `src/views/Automations.jsx:1304`, `:2675`. Hit by: JF6.
- **the automations header quotes a volume the log cannot support** — 989 runs / 12 errors in the header against 11 records with 3 errors in the log below it. `src/views/Automations.jsx:816-820`. Hit by: JF6.
- **no run names a record that exists** — 11 `TIC-`/`REQ-` occurrences, 8 distinct, 0 resolve against the `TKT-` namespace; run records carry no `recordId` to fix it with. `src/store/seed/automations.js:688`. Hit by: JF6.
- **the automation sample identities contradict the directory** — Ravi Menon is placed at the wrong company, on the wrong plan, with the wrong email. `src/store/seed/automations.js:444`. Hit by: JF6.
- **the renewal filter cannot match anything** — 1 of 14 licences is inside 60 days and 0 of 14 carry the `cost` key the second row tests, against a `demo` pin of 7 items. `src/store/seed/automations.js:369-370`, `:374`. Hit by: JF6.
- **contracts are not in the condition vocabulary** — the Asset group is 3 fields and `CONTRACTS` is a separate 13-record collection with no node type; the 2 contracts inside 60 days are unreachable from any workflow. `src/lib/conditions.js:135-137`. Hit by: JF6.
- **the purpose-built renewal trigger is unused while a cron reimplements it badly** — `trigger.assetRenewalDue` is used by 0 of 5 workflows; 8 of 28 node types are used by nothing. `src/views/Automations.jsx:138-147`. Hit by: JF6.
- **the one node that could write to the estate has free text where a picker belongs** — `assetRef` is `type: 'text'` and `buildLookup.options` has no assets source. `src/views/Automations.jsx:332`, `:594-603`. Hit by: JF6.
- **Assets can create and delete nothing, so a renewal produces no work** — the module's only mutations are three `patchIn('assets', …)` calls (`grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` → 0), so `ctr-salesforce` at $118,800 with 42 idle seats surfaces as a card whose only footer action is Done. `src/views/Assets.jsx:984`, `:1323`, `:1333`. Hit by: JF6.
- **the same decision has two entry points in two engines** — `auto-onboarding`'s own trigger and `rule-new-hire-people-ops` fire on the identical condition; the same shape holds for `auto-csat-followup` and, three ways, for `auto-breach-escalate`. `src/store/seed/automations.js:202` vs `src/store/seed/rules.js:257`, `:266`. Hit by: JF4, JF6.
- **the canvas draws no inbound edge for a rule** — a workflow reachable from three places renders one trigger node. `src/store/seed/rules.js:190`, `:360` → `auto-breach-escalate`. Hit by: JF4, JF6.
- **the SLA policy's declared clock is never read** — 16 of 23 tickets are measured with plain calendar arithmetic while the panel prints "business-hours clock" and the editor promises pausing; `settings.businessHours` is read only to display itself. `src/views/Workspace.jsx:257`, `:263`, `:1303`; `src/views/BusinessRules.jsx:2996`; `src/store/seed/index.js:77`. Hit by: JF5.
- **no clock is derived at intake** — every portal submission writes `slaPolicyId: null`, so which policy applied is re-resolved on every render and changing an org's plan silently re-clocks every open ticket on the account. `src/views/Portal.jsx:917`. Hit by: JF1, JF5.
- **the catch-all can never be observed working** — `fellBack` is always false because 38 of 38 subforms and 23 of 23 service items route successfully, so the receipt copy that explains the General queue is unreachable by submitting anything. `src/views/Portal.jsx:1011`, `:3295`. Hit by: JF1.
- **the ticket in the catch-all cannot join the intake that would route it** — TKT-4819 carries `subformId: null` and `catalogItemId: null` and the `unrouted` label is hand-seeded prose, not a derived state. `src/store/seed/service.js:609-611`. Hit by: JF1.
- **no ticket records which portal it came from** — 0 of 23 seeded tickets carry a `formId`, so the 52 catalog items that reach no intake cannot be ordered by submissions a month that hit the gap. The portal writes the field (`src/views/Portal.jsx:908`) and no seeded ticket has it; `docs/decisions.md`, 2026-08-23. Hit by: JF2.
- **the routing address is three tiers where every spec breadcrumb is five** — 0 `class` nodes and 0 `category` nodes among 267 catalog nodes. `src/views/Catalog.jsx:49`. Hit by: JF1, JF2, JF5. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **20 of 38 intakes cannot appear on the routing screen** — `deriveRouting` walks the catalog only, and the 20 service subforms hang off service items. `src/views/BusinessRules.jsx:248-277`. Hit by: JF2.
- **no queue names a person accountable for it** — queue keys carry `audience`, `inbox` and `memberIds` and no `ownerId`; 4 of 17 people sit in no queue at all. `src/store/seed/rules.js:32-40`. Hit by: JF1.
- **the ticket record is a modal, not a page** — the agent cannot link a colleague to what they are reading. `src/views/Workspace.jsx:1541`. Hit by: JF3. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
- **the workspace cannot filter to the breaching tickets** — six breaching tickets land in the `overdue` bucket alongside overdue tasks and approvals, and the 36 ticket labels are searchable but not filterable. `src/views/Workspace.jsx:800`. Hit by: JF6.
- **who placed an enrolment is recorded and never shown** — all 37 enrolments carry `assignedById` and the only appearance in `src/views/` is a write of `null`, so a rule-placed and a hand-placed enrolment are indistinguishable. `src/views/Learning.jsx:976`. Hit by: JF4, JF5.
- **an overdue paying learner is invisible in the portal** — `enr-cole-launch` (`src/store/seed/learning.js:1147-1149`) is 13 days past its due date at 2026-08-23, and `grep -n "enrollment" src/views/Portal.jsx` returns 0 matches, so Cole Brennan sees the page a learner who has done nothing sees. No SLA, rule or automation watches an enrolment clock. Hit by: JF5.
- **two prerequisite systems exist and only the weaker-scoped one runs** — 13 atoms carry `prerequisiteIds` and the only enforcement reads `course.lessonPrereqs`, so a placement rule has no prerequisite to key on. `src/views/Learning.jsx:231`. Hit by: JF4.
- **eight of eleven job functions have no curriculum** — a placement rule keyed on job function can serve 3 of 11 roles. Set difference of `CURRICULA[].jobFunction` against `JOB_FUNCTIONS` at `src/store/seed/people.js:128`. Hit by: JF4.
- **the preview-in-portal button previews nothing** — `route.params` is read by nothing, so previewing any intake opens the default Employee Help Centre with no indication the preview failed. `src/views/Forms.jsx:927`, `src/views/Portal.jsx:533`. Hit by: JF1.
- **no shared DS component from W12.7 exists** — `NodeCard`, `ReadinessStrip`, `AttachDrawer`, `SelectionBar`, `DeltaPanel` and `TraceRail` return one grep hit between them, a private portal tile. `src/views/Portal.jsx:2078`. Hit by: JF1, JF5.
- **there is no cross-record run log** — the only log in the product is a per-workflow drawer inside the automation editor; rules have no execution log at all, and `ActivityFeed`, whose 24-edge `TARGET_ROUTE` map is the most complete join table in the repo, is imported by no file. `src/views/Automations.jsx:1157`, `:1418-1426`; `src/components/ActivityFeed.jsx:123-148`. Hit by: JF3, JF6.
- **a policy delete confirm names no number** — it warns that rules and forms will stop requiring approval without saying how many, and `removeFrom` cascades nothing. `src/views/BusinessRules.jsx:2352`, `src/store/store.js:168-170`. Hit by: JF5.
- **a ticket cannot point at an asset** — the loaner the rule's task would issue is a named, in-stock, twelve-days-late unit the estate already records, and no join reaches it from the ticket. `src/store/seed/assets.js:412-416`, `:320-324`. Hit by: JF5.
- **a task cannot point at a contract or an asset** — 0 of 53 tasks carry a `links` key, so a renewal decision cannot become work. `src/store/seed/work.js:252`. Hit by: JF6.

---

## What this cluster asks the build for

### Exists today and is reused unchanged

- The condition engine — `evaluate()` and `explain()` (`src/lib/conditions.js`), already shared by
  rules and approval policies, and already producing the per-row trace the Replay rail needs.
- The approval engine — `matchingPolicies` and `startApproval` (`src/lib/approvals.js:151`, `:160`),
  the one executor in this layer that touches a real record, already frozen-approver correct.
- `deriveRouting` (`src/views/BusinessRules.jsx:248-277`) and the 199 → 18 collapse the shipped
  `QueuesTab` already performs for its chips.
- `ListRow`, `Stat`, `Chip`, `ChipGroup`, `SubTabs`, `ModuleHeader`, `PageBody`, `TraceNode`, `Select`
  and the entity hue registry.
- The automation canvas (`src/views/Automations.jsx:1148`) and its node metadata, including
  `action.enrollCourse`'s real course and curriculum pickers.

### Specced but not built

- **All six configuration screens.** `docs/design/specs/2026-08-23-config.md#1`–`#6`. Zero of the 20
  drawn screens is a configuration screen (`docs/design/2026-08-23-mockups.md:13-26`, `:32-37`), so
  every screen this cluster walks is spec-only.
- **The readiness matrix** — the shipped readiness strip with an audience axis
  (`docs/design/specs/2026-08-23-config.md#1`). Rows 1 and 2 compute today; rows 3–5 need the
  `audience` field on a configuration record before their three audience columns can be anything but
  an em-dash.
- **The Replay corpus picker in header band 2** (`#4`), typed by the record's subject. The ticket
  corpus is buildable today; the organization and people corpora are not, because nothing types a
  configuration record by subject.
- **The delta panel and the publish gate** (`#5`), pointed at configuration instead of catalog
  content. All eight delta rows are arithmetic the Replay screen already performs.
- **The rollback blast radius** (`#6`), stated before the commit.
- **The six W12.7 shared DS components** — `NodeCard`, `ReadinessStrip`, `AttachDrawer`,
  `SelectionBar`, `DeltaPanel`, `TraceRail`. **0 of 6 exist.** Every step in JF1, JF3 and JF5 that
  reads a card or a strip is blocked on them. `plan.md:198-201`, unchecked.
- **The `class` tier** (W12.1). Every address in `docs/design/specs/2026-08-23-config.md#2` opens
  with a tier the seed does not have. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]

### Not yet designed, and named here for the first time

- **`config.version`, `config.status`, `config.ownerId`, `config.audience`, `config.createdAt`,
  `config.updatedAt` on all 23 configuration records.** The prerequisite for draft, delta, publish
  and rollback. Without it, five of this cluster's six journeys end short.
- **An `ExecutionRecord` written on the create path** — `{ recordType, recordId, configId,
  configVersion, before, after, trace }` — so a ticket can say which rule gave it its queue and a run
  log can name the record it acted on. This one field closes **Business Rules → Workspace** and
  **Automations → Workspace** at once.
- **`approval.policyVersion` on the instance**, so a running approval drains on the version it
  started under.
- **A ninth `ACTION_TYPE` that enrols**, and a **Learning field group** in the condition catalogue
  (`person.jobFunction`, `person.enrolments`, `curriculum.id`, `course.status`, `lesson.completedAt`,
  `enrolment.dueAt`). Two additions; they are what makes the third product configurable.
- **An `assets` source in `buildLookup.options`**, a **contract** field group in the condition
  catalogue, and **create/delete in the Assets module**, without which `Automations → Assets` cannot
  be closed in either direction.
- **A clock implementation that reads `policy.clock`** against `settings.businessHours`. 16 of 23
  tickets are currently measured against a clock nobody implements — an external customer-service
  defect, not an IT one.
- **A scheduler.** `setInterval` appears 0 times in `src/`; 2 of 12 rules, 2 of 5 automations and
  every SLA warning depend on a tick that does not exist.
- **A status-change hook**, without which `rule-offboarding-revoke` — the only `on_status_change`
  rule in the seed, and the one an offboarding journey depends on — has no producer.
