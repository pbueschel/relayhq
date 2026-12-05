# Journeys — Gap to atom to course (Cluster D)

*2026-08-23. Library + Studio: the content and learning lifecycle. Six journeys, one of them a
TRIPLE. Written to `journeys/CONTRACT.md`; every count comes from `measure/00-reconciled.md` or
from a command recorded here, and every `file:line` was opened with `sed -n 'Np'` while writing.* **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** (1) findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27). (2) findings that the `class` and `category` tiers do not exist: `plan.md` W12.1 was withdrawn on 2026-11-27 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

**Module vocabulary.** `Library` and `Studio` are the post-W12.6 halves of what ships today as
`src/views/Knowledge.jsx` + `src/views/Learning.jsx` — Library is the reader/curator side, Studio
the author/composer side. `Products` is `src/views/Catalog.jsx` + `src/views/ServiceCatalog.jsx`.
Where a step names a shipped line, it names the file that ships it now.

---

## What this cluster proves

Rule 0 is already true in the data and false in the routing, and this cluster proves both ends on
real ids. **29 of 31 atoms are referenced by a catalog item *and* a course module** — 0 orphans,
0 dangling — while `test/smoke.js:301` gates only `>= 50%`. Four working joins are walked here:
catalog→atom (`node.knowledgeIds`, 127 nodes / 218 refs / 31 distinct), course→atom
(`module.lessonIds`, 31 modules / 47 refs / 29 distinct), enrolment→course→Workspace
(`enrollment.courseId` → `src/views/Workspace.jsx:783`), and the atom's own `check` rendered as the
lesson's knowledge check (`src/views/Learning.jsx:2626`).

Six joins are found missing, and each one costs a person something concrete. **0 of 267 catalog
nodes carry an `ownerId`**, so a gap row cannot be addressed to anybody. **A lesson is not a
placement**: `module.lessonIds` elements are bare strings in all 31 modules and the complete module
key set across the whole seed is exactly `id, title, summary, lessonIds, quiz`, so the same atom
teaches an internal agent and an external customer in an identical voice. **Reading is collected
and thrown away** (`src/views/Portal.jsx:865`; `grep -rn "LessonRecord" src/ test/` → 0), so the
deflection→training join has no upstream event. **No content record can hold a comment** —
`comments` exists on tickets and nowhere else. **No course carries an access, entitlement or price
field**, so "customer derived from a purchase" has nothing to derive against. And **an atom has no
version**, so publishing promotes nothing and the eight people holding a completion against
`kb-mfa-setup` hold it against no recorded edition.

The headline new measurement, made for this file: **5 of the 6 `audience: both` atoms have zero
externally-reachable addresses.** `kb-reset-password` (6 catalog addresses), `kb-mfa-setup` (9),
`kb-account-locked` (9), `kb-email-on-phone` (7) and `kb-screen-flicker` (4) hold **35 addresses**
between them and not one sits under `cat-p-storefront`, the only external product root any
published form carries. Only `kb-sla-explained` earns Both (5 of its 6). The three-surface claim is
true in the data model and false in the routing.

---

## Coverage

| Module | Entered by | Left by |
|---|---|---|
| **Library** | JD1, JD2, JD3, JD4, JD5, JD6 | JD1 (→ Products), JD2 (→ Portal), JD4 (→ Workspace), JD5 (→ Portal), JD6 (→ Workspace) |
| **Studio** | JD1, JD2, JD3, JD6 | JD2 (→ Library), JD3 (→ Products, → Library), JD6 (→ Library) |
| **Products** | JD1, JD3, JD5 | JD1 (→ Studio), JD3 (→ Studio) |
| **Portal** | JD2, JD5 | JD5 (→ Library, → Products) |
| **Workspace** | JD4, JD6 | JD4 (→ Library), JD6 (→ Studio) |

Cluster D does not touch Problems, Changes, Projects, Assets, Business Rules or Automations —
B, C, F and G own those. Two crossings below are **designed, not working**, and the HAND-OFF line
says so on the spot: Library→Workspace in JD6 has no record at all (nothing on a content record can
hold a comment), and Library→Portal in JD2 has a route and no carrier
(`src/views/Knowledge.jsx:755` passes no atom id).

---

### JD1 — Turn a branch of dead ends into six decisions with a name on each

```
JOURNEY: Order the content gap by demand, and put a person's name on every row that needs one
PERSONA: Alex Rivera · Service Operations Lead · Operations · Northwind Systems (internal) ·
         role `admin` · jobFunction `service-ops` · loc-chi · also CURRENT_USER
         (src/store/seed/people.js:26, :60; CURRENT_USER at :16)
TRIGGER: TKT-4819 "Where do I find the macro library for refund replies?" — Sam Whitfield, chat,
         resolved, `queue-general`, labels how-to|deflectable|unrouted, `catalogItemId: null`,
         `subformId: null` (src/store/seed/service.js:597). Alex answered it by hand and then wrote
         his own internal note: "Third one this month from a new agent — the onboarding curriculum
         should cover macros in week one." (cmt-4819-3, src/store/seed/service.js:616). He opens
         the Library to find out how many more rows look like that one.

STEP 1
  MODULE   Library
  SCREEN   NONE — Coverage, the gap list ordered by demand
           (specced at docs/design/specs/2026-08-23-library.md#1)
  DOES     "Show me every leaf in the catalog that answers nobody, worst first."
  SYSTEM   Walks `CATALOG` recursively and derives, per node, the two predicates the gap rests on:
           `knowledgeIds.length === 0` and `subformIds.length === 0`. Writes nothing.
  SEES     226 leaves · 119 answered · 99 unanswered · 44 dead ends. Applications & Software 23 ·
           Microsoft 365 15 · Network & Security 5 · Workplace & Facilities 1.
  BREAKS   No coverage lens exists. The Library offers All / Articles / Guides / Drafts and nothing
           else, so Alex has no surface that counts leaves at all — the four lenses are the whole
           set at `src/views/Knowledge.jsx:50-55`, and `drafts` matches `status === 'draft'` at
           `src/views/Knowledge.jsx:61`. The one coverage screen in the product,
           `CoverageMatrix` (`src/views/Learning.jsx:868`), walks `curriculum.competencies[].courseIds`
           — 20 mappings typed by hand across 3 curricula — and reads nothing from the catalog.

STEP 2
  MODULE   Library
  SCREEN   NONE — Coverage, the demand column
  DOES     "Sort by submissions a month. I want the rows that people are actually hitting."
  SYSTEM   Would key the sort on tickets whose `catalogItemId` names the leaf. Derives; writes nothing.
  SEES     Demand signal — 7 of 226 leaves · 18 tickets. Every other row ties at zero, and the sort
           falls to its declared tie-breaks: dead ends first, then leaves uncovered.
  BREAKS   The demand column is empty on every row it would order. Measured with a walk of `CATALOG`
           against `TICKETS`: **0 of the 99 unanswered leaves and 0 of the 44 dead ends carries a
           single ticket.** All 18 `catalogItemId`-bearing tickets land on 7 leaves that already have
           atoms — cat-i-storefront-setup 6, cat-i-payments 3, cat-i-mfa 3, cat-i-billing 2,
           cat-i-software-req 2, cat-i-laptop-issue 1, cat-i-new-laptop 1. The ticket that started
           this journey carries no address at all: `catalogItemId: null` at
           `src/store/seed/service.js:610`. Alex's chosen sort has no key on any row it would sort.

STEP 3
  MODULE   Library
  SCREEN   NONE — Coverage, address rail
  DOES     Picks the worst branch: "Microsoft 365 › Office Apps. Seven leaves, none of them answered."
  SYSTEM   Selects `cat-s-m365-office` and scopes the list to its children.
  SEES     Office Apps · "Word, Excel and PowerPoint — crashes, templates, add-ins and lost edits."
           7 leaves · 0 answered · 6 with no intake · 6 dead ends. Only
           `cat-i-m365-office-addin` carries an intake (`sf-software-request`).
  BREAKS   The subcategory and six of its seven leaves have no audience key at all. `sub()` spreads
           `audience` only when truthy (`src/store/seed/catalog.js:293-299`) and `cat-s-m365-office`
           is passed `null` (`src/store/seed/catalog.js:344`); of the children only
           `cat-i-m365-office-crash` declares one (`src/store/seed/catalog.js:166`). Alex filtering
           Coverage to Internal is shown six leaves he believes are staff-only, because the catalog's
           own filter substitutes Internal for a missing value at `src/views/Catalog.jsx:440`, while
           `src/views/Portal.jsx:178` — `if (!recordAudience) return true;` — shows the same six
           records to every audience.
HAND-OFF  Library → Products, carried by `node.id`. The row's address opens the node itself; the
          live equivalent is `navigate('catalog', 'node', node.id)` at `src/views/Knowledge.jsx:720`,
          which works because Catalog reads an id from the third route segment.

STEP 4
  MODULE   Products
  SCREEN   NONE — the node card at category tier, with the readiness strip
           (docs/design/specs/2026-08-23-library.md#1; W12.3 in plan.md:188)
  DOES     "Who owns this branch? Emma runs IT — this is hers."
  SYSTEM   Would read `node.ownerId`, falling back to the parent's, and render the pill muted when
           inherited (plan.md:184, W12.2).
  SEES     The card's owner slot, empty at every tier from `cat-p-m365` down.
  BREAKS   No catalog node carries an owner — **0 of 267**, measured by a recursive walk of `CATALOG`
           filtering on `n.ownerId`. The node literal's complete key set is `id, type, name,
           description, audience` (`src/store/seed/catalog.js:166`), plus `knowledgeIds`,
           `subformIds`, `popular` and `fulfillment` where a leaf has them. Alex can decide who
           should write the Office Apps answers and has nowhere in the record to write that down;
           the owner lookup at `src/views/Catalog.jsx:929` and the chip at `:947-951` have never rendered.

STEP 5
  MODULE   Products
  SCREEN   NONE — the decision rail (docs/design/specs/2026-08-23-library.md#1, pane C)
  DOES     Works the seven rows one at a time: "Write it · Write it · Write it · Point at an atom ·
           Point at an atom · No guidance needed · No guidance needed."
  SYSTEM   Would write `node.coverageDecision { verdict, reason, assignedToId, at }` per leaf, and
           drop each decided leaf out of the Unanswered count.
  SEES     Unanswered 7 → 0 for this category, three of them now open drafts addressed to
           Emma Williams and two of them closed with a stamped reason.
  BREAKS   There is no verdict field and no assignee field on a catalog node. The two verdicts that
           are not "write it" — point at an existing atom, no guidance needed — have nowhere to land,
           so a leaf that is deliberately left blank is indistinguishable from one nobody has looked
           at, and it reappears in the 99 tomorrow. Node keys at `src/store/seed/catalog.js:166`.
HAND-OFF  Products → Studio, carried by `node.knowledgeIds[]`. `patchNode(itemId, n => ({
          knowledgeIds: [...(n.knowledgeIds||[]), id] }))` at `src/views/Catalog.jsx:345` is the only
          write in the product that records that an atom belongs to a leaf — and it can only run
          *after* the atom exists, which is why the create path and the address path are the same
          path (`createAndLink`, `src/views/Catalog.jsx:310`).

STEP 6
  MODULE   Studio
  SCREEN   NONE — the pre-addressed draft
           (docs/design/specs/2026-08-23-library.md#2, the node card and address block)
  DOES     "Open a draft for 'AutoSave overwrote work you wanted back', addressed to Office Apps,
           owner Emma Williams."
  SYSTEM   Creates the atom, sets `ownerId`, and inherits audience from the leaf:
           `audience: item.audience || 'internal'` (`src/views/Catalog.jsx:324`).
  SEES     A draft titled "AutoSave overwrote work you wanted back", format Article, one address:
           Microsoft 365 › Office Apps › cat-i-m365-office-autosave.
  BREAKS   A new atom born from an undeclared leaf is silently stamped Internal.
           `src/views/Catalog.jsx:324` reads `item.audience || 'internal'` and
           `cat-i-m365-office-autosave` carries no `audience` key, so the atom is written Internal
           while its leaf stays undeclared and therefore visible to every audience at
           `src/views/Portal.jsx:178`. That is a *write*, not a display default — the fourth and
           worst site of the W9.8 audience leak, alongside `src/views/Catalog.jsx:440`,
           `src/views/Catalog.jsx:869` and `src/views/Knowledge.jsx:76`.

STEP 7
  MODULE   Studio
  SCREEN   NONE — the address block on the atom's own node card
           (docs/design/specs/2026-08-23-library.md#2)
  DOES     "Point the third row at the macro guide that already exists rather than writing a fourth
           thing." Attaches `kb-using-macros` to `cat-i-knowledge-gap`.
  SYSTEM   Appends the atom id to `node.knowledgeIds` and re-derives the leaf's answer count.
  SEES     `kb-using-macros` — "Using macros without sounding like a robot", guide, published,
           internal, owner Devon Okafor, 6 min, 5 slides, 2 check questions — now on 3 catalog
           leaves and still a single record, taught in `crs-support-tooling › mod-st-macros`.
  BREAKS   Two things. **The atom born from the Library's own primary action has no address at all**:
           `NewAtomModal` collects title, summary, format, audience and objective, and `create()`
           builds a literal with no address field of any kind (`src/views/Knowledge.jsx:1588`,
           body at `:1604-1633`). Only Catalog and ServiceCatalog can place an atom, so an author
           who starts in the Library is unplaced by construction. **And the five-tier address does
           not exist**: every breadcrumb in the design record opens with a class
           (`Technology ›`), and the code knows product → subcategory → item only —
           `CHILD_TYPE = { product: 'subcategory', subcategory: 'item' }` at `src/views/Catalog.jsx:49`.
           Measured: `CATALOG` holds 6 products, 35 subcategories, 226 items and **0** nodes of type
           `category`.

ENDS      Alex can name every one of the seven Office Apps leaves and what happens to it next: three
          drafts open and addressed to Emma Williams, two pointed at atoms that already exist, two
          closed with a written reason. He knows this because the Office Apps row on the Coverage
          rail reads `7 leaves · 0 unanswered` where it read `7 unanswered` an hour earlier.
          Today he can produce exactly one of those seven outcomes — the draft — and it is born with
          no address unless he goes and creates it from the catalog instead.
```

