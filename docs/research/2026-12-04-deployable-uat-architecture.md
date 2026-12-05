# A deployable RelayHQ for UAT — what the code allows, three Azure shapes, one recommendation

**2026-12-04.** `plan.md` E18, work item W18.1. Phil wants a version of RelayHQ that he and a small
team can sign in to and use on shared data, hosted in Azure, starting empty, with roles enforced by
the server. The GitHub Pages demo stays as it is. This document says what the current code makes
easy and hard, what is faked today, and which Azure shape to build. It changes no product code.

**Fixed inputs, not reopened here:** a handful of named users on one shared data set; Azure;
real sign-in with Requester, Agent and Administrator enforced by the server from day one; email,
directory sync (SCIM) and file attachments may stay simulated or absent at first; no sample data;
the Pages demo unchanged.

**Method.** Code facts come from the tree at `fad2ab8` and carry `file:line`. Counts were made with
`grep` over `src/` (call sites outside `src/store/store.js` itself) and by importing the modules
under `bun` 1.3.6; the commands are in the appendix. One experiment was run: the app was built
from a scratch copy whose `main.jsx` booted an **empty** store, and 39 module and menu addresses
were loaded in headless Chrome (appendix B). That copy was never committed. Azure prices come from
**Microsoft's Azure Retail Prices API**, queried today, because the pricing pages themselves
(fetched today) render every dollar cell as a `$-` placeholder to a non-browser reader — the
features, free grants and limits on those pages were readable and are cited to them. Each price
names the exact API filter in appendix C. Prices are **US East** (`eastus`), pay-as-you-go,
USD; Static Web Apps has no `eastus` meter, so its price is `eastus2`. Anything not checked says so
where it is used.

---

## 1. What exists

### The store

- **One module, one flat object of collections.** `src/store/store.js:19` holds `state`; `initStore`
  (`:22`) replaces it; `getState` (`:27`) returns it. Views subscribe with `useStore(selector)`
  (`:74`), a `useSyncExternalStore` binding with a shallow-equal cache (`:79-91`).
- **The shape.** `src/store/schema.js:402` lists **41 state keys**: 39 array collections plus
  `currentUser` and `settings` (`emptyState`, `:432-437`, makes every collection `[]`,
  `currentUser` `null` and `settings` `{}`).
- **One write path.** Every write ends in `update(fn)` (`store.js:44-51`): it calls the producer,
  and if the root object changed it stores it, calls `persist()` and notifies listeners.
  `setCollection` (`:54`) wraps `update`; `addTo` (`:163`), `patchIn` (`:168`) and `removeFrom`
  (`:173`) wrap `setCollection`. Writes are **synchronous**: the new state is visible to every
  subscriber before the call returns.
- **Persistence is a debounced `localStorage` blob.** `persist()` (`:126-138`) writes the whole
  state 250 ms after the last change under `relayhq.demo.v1` (`:115`), versioned by
  `SCHEMA_VERSION = 4` (`:121`). On a quota error it sets `persistEnabled = false` (`:135`) and
  carries on silently — durability is lost without the user being told.
- **Boot.** `src/main.jsx:10-11`: `initStore(loadPersisted() || buildSeed())`. `?mc=1|0` then
  writes `settings.multiCompany` through the normal write path (`main.jsx:15-18`).
- **Ids are made in the browser.** `uid(prefix)` (`store.js:238-241`) is time + counter + 4 random
  base-36 characters. Ids carry meaning: a person is a customer contact if their id starts with
  `con-` (`src/lib/identity.js:41-43`).
- **The clock is pinned.** `NOW = 2026-08-16T09:00:00` (`store.js:275`); `nowISO()` (`:280-282`)
  advances from that anchor by time since page load. The comment at `:243-272` explains why: the
  seed's relative dates are authored against it.

### How views read and write it (counted)

