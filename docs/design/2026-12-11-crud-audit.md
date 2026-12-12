# Create, edit and delete — what the app allows today

**Date:** 2026-12-11 · **Asked by Phil:** *"we need to have the full CRUD functions available on
page/item for this product to be viable to show as a demo"* — he could not find how to add a
portal, and had seen the same in Assets. **Feeds:** `plan.md` W17.10.12.

**How it was made:** a read-only pass by agent `crud-audit` over `design/after` at `b18a5ce`
(`src/cards/registry.js`, every view, the store's write helpers, `src/config/sections/`,
`test/nav/`). Nothing was run. The "editable" facts for kinds other than Assets, Ticket, Person and
Configuration are taken from `src/config/sections/*.js`, not checked control by control.

## The matrix

| Module | Kind | Create | Delete or retire | Read-only fields a person would expect to change |
|---|---|---|---|---|
| Workspace | ticket | New ▾ › New Ticket / New Service Request | **none** — resolve or close retires it | title, description, labels, requester |
| Workspace | time entry | Log time on the ticket | **none** | — |
| Approvals | approval | by the policy engine | none (deliberate) | — |
| Projects | task, project, status, field, checklist, subtask | yes | yes (typed confirmation on task and project) | task tags, course |
| Changes | change | New change; Raise change from a problem | Cancel with a reason; Delete by typing the key | — |
| Problems | problem | New problem | Delete by typing the key | — |
| Assets | hardware unit | **none** (`Assets.jsx:174-176` says so) | Retire / Lost / Repair; **no delete** | tag, serial, model, purchased, cost, warranty, end of life, managed by, contract |
| Assets | software license | **none** | **none** — retired only when its agreement ends | product, vendor, cost per seat, renewal date, term, license model, owner, contract |
| Assets | location | **none** | **none** | everything but notes |
| Assets | agreement | **none in Assets** — only by accepting a proposal (multi-company) | **none** — "end" ends it | vendor, owner, value, term, notice period, what it covers |
| Assets | asset model | **no screen anywhere** | none | everything |
| Products & Services | category / subcategory / item | New category; Add child | Delete | tier, owner, fulfillment |
| Products & Services | service item | New service item | Delete on the list row (none found on the card) | grants access, license |
| Products & Services | service category | New category | Delete (its items become uncategorized) | — |
| Library | knowledge atom | New atom | Archive; Delete (warns if referenced, deletes anyway) | — |
| Library | request form | New form | Delete (warns how many places cite it) | owner |
| Library | portal | New portal — **only behind the "Portals" toggle in Library › Forms** (`Forms.jsx:519`) | Delete; Unpublish | owner |
| Library | course, module, lesson, quiz question, curriculum, competency, enrollment | yes | yes | — |
| Library | learner | derived from a person | none (deliberate) | — |
| Business Rules | queue, rule, approval policy, SLA | yes | yes (default queue cannot be deleted; rule and policy can be disabled) | — |
| Automations | workflow, node, connection, note | yes (and Duplicate) | yes (a workflow's runs go with it) | — |
| Users | person / contact | Add person / Add contact; Import CSV | Deactivate, for people entered here; **no delete** | role (set only by identity-provider mapping), organization |
| Users | identity provider | **none** | **none** | settings are editable |
| Companies *(multi-company)* | company | Add a company | **none** | domain, parent, plan, seats, account manager |
| Proposals *(multi-company)* | proposal | New proposal | **none**, not even a draft | company, sent to, owner |
| Configuration | custom field | Add custom field (Administrators) | Archive / Restore — never deleted (deliberate) | — |
| — | job functions, departments, ticket labels, task tags | **no place to manage the list** | — | — |

## Gaps, ranked for a demo

1. New hardware unit · 2. New software license · 3. New agreement · 4. New location — a `primary`
   button on each Assets tab header and a draft card; copy `Users.jsx:602`
   (`openCard('person', NEW_STAFF)`) or the Business Rules queue draft.
5. Portal creation is hard to find — fixed by "New portal" on Configuration › Portals (W17.10.10).
6. Hardware facts read-only · 7. License facts read-only · 8. Agreement facts read-only and
   nothing can be attached to "What it covers" · 9. Location facts read-only — inline edits as on
   the change card.
10. Ticket title, description and labels read-only.
11. Asset models have no screen — a block in Configuration › Assets or an Assets list.
12. No delete for a hardware unit or license · 15. …for a location or agreement — the shared
    `RecordFooter` (`src/service/recordCard.jsx:400`).
13. A person's role cannot be set by hand; no delete.
14. Company facts read-only, no delete · 16. No delete for a draft proposal *(multi-company)*.
17. No delete for a time entry · 18. Task tags read-only.
19. No ticket delete — may be right for a service desk; Phil's call.
20. Identity providers cannot be added or removed.
21. No list to manage job functions or departments.

## Absent on purpose — not gaps

Approvals and automation runs (engine output); activity entries (an audit log); learners (a person,
looked up); custom-field delete ("archived, never deleted"); deleting the default queue; editing a
declined proposal; editing a comment (add and remove only, W17.9); fields and status a directory
owns.

## Could not be determined by reading

- **What a delete leaves behind.** Deleting an atom (`Knowledge.jsx:802`), a request form
  (`Forms.jsx:1204`), a queue, a policy or an SLA removes only that record; nothing was seen
  removing its id from the catalog items, services, course modules, rules or forms that point at
  it, and whether those readers cope with a missing id was not checked. Smoke checks referential
  integrity on the **seed** only. This is a possible runtime break of Rule 0 and must be settled
  before more deletes are built on the same pattern.
- Whether a sent proposal's lines can still be edited; whether the service item card has its own
  delete; Companies and Proposals have no `test/nav` file, so nothing there is proven by a click
  path.