---

### JD2 — Ship a second version of an atom eight people have already been taught

```
JOURNEY: Revise a published atom that nine catalog leaves, one service item and three courses all
         point at, and find out what changes for a stranger tomorrow
PERSONA: Emma Williams · IT Manager · IT · Northwind Systems (internal) · role `agent` ·
         jobFunction `it-support` · loc-chi · manager Alex Rivera
         (src/store/seed/people.js:27, :44, :60)
TRIGGER: cmt-4812-3 on TKT-4812, written by Emma herself: "This is the fourth of these since we
         moved to the new MFA provider. Worth a knowledge article rather than four identical
         tickets." (src/store/seed/service.js:405). `cat-i-mfa` carries 3 of the 18 attributed
         tickets in the seed — the joint highest internal leaf. The article she is asking for
         already exists and she owns it: `kb-mfa-setup` (src/store/seed/knowledge.js:105).

STEP 1
  MODULE   Studio
  SCREEN   src/views/Knowledge.jsx:579 (shipped: the atom detail page)
  DOES     "Open Set up multi-factor authentication. The backup-method screen is out of date."
  SYSTEM   Resolves the atom by id from the `sub` route slot and builds the reuse index over
           `catalog`, `courses` and `curricula` (`src/views/Knowledge.jsx:236`).
  SEES     kb-mfa-setup · guide · published · audience Both · owner Emma Williams · 5 min ·
           6 slides · 1 check question `q-mfa-1` · prerequisiteIds [kb-reset-password] ·
           updated 2026-07-29 (24 days ago).
  BREAKS   The one authoring surface in the product is off the header contract. The atom detail draws
           `<PageHeader>` (`src/views/Knowledge.jsx:579`) — one of only 4 `PageHeader` usages left
           against 32 `ModuleHeader`s — so it has no two-band header, no permanent filter row and no
           scoped search. `test/smoke.js:453` asserts only that the string `<ModuleHeader` appears
           somewhere in the file, which is how this screen keeps the wrong header with a green gate.

STEP 2
  MODULE   Studio
  SCREEN   NONE — the slide editor with the readiness strip above it
           (docs/design/specs/2026-08-23-library.md#2)
  DOES     Rewrites sl-mfa-6 "Add a backup method" and adds a seventh screen showing the new
           provider's recovery flow, at 7 seconds.
  SYSTEM   Patches the atom's `slides[]` and re-derives the five readiness counts —
           Body · Objective · Alt text · Addressed · Audience match.
  SEES     7 slides · 6 image, 1 text · alt text 6 of 6 images · objective written ·
           9 catalog addresses · audience Both.
  BREAKS   Two, both on the slide record. **`slide.seconds` is authored and the audience never sees
           it**: Emma sets 7 seconds, Studio's own preview honours it (`src/views/Learning.jsx:2634`),
           and the customer-facing viewer has no timer by design — the comment at
           `src/views/Portal.jsx:3000-3001` says so verbatim. **A video slide can never be given alt
           text**: the alt editor is guarded to `slide.type === 'image'`
           (`src/views/Knowledge.jsx:1155`), while the portal reads `slide.alt` into the aria-live
           announcement for every non-text slide including video (`src/views/Portal.jsx:3239`).
           The two seeded video slides have alt only because the seed was typed by hand.

STEP 3
  MODULE   Studio
  SCREEN   NONE — the gate (docs/design/specs/2026-08-23-library.md#3)
  DOES     "Send it for review. Lisa owns nothing here, so it's mine to sign — but I want the
           blocker count before I click."
  SYSTEM   Would re-run the same five counts as verbs with an owner attached, and hold the atom in
           `in_review` until each is cleared.
  SEES     The primary button carrying its own blocker count, and the atom still at v1 for readers.
  BREAKS   There is no in_review state anywhere in the product. `src/ds/tokens.js:256-258` defines
           exactly three publication states — draft, published, archived — and publish is a
           one-click toggle: `touch(atom.id, { status: 'published' })` at
           `src/views/Knowledge.jsx:593`. Worse, that handler fails open against the project's own
           alt-text gate: the same component computes `altGaps` at `src/views/Knowledge.jsx:569` and
           the publish button never reads it, while `test/smoke.js:379` fails the build on a missing
           image alt. Emma can ship a slide deck the CI would reject.
HAND-OFF  Studio → Library, carried by `atom.status`. That single field is the entire promotion
          mechanism (`src/views/Knowledge.jsx:593`), honoured on the reader side by `publishedAtom()`
          at `src/views/Portal.jsx:182`.

STEP 4
  MODULE   Library
  SCREEN   NONE — the delta panel: what a stranger sees tomorrow that they cannot see today
           (docs/design/specs/2026-08-23-library.md#3, pane B)
  DOES     "Show me what this publish is actually worth, per surface."
  SYSTEM   Would group the blast radius by surface — catalog, service, course, help center — and
           name the people already holding a completion against the previous edition.
  SEES     9 catalog leaves · 1 service item (`svc-vpn-access`, approvalPolicyId `pol-access-grant`,
           `grantsAccess: true`) · 3 course modules · 8 recorded completions, 5 employees and
           3 contacts: enr-sam-tooling, enr-devon-tooling, enr-nadia-tooling, enr-lisa-tooling,
           enr-emma-access, enr-dana-admin, enr-owen-admin, enr-mei-admin.
  BREAKS   There is no version on an atom, so there is no delta and no edition to hold a completion
           against. The only `version` in the whole domain is `course.version`, a display string
           rendered as "v5.1" at `src/views/Learning.jsx:1190`. Eight people are recorded as having
           completed `kb-mfa-setup` and nothing anywhere records which slides they were shown.

STEP 5
  MODULE   Library
  SCREEN   src/views/Knowledge.jsx:674 (shipped: the reuse panel)
  DOES     "Before I tell anyone, check every place this lands."
  SYSTEM   `buildReuseIndex(catalog, courses, curricula)` (`src/views/Knowledge.jsx:133`), called at
           `:236` with `catalog` only.
  SEES     Deflection: 9 catalog leaves — cat-i-machine-setup, cat-i-lost-device,
           cat-i-mdm-enrolment, cat-i-mobile-policy, cat-i-email-on-phone, cat-i-mfa,
           cat-i-account-locked, cat-i-passkey, cat-i-new-hire, all audience internal.
           Training: crs-support-tooling › Access questions, end to end · crs-it-access › mod-ia-mfa ·
           crs-customer-admin › Your team's accounts. Publication: "Published for customers, but
           nothing links to it."
  BREAKS   The reuse index cannot see the service catalog. `s.serviceItems` is never passed in
           (`src/views/Knowledge.jsx:133`, called at `:236`), so the 17 service items carrying
           24 knowledge references appear in no ReusePanel, no Reuse filter count and no
           delete-cascade note. Emma cannot see from this screen that her atom is the
           read-before-you-order on `svc-vpn-access` — an access grant that starts a two-approver
           policy. The same blind spot undercounts the "N of M atoms are live help content" banner
           at `src/views/Learning.jsx:682-685`, rendered at `:746`.

STEP 6
  MODULE   Library
  SCREEN   src/views/Knowledge.jsx:863 (shipped: the Feedback panel)
  DOES     "How did the old version land?"
  SYSTEM   Reads `atom.views`, `helpfulYes`, `helpfulNo` straight off the record.
  SEES     6,120 views · 508 found it helpful · 61 did not · 89% · "Read-only".
  BREAKS   The atom's reception is a frozen seed constant. Nothing in the product ever writes
           `views`, `helpfulYes` or `helpfulNo` — the panel's own subtitle is the honest label
           (`src/views/Knowledge.jsx:863`), and the collection point that would feed it,
           `onArticleYes` at `src/views/Portal.jsx:865`, changes the frame and writes nothing.
           The 8,489 "found this helpful" across the library is seeded fiction.
HAND-OFF  Library → Portal — **designed, not working.** The button exists and the carrier does not:
          `src/views/Knowledge.jsx:755` calls `navigate('portal')` with no atom id,
          `src/views/Portal.jsx:533` reads `r.sub` only, and `route.params` is read by no file in
          `src/`. The field would be an atom id in the `sub` slot, the way Knowledge's own reader
          already accepts one.

STEP 7
  MODULE   Portal
  SCREEN   src/views/Portal.jsx (shipped: the help center home)
  DOES     "Open the customer portal and check what the external half of a Both atom looks like."
  SYSTEM   Loads `published[0]` — the internal Employee Help Centre — with no atom selected.
  SEES     The portal home, and no way from here back to the atom she was editing.
  BREAKS   Two, and the second is the finding. **"Open customer portal" drops her at the portal
           home** (`src/views/Knowledge.jsx:755`), so she cannot check the atom she just published.
           **And if she navigates by hand she will not find it**: measured by walking `CATALOG`
           against `FORMS`, all 9 of `kb-mfa-setup`'s catalog addresses and its one service address
           sit under internal-only product roots, and the only external product root any published
           form carries is `cat-p-storefront` (29 leaves, via `form-storefront-support`).
           **5 of the 6 `audience: both` atoms are in this state — 35 catalog addresses between
           them, 0 externally reachable.** The atom says Both and the routing says Internal.

ENDS      `kb-mfa-setup` reads published with today's timestamp, seven slides, and the same id it
          had this morning — one record, nine leaves, one service item, three courses, no copy
          anywhere. Emma knows the revision landed because the atom's own page says so. She does not
          know what changed for anybody, because nothing on any screen names the previous edition or
          the eight people who hold a completion against it.
```

