# Multi-company layer audit (W20.1)

**2026-12-12. Every `file:line` is at commit `20201f5`** (the tip of W17.10.12.3), read in the
worktree `relayhq-wt/mc-audit`. **Measured** means a count printed by
`/private/tmp/claude-501/s/096756303256/scratchpad/mc-audit/count.js` (run under bun against
`buildSeed()`; output saved beside it as `count.out`) or a grep run in this session. **Read** means
taken from a comment or a document, and the comment may be wrong. The figures in the 08-25 brief
were re-measured, not copied. This document recommends no model; it states what the code does.

---

## 1. One page: what exists, in the owner's terms

**The switch.** `settings.multiCompany` is `false` in the seed (`src/store/seed/index.js:125`).
`?mc=1` before the hash turns it on, `?mc=0` off (`src/main.jsx:13-18`). The switch is written with
`update()`, which persists to localStorage (`src/store/store.js:51-55`), so **one visit with `?mc=1`
leaves the layer on for every later visit in that browser** until `?mc=0` or a reset.

**There is only one kind of company record.** The operator, Northwind Systems, is an
`organizations` row with `parentId: null`; `settings.selfOrgId` points at it. The four other rows
(Lumen, Parkway, Halcyon, Fernbrook) are its children and carry a grant grid
(`src/store/seed/people.js:268-372`; measured: 5 rows, 1 root, 4 children, each child with 4 grant
cells). **The same four rows are the "customers" of the external customer-service product when the
switch is off and the "client companies" of the MSP layer when it is on.** Nothing on the row says
which (section 2).

### With the switch off (the evaluation build)

What a user sees of other companies:

- **Customers' tickets are on the desk.** All 23 tickets show, 11 of them customers'
  (measured). A customer's organization is named in words, never as a link
  (`src/views/Users.jsx:385-401`, `src/views/Problems.jsx:929-945`, `src/views/BusinessRules.jsx:3743`).
  No grant is applied: `accessFor` returns `work` for every customer ticket when the switch is off
  (`src/views/Workspace.jsx:309-310`).
- **Customer contacts** are listed under Users › External and can be created there, choosing an
  existing organization (`src/views/Users.jsx:1404-1479`). The card shows the organization, plan
  and SLA (`src/views/Users.jsx:403-407`).
- **Customer organizations cannot be created, edited or deleted.** The only writers to
  `organizations` are the Companies module and the catalog push-down (grep:
  `src/views/Companies.jsx`, `src/lib/pushdown.js:184,226`). Companies is hidden
  (`src/App.jsx:92-100`), so in this build there is no way to add a customer company. Configuration
  lists the `company` card kind under Users when the switch is off (`src/views/Configuration.jsx:91-95`),
  so custom fields can be placed on a card nobody can open from the sidebar.
- **The customer portal works**, scoped by the reader's organization: a contact sees their own
  requests and every other request from their organization (`orgTickets`,
  `src/views/Portal.jsx:1431-1434`). The portal "reads as" anyone through a switcher or `?as=`
  (`src/views/Portal.jsx:1065-1086`, `1121-1140`).
- **Hidden with the switch:** client-owned assets, client contracts (the three Northwind *sold*),
  and proposals are filtered out by `ownRecords` (`src/lib/tenancy.js:31-34`; callers
  `src/views/Assets.jsx:460-461`, `src/views/Changes.jsx:989`, `src/views/Problems.jsx:404`,
  `src/views/Catalog.jsx:422,1410`, `src/lib/search.js:234-236`). The Release menu and client catalog
  trees redirect to Products (`src/views/Catalog.jsx:341-356, 380`).
- **Still active with the switch off, and probably not intended:**
  - **Chargeable time.** The Time menu of My Workspace and the ticket card's Time section work
    as with the switch on (`src/views/Workspace.jsx:124`, `2698-2990`). A new entry on a customer
    ticket defaults to *chargeable* against that customer's sold contract
    (`src/views/Workspace.jsx:419-441`). That contract is one the build hides from Assets
    (`src/views/Assets.jsx:461`).
  - **The projects grant.** Projects asks `canSee(..., 'projects')` with no switch check
    (`src/views/Projects.jsx:1652`, `3869`), so a project whose company had Projects at
    *Count* or *Not shared* would be withheld even in the single-company build. In the seed the one
    client project (Halcyon) is at *Work*, so nothing shows the leak today.

### With the switch on (`?mc=1`)

