# Worklog — RelayHQ

Append-only. Newest last.

Earlier entries (2026-08-16 to 2026-08-23/24) are in [`archive/worklog-2026-08-16-to-2026-08-24.md`](archive/worklog-2026-08-16-to-2026-08-24.md).

---

## 2026-08-25/26 — The v2 round's gate and seam pass: the last three-panel record page, and four collapsed duplicates

Eight agents built the multi-company round in parallel (companies + grants, workspace + time,
portal card, proposals + shelf, catalog push-down, estate, projects). This entry covers the closing
pass that ran every gate, hunted the seams that only appear once the parallel work is combined, and
walked the demo in headless Chrome.

**All six gates green, in the order CLAUDE.md sets:** `smoke 2035 passed` · `engines 136 passed` ·
`bun run build` clean · `render-check 30 routes ok` · `width-check 12 routes hold their shape` ·
`BASE=/relayhq/v2/ bun run build` clean. `public/shots/` regenerated (6 shots).

- **The last three-panel record page is gone.** `src/views/Changes.jsx` still rendered a change as a
  full-page takeover — an early `if (selectedId) return <ChangeDetail …>` that replaced the register,
  whose body was `@3xl:grid-cols-3`: two columns of substance and a right rail of schedule, affected
  items, links and people. That is exactly the shape Phil's standing rule rejects, and a change IS a
  record. It is now `ChangeCard`, a `Modal` over the register, one scrolling column ordered
  *where it stands → what it is → how risky → when → how → who signs it → what it touches → what
  happened*, with the lifecycle transition as the single footer decision and the other three actions
  behind the footer's overflow. `Window` was promoted out of the right rail because "when" is the
  second question anyone opening a change asks. Four new smoke guards keep it a card; one new
  render-check route (`#/changes/list/chg-1046` → "What is changing") proves the deep link opens the
  card and not the page. Each guard was negative-tested.
  **Not done, deliberately:** Affected / Linked records / People are three panels rather than one
  read-only Facts grid, because each carries its own write path. Boiling them down means rewriting
  three editors, which is not a demo-eve change.

- **Four duplicates collapsed.** (1) `src/views/Workspace.jsx` carried its own `GRANT_LABEL`,
  `GRANT_RANK` and `GRANT_TYPE_LABEL` beside `src/lib/grants.js`'s `RUNG`/`TYPE_LABEL` — so the desk
  called the third grant "Catalog" while the company card called it "Catalog & config", and coloured
  `count` gray where two other screens coloured it slate. All three now derive from `RUNG`, and
  `accessFor()` asks `canSee()` instead of reading `org.grants` a second time. (2) `pushdown.js`'s
  `GRANT_WORDS` was a third spelling of the same four rungs; derived now. (3) `Monogram` and
  `CompanyCell` — the company column — were written byte for byte in both `Workspace.jsx` and
  `Projects.jsx`; they moved into `src/ds/primitives.jsx`, where visual construction belongs.
  (4) `src/lib/grants.js` imported through the `@/` alias, which only Vite resolves; a gate importing
  a lib file directly under bun could not, so it is relative like every other module in `src/lib/`.

- **A writer with no reader.** `src/components/ActivityFeed.jsx` shipped complete — actor resolution
  across the directory, the contact roster and the automations, day grouping, entity colouring — and
  **nothing in `src/` imported it**, while the grant grid, the push-down, the workspace and the
  proposals module all grew an `addTo('activity', …)`. It is now mounted as the company card's last
  block, *What changed here*. Which company an audit line is about is DERIVED (target id → the
  record → its `orgId`), never stored: stamping a company on the log would be the same fact written
  twice, and the copies would disagree the first time a record moved.

- **A live cross-company leak, closed.** `Portal.jsx`'s `asset` intake field falls back to
  `assets.slice(0, 40)` when the requester holds no device. That was written when all 52 assets were
  Northwind's; the estate now holds 60 across four companies, and indices 38–39 are Lumen kit — two
  Lumen asset tags reachable in a dropdown. The pool is now scoped to the requester's company at the
  boundary rather than in the leaf, so no field type added later can reintroduce it.

- **A layout bug both gates were blind to.** `ModuleHeader`'s band 1 is a three-column grid whose
  centre track was `auto`, so it sized to the view control's max-content and never yielded: at 1024
  `#/workspace` measured **19 / 690 / 19** — the scope control clipped to a sliver, the primary
  action squeezed to nothing — while `width-check` reported a steady 97px and two control rows,
  because it measures HEIGHT and control-row count. Tracks are now
  `minmax(150px,1fr) minmax(0,auto) minmax(150px,1fr)`: the same header measures **150 / 428 / 150**
  at 1024 with the LensBar scrolling, and 1440 is byte-for-byte what it was (227 / 690 / 227).
  `width-check` now measures the track widths too and fails a starved side track; reverting the
  header makes it report 3 failures.

- **One guard was rewritten rather than satisfied, and this is the reasoning.** Smoke asserted the
  header's track list as a single literal string under the name "centres its nav with equal grid
  tracks". That asserted more than it meant — the invariant is that the two SIDES are equal, not that
  the centre is spelled `auto` — and `auto` was the bug. The guard now asserts the three things it
  actually means, including that the centre can shrink and that the sides carry a floor. It is
  strictly stronger: it catches the old string, which the old guard required.