---

### JD3 — Place an atom in a second course without copying it

```
JOURNEY: Teach key rotation to customers using the same article the help center already answers
         with, and frame it for them without touching the article
PERSONA: Nadia Haddad · Support Agent · Support · Northwind Systems (internal) · role `agent` ·
         jobFunction `support-agent` · loc-remote · manager Lisa Park
         (src/store/seed/people.js:33, :48, :61). Seeded owner of `crs-customer-admin`.
TRIGGER: cmt-4804-3 on TKT-4804 — Owen Fitzgerald, Halcyon Clinical, VIP, "API keys rotated — webhook
         deliveries now failing with 401" — written by Priya Raman: "The 60-minute cache is
         documented nowhere. Raising it on PRB-203 so the rotation guide gets updated rather than us
         hand-flushing for every enterprise rotation." (src/store/seed/service.js:157). Nadia owns
         the customer certification and wants rotation taught once, not re-explained per ticket.

STEP 1
  MODULE   Studio
  SCREEN   NONE — Compose, the course outline with the readiness strip at course tier
           (docs/design/specs/2026-08-23-library.md#4, pane A)
  DOES     "Open the Storefront Administrator certification and go to the integration module."
  SYSTEM   Reads `course.modules[].lessonIds[]` and sums minutes through
           `lessonIdsOf(course)` (`src/views/Learning.jsx:85`, minutes at `:94`).
  SEES     crs-customer-admin · v2.0 · external · jobFunction `customer` · published · owner Nadia
           Haddad · free navigation · passing 85 · certificate "Northwind Certified Storefront
           Administrator" · 4 modules · 7 lessons · 38 min. Readiness strip — Placements 7 ·
           Framed 0 · Live atoms 6 · Draft atoms 1 · Retired atoms 0.
  BREAKS   One of the seven placements points at a DRAFT atom, and the course is published.
           Measured: of `crs-customer-admin`'s 7 `lessonIds`, 6 resolve to `status: 'published'`
           and 1 to `status: 'draft'`. The help centre hides that atom and the Academy renders it
           in full (`src/views/Portal.jsx:182` against `:3804-3807`), so the customer being trained
           reads what the customer with the fault cannot. `src/views/Learning.jsx:85`.

STEP 2
  MODULE   Studio
  SCREEN   src/views/Learning.jsx:1586 (shipped: LessonEditor)
  DOES     Selects the existing placement, `kb-api-keys` in "The integration surface".
  SYSTEM   Resolves the atom by id and computes `usageOf(atom.id, courses, items, course.id)`.
  SEES     Create and rotate API keys · article · published · external · owner Priya Raman · 5 min ·
           1 check question. Also in course: crs-support-tooling. Also on catalog item: 10 leaves.
  BREAKS   The lesson editor has exactly one editable control and it is on the wrong record.
           Everything about the atom renders read-only; the single writable field is the
           per-course prerequisite checkbox, `setPrereqs(course, atom.id, …)` at
           `src/views/Learning.jsx:1658`, keyed by **atom id**. One atom placed twice in one course
           therefore cannot hold two frames or two prerequisite sets, because the key collides.
HAND-OFF  Studio → Products, carried by `node.knowledgeIds[]`. The drawer Nadia needs is scoped by a
          catalog address — "the atoms already on Northwind Storefront › Integrations & API" — which
          is the reverse read of the same 218 references that answer the leaves
          (`src/views/Catalog.jsx:345` writes them; `src/views/Knowledge.jsx:141-151` reads them).

STEP 3
  MODULE   Products
  SCREEN   src/views/Catalog.jsx (shipped: the catalog node page)
  DOES     "What already answers Integrations & API? I want to teach from those, not write new ones."
  SYSTEM   Reads the subcategory's children and each leaf's `knowledgeIds`.
  SEES     Northwind Storefront › Integrations & API — cat-i-storefront-api-keys "API key rejected"
           (external, kb-api-keys) · cat-i-api-errors (external, kb-api-keys + kb-sla-explained) ·
           cat-i-webhooks (external, kb-api-keys + kb-webhook-setup) · cat-i-orders-not-syncing
           (external, kb-webhook-setup + kb-import-catalog, both draft) · cat-i-data-export
           (external, kb-api-keys + kb-import-catalog) · cat-i-inventory-sync (external,
           kb-import-catalog, draft).
  BREAKS   Composition cannot see the catalog. `LessonPicker` (`src/views/Learning.jsx:1798`) filters
           knowledge by title, summary and tags, by format and by audience — nothing else. "Compose
           a course from the atoms already on Integrations & API" is not expressible, so Nadia has to
           remember the reuse instead of being offered it, and she has to leave Studio to find out
           what the address holds.
HAND-OFF  Products → Studio, carried by the atom id chosen from the address, appended to
          `module.lessonIds[]` (`src/store/seed/learning.js:694` holds the shipped shape:
          `lessonIds: [KB.API_KEYS, KB.WEBHOOK_SETUP]`). **This join works as data**: 31 modules,
          47 references, 29 distinct atoms, 0 dangling (`test/smoke.js:216` gates it).

STEP 4
  MODULE   Studio
  SCREEN   src/views/Learning.jsx:1798 (shipped: LessonPicker, a `<Modal size="modalLg">`)
  DOES     "Add the rotation article to The integration surface."
  SYSTEM   `addLessonsTo(course, moduleId, picked)` pushes the id onto `module.lessonIds`.
  SEES     Two lessons in the module: Create and rotate API keys 5 min, Set up webhooks 8 min.
  BREAKS   Two on the picker itself. **It has no status filter and offers the archived atom** —
           `kb-adobe-activation`, status `archived` (`src/store/seed/knowledge.js:686`), is
           selectable, and is already a lesson in the published course `crs-it-endpoints`
           (`src/store/seed/learning.js:419`). **And it has no create row**, so the atom that does
           not exist yet — the 60-minute cache Priya named on the ticket — is a dead end that ejects
           Nadia into another module and back. Both at `src/views/Learning.jsx:1798-1870`.

STEP 5
  MODULE   Studio
  SCREEN   NONE — the placement, with role and framing
           (docs/design/specs/2026-08-23-library.md#4, pane B)
  DOES     Writes the customer framing: "You will be issuing keys for your own developers, not for
           Northwind support. Read this as the person who signs the access off." Marks the role Core.
  SYSTEM   Would write `module.lessons[] = { knowledgeId, role, framing: { intro, whyItMatters,
           checkYourself, skipIfKnown }, prerequisiteIds }` and leave the atom byte-identical.
  SEES     The framing above the article; the article itself unchanged and still owned by Priya Raman.
  BREAKS   A lesson is not a placement. `module.lessonIds` elements are bare strings in all 31
           modules, and the complete module key set across the whole seed is exactly
           `id, title, summary, lessonIds, quiz` — measured with
           `new Set(COURSES.flatMap(c => c.modules.flatMap(m => Object.keys(m))))`. There is no role
           field and no framing field, so the same article teaches internal agents in
           `crs-support-tooling › When the question is technical`
           (`src/store/seed/learning.js:236`) and external customers in
           `crs-customer-admin › The integration surface` (`src/store/seed/learning.js:694`) in an
           identical voice. The reader side is half-ready and the author side is not:
           `src/views/Portal.jsx:186-191` already accepts the object shape
           (`typeof l === 'string' ? l : l?.knowledgeId`); `src/views/Learning.jsx:85` does not.

STEP 6
  MODULE   Studio
  SCREEN   NONE — the proof panel (docs/design/specs/2026-08-23-library.md#4, pane B foot)
  DOES     "Show me the body on the leaf, the body here, and the body in the agent course, side
           by side."
  SYSTEM   Renders the same `kb-api-keys` record three times with a diff gutter.
  SEES     No differences. One record, three placements. kb-api-keys · 10 catalog leaves ·
           1 service item (`svc-sandbox-tenant`, external) · 2 courses · 5 recorded completions
           (enr-devon-tooling, enr-nadia-tooling, enr-lisa-tooling, enr-dana-admin, enr-owen-admin).
  BREAKS   The service address is invisible on both sides. `buildReuseIndex` never receives
           `s.serviceItems` (`src/views/Knowledge.jsx:133`, called at `:236`), so Nadia composes a
           course from an atom whose commercial address — the sandbox tenant her customers order —
           does not appear anywhere on the atom's record or in the picker's usage line.
HAND-OFF  Studio → Library, carried by `module.lessonIds[]`. The placement is now readable by every
          learner surface that walks the course (`src/views/Learning.jsx:85`,
          `src/views/Portal.jsx:186`).

STEP 7
  MODULE   Library
  SCREEN   src/views/Learning.jsx:1197 (shipped: the course page banner)
  DOES     "Read the module the way Mei and Dana will get it."
  SYSTEM   Resolves each `lessonId` through the knowledge map and flags any that is not published.
  SEES     The integration surface — Create and rotate API keys 5 min, published · Set up webhooks
           8 min, **draft**. A banner: "Some lessons point at atoms that are not published."
  BREAKS   A published, certificated course teaches a draft atom and the only response is a banner.
           `kb-webhook-setup` is `status: 'draft'` (`src/store/seed/knowledge.js:995`) and is lesson
           2 of `mod-ca-integrations` in `crs-customer-admin`, which is published with a certificate
           and 3 enrolments. Nothing gates assignment on it — the learner-side banner is at
           `src/views/Learning.jsx:1197` and the author-side detection at
           `src/views/Knowledge.jsx:573`, rendered at `:625`. Worse on the reader side: the Portal's
           academy path applies neither `publishedAtom()` nor `audienceMatch()`
           (`src/views/Portal.jsx:798` and `:3799-3806`), so Dana Whitmore — whose
           `currentLessonId` is exactly `kb-webhook-setup` (`src/store/seed/learning.js:1103`) —
           reads an unpublished article in full.

ENDS      `kb-api-keys` is a lesson in two courses and an answer on ten catalog leaves, and there is
          still exactly one of it. Nadia knows because the proof panel's diff gutter reports no
          differences and the atom's owner is still Priya Raman. What she cannot do today is write
          the customer framing anywhere — the field does not exist — so the certification teaches
          Northwind's own agents' article to Northwind's customers verbatim.
```

---

### JD4 — Take the lesson that is already your current lesson

