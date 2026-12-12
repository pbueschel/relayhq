# MSP billing and access: billable time, paid seat versus permissions, and directory-assigned access

**2026-12-12. Work item W20.2.** Phil raised three questions on 2026-12-12 while reopening multi-company
mode (E20): where "billable" is decided for a time entry, how a paid agent seat is kept apart from what
the person may do, and whether a directory may assign access. This synthesis reads the vendors' own
documentation on each. It does not recommend what to build beyond naming the common pattern; the lead
writes the recommendation. It does not redo `docs/research/2026-08-25-crm-client-space-multi-company.md`
("Prior art", line 692 onward), which already established Autotask's company constraints, Freshservice
workspaces, ServiceNow domain separation grades and Zendesk brands.

**Confidence markers** follow that document's convention. **Verified** = read on the vendor's own
documentation page this session. Pages were opened through a fetching agent that returned short
verbatim extracts; where that agent said part of a page came back summarized rather than verbatim,
nothing from that part is marked Verified. **Reported** = a third-party source (an integrator's docs, a
search-result extract of the vendor page that could not itself be opened, a researcher's write-up).
**Unverified** = named, not checked. **No negative claim about a product ("X cannot…") is marked
Verified**; where a page did not mention something, the text says "not documented on the pages read".

---

## Findings

1. **Billable is a property of the kind of work, defaulted onto the entry and overridable on the entry
   under a named permission.** Autotask's work type "can make time entries billable or non-billable",
   time with no work type "will be treated as Billable", and the entry's own Non-Billable box "will
   override all defaults" for users holding "Can modify Non-Billable setting". *(Verified, Autotask
   Work Types and Add Time Entry.)* Syncro, Teamwork, Kantata and SuperOps follow the same shape with
   different default carriers.
2. **The contract does not decide whether work is billable; it decides what billable work costs the
   client.** In Autotask, billable labor is debited from a block or retainer at Approve and Post, while
   "Non-billable labor will not be deducted from a block, or billed as overage." *(Verified.)* So
   "billable but covered" and "non-billable but tracked" are two different states in the leading PSA.
3. **Non-billable comes in two kinds: hidden, and shown on the invoice as "No charge".** Autotask
   offers "Non-Billable - Do not show on invoice" and "Non-Billable - Show on invoice as 'No charge'"
   *(Verified)*; ConnectWise's equivalent is Do Not Bill versus No Charge *(Reported)*.
4. **Internal work is kept out of billing by type, not by switch.** Autotask's internal time codes are
   "never billable" and "cannot be used on tasks, tickets, or issues" *(Verified)*; Kantata has
   "non-financial projects" *(Verified)*; Harvest has a Non-Billable project type *(Reported)*.
5. **Every product separates the paid seat from the permissions, but almost none assigns permissions
   one by one; they assign a named bundle.** Autotask: "The license type is the basis of all security
   levels" and the security level "controls their access to features and data" *(Verified)*. Zendesk,
   Freshservice, SuperOps, Atera and ServiceNow all hang permissions on roles.
6. **HaloPSA is the closest to Phil's model; SuperOps and Atera are the furthest.** Halo lets a
   permission set on the agent override the one inherited from a role, and restricts each agent to named
   clients and ticket types *(Reported)*. SuperOps allows "only one role" per user and an uneditable MSP
   Admin *(Verified)*; Atera ships two fixed presets *(Reported)*.
7. **Client-scoped access for internal staff is documented in Halo, Atera, SuperOps (via groups) and
   Zendesk (via groups or organizations); Autotask documents it only for co-managed client users.**
   Autotask: "Co-managed security levels limit user access to only specific named organizations."
   *(Verified.)*
8. **"Administrator" is a role in every product read, never a separate licence, and the most careful
   vendors make the top role hard to hand out.** ServiceNow's security_admin must be elevated each
   session and "A user with only the admin role cannot grant the security_admin role" *(Verified)*;
   Zendesk agents "can't promote users to the admin or billing admin roles" *(Verified)*.
9. **Directory-assigned roles are common, including admin.** Zendesk's SAML `role` attribute "Sets or
   updates the user's role on each sign-in", with admin an allowed value *(Verified)*; Atlassian syncs
   IdP groups "to configure app access, admin privileges" *(Verified)*.
10. **The vendors that own identity refuse it for their own admin roles.** Okta: administrators "cannot
    provision or manage Okta administrator roles directly through" SCIM attributes "due to security
    boundaries that prevent privilege escalation" *(Verified, Okta staff answer)*. Microsoft makes
    role-assignable groups static, owner-controlled, and recommends approval for eligible members
    *(Verified)*. Atlassian blocklists `org-admins` and `site-admins` from sync *(Verified)*.
11. **Phil's scenario is a catalogued attacker technique.** MITRE ATT&CK records Scattered Spider having
    "added accounts to the ESX Admins group to grant them full admin rights in vSphere", and LAPSUS$
    adding "the global admin role to accounts they have created" *(Verified, MITRE)*. Okta's 2023
    advisory: compromised Super Administrator accounts "were used to assign higher privileges to other
    accounts" *(Verified)*.
12. **The cost of Phil's ruling is one "Strong" checklist item, not a "Minimum" one.** An enterprise
    readiness checklist marks SCIM Users and deactivation as Minimum and "Roles assignable from IdP
    groups" as Strong *(Reported)*. Keeping SCIM for create, update and deactivate while refusing role
    assignment keeps the minimum bar; the missing item is the one Okta and Microsoft themselves fence.

---

## Q1. Where is "billable" decided for a time entry?

### Precedence chain, one line per product

