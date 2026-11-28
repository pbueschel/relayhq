# CRM / Client space and multi-company mode

**2026-08-25.** Phil asked what a CRM/client space that acts as an ingestion point to projects would
look like, and noted it would require a multi-company mode. **Superseded on one point, and switched off on another — noted 2026-11-28; the rest stands as the synthesis of 2026-08-25.** (1) *`plan.md` W12.1*, which this brief treats as shipping (the note on class and company, the hue note, open question 6): the class tier was withdrawn on 2026-11-27 with `plan.md` W12.1 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). (2) *Multi-company mode* is switched off, not deleted, in the evaluation build of 2026-11-27 — `settings.multiCompany` is `false` in the seed and `?mc=1` before the hash turns it back on (`src/lib/tenancy.js`; `docs/playbooks/phase3-build.md` §4). The brief is not superseded on that; it describes the layer that is switched off. The two passages that rest on W12.1 carry a note beginning "Superseded on this point".

**Recommendation: build reading (b) — one firm working across N client companies, seeing all of them —
as a scope on the existing `organizations` collection. Start with four references and a type on
`projects`, plus two new collections (`charters` and `epics`), because that is what makes a screen the
repo has already fully specified (`docs/design/specs/2026-08-23-projects.md` §2) buildable at all.**

Multi-company does not threaten Rule 0. It makes Rule 0 the product's strongest claim, because the
firm's atom serving N clients is the existing author-once argument at a larger radius — and that
argument is already running in the seed, unnoticed. What multi-company *does* break is measurably
narrower than expected: a stored counter that a client reader can see, sixteen atoms with the demo
company's name baked into the body, and one escape hatch the product has no drift signal on. Those are
named in §*What is already broken today*.

**Method.** Every count below was produced this session by importing `buildSeed()` under `bun` or by
grepping the tree. The appendix carries the script; re-run it rather than trusting these digits. `src/`
is under an active remediation wave, so citations are by file and symbol, and line numbers appear only
where the fact would survive a move. Two numbers in this document are known to move under the wave and
are flagged where they are used. Where a claim comes from outside the repo, the confidence marker is
stated; negative claims about the market are never marked Verified, per the convention in the
2026-08-16 syntheses.

---

## The recommendation

**Reading (b): one operator across many client companies.** Not (a) multi-tenant SaaS, not (c)
multi-entity enterprise.

**Why not (a), stated honestly.** No measurement in this repo can refute (a), and the previous draft of
this brief claimed one that cannot. Under (a) the tenant boundary sits *above* `organizations` — the
four seeded orgs are customers inside one tenant — so every content crossing measured below is
intra-tenant and untouched by it. The real argument is smaller and holds: **(a) is a hosting and
permissions story that leaves the data model unchanged, and `plan.md`'s own constraints make it
unbuildable and unfalsifiable here** — *"Client-side only. No backend, no auth. State is in-memory with
a `localStorage` overlay. Anything requiring a server is out of scope."* There is no server to isolate
against and no identity to isolate by. (a) is also *additive*: it layers on top of (b) later as a
deployment topology without unpicking anything below. The reverse is not true.

**Why not (c).** (c) is (b) with the sharing default flipped and the commercial fields unused. Building
(b) yields (c) for the cost of one nullable `parentId` on `organizations` — a pattern this codebase
already ships, on `locations`, which is a working self-referencing tree of 9 rows. Defer it until a
client actually has subsidiaries.

**Why (b).** Phil's own phrase settles it. *"An ingestion point to projects"* only parses under (b):
under (a) there is nobody outside the boundary to ingest *from*; under (c) subsidiaries do not send
briefs, and the ingestion path collapses into "a shared services desk", which is what the ITSM half
already is. (b) is also the only reading that makes Rule 0 harder *and* more valuable — the firm's IP
must reach every client while one client's material must never leak. Under (a) that tension is a
filesystem boundary. Under (b) it is the product.

**The evidence that belongs here instead.** The content model this brief proposes is not speculative:
**all 10 knowledge atoms an external learner can reach through an enrolment are reachable by learners at
two or more of the four seeded organizations, and 9 of those 10 have actually been read by contacts of
2+ orgs** (`kb-storefront-setup` and `kb-invoice-questions` by contacts of all four; `kb-webhook-setup`
is the single-org exception, Halcyon only). One curriculum — `cur-customer-admin`, *Storefront
Administrator (Academy)* — serves **6 distinct external learners across all four organizations from two
courses, with zero per-org copies**. That is a fact about what content must be allowed to do under any
reading, and it is the reason the company dimension goes on the transaction and not on the atom.

**The record chain: Company → Contact → Request → Charter → Epic → Project.** Four of those six already
exist as collections. Two are new: `charters` and `epics`.

### The rule the whole design rests on — tenant the transaction, not the definition

- **Records carry a company.** Thirteen collections. Eleven store `orgId` and it is required; two —
  `activity` and `lessonRecords` — resolve their company through a named edge rather than storing it.
  The split is set out in §*The company dimension, in one table* and it is what guard 1 has to assert.
- **Content carries `orgIds`** — an explicitly declared publish grant, `null` meaning *everyone*:
  knowledge, subforms, catalog nodes, service categories and items, courses, curricula, forms. `null`
  is the value on all of them today and stays that way until Phil answers Q2.
- **Capacity and policy carry no company field at all**: queues, rules, approval policies, SLA
  policies, automations, job functions, asset models. Absence of the key is the statement.

### The three-product test

`CLAUDE.md`'s first rule: *"A change that only makes sense for internal IT is wrong. Check it against
external CS and training too."* Run against the seed:

| Product | What it already does with `organizations` / `contacts` | Surface for it today |
|---|---|---|
| **External customer service** | **11 of 23 tickets are external** across all 4 orgs; SLA is resolved from `org.plan` (`src/lib/sla.js`); 2 of 12 rules key on `org.plan` and `requester.vip`; the portal already resolves the reader's org from `requester.orgId` and already scopes a list by it (`orgTickets`) | The portal's My-requests only |
| **Training** | **All 6 contacts hold enrolments** (8 of 37, `learnerKind: 'contact'`); **38 of 169 lesson records** are external readers; **3 contacts are certified** (con-1 Dana Whitmore, con-2 Ravi Menon, con-4 Owen Fitzgerald — Owen twice) | Learning's roster, which borrows `ENTITIES.contact.hue` and nothing else |
| **Internal service management** | Nothing, and correctly so. All 4 seeded projects and all 12 internal tickets are Northwind's own work | n/a |

**Two of the three products already depend on a client record the product has no address for. The third
must not be made worse.** That is the test, and it is where this brief overturns its own source
investigation and should say so.

Investigation 04 §5 passed the test by making the dimension **optional** — *"a project with
`type: 'internal'` has no `orgId`, exactly as Chicago Office Move has none today."* **I am overturning
that, and the replacement is stronger.** An optional `orgId` means a null branch at every one of the
117 `useStore()` read sites and every one of the ~125 write sites, and null branches are where leaks
live. This repo has shipped that bug twice already, and both are recorded in `Portal.jsx`'s own
comments: `audienceMatch` returned `true` for a record that never declared an audience, so it *"made a
record that never said who it was for visible to EVERY audience — including external customers"*; and
the drill *"filtered ROOTS by audience and then rendered every descendant unfiltered"*, which would have
published 32 internal items to customers the day someone added `cat-p-devices` to the storefront form.
A partial scope and an absent scope fail the same way. The better answer is **`orgId` required everywhere, with the operator itself as a
row in `organizations` pointed at by `settings.selfOrgId`.** Chicago Office Move then carries
`orgId: 'org-self'`, not `null`; internal service management is untouched in *behaviour* and gains a
non-null invariant; `isExternal` becomes derivable (`orgId !== settings.selfOrgId`); and there is no
null branch to forget. **The test the change has to pass is not "the dimension is optional" but "the
internal-only instance never has to think about it"** — which a single self row delivers.

**Under `settings.mode: 'internal'` the Clients space does not render.** This brief gives `mode` its
first live reader, so it has to say what each value does: `internal` hides the Clients destination
entirely and every org is `org-self`; `external` renders it as *Accounts* with the support facet
foremost; `both` renders it as *Clients* with all three facets. That is vocabulary and emphasis, which
is precisely what the seed comment promises and no more.

**The fourth-product tripwire, restored as a named line.** Investigation 04 attached a condition to its
verdict and it must not be lost: **one org record with three derived facets, not three records and not
three modules.** *"It becomes a fourth product the moment it grows its own pipeline object, its own
activity store, or its own notes field."* Those three are the tripwire. If any of them is proposed, the
CRM has started eating the product.

### The four decisions that follow

1. **`orgId`, not `companyId`, and no rename.** The field already exists on `tickets` (11 of 23) and
   `contacts` (6 of 6), already points at `organizations`, and is already correct where it exists.
   Renaming 17 rows to introduce a synonym buys nothing and touches the two libs that matter.
2. **The firm is a row in `organizations`, and `settings.selfOrgId` points at it.** `settings.orgName`
   — a hardcoded string standing in for the operator's identity, read in exactly one place
   (`Portal.jsx`, defaulting to `'Northwind Systems'`) — becomes a lookup. **Verified safe:**
   `resolveSlaPolicy` in `src/lib/sla.js` chains stamped → plan → internal, and the three plan policies
   match `'Enterprise' | 'Business' | 'Starter'`, so a row with `plan: null` falls through to
   `sla-internal` exactly as an internal ticket does today. `org-fernbrook` already ships `csm: null`,
   so a commercially empty org row is established precedent.
3. **No `isClient` flag, and no `relationship` enum.** The standing decision of 2026-08-23 makes
   *customer* derived — Phil's words in `docs/decisions.md` are *"Customers is derived by adding payment
   to an item, specifically a course"* and *"someone who has bought something."* The Projects spec
   applies the same rule to client-ness in its own annotation: *"Customer stays derived. Nothing on this
   screen sets a customer flag: Halcyon Clinical reads as the client because it holds the brief this project
   was created from."* So: **an organization is a client because it holds a charter.** The one fact that
   genuinely is not derivable is *which org is us*, and that is `settings.selfOrgId` — one pointer, not
   a type on every row.