| Where | What appears | Can do |
|---|---|---|
| Sidebar | A **Clients** group: Companies, Proposals (`src/App.jsx:92-100`, `139-141`) | — |
| Companies list | Tree / Flat / By plan views; columns for tickets, projects, estate, learners, grant cells; a readiness strip counting cells by rung; filters Plan, Health, Level, Grant, Account manager (`src/views/Companies.jsx:225-425`, `96`) | Add a company with its first contact, all four cells at *Not shared* (`src/views/Companies.jsx:1206-1271`) |
| Company card | Facts; the 4×4 grant grid with "Agreed by"; "What that lets us see right now"; activity trail; comments (`src/views/Companies.jsx:674-931`) | Edit domain, parent, plan, seats, account manager (not the **name**) (`963-998`); change any rung; "Stop sharing everything" (`717-727`); delete only when nothing belongs to it (`src/lib/deleteRecord.js:81-92,150-158`) |
| Proposals | Two tabs: Proposals and "What clients can be sold" (the per-client price shelf) (`src/views/Proposals.jsx:76-79`) | Create, add lines, send (stamps prices), record accepted/declined; edit company/contact/owner while draft; delete only drafts (`src/lib/deleteRecord.js:160`); offer/withdraw an item to a client, set a client price or "included in" an agreement (`src/views/Proposals.jsx:1764-1803`) |
| My Workspace | Company scope control as the page title (`src/views/Workspace.jsx:2233-2241`, `1291`); a **Company** grouping (`1163`, `2001`); monograms on rows (`2431`); the grant applied to every row (`1878`); on Time, a **By company** panel with each client's included hours left this month (`1654-1669`, `1466-1527`) | Work only rows at *Work*; rows at *Read* show but cannot be worked; *Count* rows contribute a number; *Not shared* rows vanish (`1875-1879`). A new customer ticket can only be raised for contacts whose company is at *Work* (`4210`) |
| Projects | By-company drawing and Company filter on All (`src/views/Projects.jsx:1296-1301`); a Company picker on New project (`4487-4497`); grant chip on an engagement (`3972`) | Create a project for a client (`4421-4440`) |
| Products & Services | **Release** menu (push a catalog version to companies that granted Catalog) and each client's own tree at `#/catalog/<orgId>` (`src/views/Catalog.jsx:312-356`, `1831`, `2791`) | Push, take, revert or detach overrides (`src/lib/pushdown.js`) |
| Assets | Company chips and links, a **By company** view, client hardware/agreements included, "Sold to / Bought from" (`src/views/Assets.jsx:244`, `1266`, `1955`, `3316-3325`, `4032-4046`) | As in single mode; the estate rung is shown, never applied (`src/views/Assets.jsx:1133-1140`) |
| Users / Problems / SLA editor | Organization names become links to the company card | — |

**What the portal shows a client's people with the switch on: exactly what it shows with it off.**
The portal store slice holds no `projects`, `tasks`, `timeEntries`, `contracts`, `proposals` or
`childNodes` (`src/views/Portal.jsx:563-572`), and reads no grant (grep: no `grant`, `canSee`,
`catalogHeld` in `Portal.jsx`). So a client's own catalog tree, its negotiated prices, its agreement,
its hours and its engagement are visible only to the operator.

---

## 2. How a record gets its company

`STATE_KEYS` holds **45** entries (measured; the brief said 34). Two are objects (`currentUser`,
`settings`).

