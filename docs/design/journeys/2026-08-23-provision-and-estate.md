# Journeys — Provision and the estate
*Cluster C (letter JC). 2026-08-23. Authored to `journeys/CONTRACT.md`; every count re-derived against the current seed, every `file:line` opened with `sed -n 'Np'`.* **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** (1) findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27). (2) findings that the `class` and `category` tiers do not exist: `plan.md` W12.1 was withdrawn on 2026-11-27 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

**Reading the `SCREEN` line.** `SCREEN` names the design record, not the shipped code. A spec cite or a
drawn-screen number means the screen is designed. `NONE` means it is in neither the 20 drawn screens nor
the 42 specs — the parenthetical then says whether anything ships there today. Module names are the
post-E12 eleven from CONTRACT §3: `Products` covers `Catalog.jsx` + `Forms.jsx` + `ServiceCatalog.jsx`,
`Workspace` covers `Workspace.jsx` + `Approvals.jsx`, `Library` is the reader side of `Knowledge.jsx` +
`Learning.jsx`. Dates are measured from **2026-08-23**, never from the app clock (`NOW` is pinned to
`2026-08-16T09:00:00`, `src/store/store.js:189`), and "center" is spelled the W12.8 way throughout even
where the seed still says *centre*.

---

## What this cluster proves

An allocation is one record: an entitlement, held by somebody, from a date, drawn against a finite pool,
under paper that expires. This cluster tests that claim on the four joins the estate is supposed to hang
from. Two of them run: `serviceItem.subformId` → the intake (`src/views/Portal.jsx:618`, then the intake's
7 fields render), and `subform.fulfils` → a real model or licence, which `fulfilmentOf`
(`src/views/ServiceCatalog.jsx:334-351`) resolves for 8 of the 23 service items and `FulfilChips`
(`:1081-1112`) prints as a live seat position. Two are missing outright: **Workspace → Assets**, where
nothing on a ticket, an approval or an asset history event carries the other's id, so a request that says
"Provisions Dell Latitude 7440" provisions nothing and closes on a typed status; and **Assets → Projects**,
where a site move is a project with ten tasks and no task can name a unit, a location or a contract.

The cluster expected to find, and did find, that the renewal *decision* has no record to live in — while
the intake `sf-license-renewal` already collects it as a five-verb select (`src/store/seed/forms.js:344`)
and writes it into a bag nothing reads. That the seats a compliance screen tells you to reclaim cannot be
traced to a person for 26 of Figma's 31 seats, or 1,114 of the estate's 1,136. That the subject of both
live people tickets — Marcus Bell, Aisha Rahman — exists only as free text in a title. And that the
external and learner halves of the estate have every field they need and no surface at all: `org.seats`
renders in exactly one place in the whole application, and all four `audience: external` service items
declare no provisioning target.

Two findings are new to this session. `auto-renewal-alert`, the workflow whose entire job is this cluster,
ANDs two conditions that **0 of 52 assets** can satisfy simultaneously. And the contract with the tightest
deadline in the estate — Cisco SmartNet, notice due in **8 days** — is the one contract whose notice line
the renewal card never prints, because the paragraph is gated on `autoRenew`.

---

## Coverage

Eleven modules. This cluster enters eight and leaves seven.

| Module | Entered by | Left by |
|---|---|---|
| Portal | JC1, JC5, JC6 | JC1, JC5, JC6 |
| Products | JC1, JC3, JC5, JC6 | JC1, JC5, JC6 |
| Workspace | JC1, JC2, JC3, JC4, JC6 | JC1, JC2, JC3, JC6 |
| Assets | JC1, JC2, JC3, JC4, JC5, JC6 | JC1, JC2, JC3, JC4, JC5, JC6 |
| Automations | JC4, JC5 | JC4 |
| Projects | JC2 | JC2 |
| Library | JC1, JC6 | JC1, JC6 |
| Business Rules | JC2 | — |
| Studio | — | — |
| Problems | — | — |
| Changes | — | — |

**Notes on this table, per CONTRACT §3.**

- **All six journeys leave Assets, and every one of those exits is a sidebar or ⌘K move.** `src/views/Assets.jsx` contains 18
  `navigate(` calls and all 18 target `'assets'` (`grep -o "navigate('[a-z]*'" src/views/Assets.jsx | sort
  | uniq -c` → `18 navigate('assets'`). The only inbound in-page edge the module has anywhere in the
  product is `TARGETS.asset` at `src/views/Approvals.jsx:187`, and 0 of the 7 seeded approvals carry
  `targetType: 'asset'`. The journeys still leave Assets, because the person does; the hand-off lines say
  which record is missing rather than pretending an edge exists.
- **Business Rules is entered once and never left.** JC2 names the one rule that would move a unit out of
  stock and stops at the boundary; cluster F owns the rule journey.
- **Studio, Problems and Changes are not entered.** Clusters B and D own them and the estate has no honest
  path there: a change carries `affectedCatalogItemIds` and `affectedLocationIds` and **no asset key**
  (CONTRACT §8(d)).

---

### JC1 — Order a laptop and put a real machine in someone's hands

```
JOURNEY: Order the standard build and end up holding a specific serial number
PERSONA: Priya Raman `usr-priya` · Engineer · Product · Northwind Systems — internal employee, `kind: 'employee'`, manager Jennifer Lopez `usr-jen`, Austin Support Center `loc-aus`, and NOT in `AGENTS` (14 agents; she is one of the 3 directory people who are not) — verified `src/store/seed/people.js`
TRIGGER: Priya's NW-LT-0170 (Lenovo ThinkPad X1 Carbon Gen 11, deployed, loc-aus, `contractId: null`) is the machine her team is retiring. She opens the Employee Help Centre and takes the Service door.

STEP 1
  MODULE   Portal
  SCREEN   NONE — The service door (ships today as the `svcCategories` rail in `src/views/Portal.jsx`; in neither the 20 drawn screens nor the 42 specs)
  DOES     Opens `form-employee-help`, ignores the help tree, takes the Service door.
  SYSTEM   Filters the 23 service items by `audienceMatch(i.audience, form.audience)` (`src/views/Portal.jsx:618`), then keeps only categories that still have an item and sorts on `order` (`:622-626`).
  SEES     Five categories — Hardware, Software & Licences, Access & Accounts, People & Onboarding, Workplace & Facilities. Hardware first.
  BREAKS   nothing — 23 of 23 service items declare an audience (19 internal, 4 external) and the one external category, `svc-cat-customer`, is correctly absent. This is one of the few audience gates in the product that actually runs.

STEP 2
  MODULE   Portal
  SCREEN   NONE — The service item card (ships today; unspecced)
  DOES     Opens `svc-new-laptop`, reads the price and the delivery promise, opens the guidance before the form.
  SYSTEM   Renders `price` $1,749, `fmtDelivery(5)` → "Available in 5 days" (`src/views/Portal.jsx:244-250`), the declared policy name, and the one atom in `knowledgeIds`: `kb-laptop-setup`.
  SEES     "New laptop · $1,749 · Available in 5 days · Manager sign-off". Under it, the article *Setting up your new laptop*.
  BREAKS   nothing.
HAND-OFF  Portal → Library, carried by `serviceItem.knowledgeIds` → `kb-laptop-setup` — the same atom `crs-it-endpoints › mod-ie-dayone` references as a lesson and 7 catalog items reference as guidance. One atom, three surfaces, no copy. Cluster D owns the atom's own journey; JC1 returns to Library at STEP 7.
HAND-OFF  Portal → Products, carried by `serviceItem.subformId` → `sf-svc-new-laptop`. WORKS: 23 of 23 service items resolve their intake and the portal renders its fields.

STEP 3
  MODULE   Products
  SCREEN   Screen 19 — Provisioning (`docs/design/specs/2026-08-23-catalog.md#05-assets`)
  DOES     Fills the seven fields: build, exception, cost, "this replaces a machine I already have", the machine being replaced, needed-by, deliver-to.
  SYSTEM   `visibleFields()` evaluates `showIf`; `lap-old-asset` is a required field of type `asset`, rendered by the asset branch at `src/views/Portal.jsx:3395-3406` against the requester's own holdings.
  SEES     "Machine being replaced — **undefined · NW-LT-0170**", her only option.
  BREAKS   **The asset picker says "undefined".** The option label is `` `${x.name}${x.assetTag ? ` · ${x.assetTag}` : ''}` `` and **0 of 52 assets carry a `name` key**, so every choice on every asset field in the product opens with the literal word "undefined". `src/views/Portal.jsx:3403`.
  BREAKS   **When you hold nothing, the picker offers licences.** The pool falls back to `assets.slice(0, 40)` when the requester holds no unit, and the first 40 records include `lic-ms365-e3` and `lic-figma`, which carry no `assetTag` either — so "Machine being replaced" offers two options that render as a bare "undefined". Two of the 17 directory people hold no unit (James Brown, David Wong) and get exactly this. `src/views/Portal.jsx:3397`.
HAND-OFF  Products → Portal, carried by `subform.fields[]` — the Products-owned intake renders inside the portal frame and its answers come back keyed by `field.id` into `ticket.answers` (`src/views/Portal.jsx:909`). WORKS as a render; the answers are then unread by every view.

STEP 4
  MODULE   Portal
  SCREEN   NONE — The service order receipt (ships today; unspecced)
  DOES     Submits, reads the receipt.
  SYSTEM   Derives the queue from `svc.fulfilmentQueueId` → `queue-it` (`src/views/Portal.jsx:883-885`) and the priority from the answers (`derivePriority(answers)`, `:897`); writes `catalogItemId`, `serviceItemId`, `subformId`, `formId` and `answers` (`:906-909`), `slaPolicyId: null` (`:917`), then `addTo('tickets', ticket)` (`:922`). Because a service item DECLARES sign-off, the fork at `:985-986` starts `pol-spend-500` unconditionally and writes an approval with `targetType: 'ticket'` (`:990`, `addTo` at `:994`).
  SEES     "TKT-48xx raised · IT Support · Available in 5 days · Manager sign-off — Jennifer Lopez. Your manager approves first, then IT image the machine. You will get a tracking number when it ships from Bolingbrook."
  BREAKS   **No clock is set.** The ticket is written with `slaPolicyId: null` (`src/views/Portal.jsx:917`) while the receipt promises five days. There is no due date, no promised-by field and no SLA on the record the promise was made about.
  BREAKS   **No rule pass runs.** `addTo('tickets', ticket)` at `src/views/Portal.jsx:922` never calls `runRules`, whose one caller in the whole product is the rule tester's `useMemo` at `src/views/BusinessRules.jsx:1879`. The queue was set by the item's own declaration, not by a rule. (`plan.md:163` says "All 12 rules … are `trigger: 'on_create'`"; measured, it is **on_create 9 · scheduled 2 · on_status_change 1**, 11 of 12 enabled.)
  BREAKS   **The needed-by date, the ship-to site and the machine being replaced are written once and never read.** All three land in `ticket.answers` (`src/views/Portal.jsx:909`) and no view reads `ticket.answers` back. **0 of the 23 seeded tickets carry an `answers` key at all.**
HAND-OFF  Products → Workspace, carried by `ticket.serviceItemId` = `svc-new-laptop` and `ticket.subformId` = `sf-svc-new-laptop`, both written at `src/views/Portal.jsx:906-907`. WORKS at write — with the caveat that **0 of 23 seeded tickets carry `serviceItemId` or `formId`**, so no seeded record demonstrates it.
HAND-OFF  Products → Workspace (the approval leg), carried by `approval.targetType: 'ticket'` + `targetId` (`src/views/Portal.jsx:990`). WORKS. This is the strongest live join in the cluster.

STEP 5
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#3. The Gate`
  DOES     Jennifer Lopez opens the request and approves it.
  SYSTEM   `stg-500-manager` resolves `{kind:'manager'}` against Priya → `usr-jen`; `canDecide()` checks stage membership and prior decision; the stage carries `dueInHours: 24`, `onTimeout: 'escalate'`, `escalateTo: {kind:'manager_of_manager'}`.
  SEES     "Manager sign-off · approved · Jennifer Lopez". The request advances; there is one stage.
  BREAKS   **The 24-hour escalation on this exact request adds nobody.** `manager_of_manager` resolves Priya → Jen → `jen.managerId` is `null`, so `resolveApprovers` returns `[]` (`src/lib/approvals.js:102-106`) and `applyTimeout` appends an empty set while reporting success (`:330-334`). Measured, `manager_of_manager` resolves for **3 of 17** directory people.
  BREAKS   **A requester can approve their own request.** `canDecide()` (`src/lib/approvals.js:202`) checks stage membership and "has not already decided" and nothing else. Latent here — Jen is not the requester — and live on `apr-1`, whose requester Priya Raman is one of the five CAB approvers.

STEP 6
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#4. The Work Record`
  DOES     Emma Williams picks the ticket up in `queue-it`.
  SYSTEM   The record resolves its subform and its service item. `fulfilmentLabel(data, subform)` — the function that turns `subform.fulfils` into the sentence "Provisions Dell Latitude 7440" — is defined at `src/views/Workspace.jsx:2290-2298` and called at exactly one site, `:2204`, rendering at `:2252-2255`.
  SEES     Title, requester, queue, priority, the description composed from the answers. No model, no unit, no stock count.
  BREAKS   **The one screen that names the provision is the one screen this ticket never passes through.** `fulfilmentLabel` renders only inside the agent's "New service request" modal (`src/views/Workspace.jsx:2252-2255`). A portal-raised request carries the identical `subformId` and shows the sentence nowhere.
  BREAKS   **The agent path shows the provision and does not perform it.** `create()` calls `raiseServiceRequest`, which returns `{ ticket, approval, queue, policy }` (`src/lib/servicerequest.js:202`) and touches no asset; it also writes `slaPolicyId: null` (`:151`). That modal collects only quantity, priority and a note, so `lap-old-asset`, `lap-needed-by` and `lap-ship-to` are never asked at all.
HAND-OFF  Workspace → Library, carried by `serviceItem.knowledgeIds` → `kb-laptop-setup`.

STEP 7
  MODULE   Library
  SCREEN   `docs/design/specs/2026-08-23-library.md#5. The atom's afterlife`
  DOES     Emma opens `kb-laptop-setup` to check what Priya was told about the build.
  SYSTEM   `buildReuseIndex(catalog, courses, curricula)` (`src/views/Knowledge.jsx:133`, called at `:236`) builds the reuse panel from the catalog tree and the courses.
  SEES     The atom, with 7 catalog placements and one lesson placement — `crs-it-endpoints › mod-ie-dayone`.
  BREAKS   **The reuse panel cannot see the service catalog.** `buildReuseIndex` is never passed `s.serviceItems`, so the 17 service items carrying **24** knowledge references appear in no reuse count and no delete-cascade note. Emma reads "7 catalog items, 1 lesson" on an atom that `svc-new-laptop` also stands on. `src/views/Knowledge.jsx:236`.
