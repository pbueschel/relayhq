# Decision log — RelayHQ

Append-only. Newest last.

Earlier entries (2026-08-16 to 2026-08-27) are in [`archive/decisions-2026-08-16-to-2026-08-27.md`](archive/decisions-2026-08-16-to-2026-08-27.md).

---

## 2026-10-26 — The record rule is data, with two granted exceptions

**Context.** The 08-25 rule (list → pop-up card, never a three-panel page) lived only in CLAUDE.md
and two per-module smoke guards. The 08-27 build shipped Knowledge, Learning and Forms as full
pages anyway; Phil reviewed it as unsuccessful for exactly that reason.

**Decision.** `test/record-rule.js` names every sidebar module as held to the rule or as an
exception. Smoke fails on a module named in neither. A new headless gate, `test/card-check.js`,
clicks each held module's path and fails unless a `[role=dialog]` opens within three clicks without
leaving the module. Current violations are listed against work items (W15.2–W15.4) and the gate
fails when one is fixed but still listed, so the list only shrinks.

**Exceptions, granted by Phil 2026-10-26:** Products & Services (the tree beside the node is the
feature) and Automations (a workflow is a canvas). The styleguide is exempt because it has no
records. This settles W14.3: Knowledge's atom page is a record and becomes a card.

**Why a browser gate, not another source grep.** The old guards asserted spellings (`size="modalXl"`,
no `ChangeDetail`). A page can be built under any name; what Phil sees is whether clicking a row
opens a card, so that is what is asserted.

## 2026-11-27 — Three clicks are counted from the nav bar, and an atom opens in place

**Context.** Phil asked for the demo's navigation to be audited before any infrastructure is built,
holding the whole platform to the simplicity of Products & Services: "Category, Sub-category, Item,
then the Form and Knowledge atoms… Everything should be accessible within three clicks."

**Decision (Phil's words, 2026-11-27).** "Ideally we are moving towards a system that allows us these
three clicks from navigation bar item, menu selection if required, then selecting an item from the
list, which would show us the atom in the pop-up card style that we have with tickets that is so well
defined. We should not bring the user out of the current page to show them an atom of a menu they
have already entered."

**What this changes.** The 2026-10-26 rule counted from the module's own list and stopped when a card
opened. The count now starts at the nav bar: the nav item is click one, a menu is click two *only if
the module needs one*, the item is click three. And there is a second rule the earlier one did not
have: opening an atom or a linked record never takes the user to another module — it opens as a card
over the page they are on.

**Why a new gate will be needed.** All six gates were green on `66d2192` while a replay of 562 click
paths with real mouse presses found eleven faults, four of which only exist for a real press
(`docs/design/2026-11-27-navigation-audit.md` §5). `card-check` clicks by script and proves 16 paths.

**Not decided here.** How to get there. Thirteen recommendations (E16 in `plan.md`) are proposed and
await Phil's response in the review artifact. Three would reverse or touch earlier entries in this
file and are not decisions until he answers them: the tier count (2026-08-23 — the class tier, which
this restatement reads against), the portal home (2026-08-17), and the separate Service Catalog
(W8.5).

**Rejected.** Reading "three clicks" as the existing gate already satisfied — it never counted the
nav click, anything inside the card, or the three exempt modules.

## 2026-11-28 — Phil approved all thirteen recommendations; phase 3 is built on a single-company evaluation build

**Decision.** Phil answered the review artifact on the night of 2026-11-27: **Approve** on R1–R13, on
all twelve rows of the module map, and on the build order. Two notes, in his words:

- On R2 (the card frame): "I agree with your addition of the backlink".
- On the build order: "This will be published to github pages to allow us an evaluation platform to
  work through the ui/ux changes that we will be implementing. Please make sure that all tickets and
  user information are our internal sample company, removing the multiple company option for now. We
  would also like to test the external customer service portals as well, so lets be sure to include
  this as well".

He then asked for the whole of it to be worked through overnight with as many agents as required,
with anything needing his input listed in a second artifact for the morning.

**What this settles, each of which reverses or amends an earlier entry in this file.**

- **Products & Services is three tiers — Category › Sub-category › Item — and W12.1 is withdrawn**
  (R6). This reverses the 2026-08-23 entry that fixed a five-tier address with a `class` tier and
  rejected the three-tier reading. "Technology" becomes a filter on the tree, never a level; the
  open question about a hue for `class` and the "brand as a root" note are closed the same way.
- **The portal home shows each door's first tier** (R9). This amends the 2026-08-17 entry: the
  requester's own work stays; the two doors are no longer bare.
- **Service Catalog is the Services menu of Products & Services** (R5). The record types W8.5 made
  separate stay separate; only the navigation merges.
- **Knowledge, Learning and Forms are one module, Library** (R5, R8). The 2026-08-23 "Library" entry
  is confirmed and the Held question about its name is closed; Forms joining it is new.
- **Mockup before code (2026-10-26) does not apply to this phase.** The evaluation build on GitHub
  Pages is the thing Phil reacts to; the modules are built for real, in the ticket card's idiom, and
  reviewed live.
- **A card opened from a card replaces it, with a one-step back link** — not a stack of cards.

**Single-company mode — the reading taken, and why.** "Removing the multiple company option" is read
as switching off the multi-company *layer* added in v2 (Companies, Proposals, the grant grid, client
catalogs, the company scope switch, company columns and groupings), behind `settings.multiCompany`,
not deleting it: he said "for now", and three gates keep proving it with `?mc=1`. "External customer
service portals" is read as keeping the external product whole: a customer is a contact with an
organisation, a plan and an SLA, their tickets are on the desk, and `#/portal/support` works end to
end. So a customer ticket still names the customer's organisation. That last point is the one part
of this reading Phil has not seen; it is asked in the morning artifact.

**Publishing.** The Pages deployment was authorised on 2026-08-16 and is not a held item; tonight's
note says the build "will be published to github pages". Read as his word to push once the gates
are green and the single-company requirement is met. The landing pitch on the empty hash route
remains held for *sharing*, unchanged.

**Rejected.** Deleting the multi-company code (irreversible, against "for now", and it would have
discarded 600 smoke assertions); stripping customers' organisations from tickets (it removes the
plan and SLA the external product is built on); waiting for per-module mockups (contradicts the
instruction to work through everything overnight).