- **Fixture facts re-verified against the combined seed**, because six agents moved it: SLA outcomes
  still **6 breaching · 1 at risk · 3 paused · 5 stopped · 8 within target**; Rule 0 intact —
  `knowledge 31`, `subforms 38`, unchanged after smoke drives every push-down writer; every record
  in every company-scoped collection carries an `orgId`; assets are **60** (52 NW · 3 LR · 3 HC ·
  2 PL) and every surface that prints an estate count derives it.

- **The demo was walked by clicking, in headless Chrome, not asserted from source.** All seven steps
  work. The one worth knowing: the `count` rung had never been exercised by the fixture. Flipping
  Halcyon's Tickets grant to Count on the company card writes
  `Alex Rivera changed Tickets · Work → Count · agreed by Owen Fitzgerald · Aug 16, 2026`, the card's
  visibility line becomes *"3 records — the number only. We cannot open them or act on them."*, and
  the ticket desk **drops TKT-4809 and prints "Halcyon Clinical · Tickets · 3 records · content not
  shared."** Restoring the rung brings the row back. Time logs and rolls up (2 entries 1h 10m → 3
  entries 1h 30m on the card; 17 → 18 entries and 15h 55m → 16h 15m on the Time lens). Accepting
  PRO-1003 wrote contract 17.

- **Next / still open:** the change card's Affected·Links·People boil-down; a `Changes` view over the
  activity rows now that something renders them; `Monogram` is still spelled three more ways
  (`Companies.jsx`, `Catalog.jsx`'s `CompanyMark`, `Assets.jsx`'s `CompanyChip`) — those are genuinely
  different designs of one idea and want a decision, not a merge; `plan.md` was not updated this round.

---

## 2026-08-25/27 — v2: multi-company mode shipped, and the record became a card

**The session that turned the journey layer into a product.** It began with 48 journeys and ended
with a live v2 Phil demoed, by way of a design rule he set partway through that invalidated a lot
of what had already been built.