HAND-OFF  Library → Assets. **MISSING.** An atom can name a catalog node (`src/views/Knowledge.jsx:720`) and a course (`:733`) and nothing in the estate: `knowledge` carries no asset or model reference, and `asset.catalogItemIds` reaches the catalog item rather than the atom. Emma crosses by the sidebar.

STEP 8
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#3. Handover — the request picks a real unit`
  DOES     Emma finds a Latitude in stock and checks it out to Priya.
  SYSTEM   Five units are in stock, **all five at Bolingbrook Warehouse**; loc-chi holds 9 hardware units, every one deployed. `MoveModal.commit()` derives the location from the holder's directory record when the target is a person (`src/views/Assets.jsx:960-969`) and writes a history event plus a patch (`:974-987`, `patchIn` at `:984`).
  SEES     "NW-LT-0185 · Dell Latitude 7440 · Deployed · Austin Support Center · Priya Raman · Dell ProSupport Plus — Fleet."
  BREAKS   **The only handover surface in the product is a modal.** `MoveModal` (`src/views/Assets.jsx:949`) renders as `<Modal>` (`:993`), against the settled records-are-pages rule — one of the 12 record-detail modals the reconciled measurement counted. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
  BREAKS   **The movement forgets why it happened.** The history event's keys are `id, at, action, byId, toType, toId, note` (`src/views/Assets.jsx:974-982`) — no ticket id, no approval id, no PO. The request that asked for this machine cannot be reached from the machine, and the machine cannot be reached from the request.
  BREAKS   **The module names seven movements and can perform two.** `ACTION` (`src/views/Assets.jsx:108-116`) labels received / checkout / checkin / transfer / repair / retire / lost; `commit()` writes only `'checkin'` or `'checkout'` (`:977`). Measured over the seed: 38 received, 33 checkout, 2 repair, 1 checkin, 1 retire, 1 lost, 0 transfer — **42 of the 76 events are states a user can never produce.**
  BREAKS   **Nothing offers the loaner instead.** NW-LT-0187 sits in the same stockroom with the note "Held as the loaner unit. Should have gone out to Nadia Haddad on 11 Aug." (`src/store/seed/assets.js:416`), against NW-LT-0164's "loaner NW-LT-0187 not yet issued" (`:324`). The loan is told twice in prose and no field connects the two records, so the picker offers NW-LT-0187 with no warning.

STEP 9
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#3. Handover — the request picks a real unit` (block 2, Seats)
  DOES     Emma allocates the seats the role needs.
  SYSTEM   `AllocationEditor` (`src/views/Assets.jsx:1304`) writes one allocation at a time onto one licence record with `patchIn('assets', license.id, …)` (`:1323`).
  SEES     On `lic-ms365-e3`: "174 / 180 seats allocated" becomes 175.
  BREAKS   **Seats are a different record reached a different way.** There is no surface where a handover allocates a unit and its seats together: the seat control lives inside the licence's own modal (`src/views/Assets.jsx:1226`), one licence at a time, and the unit Emma just issued is not visible from it.
HAND-OFF  Assets → Workspace. **MISSING.** No field on the ticket, the approval or the asset carries the other's id; `LINK_META` (`src/views/Workspace.jsx:107-113`) declares five link types and none is `asset`. The field would be `assetHistoryEvent.ticketId` on the event written at `src/views/Assets.jsx:974-982`, and `ticket.fulfilledByAssetId` beside `serviceItemId` at `src/views/Portal.jsx:907`. Emma crosses back by the sidebar.

STEP 10
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict`
  DOES     Emma sets the ticket to resolved and types "laptop issued".
  SYSTEM   A status patch on the ticket. Nothing reads the estate.
  SEES     "Resolved · Emma Williams."
  BREAKS   **The request closes because somebody typed a status, not because the estate changed.** The 23 seeded tickets contain no `ast-` or `NW-` string and the ticket model has no asset field, so nothing in the product can assert that TKT-48xx and NW-LT-0185 are about the same event.
ENDS      Priya has NW-LT-0185, serial 8RM2PQ7, at the Austin Support Center, under Dell ProSupport Plus to 2029-05-30 — and she knows because the machine is on her desk. She cannot see it on the ticket, and the ticket cannot see it either.
```

---

### JC2 — Receive a purchase order into stock, then move a site's estate

```
JOURNEY: Turn three boxes on a dock into three records, then re-site nine of them
PERSONA: James Brown `usr-james` · Procurement Specialist · Operations · Northwind Systems — agent, jobFunction `procurement`, loc-chi, manager Alex Rivera. **All 38 `received` events in the seed are his**, and he is one of two directory people who hold no unit at all.
TRIGGER: PO-2026-0177 arrives at Bolingbrook — 3 Dell units, $4,077, purchased 2026-05-30, received 2026-06-05, a six-day lag. Downstream, `prj-office-move` needs every Chicago record re-sited.

STEP 1
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#2. The Day`
  DOES     James opens his day expecting the receipt to be waiting for him.
  SYSTEM   The list is assembled from tickets, tasks, approvals and enrolments assigned to him.
  SEES     `tsk-mov-02` "Desk and chair order for floors 12 and 14 · ordered · due 28 Aug" and `enr-james-change` "Change management · due 15 Sep". Nothing about PO-2026-0177.
  BREAKS   **There is no purchase-order record, so the largest procurement event of the quarter is not work.** `poNumber` is a string on the asset: it renders as a hint on the Purchased fact (`src/views/Assets.jsx:850`), joins the search haystack (`:469`), and is absent from all five group-by options (`:152-156` — none / status / location / category / model). Measured: **38 assets carry a PO, across 24 distinct POs, 11 of which cover more than one unit.**
HAND-OFF  Workspace → Assets. **MISSING as a record.** The join would be a `purchaseOrders` collection alongside the four this domain already registers, with `assetIds[]` mirroring `asset.poNumber`. James crosses by the sidebar.

STEP 2
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#2. Receiving PO-2026-0177`
  DOES     Tries to create three records: tags NW-LT-0185 / NW-LT-0186 / NW-MN-0224, serials 8RM2PQ7 / 8RM2PQ9 / CN0K8R9P.
  SYSTEM   Nothing. The module has no create path.
  SEES     The Hardware tab, 38 rows, and no way to add a 39th.
  BREAKS   **Receiving does not exist as a stage.** `src/views/Assets.jsx` contains **0** `addTo(` and **0** `removeFrom(` calls (`grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` → 0). Its only three mutations are `patchIn('assets', …)` at `:984` (check-out/check-in), `:1323` (add an allocation) and `:1333` (remove one). No asset, contract, location or model can be created or deleted from the module — while Business Rules is full CRUD across all four of its collections.

STEP 3
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#2. Receiving PO-2026-0177` (the inherited-defaults row)
  DOES     Checks what the model would have given him for free.
  SYSTEM   `mdl-lat7440` carries `defaults { vendor: 'Dell Technologies', cost: 1749, warrantyMonths: 36, refreshYears: 4 }`, `eol: 2027-12-31`, `managedById: usr-emma`.
  SEES     On the model card: "36-month warranty".
  BREAKS   **Model defaults are decoration.** `model.defaults.warrantyMonths` renders once, as a card fact (`src/views/Assets.jsx:700`), and nothing derives `asset.warrantyExpires` from it. `refreshYears` is set on all 11 models and has **0 readers anywhere in `src/`** (`grep -rn refreshYears src/ | grep -v seed/` → no lines). The refresh cycle that would tell James what to reorder is unreadable.
  BREAKS   **The warranty clock starts on the wrong day.** All three units on PO-2026-0177 carry `warrantyExpires: 2029-05-30` — purchase date plus 36 months — while the receipt events `hev-27`, `hev-28` and `hev-52` are dated 2026-06-05. The estate under-claims six days of cover on every line, and there is no control anywhere that could choose the other date.

STEP 4
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#2. Receiving PO-2026-0177` (pane C, cover as a list)
  DOES     Attaches cover to the batch.
  SYSTEM   `asset.contractId` is a scalar; `contract.assetIds[]` is an array. Measured: 33 asset references and 8 licence references across 13 contracts, 0 dangling.
  SEES     NW-LT-0185 and NW-LT-0186 read "Dell ProSupport Plus — Fleet · Ends Nov 1, 2027". NW-MN-0224 reads "None on file".
  BREAKS   **Cover is a scalar where the estate needs a list.** The asset's Contract fact shows one agreement (`src/views/Assets.jsx:854`) and there is no editor for it anywhere; five units are genuinely named by two or three agreements (NW-SV-0003/0004/0009 under Dell ProSupport + VMware support + the Elk Grove colo lease; NW-SW-0007/0008 under SmartNet + colo), which is what produces the 8 one-way links.
  BREAKS   **A unit can arrive on a covered PO and carry no cover, and nothing flags it.** NW-MN-0224 lands on PO-2026-0177 with `contractId: null` between two ProSupport laptops. `test/smoke.js` (842 assertions) checks asset → location and asset → person (`test/smoke.js:251-252`) and asset → catalog (`:242`) and never contract ↔ asset symmetry, so all 8 mismatches pass green.

STEP 5
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#2. Receiving PO-2026-0177` (the selection bar)
  DOES     Tries to do all three at once.
  SYSTEM   There is no multi-select and no selection bar.
  SEES     Three separate rows, each opening its own modal.
  BREAKS   **A 3-unit batch is 3 operations and a 9-unit re-site is 9.** **0 of the 6 W12.7 shared components exist in `src/ds`** — `grep -rnE 'NodeCard|ReadinessStrip|AttachDrawer|SelectionBar|DeltaPanel|TraceRail' src/` returns exactly one hit, the private portal tile `function NodeCard({ node, onPick })` at `src/views/Portal.jsx:2078`. Eleven of the 24 POs cover more than one unit, so a receiving screen without multi-select is wrong about 46% of the estate's history.
HAND-OFF  Assets → Projects. **MISSING.** The `TASKS` keys are, verbatim, `id, projectId, parentId, title, description, status, priority, assigneeId, watcherIds, tags, startDate, dueDate, completedAt, estimateHours, timeSpentHours, milestone, dependencies, checklists, fields, createdAt, updatedAt` — no `assetId`, no `locationId`, no `contractId`. The field would be `task.assetIds[]` and `project.locationIds[]`.

STEP 6
  MODULE   Projects
  SCREEN   `docs/design/specs/2026-08-23-projects.md#3. Done is a criteria check`
  DOES     James opens `prj-office-move` — MOVE, Chicago Office Move, in_progress, owner Linda Martinez — and reads the two tasks that are about the estate.
  SYSTEM   The project carries `locationId: 'loc-chi'`. Nothing reads it.
  SEES     `tsk-mov-05` "Decommission and wipe 40 desktops at the old site · Emma Williams · not started · due 29 Sep", `tsk-mov-06` "Update every asset location record to the new Chicago HQ · Alex Rivera · not started · due 2 Oct".
  BREAKS   **The project asks the estate for something the estate cannot hear.** `prj-office-move.locationId` is `'loc-chi'` and is read by no view. Measured, loc-chi holds **9** hardware units and **0** of category desktop — the 11 models are laptop 4, network 2, and one each of phone, monitor, printer, server and tablet. `tsk-mov-05` names 40 desktops that do not exist; `tsk-mov-06` is a 9-record bulk move with no multi-select in the product.
  BREAKS   **The disposal vendor and its cost sit on the task as custom fields nothing else can read.** `tsk-mov-05.fields` is `{ 'cf-mov-vendor': 'SecureCycle IT Disposal', 'cf-mov-cost': 3200, 'cf-mov-po': false }`, and no asset, contract or history event has anywhere to receive them.
HAND-OFF  Projects → Assets. **MISSING** in the same direction: no task can name a unit, so the 9 records `tsk-mov-06` is about have to be found by hand.

STEP 7
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#1. The estate node card` (the site tier)
  DOES     Opens Chicago HQ to find the nine records and the people they belong to.
  SYSTEM   `LocationDetail` (`src/views/Assets.jsx:1562`) partitions the units here into shared / personal / stock and resolves `personName` for the site lead and each holder.
  SEES     "Chicago HQ · Office · 210 N Wacker Dr · Site lead Linda Martinez · Desks 180 · 9 here · $0 at sites below." Six holders named, through the units they hold.
  BREAKS   **The site screen cannot show who is there.** `LocationDetail` receives `directory` and uses it only for `personName` (`src/views/Assets.jsx:1597`, and inside `MiniAssetRow`). There is no roster, though `DIRECTORY[].locationId` is populated for all 17 people. Chicago HQ has **7** people; the screen shows the 6 who hold a unit there and never mentions James Brown, who is standing in it.
  BREAKS   **The site record is a modal too.** `LocationDetail` renders as `<Modal>` at `src/views/Assets.jsx:1575`, and its only footer action is a Done button. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
HAND-OFF  Assets → Business Rules. **MISSING as behaviour.** The only rule that would move a unit out of stock is `rule-laptop-repair-loaner`, and no create path calls the executor.

STEP 8
  MODULE   Business Rules
  SCREEN   `docs/design/specs/2026-08-23-config.md#4. Replay`
  DOES     James asks whether anything moves the spares by itself.
  SYSTEM   `rule-laptop-repair-loaner` (`src/store/seed/rules.js:325-341`) fires on_create when `ticket.subformId is sf-laptop-repair` AND `requester.isExternal is_false`, and creates a task for Emma.
  SEES     The rule, enabled, in the list. The tester replays it against a hand-built sample.
  BREAKS   **The one rule that would move a unit names a stockroom that holds nothing.** Its task title reads "Issue a loaner laptop from the Chicago spares pool" (`src/store/seed/rules.js:340`); measured, **all 5 in-stock units are at Bolingbrook Warehouse and loc-chi holds 0**.
  BREAKS   **It has never run.** `runRules` (`src/views/BusinessRules.jsx:204`) has exactly one caller, the tester's `useMemo` at `:1879`. Cluster F owns the rule journey; this cluster names the boundary and stops.
ENDS      PO-2026-0177 is three rows James did not create, two of which found their cover in the seed and one of which never will; `tsk-mov-06` is still not_started and its nine records still say Chicago HQ. James knows the batch arrived because he signed the courier's screen, which is the only record of it that behaved like one.
```

---

### JC3 — Hold the internal licence position, and try to act on it

```
JOURNEY: Read the licence exposure and take a seat back from somebody
PERSONA: Emma Williams `usr-emma` · IT Manager · IT · Northwind Systems — agent, jobFunction `it-support`, loc-chi, manager Alex Rivera. Responsible owner on 10 of the 11 asset models and on `lic-crowdstrike` and `lic-duo`.
TRIGGER: The Compliance tab's headline — **$109,974 of exposure · $5,400 unlicensed · $104,574 reclaimable · $388,534 of licence spend a year** (the reconciled figures, replicating `src/views/Assets.jsx:1913-1917` and `:265-268`).