| Store call, outside `store.js` | Call sites | Files |
|---|---:|---:|
| `useStore(` — reads | 204 | 24 |
| `getState(` — reads outside React | 23 | 9 |
| `addTo(` | 54 | 16 |
| `patchIn(` | 71 | 17 |
| `removeFrom(` | 22 | 10 |
| `setCollection(` | 12 | 5 |
| `update(` (the store's, not local helpers of the same name) | 9 | 3 (`main.jsx`, `Users.jsx`, `Proposals.jsx`) |
| `uid(` | 92 | 19 |
| `nowISO(` | 81 | 15 |
| `NOW` referenced | 59 | 20 |

**168 write call sites in 20 files**, all of them synchronous and all of them funnelling into the
single `update()` at `store.js:44`. 29 files import the store module. Some writes are whole-state
transforms that touch several collections at once — the identity sync is
`update(s => applySync(s, …).state)` (`src/views/Users.jsx:1659`), and `applySync` writes people,
marks changes taken and writes a sync log (`src/lib/identity.js:292-382`). Some single user actions
are several separate writes: a portal submission is `addTo('tickets', …)`
(`src/views/Portal.jsx:1850`) followed by an approval start and further writes, with no transaction
around them.

### Where business logic runs

All of it runs in the browser. `src/lib/` holds the engines as pure functions; views call them and
write the result.

| Engine | Exports | Imported by | What it decides |
|---|---:|---:|---|
| `approvals.js` (409 lines) | 17 | 7 files | who may approve, stage outcomes, timeouts (`decide`, `canDecide`, `applyTimeout`) |
| `conditions.js` | 17 | 7 | rule/policy condition evaluation |
| `rules.js` | 4 | 2 | `runRules` — called on a real record only at `Portal.jsx:1802` (portal submit); the other caller is the tester (`BusinessRules.jsx:2369`) |
| `identity.js` | 21 | 1 (`Users.jsx`) | sync and CSV-import plans |
| `grants.js`, `tenancy.js`, `inheritance.js`, `pushdown.js`, `estate.js` | — | 1–11 | multi-company visibility and catalog inheritance |
| `search.js` | 6 | 1 | client-side search over loaded state |
| `servicerequest.js`, `sla.js`, `reads.js` | — | 3 each | pricing, ticket numbers, SLA policy, lesson reads |

**Human-readable numbers are allocated in the browser as "highest seen + 1"**: tickets
(`src/lib/servicerequest.js:217-224`, called from `Workspace.jsx:3756`, `:3927`, `Portal.jsx:1744`,
`Assets.jsx:2096`), problems (`Problems.jsx:279`), changes (`src/service/changeRecord.js:21`),
automations (`Automations.jsx:1024`) and proposals (`Proposals.jsx:1547`). Two people creating a
ticket at the same moment will both get the same `TKT-` number.

### The current user and roles

- `currentUser` is a seeded row: Alex Rivera, `role: 'admin'` (`src/store/seed/people.js:118-125`).
  118 references to `currentUser` in 21 files outside the seed. Nothing ever changes it except
  loading a different blob.
- **Four role values, not three**: `PERSON_ROLES = ['admin', 'agent', 'manager', 'employee']`
  (`src/store/seed/identity.js:50`), labelled Administrator / Agent / Manager / Requester
  (`src/views/Users.jsx:103`). `manager` matters to the approval engine: a department-manager
  approver resolves to people with `role === 'manager'` (`src/lib/approvals.js:110`).
- **Roles gate nothing.** No view or engine checks `currentUser.role` before a write; the role is
  displayed (`Users.jsx:784`) and used to resolve approvers (`approvals.js:110`, `:114`).
- **Anyone can act as anyone, by design.** Approvals has an "act as" selector held in module state
  (`Approvals.jsx:649-665`); the deciding identity is `actingId || currentUser?.id || USR.ADMIN`
  (`:820`, `:1419`). The portal reads `?as=<person id>` from the address and files the request as
  that person (`Portal.jsx:1066-1069`); its comment says "There is no auth in this prototype and
  none is wanted" (`:1043`).

### What depends on the seed

- **The app renders with empty collections.** Experiment (appendix B): an empty store (`emptyState()`,
  no user, no settings) and an empty store with one admin and one company were each loaded at 39
  addresses — every module landing and menu, the portal and the styleguide. **39 of 39 rendered in
  both variants** with no error boundary tripped and no `undefined`/`NaN`/`[object Object]` in the
  text. A spot check confirmed the variant really was empty (0 ticket numbers, 0 occurrences of the
  seed company; the desk reads "0 open · 0 breached", the portal "Nothing published yet"). **Not
  tested:** creating, editing or approving anything from empty — only rendering.
- **Views import seed ids as fallbacks.** 15 files outside the seed, besides `main.jsx`, import
  from `src/store/seed/` (`ids.js`, `people.js`, `identity.js` or `work.js`), and seed-id constants are used **116 times in 11 files**
  outside the seed (Approvals 27, Proposals 29, BusinessRules 21, Changes 14, Portal 9,
  Workspace 6, Forms 4, Automations 3, and 1 each in Assets, ServiceCatalog and
  `catalog/atoms.jsx`). On an empty start these point at nothing. The ones that write data:
  - Change approval falls back to a built-in CAB of five seeded people when no policy is configured
    (`Changes.jsx:382-421`, `:424-431`). From empty, every normal change would wait on approvers who
    do not exist, escalating to `USR.ADMIN`, who does not exist either.
  - New records fall back to `Q.GENERAL` when there is no default queue (`BusinessRules.jsx:712`,
    `:897`, `:1135`, `:1936-1939`; `Forms.jsx:690`; `Automations.jsx:281`, `:348`) and to `USR.ADMIN`
    as requester or owner (`Changes.jsx:2828`; `Automations.jsx:1480`; `BusinessRules.jsx:1937`).
    From empty, those are dangling references.
  - The portal's default person is the seeded `USR.SARAH` / `CON.DANA` (`Portal.jsx:1061-1064`).
  - Approvals bootstraps requests from policies whenever the approvals collection is empty
    (`Approvals.jsx:824-834`). With shared data, two browsers opening Approvals at once could both
    bootstrap.
  - `Proposals.jsx:92-105` writes seeded per-company overrides for named seed companies;
    `Workspace.jsx:132-137` names seeded locations.
- **Every gate except `engines.js` is written against the seed.** `test/smoke.js:184` imports
  `buildSeed()` and checks its referential integrity; `test/render-check.js` asserts seed-specific
  text (`'31 atoms'` at `:183`, `'14 synced'` at `:200`) and opens seeded records; `card-check` and
  `nav-check` replay click paths through seeded records in `test/nav/`. They stay valid for the
  demo build and say nothing about an empty one.
- **Seed size**, for the load-everything question below: `buildSeed()` is 729 records in 39
  collections, 629,014 bytes of JSON. A UAT instance starting empty will be far smaller for months.

---

## 2. What is simulated today

| Feature | Where it is faked | What "real" would need | What staying simulated means on shared data |
|---|---|---|---|
| Sign-in and current user | Seeded `CURRENT_USER` (`seed/people.js:118`); no login anywhere | An identity provider and a server that sets the user per request | Not allowed — must be real on day one |
| Roles | Display only (`Users.jsx:103`, `:784`); no write checks anywhere | Server checks on every write | Not allowed — must be real on day one |
| Acting as someone else | Approvals "act as" (`Approvals.jsx:657`, `:820`); portal `?as=` (`Portal.jsx:1066-1069`) | Removed in UAT; the server ignores any client-supplied identity | Must be switched off: any tester could approve as anyone |
| Shared data | `localStorage` blob per browser (`store.js:126-150`) | A database and a sync protocol | Not allowed — the point of E18 |
| Clock | Pinned to 2026-08-16 (`store.js:275`), plus literals at `BusinessRules.jsx:3299`, `Automations.jsx:185`, `:851`, `:1486` | Wall-clock time in UAT | Every UAT record would be stamped August 2026 and SLAs would be measured from then |
| Record numbers | Browser-side max+1 (`servicerequest.js:217`, `Problems.jsx:279`, `changeRecord.js:21`, `Automations.jsx:1024`, `Proposals.jsx:1547`) | Server allocates | Duplicate `TKT-`/`PRB-`/`CHG-` numbers between testers |
| Email / notifications | Rules collect a `notify` action into `outcome.notifications` (`src/lib/rules.js:59`); automations have a `notify` node (`Automations.jsx:1948`). There is no `fetch(` anywhere in `src/` (0 hits) | A mail service (for example Azure Communication Services — not priced here) and a server job | Nobody is told anything. Requesters must check the portal; agents must watch the desk. Testers should be told, or they will log "no email" as a defect |
| Directory sync (SCIM) | `applySync` applies rows already in the `identityChanges` collection; the run is stamped `simulated: true` (`identity.js:382`) and shown as "Applied in this browser" (`Users.jsx:2254`) | A SCIM endpoint or a Microsoft Graph job | From empty there are no pending changes, so a sync does nothing. Recommend hiding the sync action in UAT; people are added by hand or by the CSV import, which is real (`Users.jsx:1426-1430` reads the file locally) |
| File attachments | An attachment field stores the made-up name `screenshot-2026-08-16.png` (`Forms.jsx:1688`); no file is read | Blob storage and an upload endpoint | A tester sees an attachment nobody can open. Recommend hiding attachment fields in UAT, or labelling them "not stored" |
| Automations | Only manual test runs over sample data are recorded (`Automations.jsx:1742-1765`, `mode: 'manual'`); scheduled and event triggers have nothing to run them (`Portal.jsx:1786-1787`) | A server-side worker | Automations can be designed and test-run, never fire on real events |
| Approval timeouts | Applied only when someone presses the sweep button (`Approvals.jsx:908-916`, `:1025`) | A scheduled server job | Overdue approvals sit until a person sweeps |
| Reset | "Reset demo data" deletes the local blob and reloads (`store.js:153-156`; menu at `TopBar.jsx:160`, `Users.jsx:481`) | Removed in UAT | In UAT it would reset nothing on the server and imply it had |

---

## 3. The seam

**The smallest change: keep the store's interface exactly as it is, and put the network inside
`update()`.** Every one of the 168 write call sites already ends in `update(fn)` at `store.js:44`,
and every write replaces changed collections and records with new objects (that is the contract
stated at `store.js:14-16` and what `useStore`'s reference comparison relies on). So `update()` can
compare the old and new state collection by collection, and within a changed collection record by
record, and produce a list of "upsert these records, delete those" — without any of the 20 writing
files changing. Reads keep working because the whole data set is held in memory as today.

What follows from that, concretely:

1. **Load everything, then keep in step.** On sign-in the browser fetches every collection the user
   may see and calls `initStore` with it (replacing `main.jsx:10-11`). At UAT scale this is small —
   the full demo seed is 629 KB (§1) and UAT starts at zero. Other people's changes arrive by
   polling a "changes since" endpoint every 10–15 seconds and whenever the tab regains focus, applied
   with `update`. The 204 `useStore` reads and 23 `getState` reads do not change. Per-collection
   fetching on demand would not work without rewriting reads, because the synchronous `getState()`
   callers (`Portal.jsx:1726`, `Learning.jsx` ×6, `Proposals.jsx` ×6, …) expect the data to be there.
2. **Writes: apply locally as *pending*, confirm or roll back.** The diff from one `update()` call
   goes to the server as one batch, in one database transaction, with each record's version. Until
   the server answers, the change is on screen but marked as saving; any banner that says "Saved",
   "Approved" or "Submitted" waits for the answer. On rejection (no permission, someone else changed
   the record, server unreachable) the browser restores the records it had before, shows a message
   that names what was not saved and why, and does not retry silently. This honours Phil's rule —
   a save never *reports* success before the write lands, and a pending change that fails is
   reversed and announced. Making every write wait for the server instead (pessimistic) would honour
   the rule more literally but means turning 168 synchronous call sites, and the code after each of
   them, into asynchronous code — that is a rewrite, not a seam.
3. **Multi-step actions become one batch.** Because the diff is taken per `update()` call, a portal
   submission that makes four separate calls produces four batches. The fix is small and local:
   wrap such actions in a `transaction(() => { … })` helper that collects the diffs of the calls
   inside it and sends one batch. Portal submit, the identity sync and the CSV import are the first
   three to wrap.
4. **The server owns identity, numbers and time.** It sets `currentUser` from the signed-in session
   and refuses a client write to it; it assigns record numbers on create and returns the canonical
   record, which the browser merges; it stamps `updatedAt`/`updatedBy`.
5. **What cannot go behind the seam:**
   - **Proof that an engine ran correctly.** The server sees results, not intentions. It can check
     *who may write which collection and fields* (a Requester may create a ticket for themselves and
     comment on their own tickets; an Agent may write service records; only an Administrator may
     write rules, policies, automations, users and settings) and narrow things such as "a new
     approval decision must carry the signed-in person as approver". It cannot check that, say, the
     rule pass in `Portal.jsx:1802` was applied faithfully without running the engines on the server
     too. For a small trusted UAT group that is acceptable; for anything beyond it, the engines in
     `src/lib/` are pure functions and can be imported by the server unchanged.
   - **Act-as and `?as=`** must be removed from the UAT build, not enforced.
   - **Edits that mutate in place.** The diff relies on new objects for changed records. Nobody has
     checked all 168 call sites for in-place mutation; a development-mode freeze of the state
     (`Object.freeze`, deep) would make any such site throw, and is listed as a build check (§6, U5).
   - **Concurrent edits to one big record.** A record is the unit of conflict. Comments live inside
     their ticket, and a product's whole catalog tree is one record (the 6 catalog records are
     69 KB). Two agents commenting on one ticket in the same seconds: the second is rejected, rolled
     back and told to retry. Whether that is tolerable in UAT is an open question (§7); the remedy,
     if not, is a server-side merge for append-only lists such as comments.
   - **Settings that are per browser.** `settings.multiCompany` from `?mc=` (`main.jsx:15-18`) must
     stay local; the theme already is (`src/ds/ThemeContext.jsx:10`, `:25`).

**Data model on the server:** one table of documents — collection, id, the record as JSON, a version
number, who and when — mirroring the store's shape, plus a counter table for record numbers and an
append-only audit table of every accepted batch. Normalising into dozens of relational tables would
mean a schema for each of 39 collections before anyone can test anything; the document table can be
normalised later, collection by collection, if UAT proves the product.

---

## 4. Three Azure shapes

All three use **Microsoft Entra ID** for sign-in. What Phil must set up for any of them: an Azure
subscription he owns personally; the Entra tenant that comes with it; one **app registration**
(single-tenant, so only accounts in his tenant — members or invited guests — can sign in:
https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app); the team added to
that tenant as users or as invited guests; and a GitHub-to-Azure trust (a federated credential on an
Entra app, so GitHub Actions deploys without a stored password — standard `azure/login` OIDC; not
re-read today). **Entra ID Free** includes "unlimited SSO" at $0, with an Azure subscription
required (https://www.microsoft.com/en-us/security/business/microsoft-entra-pricing); P1 is
$7.00/user/month and is not needed for this.

Roles in all three live in RelayHQ's own database (the person's `role` field, which the Users module
already edits), not in Entra. The first Administrator is named by an environment setting at deploy
time; everyone else is given a role by that Administrator. Why: it keeps the role in one place the
app already shows, and needs no Entra administration per change.

### Shape A — Static Web Apps + managed Functions + Azure SQL free tier

- **Services.** Azure Static Web Apps, **Standard** plan (custom Entra sign-in is Standard-only:
  https://learn.microsoft.com/en-us/azure/static-web-apps/authentication-custom); its managed Azure
  Functions as the API (https://learn.microsoft.com/en-us/azure/static-web-apps/apis-overview —
  45-second limit per request); Azure SQL Database serverless on the free offer.
- **Sign-in.** Built into Static Web Apps; roles can come from a role function (`rolesSource`,
  marked *preview* on the page above).
- **Data.** Azure SQL. Free offer: "100,000 vCore seconds, 32 GB of data, and 32 GB of backup storage
  free per month", up to 10 free databases per subscription; when used up, either the database
  pauses until next month or it continues and bills
  (https://learn.microsoft.com/en-us/azure/azure-sql/database/free-tier). Static Web Apps' own
  database connections are being retired ("ends November 30, 2025":
  https://learn.microsoft.com/en-us/azure/static-web-apps/database-overview), so the API code would
  talk to SQL itself.
- **Deploy.** The standard Static Web Apps GitHub Action.
- **Backup.** Azure SQL automated backups (retention not checked today).
- **Monthly cost, team of five.**
  - Static Web Apps Standard: **$9.00/app/month** (API, `eastus2`; the pricing page
    https://azure.microsoft.com/en-us/pricing/details/app-service/static/ shows the cell masked).
  - SQL serverless compute beyond the free allowance: **$0.521758 per vCore-hour** (API, `eastus`;
    page: https://azure.microsoft.com/en-us/pricing/details/azure-sql-database/single/).
  - 100,000 vCore-seconds is 27.8 vCore-hours. *Assuming* the database runs at 0.5 vCore whenever
    anyone is using it (minimum not verified today) through 8-hour days on 21 working days, it uses
    84 vCore-hours: 56.2 over the allowance, **≈ $29**. **Total ≈ $9–38/month**, depending on use.
- **Why it is attractive:** cheapest when idle, least infrastructure.

### Shape B — one container on Container Apps + PostgreSQL (recommended)

- **Services.** Azure Container Apps (consumption) running **one Bun server** that serves the built
  app and the API from the same address; Azure Container Registry Basic for the image; Azure Database
  for PostgreSQL flexible server, Burstable **B1ms**; Entra ID Free.
- **Sign-in.** Container Apps' built-in authentication with the Microsoft identity platform. It
  "injects identity information into HTTP request headers" such as `X-MS-CLIENT-PRINCIPAL-ID`
  (https://learn.microsoft.com/en-us/azure/container-apps/authentication). Set to *require*
  sign-in, so no request reaches the app unauthenticated. **Not verified:** that the platform strips
  a forged identity header sent by a caller — this is the first acceptance check of U6 (§6).
- **Data.** PostgreSQL, one document table (§3). Burstable storage starts at 32 GiB
  (https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-compute, which also
  says Burstable is "Not recommended for production workloads" — UAT is not production).
- **Deploy.** A new workflow, `deploy-uat.yml`, run by hand or on a tag: build the UAT image with
  bun, push to the registry, update the container app. `deploy.yml` (the Pages workflow) is not
  touched.
- **Backup and restore.** Automatic: "default backup retention period is seven days … maximum of
  35 days", with point-in-time restore, and backup storage up to 100 % of provisioned storage at no
  extra cost (https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-backup-restore).
  Plus RelayHQ's own export (§6, U7), stored in Blob storage.
- **Monthly cost, team of five.** Page for each service, then the figure from the API:
  - Container Apps (https://azure.microsoft.com/en-us/pricing/details/container-apps/): free grant
    "first 180,000 vCPU-seconds, 360,000 GiB-seconds, and 2 million requests per subscription per
    month" (read on the page). One replica always on at 0.25 vCPU / 0.5 GiB (the smallest size, from
    memory — not verified today) is 657,000 vCPU-s and 1,314,000 GiB-s a month; after the grant,
    477,000 vCPU-s and 954,000 GiB-s. API: vCPU **$0.000024/s active, $0.000003/s idle**; memory
    **$0.000003/GiB-s** active or idle. That is **$4.29** if the replica is idle all month and
    **$14.31** if busy all month; a five-person team sits near the bottom. Scaling to zero is
    possible (https://learn.microsoft.com/en-us/azure/container-apps/scale-app) at the price of a
    start-up delay after quiet periods (delay not measured).
  - Container Registry Basic (https://azure.microsoft.com/en-us/pricing/details/container-registry/):
    **$0.1666/day ≈ $5.07/month**, 10 GB included (page).
  - PostgreSQL B1ms (https://azure.microsoft.com/en-us/pricing/details/postgresql/flexible-server/):
    **$0.017/hour × 730 = $12.41**; storage **$0.115/GB-month × 32 = $3.68**; backup storage
    beyond the free 100 % **$0.095/GB-month** (not expected to apply).
  - Logs: Log Analytics ingestion is **$0 for the first 5 GB**, then $2.30/GB (API); this app will not
    approach 5 GB. Exports in Blob Cool LRS at **$0.0152/GB-month** (API; page
    https://azure.microsoft.com/en-us/pricing/details/storage/blobs/) — cents.
  - **Total ≈ $25–36/month; ≈ $26 in practice.**

### Shape C — App Service + PostgreSQL

- **Services.** Azure App Service, Linux, **Basic B1**, running the same Bun container (App Service
  has no Bun runtime, so it is a custom container from the same registry — not re-checked today);
  PostgreSQL B1ms; Entra ID Free.
- **Sign-in.** App Service's built-in authentication with Entra ID (the same mechanism as B; not
  re-read today).
- **Data, deploy, backup.** As B.
- **Monthly cost.** App Service B1 **$0.017/hour × 730 = $12.41** (API; page
  https://azure.microsoft.com/en-us/pricing/details/app-service/linux/ — B1 is 1 core, 1.75 GB, read
  on the page) + registry $5.07 + PostgreSQL $16.09 = **≈ $33.57/month, flat.**

---

## 5. Recommendation

**Build Shape B: one Bun container on Azure Container Apps, PostgreSQL flexible server B1ms,
Container Apps' built-in Entra ID sign-in, roles held in RelayHQ's own user records.
About $26 a month for five people (at most ≈ $36), with seven to 35 days of point-in-time restore.**

Why B:
- **It keeps bun end to end.** The server is a Bun process, the gates stay `bun test/…`, and it runs
  on this Mac with nothing new installed except a database for local tests.
- **One address for app and API**, so sign-in protects both with one setting and nothing crosses
  origins.
- **A real, always-on database** with backups that are on by default.
- **Cost moves with use**: it can scale to zero between UAT rounds.

Why the others lose:
- **A loses on toolchain and on a hidden bill.** Managed Functions run JavaScript on Node, and this
  machine has no Node (global rule) — local API development would need Node and the Functions tools.
  The SQL free allowance (27.8 vCore-hours) runs out in the third week of normal team use, and then
  the database either pauses for the rest of the month or bills — the same order of cost as B, with
  a cliff in the middle of UAT.
- **C is B without the ability to scale down**: same container, same database, ≈ $8 more a month,
  always on. It is the fallback if Container Apps' sign-in fails the forged-header check.

**Unsure of:** whether Container Apps strips a forged identity header (checked first, in U6); the
smallest container size and the start-up delay after scale-to-zero; whether one-record-per-ticket
conflicts annoy testers who comment on the same ticket at once; and all prices are US East
pay-as-you-go — another region or a currency other than USD will differ.

---

## 6. Order of work

Each item is one builder's work and ends with a check that can be run. **U1, U2 and U3 can start in
parallel.** U4 and U5 need U3. U6 needs U3's image (and Phil's subscription, §7). U7 needs U4.
U8 runs alongside every item. U9 is last.

**U1 — UAT build mode, wall clock, demo-only controls off.** A build setting (`VITE_RELAYHQ_TARGET=uat`)
that boots without `buildSeed`, uses the wall clock for `NOW`/`nowISO` (`store.js:275-282`) and the
four literals (§2), and removes "Reset demo data", the Approvals act-as selector, the portal `?as=`
and `?mc=`. The demo build is unchanged.
**Check:** `VITE_RELAYHQ_TARGET=uat BASE=/ bunx vite build --outDir dist-uat`, then a bun script
finds **zero** seed record ids (for example `tkt-4804`, `usr-sarah`) in `dist-uat/assets/*.js`; and
all seven existing gates still pass on the demo build.

**U2 — Empty start without dangling references.** Remove the seed-id fallbacks listed in §1 (CAB
fallback policy, `Q.GENERAL`, `USR.ADMIN`, the portal default person, Proposals overrides, Workspace
location names) from the UAT path; replace them with an honest empty state ("no queue yet — an
Administrator creates one"); make the Approvals bootstrap (`Approvals.jsx:824-834`) demo-only.
**Check:** a new smoke guard fails if any file outside an explicit demo-only allow-list imports
`src/store/seed/`; and a new `bun test/empty-start.js` creates, from `emptyState()` plus one admin,
a queue, a form, a portal ticket, a change and an approval through the same functions the views
call, then runs smoke's referential-integrity check on the result — zero dangling ids.

**U3 — Server skeleton.** `server/` with `Bun.serve`: serves `dist-uat/`, and `/api/health`,
`/api/me`, `/api/state`, `/api/batch`, `/api/changes?since=`, `/api/export`. PostgreSQL through
Bun's built-in SQL client (`Bun.sql` exists in bun 1.3.6 on this machine; its Postgres behaviour was
not exercised). Document table, counter table, audit table; migrations as plain SQL files. A
`Dockerfile` on the official Bun image.
**Check:** `bun test/server.js` against a local PostgreSQL (Docker is installed here but its daemon
was not running today) — health returns 200 with the database reachable; a batch of three upserts
and one delete round-trips; a stale version is rejected with 409 and nothing in the batch is written.

**U4 — Identity and the Administrator role on the server.** Read the user from the platform's
identity headers (and, in local tests only, from a test header that the server refuses to honour
unless started with a test flag). Unknown signed-in people get a clear "ask an Administrator"
page, not an account. The first Administrator comes from `UAT_FIRST_ADMIN_EMAIL`. Write rules per
role and collection, in one table in code. The three product roles map to `employee` (Requester),
`agent`, `admin`; `manager` is treated as Agent for permissions and keeps its approval meaning (§7).
**Check:** `bun test/server-roles.js`, table-driven — every role × every collection × create /
update / delete gets the expected allow or deny; a non-admin's write to anyone's `role` is refused;
an approval decision whose approver is not the signed-in person is refused; `currentUser` cannot be
written.

**U5 — The browser side of the seam.** `update()` diffs and batches (§3); pending marker; rollback
with a named message; `transaction()` around portal submit, identity sync and CSV import; polling
with focus refresh; server-assigned record numbers merged back; `localStorage` persistence off in
UAT. A deep freeze of state in development.
**Check:** `bun test/sync.js` — two simulated clients create tickets at once and get different
numbers; a refused write leaves the store byte-identical to before and puts the refusal text on
screen (asserted in headless Chrome against a local server that refuses on purpose); the
empty-start render experiment (appendix B) run against the UAT build and a local server — 39 of
39 addresses render.

**U6 — The UAT environment in Azure.** Resource group, PostgreSQL B1ms, registry, Container Apps
environment and app (one replica minimum during UAT), built-in auth with Phil's app registration set
to require sign-in, the GitHub federated credential, and `deploy-uat.yml`.
**Check:** a bun probe script against the deployed address — an unauthenticated request is
redirected to `login.microsoftonline.com`; a request carrying a forged `X-MS-CLIENT-PRINCIPAL-ID`
does **not** come back as that identity; `/api/health` behind sign-in reports the database
reachable; and `git diff main -- .github/workflows/deploy.yml` is empty while the Pages demo still
loads.

**U7 — Export, backup and restore.** `/api/export` (Administrator only) returns every collection with
the schema version; a scheduled workflow stores a nightly export in Blob storage (never in the
repository or a GitHub artifact — this is real team data); `/api/import` loads an export only into an
empty database unless run with an explicit `--discard-existing` flag (a guard in the script, per
Phil's destructive-operations rule). PostgreSQL retention set above the 7-day default.
**Check:** a restore drill script — export, import into a fresh local database, export again; the
two exports are identical per collection (counts and a hash). `az postgres flexible-server show`
reports the chosen backup retention.

**U8 — The gates, extended.** The seven gates in `CLAUDE.md` stay as they are and keep running against
the demo build — they are written against the seed (§1). Add: `bun test/empty-start.js` (U2),
`bun test/server.js` (U3), `bun test/server-roles.js` (U4), `bun test/sync.js` (U5), the UAT bundle
guard (U1), and a post-deploy `bun scripts/uat-probe.js <address>` (U6). CI runs the server tests
against a PostgreSQL service container.
**Check:** `CLAUDE.md` "Verification gates" lists them; CI runs each one; deliberately breaking one
role rule makes `server-roles` fail in CI.

**U9 — First UAT round with real people.** Phil signs in as Administrator, gives two others Agent and
Requester, and they run a written checklist: raise a portal request, work it, approve a change,
publish an article, export the data.
**Check:** the checklist, with each step's result and who ran it, is in the worklog. This one is
judged by people, not code.

---

## 7. Risks and open questions for Phil

**Needed from Phil before U6:**
1. **Which Azure subscription** — it must be one he owns personally, not a client's tenant or
   subscription, and its Entra tenant is where the team's accounts or guest invitations will live.
2. **The address.** The default is a generated `*.azurecontainerapps.io` name. A custom name such as
   `uat.<his domain>` needs the domain and a DNS record he controls (custom-domain certificates on
   Container Apps were not checked today). Sharing that address is a held deliverable under
   `CLAUDE.md` until he says go.
3. **The first users** — names and which of Requester, Agent, Administrator each gets. And: should an
   unknown person in his tenant who signs in be refused (recommended) or become a Requester?
4. **Manager.** The code has a fourth role, `manager`, that the approval engine uses to find a
   department's approver (`approvals.js:110`). Recommended: keep it as an Agent with approval
   duties, not a fourth permission level.
5. **Region.** Prices here are US East.

**Risks in the current code that make this harder than it looks:**
- **The pinned clock** (`store.js:275`, 59 references in 20 files). The comment at `:246-254` warns
  that unpinning wrecks the demo; it must be unpinned for UAT only, by build setting, or UAT records
  are dated August 2026.
- **Seed ids as fallbacks** (116 uses in 11 files). The app *renders* empty (39 of 39), but the
  create paths have not been run from empty, and the CAB fallback would route every change to
  approvers who do not exist.
- **Identity is a choice the client makes** (Approvals act-as, portal `?as=`). These are features of
  the demo and must be removed, not hidden, in UAT.
- **Business logic runs in the browser.** The server can enforce who writes what, not that the rule,
  approval and SLA engines were applied correctly (§3). Fine for a trusted team; not for strangers.
- **Record numbers collide** under two users (five places, §2).
- **Conflicts land on whole records** — two comments on one ticket at the same moment, two editors
  in one product tree.
- **In-place mutation, if any exists, would be invisible to the diff.** Not audited; the deep freeze
  in U5 is how it is found.
- **Precedent for silent failure:** `persist()` already gives up on a quota error without telling
  anyone (`store.js:132-136`). The UAT store must not copy that pattern.
- **Nothing in the gates covers an empty instance today**, and the headless gates assume the seed.
- **The Pages workflow builds two trees** (`/relayhq/` and `/relayhq/v2/`, `.github/workflows/deploy.yml`);
  the UAT workflow must be a separate file so the demo keeps deploying exactly as it does.

---

## Appendix A — how the code counts were made

From the worktree root, with zsh-safe quoting:

```sh
for w in useStore setCollection addTo patchIn removeFrom getState uid nowISO; do
  echo "$w $(grep -rnE "\b$w\(" src --include='*.js' --include='*.jsx' | grep -v '^src/store/store.js' | wc -l) \
    $(grep -rlE "\b$w\(" src --include='*.js' --include='*.jsx' | grep -v '^src/store/store.js' | wc -l)"
done
grep -rnwE NOW src --include='*.js' --include='*.jsx' | grep -v '^src/store/store.js' | wc -l
grep -rnE "\b(USR|ORG|CON|CAT|SVC|LOC|Q|POL|SF|CTR_SOLD)\.[A-Z_0-9]+" src/views src/catalog src/components src/lib src/cards src/service \
  --include='*.js' --include='*.jsx' | awk -F: '{print $1}' | sort | uniq -c
bun -e "import {buildSeed} from './src/store/seed/index.js'; const s=buildSeed(); console.log(JSON.stringify(s).length)"
```

The store's own `update(` calls were separated by hand from local helpers of the same name in
`BusinessRules.jsx` and `Projects.jsx`.

## Appendix B — the empty-start experiment

A scratch copy of the tree (`git archive HEAD`) had `src/main.jsx` changed to boot from
`emptyState()` when the address carried `?empty=0`, or from `emptyState()` plus one admin person and
one company with `?empty=1`. It was built with `bun run build` and served locally; each of these 39
addresses was loaded in headless Chrome with its own profile directory:

`#/ #/workspace #/workspace/tickets #/workspace/all #/workspace/approvals #/workspace/time #/projects
#/changes #/changes/list #/changes/board #/changes/calendar #/problems #/problems/open #/problems/known
#/problems/resolved #/problems/all #/assets #/assets/hardware #/assets/contracts #/catalog
#/catalog/services #/library #/library/knowledge #/library/courses #/library/curricula
#/library/learners #/library/forms #/rules #/rules/queues #/automations #/users #/users/internal
#/users/external #/users/sync #/companies #/proposals #/portal #/portal/support #/design`

A page counted as rendered when the app's ready marker was present, the error boundary's "could not
be shown" panel was absent, and the visible text contained no `undefined`, `NaN` or
`[object Object]`. Result: 39/39 in both variants. Rendering only; no create or edit flow was run.

## Appendix C — price sources

Base: `https://prices.azure.com/api/retail/prices?api-version=2023-01-01-preview&$filter=<filter>`,
queried 2026-12-04. All rows `priceType eq 'Consumption'` (pay-as-you-go), USD.

| Figure | Filter | Row used |
|---|---|---|
| Static Web Apps Standard $9.00/app/month | `contains(productName,'Static Web')` | `eastus2`, Standard, "Standard App", 9, 1/Month |
| Container Apps vCPU / memory / requests | `serviceName eq 'Azure Container Apps' and armRegionName eq 'eastus' and priceType eq 'Consumption'` | "Standard vCPU Active Usage" 0.000024/s; "Standard vCPU Idle Usage" 0.000003/s; "Standard Memory Active Usage" and "Standard Memory Idle Usage" 0.000003/GiB-s; "Standard Requests" 0.40/1M |
| PostgreSQL B1ms $0.017/hour | `serviceName eq 'Azure Database for PostgreSQL' and armRegionName eq 'eastus' and priceType eq 'Consumption' and contains(productName,'Flexible Server Burstable')` | "…Burstable BS Series Compute", B1MS, 0.017, 1 Hour |
| PostgreSQL storage $0.115/GB-month; backup $0.095 | `serviceName eq 'Azure Database for PostgreSQL' and armRegionName eq 'eastus' and priceType eq 'Consumption' and contains(meterName,'Storage')` | "Flex Server Storage", "Storage Data Stored", 0.115; "Flexible Server Backup Storage", "Backup Storage LRS Data Stored", 0.095 |
| App Service B1 Linux $0.017/hour | `serviceName eq 'Azure App Service' and armRegionName eq 'eastus' and priceType eq 'Consumption' and contains(productName,'Linux') and (skuName eq 'B1' or …)` | "Azure App Service Basic Plan - Linux", B1, 0.017, 1 Hour |
| SQL serverless $0.521758/vCore-hour | `serviceName eq 'SQL Database' and armRegionName eq 'eastus' and priceType eq 'Consumption' and contains(productName,'General Purpose - Serverless')` | "General Purpose - Serverless - Compute Gen5", 1 vCore, "vCore", 0.521758, 1 Hour |
| Container Registry Basic $0.1666/day | `serviceName eq 'Container Registry' and armRegionName eq 'eastus' and priceType eq 'Consumption'` | Basic, "Basic Registry Unit", 0.1666, 1/Day |
| Log Analytics first 5 GB $0, then $2.30/GB | `serviceName eq 'Log Analytics' and armRegionName eq 'eastus' and priceType eq 'Consumption'` | "Analytics Logs Data Ingestion", 0 at tier 0; 2.3 from tier 5 |
| Blob Cool LRS $0.0152/GB-month | `serviceName eq 'Storage' and armRegionName eq 'eastus' and priceType eq 'Consumption' and productName eq 'General Block Blob v2' and (skuName eq 'Hot LRS' or skuName eq 'Cool LRS')` | Cool LRS, "Cool LRS Data Stored", 0.0152 |

Monthly figures use 730 hours and 30.42 days. The pricing pages linked in §4 were fetched today for
plan features, free grants and limits; their dollar cells did not render outside a browser, so no
figure in this document was read off those pages except the Entra ID P1 price ($7.00) and the
Container Apps free grant, which did render.
