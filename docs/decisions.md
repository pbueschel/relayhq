# Decision log — RelayHQ

Append-only. Newest last.

Earlier entries are in the archive, oldest first:
[`archive/decisions-2026-08-16-to-2026-08-27.md`](archive/decisions-2026-08-16-to-2026-08-27.md) (2026-08-16 to 08-27) and
[`archive/decisions-2026-10-26-to-2026-11-28.md`](archive/decisions-2026-10-26-to-2026-11-28.md) (2026-10-26 to 11-28).

---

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

## 2026-12-09 — The second round-three pass: what the agents and the lead decided building it, and how its replay gate was assembled

- **The nav-check gate for `fbdef8d` was assembled from per-map replays, not one uninterrupted
  run** (the lead's call). Two full runs were ruined by the laptop sleeping on battery with the lid
  closed (12-07 from 17:18; 12-08 at 14:55 — `caffeinate -i` does not stop a lid-close sleep). The
  six maps that finished before the second sleep count from that run; the other eight were
  replayed one at a time exactly as `test/nav-check.js` invokes them, each window checked against
  `pmset -g log`. **Why:** nav-check is that loop and nothing more; fourteen clean per-map replays
  of one commit are the same evidence, and they fit the awake time available. **Rejected:** pushing
  on six gates and letting GitHub's replay be the seventh — Phil is evaluating the live site, and
  the standing go-ahead is "merged and green", not "mostly green". The whole account, per map, is
  in the integrator's `nav3-summary.txt` and repeated in the worklog entry of this date.
- **A replay that ran with the display off does not count, even with no sleep.** Workspace reached
  116 of 119 once on the merged tree: three long create paths passed the 45 s per-path limit. The
  machine never slept, but the display was off on battery for 14 of the run's 16 minutes (normal:
  under 5). The same map passed 119 of 119 three times on the same commit with the display on, and
  the three paths take 6–11 s alone. No code was changed. **Not proven:** nobody forced the display
  off to reproduce it (it would have blanked Phil's screen); the cause is inferred from the
  timings. **How to apply:** Chrome gates run under `caffeinate -d -i`, and a window containing a
  Sleep line or "Display is turned off" is void. Made executable as W17.20.
- **W17.15, where the acceptance check was silent** (`b-desk-rules`; the lead's rules marked †):
  five doors go through `createTicket()` — portal, New ticket, the pre-filled ticket, New service
  request, Assets › Buy seats†; a group the form preselects counts as chosen, and with no group
  chosen the ticket starts in General and a rule may move it; a desk service request's group comes
  from the service item, not from the form, so a rule may move it, as on the portal; the rules see
  the request's own answers (quantity, priority, description), not an annualized cost, so a spend
  rule fires on the desk exactly when it would on the portal; Buy seats counts Procurement as
  chosen; a kept choice is one history line on the ticket† ("Rule “…” would have sent this to …;
  …, set when the ticket was created, was kept." — "chosen on the form" was rejected because Buy
  seats has no form); the pre-filled ticket's footer says "A routing rule may assign it."†; the
  smoke guard's allow list is `src/lib/rules.js` and `src/store/`, and a new entry needs the lead.
  A click path that asserted the old behavior (`workspace.create.ticket-customer-raised`) now
  asserts the routed result.
- **W17.16** (`b-run-status`): the status is derived by `runStatusOf()` and never stored, so saved
  runs re-derive; the Automations list gains a "Last run › Completed with skips" filter option
  between Succeeded and Errored.
- **W17.17** (`b-blocked-close`): the line shows whenever a required field is empty, not only after
  a press — a refused press scrolls it into view and marks it briefly; one wording everywhere
  ("… is required to close. Fill it in on this card."), replacing "It cannot be retired yet" and
  "It cannot be ended yet"; the agreement's End it is still disabled while its own exit-form
  questions are unanswered (a different rule); a license has no close of its own that checks.
- **W17.14** (`b-pin-bun`): smoke also fails on a `setup-bun` step that names any version of its
  own, and on any number of `setup-bun` steps other than two. **Pinning did not make the builds
  identical** — same commit, same bun 1.3.6, macOS arm64 `index-CfbnzHLM.js` (755,441 bytes)
  against linux x64 `index-oFkJ9X-M.js` (755,439). The cause is not known; W17.19.

## 2026-12-09 — Why one commit built two bundles, and the fix chosen: Vite runs under Bun everywhere

- **The cause, proven** (`b-bundle-diff`, read-only investigation): it was never the bun version.
  Vite's bin starts `#!/usr/bin/env node`; `bun run` and `bunx` honor that when a `node` is on
  PATH. GitHub's runner has one, so CI builds under Node; this Mac has none, so Bun runs Vite.
  Vite writes its preload helper into the bundle from `preload.toString()`
  (`node_modules/vite/dist/node/chunks/node.js`), and the two runtimes return different text for
  the same function — Bun hoists nested function declarations into `let x = function`. That one
  helper (864 bytes against 866) is the whole difference; the other 31 renamed chunks differ only
  by the hash that follows from it, 86 chunks and the CSS are identical. **Evidence:** with Vite
  patched locally to emit the helper's verbatim source, the local build produced the live
  `index-oFkJ9X-M.js` and all 117 live JS files and the CSS matched byte for byte (patch removed
  afterwards). With a fake `node` first on PATH, `bun run build` and `bunx vite build` called it;
  `bun --bun vite build` and `bunx --bun vite build` did not and produced the local bundle.
- **The fix** (the lead's call; W17.19): the `build` script becomes `bun --bun vite build`, the
  workflow's v2 line `bunx --bun vite build`, and smoke fails when a vite invocation in
  `package.json` or `deploy.yml` lacks `--bun`. **Why:** every local gate has always run against
  the Bun-built bundle, so this makes CI ship what was checked rather than changing what is
  checked; it also matches hard rule 1 (bun, not node). **Rejected:** `bunfig.toml`
  `[run] bun = true` — tested, it covers `bun run` but not `bunx`; installing Node on this Mac to
  build like CI — against the machine's rule; leaving the difference and writing it down — the
  cheap fix exists. **Risks accepted:** Vite does not officially support Bun as its runtime (this
  machine has always built that way); the shipped helper is Bun's rewrite of Vite's code; a Bun
  upgrade can change the bundle, which is why the version is pinned. **Not proven until a push:**
  that GitHub's runner then ships the local bundle's name.

## 2026-12-10 — The `--bun` fix is confirmed on GitHub's runner, and the nav gate may be assembled from the tool's own void and rerun

- **Confirmed:** after the push of `9509f22`, CI built with `$ bun --bun vite build` and the live
  JS and CSS are byte-identical to the local build of the same commit. The hypothesis recorded on
  12-09 is now a result; W17.19 is closed.
- **A nav gate made of a voided run plus the rerun the tool asks for counts as the gate.** Since
  W17.20 `nav-check` itself decides which maps completed in a clean window and prints the command
  for the rest; the lead no longer rules on this by hand. **Why:** the judgment is now a check in
  the tool, on the power log, not an agent's reading of timings. The summary still says in words
  that the gate came from more than one run.
- **Worktrees:** Phil's go-ahead of 12-10 covers the six `r3b/*` worktrees, their branches and
  `r3/integrate`. `r3/spelling` is not covered — deleting it needs a force — and stays.

## 2026-12-11 — Product readiness becomes E19; the design guideline is a lens, not yet a rule; reels are read in full

- **E19 exists, and every item says when it must be true** — now, before UAT, before an outside
  user, before a paying customer. **Why:** Phil's eight sources (legal, security, planning, design)
  mostly bite when data becomes shared, and his 12-04 sequence — no E18 build before his UI/UX
  evaluation — stands; a flat to-do list would have read as "all of this next".
- **A design proposal is real code on an unmerged branch, photographed — not a drawn mockup.**
  `design/after` carries `D1`–`D23`, one commit each; before and after are both `gen-shots`
  pictures. **Why:** the global rule that a mockup depicting the product is generated from it; an
  approved change is already built; a rejected one is one revert. **Rejected:** a hand-drawn
  "after" — it would show a product that does not exist. **Cost accepted:** the click-path replay
  is not run on a proposal and is owed before any merge.
- **The "LLM UI Smells" gist is reference, not rule.** It is kept on the branch with its address and
  revision. It does not override "the v1 visual language is preserved, not redesigned", signature
  gradients as a token role, the entity color map or the record card without Phil's word — `D1`
  and `D14` are put to him as exactly that question. What he adopts becomes a smoke guard (W19.16).
- **Reels and videos sent as sources are read in full** — downloaded, transcribed, and their
  on-screen text read from frames — after Phil rejected a captions-only pass. The synthesis goes in
  `docs/research/` in our own words; the videos and transcripts stay out of the repo (it is public,
  and they are other people's work). `yt-dlp`, `ffmpeg` and `whisper-cpp` were installed on this
  Mac with Homebrew for it.
- **Recommended, awaiting Phil — not decided:** leave this demo repo public and start the
  deployable product in a new private one (W19.6); install none of the four tool sets from the
  Heitmann reel (W19.13); legal documents are drafted here and reviewed by an attorney (W19.7).

## 2026-12-11 — A value is shown once, and the value is the control; status and priority carry their color

- **Phil, on the ticket card's band:** *"These items should be listed in the menu with a dropdown
  allowing the user to change them. Having them in two separate places is redundant."* A field's
  current value is shown once, as the dropdown that changes it. This **reverses** the earlier
  answer to the same redundancy — pickers that named the action ("Change status") under a row of
  read-only chips (`pillLabel`, `Workspace.jsx`). Built as `ValuePill` in `src/ds/overlays.jsx`
  on `design/after` (`D24` ticket card, `D25` every other card).
- **Exceptions, the lead's call, put to Phil on the page:** a person's name stays a link to their
  card with Reassign / Change owner beside it, and so does any linked record (a form's queue, an
  approval policy) — a dropdown there would cost the link. A requester's view keeps its read-only
  chips. An empty value loses its old warning color (amber "Not set", red "No category").
- **Phil, the same day:** *"we should have the status and priority pills be a color associated with
  the status and priority (lighter hues of blue, green, yellow, orange, & red)."* Status and
  priority dropdowns are filled with the soft tint of the value's hue (`D26`). **The STATUS map is
  not re-colored** — it is shared by tickets, tasks, changes and more so that a color means one
  thing; its hues already sit in his five, with gray for Closed and On Hold. **`PRIORITY.low` moves
  from gray to emerald** so priority runs green → yellow → orange → red, everywhere Low is drawn.
  **Rejected:** a ticket-only color map (two meanings for one color); blue for Low (it would sit
  beside a blue Open). Low as green and gray for Closed / On Hold are his to confirm on the page.

## 2026-12-11 — Phil's answers on the design page; a portal's home page gets its own look

- **All 26 answered by Phil on the before/after page** (store, slug `f4aecaf1-…`, collection
  `responses`). Approved as built: `D1`–`D13`, `D15`–`D17`, `D19`, `D22`–`D26`. So the gist's
  main rules are adopted for the app — flat color, sentence-case labels, rows not boxes, one
  colored action, no copy that explains the system — **including `D1`, which sets aside "the v1
  visual language is preserved" for gradients inside the app.** The landing page is untouched.
- **Kept against the guideline, in his words:** the Published pill on Library rows — "it's an
  assurance for the worker" (`D21`); the Status column in Users — "those will change over time"
  (`D18`); the portal's background until it can be customized (`D14`). A badge for a normal state
  is therefore not banned outright: it stays where the worker reads it as assurance.
- **Home page customization is a per-portal setting, on the portal's card, listed under
  Configuration › Portals** (Phil: "go", after asking whether Configuration had it). Background is
  wash / plain / tint; brand color is one of eight existing hues; the supporting line is off unless
  switched on. **Rejected for now:** a logo and a background picture — an upload needs a server
  (E18); a free color picker — it would leave the token system (hard rule 3).
- **Next review is the customer-facing views** (his entry `C1`): slideshow, and the portal's
  Service Catalog, Get Help, article and slideshow readers — W17.10.5, a second page, from `D27`.

## 2026-12-11 — Round two answered: the portal becomes one page; uploads come forward; CRUD is a demo requirement

- **Phil answered all 20 round-two items** (store, slug `e5699115-…`). Approved as built:
  `D27`–`D31`, `D35`, `D38`, `D40`–`D44`, `H1`. Changed or extended: `D32`, `D33`, `D36`, `D37`,
  `D39`, `H2`. Withdrawn: `D34`. Four free-text changes `C1`–`C4`.
- **The portal is one page.** The Service Catalog, My requests and Approvals tabs go; their content
  is the home page. **Why, his words:** "I don't see the need for a Service Request tab if it's
  displayed in the main Get Help page and then expands… Help, Requests and Approvals should all be
  on a single page." **Supersedes** the Service Catalog portal entry in the module map he approved
  on 2026-11-27, and settles the question left open since 2026-08-17.
- **A list never states a price or a turnaround in the employee portal.** Cost appears on the
  request form, where the chosen option fixes it; timing is not promised in a list because stock
  and vendor lead times move and "we don't want our agents to be held responsible." The lead's
  reading, to confirm: the external customer portal's prices stay.
- **Pop-up cards hug their content and animate their height; width is fixed.** The first motion
  rule in the product: motion is allowed where it shows the card changing size between steps, a
  quarter of a second at most, never under reduced motion. He asked whether anything should widen:
  the lead's answer is no — a wide table or a landscape slide scrolls or fits inside the card.
- **Portal pictures and logos are built now, in the browser** (downscaled, size-capped, stored on
  the record), reversing the same day's "wait for E18". **Why:** he needs them for the demo.
  **Accepted:** `localStorage` limits; the save path must roll back and say so when a write is
  refused. Storage moves server-side at E18.
- **Create, edit and delete on every page is a condition of the demo** (his word: "viable"). An
  audit comes first; nothing is built from it before he has seen the ranked gaps.
- **Configuration and Administration become two left-side menus** — his direction in place of the
  lead's recommended dropdown. Built as a proposal to photograph, not merged.

## 2026-12-11 — A build agent wraps after every work item; the next item goes to a fresh agent

- **Phil:** "Let's also make sure we're not going to run into compression issues with token
  utilization for the worker teammates. We should have them wrap-session after each work item."
- **How it is done here** (`docs/playbooks/agent-wrap.md`): the agent commits, appends its own
  worklog entry and any decision on its branch, and stops; the lead reads it, updates `plan.md`,
  and starts a new agent for the next item. **Adapted from the `wrap-session` skill in one
  respect — the lead's call, told to Phil:** an agent does not edit `plan.md`, because the lead
  edits it on `main` throughout and a branch copy would conflict at every merge.
- **`.gitattributes` sets `merge=union` on both journals** so several branches appending to the
  end of the same file merge without a conflict. **Accepted:** entries from different branches
  land in merge order, not strictly by time; each heading carries its date and the agent's name.
- **Rejected:** a handoff file per agent (a second journal — the global rule forbids it); keeping
  one long-lived agent per branch and trusting its context (what prompted this).

## 2026-12-12 — Round five answered (13 of 13): a directory never sets a role; role and permission are two things; multi-company comes back to the table

Read from the round-five page's store (`responses`, slug `44d0af95-…`) at about 10:30 CST;
`changes` was empty. Eleven approved, one to change (`E4`), one not now (`E5`).

- **A role or a permission is assigned in RelayHQ and nowhere else** (`E5`, not now). Phil: "We
  want to make sure that our system can't be attacked via a third party bad actor. What if a
  disgruntled employee put themselves in the administrators group because they had permissions
  through the IDP and then they can now edit our system. Role and Perm assignments stay in our
  platform only." **So:** the builder's batch-two change (a sync re-applies roles through the group
  mapping) is withdrawn, and the group-to-role mapping on an identity provider goes with it. **The
  lead's reading, told to Phil:** a person a sync creates arrives as a Requester; a sync still
  updates name, department and manager and still deactivates someone the directory removes
  (that direction only takes access away). **Rejected:** keeping the mapping for creation only —
  the first sync after someone joins the administrators group is the attack he describes.
- **Role and permission are different things** (`E4`, change). Phil: "This should just be Agent
  and Requester. Roles and Permissions are different things. Role assigns the license to make
  someone an Agent, then Permissions need to be applied to that person, and that should only be
  able to be done by an administrator, so this will necessitate a pop-up for assigning the user
  permissions, which need to be defined somewhere in the Administration menu." Today a person has
  one of four roles (Administrator, Agent, Manager, Requester) and "administrator" is a role.
  **Not built until designed:** what the permissions are, how they are grouped, and where in
  Administration they are defined go to Phil on the next questions page (W17.10.17). It also
  touches round four's `N1` (the Administration menu), which he has not answered.
- **A time entry is one line, with chargeable as a switch at its right** (`E3`, approved with a
  note). And: "this chargeable toggle is a configuration item. It needs some deeper thought, as if
  we were to offer this to an MSP/Consultancy firm, they would need to toggle it off for internal
  and external projects or at the client level." The layout is built now; where chargeable is
  switched on and off (company, project, agreement) is a question for the multi-company round.
- **An edited title or description must show as a note** (`E1`, approved "as long as the edit
  shows as a note"). As built, each edit writes a system line in the ticket's conversation, by
  time, naming who changed what. The lead reads that as meeting his condition and has told him so;
  if he meant an entry in Notes, it is a small change.
- **The proposal editor is approved but not in the product's style** (`Q1`) — to be restyled.
- **Approved as shown:** `E2`, `I1`, `K1`, `K2` (so a contact may move to another company, which
  is what makes a company deletable), `L1`, `L2`, `L3` (departments stay locked when the directory
  supplies them; the demo data gains one made by hand), `S1`.
- **Multi-company, managed service provider and consultancy questions are reopened** (Phil, in
  chat, the same morning): the client-specific items in this round "are going to lead into
  multi-company/Managed Service Provider/Consultancy questions that we need to iron out that we've
  sidelined." The layer was switched off on 2026-11-27, the 08-25 brief's seven questions to him
  were never answered, and its spec was lost with a scratchpad (W14.8). **Next:** an audit of what
  the switched-off layer does today, a short market read on the three things his notes raise
  (chargeable defaults, license versus permission, directory-driven access), then one questions
  page (E20). Nothing in that layer is built before his answers.

## 2026-12-12 — Round three answered: all seven approved as shown

Read from the round-three page's store (slug `680f0ce2-…`) at 10:46 CST: `P3` the portal on one
page, `P1` Back at the top left and close at the top right, `P2` cards hug their content, `D32`
no price or timing in list rows (both portals), `D39` readers start with the content, `D36` a
request in one line, `P4` catalog text is editable. No notes; `changes` empty. `design/after`
(`f1afa96`) is cleared to merge. The two calls the lead did not list as items (request-form rows
in a topic card keep their approval and queue chips; a service category's text is edited in a
dialog, not a card) stand as built unless he says otherwise.

## 2026-12-12 — Round four answered (13 of 13): everything approved but one question; Assets gets a second pass

Read from the round-four page's store (slug `a3ae867a-…`) at 11:42 CST; `changes` empty. Twelve
approved, `N2` to change.

- **Approved as shown:** `U2` New portal, `U3` the refused upload, `N1` each area gets its own
  left-side menu, `A4` the Models tab, `A5` tickets and people stay without a delete, `T1` the
  dark theme ("This looks great"), `T2`, `T3`.
- **`N2` (two names to settle) was a badly made question, not a rejected idea.** Phil: "This
  question needs to be corrected, I'm not seeing the correct corresponding screen to show the
  change." The page showed only the menu as it is, with nothing marked and no picture of the
  recommendation. **So:** the recommendation is built on its own branch and asked again with a
  before and an after of the menu.
- **`U1` approved, with an addition:** "We should have a preview page option so that the admin
  can see what this looks like before saving." A follow-up item; the upload merges as built.
- **`A1` approved, and it opens a second pass on Assets.** Phil: "We need a bulk import option
  for hardware, and we need the ability to attach documents for things like invoices,
  agreements, and contracts. We also need a consumables option for things like mice, keyboards,
  and headphones, and monitors that don't require serial numbers or asset tags. We may need to
  work out an import from [the sentence stops there] We need to figure out a way for Service
  Requests to be tied to Software and Hardware Assets where applicable. I know that we have them
  generally, but I'd like to see an artifact created that walks me through the end user journey
  for how this is done."
- **`A2` approved, with a rule:** "I don't think we should be able to edit the serial number or
  purchase price if imported from a csv/invoice." A field that arrived by import is locked and
  says where it came from, as a directory-owned field on a person already does.
- **`A3` approved, with a rule:** "We need to keep track of deallocated hardware to show
  hardware that has been removed from inventory/systems. This matters for audit trail purposes
  when tracking things like servers." **The lead's reading:** hardware that has ever been in use
  is retired, not deleted — kept, dated, with who and why, out of the everyday lists; delete
  remains only for a unit entered by mistake that nothing has ever pointed at.
- **The merge is unblocked.** Rounds three, four and five are answered. Order chosen by the lead:
  first `design/after`, `w17/portal-home`, `w17/crud` and `w17/dark-theme` together, gated and
  pushed; then `w17/admin-nav` reapplied on top of that tree by a fresh agent, because it and
  `w17/crud` both rewrote the same click-path maps and merging two rewrites of one JSON file is
  worse than redoing the mechanical one. **Rejected:** one merge of all five — one fewer
  50-minute replay, but a failure could not be attributed.
## 2026-12-11 — D32 in both portals: what counts as a "list row", and the request-form rows that keep their approval chip

- **One rule for both portals, no flag.** With D32 applied to the customer support portal too, the
  employee and customer portals behave identically on list rows, so the `PortalExternal` context is
  removed rather than left carrying `false` everywhere. A topic card's own turnaround line goes in
  the customer portal as it had in the employee portal.
- **The request-form rows inside a topic card keep their approval chip and queue chip, in both
  portals.** They are the forms a person raises the request with — the place D32 keeps the approval
  — and the employee-portal change (`1deb9ca`) did not touch them. **Rejected:** stripping them too,
  which would hide the approval until after the form is opened, against the brief's "the place where
  a person actually raises the request keeps the price and approval". Phil may rule otherwise.
- **The service card (`LeafServiceItem`) and the receipt keep Cost, Delivery and Approval
  unchanged** — the one place the price shows, before the form.
## 2026-12-11 — portal-home: choices in W17.10.3 / W17.10.10 the briefs left open

- **Who may change a portal's home page look: an Administrator or the portal's owner.** The portal
  card had no edit permission before this. Everyone else sees the values as read-only text.
  **Rejected:** Administrator only, which would stop an owner styling their own portal; no gate at
  all, which the brief ruled out.
- **The Color wash is a new generated accent role, `wash`** (light `-200/60`, dark `-500/30`).
  `soft` (`-50`) was too faint to read as a background, and full `-200` was louder than the default
  wash. **Rejected:** opacity classes in the view (a view must not build colour), and `softStrong`
  (still faint in light).
- **The logo is stored as PNG, not JPEG.** The brief said "same pipeline", but a JPEG loses
  transparency and the brief also wants the brand color behind a transparent logo.
- **The size limits are measured on the stored data URL**, not the decoded bytes. The data URL is
  what localStorage holds and what can be refused.
- **A refused media write never reaches the in-memory state.** The new `patchInDurably` writes to
  localStorage first and applies the patch only on success. **Rejected:** changing `persist()` for
  every write, a behaviour change the brief did not ask for.
- **The Configuration header clipping at 1100 px is not fixed here.** Base `be76a91` clips the same
  way on Configuration › Library; the menu row scrolls. Picture:
  `scratchpad/portal-home/shots/base-be76a91-cfg-library-light.png`.
- **Picture chosen with nothing uploaded draws the default wash**, labelled "Picture not uploaded —
  default wash". The upload control is shown at once.
- **W17.10.11 (proposal, `w17/admin-nav`):**
  - The main sidebar's Configuration entry opens Portals, the first row of its menu. A bare
    `#/configuration` still lands on My Workspace's cards, because `test/record-rule.js` and the
    configuration map's landing path depend on that.
  - "Back" shows the main menu without leaving the page.
  - Administration's rows are "Internal people / External people / Identity sync", so the existing
    click paths ("Internal", "External") still find them.
## 2026-12-11 — crud, W17.10.12.0: what a delete does to what pointed at the record

- **One helper, one rule for every kind** (`src/lib/deleteRecord.js`, `planDelete` pure, `deleteRecord`
  applies it): an id in a list is dropped; a single reference is cleared to `null`, except a queue's,
  which falls back to the default queue everywhere it is named (tickets, forms, service items,
  problems, changes, rule actions, approver stages, support groups); a list entry that exists only to
  name the record goes (a ticket or task link, a proposal line for a deleted service item, a rule
  action that ran a deleted workflow or started a deleted approval policy, a seat allocated to a
  deleted place); records that belong to it go with it (a project's tasks, a task's subtasks, a
  course's enrollments, a workflow's runs, a change's approvals, any record's comments and note
  versions, a deleted catalog node's company copies). **Why:** the brief asked for one helper; a rule
  stated once per reference shape, not per kind, cannot miss a field a later feature adds — the test
  scans the whole store for the literal id. **Rejected:** a hand-written reference table per kind —
  the seed already has ~60 reference paths and would drift.
- **Logs are not rewritten:** `activity`, `automationRuns`, `syncRuns`, `identityChanges`,
  `lessonRecords`, and any `history` / `revisions` / `audit` field keep naming a deleted record.
  `lessonRecords` is on that list because Learning's own rule (Learning.jsx) is that what someone read
  stays on record whether or not a course still asks for it. The test declares the same list
  separately, so the helper cannot widen it unseen.
- **Refused, not cleaned:** the default queue, and an asset model a unit still uses (with the count).
- **A request form's confirmation** said "Submitted tickets are unaffected"; a deleted form now
  clears `ticket.subformId`, so it says "Submitted tickets keep their answers." The queue's said rules
  "will stop routing"; they now move to the default queue, and the line says so with the count.
- **The reader check is a server render** (`react-dom/server` under bun, `jsconfig.json` mapping `@/`):
  every module page and the card of every touched record must render over the post-delete state.
  It runs inside `test/engines.js`, so CI runs it. It does not run effects or clicks; the Chrome
  gates still own those.

## 2026-12-11 — crud, W17.10.12.1: choices in Assets create, edit and delete the brief left open

- The unit and license fields keep the label **Contract** (the tab and the facts already say it);
  the buttons and the agreement card say **agreement**, as the brief and the card's text do.
- A **site** license is created without a seat count (the seed stores `null` for site licenses);
  every other model requires at least 1.
- Added beyond the brief's field lists: **Type** on a new agreement (lists and subtitles print it),
  **Time zone** and **Desks** in the location's edit grid, and a unit-level **End of life**
  (`asset.eol`) that overrides the model's; the brief listed end of life as a unit edit, and the
  model's date is shown as the fallback.
- **Edit details / Done is the neutral outline** on every estate card (the person card fills Done):
  the design rule of 12-11 allows one colored action per card, and the footer's is it.
- **Models** sits second in the Assets menu, after Hardware, because a model is a kind of hardware.
- Cover is stored both ways today (`asset.contractId` and the agreement's `assetIds`/`licenseIds`);
  every edit writes both in one update, and only the agreement a unit names is moved when it changes.

## 2026-12-11 — crud2, W17.10.12.2: choices in editing tickets, tags, time entries and roles the brief left open

- **A role set by hand** (built as the brief described; nothing in the code prevented it). The person
  carries `roleSource: 'hand'`, `roleSetAt`, `roleSetById`, and `roleMapped` — what the group mapping
  gives — so "Use the mapping" returns to it. A synced person created from now on stores
  `roleGroup`; one synced before that (every seeded person) is credited to the first mapped group
  that gives their role, or the provider's default — a guess, since the seed never stored groups.
  **Sync:** before this, a sync never changed a role after creation. A waiting change that carries
  `groups` now re-reads the role through the mapping, unless it was set by hand: then the role
  stays, the log entry says why ("left alone: Role was set by hand…"), and `roleMapped` is updated
  to today's answer. Without that, "a later sync leaves it alone" would have been true only because
  syncs ignored roles altogether. **Audit trail:** the same `syncRuns` log identity changes use, one
  run per change with trigger `hand`, `providerId` the person's (or null), `simulated: false`; the
  Identity sync log lists them ("Role set by hand"), so its "N syncs" count includes them.
  **Who may:** `isAdministrator(signedInPerson)` — the demo signs in as an Administrator, so the
  dropdown shows; anyone else sees a plain chip. A role moving to or from Requester adds the person
  to, or removes them from, `agents`, the list work is assigned from. **Rejected:** storing a
  person's directory groups to compute the way back exactly — the seed has none to store.
- **Title and description edits** are one store write each (the ticket and its `activity` line,
  `update()`, not `patchIn` then `addTo`), drawn as system lines in the conversation by time, as the
  rule-skip lines already are. Label changes write no activity line: the brief asked for title and
  description, and a line per chip would crowd the conversation.
- **The ticket title edits from the header** through a new `Modal` prop `titleEditor` (the input
  replaces the heading; `title` stays the dialog's accessible name), not by passing a node as `title`.
  Done on an empty title does not close the field, so the refusal stays on screen.
- **`LabelEditor`, `EditToggle`, `CommitInput` live in `src/service/recordCard.jsx`** (the record
  card's parts), and Assets imports them from there. `CommitInput` gained `multiline`,
  `selectOnFocus`, `onRefuse`, `hideLabel`. Labels and tags are kept as typed (trimmed), compared
  without case so "VIP" is not added beside "vip".
- **A time entry's edit** reuses the existing reason rule (someone else's entry, or older than seven
  days) for any change, not only the chargeable flag; deleting asks no reason, only the two-step
  confirm. "Change chargeable" became the entry's "Edit", where chargeable is one of three fields.

## 2026-12-12 — crud3, W17.10.12.3: choices in lists, identity providers, companies and proposals the brief left open

- **How the four lists were stored, and what was chosen.** Ticket labels, task tags and
  departments existed only as words on records (`ticket.labels`, `task.tags`,
  `person.department`); there was no list. The managed list is the words in use plus any added on
  Configuration and not used yet, kept in `settings.lists[kind]` (no new state key, so no schema
  bump and no stored blob dropped). Job functions were already a collection (`jobFunctions`,
  `{ id, label }`) named by id from people, courses and curricula; a rename changes the label once.
  `src/lib/choiceLists.js` holds all of it.
- **Rename reaches the logic that tests for the word.** A rule condition on `ticket.labels`, an
  "Add label" action, a workflow switch on `requester.department` and an approval stage's
  `department_head` department are rewritten in the same write, and the line counts them ("Renamed
  on 3 tickets and 1 rule that tests for it."). Otherwise a rename would silently stop a rule
  firing. **Delete is refused** while a rule, policy or workflow tests for the word (it names the
  first), instead of rewriting the logic: a rule with its value removed means something else.
  Rejected: blanking the condition.
- **Departments are all refused today.** Every seeded department is carried by at least one
  person Northwind directory syncs, so each is "a value the directory supplies" and cannot be
  renamed or deleted here; a department added here can. That is the brief's rule applied as
  written; Phil may find a list of eight locked rows surprising in a demo.
- **Job functions:** refused while a course or curriculum is built for it (with the count), and
  `customer` is refused outright (every external learner takes it). People simply lose a deleted
  one. Rejected: clearing a course's job function — Learning groups courses by it.
- **Scoped cleaning.** Their ids are plain words ("hardware" is a label and a kind of asset;
  "product" is a job function and a catalog node type), so `deleteRecord`'s rule "clear every
  string equal to the id" would damage unrelated records. The four kinds clean only their carrying
  fields (`DELETE_KINDS` `values` / `scoped`), and their `TABLE` rows scan those fields
  (`listRefs`) instead of the whole store.
- **The person card's department** became a pick from the managed list (as a new person's
  already was) when nobody syncs it; it was free text. A synced one stays locked as before.
- **Identity providers.** The draft opens over Users › Identity sync as `DraftCard` (moved to
  `src/service/recordCard.jsx` with `DraftInput` and `EditGrid`), not through `openCard`: a
  provider is shown on the page, it has no card kind, and adding one would need a registry entry,
  a record-rule probe and a card-check path for a record that is never opened as a card.
  Required: Name, Entity ID, Sign-in URL; it starts with email and name owned by the directory and
  no group mapping. With more than one provider each is a row to choose. **Removal** keeps the
  people as entered here (`source: 'manual'`, `idpId`, `externalId`, `linkedAt`, `syncedAt`
  cleared, `detachedFrom: { name, at }`); a mapped role reads "Kept from <provider>" rather than
  "Set by hand", which would be false. Waiting changes (`identityChanges`) stay, as a log.
- **Companies.** The parent pick offers every company, this one included, so "cannot be its own
  parent / one of its own companies" is answered in words rather than made unreachable. "Nothing
  belongs to it" counts contacts, tickets, agreements and proposals (the brief's four) plus
  projects, units and licenses, and companies below it; the operator is refused. A deleted
  company's own catalog copies (`childNodes.orgId`) go with it (CASCADE).
- **Proposals.** Changing a draft's company keeps its lines (the gate re-reads them against the
  new company's shelf) and clears a contact who is not at the new company. The typed confirmation
  wants the key (PRO-1002), as changes and problems do.
- **The service item card** uses RecordFooter's typed confirmation (the item's name), like every
  other card; the list row keeps its own confirm.

## 2026-12-12 — r5-roles, W17.10.15: choices in "a directory never sets a role" the brief left open
- **The role control stands alone.** The person card shows the role (a dropdown for an
  Administrator, a chip for anyone else) with no label beside it. A replacement such as "Set in
  RelayHQ" was rejected: with one way to set a role there is nothing to distinguish, and the SCIM
  panel already says it once.
- **The SCIM panel says it in one line** where Group → role was: "Roles are never taken from the
  directory. Everybody a sync creates is a Requester, a sync never changes anyone's role, and only
  an Administrator changes a role, on the person's card." An empty space was rejected: an admin
  looking for the mapping they remember should learn why it is gone.
- **The log trigger is `role`, shown "Role changed"** (was `hand`, "Role set by hand"); the line is
  `Role: Agent → Manager`, and the run already names who did it. No seeded run used `hand`, so no
  migration.
- **No group list was kept, and the waiting change's `groups` field is dropped from the seed.**
  Nothing read groups for membership scope; keeping a list that does nothing invites someone to
  wire roles back to it. `planSync` ignores any `groups` a change still carries.
- **The sync log's "left alone: …" note is kept** for fields RelayHQ keeps (Phone, Location); after
  this change it never mentions a role. Removing it would have hidden a different, still-true fact.
- **Sam Whitfield's seeded "created" log line loses "role Agent from service-desk"** — history that
  describes a mechanism that no longer exists. Sam keeps the Agent role.
- **Smoke also checks every person's role is one of the four.** Removing the old group/default-role
  vocabulary checks left `PERSON_ROLES` unread in smoke; the new check keeps criterion 9 executable.
- **Landing-page shots not regenerated on the branch** — once after the merge, to avoid binary
  conflicts with the other branches in flight.

## 2026-12-12 — r5-small, W17.10.16: choices in the four follow-ups the brief left open
- **E3: the composer's "default · <why>" line is the switch's tooltip, and the agreement is named
  in the Time line.** One line at the card's width left no room for the sentence. Rejected: a muted
  line under the composer (the owner's complaint was two lines) and a Field hint under the switch
  (it would push the row out of alignment). The Log button lost its spoken prompts ("how long did it
  take?", "a note is required"): a disabled button cannot show a tooltip, and the Duration
  placeholder and the Note field's required mark say the same.
- **E3: Toggle, not EditToggle.** `EditToggle` is the Edit details / Done button; the chargeable
  flag is an on/off value, which is the DS `Toggle` (role="switch"). It gained `ariaLabel`/`title`.
- **K2: the control is labelled "Organization"**, the word the card already uses, not "Company";
  the menu says "Move to another company". The operator is not offered. A failed write says so in
  words and changes nothing. The move does not touch the grant cells a contact agreed to at the old
  company — they record who agreed, when.
- **K2: the refusal sentence.** Tickets and enrollments can be neither moved nor deleted, and every
  seeded company has tickets, so "Move or delete them first." was untrue for all of them. It stays
  for a company whose holdings can all be moved or deleted; otherwise "<Tickets and enrollments>
  stay with the company they were raised under, so it is kept." Rejected: rewriting `ticket.orgId`
  so a company could empty — the brief forbids it, and the company is who the work was for.
- **L3: Field Services is stored in `settings.lists.department`**, the place crud3 built for words
  added on Configuration and not yet carried; no person carries it, so no directory supplies it.
- **Q1: the whole proposal card body was restyled, not only its edit controls.** The edit controls
  (lines, quantities, facts, footer) sit inside blocks that ran content flush to their borders; fixing
  only the controls would have left them in an off-style frame. Read-only blocks (Totals, the gate,
  What acceptance wrote, Comments) took the same `CardBlock` with no change in what they say.
  Kept as they were: the add-a-line list (it closes after a pick; `InlinePicker` stays open, a
  behavior change), the non-draft footers, and the Modal without `record` (adding it changes the back
  link, a behavior change).
## 2026-12-11 — dark-theme, W17.10.14: the dark theme's neutrals are VS Code's default dark, adjusted where contrast or the source said so

- **The ramp is `night-100…950` in `src/index.css` `@theme`**, numbered dark→light the way Tailwind's own
  ramps are (page = `night-950`), not the brief's example of page = 900 — so `night-950` sits where
  `stone-950` did. Only `src/ds/tokens.js` names it; smoke guard 2 now also catches `bg|text|border-night-*`
  in any other file. **Rejected:** naming the steps after VS Code roles — the brief asked for RelayHQ names.
- **`textMuted` #858585 → #A6A6A6.** #858585 (VS Code's line-number grey) measures 2.99:1 on the input and
  4.15:1 on a card. #A6A6A6 is VS Code's own `input.placeholderForeground` / `tab.inactiveForeground`, and
  the lowest grey that clears 4.5:1 on #3C3C3C (4.53:1). Lighter by 0x21 per channel.
- **`textSecondary` #CCCCCC → #BBBBBB.** #CCCCCC beside #D4D4D4 is eight steps apart and reads as the same
  colour. #BBBBBB is VS Code's `sideBarTitle.foreground`, and sits between text and muted (D4 / BB / A6).
- **#2D2D30 (`bgSubtle`, `floatBg`) is kept although it is not VS Code's.** At the commit read it appears
  nowhere in the theme or the colour registry (it is Visual Studio's environment colour); it is kept because
  it falls between the card (#252526) and the input (#3C3C3C) and the brief named it.
- **`#454545` is the menu border, not `widget.border`** — `dark_vs.json` at that commit sets `widget.border`
  #303031. #454545 is used for `borderLight`, `floatBorder`, `rule`, `trackOff`.
- **Values the brief left open:** `textInverse` → `night-950`; `portalCard` → card fill, `night-700` border,
  `night-850` hover (opaque, replacing white at 5%); `portalInput` → `night-600` with a `night-500` border;
  `canvasGrid` #454545, `canvasEdge` #858585 (a line, not text); `HEAD_WASH.dark` → `bg-night-900/40`
  (same 40% lift, on the new card colour); `portalBg` keeps its `via-purple-950/80` (a hue, not a neutral).
- **Not changed, flagged:** the portal hero wash (`WASH` in `Portal.jsx`, 16% sheet / 30% glow) was tuned
  for a near-black page and reads a little muddier on #1E1E1E. It is the brand gradient, not a neutral; its
  strength is Phil's call after the pictures.

## 2026-12-12 — integrate, W21.1: choices the merge brief left open
- **`heroScrim` in the dark theme is `night-950`, not `stone-950`.** portal-home added the scrim
  against the old near-black page; dark-theme rebased every neutral on the night ramp. Keeping
  `stone-950` would fade the picture into a color the page no longer has. **Rejected:** leaving
  the stone value (a stray off-ramp neutral, and a visible band at the hero's foot).
- **The "two explainer hints" are the muted lines under Background picture and Logo** on the portal
  card's Home page section. They are the only explainer sentences portal-home added to the card; the
  tile captions ("Purple to amber", "One you upload") are option labels, not explainers, and stay.
  The red refusal line under each control stays (a failed save must say so).
- **Saved data is dropped, not migrated** (schema 7 → 8): the store's own pattern since v3, and the
  seed is the demo. **Rejected:** a v7 → v8 migration that rewrites picsum addresses and strips role
  fields — more code for demo data nobody keeps.
- **`problems.facet.header-controls` is repointed to "Reassign" plus an eval of the two aria
  names**, not to clicking the priority dropdown: the path is a one-click facet and its meaning
  (the controls are in the strip) is kept; the click is already covered by `problems.edit.priority`.
- **The full replay was run map by map** (`bun test/nav-check.js <map>`, 14 pieces) because the
  agent shell holds a foreground command for at most 10 minutes; each piece took the lock itself
  and checked its own power window. The pieces are recorded separately for the lead to assemble.

## 2026-12-12 — The merge is accepted on fourteen one-map replays; the weakened path is fixed in W21.2
- **Why:** the lead read every gate file on `c826b94`; all exit 0, 1297 of 1297 replayable paths,
  no sleep or display-off in the window. The seven maps run two commits earlier stand because
  `git diff --stat a124ca2 c826b94` lists only `test/nav/service.json` and `public/shots/`. CI then
  replayed everything in one run on `1762b25` and passed.
- **Rejected:** holding the push for one whole no-argument local run — the agent shell cannot hold
  a 50-minute command, and CI does that run anyway. Reverting the repoint of
  `problems.facet.header-controls` — the old expectation could never pass; instead the path gets
  an assertion on its eval (W21.2), because `nav-replay.js` only printed it.

## 2026-12-12 — The asset link is built before Phil is asked; everything past it is asked first
- **Why:** he wrote "We need to figure out a way for Service Requests to be tied to Software and
  Hardware Assets where applicable" and asked for a walkthrough. The walk (W21.5) found the link
  mechanism complete and read everywhere, and the portal writing `links: []` while printing
  "undefined" in the picker and a raw record id on the requester's own card. Those three are
  defects in the thing he asked for, with one right answer each, so W21.10 fixes them on
  `w21/asset-link` and the walkthrough shows today beside the fix (`F1` asks to put it on the demo
  — not merged before his answer). He told the lead on round four's `N2` that a question without
  the screen is not answerable; a walkthrough of a broken journey with the fix only described
  would repeat that.
- **Asked, not built** (`R1`–`R7` on the walkthrough, each with a recommendation): an agent
  attaching an asset to a ticket; raising a ticket from an asset card; which assets a form offers
  (state shown, hardware / software / either, "It's not listed"); fulfilment assigning a unit or
  a seat (warns, does not block); the approval under Linked items; search following the link; the
  agent's New Service Request showing the service's own form.
- **Rejected:** building `R1`–`R7` unasked (each is a design choice — `R4` changes what closing a
  request means); a customer-facing "which device?" now (whether a customer sees company
  equipment is round six's `P` group).
## 2026-12-13 — menus, W21.2: choices the brief left open
- **`expect_eval: true` is a new optional key on a click path, not an `expect_*` reuse.** No
  existing key could check an eval's result. With the key set, the eval must return deeply true
  (`true`, or a non-empty object or array whose values are all deeply true), or the path fails
  `eval-not-true`. Without the key, an eval is still only printed, so no other path's assertion
  changed. **Rejected:** making every eval an assertion. Many evals are diagnostic and return
  strings, and that would have changed what dozens of paths assert.
- **`src/App.jsx` and `src/components/TopBar.jsx` took `3b2b1b5`'s hunks as they were**, because
  neither file had changed since `3b2b1b5`'s base (`git diff --stat 526805c main` lists neither).
  The two views that had changed, Configuration and Users, were edited by hand.
- **Five smoke checks were added beyond `3b2b1b5`'s two**, so the rest of W17.10.11's acceptance
  is executable rather than prose: each area menu's rows, the Back row and heading, the menus'
  addresses, and no header tab strip.
- **The three `?mc=1` users paths got `nav:Back`, not plain "Back".** A plain "Back" step would
  search the page and dialogs first, where other "Back…" buttons exist. `nav:` limits the search
  to the sidebar.

## 2026-12-13 — menus, W21.2 follow-up: how the top bar keeps the breadcrumb clear of the search box
- **The search box is centered on the screen by a fourth grid track, from xl (1280px) up, and in
  the bar below that.** The track is as wide as the rail, less one gap, and sits under the account
  controls. Below xl, a rail that is a quarter of a 1024px window left the breadcrumb no room for
  its first crumb. **Rejected:**
  - keeping `translateX` and padding the crumb track by half the rail: at 1024px that left about
    30px for the crumbs;
  - a viewport-based clamp on the fourth track: a magic number tuned to the current rail width.
- **The crumb track's floor is the separator plus the last crumb**: the first crumb sits in a
  `minmax(0, max-content)` track, so it is the one that gives way.
- **`width-check` checks every route, not only the two the brief named**, and it checks the right
  side too, because the first try at this fix moved the overlap from the crumbs to "Open portal".

## 2026-12-13 — Lead: the portal Preview needs a draft, so W21.4 is asked before it is merged
- **The portal card saves every edit as it is made**, so there was nothing unsaved for a preview
  to show. The lead's brief said otherwise without checking; agent `preview` caught it. Phil's
  words were "a preview page option so that the admin can see what this looks like before
  saving", which only makes sense if the look is held back until a Save.
- **Decided (lead):** on `w21/preview` the home-page look (name, headline, supporting line,
  background, brand color, picture, logo) becomes a draft held on the card with Save home page,
  Discard and Preview; every other field on the card keeps saving as made; closing the card with
  unsaved look changes asks first. The draft is its own commit, apart from the split that lets
  the portal home take a look as a prop.
- **Not merged when green.** He approved the card as built, saving as you type (`U1`). Changing
  that is his call, so it goes on the next questions page with before and after pictures.
- **Rejected:** a preview of the saved look (it shows nothing the portal does not already show);
  a draft for the whole card (a larger change than he asked for, and unlike every other card).
- **Also this date, for W21.3:** the entries under "Cards and fields" are one explicit label per
  module, not derived from card kinds: a plural-noun module gives the singular plus "cards"
  (Project cards, Asset cards, Rule cards, Automation cards, Person cards); My Workspace,
  Products & Services and Library keep their names plus "cards". The lead's first rule
  ("one kind → the kind's label") gave "Automation run cards" and "Business Rules cards"; agent
  `names` caught it.
## 2026-12-13 — importer, W21.7: the hardware import's columns, and why it only adds
- **Columns, in template order** (`HARDWARE_IMPORT_COLUMNS`, `src/lib/hardwareImport.js`):
  `asset_tag` and `model` required — exactly what the New unit card requires — then optional
  `serial`, `status`, `location`, `assigned_to`, `purchase_date`, `purchase_price`,
  `warranty_ends`, `vendor`, `po_number`, `notes`. Every one is a field a seeded unit already
  has; nothing was invented. Not columns: `managedById`, `supportQueueId`, `contractId`,
  `dependsOnIds`, `catalogItemIds`, `eol` — they are set on the card, and a contract or a
  dependency named in a spreadsheet would need its own matching rules. **Rejected:** a column per
  unit field (more rows to get wrong for no ask).
- **The import only adds.** A tag or serial already on a unit, or repeated in the file, is a row
  problem — never an update. A unit has a custody history; overwriting it from a spreadsheet would
  rewrite that history with nobody looking, and W21.6 locks imported serials and prices anyway.
  **Rejected:** the people import's update-by-email behaviour.
- **Matching:** a model by its name or "manufacturer name", a site by name (regions excluded, as
  the New unit card does), a person by email among staff, active only. An unknown model, site or
  email is a row problem; nothing is created on the fly.
- **Status:** In Stock, Deployed, In Repair, In Transit (the New unit card's three plus Deployed,
  because a unit with `assigned_to` is deployed). Empty means Deployed when `assigned_to` is given,
  else In Stock. Deployed with nobody, or someone assigned with any other status, is a row problem.
  Retired and Lost are refused: an import adds units in use or in stock.
- **Dates** read as `2025-03-14` or the American `3/14/2025`, and must be real calendar dates.
  **Prices** allow a leading `$` and thousands commas. Day-first dates are not read (ambiguous).
- **Every problem on a row is listed,** not only the first, so the file is fixed once.
- **The source stamp** is `unit.fieldSources[field] = { source: 'import', importId, at }` for each
  field the file supplied, keyed by the unit's own field name, plus `unit.source = 'import'` and
  `unit.importId` (the person card's pattern). A value the import filled from the model (vendor,
  warranty) is not stamped. This is the shape W21.6 reads.
- **The import record** is a new `hardwareImports` collection, not rows in `peopleImports`: the
  two records have different shapes (no audience, no updates) and every reader of `peopleImports`
  assumes people. Deleting an imported unit takes its id out of `createdIds` like any reference.
- **Stored data v9 migrates a v8 blob** (adds the empty collection) instead of dropping it, because
  the change is purely additive. `MIGRATE` in `src/store/store.js` is where the next additive bump
  goes; a version with no entry is still dropped.
- **The Import control is not role-gated,** because New unit is not: the brief said "shown to the
  same roles that may create a hardware unit today", and today that is everyone who sees Assets.
- **Below 1600px the control is an icon** (Users sheds its label below 1200px): Assets' wider menu
  made a labelled button wrap band 1 at 1280 and 1440 under `?mc=1` (width-check).

## 2026-12-13 — importer, W21.7 follow-up: a field written from another column is not stamped
- **One stamp per filled column, on the field that column names, and nothing else.** When
  `assigned_to` is given the import also writes `assignmentType: 'person'`. That field is worked
  out, so it carries no stamp, the same rule as an empty status that becomes Deployed or In Stock
  and a vendor or warranty taken from the model. **Rejected:** stamping `assignmentType` beside
  `assignedToId` so that W21.6 could lock the pair together. W21.6 can read the lock off
  `assignedToId`, and a stamp on a field the file never named makes the card's count wrong.

## 2026-12-13 — Lead: what was pushed overnight without asking, and what was held
- **Pushed on the standing go-ahead (merged and green):** the left-side menus (his `N1`,
  approved) and the hardware import (his own request on round four's `A1`). Each went out alone,
  so a failed replay could be attributed. **Rejected:** holding the import for one push with the
  branches that wait on answers; they may wait days.
- **Held for an answer although built and green:** `w21/names` (round four's `N2` was asked
  badly and he said so; it is asked again with pictures), `w21/preview` (it changes a save
  behavior he approved), `w21/asset-link` (he asked to be walked through the journey first).
  The test applied: a change he asked for outright, built as asked, is pushed; a change that
  alters something he approved, or that he asked to see first, is shown first.
- **The import has no role gate**, because adding a unit by hand has none. Guarding it alone
  ahead of the permission work (round six, section 3) would be a one-off rule to undo; it is
  round seven's `H2`.
- **Three agents on Chrome at once was a mistake of scheduling, not of correctness.** Every run
  passed, but each agent had commands pushed past the shell's ten-minute limit by queueing and
  went idle waiting. Two at a time from here (`docs/playbooks/agent-wrap.md`).
- **The journals are in merge order, not strict date order** (six 12-11 entries sit after 12-12
  entries; `integrator3` found it). Nothing is missing or duplicated. Left as it is: reordering
  an append-only file to fix dates would rewrite history for no reader's benefit. W19.12's roll
  may note it in the archive pointer.

## 2026-12-13 — CI actions move to their newest majors; setup-bun stays on v2 (W19.20, ci-node)

- **Decided:** `actions/checkout@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`,
  `actions/deploy-pages@v5`, each the newest major, each `node24` at that tag (looked up on each
  action's repository 2026-12-13). Major-tag pins, as before.
- **Decided:** `oven-sh/setup-bun@v2` is left as is: its `v2` tag is v2.2.0, already `node24`.
- **Decided:** no `include-hidden-files: true` on the Pages upload. upload-pages-artifact v4 started
  leaving dotfiles out of the artifact; the build has none (`dist/` and `public/` checked), so the
  deployed tree is unchanged. A dotfile added to `public/` later would silently not deploy; that
  input is the fix if it ever happens.
- **Why the newest major and not the first one off Node 20** (for checkout that would be v5;
  configure-pages and deploy-pages have no major in between): the majors in between add nothing this workflow needs, and the
  breaking notes (checkout v6's credentials file, v7's fork-PR block on `pull_request_target`)
  touch nothing it uses, so stopping early only means doing this again sooner.
- **Rejected:** pinning to SHAs. The brief kept the workflow's major-tag style, and switching
  styles is a separate decision.
- **Actions left on Node 20:** none.

## 2026-12-28 — Soft controls: what was chosen while carrying them through (W22.1, soft)

- **Decided:** a control is raised or a well, and a dashed outline means only "takes a file" (Import
  CSV, Upload logo). Add label, Add lesson and Add quiz, dashed before, are raised. A figure that
  cannot be pressed has no box. **Rejected:** a third, flat surface for quiet controls.
- **Decided:** one assignee control on every record card that names who holds it. Who can be picked is
  still each caller's list. The person's portal form is left alone: nothing is reassigned there.
- **Decided:** a filter names two values, then `+N`, with all of them in its title. **Rejected:** a bare
  count (it hides what is filtered) and every name (the row grows without limit).
- **Decided:** the article editor's heading control is a menu, Body text or Heading, because it is a
  choice of style; it costs one more click than the toggle did.
- **Decided:** the portal home's search is raised, not a well: a grey well over the color wash reads as
  disabled. The wash itself (W17.10.3) stays; "no gradient" was read as being about controls.
- **Decided:** the In Progress ring is on every In Progress pill, Learning's included, since it belongs
  to the status and not to the screen.
- **Decided:** coming to the working-time field selects the amount. It opens filled in at 30m, and
  typing 45m into it made `30m45m`, which cannot be logged; the replay caught it.

## 2026-12-28 — Landing pictures taken off macOS, and what was put in their way (W22.2, integrator)

- **Decided:** the pictures were taken with `TZ=America/Chicago`. In UTC the desk's dates move by a day
  ("6 days ago" for "7 days ago"), and the committed pictures were taken in a US time zone.
- **Decided:** `scripts/gen-shots.js` is unchanged. It resizes with macOS's `sips`; a scratch stand-in
  of that name did the same resize. **Rejected:** loosening its 1100px check.
- **Decided:** the pictures are committed although their font is not the Mac's: old controls on the
  pitch page are the larger untruth. A retake on a Mac replaces them.

## 2027-01-01 — What staff are called where "Specialist" read badly (W23.1, specialist)

- **Decided:** the role and the job are Specialist and Support Specialist. Where the sentence was about
  whoever comes next it says "the next person", and where it was about the place it says "the
  workspace", "the side panel" or "the service desk". **Rejected:** the word Specialist everywhere.
- **Decided:** two article tags changed with the words, `specialist-enablement` and
  `support-specialist`, because people read and search tags. The job function id, the role value and
  every address still say `agent`. **Rejected:** leaving the tags as if they were ids.
- **Decided:** a role is printed through one `ROLE_LABEL` (`src/lib/roles.js`). The approver editor
  printed the stored value, so it would have offered "agent"; it says Specialist. A ticket raised by
  staff said "via agent" and says "via service desk".
- **Decided:** a saved copy is brought forward field by field, and only where the field is still exactly
  the seed's old text. **Rejected:** replacing the word wherever it appears (it would rewrite what
  people wrote) and dropping the saved copy (it would lose their edits).
- **Decided:** the smoke guard has an allow-list, and `src/agents/`, `src/store/seed/agents.js` and the
  phrases "software agent" and "AI agent" are already on it, so the software-agents work is not blocked.

## 2027-01-01 — What follows a renamed form option in a saved copy (W23.1, integrator)

- **Decided:** on the New hire and Role change forms, a condition and a ticket's stored answer that hold
  "Support Agent" move with the option. They are picks from a list, not writing. A ticket's title and
  description built from that answer stay as submitted, and so does a copy of the form under another id.
  **Rejected:** keeping the old option text beside a new label; form options have no separate label.