- **Changed:**
  - **v2 is live** — `https://pbueschel.github.io/relayhq/v2/`, built alongside v1 from one Pages
    artifact. Multi-company (`organizations` as a 5-row tree with `parentId`, `settings.selfOrgId`,
    `orgId` required across nine collections, a 4×4 grant grid on the child's own row), the pop-up
    card record, billable time (`timeEntries`), and `proposals`.
  - **166 screen mockups** in `docs/design/mockups/`, all composing from one `kit.css`.
  - **Eight Portal screen specs** (`docs/design/specs/2026-08-25-portal.md`), and the CRM /
    multi-company brief in `docs/research/`.
  - **Twelve E13 items closed** (W9.3, W9.8, W9.11, W13.2, W13.4–W13.7, W13.10–W13.13).
  - **Vireo Health → Halcyon Clinical**, 519 replacements, renamed not deleted so referential
    integrity held.
  - Gates: **smoke 842 → 2037**, engines 99 → 136, render-check 15 → 30 routes, width-check 4 → 12.

- **The rule that reshaped the session.** Phil, on seeing three-panel record screens: *"Never NEVER
  agree to build a three panel page like these to display ticket/task information again."* The
  record is **list → pop-up card → scroll**, and the same card serves the issuer and the agent. It
  is in `CLAUDE.md`, not in a spec, **because a spec is what got it wrong** — the 2026-08-23 screen
  specs read E12's "records are pages, not modals" as a rejection of modals and built three panes,
  and 166 mockups rendered them faithfully. 44 mockups were rebuilt; the app's one real violation
  (`Changes.jsx`, a literal `@3xl:grid-cols-3`) is now a card.

- **Bugs found by looking rather than by testing.** Phil's eye caught two the gates could not:
  row dividers rendering in the TEXT colour (Tailwind v4's preflight is `border: 0 solid`, so
  `divide-y` with a `border-*` class falls through to `currentColor` — 22 call sites), and a
  cluttered header saying "Company" twice. Both now have guards.

- **Next:** Close **W14.1**. `plan.md` W13.14's acceptance criterion still describes the "What we
  already know" block Phil had cut, and `test/smoke.js:1083` still asserts Workspace reads
  `knowledgeIds` — so the next session will re-add the block believing it is required. Either
  re-point the guard and delete the read, or re-spine W13.14 to describe the closed pill that
  replaced it. Read `docs/decisions.md` 2026-08-26 first.

- **Held/blocked:** Nothing blocked. **v2 is authorised and live** — Phil pushed it. The landing
  pitch on the empty hash route stays held, unchanged. Four artifacts (Journey Map, Forty-Eight
  Journeys, E13 Work Items, CRM brief, Journey Walkthroughs) are private to Phil with URLs in
  plan.md's Held section. The multi-company canvas is specified and undrawn (W14.8); its 26
  artboards live in the session scratchpad and **will not survive it** unless moved into
  `docs/design/specs/`.

---

## 2026-10-26 — The record rule became data (backfilled 2026-11-27)

**Backfilled from commits `cd56c19` and `66d2192`; no entry was written at the time.** Phil reviewed
the 08-27 build as not holding to the workspace's design in Knowledge, Learning and Forms. The rule
moved from prose into `test/record-rule.js`, read by smoke and by a new browser gate,
`test/card-check.js`; two exceptions were granted (Products & Services, Automations); E15 was opened
in `plan.md`; the Knowledge card mockup went up for Phil's review and has not been answered. Decision
recorded in `docs/decisions.md` the same day.

---

## 2026-11-27 — Navigation audit: three clicks from the nav bar, and what a real mouse found

**An analysis session. No file under `src/` or `test/` changed.** Phil asked for the demo's
navigation to be measured against the simplicity of Products & Services before any infrastructure
is built, and restated the rule partway through: nav bar item → menu if required → item from the
list → the pop-up card, and never off the page to show an atom (`docs/decisions.md`, 2026-11-27).

- **Changed:**
  - **The audit** — `docs/design/2026-11-27-navigation-audit.md`, with its evidence in
    `docs/design/nav-audit/`: eight code maps (596 destinations across 16 modules, plus 23 shell
    paths), a rulings sheet, and the replay result for every path.
  - **Two tools** — `scripts/nav-replay.js` replays a map's click paths in one headless Chrome with
    real mouse presses, a fresh load and cleared storage per path; `scripts/nav-aggregate.js` turns
    a replay into the audit's table. Neither is a gate yet.
  - **`CLAUDE.md`** carries the restated rule. **`plan.md`** gains E16 (thirteen proposed items) and
    has W9.2, W9.7, W9.12 and W12.5 ticked as found already built; W13.7 is annotated as only partly
    met.
  - **A private review artifact for Phil** with the thirteen recommendations and a twelve-module
    target map, each answerable in place. URL in `plan.md` Held.

- **How it was done.** Nine agents: eight each read one cluster of modules and wrote every
  destination as a replayable click path; one compiled the standing rulings. The lead then replayed
  all of it serially. 554 of 562 replayable paths reached their destination; the eight that did not
  are seven real faults and one undiagnosed.

- **What it found.** 74.5% of destinations are within three clicks of the nav bar. Of 76 mapped ways
  of opening a record, 49 give a card in place, 25 replace the page and 2 land elsewhere. 45 paths
  end in a different module from where they began. The address's second segment means six things;
  search opens the right record for 201 of the 517 it indexes. The yardstick itself is half built:
  a catalog item's knowledge row leaves the module and its request-form row cannot be opened.

- **The gates were green throughout** (smoke 2096 · engines 136 · build · render-check 30 ·
  width-check 12 · card-check 11 passed, 5 owed) **while replay found eleven faults.** Four only
  exist for a real press, which `card-check`'s `element.click()` never makes: the Reuse map blanks
  the whole app (`a` the atom shadows `a()` the accent helper, `Knowledge.jsx:527`, and there is no
  error boundary); a task inside a project will not open (`Projects.jsx:1011` passes the task id as
  `params`); a CAB vote and a Delegate both close their card, and at a person's press length
  (120 ms) neither is recorded. A first pass with instant presses recorded both and hid that — the
  press length is now a probe option.

- **Next:** read Phil's answers from the artifact (`ArtifactData`, collection `responses`) and turn
  the approved ones into E16 work. Proposed first step is W16.12 (the eleven fixes) with W16.1 (the
  replay as a gate).

- **Held/blocked:** every E16 item waits on Phil's answer; three of them (R6 tier count, R9 portal
  home, R5 Service Catalog nav) reverse or touch earlier decisions. Four commits are now unpushed —
  pushing deploys, and waits for his word. One portal path (`portal.action.ticket-reply`) did not
  replay and was not diagnosed. `docs/design/nav-audit/rulings.md` §6 lists twenty record-keeping
  gaps; only the four plan ticks and the 10-26 backfill above were closed this session.

---

## 2026-08-17/18 — Nine commits after the third session's entry (backfilled 2026-11-28)

**Backfilled from commits `6a0429e` to `e186e46` (2026-08-17 18:38 to 2026-08-18 10:44); no entry was
written at the time.** Figures are as each commit message reports them, not re-run.

- **Changed:**
  - **Palette** (`6a0429e`) — the neutral ramp moved from `gray` to `stone` and the header became one
    flat surface. The decision was recorded that day.
  - **Workspace rows** (`1a854bb`) — every row names its service type as a chip and its queue;
    `queueName` and `typeLabel` became fields on the item.
  - **Three fixes** (`3086e8d`) — the "Hangs off" chip overflowing its cell; an approval panel
    showing a failing condition on a running approval (`apr-2` and `apr-5` gained `annualAmount`,
    with a smoke guard); and the catalog editor, where audience became an inline control,
    `AudiencePanel` was removed and the description became click-to-edit on every node type.
  - **Priority** (`1df924e`) — four escalating marks on the `PRIORITY` map; two glyphs drawn in the
    new `src/ds/glyphs.jsx`.
  - **Subforms** (`68c480a`) — `raises` and `fulfils` on all 38 subforms; `MDL` and `LIC` promoted to
    `src/store/seed/ids.js`. Smoke 515 → 612.
  - **Service requests** (`b16cee7`) — the catalog lists by what an item provisions;
    `raiseServiceRequest()` in `src/lib/servicerequest.js` raises one by hand through the same
    approval path as the portal; `nextTicketKey` moved to the shared lib.
  - **Catalog structure** (`b964f44`, `f40f79e`) — Technology's four roots and seven roots to six;
    multi-placement introduced, then replaced six minutes later by copy-and-link (`copyOf`), with the
    guard "one leaf, one parent, one breadcrumb". Smoke 612 → 842. Both rulings were backfilled into
    `docs/decisions.md` on 2026-11-28.
  - **Landing** (`e186e46`) — the headline's cut descender; the three product shots became real
    screenshots (`scripts/gen-shots.js` → `public/shots/`, both themes). The captures exposed two
    bugs, both fixed: the portal's default form, and queue cards listing an intake once per item.

