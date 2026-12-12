# Round six — companies, time, and who may do what

Wording by the lead. The page agent lays this out; it does not rewrite it except to fix a fact
it can show is wrong (and it reports each such fix).

Page title: RelayHQ — round six: companies, time and access
Intro (top of page, short):

> Round five opened three questions that all lead to the same place: how RelayHQ serves a firm
> that works for many companies. This page settles the model before anything is built. Each item
> says what the product does today, what other tools do where that helps, and one recommendation.
> Approve takes the recommendation as written. Change tells me what to do instead. Not now parks
> it. Only item A7 is already built; everything else is a decision.
>
> Where the facts come from: an audit of the code as it stands (every screen and record of the
> switched-off multi-company layer) and a read of other vendors' own documentation. Both are in
> the repository. Second-hand facts are marked.

Each item has these parts, in this order, each with its label:
**Today** / **Elsewhere** (only where given) / **Recommendation** / **What it costs** (only where given).

---

## Section 1 — What a company is

### C1 — One kind of company; no single-company or multi-company mode

**Today.** There are five company records: Northwind (us) and four others. The same four are
"customers" in the build you evaluate and "client companies" when the hidden multi-company layer
is switched on. Nothing on a company says which it is; one global switch decides for all of them.
Turning it on demotes customers: Parkway's tickets become read-only, and a newly added company
starts with nothing shared, so its tickets vanish from the desk. With the switch off there is no
way to add a customer company at all, because the only "Add a company" button is in the hidden
layer.

**Recommendation.** Remove the switch. Companies are always there: a Companies list with the
pop-up card, add, edit and delete, in every build. A company is just a company. What we do for it
is read from what it has with us: its plan or agreement gives the response targets, an agreement
gives covered hours, the settings in section 2 say whether its time is chargeable. One setting in
Administration chooses the word the product uses for them, "Customers" or "Clients". A firm that
supports customers and a firm that manages clients then run the same product with different
agreements, and one firm can do both.

**What it costs.** The standard build gains a Companies entry in the sidebar. The hidden layer's
other parts are settled one by one below (C2, T1 to T5, P1 to P4).

### C2 — Retire the sharing grid

**Today.** In the hidden layer every company has a grid: four kinds of record (tickets, projects,
estate, catalog) by four levels (not shared, count, read, work), each with an "Agreed by"
contact. It is meant to record how much of a client's work we may see. In practice the operator
sets every cell and picks the "Agreed by" name from a dropdown; the client never acts. Nothing
checks who changes it. For estate the same cell is read the opposite way round (what the client
may see). And it only gates our own desk.

**Elsewhere.** The tools read scope access the other way: which of the firm's technicians may see
which clients. HaloPSA and Atera limit a technician to named clients (both second-hand); SuperOps
does it through technician groups. None of the tools read has a grid the client fills in to limit
the firm.

**Recommendation.** Retire the grid. Two simpler things replace what it was reaching for: an
agent can be limited to named companies (A4), and a company's own people see a defined part of
their company's records in the portal (P3). The agreement is the record of what the company
agreed to.

**What it costs.** A built screen goes: the grid on the company card, the readiness strip on the
Companies list, and the "count" and "read" levels on the desk.

### C3 — One instance holds every company

**Today.** All companies live in one set of data. The August brief asked whether any client would
require its data kept apart from other clients'. It was never answered.

**Recommendation.** One instance, many companies, is the product. A client that requires
separation by contract gets its own deployment, which is a hosting choice made when the deployable
version exists. Nothing in the data model is built for it now.

### C4 — A company can be ended

**Today.** A company has no status. It can be deleted only when nothing belongs to it, which for
any real client is never. There is nothing between "active" and "gone".

**Recommendation.** A company is Active or Ended. Ending one: its people can no longer sign in to
the portal or raise requests, no new ticket or time entry can be made for it, its open tickets are
listed for someone to close, and everything already recorded stays readable. Certificates its
people earned stay valid. It can be made Active again. Delete stays as it is, for a company added
by mistake.

### C5 — Companies are one level deep

**Today.** A company can be given a parent, including another client, from Edit details. The
tests assume one level (us, then companies) but the screen allows more.

**Recommendation.** One level for now: every company belongs directly to us. The parent picker
comes off the card. A client's sites are locations, which already exist. Subsidiaries wait for a
client who has them.

---

## Section 2 — Time and money

### T1 — Where "chargeable" is decided

**Today.** One rule decides how a new time entry starts: if the ticket's company has an agreement
in force that day it starts chargeable, otherwise not; our own work never is. The person logging
can flip it. A company, a project or a setting cannot turn it off. Your note on E3 asked for
exactly that.