STEP 1
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#4. The position — 31 held, 25 owned, 5 named`
  DOES     Opens Compliance and reads the four tiles.
  SYSTEM   `licensePosition` (`src/views/Assets.jsx:251-262`) derives owned − allocated for each of the 14 software records; the totals reducer accumulates risk, reclaim, spend and unpapered (`:1913-1917`).
  SEES     Four tiles, then "Over-deployed — fix or buy up" with two cards, then "Under-used — money already spent" with two.
  BREAKS   **The numbers are not switches.** `ExposureTile` (`src/views/Assets.jsx:2077`) is a `Card` with no `onClick`, while the design system's `Stat` (`src/ds/primitives.jsx:398`) is a `<button>` taking `active` and `onClick` and is used **28 times across six other views** (Catalog 9, BusinessRules 4, DesignSystem 4, Learning 4, Problems 4, ServiceCatalog 3; Assets uses it 0 times). The screen carrying the largest derived figures in the product is the one place a number cannot filter the list under it.
  BREAKS   **A licence 11% idle reads "compliant".** `licensePosition` requires BOTH `delta >= 3` AND `delta / seatsOwned >= 0.2` (`src/views/Assets.jsx:259`). CrowdStrike Falcon Enterprise sits at 240 owned / 213 held — 27 idle device seats at $79, **$2,133** — clears the first test, fails the second, and never appears. Zoom's 86 idle shouts on the same screen.

STEP 2
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#4. The position — 31 held, 25 owned, 5 named`
  DOES     Opens the worst card: Figma Organization.
  SYSTEM   `FindingCard` (`src/views/Assets.jsx:2092-2128`) renders product, vendor, renewal date, exposure, the allocated/owned chips, the action prose and a contract line.
  SEES     "Figma Organization · Figma · renews Nov 30, 2026 · **$3,240 unlicensed** · 31 allocated · 25 owned · Over by 6 · **Reclaim 6 allocations, or add 6 seats at $540 each.** · No contract on file — paper it before the next renewal."
  BREAKS   **The instruction is arithmetically impossible.** `action={`Reclaim ${Math.abs(pos.delta)} allocations, or add ${Math.abs(pos.delta)} seats …`}` — `src/views/Assets.jsx:1966`. Figma has **8** allocations totalling **31 seats**: five of 1 seat each and three of 14, 8 and 4. There is no subset that frees exactly six, and reclaiming every named person frees five.
  BREAKS   **There is no control that adds a seat.** `seatsOwned` is read at 19 sites in `src/` and **written at none** (`grep -rn seatsOwned src/ | grep -v seed/`), and Assets has 0 `addTo(` calls. The only seat control in the module, `AllocationEditor` (`src/views/Assets.jsx:1304`), makes the overshoot worse, not better.
  BREAKS   **The screen never names the person who could fix it.** `FindingCard` does not render `license.managedById`, and neither does the compliance table, whose columns are Product · Model · Owned · Allocated · Position · Per seat · Exposure · Renews (`src/views/Assets.jsx:1988`). Emma reads $3,240 of Mike Chen's exposure on a screen that never says Mike Chen.

STEP 3
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#4. The position — 31 held, 25 owned, 5 named` (the allocation table)
  DOES     Opens the licence record to see who holds the 31 seats.
  SYSTEM   The allocation rows render `{al.seats} seats` and either a person or a location (`src/views/Assets.jsx:1372`).
  SEES     Mike Chen 1 · Jennifer Lopez 1 · Sarah Johnson 1 · Priya Raman 1 · David Wong 1 · New York Office 14 · Chicago HQ 8 · Remote / Home Office 4.
  BREAKS   **26 of 31 seats belong to a place, and a place cannot give one back.** Across the estate it is **1,114 of 1,136 allocated seats on 43 location rows**, against 22 seats on 22 person rows. There is no control that turns a place-seat into a holder, and no column that says who could hold it. `src/views/Assets.jsx:1372`.
  BREAKS   **A zero-seat allocation would count as one.** `reduce((n, al) => n + (al.seats || 1), 0)` — `src/views/Assets.jsx:243`. Latent, because all 65 seeded rows set `seats` and the only writer clamps to ≥1 (`:1319`) — but it is the arithmetic the whole compliance screen rests on.
  BREAKS   **Nothing in the suite checks a position.** `test/smoke.js` runs 842 assertions and never once computes owned-versus-allocated; `test/render-check.js:170` visits `#/assets` and nothing else, so the Compliance tab has never been mounted by CI. Both over-deployments pass green.

STEP 4
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#4. The position — 31 held, 25 owned, 5 named` (pane A, the reclaimable switch)
  DOES     Turns to the bigger number — $104,574 reclaimable — and asks whose seats they are.
  SYSTEM   Two products carry it: `lic-salesforce` at 60 owned / 18 held, 42 idle at $1,980 = **$83,160**; `lic-zoom` at 150 owned / 64 held, 86 idle at $249 = **$21,414**. `FindingCard` prints "Drop to {n} seats at renewal and save …" (`src/views/Assets.jsx:1977`).
  SEES     "Sales Cloud Enterprise · Salesforce · renews Oct 31, 2026 · $83,160 per year · 18 allocated · 60 owned · Drop to 18 seats at renewal and save $83,160 a year."
  BREAKS   **The reclaimable figure names nobody either.** Salesforce's 18 held seats are 3 person rows — Robert Smith, Tom Alvarez, David Wong — and **15 seats on two places**, Chicago HQ 9 "Inside sales pod" and New York Office 6 "Field sales". Zoom is worse: **all four of its allocation rows are locations, so 0 of its 64 held seats name a person.** Dropping to 18 or to 64 means telling somebody, and there is nobody on the record to tell.
  BREAKS   **The saving is addressed to a renewal the screen cannot reach.** "Drop to 18 seats at renewal" (`src/views/Assets.jsx:1977`) points at `ctr-salesforce`, whose notice deadline is 2026-09-16 — **24 days away** — and there is no link from this card to that contract and no field on that contract to record the drop.
HAND-OFF  Assets → Workspace. **MISSING.** `lic-figma` and TKT-4814 are about the same eight seats and share no field. `apr-2.context` carries `{ requesterId, ticketId, answers }` where `answers.seats` is literally `8`, and `apr-2.targetType` is `'ticket'` — `TARGETS` (`src/views/Approvals.jsx:179-191`) has 11 rows reaching 8 sections and none of them is a licence. The field would be `ticket.licenceId` written beside `serviceItemId` at `src/views/Portal.jsx:907`, and `approval.context.poolId`. Emma reaches TKT-4814 by ⌘K.

STEP 5
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#4. The Work Record`
  DOES     Opens TKT-4814 — "Request: 8 Figma Enterprise seats for the design systems work", raised by Priya Raman, assigned to James Brown, pending since 2026-08-15.
  SYSTEM   The record resolves its queue, its labels and its one link, `{type:'approval', id:'apr-2'}`.
  SEES     "Procurement · pending · needs-finance-review, software." Nothing about Figma's position.
  BREAKS   **The demand and the pool never meet.** Buying the 8 seats takes Figma from 6 over to 2 spare; the ticket does not say so, the approval does not say so, and the compliance screen does not know the request exists.
  BREAKS   **The sign-off is stuck on a clock that ran out a week ago.** `apr-2` stage 2 "Finance review" is `awaiting` with `dueAt: 2026-08-16T18:00` against `queue-finance` → Michael Garcia and Alex Rivera. Stage 3 needs a quorum of 2 from Robert Smith, David Wong and Jennifer Lopez — and Jennifer already approved stage 1, which `canDecide()` permits (`src/lib/approvals.js:202`).
HAND-OFF  Workspace → Products, carried by `serviceItem.subformId` → `sf-svc-figma-seat`, whose `fulfils` is `{ kind: 'software', licenceId: 'lic-figma' }`.

STEP 6
  MODULE   Products
  SCREEN   Screen 19 — Provisioning (`docs/design/specs/2026-08-23-catalog.md#05-assets`)
  DOES     Emma checks what the catalog will do the next time someone asks.
  SYSTEM   `fulfilmentOf` (`src/views/ServiceCatalog.jsx:334-351`) resolves the intake's `fulfils` to `lic-figma`; `seatPosition` (`:368-372`) recomputes the position from `allocations` rather than storing it; `FulfilChips` (`:1081-1112`) prints it.
  SEES     On the `svc-figma-seat` card: "Figma Organization" and, beside it, "**6 over 25**".
  BREAKS   nothing on this leg — Products can see the estate, and the number is derived from the same `allocations` array the Assets screen reads, so the two cannot disagree. **Credit this join.**
  BREAKS   **The reverse does not exist.** `src/views/Assets.jsx` never reads `serviceItems` or `subforms`, so no licence record can answer "what can be requested of this?". Measured: **8 of 23 service items declare a provisioning target** (4 hardware models, 4 licences); 7 of 11 models and 9 of 14 licences are reachable from no intake.
  BREAKS   **The intake's declaration has no editor.** `subform.fulfils` has no control anywhere in `src/views/Forms.jsx` (`grep -rn fulfils src/views/Forms.jsx` → nothing), while the item's weaker fallback `assetModelId` does have one (`src/views/ServiceCatalog.jsx:1887`). An author can declare the fallback and not the thing `fulfilmentOf` actually prefers.
ENDS      Emma has read $3,240 of exposure, found the eight seats that would clear it sitting in a pending ticket she cannot link, and closed the tab. Nothing she did changed a number, because the module she started in cannot write one.
```

---

### JC4 — Decide a renewal before the notice window closes

```
JOURNEY: Serve notice on a contract before its deadline passes
PERSONA: James Brown `usr-james` · Procurement Specialist · Operations · Northwind Systems — owner of `auto-renewal-alert` and of five of the thirteen contracts (Adobe VIP, Microsoft EA, Zoom, Slack, Verizon).
TRIGGER: It is 2026-08-23. Three contracts sit inside 90 days carrying **$141,840** of annual value, and the tightest notice deadline in the estate is **8 days** away.

STEP 1
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#5. The renewal decision`
  DOES     Opens the Contracts tab and reads the renewal band.
  SYSTEM   `ContractsTab` decorates each contract with `days = daysUntil(endDate)` and `noticeDays = daysUntil(addDays(endDate, -noticeDays))` (`src/views/Assets.jsx:1679-1682`), then splits the list at 90 days.
  SEES     "Renewing in the next 90 days — Measured from Aug 16, 2026." Three cards: Cisco SmartNet 45 days, Adobe VIP 54, Salesforce 76.
  BREAKS   **Every day-count is seven too high.** `NOW` is pinned to `2026-08-16T09:00:00` (`src/store/store.js:189`) and the section header says so out loud (`src/views/Assets.jsx:1713`). The real figures on 2026-08-23 are **38 / 47 / 69**. No contract changes band across the two clocks, so nothing looks wrong — every number is simply a week stale.

STEP 2
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#5. The renewal decision` (pane A)
  DOES     Reads the worst card first: Cisco SmartNet Total Care, $14,400, ends 2026-09-30, 30-day notice.
  SYSTEM   `RenewalCard` (`src/views/Assets.jsx:1764`) colours on `days <= 30 ? 'red' : 'amber'` (`:1766`), computes `noticePassed` (`:1768`), and wraps the entire notice paragraph in `{contract.autoRenew && (` (`:1787`).
  SEES     "Cisco SmartNet Total Care · Cisco (via Presidio) · Hardware maintenance · **45** days left · $14,400 · **Manual** · Priya Raman." Amber. And then nothing.
  BREAKS   **The contract with the tightest deadline is the one the card says nothing about.** `ctr-cisco-smartnet` is `autoRenew: false`, so the notice paragraph at `src/views/Assets.jsx:1789-1791` never renders — and its notice deadline is **2026-08-31, eight days away**. The card that most needs a red line is the one card that cannot have one.
  BREAKS   **The urgent branch is dead on seeded data.** `noticePassed = noticeDays < 0` (`src/views/Assets.jsx:1768`) is false for **0 of 13** contracts on both clocks, so the red copy at `:1789-1790` has never rendered. The narrowest slack in the estate is Adobe VIP at 17 days.

STEP 3
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#5. The renewal decision` (pane B, the decision)
  DOES     Opens the contract to record what to do.
  SYSTEM   `ContractDetail` (`src/views/Assets.jsx:1798`) renders a `<Modal>`, gates its notice Banner on `autoRenew` again (`:1832`), and prints the deadline once regardless, inside the Facts grid (`:1848`).
  SEES     "Notice period · 30 days · Decide by Aug 31, 2026" in a three-column fact grid, and a footer that reads "5 assets and 0 licences covered" next to a **Done** button.
  BREAKS   **There is nowhere to record a decision.** `ContractDetail`'s only footer action is `<Button variant="soft" accent="lime" onClick={onClose}>Done</Button>` (`src/views/Assets.jsx:1820`). The CONTRACT keys are `id, name, vendor, type, startDate, endDate, value, currency, autoRenew, noticeDays, ownerId, status, assetIds, licenseIds, notes` — no decision, no `decidedAt`, no `noticeServedAt`, no implied seat count.
  BREAKS   **The prominent deadline is gated twice.** The amber/red Banner at `src/views/Assets.jsx:1832` is also wrapped in `contract.autoRenew`, so for the four manual contracts the eight-day deadline survives only as a grey hint inside a fact cell.
  BREAKS   **The person who owns the deadline cannot be given the work.** `ctr-cisco-smartnet.ownerId` is `usr-priya`, and Priya Raman is in `DIRECTORY` and not in `AGENTS`. She owns the tightest deadline in the estate and cannot appear in an assignee picker.

STEP 4
  MODULE   Assets
  SCREEN   NONE — The estate the day after (`DeltaPanel`; specced at `docs/design/specs/2026-08-23-assets.md#5. The renewal decision` pane C, built nowhere)
  DOES     Tries to compare "renew at 18 seats" with "let it auto-renew at 60" on Salesforce.
  SYSTEM   Nothing computes it. `licensePosition` gives the position now and there is no second state to compare it to.
  SEES     The licences-covered row: "Sales Cloud Enterprise · Salesforce · 18 of 60 seats allocated · Under-used."
  BREAKS   **The biggest saving in the estate has no arithmetic on screen.** `ctr-salesforce` auto-renews on 2026-10-31 at $118,800 with a 45-day notice — deadline 2026-09-16, **24 days away** — over a licence with 42 idle seats worth **$83,160**. Nothing in the product multiplies the second by the first.