4. **An inbound client enquiry is a ticket, not a deal — and this holds exactly while Q3 answers *no*.**
   Add a third value to the guarded enum `RAISES` in `test/smoke.js` (today `['incident',
   'service_request']`, asserted over all 38 subforms). Reuse is the argument: a pipeline object would
   reimplement five subsystems that already run and are gated by `test/engines.js` — routing (8 queues),
   classification (12 rules with a real `explain()` trace, two of which already fire on `org.plan` and
   `requester.vip`), approvals (7 policies, whose `appliesWhen` already reads `answers.annualAmount`),
   forms (38 subforms, 5 forms of which 4 are published) and the portal's intake path, which already
   writes `contactId`, `orgId` and `isExternal` across the boundary.

   **The counter-case, carried rather than dropped, because Q3 can reverse this.** A deal carries a
   value, a close date and a probability; a ticket carries none. A support ticket lives hours to days, a
   pursuit weeks to months. **And a pursuit has several people on the client side while
   `ticket.contactId` is singular** — 23 tickets, one `contactId` each, plus a `cc` array that is not
   an ownership field. No amount of reuse fixes that last one; it is a real limit of the reading, and it
   is the thing to watch if enquiries start arriving with three names on them.

   **Two costs, both one condition each.** (i) `resolveSlaPolicy` falls back to `org.plan` when a record
   carries no stamped policy, so an enquiry from Halcyon would silently start an `sla-enterprise` clock
   nobody promised — **an engagement must never resolve a plan-based policy.** (ii) *"Lost"* has no word:
   `resolved`/`closed` reads wrong for a declined pursuit. The missing field is `ticket.outcome`, a
   resolution code, and it is missing for support tickets too — nothing distinguishes *fixed*,
   *deflected*, *duplicate* and *withdrawn* today. That is a reuse, not a CRM feature.

**Build order.** Stage 0a is fields plus two collections plus guards — genuinely days. Stage 0b is the
specced screen and is gated on W12.7. Stage 2 is the company dimension across the record layer and must
wait for the remediation wave. See §*Honest size, staged*.

---

## What is true today

**1. There is no tenancy dimension anywhere.**
`grep -rnE "tenantId|companyId|clientId|accountId|workspaceId" src/ test/` returns **zero hits**.
`STATE_KEYS` in `src/store/schema.js` holds **34** collections and not one of them is a tenant. (Both
delivery journeys still say 33; they are stale and this brief is not the place to fix them.)

**2. A project has no client link.** The key union across all four seeded projects is exactly
`audience, createdAt, curriculumId, description, dueDate, fields, id, key, locationId, memberIds, name,
ownerId, startDate, status, statuses`. **Zero of the four reference an organization**, and none contains
the substring `org-`. All four are internal Northwind work: CRM Migration, Mobile App Release 4.2,
Chicago Office Move, Northwind Academy Launch. `prj-mobile-release` is `audience: 'external'` and is
*about* Halcyon Clinical in prose only.

**3. The Projects spec is already designed against that missing field, and says so.**
`docs/design/specs/2026-08-23-projects.md` §2, *"The client's brief, read-only"*, specifies a project
subtitle reading *"Client engagement · Halcyon Clinical · owner Jennifer Lopez · ships 11 Sep · brief v2
imported 14 Aug"*; a header chip *"Halcyon Clinical · Enterprise · 1,200 seats"*; a read-only versioned
document owned by the client with byline *Owen Fitzgerald · VP Technology* and cc *Mei Tanaka · Clinical
Systems*; a delta panel between v1 (28 Jul) and v2 (14 Aug) with a version segmented control; **nine**
numbered brief lines each resolving to traced / untraced / out-of-scope with a destination record (lines
7 and 8 land on TKT-4809 and TKT-4805, both real seeded Halcyon tickets); **four** epics named in the
trace pane and searched in the attach drawer; and a primary action *Accept brief v2*. Its own annotation
states the gap: *"exactly zero of the four seeded projects reference an organization — so the
client-engagement shape cannot be expressed even though org-halcyon exists."*

Every record it names is real. `org-halcyon` exists with `plan: 'Enterprise'`, `seats: 1200`,
`csm: 'usr-lisa'`. `con-4` Owen Fitzgerald exists, VIP, VP Technology. `con-5` Mei Tanaka exists.
**The project cannot name any of them.** This is the strongest anchor in the commission: the screen does
not need designing, it needs a client to belong to — and an `epics` collection, which does not exist
either (`grep -rni "\bepic" src/ test/` → **0 hits**).

**4. `settings.mode` is authored and never read.** `src/store/seed/index.js` writes `mode: 'both'` with
the comment that it *"changes vocabulary and which surfaces are emphasised; it does not fork the data
model."* A grep of `src/` finds **zero readers**. The only two settings anyone reads are
`settings.orgName` (`Portal.jsx`) and `settings.businessHours` (`BusinessRules.jsx`, the SLA editor).
The product has claimed a mode switch since 2026-08-16 and has never had one.

**5. The company dimension already exists on the external ticket path and stops dead there.** `tickets`
carries `orgId` + `contactId` + `isExternal`, and the three sets are **exactly congruent — 11/11/11**,
with zero external tickets missing an org and zero internal tickets carrying one
(`{org-lumen: 4, org-parkway: 2, org-halcyon: 3, org-fernbrook: 2, none: 12}`). `contacts` carries `orgId`
on 6 of 6. `slaPolicies` derive per-company behaviour **with no company field at all** — `appliesTo` is
`{kind:'plan', plan:'Enterprise'|'Business'|'Starter'}` ×3 plus one `{kind:'internal'}`. And the portal
already resolves the reader's company and scopes a read by it: `org` is derived from `requester.orgId`,
and `orgTickets` filters `tk.orgId === org.id && tk.contactId !== requester?.id` and **is rendered** —
passed into `RequestsScreen` and listed there. The framing *"there is no company dimension"* undersells
the position: there is one, it is correct where it exists, and it stops at the ticket.