## 2026-11-28 — Technology has four roots, and seven roots became six (backfilled; ruled 2026-08-17)

**Backfilled from commit `b964f44` (2026-08-17 21:01). No entry was written at the time; the ruling
lived only in that commit message.**

**Context.** Phil, as the commit message quotes him: "your products for Technology are badly
structured... Devices and Hardware, Applications and Software, Microsoft 365, Network & Security
should be the categories".

**Decision.** Technology's roots are those four. Seven root products became six: Accounts & Access,
Email & Calendar and Software & Licensing stopped being top-level and their items were re-filed. This
replaces the "7 products" of the entry "2026-08-17 — Catalog items are faults, not topics".

**What did not survive.** The same commit let one item sit under several parents by reference,
quoting Phil: "this platform is designed to allow the same item to be stored in multiple locations,
as they are applicable in multiple areas." That half was reversed six minutes later — next entry.

**The word "categories".** Phil's word for the four roots here is "categories"; the code's `type` for
them is `product`. The 2026-08-23 entry that reserved "category" for a new middle tier was reversed
on 2026-11-28, so the two agree again: the roots are the Category tier of Category › Sub-category ›
Item.

**Counts.** The commit message's counts are as of 2026-08-17. Re-measure before citing (2026-08-27).

## 2026-11-28 — A catalog leaf sits in one place and has one breadcrumb; where it belongs in two, it is copied (backfilled; ruled 2026-08-17)

**Backfilled from commit `f40f79e` (2026-08-17 21:07). No entry was written at the time.**

**Context.** `b964f44`, six minutes earlier, had placed items by reference so that one item could sit
under several parents. The portal keys its trail by item id, so a multi-placed item resolved to one
breadcrumb and the last walk won. Phil, on the trail being wrong, as the commit message quotes him:
"we can't have that. It has to follow the appropriate breadcrumb. Instead of multi-placing it, it may
be better to just copy it to that location. this would allow us to add new forms that may be specific
to that particular location."

**Decision.** A leaf sits in exactly one place. Where a symptom belongs in two, the leaf is copied and
the copy names its original with `copyOf`. The two records may then carry different intakes.

**Not a Rule 0 breach.** Rule 0 governs knowledge atoms and subforms. Both copies reference the same
atoms by id; what is duplicated is a navigational leaf.

**Enforced by.** `test/smoke.js`, "GUARD — one leaf, one parent, one breadcrumb": every catalog item
has one breadcrumb, and every `copyOf` resolves to a real item that is not itself.

**Supersedes.** The multi-placement half of `b964f44`, and with it the quotation that commit carried:
"this platform is designed to allow the same item to be stored in multiple locations, as they are
applicable in multiple areas."

**Not taken.** Keeping multi-placement and building the trail from the door the reader came through,
which `b964f44` had named as the fix it owed.

## 2026-11-28 — The portal drill happens inside one contained card, and the page behind never moves (backfilled; built 2026-08-17)

**Backfilled from commit `70d88f2` (2026-08-17 01:17), `plan.md` W8.4 and the 2026-08-17 worklog
entry. No decisions entry was written at the time.**

**Context.** The first rebuild opened only the last step — the article or the form — in a card;
picking a product replaced the whole page. The worklog records the change as made "on Phil's note
that full-page navigation was jarring". **No quotation of Phil survives for this ruling**: the commit
message, the plan and the worklog all paraphrase him.

**Decision.** The card opens on the first selection and holds the whole journey — product,
subcategory, item, then the article, guide, form or receipt — with the breadcrumb in its header and
Back popping one level. One stack of frames is the drill. W8.4's criterion: "the page behind never
moves; every level from door to receipt is in the card".

