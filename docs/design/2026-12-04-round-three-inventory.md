# Round three inventory — where people are picked, and what a name link is today

**Dated 2026-12-04, at `85aab7f`.** A read-only survey by an Opus agent, written up by the lead so
that builders' briefs can point here instead of repeating it. Line numbers are as of that commit and
will drift; the component names will not. It serves two work items in `plan.md` E17: a person's
status respected in every module (W17.1–W17.3) and the light pop-up on a name (W17.4).

## A. A person's status

**How it is stored.** `person.status` is `'active' | 'suspended' | 'deprovisioned'`
(`PERSON_STATUSES`, `src/store/seed/identity.js:46`; typedef `src/store/schema.js:349`). Every
seeded person is stamped `active` by `provenance()` (`src/store/seed/people.js:105`). A change
records `statusAt` and `statusBy` (`setPersonStatus`, `src/views/Users.jsx:265`; the sync,
`src/lib/identity.js:362`). `patchPersonIn` writes `directory`, `agents` and `currentUser` together
(`identity.js:68`).

**What reads it today.** Only Users: `statusOf` (`Users.jsx:168`, local, treats unknown as active)
and two checks in `identity.js` (`:267`, `:388`). There is **no** `isActive` helper, no people
selector in `src/lib` or `src/store`, and no shared people picker.

### A.1 Where a person is offered for selection

| View | Control | Where | Reads |
|---|---|---|---|
| Workspace | per-view choke point `pickablePeople` | `Workspace.jsx:769` | `agents` + anyone already named |
| Workspace | time-log "Who did it" (`TimeBlock`) | `:2850` | via `pickablePeople` |
| Workspace | ticket assignee (`TicketModal`) | `:3510` | via `pickablePeople` |
| Workspace | "For" on a new request (`NewServiceRequestModal`) | `:3800` | `directory` |
| Workspace | contact on a new record (`NewRecordModal`, `ContactPicker` `:3861`) | `:3905` | `contacts` |
| Changes | implementer (`ChangeCardBody`, shared `PeoplePicker`) | `Changes.jsx:1726` | `directory` |
| Changes | implementer (`NewChangeModal`) | `:2962` | `directory` |
| Problems | owner (`ProblemCardBody`, shared `PeoplePicker`) | `Problems.jsx:811` | `directory` |
| Problems | owner (`NewProblemModal`) | `:1566` | `directory` |
| Approvals | act-as switch (`ActingAsControl`) | `Approvals.jsx:1121`, `:1135` | `directory`, cut to people with pending approvals |
| Approvals | delegate (`DelegatePicker`; `recordDelegation` `:737`) | `:1990`, `:1998` | `directory` |
| Rules | per-view choke point `options.people` (`useRulesData`) | `BusinessRules.jsx:309` | `directory` |
| Rules | fed by it: `ActionConfig` assign_user `:2079`, notify `:2123`, create_task `:2161`; `SampleEditor` `:2513`; `ApproverSpecEditor` `:3243`; `PolicyPreview` `:3314` | | |
| Rules | queue members (`QueueCard`) | `:878`, toggle `:894`, chips `:1068` | `directory` |
| Automations | per-view choke point `buildLookup.options('people')` | `Automations.jsx:709` | `directory` |
| Automations | fed by it: `assignQueue.assigneeId` `:278`, `createTask.assigneeId` `:344`, via `ConfigField` `:2700` | | |
| Assets | "Check out to" `:1573`, "Reassign" `:1591` (`UnitCard` `:1531`, local `MenuPicker` `:690`) | `Assets.jsx` | `directory` |
| Assets | seat holders (`AllocatePickers`) | `:2341` | `directory` minus the seated |
| Projects | `AssigneeCell` `:989`, `PersonCell` `:1128` | `Projects.jsx` (`people = s.directory`, `:1188`) | project members, else everyone |
| Projects | task assignee (`TaskCard`) `:3251`; watchers (`WatcherMenu`) `:3368`, `:3427` | | personal task falls back to `agents` (`:3083`) |
| Projects | owner `:3981`, members editor `:4128`/`:4139` (`ProjectCard`); members (`NewProjectModal`) `:4492` | | |
| Learning | per-view choke point `peopleOpenTo` | `Learning.jsx:443` | `directory` + `contacts` |
| Learning | "Enrol someone": `EnrolledBlock` `:2753`, `TeamBlock` `:3255`; owner in `CourseSettings` `:2713`, `CurriculumSettings` `:3085` | | |
| Portal | requester switch `:1058` → `personChoices` `:1104` → `PersonPicker` `:2676`; `IntakeField` user field `:4801` | `Portal.jsx` | `contacts` or `directory` |
| Forms | user-field preview (`PreviewField`) | `Forms.jsx:1669` | `directory` |
| Knowledge | owner (`KnowledgeCard`, `ListPicker`) | `Knowledge.jsx:741` | `directory` |
| Users | manager: `WhoFields` `:969`/`:992`, `PersonDraft` `:1287`/`:1355` | `Users.jsx` | `directory` |
| Companies (hidden layer) | grant signer `:836` (org contacts); CSM `:1214` (`directory`) | `Companies.jsx` | |
| Proposals (hidden layer) | "Who decides" `:1458`/`:1509` | `Proposals.jsx` | org contacts |