**Elsewhere.** In the leading tools the agreement does not decide whether work is chargeable. It
decides what chargeable work costs the client (drawn from prepaid hours, or billed). Whether work
is chargeable comes from a default higher up and can be changed on the entry by someone allowed
to. Internal work is kept out by its type, not by a switch on each entry.

**Recommendation.** Four places, the most specific one wins:

1. **Administration:** "Track chargeable time", on or off. Off removes the switch from every
   screen (a firm that only serves its own staff).
2. **The company:** "Work for this company is chargeable", yes or no, on the company card. Work
   for our own company is always no.
3. **The project:** "Chargeable", yes or no, starting from its company's answer. An internal
   project is always no.
4. **The entry:** the switch on the line, starting from the answers above. Changing it on someone
   else's entry or an old one takes a permission (A3) and a reason, as now.

The agreement no longer decides whether; it decides what is covered (T2).

**What it costs.** Rejected: "work types" as Autotask has them, a list every agent picks from on
every entry. It is the market's most common carrier and the heaviest to use.

### T2 — Chargeable and covered are two things

**Today.** An agreement can carry "hours included each month" (three seeded agreements have 10).
The number cannot be edited, it is shown only in the hidden layer, and an entry says only
chargeable or not. If two agreements are in force, the first one found is used.

**Recommendation.** An entry reads one of three ways, worked out, never typed: **Not chargeable**;
**Chargeable, covered by** the named agreement (inside its included hours for the month);
**Chargeable, beyond the agreement**. Included hours are editable on the agreement. When a
company has two agreements in force the entry names which one, starting with the one that includes
hours.

### T3 — Time on project tasks

**Today.** Time is logged on tickets only. A task has an estimate and a typed "hours spent", with
no entries behind it. A consultancy's work is mostly project tasks.

**Recommendation.** The same time entry, on the same one-line control, on a task card. A project
card shows hours logged against the estimate and how much is chargeable. The typed "hours spent"
becomes the total of the entries.

### T4 — Hours, not dollars

**Today.** No rate exists anywhere. Agreements have a total value; proposals price catalog items.
Nothing invoices, and the product says so. The August brief asked whether work carries a rate, a
budget and a burn reading. Not answered.

**Recommendation.** RelayHQ counts hours and says what an agreement covers. It does not price time
and it does not invoice. Each company gets a monthly statement on its card (logged, chargeable,
covered, beyond the agreement) with an export for the accounting tool. Rates and budgets wait
until a real user asks for them.

**What it costs.** A consultancy cannot see dollars burned on a project, only hours against the
estimate.

### T5 — A project is delivered under an agreement

**Today.** A project names its company and nothing else commercial. Accepting a proposal writes an
agreement and stops there. The brief asked whether one client ever needs several projects under
one budget or signer.

**Recommendation.** No separate "engagement" record. A project may name the agreement it is
delivered under, so several projects can sit under one agreement. Accepting a proposal writes the
agreement, as now, and offers to create the project.

---

## Section 3 — Who may do what

### A1 — Agent or Requester is the seat, and only RelayHQ sets it

**Today.** A person has one of four roles: Administrator, Agent, Manager, Requester. Your E4 note:
role should be only Agent or Requester, and permissions are a separate thing.

**Recommendation.** A person is an **Agent** (a paid seat: can open the desk, can be assigned
work) or a **Requester**. That is all "role" means. Today's people carry over: Administrators,
Managers and Agents become Agents; Requesters stay. A company's contacts are always requesters.
Following your E5 ruling, a directory never makes someone an Agent either: a synced person
arrives as a Requester and a person in RelayHQ gives them the seat.

**Elsewhere.** Freshservice's directory connection can set the seat (agent or not); its
documented mapping carries no role. I recommend against even that: a seat opens the desk.

### A2 — Permissions come as named sets

**Today.** "Administrator" is a role, and it guards five things (deleting comments, changing a
role, custom fields, the lists of choices, one retention setting). Everything else, any person can
do: delete records, send proposals, set prices, edit rules, add an identity provider.

**Elsewhere.** Every tool read separates the seat from permissions, and none hands out
permissions one at a time: each gives a person a named bundle. HaloPSA (second-hand) also allows
one-off exceptions on a person; the cost is that they are invisible from the list of bundles, so
checking who can do what means opening every person.

**Recommendation.** A **permission set** is a name and a checklist, defined on a Permissions page
in Administration. An Agent holds one or more sets; what they may do is everything their sets
allow. Sets are given in a pop-up from the person card. There are no one-off permissions on a
person: someone who needs an exception gets a set made for it, so the Permissions page always
shows the whole truth.