```
JOURNEY: Finish the lesson the Workspace says is due, and have the reading count for something
PERSONA: Sam Whitfield · Support Agent (new) · Support · Northwind Systems (internal) ·
         role `agent` · jobFunction `support-agent` · loc-aus · manager Lisa Park
         (src/store/seed/people.js:34, :49, :62). The seeded new hire.
TRIGGER: `enr-sam-tooling` is `in_lesson` with `currentLessonId: kb-account-locked`, 3 of 6 lessons
         done, assigned 2026-08-04 by Lisa Park under `cur-support-agent`, due 2026-08-21
         (src/store/seed/learning.js:893). Lisa has just told him on TKT-4805 to read a guide before
         he replies: "Read it before you reply." (cmt-4805-2, src/store/seed/service.js:189).

STEP 1
  MODULE   Workspace
  SCREEN   src/views/Workspace.jsx:80-85 (shipped: the five lenses)
  DOES     "What is on me today?" Picks the Learning lens.
  SYSTEM   `learningItem(enrollment, data, now)` (`src/views/Workspace.jsx:506`) builds a row per
           enrolment and derives progress from `completedLessonIds.length / total lessons` rather
           than storing it twice. Pushed into the list at `:709`.
  SEES     Working the queue: tools, macros and the questions you get daily · Support Agent ·
           3 of 6 lessons · 50% · due in 5 days. Four more rows: Support Foundations passed 92 ·
           Writing to customers, enrolled · Escalation, enrolled · Northwind Storefront: launch in
           a week, in lesson.
  BREAKS   Two on this row. **The clock is frozen a week before today**: `NOW` is pinned to
           `2026-08-16T09:00:00` at `src/store/store.js:189`, so the enrolment reads "due in 5 days"
           when against a real 2026-08-23 it is two days late. **And the row is dropped by any queue
           filter**: `learningItem` sets `queueId: null` (`src/views/Workspace.jsx:542`), so the
           moment Sam scopes his Workspace to a queue his own training disappears from it.
HAND-OFF  Workspace → Library, carried by `enrollment.courseId`.
          `if (item.kind === 'learning' && item.courseId) { navigate('learning','courses',
          item.courseId); }` at `src/views/Workspace.jsx:783`. **This join works — credit it.**

STEP 2
  MODULE   Library
  SCREEN   src/views/Learning.jsx (shipped: the course page)
  DOES     "Open the course and pick up where I left off."
  SYSTEM   Walks `stepsOf(course)` and computes `lockReason(step, …)` per step
           (`src/views/Learning.jsx:231`).
  SEES     crs-support-tooling · v2.4 · internal · support-agent · free navigation · passing 80 ·
           3 modules. Macros without sounding like a robot ✓ · Access questions, end to end —
           Reset your Northwind password ✓, Set up multi-factor authentication ✓,
           **Why accounts lock, and how to get back in** ← here, then Access check, 2 questions,
           pass 80 · When the question is technical, 2 lessons.
  BREAKS   Two prerequisite systems exist and only the weaker one runs. `lockReason` reads
           `course.lessonPrereqs` (`src/views/Learning.jsx:231`); nothing anywhere reads
           `atom.prerequisiteIds`, which 13 atoms carry —
           `grep -rn "prerequisiteIds" src/views/Learning.jsx src/views/Portal.jsx` → 0. The pair
           "`kb-webhook-setup` requires `kb-api-keys`" is declared **three times** in this seed — on
           the atom (`src/store/seed/knowledge.js:1009`), in `crs-support-tooling.lessonPrereqs` and
           in `crs-customer-admin.lessonPrereqs` — and enforced once.

STEP 3
  MODULE   Library
  SCREEN   src/views/Learning.jsx:2681 (shipped: LessonPlayer, a `<Modal size="modalXl">`)
  DOES     "Read it." Opens the lesson.
  SYSTEM   Resolves `kb-account-locked` from the knowledge map and renders the article body in a
           prose column inside the modal.
  SEES     Why accounts lock, and how to get back in · article · 4 min · Working the queue ·
           step 4 of 8. The article, in reference voice, addressed to whoever is holding the problem.
  BREAKS   Two, and together they are the missing screen. **The one surface where a person actually
           reads a lesson is a modal**, against the settled records-are-pages rule [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
           (`src/views/Learning.jsx:2681`). **And there is nothing above the atom to frame it**:
           `module.lessonIds` is a bare id list (`src/store/seed/learning.js:203`), so the
           reference-voice article is all Sam gets, with nothing telling a new agent why he is
           reading the answer the help center gives the customer. The module's own summary says it
           — "These are the same three atoms the help center publishes."
           (`src/store/seed/learning.js:202`) — and that string is on the module, not the placement,
           so it cannot say anything different about this atom than about the other two.

STEP 4
  MODULE   Library
  SCREEN   NONE — the same atom's other framing, shown muted for comparison
           (docs/design/specs/2026-08-23-library.md#4, the proof panel)
  DOES     "Who else is reading this right now, and what were they told about it?"
  SYSTEM   Would read the other placements of the same `knowledgeId` and render their framing
           read-only beside his.
  SEES     Nothing. There is no second framing to compare, and no surface names the other reader.
  BREAKS   The same atom is `currentLessonId` for two people at this moment — `enr-sam-tooling`
           (usr-sam, internal agent, `src/store/seed/learning.js:893`) and `enr-mei-admin` (con-5
           Mei Tanaka, Halcyon Clinical, Enterprise customer, `src/store/seed/learning.js:1141`) — and
           neither placement can hold a word of framing, because the placement is a string.
           `kb-account-locked` carries 6 recorded completions split 4 employees and 2 contacts, and
           every one of them was shown the identical page.

STEP 5
  MODULE   Library
  SCREEN   src/views/Learning.jsx:2626 (shipped: the knowledge check)
  DOES     Answers `q-al-1`, "Which lock types clear without IT intervention?" — a multi-select.
           Gets it wrong twice, right on the third try.
  SYSTEM   `submit()` scores against the options marked correct and compares to
           `quiz?.passingScore ?? course.passingScore ?? 80`. The atom's own `check[]` is the
           lesson's check — `questions = step?.kind === 'quiz' ? … : (atom?.check || [])`
           (`src/views/Learning.jsx:2626`). **This join works**: 19 atoms carry 33 check questions
           and every one of them renders as its lesson's check.
  SEES     2 of 2 · attempt lock and impossible-travel lock, not the administrative hold.
  BREAKS   `attempts` is written once as 0, displayed, and never incremented. Written at
           `src/views/Learning.jsx:986`, displayed at `:2507` ("… · 2 attempts"), and untouched by
           `completeStep` (`src/views/Learning.jsx:371-391`). Sam failed twice and his enrolment
           still reads "0 attempts", so Lisa cannot tell a struggling lesson from an easy one.

STEP 6
  MODULE   Library
  SCREEN   src/views/Learning.jsx:371 (shipped: completeStep)
  DOES     "Done. Next."
  SYSTEM   Patches the enrolment: `completedLessonIds`, `passedQuizIds`, `currentLessonId`,
           `status`, `startedAt`, `completedAt`, `score`, `certified`, `certificateId`.
  SEES     4 of 6 lessons · next up, Access check.
  BREAKS   A course closes on lessons alone and invents a score of 100. `remaining` is computed from
           `lessonIdsOf(course)` only, so module quizzes are not in the set
           (`src/views/Learning.jsx:380`), and `score: finished ? (score ?? enrollment.score ?? 100)
           : …` (`:388`). `crs-support-tooling` is `sequencing: 'free'`, so Sam can finish the last
           lesson without opening `quiz-st-access` and the enrolment flips to `passed` with a score
           of 100 nobody earned. Related and equally invisible: Lisa Park assigned all five of his
           enrolments and the assign path writes `assignedById: null`
           (`src/views/Learning.jsx:976`), a field rendered nowhere.

STEP 7
  MODULE   Library
  SCREEN   NONE — the reading record (`LessonRecord`, plan.md:144 / docs/archive/decisions-2026-08-16-to-2026-08-27.md:144, W9.3)
  DOES     Goes back to TKT-4805 and answers the customer using what he just read.
  SYSTEM   Would write `LessonRecord { knowledgeId, personId, source: 'course'|'deflection'|
           'agent_context', at }` and let the same record serve completion and provenance.
  SEES     His enrolment moved. Nothing anywhere connects the reading to the ticket he answered.
  BREAKS   `LessonRecord` does not exist. `grep -rn "LessonRecord" src/ test/` → **0 matches**; it
           appears in `plan.md:144`, `docs/archive/decisions-2026-08-16-to-2026-08-27.md:144` and the research notes only. The one
           collection point that could feed it, `onArticleYes` at `src/views/Portal.jsx:865`,
           rewinds the frame and writes nothing. Sam's `completedLessonIds` entry is the only record
           of the reading in the whole product, and it carries no date of its own and no source.
HAND-OFF  Library → Workspace, carried by `enrollment.id`. `learningItem()`
          (`src/views/Workspace.jsx:506`) rebuilds the row from the patched enrolment —
          `completedLessonIds`, `currentLessonId`, `status`, `dueAt` — and pushes it back into the
          day list at `:709`. **This join works in both directions; credit it.**

STEP 8
  MODULE   Workspace
  SCREEN   src/views/Workspace.jsx:80-85 (shipped: the Learning lens)
  DOES     Checks the day list one more time before he logs off.
  SYSTEM   Re-derives progress from the patched enrolment.
  SEES     Working the queue · 4 of 6 lessons · 67% · due in 5 days.
  BREAKS   nothing

ENDS      Sam's Workspace row reads 4 of 6 and his next lesson is the Access check. He knows the
          reading landed because the row moved. What no surface can tell him — or Lisa — is that the
          article he just read is the same article the help center hands the customer at
          `cat-i-account-locked` and eight other leaves, or that he answered TKT-4805 with it.
```

---

### JD5 — TRIPLE: Learn the thing this atom teaches

