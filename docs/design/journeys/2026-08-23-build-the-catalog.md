# Journeys — E, Build the catalog

*Cluster E (letter `JE`), authored 2026-08-23 against the seed at HEAD. Six journeys, one of them a
TRIPLE. Every count in this file was either taken verbatim from
`scratchpad/measure/00-reconciled.md` or re-derived here with the command recorded in
[Reproduction](#reproduction); every `file:line` was opened with `sed -n 'Np'` before it was written
down. No file in `src/`, `test/`, `plan.md`, `docs/decisions.md` or `docs/worklog.md` was touched.* **Superseded on these points — noted 2026-11-28. Everything else stands as written on 2026-08-23/24, and no count in this file has been re-measured.** (1) findings that a record in a modal is a defect "against the settled records-are-pages rule": that rule was superseded on 2026-08-25 — a record is a pop-up card (`CLAUDE.md`, "The record is a pop-up card. Never a three-panel page."; `docs/decisions.md` 2026-08-25 and 2026-11-27). (2) findings that the `class` and `category` tiers do not exist: `plan.md` W12.1 was withdrawn on 2026-11-27 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). Each such finding carries a note beginning "Superseded on this point". A `SCREEN` line that cites a screen spec cites it as written; the specs now carry their own notes.

**Module vocabulary.** This file uses the post-E12 eleven-module set (contract §3). Two mappings
matter here. **Products** is `src/views/Catalog.jsx` + `src/views/Forms.jsx` +
`src/views/ServiceCatalog.jsx` — one module, three shipped views, so a step that moves from a catalog
node to its intake stays inside Products and is *not* a hand-off. **Library** and **Studio** are both
`src/views/Knowledge.jsx`; the discriminator used throughout is the sub-route — `navigate('knowledge',
null, id)` (`src/views/Catalog.jsx:1197`) is the reader side and therefore Library, while
`navigate('knowledge', 'drafts', id)` (`src/views/Catalog.jsx:347`) is the author side and therefore
Studio. That is the split W12.6 formalises.

**Spelling.** Per W12.8 this file writes *center*. The seeded form is named `Employee Help Centre`
(`src/store/seed/forms.js:611`) and 94 lines across `src/` still spell it that way; the record is
quoted as it stands and the prose is not.

---

## What this cluster proves

This cluster proves the **build** side of the substrate: that a person can own a branch of the
catalog, close a dead end on it without copying anything, bind its intake to a destination, declare
what it hands over, and publish it to exactly one audience. Six joins come back **works**, and they
are the good news — `item.knowledgeIds` resolves for 218 references across 127 items and
`item.subformIds` for 199 catalog attachment points across 174 items with zero dangling;
`createAndLink` (`src/views/Catalog.jsx:310`) writes a new atom as a **top-level draft** and patches
only its id onto the item (`:345`), so Rule 0 is honoured in shipped code and the attach sheet says so
on screen — *"Attaching creates a reference. Nothing is copied."* (`src/views/Catalog.jsx:1513`); and
`form.productIds` scopes every one of the six product roots to at least one published form.
**Everything that fails, fails at the authoring end rather than the data end.**

What the cluster expects to find, and does find: the desk has **no owner** — `node.ownerId` is read at
`src/views/Catalog.jsx:929` and carried by **0 of 267** nodes, so the chip gated at `:947` has never
rendered. The backlog has **no field to be ordered by** — an item carries no demand count and a dead
end has no intake to borrow one from, so the only computable proxy is sibling demand. **Two of the
five tiers** the settled address depends on do not exist in data. **Two of the four provisioning
target kinds** — the customer-entitlement one and the curriculum one, precisely the external and the
learner kinds — have no `fulfils.kind` value and no reader. And publishing has **no version record
anywhere** in the seed or the schema, so "promote v5, refusing it never takes v4 down" cannot be
expressed at all.

The TRIPLE (JE5) is carried on one draft atom, `kb-webhook-setup`. The same external contact is
**denied** it on the help drill (`src/views/Portal.jsx:672` filters it out) and **served it in full**
one tab away in the Academy (`src/views/Portal.jsx:798` applies no filter, and `:791` gates on the
course rather than the atom). One record, one person, two surfaces, opposite verdicts. The single join
this cluster cannot make at all is **catalog → learning**: courses reference atoms and never
addresses — `grep -c "cat-" src/store/seed/learning.js` → **0** — so "publish a branch for a learner"
has no record to carry it.

---

## Coverage

Modules this cluster ENTERS and LEAVES. A journey **leaves** a module when a later step of the same
journey is in a different module. Crossings made without an in-page navigation edge are counted and
then reported as findings — see the note under the table.

| Module | ENTERED by | LEFT by | To |
|---|---|---|---|
| `Products` | JE1, JE2, JE3, JE4, JE5, JE6 | JE1, JE2, JE3, JE4, JE5, JE6 | Business Rules (JE1, JE3) · Library (JE2) · Studio (JE2, JE6) · Assets (JE4) · Portal (JE2, JE5, JE6) |
| `Portal` | JE2, JE3, JE5, JE6 | JE3, JE5 | Workspace (JE3) · Library (JE5) |
| `Library` | JE2, JE5 | JE2, JE5 | Products (JE2) · Studio (JE5) |
| `Studio` | JE2, JE5, JE6 | JE2, JE5, JE6 | Products (JE2, JE5, JE6) |
| `Business Rules` | JE1, JE3 | JE1, JE3 | Products (JE1) · Portal (JE3) |
| `Assets` | JE4 | JE4 | Products (JE4) |
| `Workspace` | JE3 | — | *entered and never left — JE3 stops at the record; cluster A owns the runtime* |
| `Problems` | — | — | not this cluster's lane (B) |
| `Changes` | — | — | not this cluster's lane (B) |
| `Projects` | — | — | not this cluster's lane (G) |
| `Automations` | — | — | not this cluster's lane (F) |

**The Products ⇄ Business Rules crossings in JE1 and JE3 have no navigation edge in either
direction.** `Catalog.jsx`, `Forms.jsx` and `ServiceCatalog.jsx` make **12** `navigate(` calls between
them — 1 to `catalog`, 1 to `forms` and 2 to `knowledge` from Catalog, 5 to `forms` and 3 to `portal`
from Forms, and **0** from ServiceCatalog — and none targets `rules`. The only edge between the two
modules in the whole repo is inbound and sits inside an EmptyState
(`src/views/BusinessRules.jsx:800`). Both journeys cross the boundary carried by a real record
(`subform.routing.queueId`, 38 of 38 resolving) and both carry a BREAKS line for the absent edge. Per
contract §3, a boundary a record crosses but a person cannot is a finding, not a gap in the work.

---

### JE1 — Take ownership of the Applications & Software desk and rank its 23 gaps by the demand around them