**Enforced by.** Prose only. The commit message reports a check over CDP at the time ("the page
behind is byte-identical before and after opening and drilling"); it has not been re-run.

**Related.** The rule Phil set for the whole product on 2026-11-27 — nothing opened from where you
are takes you off the page. R9 of that audit changes what the portal home shows; it does not mention
the card.

## 2026-11-28 — "What we already know" is off the ticket card (backfilled; ruled 2026-08-26)

**Backfilled from commit `10e6b92` (2026-08-26 17:02), `plan.md` W14.1 and the 2026-08-25/27 worklog
entry.** That worklog entry sends the reader to "`docs/decisions.md` 2026-08-26" for this; neither
entry of that date mentions the block.

**Context.** Phil, on the live v2, as the commit message quotes him: "Why are we showing 'What we
already know' and Time spent on other tickets for this user... We're again seeing a lot of duplicate
information. If you refer back to the v1, all of this ticket information was condensed into the top
of the ticket." (The entry "2026-08-26 — The monthly contract allowance is a company fact, not a ticket
fact" quotes the same remark in different words. The record holds both; which is verbatim is not
known.)

**Decision.** The block that listed the atoms a ticket's catalog item points at is off the ticket
card. The allowance half of the same remark is the 2026-08-26 entry named above.

**What it left open — W14.1, still open.** `test/smoke.js` asserts that Workspace reads `knowledgeIds`
("GUARD — the agent can reach the ticket's catalog address"), so the read was kept behind a closed
pill by the composer, and W13.14's criterion still describes the block that was cut.

**In tension with 2026-11-27.** R7, approved, has "the same two cards" — the knowledge card and the
request-form card — "open from a service item, a ticket, a lesson and a portal form" (`plan.md`
W16.7), and the phase-3 card contract says what is attached to a record "is visible on arrival and
every one of them is a link".

**As merged on 2026-11-28** (`IntakeAnswers`, `src/views/Workspace.jsx`): the block is still off the
card. A closed pill beside the composer lists the atoms filed under the ticket's catalog item, and
each opens its knowledge card over the page. So a ticket does open the atom's card, and the atoms are
not visible on arrival. Whether that is enough, or the ticket card should name them on arrival, is
Phil's to say; it is asked in the morning list and is **not answered here**.

## 2026-11-28 — The Clients group holds Companies and Proposals (backfilled; built 2026-08-26)

**Backfilled from commit `475f92f` (2026-08-26 00:49) and `src/App.jsx`. No entry was written at the
time, and the commit message gives no reason.**

**Context.** The brief of 2026-08-25 recommended one destination: "Clients enters as one of the 12,
in the Work group beside Projects — it does not enter as a sixteenth"
(`docs/research/2026-08-25-crm-client-space-multi-company.md:993`).

**What was built.** A new sidebar group, "Clients", with two destinations — Companies and
Proposals. The only reason on record is a code comment on the group's position, not its existence:
"Above Content because a proposal is answered before a catalog is published."

**Standing.** The module map Phil approved on 2026-11-27 lists Companies and Proposals as two rows
(`docs/design/2026-11-27-navigation-audit.md` §7). In the single-company evaluation build the group
is hidden and returns with `?mc=1` (`when: 'multiCompany'`, `src/App.jsx`). W12.6's "15 items to 12"
predates the group and is replaced by W16.5's count.

## 2026-11-28 — Phil answered the phase 3 questions: 44 approved, three changed

**Decision.** Of the 47 decisions the build agents flagged, Phil approved 44 as built. Three he
changed, in his words:

- **X2, save as you edit:** "Comments/Notes should have a save/submit button, but all other changes
  I agree with". A comment or a note is submitted; every other field still writes as it changes.
  One shared control, `NoteField` (`src/ds/forms.jsx`), so no module decides this for itself.
- **AS1, the renewal decision:** "I like it raising a task instead of a ticket".
- **X5, people:** "This should be solved with a page in administration for users. Here, we'll have
  menu options for Internal and External users, with a card showing the information that has been
  manually/bulk imported or synced over from an IDP. Inside of this menu, there will need to be a
  SAML/SCIM identity sync functionality". So a person is a record (`person`, `src/views/Users.jsx`),
  the module is Users under administration with Internal, External and Identity sync as its menu,
  and the card shows where each person's information came from. With a person record in existence,
  a name anywhere is a link to it (`PersonLink`).

On publishing (X6): "Once we have applied all changes, lets publish to github, but we also need to
ensure that we're updating our landing page accordingly. we've made some pretty sweeping changes and
the landing pitch needs to make sure to highlight these changes."

**What follows.**

- The landing page is rewritten to say what the product now is and its screenshots are regenerated
  from the build, and it deploys with the rest. That is Phil's instruction for this change; whether
  the link is *shared* with anyone remains his call, as before.
- The identity sync is a prototype of the shape, like everything else here: there is no backend, so
  a sync is simulated against seeded changes "waiting at the identity provider". It exists so the
  model — which fields an IdP owns, what an import overwrites, what a leaver's deprovisioning does
  to their tickets, units and enrolments — is settled before infrastructure makes it real.

**Rejected.** Making a person findable only through Library's learner card (the state Phil was
asked about): it left eight staff and any customer with no enrolment with nothing to open.

## 2026-11-28 — Round two as built: a person is one record, a note waits for Save, a renewal raises a task

Phil's three changes (entry above) were built by the same module agents plus one new one for Users,
and merged the same day. These are the choices made while building. Those marked **asked** are in
the round-two questions artifact (`plan.md` Held) and stand as built until he answers.