**6. The portal already has an identity, and `plan.md` has not caught up.** W13.10 (*"The portal has an
identity"*, J=5) is still unchecked, but `Portal.jsx` now holds `personId` state, a `personChoices`
roster built from whoever has raised a request, and a `setPersonId` control wired into the UI. The
requester is a *default*, not a hardcode. **This materially reduces stage 2**: the hardest part of
resolving a reader's company — knowing who the reader is — has landed.

**7. The client entities are registered in the design system and rendered almost nowhere.** `ENTITIES`
in `src/ds/tokens.js` holds **34 registrations** drawing on the 18-hue `ACCENT_HUES` palette, of which
17 hues are in use. `organization` is `{hue: 'slate', label: 'Organization', icon: Building2}` and
`contact` is `{hue: 'green', label: 'Contact', icon: User}`. **No view renders either as an
`EntityTag`.** The only appearance of either registration anywhere in `src/views/` is
`ENTITIES.contact.hue`, borrowed twice in `Learning.jsx` — once as a learner accent, and once on a
`Chip` reading *"Customer"* that draws the `Building2` glyph, which belongs to `organization`, not
`contact`. `NAV_GROUPS` in `src/App.jsx` has 15 destinations across five groups and none is named for a
company. The CRM space is the missing screen for two registrations that already exist.

**8. Scale.** 267 catalog nodes (6 product / 35 subcategory / 226 item; audiences 226 internal / 34
external / 7 both) carrying 218 `knowledgeIds` and 199 `subformIds` placements · 31 atoms (17 articles
with a `body`, 14 guides with `slides`; 29 dual-purpose, 0 orphans, 28 placed under more than one
catalog item) · 38 subforms (30 internal / 7 external / 1 both; `raises`: 32 service_request, 6
incident) · 5 forms, 4 published · 23 tickets · 5 problems · 9 changes · 7 approvals · 4 projects ·
53 tasks (474h estimated against 178h tracked, summed nowhere; 45 name a project) · 52 assets (38 carry
a `locationId`) · 13 contracts · 8 queues · 12 rules · 7 approval policies (20 approver specs + 11
`escalateTo` specs) · 4 SLA policies · 9 courses (7 internal / 2 external) · 3 curricula · 37 enrolments
(8 by contacts) · 169 lesson records (38 by contacts, 131 by staff) · 69 activity rows across 20 target
types · 6 service categories · 23 service items · 11 asset models · 9 locations · 11 job functions ·
5 automations · 11 automation runs · 17 directory people · 14 agents · 6 contacts · 4 organizations.

### Seven claims that did not survive re-measurement

Recorded so nobody re-derives them wrong. Two of these were wrong in the previous draft of this brief.

| Claim as previously stated | Corrected |
|---|---|
| `ENTITIES` holds 81 registrations — then "corrected" to 91 | **34.** `Object.keys(ENTITIES).length` = 34. The 91 was a `grep -c "hue:" src/ds/tokens.js`, which counts every hue token in the file — statuses, priorities, module tints — not entity rows. `src/ds/tokens.js` is not among the files the remediation wave has touched, so 34 is stable. This matters beyond the digit: the Projects spec's line *"ENTITIES stays an 18-hue map and smoke's registry guard is unaffected"* is about the **palette**, and a reader told the registry has 91 rows draws the wrong conclusion about how much room is left. |
| `audienceMatch` in `Portal.jsx` fails **open** | **Half fixed, and the half that matters for copying is now right.** It reads `if (!recordAudience) return false;`, guarded in smoke as *"the portal fails an undeclared audience toward hidden."* **But the line above still reads `if (!formAudience \|\| formAudience === 'both') return true;`** — the *surface* side still fails open. Both directions have to be said out loud, because a `orgMatch` copied from the nearest example would inherit the wrong half. |
| Two contacts are certified | **Three** distinct contacts hold a certified enrolment — con-1, con-2, con-4 — across 4 certified contact enrolments of 11 certified enrolments overall. Owen Fitzgerald (con-4) is the only twice-certified contact, which is what the delivery journey means by calling him out. |
| 5 published forms | **5 forms, 4 published.** `form-partner-portal` carries `published: false`, and the portal's own filter is `f.published !== false`. Smoke's comment says *"All four published forms set `productIds`."* |
| `resolveApprovers` has 5 approver kinds | **6**: `user`, `queue`, `manager`, `manager_of_manager`, `department_head`, `role` — and **all six resolve out of `ctx.directory`**, which is exactly why a contact cannot be an approver by any of them and why the seventh kind is load-bearing. |
| 5 direct `getState()` calls bypass the store | **6**: `Portal.jsx`, `Learning.jsx` ×2, `TopBar.jsx`, `CommandPalette.jsx`, and `Assets.jsx`, which was missed and is one of the heavier record views. |
| Three of the six `getState()` calls are the global-search surfaces | **Two.** `searchAll` is imported in exactly two files, `TopBar.jsx` and `CommandPalette.jsx`. Both are firm-operator surfaces. See guard 6 — this changes what the guard should point at. |

**Two numbers that move.** `bun test/smoke.js` returned **1171 passed** on this run; it read 1134 when
this brief was first drafted and 1169 an hour later. Do not quote it. The tripwire that does not move is
**29-of-31 dual-purpose and 0 orphans**, plus the newly measured **0 duplicate normalised bodies among
the 17 articles and 0 duplicate slide sets among the 14 guides**. `bun test/engines.js` returned 136.

---

## What this would look like

### The record chain

**Company — `organizations`, extended by nothing structural.** Today: `id, name, domain, plan, seats,
csm, since, healthScore` (4 rows). Two changes, neither of which is a flag. `csm` generalises to
`ownerId` — it is an owner field wearing a customer-service name, and letting `settings.mode` supply the
label (*CSM* / *engagement lead* / *account owner*) gives that dead setting its first live reader, which
is exactly what the seed comment promised. And the firm becomes row 5, pointed at by
`settings.selfOrgId`. Client-ness stays derived: an org is a client because it holds a charter.

**Contact — `contacts`, unchanged as a record.** All 6 already hold enrolments (8 of 37,
`learnerKind: 'contact'`), 38 of 169 lesson records carry a `con-` personId, and 3 contacts are
certified. Contacts are already learners and already named signers in two written specs. The gap is not
the record, it is `src/lib/approvals.js`: **a seventh approver kind, `client_contact`, resolving out of
`contacts`** rather than `ctx.directory`. That is what makes spec §6's three-signer close queue — with
*Owen Fitzgerald · Halcyon Clinical* as external countersigner — expressible. It is a seventh case in an
existing switch, not a new model.

**Request — a ticket with `raises: 'engagement'`.** Same derived priority, same routing, same rules,
same approvals, same portal. What changes is one thing: the Workspace's convert action on that record
reads *"Start an engagement"*. Costs and the counter-case are in decision 4 above.

**Charter — the first new collection.** `docs/design/2026-08-23-lifecycle-plans.md` Move VIII already
names it and already gives it three origins: *"authored here, imported read-only from the client, or
derived from a curriculum."* The Projects spec confirms the two screens are one component: *"This is the
SAME view as screen 1; the left pane differs because the charter's origin differs."* **So the client's
brief is not a second record type — it is a charter with `origin: 'imported'`.** That collapses what
looks like three new collections into one.

The same lifecycle-plans sentence sets requirements the previous draft dropped: a charter is done when
one record exists with an origin *"plus a named owner, an audience (internal/external/both), a target
date, and at least one outcome line"*, and *"Every charter outcome traces to at least one epic."* Those
are in the shape below.

```
charter { id,
          orgId,               // WHOSE charter. Set on every charter — org-self when authored
                               // internally. This is what makes "an org is a client because it
                               // holds a charter" a ONE-hop derivation, so a client can exist
                               // between winning the work and creating the board.
          projectId,           // NULLABLE. A charter may precede its project.
          origin: 'authored'|'imported'|'derived',
          audience: 'internal'|'external'|'both',   // required by lifecycle-plans Move VIII;
                                                    // it is the gate screen 6 needs
          ownerId,             // OUR named owner — a directory id, always present
          ownerContactId,      // the client's byline, on an imported charter: con-4
          ccContactIds[],      // con-5
          targetDate,
          version, supersedesId,   // v2 points at v1. Without this the specced delta panel
                                   // and the v1|v2 segmented control are not expressible.
          importedAt,          // null unless origin = 'imported'
          status: 'draft'|'proposed'|'accepted'|'superseded',
          lines[] { id, seq, text,
                    source,    // null when authored; { ticketId, fieldId } when the prose
                               // already exists as a ticket answer. NEVER a copy of the answer.
                    trace } }  // { state: 'traced'|'untraced'|'out_of_scope',
                               //   epicIds[], reasonTicketId }
```

Note what is *not* on it: `ownerOrgId`. The previous draft carried both `ownerOrgId` and a two-hop
derivation through `project.orgId`; one field named `orgId` does the work of both, and read-only-on-our-
side is then `charter.orgId !== settings.selfOrgId && origin === 'imported'`, derived rather than
stored twice.

**Epic — the second new collection, and it is not optional.** `epic { id, projectId, name, ownerId,
charterLineIds[] }`. Spec §2 renders epic chips on every traced line, a `MultiSelectFilter` reading
*"Epic (4)"*, an attach drawer searching *"Search 4 epics…"* with a permanent *"Create epic — Consent
copy"* row, a muted count line naming all four by name, and the reference line *"Release readiness is
referenced by 4 work items, the milestone 4.2 submitted to the App Store, and brief lines 3 and 5."*
None of that renders off a dangling id array on the charter. The delivery journey names the same gap
from the other side: the state keys *"hold no `documents`, `briefs`, `charters`, `epics` or
`outcomes`."* Spec §1 registers `epic` as an entity in purple, reusing the mid-tier grouping hue.

**Project — four references and a type, no new collection.**
`project.type: 'internal'|'client_engagement'|'course_build'` (spec §1 already draws it as a
three-option segmented control) · `project.orgId` · `project.clientContactId` · `project.charterId` ·
`project.sourceTicketId`. An engagement is a project *type*, not a record. An `engagements` collection
is warranted only when one client needs two projects under one brief, one budget or one signer — see
Q4; defer it, because it slots in above `projects` later without changing anything below.

**One more field, from the three-product test.** `enrollment.projectId`. The delivery journey measures
the gap exactly: *"`tsk-aca-08` 'Pilot with Sam's 30-day onboarding cohort' and Sam's five enrolments
are the same event and share no field"*, and the enrolment keys *"carry `assignedById` and no
`projectId` and no `taskId`, so the closure cannot cite the pilot's own result."* It is one field, it is
the join that makes the engagement→training leg of the three-product thesis expressible by reference
rather than by prose, and it belongs in stage 1 beside the other four project references.

### How the client's document actually arrives

The commission asks for an *ingestion point*, and a brief that never says how a document gets in has not
answered it. `plan.md` forbids a backend, so there is no upload endpoint and no email drop. Three
mechanisms are available client-side, in order of what they prove:

1. **Paste-and-split (recommended).** A textarea, one blank-line-delimited block per line, producing
   `lines[]` with `seq` and `id` assigned. This is what authors spec §2's nine numbered blocks. It is
   the smallest thing that makes the screen real, and it demonstrates the actual thesis — that the
   client's prose lands as an addressable record, not as a `description` string.
2. **Promote from a ticket.** Where the prose already exists as a ticket answer, the line carries
   `source: {ticketId, fieldId}` and renders the answer at its own address. **A caveat the previous
   draft missed: zero seeded tickets carry `answers`** — 22 of 23 carry a `subformId`, and the client's
   words live in `ticket.description`, a plain unaddressable string. `answers` is written only at
   runtime — by `Portal.submit()`, `src/lib/servicerequest.js` and the Workspace's seat purchase — and
   read back off the ticket in exactly one place, the portal's own request detail. So the promote path
   works for a ticket raised inside the demo and has no seeded example to design against. Seeding one is
   part of stage 0a.
3. **File read via `FileReader`.** Plain text or Markdown, no server. Worth having; not worth blocking
   on.

**What must not happen:** the charter accepting free-typed internal prose alongside imported client
text. The moment it does, spec §2's thesis — *"Client input and internal plan are two objects joined by
a trace, never one editable description field"* — collapses back into one editable description field
within a release. That is the same failure the delivery journey already measures today: Owen's words
sit in a ticket and are **retyped** into `task.description`, *"with no id joining them and no way to
tell which is current."*

### The ingestion moment copies nothing

| | What the *Start an engagement* action does |
|---|---|
| **Copied** | Nothing. Not the client's prose, not an atom, not a task description. |
| **Referenced** | The project and the charter are created **atomically, in one write**, because they point at each other: `project.orgId`, `project.clientContactId`, `project.sourceTicketId`, `project.charterId` and `charter.projectId` are five references written together or not at all, and referential integrity has to be asserted in **both** directions or the pair can disagree. `charter.projectId` is nullable only for the earlier state — a charter that exists because an enquiry was accepted, before anyone made a board. `charter.orgId` is never null. |
| **Cited, not duplicated** | A charter line whose prose is already a ticket answer carries `source: {ticketId, fieldId}` and renders the answer at its own address. |
| **Traced** | `line.trace.epicIds[]` → `epics`, many-to-many, three states, out-of-scope carrying a destination record. |
| **Derived, never stored** | That Halcyon is a client (it holds a charter — one hop, via `charter.orgId`) · read-only-ness (`charter.orgId !== settings.selfOrgId`) · completeness (traced lines / total) · effort roll-up (474h estimated / 178h tracked across 53 tasks, derivable today, summed nowhere). |
| **Versioned** | The charter. v2 carries `supersedesId` → v1, which is what the specced delta panel and the v1 \| v2 segmented control diff against; the trace survives per line id. |

### The company dimension, in one table

All **34** collections are classified. Seven were missing from the previous draft and two of those
mattered.

**Records — the record is *about* one company (13).**

| Collection | n | How it carries company |
|---|---|---|
| `tickets` | 23 | **Stored** `orgId`, required. Correct on 11 today; the other 12 backfill to `org-self`. |
| `problems` | 5 | **Stored.** `linkedTicketIds[]` (6) is the deliberate crossing — see below. |
| `changes` | 9 | **Stored.** Touches a company's estate via `assetIds[]`, `affectedLocationIds[]`, `affectedCatalogItemIds[]`. |
| `approvals` | 7 | **Stored** — the *subject's* company. The approvers may sit elsewhere; see §identity. |
| `tasks` | 53 | **Stored** (45 of 53 name a `projectId` and inherit it; storing avoids a null branch on the other 8). |
| `projects` | 4 | **Stored.** The one the design record already assumes exists. |
| `assets` | 52 | **Stored.** Each client has its own estate. |
| `contracts` | 13 | **Stored.** Whose money paid for it is the company key. |
| `enrollments` | 37 | **Stored** — the learner's company at enrolment time. The *course* it points at is not scoped. |
| `contacts` | 6 | **Stored.** Already correct on 6 of 6. |
| `automationRuns` | 11 | **Stored** — and it has to be, because there is nothing to derive from: the keys are `id, automationId, status, mode, trigger, startedAt, durationMs, items, steps, error` and there is no reference to the record the run fired against. Worse, `trigger` denormalises the client's name into prose — `"TIC-4821 created — Lumen Retail Group (Enterprise)"` — which is `activity.targetLabel`'s leak in a second collection. |
| `activity` | 69 | **Derived** through `targetId` → the target record's company. Storing it would denormalise a fact that can drift. Keys are `id, at, actorId, verb, targetType, targetId, targetLabel, detail` — no scope field, and none should be added. |
| `lessonRecords` | 169 | **Derived** through `personId` → `contact.orgId` (or `org-self` for a `usr-`). Keys are `id, knowledgeId, personId, source, courseId, at`. Same reasoning. |

**Content — the firm's method, published to companies by grant (8).**

`catalog` (267 nodes) · `knowledge` (31) · `subforms` (38) · `forms` (5) · `serviceCategories` (6) ·
`serviceItems` (23) · `courses` (9) + `curricula` (3). Each gains `orgIds`, **an explicitly present key
whose value may be `null`** meaning *everyone*. `null` is the value on every row today.
`serviceCategories` goes wherever `serviceItems` goes, for the same reason the catalog tree is granted
as a tree and not as leaves: granting a leaf under an ungranted branch is the shape this brief rejects
for the help catalog, and it would be no better here.

**Capacity and policy — no company field at all (7).**

`queues` (8) · `rules` (12) · `approvalPolicies` (7) · `slaPolicies` (4) · `automations` (5) ·
`assetModels` (11) · `jobFunctions` (11) — **absence of the key is the statement**, per smoke's own
precedent: *"an absent key and 'touches nothing' are different claims."* A queue is the operator's
capacity, deliberately spanning clients; that is what lets one firm serve N. `slaPolicies` already
prove the pattern: per-company behaviour derived from `org.plan`, zero company fields.

**Registry and session — the subject of the migration rather than participants in it (5).**
`organizations` (4 → 5, becomes the company registry itself) · `directory` (17) and
`agents` (14) — the operator's staff, so `org-self` by construction; a firm consultant working across
clients is **one** directory record entitled to N companies, not N records · `currentUser` and
`settings` — session and instance config, and where `selfOrgId` lands.

**And one genuinely ambiguous collection (1)**, whose verdict the previous draft dropped: **`locations`
(9) is per-company with a firm-owned subset.** It is a self-referencing `parentId` tree today — 3
regions, 3 offices, 1 datacenter, 1 warehouse, 1 remote, all Northwind's. In a firm model a client has
sites too, so `assets.locationId` — **38 edges** — must resolve to a location of *that* company. Autotask
models exactly this rule: *"If ticket.companyID is updated then ticket.companyLocation must have
companyID = ticket.companyID."*

13 + 8 + 7 + 5 + 1 = **34**, which is the whole of `STATE_KEYS`. Nothing is left unclassified, because
this document's own standard — *an absent key and "touches nothing" are different claims* — applies to
the document as much as to the seed.

**The crossings that must be allowed**, or the product breaks: `problems.linkedTicketIds[]` (6 — a
firm-side outage hits N clients); `projects.memberIds[]` (25 — an engagement mixes firm and client staff
by definition, which is why it needs to become `{id, role}` rather than a bare id array); the learner ×
content joins (8 contact enrolments, 169 lesson records); queue membership; and every approver spec of
kind `queue` (6) or named `user` (7). **`assets.locationId` is not on this list** — it gets a
same-company *constraint*, which is a different thing and is the one guard 3 would otherwise let through
unexamined. A design that forbids all crossing is as wrong as one that guards none.

**Two structural notes.**

**Company is orthogonal to W12.1's class tier and is not a level in the catalog tree.** Company-above-
class gives 267 nodes × N clients and duplicates 218 + 199 placements with them — 2,136 nodes at N=8,
which is Wired CIO's client count and appears nowhere in this repo — a
Rule 0 breach on day one, and the 29-of-31 assertion dies with it. The portal already does the
orthogonal thing: `audienceMatch()` gates one shared tree and company scope is its sibling, computed in
the same filter chain. The 2026-08-23 decision already drew this line for class (*"Class is an
admin-side grouping"*); company is stronger — it is never a level a user navigates. **W12.1 ships
unchanged and does not wait on this.** [Superseded on this point — noted 2026-11-28. The class tier was withdrawn on 2026-11-27 together with plan item W12.1: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6).]

**One hue note, flagged rather than proposed.** `plan.md`'s Held section carries an open naming
question: *"`slate` is proposed and `slate` is already `release` + `organization`, so every hue in the
18-hue map is now doubled at least once."* Verified — `slate` is registered for exactly `release` and
`organization`, and W12.1 proposes it for `class`. The Clients space is what turns `organization` from a
registered-but-unrendered row into a first-class rendered entity, which raises the stakes on that open
question. Flagging it against plan.md; not proposing a hue.

### Six screens, one thesis each

| # | Screen | What it argues |
|---|---|---|
| 1 | **Clients** | A company is a desk, not a row. The readiness strip counts relationships and each count is a filter switch. **Five counts plus a muted sixth**, matching W12.3's AC and the shape spec §1 draws: *clients with no owner* · *accounts with no contact* · *charters unaccepted* · *engagements with no signer* · **the type slot** (on a client engagement it reads *brief outcomes untraced*, on an internal project *outcomes untraced*, per spec §1's own annotation) · muted: *0 orgs without a plan*. Flat list with a search box; **not** a second tree. |
| 2 | **Inside a client** | One org record, **three derived facets — support account, engagement client, academy audience — never three records and never a flag.** The same node card the catalog and the project already use, which is W12.7's `NodeCard`. |
| 3 | **The enquiry on the bench** | An inbound client request is a ticket at a different address. The pipeline is a queue with its own status list; the routing is the rule trace that already runs, with its `explain()` output visible. |
| 4 | **Start an engagement** | One act writes five references atomically and copies nothing. The confirm panel names each reference and what it points at before it commits. |
| 5 | **The client's brief, read-only** | *Already specced. Needs `project.orgId`, a charter and an `epics` collection — not a redesign.* |
| 6 | **The engagement, from the client's side** | The portal shows the engagement the client paid for, scoped by **org**, gated by `charter.audience` — milestones, gates and the delta, never internal work items. **This is not a one-line change:** `STORE_SLICE` in `Portal.jsx` names 21 collections plus `currentUser` and `settings`, and neither `projects` nor `tasks` is among them. |