HAND-OFF  Assets → Automations. **MISSING as a record and as a route.** `auto-renewal-alert` is authored entirely against `asset.*` while the contract lives in a different collection with a different date key (`endDate`, not `renewalDate`), and Assets has 0 outbound navigations. James crosses by the sidebar.

STEP 5
  MODULE   Automations
  SCREEN   `docs/design/specs/2026-08-23-config.md#6. The Run Log`
  DOES     Opens `auto-renewal-alert` — "Licence and contract renewal alerts", his own workflow, 7 nodes, active.
  SYSTEM   The canvas draws a sticky note, a Monday 07:00 cron, a filter, a loop, a createTask, an email and a Slack digest. `planRun` (`src/views/Automations.jsx:636`) simulates against `automation.sample` (`:640`).
  SEES     One run in the log: `run-8731`, success, "Schedule — Monday 07:00 CT", 2026-08-10, 5,211 ms, **7 items**.
  BREAKS   **The filter can never match, by construction.** `src/store/seed/automations.js:369-370` ANDs `{ field: 'asset.renewalDate', op: 'within_days', value: 60 }` with `{ field: 'asset.cost', op: 'gte', value: 1000 }`. Measured over all 52 assets: **0 carry both keys** — the 38 hardware records have `cost` and no `renewalDate`; the 14 software records have `renewalDate` and no `cost`. `run-8731` reports 7 items through that node.
  BREAKS   **The workflow named for contracts has no contract vocabulary.** The condition catalogue offers exactly three asset fields — `asset.kind`, `asset.cost`, `asset.renewalDate` (`src/lib/conditions.js:135-137`) — and **zero contract fields** (`grep -n contract src/lib/conditions.js` → nothing). No rule and no automation in this product can be authored against a contract, a warranty, a location or an allocation.
  BREAKS   **Its task title and its email target read fields no asset has.** `title: 'Renewal review — {{ $json.asset.name }} ({{ $json.asset.vendor }})'` against **0 of 52** assets carrying `name`; `target: '{{ $json.asset.ownerName }}'` against a model that stores `managedById`. And `queueId: 'queue-procurement'` against a TASK shape with no `queueId` key — **0 of 53 tasks have one**.
  BREAKS   **Its sample describes a different estate.** `sample.asset` is `Figma Organization — 60 seats`, `cost: 32400`, `renewalDate: '2026-09-24'`, `ownerName: 'Mike Chen'`. The real `lic-figma` is 25 seats, no `cost`, renewing 2026-11-30. Every demo of this workflow is a demo of a licence that does not exist.
  BREAKS   **Nothing runs it and nothing could.** `grep -rn "setInterval" src/` returns **0 matches**, so the Monday 07:00 cron cannot fire even in principle. Every `addTo`/`patchIn` in `src/views/Automations.jsx` lands on `automations` or `automationRuns` (9 sites), so `action.createTask` writes no task.
  BREAKS   **The purpose-built trigger sits unused while the cron reimplements it badly.** `'trigger.assetRenewalDue'` (`src/views/Automations.jsx:138-146`) carries `days` and `kind` config and is used by **0 of 5** seeded workflows — as is `action.updateAsset`, the only node type that could write back to this domain, whose target is a free-text `assetRef` (`:332`) with no `assets` source in `buildLookup.options` (`:594-602`).
  BREAKS   **The header quotes a volume the log cannot support.** `src/views/Automations.jsx:816-820` sums `a.stats` to **989 runs and 12 errors** in seven days; the run log holds **11 records with 3 errors**.
HAND-OFF  Automations → Workspace, carried by `action.createTask { queueId, assigneeId, dueDays }`. **MISSING as behaviour and as schema.**

STEP 6
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#4. The Work Record`
  DOES     Falls back to the only renewal work that exists: TKT-4817, assigned to him.
  SYSTEM   The ticket resolves `subformId: 'sf-license-renewal'`. That intake's fields are `ren-asset` (asset, required), `ren-vendor`, **`ren-decision` (select, required — "Renew as-is / Renew with more seats / Renew with fewer seats / Let it lapse / Move to a different vendor")**, `ren-seats`, `ren-cost`, `ren-date`, `ren-notes` (`src/store/seed/forms.js:341-350`).
  SEES     "TKT-4817 · Adobe Creative Cloud renewal — 14 seats due 30 September · Procurement · open · renewal, software, cost-saving · Jennifer Lopez."
  BREAKS   **The decision the whole area is missing is already collected, and thrown away.** `ren-decision` is a required five-verb select; the answer lands in `ticket.answers` (`src/views/Portal.jsx:909`) and no view reads `ticket.answers` back — **0 of 23 seeded tickets carry an `answers` key**. The contract record has no field to receive it either.
  BREAKS   **Three numbers on one ticket, none of which reconcile.** The title says 14 seats due 30 September. `lic-adobe-cc` is 12 owned and 15 allocated. `ctr-adobe-vip` ends 2026-10-09. Nothing on the screen resolves 14 against 12 against 15, or 30 Sep against 9 Oct.
  BREAKS   **The intake's own promise has already lapsed.** `sf-license-renewal`'s confirmation reads "Procurement will open the vendor conversation 45 days before the renewal date" (`src/store/seed/forms.js:335`). Cisco SmartNet is 38 days out and its notice window closes in 8.
ENDS      James has read three deadlines on a screen that is seven days behind, found no field to record what he decided, and gone back to a ticket whose intake collected the decision into a bag nothing opens. Cisco SmartNet still auto-continues on 2026-08-31 unless he emails Presidio himself.
```

---

### JC5 — THE TRIPLE — Hold a position on what we are entitled to

```
JOURNEY: Answer one question about three pools — how much of what we pay for is held by somebody we could name?
TRIPLE: Hold a position on an entitlement pool
  INTERNAL  Emma Williams `usr-emma` · IT Manager · IT · internal staff · address `Technology › Software › Design › Figma Organization` · clock `licence.renewalDate` 2026-11-30 = **99 days**, and **no contract on file**, so there is no notice clock at all · audience internal
  EXTERNAL  Dana Whitmore `con-1` · **IT Director, Lumen Retail Group** `org-lumen` · Enterprise · **420 seats** · VIP · CST · asking about her OWN entitlement, not somebody else's · address `Commercial › Customers › Enterprise › Lumen Retail Group` · clock **none exists** — an ORGANIZATION carries `id, name, domain, plan, seats, csm, since, healthScore` and no term, no renewal date and no notice days · audience external
  LEARNER   Cole Brennan `con-6` · **Founder, Fernbrook Studios** `org-fernbrook` · **Starter** · 12 seats · no CSM · PST · address `Commercial › Customers › Academy › Storefront Administrator (Academy)` · clock `enr-cole-launch.dueAt` 2026-08-10 = **13 days over** at 2026-08-23, status `enrolled` — he has never opened it · audience external
PERSONA: Emma Williams `usr-emma`, Dana Whitmore `con-1`, Cole Brennan `con-6`. One internal owner of a pool, one customer holding a plan, one learner holding a seat — the same question asked from inside the company, from inside a customer, and from inside a curriculum.
TRIGGER: A quarterly entitlement review across all three products on the substrate.

STEP 1
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#4. The position — 31 held, 25 owned, 5 named`
  DOES     INTERNAL Emma opens the Figma record. | EXTERNAL Dana signs in to ask how many of Lumen's 420 seats are actually being used. | LEARNER Cole opens the Academy to see what he still owes on the certification he bought.
  SYSTEM   Identical on all three in principle — owned minus held, an exposure rate, a holder and a date. `licensePosition` (`src/views/Assets.jsx:251-262`) implements it once. What varies: only the internal leg has a collection the function can be pointed at. `organizations` and `curricula` are never read by `src/views/Assets.jsx`.
  SEES     INTERNAL "Figma Organization · 25 owned · 31 allocated · Over by 6 · $3,240 · No contract on file." | EXTERNAL nothing — there is no organization record screen anywhere in `src/views`, and no customer-facing view of an entitlement at all. | LEARNER nothing — the Academy shows no progress and no due date, so a learner 13 days over sees the same page as one who has not started.
  BREAKS   **EXTERNAL — the arithmetic exists and the screen does not.** `org-lumen` carries `plan: 'Enterprise'` and `seats: 420` against **2** known contacts, so 418 seats are unaccounted for; across the four customers it is **1,717 contracted seats against 6 known contacts**. `org.seats` is read in exactly ONE place in the whole application — `<Fact icon={Users} label="Seats">…</Fact>` at `src/views/Workspace.jsx:1158`, a bare number on a ticket's requester panel. `src/lib/search.js:128` targets `['workspace','contacts', c.id]` and `grep -n "'contacts'" src/views/Workspace.jsx` returns nothing, so the search result for a contact points at a screen that does not exist. Breaks the external leg only, and it is this cluster's headline.
  BREAKS   **LEARNER — a curriculum has no pool to be over or under.** `CURRICULA` keys are `id, name, summary, jobFunction, audience, status, ownerId, updatedAt, targetDays, certificate, certificateName, courseIds, note, competencies`. No seat count, no cap, no cohort size, no cost. The learner leg can carry a clock and a holder and cannot carry an entitlement. The field would be `curriculum.seats` and `curriculum.costPerSeat`, mirroring `asset.seatsOwned` / `costPerSeat`.
  BREAKS   **ALL THREE — the address cannot render.** Every leg's breadcrumb opens with a `class` tier and uses a `category` tier. Measured: `CATALOG` has 6 roots, all `type: 'product'`; `CHILD_TYPE = { product:'subcategory', subcategory:'item' }` (`src/views/Catalog.jsx:49`); there are **0** nodes of type `category` and **0** of type `class`. Two of the five tiers in every spec breadcrumb do not exist in data. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]

STEP 2
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#4. The position — 31 held, 25 owned, 5 named` (the allocation table)
  DOES     INTERNAL Emma reads the eight Figma allocations. | EXTERNAL Dana looks for the roster behind her 420 seats. | LEARNER Cole looks for where he left off.
  SYSTEM   Identical shape on all three: a holder, a start date, a note. `licence.allocations[]` is `{ id, type, personId, locationId, seats, since, note }`; `contacts` carry `orgId`; `enrollments` carry `{ learnerId, courseId, curriculumId, assignedById, assignedAt, dueAt }`. Only the first is read by a position screen.
  SEES     INTERNAL "New York Office 14 · Chicago HQ 8 · Remote / Home Office 4 · Mike Chen 1 · Jennifer Lopez 1 · Sarah Johnson 1 · Priya Raman 1 · David Wong 1." | EXTERNAL nothing addressed to her — the only place `org.seats` renders is a bare number on an AGENT's ticket panel (`src/views/Workspace.jsx:1158`), which Dana cannot reach. | LEARNER nothing — `grep -n "enrollment" src/views/Portal.jsx` returns 0 matches.
  BREAKS   **INTERNAL — the reclaim addresses nobody.** "Reclaim 6 allocations, or add 6 seats at $540 each" (`src/views/Assets.jsx:1966`) against 8 allocations of which 3 name a place holding 26 of the 31 seats. Chicago HQ's 8 "Brand studio" seats sit at a site with 7 directory people and no roster on the site screen (`src/views/Assets.jsx:1562`). Breaks the internal leg only.
  BREAKS   **LEARNER — the assigner is recorded on every row and rendered on none.** `enrollment.assignedById` is populated on all 37 records — Lisa Park 22, Alex Rivera 12, Emma Williams 1, Devon Okafor 1, Nadia Haddad 1 — and appears on no screen; the live writer sets it to `null`. `enrollment.attempts` is written once as 0 and never incremented.
  BREAKS   **LEARNER — the pool is not derived from anything.** `cur-it-support` targets `jobFunction: 'it-support'` and exactly **1 of the 17 directory people** holds that job function (Emma Williams) — against **8 enrolments**, seven of them people whose job function is something else. Measured tally: support-agent 4, product 3, sales 2, marketing 2, and one each of service-ops, it-support, procurement, people-ops, finance, facilities; **8 of the 11 job functions have no curriculum at all**.
  BREAKS   **ALL THREE — the frozen clock moves two of the three overdue counts.** `NOW` is 2026-08-16 (`src/store/store.js:189`). Beatriz Salas reads 4 days over instead of 11; Cole Brennan reads 6 instead of 13; Sam Whitfield's `enr-sam-tooling` reads not-yet-due instead of 2 days over.
HAND-OFF  Assets → Products, carried by `subform.fulfils.licenceId` → `lic-figma` (internal leg only). WORKS one way: `seatPosition` (`src/views/ServiceCatalog.jsx:368-372`) prints "6 over 25" on the Figma item card. The external and learner legs have no equivalent, because no intake declares a plan or a curriculum as its target.

STEP 3
  MODULE   Products
  SCREEN   Screen 19 — Provisioning (`docs/design/specs/2026-08-23-catalog.md#05-assets`)
  DOES     INTERNAL Emma opens `svc-figma-seat`. | EXTERNAL Lisa opens `svc-extra-seats`. | LEARNER Lisa looks for the orderable that seats a learner.
  SYSTEM   `fulfilmentOf(item, subforms, assetModels, licences)` (`src/views/ServiceCatalog.jsx:334-351`) reads the intake's `fulfils`, then falls back to `item.assetModelId`, then returns `{ kind: 'none' }`. Identical code on all three; only the internal item has a target.
  SEES     INTERNAL "Figma editor seat · $45 a month · Software & Licences · **Figma Organization · 6 over 25**." | EXTERNAL "Additional Storefront seats · $29 a seat a month · Customer Services · Seats are added within a business day and appear prorated on your next invoice." No provisioning chip. | LEARNER nothing — no service item declares a curriculum.
  BREAKS   **EXTERNAL — the external half of the catalog provisions nothing.** All four `audience: 'external'` service items — `svc-extra-seats`, `svc-sandbox-tenant`, `svc-premium-support`, `svc-onboarding-help` — declare no `fulfils` and no `assetModelId`, so the Provisions lens (`src/views/ServiceCatalog.jsx:478-481`) is **100% internal by construction**. Measured: 8 of 23 items carry a target, 15 do not, and all four external items are among the 15. The one that most obviously should point at a pool promises "Seats are added within a business day" (`src/store/seed/servicecatalog.js:1183`) and points at nothing. The field would be a third arm on the two-arm shape: `subform.fulfils = { kind: 'plan', orgId }`.
  BREAKS   **LEARNER — a placement has no orderable.** The only automation node that seats a learner, `action.enrollCourse`, exists on `auto-onboarding` and writes nothing (STEP 5). No service item, no intake and no catalog leaf can put somebody on `cur-customer-admin`.
HAND-OFF  Products → Portal, carried by `serviceItem.audience` × `form.audience` through `audienceMatch` (`src/views/Portal.jsx:176-180`, applied at `:618` and `:622`). WORKS.