- **A person is one record with one card.** The kind `person` covers directory staff, agents,
  customer contacts and the signed-in user; `findRecord` resolves all four. `LearnerCard` stays the
  learning view of the same person and each links to the other. **Rejected:** separate cards for
  employees and contacts — three products share one substrate, and a contact who is also a learner
  would have had two records.
- **Users is a tenth sidebar item, under a new Administration group.** Phil said "a page in
  administration for users"; no administration area existed. **Rejected:** putting it under
  Configure — rules and automations configure the product; people are records.
- **Identity sync is simulated, on the page, and says so.** Changes are seeded as "waiting at the
  identity provider"; Sync now applies them to the store and writes a log. A smoke guard holds that
  nothing in Users opens a connection. **Rejected:** a mocked network call — it would claim a
  backend this prototype does not have.
- **What an identity provider owns is set per field on the provider's mapping, not per person**,
  and matching is by directory id, then email (**asked:** U2, U3). Deprovisioning moves nothing; the
  card and the sync log list what the leaver still holds (**asked:** U1). Nothing outside Users
  reads a person's `status` yet (**asked:** U6 — recommended next).
- **The note test.** Commentary a person composes waits for Save (`NoteField`): task notes, a
  project's description, a change's planning documents and review notes, a problem's symptom, root
  cause and workaround, a curriculum's note, a person's notes. A property — a title, the short
  description of a rule, queue, policy, SLA, portal or item — still saves as it changes. A field
  that already had its own submit was left alone. The project description is the one stretch
  (**asked:** N1). Read-only notes on asset cards were not made editable (**asked:** N2).
- **Names are links; avatars, names inside a control, and names inside a sentence are not**
  (**asked:** N3).
- **A renewal decision raises a task**: no project, the agreement's owner, due on the notice
  deadline (or term end), linking the covered units and licences; re-deciding patches the same task
  and a decision made earlier keeps its ticket (**asked:** A1). The task links the covered kit and
  not the agreement because `TaskCard` has no `contract` link reader — open, in `plan.md`.
