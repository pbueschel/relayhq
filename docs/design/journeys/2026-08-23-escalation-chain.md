# Journeys — B: The escalation chain
*2026-08-23. Cluster B. incident → problem → known error → change → PIR, and the four joins that chain depends on. Written to `journeys/CONTRACT.md`; every count re-derived against the seed, every `file:line` opened with `sed -n 'Np'`.* **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** Findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27). Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

---

## What this cluster proves

The escalation chain is the most carefully modelled part of the seed — 5 problems, 9 changes, 23 RCA statements, 3 PIRs, 6 symmetric problem↔incident links, a real CAB with a real quorum, a real conflict pair and four freeze windows — and **not one line of it is executed by a rule or covered by a test**: `grep -c "problems\|changes" test/smoke.js test/engines.js` returns **0** and **0** across the 842 + 99 assertions both gates pass today.

Four joins are tested here. **Workspace→Problems** resolves in one direction only: `problem.linkedTicketIds[]` opens the incident, and no in-app act ever writes the reciprocal `ticket.links` entry, so the six links the seed hand-wrote are the only two-sided ones that will ever exist. **Problems→Library** works and is one keystroke from destroying itself — and the model holds the containment twice by construction, which is Rule 0 broken in data rather than in a view. **Problems→Changes** is a scalar (`resolvedByChangeId`) against a real fan (`linkedProblemIds`, 7 refs), and the two sides disagree in 4 of 7 cases against a seed header that says they must agree. **Changes→Assets** has a full editor, a renderer and a conflict-detection reader and **0 of 9 changes carry the key**; **Changes→Portal** does not exist at all — there is no customer notice record anywhere in the product and `Portal.jsx`'s store slice contains neither `problems` nor `changes`.

The strongest positive finding is Rule 0 at containment: `kb-webhook-setup` is **one id in five real placements** — three external catalog items and two course modules, one internal course and one external — with no copy anywhere. The strongest negative is that those five placements disagree about one `status: 'draft'` flag, and the disagreement runs the wrong way: the customer being *trained* reads the containment in full, while the customer *in the incident* is shown a card that says "2 answers" and delivers none, and the agent working the breached incident has no containment surface at all.

One measurement underwrites the whole detection half: **9 of the 18 tickets carrying both a `catalogItemId` and a `subformId` name an intake their own catalog item does not declare.** A recurrence signature built on that pair is not re-derivable from the address.

**Two clocks are in play and every step names which.** The app clock is frozen at `2026-08-16T09:00:00` (`src/store/store.js:189`); today is 2026-08-23. Every SLA state, freeze proximity and enrolment due date below is computed at the **app clock**.

---

## Coverage