```
JOURNEY: Own a branch of the catalog and turn its gaps into an ordered backlog
PERSONA: Emma Williams · IT Manager · IT · role agent · jobFunction it-support · loc-chi ·
         manager usr-admin (`usr-emma`, src/store/seed/people.js:27). Seeded owner of
         form-employee-help, form-technology, sf-report-signin, sf-email-problem,
         sf-request-access, sf-laptop-repair and kb-install-software.
TRIGGER: The pre-publish check on /help returns "2 problems block publishing" and names 47 items
         that offer neither an article nor a request form. Alex Rivera (usr-admin, Service
         Operations Lead) asks Emma to own the worst branch — Applications & Software, 23 of the
         44 authored dead ends — and come back with an order of work.

STEP 1
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#01-class
  DOES     "Open the Technology desk — the four products I actually run."
  SYSTEM   Resolves the class node and its products, then derives the readiness five for the class
           tier from the union of its products' items.
  SEES     Six products at depth 0 and nothing above them: Devices & Hardware, Applications &
           Software, Microsoft 365, Network & Security, Workplace & Facilities, Northwind
           Storefront.
  BREAKS   There is no Technology desk. `const CHILD_TYPE = { product: 'subcategory', subcategory:
           'item' };` is a 1:1 map from product to subcategory to item — three tiers, no `class`
           and no `category`, and the node key union across all 267 nodes
           (`audience, children, copyOf, description, fulfillment, id, knowledgeIds, name, popular,
           subformIds, type`) has no `classId` either. Emma cannot select "the four products I run"
           as one thing, so the branch she is being given ownership of is not a record.
           `src/views/Catalog.jsx:49`. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]

STEP 2
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#02-tree
  DOES     "Open Applications & Software and tell me how bad it is."
  SYSTEM   Walks the subtree and derives the readiness five for a product tier — items, dead ends,
           audience not set, no intake, no article — computed, never stored.
  SEES     57 items · 23 dead ends · 1 audience not set · 26 no intake · 27 no article. Beside it,
           for comparison: Devices & Hardware 32/0/2/0/11 · Microsoft 365 40/15/13/15/21 · Network
           & Security 46/5/21/5/26 · Workplace & Facilities 22/1/0/6/9 · Northwind Storefront
           29/0/0/0/5.
  BREAKS   Three of the five counts have nowhere to live. The shipped filter bar offers Audience,
           Content and Linked assets only; "dead end" exists as `Content → Has neither` and there
           is no Readiness filter, no Owner filter and no Class filter, so the strip cannot be a
           row of switches. `src/views/Catalog.jsx:458-484`. And Band 1's center track is empty on
           the one module the design record puts a class lens in: `ModuleHeader` accepts a `nav`
           prop documented as "the view control — a LensBar, SubTabs or ViewSwitcher"
           (`src/ds/header.jsx:63`, the prop itself at `:67`) and Catalog passes icon, module,
           accent, title, subtitle, primary and filterBar and no `nav`.
           `src/views/Catalog.jsx:489`.

STEP 3
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#02-tree
  DOES     "Put my name on it, so the 23 gaps have somebody to chase."
  SYSTEM   Would write `node.ownerId = 'usr-emma'` on `cat-p-applications` and render it as
           inherited on every child that does not set one locally.
  SEES     The owner chip does not appear. The Stat row shows subcategories, items, knowledge
           atoms, request forms and items-with-no-knowledge, and stops.
  BREAKS   The desk has no owner. The reader exists — `const owner = (directory || []).find(p =>
           p.id === node.ownerId);` — and the chip beside it is gated on the result, so it has
           never rendered for any node: 0 of 267 catalog nodes carry `ownerId`. Emma cannot record
           that she owns this branch, and no blocker on it can be addressed to anybody.
           `src/views/Catalog.jsx:929` (the read) and `:947` (the gated chip). *Correction to
           `plan.md` W12.2, which cites `Catalog.jsx:930` — line 930 is blank.*

STEP 4
  MODULE   Products
  SCREEN   NONE — "The desk backlog", the ranked gap list for one branch
  DOES     "Order the nine subcategories by how much traffic runs past the gaps, not by name."
  SYSTEM   For each subcategory, collects the distinct `subformIds` on its items and sums
           `subform.submissions30d` over them. The gap itself contributes nothing — this is
           deliberately the demand around the gap.
  SEES     Line-of-business apps 7 items / 2 dead / 248 a month · Browsers & web apps 7 / 5 / 224 ·
           Salesforce & CRM 7 / 4 / 211 · Slack & Zoom 7 / 5 / 211 · Developer tooling 7 / 0 / 194 ·
           Licences & renewals 7 / 0 / 96 · Adobe Creative Cloud 8 / 6 / 88 · Install & updates
           6 / 0 / 76 · Not listed 1 / 1 / 0.
  BREAKS   The field the rule names does not exist on the row being ordered. `submissions30d` lives
           on the intake (38 of 38 carry it, totalling 1,396 a month) and on the form, never on a
           catalog item — the node key union has no `submissions30d`. A dead end has no intake by
           definition, so its own demand is 0 by construction and every one of the 44 sorts equal.
           No ticket names any of the 44 either. Emma is ordering by a proxy she computed by hand.
           `src/store/seed/catalog.js:97` (`cat-i-crm-save`, a representative dead-end record:
           id, type, name, description, audience — and nothing else).

HAND-OFF  Products → Business Rules, carried by `item.subformIds[]` → `subform.id` →
          `subform.routing.queueId` → `queue.id`. 38 of 38 intakes carry a queue; 0 dangling; 0
          unrouted. This is the only chain in the seed that connects a catalog branch to the desk
          that would absorb its work.

STEP 5
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#1. Desk Readiness
  DOES     "Before I promise Alex an order, check the desks these gaps would land on can take it."
  SYSTEM   Resolves the queues named by the branch's intakes and reads their membership.
  SEES     IT Support, 3 members — and the eight highest-demand intakes in the product, all owned:
           sf-storefront-bug 212/mo (Lisa Park) · sf-report-signin 148 (Emma) · sf-email-problem 91
           (Emma) · sf-expense-approval 84 (Michael Garcia) · sf-software-request 76 (James Brown) ·
           sf-billing-question 68 (Michael Garcia) · sf-request-access 63 (Emma) · sf-new-hardware
           58 (James Brown).
  BREAKS   Emma had to leave through the sidebar. `grep -n "navigate('rules'" src/views/Catalog.jsx
           src/views/Forms.jsx src/views/ServiceCatalog.jsx` → 0; the twelve `navigate(` calls
           those three views make target `catalog`, `forms`, `knowledge` and `portal` only, and
           ServiceCatalog makes none. The only Products ⇄ Business Rules edge in the repo is
           inbound and lives inside an EmptyState, so it renders only when there is no catalog to
           show. `src/views/BusinessRules.jsx:800`.

HAND-OFF  Business Rules → Products, carried by `queue.id` back onto the rows Emma is ranking.
          The record resolves; the edge does not exist in this direction either.

STEP 6
  MODULE   Products
  SCREEN   NONE — "The desk backlog", second visit
  DOES     "Take the top three rows myself and hand Adobe Creative Cloud to whoever runs it."
  SYSTEM   Would write an owner on each ranked row and address each gap to that person.
  SEES     Adobe Creative Cloud at the top on density — 6 dead ends of 8 items, the worst in the
           catalog — and nowhere to put a name.
  BREAKS   Same absent field as STEP 3, and here it is what stops the journey finishing: with
           `node.ownerId` on 0 of 267 nodes there is no addressee for a gap, no inherited owner to
           fall back on, and no record of the ordering itself — the node key union has no `order`
           and no `status`. Emma's backlog exists on her screen and nowhere else. Contrast
           `mdl-lat7440`, an asset MODEL, which carries `managedById: 'usr-emma'`
           (`src/store/seed/assets.js`): a model has an owner and a desk does not.
           `src/views/Catalog.jsx:929`.

ENDS      Emma can say out loud which nine subcategories are worst and in what order, and can
          prove it from intake volume. Nothing on any record says she owns the branch, nothing
          stores the order, and reloading the page loses all of it. She knows it worked only
          because she wrote it down somewhere else.
```

---

### JE2 — Close a named dead end on the item itself: pick the atom that exists, create the intake that does not

```
JOURNEY: Turn one dead end into a leaf that answers, without copying anything
PERSONA: Emma Williams · IT Manager · IT · role agent · jobFunction it-support · loc-chi
         (`usr-emma`). She is the seeded owner of `kb-install-software`, the atom the picker
         will prove.
TRIGGER: JE1's ordered backlog puts Adobe Creative Cloud at the top on gap density — 6 dead ends of
         8 items. Emma opens the first row, `cat-i-cc-crash`.

STEP 1
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#02-tree
  DOES     "Open 'Photoshop or Illustrator crashes on launch' and see what it offers today."
  SYSTEM   Resolves the node and its two reference lists; both are absent.
  SEES     `Applications & Software › Adobe Creative Cloud › Photoshop or Illustrator crashes on
           launch`. Description: "The splash screen appears and the app closes before a document
           ever opens." Knowledge panel: "No knowledge attached". Request forms: "No request form
           on this item". Audience Internal.
  BREAKS   The breadcrumb is the address and it is two crumbs deep where the settled address is
           five. Every breadcrumb in all 42 screen specs opens with a class name — the spec for
           this very screen renders `Commercial › Northwind Storefront › Integrations & API ›
           Webhooks not arriving` — and neither `class` nor `category` exists as a node type.
           `src/views/Catalog.jsx:49`; the record itself at `src/store/seed/catalog.js:104`. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]

STEP 2
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#03-attach
  DOES     "Attach existing — show me what is already written that answers this."
  SYSTEM   Opens the attach sheet over the whole `knowledge` collection. Each row carries the
           atom's status pill and a chip naming up to one course that already teaches it.
  SEES     31 rows. `Software licensing policy` — Published. `Adobe Creative Cloud will not
           activate` — Archived, with an "Endpoint support" course chip. `Create and rotate API
           keys` — Published. The footer reads, verbatim, "Attaching creates a reference. Nothing
           is copied."
  BREAKS   The pool is unfiltered: `const pool = (isKnowledge ? knowledge : subforms) || [];`
           offers all 31 atoms on an Internal item, including the 6 that are `audience: 'external'`
           and the one that is `status: 'archived'`. Attaching `kb-api-keys` here would produce
           exactly the shape of `cat-i-crm-sync` — an item that reads as answered in Emma's tree
           and is a blank card on `/help`, because `src/views/Portal.jsx:672` drops an external
           atom on an internal form. The picker lets an author manufacture a runtime dead end.
           `src/views/Catalog.jsx:1482`. The spec's drawer scopes it — "Internal · 6 external
           atoms hidden" (`docs/design/specs/2026-08-23-catalog.md:327`) — and the shipped sheet
           does not.

STEP 3
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#03-attach
  DOES     "'Install approved software from Self-Service' sounds close. Where else is it used?"
  SYSTEM   Renders the row's reuse evidence: a status pill and one course chip.
  SEES     Published · one course chip reading "Endpoint support: laptops, displays and licences".
  BREAKS   The row shows the course and hides the catalog. `kb-install-software` sits on **9**
           catalog items, **1** service item (`svc-software-licence`) and **1** course module
           (`crs-it-endpoints › Day one`) — the fact that makes attaching it obviously safe — and
           the picker prints none of the eleven. The spec's drawer footer prints it verbatim,
           "`kb-install-software · referenced by 10 items, 1 course`"
           (`docs/design/specs/2026-08-23-catalog.md:329`). Worse, no row opens the record: the
           whole tile is one `onToggle` button, so Emma is asked to judge an atom she cannot read.
           `src/views/Catalog.jsx:1566`.

HAND-OFF  Products → Library, carried by `item.knowledgeIds[]` → `knowledge.id`. Live edge:
          `onClick={() => !missing && navigate('knowledge', null, id)}`
          (`src/views/Catalog.jsx:1197`) — available only after the reference is written.

STEP 4
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#5. The atom's afterlife
  DOES     "Attach it, then open it and actually read it."
  SYSTEM   `patchNode(itemId, (n) => ({ knowledgeIds: [...(n.knowledgeIds || []), id] }))` — the
           id is appended and the atom is untouched. Nothing is nested and nothing is copied.
  SEES     The atom: *Install approved software from Self-Service*, guide, published, internal,
           owner Emma Williams, 4 minutes, 4 slides — and its Reuse panel listing all 9 catalog
           items by full address, plus the course. It is about Self-Service installs. It does not
           answer a crash.
  BREAKS   nothing. This is the cluster's cleanest proof of Rule 0 in shipped code: one id, eleven
           placements, zero copies, and the reverse index renders the placements as addresses.
           `src/views/Catalog.jsx:345`.

HAND-OFF  Library → Products, carried by `node.id` on the ReusePanel row —
          `go: () => navigate('catalog', 'node', node.id)` (`src/views/Knowledge.jsx:720`), with a
          source comment at `:718-719` documenting why the id must go in the third segment.

STEP 5
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#03-attach
  DOES     "Detach it. Nothing written answers this. Create a new guide — 'Creative Cloud crashes
           on launch: what to try first'."
  SYSTEM   `createAndLink` mints `kb-<uid>` as a TOP-LEVEL record in the `knowledge` collection with
           `status: 'draft'`, `audience: item.audience || 'internal'`, `ownerId: currentUser.id`,
           one starter slide — then patches only the id onto the item.
  SEES     Nothing on this screen. The item is gone and Emma is in Studio's drafts list.
  BREAKS   Create does not sit beside choose; it leaves the screen. `navigate('knowledge',
           'drafts', id)` fires the moment the title is accepted, and the intake path does the same
           at `:368`. The spec is explicit that "Creating inserts a `Draft` row above **without
           leaving the screen**" (`docs/design/specs/2026-08-23-catalog.md:328`). Emma loses the
           item she was standing on, and with it the other five Creative Cloud dead ends she came
           to close. `src/views/Catalog.jsx:347`.

HAND-OFF  Products → Studio, carried by the new `knowledge.id` in the third route segment
          (`#/knowledge/drafts/<id>`).

STEP 6
  MODULE   Studio
  SCREEN   docs/design/specs/2026-08-23-library.md#2. The atom being written
  DOES     "Write the first screen and save."
  SYSTEM   Writes the slide onto the atom. The atom stays `draft`, so `publishedAtom()` is false
           for it everywhere.
  SEES     The draft, owner Emma Williams, one slide, and a Reuse panel with exactly one catalog
           row — `Applications & Software › Adobe Creative Cloud › Photoshop or Illustrator crashes
           on launch`.
  BREAKS   The item now reads as answered in the author's tree and is still a blank card to a
           requester: `src/views/Portal.jsx:672` filters on `publishedAtom(k)` first, and a draft
           never passes it. Emma's readiness strip drops from 23 dead ends to 22 while `/help`
           still shows 47. Nothing on either screen names the difference.
           `src/views/Portal.jsx:182`.

HAND-OFF  Studio → Products, carried by `node.id` on the ReusePanel row
          (`src/views/Knowledge.jsx:720`) — the one live way back to the item.

STEP 7
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#03-attach
  DOES     "Now give it a way to raise a ticket. Create new request form: 'Creative Cloud app
           crashes'."
  SYSTEM   `addTo('subforms', { id, name, description: '', audience: item.audience || 'internal',
           routing: {}, fields: [], submitLabel: 'Submit request', confirmation: '', ownerId,
           updatedAt, submissions30d: 0, enabled: true })`, then patches `subformIds`.
  SEES     Back on the item a moment later: the Request forms panel with an amber banner reading
           "One form has no routing rule — Tickets land in General."
  BREAKS   `routing: {}` and no `raises` key are written on create, so Emma's new intake is the
           only unrouted one in the entire product — 38 of 38 seeded intakes carry
           `routing.queueId` and 0 are unrouted. It renders the amber "Unrouted → General" chip on
           the portal card that nothing else in the seed can trip, and the receipt flags
           `fellBack: !routed`. `src/views/Catalog.jsx:357` (and the identical omission in
           `src/views/Forms.jsx:353`); the banner at `src/views/Catalog.jsx:1128`; the chip at
           `src/views/Portal.jsx:2757`; the receipt flag at `src/views/Portal.jsx:1011`, rendered
           at `:3484`.

STEP 8
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     "Set the queue to IT Support and say this raises an incident, not a request."
  SYSTEM   The Delivery panel writes `routing.queueId` and `approvalPolicyId`. There is no third
           control.
  SEES     Two selects — Destination queue and Approval policy — and a blue banner: "Submissions
           open a ticket in IT Support."
  BREAKS   Every ticket from Emma's new intake will be labelled "Incident" and she cannot change
           it. `grep -c "raises\|fulfils" src/views/Forms.jsx` → **0**: there is no control for
           either field anywhere in the module, and `createSubform`/`createAndLink` never write
           `raises`, so `raisesOf()` falls through to `ticket.serviceItemId ? 'service_request' :
           'incident'` — and a portal ticket has no service item. For a crash that happens to be
           right by luck; for the next intake Emma builds it will not be.
           `src/views/Forms.jsx:1120-1162` (the two-field Delivery panel);
           `src/views/Workspace.jsx:388` (the fall-through).

HAND-OFF  Products → Portal, carried by `item.subformIds[]` → `subform.id` and by `form.slug`
          → `r.sub` (`src/views/Portal.jsx:534`).

STEP 9
  MODULE   Portal
  SCREEN   docs/design/specs/2026-08-23-catalog.md#06-publish (the preview column)
  DOES     "Preview it as a requester before I tell anyone it is done."
  SYSTEM   `navigate('portal', null, null, { subform: subform.id })` builds
           `#/portal?subform=sf-…`; `buildHref` keeps the query (`src/lib/router.js:60-63`) and
           `read()` parses it into `route.params` (`src/lib/router.js:29`).
  SEES     The Employee Help Center home page. Not her intake.
  BREAKS   `grep -rn "\.params\b" src/views/ src/components/` → **0**. No view in the product reads
           `route.params`; the Portal resolves a form from `r.sub` only. Emma always lands on
           `published[0]`, with nothing on screen to say the preview failed. Previewing an external
           form or the unpublished `form-partner-portal` opens the internal employee portal just
           the same. `src/views/Forms.jsx:927`.

STEP 10
  MODULE   Portal
  SCREEN   NONE — "the help drill leaf card". Screen 15 is "A class is a desk, not a folder", a Products screen; no portal surface is drawn in the 20
  DOES     "Fine — drill to it by hand. Applications & Software › Adobe Creative Cloud › Fonts
           missing from a document. Then Applications & Software › Not listed › Not listed."
  SYSTEM   Walks `frameNode.node.children` and renders the leaf. For a leaf where no atom and no
           intake survives `publishedAtom` + `audienceMatch`, it renders one banner and stops.
  SEES     A blue banner reading "No request form attached". No body, no next step, no control but
           Back. The same card, twice: once for a font problem and once at the end of the branch a
           person reached precisely because nothing else fitted.
  BREAKS   47 of the 197 items reachable on `/help` end here — Applications & Software 26 ·
           Microsoft 365 15 · Network & Security 5 · Workplace & Facilities 1 — and **13** of the
           47 are "Not listed", including `cat-i-apps-not-listed`
           (`src/store/seed/catalog.js:151`), the last stop in the whole Applications & Software
           branch. The string is authoring vocabulary shown to an end user, and it reports a state
           rather than offering the person a way forward. `src/views/Portal.jsx:2697`.

ENDS      One of the six Creative Cloud dead ends now has a draft guide and an intake routed to IT
          Support. Emma knows it worked because the item's two panels are no longer empty and the
          Request forms banner has gone. She also knows it is not finished: the guide is a draft,
          so a requester still sees nothing, and the readiness strip says 22 where the portal says
          46.
```

---

### JE3 — Bind one intake to a destination and watch what a single submission actually becomes

```
JOURNEY: Prove where a submission goes, and find out whether the rule that should redirect it runs
PERSONA: Alex Rivera · Service Operations Lead · Operations · role admin · jobFunction service-ops ·
         loc-chi · no manager (`usr-admin`, src/store/seed/people.js:26 — also `CURRENT_USER`).
TRIGGER: Devon Okafor reports that Storefront bugs keep arriving in Customer Support when the
         production-down ones should be paging Engineering Escalations. Alex opens the intake to
         see which of the two is telling the truth.

STEP 1
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     "Open 'Report a Storefront bug' — the busiest intake we have."
  SYSTEM   Resolves the subform and its queue.
  SEES     `sf-storefront-bug`: External, 8 fields, owner Lisa Park, "Report the bug", 212
           submissions in the last 30 days — the highest of the 38.
  BREAKS   The screen never says where the intake is attached. The spec's ROW B reads "Attached in
           15 places · 15 catalog items, 0 service items · 212 submissions in 30 days" and expands
           to the fifteen full addresses
           (`docs/design/specs/2026-08-23-catalog.md:393-409`); `grep -n "Attached\|places"
           src/views/Forms.jsx` → **0 hits**. Alex is about to change routing for 15 addresses
           under Northwind Storefront and the record does not tell him there are fifteen. Separately
           this record renders with `PageHeader`, not `ModuleHeader` — two competing headers ship
           and nothing marks either deprecated. `src/views/Forms.jsx:919`.

STEP 2
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     "Show me the five delivery dimensions: queue, assignee, SLA, approval, and what it
           raises."
  SYSTEM   Reads `subform.routing.queueId` → `queue-support`, and `subform.approvalPolicyId` →
           absent.
  SEES     Two selects. Destination queue: Customer Support. Approval policy: — No approval —. A
           blue banner: "Submissions open a ticket in Customer Support."
  BREAKS   Two of the five dimensions have no field at all and two more have no control.
           `routing`'s key union across all 38 intakes is exactly one key, `queueId` — 0 of 38
           carry a default assignee and 0 of 38 carry an SLA policy. `raises` and `fulfils` are
           present on the record and `grep -c "raises\|fulfils" src/views/Forms.jsx` → **0**, so
           Alex can read "Incident" on a ticket and cannot author it. The Delivery panel edits two
           fifths of delivery. `src/store/seed/forms.js:50` (a representative `routing: { queueId:
           Q.IT }` with no sibling keys); `src/views/Forms.jsx:1120`.

HAND-OFF  Products → Business Rules, carried by `subform.routing.queueId` → `queue.id`, and by
          `subform.approvalPolicyId` → `approvalPolicy.id`. 38 of 38 and 17 of 38 resolve, 0
          dangling. The destination is declared everywhere; what is missing is an executor.

STEP 3
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#3. The Configuration Card
  DOES     "Which rules touch this queue?"
  SYSTEM   Filters the 12 rules on actions naming `queue-support` or `queue-engineering`.
  SEES     Customer Support, 4 members — Lisa Park, Devon Okafor, Nadia Haddad, Sam Whitfield. And
           `rule-production-down`, "Production down means urgent, no exceptions": on_create,
           enabled, match ANY over four rows, five actions, one of which is `assign_queue
           queue-engineering`.
  BREAKS   Alex arrived by the sidebar. There is no Products → Business Rules edge; see the
           coverage note. `src/views/BusinessRules.jsx:800`.

STEP 4
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Paste Devon's actual title into the tester and run it."
  SYSTEM   `runRules(rules, sample, event)` evaluates the condition tree with
           `src/lib/conditions.js` and returns an `explain()` trace.
  SEES     ANY OF — true. Title contains "production down" ✓ · Title contains "outage" ✗ · Title
           contains "cannot check out" ✓ · Description contains "store is down" ✓. THEN: set
           priority urgent · assign queue Engineering Escalations · add label possible-incident ·
           create task "Open an incident bridge and post a status page update" → Priya Raman · run
           automation SLA breach escalation sweep.
  BREAKS   The rule Alex is watching has never touched a record. `runRules` has exactly one caller
           in the product — the tester's own `useMemo` against a hand-built sample — and the three
           paths that create tickets (`src/views/Portal.jsx:922`,
           `src/views/Workspace.jsx:2222`, `src/views/Workspace.jsx:2316`) never call it. Replayed
           over the 23 seeded tickets, **9 match** at least one enabled `on_create` rule: 2 would
           change queue, 3 priority, 3 would gain a label, and 1 approval / 2 tasks / 9
           notifications / 1 automation run would exist that do not.
           `src/views/BusinessRules.jsx:1879` (the sole call site; `runRules` is defined at `:204`).

STEP 5
  MODULE   Business Rules
  SCREEN   docs/design/specs/2026-08-23-config.md#4. Replay
  DOES     "Two rules can set a queue. Which one wins? Reorder them."
  SYSTEM   Would read `rule.order` and write a new position.
  SEES     A rule list in seed-file order, with no handle and no position column.
  BREAKS   A rule's key set is `id, name, description, enabled, trigger, conditions, actions` —
           `order` is undefined on all 12, so which `assign_queue` wins is array position in a
           source file, with no control and no record. Compounding it: the trigger mix is
           **on_create 9 · scheduled 2 · on_status_change 1**, 11 enabled — and `grep -rn
           "setInterval" src/` → **0**, so `rule-sla-at-risk` and `rule-auto-close-resolved` cannot
           fire even in principle. (`plan.md:163`'s "All 12 rules … are `trigger: 'on_create'`" is
           false; do not carry it.) `src/store/seed/rules.js:124` (the first rule record).

HAND-OFF  Business Rules → Portal, carried by the intake's own `routing.queueId` at submit:
          `const wantedQueueId = svc?.fulfilmentQueueId || intake.routing?.queueId || null;`
          (`src/views/Portal.jsx:883`). The destination Alex just read is the one the submission
          uses, and no rule runs between them.

STEP 6
  MODULE   Portal
  SCREEN   NONE — "the help drill leaf card" (`/support`). Screen 15 is "A class is a desk, not a folder", a Products screen; no portal surface is drawn in the 20
  DOES     "Submit one for real as Dana Whitmore. Title it 'Storefront production down — customers
           cannot check out'."
  SYSTEM   Derives priority from the answers (`derivePriority(answers)`), takes the queue from the
           intake, evaluates the approval policy for real (none attached here), and writes the
           ticket with `catalogItemId`, `serviceItemId`, `formId`, `subformId`, `answers`,
           `contactId` + `orgId` + `isExternal`, and `slaPolicyId: null`.
  SEES     A receipt naming Customer Support.
  BREAKS   Two of the three derivations do not happen. Priority IS derived
           (`src/views/Portal.jsx:897`) and approvals DO run for real
           (`src/views/Portal.jsx:931` onward — credit both). The queue is copied, not decided:
           the rule Alex watched match three of four conditions a minute ago did not run, so the
           ticket is in Customer Support and Devon is right. And no SLA is ever derived at intake —
           every portal ticket is written `slaPolicyId: null`, so the clock a policy would set is
           not set by the submission that starts it. `src/views/Portal.jsx:917`.

HAND-OFF  Portal → Workspace, carried by `ticket.queueId` + `ticket.subformId` +
          `ticket.catalogItemId` + `ticket.formId`, all four written at
          `src/views/Portal.jsx:906-908`. Cluster A owns the far side; this journey names the
          record and stops.

STEP 7
  MODULE   Workspace
  SCREEN   docs/design/specs/2026-08-23-workspace.md#1. Triage Bench
  DOES     "Find it on the bench and read what it became."
  SYSTEM   Derives the type from `subform.raises` and the clock from `slaFor()`.
  SEES     The ticket in Customer Support, type Incident, priority as derived from the answers —
           and no clock, because `slaPolicyId` is null.
  BREAKS   The label "possible-incident", the urgent priority, the incident-bridge task addressed
           to Priya Raman and the escalation automation all exist in the rule and none of them
           exists on the record. `rule-production-down` is the one thing in the seed that would
           ever assign Priya Raman work, and she is directory-only, not in `AGENTS`
           (`src/store/seed/people.js:77`) — a task from a rule that never runs, to a person who is
           not an agent. `src/views/BusinessRules.jsx:1879`.

ENDS      Alex can prove on the tester that the ticket should be in Engineering Escalations and can
          point at the record showing it is in Customer Support. He knows the binding worked
          because the receipt named the queue he set; he knows the rule did not, because the label
          the rule adds is absent from the ticket.
```

---

### JE4 — Declare what an item hands over, at two grains and four target kinds

```
JOURNEY: Make the shelf visible on the item before the request is offered, not after
PERSONA: James Brown · Procurement Specialist · Operations · role agent · jobFunction procurement ·
         loc-chi · manager usr-admin (`usr-james`, src/store/seed/people.js:28). Seeded owner of
         sf-new-hardware, sf-software-request and sf-license-renewal, and the `managedById` on
         lic-ms365-e3.
TRIGGER: "Laptop needs replacing" takes 58 requests a month through `sf-new-hardware`, which
         declares no target at all, while the near-identical service item `svc-new-laptop` declares
         `mdl-lat7440`. James opens the help item to make it say what it hands over.

STEP 1
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#05-assets
  DOES     "Open 'Laptop needs replacing'."
  SYSTEM   Resolves 2 atoms, 1 intake, and the item's own chips.
  SEES     `Devices & Hardware › Laptops & desktops › Laptop needs replacing`. Two atoms —
           `kb-laptop-setup`, `kb-approval-thresholds`. One intake — `sf-new-hardware`, routed to
           Procurement, approval `pol-spend-500`. Chips: Popular · "5-7 business days".
  BREAKS   Both chips are read-only. `popular` (26 flags across the catalog) and `fulfillment` (46
           strings) render as Chips with no editor anywhere — an author can only change them by
           editing the seed. `src/views/Catalog.jsx:873-874`.

STEP 2
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#05-assets
  DOES     "Which real units does this item already reach?"
  SYSTEM   Filters `ASSETS` on `catalogItemIds.includes(item.id)`.
  SEES     18 rows. Each one reads `ast-lt-0163`, `ast-lt-0164`, `ast-lt-0184`, … on the title
           line and `NW-LT-0163`, `NW-LT-0184`, … underneath. No model name, no status the eye can
           scan, nothing clickable.
  BREAKS   The rows are inert and unlabelled. `AssetRow` is a plain `<div>` with no `onClick` —
           unlike `KnowledgeRow` at `src/views/Catalog.jsx:1194`, which navigates — and it titles
           each row `labelOf(asset, asset.id)` while **0 of 52** assets carry `title`, `name` or
           `label`, so the fallback is the internal id. The same defect makes all 14 rows under
           `cat-i-software-req` read `lic-figma`, `lic-ms365-e3`, … `src/views/Catalog.jsx:1273`
           and `:1277`.

STEP 3
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#05-assets
  DOES     "Say on the item that this hands over a Dell Latitude 7440."
  SYSTEM   Would write `node.assetModelIds` on the item and render the model's live supply beside
           it.
  SEES     A panel whose only copy is "Links are edited on the asset record, in the Assets module."
  BREAKS   The node cannot declare anything. The catalog node key union across all 267 nodes is
           `audience, children, copyOf, description, fulfillment, id, knowledgeIds, name, popular,
           subformIds, type` — there is no `assetModelIds` and no `licenceIds`. And the sentence
           sends James to a screen that cannot edit it either: the asset record renders
           `catalogItemIds` as a read-only `Facts` cell (`src/views/Assets.jsx:855`) and `grep -c
           "addTo(\|removeFrom(" src/views/Assets.jsx` → **0** — the whole module can create and
           delete nothing. `src/views/Catalog.jsx:1166`; the record shape at
           `src/store/seed/catalog.js:62`.

STEP 4
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#04-routing
  DOES     "Then put it on the intake — that is where the service catalog puts it."
  SYSTEM   Would write `subform.fulfils = { kind: 'hardware', modelId: 'mdl-lat7440' }`.
  SEES     The Delivery panel: Destination queue, Approval policy. Nothing else.
  BREAKS   `fulfils` is read at three sites and authored at none. `sf-new-hardware.fulfils` is
           `null` while its service-catalog twin `sf-svc-new-laptop` carries `{ kind: 'hardware',
           modelId: 'mdl-lat7440' }` — the same handover, declared on one intake and not the other,
           with no way to fix it from the product. `grep -c "raises\|fulfils"
           src/views/Forms.jsx` → **0**; read at `src/views/Workspace.jsx:2290` (`fulfilmentLabel`,
           which prints "Provisions Dell Latitude 7440" and provisions nothing).

STEP 5
  MODULE   Products
  SCREEN   NONE — "The provisioning panel", the four target kinds at two grains
  DOES     "There are four things we hand over: a unit, a seat, a plan entitlement for a customer,
           and a place on a course. Set the kind."
  SYSTEM   Would branch on `fulfils.kind` across all four.
  SEES     Two kinds. Nothing offers the other two.
  BREAKS   `fulfils.kind` is read at exactly three sites and both readers know only `'hardware'`
           and `'software'`. There is no `'entitlement'` kind — a customer's plan seats, with no
           `org` or `plan` reference from any intake — and no `'curriculum'` kind — a place on a
           course, with no `curriculumId` on any intake. **The two missing kinds are precisely the
           external-customer one and the learner one**, so the panel that is meant to serve three
           desks serves one. `src/views/ServiceCatalog.jsx:338` and `:342`;
           `src/views/Workspace.jsx:2293`.

HAND-OFF  Products → Assets, carried by `subform.fulfils.modelId` → `ASSET_MODELS[].id` and
          `subform.fulfils.licenceId` → `ASSETS[kind:'software'].id`. 10 references → 4 distinct
          models + 5 distinct licences, 0 dangling. **Partial**: it resolves, it prints a sentence,
          and it provisions nothing.

STEP 6
  MODULE   Assets
  SCREEN   docs/design/specs/2026-08-23-assets.md#1. The estate node card
  DOES     "Open the Latitude 7440 and tell me what is actually on the shelf."
  SYSTEM   Tallies `ASSETS.filter(kind==='hardware')` by `modelId` and `status`.
  SEES     Dell Latitude 7440 · managed by Emma Williams · cost $1,749 · warranty 36 months ·
           refresh 4 years · EOL 2027-12-31. Five units: 2 in stock at Bolingbrook Warehouse
           (NW-LT-0185 serial 8RM2PQ7, NW-LT-0186 serial 8RM2PQ9), 2 deployed, 1 in repair.
  BREAKS   The shelf James needs is reachable only for the four models an intake happens to name:
           **7 of 11 models and 9 of 14 licences are reachable from no intake at all**, and every
           hardware target in the seed sits on a *service* item, never on a help item. Only 4
           catalog items reach an asset through an intake — `cat-i-distribution-list`, `cat-i-mfa`,
           `cat-i-shared-mailbox-access`, `cat-i-missing-from-group` — and all four go via a
           licence. `src/views/ServiceCatalog.jsx:336`.

HAND-OFF  Assets → Products, carried by `asset.catalogItemIds[]` → item id. 52 of 52 assets carry
          it, resolving to 6 distinct items. **Partial**: no editor on either side.

STEP 7
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#05-assets
  DOES     "Check the reverse link is sane on the neighbouring item."
  SYSTEM   Reads `catalogItemIds` back onto the item.
  SEES     "Keyboard, mouse or headset not working" lists 20 assets: 4 iPhones, 4 monitors, 3 Dell
           PowerEdge R650 servers, 2 Cisco Catalyst 9300 switches, 3 Meraki access points, 2
           printers and 2 iPads.
  BREAKS   `const CI_DEVICE = ['cat-i-monitor', 'cat-i-desk-accessories'];` is applied verbatim to
           every non-laptop in the estate, so the desk-accessories item claims the data center.
           The link resolves perfectly and is semantically wrong for 11 records, and there is no
           editor on either side to correct it. `src/store/seed/assets.js:60`.

STEP 8
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#05-assets
  DOES     "Fine — the service item declares it properly. Open `svc-new-laptop` and stretch
           delivery to seven days."
  SYSTEM   `saveItem` rebuilds the record from a fixed key list and writes it back.
  SEES     Delivery days: 7. Saved. Nothing else on screen changes.
  BREAKS   The save silently deletes `grantsAccess`. `saveItem`'s key list omits it and `grep -c
           grantsAccess src/views/ServiceCatalog.jsx` → **0**, so there is no control for it
           either. Six items carry the flag and it is the only trigger for `pol-access-grant` on
           five of them — elevated access, building access, shared mailbox and role change all
           start shipping with no sign-off, and no string on the screen says so.
           `src/views/ServiceCatalog.jsx:533`.

ENDS      James can read "Provisions Dell Latitude 7440" on a service ticket and cannot author that
          sentence anywhere. The help item that takes 58 requests a month still declares nothing,
          and the one item he edited quietly lost its approval. He knows the estate half worked
          because the model card shows two units in Bolingbrook; he has no way to know the flag is
          gone.
```

---

### JE5 — TRIPLE — Publish a branch so the right audience can reach it, and only that audience

```
JOURNEY: Publish one branch to exactly one audience
TRIPLE: Reach the same written answer at the address that belongs to you
  INTERNAL  Emma Williams `usr-emma` · IT Manager · IT · agent · it-support · loc-chi ·
            address `Applications & Software › Developer tooling › Requests rate limited or
            throttled` (`cat-i-rate-limit`) on `form-employee-help` `/help` ·
            clock `sla-internal` — 4h first response / 40h resolution, business clock,
            `appliesTo: { kind: 'internal' }` · audience internal
  EXTERNAL  Cole Brennan `con-6` · Founder · Fernbrook Studios `org-fernbrook` · Starter · 12
            seats · no CSM · PST · customer since 2026-02-14 · healthScore `new` ·
            address `Northwind Storefront › Integrations & API › Orders not syncing to your
            system` (`cat-i-orders-not-syncing`) on `form-storefront-support` `/support` ·
            clock `sla-starter` — 8h first response / 72h resolution, business clock,
            `appliesTo: { kind: 'plan', plan: 'Starter' }` · audience external
  LEARNER   Cole Brennan `con-6`, the same person in the same session ·
            address `Storefront Administrator (Academy)` `cur-customer-admin` › `Storefront
            Administrator certification` `crs-customer-admin` › module `The integration surface`
            (`mod-ca-integrations`) · clock: no SLA at all — `curriculum.targetDays` 21 and
            `course.passingScore` 85 · audience external
  THE SPINE ATOM: `kb-webhook-setup` "Set up webhooks" — guide, **status draft**, audience
  external, owner Priya Raman `usr-priya`, 8 minutes, 5 slides. THREE catalog addresses
  (`cat-i-webhooks`, `cat-i-orders-not-syncing`, `cat-i-feature-request`) and TWO course modules
  (`crs-support-tooling/mod-st-dev`, internal; `crs-customer-admin/mod-ca-integrations`,
  external). **One id, five placements, zero copies.**
TRIGGER: Emma is about to add a product to a form's scope. Cole, five days into a Starter trial,
         is trying to find out why his orders are not reaching his ERP.

STEP 1
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#06-publish
  DOES     INTERNAL Emma reads what `/help` publishes: five products, 197 items. |
           EXTERNAL Cole opens `/support` with no sign-in and sees one product, 29 items. |
           LEARNER Cole opens the Academy tab on the same portal and sees courses.
  SYSTEM   Identical for the first two: `form.productIds[]` → catalog product root ids is the only
           record that scopes a branch to an audience, and all 5 forms carry it. What varies is
           the third: the Academy is not scoped by `productIds` at all — it is scoped by the
           COURSE's own `audience` and `status` (`c.audience === 'external' && c.status !==
           'draft'`), which is a different record with a different owner and no catalog reference.
  SEES     INTERNAL five products in scope, all resolving. | EXTERNAL one product, `cat-p-storefront`,
           29 items, 0 authored dead ends. | LEARNER two external courses — "Northwind Storefront:
           launch in a week" and "Storefront Administrator certification".
  BREAKS   Scope is one two-click edit from a leak, on all three legs' shared substrate. The root
           filter is `form.productIds.includes(n.id)` and calls `audienceMatch` **only when
           `productIds` is empty** — and all four published forms set it — so the root audience
           filter is bypassed on every real portal; then the drill renders
           `nodes={frameNode?.node.children || []}` with no filter at either the subcategory or the
           item level. Adding `cat-p-devices` to `form-storefront-support` publishes all **32**
           internal Devices & Hardware items — "Lost or stolen device", "Comms cabinet left open" —
           to Cole with no gate. `src/views/Portal.jsx:602` and `:1421`. The empty state promises
           exactly the filter that does not run: "This branch of the catalog has no published
           children for your audience." `src/views/Portal.jsx:2206`.

STEP 2
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#02-tree
  DOES     INTERNAL Emma opens the audience control on the branch. | EXTERNAL and LEARNER — not on
           this screen; Cole never sees an audience control.
  SYSTEM   The editor renders `node.audience || 'internal'` and the filter counts
           `node.audience || 'internal'`; the runtime returns `true` for a missing value.
  SEES     INTERNAL the Internal tab selected on all 37 items that carry no audience key, and a
           filter reporting 191 internal items when only 154 say so. Item audience across the
           catalog: internal 154 · external 28 · both 7 · **key absent 37**. Subcategories:
           internal 4 · external 5 · **key absent 26 of 35**.
  BREAKS   A missing audience is Internal to the author and everyone to the runtime, and nothing
           reconciles them. `value={node.audience || 'internal'}` (`src/views/Catalog.jsx:869`)
           with the filter agreeing at `:440` and `:459`, against `if (!recordAudience) return
           true;` (`src/views/Portal.jsx:178`). `grep -c audience test/smoke.js` → **0**: nothing
           in 842 assertions guards it. Separately the control calls External "Customers", against
           the settled rule that *customer* is derived from a purchase and never a field —
           `external: { value: 'external', label: 'Customers', … }`,
           `src/views/Catalog.jsx:53`. **Breaks the INTERNAL leg's tooling and the EXTERNAL leg's
           safety; the LEARNER leg is untouched because it does not read the field.**

HAND-OFF  Products → Portal, carried by `form.productIds[]` → product root ids, and by
          `form.slug` → `r.sub` (`src/views/Portal.jsx:534`).

STEP 3
  MODULE   Portal
  SCREEN   NONE — "the help drill leaf card". Screen 15 is "A class is a desk, not a folder", a Products screen; no portal surface is drawn in the 20
  DOES     INTERNAL Emma drills `/help` to "Requests rate limited or throttled". |
           EXTERNAL Cole drills `/support` to "Orders not syncing to your system". |
           LEARNER Cole reads the module list on "Storefront Administrator certification".
  SYSTEM   Identical badge on the first two: `help: (node.knowledgeIds || []).length`. What varies
           is what opens: the leaf panel filters by `publishedAtom(k) && audienceMatch(k.audience,
           form.audience)` and the module list filters by nothing.
  SEES     INTERNAL "1 answer" on the card; the panel opens empty. |
           EXTERNAL "2 answers" on the card; the panel opens empty. |
           LEARNER four modules, seven lessons, "Set up webhooks · 8 min" listed in full.
  BREAKS   The badge counts references, not answers. On `/help` **22** items overstate and **7**
           promise something and deliver nothing; on `/support` **10** overstate and **3** deliver
           nothing. `cat-i-rate-limit`'s only atom is `kb-api-keys`, published but `audience:
           'external'`, dropped on an internal form; `cat-i-orders-not-syncing`'s two atoms are
           both draft. `src/views/Portal.jsx:170`. *(`00-reconciled.md` defect #32 states 14/4 for
           the external portal; re-derived here as **10/3** — see Reproduction. The internal half,
           22/7, reproduces exactly.)*

STEP 4
  MODULE   Portal
  SCREEN   NONE — "the help drill leaf card". Screen 15 is "A class is a desk, not a folder", a Products screen; no portal surface is drawn in the 20
  DOES     INTERNAL Emma raises the gap as a backlog row. |
           EXTERNAL Cole looks for the webhook guide the badge promised. |
           LEARNER Cole opens "Set up webhooks" from the module list.
  SYSTEM   Same atom id, `kb-webhook-setup`, resolved by two different code paths in the same file.
           The help path runs `.filter(k => publishedAtom(k) && audienceMatch(k.audience,
           form?.audience))`. The Academy path runs `const lesson = lessonId ? byKb.get(lessonId)
           || null : null;` and renders every id in `module.lessonIds`.
  SEES     INTERNAL a dead end with a note. |
           EXTERNAL nothing. The card is blank and there is no webhook guide anywhere on
           `/support`. |
           LEARNER the whole guide — five slides, eight minutes — including the answer to the
           question he came with.
  BREAKS   **This is the finding, and it hits exactly two of the three legs, in opposite
           directions.** `src/views/Portal.jsx:672` denies Cole the atom on the help drill because
           it is a draft. `src/views/Portal.jsx:798` serves him the same atom in full one tab away,
           applying neither `publishedAtom` nor `audienceMatch`, because `:791` gates the Academy
           on the COURSE's status rather than the lesson's. He is not even enrolled: his only
           enrolment is `enr-cole-launch` on `crs-customer-onboarding`, status `enrolled`
           (`src/store/seed/learning.js:1147`), and `grep -n "enrollment" src/views/Portal.jsx`
           → **0 matches**, so nothing checks. One record, one person, two surfaces, opposite
           verdicts.

STEP 5
  MODULE   Portal
  SCREEN   NONE — "the Academy course page". Screen 18 is "Delivery" (five routing dimensions); no portal surface is drawn in the 20
  DOES     LEARNER Cole finishes the module and looks for the knowledge check. |
           INTERNAL and EXTERNAL — nothing on this screen.
  SYSTEM   Renders `m.quiz` as a non-interactive `<div>` advertising the question count and the
           pass mark. No enrolment is read and none is written.
  SEES     LEARNER "2 questions · pass at 80%", and no way to answer them. The page looks the same
           to Dana Whitmore, who is 4 of 7 lessons through the same course.
  BREAKS   The learner leg cannot be completed on the surface that offers the certificate.
           `crs-customer-admin` sets `passingScore: 85` and `certificate: true`, and the portal has
           no progress, no attempt and no quiz. `src/views/Portal.jsx:3809-3820`.

HAND-OFF  Portal → Library, carried by `item.knowledgeIds[]` → `knowledge.id` — the same id Emma
          sees on the item and Cole read as a lesson.

STEP 6
  MODULE   Library
  SCREEN   docs/design/specs/2026-08-23-library.md#5. The atom's afterlife
  DOES     INTERNAL Emma opens `kb-webhook-setup` to find out why it is invisible on two of its
           three surfaces.
  SYSTEM   Resolves the atom and builds the reuse index across catalog, courses and curricula.
  SEES     Draft · External · owner Priya Raman · guide · 8 minutes · 5 slides. Three catalog
           addresses and two course modules — one internal course, one external. One id, five
           placements, zero copies.
  BREAKS   The reuse index is blind to the service catalog: `buildReuseIndex(catalog, courses,
           curricula)` is never passed `s.serviceItems`, so 17 service items carrying 24 knowledge
           references appear in no ReusePanel and in no delete-cascade note. For this atom the
           count happens to be right; for `kb-install-software` it is 9 where it should be 10.
           `src/views/Knowledge.jsx:664` (the delete confirm that names the count and strips
           nothing).

HAND-OFF  Library → Studio, carried by `atom.ownerId` → `usr-priya`. This resolves.

STEP 7
  MODULE   Studio
  SCREEN   docs/design/specs/2026-08-23-library.md#3. Promote a version, read the delta
  DOES     INTERNAL Emma addresses the blocker to the atom's owner: "Priya — publish this and two
           addresses light up."
  SYSTEM   Publishing would flip `status` to `published`, which is the single condition
           `publishedAtom` tests.
  SEES     Priya Raman · Engineer · Product · loc-aus · manager Jennifer Lopez.
  BREAKS   The blocker is addressed to somebody who is not an agent. `usr-priya` carries no `role`
           key and is absent from `AGENTS`; she is directory-only
           (`src/store/seed/people.js:77`). And publishing fixes only one leg: the EXTERNAL leg
           gains the guide, the LEARNER leg gains nothing because it never checked, and the
           INTERNAL leg gains nothing because `kb-webhook-setup` is `audience: 'external'` and
           `cat-i-rate-limit` sits on an internal form.

HAND-OFF  Studio → Products, carried by `node.id` on the ReusePanel row
          (`src/views/Knowledge.jsx:720`).

STEP 8
  MODULE   Products
  SCREEN   NONE — "The branch's learner placement"
  DOES     INTERNAL Emma tries to publish the branch to the learner surface as well: "Storefront ›
           Integrations & API is what this certification teaches. Say so."
  SYSTEM   Would write `course.catalogNodeIds[]`, or better an `addressId` on the placement beside
           `module.lessonIds`, so the branch and the curriculum name each other.
  SEES     Nothing. There is no field, no panel and no screen.
  BREAKS   The learner leg has no address to publish. `grep -c "cat-" src/store/seed/learning.js`
           → **0**: nothing in learning references a catalog node, in either direction. The course
           key union is `audience, certificate, certificateName, id, jobFunction, lessonPrereqs,
           modules, ownerId, passingScore, sequencing, status, summary, title, updatedAt, version`
           — no catalog reference of any kind. The branch Emma publishes and the curriculum Cole is
           enrolled on share exactly one thing, the atom id, and it crosses by accident rather than
           by design. `src/store/seed/learning.js:665` (the `crs-customer-admin` record).

ENDS      Three legs, three verdicts, one record. INTERNAL: Emma's item still promises one answer
          and opens none, and she can see why. EXTERNAL: Cole's card says "2 answers" and opens
          zero — he knows it failed because the panel is empty. LEARNER: the same Cole has already
          read the whole guide in the Academy tab, with no enrolment and no gate, and nothing on
          either surface tells either of them these were the same document.
```

---

### JE6 — Publish v5 of the Employee Help Center as a delta, and follow it into the portal

```
JOURNEY: Promote a version of a portal form and see what a stranger gains
PERSONA: Emma Williams · IT Manager · IT · role agent · jobFunction it-support · loc-chi
         (`usr-emma`), the seeded `ownerId` of `form-employee-help`.
TRIGGER: JE1–JE4 have changed the branch. Emma opens the publish gate on `/help` to promote the
         draft, and the gate returns two blockers.

STEP 1
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#06-publish
  DOES     "Run the pre-publish check on the Employee Help Center."
  SYSTEM   THE GATE — the same five readiness counts, carrying verbs and an owner, computed over
           the form's scope after `publishedAtom` and `audienceMatch` run.
  SEES     **Blocks publishing (2)** — "47 items offer no article and no request form" with the
           per-root values Applications & Software 26 · Microsoft 365 15 · Network & Security 5 ·
           Workplace & Facilities 1; and "13 of those 47 are 'Not listed' leaves".
           **Publishes with (4)** — 37 items have no audience set (Microsoft 365 13 · Network &
           Security 21 · Devices & Hardware 2 · Applications & Software 1); 101 items have no
           published article; 3 referenced articles are still draft; 3 items offer only an External
           intake on an Internal form. **Clear (5)** — 14 request forms reachable and all routed
           (IT Support, Procurement, Facilities, Finance, People Ops); 4 approval policies fire on
           submission (Spend over $500, Privileged access grant, New hire onboarding, Offboarding
           clearance); no other form uses `/help`; 5 products in scope all resolve; owner Emma
           Williams, IT Manager.
  BREAKS   Nothing in the shipped form editor computes a blocker at all. The only pre-publish
           signal is an amber banner reading "This form is a draft. It will not appear in the
           portal." — which reports the form's own state and says nothing about its scope. The
           47 items, the 13 escape hatches, the 37 undeclared audiences and the 3 draft atoms are
           all derivable today and none of them is derived. `src/views/Forms.jsx:739`.
           *Two numbers here are different and both true, and this file never blurs them:* **44**
           is the count of authored dead ends in the seed (no `knowledgeIds` AND no `subformIds`) —
           roots 23/15/5/1, "Not listed" 12 — and it is what Products' own readiness strip
           computes. **47** is the count a person hits on `/help` after the two runtime filters run
           — roots 26/15/5/1, "Not listed" 13 — and it is the gate's number. The three extra are
           `cat-i-crm-sync`, `cat-i-rate-limit` and `cat-i-dev-tooling-not-listed`, whose only
           surviving content is `kb-api-keys` or `sf-integration-help`, both `audience: 'external'`
           and both dropped on an internal form. `src/views/Portal.jsx:672` and `:680`.

STEP 2
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#06-publish
  DOES     "What does promoting this replace, and who is standing in it right now?"
  SYSTEM   Would read `form.version` and the prior published version to compute the exposure line
           and the delta.
  SEES     A modal with a name field, three toggles and a Toggle in the footer reading "Published
           to the portal".
  BREAKS   There is no version record, so publishing cannot be a delta. The `form` key union
           across all 5 records is `audience, description, headline, id, name, ownerId, productIds,
           published, requireSignIn, showKnowledge, slug, subhead, submissions30d, updatedAt` — no
           `version`, no `versions[]`, no draft; `grep -n version src/store/schema.js` → **0**; and
           the only versioned record in the whole seed outside licence edition strings is a course.
           "Promote v5, refusing it never takes v4 down" has no record on either side. Publishing
           is a boolean flip on the live record, in a modal footer — and a record rendered as a
           modal, against the settled records-are-pages rule. `src/views/Forms.jsx:627` (the
           Toggle) inside the `<Modal>` opened at `:617`; the record at
           `src/store/seed/forms.js:610`. [Superseded on this point — noted 2026-11-28. "Records are pages, not modals" stopped being the rule on 2026-08-25; a record opening as a pop-up card is now the rule (CLAUDE.md, "The record is a pop-up card. Never a three-panel page."). The modal is not a defect on that ground; anything else reported here stands on its own.]

HAND-OFF  Products → Studio, carried by `atom.ownerId`. Three draft atoms in scope, three
          different owners, each of them reachable. This crossing WORKS and it is the cluster's
          best example of a blocker addressed to somebody.

STEP 3
  MODULE   Studio
  SCREEN   docs/design/specs/2026-08-23-library.md#3. Promote a version, read the delta
  DOES     "Clear blocker B3 — chase the three draft articles."
  SYSTEM   Resolves each atom's `ownerId` and its placement count inside this form's scope.
  SEES     `kb-import-catalog` "Import your product catalog" — owner Nadia Haddad, 1 placement in
           scope (`cat-i-test-data`). `kb-email-signature` "Set the standard email signature" —
           owner David Wong, **11 placements in scope**. `kb-closing-well` "Closing a ticket well"
           — owner Lisa Park, 1 placement (`cat-i-customer-comms`). None of the three is Emma.
  BREAKS   The gate counts drafts and misses archives. A fourth atom in scope,
           `kb-adobe-activation` "Adobe Creative Cloud will not activate", is `status: 'archived'`
           with **3** placements under Applications & Software, and `publishedAtom` drops archived
           and draft alike (`return !!k && k.status !== 'draft' && k.status !== 'archived';`), so
           those three items are dark for exactly the same reason and appear on no blocker row.
           `src/views/Portal.jsx:182`.

HAND-OFF  Studio → Products, carried by `node.id` on the ReusePanel row
          (`src/views/Knowledge.jsx:720`).

STEP 4
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#06-publish
  DOES     "Now address the two big ones — 47 dead ends and 37 undeclared audiences — to whoever
           owns those branches."
  SYSTEM   Would read `node.ownerId` on each affected product and address the row to that person.
  SEES     Two rows with no addressee and no "Assign" control.
  BREAKS   Three of the six check rows can be routed to a person and three cannot. The three that
           can are keyed on `atom.ownerId`, `subform.ownerId` and `form.ownerId`, all of which are
           populated; the three that cannot are keyed on `node.ownerId`, which is read at
           `src/views/Catalog.jsx:929` and carried by **0 of 267** nodes. The two biggest blockers
           in the gate are exactly the two that have no owner.

STEP 5
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#06-publish
  DOES     "While the gate is open, add a required field to the Storefront bug intake — it keeps
           arriving without a store URL."
  SYSTEM   `const patch = (p) => patchIn('subforms', subform.id, { ...p, updatedAt: nowISO() });`
           — every keystroke writes to the live store.
  SEES     The field appears in the builder's own preview immediately.
  BREAKS   The subform Builder has no draft, so the field is live before anything is published.
           `sf-storefront-bug` carries **212 submissions in 30 days**, the highest in the seed;
           the next real submission gets Emma's half-finished required field, and the publish gate
           she is standing in has no say in it. `src/views/Forms.jsx:871`.

STEP 6
  MODULE   Products
  SCREEN   docs/design/specs/2026-08-23-catalog.md#06-publish (the preview column)
  DOES     "Preview in portal — show me `/help` as a stranger sees it."
  SYSTEM   `navigate('portal', null, null, { form: form.id })` → `#/portal?form=form-employee-help`.
           `buildHref` keeps the query (`src/lib/router.js:60-63`) and `read()` parses it into
           `route.params` (`src/lib/router.js:29`).
  SEES     The Employee Help Center. Which is, this once, accidentally the right form.
  BREAKS   `grep -rn "\.params\b" src/views/ src/components/` → **0**. The Portal reads `r.sub`
           only (`src/views/Portal.jsx:533`), so Emma always lands on `published[0]`. On `/help`
           that is right by coincidence; previewing `form-storefront-support` opens the internal
           employee portal, and the one unpublished form, `form-partner-portal`, cannot be
           previewed at all — with nothing on screen to say the preview failed.
           `src/views/Forms.jsx:527`.

HAND-OFF  Products → Portal, carried by `form.slug` / `form.id` → `r.sub`
          (`src/views/Portal.jsx:534`). The slug path works; the param path does not.

STEP 7
  MODULE   Portal
  SCREEN   NONE — "the help drill leaf card". Screen 15 is "A class is a desk, not a folder", a Products screen; no portal surface is drawn in the 20
  DOES     "Walk the branch I just changed, as a requester."
  SYSTEM   Resolves the portal identity — hard-coded to `usr-sarah`, Sarah Johnson, Senior
           Marketing Manager, Marketing, loc-nyc — and walks the children unfiltered.
  SEES     Applications & Software › Salesforce & CRM, and four blank cards in a row: "Cannot save
           a record" · "Report or dashboard shows the wrong numbers" · "Salesforce slow or timing
           out" · "Not listed". Then Adobe Creative Cloud, where "Photoshop or Illustrator crashes
           on launch" now offers an intake and "Fonts missing from a document" is still blank.
  BREAKS   The card a requester actually hits says one line in authoring vocabulary: `<Banner
           accent="blue" icon={Info} title="No request form attached" />`, with no body, no next
           step and no way forward but Back. 47 of the 197 reachable items end here, and
           `test/smoke.js` — 842 assertions — checks none of it.
           `src/views/Portal.jsx:2697`.

STEP 8
  MODULE   Portal
  SCREEN   NONE — "the help drill leaf card". Screen 15 is "A class is a desk, not a folder", a Products screen; no portal surface is drawn in the 20
  DOES     "Go back to the form and fix the next one."
  SYSTEM   Looks for an exit to Products.
  SEES     No control. The only in-page exits offered are into the agent workspace.
  BREAKS   The Portal's single `navigate('forms')` sits inside the "Nothing published yet" empty
           state, which four published forms make unrenderable — it is a dead exit by construction.
           `src/views/Portal.jsx:1072`. Its live exits go the other way: the receipt offers one
           click into the internal agent workspace, and it is offered regardless of whether the
           requester is an external contact. `src/views/Portal.jsx:2605`.

ENDS      The form is published by flipping a Toggle in a modal footer. There is no v5, there is no
          v4, and nothing anywhere renders what a stranger gains. Emma knows the publish worked
          because the amber "This form is a draft" banner is gone. She knows the branch is not
          fixed because `/help` shows the same run of blank cards it showed an hour ago, minus the
          one JE2 closed.
```

---

## Joins

### Joins that work

| From → To | The record that carries it | Evidence |
|---|---|---|
| Products → Library | `item.knowledgeIds[]` → `knowledge.id` — 127 items, **218** references, 31 distinct atoms, **0 dangling**; the row navigates | `src/views/Catalog.jsx:1197` |
| Library → Products | `node.id` on the ReusePanel row — the same reference read backwards, with a source comment explaining why the id must go in segment 3 | `src/views/Knowledge.jsx:720` |
| Products → Studio | a new `knowledge.id`: `createAndLink` writes a **top-level draft** into the `knowledge` collection and patches only the id onto the item. Rule 0 honoured in shipped code — nothing nested, nothing copied — and the attach sheet says so on screen | `src/views/Catalog.jsx:310`, the patch at `:345`, the copy at `:1513` |
| Products → Products (catalog → intake) | `item.subformIds[]` → `subform.id` — 174 items, **199** catalog attachment points, 0 dangling; plus `serviceItem.subformId` 23/23, giving **222** attachment points across 38 intakes | `src/views/Catalog.jsx:366` |
| Products → Business Rules | `subform.routing.queueId` → `queue.id` — **38 of 38** intakes routed, 0 unrouted, 0 dangling. The destination is declared everywhere; what is missing is an executor, not a destination | `src/store/seed/forms.js:50` |
| Products → Business Rules | `subform.approvalPolicyId` → `approvalPolicy.id` (17/38) and `serviceItem.approvalPolicyId` (15/23). **This one fires for real at submit** — a subform attaches a policy whose conditions decide, a service item declares one and naming it is the condition | `src/views/Portal.jsx:931` |
| Products → Portal | `form.slug` / `form.id` → `r.sub` resolves a form on load, so `#/portal/help` works | `src/views/Portal.jsx:534` |
| Products → Portal | `form.productIds[]` → catalog product root ids — all 5 forms carry it, all 6 roots covered by a published form. **Partial**: it scopes by product and never by audience, and no filter runs below the root | `src/views/Portal.jsx:602` |
| Products → Assets | `subform.fulfils.modelId` → `ASSET_MODELS[].id`, `subform.fulfils.licenceId` → `ASSETS[kind:'software'].id` — 10 refs → 4 models + 5 licences, 0 dangling. **Partial**: resolves, prints "Provisions Dell Latitude 7440", provisions nothing | `src/views/Workspace.jsx:2290` |
| Assets → Products | `asset.catalogItemIds[]` → item id — 52 of 52 assets, resolving to 6 distinct items. **Partial**: no editor on either side, rows inert, and `CI_DEVICE` applies the same two items to every non-laptop | `src/views/Assets.jsx:855`, `src/store/seed/assets.js:60` |
| Portal → Workspace | `ticket.queueId` + `ticket.subformId` + `ticket.catalogItemId` + `ticket.formId`, all four written at submit | `src/views/Portal.jsx:906-908` |

### Joins that are missing

| From → To | What the field would be called, and where it would live | Evidence it is absent |
|---|---|---|
| Products → Products | the **`class` tier** — `node.type === 'class'` / `node.classId`. `CHILD_TYPE` is a 1:1 map and the node key union has no `classId`. Would live in `src/store/seed/catalog.js` and `CHILD_TYPE` [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.] | `src/views/Catalog.jsx:49` |
| Products → Products | the **`category` tier** — the middle tier of the five-part address. 0 nodes of type `category` exist; the tier the address calls Category is the tier the code calls subcategory, and the tier the address calls Subcategory has no representation at all | `src/views/Catalog.jsx:49` |
| Products → People (directory) | **`node.ownerId`** — the desk's owner. The reader exists and the chip is gated on it; 0 of 267 nodes carry the field, so it has never rendered and no blocker can be addressed to anyone. Would live on the node in `src/store/seed/catalog.js` | `src/views/Catalog.jsx:929` |
| Products → Workspace | **per-item demand** — `item.submissions30d`, or a derived count of tickets by `catalogItemId`. Neither exists; a dead end's demand is 0 by construction and no ticket names any of the 44 | `src/store/seed/catalog.js:97` |
| Products → Products | **a version** — `form.version`, a `formVersions` collection, or `node.version`. `grep -n version src/store/schema.js` → 0; the only versioned record in the seed is a course. Publishing is a boolean flip on the live record | `src/views/Forms.jsx:627` |
| Products → Business Rules | **a navigation edge.** Catalog, Forms and ServiceCatalog make 12 `navigate(` calls between them and none targets `rules`; ServiceCatalog makes zero. The only edge in the repo is inbound and inside an EmptyState | `src/views/BusinessRules.jsx:800` |
| Products → Business Rules | **`subform.slaPolicyId`** — the third of the five delivery dimensions. 0 of 38 intakes carry it, and every portal ticket is written `slaPolicyId: null` | `src/views/Portal.jsx:917` |
| Products → Workspace | **`subform.routing.assigneeId`** — the second delivery dimension. `routing`'s key union across all 38 intakes is exactly one key, `queueId` | `src/store/seed/forms.js:50` |
| Products → Assets | **`fulfils.kind === 'entitlement'`** — the customer-plan-seats target kind. Only `'hardware'` and `'software'` are read anywhere in `src/`; no intake references an `org` or a `plan` | `src/views/ServiceCatalog.jsx:338` |
| Products → Library | **`fulfils.kind === 'curriculum'`** — the place-on-a-course target kind, the learner half of the provisioning panel. No such kind, no `curriculumId` on any intake | `src/views/ServiceCatalog.jsx:342` |
| Products → Library | **a catalog address on a course or a placement** — `course.catalogNodeIds[]`, or an `addressId` beside `module.lessonIds`. `grep -c "cat-" src/store/seed/learning.js` → **0**. Without it, publishing a branch cannot be expressed to a learner; only the atom id crosses | `src/store/seed/learning.js:665` |
| Products → Business Rules | **`rule.order`** — which rule wins when two set the same queue. Undefined on all 12; the key set is `id, name, description, enabled, trigger, conditions, actions` | `src/store/seed/rules.js:124` |
| Products → Portal | **`route.params`** — `form.id` / `subform.id` passed as a query param by both "Preview in portal" buttons. `buildHref` keeps it, `read()` parses it, and no view in `src/` reads it | `src/lib/router.js:29` |
| Portal → Products | **the return edge** from the published portal to the branch that published it. The only `navigate('forms')` in `Portal.jsx` sits inside an empty state four published forms make unreachable | `src/views/Portal.jsx:1072` |

---

## BREAKS in this cluster

Every BREAKS line above, deduplicated, each with the line that was opened and the journeys that hit
it.

- **No owner on a catalog node** — Emma cannot record that she owns a branch, so the two biggest
  publish blockers have no addressee and the gap list cannot be assigned. The reader exists and the
  chip beside it has never rendered: 0 of 267 nodes carry `ownerId`. `src/views/Catalog.jsx:929`.
  Hit by: JE1, JE6.
- **The class tier does not exist** — Emma opens "the Technology desk" and finds six products at
  depth 0 with nothing above them; the branch she is given ownership of is not a record.
  `src/views/Catalog.jsx:49`. Hit by: JE1, JE2. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **The category tier does not exist** — every breadcrumb in all 42 specs is five crumbs and the
  deepest address the product can render is three, so the node card's address is not the address the
  design record specifies. `src/views/Catalog.jsx:49`. Hit by: JE1, JE2. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **No demand field to order a backlog by** — the field the rule names does not exist on the row
  being ordered; `submissions30d` lives on the intake and the form, never on a catalog item, and a
  dead end has no intake, so all 44 sort equal. `src/store/seed/catalog.js:97`. Hit by: JE1.
- **Products has no view control** — Band 1's center track is empty on the one module the design
  record puts a class lens in; `ModuleHeader` accepts `nav` and Catalog never passes it.
  `src/views/Catalog.jsx:489`. Hit by: JE1.
- **The readiness strip has no switches** — the filter bar offers Audience, Content and Linked
  assets only; three of the five readiness counts have no filter to become, and there is no Owner
  filter and no Class filter. `src/views/Catalog.jsx:458`. Hit by: JE1.
- **No navigation edge from Products to Business Rules** — Emma and Alex both leave through the
  sidebar; the only edge in the repo is inbound and inside an EmptyState.
  `src/views/BusinessRules.jsx:800`. Hit by: JE1, JE3.
- **The attach picker is unfiltered by audience and status** — an internal item is offered all 31
  atoms including 6 external-only ones and 1 archived, so an author can attach a reference that
  reads as answered in the tree and is a blank card at runtime.
  `src/views/Catalog.jsx:1482`. Hit by: JE2.
- **The picker hides the catalog reuse it is asking you to trust** — the row shows a status pill and
  one course chip and never the 9 catalog placements, and no row opens the record.
  `src/views/Catalog.jsx:1566`. Hit by: JE2.
- **Create leaves the screen** — the moment Emma names a new atom or intake, the item she was
  standing on is gone and she is in another module's list; the spec says the draft row is inserted
  without leaving. `src/views/Catalog.jsx:347`. Hit by: JE2.
- **A new intake is created unrouted and without `raises`** — Emma's is the only unrouted intake in
  a product where 38 of 38 seeded ones are routed, so it trips the amber "Unrouted → General" chip
  and every ticket it raises is labelled "Incident". `src/views/Catalog.jsx:357`. Hit by: JE2.
- **`raises` and `fulfils` are read everywhere and authored nowhere** — the Delivery panel edits two
  of the five delivery dimensions; `grep -c "raises\|fulfils" src/views/Forms.jsx` → 0.
  `src/views/Forms.jsx:1120`. Hit by: JE2, JE3, JE4.
- **The dead-end card says one line in authoring vocabulary** — 47 of the 197 items reachable on
  `/help` end in a blue banner reading "No request form attached", with no body, no next step and no
  way forward but Back. `src/views/Portal.jsx:2697`. Hit by: JE2, JE6.
- **Portal preview params are never read** — both "Preview in portal" buttons land on
  `published[0]` with nothing on screen to say the preview failed, and a draft form cannot be
  previewed at all. `src/views/Forms.jsx:527` (and `:927`); `src/lib/router.js:29`. Hit by: JE2, JE6.
- **A subform's attachment points are never shown** — Alex changes routing for 15 addresses under
  Northwind Storefront and the record does not tell him there are fifteen; `grep -n "Attached\|
  places" src/views/Forms.jsx` → 0. `src/views/Forms.jsx:919`. Hit by: JE3.
- **Two of the five delivery dimensions have no field** — `routing`'s key union across all 38
  intakes is exactly `queueId`; 0 carry a default assignee and 0 carry an SLA policy.
  `src/store/seed/forms.js:50`. Hit by: JE3.
- **No business rule ever runs on a real submission** — `runRules` has exactly one caller, the
  tester's own `useMemo`; replayed over the 23 seeded tickets 9 match, and 2 queue changes, 3
  priority changes, 3 labels, 1 approval, 2 tasks, 9 notifications and 1 automation run are missing
  from the records. `src/views/BusinessRules.jsx:1879`. Hit by: JE3.
- **Rules have no order** — which `assign_queue` wins is array position in a source file, with no
  control and no record; `order` is undefined on all 12. `src/store/seed/rules.js:124`. Hit by: JE3.
- **Scheduled rules can never fire** — `grep -rn "setInterval" src/` → 0, so the 2 `scheduled` rules
  have no tick and the SLA-at-risk sweep never runs. `src/store/seed/rules.js:124`. Hit by: JE3.
- **No SLA is derived at intake** — every portal ticket is written `slaPolicyId: null`, so the clock
  a delivery policy would set is not set by the submission that starts it.
  `src/views/Portal.jsx:917`. Hit by: JE3.
- **`popular` and `fulfillment` are read-only** — 26 flags and 46 strings render as chips with no
  editor anywhere. `src/views/Catalog.jsx:873`. Hit by: JE4.
- **Linked-asset rows are inert and unlabelled** — `AssetRow` has no `onClick` and titles each row
  with the asset id, because 0 of 52 assets carry `title`, `name` or `label`.
  `src/views/Catalog.jsx:1273`. Hit by: JE4.
- **A catalog node cannot declare what it provisions** — the node key union has no `assetModelIds`
  and no `licenceIds`, and the copy sends the author to a screen that renders the field read-only
  and can create and delete nothing. `src/views/Catalog.jsx:1166`; `src/views/Assets.jsx:855`.
  Hit by: JE4.
- **Two of the four provisioning target kinds do not exist** — only `'hardware'` and `'software'`
  are read anywhere in `src/`; there is no `'entitlement'` kind and no `'curriculum'` kind, which
  are precisely the external-customer one and the learner one.
  `src/views/ServiceCatalog.jsx:338`. Hit by: JE4.
- **`CI_DEVICE` is applied to every non-laptop** — "Keyboard, mouse or headset not working" lists
  three data-center servers, two switches, three access points and two printers.
  `src/store/seed/assets.js:60`. Hit by: JE4.
- **Editing a service item deletes `grantsAccess`** — `saveItem` rebuilds from a fixed key list that
  omits it and there is no control for it, so elevated access, building access, shared mailbox and
  role change start shipping with no sign-off and nothing on screen changes.
  `src/views/ServiceCatalog.jsx:533`. Hit by: JE4.
- **The help drill applies no audience filter below the root** — `productIds` bypasses the root
  filter on every published form, and children render unfiltered, so adding `cat-p-devices` to
  `form-storefront-support` publishes 32 internal items to a customer with no gate; the empty state
  promises exactly the filter that does not run. `src/views/Portal.jsx:602`, `:1421`, `:2206`.
  Hit by: JE5.
- **A missing audience is Internal to the author and everyone to the runtime** — 37 items and 26
  subcategories, the editor's own filter reporting 191 internal items where only 154 say so, and
  `grep -c audience test/smoke.js` → 0. `src/views/Catalog.jsx:869`; `src/views/Portal.jsx:178`.
  Hit by: JE5, JE6.
- **The audience control calls External "Customers"** — against the settled rule that *customer* is
  derived from a purchase and never a field. `src/views/Catalog.jsx:53`. Hit by: JE5.
- **The help badge counts references, not answers** — 22 items overstate and 7 deliver nothing on
  `/help`; 10 overstate and 3 deliver nothing on `/support`.
  `src/views/Portal.jsx:170`. Hit by: JE5.
- **The Academy serves draft and off-audience atoms with no enrolment check** — the same external
  contact is denied `kb-webhook-setup` on the help drill and served it in full one tab away, and he
  is not enrolled on the course that carries it; `grep -n "enrollment" src/views/Portal.jsx` → 0.
  `src/views/Portal.jsx:672` (denies) and `:798` (serves). Hit by: JE5.
- **The Academy has no progress and no quiz** — the module quiz renders as a non-interactive `<div>`
  advertising a pass mark that cannot be attempted, on the surface that offers the certificate.
  `src/views/Portal.jsx:3809`. Hit by: JE5.
- **The reuse index is blind to the service catalog** — 17 service items carrying 24 knowledge
  references appear in no ReusePanel and in no delete-cascade note, and the delete confirm names a
  count and strips nothing. `src/views/Knowledge.jsx:664`. Hit by: JE5.
- **The learner leg has no address to publish** — nothing in learning references a catalog node in
  either direction, so a branch and the curriculum that teaches it share only the atom id.
  `src/store/seed/learning.js:665`. Hit by: JE5.
- **No pre-publish check exists** — nothing in the shipped form editor computes a blocker; the only
  signal is an amber banner reporting the form's own draft state.
  `src/views/Forms.jsx:739`. Hit by: JE6.
- **There is no version record, so publishing cannot be a delta** — no `version` on a form, none in
  the schema, and publishing is a Toggle in a modal footer on the live record.
  `src/views/Forms.jsx:627`. Hit by: JE6.
- **The gate counts drafts and misses archives** — `publishedAtom` drops archived and draft alike,
  so `kb-adobe-activation`'s 3 placements are dark for the same reason and appear on no blocker row.
  `src/views/Portal.jsx:182`. Hit by: JE6.
- **The subform Builder has no draft** — a field added while the publish gate is open is live for
  the next real submission of an intake carrying 212 a month.
  `src/views/Forms.jsx:871`. Hit by: JE6.
- **The Portal's only exit to Products is unreachable** — `navigate('forms')` sits inside the
  "Nothing published yet" empty state that four published forms make unrenderable, while the live
  exit offers an external requester one click into the internal agent workspace.
  `src/views/Portal.jsx:1072` (dead) and `:2605` (live, wrong direction). Hit by: JE6.

---

## What this cluster asks the build for

### Exists today and these journeys rely on it

- `item.knowledgeIds[]` / `item.subformIds[]` as **references**, and `createAndLink` writing a
  top-level record and patching only the id (`src/views/Catalog.jsx:310`, `:345`). Rule 0 is shipped;
  do not regress it.
- The attach sheet as a **modal** — permitted by constraint §5.5 — with its footer copy "Attaching
  creates a reference. Nothing is copied." (`src/views/Catalog.jsx:1513`).
- `Breadcrumbs` (`src/ds/nav.jsx:291`), `ModuleHeader` (`src/ds/header.jsx:55`) including its unused
  `nav` slot (`src/ds/header.jsx:67`), `SubTabs` (`src/ds/nav.jsx:83`) and `PageBody`
  (`src/ds/nav.jsx:282`).
- Approval evaluation at submit (`src/views/Portal.jsx:931`) and priority derivation
  (`:897`) — the two things the submit path genuinely derives.
- The reverse index from an atom to its catalog placements (`src/views/Knowledge.jsx:720`).

### Specced but not built

- **THE GATE** — the five readiness counts carrying verbs and an owner, with blockers addressed to
  people, an exposure line and a delta panel.
  `docs/design/specs/2026-08-23-catalog.md#06-publish`. Its arithmetic is correct against the
  current seed at 47 / 26 / 15 / 5 / 1 / 13 and needs no amendment — it is the one spec in the set
  whose numbers were fully verified here.
- **The READINESS STRIP** — the same five derived counts as a row of switches on the node card at
  every tier. `docs/design/specs/2026-08-23-catalog.md#02-tree`; W12.3. For a product tier they are
  items · dead ends · audience not set · no intake · no article, and for Applications & Software
  they are 57 · 23 · 1 · 26 · 27, all derivable today. Two nouns only: **READINESS STRIP** where the
  counts are switches, **THE GATE** where they carry verbs and an owner.
- **The attach drawer scoped to the item's audience**, with a per-row reference count and a create
  row that does not leave the screen.
  `docs/design/specs/2026-08-23-catalog.md:327-329`.
- **The delivery card with all five dimensions**, and a trace of what one submission becomes.
  `docs/design/specs/2026-08-23-catalog.md#04-routing`.
- **The provisions panel at two grains and four target kinds.**
  `docs/design/specs/2026-08-23-catalog.md#05-assets`.
- **The `class` tier** (W12.1), [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.] **`node.ownerId`** (W12.2), **forms publishing as versions with a
  delta** (W12.4), the **audience label change** (W12.5), and **American *center*** (W12.8).
- The six shared DS components, none of which exists in `src/ds`: `NodeCard`, `ReadinessStrip`,
  `AttachDrawer`, `SelectionBar`, `DeltaPanel`, `TraceRail` (W12.7). These journeys assume all six
  and use no other spelling.

### Not yet designed

- **A `category` tier.** W12.1 adds `class` and makes subcategory optional; nothing in the plan or
  the specs adds the tier the address calls *Category*, and two of the five tiers are missing, not
  one. [Superseded on this point — noted 2026-11-28. Plan item W12.1 — the class tier, and the five-tier address with it — was withdrawn on 2026-11-27: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6). The absent tiers are no longer a gap.]