**Lists that must keep every status:** the Users admin list (`PeopleMenu`, `Users.jsx:496`),
`LearnersPanel` (`Learning.jsx:1400`), search (`src/lib/search.js:348`), and the filter-only
options at `Projects.jsx:1405`, `Companies.jsx:238`, `Proposals.jsx:395` (a filter must still find
a leaver's work). Catalog has no picker; it only shows an owner (`Catalog.jsx:1112`, `:1418`).

**Gotcha.** `personRecord` (`Learning.jsx:344`) drops `status`, so Learning must filter before it
calls `db.person()`.

### A.2 Shared pieces

- `PeoplePicker`, `src/service/recordCard.jsx:147` — used only by Changes and Problems.
- Look-alikes, each local: `PeoplePicker` (`Workspace.jsx:3218`), `PeoplePicker`
  (`Projects.jsx:2863`), `PersonPick` (`Projects.jsx:945`).
- Generic pickers: `ListPicker` (`src/components/AtomCardParts.jsx:156`), `MenuPicker`
  (`Assets.jsx:690`), `PickMenu` (`Learning.jsx:892`), DS `Select` (`src/ds/forms.jsx:96`).
- `withCurrent` (`BusinessRules.jsx:194`, `Automations.jsx:2783`) keeps an already-stored id
  selectable, so a rule that names a leaver still shows them in its dropdown.

### A.3 Code that picks a person without anyone choosing

- `resolveApprovers`, `src/lib/approvals.js:84` (user, queue members, manager, skip-level,
  department head, role) — its only check is that the person exists (`:86`). Callers:
  `startApproval` `:180`, `applyTimeout` escalation `:369`, `Approvals.jsx:713`,
  `BusinessRules.jsx:3229`/`:3375`. `canDecide` (`:229`) and `eligibleApprovers` (`:136`) ignore
  status.
- `src/lib/rules.js`: `assign_user` `:51`, `create_task` `:58`, `ticketPatchFrom` `:81` apply the
  stored id as it is; the live run is `Portal.jsx:1802`.
- Automations outputs: `assignQueue` `:281`, `createTask` `:344`.
- Learning `rosterOf` (`Learning.jsx:398`) auto-includes by job function, or all contacts.
- `decideRenewal` (`Assets.jsx:3029`): assignee is the contract's owner, else the current user.
- A new catalog node's owner is the current user (`Catalog.jsx:518`); ownership inherits up the
  tree (`:177`).
- There is no round-robin or least-loaded assignment anywhere.

## B. The name link today

- `src/components/PersonLink.jsx` — props `{id, name, className, children}` (`:29`). It reads the
  four people collections through prop-free selectors (`:24`; the comment at `:18` says why),
  renders a plain `<span>` when nobody matches (`:40`) and otherwise a `<button>` whose click is
  `e.stopPropagation(); openCard('person', person.id)` (`:41`) and whose key-down only stops
  propagation (`:43`).
- **61 uses:** Users 14, Workspace 10, Projects 8, BusinessRules 7, Changes 5, Catalog 5,
  Approvals 3, Problems 2, Forms 2, Assets 2, Learning 1, Knowledge 1, `src/service/recordCard.jsx` 1.
- `PersonCard` is exported at `src/views/Users.jsx:736` and registered at
  `src/cards/registry.js:75`. Its "Where this came from" block is at `Users.jsx:813`.
- **Fields.** Staff: `name`, `title`, `department`, `email`, `phone` (`phone` is null for all but
  two). Contacts: `name`, `title`, `email`, `phone`, plus `orgId`, `vip`, `timezone` — **no
  `department`**. The field list is `PERSON_FIELDS`, `src/store/seed/identity.js:56`.
- **The design system has no popover and no tooltip.** `Menu` (`src/ds/overlays.jsx:195`; props
  `open, onClose, align, side, width, className`) is absolutely positioned, needs a `relative`
  parent and is clipped by any scrolling box; it dismisses through `useDismiss`
  (`src/ds/ThemeContext.jsx:71`: Escape, outside press, stack-aware). A fixed-position, unclipped
  variant exists but is private to Projects: `FloatMenu` (`Projects.jsx:855`) with `usePopup`
  (`:839`).

### B.1 The replay paths that press a name

42 paths carry `"expect_card_text": "Where this came from"`: `test/nav/rules.json` 8,
`service.json` 7, `workspace.json` 6, `projects.json` 5, `search.json` 5, `catalog.json` 3,
`learning.json` 3, `library.json` 3, `assets.json` 2. None in automations, portal, users or
`docs/design/nav-audit/maps/fixes.json`.

A path is an ordered array of strings pressed in sequence (`scripts/nav-replay.js:368`), so a second
press is one more element — `["Emma Williams", "Open full profile"]` — with `clicks` one higher. A
plain string matches visible text by prefix, looking in the top dialog, then `main`, then `body`
(`:181`). `expect_card_text` is checked inside the **topmost `[role=dialog]`** (`:439`): if the
pop-up is itself a `role=dialog`, the check would read the pop-up and not the card.