| Collection | n | Company key | Required? | Stamped by | Read by |
|---|---|---|---|---|---|
| tickets | 23 | `orgId` (23/23) + stored `isExternal` (11) + `contactId` (11) | Seed: yes (smoke `test/smoke.js:694-703`). Runtime: by convention | Seed: on the row or `stampOrgIds` (`src/store/seed/companies.js:86-114`). Runtime: Portal `(external ? requester.orgId : null) \|\| selfOrgId` (`src/views/Portal.jsx:1848`), Workspace new ticket (`src/views/Workspace.jsx:4255`), `raiseServiceRequest` always self (`src/lib/servicerequest.js:150`) | Desk grant (`Workspace.jsx:299-316`), SLA (`src/lib/sla.js:22-30`), portal `orgTickets`, Companies counts, time-entry company |
| problems | 5 | `orgId` (all self) | Seed yes | stampOrgIds; runtime `problem.orgId \|\| selfOrgId` (`src/views/Problems.jsx:1171`) | `ownRecords` filter |
| changes | 9 | `orgId` (all self) | Seed yes | stampOrgIds | `ownRecords` filter |
| approvals | 7 | `orgId` (all self), derived from target at seed time | Seed yes | `stampOrgIds` from its ticket/change (`companies.js:95-99`); runtime writers carry `orgId` from the record (`Workspace.jsx:990`) | Desk rows |
| tasks | 53 | `orgId` (all self, by ruling: "the labour is ours") | Seed yes | `companies.js:19-25`; runtime always self (`src/views/Projects.jsx:624-636`) | Desk rows |
| projects | 4 | `orgId` (3 self, 1 Halcyon) | Seed yes | Named exception (`companies.js:64-68`); New project picker (`Projects.jsx:4432`) | `kindOf` derives "Client engagement" (`Projects.jsx:384-390`); projects grant |
| assets | 61 | `orgId` (53 self, 8 client) | Seed yes | On the row for the 8 client units (`src/store/seed/assets.js:746-841`); every UI writer stamps self (`src/views/Assets.jsx:2515,3551,4734,4783`) | `ownRecords`, By-company view, estate rung chip |
| contracts | 17 | `orgId` (14 self, 3 client) | Seed yes | Named exceptions (`companies.js:69-76`); Assets "new agreement" always self (`Assets.jsx:4828`); proposal acceptance stamps the client (`src/views/Proposals.jsx:1735`) | "Sold vs bought" is `orgId !== self` (`Assets.jsx:3316`); time default (`Workspace.jsx:393-404`) |
| enrollments | 37 | `orgId` (29 self, 8 client) | Seed yes | From the learner at seed time (`companies.js:105-111`); Learning `person.companyId` (a view field mapped from `contact.orgId`, `src/views/Learning.jsx:361,703`); Portal (`Portal.jsx:1715`) | Desk learning rows |
| contacts | 6 | `orgId` (6/6) | Yes in the draft check (smoke `test/smoke.js:543`) | Users › External picker; Add a company | Everything that resolves a customer |
| proposals | 4 | `orgId`, `contactId`, `contractId` | Smoke checks it resolves (`test/smoke.js:719-741`) | Compose card | Proposals, company counts |
| childNodes | 4 seeded (+ shelf rows written on first visit to Proposals) | `orgId` | — | Push-down; `ensureShelf` (`Proposals.jsx:190-205`, called on mount `311`) | Client catalog tree, shelf |
| identityProviders | 1 | `orgId` (self) | — | Users (`src/views/Users.jsx:2098`) | — |
| timeEntries | 17 | **none**; company through `ticketId → ticket.orgId` | Smoke asserts no `orgId` on a logged entry (`test/smoke.js:2092`) | — | Time desk, coverage |
| organizations | 5 | `parentId`, `grants`, `catalogHeld` | — | Add a company; Edit details | Everything |
| agents 14, directory 17 | — | no company field (measured: 0 with `orgId`) | — | — | — |
| automationRuns 12, activity 69, lessonRecords 169 | — | no company field (measured) | — | — | Company card trail derives company through the target (`Companies.jsx:1161-1178`) |
| locations 9 | — | none (measured 0/9) | — | — | — |
| catalog, knowledge, subforms, forms, serviceCategories, serviceItems, courses, curricula, queues, automations, peopleImports | — | `audience` only; **no `orgIds`** (measured: 0 atoms carry the key) | — | — | — |
| rules, approvalPolicies, slaPolicies, assetModels, jobFunctions, fieldDefs, fieldPlacements, identityChanges, syncRuns, comments, noteVersions | — | none | — | — | — |

**The nine "record" collections** that smoke requires to carry a company are named in
`ORG_SCOPED_COLLECTIONS` (`src/store/seed/companies.js:49-52`; guard `test/smoke.js:694-703`). The
guard runs over the **seed only**. A record written at runtime is held to it by each writer's
discipline; smoke greps several writers for `orgId:` (`test/smoke.js:2029-2101`).

**Which company is "us".** `settings.selfOrgId = 'org-northwind'` (`src/store/seed/index.js:121`),
read in 52 places (grep). It is not editable anywhere. `settings.orgName` is a separate string,
read once (`src/views/Portal.jsx:2001`), not looked up from the self row. `settings.mode`
(`'both'`) still has **zero readers** (grep).

**Is a customer the same record as a client company? Yes, and the code cannot tell them apart.**
- The only distinctions are `parentId` (operator vs. child) and `id === selfOrgId`. Every non-self
  organization is a child of the operator and carries grants (`src/store/seed/people.js:281-372`;
  smoke requires it, `test/smoke.js:665-688`).
- What decides how a non-self row is treated is the global switch, not the row:
  `tenancy.js:13-17` says that with the switch off, "an organisation here is a CUSTOMER"; with it
  on, the same row is a client whose grant gates the desk (`Workspace.jsx:303-315`).
- There is no `isClient`, `relationship`, `type` or charter on an organization. The brief's
  derivation "a client is an org that holds a charter" was not built (no `charters` collection).
- So an instance that serves both product customers and MSP clients cannot express that today:
  turning the switch on reclassifies every customer as a client company, with the consequences in
  section 8, item 1.

---

## 3. Money and time

**The time entry** (`src/store/seed/time.js:29-39`; measured keys `id, ticketId, personId, minutes,
at, note, billable, contractId`; an edit adds `billableReason, editedAt, editedById`,
`src/views/Workspace.jsx:449-477`).
- Time is logged **only on tickets**. Tasks and projects keep `estimateHours`/`timeSpentHours`
  (measured 474h / 178h) and no entries. Nothing writes a time entry outside the ticket card's Time
  section (grep: one `addTo('timeEntries'` caller, `Workspace.jsx:2725`).
- Seed: 17 entries, 955 minutes; chargeable 9 entries / 580 minutes (measured by company:
  Halcyon 5/250 all chargeable, Lumen 3 of 4, Parkway 1 of 2 with **no** contract, Fernbrook 0,
  Northwind 0). One entry is chargeable with no agreement (`tme-0011`); one is not chargeable with
  an agreement (`tme-0009`).