| Product | Chain (strongest last) | Confidence |
|---|---|---|
| **Autotask** | work type default (none = billable) → entry's Non-Billable box, under "Can modify Non-Billable setting" → contract decides the effect (block/retainer debit, exclusion swap) → work type changeable at Approve and Post | Verified |
| **ConnectWise PSA** | work type setup table "Bill Time" → company-level work type → agreement-level work type (incl. "No Default") → time entry; agreement applied on save decides coverage | Reported |
| **HaloPSA** | billing rules read "in Sequence Order" route time to a contract or "Don't Invoice", else pay-as-you-go; charge type sets the rate; contract hours per period absorb time until exhausted, then overage bills | Reported |
| **Syncro** | account ticket-timer default (billable or non-billable) → contract makes named labor rates non-billable → per-line toggle under "Toggle Timer Entry Billable State" | Verified |
| **SuperOps** | default service item (Settings › Contracts and Billing › Time Tracking) → technician marks the worklog billable → contract rules decide coverage (only worklogs after activation) | Verified (precedence between the three not documented) |
| **Freshservice (MSP)** | a Billable checkbox on the entry; no per-client or per-contract default documented on the pages read | Verified positive only |
| **Teamwork** | project default → task-list override → individual log; defaults not applied to Desktop Timer or email | Verified |
| **Harvest** | project type (Non-Billable project makes every task non-billable) → task's Billable box per project → task default under Manage › Tasks | Reported (pages 403) |
| **Kantata** | billable or non-billable "for tasks and projects"; billing mode per task (Time & Materials or Fixed Fee); bill rate per user, overridden per project and per time entry | Verified (glossary) |

### Per product

**Autotask (Datto PSA)** *(Verified unless marked).* The work type is the main switch: work types "can
make time entries billable or non-billable, and determine if non-billable time entries are displayed on
invoices", with the options "Non-Billable - Do not show on invoice" and "Non-Billable - Show on invoice
as 'No charge'". "Time entries with no associated work type will be treated as Billable." The entry can
override: the Non-Billable box "will override all defaults", and changing the work type on an entry
"applies to this time entry only". Two named permissions govern this: "Can modify Non-Billable setting
on [entity] time entries" and "Can modify Show on Invoice setting on [entity] time entries". Rates sit
beside, not inside, billability: "Custom rates will override both role rates and contract rates." The
role sets the rate; the pages read do not say the role changes billability (a consultant's blog says a
role can be non-billable — *Reported*, Giant Rocketship).

Contracts change what billable means, per contract type (TimeMoneyContracts): No Contract — "Items will
be billable unless a non-billable work type is assigned"; Time and Materials bills like No Contract with
contract-level role rates; Block Hour — "A block is debited when the labor item is approved and posted";
Retainer — "A retainer purchase is debited when the labor item is approved and posted"; Per Ticket — the
ticket is deducted "when it is marked complete"; Recurring Service and Fixed Price — labor "will go
through the Approve and Post process", and on fixed-price and recurring contracts Show on Invoice is
"cleared and disabled". The billable flag "determines whether the labor entry will be deducted from a
block hour contract." **This is the clearest statement in the market that "billable" and "covered" are
separate axes.**

Exclusions: a contract can "exclude individual roles, work types, and sub-issues"; an exclusion contract
"will automatically substitute for the original contract when a user is saving a time entry"; without
one "the time entry will have its associated contract value cleared" and bills at "Admin role rates and
work type multipliers". The user sees a warning and can continue or cancel. The default contract on an
entry "Defaults to the ticket's contract, even if it is inactive." Changing an exclusion does not affect
entries already recorded *(Reported, search extract)*.

Internal work: "Internal time is never billable" and "Internal time cannot be used on tasks, tickets, or
issues." Internal work is a separate code type, not a non-billable client entry.

After the fact: users with the right permissions can "select a different work type when approving and
posting". Entries move "to Contracts for financial approval and billing." Whether the billable flag or
hours can be edited inside Approve and Post was not stated on the pages read. No reason field is
documented.

**ConnectWise PSA** *(all Reported — `docs.connectwise.com` redirects to a login page, as it did on
2026-08-25).* A work type's "Bill Time" is Billable, Do Not Bill, No Charge, or (on company and
agreement tabs) No Default. Do Not Bill "will not be billed, and will not show on the ConnectWise
invoice"; No Charge "will not be billed, and will show on the ConnectWise invoice" (ceojuice, from search
extract). Company-level work type rates "override the default rate defined in the Work Type Setup
Table"; the agreement tab can "override the rates and billing rules" for that agreement (BetterInvoice).
When an agreement applies, its settings are checked on save to decide covered versus billable, and
coverage requires the entry to be Billable (search extracts). An integrator's guidance: "If coverage is
unknown, ask — do not default silently to billable or non-billable" (Thread). Who may change the flag
afterwards: not found.

**HaloPSA** *(Reported — every `halopsa.com/guides` URL now 301s to `usehalo.com` and 404s; mirrors
returned "Guide not found").* From search extracts of Halo's own guides: billable time is tracked on
actions via the "Charge Type" field; "Hours per Period is the number of billable hours included in the
contract"; time "can be assigned to a contract but not be part of the included hours so that it can be
invoiced"; when hours are exceeded, time "will be billed"; a fixed agreement can roll unused hours over;
billing rules "are read by the system in Sequence Order" and can send time to "Don't Invoice"
(usehalo.com/guides/1967, partly summarized by the fetcher); agreement multipliers let one hour of
on-site work deduct two. Halo is the outlier: billability is **routed by ordered rules**, not defaulted
from a work type.