```
TRIPLE: Learn how to set up multi-factor authentication — one atom, kb-mfa-setup, owner Emma
        Williams (src/store/seed/knowledge.js:105), reached three ways in one week.
  INTERNAL  Sam Whitfield · Support Agent (new) · Northwind Systems · jobFunction `support-agent` ·
            loc-aus (src/store/seed/people.js:34)
            · address  crs-support-tooling › mod-st-access › kb-mfa-setup
                       (src/store/seed/learning.js:203)
            · clock    enr-sam-tooling, assigned 2026-08-04 by Lisa Park under cur-support-agent
                       (targetDays 30), due 2026-08-21 (src/store/seed/learning.js:893)
            · audience internal (the course) · both (the atom)
  EXTERNAL  Mei Tanaka `con-5` · Clinical Systems · Halcyon Clinical `org-halcyon` · Enterprise ·
            1200 seats · CSM Lisa Park · EST · not VIP
            (src/store/seed/people.js:111; org at :102)
            · address  crs-customer-admin › mod-ca-team › kb-mfa-setup
                       (src/store/seed/learning.js:684)
            · clock    enr-mei-admin, assigned 2026-08-10 by Lisa Park under cur-customer-admin
                       (targetDays 21), due 2026-09-20 (src/store/seed/learning.js:1141)
            · audience external
  LEARNER   Cole Brennan `con-6` · Founder · Fernbrook Studios `org-fernbrook` · Starter ·
            12 seats · no CSM · PST · customer since 2026-02-14, healthScore `new`
            (src/store/seed/people.js:112; org at :103)
            · address  Portal › Academy › Storefront Administrator certification
                       (crs-customer-admin, v2.0, free navigation, passing 85, certificate
                       "Northwind Certified Storefront Administrator")
            · clock    NONE. Cole holds no enrolment on this course. His only enrolment,
                       enr-cole-launch on crs-customer-onboarding, is `enrolled` and never started,
                       assigned 2026-07-10 by Nadia Haddad, due 2026-08-10 — 13 days overdue today
                       (src/store/seed/learning.js:1147)
            · audience external, no entitlement

The derivation of *customer* (constraint §4): read from `org-fernbrook.plan === 'Starter'` and
`since: '2026-02-14'` at `src/store/seed/people.js:103`, and from `org-halcyon.plan === 'Enterprise'`,
1200 seats, at `:102`. Never stored on the person; the contact record carries name, email, orgId,
title, phone, vip and timezone and nothing commercial (`src/store/seed/people.js:111-112`).

STEP 1
  MODULE   Portal
  SCREEN   src/views/Portal.jsx:1091 (shipped: the portal tab set)
  DOES     INTERNAL Sam opens the Employee Help Centre and sees an Academy tab beside My requests |
           EXTERNAL Mei opens the Northwind Storefront help center and taps Academy |
           LEARNER Cole opens the same customer portal and taps Academy
  SYSTEM   Identical for all three: `academyCourses` = `(s.courses || []).filter(c => c.audience ===
           'external' && c.status !== 'draft')` (`src/views/Portal.jsx:790-791`), and the tab is
           pushed whenever that list is non-empty (`:1091`). Two courses qualify —
           crs-customer-onboarding and crs-customer-admin. Nothing varies by who is looking.
  SEES     INTERNAL Two customer certifications listed on the internal staff portal |
           EXTERNAL Northwind Storefront: launch in a week · Storefront Administrator certification |
           LEARNER the same two cards, both openable
  BREAKS   All three legs. The academy tab is not scoped to the portal it is on
           (`src/views/Portal.jsx:1091`): the internal Employee Help Centre lists the two external
           customer courses because the filter is on the course's audience, never on the form's.
           And the listing rule is the entire access control in the product — `audience === 'external'`
           and `status !== 'draft'`, nothing else (`:790-791`).

STEP 2
  MODULE   Portal
  SCREEN   NONE — the access rule and the refusal
           (docs/design/specs/2026-08-23-library.md#6, panes A and C)
  DOES     INTERNAL Sam ignores it; his course is internal and assigned |
           EXTERNAL Mei opens the certification she is enrolled on |
           LEARNER Cole opens the certification nobody assigned him
  SYSTEM   Would resolve one access rule per course — job function, entitlement, or paid — and, for
           a learner outside it, name the plan that opens it and the request that gets them there.
  SEES     INTERNAL — | EXTERNAL the course, already in progress | LEARNER a refusal naming
           Fernbrook Studios' plan, and three priced ways in
  BREAKS   **LEARNER leg — nothing gates a certification, so the refusal cannot be built and is
           never reached.** Measured: `COURSES.flatMap(c => Object.keys(c))` yields exactly
           `id, title, summary, audience, jobFunction, status, ownerId, version, updatedAt,
           sequencing, passingScore, certificate, lessonPrereqs, modules, certificateName` —
           **no price, no entitlement, no access, no plan field on any of the 9 courses**. Cole
           Brennan, on Starter with 12 seats and no CSM, opens the Business/Enterprise certification
           in full at `src/views/Portal.jsx:790-791`. The four commerce fields the rule would reuse
           already exist one collection over, on `ServiceItem` at
           `src/store/schema.js:185-187` (`price`, `recurringPrice`, `recurrence`).
HAND-OFF  Portal → Library, carried by `course.audience === 'external'`. There is no entitlement
          record between an organization's plan and a course; this one field is the whole join.

STEP 3
  MODULE   Library
  SCREEN   src/views/Portal.jsx:3799 (shipped: CourseScreen) for the two external legs;
           src/views/Learning.jsx:2681 (shipped: LessonPlayer modal) for the internal leg
  DOES     INTERNAL Sam opens step 3 of 8 in Working the queue |
           EXTERNAL Mei opens Your team's accounts, lesson 2 |
           LEARNER Cole opens Your team's accounts, lesson 2, having done nothing
  SYSTEM   Identical for all three: the module's `lessonIds` resolve to the same 31-atom collection
           and `kb-mfa-setup` is fetched by id. What varies is the shell — the internal leg gets a
           player that knows the enrolment, the external legs get a read-only list.
  SEES     INTERNAL "Set up multi-factor authentication · 5 min · step 3 of 8 · 3 of 6 lessons" |
           EXTERNAL "Set up multi-factor authentication · 5 min" and no completion mark, though
           enr-mei-admin already carries it in `completedLessonIds` |
           LEARNER the identical row Mei sees
  BREAKS   **EXTERNAL and LEARNER legs — no progress is shown and no check can be taken.**
           `grep -n "enrollment" src/views/Portal.jsx` → **0 matches**, so Mei's 2-of-7 and Cole's
           0-of-7 render identically, and the module quiz draws as a non-interactive `<div>`
           advertising "2 questions · pass at 85%" (`src/views/Portal.jsx:3809-3819`). Neither of
           them can ever finish the course whose certificate the same page offers.
           **And both legs are served draft atoms**: the academy path applies neither
           `publishedAtom()` nor `audienceMatch()` (`src/views/Portal.jsx:798` and `:3799-3806`),
           though both are applied on the help path at `:672` and `:725`. Mei's own next module
           serves her `kb-webhook-setup`, status draft (`src/store/seed/knowledge.js:995`).

STEP 4
  MODULE   Library
  SCREEN   src/views/Portal.jsx:3239 (shipped: the guide carousel) / src/views/Learning.jsx:2634
  DOES     All three legs walk the same six screens: Open Security settings · Pick your first
           factor · Scan the code · Verify once · Save the recovery codes · Add a backup method
  SYSTEM   Identical — one `slides[]` array on one record. What varies: Studio's preview and the
           Learning player honour `slide.seconds` (5, 6, 7, 6, 8, 0); the customer-facing viewer has
           no timer, deliberately (`src/views/Portal.jsx:3000-3001`).
  SEES     INTERNAL "3 / 6", caption underneath, dots, no timer |
           EXTERNAL the same six frames | LEARNER the same six frames
  BREAKS   nothing. This is the strongest fact in the cluster and it holds: one record, three
           addresses, zero copies. `kb-mfa-setup` is one of the **29 of 31 atoms referenced by both
           a catalog item and a course module** (`test/smoke.js:301` gates only `>= 50%`;
           `test/smoke.js:303` asserts 0 orphans).

STEP 5
  MODULE   Library
  SCREEN   src/views/Learning.jsx:2626 (shipped: the atom's check as the lesson's check)
  DOES     INTERNAL Sam answers q-mfa-1 — "Where should recovery codes be stored?" |
           EXTERNAL Mei reaches the same question and cannot answer it |
           LEARNER Cole reaches the same question and cannot answer it
  SYSTEM   The atom's own `check[]` is the lesson's check on every surface that has a player —
           `questions = step?.kind === 'quiz' ? (quiz?.questions || []) : (atom?.check || [])`.
           One question, authored once, on one record.
  SEES     INTERNAL "In your password manager." Correct. Enrolment advances |
           EXTERNAL the question is not rendered at all on the portal path |
           LEARNER the same
  BREAKS   **EXTERNAL and LEARNER legs — nobody outside can enrol, and nobody outside can be
           scored.** `addTo('enrollments', …)` occurs exactly once in the whole app, at
           `src/views/Learning.jsx:970`, behind an internal manager's assign action. Every one of
           the 8 contact enrolments in the seed was created by a Northwind employee.
           **INTERNAL leg — the enrolment closes on lessons and invents a score**:
           `src/views/Learning.jsx:380` and `:388`.
           **LEARNER leg — the due-date rule and the seeded data disagree.** The assign path *does*
           derive `dueAt` correctly as frozen-NOW + `curriculum.targetDays`
           (`src/views/Learning.jsx:968`) — so the rule the lifecycle plan states is implemented.
           What is wrong is the seed: `enr-mei-admin` was assigned 2026-08-10 and is due 2026-09-20,
           41 days against `cur-customer-admin.targetDays` 21, and `enr-cole-launch` runs
           2026-07-10 → 2026-08-10, 31 days against the same 21.
HAND-OFF  Library → Portal, carried by `atom.status` for the two external legs
          (`src/views/Portal.jsx:182`, `publishedAtom`) — and by nothing at all for the atom id:
          `src/views/Knowledge.jsx:755` navigates to the portal with no id and
          `src/views/Portal.jsx:533` reads `r.sub` only.

STEP 6
  MODULE   Portal
  SCREEN   src/views/Portal.jsx:670 (shipped: the help drill's leaf atoms)
  DOES     INTERNAL Sam hits the same question on a live ticket and drills the help center to
           cat-i-mfa |
           EXTERNAL Mei hits it on her own account and searches the Storefront help center |
           LEARNER Cole does the same
  SYSTEM   `leafAtoms` filters the leaf's `knowledgeIds` by `publishedAtom` **and** `audienceMatch`
           against the form's audience (`src/views/Portal.jsx:670-672`), and deliberately drops the
           view count, the objective and the "also a lesson in" banner — the comment at
           `src/views/Portal.jsx:692-696` states why. That drop is correct behaviour, not a defect:
           the reader arrived holding a problem.
  SEES     INTERNAL "Multi-factor code not arriving" · 2 answers · Set up multi-factor
           authentication, 5 min |
           EXTERNAL nothing — no leaf under Northwind Storefront carries this atom |
           LEARNER nothing
  BREAKS   **All three legs — an `audience: both` atom is unreachable to any external reader outside
           a course.** Measured by walking `CATALOG` against `FORMS`: `kb-mfa-setup` holds 9 catalog
           addresses and 1 service address and **0 of them sit under `cat-p-storefront`**, the only
           external product root any published form carries
           (`form-storefront-support.productIds = ['cat-p-storefront']`, `src/store/seed/forms.js`).
           **5 of the 6 `both` atoms are in this state — 35 catalog addresses, 0 externally
           reachable.** Only `kb-sla-explained` earns Both, 5 of its 6.
           **And on the internal leg the badge overstates**: the card footer prints
           `(node.knowledgeIds || []).length` (`src/views/Portal.jsx:170`) while the reader filters
           by publish state and audience first — 22 internal nodes show a badge higher than what
           opens and 7 promise answers and deliver none.

STEP 7
  MODULE   Portal
  SCREEN   src/views/Portal.jsx:2589 (shipped: "Did this resolve your issue? / Yes, all done")
  DOES     All three legs: "Yes, all done."
  SYSTEM   `onArticleYes` swaps the top of the frame stack for a `resolved` frame
           (`src/views/Portal.jsx:865`). Identical for all three, and identically empty.
  SEES     A resolved frame. Nothing else changes anywhere.
  BREAKS   All three legs — reading is not recorded. No `views` increment, no `helpfulYes`
           increment, no record of any kind; `grep -rn "patchIn('knowledge'" src/` returns one hit
           and it is the author's edit helper (`src/views/Knowledge.jsx:217`).
           `LessonRecord { source: 'deflection' }` — the decision at `docs/archive/decisions-2026-08-16-to-2026-08-27.md:144` and the
           plan item at `plan.md:144` — has no upstream event to build on:
           `grep -rn "LessonRecord" src/ test/` → **0 matches**. Sam reading this atom to close a
           ticket generates the same evidence as Cole reading it and giving up: none.

STEP 8
  MODULE   Products
  SCREEN   src/views/ServiceCatalog.jsx (shipped: the service item) /
           NONE — the refusal's three priced ways in
           (docs/design/specs/2026-08-23-library.md#6, pane C)
  DOES     LEARNER Cole, refused the certification, looks for the way in: "How do I actually buy
           this?" | INTERNAL and EXTERNAL legs do not reach this step — both already have their
           access
  SYSTEM   Would offer, in ascending cost: the free course Cole is already enrolled on
           (`enr-cole-launch`, 13 days overdue), a plan change, and the paid alternative.
           `svc-cat-customer` is read from `SERVICE_ITEMS` and holds exactly four items.
  SEES     LEARNER Guided implementation · svc-onboarding-help · $4,500 one-off · external ·
           "Covers the same ground with an implementation specialist." Beside it: Additional
           Storefront seats $29/month · Premium support $1,200/month · Sandbox tenant, free.
  BREAKS   **LEARNER leg — no service item sells a plan change.** Measured:
           `SERVICE_ITEMS.filter(s => s.categoryId === 'svc-cat-customer')` returns exactly four —
           svc-extra-seats, svc-sandbox-tenant, svc-premium-support, svc-onboarding-help — and none
           of them changes a plan. The record would be a fifth item under `svc-cat-customer` in
           `src/store/seed/servicecatalog.js` carrying `recurringPrice`/`recurrence`, owned by Nadia
           Haddad, who owns Customer Services. Today the middle rung of Cole's ladder is missing and
           the product's only honest move is to name the gap rather than fake the link.
HAND-OFF  Portal → Products, carried by `serviceItem.id`. Cole's one priced way in is a real record
          the portal's services door already reads (`svc-onboarding-help`, $4,500, audience
          external, `svc-cat-customer`).

ENDS      INTERNAL Sam's enrolment reads 3 of 6 with kb-mfa-setup ticked; he knows because his
          Workspace row moved.
          EXTERNAL Mei has read the same six screens and her portal shows no completion mark and no
          way to take the check; she knows only that she read it.
          LEARNER Cole has read the whole certification he was never entitled to, cannot enrol on
          it, cannot be charged for it, and is 13 days overdue on the free course nobody told him
          about. All three read the same six slides off the same record, which is the product
          thesis; two of the three have no way to finish, which is the finding.
```