STEP 4
  MODULE   Portal
  SCREEN   NONE — The customer's own account (ships nowhere; the portal has no account or seats surface)
  DOES     EXTERNAL Dana Whitmore opens `form-storefront-support` and orders seats. | LEARNER Cole Brennan opens the same portal's Academy tab. | INTERNAL Priya Raman orders a Figma seat from the Employee Help Centre.
  SYSTEM   On the external form the Service door shows exactly `svc-cat-customer` and its four items; the 19 internal items are filtered out at `src/views/Portal.jsx:618`. Submitting writes a ticket into `queue-support` with `answers['es-qty']` and closes.
  SEES     EXTERNAL a receipt: "Seats are added within a business day and appear prorated on your next invoice." Nothing about 420, nothing about 418 idle. | LEARNER the same course page every visitor sees. | INTERNAL a receipt naming `pol-spend-500` and Jennifer Lopez.
  BREAKS   **EXTERNAL — ordering seats increments nothing.** `sf-svc-extra-seats.fulfils` is `null` and `svc-extra-seats` has no `assetModelId`, so `fulfilmentOf` returns `{kind:'none'}` and the submit writes one ticket (`src/views/Portal.jsx:922`) and stops. `org.seats` stays 420 whatever the answer to "How many seats?" was. This is an operation reporting a success it did not achieve.
  BREAKS   **LEARNER — the portal cannot see an enrolment.** `grep -n "enrollment" src/views/Portal.jsx` → **0 matches**. Cole Brennan's `enr-cole-launch` is 13 days overdue and never started; the portal shows him the same page Dana Whitmore sees at 4 of 7 lessons done. Cluster D owns the learner screen; this cluster owns the position it should be a row in.
  BREAKS   **ALL THREE — the estate is internal by omission, not by declaration.** **0 of 52 assets and 0 of 9 locations carry an `audience` key**, and `audienceMatch` returns `true` for a missing audience (`src/views/Portal.jsx:178`), while `Catalog.jsx:869` and `:440` both tell an author the same record is Internal. Two sites default one way and the runtime defaults the other; the day an estate record reaches a portal surface it is visible to every audience.
HAND-OFF  Portal → Assets. **MISSING on all three legs.** The internal leg's order at least names its licence through `subform.fulfils`; the external order names no `orgId` and the learner has no pool to be named in. All three crossings are made by the sidebar.

STEP 5
  MODULE   Assets
  SCREEN   NONE — Name a holder (specced as the "Who could hold it" column of `docs/design/specs/2026-08-23-assets.md#4`; built nowhere)
  DOES     INTERNAL Emma tries to turn Chicago HQ's 8 Figma seats into eight names. | EXTERNAL Lisa tries to record who holds Lumen's 420. | LEARNER Lisa tries to seat the next cohort on `cur-customer-admin`.
  SYSTEM   Identical in principle on all three: take a place-seat, resolve the people at that place from `directory[].locationId`, and rewrite the row as named holders. `AllocationEditor` (`src/views/Assets.jsx:1304`) is the only writer of any of it, and it writes only onto a licence.
  SEES     INTERNAL "Chicago HQ · 8 seats · since Jun 1, 2025 · Brand studio", with a remove control and an add control and nothing between them. | EXTERNAL nothing. | LEARNER nothing.
  BREAKS   **INTERNAL — there is no "who could hold it".** The seven people at Chicago HQ are one filter away (`DIRECTORY.filter(p => p.locationId === 'loc-chi')`) and `LocationDetail` does not list them (`src/views/Assets.jsx:1562`), so converting a place-seat means deleting a row of 8 and typing eight names into a control that adds one at a time (`:1319-1330`). The estate-wide figure is **1,114 place-seats across 43 rows**.
  BREAKS   **EXTERNAL — there is no row to edit.** `org-lumen` has `seats: 420` and two contacts, and no collection joins a contact to a seat. The field would be `organization.allocations[]`, the same `{ type, personId, seats, since, note }` shape `licence.allocations[]` already uses.
  BREAKS   **LEARNER — the assigner is the only writer and it writes null.** An enrolment carries `assignedById` on all 37 seeded records and the live writer sets it to `null`; nothing renders it; and there is no cap to seat against.
HAND-OFF  Assets → Automations, carried by `action.enrollCourse { courseId, curriculumId }` on `auto-onboarding`'s `onb-course` node — the only node in the product that seats anybody on anything. Lisa crosses by the sidebar.

STEP 6
  MODULE   Automations
  SCREEN   `docs/design/specs/2026-08-23-config.md#6. The Run Log`
  DOES     Lisa checks the one workflow that touches any pool: `auto-onboarding`, 13 nodes, owner Patricia Davis.
  SYSTEM   Its `onb-course` node is `action.enrollCourse` against `crs-support-foundations` / `cur-support-agent`. `planRun` (`src/views/Automations.jsx:636-640`) simulates against `automation.sample` and writes only `automations` and `automationRuns`.
  SEES     The node, drawn, with a `demo` pin, in a run that reports success.
  BREAKS   **The only node in the product that could seat a learner writes nothing.** Every `addTo`/`patchIn` in `src/views/Automations.jsx` targets `automations` or `automationRuns` (9 sites), and **38 of 38 executable nodes carry a `demo` pin**, so the run is theatre by construction.
  BREAKS   **ALL THREE — the readiness strip does not exist.** The five derived counts the design record calls the spine (`docs/design/specs/2026-08-23-assets.md#1. The estate node card`) need `ReadinessStrip`, `NodeCard`, `AttachDrawer` and `SelectionBar`, and **0 of the 6 W12.7 components are in `src/ds`** — the single grep hit is a private portal tile at `src/views/Portal.jsx:2078`. Every leg of this journey assumes them.
ENDS      Emma can state Northwind's Figma position to the seat and cannot name 26 of the holders. Lisa can state neither of hers: Lumen's 418 idle seats have no screen, and the Academy's two overdue learners have no pool to be counted against. The arithmetic is written once, in `licensePosition`, and pointed at one of the three products.
```

---

### JC6 — Leaving: return the unit, attest the wipe, put the seats back

```
JOURNEY: Close out a departure so the estate is smaller by the right amount
PERSONA: Patricia Davis `usr-patti` · HR Director · People · Northwind Systems — agent, jobFunction `people-ops`, loc-chi, manager Alex Rivera. Assignee of TKT-4820.
TRIGGER: **TKT-4820** "Offboarding: Marcus Bell, last working day 21 August" — queue-people, requester Robert Smith, assignee Patricia Davis, in_progress, high, labels `offboarding, access-review`, source portal, `subformId: sf-offboarding`, raised 2026-08-14T09:35. Today is 2026-08-23 — **two days past the last working day**, and TKT-4820 is one of the 6 tickets breaching at the app clock.

STEP 1
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#4. The Work Record`
  DOES     Patricia opens TKT-4820 to see what is outstanding.
  SYSTEM   The record resolves `sf-offboarding`, whose fields are `off-person` (user, required), `off-last-day`, `off-reason`, `off-immediate`, `off-escort`, `off-mailbox`, `off-equipment` (`src/store/seed/forms.js:404-415`).
  SEES     Title, requester, assignee, priority, labels, and a breach clock. `ticket.links` is `[]`.
  BREAKS   **The subject of the offboarding is not a person.** "Marcus Bell" appears exactly once in `src/`, as free text inside a ticket title (`src/store/seed/service.js:627`). He is not in `DIRECTORY` (17 records). `off-person` is a REQUIRED field of type `user`, and **0 of 23 seeded tickets carry an `answers` object**, so the one expression that would list what he holds — `ASSETS.filter(a => a.assignedToId === answers['off-person'])` — has no input. The identical hole sits on the new hire: "Aisha Rahman", `src/store/seed/service.js:483`.
  BREAKS   **The offboarding's own approval policy has never run.** `pol-offboarding` is the **one policy of seven with zero live approvals** (the other six are all referenced by the 7 seeded approvals). Its first stage escalates to `department_head` for People, which filters `department === 'People' && role === 'manager'` (`src/lib/approvals.js:108-110`) — and the only `role: 'manager'` people are in Sales, Marketing and Product. It resolves to `[]`.

STEP 2
  MODULE   Workspace
  SCREEN   NONE — The leaver's holdings (specced nowhere; the closest drawn thing is the person record, which CONTRACT §8 records as owned nowhere)
  DOES     Asks what Marcus holds: units, seats, enrolments, access.
  SYSTEM   Nothing. There is no person record screen; `DIRECTORY` is read by one view.
  SEES     The `off-equipment` answer would have been one of four sentences — "Handing back in person / Courier pickup arranged / Already returned / Nothing to return" (`src/store/seed/forms.js:414`).
  BREAKS   **The intake asks how equipment comes back and never which units.** A person's actual holdings are one filter away — 15 of the 17 directory people hold at least one unit; James Brown and David Wong hold none — and the form collects a sentence instead. The typed field would be `ticket.assetIds[]`, sitting beside `catalogItemId` at `src/views/Portal.jsx:906`.
HAND-OFF  Workspace → Products. **MISSING.** An offboarding should spawn a return, and no field joins `tkt-4820` to a `sf-return-hardware` submission. `LINK_META` (`src/views/Workspace.jsx:107-113`) declares problem / change / ticket / approval / task and no asset and no creator; `tkt-4820.links` is `[]`. The field would be `ticket.links[] { type: 'ticket', id }` written by whatever closes an offboarding.

STEP 3
  MODULE   Products
  SCREEN   Screen 19 — Provisioning (`docs/design/specs/2026-08-23-catalog.md#05-assets`)
  DOES     Patricia opens `cat-i-return-equipment` to see what the catalog promises a leaver.
  SYSTEM   The item resolves `knowledgeIds: [kb-return-equipment, kb-onboarding-checklist]` and `subformIds: [sf-return-hardware]`; the catalog panel also lists the assets that name this item through `asset.catalogItemIds`.
  SEES     "Equipment to return — Prepaid label, wipe confirmation and the asset record hand-back. Required within 5 days of a leave date." (`src/store/seed/catalog.js:89`) Under it, a list of linked assets.
  BREAKS   **The catalog sells "the asset record hand-back" and the link is inert at both ends.** The linked-asset rows are a plain `<div>` with no `onClick` (`src/views/Catalog.jsx:1273`) titled `labelOf(asset, asset.id)` (`:1277`) — which resolves to the raw id, since `labelOf` reads `title || name || label` and **0 of 52 assets carry any of the three**. And `src/views/Catalog.jsx:1166` tells the reader, verbatim, "Links are edited on the asset record, in the Assets module", where the field is a read-only Facts cell (`src/views/Assets.jsx:855`) with no editor anywhere in the repo.
  BREAKS   **The links themselves are wrong for 11 records.** `CI_DEVICE = ['cat-i-monitor', 'cat-i-desk-accessories']` (`src/store/seed/assets.js:60`) is applied to every non-laptop, so three data-center servers and two top-of-rack switches sit under "Keyboard, mouse or headset not working".
HAND-OFF  Products → Portal, carried by `item.subformIds` → `sf-return-hardware`.

STEP 4
  MODULE   Portal
  SCREEN   NONE — The return, as the leaver sees it (ships today as the generic intake renderer; unspecced)
  DOES     Marcus, or Patricia on his behalf, submits the return form.
  SYSTEM   `sf-return-hardware` routes to `queue-it`, declares `fulfils: null` and no approval policy. Its `ret-asset` field is a required `asset` type (`src/store/seed/forms.js:275`). Submit writes one ticket (`src/views/Portal.jsx:922`).
  SEES     A receipt: "**The asset record moves to In Transit as soon as the courier scans it.**" (`src/store/seed/forms.js:269`)
  BREAKS   **The return form promises a state change that has no writer.** `patchIn('assets', …)` is reachable from exactly three call sites, all inside Assets — `src/views/Assets.jsx:984`, `:1323`, `:1333` — and none of them is on any submit path. No ticket in the product can move an asset to `in_transit`; `in_transit` is a seed-only state. This is the same failure class as a delete confirm that promises a cascade it does not perform.
  BREAKS   **The required asset field reads "undefined".** `ret-asset` renders through `src/views/Portal.jsx:3403`, whose option label is `${x.name} · ${x.assetTag}` against **0 of 52** assets carrying `name`. Six intake fields across the seed are of type `asset` — `sf-laptop-repair.repair-asset`, `sf-return-hardware.ret-asset`, `sf-license-renewal.ren-asset`, `sf-svc-new-laptop.lap-old-asset`, `sf-svc-adobe-seat.ad-machine`, `sf-svc-vpn-access.vpn-asset` — all six required, all six rendered the same way.
HAND-OFF  Portal → Assets, carried by `answers['ret-asset']` — a real asset id in an untyped answer key, written at `src/views/Portal.jsx:909`. **PARTIAL and unread**: it is the closest thing to a ticket → asset join in the product, and it is a string in a bag no view opens.

STEP 5
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#6. Leaving — return, wipe, dispose`
  DOES     Emma takes the unit back, wipes it, and stages it for the e-waste pickup.
  SYSTEM   `MoveModal.commit()` writes `action: 'checkin'` and `status: 'in_stock'` (`src/views/Assets.jsx:977`, `:972`). Nothing else.
  SEES     The history rail gains "Checked in · today · Emma Williams → Bolingbrook Warehouse". The note field's placeholder reads "e.g. Refresh — old unit returned and wiped" (`src/views/Assets.jsx:1045`).
  BREAKS   **There is no wipe attestation and no certificate of destruction.** `grep -rniE 'wipe|destruction|attestation' src/` returns ten lines and not one of them is a field: two catalog descriptions (`src/store/seed/catalog.js:80`, `:89`), three asset `notes` strings (`src/store/seed/assets.js:427`, `:431`, `:440`), one approval comment (`src/views/Approvals.jsx:393`), one input placeholder (`src/views/Assets.jsx:1045`), and three code comments. The chain of custody the catalog sells ends in free text.
  BREAKS   **The retirement the estate already performed cannot be repeated.** NW-LT-0129 is `retired` with its wipe recorded in prose — "Wiped and staged for certified e-waste. Awaiting the quarterly pickup." (`src/store/seed/assets.js:427`) — and `ACTION.retire` is drawn at `src/views/Assets.jsx:114` and unreachable, because `commit()` writes only `checkin` or `checkout`. `retired`, `lost`, `in_repair` and `in_transit` are seed-only states.
  BREAKS   **There is no disposal record.** No certificate id, no disposal vendor, no issue date, no "held customer data" flag exists anywhere in the model — while `tsk-mov-05` has been asking for exactly this in prose since 2026-08-04 and carries the vendor on a project custom field.