### A3 — The starting permissions and the three starting sets

**Today.** The audit listed everything the code lets a signed-in person do. This list groups it.

**Recommendation.** Sixteen permissions, in plain words:

| Permission | Agent | Team lead | Administrator |
|---|---|---|---|
| Work tickets, tasks and projects | yes | yes | yes |
| Log time | yes | yes | yes |
| Change other people's time and its chargeable switch | | yes | yes |
| Write and publish knowledge and courses | | yes | yes |
| Manage assets and agreements | | yes | yes |
| Manage companies and contacts | | yes | yes |
| Send proposals and set client prices | | yes | yes |
| Delete comments | | yes | yes |
| Delete records | | | yes |
| Manage the catalog and request forms | | | yes |
| Manage rules, response targets and approval policies | | | yes |
| Manage automations | | | yes |
| Manage fields and lists of choices | | | yes |
| Manage portals | | | yes |
| Manage people, seats and identity providers | | | yes |
| Manage permission sets and give them to people | | | yes |

Three sets ship: **Agent**, **Team lead**, **Administrator**. You can add sets; the Administrator
set cannot be edited or deleted. Use Change to move a row or name a permission I missed.

### A4 — An agent can be limited to named companies

**Today.** No agent can be limited to some companies. Every agent sees every company's records.

**Elsewhere.** HaloPSA and Atera (both second-hand) limit a technician to named clients; SuperOps
and Zendesk do it through groups.

**Recommendation.** In the same pop-up as the sets: "All companies" or a list of named ones. A
limited agent sees our own records and those companies' records only: on the desk, in search, in
projects, assets, agreements and time. This replaces what the sharing grid was for (C2).

**What it costs.** In the demo this is a rule about what the screen shows. It becomes a real
barrier only when a server enforces it, which is already a work item for the deployable version.

### A5 — Guarding the Administrator set

**Today.** An Administrator can change anyone's role, including their own, and nothing stops the
last Administrator from being removed.

**Elsewhere.** Zendesk: staff who manage team members still cannot promote anyone to admin or
change their own role. ServiceNow: its top security role must be raised each session and can only
be given by someone who holds it.

**Recommendation.** Only a holder of the Administrator set gives or removes sets. Nobody changes
their own. The last Administrator cannot lose the set. Every change is written to a log on the
Permissions page: who, to whom, what, when.

### A6 — A department's head is named on the department

**Today.** An approval step can go to the "department head", which the code works out as anyone
in that department whose role is Manager. With roles reduced to Agent and Requester there is no
Manager to find.

**Recommendation.** Each department names its head (a person), on the department list you
approved in round five. The approval step reads that. An approval step that today goes to "anyone
with role X" goes to "anyone holding set X" instead.

### A7 — Built: a directory never sets a role (your E5)

Picture pairs: identity provider card before and after; person card before and after.
(`E5-idp-before.png`, `E5-idp-after.png`, `E5-person-before.png`, `E5-person-after.png` from
`/private/tmp/claude-501/s/096756303256/scratchpad/r5-roles/shots/`.)

**Before.** An identity provider carried a table mapping directory groups to roles and a default
role; a sync re-applied roles through it.

**After.** The mapping and the default role are gone from the provider, the code and the sample
data. A sync never changes a role, whatever groups it carries. A person a sync creates arrives as
a Requester. A sync still updates name, department and manager, and still deactivates someone the
directory removed. An Administrator changes a role on the person card; that change is logged.

**Elsewhere.** Okta and Microsoft apply the same rule to their own administrator roles, and the
attack you described is a catalogued technique (MITRE ATT&CK T1098). The cost: "roles from
directory groups" is a line on some enterprise checklists (second-hand), and Zendesk, Atlassian and ServiceNow
offer it. Creating, updating and deactivating people from the directory, which stays, is the
minimum those checklists ask.

**Recommendation.** Approve as built. (The lead fills in the checks line from the gate files.)

### A8 — See the demo as someone else

**Today.** The demo has one signed-in person, an Administrator, and no way to be anyone else. So
no permission can be shown working: there is nobody to be refused.

**Recommendation.** In the demo only, a "Signed in as" picker in the top bar, like the one the
portal already has. Pick an Agent with a plain set and the buttons they may not use are gone.
Real sign-in arrives with the deployable version and the picker goes away there.

---

## Section 4 — What a company can have of its own

### P1 — What is set per company and what stays global

**Today.** Almost everything is global. Response targets come from the company's plan
(Enterprise, Business, Starter), shared by every company on that plan. Business hours are one
value with no screen to edit them. Queues, rules and approval policies are global, and a rule can
test a company's plan but not a named company.