Which of the eleven modules this cluster ENTERS (a step's `MODULE`) and LEAVES (a `HAND-OFF` originating there).

| Module | Entered by | Left by |
|---|---|---|
| Portal | JB2, JB3, JB4, JB5 | JB4 |
| Workspace | JB1, JB2, JB4, JB5, JB6 | JB1 |
| Problems | JB1, JB2, JB3, JB5, JB6 | JB1, JB2, JB3, JB5, JB6 |
| Changes | JB3, JB6 | JB3, JB6 |
| Assets | JB3, JB6 | **none — see JB3 step 7 and JB6 step 4** |
| Library | JB2, JB4, JB5, JB6 | JB2, JB5 |
| Products | — | — |
| Projects | — | — |
| Studio | — | — |
| Business Rules | — | — |
| Automations | — | — |

**Assets is entered twice and left zero times, and that is the finding, not a gap in this file.** All 18 `navigate(` calls in `src/views/Assets.jsx` target `'assets'` (`grep -o "navigate('[a-z]*'" src/views/Assets.jsx | sort | uniq -c` → `18 navigate('assets'`), and the 52 asset records contain **0** occurrences of `tkt-`, `chg-` or `prb-` (measured by `JSON.stringify(ASSETS)` regex count). Cluster C and cluster H carry the module's other edges.

**Library is entered four times and left twice**, and both exits are damaged: `src/views/Knowledge.jsx:755` passes no atom id, and `Library → Workspace` does not exist. Cluster D owns the Library's other exits.

Products, Projects, Studio, Business Rules and Automations are outside this cluster's lane (A, C, D, E, F, G own them). JB3 names Business Rules once, in a BREAKS line, to record that the rule that would page the on-call approver has never run.

---

### JB1 — Prove the recurrence from what the tickets share, then raise the problem from it

```
JOURNEY: See that three sign-in incidents are one fault, and raise a problem from the evidence rather than from memory
PERSONA: Emma Williams `usr-emma` · IT Manager · IT · Northwind (internal) · role `agent`, jobFunction `it-support`, loc-chi, manager Alex Rivera (`src/store/seed/people.js:27`, `:43`, `:59`)
TRIGGER: TKT-4823 lands at 2026-08-16T09:05 — the third access incident assigned to Emma in thirty hours (TKT-4822 15 Aug 08:50, TKT-4812 16 Aug 07:52). All three carry `catalogItemId: cat-i-mfa`, all three sit in `queue-it`, all three are Emma's, and none is attributed to a problem.

STEP 1
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     "That is the third one this morning. Show me everything on my queue that looks like these."
  SYSTEM   Filters the list on assignment, queue, status, priority and due-bucket, and derives each row's type from `subform.raises`. It derives nothing about what two rows share.
  SEES     Four tickets assigned to her — TKT-4812, TKT-4813, TKT-4822, TKT-4823 — in one flat list, ordered by her chosen sort.
  BREAKS   The Workspace cannot express "these are the same fault". `FILTER_DEFS` at `src/views/Workspace.jsx:800` offers assignment, queue, status, priority and due-bucket and nothing else; the 36 distinct ticket labels render read-only at `src/views/Workspace.jsx:1216` with no editor and no filter. Emma has to hold the pattern in her head and act on it from memory, which is exactly the act this cluster is meant to remove.

HAND-OFF  Workspace → Problems, carried by nothing at all at this point. The only record that could carry three incidents across the boundary is `problem.linkedTicketIds[]`, and it is written on the far side of the act (`src/views/Problems.jsx:1536`). Emma crosses the boundary with a memory, not a record.

STEP 2
  MODULE   Problems
  SCREEN   NONE — the Recurrence lens
  DOES     "Show me the repeat incidents."
  SYSTEM   Offers four lenses over the five stored problem records and computes nothing from the ticket collection.
  SEES     `LENSES` renders Open, Known errors, Resolved, All — `src/views/Problems.jsx:116-121`. Five problems, no clusters.
  BREAKS   There is no recurrence surface anywhere in the product. `grep -rniE 'cluster|recurrence|repeat incident|similar' src/views/` returns 20 lines and the single hit inside `Problems.jsx` is a copy string on the Closed stage blurb at `src/views/Problems.jsx:88` ("Kept searchable so the next recurrence is recognised in minutes, not weeks") — a promise the module does not keep. Emma opens Problems to look for a pattern and is shown five records she already knows about.

STEP 3
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#1. Recurrence
  DOES     "Which of my three actually share a signature — and what else is out there that I have not looked at?"
  SYSTEM   Would group the 23 tickets on the fields they already carry — `catalogItemId`, `subformId`, `orgId`, `createdAt` — and rank the groups by incident count. Measured with a `bun -e` group-by over `TICKETS`: 4 clusters of size ≥2, **12 of 23 tickets clustered, 11 in no cluster**. Largest is `cat-i-storefront-setup` + `sf-storefront-bug` at 5 (TKT-4801, 4802, 4805, 4809, 4811 — 3 Lumen, 2 Halcyon, 1 Aug → 16 Aug, 3 already attributed, 2 not). Emma's own is `cat-i-mfa` + `sf-request-access` at **2**: TKT-4822 and TKT-4823.
  SEES     Her cluster card reads "2 incidents · 3 teams · 1 day · 0 attributed · 2 unexplained", and TKT-4812 sits in the "Nearby, not included" panel.
  BREAKS   The signature cannot be re-derived from the address, so the cluster card's trace rail cannot assert what the spec says it asserts. **9 of the 18 tickets carrying both a `catalogItemId` and a `subformId` name an intake their own catalog item does not declare** (measured: `bun -e` walk of `CATALOG` against `TICKETS`; 9 match, 9 mismatch). TKT-4822 and TKT-4823 are `sf-request-access` while `cat-i-mfa` declares only `["sf-mfa-reset"]`; all five of the storefront cluster are `sf-storefront-bug` while `cat-i-storefront-setup` declares only `["sf-integration-help"]` (`src/store/seed/catalog.js`). A rail reading "catalogItemId is X ✓ AND subformId is Y ✓" asserts a pair the catalog cannot produce.
  BREAKS   The spec's own card 2 overcounts. `docs/design/specs/2026-08-23-itil.md:31` draws "Multi-factor code not arriving · IT Support" as three incidents — TKT-4812, TKT-4822, TKT-4823 — and its readiness strip reads "3 incidents". On the `catalogItemId` axis that is right; on the `catalogItemId + subformId` axis the card asserts, it is **2**, because TKT-4812 is `sf-mfa-reset` and the other two are `sf-request-access`. Emma is shown a third incident the stated rule does not admit.
  BREAKS   The spec's "Nearby, not included" panel excludes TKT-4806 for being a "different catalog item" (`docs/design/specs/2026-08-23-itil.md:39`). Measured, TKT-4806 is `cat-i-payments` + `sf-integration-help` — **exactly** card 4's signature. Its real distinguishers are `status: resolved` and `org-fernbrook`. The exclusion is right and the reason given is wrong, which is the same defect the card above has, seen from the other end.

STEP 4
  MODULE   Problems
  SCREEN   NONE — the selection bar on a cluster card ("Raise a problem from these 2")
  DOES     "Raise a problem from these two, and carry the evidence with them."
  SYSTEM   Today: opens `NewProblemModal` (`src/views/Problems.jsx:1493`) with an empty title box and an unranked, unsorted list of unclaimed tickets cut at `.slice(0, 25)` (`src/views/Problems.jsx:1519`). Nothing is derived from the selection.
  SEES     A text field and a list of tickets in seed order.
  BREAKS   Raising a problem is a typing exercise over a truncated list. `src/views/Problems.jsx:1519` cuts the candidate list at 25 with no ranking, so on a real queue the incidents that make the case would be below the fold and Emma would type a title she invented. `SelectionBar` — the control the spec's card 7 needs — does not exist: `grep -rnE 'NodeCard|ReadinessStrip|AttachDrawer|SelectionBar|DeltaPanel|TraceRail' src/` returns exactly one hit, a private portal tile at `src/views/Portal.jsx:2078`.

STEP 5
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "Open what I just made and start writing the root cause."
  SYSTEM   `create()` calls `addTo('problems', {…})` at `src/views/Problems.jsx:1536` and writes: id, key, title, description, `status: 'new'`, priority, `assigneeId`, symptom, `rootCause: ''`, `workaround: ''`, `linkedTicketIds`, `resolvedByChangeId: null`, `knowledgeIds: []`, `firstSeenAt`.
  SEES     PRB-206, status New, two incidents attached, no owner column, no queue, no category.
  BREAKS   The record is born malformed and can never reach the shape the seed uses. `src/views/Problems.jsx:1546` writes `workaround: ''` — a **string** — so the `{summary, steps[], knowledgeId, publishedToPortal}` object all four seeded workarounds carry (`src/store/seed/service.js:868`, `:921`, `:966`, and PRB-201 at `:778`) can never be produced by the product. It also writes `assigneeId` where the seed writes `ownerId` (reconciled only by `normalize()` at `src/views/Problems.jsx:177`), and omits `queueId`, `category`, `rca`, `affectedServices` and `affectedLocationIds` entirely — five fields every seeded problem carries and Emma's cannot.
  BREAKS   The record opens as a modal. `ProblemDetail` renders `<Modal open … size="modalXl">` at `src/views/Problems.jsx:671-675`, against the settled "records are pages" rule, so the five-whys trail and the incident list cannot be on screen together and the list's own filter bar sits inert behind the overlay. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]

HAND-OFF  Problems → Workspace, carried by `problem.linkedTicketIds[]` — written at `src/views/Problems.jsx:1536`, read by the incidents panel and navigated at `src/views/Problems.jsx:1136` with `navigate('workspace', 'ticket', ticket.id)`. This direction works.

STEP 6
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "Open TKT-4822 and tell Tom Alvarez this is a known pattern, not his request going missing."
  SYSTEM   Renders `ticket.links` through `LINK_META` (`src/views/Workspace.jsx:107-113`), resolving problem, change, ticket, approval and task types (`src/views/Workspace.jsx:1328-1335`).
  SEES     TKT-4822 shows two linked rows: the amber approval `apr-4` (the one rejected approval — Robert Smith approved, Emma Williams rejected) and a rose ticket row for TKT-4812. **No problem row.**
  BREAKS   Raising the problem wrote one side only. `create()` patches `problems` and writes nothing onto the two tickets, and `LinkIncidentModal.link()` at `src/views/Problems.jsx:1294` patches `problems.linkedTicketIds` alone. PRB-206 is invisible from both incidents Emma raised it from — she can walk from the problem to the ticket and never back. The six seeded problem↔ticket links are symmetric 6 of 6 because the seed hand-wrote both sides; **every link the running app makes is one-sided.**
  BREAKS   The two incidents that *do* know about each other say nothing useful. TKT-4812 and TKT-4822 carry reciprocal `{type:'ticket'}` links (`src/store/seed/service.js`, verified by reading both `links` arrays) — the only symmetric ticket↔ticket pair in the seed — and `LINK_META.ticket` (`src/views/Workspace.jsx:110`) labels the row "Ticket". Two records that are the same fault are joined by an edge with no meaning on it.

STEP 7
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "How much of my queue is actually explained now?"
  SYSTEM   Would count attribution across the ticket collection. Measured: `problem.linkedTicketIds` holds **6 refs, 6 distinct tickets, of 23** — 26% attributed. 12 of the 23 fall into a cluster of ≥2 and 11 fall into none.
  SEES     Five problems and one new one; 17 of 23 incidents attached to nothing.
  BREAKS   Nothing in the verification suite reads any of it. `grep -c "problems\|changes" test/smoke.js test/engines.js` → **0** and **0**; `test/render-check.js` drives 15 module-index routes (`test/render-check.js:158-172`) and no record page. Emma can leave a problem with zero incidents, a string workaround and no owner and every gate stays green.

ENDS      PRB-206 exists with two incidents attached and a title Emma typed. She knows it worked because the problem list shows a sixth row and opening it lists TKT-4822 and TKT-4823. She cannot tell either requester that their incident is explained, because neither ticket shows the problem.
```

---

### JB2 — Contain the fault as one atom, not four copies of it

```
JOURNEY: Publish the webhook containment so the agent, the customer and the learner all read the same record
PERSONA: Mike Chen `usr-mike` · Design Team Lead · Product · Northwind (internal) · role `agent`, jobFunction `product`, loc-nyc, manager Jennifer Lopez (`src/store/seed/people.js:30`). Owner of PRB-203 and assignee of TKT-4808.
TRIGGER: PRB-203 has been `known_error` since 5 Aug with two live incidents and `resolvedByChangeId: null`, and TKT-4808's eight-hour Business resolution target expired 2026-08-16T00:05 — **8h 55m past due at the app clock of 2026-08-16T09:00** (`src/store/store.js:189`).

STEP 1
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "Open PRB-203. What is the containment and who can read it?"
  SYSTEM   `normalize()` (`src/views/Problems.jsx:166`) flattens the stored workaround object into display text via `workaroundText()` (`src/views/Problems.jsx:151-158`), lifts `workaround.knowledgeId` into `knowledgeIds[]` via `workaroundAtomIds()` (`src/views/Problems.jsx:160-164`), and sets `workaroundPublished` from `workaround.publishedToPortal` (`src/views/Problems.jsx:181`).
  SEES     The five-whys trail, five statements ending "Nobody owned it — because webhooks shipped as a feature, not as a service with an SLO."; impact "Every integrated customer. Two incidents in the last month, 1,180 orders held in one of them."; the four replay steps; one attached atom, `kb-webhook-setup`; a green chip reading "Visible in the customer portal".
  BREAKS   The model holds the containment twice by construction. `src/store/seed/service.js:868` opens a `workaround` object carrying its own `summary`, its own `steps[]` — four steps of prose that exist nowhere else in the repo — **and** a `knowledgeId` pointing at an atom. The same shape repeats at `:778`, `:921` and `:966`. That is Rule 0 broken in the data model rather than in a view: the containment text has two homes and nothing keeps them agreeing.
  BREAKS   The atom does not contain the workaround. `workaround.summary` is "Support-run replay from the event log, raised as an emergency change because it writes to production." and `kb-webhook-setup` is a customer integration guide titled "Set up webhooks" whose five slides run "Register the endpoint" → "Before you ship" (`src/store/seed/knowledge.js:995-1046`). Of the four seeded workaround/atom pairs only PRB-205's matches. Mike clicks the one link on the record that says "containment" and lands on a page about registering an endpoint.

STEP 2
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "Tighten step two — it should say which tenant id to put on the emergency change."
  SYSTEM   The editor patches the whole field as a plain string: `onWorkaroundChange={(v) => { patch({ workaround: v }); … }}` at `src/views/Problems.jsx:740`, and `patchIn` is a shallow spread.
  SEES     The text he typed, and the atom row gone.
  BREAKS   One keystroke destroys the reference and the portal flag. After that write `workaroundAtomIds()` (`src/views/Problems.jsx:160-164`) sees a string rather than an object and returns `[]`, and `workaroundPublished` (`src/views/Problems.jsx:181`) becomes false. Typing one character into PRB-203 silently detaches `kb-webhook-setup` and flips "Visible in the customer portal" to "Internal only". **4 of the 5 problems carry a structured workaround and all four are exposed.**
  BREAKS   Re-attaching the atom does not restore the pointer — it creates a competing one. `src/views/Problems.jsx:1433` writes `problem.knowledgeIds[]`, and `workaroundAtomIds()` prefers it: `if (Array.isArray(p.knowledgeIds)) return p.knowledgeIds;` at `src/views/Problems.jsx:161`. From the first attach onward `workaround.knowledgeId` is never read again, so the seed's field and the app's field both hold the containment pointer and only one of them is live.

STEP 3
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "It says the customer can see this. Confirm that Parkway can actually read it."
  SYSTEM   Renders a chip from `problem.workaroundPublished` and offers no control that writes it.
  SEES     "Visible in the customer portal" in emerald, at `src/views/Problems.jsx:975-976`.
  BREAKS   The chip is a claim with no writer and nothing downstream that could honour it. `grep -rn publishedToPortal src/` returns exactly **five** lines: one read site (`src/views/Problems.jsx:181`) and four seed writes (`src/store/seed/service.js:787`, `:877`, `:928`, `:974`). Zero writers in any view. And `Portal.jsx`'s `STORE_SLICE` (`src/views/Portal.jsx:455-462`) lists catalog, knowledge, subforms, forms, serviceCategories, serviceItems, courses, curricula, queues, tickets, approvalPolicies, approvals, directory, contacts, organizations, assets, currentUser, settings — **neither `problems` nor `changes`**. No customer surface in the product could render a workaround. Mike reads a green chip that is not true and has no way to make it true.
  BREAKS   PRB-204 makes the same claim over an atom that forbids it. `publishedToPortal: true` at `src/store/seed/service.js:928` sits on a workaround pointing at `kb-sso-explained`, whose own `audience` is `internal` (`src/store/seed/knowledge.js`). Two records disagree about who may read one page and nothing adjudicates.

HAND-OFF  Problems → Library, carried by `problem.workaround.knowledgeId` (`src/store/seed/service.js:876`) → normalised into `knowledgeIds[]` (`src/views/Problems.jsx:183`) → `navigate('knowledge', null, id)` at `src/views/Problems.jsx:1251`. This join works, for the 4 of 5 problems that carry an atom.

STEP 4
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-itil.md#3. One atom, three surfaces
  DOES     "Open the guide and see where it already lives."
  SYSTEM   Builds the reuse index over the catalog and courses and derives external reachability with `externalState()` (`src/views/Knowledge.jsx:188-200`).
  SEES     `kb-webhook-setup` — guide, 5 slides, 8 minutes, owner Priya Raman, audience external, prerequisite `kb-api-keys`, 302 views / 19 helpful / 2 not — and a grey banner reading "Not published — status is draft" with three external items listed beneath it: "Webhooks not arriving", "Orders not syncing to your system", "Something the product cannot do yet".
  BREAKS   nothing — this is the cluster's strongest positive. Measured by walking `CATALOG` and `COURSES[].modules[].lessonIds`: `kb-webhook-setup` is **one id in five placements** — `cat-i-webhooks`, `cat-i-orders-not-syncing`, `cat-i-feature-request` (all `audience: external`, `Northwind Storefront › Integrations & API` and `› Problems & feedback`), plus `crs-support-tooling` › "When the question is technical" (`src/store/seed/learning.js:236`, internal course) and `crs-customer-admin` › "The integration surface" (`src/store/seed/learning.js:694`, external course). Zero service items. Across the library, **29 of 31 atoms are referenced by both a catalog item and a course module and 0 are orphans** (`00-reconciled.md`).
  BREAKS   The reuse count Mike is shown is blind to a third of the library's placements. `buildReuseIndex(catalog, courses, curricula)` is never passed `s.serviceItems`, so 17 service items carrying 24 knowledge references appear in no reuse panel and no delete-cascade note (`00-reconciled.md` defect 31). It happens not to bite `kb-webhook-setup`, which has 0 service placements — it bites `kb-sso-explained`, which has 3.

STEP 5
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#3. Promote a version, read the delta
  DOES     "Publish it, then check what a customer gains."
  SYSTEM   A single toggle flips `status` between `draft` and `published` for the record, on every placement at once: `src/views/Knowledge.jsx:592-594`.
  SEES     One button, Publish. No count of what changes, no preview, no version.
  BREAKS   Publishing is a global binary with no version and no delta, against the settled rule that publishing promotes a version and renders what a stranger sees tomorrow. The blocker is already computed and already worded — `externalState()` returns "Not published — status is draft" with the three external items named (`src/views/Knowledge.jsx:188-200`) — **and it is addressed to nobody.** The atom's owner is Priya Raman (`src/store/seed/knowledge.js:1002`); the person reading the blocker is Mike Chen; nothing on the screen connects them.
  BREAKS   Mike cannot clear it himself without taking an authoring act that belongs to someone else, and the module tells him so in the wrong voice — the authoring surface ships a different header from every other module. `src/views/Knowledge.jsx:579` uses `PageHeader` while `ModuleHeader` has 32 usages across 14 files, and `test/smoke.js:453` only asserts that the string `<ModuleHeader` appears somewhere in the file, so the gate cannot see it.

HAND-OFF  Library → Portal, carried by nothing. `src/views/Knowledge.jsx:755` is "Open customer portal" → `navigate('portal')` with no atom id and no form id.

STEP 6
  MODULE   Portal
  SCREEN   NONE — the customer view of one atom, addressed
  DOES     "Show me what Parkway sees."
  SYSTEM   `Portal.jsx` reads `r.sub` only (`src/views/Portal.jsx:533`) and selects `published[0]` when it is empty.
  SEES     The Employee Help Centre — the internal form — where none of `kb-webhook-setup`'s three external items exist.
  BREAKS   The Library's one exit to the customer surface loses the atom and lands on the wrong audience. `src/views/Knowledge.jsx:755` passes neither id, and there is no route in the product that opens a named atom on a named form. Mike is trying to check an external page and is shown the internal one, with nothing on screen saying the destination was not honoured. This is the same class as W9.9's dead "Preview in portal" buttons (`src/views/Forms.jsx:527`, `:927`), which fail because `route.params` is read by no view.

HAND-OFF  Library → Workspace, carried by nothing. MISSING: the record would be a placement `{ knowledgeId, role: 'agent_context', framing }` held on the problem beside `workaround.knowledgeId` in `src/store/seed/service.js`, read by the ticket page in `src/views/Workspace.jsx` alongside `LinkedItems` at `:1647`.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     "Go back to TKT-4808 and run the replay."
  SYSTEM   Renders `ticket.links` and an SLA panel. It reads no knowledge and no workaround.
  SEES     A fuchsia "Problem" row for PRB-203 with a Known error status pill, an orange "Change" row for CHG-1044, and a red resolution clock.
  BREAKS   The agent side of the atom does not exist. `grep -c workaround src/views/Workspace.jsx` → **0**; `grep -n knowledge src/views/Workspace.jsx` → **one** hit, a comment about enrolment progress at `src/views/Workspace.jsx:519`. The four replay steps and the guide are one module away and nothing brings them to the record that needs them. Mike is 8h 55m past a Business resolution target on Parkway Logistics — an `at_risk` account — with the containment two clicks and one dead link away.
  BREAKS   The address does not carry it either. TKT-4808's own catalog item is `cat-i-payments` "Payments not going through", whose `knowledgeIds` are `["kb-connect-payments"]` (`src/store/seed/catalog.js`) — the containment atom is not on the address the incident came in through, so even a working guidance pane keyed to `catalogItemId` would miss it.

ENDS      PRB-203 still reads "Visible in the customer portal" and no customer can read it; `kb-webhook-setup` is still a draft; TKT-4808 is still breached. Mike knows the containment did not publish because the Library banner still says "Not published — status is draft" and names Priya Raman's three external items underneath it.
```

---

### JB3 — Raise the permanent fix from the problem, and tell the customers it affects

```
JOURNEY: Turn the known error into a scheduled change, and tell the two customers sitting in it
PERSONA: Mike Chen `usr-mike` · Design Team Lead · Product · Northwind (internal) · `agent` / `product` raises it (`src/store/seed/people.js:30`). Priya Raman `usr-priya` · Engineer · Product · directory-only, no `role` field, not in `AGENTS`, manager Jennifer Lopez, loc-aus (`src/store/seed/people.js:77`) accepts and becomes change owner, because she owns both the Webhook dispatcher work and `kb-webhook-setup`.
TRIGGER: PRB-203 carries `resolvedByChangeId: null` while CHG-1044 — an emergency replay for one customer, window today 10:30–12:00 — already names it in `linkedProblemIds`. A claim exists and a fix does not.

STEP 1
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "Raise the permanent fix from this problem, and carry the root cause with it."
  SYSTEM   `LinkChangeModal` searches the existing 9 changes. There is no compose path.
  SEES     An empty state reading "Raise the change in Change Management first." (`src/views/Problems.jsx:1405`) with an "Open Change Management" button (`src/views/Problems.jsx:1407`).
  BREAKS   The act that would make the join the product's argument is an empty state that tells the person to go and do it somewhere else. `src/views/Problems.jsx:1405` is the whole of it. (The ITIL spec cites `Problems.jsx:1404` for this string at `docs/design/specs/2026-08-23-itil.md:332`; line 1404 is "Try a different phrase." — the string is at **:1405**. The spec's record-modal cite at `:174` reads `Problems.jsx:672`; the `<Modal` opens at **:671**.)
  BREAKS   When the link is finally made it is one-sided again and lossy in one direction. `src/views/Problems.jsx:1364` does `patchIn('problems', problem.id, { resolvedByChangeId: id })` and writes nothing onto the change. Measured across the seed: `change.linkedProblemIds` holds **7 refs across 9 changes** and `problem.resolvedByChangeId` is a scalar — `chg-1042`, `chg-1046` and `chg-1047` all name `prb-checkout-502` while PRB-201 points at `chg-1047` alone, and CHG-1044 names PRB-203 while CHG-1045 names PRB-202, both of which are `null` on the problem side. **The two sides disagree in 4 of 7 cases**, against the seed's own header at `src/store/seed/service.js:6-7`, which states they must agree.

HAND-OFF  Problems → Changes, carried by `change.linkedProblemIds[]` and `problem.resolvedByChangeId`. Partial in both senses: it resolves as data, one side is a scalar against a fan, and no in-app act writes both.

STEP 2
  MODULE   Changes
  SCREEN   docs/design/specs/2026-08-23-itil.md#4. Raise the fix
  DOES     "CHG-1050 — extend the outbound webhook retry budget and add customer-facing replay."
  SYSTEM   Would inherit from PRB-203, all present on the record: `rootCause` ("The retry schedule was copied from an internal service-to-service default…", `src/store/seed/service.js:879`), `impact` → `justification`, `affectedServices ['Webhook dispatcher','Event log']`, `affectedLocationIds ['loc-dc1']` (Elk Grove Data Center), `linkedTicketIds ['tkt-4808','tkt-4804']`, `queueId queue-engineering`, and `audience` from `kb-webhook-setup.audience` = external. Today `NewChangeModal` asks for a title, a description and a justification, and inherits nothing.
  SEES     A blank record card. CHG-1050 is a design record from the ITIL spec, not a seeded id.
  BREAKS   `justification` is required and **0 of 9 seeded changes carry one**. `PLANS` at `src/views/Changes.jsx:267-272` lists four planning documents; `planningGaps()` at `:274-276` returns any blank; `blockersFor()` gates on them the moment a change is at `assess` (`src/views/Changes.jsx:768-775`). The create modal does write the field (`src/views/Changes.jsx:2807`, `:2821`, `:2835`) but requires it only for emergencies (`src/views/Changes.jsx:2769`, `:2884-2886`), so the one field the module blocks on is the one field the seed never filled — and composing from a problem, which would inherit it from `problem.impact`, does not exist.
  BREAKS   The record cannot say where any of its values came from. `TraceRail` — the provenance control the spec's rail (a) needs — is one of the six W12.7 components with **0 implementations in `src/ds`**.

STEP 3
  MODULE   Changes
  SCREEN   docs/design/specs/2026-08-23-itil.md#5. The board and the window
  DOES     "Submit it to whichever board this needs."
  SYSTEM   `policyFor()` at `src/views/Changes.jsx:394-401` maps `changeType` straight to `POL.NORMAL_CHANGE` or `POL.EMERGENCY_CHANGE` and never calls `matchingPolicies` (`src/lib/approvals.js:141`).
  SEES     "Normal change — CAB · quorum 3 of 5 · 72 hours" with Alex Rivera, Emma Williams, Priya Raman, Jennifer Lopez and Michael Garcia listed (`src/store/seed/rules.js:581-615`).
  BREAKS   The board is picked by a hardcoded id, so the policy that describes it never runs. `pol-normal-change`'s real nested condition — all of (`change.changeType is normal`, any of (`change.risk is_one_of [high,moderate]`, `change.affectsProduction is_true`)) — sits at `src/store/seed/rules.js:585-597` and is dead. The ctx the view does build for `startApproval` is flat (`src/views/Changes.jsx:1467-1474`: `changeType`, `risk`, `impact`, `title` at top level), so `readPath('change.changeType')` would return `undefined` even if the condition were evaluated. Nothing on screen can answer "why this board", and a low-risk non-production normal change still goes to the five-person CAB.
  BREAKS   The requester can approve their own change. `canDecide()` at `src/lib/approvals.js:202-208` checks that the request is awaiting, that the person sits on the current stage's `approverIds`, and that they have not already decided — nothing else. Priya Raman raised `apr-1` and is one of its five CAB approvers; Mike Chen raised `apr-6` and is one of its four on-call approvers under rule `any`, so **he can authorise his own emergency change alone**. Both appear in the Approvals "Acting as" picker.
  BREAKS   The rule that would have paged the on-call approver in the first place has never run. `rule-emergency-change` — "Emergency changes page the on-call approver", `trigger: 'on_create'`, enabled, actions including `start_approval` and `notify` — is at `src/store/seed/rules.js:298-322`. `runRules()` (`src/views/BusinessRules.jsx:204`) has exactly one caller, the tester's `useMemo` at `src/views/BusinessRules.jsx:1879`, against a hand-built sample. CHG-1044's `apr-6` exists only because the seed hand-wrote it. (`plan.md:163` states "All 12 rules in `src/store/seed/rules.js` are `trigger: 'on_create'`" — measured: **on_create 9 · scheduled 2 · on_status_change 1**, 11 of 12 enabled. Cite the seed, not the plan.)

STEP 4
  MODULE   Changes
  SCREEN   docs/design/specs/2026-08-23-itil.md#5. The board and the window
  DOES     "Book a window that does not sit inside Halcyon's go-live."
  SYSTEM   `freezeClashes()` (`src/views/Changes.jsx:698-703`) matches the planned window against `FREEZE_WINDOWS`; `blockersFor()` consults the result **only** when the next transition is `implement` (`src/views/Changes.jsx:797-806`).
  SEES     Four freeze bands, of which `frz-halcyon-golive` runs 2026-08-22 → 2026-08-31, scope "All customer-facing services", reason "Halcyon Clinical cutover and hypercare." (`src/views/Changes.jsx:321`), and two published maintenance windows, "Tue & Thu 22:00–02:00 CT" and "Sat 20:00–04:00 CT" (`src/views/Changes.jsx:503-506`).
  BREAKS   The freeze gate fires one transition too late. A change at `authorize` has `scheduled` as its next state (`src/views/Changes.jsx:101-106`, `LIFECYCLE` at `:56-64`), so "Book the window" (`src/views/Changes.jsx:113`) carries **no freeze blocker** even when `freezeClashes()` has already matched. Measured: CHG-1045 sits at `authorize` with a 22 Aug 22:00 → 23 Aug 04:00 window inside `frz-halcyon-golive` and can be booked straight into it; CHG-1047, already past authorisation at `scheduled`, is correctly blocked. The demo sentence "the calendar stops you booking into a freeze" is true only for changes that are already past the gate that matters.
  BREAKS   The freeze is a customer commitment with no owner and no audience. `FREEZE_WINDOWS` is a literal inside a component file — `src/views/Changes.jsx:319-340` — whose keys are exactly `id, name, start, end, hue, scope, reason`. No `ownerId`, no `audience`, no seed entry, and no other module, test or person can read it. Lisa Park is Halcyon Clinical's CSM (`src/store/seed/people.js:102`) and the freeze she would own does not know her name.
  BREAKS   The one real conflict pair is detected and the risk band that would explain it is not reconciled. `conflictsFor()` finds CHG-1045 ↔ CHG-1047 (overlapping 22–23 Aug windows sharing `cat-i-storefront-setup` and the service "Northwind Storefront — Checkout API"). Meanwhile `effectiveRisk()` (`src/views/Changes.jsx:686-692`) prefers the derived band whenever `assessRisk()` is complete — which it is for all 9 changes — so CHG-1045, seeded `risk: 'high', riskScore: 18`, is labelled **Moderate**. The view does raise a banner naming the disagreement (`src/views/Changes.jsx:1714-1718`) and offers no way to settle it, and `grep -rn riskScore src/` returns **only the 9 seed lines**: written nine times, read zero.

HAND-OFF  Changes → Assets, carried by `change.affectedAssetIds[]` — editor at `src/views/Changes.jsx:2527`, renderer at `:2424`, conflict-detection reader at `:719`.

STEP 5
  MODULE   Assets
  SCREEN   docs/design/specs/2026-08-23-catalog.md#05-assets
  DOES     "Name the dispatcher nodes this touches, so the next change can see the clash."
  SYSTEM   The picker lists every asset in the estate and toggles `affectedAssetIds`.
  SEES     "No asset recorded." — `src/views/Changes.jsx:2424-2432` renders the empty state.
  BREAKS   The control exists and the data does not. **0 of 9 seeded changes carry `affectedAssetIds`** — the seeded change keys are `affectedServices`, `affectedLocationIds`, `affectedCatalogItemIds` and no asset key (verified by `Object.keys(chg-1049)`), so the panel always reads "No asset recorded." and the asset half of `conflictsFor()` at `src/views/Changes.jsx:719` can never fire. State it as *authored nowhere, editable everywhere* — the field is real in the view and absent from every record.
  BREAKS   The picker offers 52 assets and renders 14 of them as raw ids. `src/views/Changes.jsx:2529` maps `assets.slice(0, 60)` to `a.name || a.assetTag || a.id`; measured, **0 of 52 assets carry a `name` and 14 carry no `assetTag`** — every software licence, `lic-ms365-e3` through `lic-duo`. Mike is asked to pick from a list where a quarter of the rows are database keys.
  BREAKS   Assets is entered and cannot be left. All 18 `navigate(` calls in `src/views/Assets.jsx` target `'assets'`, and no asset field points at a ticket, a problem or a change — the 52 asset records contain **0** occurrences of `tkt-`, `chg-` or `prb-`. `asset.catalogItemIds` renders read-only at `src/views/Assets.jsx:855` while `src/views/Catalog.jsx:1166` tells the reader, verbatim, "Links are edited on the asset record, in the Assets module." Mike reaches the estate and leaves it through the sidebar.

STEP 6
  MODULE   Changes
  SCREEN   NONE — the customer notice, drafted from the change
  DOES     "Draft the maintenance notice for Parkway and Halcyon, with the same window as the change."
  SYSTEM   Would derive the recipients rather than take them typed: Parkway Logistics (`org-parkway`, Business, 85 seats, healthScore `at_risk`, CSM Devon Okafor) from `tkt-4808.orgId` and Halcyon Clinical (`org-halcyon`, Enterprise, 1200 seats, CSM Lisa Park) from `tkt-4804.orgId` (`src/store/seed/people.js:101-102`).
  SEES     Nothing. There is no such surface.
  BREAKS   There is no customer notice record anywhere in the product. `grep -rniE '\bnotice\b|announcement|maintenance window|status page' src/views/` outside `Changes.jsx` returns only Assets' **contract**-notice strings (`src/views/Assets.jsx:1790-1791`, `:1837`, `:2120`), a local `useState` in Forms (`src/views/Forms.jsx:863`) and an aria-live comment in Portal (`src/views/Portal.jsx:2996`). A change can say which services, sites and catalog items it touches and cannot say a word to anyone outside the building.

HAND-OFF  Changes → Portal, carried by nothing. MISSING: the record would be `change.notice { id, title, body, audience, window: {start,end}, recipientOrgIds[], state: 'draft'|'published'|'resolved', ownerId }` on `CHANGES` in `src/store/seed/service.js`, rendered by a notice panel in `src/views/Changes.jsx`, and `changes` would have to enter `STORE_SLICE` at `src/views/Portal.jsx:455`.

STEP 7
  MODULE   Portal
  SCREEN   NONE — the customer's view of a scheduled fix
  DOES     Beatriz Salas at Parkway Logistics: "When is this actually being fixed?"
  SYSTEM   The portal reads catalog, knowledge, subforms, forms, service items and tickets.
  SEES     The help drill and a form. No change, no window, no notice.
  BREAKS   `Portal.jsx`'s `STORE_SLICE` at `src/views/Portal.jsx:455-462` contains neither `problems` nor `changes`, so the fix Mike just scheduled is structurally unreachable from every customer surface. `grep -n problems src/views/Portal.jsx` returns one hit and it is a search placeholder string, "Search help articles and problems…", at `src/views/Portal.jsx:486` — copy promising a collection the view does not load.

ENDS      CHG-1050 exists as a normal change at `authorize` with a CAB it cannot explain, a window it can book into a freeze, no asset named and no notice drafted. Mike knows the chain is incomplete because PRB-203's fix card still reads "0 permanent fix · 1 claim" — CHG-1044 names the problem and CHG-1050 is not yet accepted.
```

---

### JB4 — Ask, from outside, whether this is known and when it will be fixed

```
JOURNEY: Find out whether the import failure is a known fault, from outside the company
PERSONA: Mei Tanaka `con-5` · Clinical Systems · Halcyon Clinical `org-halcyon` · Enterprise plan, 1200 seats, CSM Lisa Park, EST, not VIP (`src/store/seed/people.js:111`, org at `:102`)
TRIGGER: TKT-4805 was raised 2026-08-16T08:40 and has `firstResponseAt: null` at the app clock of 09:00, against an Enterprise medium target of 4h first response / 24h resolution. Her colleague Owen Fitzgerald has an open webhook incident on the same account and she wants to know whether hers is the same fault.

STEP 1
  MODULE   Portal
  SCREEN   NONE — the external help center's status door
  DOES     "Is this a known problem, or is it just us?"
  SYSTEM   Selects the published form from `r.sub` or falls back to `published[0]` (`src/views/Portal.jsx:531-535`) and roots the drill on `form.productIds` (`src/views/Portal.jsx:604-606`).
  SEES     "Northwind Storefront Support" — `form-storefront-support`, audience external, published, `productIds: ['cat-p-storefront']` (`src/store/seed/forms.js`) — and the storefront branch.
  BREAKS   nothing at this step. The form resolves and the root is right.

STEP 2
  MODULE   Portal
  SCREEN   NONE — the outage item's answer card
  DOES     "'No update during an outage' — that is exactly my question."
  SYSTEM   `nodeStats().help` prints `(node.knowledgeIds || []).length` at `src/views/Portal.jsx:170`, unfiltered. The leaf list filters by `publishedAtom(k) && audienceMatch(k.audience, form?.audience)` at `src/views/Portal.jsx:672`.
  SEES     A card badged "2 answers" that opens with one article — "SLAs explained: what the clock is actually measuring" — and a form.
  BREAKS   The item promises two answers and delivers one. `cat-i-status-incidents` ("No update during an outage", audience `both`, address `Northwind Storefront › Problems & feedback`) references `kb-sla-explained` and `kb-escalation-paths`; the second is `audience: 'internal'` (`src/store/seed/knowledge.js`), so `audienceMatch` drops it at `src/views/Portal.jsx:672` while the badge above it already counted it. Measured across the library, **14 nodes overstate on the external portal and 4 promise answers and deliver none** (`00-reconciled.md` defect 32). The one item in the catalog whose entire purpose is Mei's question sends her to a form.

STEP 3
  MODULE   Portal
  SCREEN   NONE — the item nearest the actual fault
  DOES     "Try 'Orders not syncing to your system' — Owen said it was webhooks."
  SYSTEM   Same two code paths: an unfiltered count above a filtered list.
  SEES     A card badged "2 answers" that opens with **no articles at all**, then a form.
  BREAKS   Both of `cat-i-orders-not-syncing`'s atoms are drafts — `kb-webhook-setup` (`src/store/seed/knowledge.js:999`) and `kb-import-catalog` — and `publishedAtom()` (`src/views/Portal.jsx:182-184`) excludes both. The card nearest her actual fault, on the address her own ticket would have come through, promises two answers and delivers zero. She reaches the end of the branch with nothing and raises a ticket, which is the outcome the whole deflection surface exists to avoid.

STEP 4
  MODULE   Portal
  SCREEN   NONE — the customer status entry for a known error
  DOES     "Is there a status page? Something that says this is known and being worked on?"
  SYSTEM   Nothing. `problems` and `changes` are absent from the portal's store slice.
  SEES     The help drill, the service catalog, her tickets, the Academy. No status, no known error, no scheduled fix.
  BREAKS   The known error cannot reach her by construction. PRB-203's workaround is flagged `publishedToPortal: true` (`src/store/seed/service.js:877`) and no portal surface could render it: `src/views/Portal.jsx:455-462` loads eighteen collections and neither of the two that hold the chain. The flag is a promise made in a module the customer cannot see, about a module that cannot see her.
  BREAKS   The portal's one navigational exit takes her *into the company*. `src/views/Portal.jsx:1500` and `:2605` both navigate to `workspace`; nothing navigates to a problem, a change or a notice. An unauthenticated visitor is offered one click into the internal agent desk and no route to a status.

HAND-OFF  Portal → Library (Academy), carried by `course.modules[].lessonIds` (`src/store/seed/learning.js:236`, `:694`) and `enrollment.courseId`.

STEP 5
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#4. Compose from the catalog
  DOES     "I am part-way through the admin certification — maybe it covers this."
  SYSTEM   `CourseScreen` maps every id in `module.lessonIds` straight to a `LessonRow` (`src/views/Portal.jsx:3804-3807`).
  SEES     `crs-customer-admin` "Storefront Administrator certification" with "The integration surface" listing "Create and rotate API keys" and "Set up webhooks" — the second of which the help center showed her nothing for one screen ago. Her enrolment `enr-mei-admin` is `in_lesson`, assigned by Lisa Park, currentLesson `kb-account-locked`, due 2026-09-20 (`src/store/seed/learning.js:1140-1145`).
  BREAKS   The Academy shows her the drafts the help center hides. `src/views/Portal.jsx:3804-3807` applies neither `publishedAtom()` nor `audienceMatch()`, unlike the help path at `:672` and `:725`. An unauthenticated visitor to `form-storefront-support` can read `kb-webhook-setup` and `kb-import-catalog` in full, while a customer who arrived at the same ids holding the problem they answer is shown an empty card. The two surfaces disagree about one flag and the disagreement runs against the person in trouble.
  BREAKS   The Academy shows her no progress. `grep -n "enrollment" src/views/Portal.jsx` → **0 matches** (`00-reconciled.md` defect 26). Mei has completed two lessons and is mid-course; the portal shows her the same page it shows Cole Brennan, who has done nothing.

STEP 6
  MODULE   Portal
  SCREEN   NONE — the customer's own ticket, with a containment on it
  DOES     "Add to my ticket: Owen has the same thing on our account."
  SYSTEM   `submit()` writes the identity and the address correctly — `contactId`, `orgId`, `isExternal`, `subformId`, `catalogItemId`, `formId`, `answers` (`src/views/Portal.jsx:900-909`) — derives priority from the answers (`src/views/Portal.jsx:897`) and derives the queue from the intake rather than from a rule (`src/views/Portal.jsx:883-885`). It writes `slaPolicyId: null` (`src/views/Portal.jsx:917`).
  SEES     Her comment on TKT-4805, and the ticket still showing no linked anything.
  BREAKS   Her incident is in the largest recurrence cluster in the seed and attributed to nothing. `tkt-4805.links` is `[]`; five incidents share its `cat-i-storefront-setup` + `sf-storefront-bug` signature (TKT-4801, 4802, 4805, 4809, 4811) and **three of the other four already carry a problem** — PRB-201, PRB-202, PRB-204. Mei is the unattributed member of a cluster the product cannot compute.

HAND-OFF  Portal → Workspace, carried by `ticket.contactId` + `ticket.orgId` + `isExternal`, written at `src/views/Portal.jsx:900-903` and read by the agent list. This direction works.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#4. The Work Record
  DOES     Sam Whitfield `usr-sam` (Support Agent (new), the seeded new hire): "What is on this one?"
  SYSTEM   Resolves the contact, the org, the SLA policy and the links.
  SEES     TKT-4805 · Halcyon Clinical · Mei Tanaka · Enterprise · medium · no first response yet · `links: []`.
  BREAKS   Nothing carries the containment across. Mei's comment lands on Sam's ticket with no problem attached, no workaround, no atom and no status entry — the same absence JB2 step 7 hit from the agent's side. The reply surface Sam would answer her on is drawn nowhere in the 42 specs; cluster H owns that screen.
  BREAKS   No spec covers the customer's half of this journey at all. Of the 42 named screen specs (`grep -h '^## ' docs/design/specs/*.md | wc -l` → 42), none is a portal screen. The external leg of the escalation chain has no drawn surface and no spec — it exists only as the `publishedToPortal` flag nothing reads.

ENDS      Mei has a ticket with no first response, no attribution and no answer, and a certification page that renders the guide her help center refused to show her. She knows it did not work because the branch she drilled ended on a form and her ticket's Linked items list is empty.
```

---

### JB5 — THE TRIPLE: contain a fault so the next person does not hit it

```
JOURNEY: Read the same containment as the agent working it, the customer sitting in it, and the customer being trained not to hit it
TRIPLE: Contain one fault, once, on one record — `kb-webhook-setup` "Set up webhooks" (guide · 5 slides · 8 min · owner Priya Raman · audience external · status **draft** · prerequisite `kb-api-keys` · 302 views / 19 helpful / 2 not — `src/store/seed/knowledge.js:995-1046`)
  INTERNAL  Mike Chen `usr-mike` · Design Team Lead · Product · `agent`/`product` (`src/store/seed/people.js:30`) · address `Workspace › TKT-4808`, whose own catalog address is `Northwind Storefront › Payments & billing › Payments not going through` (`cat-i-payments`, external, intake `sf-integration-help`) · clock `sla-business` urgent — first response 1h, met at 43 min (created 2026-08-15T16:05, `firstResponseAt` 16:48); resolution 8h due 2026-08-16T00:05, **breached by 8h 55m** at the app clock `2026-08-16T09:00` (`src/store/store.js:189`) · audience internal
  EXTERNAL  Beatriz Salas `con-3` · Operations Manager · Parkway Logistics `org-parkway` · Business plan, 85 seats, CSM Devon Okafor, healthScore `at_risk`, CST (`src/store/seed/people.js:109`, org at `:101`) · address `form-storefront-support › Northwind Storefront › Integrations & API › Orders not syncing to your system` (`cat-i-orders-not-syncing`, audience external) · clock the replay window — CHG-1044 planned 2026-08-16 10:30 → 12:00 with `apr-6` due 10:30 and **zero decisions recorded** · audience external
  LEARNER   Dana Whitmore `con-1` · IT Director · Lumen Retail Group `org-lumen` · Enterprise, 420 seats, VIP, CST (`src/store/seed/people.js:107`) · address `Academy › Storefront Administrator certification › The integration surface` (`crs-customer-admin`, module `lessonIds: [KB.API_KEYS, KB.WEBHOOK_SETUP]` at `src/store/seed/learning.js:692-694`) · clock `enr-dana-admin` — `in_lesson`, assigned by Lisa Park, due 2026-08-30, four lessons complete, **`currentLessonId: KB.WEBHOOK_SETUP`** (`src/store/seed/learning.js:1102-1107`) · audience external learner, `learnerKind: 'contact'`
TRIGGER: PRB-203's containment has to be readable by the person working the incident, the customer sitting in it, and the customer being trained not to hit it — and all three have to be the same record.

STEP 1
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     INTERNAL Mike opens PRB-203 and reads the containment he owns. | EXTERNAL Beatriz has no route to this record. | LEARNER Dana has no route to this record.
  SYSTEM   IDENTICAL: one id. `problem.workaround.knowledgeId` is `kb-webhook-setup` (`src/store/seed/service.js:876`), normalised into `knowledgeIds[]` at `src/views/Problems.jsx:183`. VARIES: only Mike can reach it — `problems` is not in `STORE_SLICE` (`src/views/Portal.jsx:455-462`), so neither customer leg has a door.
  SEES     INTERNAL PRB-203, Known error since 5 Aug, two incidents, one atom, "Visible in the customer portal". | EXTERNAL nothing. | LEARNER nothing.
  BREAKS   Breaks the EXTERNAL and LEARNER legs at the first step. The record that names the containment is agent-only by construction; `grep -n problems src/views/Portal.jsx` returns one hit and it is a search placeholder at `src/views/Portal.jsx:486`.

HAND-OFF  Problems → Library, carried by `problem.workaround.knowledgeId` → `navigate('knowledge', null, id)` at `src/views/Problems.jsx:1251`. This is the join that makes all three legs one record rather than three.

STEP 2
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-itil.md#3. One atom, three surfaces
  DOES     INTERNAL Mike opens the atom to check what publishing it would light up. | EXTERNAL — | LEARNER —
  SYSTEM   IDENTICAL across all three legs: the record id, its five slides ("Register the endpoint", "Copy the signing secret", "Expect retries", "Replay while you build", "Before you ship"), its summary "Register an endpoint, verify signatures, and handle retries without processing an event twice.", its 8 minutes, its owner Priya Raman and its prerequisite `kb-api-keys`. VARIES: the framing above it, the clock beside it, and the audience test applied to it.
  SEES     INTERNAL five placements — `cat-i-webhooks`, `cat-i-orders-not-syncing`, `cat-i-feature-request` (all external, `Northwind Storefront › Integrations & API` and `› Problems & feedback`), `crs-support-tooling` › "When the question is technical" (`src/store/seed/learning.js:236`, an **internal** course) and `crs-customer-admin` › "The integration surface" (`src/store/seed/learning.js:694`, an **external** course) — with a grey banner reading "Not published — status is draft".
  BREAKS   nothing about Rule 0 — this is the proof. One id, five real placements, an internal course and an external course, three catalog items, and **no copy anywhere**. Measured across the library: 31 atoms, 31 referenced by a catalog item, 29 by a course module, **29 of 31 by both, 0 orphans** (`00-reconciled.md`); `test/smoke.js:153` asserts `ENTITIES.lesson.hue === ENTITIES.article.hue` because the colour map encodes the rule.
  BREAKS   The spec's own strip does not add up. `docs/design/specs/2026-08-23-itil.md:203` reads "'5 placements' · '2 live' · '6 blocked by a draft'" — 2 + 6 = 8 against 5 placements. Measured, the split is **2 rendering** (both course modules, which apply no publish gate) and **3 blocked** (the three catalog items, which do). Same finding, correct arithmetic.

STEP 3
  MODULE   Workspace
  SCREEN   NONE — the agent context rail on a work record
  DOES     INTERNAL Mike opens TKT-4808 to run the replay. | EXTERNAL Beatriz cannot see this surface. | LEARNER Dana cannot see this surface.
  SYSTEM   IDENTICAL: the placement would be `{ knowledgeId: 'kb-webhook-setup', role: 'agent_context', framing: <the containment voice> }` — the same id, a different framing, no body. VARIES: this leg's clock is a breached 8h Business resolution target and its audience is internal.
  SEES     INTERNAL a fuchsia PRB-203 row with a Known error pill, an orange CHG-1044 row, a red resolution clock, and no containment.
  BREAKS   Breaks the INTERNAL leg entirely. `grep -c workaround src/views/Workspace.jsx` → **0**; `grep -n knowledge src/views/Workspace.jsx` → one hit, a comment at `src/views/Workspace.jsx:519`. There is no agent context rail anywhere in the module, so the atom that would tell Mike how to run the replay is unreachable from the record that needs it. `LINK_META` (`src/views/Workspace.jsx:107-113`) has no `knowledge` entry and no `asset` entry, and an unhandled link type falls open into a ticket link at `src/views/Workspace.jsx:1341`.

STEP 4
  MODULE   Portal
  SCREEN   NONE — the customer status entry for a known error
  DOES     INTERNAL — | EXTERNAL Beatriz drills to "Orders not syncing to your system" while 1,180 of her orders sit in Awaiting Fulfilment. | LEARNER Dana would reach the same card from the same catalog address.
  SYSTEM   IDENTICAL: the same id, referenced by `item.knowledgeIds`. VARIES: `publishedAtom()` (`src/views/Portal.jsx:182-184`) is applied here and not on the Academy path, and the badge above the list is computed without it.
  SEES     EXTERNAL a card badged "2 answers" that opens with none, then a form. | LEARNER the same card, same badge, same nothing.
  BREAKS   Breaks the EXTERNAL leg. The external leg is told a number that is not true: `nodeStats().help` at `src/views/Portal.jsx:170` prints `(node.knowledgeIds || []).length` while the list beneath it filters at `src/views/Portal.jsx:672`. Both of this item's atoms are drafts, so Beatriz reads "2 answers" and gets zero, on the one card that matches her fault.
  BREAKS   There is no status entry to fall back to. The placement that would carry it — `{ knowledgeId, role: 'customer_status', framing, audience, recipientOrgIds[], state }` — does not exist, and `problems` is not in `STORE_SLICE` (`src/views/Portal.jsx:455-462`), so no surface could render one.

STEP 5
  MODULE   Portal
  SCREEN   docs/design/specs/2026-08-23-library.md#4. Compose from the catalog
  DOES     INTERNAL — | EXTERNAL Beatriz has no enrolment at all and no route here. | LEARNER Dana opens her current lesson.
  SYSTEM   IDENTICAL: the same id, the same five slides, referenced by `module.lessonIds`. VARIES: `src/views/Portal.jsx:3804-3807` maps every id to a `LessonRow` with **neither** `publishedAtom()` **nor** `audienceMatch()`.
  SEES     LEARNER the full guide, all five slides, as her current lesson in "The integration surface", due 30 Aug.
  BREAKS   Breaks the LEARNER leg the other way — by rendering something unpublished. The three legs disagree about one `status: 'draft'` flag and the disagreement runs against the person in trouble: **the customer being trained reads the containment in full and the customer in the incident cannot.** One flag, three surfaces, two of them wrong in opposite directions.
  BREAKS   The cross-check that stops this leg being decoration also fails. The same id sits in an internal course — `crs-support-tooling` › "When the question is technical", `lessonIds: [KB.API_KEYS, KB.WEBHOOK_SETUP]` at `src/store/seed/learning.js:236` — where Sam Whitfield's `enr-sam-tooling` is `in_lesson`, assigned by Lisa Park, due **2026-08-21**, three lessons done and `currentLessonId: KB.ACCOUNT_LOCKED` (`src/store/seed/learning.js:892-898`). One id, an internal course and an external course, no copy — and the internal learner reaches it through the same ungated path. Meanwhile Owen Fitzgerald `con-4` has already **completed** this lesson and holds `cert-owen-admin` (`src/store/seed/learning.js:1131-1138`), and his ticket TKT-4804 — the second incident on PRB-203 — is still open. The customer who was trained is the one still raising the incident.

STEP 6
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#5. The atom's afterlife
  DOES     INTERNAL Mike checks whether Beatriz is ready for the guide. | EXTERNAL Beatriz would be handed it cold. | LEARNER Dana has already completed the prerequisite.
  SYSTEM   IDENTICAL: `prerequisiteIds: [KB.API_KEYS]` sits on the **atom**, at `src/store/seed/knowledge.js:1009`. VARIES: nothing — because nothing enforces it on any leg.
  SEES     INTERNAL the prerequisite listed as a chip. | EXTERNAL no prerequisite check on the help path. | LEARNER `enr-dana-admin.completedLessonIds` includes `KB.API_KEYS` (`src/store/seed/learning.js:1106`), and the course would have gated her anyway.
  BREAKS   Breaks the EXTERNAL leg and half the LEARNER one. Two prerequisite systems exist and only the narrower runs: the sole enforcement reads `course.lessonPrereqs` (`src/views/Learning.jsx:231`), and `grep -rn prerequisiteIds src/views/Learning.jsx src/views/Portal.jsx` returns nothing. **13 atoms carry a non-empty `prerequisiteIds` and none of them gates anything.** Dana passes by luck of ordering; Beatriz, with no enrolment, would be handed a guide whose first assumption is a rotated API key. This is exactly what `plan.md:146` (W9.5) proposes to move onto the placement.

STEP 7
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#3. Promote a version, read the delta
  DOES     INTERNAL Mike asks Priya Raman to publish it. | EXTERNAL — | LEARNER —
  SYSTEM   IDENTICAL: one publish act moves one record. VARIES: what each leg gains — three catalog items light up for a stranger, one status entry would reach Parkway and Halcyon (if the record existed), and the two course placements change not at all, because they never applied the gate.
  SEES     INTERNAL a single Publish button at `src/views/Knowledge.jsx:592-594`. No count, no preview, no per-leg state.
  BREAKS   Publishing cannot be previewed, staged or read as a delta on any leg. There is no version, no per-placement state, and no `DeltaPanel` — one of the six W12.7 components with 0 implementations in `src/ds`. The act that would light three catalog items, two courses and (if they existed) one status entry and two incident rails is an unexplained switch.
  BREAKS   Reading is not recorded on any leg. `onArticleYes` at `src/views/Portal.jsx:865` changes the frame and writes nothing — no `views`, no `helpfulYes`, no record — and `grep -rn "LessonRecord" src/ test/` → **0 matches**, so `plan.md:144` (W9.3)'s `LessonRecord{ source: 'deflection' }` has no upstream event to build on. The 8,489 "found this helpful" across the library is a frozen seed constant.

STEP 8
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     INTERNAL Mike re-reads what the record calls the containment. | EXTERNAL — | LEARNER —
  SYSTEM   Compares `workaround.summary` + `workaround.steps[]` against the atom the same record points at.
  SEES     INTERNAL four replay steps about emergency changes and dry runs, beside a guide about registering endpoints.
  BREAKS   The atom the model calls the containment is not the containment. PRB-203's four steps live in `workaround.steps[]` at `src/store/seed/service.js:868-878` and say nothing about registering an endpoint. Of the four seeded workaround/atom pairs **only PRB-205's matches** — and that atom, `kb-screen-flicker`, is the one with `audience: 'both'`. The three-surface argument holds unarguably on `kb-webhook-setup` as a *reuse* proof and holds on exactly one atom today as a *containment* proof.
```

---

### JB6 — Close the chain: record the outcome, retire the workaround with a date, update the register

```
JOURNEY: Finish the dock replacement and make everything downstream of it move
PERSONA: Emma Williams `usr-emma` · IT Manager · IT · Northwind (internal) · `agent`/`it-support`, loc-chi (`src/store/seed/people.js:27`) — owner of both PRB-205 and CHG-1049. Implementer Linda Martinez `usr-linda` · Facilities Lead · Operations · `agent`/`facilities`, loc-chi (`src/store/seed/people.js:36`), who is also `loc-chi`'s `siteLeadId`.
TRIGGER: CHG-1049 started 2026-08-17T09:10 against a window ending 2026-08-18T17:00 and still carries `actualEnd: null` and `pir: null` (`src/store/seed/service.js:1438`, `:1463`). Eleven docks have been swapped and nothing downstream has moved. (Note the clock: the change's own start is *after* the frozen app clock of 2026-08-16T09:00, so the record reads as in-flight from a future that has not happened.)

STEP 1
  MODULE   Changes
  SCREEN   docs/design/specs/2026-08-23-itil.md#6. Close the chain
  DOES     "Mark the dock swap finished."
  SYSTEM   `nextStateOf()` (`src/views/Changes.jsx:101-106`) returns `review` for a change at `implement`; `transitionLabel()` (`src/views/Changes.jsx:115`) prints "Finish implementation"; `blockersFor()` raises the PIR blocker only when the next state is `closed` (`src/views/Changes.jsx:809-811`).
  SEES     CHG-1049 · standard · low risk · owner Emma Williams · implementer Linda Martinez · `queue-it` · affected service "Chicago hot-desk docking stations" · `loc-chi` · `cat-i-laptop-issue` · TKT-4813 · PRB-205 · no approval.
  BREAKS   nothing at this transition — and that is worth stating plainly, because it is the only unblocked step in the whole cluster.

STEP 2
  MODULE   Changes
  SCREEN   docs/design/specs/2026-08-23-itil.md#6. Close the chain
  DOES     "It worked, but two desks needed a second swap. Record that."
  SYSTEM   `OUTCOMES` (`src/views/Changes.jsx:283-288`) defines four outcomes with blurbs — Successful, Successful with issues, Failed, Backed out — and the TileGroup writes `patchIn('changes', c.id, { outcome: v })` at `src/views/Changes.jsx:2244`. The seeded PIR shape is `{completed, successful, notes, followUps[]}` and `outcomeFromPir()` (`src/views/Changes.jsx:642-645`) collapses it to two: `null` unless `pir.completed`, then `successful ? 'successful' : 'failed'`.
  SEES     Four outcome tiles, "Successful with issues" selectable.
  BREAKS   The seed can record only two of the four outcomes the module defines, and one record proves the cost. CHG-1043 — the seed's only completed PIR — has notes reading verbatim "Forced re-authentication generated eleven \"why was I logged out\" tickets that we had not warned anyone about. The fix worked; the comms did not." (`src/store/seed/service.js:1165`), which is precisely "Successful with issues", and `outcomeFromPir()` renders it "Successful". CHG-1042 goes the other way: `{completed:false, successful:true}` with a full note (`src/store/seed/service.js`), so its panel prints the review text underneath the blocker "No post-implementation review has been recorded." (`src/views/Changes.jsx:810`).

HAND-OFF  Changes → Assets, carried by `change.affectedAssetIds[]` — editor at `src/views/Changes.jsx:2527`, renderer at `:2424`, conflict reader at `:719`.

STEP 3
  MODULE   Assets
  SCREEN   docs/design/specs/2026-08-23-assets.md#6. Leaving — return, wipe, dispose
  DOES     "Step four of my own plan says update the asset register. Tag the eleven old docks for disposal."
  SYSTEM   The picker offers the estate; the register holds 52 assets across 11 models and 9 locations.
  SEES     "No asset recorded." on the change, and no dock anywhere in the estate.
  BREAKS   The change that replaces eleven units cannot name one, twice over. CHG-1049's own implementation plan reads "4. Tag the old units for disposal and update the asset register." (`src/store/seed/service.js:1450`) and the record carries no `affectedAssetIds` — **0 of 9 changes do**. Worse, the units do not exist in the estate: `ASSET_MODELS` holds 11 models — MacBook Pro 14" (M3 Pro), MacBook Pro 16" (M3 Max), Latitude 7440, ThinkPad X1 Carbon Gen 11, iPhone 15 Pro (256GB), UltraSharp U2723QE 27", Catalyst 9300-24T, MR46 Access Point, Color LaserJet Pro M479fdw, PowerEdge R650, iPad Air 11" (M2) — and **not one is a dock** (`src/store/seed/assets.js`). Emma is asked to update a register that has never held the thing she just replaced.
  BREAKS   The site record cannot host the work either. `loc-chi` "Chicago HQ" reads "210 N Wacker Dr, Floors 3–5, Chicago, IL 60606" with the note "Head office. Floors 3–5, hot-desking on 4." (`src/store/seed/assets.js`, `LOCATIONS`), while PRB-205's description says "Eleven hot desks on the 12th floor" (`src/store/seed/service.js:953-954`) and CHG-1049's plan says "12th floor store room" and "desks 12-04 to 12-11" — eight desks against eleven docks (`src/store/seed/service.js:1447-1448`). Three records describe the same place and none of them agrees. Nine of the 52 assets sit at `loc-chi` and none is at a hot desk.
  BREAKS   Assets is a dead end. All 18 `navigate(` calls in `src/views/Assets.jsx` target `'assets'`; the module has **0** `addTo(`/`removeFrom(` calls, so no asset can be created or retired from the running app at all (`00-reconciled.md` defect 35). Emma leaves through the sidebar.

STEP 4
  MODULE   Changes
  SCREEN   docs/design/specs/2026-08-23-itil.md#6. Close the chain
  DOES     "Close it. That should resolve the problem and close Tom's ticket."
  SYSTEM   `patchIn('changes', c.id, { outcome: v })` at `src/views/Changes.jsx:2244`. That is the entire write.
  SEES     CHG-1049 closed. PRB-205 unchanged. TKT-4813 unchanged.
  BREAKS   Closing writes nothing outward. The problem does not resolve, the incident does not close citing the change, `problem.resolvedByChangeId` is never confirmed from the change side, and the two PIR follow-ups on the seed's one closed chain stay strings inside a JSON blob (`src/store/seed/service.js:1166-1169`) rather than owned records. The chain the module is built to prove stops at the record it was recorded on.

HAND-OFF  Changes → Problems, carried by `change.linkedProblemIds[]` → `normalizeLinks(c)` → `resolveLink()` at `src/views/Changes.jsx:870` with `to: ['problems', null]`. This direction works.

STEP 5
  MODULE   Problems
  SCREEN   docs/design/specs/2026-08-23-itil.md#2. The containment gate
  DOES     "Resolve PRB-205 — the docks are gone, so the 60Hz workaround is gone with them."
  SYSTEM   The state ladder writes `status`. Nothing reads the change's outcome.
  SEES     PRB-205 still `known_error`, still owned by Emma, still pointing at `chg-1049`, still carrying the workaround "Set the external display to 60Hz rather than 75Hz." with three steps and `publishedToPortal: false` (`src/store/seed/service.js:966-974`).
  BREAKS   Emma has to move the problem by hand and the record has no way to say why. There is no field on a problem that records which change resolved it *as a fact* rather than as a claim — `resolvedByChangeId` is written by the problem side alone (`src/views/Problems.jsx:1364`) and disagrees with the change side in 4 of 7 cases across the seed.

HAND-OFF  Problems → Library, carried by `problem.workaround.knowledgeId` = `kb-screen-flicker` (`src/store/seed/service.js:973`) → `navigate('knowledge', null, id)` at `src/views/Problems.jsx:1251`.

STEP 6
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#5. The atom's afterlife
  DOES     "Retire the 60Hz workaround with a dated note, so someone searching in six months finds out why it existed."
  SYSTEM   The only state control on an atom is a binary Publish/Unpublish toggle at `src/views/Knowledge.jsx:592-594`, which moves every placement at once.
  SEES     `kb-screen-flicker` "External monitor flickers, blanks or drops out" — article, published, **audience `both`**, owner Devon Okafor, 5 min, 2,266 views / 205 helpful — in five placements: `cat-i-laptop-issue` (TKT-4813's own address), `cat-i-laptop-screen`, `cat-i-monitor`, `cat-i-repair-warranty` and `crs-it-endpoints` › "Displays and docks" (`src/store/seed/learning.js:413`).
  BREAKS   Retirement is deletion or nothing. There is no per-placement state, no version and no dated retirement note anywhere in the product: `grep -rniE 'retire|supersede|deprecat' src/` returns 17 lines, of which the only "Superseded by" string is a **change cancel-reason placeholder** at `src/views/Changes.jsx:2733` and the rest are the Assets module's `retired` asset status. Unpublishing `kb-screen-flicker` would take it off all five placements at once — including Priya Raman's live lesson: `enr-priya-endpoints` is `in_lesson` with `currentLessonId: KB.SCREEN_FLICKER` and `dueAt: '2026-07-31'`, already overdue at the app clock (`src/store/seed/learning.js:1060-1066`).
  BREAKS   Deleting cascades nothing while the dialog implies it does. `src/views/Knowledge.jsx:664` calls `removeFrom('knowledge', atom.id)` and strips nothing from `node.knowledgeIds`, `module.lessonIds`, `course.lessonPrereqs`, other atoms' `prerequisiteIds` or `problem.workaround.knowledgeId`, while the confirm at `src/views/Knowledge.jsx:660-662` names the count. **Every one of the 31 atoms is referenced**, so any delete dangles. Emma's only two options are "leave a stale workaround live on five surfaces" and "break five references silently".
  BREAKS   This is the one atom in the seed where the containment argument is honest, and the product cannot act on it. PRB-205's workaround summary and `kb-screen-flicker` genuinely answer each other, and the atom's `audience: 'both'` is the only one of the four that could serve an internal agent and an external customer from one record. The one place the three-surface thesis is unarguable is the one place retirement has to be dated, and there is no field for the date.

HAND-OFF  Changes → Workspace, carried by `change.linkedTicketIds[]` → `resolveLink()` at `src/views/Changes.jsx:868` with `to: ['workspace','ticket']`. This direction works.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#5. Close and Verdict
  DOES     "Close Tom's ticket citing the change, and note which dock he actually had."
  SYSTEM   Resolves the two links on `tkt-4813` — `{problem: prb-dock-flicker}` and `{change: chg-1049}` — through `LINK_META` at `src/views/Workspace.jsx:107-113`.
  SEES     TKT-4813 · requester Tom Alvarez (Account Executive, Sales, `locationId: loc-remote`) · assignee Emma Williams · `queue-it` · `sla-internal` medium (first 8h / resolve 40h, created 2026-08-13T10:15, resolution due 2026-08-15T02:15) — **breaching at the app clock** · a fuchsia PRB-205 row and an orange CHG-1049 row.
  BREAKS   The ticket cannot name the unit. **0 of 23 tickets carry any asset reference** and `LINK_META` (`src/views/Workspace.jsx:107-113`) has no `asset` entry. The only bridge is `catalogItemId`, and TKT-4813's `cat-i-laptop-issue` reaches 18 of the 52 assets. Tom Alvarez's one assigned unit is a **ThinkPad X1 Carbon** at `loc-remote` whose history reads "Shipped to home address, Dallas" — while the ticket is titled "MacBook Pro screen flickers when docked at the Chicago hot desks". The seed's own header at `src/store/seed/assets.js:9-13` states that hardware and licences share one collection "because both are things a support request can point at", and no support request can.
  BREAKS   Closing writes nothing back to the change either. There is no verdict field that cites a change, so the incident closes and CHG-1049 never learns that its own linked ticket is done.

STEP 8
  MODULE   Changes
  SCREEN   docs/design/specs/2026-08-23-itil.md#6. Close the chain
  DOES     "How did the last one of these go? What should I have done differently?"
  SYSTEM   Renders the PIR notes and follow-ups of the one chain the seed carries end to end.
  SEES     CHG-1043 · closed · PIR complete · TKT-4811 resolved · PRB-204 resolved · notes "Forced re-authentication generated eleven \"why was I logged out\" tickets that we had not warned anyone about. The fix worked; the comms did not." · two follow-ups: "Any change that forces re-authentication gets a portal notice 24 hours ahead." and "Add Safari with tracking prevention enabled to the standing browser test matrix." (`src/store/seed/service.js:1162-1170`).
  BREAKS   The follow-ups are strings and the first one names a capability that does not exist. It asks for a portal notice, and there is no notice record anywhere in the product (JB3 step 6). The lesson the one closed chain learned cannot be acted on by the product that recorded it.
  BREAKS   None of this is visible to the suite. `grep -c "problems\|changes" test/smoke.js test/engines.js` → **0** and **0**; `test/render-check.js:158-172` drives 15 module-index routes and no record page. Every count on this screen — both sides of every link resolve, a closed chain carries no dangling claim — is a candidate assertion and none exists.

ENDS      CHG-1049 is closed with an outcome. PRB-205 is still a known error, TKT-4813 is still breaching, the eleven docks are still absent from the register, and `kb-screen-flicker` is still live and undated on five placements including one learner's current lesson. Emma knows the close did not propagate because opening PRB-205 shows Known error and opening TKT-4813 shows a red clock.
```

---

## Joins

### Joins that work

| From → To | Carried by | Cite |
|---|---|---|
| Problems → Workspace | `problem.linkedTicketIds[]` → `navigate('workspace','ticket',ticket.id)` | `src/views/Problems.jsx:1136` |
| Problems → Library | `problem.workaround.knowledgeId` → normalised to `knowledgeIds[]` → `navigate('knowledge', null, id)`; resolves for 4 of 5 problems | `src/views/Problems.jsx:183`, `:1251` |
| Problems → Changes (read) | `problem.resolvedByChangeId` → `navigate('changes','list',change.id)` | `src/views/Problems.jsx:1174` |
| Changes → Problems | `linkedProblemIds[]` → `normalizeLinks(c)` → `resolveLink()` `to: ['problems', null]` | `src/views/Changes.jsx:870` |
| Changes → Workspace | `linkedTicketIds[]` → `resolveLink()` `to: ['workspace','ticket']` | `src/views/Changes.jsx:868` |
| Workspace → Problems / Changes (read) | `ticket.links[{type}]` → `LINK_META` → navigate; resolves for the 6 seeded problem links and 4 change links | `src/views/Workspace.jsx:1329`, `:1355` |
| Portal → Workspace | `ticket.contactId` + `ticket.orgId` + `isExternal`, written at submit and read by the agent list | `src/views/Portal.jsx:900-903` |
| Library → Library (the Rule 0 spine) | `module.lessonIds` → knowledge atoms: 31 modules, 47 refs, 29 distinct atoms, 0 dangling, 29 of 31 atoms also referenced by a catalog item | `src/store/seed/learning.js:236` |
| Library → Portal (Academy) | `course.modules[].lessonIds` → `LessonRow` — works, and bypasses the publish and audience gates the help path applies | `src/views/Portal.jsx:3804-3807` |

### Joins that are partial — resolve as data, dropped by a reader

| From → To | What is lost | Cite |
|---|---|---|
| Problems → Library | The model holds the containment twice: `workaround.summary` + `workaround.steps[]` alongside `knowledgeId`. Rule 0 broken in the data model. | `src/store/seed/service.js:868` |
| Problems → Library | One keystroke in the workaround editor flattens the object to a string; `workaroundAtomIds()` then returns `[]` and `workaroundPublished` becomes false. 4 of 5 problems exposed. | `src/views/Problems.jsx:740` |
| Problems → Library | Attaching an atom in-app writes `problem.knowledgeIds[]`, which `workaroundAtomIds()` prefers, so `workaround.knowledgeId` is never read again. Two homes for one pointer. | `src/views/Problems.jsx:161`, `:1433` |
| Problems → Changes | `linkedProblemIds` (7 refs) against `resolvedByChangeId` (a scalar). Three changes name `prb-checkout-502`; PRB-201 names one. The two sides disagree in **4 of 7** cases. | `src/views/Problems.jsx:1364`, `src/store/seed/service.js:6-7` |
| Changes → Workspace | CHG-1045 claims `['tkt-4802','tkt-4809','tkt-4810']` and none of the three claims it back. | `src/store/seed/service.js:1247` |
| Changes → Assets | `change.affectedAssetIds[]` — a full editor, a renderer and a conflict reader, and **0 of 9** seeded changes carry the key. Authored nowhere, editable everywhere. | `src/views/Changes.jsx:2527`, `:2424`, `:719` |
| Changes → Approvals | `change.approvalId` → the approval record; real for 2 of 9, while 4 more declare a policy with `approvalId: null` and three of those are past the CAB gate. | `src/views/Changes.jsx:1456` |
| Library → Portal (help) | `item.knowledgeIds` filtered by `publishedAtom() && audienceMatch()`, under a badge that counts references unfiltered. 14 external nodes overstate; 4 deliver nothing. | `src/views/Portal.jsx:170`, `:672` |
| Changes → Changes | `FREEZE_WINDOWS` and `MAINTENANCE_WINDOWS` — real customer-commitment data, hardcoded in a component file with no `ownerId` and no `audience`, readable by no other module or test. | `src/views/Changes.jsx:319-340`, `:503-506` |

### Joins that are missing

| From → To | The record that would carry it | Where it would live |
|---|---|---|
| Workspace ← Problems (the reciprocal write) | `ticket.links += {type:'problem', id}` written in the same transaction as `problem.linkedTicketIds` | `src/views/Problems.jsx:1294` and `:1536` — both patch `problems` only |
| Library → Workspace | a placement `{ knowledgeId, role: 'agent_context', framing }` held on the problem beside `workaround.knowledgeId` | `src/store/seed/service.js`, rendered beside `LinkedItems` at `src/views/Workspace.jsx:1647` |
| Problems → Portal | a placement `{ problemId, knowledgeId, role: 'customer_status', framing, audience, recipientOrgIds[], state }`, and `problems` added to the portal store slice | `src/views/Portal.jsx:455` |
| Changes → Portal | `change.notice { id, title, body, audience, window: {start,end}, recipientOrgIds[], state, ownerId }`, and `changes` added to the portal store slice | `src/store/seed/service.js` (`CHANGES`), `src/views/Portal.jsx:455` |
| Library → Portal (addressed) | an atom id and a form id on the "Open customer portal" navigation, plus a view that reads them | `src/views/Knowledge.jsx:755`; `Portal.jsx` reads `r.sub` only at `:533` |
| Assets → Workspace / Problems / Changes | `asset.serviceLinks[] = [{type:'ticket'|'problem'|'change', id}]`, mirrored by an `asset` entry in `LINK_META` and by `change.affectedAssetIds` being written by the change that touches the units | `src/store/seed/assets.js`; `src/views/Workspace.jsx:107` |
| Changes → Library | any read at all — `grep -c knowledge src/views/Changes.jsx` → 0 and `grep -c enrollments src/views/Changes.jsx` → 0, so a change cannot read the atom it retires nor check whether its implementer is certified | `src/views/Changes.jsx` |
| Business Rules → Changes | an executor. `rule-emergency-change` is `on_create`, enabled, with `start_approval` and `notify` actions, and `runRules()` has one caller — the tester | `src/store/seed/rules.js:298-322`; `src/views/BusinessRules.jsx:204`, `:1879` |
| Library → Library (retirement) | a placement `{ knowledgeId, role, framing, state: 'live'|'retired', retiredAt, retiredNote, retiredByChangeId }`, so the atom stays published while one placement retires with a date | `src/store/seed/knowledge.js` / the placement record W9.5 proposes |

---

## BREAKS in this cluster

Every BREAKS line above, deduplicated. Format is uniform so the map can merge across clusters.

- **no recurrence surface** — Emma looks for a repeat pattern and is shown five stored problems; raising one is a plain text box over an unranked list cut at 25. `grep -rniE 'cluster|recurrence|repeat incident|similar' src/views/` → 20 lines, none of them incident clustering. `src/views/Problems.jsx:1519`. Hit by: JB1.
- **no recurrence lens** — the module offers Open, Known errors, Resolved, All and nothing computed from the ticket collection. `src/views/Problems.jsx:116-121`. Hit by: JB1.
- **problem link writes one side only** — raising or linking patches `problems.linkedTicketIds` and nothing onto the tickets, so a problem raised from three incidents is invisible from all three. `src/views/Problems.jsx:1536`, `:1294`. Hit by: JB1.
- **new problem is born malformed** — the app writes `workaround: ''` (a string) and omits `queueId`, `category`, `rca`, `affectedServices`, `affectedLocationIds`, so no in-app problem can ever reach the shape all five seeded problems have. `src/views/Problems.jsx:1546`. Hit by: JB1.
- **signature not re-derivable from the address** — 9 of the 18 tickets carrying both a `catalogItemId` and a `subformId` name an intake their own catalog item does not declare, so a cluster asserting "catalog item X AND subform Y" asserts a pair the catalog cannot produce. `src/store/seed/catalog.js`. Hit by: JB1.
- **workspace cannot filter to a pattern** — assignment, queue, status, priority and due-bucket only; the 36 ticket labels render read-only with no editor and no filter, and the 6 breaching tickets share the `overdue` bucket with overdue tasks and approvals. `src/views/Workspace.jsx:800`, `:1216`. Hit by: JB1.
- **problem record is a modal** — `<Modal size="modalXl">` against the settled records-are-pages rule, so the five-whys trail and the incident list cannot be on screen together. `src/views/Problems.jsx:671-675`. Hit by: JB1. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
- **containment held twice in the model** — `problem.workaround` carries its own `summary` and `steps[]` **and** a `knowledgeId`; the containment prose exists in two places by construction. Rule 0 broken in data. `src/store/seed/service.js:868`. Hit by: JB2, JB5.
- **workaround edit destroys the atom link** — one keystroke flattens the structured workaround to a string; `workaroundAtomIds()` returns `[]` and "Visible in the customer portal" flips to "Internal only". 4 of 5 problems exposed. `src/views/Problems.jsx:740`. Hit by: JB2.
- **two homes for the containment pointer** — attaching an atom in-app writes `problem.knowledgeIds[]`, which the reader prefers, so `workaround.knowledgeId` is never read again. `src/views/Problems.jsx:161`, `:1433`. Hit by: JB2.
- **publishedToPortal has no writer and no reader downstream** — the emerald chip is a claim with 1 read site, 4 seed writes and 0 UI writers, and the portal store slice cannot carry a workaround anyway. `src/views/Problems.jsx:975-976`, `src/views/Portal.jsx:455-462`. Hit by: JB2, JB4.
- **portal store slice has no problems and no changes** — the escalation chain is structurally unreachable from every customer surface, while the portal's search placeholder promises to search "problems". `src/views/Portal.jsx:455-462`, `:486`. Hit by: JB2, JB3, JB4, JB5.
- **atom answers a different question than the workaround** — three of the four seeded workaround/atom pairs do not match; PRB-203's four replay steps point at a customer integration guide. Only PRB-205's pair matches. `src/store/seed/service.js:868`. Hit by: JB2, JB5.
- **publish is a global binary with no delta** — one toggle moves every placement at once; no version, no preview, no per-leg state, and the blocker that is already computed is addressed to nobody. `src/views/Knowledge.jsx:592-594`, `:188-200`. Hit by: JB2, JB5.
- **library portal exit loses the atom** — "Open customer portal" navigates with no atom id and no form id, so it lands on `published[0]`, the internal help center. `src/views/Knowledge.jsx:755`, `src/views/Portal.jsx:533`. Hit by: JB2.
- **no agent context surface** — `grep -c workaround src/views/Workspace.jsx` → 0; the only `knowledge` hit in the file is a comment. The containment is unreachable from the record that needs it. `src/views/Workspace.jsx:519`. Hit by: JB2, JB5.
- **authoring surface ships the wrong header** — `PageHeader` on the one authoring screen while `ModuleHeader` has 32 usages across 14 files, and the gate only asserts the string appears somewhere in the file. `src/views/Knowledge.jsx:579`, `test/smoke.js:453`. Hit by: JB2.
- **reuse index blind to service items** — `buildReuseIndex` is never passed `s.serviceItems`, so 17 service items carrying 24 references appear in no reuse panel and no delete-cascade note. `src/views/Knowledge.jsx`. Hit by: JB2.
- **raise-the-fix is an empty state** — the act that would write both sides of the problem↔change join tells the person to go to another module. `src/views/Problems.jsx:1405`. Hit by: JB3.
- **resolvedByChangeId is a scalar against a fan** — 7 refs on the change side, one scalar on the problem side, disagreeing in 4 of 7 cases against a seed header that says they must agree. `src/views/Problems.jsx:1364`, `src/store/seed/service.js:6-7`. Hit by: JB3, JB6.
- **justification required and never authored** — the field the module blocks on at `assess` is carried by 0 of 9 changes; the create modal requires it only for emergencies and no compose-from-problem path inherits it. `src/views/Changes.jsx:267-272`, `:768-775`, `:2769`. Hit by: JB3.
- **approval policy chosen by hardcoded id** — `policyFor()` maps `changeType` straight to a policy id and never calls `matchingPolicies`, and the ctx it builds is flat, so the policy's own condition over `change.changeType` / `change.risk` / `change.affectsProduction` is dead. Nothing can answer "why this board". `src/views/Changes.jsx:394-401`, `:1467-1474`. Hit by: JB3.
- **requester can approve their own request** — `canDecide()` checks stage membership and prior decision only; Mike Chen can authorise his own emergency change alone under rule `any`. `src/lib/approvals.js:202-208`. Hit by: JB3.
- **no rule ever fires on a real record** — `rule-emergency-change` is enabled and `on_create` with `start_approval` and `notify`, and `runRules()` has exactly one caller, the tester. `src/store/seed/rules.js:298-322`, `src/views/BusinessRules.jsx:1879`. Hit by: JB3.
- **freeze gate fires one transition too late** — freezes are consulted only when the next state is `implement`, so a change at `authorize` can be booked straight into the Halcyon go-live freeze. `src/views/Changes.jsx:797-806`. Hit by: JB3.
- **freeze windows have no owner and no audience** — a customer commitment hardcoded in a component file with keys `id, name, start, end, hue, scope, reason`, readable by no other module, test or person. `src/views/Changes.jsx:319-340`. Hit by: JB3.
- **riskScore written nine times and read zero** — the derived band always wins, the record's stored band is contradicted on screen with no way to settle it, and the score itself is read nowhere in `src/`. `src/views/Changes.jsx:686-692`, `:1714-1718`. Hit by: JB3.
- **change cannot name an asset** — a full picker, renderer and conflict reader over `affectedAssetIds`, and 0 of 9 changes carry the key. `src/views/Changes.jsx:2527`, `:2424`, `:719`. Hit by: JB3, JB6.
- **asset picker renders licences as raw ids** — 0 of 52 assets carry a `name` and 14 carry no `assetTag`, so every software licence row in the picker is a database key. `src/views/Changes.jsx:2529`. Hit by: JB3.
- **Assets is entered and never left** — all 18 `navigate(` calls target `'assets'`, no asset record contains a `tkt-`, `chg-` or `prb-` string, and the module has 0 create/delete calls. `src/views/Assets.jsx:855`. Hit by: JB3, JB6.
- **no customer notice record exists** — nothing in the product can tell a customer a fix is scheduled; the grep for notice / announcement / status page across `src/views/` returns only contract-renewal strings and a local `useState`. `src/views/Portal.jsx:455`. Hit by: JB3, JB6.
- **answer badge counts references, not visible answers** — the count above the list is unfiltered while the list applies publish and audience gates; 14 external nodes overstate and 4 promise answers and deliver none. `src/views/Portal.jsx:170`, `:672`. Hit by: JB4, JB5.
- **the customer's own fault has only draft answers** — both atoms on "Orders not syncing to your system" are drafts, so the card nearest the incident promises two answers and delivers zero. `src/store/seed/knowledge.js:999`, `src/views/Portal.jsx:182-184`. Hit by: JB4, JB5.
- **Academy renders drafts the help center hides** — the lesson path applies neither `publishedAtom()` nor `audienceMatch()`, so the customer being trained reads the containment in full while the customer in the incident cannot. `src/views/Portal.jsx:3804-3807`. Hit by: JB4, JB5.
- **Academy shows no progress** — `grep -n "enrollment" src/views/Portal.jsx` → 0 matches; a learner four lessons in is shown the same page as a learner who has done nothing. `src/views/Portal.jsx`. Hit by: JB4.
- **portal's only exit is into the internal desk** — two navigations, both to `workspace`; nothing navigates to a problem, a change or a status. `src/views/Portal.jsx:1500`, `:2605`. Hit by: JB4.
- **prerequisiteIds gates nothing** — 13 atoms carry a non-empty `prerequisiteIds` and the only enforcement reads a different field on the course; a customer with no enrolment would be handed the guide cold. `src/store/seed/knowledge.js:1009`, `src/views/Learning.jsx:231`. Hit by: JB5.
- **reading is never recorded** — the deflection signal changes the frame and writes nothing; `LessonRecord` has 0 matches in `src/` and `test/`, so the library's 8,489 helpful votes are a frozen constant. `src/views/Portal.jsx:865`. Hit by: JB5.
- **PIR collapses four outcomes into two** — `outcomeFromPir()` returns `null` unless `completed`, then successful-or-failed, while the module defines four outcomes with blurbs; the seed's one closed chain says "Successful with issues" in prose and cannot say it in data. `src/views/Changes.jsx:642-645`, `:283-288`. Hit by: JB6.
- **closing writes nothing outward** — the outcome control patches the change alone: the problem does not resolve, the incident does not close citing the change, and the follow-ups stay strings. `src/views/Changes.jsx:2244`. Hit by: JB6.
- **retirement is deletion or nothing** — no per-placement state, no version, no dated retirement note anywhere; the only "Superseded by" string in the repo is a change cancel-reason placeholder. `src/views/Changes.jsx:2733`, `src/views/Knowledge.jsx:592-594`. Hit by: JB6.
- **delete cascades nothing while the dialog names the count** — removing an atom strips nothing from `node.knowledgeIds`, `module.lessonIds`, `course.lessonPrereqs`, other atoms' `prerequisiteIds` or `problem.workaround.knowledgeId`, and all 31 atoms are referenced. `src/views/Knowledge.jsx:664`, `:660-662`. Hit by: JB6.
- **ticket cannot name an asset** — 0 of 23 tickets carry an asset reference and `LINK_META` has no `asset` entry, so "MacBook Pro screen flickers when docked" cannot reach a MacBook, its warranty or its contract. `src/views/Workspace.jsx:107-113`. Hit by: JB6.
- **three records disagree about one place** — `loc-chi` says "Floors 3–5, hot-desking on 4", PRB-205 says "Eleven hot desks on the 12th floor", CHG-1049 says "desks 12-04 to 12-11" (eight) in a "12th floor store room". `src/store/seed/service.js:953-954`, `:1447-1448`. Hit by: JB6.
- **no dock exists in the estate** — `ASSET_MODELS` holds 11 models and not one is a docking station, while a change to replace eleven docks says "update the asset register". `src/store/seed/assets.js`, `src/store/seed/service.js:1450`. Hit by: JB6.
- **the escalation chain is untested** — `grep -c "problems\|changes" test/smoke.js test/engines.js` → 0 and 0; `render-check` drives 15 module indexes and no record page. `test/render-check.js:158-172`. Hit by: JB1, JB3, JB6.
- **ITIL spec card 2 counts on the wrong axis** — the spec draws "Multi-factor code not arriving" as 3 incidents while its own stated signature (`catalogItemId` + `subformId`) admits 2. `docs/design/specs/2026-08-23-itil.md:31`. Hit by: JB1.
- **ITIL spec excludes the right ticket for the wrong reason** — TKT-4806 is excluded as a "different catalog item"; it is `cat-i-payments` + `sf-integration-help`, exactly card 4's signature. Its real distinguishers are `status: resolved` and `org-fernbrook`. `docs/design/specs/2026-08-23-itil.md:39`. Hit by: JB1.
- **ITIL spec's atom strip does not sum** — "'5 placements' · '2 live' · '6 blocked by a draft'". Measured: 2 rendering (both course modules), 3 blocked (the three catalog items). `docs/design/specs/2026-08-23-itil.md:203`. Hit by: JB5.
- **the external leg has no spec at all** — of the 42 named screen specs, none is a portal screen; the customer's view of a known error is undrawn and unspecced. `docs/design/specs/`. Hit by: JB4.
- **a seeded record is stamped after the frozen clock** — TKT-4823 is `createdAt: 2026-08-16T09:05:00` with `firstResponseAt: 2026-08-16T09:40:00` against `NOW = 2026-08-16T09:00:00`, so the newest incident in the seed and its answer both sit in the future the demo cannot reach. Measured: 1 of 23 tickets. `src/store/store.js:189`. Hit by: JB1.

---

## What this cluster asks the build for

### Exists and is used

- `problem.linkedTicketIds[]` → `navigate('workspace','ticket',id)` (`src/views/Problems.jsx:1136`) — the one working direction of the incident↔problem join.
- `problem.workaround.knowledgeId` → `knowledgeIds[]` → `navigate('knowledge', null, id)` (`src/views/Problems.jsx:183`, `:1251`) — the join that makes the TRIPLE one record.
- `resolveLink()` (`src/views/Changes.jsx:866-874`) — the only reader in the chain that resolves a link across three collections and routes it correctly.
- `module.lessonIds` → knowledge atoms (`src/store/seed/learning.js:236`, `:694`) — the Rule 0 spine, 0 dangling, 29 of 31 atoms shared with a catalog item.
- `freezeClashes()` and `conflictsFor()` (`src/views/Changes.jsx:698-703`, `:709-722`) — real detection over real data; both fire correctly and one is consulted a transition too late.
- `externalState()` (`src/views/Knowledge.jsx:188-200`) — the publish blocker is already computed and already worded; it needs an owner's name on it, not new logic.

### Specced but not built

- **Recurrence** — `docs/design/specs/2026-08-23-itil.md#1. Recurrence`: the cluster card, the "why these are one cluster" trace, and a selection bar that writes both sides of every link in one transaction. Correct its card 2 count and its TKT-4806 exclusion reason before drawing it, and give the trace an axis the catalog can actually produce.
- **The containment gate** — `#2. The containment gate`: the record as a page, the five-count readiness strip, and the publish gate with a blocker addressed to Priya Raman.
- **One atom, three surfaces** — `#3. One atom, three surfaces`: the agent context placement, the customer status placement and the lesson placement, all `{knowledgeId, role, framing}` with no body — the only shape that keeps Rule 0 while giving each leg its own voice. Correct the strip's arithmetic to 2 rendering / 3 blocked.
- **Raise the fix** — `#4. Raise the fix`: composition from the problem, with a provenance rail naming the source of every inherited field. The inherited `justification` clears the one field the module blocks on and no author has ever filled.
- **The board and the window** — `#5. The board and the window`: `matchingPolicies()` actually evaluated with a nested ctx, its `explain()` trace on screen, the freeze register as a calendar band, and the certification check against real enrolments.
- **Close the chain** — `#6. Close the chain`: the four-outcome PIR, the cascade panel showing the five records closing writes, and retirement as a **dated placement state** rather than an unpublish.
- **The atom's afterlife** — `docs/design/specs/2026-08-23-library.md#5. The atom's afterlife`: retire, supersede, repoint references. Cluster D owns the authoring half; this cluster needs the dated retirement note the close writes.

### Not yet designed

- **A customer notice record.** `change.notice { id, title, body, audience, window: {start,end}, recipientOrgIds[], state, ownerId }`, with `changes` in the portal store slice. It is the missing half of the seed's own PIR follow-up: "Any change that forces re-authentication gets a portal notice 24 hours ahead."
- **A customer status entry.** A `role: 'customer_status'` placement on the problem, with `problems` in the portal store slice, so `publishedToPortal: true` means something.
- **An agent context rail.** A `role: 'agent_context'` placement read by the ticket page beside `LinkedItems` (`src/views/Workspace.jsx:1647`).
- **A reciprocal-write transaction.** One act that patches both `problem.linkedTicketIds` and `ticket.links`, and both `change.linkedProblemIds` and `problem.resolvedByChangeIds` (plural — the scalar cannot hold the fan the seed already has).
- **`asset.serviceLinks[]`**, mirrored by an `asset` entry in `LINK_META` and by changes actually writing `affectedAssetIds`. Cluster C owns the receiving and disposal half; this cluster needs only the ability for a change and an incident to name a unit.
- **A dock in `ASSET_MODELS`.** Eleven of them are being replaced by a seeded change and none exists.
- **A self-approval guard** in `canDecide()` (`src/lib/approvals.js:202-208`).
- **Freeze windows as records** with an `ownerId` and an `audience`, out of `src/views/Changes.jsx` and into the seed.
- **Assertions.** Both gates read `problems` and `changes` zero times. The candidates are already written above: both sides of every link resolve, a closed chain carries no dangling claim, `resolvedByChangeId` agrees with `linkedProblemIds`, and no problem carries a string workaround.

### W12.7 dependencies this cluster's journeys assume, none of which exist

`grep -rnE 'NodeCard|ReadinessStrip|AttachDrawer|SelectionBar|DeltaPanel|TraceRail' src/` returns exactly one hit — a private portal tile at `src/views/Portal.jsx:2078`. All six are needed here: **NodeCard** (JB1's cluster card, JB2/JB5's atom card), **ReadinessStrip** (the spine of every record page in JB2, JB3, JB6), **SelectionBar** (JB1's "Raise a problem from these 2"), **TraceRail** (JB3's "why this board", JB1's "why these are one cluster", JB3's provenance rail), **DeltaPanel** (JB5's "what publishing changes"), **AttachDrawer** (JB2's "Attach an incident", JB6's placement picker).

### Address tiers

Every step above whose screen shows a full address inherits the class/category finding: `CATALOG` has 6 roots, all `type: 'product'`, `CHILD_TYPE = { product:'subcategory', subcategory:'item' }` (`src/views/Catalog.jsx:49`), and **0 nodes of type `category`**. Every address in this cluster is three tiers — `Northwind Storefront › Integrations & API › Orders not syncing to your system`, `Network & Security › Sign-in & passwords › Multi-factor code not arriving` — where the design record writes five. Cluster E owns that tier; this cluster records that it bites here too.

---

## Corrections carried out of this cluster

Measured against the current seed; each supersedes a document.

| Document says | Measured | Command / cite |
|---|---|---|
| `docs/design/specs/2026-08-23-itil.md:332` — the "Raise the change in Change Management first." string is at `Problems.jsx:1404` | It is at **`:1405`**; `:1404` is "Try a different phrase." | `sed -n '1403,1409p' src/views/Problems.jsx` |
| `docs/design/specs/2026-08-23-itil.md:174` — `ProblemDetail` is a modal at `Problems.jsx:672` | The `<Modal` opens at **`:671`** | `sed -n '671,675p' src/views/Problems.jsx` |
| `docs/design/specs/2026-08-23-itil.md:31` — card 2 is 3 incidents on `cat-i-mfa` + `sf-storefront-bug`-style signature | On the `catalogItemId + subformId` axis the card asserts, it is **2** (TKT-4822, TKT-4823); TKT-4812 is `sf-mfa-reset` | `bun -e` group-by over `TICKETS` |
| `docs/design/specs/2026-08-23-itil.md:39` — TKT-4806 excluded for a "different catalog item" | TKT-4806 is `cat-i-payments` + `sf-integration-help`, **exactly card 4's signature**; the real distinguishers are `status: resolved` and `org-fernbrook` | same |
| `docs/design/specs/2026-08-23-itil.md:203` — "5 placements · 2 live · 6 blocked by a draft" | 5 placements, **2 rendering** (both course modules), **3 blocked** (the three catalog items) | `bun -e` walk of `CATALOG` + `COURSES` |
| `plan.md:163` (W9.11) — "All 12 rules in `src/store/seed/rules.js` are `trigger: 'on_create'`" | **on_create 9 · scheduled 2 · on_status_change 1**; 11 of 12 enabled | tally on `RULES` |
| `journeys/CONTRACT.md` §8(d) — a change has "no asset key" | True of the seed (0 of 9 records) and **false of the view**: `src/views/Changes.jsx` reads, renders, edits and conflict-detects on `affectedAssetIds` at `:675`, `:719`, `:2424`, `:2527`. State it as *authored nowhere, editable everywhere*. | `grep -n affectedAssetIds src/views/Changes.jsx` |
| The planner's cite for `enr-priya-endpoints` — `learning.js:1119-1125` | It is at **`:1060-1066`** | `grep -n "enr-priya-endpoints" src/store/seed/learning.js` |
| The planner's persona cites — Priya `people.js:75`, Beatriz `:110`, Mei `:112`, Dana `:108`, MANAGERS `:44`, LOCATION_OF `:60` | **Priya `:77`, Beatriz `:109`, Mei `:111`, Dana `:107`, MANAGERS `:43`, LOCATION_OF `:59`** | `grep -n` over `src/store/seed/people.js` |
| The planner's claim that stored change risk "is ignored" | The derived band does win, **and the view raises a banner naming the disagreement** at `src/views/Changes.jsx:1714-1718`. The unqualified break is `riskScore`: written 9 times, read 0. | `grep -rn riskScore src/` |
| The planner's claim that `justification` "is the one field no author has ever filled" | 0 of 9 seeded changes carry it, **but `NewChangeModal` does write it** (`src/views/Changes.jsx:2807`, `:2821`, `:2835`) and requires it only for emergencies (`:2769`) | `grep -n justification src/views/Changes.jsx` |
| The planner's claim that `kb-webhook-setup` is Sam Whitfield's "next lesson" | It is a lesson in his course `crs-support-tooling`; his `currentLessonId` is `KB.ACCOUNT_LOCKED` and he has three lessons done, due 2026-08-21 | `sed -n '892,898p' src/store/seed/learning.js` |

**Method.** Every count came from a `bun -e` import of the seed or a `grep`/`sed` over the named file, run in `/Users/philbueschel/Documents/GitHub/relayhq`. Every `file:line` in this document was opened before it was cited. No repo file outside `docs/design/journeys/` was modified.