- **A demand signal on a catalog item.** Ordering a backlog by submissions a month requires either
  `item.submissions30d` or a derived count of tickets by `catalogItemId`, and a dead end needs a
  borrowed number — sibling demand within its subcategory is the only honest proxy the seed
  supports. Nothing designs the borrowing.
- **`fulfils.kind === 'entitlement'` and `fulfils.kind === 'curriculum'`** — the external-customer
  and learner target kinds. Two of four kinds are undesigned and they are the two that make the
  three-product claim true.
- **A catalog address on a course or on a lesson placement** — `course.catalogNodeIds[]` or an
  `addressId` beside `module.lessonIds`, in `src/store/seed/learning.js`. Without it "publish a
  branch for a learner" has no record, and JE5's learner leg has no screen to end on.
- **An owner model for a branch that inherits.** W12.2 says "shown as inherited"; nothing defines
  what inherits from what once a class tier exists above the product. [Superseded on this point — noted 2026-11-28. The class tier was withdrawn on 2026-11-27 together with plan item W12.1: Products & Services stays Category › Sub-category › Item (docs/decisions.md 2026-11-28; docs/design/2026-11-27-navigation-audit.md §6 R6; plan.md W16.6).]
- **An executor for business rules on a real record**, and a tick for the two `scheduled` rules.
  W9.11 names the queue; nothing names the SLA, and `setInterval` appears 0 times in `src/`.