**Syncro** *(Verified; docs now served from `docs.syncrosecure.com`).* Account settings "Ticket Timer -
Charge Billable Time by Default" and "Ticket Timer - Time is Non-Billable by Default". "Labor Rates that
should be Non-Billable by default can be specified in an Organization's contract." Per line: "you can
also adjust this toggle to Non-Billable" with "appropriate permissions" — the permission is "Ticket Timer
Log - Toggle Timer Entry Billable State". Non-billable time stays reportable ("Ticket Time By Customer"
and others). Prepay: if labor "exceeds the prepaid hours, Syncro bills the remaining labor hours at the
Organization's standard rate (or what's in their Contract…)". A search extract called non-billable labor
"Early Access"; the pages opened today do not say so.

**SuperOps** *(Verified).* The technician marks billability: "Mark the service item as Billable by
clicking on the billable icon"; manual entries can be marked "billable or after-hours"; a default
service item is set under Settings › Contracts and Billing › Time Tracking; billable worklogs go to an
invoice audit queue. Contracts apply through rules, "clients can be associated with multiple packages or
contracts at the same time", and "Only worklogs added after the contract becomes active are covered."
Precedence among default item, technician choice and contract, and who may change billability later:
not documented on the pages read.

**Freshservice** *(Verified positives).* "Check the box against Billable to log this entry as billable
in your timesheet reports." The MSP time-entry field manager lets an admin edit default fields. No
per-client or per-contract billable default appears on the pages read; a community idea asks for
per-client billable rates (*Reported*). Freshservice is the thinnest billing model in the set.

**Teamwork** *(Verified).* "Choose a default preference (billable or non-billable) for time logged to a
project and its tasks"; "Time logged to the project, or tasks on the project, inherit the project's
default setting"; a task list can "override the project's default billable setting"; you can "change the
individual time log's billable status". "Site admins and project admins can manage a project's default
setting". Advice: "Keep non-billable work in dedicated task lists".

**Harvest** *(Reported — help center returns 403).* Tasks on a Non-Billable project are non-billable;
on a billable project a task's Billable box can be unchecked; tasks can be non-billable for all projects
by default under Manage › Tasks; over-budget hours can be tracked as non-billable.

**Kantata** *(Verified, glossary).* "You can determine whether time is billable or non-billable for tasks
and projects." Non-billable time "accounts for work a company wishes to track but does not yield direct
revenue". Billing mode is set per task: Time & Materials ("total hours worked multiplied by the bill
rate") or Fixed Fee ("one fixed amount regardless of the resources and costs incurred"). Bill rates are
"set per user at the account level and can be overridden on a project-by-project basis" and "can be
modified on individual time entries". "Non-financial projects" are a permissioned project type.

### The common pattern and the outliers

- **Common pattern.** A default comes from the *kind of work* (work type, labor rate, service item, task
  or task list, project type) and lands on the entry; the entry can be overridden by someone holding a
  named permission; the *agreement* then decides whether billable work is invoiced, absorbed by a
  prepaid block or retainer, or covered by a fixed fee. Billable and covered are separate axes.
- **Turning billing off.** For internal work: a separate code or project type (Autotask internal time,
  Kantata non-financial projects, Harvest Non-Billable projects). For a whole client: no product read
  has a single "this client is not billed" switch; the documented routes are a contract whose labor is
  non-billable by default (Syncro), a "Don't Invoice" billing rule (Halo, *Reported*), or a fixed-price
  or recurring contract on which labor shows nothing on the invoice (Autotask).
- **After the fact.** Changing the flag is permission-gated in Autotask and Syncro, and a second look
  happens at Autotask's Approve and Post. **No product read requires a reason** for changing it; that is
  a positive statement about the pages read, not a market claim.
- **Outliers.** HaloPSA routes billability by ordered rules. Teamwork defaults by project. SuperOps and
  Freshservice leave it largely to the technician at entry.

---

## Q2. A paid seat versus what the person may do

### Comparison

| Product | What makes an agent (the seat) | Where permissions live | Per-person exceptions | Client scope for internal staff | "Administrator" is | Default sets |
|---|---|---|---|---|---|---|
| **Autotask** | license type ("the basis of all security levels"; used for billing) | security level; system levels locked, copy then edit | a few per-resource grants (outsourcing, protected UDFs, integrations) | documented only for co-managed client users ("specific named organizations") | a security level (System Administrator; Full Access as backup) with ~28 admin categories | 14 system levels |
| **ConnectWise** | member license; API members use none | security roles, Add/Edit/Delete/Inquire per module at All / My / None | not found | not found | a role ("Admin") | not read |
| **HaloPSA** | named agent license | roles | **yes — agent-level setting overrides the role** | **yes — per-agent client and ticket-type restrictions** | a role (Administrator) | Standard User, Administrator |
| **Zendesk** | team member vs end user; light agent and contributor are lesser seats | role; custom roles on Enterprise, up to 197 | no | yes — tickets "Within their groups", "Requested by end users in their organizations" | a role (Admin, plus Billing admin) | Advisor, Staff, Team lead |
| **Freshservice MSP** | full-time agent licence; occasional agent "day pass" | admin roles and agent roles (split since 2023); multiple roles, broadest wins | no | via groups and workspaces; client-scoped agent access not documented on pages read | admin roles; Account Admin manages clients, not tickets | IT Supervisor, IT Agent |
| **Jira SM** | JSM product access (licence) plus the project's agent role | permission scheme mapping permissions to roles, groups, users | via scheme (users can be named) | per project | separate grants: org admin, site admin, app admin, user access admin | — |
| **ServiceNow** | licence follows roles (e.g. approver_user needs an Approver licence) | roles | no | domain separation (see 2026-08-25 brief) | role (admin); security_admin elevated per session | admin, itil, itil_admin … |
| **SuperOps** | technician seat; requesters free-side | one role per technician | no | via technician groups ("Group tickets") | role (MSP Admin, uneditable) | MSP Admin, Client Manager, Technician |
| **Atera** | technician seat; end users free | roles | no | custom role limited to specified customers | role (Admin, unrestricted, unmodifiable) | Beginner, Admin |

