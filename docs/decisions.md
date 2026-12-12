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