---

## 2026-11-27/28 — Phase 3 built: every record a card in place, nine nav items, one address

**Phil approved all thirteen recommendations of the navigation audit** (`docs/decisions.md`,
2026-11-28) and asked for them to be built overnight on a single-company evaluation build, with the
external customer portal kept testable and anything needing his word listed for the morning.

- **Changed:**
  - **The foundation, by the lead** — `?card=kind:id` in the router (`openCard`, `closeCard`,
    `backCard`, `useCard`); `src/cards/` (one registry of 24 record kinds, one host, the frame's
    back link); an `ErrorBoundary` round every screen; `useDismiss` as a stack, which is what fixed
    the lost CAB vote and the lost Delegate; `settings.multiCompany` (`src/lib/tenancy.js`, `?mc=1`
    turns it on); the sidebar; `docs/playbooks/phase3-build.md`, the contract every agent built to.
  - **Eleven modules, each by one agent in its own git worktree** — My Workspace with Approvals
    folded in as one inbox · Projects (the project is the menu; `TaskCard` is the one task card) ·
    Changes and Problems (read-first cards on one shared anatomy, `src/service/`) · Business Rules
    (four cards, one scroll each) · Assets (one menu, every reference a link, the renewal decision) ·
    Automations (`RunCard`, runs seeded with step data) · Products & Services (atoms open in place,
    Services menu, Category › Sub-category › Item) · Library (`KnowledgeCard`, `RequestFormCard`,
    `PortalFormCard`) · Learning (`CourseCard`, `CurriculumCard`, `LearnerCard`) · the Portal (an item
    in three clicks, every step addressable, the Academy for whoever is signed in) · Search (one
    ranked list, every kind, results open the card in place).
  - **The record** — a twelfth agent applied R13: 125 dated "superseded" notes across the old specs
    and journeys, the styleguide's Rules tab, README, five backfilled decisions and a backfilled
    worklog entry (`docs/design/nav-audit/record-cleanup.md`).
  - **Gates** — `test/nav-check.js` replays every map in `test/nav/` (900 destinations) with real
    presses; `test/search.js` (249), `test/portal-addresses.js` (76) and `test/catalog-guards.js` (36)
    are new browser-less checks, the first imported by smoke. `KNOWN_VIOLATIONS` is empty.

- **Verified on the merged build** — smoke 2283 · engines 136 · build clean · render-check 42 of 42 ·
  width-check 15 of 15 · card-check 23 passed, 0 owed · every module map replays in full with the
  other modules' cards present: portal 86, automations 54, workspace 95, search 55, assets 68,
  catalog 118, learning 71, library 75, projects 82, rules 68, service 124, and the audit's 11
  regression paths. Four destinations cannot be clicked (three drags and an SVG path). Presses
  inside dialogs are held 120 ms.

- **What went wrong, and what it cost.**
  - **The agents hit the Fable usage limit at about 23:50 and sat dead until 08:20.** The build
    finished roughly eight hours late. Two agents had large uncommitted diffs at the time; nothing
    was lost only because the worktrees were on disk. Agents are now told to commit early.
  - **The replayer scored false passes.** A control below a card's fold counted as "in view"; a
    press there hit the overlay, closed the card, and passed. Two agents found it independently.
    Fixed (`5ea9b61`): a press must land on the control. Every map was re-run after it.
  - **One scratchpad, twelve agents.** Generic names collided: one agent's `rm -rf shots` deleted
    another's screenshots mid-replay, and one agent's probes were run against another's build.
  - **The one-Chrome lock is not a queue.** The lead's back-to-back runs starved the agents' for up
    to 45 minutes. It is a lock by `mkdir`; whoever polls first wins.
  - **Merging was not the problem.** Eleven branches, one conflict (two agents edited adjacent
    lines of `test/smoke.js`), because the shared files and addresses were fixed in advance and the
    gates' route lists were kept off limits to the agents.

- **Next:** read Phil's answers from the questions artifact (`ArtifactData`, collection
  `responses`, URL in `plan.md` Held) and act on each "Change it". Then make `nav-check` blocking in
  CI once one run on the runner is green, and regenerate the landing shots.

- **Held/blocked:** 47 decisions await Phil. Not built and waiting on those answers: a person card;
  create flows in Assets; a card for a company or a proposal (multi-company, hidden); file fields in
  the portal. The landing pitch on the empty hash route stays held for sharing. The freeze list of
  W16.13 is not written.

---

## 2026-11-28 — Phase 3 published; two pushes failed first

- **Changed:** `main` is pushed (`0e8782e`) and the evaluation build is live at
  `https://pbueschel.github.io/relayhq/`. Checked in headless Chrome against the live URL: the desk
  renders with nine nav items, Library and the Open portal button, no Companies and no Service
  Catalog; `#/portal/support` renders the Storefront portal with its preview strip.