**What decides the default for `billable`** — `billableDefault` (`src/views/Workspace.jsx:419-441`):
1. The ticket's company is the operator → **No** ("our own work is not chargeable to anyone").
2. A client contract is in force on the day → **Yes**, and the entry stores its `contractId`.
   `contractInForce` takes the **first** contract with that `orgId`, `status` active (or unset)
   and dates covering the day (`393-404`). It does not look at `type` (`support` vs `service`) or
   at `includedHoursPerMonth`. If two are in force, which one wins is array order.
3. Otherwise → **No** ("no agreement with X covered this day").
4. The person logging may flip it; editing someone else's entry, or one older than 7 days,
   requires a reason (`2753-2757`, `2778`).

The comment above it says "the ticket may override" (`412-418`, `2684-2688`). **No ticket field
does that** (grep: `billable` is read nowhere on a ticket). The company "supplies nothing on
purpose" (same comment). A project, a company or a setting **cannot** switch chargeable off.

**What an agreement contributes.**
- `contractId` on the entry (above).
- `includedHoursPerMonth`: set on the three seeded sold contracts only (measured 3 of 17; 10h
  each). It is shown on the agreement card as "Time included … Work beyond it is billable"
  (`src/views/Assets.jsx:4099`) and is **not editable** (`src/config/sections/assets.js:63`). It
  feeds only `coverageFor` (`Workspace.jsx:495-508`), shown in the By-company panel (switch on
  only, `1654`).
- A rate: **none.** Measured 0 contracts with a rate-like field. The By-company panel says "no
  rate is applied" (`Workspace.jsx:1663`).
- `value` and `currency` exist on every contract; currency is hard-coded `USD` on every writer
  (`Assets.jsx:4827`, `Proposals.jsx:1741`).

**Where totals are shown.** Ticket card: this ticket's logged and chargeable minutes
(`Workspace.jsx:2698-2812`). Time menu: five tiles — on a breaching ticket, no agreement to bill,
not chargeable, our own work, missing a note (`1235-1247`); filters person / chargeable / month
(`1223`, `2084-2087`); entries grouped by ticket with per-ticket totals (`1673-1710`). By company
(switch on): logged, chargeable, agreement, hours left this month (`1466-1527`). **Nowhere** on the
company card, the agreement card, the portal or a project.

**What a proposal is** (`src/store/seed/proposals.js:1-36`; `src/views/Proposals.jsx:24-58`). A
priced offer to one company: lines that reference `serviceItems` by id with `qty`, `priceAtSend`,
`recurrence` (`null` / monthly / quarterly / annual); stored `subtotal` and `recurringTotal`;
status draft → sent → accepted | declined. It prices **catalog service items only** (6 of 23
service items carry a price, measured), at Northwind's price or the client's shelf override
(`resolveOffer`, `Proposals.jsx:246-262`). A runtime line also stores `stampedName`
(`Proposals.jsx:1647`), a copy of the item name, which the seed comment says is never copied.
- **Sending** re-reads the shelf and stamps every price (`1672-1696`).
- **Accepting** writes one **contract** (`type: 'service'`, 12-month term, `value` = once +
  12 × monthly + 4 × quarterly, `autoRenew: true`, `orgId` = the client) and links it
  (`1703-1760`). It does **not** set `includedHoursPerMonth`, does not create a project, a
  ticket, an asset or an invoice. The card says "No invoice exists. RelayHQ does not bill"
  (`955`, `1759`). Because that contract is in force from the day of acceptance, every later
  entry on that client's tickets defaults to chargeable (section 3, rule 2).
- **Nothing invoices.** grep: no invoice record or writer.

**Stored totals disagree on two line kinds (latent).** `totalsOf` puts *annual* lines into "today"
and keeps *quarterly* out of the stored `recurringTotal` (`Proposals.jsx:164-174`, `1618-1621`);
smoke's recompute counts only `null` and monthly (`test/smoke.js:732-738`). The seed has no annual
or quarterly line (measured: all four stored totals match), so nothing fails today.

**Every setting under Configuration that touches time or money.** One:
`settings.endedAgreementRecordYears` (how long an ended agreement's record is kept), Configuration
› Assets, Administrator only (`src/views/Configuration.jsx:137,153-180`; `src/lib/renewals.js:32`).
The "What people can edit" chips for the ticket's Time section (Entries, Chargeable editable;
Logged, Agreement fixed — `src/config/sections/workspace.js:25`) are a **description**, not a
setting (`Configuration.jsx:384-385`). `settings.businessHours` drives SLA and portal clock text but
has **no editor** (grep: no writer). No choice list concerns money (`src/lib/choiceLists.js:26-46`).

---

## 4. Who may see and do what