---

## Rule 0 across a company boundary

**Rule 0 does not need to bend, and I am not proposing that it does.** The company boundary is not a
property of the content: scope belongs to the *reader* and to the *placement*, never to the atom's body.
That is not a proposal, it is what already ships — `cur-customer-admin` is one curriculum over two
courses serving 6 external learners across all four organizations with zero per-org copies, and 10 of
the 10 atoms those courses carry also sit in the catalog while 9 of the 10 also sit in an internal
course. **The multi-company content case is running in the seed and nobody noticed, because company was
never modelled on the atom.**

This is also where I overrule the source investigation. Investigation 04 §6 proposed
`atom.ownerOrgId` — *"the atom's existing three-way audience control gains an owner"*. **Reject it.** An
owner on the atom is the field that makes per-client atoms authorable, and once they are authorable they
will be authored. The atom gains a **grant**, never an owner.

### The three kinds of atom — three is the wrong shape, not the wrong number

Do not type the atom. An enum of `firm-ip | client-private | client-visible` repeats the mistake
`audience` only gets away with because there are exactly two audiences — `both` is not a third kind, it
is a grant to two audiences collapsed into a value. With N clients you would be enumerating 2^N. Model
**one fact**: `orgIds`, a publish grant. `null` = every company (the firm's IP); `['org-halcyon']` = one
client. The three named kinds fall out as configurations, and so does the fourth a three-way enum
silently forbids — client-owned, firm-visible.

**Where this comes from, stated precisely.** `docs/research/2026-08-16-customer-service-and-training.md`
carries a **MUST** that puts `brandIds` on knowledge atoms, subforms and macros and a singular `brandId`
on Conversation, against Zendesk limits verified at 5 brands (Suite Growth/Professional, Support
Enterprise) and 300 (Suite Enterprise/Enterprise Plus). **The array-on-content / singular-on-transaction
asymmetry is the precedent I am borrowing, and I am borrowing only that half.** The same MUST also puts
`Brand` *above* Product as a navigable root with its own help centre — and this brief says company is
never a level a user navigates. That is not a contradiction to paper over: **brand and company are two
different axes** and the MUST is untouched. Brand is a face of the operator's offer; company is who is
allowed to read it. Northwind with two brands serving N clients needs both, and both are set-valued
grants on the same atom. Whether they should be one field or two is Q6.

### Where the atom does not go: an owner field

The atom gains a *grant*, never an `ownerOrgId`. Client-owned confidential material — the client's own
runbook the firm must read to do the work — goes in a **second collection, named now**:

```
clientDocument { id, orgId, title, body, version, supersedesId,
                 uploadedById, uploadedAt, confidential: true }
```

It is not searchable by the coverage matrix, not referenceable from a course module, and not placeable
in the catalog — those three refusals are what stop it becoming an atom by another name. It lands in
stage 3 with the rest of the content scope, and the binding rule holds from today: **the first
confidential client runbook does not become an atom with an `orgId` on it.** That is how Rule 0 dies
quietly.

This is the market's answer as well as mine. Autotask splits exactly here — knowledge articles *"are not
organization-specific"*; documents *"are always related to a specific organization, the owner
organization… can even contain confidential information."* **So this chain has two new prose stores, not
one: the charter and the client document.** Both are bounded, both are named, and neither is a notes
field.

### The two-dimensional scope, and where it renders

```
WHO   = audience : 'internal' | 'external' | 'both'    ← the KIND of reader.       Unchanged.
WHOSE = orgIds   : null | [orgId, …]                   ← WHICH companies' readers.  New.

visible = audienceMatch(atom.audience, surface.audience) && orgMatch(atom.orgIds, reader.orgId)
```

**`orgMatch` must fail closed on both sides, and this has to be said twice because the nearest example
only gets it right once.** An **undeclared grant does not ship** — `orgIds === undefined` is hidden, not
public. And an **unresolved reader company sees nothing** — `!reader.orgId` returns `false`, not `true`.
The second one is the trap: `audienceMatch`'s first line is
`if (!formAudience || formAudience === 'both') return true;`, so a function copied from the nearest
example would return `true` for every reader whose company has not resolved — which is every reader
until `settings.selfOrgId` lands in stage 2, the exact window stage 3 is scheduled against.

**Do not put the second dimension in the audience tile group.** `TileGroup` in `src/ds/forms.jsx` is
`{ value, onChange, options, columns, accent, className }` — a single-select over a fixed small set that
structurally cannot hold a set. Audience is a closed taxonomy; scope is a set over a growing collection.
Rendering both with one control is the actual design error. The shape that works, in components that
already exist: the three-column tile group stays exactly as it is; one segmented scope row beneath it
(*Every client* / *Selected* with a chip list, plus search above ~12); the tile's existing hint becomes
computed (*"Staff and customers see the same atom — at 3 of 8 clients"*); and a second `Chip` joins the
header row beside the audience chip, which is already how this design system shows two independent facts
about one record.

### The fork problem, and the one honest limit

> *Client A needs the firm's atom with one paragraph changed.*

**The question is malformed, and that is the finding.** "One paragraph changed" is four different
problems that look identical in a diff.

| The paragraph is… | The answer | Copies a body? |
|---|---|---|
| A **fact** — a name, a URL, an SLA number | A **variable**. `{{key}}` resolved at render, unresolved tokens rendering as a visible chip. Already specified in this repo's research as `Variable { key, value, scope: 'tenant'\|'product' }` — note the scope enum already anticipated a tenant. | No |
| A **condition** — true at A, false at B, both correct | A **conditional block**. The same research grants any block an `audience[]` that renders on intersection; extend the same array to companies. | No |
| A **frame** — same content, different preamble, this client's cutover is on a Sunday | A **placement**. `src/store/seed/catalog.js` already settled this in its own words: *"This does not breach Rule 0. Rule 0 governs KNOWLEDGE and SUBFORMS — the content… What is duplicated is a navigational leaf, which is the cheap thing."* The research defines `LessonRef { id, knowledgeId, required, overrideTitle?, …, framing }` with **"no content field"** in bold, and smoke's lesson walker already parses placement objects (`typeof l === 'string' ? l : l?.knowledgeId`). | No |
| A **genuine disagreement** — client A's method really is different | A **new atom, client-owned, carrying `derivedFrom`**. Say so out loud rather than dressing it as an override. **This is Q5 — it is not mine to decide.** | No — but see below |

**Reject overlays.** A per-company patch record holding a replacement paragraph is a copy with a nicer
name: a content body living outside `knowledge`, unreachable by search, uncovered by the coverage
matrix, invisible to drift, unlintable — and it makes the atom un-reviewable, because nobody can read
"the atom" any more, only N resolutions of it.

**The repo has already run this experiment and lost.** `docs/worklog.md`: *"13 of 14 service approvals
never fired. Three causes: forked intake copies meant policies keying on canonical subform ids never
matched…"* A fork is not a duplication of content, it is a **severance of references**, and the forked
copy kept rendering perfectly while the machinery it fed stopped existing.

**The honest limit, and it goes to Phil.** `CLAUDE.md` is explicit: *"If a feature needs to duplicate an
atom to work, it does not belong here. Bring it to Phil."* The fourth row is not a Rule 0 breach —
nothing is copied *by the system* — but it *is* a Rule 0 **escape hatch**, and the product has no drift
signal on it. When the firm improves `kb-triage-basics`, the client atoms derived from it do not change
and nobody is told. That is the 13-of-14 failure returning in a new costume: the derived atom renders
fine while the improvement stops reaching it. So the decision is **Q5**, with the three sub-answers
already in hand:

1. It is not a system copy — a human authors it, and the guard can prove the lineage.
2. **It will be misused for cases 1–3 unless the drift reading ships with it**, because deriving is
   easier than authoring a variable — and Rule 0 becomes culturally dead while every assertion stays
   green.
3. Without it, a client whose method genuinely differs has nowhere to go except a second prose store or
   an overlay, both of which are worse.

**My recommendation, not my ruling:** ship it *with* the mitigation, which is a reading, not a rule —
*"3 client atoms derive from this one; the source changed 12 days ago"*, rendered on the atom, plus a
guard that `derivedFrom` resolves to a real atom and not to itself (the same shape as the existing
`copyOf` assertions in `test/smoke.js`, which already assert *"copyOf points at a real item"* and
*"copyOf is not itself"*). Cheap. But Phil takes the decision.

### What is already broken today

**The counter leak — live, and it looks like a feature.** All 31 atoms carry a stored `views` aggregate
(**95,152 total**) and stored `helpfulYes`/`helpfulNo` (**8,489 helpful votes**). The customer-facing
portal renders, verbatim: `{atom.helpfulYes.toLocaleString()} other people have marked this article
helpful.`, plus three `found this helpful` sites. On a shared firm-IP atom that sentence tells client A
that other clients exist and roughly how many people they have. **Nothing about the atom leaks; the
counter does.**

Be precise about the blast radius, because the previous draft was not: `views` is rendered on the
**agent** side only (`Knowledge.jsx`, three sites) and `Portal.jsx` renders it **zero** times — the
2026-08-23 decision deliberately drops it there. Under reading (b) the firm-side numbers are not a leak
at all; the operator seeing everything is the product. **The leak is the portal's four `helpfulYes`
sites, and it becomes a firm-side leak the moment a client admin gets an author surface.** The
2026-08-16 research already ruled *"Never store aggregates"* for an unrelated reason; under
multi-company that hygiene rule becomes the confidentiality rule:

> **Content is shared. Counters are not. Every reader-side number is derived, and derived within the
> reader's company scope.**

It costs nothing structurally — the 169 lesson records are already keyed
`{id, knowledgeId, personId, source, courseId, at}`, so scoping a count is a filter on
`personId → orgId`. The stored `views` / `helpfulYes` / `helpfulNo` fields are the only things that must
go. The same `scopeFor(viewer)` parameter applies at the derivation (not the render) for the coverage
matrix, the reuse inspector and the drift signal: cross-company for the firm, company-filtered for a
client.

**Sixteen atoms are not portable.** **16 of 31 atoms hardcode the literal string "Northwind" — 30
occurrences.** Only 15 are portable today, and `src/store/seed/knowledge.js` says the agent-enablement
cluster (triage, writing, escalation, macros, reading a ticket, SLAs, angry customers, closing — eight
atoms) is *"authored to a higher standard because the Support Agent curriculum composes it verbatim."*
**The seed is telling us which content is firm IP.** The variable mechanism is therefore a *prerequisite*
for shared atoms, not a nicety: 16 atoms cannot be firm IP at all until it exists.

**The audience guard covers 0 atoms and 0 subforms.** `'every catalog node declares an explicit
audience'` walks `seed.catalog` — 267 nodes. Every atom and subform happens to declare an audience today
(verified: 0 undeclared of 31 and of 38) and **nothing asserts it**. Extending that guard to the two
collections it misses is the cheapest item in this brief and should land before any company field is
added.

**Rule 0 is enforced only indirectly.** The dual-purpose share (29/31) and the zero-orphan check would
both pass happily on a seed containing N identical copies of `kb-triage-basics`. **Nothing today would
fail the build on a duplicated body** — verified: no normalisation or body-comparison assertion exists
in `test/smoke.js`. The baseline to lock in is clean but it has two shapes, not one: **0 duplicate
normalised bodies among the 17 articles that have a `body`, and 0 duplicate normalised slide sets among
the 14 guides that have `slides` instead.** A guard written against `body` alone fails the build on day
one on 14 atoms.

### Training across companies

**One firm curriculum serves every client's people. Do not give each client their own copy.** This is a
description of what ships, not a proposal: `cur-customer-admin` is one curriculum over two courses
(`crs-customer-onboarding`, `crs-customer-admin`, the product's only two external courses), carrying all
8 contact enrolments, 6 distinct learners, spread Lumen 2 / Halcyon 3 / Parkway 1 / Fernbrook 1 by learner
across all four orgs. There is not one per-org course, module or atom. The company axis lives entirely
on the learner (`contact.orgId` + `learnerKind: 'contact'`) and the content knows nothing about it.

What must be added is small and none of it touches content: **enrolment reporting scoped by company**
(progress is already derived from `completedLessonIds`, so there is no aggregate to leak — only a list
to filter); **the certificate becomes the firm's** (`certificateName` is *"Northwind Certified
Storefront Administrator"* today; under a firm it is the firm's certificate carried by learners at N
companies, which is the commercial point); and **a client who wants their own course gets a client-owned
container over firm-owned atoms** — Curriculum → Course → Module → Lesson-as-reference is already exactly
this shape, ownership sits on the container, the atoms stay shared, nothing forks.

**The failure to refuse:** N `Support Agent` curricula, one per client. N things to maintain, N drift
surfaces, and the reuse claim dies the first time the firm improves its triage lesson and N−1 clients do
not get it. The only legitimately per-client artifacts are the **enrolment**, the **ordering** and the
**framing**.

---

## Prior art

Fetched and re-fetched 2026-08-25. Confidence follows the repo's convention: **Verified** = re-fetched
from vendor primary documentation this session, quotations verbatim. **Reported** = secondary source,
primary page unreachable (`docs.connectwise.com` redirects to an auth gate; Scoro's help centre 403s).
**UNVERIFIED** = named individually and may not be promoted to fact. Per investigation 03's rule —
*"Negative claims ('no PSA does X') are the most dangerous kind and are always listed here, because
absence of a search result is not evidence of absence"* — **no market-wide negative in this document is
marked Verified.**

### The five findings that matter

**1. Autotask publishes the constraints, not just the fields — and draws exactly the line RelayHQ
needs.** *(Verified.)* On `Ticket`: `contactID` — *"Contact.companyID must = ticket.companyID or the
parentCompanyID of ticket.companyID"*; `projectID` — *"projectID must be associated with the same
company as the ticket (ticket.companyID)"*; `opportunityID` — *"Opportunity.companyID must =
ticket.companyID"*; and `companylocationID` — *"If ticket.companyID is updated then
ticket.companyLocation must have companyID = ticket.companyID."* On `Project`: `companyID` is *integer,
Read-Only, Required* and *"Project.companyID cannot be updated"* — a project's client is immutable from
birth. **The useful fact is the negative one, and it is a *documented* negative rather than a market-wide
one:** `queueID`, `ticketType`, `ticketCategory`, `billingCodeID` and `serviceLevelAgreementID` carry no
company constraint in the field documentation at all. A product with tens of thousands of MSP tenants
arrived independently at *tenant the transaction, not the definition*.

**2. Autotask's knowledge article has no `companyID`, and confidential client material lives in a
different collection.** *(Verified.)* The REST `KnowledgeBaseArticles` entity's fields are exactly
`articleCategoryID, createdByResourceID, createdDateTime, errorCodes, id, isActive, keywords,
lastModifiedByResourceID, lastModifiedDateTime, publish, referenceLink, title` — no company. The docs
say articles *"are about solving problems with devices. They are not organization-specific"* while
documents *"are always related to a specific organization, the owner organization. They contain
information about the specific organization and can even contain confidential information."* Visibility
is then a **publish audience**. **This is Rule 0's external analogue, proven in a product where ticket,
project, contact, contract, opportunity and location all carry an enforced company link and the article
deliberately does not** — and it is the direct precedent for `clientDocument`.

**3. Freshservice built tenancy, then carved out precisely the two things this brief is about.**
*(Verified.)* Its scope documentation carries a list headed *"Permissions elevated to 'Account-wide' when
granted at any other access level:"* — and the two items are *"View/work/manage Projects"* and *"View
Solutions tab"*. A vendor with every commercial incentive to tenant everything refused to let a tenancy
boundary scope projects or the knowledge base. Strongest external corroboration of Rule 0 in the set.

**4. ServiceNow grades domain separation per application, and gives the customer-facing portal nothing.**
*(Verified.)* Four levels — *No support* (*"The domain field may exist on data tables, but no logic
exists to manage data"*), Basic, Standard, Enhanced. Service Portal: **No support**. Knowledge
Management: Standard. Service Catalog: Standard. Project Portfolio Management: Basic\*. CSM: Basic.
**The portal is where multi-company gets expensive; knowledge is not the thing to be scared of.** Its own
architects reduce the whole decision to one question — *"Is it based on a legal / regulatory
requirement?"* — adding *"Rule #1, 2 and 3: Do whatever you can to avoid domain separation"*, that *"it
is not recommended to apply domain separation to already live (in production) instances"*, and the
upgrade tax: *"every process domain requires complete testing before each upgrade therefore upgrade is
very time-consuming."*

**5. What the client actually wrote is not a first-class record in any product whose primary
documentation I could read.** *(Verified positives; the market-wide negative is not claimed — see below.)*
Certinia's chain is `Opportunity → OpportunityLineItem → Product2.Project_Template__c → Project`, and the
`CreateProjectFromTemplateAndOpportunityRequest` call carries exactly three arguments —
`opportunityId, templateProjectId, startDate` — plus a project name set as a property; the specification
mechanism is the template lookup on the Product, not any document. HubSpot's projects object carries
whichever deal properties a workflow enumerates. Autotask's `Project` entity has no brief record.
**Against that, RelayHQ has already *specified* a versioned, client-owned brief with per-line trace
states including out-of-scope-with-a-destination-record, and simply lacks the field to hang it on. The
design already exists and the field does not — that is the differentiating position, and it stands
without any claim about what the rest of the market does not have.**

Two further notes. **Zendesk deliberately refused to build isolation** *(Verified)*: *"Brand is also a
ticket value added to all your tickets"*, then *"End users and organizations do not have a brand value.
They belong to the account, not a brand. You cannot segment end users or orgs by brand."* Limits: five
brands on Suite Growth/Professional and Support Enterprise, 300 on Suite Enterprise/Enterprise Plus.
Multibrand is presentation dressed as tenancy, and buyers will still read 300 brands as 300 tenants —
name the distinction rather than compete on count. And **Autotask ships internal ITSM for the client
inside the operator's instance, priced per seat** *(Verified)*: Taskfire, *"an extension to the Client
Portal… a secure, private, interactive service desk for your clients' internal IT staff that is
integrated with your own Autotask instance"*, where *"Tickets can be transferred between you and the
client"* and *"For each individual Taskfire user license, you will incur a fee."* A live, priced
precedent for three-products-on-one-substrate at multi-company scale — and the hand-off is a record move,
not a copy.

### Gap analysis — RelayHQ as-built vs the market

Every "RelayHQ today" cell measured this session. *Matters?* is judged against Phil's ask, not general
completeness.

| Capability | RelayHQ today | Market standard | Gap | Matters? |
|---|---|---|---|---|
| **Company record** | Partial. `organizations` = 4 rows, `id, name, domain, plan, seats, csm, since, healthScore` — a customer-support account, not an engagement client | Company is the root record; Autotask carries `companyType` and `parentCompanyID` | No engagement facet, no hierarchy, no operator row | **must** |
| **Ticket → company** | **Present and correct.** `orgId` + `contactId` + `isExternal`, congruent 11/11/11 | `companyID` required on create (Autotask) | None | done |
| **Project → company** | **Absent.** 0 of 4 projects reference an organization | `Project.companyID` — Read-Only, Required, immutable | **The single missing field. This is the whole of the ask** | **must** |
| **Ticket → project** | Absent. Tickets carry `links` (13 of 23) and `catalogItemId`; nothing points at a project | `Ticket.projectID`, same-company constrained | No path from an inbound request to a delivery container | **must** |
| **The ingested document** | Absent as a record. `project.description` is one editable string; 0 seeded tickets carry `answers` | Certinia carries 3 arguments and a template lookup; HubSpot carries mapped deal properties; Autotask's Project has no brief record. **No product's primary docs I could read carry the client's prose as a record — but four vendors' docs were unreachable, so this is not a claim about the market** | RelayHQ has designed it and lacks the field | **must** |
| **Epic** | **Absent.** `grep -rni "\bepic" src/ test/` → 0 hits; the delivery journey lists `epics` among the missing collections | Every PSA has a WBS tier (Autotask `Phase`, ConnectWise `Phase → Sub-phase`) | Spec §2's trace pane, filter and attach drawer are unbuildable without it | **must** |
| **Knowledge scoping** | None, and correctly so. 31 atoms, no owner field, 29 dual-referenced, 0 orphans | Autotask: no `companyID` on articles. Zendesk: one article, N user segments. Freshservice: Solutions account-wide | Nothing to fix — the market agrees with Rule 0 | done |
| **Client-private content** | **No home.** Everything is an atom or a subform | Autotask splits it into a second, org-owned collection | Named in this brief as `clientDocument`; stage 3 | **must** |
| **Publish audience on an atom** | Partial. `audience` is a *class* of reader (internal/external/both), not a *set of companies* | Autotask "Publish To"; Zendesk user segments | The three-way audience is the right shape; it needs a company grant beside it | should |
| **Isolation / tenancy** | None — verified zero hits across `src/` and `test/` | ServiceNow domain separation; Freshservice workspaces; Zendesk brands | None, **and this is correct and should stay that way** unless Q1 says otherwise | see Q1 |
| **A mode switch** | **Authored and never read** (`mode: 'both'`, zero readers) | Freshservice: single-workspace accounts see no workspace UI at all | The product claims a mode switch that does nothing. This brief gives it its first reader | should |
| **Commercial record** | `contracts` (13) point at **vendors and assets** — Adobe, Cisco, Salesforce, Dell, CrowdStrike | Autotask `Contract` *"specifies a billing arrangement with a Company"*; ConnectWise `Agreement` | There is no commercial record between an org and a project | see Q3 |
| **Company hierarchy** | None on organizations. But `locations` already ships a working self-referencing `parentId` tree (9 rows) | Autotask `parentCompanyID`; HaloPSA's four levels (Top Level → Customer → Site → User) | The pattern exists in the codebase, just not on orgs | defer |
| **The portal** | Single-brand (`settings?.orgName \|\| 'Northwind Systems'`), but **already resolves the reader's org and already scopes a read** via `org` + `orgTickets`, with a live person switcher | The most expensive surface everywhere. ServiceNow Service Portal: No support | One portal scoped by the viewer's org is cheap and right; N branded portals is the trap. `STORE_SLICE` lacks `projects` and `tasks` | should |
| **Training across companies** | 9 courses, 3 curricula, 37 enrolments, 8 by contacts across all 4 orgs, none company-scoped | **CloudRadial ships a client-facing course builder, exams, certificates of completion and per-client tracking inside the MSP's portal, alongside a separate knowledge base / company intranet** *(Verified)* | Narrower than previously thought — see below | **should** |

### What must not be claimed

- **"No PSA or ITSM tool trains a client's staff" is now known to be false.** *(Verified.)* CloudRadial —
  an MSP client-portal product — states that *"Building your own courses and exams in CloudRadial is easy
  and requires very little training to use the course builder effectively"*, that *"You and your client
  can see who has taken which courses, sends certificates of completion, and notifications to client
  management"*, and offers an optional third-party course catalogue. **Do not make the training claim in
  its old form to Phil, a client, or a slide.** The narrower claim that survives — and it is still
  differentiating — is that **CloudRadial's knowledge base / intranet and its learning centre are
  presented as separate features and its page does not say whether course content is the same records as
  the help content.** Whether any vendor composes *the same atom* into deflection, agent enablement and
  training is **UNVERIFIED** and must be checked before it is said.
- **"Nowhere in the market is the client's written brief a first-class record"** is an **UNVERIFIED
  negative** and is not asserted anywhere in this document. The positives in finding 5 are verified; the
  negative is not, and cannot be, on a survey where ConnectWise is behind an auth gate and Syncro,
  Atera, Kaseya BMS and Teamwork have no reachable primary entity documentation.
- **ConnectWise**: every claim about it is *Reported*. Do not design against the ConnectWise record chain
  without a logged-in read.
- **Syncro, Atera, Kaseya BMS, Teamwork**: no reachable primary entity documentation. Characterise
  nothing.
- The **"$97 million wasted per $1 billion invested"** figure that circulates in sales-to-delivery blogs
  is from PMI's 2017 *Pulse of the Profession* and refers to poor project performance overall, **not** to
  scope creep or hand-off loss. Quoting it the common way is a fact-check failure.

### Sources

Autotask REST — Tickets: `https://www.autotask.net/help/developerhelp/Content/APIs/REST/Entities/TicketsEntity.htm` ·
Projects: `https://www.autotask.net/help/developerhelp/Content/APIs/REST/Entities/ProjectsEntity.htm` ·
Companies: `.../CompaniesEntity.htm` ·
KnowledgeBaseArticles: `https://autotask.net/help/developerhelp/content/apis/REST/Entities/KnowledgeBaseArticlesEntity.htm` ·
Contracts: `https://psa.datto.com/help/DeveloperHelp/Content/APIs/REST/Entities/ContractsEntity.htm` ·
KB & Documentation intro: `https://psa.datto.com/help/Content/3_Features/7_Knowledgebase_Documentation/INTRO.htm` ·
Client Portal & Taskfire: `https://psa.datto.com/help/Content/4_Admin/5ExtensionsIntegrations/CPPortalTaskfire/CLIENTPORTALOVERVIEW.htm`
ServiceNow — domain-separated apps: `https://www.servicenow.com/docs/r/xanadu/platform-security/domain-separated-apps.html` ·
Domain Separation pt 1: `https://www.servicenow.com/community/architect-articles/domain-separation-part-1-do-i-need-it-what-are-the-alternative/ta-p/2330574`
Zendesk — multiple brands: `https://support.zendesk.com/hc/en-us/articles/4408829476378-Setting-up-multiple-brands`
Freshservice — scope/access levels: `https://support.freshservice.com/support/solutions/articles/50000005581-scope-access-levels-for-accounts-with-multiple-workspaces`
Certinia — Create Project from Template API: `https://developer.certinia.com/create-project-from-template-api-opportunity-product/`
HubSpot — projects object: `https://knowledge.hubspot.com/records/understand-and-use-projects-object`
HaloPSA — introduction: `https://www.usehalo.com/guides/2370`
CloudRadial — client training: `https://www.cloudradial.com/client-training`
Atlassian JSM — organizations *(Reported)*: `https://support.atlassian.com/jira-service-management-cloud/docs/group-customers-into-organizations/`
PMI — Pulse of the Profession 2017: `https://www.pmi.org/learning/thought-leadership/pulse/pulse-of-the-profession-2017`

---

## What it costs

**This is not small. It is four stages, and only the first is cheap.**

### Blast radius across the views

**117 `useStore()` call sites across 16 view files and 2 components** (`ActivityFeed` 4, `TopBar` 1;
`CommandPalette` has **zero** — its state comes from `getState()`), plus **6 direct `getState()` calls
that bypass the store entirely**, plus — and the previous draft dropped this — **~125 write sites:
`addTo` 38, `patchIn` 70, `removeFrom` 17, and 11 `setCollection`.** The read path is one chokepoint;
the write path is not.

**So state the claim accurately: one read path, plus 6 raw-state reads, plus ~125 write sites.** Scope
is *applied* once in `src/store/store.js` and that is what keeps this from being a rewrite — but the
invariant this brief proposes (`orgId` required, never null) is enforced on **writes**, and every one of
those 125 sites either stamps it or inherits it from a helper that does. The cheap version is to stamp
`orgId` inside `addTo` from the active scope rather than at 38 call sites; the guard then asserts the
result rather than the discipline.

Two mechanical notes on the store itself. `useStore(selector)` passes raw `state` to an arbitrary
selector and caches on `c.src === src` identity, so a *scoped* state object must be memoised per
(state, scope) or the shallow-equal cache breaks on every render. And under reading (b) a store-level
filter is a **no-op for the 15 firm-side views** — the operator correctly sees everything — so its real
job is (i) the Portal and (ii) making a per-client "view as" mode possible without touching 117 call
sites. Say that plainly rather than implying every view gets safer.

| Cost | Views | Why |
|---|---|---|
| **Free (5)** | `Catalog` (9 reads), `ServiceCatalog` (9), `Knowledge` (2), `Forms` (1), `DesignSystem` (0) | Content-only surfaces. They gain at most a scope chip, and only if Q2 says client-private content exists |
| **Cheap (4)** | `Workspace` (1), `Learning` (1), `Automations` (1), `Landing` (1) | One selector each |
| **Real work (6)** | `Changes` (**28** — the most scattered reads in the codebase), `Problems` (20), `Assets` (10), `Projects` (10), `Approvals` (9), `BusinessRules` (9) | Many scattered reads over per-company records, plus a company column/filter in the header and a scope-aware detail pane |
| **Large (1)** | `Portal` (1 read, but the biggest file in the product and where the boundary is actually *enforced*) | Must gate the shared tree by company as well as audience. It already does more of this than credited — `org` derives from `requester.orgId`, `orgTickets` scopes and renders, and the person switcher exists — but `STORE_SLICE` carries neither `projects` nor `tasks`, which is the concrete reason screen 6 is not a one-line change. `plan.md` W13.1 says the Portal is the only surface with no design at all; this lands **on top of** that gap |

**Two small load-bearing libs, both correctness-critical.** `src/lib/search.js` `searchAll(state, raw)`
walks raw collections with no scope and is imported in exactly two files — `TopBar.jsx` and
`CommandPalette.jsx`. **Both are firm-operator surfaces, where under reading (b) seeing every client is
correct, not a leak.** The search a client can actually reach is the Portal's own `results` memo, which
never calls `searchAll`. See guard 6 — the previous draft pointed the guard at the wrong two files.
`src/lib/approvals.js` `resolveApprovers()` needs the seventh kind and the company rule: **identity is
local, capacity is global.** Four of the six existing kinds become company-scoped (`manager` 5 seeded
uses, `manager_of_manager` 1, `department_head` 0, `role` 1) and two stay firm-scoped (`queue` 6, named
`user` 7) — the firm approving on the client's behalf is correct and intended. `manager_of_manager` runs
out at a client (Halcyon's VP Technology has no manager in our data) and must escalate to a firm queue
rather than silently skip; there are 11 `escalateTo` specs to route through.

### The guards

**The migration is correct exactly when the invariants hold through it unchanged: 29-of-31 dual-purpose,
0 orphans, 0 duplicate normalised bodies among the 17 articles and 0 duplicate normalised slide sets
among the 14 guides.** Those four are the tripwire. The assertion *count* is not — it moved twice while
this brief was being written.

Assertions that become *insufficient* rather than wrong: `'cross-collection references resolve'` checks
**existence only**, so every cross-company edge passes today; `'every catalog node declares an explicit
audience'` walks the catalog and covers **0 of 31 atoms and 0 of 38 subforms**; the `CAN_SEE` lattice
(`'no catalog node is broader than its parent'`) is a *sharing* lattice and needs a company sibling, or a
client-private item can sit under a global subcategory.

New guards, named so they can be written:

1. **`every record collection declares a company`** — and it has two halves, because two of the 13
   collections do not store the field. **(a) Stored and non-null** across the 11: `tickets`, `problems`,
   `changes`, `approvals`, `tasks`, `projects`, `assets`, `contracts`, `enrollments`, `contacts`,
   `automationRuns`. **(b) Resolvable through a named edge** for the other two: every `activity` row's
   `targetId` resolves to a record that has a company; every `lessonRecord`'s `personId` resolves to a
   contact with an `orgId` or a directory person (⇒ `org-self`). Failure direction hidden either way.
2. `every content collection declares a company grant or explicitly declares none` — `orgIds` a *present*
   key whose value may be `null`, per smoke's own precedent.
3. `no join crosses a company boundary except on the allow-list` — an **allow-list**, never a deny-list:
   `problems.linkedTicketIds[]`, `projects.memberIds[]`, enrolment and lesson-record learner × content,
   queue membership, and every approver spec of kind `queue` or `user`. Separately, **`assets.locationId`
   gets a same-company constraint** rather than a crossing licence, modelled on Autotask's
   `companylocationID` rule. Written as another existence check, the whole suite goes green over a
   leaking model.
4. `a dynamic approver resolves inside the subject's company, or is firm capacity` — extends the existing
   assertion `'every service item that declares an approval actually triggers it'`.
5. `no denormalised label reaches a reader outside its subject's company` — **the sneakiest leak, and it
   lives in two collections, not one.** `activity` is one flat log of 69 rows across 20 target types that
   denormalises `targetLabel` and `detail` as plain text, with 7 contact actors and no scope of its own;
   this is the *render-side* teeth on guard 1(b). And `automationRuns` does the same thing with no edge
   at all: its `trigger` string reads `"TIC-4821 created — Lumen Retail Group (Enterprise)"`, naming a
   client and their plan in prose. Any client-visible feed or run log built before this guard exists
   prints another client's ticket titles and account names verbatim.
6. `the portal's own search returns nothing outside the reader's company` — pointed at `Portal.jsx`'s
   `results` memo, **not** at `searchAll`. Firm-side search is deliberately unscoped and that is a
   decision, not an oversight; say so in the guard's comment so nobody "fixes" it.
7. `no two atoms share a normalised body or a normalised slide set, and derivedFrom resolves to a real
   atom and not itself` — normalise across **both** `body` and `slides`, skipping empties, or it fails on
   day one on the 14 guides. Baseline 0/0 today. This is what makes "never copied" mechanically true
   rather than culturally true. The `derivedFrom` half ships only if Q5 says yes.
8. `the operator's company exists and is exactly one` — what `settings.orgName` is standing in for.

**Guard 3 and the leak assertions are untestable until a second company is seeded.** They must land with
a two-company fixture or they are green checks asserting nothing.

### Migration from a single-company seed

Six steps, no rewrite, and **nothing moves**.

1. **Add the operator as `organizations` row 5** with `plan: null, seats: null, ownerId: null`, and point
   `settings.selfOrgId` at it. `settings.orgName` becomes a lookup. Verified safe against
   `resolveSlaPolicy`'s plan→internal fallback and against `orgTickets`' `if (!external || !org)` guard:
   neither changes behaviour.
2. **Backfill the 12 internal tickets** with the operator's id. **Free** — the sets are exactly congruent
   (11/11/11), so there is no ambiguous row to adjudicate. `isExternal` becomes derivable at this point
   (`orgId !== settings.selfOrgId`); leave the field, flag the redundancy.
3. **Regenerate the seed in one pass** (Phil's standing preference over incremental patching) with records
   defaulted to the operator and **all 267 catalog nodes, 31 atoms, 38 subforms, 5 forms, 6 service
   categories, 23 service items, 9 courses and 3 curricula getting `orgIds: null` in place, moving
   nothing.** The four Rule 0 invariants hold through the migration unchanged, which is the test of
   whether the migration is right.
4. **Bump `SCHEMA_VERSION`.** `src/store/store.js` sets `SCHEMA_VERSION = 1`; `loadPersisted()` returns
   the saved blob whenever `parsed.v === SCHEMA_VERSION`; and `main.jsx` boots from it **in preference to
   `buildSeed()`**. Without a bump, every returning visitor to the live Pages site — and Phil's own
   browser — boots a pre-migration state with no `orgId` anywhere into a runtime whose `orgMatch` fails
   closed, and sees an empty product. **The seed migration is the easy half; the installed-state
   migration is the one nobody wrote down.** It is one line, and it must not be forgotten.
5. **Convert the 6 `getState()` calls.** `Assets.jsx`, `Portal.jsx`, `Learning.jsx` ×2 first — they read
   records. `TopBar.jsx` and `CommandPalette.jsx` are the firm-side search surfaces and are deliberately
   unscoped; convert them for consistency, not for safety.
6. **Apply scope inside `useStore`, and stamp `orgId` inside `addTo`.** One read place, one write place.

### Honest size, staged

| Stage | What | Size |
|---|---|---|
| **0a — the records** | `project.type` + `orgId` + `clientContactId` + `charterId` + `sourceTicketId`; the `charters` and `epics` collections; a seeded Halcyon charter with nine lines and four epics; one seeded ticket carrying `answers` so the promote path has an example; ~5 guards including both-direction referential integrity on `project.charterId` ⇄ `charter.projectId`. Touches `Projects.jsx` (10 reads) and the seed | **Small.** Days. **Start here** |
| **0b — the specced screen** | `2026-08-23-projects.md` §2 and §1's client-engagement type control | **Gated on W12.7.** `ReadinessStrip`, `AttachDrawer`, `DeltaPanel`, `SelectionBar` and `TraceRail` return **zero hits** across `src/`, and `NodeCard` exists only as a local component inside `Portal.jsx`, not in `src/ds/`. The 2026-08-23 decision *"Shared DS components land before any area is built"* exists because both prior critics found six specs "reusing" exactly these. **Do not price this as days** |
| **1 — the ingestion** | `raises: 'engagement'` (a guarded-enum edit), `ticket.outcome`, the SLA guard, the seventh approver kind, `enrollment.projectId`, the paste-and-split ingest, the *Start an engagement* action, screens 1–4 | **Medium.** Independent of stage 2 |
| **2 — the dimension** | `settings.selfOrgId`, the operator row, `orgId` across the 13 record collections, the `SCHEMA_VERSION` bump, scope in the store and the stamp in `addTo`, 6 `getState()` conversions, 8 guards, a two-company fixture, 6 views with real work, the Portal's `STORE_SLICE` and audience gate | **The real cost.** Comparable to the W13 portal work, and **it must not start until the remediation wave settles** — `Changes.jsx` (28) and `Problems.jsx` (20) are the most scattered readers in the codebase and a store-level filter landing mid-wave will collide |
| **3 — content scope** | `orgIds` on the 8 content collections, `clientDocument`, the variable mechanism, deleting the stored counters | **Only if Q2 says some IP is withheld.** If the whole library is the offer, stage 3 is `orgIds: null` in place, one guard, and the counter deletion |

---

## What this is not

The scope fence. A CRM can swallow a product; this one will not.

| Out | Why |
|---|---|
| **Opportunity / deal object** | Reimplements routing, classification, approvals, forms and the portal — five subsystems that already run and are gated by `test/engines.js`. A deal value is a form answer; the two seeded rules keying on `org.plan` and `requester.vip` already are *"route an enquiry from an Enterprise client to a partner"* in a different costume. **Holds while Q3 answers no** |
| **Pipeline stages as a model** | Per-container custom statuses already work on projects. A queue's status list is the pipeline. **This is tripwire 1 of the fourth-product test** |
| **Forecast, weighted pipeline, probability, quota, commission** | RelayHQ has no money model beyond `price` on service items and `contract.value`. A forecast needs a rate card, a book of business and a period — three concepts that arrive together and none of which serves ITSM, CS or training. **See Q3** |
| **Lead scoring** | The differentiator here is an *explainable* condition engine with a rule tester and an `explain()` trace. A black-box score competes with it and loses |
| **Email sequences, campaigns, marketing automation** | `automations` already exists (5 automations, 11 runs) and is n8n-shaped. A sequencer is a second automation engine |
| **A contact activity timeline as a new collection** | `activity` already holds 69 rows. A client timeline is `activity` filtered by the target's company. **This is tripwire 2** |
| **CRM notes / an account notes field** | The repo is the prose home. **This is tripwire 3, and it is the one that gets proposed innocently.** This chain adds exactly two bounded prose stores — the charter and `clientDocument` — and the charter must accept imported client text only. A free-typed internal notes field is where Rule 0 dies quietly |
| **`organization.isClient` or a `relationship` enum** | Standing decision, 2026-08-23. Client-ness is derived from holding a charter. The only non-derivable fact is which org is *us*, and that is one pointer on `settings` |
| **`atom.ownerOrgId`** | Overruling investigation 04 §6. An owner on the atom makes per-client atoms authorable, and once authorable they get authored. The atom gets a **grant**; ownership of client material lives on `clientDocument` |
| **A second directory for client staff** | Standing decision, 2026-08-16 — two people models. `contacts` already carries the company key on 6 of 6; `directory` does not only because there has only ever been one company. A firm consultant is **one** directory record entitled to N companies, not N records. Merging would break the asserted `agents ⊆ directory` invariant and drop 6 customer contacts into the approver pool |
| **A new hue** | `contact` (green) and `organization` (slate) are already registered among the 34 `ENTITIES` rows. Separately: the Clients space makes `slate` do double duty today and triple duty under W12.1 — flagged against `plan.md`'s open naming question, not resolved here |
| **A second tree** | The 267-node catalog is a *product* tree. A client list is a flat collection with a search box and must stay one |
| **Per-client branded portals** | ServiceNow's Service Portal has no domain-separation support at all; Zendesk plan-gates brand count. One portal scoped by the viewer's org is the cheap correct move; N branded portals is the market's scar |
| **An isolation framework, row-level ACLs, a domain picker** | Unless Q1 says otherwise — and then it belongs at the hosting layer, not the data model |
| **An `engagements` collection** | Deferred, not rejected. See Q4 |
| **A sixteenth nav destination, unexamined** | `NAV_GROUPS` has 15 destinations across 5 groups, and the standing 2026-08-23 decision W12.6 takes nav from 15 to 12 by merging Knowledge + Learning into *Library* and demoting Approvals to a Workspace lens. **Clients enters as one of the 12, in the Work group beside Projects** — it does not enter as a sixteenth |

**One thing this brief is not, and the language must not imply otherwise.** `plan.md`: *"Client-side
only. No backend, no auth. State is in-memory with a `localStorage` overlay."* All 34 collections live in
one blob under `relayhq.demo.v1` that any viewer of the page can read. Every word in this document about
scope, leaks and failing closed describes a **rendering model, not a security model.** It is the right
model to design and demonstrate — and the moment RelayHQ has real clients' data in it, the same
boundaries have to be re-implemented on a server that enforces them. Say that to a client before they
say it to you.

---

## Open questions for Phil

Each is answerable in one line, and each unblocks specific work.

**1. Does any client have a contractual or regulatory requirement that their data not sit in the same
instance as another client's?**
ServiceNow reduces the entire multi-tenancy decision to this one question, and it is the only answer that
overturns this brief. *Yes* moves the reading to (a) at the **hosting** layer — separate deployments, not
a partition key — and the data model above is wrong. *No* and everything here stands.
**Unblocks:** whether stage 2 happens at all.

**2. Is the whole atom library the offer, or is some firm IP withheld from clients?**
Largest cost swing in the brief. *"Nothing is withheld"* makes stage 3 three lines: content gets
`orgIds: null` and never anything else, and the hardest Rule 0 pressure is deferred indefinitely.
*"Some is withheld"* means the company grant, the variable mechanism (a prerequisite — **16 of 31 atoms
hardcode "Northwind"**) and the counter deletion all land together on day one.
**Unblocks:** the whole of stage 3.

**3. Does an engagement carry money — a rate, a budget, a burn reading?**
Effort is captured on all 53 tasks (474h estimated / 178h tracked) and rolls up nowhere; deriving that
roll-up is free today. Adding a **rate** is a small field with a large blast radius — currency, budget,
burn and invoice arrive together, and none of them serves ITSM, CS or training. **This question also
governs decision 4:** if the answer is yes, an enquiry needs a value and a close date, and
enquiry-as-ticket has to be re-opened. Related: RelayHQ's 13 contracts point at *vendors and assets*, so
there is no commercial record between an org and a project.
**Unblocks:** decision 4, and whether stage 1 ships a `ticket.outcome` or a deal.

**4. Does one client ever need two projects under one brief, one budget or one signer?**
The single fork that decides whether `engagements` is a collection or whether four references on
`projects` are enough. **I recommend deferring** — `engagements` slots in above `projects` later without
changing anything below — but you are the only person who knows how Wired CIO actually bills.
**Unblocks:** the stage 0a schema.

**5. Do we ship a client-owned derived atom at all — `derivedFrom`?**
`CLAUDE.md` says a feature that needs to duplicate an atom comes to you, and this is that feature. It is
not a system copy, and the guard is buildable. But it will be used for the three cases that have proper
answers (variable, conditional block, placement) unless the drift reading ships with it, and then Rule 0
is culturally dead while every assertion stays green. **My recommendation: yes, with the drift reading
and the lineage guard, both non-negotiable — but the call is yours.**
**Unblocks:** guard 7's second half, and whether the Library gets a lineage panel.

**6. Are brand and company the same axis, or two independent grants on one atom?**
The 2026-08-16 research carries a **MUST** for `Brand` *above* Product as a navigable root with
`brandIds` on atoms. This brief says company is never a navigable level. If Northwind is one brand
serving N clients, one field does both. If Northwind ever runs two brands across the same client base,
they are two independent set-valued grants and the atom carries both.
**Unblocks:** whether stage 3 adds one field or two, and whether W12.1's tree gains a root above class. [Superseded on this point — noted 2026-11-28. The class tier was withdrawn on 2026-11-27 together with plan item W12.1: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6).]

**7. Offboarding: when a client relationship ends, what happens?**
Not asked anywhere yet, and it arrives with the *second* client, not the last one. Records retained or
exported; grants revoked or left; a former client's contacts' enrolments and certificates honoured or
withdrawn; `derivedFrom` atoms kept or deleted. One sentence of policy shapes four guards.
**Unblocks:** whether `organizations` needs a lifecycle at all, which is the only thing that would
reopen decision 3.

---

## Appendix — re-running the numbers

Every seed count in this document comes from the script below. `CATALOG` is a **tree** — walk
`children`. The `@/` alias does not resolve under `bun -e`; use absolute paths, and grep `src/views` for
the code counts.

```js
// bun this file from the repo root.
const R = process.cwd() + '/';
const { buildSeed } = await import(R + 'src/store/seed/index.js');
const { STATE_KEYS }  = await import(R + 'src/store/schema.js');
const { ENTITIES }    = await import(R + 'src/ds/tokens.js');
const s = buildSeed();

console.log('collections', STATE_KEYS.length, 'ENTITIES', Object.keys(ENTITIES).length);

let prod=0, sub=0, item=0, kIds=0, sIds=0;
const walk = n => { if (n.type==='product') prod++; else if (n.type==='subcategory') sub++;
  else if (n.type==='item') item++;
  kIds += (n.knowledgeIds||[]).length; sIds += (n.subformIds||[]).length;
  (n.children||[]).forEach(walk); };
s.catalog.forEach(walk);
console.log('catalog', {prod, sub, item, total: prod+sub+item, kIds, sIds});

const atomsOf = c => (c.modules||[]).flatMap(m => (m.lessonIds||[])
  .map(l => typeof l === 'string' ? l : l?.knowledgeId));
const inCat = new Set(); const w2 = n => { (n.knowledgeIds||[]).forEach(i=>inCat.add(i));
  (n.children||[]).forEach(w2); }; s.catalog.forEach(w2);
const inMod = new Set(s.courses.flatMap(atomsOf));
console.log('atoms', s.knowledge.length,
  'dual', s.knowledge.filter(k => inCat.has(k.id) && inMod.has(k.id)).length,
  'orphans', s.knowledge.filter(k => !inCat.has(k.id) && !inMod.has(k.id)).length);

const norm = t => String(t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
const bodies = s.knowledge.filter(k=>k.body).map(k=>norm(k.body));
const decks  = s.knowledge.filter(k=>k.slides).map(k=>norm(JSON.stringify(k.slides)));
console.log('body dups', bodies.length - new Set(bodies).size,
            'slide dups', decks.length - new Set(decks).size);

const orgOf = id => s.contacts.find(c => c.id === id)?.orgId;
const reach = {}, read = {};
for (const e of s.enrollments.filter(e => e.learnerKind === 'contact')) {
  const c = s.courses.find(x => x.id === e.courseId); if (!c) continue;
  for (const a of atomsOf(c)) (reach[a] ||= new Set()).add(orgOf(e.learnerId));
}
for (const r of s.lessonRecords.filter(r => String(r.personId).startsWith('con-')))
  (read[r.knowledgeId] ||= new Set()).add(orgOf(r.personId));
console.log('reachable', Object.keys(reach).length,
  'at 2+ orgs', Object.values(reach).filter(v=>v.size>=2).length,
  '| read', Object.keys(read).length,
  'at 2+ orgs', Object.values(read).filter(v=>v.size>=2).length);

console.log('tickets isExternal/orgId/contactId',
  s.tickets.filter(t=>t.isExternal).length, s.tickets.filter(t=>t.orgId).length,
  s.tickets.filter(t=>t.contactId).length);
console.log('certified contacts',
  new Set(s.enrollments.filter(e=>e.learnerKind==='contact'&&e.certified).map(e=>e.learnerId)).size);
console.log('forms', s.forms.length, 'published', s.forms.filter(f=>f.published!==false).length);
console.log('Northwind atoms',
  s.knowledge.filter(k => /Northwind/.test(JSON.stringify(k))).length,
  'occurrences', (JSON.stringify(s.knowledge).match(/Northwind/g)||[]).length);
console.log('effort', s.tasks.reduce((a,t)=>a+(t.estimateHours||0),0), '/',
                      s.tasks.reduce((a,t)=>a+(t.timeSpentHours||0),0));
```

Code counts, from the repo root:

```
grep -rnE "tenantId|companyId|clientId|accountId|workspaceId" src/ test/   # 0
grep -rni "\bepic" src/ test/                                             # 0
grep -rn "useStore(" src --include='*.jsx' | grep -v store/store.js | wc -l   # 117
grep -rn "getState()" src --include='*.jsx' --include='*.js' | grep -v store/store.js  # 6
for f in addTo patchIn removeFrom setCollection; do \
  grep -rn "\b$f(" src --include='*.jsx' --include='*.js' | grep -v store/store.js | wc -l; done
                                                                          # 38 / 70 / 17 / 11
grep -rn "searchAll" src --include='*.jsx'                                # TopBar, CommandPalette
for c in NodeCard ReadinessStrip AttachDrawer DeltaPanel SelectionBar TraceRail; do \
  echo -n "$c "; grep -rn "$c" src --include='*.jsx' | wc -l; done        # 1 (local) / 0 / 0 / 0 / 0 / 0
```

**Do not** count `ENTITIES` with `grep -c "hue:" src/ds/tokens.js`. It returns 91 and counts every hue
token in the file — statuses, priorities, module tints. The answer is `Object.keys(ENTITIES).length`,
which is 34. That grep is where two previous drafts of this brief went wrong.