- **Two pushes failed before it, and neither deployed anything.**
  - **A `node_modules` symlink was committed.** The integration worktree linked `node_modules` to
    the main checkout's; `.gitignore` said `node_modules/`, which matches a directory and not a
    symlink, so `git add -A` tracked it. Fast-forwarding `main` then replaced the real directory
    with a link to itself, and CI's install failed in 15 seconds. `.gitignore` now names
    `node_modules` without the slash.
  - **The push went out past a failing local check.** `bun test/smoke.js | tail -1 && … && git push`
    — the pipe returns `tail`'s exit status, so a smoke run that could not even start did not stop
    the chain. Gate commands before a push are now run unpiped, with the exit code printed.
  - **`card-check` had a race it had never been asked about.** Its first poll read
    `document.body.innerText` before the page had a body; on GitHub's slower runner that threw, and
    the gate reported `workspace: threw: Uncaught` for a card that opens. It had never run on GitHub
    — every commit since 2026-10-26 was unpushed. `waitFor` now treats a throw as "not yet".

- **Also learned:** the advisory `nav-replay` job shares the workflow's concurrency group, so a
  later push sits "pending" until the earlier run is cancelled. It was; it took a few minutes.

- **Next:** read the advisory `nav-replay` job's first result on the runner and, if green, make it
  blocking (W16.1). Then Phil's answers, as in the entry above.

- **Held/blocked:** unchanged from the entry above.

## 2026-11-28 — Round two: Phil's three changes built, the pitch rewritten, published

Phil answered the 47 questions (44 approved, three changed — `docs/decisions.md`, two entries of this
date) and said to publish once everything was merged and green.

- **Changed:**
  - **Users (X5)** — `src/views/Users.jsx`, `src/lib/identity.js`, `src/store/seed/identity.js`,
    people stamped with a status and a source in `src/store/seed/people.js`, four identity
    collections in `src/store/schema.js`. Menu Internal · External · Identity sync; `PersonCard`
    (kind `person`); add by hand; bulk import with a preview; SAML and SCIM settings, field
    ownership, group → role, a simulated sync and its log. Sidebar item under a new Administration
    group (`src/App.jsx`). Saved demo data is version 4 (`src/store/store.js`).
  - **Names are links** — `src/components/PersonLink.jsx`, used by every module; search indexes all
    23 people (`src/lib/search.js`); the learner card and the person card link to each other.
  - **Notes wait for Save (X2)** — `NoteField` in `src/ds/forms.jsx`; applied in Projects, Changes,
    Problems, Learning and Users. The other modules had no field that saved as typed.
  - **A renewal raises a task (AS1)** — `ContractCard` in `src/views/Assets.jsx`.
  - **Landing pitch (X6)** — `src/views/Landing.jsx` rewritten; `scripts/gen-shots.js` takes eleven
    screens at the new addresses and fails by name on a bad capture; 22 pictures in `public/shots/`.
  - **Faults fixed on the way:** `PersonLink` named the previous person after a reassign (a
    `useStore` selector closed over a prop); the top bar's name wrapped at 1024 and 1280px and
    pushed search over the module header — live since the morning's publish, now measured by
    `test/width-check.js`; the Users header wrapped at 1024px; Library reported the portal's
    general request as unused; Enter on a name inside a row opened the row.
  - **Replayer:** `expect_hash`, `expect_dialogs`, `expect_card_text` (`scripts/nav-replay.js`); 42
    name-press paths in nine maps assert the person card itself.
  - **Docs:** `plan.md` W16.14–W16.20; `docs/playbooks/phase3-build.md` §9; `CLAUDE.md` shots
    paragraph.

- **Verified on the merged tree, each run on its own with its exit code read:** smoke 2385 ·
  engines 136 · build clean · render-check 46 routes · width-check 17 routes × 4 widths ·
  card-check 24, 0 owed · nav-check 1068 of 1068 replayable paths across 13 maps (1072 mapped, 4
  drags) · search 263 guards, 578 of 578 records (598 of 598 with `?mc=1`). All eleven landing
  screenshots and the landing page itself were looked at in Chrome; every picture loads.
  Pushed to `main` after these passed, on Phil's instruction ("publish to github when everything
  is merged and green"). What GitHub's run did is the next entry.

- **How it went:** the eleven module agents were reused by name rather than restarted, each merging
  `main` into its worktree first; one new agent built Users; `p3-docs` rewrote the pitch. The usage
  limit stopped Users, Projects and Assets mid-task at about 11:00; Phil reset it and each resumed
  from its last commit. Thirteen branches merged into `p3/integrate` with no conflicts.

- **Next:** read the `nav-replay` job of this push on GitHub (`gh run list`, then
  `gh run view <id> --job <job> --log | grep nav-check`). If it says all replayable paths were
  reached, remove `continue-on-error` from that job in `.github/workflows/deploy.yml`, make `deploy`
  need it, and tick W16.1. Then read Phil's answers to the round-two questions (ArtifactData,
  collection `responses`, ids `U1`… `H1`) before building W16.18.