**Roles.** `PERSON_ROLES = ['admin', 'agent', 'manager', 'employee']`
(`src/store/seed/identity.js:50`). Measured: directory 1 admin, 10 agent, 3 manager, 3 with no role
(= employee); the signed-in user is `usr-admin`, an Administrator, and **nothing lets you sign in as
anyone else** (grep: no writer of `currentUser` other than the identity patch,
`src/lib/identity.js:156`). Contacts carry no role.

**Every place code branches on a role or on the signed-in person** (grep of `isAdministrator`,
`.role`, `role ===`, `signedInPerson`, `meId`):

| Branch | Where |
|---|---|
| Administrator may delete comments | `src/components/CommentThread.jsx:43` |
| Administrator may change a person's role | `src/views/Users.jsx:957` |
| Administrator may add/edit/reorder/archive custom fields, choice lists, the retention setting | `src/views/Configuration.jsx:77-80,107,132,137-199,748-817` |
| Role ≠ employee ⇒ listed in `agents` (assignable) | `src/lib/identity.js:353-361,573` |
| `department_head` approver = people with role `manager` in that department | `src/lib/approvals.js:141-144` |
| "Anyone with role X" approver | `src/lib/approvals.js:146-147`; picker `src/views/BusinessRules.jsx:334,3331` |
| Identity-provider group → role mapping, default role | `src/lib/identity.js:300-350,451-490` |
| Only a resolved approver may decide; never the requester | `src/lib/approvals.js:279-286`; `src/views/Workspace.jsx:1078` |
| Editing someone else's time entry needs a reason | `src/views/Workspace.jsx:2753-2757` |
| "Mine" filters and defaults (assignment, who logged) | `src/views/Workspace.jsx:1096,1897`; `2706` |

Everything else — creating, editing and deleting tickets, projects, assets, agreements, companies,
grants, proposals, prices, rules, automations, catalog releases — has **no role check** (grep: no
role or admin reference in `src/lib/deleteRecord.js` or `src/service/recordCard.jsx`).

**The grant grid** (`src/lib/grants.js:1-118`). A grant is a cell on a child company's row:
four record types (Tickets, Projects, Estate, Catalog & config) × four rungs (Not shared, Count,
Read, Work), each with `by` (a contact of that company) and `at`. Per `grants.js:7-11` it says
what **the operator** may see of that company's records.
- **Who gives it:** whoever opens the company card. The "Agreed by" contact is chosen by the
  operator from a dropdown (`src/views/Companies.jsx:685-688,864-880`); the client never acts.
  There is no role check on changing a rung.
- **What it gates (switch on only, except Projects):** desk rows (`Workspace.jsx:1875-1879`),
  whether a ticket can be worked, linked or timed (`3870-3882`), who a new customer ticket can be
  raised for (`4210`), project visibility (`Projects.jsx:1652,3869` — **also with the switch
  off**), whether a release can reach a company (`src/lib/pushdown.js`; smoke `test/smoke.js:2686`).
- **What it does not gate:** proposals, contracts, time entries, contacts, the portal, search.
- **Estate reads the grant the other way round.** `src/lib/estate.js:57-72` calls the Estate rung
  "the rung a company holds over its OWN estate", and Assets shows it as "what the OWNING company
  may see of these units" without ever hiding a row (`src/views/Assets.jsx:1127-1140`). Companies
  and the desk read the same cell as what *we* may see (section 8, item 2).

**Can an agent be limited to some companies?** No. Agents and directory rows carry no company
field (measured 0), queues carry none (measured keys `id, name, description, hue, isDefault,
audience, inbox, memberIds`), and the grant is per company, not per agent.

**What the portal shows a client's contact about their company.** Their own requests and every
other request from their organization (`Portal.jsx:1431-1434`), problems and changes touching those
tickets (`1495-1513`), their company's assets in intake pickers (`1103-1109`), their approvals,
and their courses. Every contact of a company sees the same thing: there is no client-side role
(no "client admin").

**Things that look like permissions and are not enforced:**
1. "Agreed by" on a grant — a name the operator picks; no consent is captured.
2. The Configuration "Editable / Fixed" chips — documentation of the cards, not a control.
3. The portal person switcher — anyone can read the portal as anyone (`?as=`).
4. "Administrator" in the top bar — the only signed-in person; role changes only affect who can
   later change roles, fields and comments.
5. Everything is in one localStorage blob any viewer of the page can read
   (`src/store/store.js:140-150`). The brief said so too (brief line 995-1001).

---

## 5. The 08-25 brief against the code