STEP 6
  MODULE   Assets
  SCREEN   `docs/design/specs/2026-08-23-assets.md#6. Leaving — return, wipe, dispose` (block 4, Release)
  DOES     Puts the seats back.
  SYSTEM   The only writer is `AllocationEditor.remove()` (`src/views/Assets.jsx:1333`), one allocation at a time, on one licence record, reached by opening that licence.
  SEES     On each licence in turn, one row fewer and the seat count down by that row's seats.
  BREAKS   **Only 22 of 65 allocation rows can be returned at all.** The 43 location rows carrying **1,114 seats** belong to a place and no departure touches them. Take Sarah Johnson as the calibration case: leaving frees her one Figma seat (`alc-7`, since 2024-04-02) and her Adobe seat, and Chicago HQ's 8 "Brand studio" Figma seats never move.
  BREAKS   **There is no record that a seat was released.** There is no `allocation.releasedAt` and no `allocation.releasedByTicketId` (`grep -rn "releasedAt\|releasedBy" src/` → nothing); removal is a filter, so the departure and the freed seat share no evidence.
  BREAKS   **No control takes a person's name and releases everything they hold.** Sarah Johnson holds a Figma seat, an Adobe seat, NW-LT-0138 (lost, still assigned to her, still at New York Office) and NW-LT-0190 (in transit). Four records, four screens, no list.
HAND-OFF  Assets → Library, carried by `item.knowledgeIds` → `kb-return-equipment`, the same atom `crs-it-endpoints › mod-ie-return` references as a lesson.

STEP 7
  MODULE   Library
  SCREEN   `docs/design/specs/2026-08-23-library.md#5. The atom's afterlife`
  DOES     Patricia opens `kb-return-equipment` to confirm what the leaver was told.
  SYSTEM   One atom, referenced by id from every surface: **14 catalog nodes** name it in `knowledgeIds`, `svc-offboard` and `svc-loaner` name it, and `crs-it-endpoints › mod-ie-return` names it as a lesson. Nothing is copied.
  SEES     The atom, its placements, and the courses it is a lesson in.
  BREAKS   **The reuse count is short by the service catalog.** `buildReuseIndex(catalog, courses, curricula)` (`src/views/Knowledge.jsx:133`, called at `:236`) is never passed `s.serviceItems`, so the two service items standing on this atom appear in no reuse count and no delete-cascade note — and every one of the 31 atoms is referenced, so any delete dangles.
HAND-OFF  Library → Products, carried by `atom → node.knowledgeIds`, navigated in-page at `src/views/Knowledge.jsx:720` (`navigate('catalog', 'node', node.id)`).

STEP 8
  MODULE   Products
  SCREEN   Screen 19 — Provisioning (`docs/design/specs/2026-08-23-catalog.md#05-assets`)
  DOES     Checks that `svc-offboard` still says what it should.
  SYSTEM   `svc-offboard` reuses the canonical intake `sf-offboarding` by id rather than forking it — as `svc-app-access` reuses `sf-request-access` and `svc-onboard-hire` reuses `sf-new-hire`. Rule 0 at the intake tier: 3 of the 23 service items point at a `forms.js` intake instead of a private copy.
  SEES     "Offboard someone · People & Onboarding · 5 days · Offboarding clearance · Access is revoked at 17:00 on the last day unless HR tells us otherwise."
  BREAKS   **The intake declares no provisioning target, in either direction.** `sf-offboarding.fulfils` is `null` and so is `sf-return-hardware.fulfils`. An offboarding is the one operation in the estate whose whole purpose is to move records, and neither of its two intakes can name a single one.
HAND-OFF  Products → Workspace, carried by `ticket.subformId`.

STEP 9
  MODULE   Workspace
  SCREEN   `docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict`
  DOES     Patricia resolves TKT-4820.
  SYSTEM   A status patch. The nearest thing to an attestation anywhere in the product is an approval comment string — "Laptop wiped and back in stock. Access revocation verified against the audit log." (`src/views/Approvals.jsx:393`).
  SEES     "Resolved · Patricia Davis."
  BREAKS   **Nothing the ticket claims can be checked.** The 23 tickets contain no `ast-` or `NW-` string, there is no wipe field, no certificate id and no released-seat record, so "resolved" is the only evidence the departure produced.