- **Held/blocked:** the round-two questions artifact awaits Phil (`https://claude.ai/artifact/R6W2eiYZL8e2wK6oLaT9EK`). The landing pitch
  is live and still not cleared for sharing (question L4). The fourteen worktrees in
  `~/Developer/relayhq-wt/` and their `p3/` branches are merged and still on disk; removal waits for
  his word (H1). W16.18–W16.20 are open; W16.4 (Companies, Proposals) and W16.13's freeze list are
  unchanged.

## 2026-11-28 — Round two is live; GitHub's replay missed one path of 1,068

- **Published.** `4537464` went to `main` at 13:29 (48 commits). GitHub's runner passed all six gates
  and deployed at 13:33 (run 46181617612). Then checked on the live site in headless Chrome:
  `#/users` (14 synced, Identity sync, the Administration group); `#/workspace?card=person:con-4`
  (one dialog, "Where this came from", no "cannot be opened here yet"); the bare address (the new
  pitch, first step headed "Three clicks, no more"); four of the new `shots/*.png` answer 200;
  `#/portal/support`. Opened in Phil's browser at his request. The round-two questions artifact
  says so.

- **The advisory replay on GitHub was NOT green.** 12 of 13 maps passed; `test/nav/catalog.json` was
  120 of 121. The miss: `catalog.company.card.person` — in the hidden multi-company layer, pressing
  who made a change on a client's item card — ended with no card open. It passes on this machine
  every time, including with the page's CPU slowed 6× and 12×. **The cause is not established.** The
  run printed one line and nothing about where the path ended.
  - **What was changed, against the three ways it could happen:** the app now marks content that is
    still loading (`data-relayhq-loading` on the view fallback in `src/App.jsx` and on the card host
    while a card's code loads); the replayer waits for that and for web fonts before the first step
    and before it reads the result (`SETTLED` in `scripts/nav-replay.js`). Until now "started" meant
    200 characters on screen, which the sidebar and top bar satisfy alone.
  - **So the next miss explains itself:** a failing path prints where it ended and what was pressed,
    and `test/nav-check.js` passes those lines through. `--cpu N` slows the page for reproducing a
    runner's timing here.
  - Verified after the change, each run on its own: smoke 2385 · engines 136 · build clean ·
    render-check 46 · width-check 17 · card-check 24 · nav-check 1068 of 1068
    replayable paths across 13 maps.

- **Next:** read the `nav-replay` job of the push that carries this entry
  (`gh run list --limit 1`, `gh run view <id> --job <job> --log | grep -A4 -E "nav-check|FAIL"`).
  Green: that is one clean run with the new replayer — W16.1 wants two before the job stops being
  advisory. A miss: it now says where the path ended; fix from that, not from a guess. Then Phil's
  answers to the round-two questions (ArtifactData, collection `responses`), then W16.18.

- **Held/blocked:** as the entry above. Added: W16.1 stays open with this miss listed against it.

## 2026-11-28 — The replay with the new replayer is green on GitHub (one clean run of two)

- **Changed:** nothing in the product. `eddeedd` (the replayer waits for the page's own content;
  the publish record) was pushed at 14:52; GitHub's runner passed the six gates, deployed, and its
  `nav-replay` job reached **1,068 of 1,068** replayable paths across 13 maps (run 46188523136,
  finished 15:28) — including `catalog.company.card.person`, the path it missed on the push before.
  That is one clean run with the new replayer; it does not establish what caused the earlier miss.
- **Next:** read the `nav-replay` job of the push that carries THIS entry (`gh run list --limit 1`,
  then `gh run view <id> --job <job> --log | grep -A4 -E "nav-check|FAIL"`). If it is also 1,068 of
  1,068, W16.1's two clean runs are met: apply Phil's answer to H2 (round-two artifact) — by default
  remove `continue-on-error` so a miss turns the run red, and leave `deploy` needing only `build`.
  Then his other answers, then W16.18.
- **Held/blocked:** unchanged — the round-two questions artifact (17 questions), the landing pitch
  not cleared for sharing, the worktrees in `~/Developer/relayhq-wt/` awaiting H1.

## 2026-12-04 — The questions page has a list for Phil's own changes; the second replay run was green

- **Changed:** nothing in the product. Two things outside it:
  - **GitHub's replay of `d8b2581`** (the docs-only push that closed 11-28) reached **1,068 of
    1,068** across 13 maps (run 46191788405; build, deploy and `nav-replay` all green, finished
    16:05 on 11-28). With `eddeedd` that is two clean runs on the runner with the changed replayer —
    the condition W16.1 was waiting for. The workflow is unchanged: what a miss should do is H2.
  - **The round-two questions artifact, version 4** (Phil: "add a section that will allow me to
    list my changes at the bottom of the questionnaire"): a "Your changes" section after the 17
    questions, saved to a new collection `changes` in the artifact's store (`plan.md` Held has the
    shape). An entry is listed only once the store has it; a failed add, edit or remove is undone
    on the page with the text left in its box. H2's text now says the two later runs were clean,
    and the sticky bar's section links sit on their own row so the added link does not make it
    three rows. Checked before publishing in headless Chrome against a stand-in store (38 checks:
    add, edit, remove, each failure path, numbering, copy; 7 more with no store) and looked at in
    both themes. **Not checked:** a real add from Phil's browser against the live store — the first
    entry he adds is that check. After publishing, `changes` read back empty and `responses` held
    his first three answers (U1–U3, all Approve).
- **Next:** read both collections of the artifact (`ArtifactData`, `responses` and `changes`). Apply
  H2 first if answered (default in the 11-28 entry above), then the other answers and every entry in
  `changes`, then W16.18.
- **Held/blocked:** unchanged — the artifact awaits the rest of Phil's answers (14 of 17 open on
  12-04), the landing pitch is not cleared for sharing, the worktrees await H1. This entry and the
  `plan.md` note are committed but **not pushed**: a push redeploys and reruns the 35-minute replay,
  and nothing here needs either.