| Brief item | Verdict | Evidence |
|---|---|---|
| Reading (b): one firm across N client companies | **Built differently** | One firm, four clients; but clients are the same rows as customers (section 2) |
| Decision 1: `orgId`, not `companyId`, no rename | **Built as written** | `orgId` everywhere; grep `companyId` only as a view-model field (`Learning.jsx:354-364`) |
| Decision 2: the firm is a row; `settings.selfOrgId`; `orgName` becomes a lookup | **Partly** | Row and pointer built (`people.js:270-279`, `seed/index.js:121`); `orgName` is still a string, read once (`Portal.jsx:2001`) |
| Decision 3: no `isClient`, client-ness derived from holding a charter | **Built differently** | No flag, but client-ness = `parentId` is the operator; no charter exists |
| Decision 4: an enquiry is a ticket, `raises: 'engagement'` | **Not built** | `subforms.raises` measured `{incident: 7, service_request: 33}`; grep `'engagement'` only as a derived project kind (`Projects.jsx:387`) |
| `parentId` on organizations | **Contradicted** | Brief: defer until a client has subsidiaries. Built in v2 and the root of the model (`store.js:195-235`) |
| `csm` → `ownerId`, label from `settings.mode` | **Not built** | `csm` remains (measured keys); `mode` has zero readers |
| Stage 0a: `project.type, orgId, clientContactId, charterId, sourceTicketId`; `charters`, `epics` | **Only `orgId` built** | Measured project keys; type is derived (`Projects.jsx:384-390`); grep `charter` 1 comment, `\bepic` 0, `clientContactId`/`sourceTicketId` 0 |
| Stage 0a: one seeded ticket with `answers` | **Not checked** | — |
| Stage 0b: the specced client-brief screen | **Not built** | No charter, no delta panel (grep `DeltaPanel` etc. not re-run) |
| Stage 1: `ticket.outcome`, SLA guard for engagements, seventh approver kind `client_contact`, `enrollment.projectId`, paste-and-split ingest, "Start an engagement" | **Not built** | grep `client_contact` 0; approver kinds unchanged (`approvals.js:125-150`); no `projectId` on enrollments (measured) |
| Stage 2: `selfOrgId`, operator row, `orgId` on record collections, `SCHEMA_VERSION` bump, scope in the store, stamp in `addTo`, 8 guards, two-company fixture | **Partly, differently** | `orgId` on 9 collections, not 13 (no `automationRuns`, activity/lessonRecords derived as proposed); `SCHEMA_VERSION = 7` (`store.js:135`); **no scope in `useStore` and no stamp in `addTo`** (`store.js:177-180`) — each view filters with `ownRecords` or grants, each writer stamps; a five-company fixture exists |
| Stage 3: `orgIds` on content, `clientDocument`, variables, delete stored counters | **Not built** | Measured 0 atoms with `orgIds`; grep `clientDocument` 0, `{{` 0; `helpfulYes`/`views` still stored on 31 of 31 atoms and `helpfulYes` still rendered to customers (`Portal.jsx:4077-4083,4481-4485`) |
| "Content is shared, never per client" (Rule 0 across companies) | **Built differently** | Atoms are untouched, but each client's catalog **placements** can be overridden per company — name, description, audience, knowledgeIds, subformIds (`src/lib/inheritance.js:24`) — through `childNodes`. Placement overrides were the brief's own "frame" answer (brief line 586) |
| `locations` per company with a firm subset | **Not built** | Measured 0/9 locations with `orgId` |
| `assets.locationId` same-company constraint | **Not built / not checked** | No guard found |
| `projects.memberIds` → `{id, role}` | **Not built** | Measured project keys |
| Guard 1 every record collection declares a company | **Built for 9 collections, seed only** | `test/smoke.js:694-703` |
| Guard 2 content declares a grant | **Not built** | no `orgIds` |
| Guard 3 join allow-list | **Not built** | grep found no such assertion |
| Guard 4 dynamic approver inside the subject's company | **Not built** | — |
| Guard 5 denormalised labels | **Not built** | `activity.targetLabel` still stores titles (measured keys) |
| Guard 6 portal search scoped | **Not checked** | — |
| Guard 7 no duplicate bodies / `derivedFrom` | **Not built** | grep found no normalised-body assertion |
| Guard 8 exactly one operator | **Built** | `test/smoke.js:603-614` |
| Out of scope: deal object, pipeline | **Contradicted in part** | Proposals is a priced offer with a status lifecycle (`Proposals.jsx:68-73`), no probability or stages |
| Out of scope: isolation framework, row-level ACLs | **Contradicted** | The grant grid is a per-company, per-record-type visibility gate on the operator's own desk |
| Out of scope: a sixteenth nav destination | **Contradicted** | A separate Clients group, backfilled decision 2026-11-28 (`docs/archive/decisions-2026-10-26-to-2026-11-28.md:214-232`) |
| Not in the brief: billable time, included hours, client price shelf, catalog push-down | **Built without a brief question answered** | Section 3; these answer Q3 "yes, partly" |

---

## 6. The seven open questions

**Q1. Does any client require that its data not share an instance with another client's?**
Code assumes **no**: one state object, one localStorage key, one `selfOrgId`
(`store.js:140-160`). If **yes**: separation belongs at hosting (one deployment per client); the
grant grid and the five-company tree would be per deployment, and nothing in the code supports more
than one instance's data.