Confidence: Autotask, Zendesk, Freshservice, SuperOps, ServiceNow roles and elevation, Atlassian admin
roles — **Verified**. HaloPSA, ConnectWise, Atera, JSM licensing and permission schemes — **Reported**.

### Per product

**Autotask** *(Verified).* "The license type is the basis of all security levels" and "Kaseya uses
license types for billing purposes." Each resource "is assigned a security level… that controls their
access to features and data." "System security levels are not editable, but you can make copies and
edit them." The system levels: System Administrator, Full Access (a backup level, not for everyday
resources), API User, API User Can't Read Costs, Manager, Project Manager, Service Desk User, Sales and
Private CRM, Team Member, Minimal Access, Contractor, Co-managed Help Desk, Time and Attendance,
Dashboard User. Admin rights are a set of categories inside the level (Organization settings,
Resources/Users (HR), Service Desk, Contracts & Un-Posting, Client Portal & Taskfire and some two dozen
more). A few grants are per person: outsourcing "assigned to individual users at the resource level";
protected UDFs — "Access is granted separately by resource." Assigning levels needs admin permission on
Resources/Users (HR). Client scope: "Co-managed security levels limit user access to only specific
named organizations"; no per-client restriction for the MSP's own staff appears on the pages read.

**ConnectWise PSA** *(Reported).* Integrators describe security roles with per-module Add, Edit, Delete
and Inquire levels set to All, My or None, and recommend a dedicated role rather than Admin for API
members; API members "do not use a Manage User License" (Acronis, N-able, Hatz).

**HaloPSA** *(Reported, Halo guide extracts).* "The selected Role will set the permissions for the
Agent." "Inherited permissions (those from a role) [have] a lower priority than those directly changed
in the agent configuration." "The highest granted permission for each node will be applied if multiple
roles are combined." Per agent: "Ticket type restrictions are the only ticket types accessible to the
agent; if none are selected then all are accessible, similarly with the client restrictions." Client
restrictions also scope search and related records. Reporting access is a role setting.