## 2026-12-04 — New working arrangement: the lead plans, a team of Opus agents builds

- **Changed:** nothing in the product. `CLAUDE.md` has a new section, **Who does the work**, with
  Phil's instruction of this date and his three answers (an Opus integrator merges and runs the
  gates; push when merged and green is standing; as many agents as the work requires).
  `docs/decisions.md` has the entry. No agent has been spawned under it yet.
- **Next:** read the round-two artifact's two collections (`responses`, `changes`). When Phil has
  answered, write the round-three plan in `plan.md` (W16.18 first if U6 is approved; H2's answer
  decides W16.1; W7.4, rolling the journals, rides in the same round), then brief the team: every
  agent `model: "opus"`, its own worktree, one integrator. The first integrator run also carries
  this date's docs-only commits (`git log origin/main..main`), which are not yet pushed.
- **Held/blocked:** unchanged — 14 of the 17 questions were still open when last read on this date;
  the landing pitch is not cleared for sharing; the worktrees await H1.

## 2026-12-04 — Does running the team on Opus stretch the usage limit? What the docs say

Phil asked whether Opus agents give "more bandwidth from a limit standpoint". Looked up in the
Claude Code docs and help center on this date (by an Opus agent; sources below), not assumed.

- **Changed:** nothing. For the record:
  - Session and weekly limits are **shared across all models**; on top of them each model family
    has its own weekly limit, and Max and Ultra plans have a separate weekly limit for Fable
    (`code.claude.com/docs/en/errors.md`, `support.claude.com/en/articles/11145838`).
  - A subagent's requests count toward the same limits as the main conversation
    (`code.claude.com/docs/en/sub-agents.md`).
  - So Opus agents do not draw on the Fable weekly limit, and do draw on the shared session and
    weekly limits and on the Opus limit. **The docs do not say how much less an Opus request draws
    from the shared pool than a Fable one**, nor how large the Opus limit is.
  - Not established: which limit stopped the team in rounds one and two.
- **Next:** after the first Opus round, read `/usage` (plan usage bars, with attribution to
  subagents) to see what the team actually drew, and size the next round from that.
- **Held/blocked:** unchanged.

## 2026-12-05 — Round three built: Phil's 17 answers, by a team of Opus agents

The first round under the arrangement in `CLAUDE.md` → **Who does the work**. The lead wrote the
plan, the contract (`docs/playbooks/round-three-build.md`) and the briefs, and read every gate from
its file; about twenty-five Opus agents at medium effort built; one Opus integrator merged.

- **Changed** (all on `r3/integrate`, tip `b8ea037`, fast-forwarded to `main` at the push):
  - **W17.1–W17.3** — one answer to "is this person active?" (`src/lib/people.js`,
    `PersonStatusMark`); no picker in any module offers a suspended or deprovisioned person, and one
    already on a record stays there, marked; approvals, rules, automations and Learning's roster
    skip a leaver and say so on the record — including a line on the ticket card when a rule named
    one ("Devon Okafor was not assigned this record: deprovisioned").
  - **W17.4** — a light pop-up on a person's name (`Popover` in `src/ds/overlays.jsx`); the full
    profile is one press further, which Phil confirmed.
  - **W17.9** — comments (signed, uneditable, removable by an Administrator) and notes with version
    history on every card except the ticket.
  - **W17.12** — custom fields: `fieldDefs` / `fieldPlacements`, values on `record.custom[key]`, a
    canonical name and a display name per field (Phil, 12-05), a Configuration page under
    Administration, slots on tickets, changes, units, licenses, agreements, tasks, people and
    companies, required fields that block a close, and a directory attribute mapped to a custom
    person field (F5).
  - **W17.11, W16.19** — renewals: support group, three decisions, the exit form, the pre-filled
    ticket, the end day and the renewal day applied by a pure function at start-up
    (`src/lib/renewals.js`), an audit record kept forever unless Configuration says otherwise.
  - **W17.13** — American spelling in everything a user reads; smoke holds every file in `src/`.
  - **W17.5** — `continue-on-error` removed from the `nav-replay` job. **W17.6** — journals rolled.
  - **Tooling, found on the way:** the click replayer no longer stalls five seconds after Escape,
    Enter or space (`scripts/nav-replay.js`; a service-map replay went from 24 minutes to 6), and
    the Chrome lock is taken atomically (`scripts/chrome-lock-core.js`; the old one let two jobs in
    — 20 of 20 contention runs).
  - `SCHEMA_VERSION` 4 → 7: a browser's saved demo data resets to the sample data on first load.
