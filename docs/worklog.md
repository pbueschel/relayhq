# Worklog — RelayHQ

Append-only. Newest last.

Earlier entries are in the archive, oldest first:
[`archive/worklog-2026-08-16-to-2026-08-24.md`](archive/worklog-2026-08-16-to-2026-08-24.md) (2026-08-16 to 08-24) and
[`archive/worklog-2026-08-25-to-2026-11-28.md`](archive/worklog-2026-08-25-to-2026-11-28.md) (2026-08-25 to the phase 3 publish of 11-28).

---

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

## 2026-12-09 — Round three's second pass is live at `fbdef8d`: desk tickets run the rules, "Completed with skips", one blocked close, bun pinned

- **Changed:** Phil's three "Change it" answers and two yes/no items, built by five Opus agents on
  12-07 and merged by the integrator (`r3/integrate`, four `--no-ff` merges, one conflict in
  `test/engines.js` imports). W17.15 `r3b/b-desk-rules` `4826a72` (`createTicket()` in
  `src/lib/rules.js`; five doors; kept-choice line; footer copy; guard with allow list). W17.16
  `r3b/b-run-status` `d532007` (`src/lib/runstatus.js`, token `skipped_some`). W17.17
  `r3b/b-blocked-close` `7a2c082` (`src/components/CloseBlockedLine.jsx`, `useCloseBlock`). W17.14
  `r3b/b-pin-bun` `ee480b5` (`.bun-version` 1.3.6, both `setup-bun` steps read it, smoke guard).
  W17.18 `b-cleanup`: twenty `r3/*` worktrees and branches removed, none forced. No
  `SCHEMA_VERSION` change (still 7). `main` fast-forwarded and pushed `a79b014..fbdef8d` on 12-09
  at 14:35, with the lead's docs commits of 12-07 (`b804a56`, `1acc61f`, `8e7efa8`, `65eb3e5`).