**Zendesk** *(Verified).* "A team member is anyone you add to a Zendesk account who is not an end user."
Support roles: Admin, Agent, Light agent, Contributor, custom roles (Enterprise; up to 197). System
custom roles: Advisor ("manage the workflow and configure your Zendesk"), Staff ("primary role is to
solve tickets"), Team lead ("greater access… than staff agents"). Ticket access options include "Within
their groups" and "Requested by end users in their organizations". Assignment: agents with "Create,
edit, delete team members, and reassign roles" still "can't promote users to the admin or billing admin
roles" and "can't modify their own role assignments"; the "Create, edit, and delete roles" permission
"Does not give permission to assign roles to other agents".

**Freshservice MSP** *(Verified).* Full-time agents require "an IT agent license"; occasional agents
need "a day pass for each day the agent login". Roles split into admin roles ("permissions needed to
modify configurations within the admin section") and agent roles; mixed custom roles were split into
"(Agent)" and "(Admin)" copies in 2023. Built-in MSP agent roles: IT Supervisor ("all non-admin service
desk operations including reporting") and IT Agent ("all non-admin actions except reporting"). Account
Admin "Can view and manage clients and set up configurations such as SLAs, workflows" and does not see
client tickets. Multiple roles: "access level will be based on the role that grants the most extensive
permissions." "Agents can belong only to the MSP organization."

**ServiceNow** *(Verified).* admin: "access to all system features, functions, and data"; itil: "standard
actions for an ITIL helpdesk technician"; itil_admin for team leads. "approver_user… requires an Approver
license"; approval_admin "requires a Fulfiller license". "In the base system, the security_admin role is
the only role that has elevated privileges", one "must manually elevate", and it "lasts only for the
duration of your user session". "A user with only the admin role cannot grant the security_admin role to
other users."

**Atlassian / Jira SM** *(admin roles Verified; agent licensing Reported).* "Organization admin is the
highest admin role"; "Only an organization admin can make another user an app admin for Jira apps";
"Admin roles don't always give access to apps automatically." Agents need both "the Agent role and
product access" (Atlassian docs via search extract; the page body did not load); customers are free and
unlimited (Atlassian FAQ, search extract).

**SuperOps** *(Verified).* Default technician roles "MSP Admin, Client Manager and Technician"; for MSP
Admin "You cannot change the permissions for this role"; "A user can have only one role". "All tickets"
covers "all the clients"; "Group tickets" covers clients "associated with them via their technician
groups". Requester roles: Client Admin, Requester, Approver.

**Atera** *(Reported — support pages 403).* Presets Beginner and Admin "cannot be deleted"; Admin "has
unrestricted access to all contacts and customers"; to limit a technician, "create a new role and limit
access to specified customers".

### Closest to Phil's model, furthest, and what each costs

Phil's model: the role is only Agent or Requester (the licence); permissions are a separate thing,
defined in Administration, given to a person by an administrator in a dialog.

- **Closest: HaloPSA**, then **Autotask**. Halo has the licence apart from the role and lets a setting on
  the person beat the role, with client and ticket-type restrictions on the person. Autotask has the
  cleanest licence/permission split ("license type is the basis of all security levels") but the
  permission set is always a named level. **No product read grants permissions purely one by one to a
  person**; every one ships a named bundle as the main mechanism.
- **Furthest: SuperOps and Atera.** One role per technician, an uneditable top role, and scoping by group
  or by cloning a role per customer set.
- **What bundles cost.** Role sprawl: the role becomes the unit of exception, so each variation is a new
  copy (Autotask's copy-then-edit system levels; Zendesk's ceiling of 197 custom roles; Atera's "create
  a new role" per customer subset). Union semantics: Halo and Freshservice resolve multiple roles to the
  broadest grant, so adding a role can only widen access.
- **What per-person grants cost.** The exception lives on the person and is invisible from the role
  list; Halo's rule that the person-level setting wins is exactly where an audit has to look person by
  person. Neither Halo nor any other vendor read documents a report of per-person overrides; that is an
  observation about the pages read, not a claim.
- **Admin is a role, but the best-guarded admin is not freely assignable** — ServiceNow's per-session
  elevation and grant rule, Zendesk's "can't promote to admin", Atlassian's "only an organization admin".

---

## Q3. Should a directory be able to assign access?

Phil's ruling (2026-12-12): an identity provider must never assign a role or a permission. The decision
is made; this section says where the market stands and what the ruling costs.

### Which products let the directory assign roles

| Product | Can the IdP set role or permissions? | How | Confidence |
|---|---|---|---|
| **Zendesk** | **Yes, including admin** | SAML `role` "Sets or updates the user's role on each sign-in" (end-user, agent, admin); `custom_role_id` likewise; Entra SCIM assigns roles and custom roles | Verified |
| **Atlassian (JSM)** | **Yes, app access and admin permissions**, except blocklisted names | synced groups "to configure app access, admin privileges"; default groups "can't be managed via SCIM"; `org-admins`, `site-admins`, `administrators`, `system-administrators` cannot sync | Verified |
| **ServiceNow** | Yes via Entra gallery app | Microsoft: "For gallery applications such as Salesforce and ServiceNow, use the predefined role mappings"; security_admin still needs per-session elevation | Verified (Microsoft page; ServiceNow side not read) |
| **Freshservice** | Seat type, yes; role, not shown | Entra SCIM attribute `…freshservice:2.0:User:isAgent`; no role or group attribute in the mapping table | Verified positive only |
| **HaloPSA** | Creates agents; older AD sync sets a default role | Entra integration "generate[s] Users and/or Agents"; LDAP/AD sync has "Role for Agents… default Role permissions" | Reported |
| **Okta (as a product)** | **No for its own admin roles via attributes** | admin roles "cannot be provision[ed]… through" SCIM attributes "due to security boundaries that prevent privilege escalation"; group-based assignment only; "Group Rules cannot be used" for admin roles | Verified (Okta staff answer on Okta's site) |
| **Microsoft Entra (as a product)** | Only through protected groups | role-assignable groups: static, no dynamic membership, membership changed only by Global Administrator, Privileged Role Administrator or owner | Verified |

Generic SCIM clients can push app roles: Entra's `AppRoleAssignmentsComplex` provisions multiple roles,
and `AssertiveAppRoleAssignmentsComplex` "removes roles in the target system if they have not been
assigned to the user on Entra ID" *(Verified, Microsoft)*.

### Incidents and documented abuse

- **Group membership as the escalation path.** MITRE ATT&CK T1098: adversaries "manipulate accounts to
  maintain and/or elevate access"; Scattered Spider "has added accounts to the ESX Admins group to grant
  them full admin rights in vSphere". T1098.003: LAPSUS$ "has added the global admin role to accounts
  they have created". *(Verified, MITRE.)* This is Phil's scenario, written down by the reference
  catalogue.
- **Okta, 2023.** After social-engineering the help desk, "The compromised Super Administrator accounts
  were used to assign higher privileges to other accounts", some attackers "removed second factor
  requirements", and one configured "a second Identity Provider to act as an 'impersonation app'".
  *(Verified, sec.okta.com.)* Victims reported as MGM and other casino groups *(Reported)*.
- **Grafana CVE-2025-41115, CVSS 10.0.** A "malicious or compromised SCIM client" could provision a user
  with a numeric externalId because "Grafana maps the SCIM `externalId` directly to the internal
  `user.uid`", leading to "impersonation or privilege escalation"; only when SCIM and user sync were both
  enabled; fixed in Enterprise 12.3.0 / 12.2.1 / 12.1.3 / 12.0.6. *(Verified, grafana.com.)*
- **Doyensec, "SCIM Hunting" (2025).** A platform turned SCIM group ids into role names unchecked: "if
  the SCIM Group resource ID was set to an internal role name, funny things happened", granting
  `superadmin` to members. *(Reported — researcher's own write-up.)*
- An Authentik advisory (CVE-2026-72534, a SCIM token adopting an admin group by name) appears only on
  aggregators *(Unverified)*.

### What vendors and guidance recommend

- **Microsoft Entra** *(Verified).* Role-assignable groups exist so that "an administrator could elevate
  their privilege in a way you didn't intend" cannot happen through group edits; membership "must be
  Assigned and can't be a Microsoft Entra dynamic group"; "Group nesting isn't supported"; "we recommend
  that you require an approval process for eligible member assignments"; "Avoid using on-premises synced
  accounts for Microsoft Entra role assignments"; keep Global Administrator to "fewer than five people";
  keep "two cloud-only emergency access accounts".
- **Okta** *(Verified).* No admin roles from SCIM attributes; a compromised source directory "could
  instantly result in catastrophic privilege escalation". Its 2023 advisory: "restrict the use of highly
  privileged accounts, and apply dedicated access policies for administrative users", custom admin roles
  "with the least permissions", "require dual authorization for JIT access", alert on IdP creation and
  factor resets. Its 2024 post calls Super Administrator "a prime candidate for a time-bound role".
- **Atlassian** *(Verified).* Admin groups with built-in names cannot be synced. Deleting a group in the
  IdP deletes it from the site, members "will lose access", and "Re-syncing the group… won't restore
  access" — directory control cuts both ways.
- **ServiceNow** *(Verified).* The one role that can change security must be elevated each session and
  can only be granted by an admin who has elevated.

### The cost of Phil's choice, and the middle positions

**What buyers expect.** An enterprise-readiness checklist *(Reported, startwithidentity.com)* grades
items Minimum or Strong. **Minimum:** "SCIM 2.0 server for Users"; "Deactivation (`active: false`) ends
the user's sessions and revokes their API tokens"; "Sessions end on SSO logout, SCIM deactivation and
admin action"; admins can switch off password login. **Strong:** "Groups resource, with group-to-role
mapping"; "Roles assignable from IdP groups"; "Just-in-time account creation… with role mapping from IdP
groups". WorkOS *(Reported, vendor blog)* notes most IdPs deprovision with a PATCH setting `active` to
false rather than DELETE, and pitches driving RBAC "from the customer's directory groups instead of a
second list in your UI". The buyer question is "When we remove someone in our IdP, how fast do they lose
access?"

**The trade-off, evenly.**

- *Against the ruling:* a buyer with many agents must maintain access in two places, and a mover between
  teams keeps old permissions until an administrator acts — the very drift directory sync exists to
  remove. Some security questionnaires will mark "roles from IdP groups" as missing. Zendesk, Atlassian
  and ServiceNow already offer it, so a competitor comparison will show the gap.
- *For the ruling:* it closes the documented path (MITRE T1098, Okta 2023, Grafana, Doyensec) in which
  whoever controls group membership — a directory admin, a compromised directory, a SCIM token, an
  insider in the right group — controls the product. Okta and Microsoft apply the same ruling to their
  own admin roles. The checklist's minimum bar (SCIM users, deactivation, session end) is unaffected,
  provided the product still accepts SCIM for create, update and deactivate.

**Middle positions found.**

1. **Directory may provision and deprovision people, never access.** Freshservice's documented mapping
   carries the seat type (`isAgent`) and no role *(Verified positive)*. This keeps every Minimum item.
   Whether the seat itself (Agent versus Requester) may come from the directory is the open sub-question
   under Phil's ruling; Freshservice lets it.
2. **Directory may assign ordinary access, never admin.** Atlassian blocklists admin group names; Okta
   refuses admin roles via attributes and group rules *(Verified)*.
3. **Directory may propose; an administrator approves; access expires.** Entra entitlement management:
   "multi-stage approval", "time-limited assignments and recurring access reviews", including SaaS app
   roles *(Verified; needs Entra ID Governance licensing)*. Okta: "dual authorization for JIT access"
   *(Verified)*.
4. **Directory may only reduce.** Deactivation that "ends the user's sessions and revokes their API
   tokens" is the reduce-only use of SCIM *(Reported, checklist)*. No vendor read documents a mode that
   accepts removals of roles but refuses additions; Entra's "Assertive" mapping removes roles but also
   adds them.
5. **Even a granted top role must be raised each session.** ServiceNow's security_admin *(Verified)*.

---

## What MSP buyers configure per client versus globally

Only as far as the three questions touch it.

- **Business hours and SLA.** Freshservice MSP: global hours "Apply across all Clients"; client hours
  "Apply only to that Client"; client policy first, then global *(Verified)*. SuperOps: SLA policy
  applies to "all clients" or "Specific clients", timers follow "your business hours or the client
  business hours", a Default SLA "cannot be disabled or deleted" *(Verified)*. Autotask: a contract can
  carry a default SLA *(Verified, from the exclusions page; SLA page not read)*.
- **Portal and branding.** Freshservice MSP: per-client portals with "separate branding, URL, and
  knowledge base access restrictions"; knowledge visibility by "solution category-to-portal mappings";
  IP restrictions "at the account level" *(Verified)*. Autotask: one Client Portal admin area with
  per-client management *(Verified that the area exists; per-client branding not read)*. Zendesk brands
  remain a ticket value, not a tenant (2026-08-25 brief).
- **Catalog.** Freshservice: items visible per portal via workspace mapping; ordering follows the global
  catalog *(Reported, search extract)*.
- **Rates and billing.** Autotask: role rates, contract-level role rates on T&M, custom rates over both
  *(Verified)*. ConnectWise: company-level work type rates over the global table *(Reported)*. Kantata:
  rate per user, overridden per project *(Verified)*. Syncro: contract can make named labor rates
  non-billable *(Verified)*.
- **Pattern.** Definitions are global (work types, roles, SLA templates, catalog items); the client
  carries overrides (hours, SLA targets, rates, portal look, which knowledge is visible). That matches
  the 2026-08-25 finding "tenant the transaction, not the definition".

---

## What could not be verified

- **ConnectWise PSA**: every claim is Reported. `docs.connectwise.com` redirects to a login page.
- **HaloPSA**: every claim is Reported. All `halopsa.com/guides` article URLs redirect to `usehalo.com`
  and 404; the `haloitsm.com` mirrors redirect to the home page; `halocrm.io` mirrors return "Guide not
  found". One page (`usehalo.com/guides/1967`) opened but was partly summarized by the fetcher.
- **Atera**: support pages returned 403/404. Reported only.
- **Harvest**: help center returned 403. Reported only.
- **Jira Service Management**: the team-managed permissions page loaded without its body; agent
  licensing and permission schemes are Reported. Atlassian admin roles and SCIM pages are Verified.
- **ServiceNow**: how a fulfiller is restricted to some domains was not on the verbatim part of the page
  read; the security_admin page redirected to another release and was not followed.
- **Kaseya BMS, Scoro**: not read.
- **Whether any product requires a reason or an approval to change a time entry's billable flag**: not
  documented on the pages read. Not a market claim.
- **Whether any product grants permissions purely per person, with no named bundle**: none found among
  those read. Not a market claim.
- **Autotask**: whether billable flag or hours can be edited inside Approve and Post; whether SLAs attach
  per contract, organization or ticket; per-organization portal branding.
- **SuperOps**: precedence among default service item, technician choice and contract coverage.
- **Freshservice MSP**: whether an agent can be scoped to specific clients; per-client billable defaults.
- **Authentik CVE-2026-72534**: aggregator pages only.
- **The ~45% "SSO is non-negotiable" figure** circulating in identity-vendor blogs is vendor-sourced and
  is not used here.

---

## Sources

Read 2026-12-12 unless marked. V = Verified, R = Reported.

**Autotask / Datto PSA (V)**
- Work types — `https://ww4.autotask.net/help/Content/4_Admin/2FeaturesSettings/FinanceAccountingInvoicing/BillingCodes/WorkTypes.htm`
- Internal time codes — `https://psa.datto.com/help/Content/4_Admin/2FeaturesSettings/FinanceAccountingInvoicing/BillingCodes/InternalTimeCodes.htm`
- Adding a ticket time entry — `https://autotask.net/help/Content/3_Features/7_ServiceDesk/WorkTickets/AddTimeEntry.htm`
- Time to Money: Work Types — `https://autotask.net/help/Content/6_EO/TimeToMoney/TimeMoneyWorkTypes.htm`
- Time to Money: Contracts — `https://autotask.net/help/Content/6_EO/TimeToMoney/TimeMoneyContracts.htm`
- Contract exclusions — `https://autotask.net/help/Content/3_Features/6_Contracts/ContractMenu/5Exclusions.htm`
- ContractExclusionBillingCodes entity — `https://autotask.net/help/DeveloperHelp/Content/APIs/REST/Entities/ContractExclusionBillingCodesEntity.htm`
- Billing codes — `https://autotask.net/help/Content/4_Admin/2FeaturesSettings/FinanceAccountingInvoicing/BillingCodes/BillingCodes.htm`
- System security levels — `https://autotask.net/help/Content/4_Admin/1CompanySettings_Users/ResourcesUsersHR/Security/System_Security_Levels.htm`
- Admin security settings — `https://autotask.net/help/content/4_Admin/1CompanySettings_Users/ResourcesUsersHR/Security/Settings_Admin.htm`
- Managing security levels — `https://psa.datto.com/help/Content/4_Admin/1CompanySettings_Users/ResourcesUsersHR/Security/Manage_Security_Levels.htm`
- Co-managed security levels — `https://autotask.net/help/content/4_Admin/2FeaturesSettings/CoManaged/CoManaged_Security_Levels.htm`
- Managing internal resources — `https://autotask.net/help/content/4_Admin/1CompanySettings_Users/ResourcesUsersHR/Resources/RESOURCES.htm`
- (R) Giant Rocketship, billable vs non-billable — `https://giantrocketship.com/blog/how-to-mix-billable-vs-non-billable-time-in-autotask`

**ConnectWise PSA (R)**
- BetterInvoice, company work types tab — `https://betterinvoice-website.pages.dev/docs/connectwise/company-finance/work-types-tab`
- BetterInvoice, agreement work types tab — `https://betterinvoice-website.pages.dev/docs/connectwise/agreements/work-types-tab`
- ceojuice, billing match (search extract; page 403) — `https://support.ceojuice.com/hc/en-us/articles/23533592907668`
- Thread, CW time entry conventions (search extract) — `https://docs.getthread.com/skill-library/psa-specific/cw-time-entry-conventions.md`
- Acronis, API member — `https://www.acronis.com/en/support/documentation/ConnectWisePSA/creating-api-member-in-connectwise-manage.html`
- Hatz, CW security roles (search extract) — `https://docs.hatz.ai/en/articles/12674642-connectwise-security-roles-tools`
- `https://docs.connectwise.com/ConnectWise_PSA_Documentation` — login redirect, not read

**HaloPSA (R, search extracts of Halo's own guides; pages 404)**
- Agent permissions — `https://halopsa.com/guides/article?kbid=1948`, `…kbid=883`, `…kbid=1194`
- Contracts and billing — `https://halopsa.com/guides/article?kbid=1957`, `…kbid=1354`, `…kbid=1300`
- Billing rules example (opened, partly summarized) — `https://www.usehalo.com/guides/1967`
- Entra integration — `https://haloitsm.com/guides/article/?kbid=1106`

**Syncro (V)** — `https://docs.syncrosecure.com/tracking-time/about-nonbillable-labor` ·
`https://docs.syncrosecure.com/tracking-time/tickets-to-invoicing` ·
`https://docs.syncrosecure.com/invoices/prepay-hours-block-hours` ·
`https://docs.syncrosecure.com/labor-type-time-reqs`

**SuperOps (V)** — technician roles `https://support.superops.com/en/articles/6642957-setting-up-technician-roles` ·
requester roles `https://support.superops.com/en/articles/6642976-setting-up-requester-roles` ·
SLAs `https://support.superops.com/en/articles/6632424-manage-and-configure-slas` ·
contracts `https://support.superops.com/en/articles/10469472-getting-started-with-contract-management` ·
worklogs `https://support.superops.com/en/articles/6642928-worklogs-explained` ·
adding worklogs `https://support.superops.com/en/articles/6642781-adding-worklogs-and-products-to-tickets`

**Atera (R, search extracts; pages 403/404)** — `https://support.atera.com/hc/en-us/articles/218007917`

**Freshservice (V)** — MSP agent roles `https://msp.support.freshservice.com/support/solutions/articles/50000011259-manage-agent-roles` ·
MSP create agents `https://msp.support.freshservice.com/support/solutions/articles/50000011256-create-agents` ·
MSP time entry fields `https://msp.support.freshservice.com/support/solutions/articles/50000011296-configure-time-entry-fields` ·
MSP business hours `https://msp.support.freshservice.com/support/solutions/articles/50000010752-manage-business-hours` ·
MSP support portals `https://msp.support.freshservice.com/support/solutions/articles/50000011327-support-portals` ·
switch to MSP mode `https://support.freshservice.com/support/solutions/articles/50000012090-switch-to-managed-services-mode` ·
access controls `https://support.freshservice.com/support/solutions/articles/50000005579-account-admin-guide-access-controls` ·
default roles (2024) `https://support.freshservice.com/support/solutions/articles/156468-understanding-default-agent-roles-in-freshservice` ·
advanced role management (2023) `https://support.freshservice.com/support/solutions/articles/50000006096-enabling-advanced-role-management-in-freshservice-accounts` ·
time entries `https://support.freshservice.com/support/solutions/articles/164867-adding-time-entries-to-your-tickets-problems-changes-and-releases` ·
Entra provisioning tutorial `https://learn.microsoft.com/en-us/entra/identity/saas-apps/freshservice-provisioning-tutorial`

**Zendesk (V)** — team member roles `https://support.zendesk.com/hc/en-us/articles/4408832171034` ·
custom roles `https://support.zendesk.com/hc/en-us/articles/4408882153882` ·
light agents `https://support.zendesk.com/hc/en-us/articles/4408846501402` ·
SAML SSO `https://support.zendesk.com/hc/en-us/articles/4408887505690-Enabling-SAML-single-sign-on` ·
custom roles API `https://developer.zendesk.com/api-reference/ticketing/account-configuration/custom_roles/` ·
Entra provisioning tutorial `https://learn.microsoft.com/en-us/entra/identity/saas-apps/zendesk-provisioning-tutorial`

**Atlassian (V unless marked)** — understand user provisioning `https://support.atlassian.com/provisioning-users/docs/understand-user-provisioning/` ·
configure provisioning `https://support.atlassian.com/provisioning-users/docs/configure-user-provisioning-with-an-identity-provider/` ·
SCIM recommendations `https://support.atlassian.com/migration/docs/recommendations-for-scim-provisioning/` ·
admin permissions `https://support.atlassian.com/user-management/docs/give-users-admin-permissions/` ·
(R, body not loaded) team-managed service project permissions `https://support.atlassian.com/jira-service-management-cloud/docs/overview-of-permissions-in-team-managed-service-projects/` ·
(R) JSM FAQ `https://confluence.atlassian.com/servicemanagement/jira-service-management-faq-827116269.html`

**ServiceNow (V)** — elevated privilege `https://www.servicenow.com/docs/r/platform-security/c_ElevatedPrivilege.html` ·
base system roles `https://www.servicenow.com/docs/r/platform-administration/user-administration/base-system-roles.html` ·
domain-separated apps (partly verbatim) `https://www.servicenow.com/docs/r/xanadu/platform-security/domain-separated-apps.html`

**Teamwork (V)** — `https://support.teamwork.com/projects/time/set-billable-time-defaults`

**Harvest (R, pages 403)** — `https://support.getharvest.com/hc/en-us/articles/24510797704717-How-do-I-track-non-billable-time` ·
`https://support.getharvest.com/hc/en-us/articles/360048180572`

**Kantata (V)** — glossary `https://knowledge.kantata.com/hc/en-us/articles/37158751310875-Glossary-of-Kantata-OX-Terms`

**Identity and security guidance**
- (V) Entra role-assignable groups — `https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/groups-concept`
- (V) Entra RBAC best practices — `https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/best-practices`
- (V) PIM for Groups — `https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/concept-pim-for-groups`
- (V) Entitlement management — `https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview`
- (V) Attribute mapping, app roles — `https://learn.microsoft.com/en-us/entra/identity/app-provisioning/customize-application-attributes`
- (V) Okta admin group best practices — `https://help.okta.com/oie/en-us/content/topics/security/administrators-best-practices-groups.htm`
- (V) Okta staff answer, admin roles via SCIM — `https://support.okta.com/help/s/question/0D5WR00001FF2Kj0AL/is-it-possible-to-provision-okta-admin-roles-via-scim`
- (V) Okta, fewer super admins (2024) — `https://sec.okta.com/seven-fewer-super-admins`
- (V) Okta, cross-tenant impersonation (2023) — `https://sec.okta.com/articles/2023/08/cross-tenant-impersonation-prevention-and-detection`
- (V) MITRE T1098 — `https://attack.mitre.org/techniques/T1098/` · T1098.003 `https://attack.mitre.org/techniques/T1098/003/` · T1484.002 `https://attack.mitre.org/techniques/T1484/002/`
- (V) Grafana advisory CVE-2025-41115 — `https://grafana.com/security/security-advisories/cve-2025-41115/` · blog `https://grafana.com/blog/grafana-enterprise-security-update-critical-severity-security-fix-for-cve-2025-41115/`
- (R) Doyensec, SCIM Hunting — `https://blog.doyensec.com/2025/05/08/scim-hunting.html`
- (R) Enterprise-readiness checklist — `https://startwithidentity.com/templates/enterprise-readiness-checklist-b2b-saas/`
- (R) WorkOS, identity questions on security questionnaires — `https://workos.com/blog/enterprise-security-questionnaire-identity`
- (Unverified) Authentik CVE-2026-72534 — `https://osv.dev/vulnerability/CVE-2026-72534`