- **Verified** (the integrator's files in `<scratchpad>/r3-integrator/final/`, read by the lead,
  every one exit 0): smoke 2637; engines 246; build; render-check 49 routes; width-check 19 routes
  and 2 pop-ups; card-check 26 passed, 0 owed; `nav-check` 1211 paths reached across 14 maps (1215
  mapped; the other 4 are the known ones a click cannot replay), 46m 38s. Round two's numbers for
  comparison: smoke 2437 at the start of this round, engines 148, 46 routes, 24 cards.
- **What went wrong, and what it changed:** notices from background jobs and from agents were lost
  all through both days — agents sat idle beside finished runs for up to two hours until the lead
  read their files and told them. The lead's contract also told agents to run the replayer under
  `chrome-lock` (a deadlock, found by `r3-notes`). Both are now rules in `CLAUDE.md` and the
  contract. The first full replay on the merged tree was red on two stale strings in an audit map
  `nav-check` also runs (`docs/design/nav-audit/maps/fixes.json`) — the spelling pass had not looked
  there.
- **Next:** (1) build the round-three questions page — a private artifact with the twelve open
  questions in `plan.md` E17, what was built and how it was verified, and the "Your changes"
  section; the lead writes the wording, an Opus agent builds the page. (2) Take Phil's UI/UX change
  list as it arrives in chat and write each item into `plan.md` as `W17.10.n`. (3) Remove the
  merged `r3/*` worktrees and branches by the safe procedure (clean tree, tip an ancestor of
  `main`, no force) — about twenty-six. (4) Roll the journals again: both are past 500 lines.
  (5) Nothing in E18 (Azure) starts until his UI/UX evaluation is in; then ask him to pick the
  shape (`docs/research/2026-12-04-deployable-uat-architecture.md`, Shape B recommended) and for
  the separate subscription — not TrueVet's.
- **Held/blocked:** the landing pitch is still not cleared for sharing; both artifacts' URLs are
  not to be sent onward; the round-three questions page is owed (plan.md **Held**).

## 2026-12-05 — Round three is live: pushed, deployed, and the replay green on GitHub

- **Changed:** `origin/main` moved `d8b2581` → `a7d2d1b` (a plain fast-forward push by the
  integrator, under Phil's standing go-ahead, after smoke 2637 / engines 246 / build on the pushed
  tree and the full gate set on `b8ea037`; nothing in `src/`, `test/`, `scripts/` or `public/`
  differs between the two). The workflow's comment and step name now say what the replay job does
  (`e4e95d6`).
- **Verified by the lead, not only from the integrator's report:** CI run 47599208298 for
  `a7d2d1b` — `build` success, `deploy` success, `nav-replay` success with the same line as the
  local run, "nav-check: 1211 paths reached across 14 maps (1215 mapped)", in about 46 minutes on
  the Linux runner — the first run since `continue-on-error` came off. The live site serves that
  run's bundle (`assets/index-DAyucpk-.js`, the name in the run's own build log; the round-two
  bundle name returns 404), and its code carries round-three text ("Canonical name", "Post
  comment", "End it", "over its new count").
- **A check that read wrong, and why:** "live bundle name equals local bundle name" came back a
  mismatch. CI installs `bun-version: latest` (1.4.5 on the day); this machine has 1.3.6; the same
  source builds to the same size (755.08 kB) under a different hash. Not stale content — but a
  local build is not the build that ships. Written up as W17.14.
- **Next:** as the entry above — the round-three questions page first; then Phil's UI/UX list
  (W17.10); the worktree clean-up (about twenty-six merged `r3/*` branches and worktrees — ask Phil
  before removing, H1 covered round two's only); roll the journals; W17.14. Nothing in E18 until
  his evaluation is in.
- **Held/blocked:** unchanged — the landing pitch is not cleared for sharing; no artifact URL is
  to be sent onward; the round-three questions page is owed.

## 2026-12-07 — The round-three questions page is published (private) and in front of Phil

- **Changed:** no product code. The round-three questions artifact is published privately
  (`plan.md` **Held** has the URL, the nineteen ids and the two collections). Wording by the lead
  (sections: what he asked for and what is there now; how it was checked; sixteen choices made on
  his behalf; three yes/no items; "Your changes"); page built by `r3-questions` from the round-two
  page; the lead read the whole file against the wording, looked at its 1280px and 400px renders,
  and confirmed with `ArtifactData` that `responses` is reachable and empty. `plan.md`: the E17
  "owed" line and the **Held** entry now say published. CI run 47603179619 (the docs-only commit
  `340faaf`) finished with `build`, `deploy` and `nav-replay` all success.
- **Not verified:** nobody has pressed a button on the published page yet. A saved answer landing
  in `responses` is confirmed only when Phil's first answer is read back.
- **Next:** (1) read `responses` and `changes` on the round-three artifact with `ArtifactData`;
  write each "Change it" into E17 as a build item with an acceptance check and give them to Opus
  agents (`model: "opus"`, `effort: "medium"`, own worktree). (2) `H1` yes → remove the ~26 merged
  `r3/*` worktrees and branches by the safe procedure; `H2` yes → W17.14. (3) Phil's UI/UX list
  arrives in chat → `W17.10.n`. (4) Roll both journals (past 500 lines). (5) Nothing in E18 until
  his evaluation is in; then his choice of shape and the separate Azure subscription (not
  TrueVet's).
- **Held/blocked:** the landing pitch is not cleared for sharing; none of the three artifact URLs
  is to be sent onward; E18 waits on the UI/UX evaluation.