---

### JD6 — Retire an atom a published course still teaches

```
JOURNEY: Retire an article that has been archived for four months and is still a lesson in a live
         course, without dangling the five things that point at it
PERSONA: Mike Chen · Design Team Lead · Product · Northwind Systems (internal) · role `agent` ·
         jobFunction `product` · loc-nyc · manager Jennifer Lopez
         (src/store/seed/people.js:30, :50, :62). Seeded owner of `kb-adobe-activation`.
TRIGGER: TKT-4817 "Adobe Creative Cloud renewal — 14 seats due 30 September", raised by Jennifer
         Lopez into `queue-procurement`, labels renewal|software|cost-saving, catalogItemId
         cat-i-software-req (src/store/seed/service.js:540). The licensing package is being
         renegotiated and Mike's activation article describes the old one. Its own summary already
         says so: "Superseded by the shared-device licensing rollout. Kept for machines that have
         not migrated yet." (src/store/seed/knowledge.js:689) — prose, with no pointer.

STEP 1
  MODULE   Library
  SCREEN   NONE — the Reception lens (docs/design/specs/2026-08-23-library.md#5)
  DOES     "Find the Adobe activation article. It has been dead since April."
  SYSTEM   Would list atoms by reception — references, live surfaces, recorded reads, open comments,
           days since edit — rather than by format.
  SEES     kb-adobe-activation · article · **archived** · internal · owner Mike Chen · 4 min ·
           updated 2026-04-09, 135 days ago.
  BREAKS   The archived atom is invisible to every lens. The `drafts` lens matches
           `status === 'draft'` only (`src/views/Knowledge.jsx:61`) and the lens set is
           All / Articles / Guides / Drafts (`src/views/Knowledge.jsx:50-55`), so the single
           archived atom in the library — 1 of 31 — is reachable only through the status filter or
           a direct link. There is no Reception lens and no Access lens.

STEP 2
  MODULE   Library
  SCREEN   src/views/Knowledge.jsx:674 (shipped: the reuse panel)
  DOES     "What still points at it?"
  SYSTEM   `buildReuseIndex(catalog, courses, curricula)` (`src/views/Knowledge.jsx:133`),
           called at `:236` with `catalog` only.
  SEES     Deflection: cat-i-cc-activation "Creative Cloud will not activate" · cat-i-adobe "No
           Adobe Creative Cloud seat yet" · cat-i-license-expired "Licence expired or seat revoked"
           — all internal. Training: Endpoint support: laptops, displays and licences ›
           Licensing. Publication: "Not published — status is archived."
  BREAKS   The reference count on screen is short by one, and it is the one that costs money. The
           reuse index never sees `s.serviceItems` (`src/views/Knowledge.jsx:133`), so
           `svc-adobe-seat` — "Adobe Creative Cloud seat", internal, $60/month recurring,
           approvalPolicyId `pol-spend-500`, carrying both `kb-adobe-activation` and
           `kb-license-policy` — appears nowhere on this record. Mike is shown 4 references and has 5.
HAND-OFF  Library → Products, carried by `node.id` — `navigate('catalog', 'node', node.id)` at
          `src/views/Knowledge.jsx:720`. **This join works in the read direction; credit it.**

STEP 3
  MODULE   Library
  SCREEN   NONE — the merge ranking, computed from references
           (docs/design/specs/2026-08-23-library.md#5, the retirement sheet foot)
  DOES     "Is there something that already covers this, or do I have to write one?"
  SYSTEM   Would rank candidates by shared addresses and produce the working:
           shares 3 of 3 catalog addresses · shares 1 of 1 service address · shares the same course
           module · owner James Brown holds the licensing category.
  SEES     kb-license-policy · "Software licensing policy" · article · published · internal · owner
           James Brown · 6 min · sits on **all three** of the same catalog leaves, on the same
           service item, and in the same course module — 12 catalog addresses and 3 service
           addresses in total (measured by walking `CATALOG` and `SERVICE_ITEMS`).
  BREAKS   The merge ranking cannot be computed on screen, because half the reference index is
           missing. `svc-adobe-seat` — the address the two atoms share that would rank the merge
           first — is invisible on both records (`src/views/Knowledge.jsx:133`, called at `:236`).
           The closest thing that exists is the delete dialog's own count
           (`src/views/Knowledge.jsx:661`), built from the same blind index.

STEP 4
  MODULE   Library
  SCREEN   NONE — the comment thread on the atom
           (docs/design/specs/2026-08-23-library.md#5, row B left)
  DOES     "Jennifer said her designers hit this and the steps did not work. Sam sent it to a
           requester and it was wrong. Where are those?"
  SYSTEM   Would hold `comments[]` on the atom, reusing the ticket comment shape
           `{ id, authorId, body, internal, at }` plus `state` and `assigneeId`.
  SEES     Nothing. There is no thread on this record and no place for one.
  BREAKS   No content record can hold a comment. `src/store/schema.js` declares typedefs for
           CatalogNode, KnowledgeItem, Slide, Question, Subform, Field, ServiceCategory and
           ServiceItem, and **none of them carries a comment field** — KnowledgeItem's typedef opens
           at `src/store/schema.js:49`. There is no typedef at all for Course, Module, Curriculum or
           Enrollment, and `grep -ni comment src/store/seed/learning.js src/store/seed/knowledge.js`
           returns **0**. Comments exist on tickets only (`src/store/seed/service.js:218`). A
           reviewer cannot comment on a slide, a learner cannot ask a question on a lesson, and a
           customer's reply to a help article has no record type and no queue.
HAND-OFF  Library → Workspace — **designed, not working. There is no record.** The field would be
          `comments[]` on the atom, reusing the ticket comment shape at
          `src/store/seed/service.js:218`, surfaced as a sixth Workspace lens beside the five at
          `src/views/Workspace.jsx:80-85`, addressed to the atom's owner rather than to a
          Moderation module.

STEP 5
  MODULE   Workspace
  SCREEN   src/views/Workspace.jsx:80-85 (shipped: the five lenses)
  DOES     "Show me what content work is waiting on me."
  SYSTEM   Builds the day list from tickets, tasks, project tasks, approvals and enrolments —
           `learningItem` at `:506`, pushed at `:709`.
  SEES     Tickets, tasks, approvals, learning. No content lens; nothing about an atom Mike owns.
  BREAKS   The Workspace has five lenses and none of them is content
           (`src/views/Workspace.jsx:80-85`). Mike owns `kb-adobe-activation` and the product has no
           way to put a decision about it on his day. The only inbound signal he has is TKT-4817,
           which is assigned to James Brown in Procurement, not to him.
HAND-OFF  Workspace → Studio, carried by `atom.id`. The route exists —
          `navigate('knowledge', tab, atom.id)`, read at `src/views/Knowledge.jsx:249` — and the
          comment that would carry him along it does not.

STEP 6
  MODULE   Studio
  SCREEN   NONE — the retirement sheet, three verbs priced before the click
           (docs/design/specs/2026-08-23-library.md#5, row B right)
  DOES     Picks MERGE into kb-license-policy: "Fold it in. The policy article already sits on all
           three leaves."
  SYSTEM   Would price each verb from the reference set before the click: SUPERSEDE writes a
           successor pointer and repoints 5 references; MERGE folds A into B, drops
           `crs-it-endpoints › Licensing` from 2 lessons to 1 and the course from 34 to 30 minutes,
           leaves one framing to rewrite, and keeps Emma Williams' completion recorded against the
           survivor; ARCHIVE forces a drop-or-accept decision per reference; DELETE stays greyed
           until references reach 0.
  SEES     5 references priced. One of them flagged red: crs-it-endpoints › Licensing cannot be
           accepted — the course is published with 2 enrolments.
  BREAKS   Retire, supersede and merge do not exist. `archived` is a value on a Status `TileGroup`
           (`src/views/Knowledge.jsx:822-827`) that hides the atom from the reader
           (`publishedAtom`, `src/views/Portal.jsx:182`) and does nothing else — no successor
           pointer, no reference check, no repointing. `grep -rni "supersede" src/` returns two
           hits: placeholder copy in a change-management textarea (`src/views/Changes.jsx:2733`) and
           this atom's own summary (`src/store/seed/knowledge.js:689`). There is no
           `atom.supersededById`, no `retiredAt` and no `retiredNote`; they would live on the
           KnowledgeItem typedef at `src/store/schema.js:49` and be read by the reader's forwarding
           path at `src/views/Portal.jsx:182`.

STEP 7
  MODULE   Studio
  SCREEN   src/views/Knowledge.jsx:661 (shipped: the delete confirm)
  DOES     "If I cannot merge it, can I just delete it?"
  SYSTEM   `removeFrom('knowledge', atom.id)` (`src/views/Knowledge.jsx:664`) →
           `list.filter(r => r.id !== id)` (`src/store/store.js:168`). A bare array filter.
  SEES     "Referenced by 3 catalog item(s) and 1 course lesson slot(s): …" — and a Delete button
           that is not disabled.
  BREAKS   The only removal path deletes and dangles, and the dialog names the count before
           proceeding anyway. Nothing strips the id from `node.knowledgeIds`, `item.knowledgeIds`,
           `module.lessonIds`, `course.lessonPrereqs`, other atoms' `prerequisiteIds` or
           enrolments' `completedLessonIds` — `src/store/store.js:168`. **Every one of the 31 atoms
           is referenced**, so any delete dangles. Blast radius here, measured: 3 catalog nodes,
           1 service item, 1 course module, and `enr-emma-endpoints.completedLessonIds`
           (`src/store/seed/learning.js:1046`) keep a dead id. The course then loses 4 minutes from
           every computed total (`src/views/Learning.jsx:94`) and renders a grey "Missing atom" row
           (`src/views/Learning.jsx:271`) rather than blocking.

STEP 8
  MODULE   Studio
  SCREEN   src/views/Knowledge.jsx:863 (shipped: the Feedback panel)
  DOES     "What did it actually do for anyone, before I bury it?"
  SYSTEM   Reads the atom's stored counters and, separately, the enrolments that carry it.
  SEES     890 views · 51 found it helpful · 38 did not · 57%, the lowest ratio in the library ·
           "Read-only". One real fact beside it: Emma Williams completed it 2026-02-09 in
           crs-it-endpoints › Licensing, with a course and a date
           (`enr-emma-endpoints`, `src/store/seed/learning.js:1046`).
  BREAKS   Reception is a frozen seed constant. No code path writes `views`, `helpfulYes` or
           `helpfulNo`; the panel's own subtitle admits it (`src/views/Knowledge.jsx:863`) and the
           abandoned collection point is `src/views/Portal.jsx:865`. The single trustworthy number
           on this screen is the one completion, and it is trustworthy only because it lives on an
           enrolment rather than on the atom.
HAND-OFF  Studio → Library, carried by `atom.status` — the only thing a retirement can write today
          (`src/views/Knowledge.jsx:822-827`).

STEP 9
  MODULE   Library
  SCREEN   src/views/Learning.jsx:1197 (shipped: the course banner)
  DOES     Opens crs-it-endpoints to see what the two learners on it are now looking at.
  SYSTEM   Resolves each `lessonId` and flags any that is not published.
  SEES     Endpoint support: laptops, displays and licences · v5.1 · published · free navigation ·
           4 modules · 2 enrolments. Licensing: Software licensing policy 6 min ·
           **Adobe Creative Cloud will not activate 4 min, archived**. A banner: "Some lessons point
           at atoms that are not published."
  BREAKS   A published course teaches an archived atom and the only response is a banner.
           `crs-it-endpoints` is `status: 'published'` with 2 enrolments — Emma Williams passed 93
           with the archived atom in her `completedLessonIds`, and Priya Raman is `in_lesson` on
           `kb-screen-flicker`, due 2026-07-31, overdue on both clocks, and has not yet reached
           the licensing module (`src/store/seed/learning.js:1061`). Nothing gates assignment on it;
           the learner-side banner is at `src/views/Learning.jsx:1197`, the author-side detection at
           `src/views/Knowledge.jsx:573`.

ENDS      Mike can say exactly what he wants to happen — fold the activation article into the
          licensing policy, keep Emma's completion, drop the Licensing module to one lesson — and
          the product's only executable verb is a status change that hides the atom from readers
          while leaving all five references pointing at it. He knows the retirement did not land
          because Priya Raman's course still lists it, and because the library still reads
          26 published · 4 draft · 1 archived.
```