**Elsewhere.** The common shape: definitions are global and the client carries the exceptions.
Freshservice's MSP mode and SuperOps both apply a client's own business hours and response
targets first, then the global ones.

**Recommendation.**

| | Per company | Global |
|---|---|---|
| Response targets | An agreement may name its own policy; otherwise the plan's | The policies themselves |
| Business hours | A company may set its own; otherwise ours | Ours, with a screen to edit them |
| Chargeable, covered hours | Yes (T1, T2) | The on/off setting |
| Prices and what is offered | Yes, as built in Proposals | The catalog |
| Portal look | Yes (P2) | The default portal |
| Queues, rules, approval policies | No. Rules and policies gain "company is…" as a condition | Yes |
| Fields, lists, permission sets | No | Yes |

### P2 — A portal can belong to named companies

**Today.** A portal's look (name, headline, picture, logo) is chosen by audience: staff or
customers. Round four proposes "New portal". Nothing ties a portal to a company.

**Elsewhere.** Freshservice's MSP mode gives each client a portal with its own branding and
address.

**Recommendation.** A portal may name the companies it is for. Their people land on it; everyone
else gets the default. Same requests, same catalog rules; only the look and the company's own
offers differ.

### P3 — What a company's own people see

**Today.** Every contact of a company sees every request from that company, not only their own.
None of them sees the company's agreement, hours or proposals; the assets we manage for it appear only as choices when they raise a request. Proposals are
"accepted" by us on the client's behalf.

**Recommendation.** Two kinds of contact. A **contact** sees their own requests. A **company
administrator** (a switch on the contact card) sees all of the company's requests and, in a
"Your company" page of the portal, its agreements with hours left this month, the assets we
manage for it, and proposals waiting for an answer, which they accept or decline themselves. That
acceptance is the consent the sharing grid was pretending to record.

**What it costs.** Contacts who see colleagues' requests today stop seeing them unless made a
company administrator.

### P4 — One shared library, with limits and placeholders

**Today.** Every article and course is shared with every company; none can be limited to one.
Sixteen of the 31 sample articles have "Northwind" written into the text. The portal tells a
customer how many "other people" found an article helpful, counted across all companies. The
brief asked whether some content is withheld from some clients. Not answered.

**Recommendation.** The library stays one library; an article is never copied per client. Three
additions: an article or course can be **limited to named companies** (default: everyone);
a **placeholder** for the company's name and similar facts, filled in when shown, so one article
reads correctly for every client; and a **company document** (a client's own runbook or network
notes) is its own record on the company card, never an article. The "found this helpful" count is
shown per company or not at all.

---

## Section 5 — Repairs, what stays out, and the order

### O1 — Repairs the audit found

**Today.** Faults that are wrong whatever you decide above:

- A company's name cannot be edited.
- A proposal's stored totals are wrong for quarterly and yearly lines (no sample proposal has one,
  so nothing shows it yet).
- Opening the Proposals page writes to the saved data.
- A company with enrollments but no contacts could be deleted, leaving the enrollments pointing
  at nothing.
- One visit with the hidden layer's address switch leaves it on for every later visit in that
  browser.
- Two code comments describe behavior that does not exist.

**Recommendation.** Fix all six. No design question in any of them.

### O2 — What stays out for now

**Recommendation.** Not built, and not designed, until a real user needs it:

- Invoices, rates, budgets (T4).
- A sales pipeline: stages, probability, forecast. A proposal's draft, sent, accepted or declined
  is all there is.
- A client's own rewritten copy of one of our articles. Placeholders and per-company limits come
  first (P4).
- Brands as something separate from companies. One brand, ours, with portals per company (P2).
- The client-brief screen from August (charters and epics).
- Client directories: syncing a client's own staff from the client's identity provider.

Use Change to pull any of these in.

### O3 — The order, and which story the demo tells first

**Recommendation.** After the approved rounds are merged:

1. **Access:** seat, permission sets, the Permissions page, the pop-up, the guard rules, "Signed
   in as" (A1 to A8, except A4).
2. **Companies:** always present, the switch and the grid retired, ended companies, agents
   limited to companies (C1 to C5, A4).
3. **Time:** the four places chargeable is decided, covered hours, time on tasks, the monthly
   statement (T1 to T5).
4. **Per company:** response targets and hours, portals, the company administrator's page
   (P1 to P3).
5. **Library:** limits and placeholders (P4).

Each step is built on its own branch and shown to you on a page before it merges, as now. The
demo tells the managed service provider story first (steps 1 to 4 complete it); the consultancy
story needs step 3's time on tasks and reads well after it.