ENDS      TKT-4820 is closed two days after Marcus Bell's last working day. The estate is unchanged: no unit moved status, no seat was released, and no certificate exists. Patricia knows it is done because she typed that it was.
```

---

## Joins

### Joins that work

| From → To | The record that carries it | Where |
|---|---|---|
| Portal → Products | `serviceItem.subformId` → the intake; audience gated by `serviceItem.audience` × `form.audience` | `src/views/Portal.jsx:618` and `:622`, through `audienceMatch` at `:177-181`. 23 of 23 items resolve their intake; 19 internal / 4 external, and the external category is correctly hidden on internal forms. |
| Products → Workspace | `ticket.serviceItemId` + `ticket.subformId` + `ticket.catalogItemId` + `ticket.formId`, written at submit | `src/views/Portal.jsx:906-908`; agent path at `src/lib/servicerequest.js:142-145`. **Caveat: 0 of 23 seeded tickets carry `serviceItemId` or `formId`.** |
| Products → Workspace (sign-off) | `serviceItem.approvalPolicyId` → `approval.targetType:'ticket'` + `targetId` — an item DECLARES sign-off, an intake ATTACHES a policy whose conditions decide | `src/views/Portal.jsx:985-991` (`const declared = !!svc?.approvalPolicyId`), `src/lib/servicerequest.js:190`. The strongest live join in the cluster. |
| Assets → People / Locations | `assignedToId` (19), `managedById` (27 set, 25 inherited), `licence.allocations[].personId` (22), `contract.ownerId` (13), `location.siteLeadId` (8), `history[].byId`/`toId` (76) — all resolve, 0 dangling | `responsibleFor` at `src/views/Assets.jsx:207` computes the inherited case. Gated by `test/smoke.js:251-252`. |
| Products → Library | `serviceItem.knowledgeIds` and `item.knowledgeIds` → the same atoms `module.lessonIds` references | `kb-laptop-setup` on `svc-new-laptop` + 7 catalog nodes + `crs-it-endpoints › mod-ie-dayone`; `kb-return-equipment` on `svc-offboard`, `svc-loaner`, 14 catalog nodes and `mod-ie-return`; `kb-license-policy` on 3 service items, 12 catalog nodes and 2 lessons; `kb-invoice-questions` on `svc-extra-seats`, 6 catalog nodes and 3 lessons. **29 of 31 atoms are referenced by both a catalog item and a course module.** |
| Products → Products (intake reuse) | `serviceItem.subformId` pointing at a `forms.js` intake rather than a private copy | `svc-app-access` → `sf-request-access`, `svc-onboard-hire` → `sf-new-hire`, `svc-offboard` → `sf-offboarding`. Rule 0 at the intake tier. |
| Library → Products | atom → `node.knowledgeIds`, navigated in page | `src/views/Knowledge.jsx:720` |

### Joins that are partial

| From → To | The record | What drops it |
|---|---|---|
| Products → Assets | `subform.fulfils = {kind:'hardware', modelId} \| {kind:'software', licenceId}` — 10 refs → **4 distinct models + 5 distinct licences**; plus `serviceItem.assetModelId` as the item's fallback | `fulfilmentOf` (`src/views/ServiceCatalog.jsx:334-351`) resolves it and `FulfilChips` (`:1081-1112`) prints the live seat position; `fulfilmentLabel` (`src/views/Workspace.jsx:2290-2298`) turns it into one sentence rendered at `:2252-2255`. Nothing acts on it. 8 of 23 items have a target; **all 4 external items are among the 15 that do not**. `fulfils` has no editor in `src/views/Forms.jsx`. |
| Portal → Assets | field type `asset` — six required intake fields collect a unit | Renderer at `src/views/Portal.jsx:3395-3406`; every option label is `${x.name} · ${x.assetTag}` (`:3403`) against 0 of 52 assets carrying `name`, and the fallback pool `assets.slice(0, 40)` (`:3397`) includes 2 software licences. |
| Workspace → Assets | `ticket.answers['lap-old-asset' \| 'ret-asset' \| 'ren-asset' \| 'repair-asset' \| 'ad-machine' \| 'vpn-asset']` — a real asset id in an untyped bag | Written at `src/views/Portal.jsx:909`; no view reads `ticket.answers` back; 0 of 23 seeded tickets carry the key. |
| Assets → Assets (cover) | `contract.assetIds[]` ↔ `asset.contractId` — 33 asset refs + 8 licence refs, 0 dangling | Asymmetric: the asset side is a scalar (`src/views/Assets.jsx:854`) where 5 units are genuinely named by two or three agreements, so 8 links point one way and `test/smoke.js` never checks symmetry. |
| Assets → Products | `asset.catalogItemIds[]` — 52 of 52 assets, always exactly 2 ids, 6 distinct targets, 0 dangling | Read-only Facts cell at `src/views/Assets.jsx:855`, 0 editors; the reverse rows are inert `<div>`s (`src/views/Catalog.jsx:1273`) titled with a raw id (`:1277`); and `CI_DEVICE` (`src/store/seed/assets.js:60`) makes 11 of them semantically wrong. |
| Learning → the pool | `enrollment.{learnerId, courseId, curriculumId, assignedById, assignedAt, dueAt}` on 37 records — the same shape as an allocation | Resolves with 0 dangling; `assignedById` renders nowhere and the live writer sets it null; `attempts` never increments; `CURRICULA` carries no seat count. |

### Joins that are missing

| From → To | What the field would be called | Where it would live |
|---|---|---|
| Workspace → Assets | `assetHistoryEvent.ticketId`, and `ticket.fulfilledByAssetId` | on the event written at `src/views/Assets.jsx:974-982`, and beside `serviceItemId` at `src/views/Portal.jsx:907`. Today `LINK_META` (`src/views/Workspace.jsx:107-113`) has no `asset` entry and the 23 tickets contain no `ast-` or `NW-` string. |
| Assets → Workspace | `ticket.licenceId` / `approval.context.poolId` | `apr-2.context.answers.seats` is literally `8` and `apr-2.targetType` is `'ticket'`; `TARGETS` (`src/views/Approvals.jsx:179-191`) has 11 rows and no licence and no contract. |
| Assets → Projects | `task.assetIds[]` and `project.locationIds[]` | The `TASKS` keys carry no `assetId`, `locationId` or `contractId`; `prj-office-move.locationId` is written and read nowhere. |
| Workspace → Assets (receiving) | a `purchaseOrders` collection with `assetIds[]` mirroring `asset.poNumber` | 38 assets carry a PO across 24 distinct POs, 11 covering more than one unit, and `poNumber` is a search string and a fact hint (`src/views/Assets.jsx:850`, `:469`) and nothing else. |
| Assets → Contracts (the decision) | `contract.decision { verdict, decidedAt, decidedById, seatsImplied, noticeServedAt }`, plus a `contract` row in `TARGETS` | The CONTRACT shape has 15 keys and none of them; `ContractDetail`'s only footer action is Done (`src/views/Assets.jsx:1820`). The verbs already exist as `ren-decision`'s five options (`src/store/seed/forms.js:344`) and go into `ticket.answers`. |
| Assets → Assets (release) | `allocation.releasedAt`, `allocation.releasedByTicketId` | `AllocationEditor.remove()` (`src/views/Assets.jsx:1333`) is a filter; there is no evidence a seat ever came back. |
| Assets → disposal | `asset.wipe { byId, at, method, heldCustomerData }` and `asset.disposal { vendor, certificateId, issuedAt }` | Nothing in `src/` is a field; the vendor sits on `tsk-mov-05.fields['cf-mov-vendor']` where no estate record can read it. |
| Organizations → Assets | `subform.fulfils = { kind: 'plan', orgId }`; `organization.allocations[]` in the shape `licence.allocations[]` already uses; and `organization.termEndDate` + `noticeDays` (or an `orgContract` mirroring the 15-key CONTRACT shape) | `org.seats` is read at exactly one site, `src/views/Workspace.jsx:1158`; there is no organization or contact record screen — `src/lib/search.js:128` targets `['workspace','contacts',id]` and `grep -n "'contacts'" src/views/Workspace.jsx` returns nothing. |
| Curricula → Assets | `curriculum.seats` and `curriculum.costPerSeat` | mirroring `asset.seatsOwned` / `costPerSeat`, so a cohort can be over or under. |
| Assets → Automations | contract fields in the condition catalogue | `src/lib/conditions.js:135-137` offers three asset fields and **zero** contract fields; `src/store/seed/automations.js:369-370` ANDs the only two that exist and 0 of 52 assets carry both. |
| Automations → Assets | an `assets` source in `buildLookup.options`, so `action.updateAsset`'s `assetRef` can be picked rather than typed | `src/views/Automations.jsx:332` (free-text `assetRef`), `:594-602` (queues, people, policies, courses, curricula, subforms — no assets). |
| Automations → Workspace | `task.queueId`, so `action.createTask { queueId }` has somewhere to land | 0 of 53 tasks carry one; `planRun` writes only `automations` and `automationRuns`. |
| Business Rules → Assets | a rule action that moves a unit | `rule-laptop-repair-loaner` is the only candidate; `runRules` (`src/views/BusinessRules.jsx:204`) has one caller, the tester at `:1879`. |

---

## BREAKS in this cluster

Deduplicated across the six journeys. Format is uniform so the map can merge it.

- **Asset picker renders "undefined"** — every option on every asset field opens with the literal word "undefined", because the label template reads `x.name` and 0 of 52 assets carry a `name` key. Priya's only choice is "undefined · NW-LT-0170". `src/views/Portal.jsx:3403`. Hit by: JC1, JC6.
- **Asset picker falls back to the first 40 records** — a requester who holds no unit is offered `assets.slice(0, 40)`, which includes Microsoft 365 E3 and Figma Organization, both rendering as a bare "undefined" because a licence carries no `assetTag` either. Two of the 17 directory people hit this. `src/views/Portal.jsx:3397`. Hit by: JC1, JC6.
- **`ticket.answers` is write-only** — needed-by dates, ship-to sites, the machine being replaced, and the renewal decision itself are all written into `ticket.answers` and no view reads them back; 0 of 23 seeded tickets carry the key. `src/views/Portal.jsx:909`. Hit by: JC1, JC4, JC6.
- **No SLA is set at intake** — the receipt promises "Available in 5 days" and the ticket is written with `slaPolicyId: null`, so the promise has no clock behind it. `src/views/Portal.jsx:917`, `src/lib/servicerequest.js:151`. Hit by: JC1.
- **No rule pass runs on a real submission** — `addTo('tickets', ticket)` never calls `runRules`, whose only caller is the rule tester. The queue came from the item's declaration, not from a rule. `src/views/Portal.jsx:922`, `src/views/BusinessRules.jsx:1879`. Hit by: JC1, JC2.
- **The provision sentence renders on one screen the request never passes through** — `fulfilmentLabel` prints "Provisions Dell Latitude 7440" only inside the agent's New service request modal; a portal-raised request with the identical `subformId` shows it nowhere. `src/views/Workspace.jsx:2252-2255`, defined at `:2290-2298`. Hit by: JC1.
- **The agent create path provisions nothing and asks nothing** — `raiseServiceRequest` returns `{ ticket, approval, queue, policy }` and touches no asset, and the modal collects only quantity, priority and a note. `src/lib/servicerequest.js:202`. Hit by: JC1.
- **The escalation adds nobody** — `manager_of_manager` resolves for 3 of 17 directory people and returns `[]` for Priya; `department_head` returns `[]` for People and IT. `applyTimeout` appends an empty set and reports success. `src/lib/approvals.js:102-110`, `:330-334`. Hit by: JC1, JC6.
- **A requester can approve their own request** — `canDecide()` checks stage membership and prior decision and nothing else. `src/lib/approvals.js:202`. Hit by: JC1, JC3.
- **The handover is a modal** — the only check-out surface in the product renders as `<Modal>`, against the settled records-are-pages rule. `src/views/Assets.jsx:949`, `:993`. Hit by: JC1. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
- **The movement carries no reason** — the history event's keys are `id, at, action, byId, toType, toId, note`; no ticket id, no approval id, no PO, so the request and the machine can never be linked. `src/views/Assets.jsx:974-982`. Hit by: JC1, JC6.
- **Seven movements are drawn and two can be performed** — `ACTION` labels received / checkout / checkin / transfer / repair / retire / lost; `commit()` writes only checkin or checkout. 42 of the 76 seeded events are states a user can never produce. `src/views/Assets.jsx:108-116`, `:977`. Hit by: JC1, JC2, JC6.
- **The loaner is fiction told twice** — NW-LT-0187 names Nadia Haddad in prose and NW-LT-0164 names NW-LT-0187 in prose, and no field connects them, so the picker offers the loaner with no warning. `src/store/seed/assets.js:416`, `:324`. Hit by: JC1, JC2.
- **Assets cannot create or delete anything** — 0 `addTo(` and 0 `removeFrom(` calls in the file; three `patchIn` calls, none of which can make a record. Receiving, repair, retirement and disposal are read-only states. `src/views/Assets.jsx:984`, `:1323`, `:1333`. Hit by: JC2, JC3, JC6.
- **No purchase-order record exists** — the largest procurement event of the quarter produces no row anywhere; `poNumber` is a search string and a fact hint and is absent from all five group-by options. `src/views/Assets.jsx:850`, `:152-156`. Hit by: JC2.
- **Model defaults are decoration** — `warrantyMonths` renders once as a card fact and derives nothing; `refreshYears` is on all 11 models and has 0 readers anywhere in `src/`. `src/views/Assets.jsx:700`. Hit by: JC2.
- **The warranty clock starts on the purchase date, not the receipt** — all 38 receipts lag purchase by 4 to 7 days and no control anywhere can choose the other date; PO-2026-0177 under-claims six days on three units. `src/views/Assets.jsx:700`. Hit by: JC2.
- **Cover is a scalar where the estate needs a list** — the asset's Contract fact shows one of up to three agreements and has no editor, which is what produces 8 one-way links; `test/smoke.js` never checks symmetry. `src/views/Assets.jsx:854`, `test/smoke.js:251-252`. Hit by: JC2.
- **No selection bar exists** — a 3-unit batch is 3 operations and a 9-unit re-site is 9; 0 of the 6 W12.7 components are in `src/ds` and the single grep hit is a private portal tile. `src/views/Portal.jsx:2078`. Hit by: JC2, JC5.
- **The office-move project asks the estate for records that do not exist** — `tsk-mov-05` names 40 desktops against a Chicago estate of 9 hardware units and 0 desktops; `tsk-mov-06` is a 9-record bulk move with no multi-select. `prj-office-move.locationId` is written and read nowhere. Hit by: JC2.
- **The site screen has no roster** — `LocationDetail` receives `directory` and uses it only for `personName`; Chicago HQ has 7 people and the screen shows the 6 who hold a unit there. `src/views/Assets.jsx:1562`, `:1597`. Hit by: JC2, JC5.
- **Exposure figures are not switches** — `ExposureTile` is a `Card` with no `onClick`, while `Stat` is a button used 28 times across six other views and 0 times in Assets. `src/views/Assets.jsx:2077`, `src/ds/primitives.jsx:398`. Hit by: JC3.
- **A licence 11% idle reads "compliant"** — `licensePosition` ANDs `delta >= 3` with `delta / seatsOwned >= 0.2`, so CrowdStrike's 27 idle device seats ($2,133) are invisible while Zoom's 86 shouts. `src/views/Assets.jsx:259`. Hit by: JC3.
- **"Reclaim 6 allocations" is arithmetically impossible** — Figma has 8 allocations totalling 31 seats and no subset frees exactly six; reclaiming every named person frees five. `src/views/Assets.jsx:1966`. Hit by: JC3, JC5.
- **The reclaimable figure names nobody either** — Salesforce's 18 held seats are 3 person rows (Robert Smith, Tom Alvarez, David Wong) and 15 seats on two places; **all four of Zoom's allocation rows are locations, so 0 of its 64 held seats name a person**. Dropping to 18 or to 64 means telling somebody, and there is nobody on the record to tell. `src/views/Assets.jsx:1977`. Hit by: JC3.
- **"Drop to N seats at renewal" points at a contract the card cannot reach** — the saving is addressed to `ctr-salesforce`, whose notice deadline is 24 days away, and there is no link from the finding card to that contract and no field on the contract to record the drop. `src/views/Assets.jsx:1977`. Hit by: JC3, JC4.
- **There is no control that adds a seat** — `seatsOwned` is read at 19 sites and written at none; the only seat control in the module makes an over-deployment worse. `src/views/Assets.jsx:1304`. Hit by: JC3.
- **The compliance screen never names the licence owner** — neither `FindingCard` nor the table renders `license.managedById`, so $3,240 of Mike Chen's exposure appears on a screen that never says Mike Chen. `src/views/Assets.jsx:2092-2128`, `:1988`. Hit by: JC3.
- **26 of 31 Figma seats — 1,114 of 1,136 estate-wide — belong to a place** — the allocation row prints "{n} seats" and offers no way to name a holder, and no column says who could hold it. `src/views/Assets.jsx:1372`. Hit by: JC3, JC5, JC6.
- **`seatsUsed` counts a missing seat as 1** — latent, since all 65 rows set `seats` and the writer clamps to ≥1, but it is the arithmetic the whole compliance screen rests on. `src/views/Assets.jsx:243`. Hit by: JC3.
- **Nothing in the suite checks a position** — 842 smoke assertions and never one owned-versus-allocated; `render-check` visits `#/assets` and nothing else, so the Compliance tab has never been mounted by CI. `test/render-check.js:170`. Hit by: JC3, JC5.
- **No licence, contract or unit can name the request that is about it** — `lic-figma` and TKT-4814/`apr-2` share the number 8 and no field; `TARGETS` has 11 rows and no licence and no contract. `src/views/Approvals.jsx:179-191`. Hit by: JC3, JC4.
- **Assets has zero outbound navigations** — 18 of 18 `navigate(` calls target `'assets'`, so every exit in this cluster is a sidebar or ⌘K move. Hit by: JC1, JC2, JC3, JC4, JC5.
- **`subform.fulfils` has no editor** — no control anywhere in `src/views/Forms.jsx`, while the weaker fallback `serviceItem.assetModelId` does have one, so an author can declare the fallback and not the thing `fulfilmentOf` prefers. `src/views/ServiceCatalog.jsx:1887`. Hit by: JC3, JC5.
- **`grantsAccess` has no author-side control** — `saveItem` rebuilds a service item from a fixed key list with no `grantsAccess` key and there is no control for it in the file; `patchIn` merges, so an edit preserves the flag, but a newly authored access item created through `addTo` can never carry it, and `pol-access-grant`'s `ticket.grantsAccess is_true` row can never become true for it. `src/views/ServiceCatalog.jsx:531-553`. Hit by: JC3.
- **Every day-count in Assets is seven too high** — `NOW` is pinned to 2026-08-16 and the section header says so; 45/54/76 days on screen against a real 38/47/69. `src/store/store.js:189`, `src/views/Assets.jsx:1713`. Hit by: JC4, JC5.
- **The tightest notice deadline in the estate never prints** — the notice paragraph is wrapped in `contract.autoRenew`, and `ctr-cisco-smartnet` is manual, so its 2026-08-31 deadline — 8 days away — is invisible on the card. The detail modal's banner is gated the same way at `:1832`; only a grey fact hint at `:1848` survives. `src/views/Assets.jsx:1787`. Hit by: JC4.
- **The urgent renewal branch is dead on seeded data** — `noticePassed` is false for 0 of 13 contracts on both clocks, so the red copy has never rendered. `src/views/Assets.jsx:1768`, `:1789-1790`. Hit by: JC4.
- **There is nowhere to record a renewal decision** — `ContractDetail`'s only footer action is Done, and the 15-key CONTRACT shape has no decision, no `decidedAt`, no `noticeServedAt` and no implied seat count. `src/views/Assets.jsx:1820`. Hit by: JC4.
- **The renewal decision is collected by an intake and thrown away** — `sf-license-renewal.ren-decision` is a required five-verb select ("Renew as-is / Renew with more seats / Renew with fewer seats / Let it lapse / Move to a different vendor") plus `ren-seats` and `ren-date`; all of it lands in `ticket.answers` and no view reads it. `src/store/seed/forms.js:344`. Hit by: JC4.
- **`auto-renewal-alert` ANDs two mutually exclusive fields** — `asset.renewalDate within_days 60` AND `asset.cost gte 1000`, against 38 hardware records with `cost` and no `renewalDate` and 14 software records with `renewalDate` and no `cost`. 0 of 52 assets carry both; `run-8731` reports 7 items through that node. `src/store/seed/automations.js:369-370`. Hit by: JC4.
- **The condition catalogue has zero contract fields** — three asset fields exist (`asset.kind`, `asset.cost`, `asset.renewalDate`) and no rule or automation in the product can be authored against a contract, a warranty, a location or an allocation. `src/lib/conditions.js:135-137`. Hit by: JC4.
- **`auto-renewal-alert` reads fields no record has** — `{{ $json.asset.name }}` against 0 of 52 assets carrying `name`, `{{ $json.asset.ownerName }}` against a model that stores `managedById`, and `queueId: 'queue-procurement'` against a TASK shape with no `queueId` (0 of 53 tasks have one). Its sample describes a 60-seat Figma at $32,400 renewing 2026-09-24 against a real 25-seat Figma with no cost renewing 2026-11-30. `src/store/seed/automations.js:317-400`. Hit by: JC4.
- **No scheduled trigger can fire** — `grep -rn "setInterval" src/` returns 0 matches, so a Monday 07:00 cron and the 2 `scheduled` rules cannot run even in principle. Hit by: JC4.
- **The purpose-built renewal trigger and the only asset-writing node are unused** — `trigger.assetRenewalDue` (`src/views/Automations.jsx:138-146`) and `action.updateAsset` (`:332`) are used by 0 of 5 seeded workflows, and `buildLookup.options` (`:594-602`) has no `assets` source, so `assetRef` must be typed from memory. Hit by: JC4.
- **The automations header quotes 989 runs against a log of 11** — `src/views/Automations.jsx:816-820` sums `a.stats` to 989 runs and 12 errors in seven days; the run log holds 11 records with 3 errors. Hit by: JC4.
- **Automations writes only to itself** — every `addTo`/`patchIn` in the file (9 sites) targets `automations` or `automationRuns`, so `createTask`, `enrollCourse` and `updateAsset` are inert, and 38 of 38 executable nodes carry a `demo` pin. `src/views/Automations.jsx:636-640`. Hit by: JC4, JC5.
- **A contract owner who cannot be assigned work** — `ctr-cisco-smartnet.ownerId` is `usr-priya`, who is in `DIRECTORY` and not in `AGENTS`, so the owner of the tightest deadline in the estate cannot appear in an assignee picker. Hit by: JC4.
- **The organization's plan position has no screen** — `org.seats` is read at exactly one site in the whole application, a bare `Fact` on a ticket's requester panel; there is no organization or contact record screen, and `src/lib/search.js:128` points contacts at a route that does not exist. 1,717 contracted seats across 4 customers against 6 known contacts. `src/views/Workspace.jsx:1158`. Hit by: JC5.
- **An organization has no allocation rows** — `org-lumen` carries `seats: 420` and two contacts, and no collection joins a contact to a seat; the field would be `organization.allocations[]`, the `{ type, personId, seats, since, note }` shape `licence.allocations[]` already uses. Hit by: JC5.
- **An organization has no term and no notice period** — the ORGANIZATION shape is `id, name, domain, plan, seats, csm, since, healthScore`; "under paper that expires" has no paper on the customer side. Hit by: JC5.
- **A curriculum has no pool** — `CURRICULA` carries `targetDays` and a certificate name and no seat count, no cap, no cohort size and no cost, so the learner leg can carry a clock and a holder and never an entitlement. Hit by: JC5.
- **The external half of the catalog provisions nothing** — all four `audience: external` service items declare no `fulfils` and no `assetModelId`, so the Provisions lens is 100% internal by construction; `svc-extra-seats` promises prorated seats and points at nothing. `src/store/seed/servicecatalog.js:1183`, `src/views/ServiceCatalog.jsx:478-481`. Hit by: JC5.
- **Ordering external seats increments nothing** — `sf-svc-extra-seats.fulfils` is null, so submit writes one ticket and `org.seats` stays 420 whatever the answer was. `src/views/Portal.jsx:922`. Hit by: JC5.
- **The estate is internal by omission, not declaration** — 0 of 52 assets and 0 of 9 locations carry an `audience` key, and `audienceMatch` returns true for a missing value while the catalog editor and its filter both say Internal. `src/views/Portal.jsx:178`, `src/views/Catalog.jsx:869`, `:440`. Hit by: JC5.
- **The portal cannot see an enrolment** — `grep -n "enrollment" src/views/Portal.jsx` returns 0 matches, so Cole Brennan's 13-days-overdue placement is invisible on the only surface he uses. Hit by: JC5.
- **`enrollment.assignedById` renders nowhere and `attempts` never increments** — populated on all 37 records (Lisa Park 22, Alex Rivera 12, Emma Williams 1, Devon Okafor 1, Nadia Haddad 1) and shown on no screen; the live writer sets it null. Hit by: JC5.
- **A curriculum's audience is not derived from anything** — `cur-it-support` targets `jobFunction: 'it-support'`, held by 1 of 17 directory people, and carries 8 enrolments, 7 of them people whose job function is something else; 8 of the 11 job functions have no curriculum at all. Hit by: JC5.
- **Two of the five address tiers do not exist in data** — every spec breadcrumb opens with `class` and uses `category`; `CATALOG` has 6 roots all of type `product` and `CHILD_TYPE = { product:'subcategory', subcategory:'item' }`. `src/views/Catalog.jsx:49`. Hit by: JC5. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **The frozen clock understates two of three overdue learners** — Beatriz Salas reads 4 days over instead of 11, Cole Brennan 6 instead of 13, and Sam Whitfield's `enr-sam-tooling` reads not-yet-due instead of 2 days over. `src/store/store.js:189`. Hit by: JC5.
- **The offboarding's subject is free text** — "Marcus Bell" appears once in `src/`, inside a ticket title, and is not in `DIRECTORY`; the required `off-person` field of type `user` has no stored answer on any seeded ticket. Same hole on "Aisha Rahman". `src/store/seed/service.js:627`, `:483`. Hit by: JC6.
- **The offboarding intake asks how equipment comes back and never which units** — `off-equipment` is a select of four sentences where the person's holdings are one filter away. `src/store/seed/forms.js:414`. Hit by: JC6.
- **The return form promises a status change with no writer** — "The asset record moves to In Transit as soon as the courier scans it", against three `patchIn('assets', …)` call sites all inside Assets and none on a submit path. `src/store/seed/forms.js:269`. Hit by: JC6.
- **There is no wipe attestation and no certificate of destruction** — ten `wipe|destruction|attestation` hits in `src/` and not one is a field: two catalog descriptions, three asset notes, one approval comment, one input placeholder, three code comments. `src/views/Assets.jsx:1045`, `src/views/Approvals.jsx:393`. Hit by: JC6.
- **`ACTION.retire` is drawn and unreachable** — NW-LT-0129 is retired in the seed with its wipe recorded in prose, and no user can produce that state. `src/views/Assets.jsx:114`, `src/store/seed/assets.js:427`. Hit by: JC6.
- **There is no evidence a seat was ever released** — no `allocation.releasedAt`, no `releasedByTicketId`, and no control that takes a person's name and releases everything they hold; only 22 of 65 allocation rows are person rows at all. `src/views/Assets.jsx:1333`. Hit by: JC6.
- **The catalog's linked-asset rows are inert and title themselves with a raw id** — a plain `<div>` with no `onClick`, titled `labelOf(asset, asset.id)` against 0 of 52 assets carrying `title`/`name`/`label`, under copy pointing at an editor that does not exist. `src/views/Catalog.jsx:1273`, `:1277`, `:1166`. Hit by: JC6.
- **`CI_DEVICE` files servers and switches under "Keyboard, mouse or headset not working"** — the two-item constant is applied to every non-laptop. `src/store/seed/assets.js:60`. Hit by: JC6.
- **The reuse index is blind to the service catalog** — `buildReuseIndex(catalog, courses, curricula)` is never passed `s.serviceItems`, so 17 service items carrying 24 knowledge references appear in no reuse count and no delete-cascade note. `src/views/Knowledge.jsx:236`. Hit by: JC1, JC6.
- **`pol-offboarding` is the one policy of seven with zero live approvals, and its escalation resolves to nobody** — `department_head` for People filters on `role === 'manager'`, and the only managers are in Sales, Marketing and Product. `src/lib/approvals.js:108-110`. Hit by: JC6.

### Corrections this cluster carries as findings

Each re-derived here; each contradicts a committed document.

- **`plan.md:163`** — "All 12 rules in `src/store/seed/rules.js` are `trigger: 'on_create'`" is **false**. Measured: on_create 9 · scheduled 2 · on_status_change 1, 11 of 12 enabled. The correction makes W9.11 worse: the two `scheduled` rules cannot fire at all, since `setInterval` appears 0 times in `src/`.
- **`docs/design/2026-08-23-lifecycle-plans.md` Move X stage 4** — "Emma, 33 of the 76 movements". Measured by author: James Brown 40 · **Emma Williams 22** · Linda Martinez 6 · Priya Raman 5 · Lisa Park 2 · Alex Rivera 1 = 76. **33** is the count of `checkout` actions by everyone, of which Emma has 18.
- **Move X "Broken today"** — "Figma is over-deployed by 6 seats ($5,400 by `licensePosition`)". Measured, Figma's exposure is **$3,240** (6 × $540); **$5,400** is the whole `risk` tile, Figma $3,240 + Adobe $2,160. `docs/design/specs/2026-08-23-assets.md#4` gets it right.
- **Move X "Broken today"** — cites `Assets.jsx:2085+` for the "Reclaim 6 allocations" string. The string is at **`src/views/Assets.jsx:1966`**; `FindingCard`, which renders it, is at `:2092-2128`. Same for `ContractDetail`, cited as `:1801` and actually at **`:1798`**, and the Contract fact cited as `:854` — which is correct; `:855` is the Catalog fact.
- **`measure/assets-config.md`** — "ctr-adobe-vip … owner usr-emma". Measured `ownerId: 'usr-james'`. Contract owners in full: Cisco SmartNet `usr-priya`, Adobe VIP `usr-james`, Salesforce `usr-michael`, Microsoft EA `usr-james`, Zoom `usr-james`, CrowdStrike `usr-emma`, Verizon `usr-james`, Slack `usr-james`, Elk Grove colo `usr-admin`, Atlassian `usr-priya`, VMware `usr-priya`, Dell ProSupport `usr-emma`, AppleCare `usr-emma`.
- **`00-reconciled.md` Broken #13** — "`ServiceCatalog.jsx:530-553` rebuilds a service item from a fixed key list that omits `grantsAccess` … Edit `svc-elevated-access`, change the delivery days, save — the flag is gone." **Overstated.** `patchIn` is `{ ...r, ...patch }` (`src/store/store.js:163-165`) and `saveItem`'s record object has no `grantsAccess` key, so an edit *merges* and the flag survives; and both submit paths take the declared-policy fork (`src/views/Portal.jsx:985`, `src/lib/servicerequest.js:190`), which starts the policy on `approvalPolicyId` regardless of `grantsAccess`. The real, narrower defect is above: `grantsAccess` has no editor and no renderer anywhere (3 non-seed lines, all type/condition declarations), so a newly authored access item created through `addTo` (`src/views/ServiceCatalog.jsx:553`) can never carry it.
- **`src/store/seed/servicecatalog.js:20`** — "Nine of the twenty-three items have no policy". Measured **8**, and the list it gives names VPN, which declares `pol-access-grant` and `grantsAccess: true` while its own `shortDescription` reads "Free, and no approval needed."

### Numbers this cluster adds to the session's shared set

All measured here with a repeatable command; the reconciled figures are used verbatim wherever they exist.

| What | Measured | Command |
|---|---|---|
| Service items with a provisioning target | **8 of 23** (4 hardware models, 4 licences); 15 with none, **all 4 external items among them** | `SERVICE_ITEMS.filter(i => subforms.find(s=>s.id===i.subformId)?.fulfils \|\| i.assetModelId)` |
| Assets carrying BOTH `cost` and `renewalDate` | **0 of 52** — 38 hardware have `cost` and no `renewalDate`, 14 software the reverse | `ASSETS.filter(a=>a.cost!=null && a.renewalDate!=null)` |
| Contract fields in the condition catalogue | **0** (asset fields: 3) | `grep -n contract src/lib/conditions.js` |
| Days from **2026-08-23** | Cisco SmartNet 38 to expiry / **8 to the notice deadline** · Adobe VIP 47 / 17 · Salesforce 69 / 24 · all other ten ≥161. $141,840 inside 90 days; $1,038,196 total annual value | `(new Date(c.endDate) - new Date('2026-08-23'))/86400000` |
| `lic-figma` renewal | 2026-11-30 = **99 days**, and **no contract on file** | same |
| Assets outbound navigations | **0** — 18 of 18 `navigate(` calls target `'assets'` | `grep -o "navigate('[a-z]*'" src/views/Assets.jsx \| sort \| uniq -c` |
| `refreshYears` | on all 11 models, **0 readers** in `src/` | `grep -rn refreshYears src/ \| grep -v seed/` |
| In-stock units | **5, all at Bolingbrook**; loc-chi holds 9 hardware, all deployed, 0 in stock | tally `status === 'in_stock'` |
| History events | 76 — received 38 (all `usr-james`) · checkout 33 · repair 2 · checkin 1 · retire 1 · lost 1 · transfer 0. By person: James 40 · Emma 22 · Linda 6 · Priya 5 · Lisa 2 · Alex 1 | tally over `asset.history[]` |
| Multi-unit POs | **11 of 24**; PO-2026-0177 = 3 units, $4,077, purchased 2026-05-30, received 2026-06-05, two covered by ProSupport and one (NW-MN-0224) by nothing | group by `poNumber` |
| Enrolment assigners | Lisa Park 22 · Alex Rivera 12 · Emma Williams 1 · Devon Okafor 1 · Nadia Haddad 1 = 37 | tally `assignedById` |
| `cur-customer-admin` | 8 enrolments across 6 contacts, **4 certified**; Cole Brennan 13 days over and never started, Beatriz Salas 11 days over | tally + `dueAt` against 2026-08-23 |
| `cur-it-support` | 8 enrolments; **1 of 17** directory people holds `jobFunction: 'it-support'` | tally |
| People at loc-chi | **7**; 6 hold a unit there, and James Brown holds none anywhere | `DIRECTORY.filter(p=>p.locationId==='loc-chi')` |
| The literal asset-picker render | `['undefined · NW-LT-0142', 'undefined · NW-LT-0143', 'undefined · NW-LT-0151', 'undefined · NW-LT-0158', 'undefined · NW-LT-0163', …]` | the `:3403` template evaluated against the seed |

---

- **The assets spec's readiness strip says five and prints six, one of them a magnitude** — `docs/design/specs/2026-08-23-assets.md:245` reads "POSITION STRIP, five `Stat` switches" and then lists SIX: `1 unpapered · 0 uncovered · 3 unheld · 26 seats · 0 unreconciled · 1 undecided`. `26 seats` is a magnitude, not a completeness count, which is the exact thing the arity rule blocks, and "position strip" is a killed noun — the two nouns are READINESS STRIP and THE GATE. An owner comparing this record to any other cannot, because the strip is not the same five. `docs/design/specs/2026-08-23-assets.md:245`. Hit by: JC3, JC5. *(defect — in the spec, not the code.)*

## What this cluster asks the build for

### Exists today, and the journeys lean on it

- `serviceItem.subformId` → intake resolution, and `audienceMatch` on service items and categories (`src/views/Portal.jsx:618`, `:622`). 23 of 23 items resolve; the external category is correctly hidden.
- The declared-policy fork (`src/views/Portal.jsx:985-991`, `src/lib/servicerequest.js:190`) — an item DECLARES sign-off, an intake ATTACHES a policy whose conditions decide. One implementation, two callers.
- `fulfilmentOf` + `seatPosition` + `FulfilChips` (`src/views/ServiceCatalog.jsx:334-351`, `:368-372`, `:1081-1112`) — the position is derived from `allocations` on both screens, never stored, so Products and Assets cannot disagree.
- `licensePosition` and `responsibleFor` (`src/views/Assets.jsx:251-262`, `:207`) — the arithmetic and the inherited-owner rule already exist; they are pointed at one collection.
- The Rule 0 spine: one atom, referenced by id from a catalog item, a service item and a course module. 29 of 31 atoms are referenced by both a catalog item and a course module; 0 orphans. Three of the 23 service items reuse a canonical `forms.js` intake rather than forking it.
- `Stat` (`src/ds/primitives.jsx:398`), `Breadcrumbs` (`src/ds/nav.jsx:291`), `ModuleHeader` (`src/ds/header.jsx:55`), `SubTabs` (`src/ds/nav.jsx:83`), `PageBody` (`src/ds/nav.jsx:282`), `HistoryTrail` (`src/views/Assets.jsx:903`).

### Specced but not built

- **The estate node card at six tiers, with the five-count readiness strip** — `docs/design/specs/2026-08-23-assets.md#1`. Needs `NodeCard` and `ReadinessStrip` (W12.7) and the `class`/`category` tiers (W12.1); two of the five breadcrumb tiers do not exist in data today. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **Receiving a purchase order** — `docs/design/specs/2026-08-23-assets.md#2`. Needs a `purchaseOrders` collection, a create path in Assets (which has 0 `addTo(`), `SelectionBar`, `AttachDrawer`, and cover as a list rather than `asset.contractId`.
- **The handover** — `docs/design/specs/2026-08-23-assets.md#3`. Needs `AttachDrawer`, `TraceRail` for the explain of why a unit was offered, `assetHistoryEvent.ticketId`, and one surface where the unit and its seats are allocated together.
- **The position, three pools** — `docs/design/specs/2026-08-23-assets.md#4`. Needs `licensePosition` pointed at `organizations` and `curricula`, a "Who could hold it" column derived from `directory[].locationId`, and `ExposureTile` replaced by `Stat`.
- **The renewal decision** — `docs/design/specs/2026-08-23-assets.md#5`. Needs `contract.decision { verdict, decidedAt, decidedById, seatsImplied, noticeServedAt }`, a `contract` row in `TARGETS`, `DeltaPanel`, and the notice line ungated from `autoRenew`.
- **Leaving — return, wipe, dispose** — `docs/design/specs/2026-08-23-assets.md#6`. Needs `asset.wipe`, `asset.disposal`, a reachable `retire` action, `allocation.releasedAt`, and the inverse rendered on the licence card at the same moment.
- **W12.7 shared components**, all six, none in `src/ds`: `NodeCard`, `ReadinessStrip`, `AttachDrawer`, `SelectionBar`, `DeltaPanel`, `TraceRail`. This cluster uses `SelectionBar` for JC2's batches, `AttachDrawer` for JC1's unit pick and JC2's cover list and JC5's name-a-holder, `ReadinessStrip` for every position, `NodeCard` at six tiers, `TraceRail` for JC1's explain, `DeltaPanel` for JC4's estate-the-day-after.

### Not yet designed — SCREEN NONE in these journeys

- **The service door, the service item card and the service order receipt** (JC1, JC5) — they ship in `src/views/Portal.jsx` and are in neither the 20 drawn screens nor the 42 specs.
- **The customer's own account** (JC5) — the plan, the seats, the contacts, the term. There is no organization record screen and no contact record screen anywhere in `src/views`; `src/lib/search.js:128` already points at one.
- **The leaver's holdings** (JC6) — units, seats, enrolments and access for one named person, in one list. Cluster H owns the person record; this cluster owns the estate half of it.
- **The estate the day after** (JC4) — the delta between two renewal choices. Specced as pane C of `#5` and built nowhere.
- **The learner's position** (JC5) — a curriculum with a pool, a cost and an overdue count, on the same card as a licence and a customer plan.