**Q2. Is the whole atom library the offer, or is some withheld from clients?**
Code assumes **nothing is withheld at the atom**: 0 atoms carry `orgIds`; withholding exists only
as catalog placements (a client tree can hide or override a node, `inheritance.js:11-22`), and the
portal ignores client trees anyway. If **some is withheld**: a grant on atoms and subforms, a
portal that resolves the client's tree, and the variable mechanism — **16 of 31 atoms still
contain "Northwind", 30 times** (measured, unchanged since 08-25).

**Q3. Does an engagement carry money — a rate, a budget, a burn reading?**
Code assumes **partly yes**: chargeable time, included hours on agreements, priced proposals, client
price overrides — and **no rate, no budget, no invoice** (section 3). Time is per ticket, never per
project. If **no**: Proposals, the price shelf and the chargeable flag become removable. If **fully
yes**: a rate (per agreement, person or item), currency beyond `USD`, project-level time, and an
invoice or export record.

**Q4. Does one client ever need two projects under one brief, budget or signer?**
Code assumes **no**: a project carries `orgId` only; there is no engagement, charter or budget
record; a proposal produces a contract, not a project. If **yes**: an engagement record above
projects, and proposals/contracts pointing at it.

**Q5. Do we ship a client-owned derived atom (`derivedFrom`)?**
Code assumes **no** (0 `derivedFrom`). The nearest thing built is the per-client placement override
on catalog rows. If **yes**: `derivedFrom`, the drift reading, and the lineage guard.

**Q6. Are brand and company one axis or two?**
Code assumes **one brand**: no brand field anywhere; one `orgName`; the portal's look comes from the
portal form, chosen by audience, not company. If **two**: a brand field on content and on the
portal, independent of company.

**Q7. When a client relationship ends, what happens?**
Code assumes **nothing is decided**: organizations have no status; delete is refused while any
contact, ticket, agreement, proposal, project, asset or child company names it
(`src/lib/deleteRecord.js:81-92,150-158`); enrolments are not counted. "Stop sharing everything"
sets all four cells to *Not shared* and says "Time already recorded stays; nothing new can be
logged" (`Companies.jsx:717-740`). Contacts can be deprovisioned individually. If the answer is
retain/export/revoke: a lifecycle status on organizations and rules for each of those collections.

---

## 7. Three new questions from 2026-12-12

### (a) Where could a "chargeable" default live?

| Level | What exists today | Evidence |
|---|---|---|
| Company | Nothing; deliberately. `plan` only selects an SLA | `Workspace.jsx:412-418`; `sla.js:27-30` |
| Agreement | The only default source: an active client contract on the day ⇒ chargeable. `includedHoursPerMonth` affects the coverage display only. `type` is ignored | `Workspace.jsx:393-441,495-508` |
| Project | Nothing. No time entries on tasks or projects; no project billing field | measured project/task keys; `Workspace.jsx:1743` |
| Internal vs external work | Operator's own tickets are always *No* by default | `Workspace.jsx:422` |
| Ticket | Claimed in a comment, not built | `Workspace.jsx:2684-2688`; no field |
| Service item | `includedIn` on a client shelf row prices an item at 0 on a proposal; unrelated to time | `Proposals.jsx:1641-1653` |
| Entry | The person decides; reason on others' or old entries | `Workspace.jsx:2706-2790` |
| Setting | None | section 3 |

### (b) Every capability the code hangs on a role (raw material for a permission list)

Hung on role today:
1. Delete a comment — `admin`.
2. Change a person's role (and "use the mapping") — `admin`.
3. Add, edit, reorder, archive a custom field; mark one required — `admin`.
4. Add, rename, delete a choice-list entry — `admin`.
5. Change the ended-agreement retention setting — `admin`.
6. Be assignable (be in `agents`, appear in assignee pickers) — any role except `employee`.
7. Be resolved as a department head approver — `manager`.
8. Be resolved by an "anyone with role X" approval step — the named role.
9. Receive a role from an identity-provider group mapping — any role.

Hung on the signed-in person, not a role: deciding an approval (only resolved approvers, never the
requester); editing another person's time entry without a reason; "mine" lists.

Hung on a company grant, not on a person (switch on): work a ticket, log time on it, link a task,
raise a ticket for a company's contact, open a client project, push a catalog release to a company.

Hung on nothing (everyone can, today): create/edit/delete every record type; change a grant; send
and record a proposal; set a client price; publish a catalog release; edit rules, SLA policies,
approval policies, automations, queues, forms, knowledge, courses; add or delete an identity
provider; read the portal as anyone.

### (c) Per-company configuration: global or per company today