- **A selector passed to `useStore` must not close over a prop that can change while the component
  stays mounted.** The hook caches a selector's answer per state object, and React takes a snapshot
  from the subscription before it re-renders — so the new state was answered with the old prop and
  cached. `PersonLink` named, and would have opened, the previous assignee after a reassign (found
  in Chrome by the Projects agent, and independently by the Service agent's replay). Fixed in
  `PersonLink`: select the collections, look the person up in render. Cards are not exposed — the
  host remounts a card per address. **Rejected:** also keying the hook's cache on the selector. An
  inline selector has a new identity on every render, so every snapshot would miss, and one that
  returns fresh nested objects would hand React a new reference each time. That is a judgement
  about risk, not an observed failure: the non-browser gates passed with it in.
- **Saved demo data is version 4.** Every person now carries a status and a source and four
  identity collections exist; a version 3 blob has neither and is dropped for the seed.
- **The top bar is one 48px row and `width-check` measures it.** At 1024 and 1280px the signed-in
  user's title wrapped to three lines, the bar's row grew to 93px and the search box slid over the
  module header. No gate looked at the bar; it was seen in the landing screenshots. Below 1400px
  the avatar stands alone (**asked:** T1). The guard was proved against the old bar first: 17 of 17
  routes failed.
- **The replayer can assert where a path ends** — `expect_hash`, `expect_dialogs`, and
  `expect_card_text` for text inside the card on top. `expect_text` alone is satisfied by the page
  beneath, so a name that opened the frame's "cannot be opened here yet" passed. Every name-press
  path now asserts the person card's own section, compared without regard to case because
  `innerText` follows CSS.
- **The landing pitch leads with the rule and the desk**, and its first step is headed "Three
  clicks, no more". The draft used Phil's phrase "The iPhone philosophy"; it was changed before
  publishing because it names another company's product on a public page (**asked:** L1–L3). The
  page deployed with the rest on his instruction; it is still not cleared for sharing (**asked:**
  L4).
- **`nav-check` stays advisory in CI for this push.** Its first run on GitHub's runner was green
  (907 of 907 replayable paths, 27 minutes, deploy of `31c902c`). One green run is not a record of
  stability and this push adds about two hundred paths; it becomes blocking after the second.

## 2026-11-28 — The replay stays advisory in CI: its second run on GitHub missed one path

The entry above said `nav-check` becomes blocking after a second green run on GitHub's runner. The
second run (the round-two push, `4537464`) was not green: 1,067 of 1,068, the miss being
`catalog.company.card.person` in the hidden multi-company layer. It passes locally every time, at
any CPU speed, and the cause is not established.

- **Decided:** the job stays `continue-on-error`. W16.1 is not ticked, and the miss is listed against
  it — which is what its acceptance criterion asks for ("misses are listed against work items and
  the list only shrinks").
- **Decided:** "the page has started" in the replayer means the app's own content has loaded, not
  that the shell has drawn. The app marks what is still loading (`data-relayhq-loading`), and the
  replayer waits for that and for web fonts. A failing path prints where it ended and what it
  pressed, so a miss on a machine nobody can watch can be diagnosed from its log.
- **Rejected:** removing the path, marking it `probe: false`, or lengthening every wait until the
  run went green. Each would turn the gate green without knowing why it was red.
- **Rejected:** making the job blocking now with the one path excused. A gate with a known
  unexplained miss teaches people to re-run it.
- **Open, and Phil's:** whether a miss should stop the deploy at all. A blocking replay makes every
  publish take about 35 minutes; for an evaluation build that he is iterating on, a red mark on the
  run with the deploy still going out may serve better. Asked as H2 in the round-two artifact.

## 2026-12-04 — The lead plans and talks; Opus agents build, merge and verify; push when green is standing

Phil: *"From now on, I want you to orchestrate a team of Opus 5.5 agents to perform all tasks that
are spawned from this project. Your job will be speaking with me and building the plan. The Opus
agents will perform all build operations."* Three points were asked back the same day and answered.

- **Decided (Phil):** the lead session writes only the plan — `plan.md`, the journals, `CLAUDE.md`,
  the agents' briefs, the wording of questions pages. Everything else is an agent's, however small:
  code, tests, artifact pages, merges, gate runs, CI.
- **Decided (Phil):** one Opus integrator merges and runs the gates on the merged tree. The lead
  reads each gate's raw output and exit code before calling anything done, because the global rule
  stands: an agent's "tests pass" is a claim, not evidence.
- **Decided (Phil):** push when a round is merged and every gate is green, without asking each
  time. This is the durable go-ahead for pushing this repo; it is not a go-ahead to share a link.
- **Decided (Phil):** as many agents at once as the work requires. Rounds one and two each stopped
  on the usage limit; the mitigation is that agents commit as they go, not a cap.
- **Why:** he wants the session he talks to kept for conversation and planning, and expects Opus
  agents to draw less from his usage limit than the lead's model does.
- **Rejected:** the lead merging and running gates itself, as in rounds one and two. It was offered
  and not chosen.
- **Rejected:** a cap of five concurrent agents (the lead's recommendation). Not chosen.
- **Consequence:** a brief is now the only thing an agent knows. Anything the lead learned in
  conversation that a builder needs goes into the brief or the plan, not into chat.

## 2026-12-04 — Build agents run on Opus 5.5 at medium effort; the lead runs at high

- **Decided (Phil):** *"Let's use Opus 5.5 on medium for all build tasks as these should be fairly
  straightforward builds from your task list."* Every agent is spawned with `model: "opus"`,
  `effort: "medium"`. He set the lead session to high effort the same day (the lead's
  recommendation).
- **Why:** Phil confirmed that it was the **Fable limit** that stopped the team in rounds one and
  two — the agents then inherited the lead's model. Opus agents do not draw on that limit, so the
  cause of both stops is removed; only the lead session still uses Fable.
- **Consequence:** at medium effort an agent should not be left to work out what to build. The
  task list carries the decisions: each item names the files, the behaviour, the acceptance check
  and what is out of scope. An item that needs a design judgement is settled by the lead with Phil
  before it is briefed, or is briefed as a question to bring back, not as a build.
- **Rejected:** leaving agents at their default effort (the lead's earlier default). Superseded by
  Phil's instruction.

## 2026-12-04 — Phil's answers to the round-two questions (16 of 17; H2 not yet answered)

Read from the artifact's store on this date. The "Your changes" list was empty. His notes are
quoted as written.

- **Approved as built, no note:** U1, U3, U4, U5, N1, T1.
- **U6 approved** — "build it next": other modules read a person's status (W16.18).
- **H1 approved** — remove the fourteen build worktrees and their local `p3/` branches.
- **L1, L2, L3, L4 — "Not now".** The landing pitch stays as published and stays not cleared for
  sharing.
- **U2 approved, with a new requirement:** *"We should have the ability to have additional/custom
  fields to be synced from their IDP. This will probably need to be an option in a Configuration
  page to be listed under Administration. Similarly we will want the ability to add ccustom fields
  to things like Assets, tickets, changes, projects, etc..."*
- **N2 approved, with a new requirement:** *"I think there should be a differentiation between
  Notes and Comments. Comments should be uneditable, except to be deleted by an approved permission
  level, and Notes hsould be editable, but have version history. Notes should only apply to
  tickets. Notes and comments should be availabel on all other items. Let me know if that makes
  sense."* The last two sentences contradict each other as written; asked back, not guessed.
- **N3 changed:** *"I think we should have a light pop-up on the click of a person that shows name,
  job title, department, email, and phone, as well as a link to see their full profile."*
- **A1 changed:** *"I want to see a few options for how this could extend or terminate an
  agreement and how it would appear in the software/hardware asset. If terminate, we should have a
  questionnaire built that asks if data needs to be extracted from the vendor, this would then open
  a ticket creation pop-up that would be auto-assigned to the support group responsible for this
  application."*
- **Sorted by the lead:** ready to build from these words — U6, N3, H1. Needs something shown to
  Phil or answered by him first — A1 (he asked for options), U2 (custom fields are a new feature
  with a Configuration page), N2 (the scoping sentence, and who may delete a comment).

## 2026-12-04 — H2 approved; the "Your changes" section stays on every questions page

- **H2 approved (Phil), no note.** As the question was worded: publishes stay fast, and now that
  the replay has had two clean runs on GitHub, a missed path turns the run red without stopping the
  deploy. To build: remove `continue-on-error` from the `nav-replay` job in
  `.github/workflows/deploy.yml`; `deploy` keeps needing only `build`. That closes W16.1. All 17
  round-two questions are now answered.
- **Decided (Phil):** *"Lets make sure to keep the your changes module for further questions."*
  Every later questions page carries the same "Your changes" list (collection `changes`). Read by
  the lead as: reuse the section as built, on each new page.
- **Decided (Phil):** his list of UI changes for this round comes **in chat**, not on the page:
  *"I will submit them in this chat rather than the changes page."* The page's list was empty when
  read on this date. Chat is the source for round three's change list; the lead writes each item
  into `plan.md` as it arrives, because chat is not the record.
- **H1 done:** an Opus agent removed the fourteen worktrees and local `p3/` branches (all clean,
  all ancestors of `main`, nothing forced, no remote touched). The lead read its command log and
  the repo state: `main` is the only worktree, `~/Developer/relayhq-wt` no longer exists.

## 2026-12-04 — Notes and comments: a ticket keeps its notes as they are; everything else gets both

- **Decided (Phil), answering the lead's question on his N2 note:** *"Tickets get Notes only as
  currently configured, with the option to do public and private notes, everything else gets
  both."*
- **Read by the lead as:** a ticket's thread does not change — its public replies and internal
  notes are its notes — and a ticket gets no separate comment thread. Every other record gets a
  comment thread (signed, dated, not editable, deletable only with permission) and notes (editable,
  with version history), per his N2 note of the same date.
- **Read by the lead, not said by Phil:** the fields that already wait for Save become the "notes
  with history"; the four read-only asset notes become editable notes of the same kind. Written as
  W17.9's acceptance criteria so he can correct it there.
- **Open:** who may delete a comment. Proposed: a new Administrator role. Used as the build
  default until he answers.

## 2026-12-04 — An Administrator role may delete comments; a deployable version for UAT is next

- **Decided (Phil):** *"Administrator role is fine for deleting comments, we can expand this
  later."* W17.9 builds that role and nothing wider.
- **Asked (Phil):** *"Once we finish these changes and the UI changes I will submit, I will want a
  deployable version of this application to begin using and performing UAT."*
- **Decided (Phil), in answer to four questions:** UAT is him and a small team on shared data; it
  runs in Azure; sign-in must be real on day one — email, identity sync and attachments were
  offered and not chosen; it starts empty, with no sample data and no separate demo space.
- **Consequence:** the plan's "client-side only, no backend, no auth" constraint is lifted for a
  new epic, E18. The Pages demo is unchanged. Per the standing rule, a dated synthesis comes before
  any code (W18.1); Phil chooses the shape from it (W18.2).
- **Not decided:** which Azure subscription, the address it is served from, the server stack, the
  database, how the sample data relates to an empty start. All are W18.1's to lay out.
- **Noted:** an earlier server-side RelayHQ (Bun, Elysia, SQLite) was abandoned and moved to the
  Trash on 2026-08-16. Nothing depends on it and W18.1 does not assume it.

## 2026-12-04 — Go: build everything planned; UAT goes in a separate Azure subscription Phil will provide

- **Decided (Phil):** *"lets move forward with all planned changes."* Round three (E17) starts now
  and no longer waits for his UI list; that list becomes a later pass on top.
- **Decided (Phil):** the UAT deployment is **not** to go in the TrueVet subscription; it goes into
  a separate one *"that I will provide"*. Nothing is created in Azure until he names it.
- **Asked (Phil):** what Azure will cost. W18.1's synthesis carries the figures.
- **How the round is run:** `docs/playbooks/round-three-build.md` is the builders' contract:
  shared pieces first (`r3-people`, `r3-notes`, then `r3-popover`, `r3-engines`), module agents
  after, one integrator last.

## 2026-12-04 — Sequence: the 17 answers first, then Phil's UI/UX evaluation, then the Azure build

- **Decided (Phil):** *"Before we start building out the azure plan, I want to make sure that we
  have the 17 items complete, then I can complete my UI/UX evaluation."*
- **Consequence:** no E18 build item is briefed until E17 is finished and his evaluation's changes
  are built. The architecture synthesis (W18.1) is done and waits; choosing its shape (W18.2) is
  not asked of him again until then.
- **Where the 17 stand on this date:** ten need no work (U1, U3, U4, U5, N1, T1 approved as built;
  L1–L4 parked); H1 is done; U6, N2, N3 and H2 are being built in round three; A1 and U2 need his
  pick from an options page before they can be built.

## 2026-12-04 — Phil's picks on the round-three options page (renewals R1–R4, custom fields F1–F7)

Read from the artifact's store on this date; the "Your changes" list was empty. His notes are
quoted as written.

- **R1 → B:** renew as it is, renew with changes (new end date or seat count), or end it with an
  exit form; the decision raises the owner's task and the support group's ticket.
- **R2 → A:** a support group on each license and each hardware model.
- **R3 → A:** the exit questions are a form in Library › Forms that Administrators edit.
- **R4 → C (released automatically), with a note:** *"As the term is ending regardless, removing
  the license from the assigned asset would not cause any issues. We will want to keep a historical
  record of the asset, to make sure that we have auditable records available. The timeframe for
  this should be defaulted to be kept forever, but should be editable by an administrator in the
  configuration panel"*
- **F1 → Something else:** *"We're going to want a top-level menu bar that takes us through each
  left side panel item and what can be configured/added. Imagine a panel that shows you what is
  user editable, then a section below that shows custom fields. the custom field will then produce
  a pop-up that asks what section of the panel item you want to add a custom field to, then a drag
  and drop item to add the field, name it, and add the common eight"*
- **F2 → B:** the records he named, plus people and companies.
- **F3 → A, with a note that applies to the whole product:** *"I was going to cover this in the
  UI/UX submission, but I want to make it clear here, We need to use the american english spelling
  for this tool."*
- **F4 → A, with a note:** *"Lets make sure that if it is editable that it can be changed."*
- **F5 → A:** a directory attribute maps to a custom field as a row in the existing mapping.
- **F6 → Something else:** *"It should be administrator toggled when added in the configuration
  panel to be required or not"*
- **F7 → Something else:** *"read my comment in F1 for the answer to this question"*
- **Read by the lead, not said by Phil** (written into W17.8 so he can correct it):
  - The page is **Configuration**, under Administration. Its menu row has one entry per sidebar
    item. For each, a panel lists that module's records, their card sections and which built-in
    fields people can edit; below it, the custom fields on those records.
  - "Add custom field" opens a pop-up: pick the section of the card, name the field, pick one of
    the eight types, and drag it into position in that section.
  - Under F2 = B only the named kinds carry custom fields. A module whose records are not on that
    list still gets its panel of what is editable, with a line saying custom fields are not offered
    there yet.
  - "Required" (F6) is one switch per field. It stops staff saving the record's close or resolve
    while the field is empty. It never stops a requester on the portal.
  - American English applies to everything a user reads: the app, the portal, the landing page,
    the sample data. Store keys and code identifiers are not renamed.

## 2026-12-05 — A custom field has two names: a canonical name and a display name
- **Source:** relayed to the lead by the `r3-fields` agent, which reports Phil said it in that
  agent's own conversation on 12-05; the lead did not see the exchange. As relayed: *"Maybe we do
  two field names. One being canonical name with a suggestion of blade_form_field and then display
  name."* Told to Phil in chat the same day so he can correct the record.
- **Built** on `r3/fields` at `20086a1`: the canonical name is the field's `key`, suggested as
  `<sidebar item>_<card kind>_<display name>` (for example `workspace_ticket_data_owner`), editable
  by an Administrator until a record holds a value under it, unique across the instance including
  archived fields, lower-case letters, digits and underscores only. The display name is what the
  card shows; it may repeat across kinds of record but never twice on one kind of card.
- **Why:** two fields that mean different things on different records can share a label (a
  "Priority" on tickets and another on units) and still be told apart and reported separately.
- **Rejected:** display names unique across the whole instance — the lead's brief, not Phil's
  wish (`ab87b4a`). The three seeded keys (`cost_center`, `business_criticality`, `customer_tier`)
  keep their short form because each is shared across several kinds, so no single prefix fits
  (the agent's choice).

## 2026-12-05 — Phil confirmed the two-names reading
- Asked in chat whether the entry above matched what he meant, Phil answered: *"That reading is
  correct, move forward"*. The canonical-name and display-name design stands as built at `20086a1`,
  including the three sample fields keeping their short canonical names.

## 2026-12-05 — The pop-up on a name stands, with the full profile one press further
- Told that 43 click paths to a person's full card from inside another record now exceed three
  presses from the nav bar (24 at four, 12 at five, 6 at six, one at eight), and that the lead read
  this as what N3 asked for, Phil answered: *"The pop-up reading is correct, move forward"*.
- **Why:** N3 asked for a quick look first and the full profile behind a link. The pop-up arrives
  in the count the card used to; a person's own card from Users is still two presses; search
  results open the card directly; `card-check` (primary records in three) is unaffected.
- **Rejected:** a second gesture (double-press on the name) that opens the full profile directly —
  offered by the lead, not taken up.

## 2026-12-05 — Round three: the lead's calls during the module pass and after
Each was told to Phil in chat as it was made; none is his decision unless it says so. The ones he
may want differently are also listed as questions in `plan.md` (E17, "Open questions for Phil").

- **The module pass ran as ten agents, one per group of screens** (`round-three-build.md` §5), each
  editing only its own view, seed, sections and map files. **Why:** one file, one writer — the ten
  branches merged with conflicts only where independent additions met (`test/smoke.js`).
  **Rejected:** one agent per work item across all modules (every agent in every file).
- **Exceptions granted to "stay in your files"**, each asked for with the exact change: `m-users`
  added a `locked` prop to `CustomFieldSlot.jsx`, extended (not loosened) the identity-provider
  smoke guard for custom fields, and changed one string in `test/render-check.js`; `m-library`
  changed "Employee Help Centre" → "Center" in two other maps, `test/search.js` and
  `test/record-rule.js`; `r3-renewals` added agreement link readers to `Projects.jsx` and
  `Workspace.jsx` and an in-use rule to `Forms.jsx`. **Rule that came out of it:** a renamed seed or
  label string that another module's map or a test file presses is changed there as that one
  string, listed in the report — never the assertion's logic.
- **A ticket created on the desk still does not run the routing rules** (only the portal does).
  Found by `m-workspace`. **Why left:** a behavior change nobody asked for. Put to Phil.
- **No custom fields on the portal; no comment thread on the learner card; a customer is not shown
  that a staff member has left.** **Why:** internal fields and internal facts are not put in front
  of a customer on the lead's say-so; the learner card is a view of the person, whose thread is
  the one conversation. Put to Phil.
- **The frozen audit maps of 2026-11-27 stay as recorded**; only `fixes.json`, which `nav-check`
  replays, follows the American words. **Why** (`r3-spelling`'s judgment, accepted): a dated record
  is not edited to match today's app, and those maps fail for reasons unrelated to spelling.
- **The spelling guard holds every file in `src/`**, against whole word families, with an allow
  list of file + exact string + reason that starts empty. **Why:** the opt-in list of files and
  short word list let "Fulfilment", "anonymised" and "Cancelled" through ten agents.
  **Rejected:** growing the word list while keeping the opt-in file list.
- **The click replayer sends Escape, Enter and space without a native key code** (`r3/escape`).
  **Why:** with it, headless Chrome 158 held every later mouse move ~5 s after such a key — a
  service-map replay took 24 minutes, 6 after. The page receives the same key event; no wait or
  timeout was changed. **Rejected:** scaling the 45-second per-path cap with path length (the
  lead's first guess at the cause; `m-portal` measured it and showed one step, not length).
- **The Chrome lock is one shared module and is taken atomically** (`scripts/chrome-lock-core.js`).
  **Why:** the old mkdir-then-write let a poller see an ownerless lock and delete it — two holders
  in 20 of 20 contention runs, and two Chrome jobs at once on 12-05; 0 of 20 after. The lock is a
  symlink to its owner directory, not the rename the lead proposed (a rename lands on an old-code
  taker's momentarily empty directory).
- **Agents never end a turn waiting on a background job's notice.** **Why:** the notices were lost
  repeatedly on 12-04 and 12-05; agents sat idle from twenty minutes to two hours beside finished
  runs. Gates run in the foreground or the agent polls the file. The lead watches result files and
  one-line `done.txt` markers, not messages.
- **Renewals, where the spec was silent** (`r3-renewals`; the lead's rules marked †): renewed terms
  apply automatically on the renewal day with a log line†; a new seat count below the seats held
  releases nobody and the license says it is over by N†; the exit form counts as in use in Library
  and says where it is asked†; End it refuses, saying why, while the exit form is missing or
  closed; the after-states are shown by two seeded agreements whose day has passed, not by moving
  `NOW`. Put to Phil with the rest.

## 2026-12-07 — Phil's answers on the round-three page, and three calls the lead made writing them up

- **Phil's answers** (all nineteen, read back from the page's store, no notes): *Change it* on P1
  (a desk-created ticket runs the routing rules), P2 (a run that skipped a leaver must not read
  "Success") and F3 (a blocked close behaves like the task everywhere). *Approve* on P3–P5, N1–N3,
  F1, F2, F4, R1–R4 — those stay as built and are not asked again. H1 *Remove them* (round three's
  worktrees and branches), H2 *Pin it* (the build tool's version), H3 *I'm starting* (his UI/UX
  evaluation, on the live build). Work items W17.14–W17.18.
- **P1 — a hand-picked assignee or group is kept** (the lead's call; Phil's answer did not cover
  it). On the desk an agent can choose an assignee or a group on the New ticket form; on the portal
  a requester cannot. A rule fills those two only where the creator left them empty, and the trace
  says the choice was kept; every other rule action applies as on the portal. **Why:** a rule that
  silently moves a ticket away from the person the agent just named reads as a bug; filling only
  the empty is how assignment rules usually behave in service desks. **Rejected:** rules override
  everything (simplest, but undoes a deliberate choice); rules skipped entirely when anything was
  hand-picked (loses escalation and priority actions). Tickets created by an automation or a rule
  stay out of scope — a rule run on a rule-created ticket can loop.
- **P2 — the label is "Completed with skips", amber** (the example on the page; he changed it
  without a note). Derived, not stored: a run with no error and at least one skipped person.
- **F3 — the rule is applied to every close a required field can block**, not only the three named
  on the page (ticket, task, unit): the change's close and the license / agreement closes follow
  the same pattern. **Why:** his answer was "make all three behave like the task"; leaving a fourth
  and fifth card on the old pattern would recreate the question.
- **H2 — pin to 1.3.6, in a `.bun-version` file** (the lead's call). **Why:** every local gate of
  round three ran on 1.3.6; pinning CI down to it changes nothing on this machine. **Rejected:**
  pinning to CI's 1.4.5 — it needs a tool upgrade on Phil's machine, which he did not ask for.
- **No `SCHEMA_VERSION` change in this pass** — Phil is evaluating the live build; a bump would
  reset what he has entered in the demo. An agent that needs one stops and asks.
