# Screen specs — The work lifecycle (Workspace runtime)
*2026-08-23. Move VI. Not drawn unless noted in `2026-08-23-mockups.md`.* **Superseded on these points — noted 2026-11-28; the rest stands as the record of its date.** (1) *The record in three panes, and as a full page* — §1 Triage Bench, §3 The Gate, §4 The Work Record, §5 Close and Verdict: since 2026-08-25 a record is list → pop-up card → scroll, never a three-panel page, and since 2026-11-27 it opens over the page the reader is on (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27). §2 The Day and §6 Lifecycle Under Load put a schedule and a board in three panes, not a record, and are not marked. (2) *Breadcrumbs that open with a class* (`Commercial ›`, `Technology ›`): the class tier was withdrawn on 2026-11-27 with `plan.md` W12.1 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). Each affected passage carries a note beginning "Superseded on this point"; the breadcrumbs are not marked one by one.

---

## 1. Triage Bench

**Thesis.** Classification is derived, not typed: queue, priority, SLA, approval and the address itself each arrive as one proposed line carrying the rule that produced it and the field value it read — and the stage is not finished until every line is accepted or overridden with a reason.

### Layout

BAND 1 (52px, three-column grid, fixed height, never wraps). LEFT: the workspace teal→cyan gradient glyph tile (Inbox), title "Triage", subtitle "Customer Support · 4 arrivals · oldest waiting 14h 30m". CENTRE: LensBar inline, five items with counts — Everything 4 · Customer Support 2 · IT Support 1 · Procurement 1 · General 0. RIGHT: primary Button variant="grad" module="workspace" reading "Commit 5 lines · Customer Support"; while any overridden line has no reason it reads "1 line needs a reason" and is inert.

BAND 2 (44px, permanent FilterBar, shrinks by scrolling). ScopedSearch first at 190px — "Search 4 arrivals…". Then FilterPills, each showing its value with counts: Source (Portal 3 · Email 1 · Chat 0 · Phone 0 · Rule 0), Audience (External 2 · Internal 2), Address (Addressed 4 · No address 0), Proposed queue (Customer Support 2 · IT Support 1 · Procurement 1), Age (Under 1h 1 · 1–4h 2 · Over 4h 1). "Clear all" pinned right.