| Setting an MSP expects per client | Today | Evidence |
|---|---|---|
| SLA | **Per plan**, shared by every company on that plan; a ticket may carry a stamped policy | `sla.js:19-36`; measured `slaPolicies` appliesTo = 3 plans + internal |
| Business hours | **Global**, one value, no editor | `seed/index.js:126`; grep no writer |
| Portal look (name, headline, logo) | **Global**: `orgName` one string; portal forms chosen by audience, not company | `Portal.jsx:2001`; measured form keys (no `orgId`) |
| Catalog | **Global tree**; per-company placement overrides via `childNodes` (switch on, operator side only; portal does not read them) | `inheritance.js`; `Portal.jsx:563-572` |
| Prices | **Per company** via the shelf (switch on) — but the portal shows Northwind's list price | `Proposals.jsx:246-262`; `Portal.jsx:2099,3612,4132` |
| Included hours | **Per agreement** (3 seeded; not editable) | `config/sections/assets.js:63` |
| Queues | **Global**, no company field | measured queue keys |
| Rules | **Global**; conditions can test `org.plan`, `requester.vip`, `requester.isExternal`, never a specific company | `src/lib/conditions.js:108-112` |
| Approval policies | **Global**; same condition fields | `approvals.js:13,202` |
| Notification wording | **Global**; rule `notify` actions to an internal user or queue only; no customer-facing notification exists | `src/lib/rules.js:90`; seed `rules.js:141,167,294` |
| Knowledge, courses, certificates | **Global** with `audience`; certificate names say Northwind | measured |
| Custom fields, choice lists | **Global** definitions; values on each record | `fieldDefs`, `settings.lists` |
| Identity provider | **One**, the operator's; "customer directories" shown, not built | `Users.jsx:2602-2633` |
| Retention | **Global** | `Configuration.jsx:153` |
| What we may see (grants) | **Per company** (switch on) | `people.js:281-372` |

---

## 8. Gaps and contradictions nobody asked about (ranked)

1. **Customer and client are one record, and turning the switch on demotes customers.** With
   `?mc=1`, Parkway's tickets go read-only (Tickets at *Read*), agents cannot raise a ticket for
   Parkway's contact (`Workspace.jsx:4210`), and a company made with "Add a company" starts at
   *Not shared* on all four cells (`Companies.jsx:1241-1242`), so **its tickets disappear from the
   desk** until someone stamps a grant. An instance that runs external customer service and an MSP
   at once cannot be configured.
2. **The grant points two ways.** Companies, desk and Projects: what the operator may see of the
   client (`grants.js:7-11`). Estate: what the client may see of its own estate (`estate.js:57-72`,
   `Assets.jsx:1133-1140`). Same cell, two meanings, and the portal — where the second meaning
   would apply — reads neither.
3. **The projects grant applies with the switch off** (`Projects.jsx:1652,3869`).
4. **`?mc=1` is sticky** (persisted by `update`, `store.js:51-55`).
5. **Chargeable time runs in the single-company build** against agreements that build hides
   (`Workspace.jsx:419-441` vs `Assets.jsx:461`), and a proposal-written contract
   (`type: 'service'`, no included hours) makes every later entry for that client chargeable;
   with two contracts in force, the first in the array wins (`Workspace.jsx:395-403`).
6. **The client catalog, client prices, agreements, hours and engagements have no reader on the
   client side** (`Portal.jsx:563-572`). The push-down, release and shelf work is operator-only.
7. **Consent is typed by the operator, and no role guards grants, proposals or prices**
   (section 4).
8. **The UI can break the tree invariant smoke asserts on the seed.** Edit details lets a company
   take any non-descendant parent, including another client (`Companies.jsx:947-971`), while smoke
   asserts depth one only over `buildSeed()` (`test/smoke.js:620-623`). A company's name cannot
   be edited at all (`Companies.jsx:963-998`).
9. **Proposal totals disagree with smoke on annual and quarterly lines** (latent;
   `Proposals.jsx:164-174` vs `test/smoke.js:732-738`), and a runtime line copies the item name
   (`Proposals.jsx:1647`).
10. **Opening Proposals writes state** (`ensureShelf` on mount, `Proposals.jsx:311`), so a look
    at the module changes the persisted demo.
11. **Comments that no longer match the seed.** `companies.js:27-32` says all 52 assets are
    Northwind's; measured 61 assets, 8 client-owned. The time comments claim a ticket override
    that does not exist (`Workspace.jsx:2684-2688`). `settings.mode` is still unread.
12. **`companyHolds` ignores enrolments** (`deleteRecord.js:81-92`): a company whose last
    contact was removed could be deleted with enrolments still pointing at it (not exercised).

---

## Not checked

- No browser was opened; nothing here was clicked. Behaviour is read from code and seed counts.
- Whether a `?card=company:<id>` address opens the company card with the switch off.
- Whether the ticket card links the agreement it names in the Time section.
- Brief guard 6 (portal search scope), stage 0a's seeded `answers`, `assets.locationId` company
  constraint, and the `getState()` conversions.
- Whether the owner answered the 2026-11-28 morning question "a customer ticket still names the
  customer's organisation" (not found in `docs/decisions.md` or the 10-26–11-28 archive by grep).
- Gates other than `bun test/smoke.js`.