---

## Joins

### Joins that work

| From → To | Record that carries it | Cite |
|---|---|---|
| Products → Library | `node.knowledgeIds[]` — 127 catalog nodes, 218 references, 31 distinct atoms, 0 dangling | `src/store/seed/catalog.js` (recursive walk); written at `src/views/Catalog.jsx:345`; read at `src/views/Knowledge.jsx:141-151`; gated at `test/smoke.js:216` |
| Library → Products | `node.id` via the reuse panel's catalog column — `navigate('catalog','node', node.id)` | `src/views/Knowledge.jsx:720` |
| Studio → Library | `module.lessonIds[]` — 31 modules, 47 references, 29 distinct atoms, 0 dangling. The Rule 0 spine | `src/store/seed/learning.js:203`, `:694` |
| Library ↔ Workspace | `enrollment.courseId` out, `enrollment.id` back | `src/views/Workspace.jsx:783` and `:506`, pushed at `:709` |
| Library → Library | `course.lessonPrereqs` — a map atomId → [atomId], scoped to one course; the only prerequisite system that runs | `src/views/Learning.jsx:231` |
| Library → Library | `atom.check[]` rendered as the lesson's knowledge check — 19 atoms, 33 questions, one authoring | `src/views/Learning.jsx:2626` |

### Joins that resolve but a reader drops

| From → To | Record | What is dropped | Cite |
|---|---|---|---|
| Products → Library | `serviceItem.knowledgeIds[]` — 17 items, 24 refs, 17 distinct atoms | The Portal reads it; Knowledge's reuse index never receives `s.serviceItems`, so it is invisible in the ReusePanel, the Reuse filter counts and the delete-cascade note | `src/store/seed/servicecatalog.js:173`, read at `src/views/Portal.jsx:670`; blind at `src/views/Knowledge.jsx:133` and `src/views/Learning.jsx:682-685` |
| Library → Library | `atom.prerequisiteIds[]` — 13 atoms, 9 distinct targets | Resolves and gates nothing; the enforcement reads a different field | `src/views/Learning.jsx:231`; `grep -rn "prerequisiteIds" src/views/Learning.jsx src/views/Portal.jsx` → 0 |
| Studio → Portal | `atom.status` — the whole publication mechanism | Honoured on the help path (`publishedAtom`), not applied at all on the academy path | `src/views/Knowledge.jsx:593`, honoured at `src/views/Portal.jsx:182`, bypassed at `:798` and `:3799-3806` |
| Library → Portal | `course.audience === 'external'` — the entire access control | The tab is scoped to the course's audience, never to the form's, so the internal portal lists customer courses | `src/views/Portal.jsx:790-791`; `:1091` |

### Joins that are missing

| From → To | What the field would be called | Where it would live |
|---|---|---|
| Library → Portal | an atom id on the route | `src/views/Knowledge.jsx:755` passes none; `src/views/Portal.jsx:533` reads `r.sub` only; `route.params` is read by no file in `src/` |
| Products → Studio | `node.ownerId` — **0 of 267 nodes carry one**, so a gap row cannot be addressed to a person and "the reviewer is the node owner" has no field | the node literal at `src/store/seed/catalog.js:166`; the pill exists unrendered at `src/views/Catalog.jsx:929`, chip at `:947-951` (plan.md:184, W12.2) |
| Products → Studio | `node.coverageDecision { verdict: 'write'\|'point'\|'none', reason, assignedToId, at }` — the two verdicts that are not "write it" have nowhere to land | `src/store/seed/catalog.js:166`; the decision rail is specced at `docs/design/specs/2026-08-23-library.md#1` |
| Studio → Library | `module.lessons[] = { knowledgeId, role, framing: { intro, whyItMatters, checkYourself, skipIfKnown }, prerequisiteIds }` — the placement. All 31 modules carry bare strings; the module key set is exactly `id, title, summary, lessonIds, quiz` | replaces the string array at `src/store/seed/learning.js:203` and `:694`. `src/views/Portal.jsx:186` already reads the object shape; `src/views/Learning.jsx:85` does not |
| Portal → Library | `LessonRecord { knowledgeId, personId, source: 'deflection'\|'course'\|'ticket', at }` — the deflection→training join | collection point at `src/views/Portal.jsx:865`; `grep -rn "LessonRecord" src/ test/` → 0; decided at `docs/archive/decisions-2026-08-16-to-2026-08-27.md:144`, planned at `plan.md:144` (W9.3) |
| Library → Workspace | `comments[]` on a content record — no atom, slide, course, module or enrolment can hold one, so moderation has no queue | the KnowledgeItem typedef at `src/store/schema.js:49`, reusing the ticket comment shape at `src/store/seed/service.js:218`, surfaced as a sixth Workspace lens beside the five at `src/views/Workspace.jsx:80-85` |
| Library → Portal | `course.access { kind: 'jobFunction'\|'entitlement'\|'paid', jobFunction?, plans?, price?, recurringPrice?, recurrence?, fulfilmentQueueId? }` — **0 of 9 courses carry any access, price or entitlement field**, so a customer is never refused and never charged | beside `sequencing`/`passingScore` on the course literal in `src/store/seed/learning.js`; the four commerce fields already exist on `ServiceItem` at `src/store/schema.js:185-187` |
| Studio → Library | `atom.version` and `atom.supersededById` — publishing promotes nothing and retiring points at nothing | the only `version` in the domain is `course.version`, a display string at `src/views/Learning.jsx:1190`; the three publication states are the whole set at `src/ds/tokens.js:256-258` |
| Library → Products | a path from a lesson back to the catalog leaves the same atom answers — the reverse index exists and only the author-side panel reads it | `src/views/Knowledge.jsx:674` and `:700-735` (author only); no equivalent in `src/views/Learning.jsx` or `src/views/Portal.jsx` |

---

## BREAKS in this cluster

Every BREAKS line above, deduplicated. Format: `- **<name>** — <what the person experiences>.
\`<file:line>\`. Hit by: …`