- **A form version model** — `form.version` or a `formVersions` collection, with the delta panel
  that reads two versions. `grep -n version src/store/schema.js` → 0.
- **A return edge from the Portal to the branch that published it**, and any edge at all from
  Products to Business Rules.

---

## Reproduction

Run from `/Users/philbueschel/Documents/GitHub/relayhq`. The `@/` alias does not resolve under
`bun -e`, so the seed is imported by absolute path and views are grepped, never imported.

- **Catalog walk** (267 nodes · 6 products · 35 subcategories · 226 items; dead ends by root,
  audience and name): recursive walk of `CATALOG.children` from `src/store/seed/catalog.js`.
  Result: **44** authored dead ends — Applications & Software 23 · Microsoft 365 15 · Network &
  Security 5 · Workplace & Facilities 1; audience internal 29 / key absent 15; "Not listed" 12.
  Matches `00-reconciled.md`.
- **Node key union across all 267 nodes, verbatim:** `audience, children, copyOf, description,
  fulfillment, id, knowledgeIds, name, popular, subformIds, type`. No `ownerId`, no `status`, no
  `version`, no `classId`, no `assetModelIds`, no `licenceIds`, no `submissions30d`. This one line
  settles five of the design record's assumptions at once.
- **Form key union across all 5 forms:** `audience, description, headline, id, name, ownerId,
  productIds, published, requireSignIn, showKnowledge, slug, subhead, submissions30d, updatedAt`.
  No `version`.