PageBody, left-aligned, width-capped, three panes. [Superseded on this point — noted 2026-11-28. Three panes are no longer how a record is shown: every module is items in a list, and an item opens as the pop-up card (rule of 2026-08-25, restated 2026-10-26 and 2026-11-27 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page.").]

PANE 1 — ARRIVALS, 300px fixed, scrolls. GroupLabel "Arrivals · 4". Dense ListRows with the coloured entity rail — rose for an incident, amber for a request. Row 1 (selected, emerald-lit): rose rail, "TKT-4805 · Bulk catalog import stalls at 40% for files over 20,000 rows", second line "Mei Tanaka · Halcyon Clinical · Enterprise", meta "Portal · 20m ago", trailing amber dot "1 line unconfirmed". Row 2: rose rail, "TKT-4810 · Trial ended but I was charged for 12 seats", "Cole Brennan · Fernbrook Studios · Starter", "Email · 1h 50m ago". Row 3: amber rail, "TKT-4823 · Access to the campaign analytics console to answer customer questions", "Devon Okafor · IT Support", "Portal · 5m ago". Row 4: amber rail, "TKT-4818 · Second monitor for the Austin support pod", "Devon Okafor · Procurement", "Portal · 14h 30m ago", trailing red dot "Unassigned queue member". Beneath the list, pinned, the attach-drawer's permanent create row: "+ Raise a record for someone" with three long-pill children — "Employee", "Contact at a customer org", "Learner" — which is the intake path that does not exist today. A selection bar appears above the list when more than one row is ticked: "2 selected · Accept proposed lines · Reroute · Merge".

PANE 2 — THE RECORD, flex, scrolls. One node card, the same card the catalog draws, rendered at a runtime address.
Breadcrumb row: Commercial › Northwind Storefront › Getting started › Set up your storefront, with a back crumb "← 4 arrivals" at its left. Under it, muted: "proposed from the drill Mei Tanaka took".
Identity row: rose glyph tile, title "Bulk catalog import stalls at 40% for files over 20,000 rows" with a pencil, type tag "Incident", three-way audience control INTERNAL / EXTERNAL / BOTH with EXTERNAL lit and locked, muted caption "from the requester — Mei Tanaka is a contact at Halcyon Clinical". Owner pill "Customer Support", muted because it is inherited from the queue, not a person. Chips: enterprise, import.
Description block, the submitted text verbatim.
INTAKE band: "Report a Storefront bug · Portal · 16 Aug 08:40" then the answers as long-pill option rows, label left, value right — Where in Storefront? · Product catalog | What happened? · "Our clinical supplies catalog is 31,000 SKUs. The import gets to about 40% and then sits there…" | Customers cannot complete a purchase · No | Browser or app · Chrome | First seen · 4 Aug | Screenshot · attached. A muted line closes the band: "Stored on the record. The requester can see these."
THE DERIVED STRIP — five rows, the runtime twin of the readiness strip, each row a switch that loads the trace rail and each carrying Accept / Override:
1 · Address — Getting started › Set up your storefront · OVERRIDDEN, now reading "Product import failed or dropped rows", reason chip "the fault is the importer, not setup — Alex Rivera 08:57".
2 · Queue — Customer Support · accepted.
3 · Priority — Medium · accepted.
4 · SLA policy — Enterprise — 24×7 · first response 12:40 today · resolution Mon 17 Aug 08:40 · accepted.
5 · Approval — none · accepted.
Card footer bar: "4 accepted · 1 overridden" left, "Commit" right.
MATCH band below the card, its own Panel: "Getting started · 2 open problems". Two ListRows with the fuchsia problem rail — "PRB-201 · Checkout service returns 502 under sustained peak load · Known error · workaround not published to the portal" and "PRB-202 · Register sync silently drops updates for tenants created before 2023 · Investigating · no workaround". Each row carries two ghost actions, "Attach this record" and "Not related". A closing line: "Neither covers a row-count ceiling."

PANE 3 — WHY, 340px fixed, the explain() trace rail, scrolls. Header "Queue · Customer Support" (it follows whichever derived row is selected). First block, the source: "Report a Storefront bug → routing.queueId · subform owned by Lisa Park, updated 15 Aug 07:50". Then the rule pass, one row per rule, tick or cross, indented to the condition tree's depth:
· Escalate VIP customers on arrival — did not fire · requester.vip is false
· Enterprise plan goes to the senior queue — did not fire · org.plan is Enterprise ✓ · requester.isExternal is true ✓ · any( priority in urgent, high → medium ✗ | source is phone → portal ✗ ) ✗
· Production down means urgent, no exceptions — did not fire · title and description contain none of "production down", "outage", "cannot check out", "store is down"
· Auto-label billing questions and loop in Finance — did not fire · subformId is Report a Storefront bug
· 8 more evaluated, none matched — "Show all 12"
Closing line: "No rule overrode the form. Nothing fell to General." Then the override composer: a reason field, and beneath it the audit line the commit will write — "Alex Rivera reclassified TKT-4805 · Set up your storefront → Product import failed or dropped rows · 16 Aug 08:57".

### Seed content to use

- `TKT-4805`
- `Bulk catalog import stalls at 40% for files over 20,000 rows`
- `Mei Tanaka`
- `Clinical Systems`
- `Halcyon Clinical`
- `Enterprise`
- `1,200 seats`
- `Report a Storefront bug`
- `Customer Support`
- `Commercial › Northwind Storefront › Getting started › Set up your storefront`
- `Product import failed or dropped rows`
- `Escalate VIP customers on arrival`
- `Enterprise plan goes to the senior queue`
- `Production down means urgent, no exceptions`
- `Auto-label billing questions and loop in Finance`
- `Enterprise — 24×7`
- `PRB-201 · Checkout service returns 502 under sustained peak load`
- `PRB-202 · Register sync silently drops updates for tenants created before 2023`
- `TKT-4810 · Trial ended but I was charged for 12 seats`
- `Cole Brennan`
- `Fernbrook Studios`
- `Starter — next business day`
- `TKT-4823 · Access to the campaign analytics console to answer customer questions`
- `TKT-4818 · Second monitor for the Austin support pod`
- `Devon Okafor`
- `Procurement`
- `Alex Rivera`
- `Lisa Park`
- `General`

### Annotations

The 12 seeded rules in src/store/seed/rules.js are real — 11 enabled, carrying 10 assign_queue, 5 start_approval, 5 create_task and 3 set_priority actions — and nothing evaluates them at runtime: no view reads s.rules outside BusinessRules.jsx, and Portal.jsx routes straight off subform.routing.queueId at line 883. This bench is the missing consumer, and the rail is explain() from src/lib/conditions.js, which today only powers conditional field display in the portal.

Rules that did NOT fire are shown, not hidden. TKT-4805 is an Enterprise account whose senior-queue rule fails on two clauses (priority is medium, source is portal); a triager who cannot see that has to guess whether the rule is broken or the record is ordinary. This is why the strip is a set of switches into a trace rather than a set of dropdowns.

Falling to General is itself a traced decision. QUEUES marks General isDefault with the description 'Catch-all triage. Anything that arrives without routing lands here', and Workspace.jsx already banners an unrouted ticket — but only after the fact, once nobody owns it. Here the trace closes with 'Nothing fell to General', which is a state, not a reassurance.

The address is the one line the requester authored, so overriding it demands a reason and writes an activity entry. src/components/ActivityFeed.jsx is imported by no file in the repo and there are 0 addTo('activity') calls anywhere in src/, so the 69-entry audit substrate exists with nothing writing to it — the override composer is the first writer.

---

## 2. The Day

**Thesis.** Assignment without a time is a wish: the desk is grouped by the block the work sits in, Google and Outlook are read in as capacity so a block cannot land on a meeting, and one readiness strip of five counts is the only filter you need — with an internal approval, an Enterprise customer clock and a course due date competing for the same hours.

### Layout

BAND 1 (52px, fixed). LEFT: workspace gradient tile (LayoutGrid), "My Workspace", subtitle "Alex Rivera · Service Operations Lead · 17 open · 8 booked". CENTRE: LensBar inline — Everything 17 · Tickets 4 · Tasks 10 · Approvals 2 · Learning 1. RIGHT: primary split Button "New" — Ticket for someone · Personal task · Project task · Time block.

BAND 2 (44px, permanent). ScopedSearch "Search 17 items…" first. FilterPills: Assignment (Assigned to me 17 · Unassigned 1 · Assigned to others 41 · Raised by me 0), Queue (Customer Support 3 · Engineering Escalations 1), Status, Priority, Address, then the view control that replaces today's group-by toggle — "Schedule · Day" cycling Day / Week / Due date / Type. "Clear all" pinned right.

PageBody, left-aligned, width-capped.

READINESS STRIP — five Stat tiles in one row, each a filter switch, active tile drawn in its accent's strong tint: Unscheduled 9 (teal) · Overdue 3 (red) · Waiting on me 5 (rose) · Waiting on someone 1 (slate) · Breaching today 2 (amber). Nothing else on this screen prints a number that these five do not agree with.

PANE 1 — UNSCHEDULED, 268px fixed, scrolls. GroupLabel "Unscheduled · 9". Two groups of long-pill option rows, each pill carrying the entity rail colour, title, estimate and target, with a ghost "Find a slot" on hover.
Needs a block · 6 — "Submit Q3 expense report · 1h · 6 days over" (teal, red target); "TKT-4807 · Feature request: scheduled export of order data to our S3 bucket · Lumen Retail Group · Enterprise · low" (rose); "Approve the Austin support centre headcount plan · 2h · Fri 21" (teal); "Pull deflection numbers out of Knowledge · 1h · Fri 21" (teal); "Draft the board update on deflection rate · 3h · Tue 25" (teal); "Refresh the SOC 2 evidence folder for the November audit · 4h · 4 Sep" (teal).
Starts after 20 Sep · 3 — "Wire course completion into the agent scorecard" (violet, Northwind Academy Launch); "Update every asset location record to the new Chicago HQ" (violet, Chicago Office Move); "Cutover weekend complete" (violet, CRM Migration).

PANE 2 — THE DAY CANVAS, flex, scrolls vertically. A NEW component: two day columns over a 07:00–19:00 gutter at 30-minute rules, RelayHQ blocks drawn solid in the entity hue, Google/Outlook busy drawn hatched neutral and labelled "read-only". Column heads: "Sun 16 Aug · today · on-call" and "Mon 17 Aug".
Sun 16 Aug — 09:00–09:30 hatched "Google · Lumen bridge — 24h clean check". 09:30–10:15 rose "TKT-4801 · Checkout returns 502 during Saturday peak traffic", second line "Lumen Retail Group · Enterprise — 24×7 · resolution breached 02:18". 11:00–11:30 rose (selected, ring) "TKT-4810 · Trial ended but I was charged for 12 seats", second line "Fernbrook Studios · Starter — next business day · first response due 15:10". 12:00–13:00 hatched "Google · Busy". 14:30–14:45 amber "apr-2 · Finance review", second line "TKT-4814 · Figma Enterprise — 8 seats, $6,400 annual · Internal staff requests · stage closes 18:00". 15:00–16:00 teal "Prep for the 30-day check-in with Sam Whitfield". 16:00–17:30 rose "TKT-4809 · Quarterly access review export is missing deactivated users · Halcyon Clinical · Enterprise — 24×7 · resolution breached 14 Aug 08:55". Column footer: "4h booked · 1h 30m held · 6h 30m free".
Mon 17 Aug — 09:00–09:45 hatched "Google · Service desk stand-up". 10:00–10:30 amber "apr-1 · Change Advisory Board · CHG-1045 · Northwind Storefront 3.5 release to production · quorum 2 of 3 in · stage closes 16:00". 11:00–12:00 hatched "Google · 1:1 Lisa Park". 13:00–13:10 indigo "Lesson · Handling an angry customer · 10 min", second line "Writing to customers · course due 1 Sep". 14:00–17:00 teal "Review Q3 service desk metrics before the ops review · 3h · due Tue 18". Column footer: "3h 40m booked · 1h 45m held · 6h 35m free".

PANE 3 — WHY HERE, 336px fixed. The explain() trace rail, headed by the selected block. "TKT-4810 · Sun 16 Aug 11:00–11:30". Four trace rows, each with its source:
· Target — first response due 15:10 today · Starter — next business day · high · 8h from 07:10 (SLA policy, basis: plan, Fernbrook Studios)
· Capacity — 10:15–12:00 free · Google shows Busy 12:00–13:00
· Placement — earliest free window that clears the target by more than three hours
· Write-back — "RelayHQ · TKT-4810" written to alex.rivera@northwind.example at 09:02
Then "Move" and "Unbook", and beneath them the two alternatives the placer rejected, each with its reason: "07:00–09:00 — rejected, displaces the Lumen bridge"; "Mon 09:00 — rejected, target is today". At the foot of the rail a small capacity summary for both columns and a single line: "Waiting on someone · 1 — TKT-4807, Jennifer Lopez, Q4 shaping list."

### Seed content to use

- `Alex Rivera`
- `Service Operations Lead`
- `TKT-4801 · Checkout returns 502 during Saturday peak traffic`
- `Lumen Retail Group`
- `Enterprise — 24×7`
- `TKT-4810 · Trial ended but I was charged for 12 seats`
- `Fernbrook Studios`
- `Starter — next business day`
- `TKT-4809 · Quarterly access review export is missing deactivated users`
- `Halcyon Clinical`
- `TKT-4807 · Feature request: scheduled export of order data to our S3 bucket`
- `TKT-4814 · Figma Enterprise — 8 seats, $6,400 annual`
- `Finance review`
- `Internal staff requests`
- `CHG-1045 · Northwind Storefront 3.5 release to production`
- `Change Advisory Board`
- `Handling an angry customer`
- `Writing to customers`
- `Prep for the 30-day check-in with Sam Whitfield`
- `Review Q3 service desk metrics before the ops review`
- `Submit Q3 expense report`
- `Approve the Austin support centre headcount plan`
- `Pull deflection numbers out of Knowledge`
- `Draft the board update on deflection rate`
- `Refresh the SOC 2 evidence folder for the November audit`
- `Wire course completion into the agent scorecard`
- `Update every asset location record to the new Chicago HQ`
- `Cutover weekend complete`
- `Jennifer Lopez`
- `Lisa Park`
- `Sam Whitfield`

### Annotations

This is the screen that carries the three-product test, drawn rather than claimed. Three blocks on one person's calendar run on three different clock bases — TKT-4801 on Lumen Retail Group's contractual Enterprise 24×7, apr-2 on the Internal staff requests policy, the lesson on a course due date of 1 Sep — and one predicate, "Breaching today", reads all three. slaFor already resolves record → plan → internal in that order, so the basis is derived per row and the tile never has to know which product it is looking at.

Nothing in the repo can be scheduled: 0 of 53 seeded tasks carry a time of day, 0 of 23 tickets carry any date beyond createdAt / updatedAt / firstResponseAt, and STATE_KEYS in src/store/schema.js has no calendar, block or capacity collection. The DayCanvas is the one new component this area needs, and it needs two new collections with it — `blocks`, which RelayHQ owns and writes back, and `busy`, a read-only mirror of Google/Outlook that can be drawn but never edited.

Workspace.jsx:741 already derives six counts — open, in_progress, my_approval, open_tasks, overdue, total — and only `total` reaches the screen, as text inside the header subtitle at line 848. Workspace and Approvals are the two views that own the runtime lifecycle and the only two of fifteen with zero <Stat tiles. The strip is those counts with the filter wired back on.

Grouping by due date (Workspace.jsx:593-608) answers "when did this go late", not "when will I do it": the measured default desk is 20 rows in four buckets and not one of them says what today looks like. The same desk grouped by block reads 8 booked, 9 unscheduled — and the 9 is the number a queue lead can act on.

---

## 3. The Gate

**Thesis.** An approval is a state of the work, not a parallel record: the stage ladder is rendered inside the Workspace on the record it blocks, the delta panel says exactly what changes for the requester the moment you sign, and one decision writes both records — which is the single thing the current decide path does not do.

### Layout

BAND 1 (52px, fixed — the Workspace header, unchanged, because this is a lens and not a module). LEFT: workspace gradient tile (LayoutGrid), "My Workspace", subtitle "Alex Rivera · Service Operations Lead · 2 waiting on your signature". CENTRE: LensBar inline with Approvals lit — Everything 17 · Tickets 4 · Tasks 10 · Approvals 2 · Learning 1. RIGHT: the same "New" split Button as every other Workspace lens; approvals are raised by policy, never by hand, so nothing here mints one.

BAND 2 (44px, permanent). ScopedSearch "Search 7 approvals…" first. FilterPills: State (Awaiting 5 · Rejected 1 · Approved 1), Policy (Normal change — CAB 1 · Spend over $5,000 1 · New hire onboarding 1 · Privileged access grant 2 · Spend over $500 1 · Emergency change — on-call 1), Stage rule (Quorum 2 · Any one 3 · All 2), Waiting on (Me 2 · Someone else 3 · Nobody 2), Gates (Ticket 5 · Change 2). "Clear all" pinned right. The Waiting-on filter sits on "Me 2 · Someone else 3" so the two contradicting pairs are on screen.

PageBody, left-aligned, width-capped.

READINESS STRIP — five Stat tiles, filter switches: Waiting on me 2 (amber) · Past stage due 1 (red) · Gating work 5 (rose) · Out of step with the record 2 (red) · Resolved in 7 days 1 (emerald). The fourth tile is the screen's whole argument expressed as a count.

PANE 1 — THE LADDER LIST, 380px fixed, scrolls. Three GroupLabel groups of dense ListRows with the amber approval rail; every row prints the approval state and the target record's state on the same line, so a mismatch is visible without opening anything.
Waiting on you · 2 — "apr-2 · TKT-4814 · Figma Enterprise — 8 seats, $6,400 annual" | "Awaiting · TKT-4814 Pending" | "Finance review · stage 2 of 3 · closes 18:00 today" (selected). "apr-1 · CHG-1045 · Northwind Storefront 3.5 release to production" | "Awaiting · CHG-1045 Assess" | "Change Advisory Board · quorum 2 of 3 in · closes Mon 16:00".
Past stage due · 1 — "apr-3 · TKT-4815 · New hire onboarding — Aisha Rahman, start 1 September" | "Awaiting · TKT-4815 Pending" | red meta "Hiring manager confirms the offer · 4 days past 12 Aug 08:35 · on timeout escalate to People Ops · not fired".
Out of step with the record · 2 — "apr-4 · TKT-4822 · Salesforce sandbox admin access for Tom Alvarez" | red "Rejected 15 Aug 15:40 · TKT-4822 Open" | "the rejection never reached the ticket". "apr-7 · TKT-4823 · Campaign analytics console, read access for Devon Okafor" | red "Awaiting · TKT-4823 Open" | "the ticket has no word for gated".
Each row carries a ghost "Reconcile" that opens the same decision path in the right pane.

PANE 2 — THE GATED RECORD, flex, scrolls. [Superseded on this point — noted 2026-11-28. A record is not shown as the centre pane of three: it opens as the pop-up card over its list (rule of 2026-08-25, restated 2026-10-26 and 2026-11-27 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page.").] One record card — the work, with the ladder attached to it, not an approval record with a link back.
Breadcrumb: Technology › Applications & Software › Install & updates › Software you need is not installed, back crumb "← 7 approvals".
Identity: rose glyph tile, "Request: 8 Figma Enterprise seats for the design systems work", EntityTag "Service request", StatusPill drawn in the new amber "Gated" state, PriorityFlag Medium, chips needs-finance-review, software. Owner pill "James Brown · Procurement"; requester line "Priya Raman · Engineer · Product · raised 15 Aug 14:00".
GATE BAND, headed "Gated by Spend over $5,000 · stage 2 of 3", the stage ladder rendered as three rows:
· Stage 1 · Manager sign-off · APPROVED · Jennifer Lopez · 16 Aug 06:00 · "Budgeted in the design systems line. Approved."
· Stage 2 · Finance review · AWAITING · any one of Michael Garcia, Alex Rivera · closes 16 Aug 18:00 · on timeout escalate to Michael Garcia
· Stage 3 · Skip-level authorisation · PENDING · quorum 2 of Robert Smith, David Wong, Jennifer Lopez · 48h · on timeout wait
EVIDENCE band the approver actually needs, three long-pill rows: "Answers · amount $6,400 · vendor Figma · seats 8 · term annual"; "Figma Organization · 25 seats owned · 27 allocated · $540 per seat · renews 30 Nov 2026 · managed by Mike Chen"; "This request · 8 seats at $800". Then the record's own public line from James Brown: "Vendor price expiry is the 31st."
DECISION composer: Approve / Reject / Delegate as long-pill options, a comment field, and a required-reason marker on Reject.
DELTA PANEL beneath it — what a stranger sees the moment you sign, two columns:
Approve → "TKT-4814 stays Gated · gate advances to Skip-level authorisation, stage 3 of 3 · Robert Smith, David Wong and Jennifer Lopez are notified · Priya Raman sees 'two of three in' · nothing is ordered."
Reject → "TKT-4814 closes as Not doing · your comment becomes the reason it closed · Priya Raman and James Brown are notified · Procurement releases the line · Figma Organization stays at 25 owned / 27 allocated."
TIMELINE band at the foot of the card, one stream: the ticket's comments and the approval's decisions interleaved by time, so the gate has no separate history to go and read.

PANE 3 — RECONCILE, 300px fixed, appears only when a row from "Out of step with the record" is selected. Header "apr-4 · Rejected 15 Aug 15:40 · TKT-4822 · Open". The rejection text in full — Emma Williams: "Standing admin on a sandbox holding production data is an audit finding waiting to happen. Rejecting this one and offering a two-week scoped role instead — same outcome, bounded blast radius." Beneath it the write the decision should have made, as a delta the operator confirms once: "TKT-4822 → Closed · Not doing · reason = the text above · Tom Alvarez notified · 15 Aug 15:40 backdated to the decision." A single "Apply" and, under it, "This is the write onDecide does not make."

### Seed content to use

- `apr-2 · TKT-4814 · Figma Enterprise — 8 seats, $6,400 annual`
- `Spend over $5,000`
- `Manager sign-off`
- `Finance review`
- `Skip-level authorisation`
- `Jennifer Lopez`
- `Budgeted in the design systems line. Approved.`
- `Michael Garcia`
- `Robert Smith`
- `David Wong`
- `Request: 8 Figma Enterprise seats for the design systems work`
- `Priya Raman`
- `James Brown`
- `Vendor price expiry is the 31st.`
- `Figma Organization`
- `25 seats owned`
- `$540 per seat`
- `Mike Chen`
- `apr-1 · CHG-1045 · Northwind Storefront 3.5 release to production`
- `Change Advisory Board`
- `apr-3 · TKT-4815 · New hire onboarding — Aisha Rahman, start 1 September`
- `Hiring manager confirms the offer`
- `apr-4 · TKT-4822 · Salesforce sandbox admin access for Tom Alvarez`
- `Standing admin on a sandbox holding production data is an audit finding waiting to happen. Rejecting this one and offering a two-week scoped role instead — same outcome, bounded blast radius.`
- `Emma Williams`
- `Tom Alvarez`
- `apr-7 · TKT-4823 · Campaign analytics console, read access for Devon Okafor`
- `Privileged access grant`
- `New hire onboarding`
- `Technology › Applications & Software › Install & updates › Software you need is not installed`

### Annotations

The decoupling is measurable in the seed itself, which is why the fourth tile can carry a real count: apr-4 is rejected while tkt-4822 is still open, and apr-7 is awaiting while tkt-4823 is open. Only apr-2 and apr-3 sit on tickets whose status was hand-authored to agree. onDecide at Approvals.jsx:654 patches the approval alone, and Workspace.jsx:1034/1043 does the same while additionally persisting the canned comment 'Approved from the workspace.'

A ticket has no vocabulary for gated — there is no pending_approval key in the STATUS map at src/ds/tokens.js:199-219, so the seed reaches for 'pending', which already means 'waiting on the requester'. This screen adds exactly one token, `gated` (amber, group 'active'), and that is the only addition the whole area asks of the design system.

Timeouts only fire when a human presses a button: applyTimeout is called from Approvals.jsx:677 and :712 and nowhere else. apr-3 has sat 4 days past its stage due date of 12 Aug 08:35 against the 16 Aug 09:00 clock, at stage 1 of 3, with an escalation to the People department head configured and never run — and Patricia Davis has written on TKT-4815 that she is nudging Jen 'before the escalation fires'. It never will.

Approvals is still a top-level nav item at src/App.jsx:62 although Workspace.jsx already lists approvals as one of its five row kinds and then sends them away at line 780. Keeping the Workspace header and lighting the Approvals lens is what lets the decision write the work record in place; a separate module can only ever write its own.

---

## 4. The Work Record

**Thesis.** The catalog address is the reason the agent knows anything: the breadcrumb supplies the guidance column, the atoms are cited and never copied, the requester's own answers are finally visible to the person working it, and the readiness strip has become a resolution strip listing what must be true before this can close.

### Layout

BAND 1 (52px, fixed). LEFT: workspace gradient tile, "My Workspace", subtitle "Sam Whitfield · Support Agent (new) · 1 open · first response due 12:40". CENTRE: LensBar inline — Everything 5 · Tickets 1 · Tasks 0 · Approvals 0 · Learning 4. RIGHT: "New" split Button.

BAND 2 (44px, permanent). ScopedSearch "Search 5 items…" first, then FilterPills: Assignment (Assigned to me 5), Queue (Customer Support 1), Status (Open 1 · In progress 2 · Enrolled 2), Priority (Medium 1), Address (Northwind Storefront 1 · Support Agent curriculum 4), Schedule · Day. "Clear all" pinned right. The bands do not change when the record opens — the record is a full page under them, not a modal. [Superseded on this point — noted 2026-11-28. A record is no longer a page: it opens as the pop-up card over the list it was opened from (rule of 2026-08-25, restated 2026-11-27 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page.").]

PageBody, left-aligned, width-capped, three panes. [Superseded on this point — noted 2026-11-28. Three panes are no longer how a record is shown: every module is items in a list, and an item opens as the pop-up card (rule of 2026-08-25, restated 2026-10-26 and 2026-11-27 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page.").]

PANE 1 — THE RECORD, 300px fixed, scrolls.
Back crumb "← 5 on your desk". Breadcrumb: Commercial › Northwind Storefront › Getting started › Product import failed or dropped rows, with a muted line "reclassified by Alex Rivera 16 Aug 08:57 · from Set up your storefront".
Identity: rose rail, EntityTag "Incident", "TKT-4805", StatusPill Open, PriorityFlag Medium, Chip "Portal". Title "Bulk catalog import stalls at 40% for files over 20,000 rows".
PARTY block: "Mei Tanaka · Clinical Systems", "Halcyon Clinical · Enterprise · 1,200 seats · customer since 20 Jan 2022", "CSM Lisa Park · EST · +1 (617) 555-0133".
CLOCKS block (the existing SlaPanel): First response — due 12:40, 1h 40m left, amber at 75%. Resolution — due Mon 17 Aug 08:40, 21h 40m left, emerald. Basis line: "Enterprise — 24×7 · from Halcyon Clinical's plan · medium: 4h first, 24h resolve".
INTAKE block, long-pill option rows, from Report a Storefront bug: Where in Storefront? · Product catalog | What happened? · the submitted paragraph | Customers cannot complete a purchase · No | Browser · Chrome | First seen · 4 Aug | Screenshot · attached.
LINKS block: "Nothing linked to this record. 2 open problems on this branch."

PANE 2 — GUIDANCE FROM THE ADDRESS, flex, scrolls. Header row: "2 atoms referenced by Product import failed or dropped rows" with a ghost "Attach another" that opens the attach drawer (scoped search, long-pill candidates, a permanent "+ Author a new atom" row, and the line naming what else references the thing).
Atom 1, expanded, in reference voice with its own metadata bar: "Import your product catalog · Guide · Draft · Nadia Haddad · 7 min · 615 views · 41 helpful, 9 not · updated 14 Aug". Objective line: "After this you can import a product catalog from CSV, read the validation report, and roll back a bad import without losing orders." Prerequisite chip: "Launch your first Northwind storefront". Body rendered scrollable inside the card, not copied into the ticket. An amber strip across the top of the atom: "Draft — the portal cannot deflect with it."
Under the atom, the reuse line the attach drawer always shows, here on the record: "Also referenced by · Product import failed or dropped rows · lesson 2 of Northwind Storefront: launch in a week, module Load your products · Sam Whitfield's current lesson, due 11 Sep."
Atom 2, collapsed: "Launch your first Northwind storefront · Guide · Published · 9 min · 2,140 views".
KNOWN-ERROR band: two fuchsia-railed ListRows — "PRB-201 · Checkout service returns 502 under sustained peak load · Known error · workaround not published to the portal · Priya Raman" and "PRB-202 · Register sync silently drops updates for tenants created before 2023 · Investigating · no workaround · Priya Raman" — each with "Attach this record" and "Not related".
Action row across the foot of the pane: "Cite in reply" · "Attach to the record" · "Flag a gap for Studio".

PANE 3 — CONVERSATION AND CLOSE, 360px fixed, scrolls.
A two-value segmented control at the top — "Customer-visible" / "Internal note" — over ONE thread; visibility is a rail on each message, not a second thread.
Messages, oldest first: Mei Tanaka · 08:40 · customer-visible · "Third time this month. Happy to jump on a call if it helps to see it live." Lisa Park · 08:52 · internal (slate rail) · "Sam, this is a good first enterprise ticket for you — the import guide (Import your catalog) covers the row-count ceiling and Mei has already done the workaround. Read it before you reply."
Composer, defaulted to Customer-visible, with the citation chip already carried across from pane 2: "Cites · Import your product catalog". Under the send button one line of state: "First response stamps once. Target 12:40."
WAITING-ON control beneath the composer, three long-pill options: "No one" (selected) · "Halcyon Clinical — Mei Tanaka" · "Engineering Escalations". Caption: "The clock pauses only while this names somebody."
RESOLUTION STRIP at the foot of the pane — the readiness strip with verbs attached, five rows, each a filter switch back into the desk, each blocker addressed to a named owner:
1 · First response — not sent · due 12:40 · Sam Whitfield (red)
2 · Answer cited — 0 atoms cited · Sam Whitfield (red)
3 · Requester confirmed — not asked (grey)
4 · Provisioning recorded — none required (emerald)
5 · Pattern named — 6 records on Getting started in 15 days, none named · Lisa Park (amber)
Footer bar of the pane: "2 of 5 clear" left, primary "Resolve" right, inert until rows 1 and 2 clear.

### Seed content to use

- `Sam Whitfield`
- `Support Agent (new)`
- `TKT-4805`
- `Bulk catalog import stalls at 40% for files over 20,000 rows`
- `Commercial › Northwind Storefront › Getting started › Product import failed or dropped rows`
- `Mei Tanaka`
- `Clinical Systems`
- `Halcyon Clinical`
- `Enterprise — 24×7`
- `Lisa Park`
- `Import your product catalog`
- `After this you can import a product catalog from CSV, read the validation report, and roll back a bad import without losing orders.`
- `Nadia Haddad`
- `Launch your first Northwind storefront`
- `Northwind Storefront: launch in a week`
- `Load your products`
- `Report a Storefront bug`
- `Product catalog`
- `Third time this month. Happy to jump on a call if it helps to see it live.`
- `Sam, this is a good first enterprise ticket for you — the import guide (Import your catalog) covers the row-count ceiling and Mei has already done the workaround. Read it before you reply.`
- `PRB-201 · Checkout service returns 502 under sustained peak load`
- `PRB-202 · Register sync silently drops updates for tenants created before 2023`
- `Priya Raman`
- `Alex Rivera`

### Annotations

Agent enablement is the third surface of Rule 0 and it is 0% built. 18 of 23 seeded tickets carry a catalogItemId; those addresses hold 25 atom references across 10 distinct atoms, one lookup away. The ticket modal at Workspace.jsx:1489-1671 never reads catalogItemId, never touches knowledge, and never renders answers — while Portal.jsx:3650-3665 renders the answers to the requester. The person who filed it can see them; the person working it cannot.

The centre column cites, it does not copy: the atom keeps its own owner, status, minutes and helpful counts, and the record stores an id. That is why the reuse line underneath is literally true in the seed — Import your product catalog is both the atom Lisa points Sam at on this ticket and, as enr-sam-academy's currentLessonId, the lesson Sam is due to take by 11 Sep. One atom, agent enablement and training, in one glance.

The record is a full page under the two header bands rather than the current Modal size="modalXl". [Superseded on this point — noted 2026-11-28. A record is no longer a page: it opens as the pop-up card over the list it was opened from (rule of 2026-08-25, restated 2026-11-27 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page.").] Three working columns do not fit a modal at 1024px, which is the narrowest width test/width-check.js proves the header at, and the guidance column is the reason the screen exists. This is the only layout deviation in the area; the header itself is untouched.

The clock pauses only against a named party. slaFor treats PAUSED_STATUSES as a pause today, so 'pending' silently means 'waiting on the requester' with nobody named — and three seeded tickets sit in it (service.js:111, 455, 487) while Portal.jsx:3613 gives that requester a read-only page with a single Close button and no composer. Naming who we wait on is what makes the pause honest and the requester's reply possible.

---

## 5. Close and Verdict

**Thesis.** Closing is where knowledge and measurement get made or never get made: the clocks freeze against resolvedAt, the answer is either cited to an atom or promoted into a draft one with the address pre-filled, the requester gets a rating and a reopen window on the original record, and the pattern this record belongs to is named or explicitly dismissed.

### Layout

BAND 1 (52px, fixed). LEFT: workspace gradient tile, "My Workspace", subtitle "Sam Whitfield · Support Agent (new) · resolving TKT-4805". CENTRE: LensBar inline — Everything 5 · Tickets 1 · Tasks 0 · Approvals 0 · Learning 4. RIGHT: "New" split Button.

BAND 2 (44px, permanent). ScopedSearch "Search 5 items…", FilterPills as on the work record, plus one that only lights here: Close state (Resolved, not confirmed 2 · Rated 0 · Reopened 0). "Clear all" pinned right.

PageBody, left-aligned, width-capped, three panes. [Superseded on this point — noted 2026-11-28. Three panes are no longer how a record is shown: every module is items in a list, and an item opens as the pop-up card (rule of 2026-08-25, restated 2026-10-26 and 2026-11-27 — CLAUDE.md, "The record is a pop-up card. Never a three-panel page.").]

PANE 1 — RESOLUTION, 340px fixed, scrolls.
Back crumb "← TKT-4805". Breadcrumb: Commercial › Northwind Storefront › Getting started › Product import failed or dropped rows.
RESOLUTION row: long-pill option rows drawn from the address's known resolutions — "Workaround given" (selected) · "Fixed — configuration change" · "Answered — no defect" · "Duplicate" · "Cannot reproduce" · "+ Write one". Under the selected pill, the answer text as written to Mei, with the citation chip attached: "Cites · Import your product catalog".
KNOWLEDGE band, two mutually exclusive long-pills:
· "Cite the existing atom · Import your product catalog" — selected — with an amber sub-line: "Draft. Citing it answers Mei. Publishing it deflects the next one." and a ghost action "Send to Studio to publish · Nadia Haddad".
· "Promote this thread into a draft atom" — proposed title "Importing a catalog above 20,000 rows", address pre-filled to the breadcrumb above, owner proposed Nadia Haddad, and the line "Studio receives it addressed. Nothing is copied out of this record."
PROVISIONING row: "No asset or licence changed." (emerald, nothing to do).
CLOCK FREEZE block: "resolvedAt 16 Aug 11:48 · resolvedById Sam Whitfield". Two frozen clocks: "First response 11:04 · Met · target 12:40" and "Resolution 11:48 · Met · target Mon 17 Aug 08:40". A closing line of state: "Frozen against resolvedAt. Editing this record later does not move the verdict."
Footer bar: "Resolve · notify Mei Tanaka" as the primary, "Back" as the outline.

PANE 2 — WHAT MEI TANAKA SEES, 380px fixed, scrolls. The requester's own card, drawn exactly as the portal will render it, so the close is composed against its consequence.
Head: "TKT-4805 · Resolved 16 Aug 11:48 by Sam Whitfield", StatusPill Resolved.
"What you told us" — the submitted description. "Your answers" — the six intake rows.
"The answer" — the public reply with its cited atom shown as a card: "Import your product catalog · 7 min" and, beneath it in muted type, "not published yet".
RATING row: the five CSAT options as long-pills in their registered hues — Great · Good · OK · Bad · Awful — under the prompt "Did this resolve it?", plus a single-line verbatim field. A caption states what it is attached to: "Rating this answer, not the last message."
REOPEN row: "Reopen · 14 days left" with a required reason field, and a line of state: "Reopens TKT-4805. No new ticket is raised."
COMPOSER at the foot: "Reply" — the control the requester has never had, next to a line naming who owes the next move: "Waiting on you."

PANE 3 — PATTERN, 320px fixed, scrolls. The escalation offer, made from the record rather than from another module.
Header Stat tile, itself a filter switch: "Commercial › Northwind Storefront › Getting started — 6 records in 15 days". Beneath it the six keys as dense ListRows with the rose rail: TKT-4811 (1 Aug), TKT-4809 (13 Aug), TKT-4802 (14 Aug), TKT-4807 (14 Aug), TKT-4801 (15 Aug), TKT-4805 (16 Aug).
"Already named on this branch · 2" — PRB-201 (known error, workaround not published to the portal) and PRB-202 (investigating). A closing line: "Neither covers a row-count ceiling."
FOUR long-pill actions, each printing its consequence rather than its intent:
· "Raise a problem · Bulk catalog import stalls above 20,000 rows" — owner proposed Priya Raman, links TKT-4805 and every future record on this address.
· "Raise a change" — none proposed; CHG-1045 · Northwind Storefront 3.5 release to production already touches this service and is at CAB.
· "Publish a known error" — PRB-201's workaround is not published to the portal; publishing puts it in front of the next customer.
· "Dismiss the pattern" — requires a reason and stamps the address so it stops asking for 30 days.
SATISFACTION CONSEQUENCE band at the foot: "CSAT 3 or lower opens a coaching review for Lisa Park and posts the verbatim internally — CSAT follow-up on low scores, 96 runs in 7 days."

### Seed content to use

- `TKT-4805`
- `Sam Whitfield`
- `Mei Tanaka`
- `Halcyon Clinical`
- `Import your product catalog`
- `Nadia Haddad`
- `Commercial › Northwind Storefront › Getting started › Product import failed or dropped rows`
- `Great`
- `Good`
- `OK`
- `Bad`
- `Awful`
- `PRB-201 · Checkout service returns 502 under sustained peak load`
- `PRB-202 · Register sync silently drops updates for tenants created before 2023`
- `Priya Raman`
- `CHG-1045 · Northwind Storefront 3.5 release to production`
- `TKT-4811`
- `TKT-4809`
- `TKT-4802`
- `TKT-4807`
- `TKT-4801`
- `CSAT follow-up on low scores`
- `Lisa Park`
- `Third time this month. Happy to jump on a call if it helps to see it live.`
- `Enterprise — 24×7`

### Annotations

The resolution stage has no data at all: across 23 tickets, resolvedAt 0, closedAt 0, resolution 0, resolvedById 0, reopenedAt 0, answers 0. Because resolvedAt does not exist, slaFor substitutes updatedAt at Workspace.jsx:253 and :264, so the historical verdict recomputes on every edit — one comment added today flips TKT-4816, TKT-4819 and TKT-4821 from Met to Missed. Writing resolvedAt and freezing the clocks against it is the whole of the fix, and Workspace.jsx:1564 currently writes status: 'resolved' and nothing else.

Satisfaction is drawn but not built. CSAT is a complete five-level token map at src/ds/tokens.js:269-275 referenced by exactly zero views, and the CSAT_FOLLOWUP automation (automations.js:430-530, seeded with 96 runs in 7 days) reads ticket.resolvedBy and answers.csatScore — neither field exists on any ticket in the system. The rating row here writes both, and it hangs off the resolution rather than the thread so a late apology cannot rescue a bad fix.

Promotion is not copying. The draft atom is a new record with the address pre-filled and handed to Studio; this ticket keeps a citation by id. The distinction matters because KB.IMPORT_CATALOG is already status 'draft' with 615 views and 41 helpful votes against 9 — an atom good enough to answer Mei and never published, which is exactly why she says this is the third time this month.

The pattern row is the escalation path running the right way round. Today an incident can only be attached to a problem from inside Problems.jsx:1283-1300, and the agent holding the ticket has one outbound action, createLinkedTask at Workspace.jsx:1510; Workspace writes to tickets, tasks and approvals only, across 13 mutation sites, none touching problems or changes. Dismissing the pattern is a first-class outcome so the offer is answerable rather than ignorable.

---

## 6. Lifecycle Under Load

**Thesis.** The same seven stages measure all three products: one board reads a support queue, an enterprise customer plan and a training curriculum against an identical ladder, every cell is a filter switch back into the list, and every blockage is addressed to the person who can clear it.

### Layout

BAND 1 (52px, fixed). LEFT: workspace gradient tile (LayoutGrid), "Service Operations", subtitle "Northwind Systems · Sun 16 Aug 09:00 · 3 lanes · 30 records". CENTRE: LensBar inline, the lanes with counts — All lanes 30 · Customer Support 8 · Enterprise plan 7 · Support Agent 20. RIGHT: primary Button variant="grad" — "Add a lane", opening the attach drawer (scoped search over queues, plans, curricula and projects; long-pill candidates; a permanent "+ New lane from a filter" row; and the line naming what else already watches the same records).

BAND 2 (44px, permanent). ScopedSearch "Search 30 records…" first. FilterPills: Stage (Intake 0 · Triage 0 · Commitment 17 · Clearance 3 · Work 10 · Resolution 15 · Verdict 3), Owner (Alex Rivera 3 · Devon Okafor 2 · Sam Whitfield 2 · Nadia Haddad 2 · Priya Raman 1 · Lisa Park 7), Blocked by (No block 17 · No first response 2 · Past target 4 · Waiting on a person 2), Age (Under 24h 3 · 1–7 days 9 · Over 7 days 18). "Clear all" pinned right.

PageBody, left-aligned, width-capped.

READINESS STRIP — five Stat tiles across all three lanes, each a filter switch: Unbooked 17 (teal) · Overdue 4 (red) · Waiting on us 6 (rose) · Waiting on someone 2 (slate) · Breaching today 3 (amber).

PANE 1 — STAGE RAIL, 148px fixed. Seven right-aligned GroupLabels down the left edge of the grid, one per stage, each with its own accent dot: Intake · Triage · Commitment · Clearance · Work · Resolution · Verdict. Each label is itself a switch that selects the whole row across all three lanes.

PANE 2 — THE BOARD, flex, three equal columns, 7 rows of cells. Column heads carry the lane's identity and its clock basis, which is the only thing that differs between them: "Customer Support · queue · 8 records · Enterprise, Business, Starter and internal clocks"; "Enterprise plan · Lumen Retail Group + Halcyon Clinical · 7 records · Enterprise — 24×7"; "Support Agent · curriculum · 20 enrolments · 4 learners · course due dates". Every cell is a Stat tile: a count, the stage's noun, and — where the count is a problem — one blockage line tinted red or amber and addressed by name.
Intake — 0 without an address | 0 without an address | 20 assigned
Triage — 0 unaccepted | 0 unaccepted | 20 have a due date
Commitment — 8 assigned, 0 booked · Lisa Park (red) | 7 assigned, 0 booked · Lisa Park (red) | 7 unfinished, 0 booked · Lisa Park (red)
Clearance — 0 gated | 0 gated | 0 blocked on a prerequisite
Work — 6 being worked · 2 with no first response, TKT-4805 due 12:40 Sam Whitfield, TKT-4810 due 15:10 Alex Rivera (amber) | 6 being worked · 2 past resolution target, TKT-4801 breached 02:18, TKT-4809 breached 14 Aug 08:55 · Alex Rivera (red) | 4 in a lesson · 1 overdue 9 days, Devon Okafor, Escalation, change and the money questions · Lisa Park (red)
Resolution — 2 resolved, 0 confirmed (amber) | 1 resolved, 0 confirmed (amber) | 13 passed
Verdict — 0 rated · nobody can rate (red) | 0 rated · nobody can rate (red) | 3 certificates issued
The selected cell is drawn in its accent's strong tint; selecting one filters pane 3 and lights the matching pills in band 2.

PANE 3 — THE LIST, full width beneath the board, 220px tall, scrolls, with a selection bar when rows are ticked. It shows whatever cell is selected; the default selection is the entire Commitment row, so the screen opens on "17 records assigned with no block". Dense ListRows with the entity rail: "TKT-4802 · Store 214 register cannot sync inventory after the 3.4 upgrade · Devon Okafor · Lumen Retail Group · resolution breached 14 Aug 17:40"; "TKT-4805 · Bulk catalog import stalls at 40% for files over 20,000 rows · Sam Whitfield · Halcyon Clinical · first response due 12:40"; "TKT-4810 · Trial ended but I was charged for 12 seats · Alex Rivera · Fernbrook Studios · first response due 15:10"; "enr-devon-escalation · Escalation, change and the money questions · Devon Okafor · due 7 Aug · 9 days over"; "enr-sam-academy · Northwind Storefront: launch in a week · Sam Whitfield · current lesson Import your product catalog · due 11 Sep". Each row carries one ghost action, "Book it", which drops the record onto the owner's day and returns the placement trace.
A single footer line under the list, tied to the selected cell: "17 records have an owner and no hour."

### Seed content to use

- `Customer Support`
- `Enterprise plan`
- `Lumen Retail Group`
- `Halcyon Clinical`
- `Support Agent`
- `Enterprise — 24×7`
- `TKT-4802 · Store 214 register cannot sync inventory after the 3.4 upgrade`
- `TKT-4805 · Bulk catalog import stalls at 40% for files over 20,000 rows`
- `TKT-4810 · Trial ended but I was charged for 12 seats`
- `TKT-4801 · Checkout returns 502 during Saturday peak traffic`
- `TKT-4809 · Quarterly access review export is missing deactivated users`
- `Devon Okafor`
- `Sam Whitfield`
- `Alex Rivera`
- `Lisa Park`
- `Nadia Haddad`
- `Priya Raman`
- `Escalation, change and the money questions`
- `Northwind Storefront: launch in a week`
- `Import your product catalog`
- `Fernbrook Studios`
- `Northwind Systems`

### Annotations

The three lanes are the three products and the ladder is identical in all three — only the clock basis changes, which is exactly what the column heads say. The Commitment row is the same failure three times over: 8 queue records, 7 Enterprise-plan records and 7 unfinished enrolments all have an owner and none has an hour. That single row is why the product needs the Day canvas at all.

The counts are the seed, not a mock-up. Customer Support holds 8 tickets; the Enterprise plan (Lumen Retail Group + Halcyon Clinical) holds 7; the Support Agent curriculum holds 20 enrolments across Sam Whitfield, Devon Okafor, Nadia Haddad and Lisa Park, split 13 passed, 4 in a lesson, 3 enrolled, with exactly one overdue — enr-devon-escalation, due 7 Aug.

Training is not a separate lane of work, it competes for the same hours as the customer clock. Devon Okafor is 9 days late on Escalation, change and the money questions while holding TKT-4802, whose Enterprise resolution target passed on 14 Aug; Sam Whitfield's current lesson is Import your product catalog, the atom Lisa Park cited on TKT-4805 at 08:52 the same morning. Neither is a scheduling coincidence anyone chose — nothing in the system can book either one.

Every blockage is addressed to an owner, which is the publish gate's blocker discipline turned on the runtime: the same derived counts, with verbs and a name attached. Stat tiles render in 6 of 15 views today — 9 in Catalog, 4 each in BusinessRules, DesignSystem, Learning and Problems, 3 in ServiceCatalog — and 0 in Workspace and 0 in Approvals, the two views that own this lifecycle.