- **No coverage lens exists** — the Library offers All / Articles / Guides / Drafts, so nobody can see how many catalog leaves answer nobody. `src/views/Knowledge.jsx:50-55`. Hit by: JD1.
- **Coverage is typed, not derived** — the one coverage screen in the product walks 20 hand-typed competency→course mappings and reads nothing from the catalog. `src/views/Learning.jsx:868`. Hit by: JD1.
- **The demand column is empty on every row it would sort** — 0 of the 99 unanswered leaves and 0 of the 44 dead ends carries a ticket; all 18 attributed tickets land on 7 already-answered leaves, so "order by submissions a month" has no key. `src/store/seed/service.js:610`. Hit by: JD1.
- **No catalog node carries an owner** — 0 of 267; a gap row cannot be addressed to a person, and the owner pill has never rendered. `src/store/seed/catalog.js:166`. Hit by: JD1.
- **No coverage verdict field** — a leaf deliberately left blank is indistinguishable from one nobody has looked at, and reappears in the 99 tomorrow. `src/store/seed/catalog.js:166`. Hit by: JD1.
- **Undeclared audience reads three different ways** — 26 of 35 subcategories and 37 of 226 items carry no `audience` key; the catalog filter calls them Internal, the editor shows Internal without writing it, and the portal shows them to every audience. `src/views/Portal.jsx:178`. Hit by: JD1.
- **A new atom inherits an undeclared audience as Internal** — an atom created from any of the 37 undeclared leaves is written Internal while its leaf stays portal-visible to every audience. `src/views/Catalog.jsx:324`. Hit by: JD1.
- **An atom born in the Library has no address** — `NewAtomModal` collects title, summary, format, audience and objective and writes a literal with no address field, so every atom born from the Library's own primary action is unplaced. `src/views/Knowledge.jsx:1588`. Hit by: JD1.
- **The five-tier address does not exist** — every spec breadcrumb opens with a class; the code knows product → subcategory → item, and `CATALOG` holds 0 nodes of type `category`. `src/views/Catalog.jsx:49`. Hit by: JD1, JD3.
- **The one authoring surface is off the header contract** — the atom detail draws a `PageHeader`, so it has no two-band header, no filter row and no scoped search, and the gate cannot tell. `src/views/Knowledge.jsx:579`. Hit by: JD2.
- **`slide.seconds` is authored and the audience never sees it** — an author sets a duration that only the internal preview honours. `src/views/Portal.jsx:3000-3001`. Hit by: JD2.
- **A video slide can never be given alt text** — the alt editor is guarded to images while the portal announces `slide.alt` for every non-text slide. `src/views/Knowledge.jsx:1155`. Hit by: JD2.
- **Publish is a one-click toggle with no gate, no version and no delta** — there is no `in_review` state anywhere; the three publication states are the whole set. `src/views/Knowledge.jsx:593`. Hit by: JD2.
- **The publish button fails open against the alt-text gate** — the same component computes `altGaps` and the handler never reads it, while CI fails the build on a missing image alt. `src/views/Knowledge.jsx:569`. Hit by: JD2.
- **An atom has no version** — eight people hold a completion against `kb-mfa-setup` and nothing records which edition they were taught. `src/views/Learning.jsx:1190`. Hit by: JD2.
- **The reuse index is blind to the service catalog** — 17 service items carrying 24 knowledge references appear in no reuse panel, no filter count and no cascade note, so an author cannot see that an atom is the read-before-you-order on a two-approver access grant. `src/views/Knowledge.jsx:133`. Hit by: JD2, JD3, JD6.
- **Atom reception is a frozen seed constant** — nothing ever writes `views`, `helpfulYes` or `helpfulNo`; the panel is honestly labelled "Read-only". `src/views/Knowledge.jsx:863`. Hit by: JD2, JD6.
- **"Open customer portal" passes no atom id** — the author lands on the portal home and cannot check what the external half of a Both atom looks like; `route.params` is read by no file in `src/`. `src/views/Knowledge.jsx:755`. Hit by: JD2, JD5.
- **`audience: both` atoms are unreachable from any external portal** — 5 of the 6 Both atoms hold 35 catalog addresses between them and 0 sit under the only external product root any published form carries. `src/store/seed/forms.js` against a walk of `src/store/seed/catalog.js`. Hit by: JD2, JD5.
- **The leaf answer badge overstates** — the card footer prints the raw reference count while the reader filters by publish state and audience first; 22 internal nodes overstate and 7 promise answers and deliver none. `src/views/Portal.jsx:170`. Hit by: JD5.
- **The lesson editor has one editable control and it is keyed by atom id** — one atom placed twice in a course cannot hold two frames or two prerequisite sets. `src/views/Learning.jsx:1658`. Hit by: JD3.
- **Composition cannot see the catalog** — the lesson picker filters by title, summary, tags, format and audience only, so "compose from the atoms already on this address" is not expressible. `src/views/Learning.jsx:1798`. Hit by: JD3.
- **The picker has no status filter and offers the archived atom** — `kb-adobe-activation` is selectable and is already a lesson in a published course. `src/views/Learning.jsx:1798`. Hit by: JD3.
- **The picker has no create row** — the atom that does not exist yet is a dead end that ejects the author into another module and back. `src/views/Learning.jsx:1798`. Hit by: JD3.
- **A lesson is not a placement** — `module.lessonIds` elements are strings in all 31 modules and the module key set is exactly `id, title, summary, lessonIds, quiz`, so the same atom teaches internal agents and external customers in an identical voice. `src/store/seed/learning.js:694`. Hit by: JD3, JD4, JD5.
- **A published, certificated course teaches a draft atom and the only response is a banner** — nothing gates assignment on it. `src/views/Learning.jsx:1197`. Hit by: JD3, JD6.
- **The portal academy serves draft and archived atoms** — neither `publishedAtom()` nor `audienceMatch()` is applied on the academy path, though both are applied on the help path. `src/views/Portal.jsx:798`. Hit by: JD3, JD5.
- **The clock is frozen a week before today** — `NOW` is pinned to 2026-08-16, so an enrolment two days late reads "due in 5 days". `src/store/store.js:189`. Hit by: JD4.
- **The enrolment row is dropped by any queue filter** — `learningItem` sets `queueId: null`, so scoping the Workspace to a queue removes the learner's own training. `src/views/Workspace.jsx:542`. Hit by: JD4.
- **Two prerequisite systems exist and only the weaker one runs** — 13 atoms carry `prerequisiteIds` and nothing reads it; one pair is declared three times and enforced once. `src/views/Learning.jsx:231`. Hit by: JD4.
- **The learner's screen is a modal** — the one surface where a person actually reads a lesson is a `<Modal size="modalXl">`, against the settled records-are-pages rule. `src/views/Learning.jsx:2681`. Hit by: JD4, JD5. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]
- **`attempts` is written once as 0, displayed, and never incremented** — a learner who failed twice reads "0 attempts". `src/views/Learning.jsx:986`. Hit by: JD4.
- **A course closes on lessons alone and invents a score of 100** — `finished` is computed from lessons only, so a free-navigation course can be passed without opening a quiz. `src/views/Learning.jsx:380`. Hit by: JD4, JD5.
- **Who assigned the work is discarded** — the assign path writes `assignedById: null` and the field is rendered nowhere. `src/views/Learning.jsx:976`. Hit by: JD4.
- **Reading is not recorded anywhere** — "Yes, all done" rewinds the frame and writes nothing; `LessonRecord` does not exist in `src/` or `test/`. `src/views/Portal.jsx:865`. Hit by: JD4, JD5.
- **The academy tab is not scoped to the portal it is on** — the internal Employee Help Centre lists the two external customer courses. `src/views/Portal.jsx:1091`. Hit by: JD5.
- **No course carries an access rule** — 0 of 9 courses carry a price, entitlement, plan or access field, so a Starter customer opens a Business/Enterprise certification in full and cannot be refused or charged. `src/views/Portal.jsx:790-791`. Hit by: JD5.
- **The portal shows no progress and no check can be taken** — `grep -n "enrollment" src/views/Portal.jsx` → 0, and the module quiz draws as a non-interactive `<div>`; a customer can never finish the course whose certificate it offers. `src/views/Portal.jsx:3809-3819`. Hit by: JD5.
- **Nobody outside can enrol** — `addTo('enrollments', …)` occurs exactly once, behind an internal manager's assign action. `src/views/Learning.jsx:970`. Hit by: JD5.
- **The seeded due dates contradict the rule the code applies** — the assign path derives `dueAt` as NOW + `curriculum.targetDays`, and two seeded enrolments run 41 and 31 days against targetDays 21. `src/views/Learning.jsx:968`. Hit by: JD5.
- **No service item sells a plan change** — `svc-cat-customer` holds exactly four items and none of them moves an organization between plans. `src/store/seed/servicecatalog.js:173`. Hit by: JD5.
- **The archived atom is invisible to every lens** — the drafts lens matches `status === 'draft'` only, so the single archived atom is reachable only through the status filter. `src/views/Knowledge.jsx:61`. Hit by: JD6.
- **Retire, supersede and merge do not exist** — `archived` hides the atom from readers and does nothing else: no successor pointer, no reference check, no repointing. `src/views/Knowledge.jsx:822-827`. Hit by: JD6.
- **No content record can hold a comment** — a reviewer cannot comment on a slide, a learner cannot ask a question on a lesson, and a customer's reply to a help article has no record type and no queue. `src/store/schema.js:49`. Hit by: JD6.
- **The Workspace has no content lens** — an atom's owner has no way to receive a decision about the atom he owns. `src/views/Workspace.jsx:80-85`. Hit by: JD6.
- **The only removal path deletes and dangles** — `removeFrom` is a bare array filter, every one of the 31 atoms is referenced, and the confirm dialog names the count and proceeds. `src/store/store.js:168`. Hit by: JD6.
- **A missing atom renders as a grey row rather than blocking** — the course silently loses the atom's minutes from every computed total and prints "Missing atom". `src/views/Learning.jsx:271`. Hit by: JD6.
- **0 of the 6 shared DS components exist** — `NodeCard`, `ReadinessStrip`, `AttachDrawer`, `DeltaPanel`, `SelectionBar` and `TraceRail` are assumed by every screen in this cluster; the only `NodeCard` in `src/` is a private portal drill tile. `src/views/Portal.jsx:2078`. Hit by: JD1, JD2, JD3, JD5, JD6.

---

## What this cluster asks the build for

### Exists today — do not rebuild it

- `node.knowledgeIds[]` and `module.lessonIds[]` as the two reference indexes. 218 and 47 references, 0 dangling, gated at `test/smoke.js:216`.
- `enrollment.courseId` / `enrollment.id` as the Workspace↔Library round trip (`src/views/Workspace.jsx:783`, `:506`, `:709`). The only fully working cross-module join in this cluster.
- `atom.check[]` rendered as the lesson's knowledge check (`src/views/Learning.jsx:2626`). One authoring, every surface.
- `course.lessonPrereqs` as the enforced prerequisite mechanism (`src/views/Learning.jsx:231`).
- `createAndLink` as the birth-with-an-address shape (`src/views/Catalog.jsx:310-345`) — the address write already exists; it is on the wrong screen.
- `derived dueAt` = NOW + `curriculum.targetDays` (`src/views/Learning.jsx:968`). The rule is implemented; the seed disagrees with it.
- The guide carousel as shipped (`src/views/Portal.jsx:3239` and the comment at `:3000-3001`) — settled, not to be redesigned. New capability goes below it.
- The portal's deliberate drops — view count, objective, "also a lesson in" (`src/views/Portal.jsx:692-696`). Correct behaviour, not a defect.

### Specced but not built

- **Coverage, ordered by demand** — `docs/design/specs/2026-08-23-library.md#1`. Needs `node.ownerId` (W12.2), `node.coverageDecision`, and the readiness strip at category tier (W12.3). Blocked on the class tier for its breadcrumb (W12.1). [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **The atom being written** — `docs/design/specs/2026-08-23-library.md#2`. Needs the address block on the atom's own node card, so an author who starts in the Library can place their own work.
- **Promote a version, read the delta** — `docs/design/specs/2026-08-23-library.md#3`. Needs `atom.version`, an `in_review` state (`src/ds/tokens.js:256-258` has three, not four), a reviewer derived from the node owner, and `DeltaPanel`.
- **Compose from the catalog** — `docs/design/specs/2026-08-23-library.md#4`. Needs the placement object (`module.lessons[]` with `role` and `framing`) and an `AttachDrawer` scoped by catalog address, with a status filter and a permanent create row. W9.5 in `plan.md:145` moves `prerequisiteIds` onto the placement; this is the same change.
- **The atom's afterlife** — `docs/design/specs/2026-08-23-library.md#5`. Needs `comments[]` on a content record, `atom.supersededById`/`retiredAt`, a reference-repointing verb, and a delete that is greyed until references reach 0.
- **One access rule** — `docs/design/specs/2026-08-23-library.md#6`. Needs `course.access`, reusing `price`/`recurringPrice`/`recurrence` from `src/store/schema.js:185-187`, plus a fifth item under `svc-cat-customer` that sells a plan change.
- **The six shared DS components** — `plan.md:198-201` (W12.7), `docs/archive/decisions-2026-08-16-to-2026-08-27.md:609`. Every screen above assumes `NodeCard`, `ReadinessStrip`, `AttachDrawer`, `DeltaPanel`, `SelectionBar` and `TraceRail`. 0 of 6 exist.

### Not yet designed

- **The learner's placement page.** Reviewer 1's "the learner is never drawn" holds against the 42 specs. In code what exists is worse than nothing-yet-built: a `<Modal size="modalXl">` player with no framing slot (`src/views/Learning.jsx:2681`). The screen needs the placement's framing above the atom in reference voice, the same atom's other framing visible muted, the knowledge check, progress, and what gets recorded.
- **The Reception and Access lenses on the Library**, and the moderation lens on the Workspace. Named in specs 5 and 6 as lens positions; neither the lens set nor the record behind them exists.
- **`LessonRecord`** (`plan.md:144`, W9.3). Not a screen — a record. Until it exists, reception is fiction and the deflection→training join has no event.
- **The instrumented reception column.** "Assisted resolution", not "deflection"; and it must refuse to launder `views` and `helpfulYes` until a code path writes them.
- **A reply surface for a customer's comment on a help article.** Cluster H owns the reply composer; this cluster establishes that the record it would write — a comment on a content object — does not exist in any typedef.