- **Subform key union across all 38:** `approvalPolicyId, audience, confirmation, description,
  enabled, fields, fulfils, id, name, ownerId, raises, routing, submissions30d, submitLabel,
  updatedAt`. **`routing`'s key union is exactly `queueId`.**
- **Rule key union:** `id, name, description, enabled, trigger, conditions, actions`. No `order`.
  Triggers: on_create 9 · scheduled 2 · on_status_change 1; 11 enabled.
- **Course key union:** `audience, certificate, certificateName, id, jobFunction, lessonPrereqs,
  modules, ownerId, passingScore, sequencing, status, summary, title, updatedAt, version`. No
  catalog reference of any kind.
- **Runtime dead ends per form:** replicate `audienceMatch` (`src/views/Portal.jsx:176-180`) and
  `publishedAtom` (`:182`) verbatim, walk `CATALOG.filter(n => form.productIds.includes(n.id))`,
  count items where no atom and no intake survives both. Result: `/help` **47** (26/15/5/1, 13 "Not
  listed"), `/technology` **46**, `/onboarding` **6**, `/support` **0**, `/partners` **0**.
- **Badge overstatement per form:** same walk, comparing `(node.knowledgeIds||[]).length` against
  the atoms that survive both filters. `/help` **22 overstate / 7 deliver nothing**; `/support`
  **10 / 3**.
- **Per-subcategory demand:** `sum(subform.submissions30d)` over the distinct intakes attached to
  the items in that subcategory. Total across all 38 intakes = **1,396 a month**.
- **Supply:** tally `ASSETS.filter(a => a.kind === 'hardware')` by `modelId` + `status`.
  `mdl-lat7440` — 2 in stock (NW-LT-0185 / 8RM2PQ7 and NW-LT-0186 / 8RM2PQ9, both at `loc-wh`), 2
  deployed, 1 in repair.
- **Zero-hit greps, each a finding in its own right:** `grep -c audience test/smoke.js` → **0** ·
  `grep -c "raises\|fulfils" src/views/Forms.jsx` → **0** ·
  `grep -c grantsAccess src/views/ServiceCatalog.jsx` → **0** ·
  `grep -c "addTo(\|removeFrom(" src/views/Assets.jsx` → **0** ·
  `grep -rn "\.params\b" src/views/ src/components/` → **0** ·
  `grep -rn "setInterval" src/` → **0** ·
  `grep -n version src/store/schema.js` → **0** ·
  `grep -n "enrollment" src/views/Portal.jsx` → **0** ·
  `grep -c "cat-" src/store/seed/learning.js` → **0** ·
  `grep -n "navigate('rules'" src/views/Catalog.jsx src/views/Forms.jsx src/views/ServiceCatalog.jsx`
  → **0** · `grep -rn centre src/ | wc -l` → **94**.

### Corrections this file carries against the shared record

1. **`00-reconciled.md` defect #5 and `catalog-portal.md` say "45 of 197 reachable items" on the
   default employee portal. Re-derived: 47** — Applications & Software 26 · Microsoft 365 15 ·
   Network & Security 5 · Workplace & Facilities 1, of which 13 are "Not listed". The three the
   measurers missed are `cat-i-crm-sync`, `cat-i-rate-limit` and `cat-i-dev-tooling-not-listed`,
   all under Applications & Software, all killed because their only surviving content is
   `kb-api-keys` (published but `audience: 'external'`) or `sf-integration-help` (`audience:
   'external'`), both dropped on an internal form at `src/views/Portal.jsx:672` and `:680`.
   **The consequence is that `docs/design/specs/2026-08-23-catalog.md#06-publish` is correct at
   47 / 26 / 15 / 5 / 1 / 13 and needs no amendment.**
2. **`00-reconciled.md` defect #32's external figures do not reproduce.** It states 14 overstate / 4
   deliver nothing on the external portal; measured here as **10 / 3**, with the same predicate that
   reproduces the internal half (22 / 7) exactly. This file uses 10 / 3.
3. **Cite offsets corrected by opening the line.** `plan.md` W12.2 cites the owner chip at
   `Catalog.jsx:930` — line 930 is blank; the read is at **:929** and the gated render at **:947**.
   `00-reconciled.md` cites `CI_DEVICE` at `assets.js:59` — line 59 is `CI_LAPTOP`; `CI_DEVICE` is
   at **:60**. `00-reconciled.md` cites `fulfilmentLabel` at `Workspace.jsx:2289/:2291` — the
   definition is at **:2290**, called at **:2204**. The internal portal identity is `usr-sarah` at
   `Portal.jsx:593`, not `:595`.
4. **`plan.md:163` is false** — "All 12 rules … are `trigger: 'on_create'`". Measured on_create 9 ·
   scheduled 2 · on_status_change 1; 11 enabled. `00-reconciled.md` already flags it; this file does
   not repeat the plan's premise.
5. **`plan.md:136-138`'s W9.1 breakdown is stale in all three sub-claims** and this file cites the
   seed rather than the plan for the shape of the dead-end problem, per `00-reconciled.md`
   Correction 14.