- **Gates on `fbdef8d`, read by the lead from the integrator's files**
  (`scratchpad/r3-integrator/r3b/`): smoke 2997, engines 280, build clean, render-check 49 routes,
  width-check 19 routes and 2 pop-ups, card-check 26 kinds 0 owed — each `exit=0`. nav: 1,225 of
  1,229 paths across 14 maps (the 4 not reached are the same drags and canvas as before; +14 paths
  on `main`'s 1,215) — **assembled from per-map replays on the one commit across 12-08 and 12-09,
  not one uninterrupted `nav-check`**: assets, automations, catalog, configuration, learning,
  library from the 12-08 14:33 run before the lid closed; search, projects, rules, portal, users
  (12-08), service, fixes, workspace (12-09) replayed alone. Merge check: no path id lost, no
  `addTo('tickets'` outside `rules.js`, no `missingSentence(` in a view.
- **What went wrong, plainly:** two full nav-check runs were void — the laptop slept on battery
  with the lid closed (12-07 from 17:18, 12-08 at 14:55). A third partial run failed workspace at
  116 of 119 with the display off on battery; it was investigated as a product defect on the
  merged tree (`r3b/b-desk-rules-fix`, no commits) and was not one — 119 of 119 three times with
  the display on. Both agents also lost their API connection when the lid closed on 12-08. Two
  days of elapsed time went to this.
- **After the push:** CI run 48399404631 — `build` and `deploy` success; setup-bun logged "Obtained
  version 1.3.6 from .bun-version". Live bundle `index-oFkJ9X-M.js` (755,439 bytes) is **not** the
  local `index-CfbnzHLM.js` (755,441): pinning bun did not make the builds identical (W17.19).
  `nav-replay` on GitHub was still running when this entry was written — its conclusion is in the
  next entry or in `gh run view 48399404631`.
- **Not verified:** the cause of the workspace timeouts (display off) is inferred from timings,
  not reproduced. Nobody has looked at the three changes on the live site by eye; the click paths
  did.
- **Next:** (1) read `b-bundle-diff`'s finding (W17.19) and decide: a change that makes the builds
  identical, or a written reason they cannot be. (2) W17.20 — make the replayer hold the machine
  and the display awake and void its own result when the power log shows a sleep or a display-off
  in its window. (3) Phil's UI/UX list arrives in chat → `W17.10.n`. (4) Ask Phil before removing
  the four `r3b/*` worktrees (`b-blocked-close`, `b-desk-rules`, `b-pin-bun`, `b-run-status`),
  `b-bundle-diff`, their branches (`r3b/b-desk-rules-fix` included) and `r3/integrate` — his H1 yes
  covered round three's `r3/*` only; `r3/spelling` needs a force and stays. (5) Nothing in E18
  until his evaluation is in.
- **Held/blocked:** the landing pitch is not cleared for sharing; no artifact URL is to be sent
  onward; E18 waits on the UI/UX evaluation and the separate Azure subscription (not TrueVet's).

## 2026-12-10 — The build that ships is now the build that was checked (`9509f22`); a replay voids itself when the laptop lets it down

- **Changed:** two tooling items, no file under `src/`. W17.19 `r3b/b-bundle-diff` `8bb2861`:
  every vite call carries `--bun` (`package.json` dev/build/preview, the workflow's v2 line), with
  a smoke guard. W17.20 `r3b/b-awake` `5eb49d1`: `scripts/awake.js`; `nav-replay`, `nav-check` and
  `chrome-lock` hold `caffeinate -d -i` and read the power log for their own window — a sleep or a
  display-off makes the run VOID (exit 4), and `nav-check` stops there and prints the command for
  the maps still owed. Merged by the integrator with the lead's docs commits (no conflicts) and
  pushed `fbdef8d..9509f22` on 12-10 at 12:44. `CLAUDE.md`: the gate list shows the Chrome gates
  through `chrome-lock`; hard rule 1 names `--bun`.
- **Gates on `9509f22`, read by the lead from `scratchpad/r3-integrator/r3c/`:** smoke 3016,
  engines 280, build clean (`$ bun --bun vite build`, `index-CfbnzHLM.js`), render 49, width 19 and
  2 pop-ups, card 26 — each `exit=0`, each Chrome gate with "power log checked — no sleep and no
  display-off". nav: 1,225 of 1,229 across 14 maps, **from two runs on the one commit**: the
  12-09 15:27 run voided itself at `rules` when the lid closed at 15:56 (eight maps clean before
  it); `bun test/nav-check.js rules search service users workspace fixes` on 12-10, on AC power,
  reached 545 of 545.
- **After the push:** CI run 48619854571 — `build` and `deploy` success; the build step logged
  `$ bun --bun vite build` and bun 1.3.6. **Live `assets/index-CfbnzHLM.js` (755,441 bytes) and
  `index-Cor7T41G.css` are byte-identical to the local build** (`cmp` exit 0; the lead fetched the
  live file and compared it again). The earlier run on `fbdef8d` (48399404631) finished with all
  three jobs success, its replay 1,225 of 1,229 in one uninterrupted 48 minutes. `nav-replay` for
  `9509f22` was still running when this was written — see `gh run view 48619854571`.
- **Phil, 12-10:** *"yes, remove the r3b worktrees and r3/integrate"* — `b-cleanup` is doing it by
  the safe procedure; `integrate` goes after that CI run finishes.
- **Not verified:** W17.20's "could not read the power log" branch on a real machine; a gate typed
  without `chrome-lock` is outside the guard. Nobody has looked at the second pass's three product
  changes on the live site by eye.
- **Next:** (1) Phil's UI/UX list arrives in chat → write each item as `W17.10.n` with an
  acceptance check, build with Opus agents (`model: "opus"`, `effort: "medium"`). (2) Before any
  run that needs Chrome for more than a few minutes, tell Phil how long the lid must stay open.
  (3) Nothing in E18 until his evaluation is in; then his choice of shape and the separate Azure
  subscription (not TrueVet's).
- **Held/blocked:** the landing pitch is not cleared for sharing; no artifact URL is to be sent
  onward; E18 waits on the UI/UX evaluation.

## 2026-12-10 — Close-out: docs pushed at `76f1f06`, CI on `9509f22` green, working copies removed

- **Changed:** no code. The docs commit `76f1f06` (plan, both journals, `CLAUDE.md`) was pushed by
  the integrator from the main checkout after smoke 3016 and engines 280 (`9509f22..76f1f06`). CI
  run 48619854571 on `9509f22` finished with `build`, `deploy` and `nav-replay` all success — the
  replay 1,225 of 1,229 in one uninterrupted 48 minutes. `b-cleanup` removed the six `r3b/*`
  worktrees, their seven branches and `r3/integrate` on Phil's go-ahead of 12-10, none forced
  (log: `scratchpad/b-cleanup/log2.txt`). What remains beside the repo: `relayhq-wt/spelling` on
  `r3/spelling` (`30667c0`, unmerged on purpose).
- **A thing to know:** phase 2 of the clean-up was held for a few minutes because two of the
  lead's own background waits, started while its shell stood in the integrate worktree, were still
  alive there. The clean-up agent found them and did not kill them; the lead stopped them. A wait
  loop the lead starts should not be left running once its question is answered another way.
- **Not verified:** the docs-only CI run 48629546534 on `76f1f06` was still in progress when this
  was written (`gh run view 48629546534`). This entry and the plan line it goes with are committed
  locally and not pushed — a push for two lines would spend another 50-minute replay; they ride
  with the next push.
- **Next:** Phil's UI/UX list arrives in chat → `W17.10.n`, each with an acceptance check, built
  by Opus agents. Tell him before any long Chrome run how long the lid must stay open. E18 waits.
- **Held/blocked:** the landing pitch is not cleared for sharing; no artifact URL is to be sent
  onward; E18 waits on the UI/UX evaluation and the separate Azure subscription (not TrueVet's).

## 2026-12-11 — Wrap: the docs-only CI run finished green; the live bundle name still matches
- **Changed:** nothing in the product. This closes the "not verified" line of the entry above.
  CI run 48629546534 on `76f1f06` completed with build, nav-replay and deploy all `success`
  (read with `gh run view` on 12-10). The live page serves `assets/index-CfbnzHLM.js`
  (755,441 bytes, measured from the live URL) and `assets/index-Cor7T41G.css` — the names and
  size the integrator's local build of `9509f22` produced, unchanged after GitHub rebuilt from
  the docs-only commit.
- **Not verified:** the byte-for-byte comparison was not repeated after that redeploy. The local
  build it was made against lived in the integrate worktree, which is gone. `dist/` in the main
  checkout is a stale build from 12-07 (`index-BlaLSO8G.js`) and proves nothing about `main` —
  do not compare against it; have an agent rebuild first.
- **Next:** Phil's UI/UX list arrives in chat → write each item into `plan.md` as `W17.10.n` with
  an acceptance check, build with Opus agents (`model: "opus"`, `effort: "medium"`, own
  worktrees), and tell him before any long Chrome run how long the lid must stay open.
- **Held/blocked:** unchanged — the landing pitch is not cleared for sharing; no artifact URL is
  sent onward; E18 waits on the UI/UX evaluation and the separate Azure subscription (not
  TrueVet's). Local `main` is two docs commits ahead of `origin/main` (`76f1f06`); they ride
  with the next push rather than spend a 50-minute replay on journal lines.

## 2026-12-11 — E19 product readiness: eight sources read in full, 21 work items, and a design before/after page for Phil

- **Changed:** no product code on `main`. Phil sent eight links (legal ×3, security, planning ×2,
  design) and asked for coverage as RelayHQ moves toward a product. A first pass read captions
  only; he asked for the reels in full, so each was downloaded, transcribed and its on-screen text
  read from frames (`yt-dlp`, `ffmpeg`, `whisper-cpp`, installed with Homebrew) — which recovered
  the lists behind "comment for the link". Written: `docs/research/2026-12-11-product-readiness-sources.md`
  (method, every list, a 20-row table of attacks with RelayHQ's answer) and **E19** in `plan.md`
  (W19.1–W19.21, each marked now / before UAT / before an outside user / before a paying
  customer). Found on the way: five unsanitized `dangerouslySetInnerHTML` sinks; the repo is
  public and unlicensed; no linter, type checker or accessibility check in any gate.
- **Design:** mid-session Phil asked for the guideline as before/after artifacts on the most common
  screens. One Opus agent (`design-after`, medium effort) built `D1`–`D23` on branch
  `design/after` (tip `575624c`), took real pictures before and after, and built the page; the
  lead read its gate outputs (smoke 3016, engines 280, build clean, render-check 49/49, no sleep)
  and the page in full, had three item texts corrected to match what was built, and published it
  privately with the store declared: `https://claude.ai/artifact/XDSVKbcEL39FZcdN1FVL92`
  (29 files confirmed by `list_files`; both collections empty).
- **Not verified:** the page has not been opened on claude.ai by anyone — rendering and saving
  there are unchecked until Phil opens it. Width-check, card-check and the click-path replay were
  not run on the branch. No reel's claim was checked against its primary source. The reel videos
  and transcripts exist only in this session's scratchpad.
- **Next:** read Phil's answers — `db_list` on slug `f4aecaf1-f577-4b87-8cce-f3d2ca4226fd`,
  collections `responses` (`D1`…`D23`) and `changes`. Rework each "Change it" and revert each
  "Not now" on `design/after`, then have an integrator merge the approved set as `W17.10.n` items
  through all seven gates (tell Phil the lid stays open about 50 minutes for the replay). His own
  UI/UX list (W17.10) is still expected in chat. Of E19's "now" items, W19.2 (sanitize stored
  HTML) is the one to build first once he says go.
- **Held/blocked:** the before/after page and every earlier artifact URL are not to be sent
  onward; the landing pitch is not cleared for sharing; `design/after` is not merged; W19.6,
  W19.9 and W19.13 wait on Phil; E18 waits on his UI/UX evaluation and the separate Azure
  subscription. Local `main` is ahead of `origin/main` (`76f1f06`) by docs-only commits, not
  pushed — a push spends a 50-minute replay; they ride with the next code push.

## 2026-12-11 (later) — Phil's first two UI notes built on the proposal branch; the page republished with 26 items

- **Changed:** still no product code on `main`. Phil reacted to the before/after page in chat:
  values and their "Change …" buttons are redundant — make the value the dropdown (W17.10.1);
  and tint the status and priority pills with their color (W17.10.2). `design-after` built
  `D24` (ticket card), `D25` (knowledge, problem, project task, project, Products & Services,
  service item, request form and portal cards) and `D26` (soft tints; `PRIORITY.low` gray →
  emerald) on `design/after`, tip `70e08ea`; new `ValuePill` in `src/ds/overlays.jsx`. The lead
  read the gate outputs on that tip (smoke 3016, engines 280, build clean, render-check 49/49,
  card-check 26 passed / 0 owed, width-check 19 routes × four widths, no sleep) and the ticket
  and knowledge pictures in both themes, then republished the page — 26 items, 14 after-pictures
  replaced, version `1797036398-4a34`; `D1`–`D23` ids unchanged; `responses` still empty.
- **Not verified:** the click-path replay has not run on the branch; nav steps in
  `test/nav/{workspace,library,service,catalog,projects}.json` were repointed from "Change …"
  buttons to `aria:Status:` / `aria:Priority:` / `aria:Audience:` and are unproven until it does.
  Nobody has confirmed the page renders and saves on claude.ai.
- **Next:** unchanged — read `responses` and `changes` on slug
  `f4aecaf1-f577-4b87-8cce-f3d2ca4226fd`; rework, revert, then merge the approved set as
  `W17.10.n` through every gate including the replay (about 50 minutes, lid open).
- **Held/blocked:** unchanged from the entry above; local `main` is docs-only commits ahead of
  `origin/main` and not pushed.

## 2026-12-11 (later still) — Correction, and Phil's first answers on the page

- **Correction to the entry above:** it says `responses` was "still empty" and that nobody had
  confirmed the page renders and saves. Both were wrong when written — the store was read in the
  same step as the commit, and it already held 21 answers from Phil (00:33–00:46 UTC, 12-12). So
  the page works on claude.ai: it renders and it saves.
- **Changed:** nothing on `main`. Phil's answers so far: approved as built `D1`–`D12`, `D15`,
  `D16`, `D17`, `D19`, `D22`; Not now on `D14` and `D21`; Change it on `D20`; a note without a
  decision on `D18`; notes asking for more on `D17` and `D19`. Six follow-ups went to
  `design-after` (W17.10.4). His `D14` note asked whether a portal's home page can be customized
  from Configuration — it cannot; that is now W17.10.3 with a recommended shape awaiting his word.
- **Not verified:** the six follow-ups are being built as this is written — no gate has run on
  them. `D13` and `D23`–`D26` were unanswered at the read.
- **Next:** when `done.txt` in the agent's scratch folder says `answers-round done`, read the
  `gate4-*.txt` files and the portal, users, person and library pictures, read the changed page
  text, republish (base version `1797036398-4a34` unless he has been republished since), and
  re-read `responses` and `changes` for anything new.
- **Held/blocked:** unchanged; W17.10.3 waits on Phil's confirmation of its shape.

## 2026-12-11 (evening) — Follow-ups from Phil's answers republished; two agents running

- **Changed:** nothing on `main`. `design/after` is at `be76a91`: `D14` and `D21` reverted, `D18`
  Status column restored, `D17` extended (Service Catalog footer, the question line in each door
  card and the supporting line are gone from the portal home), `D19` Details in three columns,
  `D20` the chip bar's contents moved into the person card's header. Gates on that tip, read by
  the lead: smoke 3016, engines 280, build clean, render-check 49/49, card-check 26 / 0 owed,
  width-check 19 routes × four widths, no sleep. Page republished at version `1797037028-ccfd`
  (26 items, ids unchanged). Phil said "go" on home page customization (W17.10.3).
- **Running when this was written:** `design-after` is taking before/now pictures of the
  customer-facing views for round two (W17.10.5) — marker `capture2 done` in
  `scratchpad/design-after/done.txt`, pictures in `page2/shots/{before,now}/`. `portal-home` is
  building W17.10.3 on `w17/portal-home` (worktree `relayhq-wt/portal-home`, branched from
  `be76a91`) — marker in `scratchpad/portal-home/done.txt`, gates in `gate-*.txt`, pictures in
  `shots/`. The scratchpad does not survive a reboot; the branches do.
- **Not verified:** the click-path replay on either branch; anything `portal-home` builds.
- **Next:** (1) read the round-two pictures and write the changes from `D27` on, then brief
  `design-after` to build them and the second page; (2) read `portal-home`'s gate files and
  pictures, and put its pictures on the round-two page; (3) when Phil has answered round two, one
  integrator merges `w17/portal-home` into `design/after`, runs all seven gates including the
  replay (about 50 minutes, lid open), and only then is anything merged to `main` and pushed.
- **Held/blocked:** unchanged — no artifact URL is sent onward; the landing pitch is not cleared;
  E18 waits on his evaluation and the Azure subscription; W19.6, W19.9, W19.13 wait on Phil.

## 2026-12-11 (night) — Round two published: customer views, and home page customization

- **Changed:** nothing on `main`. `design/after` is at `b18a5ce` with `D27`–`D44` (one commit
  each; `D42` has a refining commit): portal lists as rows, no label above a card's title, no
  section eyebrows or explainer lines, one colored action, quiet markers, an even catalog grid,
  one-line routing, "topics" in Get Help, no Facts table, one heading per count, a short footer,
  a slideshow that fits its card, **57 `picsum.photos` slide pictures replaced by local
  placeholders with three smoke guards against any outside image host** (`D40`), article
  headings styled (`D43`, a fault that was on `main`), the My requests tab count (`D44`), the
  agent's slideshow card, the new-person card. `w17/portal-home` is at `e857adb` with W17.10.3:
  `src/lib/portalLook.js`, a "Home page" section on the portal card, Configuration › Portals, a
  `wash` step in the generated accents. Second page published privately with its store declared:
  `https://claude.ai/artifact/VL59Er3SKTA4Kcr45NcdDQ` (77 files, 20 items).
- **Gates read by the lead:** on `b18a5ce` (rerun after the last commit, 19:29–19:31; the
  `gates5-sha.txt` file still names `45cac85` and is stale) — smoke 3019, engines 280, build
  clean, render-check 49/49, card-check 26 / 0 owed, width-check 19 routes × four widths,
  portal-addresses 76. On `e857adb` — smoke 3031, build clean, render-check 49/49, width-check
  19; at `8563bb3` before two visual commits — engines 280, card-check 26, its own click paths
  108 of 108 in two maps. No sleep in any Chrome window.
- **Not verified:** the two branches merged together; the full click-path replay on either;
  repointed nav steps in `test/nav/portal.json` and others; the second page opened on claude.ai.
- **Found and not fixed:** Configuration's menu is a scroll strip with no visible affordance and
  is cut mid-word at 1,100 px — on the base too; put to Phil as `H2`. Academy cards, lesson rows
  and search suggestions still carry eyebrows and uppercase tags (out of his stated scope). On
  the customer support home a request's line is drawn in red — not looked into.
- **Next:** read `responses` and `changes` on slug `e5699115-a8eb-4d52-98ca-525dbb5d3867`
  (round two) — round one (`f4aecaf1-…`) is fully answered. Then the merge described in
  `plan.md` Held, including the saved-demo-data reset `D40` needs. Tell Phil the lid stays open
  about 50 minutes for the replay.
- **Held/blocked:** both artifact URLs are not to be sent onward; nothing from either branch
  reaches `main` before his round-two answers; W19.6, W19.9, W19.13 wait on Phil; E18 waits on
  his evaluation and the Azure subscription; local `main` is docs-only commits ahead of
  `origin/main`, not pushed.

## 2026-12-11 (late) — lead: two agents stalled and were replaced; rounds three and four published; Assets and the dark theme read
- **Changed:** nothing on `main` but the plan, this journal and `docs/playbooks/agent-wrap.md`
  (a new section, "Commands that stall an agent"). On branches, all unmerged and unpushed:
  `design/after` to `9b620ae` + wrap `f1afa96` (round three finished by a fresh agent,
  `round3-finish`: D32 now in the customer support portal too, catalog text verified editable,
  the three review pages' HTML kept under `docs/design/review-pages/`); `w17/dark-theme` to
  `f7db7b3` + wrap `7baf063`; `w17/crud` to `940add0` (W17.10.12.0 and .1 wrapped) and on into
  W17.10.12.2 with a fresh agent, `crud2`. Two private artifacts published with their stores
  declared: round three (`680f0ce2-…`, 47 files, 7 items) and round four (`a3ae867a-…`, 89
  files, 13 items); details in `plan.md` Held.
- **What went wrong:** `design-after` and `dark-theme` each sat "running" for 35–50 minutes on a
  shell call that never returned (an inline python heredoc; `mv … && rm -f … && rmdir …`). The
  `done.txt` waiter timed out without seeing it. Found from the agents' transcripts ending on a
  tool call; both stopped; `dark-theme` resumed by message on the same item, round three handed
  to a fresh agent. `crud` sat idle beside a finished click-path run and needed a message. The
  waiter now also watches transcript modified times. D32 for the customer portal had not been
  built when the first agent stalled, although Phil asked for it — the published page has it.
- **Gates read by the lead (raw files, exit codes):** `design/after` `9b620ae` — smoke 3019,
  engines 280, build, render 49, card 26 / 0, width 19, portal-addresses 76, portal map 88/88.
  `w17/dark-theme` `f7db7b3` — smoke 3019, engines 280, contrast 17/17, build, render 49, card
  26 / 0, width 19. `w17/crud` `940add0` — smoke 3032, engines 330 (24 delete kinds), build,
  render 49, width 19, nav assets 136/136, catalog 126/126, automations 59, library 89, rules
  83; card-check 26 passed 1 failed and projects 100/101, both inherited from `design/after`
  (`portal:request`, fixed at `07971c7`; `projects.facet.task-identity`, repointed by `crud2`).
- **Not verified:** the full click-path replay on any branch; any two branches merged; either
  new page opened on claude.ai; `w17/admin-nav` still fails 3 of 118 users paths.
- **Next:** read `responses` and `changes` on both new slugs when Phil says he has answered.
  When `crud2` writes `batch2 done` in `…/scratchpad/crud2/done.txt`, read its gate files and
  pictures, then brief a fresh agent for W17.10.12.3. Then the merge in `plan.md` Held.
- **Held/blocked:** four artifact URLs not to be sent onward; nothing merges before Phil's
  answers; local `main` is docs-only commits ahead of `origin/main`, not pushed.

## 2026-12-12 (00:45) — lead: create / edit / delete finished in three batches; round five published; nothing running
- **Changed:** on `main`, only `plan.md` and this journal. On `w17/crud` (unmerged, unpushed):
  W17.10.12.2 by `crud2` (code `4a9d553`, wrap `9fd3557`) and W17.10.12.3 by `crud3` (code
  `401d208`, wrap `20201f5`) — each a fresh agent briefed from the wrap entry before it, each
  wrapped on the branch. The four click paths that `design/after`'s D24 broke (one in projects,
  three in workspace) are repointed on this branch. Round five published privately with its
  store declared (`44d0af95-…`, 51 files, 13 items); details in `plan.md` Held.
- **Gates read by the lead (raw files, exit codes):** `w17/crud` `4a9d553` — smoke 3032,
  engines 358, build, render 49, card 27 / 0, width 19, nav projects 104/104, users 122/122,
  assets 136/136, workspace 125/128 (inherited). `w17/crud` `401d208` — smoke 3042, engines 404,
  build, render 49, card 27 / 0, width 19, nav workspace 128/128, configuration 29/29, users
  138/138, catalog 128/128, projects 104/104, assets 136/136, all exit 0, no sleep in any
  Chrome window.
- **Process notes:** `crud3` went idle beside a background click-path run and was not woken
  when it finished — the third time this session. A watcher on the run's process, then a
  message, got it going. Briefs now say "foreground"; agents still background long runs, so the
  lead watches the process, not only `done.txt`. No agent stalled on an approval after the
  no-`rm` / no-heredoc rule went into the briefs; three agents each admitted one harmless slip.
- **Not verified:** the full click-path replay on any branch; any two branches merged; rounds
  three, four and five opened on claude.ai (their `responses` stores were empty at 00:41);
  `w17/admin-nav` still fails 3 of 118 users paths.
- **Next:** when Phil says he has answered, read `responses` and `changes` on slugs
  `680f0ce2-…` (round three), `a3ae867a-…` (round four) and `44d0af95-…` (round five), write
  the follow-up work items, then brief one integrator: cut `w17/integrate` from `main`, merge
  `design/after` (`f1afa96`), `w17/portal-home` (`532d6aa`), `w17/crud` (`20201f5`),
  `w17/dark-theme` (`7baf063`) and — only if `N1` is approved — `w17/admin-nav`; expect
  conflicts in `Portal.jsx` and `tokens.js`; run all seven gates with the full replay (about 50
  minutes per run, lid open, and expect paths to repoint after D24); reset saved demo data
  (`D40`); regenerate `public/shots/`; then merge to `main` and push.
- **Held/blocked:** five artifact URLs not to be sent onward; nothing merges before Phil's
  answers; W19.6, W19.9, W19.13 wait on Phil; local `main` is docs-only commits ahead of
  `origin/main` (`76f1f06`), not pushed, because a push starts a 50-minute replay for no
  product change.
## 2026-12-11 — round3-finish, W17.10.6–9: Phil's round-two answers built on `design/after`, D32 reaches the customer support portal, the third review page
- **Changed:** branch `design/after`, eight commits from `b18a5ce` by the earlier `design-after`
  agent (relayed from their commit messages, not re-verified line by line), then one by this agent,
  then this wrap.
  - `e58d6fc` D34 reverted — per the commit, the blue routing box on a request form is back, as on
    `main`, test repoints included ("This goes to …").
  - `1deb9ca` D32 extended — per the commit, in the employee portal a category's service rows, Get
    Help topic rows and the topic card's turnaround line drop price, lead time, approval and
    turnaround; the request form keeps price and approval.
  - `79363b9` D36 extended — per the commit, an opened request is condensed to one line under the
    title: key · real raised date and time · relative update.
  - `cc4cd2e` D39 changed — per the commit, the reader drops the summary line, read time/updated and
    Read as text; the helpful count moves to the footer; slide placeholders regenerated 16:10 and
    the frame takes that shape.
  - `8d94422` P1 — per the commit, every portal pop-up card has Back top-left and close top-right;
    the footer loses Back / Back to browse; an empty footer is not drawn.
  - `a360b0b` P2 — per the commit, portal cards hug their content (`useCardHeight`, 18rem minimum,
    the window as maximum) and animate height over 240ms, none under reduced motion.
  - `f2c015b` and `07971c7` P3 — per the commits, the portal is one page in both portals: the bar
    keeps Get Help and Academy; requests and approvals are home-page sections with "Closed · N" /
    "Decided by you · N" expanding in place; the home search covers services; old tab addresses land
    on the home page.
  - `9b620ae` D32 extended (this agent) — the customer support portal's list rows carry no price
    either: no "$…" or "No charge" on the home page's Service Catalog door rows, no price,
    recurrence, "Available in N days" or approval on a category's service rows, no turnaround on Get
    Help topic rows or the topic card. The service's own card still names Cost, Delivery and Approval
    before the form, and the receipt still names the price. With no difference left between the
    portals, the `PortalExternal` context from `1deb9ca` is removed (`src/views/Portal.jsx`).
  - This wrap adds `docs/design/review-pages/round-1.html`, `round-2.html`, `round-3.html` — the
    three review pages' HTML (no pictures), copied from the scratch builds.
- **W17.10.9 (catalog text) — verified in the running app, nothing built.** A scratch script
  (`round3-finish/p4-check.js`, run under `chrome-lock`, light and dark, 10 of 10 passed, exit 0,
  output `round3-finish/p4-check2.txt`) typed a new text into each field below through the real
  control, saved it the way the screen saves, then loaded the portal fresh at the place that prints
  it and found the new text:

  | Text the portal prints | Where it is edited | Portal address checked |
  |---|---|---|
  | Get Help category description (`cat-p-netsec`) | Products & Services › the category's card › Description (click to edit, ✓ to save) | `#/portal/help?node=cat-p-netsec` |
  | Subcategory description (`cat-s-peripherals`) | the subcategory's card, same field | `?node=cat-s-peripherals` |
  | Topic (item) description (`cat-i-cannot-sign-in`) | the item's card, same field | `?node=cat-i-cannot-sign-in` |
  | Service category description (`svc-cat-hardware`) | Products & Services › Services › Categories › the row's Edit dialog › Description › Save category | `?cat=svc-cat-hardware` |
  | Service short and full description (`svc-headset`) | the service's card › Edit details › Short description / Full description | the category row, and `?svc=svc-headset` |

  The first try (`p4-check.txt`, exit 1) failed only on the service category, because the script
  opened the Services list rather than its Categories view; corrected and rerun. The tree's detail
  pane, which the page also names, was not exercised — only the card.
- **Gates** on `9b620ae` (files in `/private/tmp/claude-501/s/096756303256/scratchpad/round3-finish/`,
  sha in `gates7-sha.txt`): smoke 3019 passed, exit 0 (`gate7-smoke.txt`); engines 280, exit 0
  (`gate7-engines.txt`); build clean, exit 0 (`gate7-build.txt`); render-check 49 routes, exit 0
  (`gate7-render.txt`); card-check 26 passed 0 owed, exit 0 (`gate7-card.txt`); width-check 19
  routes, 2 pop-ups inside at 1024px, exit 0 (`gate7-width.txt`); portal-addresses 76, exit 0
  (`gate7-portal-addresses.txt`); `bun test/nav-check.js portal` 88 of 88, exit 0
  (`gate7-nav-portal.txt`). Every Chrome run reported no sleep and no display-off. Same numbers as
  on `07971c7`.
- **Page:** `design-after/page3/index.html` rebuilt with `tools/build-page3.py`: D32's text now
  says both portals drop prices from list rows and where the price still shows; the customer home
  pictures (`s3-home`) retaken; an after-only picture of the customer service card with its price
  (`s3-service`) and of the P4 edit field (`p4-edit`) added; the P4 table names Categories and Edit
  details; the checks section names `9b620ae`. "Your changes" and both stores untouched (diffed).
  `round3-finish/page-check.js`: 44 pictures referenced, 44 present and non-empty; items P3, P1,
  P2, D32, D39, D36, P4 (exit 0, `page-check.txt`). Not opened in a browser.
- **Not verified:** the full `nav-check` across every map (only the portal map ran) — owed before
  merge. No merge with `main` or the other proposal branches was tried. The customer portal's sole
  service category has no category card of its own (`?cat=svc-cat-customer` opens nothing, by
  design — its services are the home door's rows), so the "category rows" picture is the home page.
  P2's animation was not looked at. The earlier agent's commits are relayed, not re-verified.
- **Tests changed:** none by this agent — no smoke guard, render-check, card-check,
  portal-addresses expectation or `test/nav/portal.json` path asserted a customer row's price. The
  earlier agent's test changes are listed in the bodies of `e58d6fc`, `cc4cd2e`, `f2c015b` and
  `07971c7` (14 portal paths rewritten to the one page, 2 search paths retargeted, one path —
  `portal.facet.guide-read-as-text` — removed with Read as text, address checks repointed, the
  record-rule portal probe opened from the home page).
- **Next:** the lead reads `round3-finish/` gate files and publishes page 3. Merging `design/after`
  needs the full `nav-check` on the merged tree. W17.10.9's AC says "on that thing's card": a
  service category is edited in an Edit dialog from its list row, not a record card — Phil's call
  whether that satisfies it.
- **Held/blocked:** the review page is not published (the lead does that).
## 2026-12-11 — portal-home, W17.10.3 + W17.10.10: each portal's home page gets its own look — background, brand color, supporting line, picture, logo; New portal in Configuration
- **Changed:** branch `w17/portal-home`, worktree `~/Developer/relayhq-wt/portal-home`, cut from
  `design/after` at `be76a91`; the build tip is `526805c` and this wrap commit sits on top of it.
  - W17.10.3 (`91a30d7`, `8563bb3`, `7c6028e`, `36d3d89`, `e857adb`): `src/lib/portalLook.js`
    holds the background values, the eight-hue palette and `portalLook(form)` / `lookSummary(form)`.
    A portal record takes three optional fields: `homeBackground` (wash | plain | tint), `brandHue`
    and `showSubhead`. `Portal.jsx` reads them through a context in `HeroBackdrop` (home and compact
    band), the brand tile in the header and footer, the slideshow's current mark, and the
    home-headline subhead. The portal card (`Forms.jsx › PortalFormCard`) has a "Home page" section
    after "What a visitor meets", and that preview reflects the settings. Configuration has a
    Portals entry. `SECTIONS.portalform` has `home-page`. The storefront support portal is seeded
    tint + teal. A new accent role, `wash`, is generated by `scripts/gen-accents.js`
    (light `-200/60`, dark `-500/30`).
  - W17.10.10 (`526805c`): Background has a fourth value, Picture (`homeImage`), and the card has a
    Logo control (`brandLogo`). Upload, thumbnail, Replace and Remove are on the card.
    `src/lib/imageUpload.js` makes the pictures small enough to keep:
    - picture: at most 1920 px wide, JPEG at 0.8, at most 400 KB;
    - logo: fits 256 × 256, PNG, at most 60 KB;
    - anything still too large is refused in a sentence.
    The hero and the preview draw the picture as a cover under the new `heroScrim` token. The logo
    replaces the icon in the brand tile. The writes are honest: `persist()` swallows a refused
    localStorage write, so the new `patchInDurably` in `src/store/store.js` writes first and applies
    the patch only when the write landed. Only the picture and the logo use it. Configuration ›
    Portals has New portal (it reuses `NewRecordModal`, now exported from `Forms.jsx`), and each row
    says Published or Draft.
- **Gates:** each run alone in the foreground. Output and `exit=` lines are in
  `/private/tmp/claude-501/s/096756303256/scratchpad/portal-home/`.
  - On `526805c` (`gate3-*.txt`):

    | Gate | Exit | Result |
    |---|---|---|
    | smoke | 0 | 3045 passed |
    | engines | 0 | 288 passed |
    | build | 0 | clean |
    | render-check | 0 | 49 routes |
    | card-check | 0 | 26 passed, 0 owed |
    | width-check | 0 | 19 routes, 2 pop-ups |
    | nav-check configuration, library | 0 | 19/19 and 90/90 |

  - On `e857adb`, the end of W17.10.3 (`gate2-*.txt`): smoke 3031, build, render 49 and width 19
    all exited 0. Card-check 26/0 and nav-check configuration+library 108/108 are from `8563bb3`
    (`gate-*.txt`).
  - Pictures: `shots/`, `shots2/` (both themes, 1100×739), made by `capture.js` in the same folder.
- **Not verified:**
  - No merge with the current `design/after` tip. It moved to `b5bc173` (D35), which also edits
    `Portal.jsx`, so expect a conflict near `HeroBackdrop` and the hero block.
  - Only the configuration and library nav maps were replayed, not all of them.
  - File upload is not drivable by the click-path runner (a native file chooser is outside the
    page). It was driven through the DevTools protocol in `capture.js`.
  - The quota refusal was shown once in Chrome by filling localStorage (`shots2/quota-refused-*`):
    the sentence appeared and no picture was kept.
  - The read-only view of the Home page section was not seen. "Can edit" means Administrator or
    the portal's owner, and the demo user is an Administrator.
- **Tests changed:**
  - smoke +9 (the three look fields, `home-page`, palette in the accent map, no data URL in the
    seed, `image` allowed, image-without-picture falls back, logo read).
  - engines +8 (the sizing and refusal rules in `imageUpload.js`).
  - nav: `configuration.view.portals`, `configuration.portals.card`, `configuration.portals.new`
    in `configuration.json`; `forms.edit.portal-form.home-background` in `library.json`.
  - No expectation was repointed.
- **Next:** merge `w17/portal-home` at its wrap commit (build tip `526805c`) into the integrated
  tree, then run every gate there. W17.10.11 (Configuration and Administration as two left-side
  menus) was started on `w17/admin-nav`, branched from `526805c`, commit `3b2b1b5`. It is a
  proposal to photograph, not approved product. The before/after pictures are in `shots3/`
  (`before-nav-*` from `526805c`, `nav-*` from `3b2b1b5`). How far it got:
  - Built: the sidebar (`src/App.jsx`: `NAV_GROUPS` now has two `area` groups with an `entry`,
    plus `areaOf`, `areaMenu`, `configurationEntries`, `AreaMenu`, `SideItem`). The tab strips are
    gone from the Configuration header (`src/views/Configuration.jsx`) and the Users header
    (`src/views/Users.jsx`). The breadcrumbs (`src/components/TopBar.jsx`) follow the new areas.
  - On `3b2b1b5`: smoke 3048, engines 288, build, render 49, card 26/0, width 19 and search 269
    all exited 0 (`gate4-*.txt`, `extra4-search.txt`).
  - Nav-check configuration+users on `3b2b1b5` exited 1 (`gate4-nav-a.txt`): configuration 19/19,
    users 115/118. The three failures are the `?mc=1` paths `users.r3.company.marker`,
    `users.r3.company.picker` and `users.r3.proposal.marker`. Each clicks the main sidebar's
    "Companies" or "Proposals" as a plain text step from a Users page, where the sidebar is now
    Administration's menu. The fix is to insert "Back" before that step; it is not done.
  - Assets, automations, learning, library, portal, projects, rules, service and workspace were
    not replayed after their paths were rewritten.
  - A fresh agent: finish the users map fix, replay every touched map, then retake the `shots3/`
    pictures.

  Guards that assume the current sidebar shape:
  1. Smoke `Configuration is under Administration, after Users` (a regex on `App.jsx`). On
     `w17/admin-nav` it is replaced by two checks of the area shape.
  2. Smoke's record-rule block reads every `{ id: '…' }` inside `NAV_GROUPS`, so a module dropped
     from `NAV_GROUPS` fails "record rule names a real module". Keep the modules as `items` of the
     area groups.
  3. `navGroups()` is read by `SearchResults.jsx`, `Landing.jsx`, `Configuration.jsx` and
     `test/search.js`. All of them expect `items` to be modules.
  4. 48 click paths use `nav:` steps written for the old sidebar. On an area page the sidebar is
     the area menu, so `nav:My Workspace` there finds Configuration's "My Workspace" cards-and-fields
     entry, or nothing. The rewrite: insert `nav:Back` before such a step, change `nav:Users` to
     `nav:Administration`, and send `nav:Business Rules` / `nav:Automations` from the main menu
     through `nav:Configuration` first. These are in assets, automations, configuration, learning,
     library, portal, projects, rules, service and workspace (`3b2b1b5`). The script that made the
     rewrite is `scratchpad/portal-home/p2/navfix.py`. It is not idempotent: run it once.
  5. Paths that click Users or Configuration tabs ("Identity sync", "External", "Internal",
     "Assets", "Portals") now hit left-menu rows with the same leading words. That is why the
     labels are "Internal people" / "External people".
  6. `width-check` lists `#/configuration` routes. They now report 0 control rows and still pass.
- **Held/blocked:** W17.10.11 is a proposal for Phil to react to. Do not merge `w17/admin-nav`
  until he has seen the `shots3/` pictures.
