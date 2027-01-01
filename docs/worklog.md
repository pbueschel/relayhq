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
## 2026-12-11 — crud, W17.10.12.0: every delete goes through one helper that cleans what pointed at the record
- **Changed:** `src/lib/deleteRecord.js` (new): `planDelete(state, kind, id)` is pure and returns
  the next state and a summary (`removed`, `changed`, `refused`); `deleteRecord` applies it in
  one store update; `deleteImpact` is the dry run; `usedInLine` is the "Used in N places; they
  will lose it." line. Every existing delete calls it: knowledge atom, request form, portal, queue,
  rule, approval policy, SLA, catalog node, service item, service category, course, curriculum,
  workflow, project, task, subtask, change, problem (Knowledge, Forms, BusinessRules, Catalog,
  ServiceCatalog, Learning, Automations, Projects, Changes, Problems). Confirmations that had no
  where-used line gained one (portal, catalog node, service item, workflow, task, change, queue).
  `RecordFooter` (`src/service/recordCard.jsx`) accepts `cascadeNote` as a function, read only
  when the confirmation opens. `jsconfig.json` maps `@/` to `src/` so bun can import views in a
  test. Seed: one asset model with no units (`MDL.LAT7450`, Dell Latitude 7450). Branch
  `w17/crud` in `~/Developer/relayhq-wt/crud`, from `design/after` at `f2c015b`; commits
  `ed01b80` and `7700ae7`.
- **Before / after** (`test/deletes.js`, most-referenced seed record per kind; before = the view
  code at `f2c015b`, re-created in a scratch script; table in
  `<scratch>/crud/step0-before.txt` and `step0-after.txt`): before, 14 of the 16 kinds with a
  delete left the id behind — knowledge 31 references, request form 29, queue 61, policy 17, SLA
  12, catalog node 99, service item 3, service category 5, course 1 (a task), curriculum 2, workflow
  2 (rule actions), task 1 (a dependency), change 3, problem 4; portal and project were clean. No
  page or card threw on the dangling ids. After: 0 left for all 24 cases.
- **Gates:** on `7700ae7`: `bun test/smoke.js` 0 (3029 passed at `ed01b80`), `bun test/engines.js`
  0 (329 passed), `bun run build` 0. Chrome gates were run with batch 1 (see its entry).
- **Not verified:** the nav maps of the modules whose delete changed were not replayed for this
  item alone; they are in batch 1's entry. The SSR reader check runs no effects and no clicks.
- **Tests changed:** new `test/deletes.js` (24 cases: one per deletable kind, plus the default
  queue and an in-use model, both refused, and a region location), run from the end of
  `test/engines.js` so CI runs it. Specific checks: a deleted queue's tickets land on the default
  queue; a course's enrollments, a workflow's runs, a project's tasks go; an agreement's open
  renewal task is closed; a location's units keep existing with no location; child sites lose
  their parent.
- **Next:** any new delete calls `deleteRecord(kind, id)` and adds a row to `TABLE` in
  `test/deletes.js`; a new kind of record is added to `DELETE_KINDS`. A log collection that should
  keep a deleted id goes in BOTH `HISTORY_COLLECTIONS` lists (helper and test), with a reason in
  `docs/decisions.md`.
- **Held/blocked:** none.

## 2026-12-11 — crud, W17.10.12.1: Assets create, edit and delete, and a Models menu
- **Changed:** `src/views/Assets.jsx`. **Create:** a primary "New …" on the Hardware, Software,
  Locations, Contracts and Models headers opens the kind's card as a draft
  (`?card=asset:new-unit`, `asset:new-license`, `location:new`, `contract:new`, `assetmodel:new`),
  all five in one `DraftCard` frame: nothing is written until Create, Create stays disabled until
  the required fields are filled, a duplicate asset tag is refused in words, and a write that does
  not land says so and keeps the entries. A new unit's trail starts with a Received row. **Edit:**
  "Edit details" (the neutral outline) on the unit, license, agreement, location and model cards
  turns the facts into a three-across grid; typed values save on leaving the field, picks save on
  pick (`ValuePill`). The agreement's "What it covers" adds through the change card's
  `InlinePicker` and removes per row; cover is written both ways (`asset.contractId` and the
  agreement's lists). **Delete:** `RecordFooter` on all five cards, with a line from the Step 0
  helper's dry run; `RecordFooter` gains `refusal`, so a model a unit uses says "8 units use this
  model" and offers nothing to type. **Models:** a new card kind `assetmodel` in
  `src/cards/registry.js`, a Models menu entry, models in global search (`src/lib/search.js`), a
  `record-rule` probe `assets:model`. `src/config/sections/assets.js` marks the new editable
  fields. `addDays` is null-safe, so an agreement with no end date no longer throws. Tip of the
  code: `2bd99fb` on `w17/crud`.
- **Gates** (outputs in `/private/tmp/claude-501/s/096756303256/scratchpad/crud/`): on `80fdd56`
  (the last code change in Assets): `bun test/smoke.js` exit 0, 3032 passed (`gate-smoke.txt`);
  `bun test/engines.js` exit 0, 330 passed, including the 24-case delete table and the
  "records as the New cards write them" render (`gate-engines.txt`); `bun run build` exit 0
  (`gate-build.txt`); `chrome-lock render-check` exit 0, 49 routes (`gate-render.txt`);
  `chrome-lock width-check` exit 0, 19 routes and 2 pop-ups (`gate-width.txt`);
  `chrome-lock card-check` exit 1, 26 passed and 1 failed: `portal:request` ("My requests" is not
  on screen). That one is **inherited**: it fails the same way on the base `f2c015b`
  (`gate-card-base.txt`) and design/after fixed it at `07971c7`. `nav-check assets` exit 0,
  136 of 136, the 21 new paths included (`gate-nav-assets.txt`). Also replayed, because Step 0
  changed their delete code: automations 59/59, library 89/89, rules 83/83 (`gate-nav-others.txt`).
  Rerun on `2bd99fb` (`gate-nav-rerun.txt`): catalog 126/126; projects 100/101, exit 1. The
  failing path, `projects.facet.task-identity` (expects "Status:" in the task card), is
  **inherited**: it fails the same way on the base `f2c015b` (`replay-base-task-identity.txt`).
  The evals on the new paths were read from direct replays (`replay-crud.json`, `replay-edit.json`,
  `replay-delete.json`): a created unit is `in_stock` with model `mdl-lat7450` and a `received`
  first row; Create stays disabled on a duplicate tag; an added cover is stored; a removed cover
  clears both directions; a deleted agreement leaves 0 units covered.
- **Not verified:** the full `nav-check` (13 maps plus fixes) was not run, only the six maps
  named above. Nothing was merged with design/after's tip or with the other agents' branches.
  Pictures: `shots/before/` (from a build of `f2c015b`) and `shots/after/` (from this tip),
  1100×739, both themes, taken by `shots.js` in the scratch folder; Phil has not seen them.
- **Tests changed:** `test/nav/assets.json` gains 21 paths (`assets.create.*`, `assets.edit.*`,
  `assets.delete.*`, `assets.view.models-list`, `assets.record.model`). `test/nav/catalog.json`
  `servicecatalog.delete.item` now expects "Used in 2 places; they will lose it." The first row is
  New laptop, which two proposals name, so the old expected line "Only this item is removed." was
  false, and **the path was wrong, not the dialog**. `test/smoke.js`: the estate guard now counts 6
  record Modals (unit, license, site, agreement, model, draft frame) and four exported cards, and
  `received` is held to a writer like every other movement (that exemption is gone).
  `test/record-rule.js`: probe `assets:model`. `test/deletes.js` gains `bareRecordsRender`, run
  from `test/engines.js`.
- **Next:** for a fresh agent on batch 2 or 3, the patterns to copy are `DraftCard`, `CommitInput`,
  `ValueField` and `EditToggle` at the end of `src/views/Assets.jsx`, and `RecordFooter` with
  `deleteRecord` / `deleteImpact` / `usedInLine` from `src/lib/deleteRecord.js`. Add each new delete
  as a row in `TABLE` (`test/deletes.js`). `nav-replay` takes the Chrome lock itself, so never wrap
  it in `chrome-lock`: it waits on itself.
- **Held/blocked:** none. The Assets header subtitle was already cut off at 1280px before this
  work; with the sixth menu tab it is cut sooner ("38 tracked units · 5 …"). width-check passes,
  but Phil may want to see it.

## 2026-12-11 — crud2, W17.10.12.2: everyday records can be edited (ticket, task tags, time entries, a person's role)
- **Changed:** branch `w17/crud` in `~/Developer/relayhq-wt/crud`, from `940add0`; code tip `4a9d553`.
  Step 0: merged `07971c7` from design/after (`0b844ac`); `projects.facet.task-identity` repointed
  (`0196a43`). **A** (`9373ffd`): on the staff ticket card the title edits from the header ("Edit
  title", the neutral outline; an empty title is refused in words, the old one stays), the
  description edits in the opening message ("Edit description"); each edit is ONE store write of the
  ticket plus an `activity` line (`edit: 'title'|'description'`, `from`, `to`), drawn in the
  conversation in time order ("Alex Rivera changed the title from “…” to “…”."); the opening
  message's stamp says "description edited". The requester's first comment is never touched.
  Labels: each chip removes, one "+" adds — the labels in use on tickets, or a new one typed; the
  hidden `vip` label is kept. `EditToggle` and `CommitInput` moved from Assets.jsx to
  `src/service/recordCard.jsx` beside the new `LabelEditor`; `Modal` takes `titleEditor`; `Chip`
  takes `removeLabel`. The portal's request card (`Portal.jsx` LeafCard) was read: it renders title,
  description and no labels, with no edit — **still read-only, unchanged**. The sections files mark
  ticket Title, Labels, Description, task Tags and person Role editable. **B** (`a804f66`): task tags
  use the same `LabelEditor`, offering tags in use on tasks. **C** (`6cdeca1`): a time entry's "Edit"
  opens duration, note and chargeable in place ("Save entry"; the existing reason rule — someone
  else's entry or older than seven days — now covers any edit); "Delete" is a two-step confirm on the
  row (Delete 55m? Keep / Delete entry) through `deleteRecord('timeentry')` (new `DELETE_KINDS`
  entry) plus an activity line. `applyTimeEdit` (exported, pure) is the card's write. **D**
  (`64c5d8e`, `4a9d553`): `src/lib/identity.js` `roleOrigin`, `setRoleIn`, `mappingRoleIn`; the
  person card's role is a `ValuePill` for an administrator (`isAdministrator(signedInPerson)`) and a
  plain chip for anyone else, with "Set by hand" or "From service-desk" beside it and "Use the
  mapping" on a hand-set synced person. Each change is a `syncRuns` line, trigger `hand`, shown in
  the Identity sync log as "Role set by hand".
- **Gates** on `4a9d553` (outputs in `/private/tmp/claude-501/s/096756303256/scratchpad/crud2/`):
  `bun test/smoke.js` exit 0, 3032 passed (`gate-smoke.txt`); `bun test/engines.js` exit 0, 358
  passed (`gate-engines.txt`; was 330); `bun run build` exit 0 (`gate-build.txt`); `chrome-lock
  render-check` exit 0, 49 routes (`gate-render.txt`); `chrome-lock card-check` exit 0, 27 passed,
  0 owed — the inherited `portal:request` failure is gone with the Step 0 merge (`gate-card.txt`);
  `chrome-lock width-check` exit 0, 19 routes, 2 pop-ups (`gate-width.txt`). `nav-check`: projects
  104/104 and users 122/122, exit 0 (`gate-nav-projects-users.txt`); assets 136/136, exit 0
  (`gate-nav-assets.txt`, run because CommitInput/EditToggle moved out of Assets.jsx); workspace
  **125/128, exit 1** (`gate-nav-workspace.txt`). The three failures —
  `workspace.facet.ticket-standing` (expects "Status: Open"), `workspace.create.ticket-customer-raised`
  and `workspace.create.ticket-kept-group` (expect the queue in the card's subtitle) — are
  **inherited**: they fail the same way against a build of the start tip `940add0`
  (`replay-ws-fail-base.txt`). Same cause as task-identity: the design round (D24) made status and
  queue their own dropdowns and took the words out of the subtitle. All 11 new workspace paths pass.
- **Not verified:** the full `nav-check` (only workspace, projects, users, assets ran). No merge
  with design/after's later tip or other branches. The read-only role was checked by a server render
  per signed-in role inside `engines.js`, not in Chrome: the demo has no way to sign in as someone
  else. Pictures — before (build of `940add0`) and after (`4a9d553`), 1100×739, light and dark, in
  `…/crud2/shots/{before,after}/` by `…/crud2/shots2.js`: ticket title being edited, labels control
  open, task tags control open, time entry mid-edit and mid-delete, role dropdown open, role set by
  hand, hand-set role with the way back open. I looked at the after pictures; Phil has not.
- **Tests changed:** `test/nav/projects.json` `projects.facet.task-identity` expect_text
  "Status:" → "Reassign": the label went when status became its own dropdown; the path was wrong,
  not the card. `test/nav/workspace.json` `workspace.edit.time-entry-chargeable` path
  `Change chargeable › Mark not chargeable` → `aria:Edit time entry: Rebuilt… › aria:Entry
  chargeable: No › Save entry` (the control became Edit; same expected totals). New paths:
  workspace `edit.time-entry`, `delete.time-entry`, `delete.time-entry-keep`, `edit.ticket-title`,
  `edit.ticket-title-empty`, `edit.ticket-description`, `edit.ticket-label-add`, `-pick`, `-remove`;
  projects `edit.task-tag-add`, `-pick`, `-remove`; users `view.role-origin`, `edit.role`,
  `edit.role-back`, `edit.role-logged`. `test/deletes.js` TABLE gains `timeentry` (2 checks).
  `test/engines.js` gains the time-entry totals block (ticket Time line, Time desk company row,
  agreement's hours drawn this month, after an edit and after a delete) and the role block (14 checks
  plus two server renders).
- **Next:** to merge, take `w17/crud` at its wrap commit. A fresh agent fixing the three inherited
  workspace paths should repoint them to what the card shows (the ValuePill's value; the queue is in
  the band, not the subtitle) as was done for task-identity. Batch 3 can reuse `LabelEditor`.
- **Held/blocked:** none. Commit `9373ffd` also carried B and D's sections-file lines and the
  `timeentry` delete kind, ahead of their parts.

## 2026-12-12 — crud3, W17.10.12.3: lists of choices, identity providers, companies and proposals can be created, edited and deleted
- **Changed:** branch `w17/crud` in `~/Developer/relayhq-wt/crud`, from `9fd3557`; code tip `401d208`.
  **Step 0** (`632eaac`): `workspace.facet.ticket-standing`, `workspace.create.ticket-customer-raised`
  and `workspace.create.ticket-kept-group` expect the band's dropdown values (status, priority,
  queue), not words in the subtitle; the card is unchanged. **E** (`85d24df`): the service item card's
  footer is `RecordFooter` (typed name, the row's where-used line). **A** (`2e78670`): new
  `src/lib/choiceLists.js`; Configuration › Workspace (ticket labels), › Projects (task tags), ›
  Users (departments, job functions) each carry a list block of rows with add, rename (one write,
  "Renamed on 2 tickets.", rules that test for the word renamed too; a name on the list refused)
  and delete (two-step confirm on the row with the count, through `deleteRecord`; refused for a
  department the directory supplies — naming Northwind directory — for a word a rule tests for,
  and for a job function courses are built for). Four `DELETE_KINDS` that clean only their
  carrying fields. The ticket and task `LabelEditor` offer added words; the person card's
  department (when nobody syncs it) and a new person's pick from the managed list. **B**
  (`2acb9f8`, `401d208`): Users › Identity sync — "Add identity provider" opens a `DraftCard`
  (Name, Entity ID, Sign-in URL required); several providers show as rows; removal is
  `RecordFooter`'s typed confirmation through `deleteRecord('idp')`, people kept as entered here,
  roles unchanged ("Kept from Northwind directory"), sync log kept. `DraftCard`, `DraftInput`,
  `EditGrid` moved from Assets.jsx to `src/service/recordCard.jsx`; `RecordFooter`'s Close is
  optional. **C** (`06a789d`): company card (`?mc=1`) Edit details — domain, parent (itself or one
  of its own refused in words), plan, seats, account manager; delete through
  `deleteRecord('company')`, refused with the count of each thing that belongs to it, and for the
  operator; `childNodes.orgId` joins CASCADE. **D** (`47a8004`): a draft proposal's company, sent
  to and owner edit in Facts; a draft deletes with the key typed; any other status shows neither
  control. Sections files mark company and proposal fields editable.
- **Gates** on `401d208` (outputs in `/private/tmp/claude-501/s/096756303256/scratchpad/crud3/`):
  `bun test/smoke.js` exit 0, 3042 passed (`gate-smoke.txt`; 3032 at the start, 3042 already after
  E — I did not trace which generated checks the new paths added); `bun test/engines.js` exit 0, 404 passed (`gate-engines.txt`; was 358),
  the delete table 38 rows clean; `bun run build` exit 0 (`gate-build.txt`); `chrome-lock
  render-check` exit 0, 49 routes (`gate-render.txt`); `chrome-lock card-check` exit 0, 27 passed,
  0 owed (`gate-card.txt`); `chrome-lock width-check` exit 0, 19 routes, 2 pop-ups
  (`gate-width.txt`). `nav-check` exit 0 on every map touched: workspace 128/128, configuration 29/29, users 138/138 (`gate-nav-a.txt`; workspace was 125/128 at the start — the three Step 0 paths), catalog 128/128 (`gate-nav-catalog.txt`), projects 104/104 (`gate-nav-projects.txt`), assets 136/136 (`gate-nav-assets.txt`, run because the draft frame moved out of Assets.jsx).
- **Not verified:** the full `nav-check` (only the six maps above). No merge with `main` or other
  branches. The task card's tag control offering an added tag was checked by the stored list (an
  engines check), not by a click; the ticket card's was clicked. A company delete that goes through
  was proven only in the delete table: in the app every company has at least one contact (Add a
  company creates one) and contacts cannot be deleted, so the refusal is all a demo can reach.
  Pictures — before (build of `9fd3557`) and after (build of `401d208`), 1100×739, light and dark,
  in `…/crud3/shots/{before,after}/` by `…/crud3/shots3.js`: a label row being renamed, a label row
  mid-delete, the identity provider draft, its delete confirmation, the company card in Edit
  details, the company card refusing a delete, a draft proposal's delete confirmation, the service
  item card's delete confirmation. I looked at the after pictures and shortened the provider's
  delete line, which was cut off; Phil has not seen them.
- **Tests changed:** `test/nav/workspace.json` the three Step 0 paths (expect_text "Open Medium
  Customer Support", "Urgent Customer Support" with expect_card_text "Lumen Retail Group · via
  phone" (was "Urgent"), and "Urgent IT Support"); the path was wrong, not the card. `test/smoke.js`
  the Assets Modal guard counts five record Modals there plus the shared `DraftCard` (itself one
  record Modal) used by the five drafts — the same frames, counted exactly. New paths: catalog
  `servicecatalog.delete.item-card`, `-card-done`; configuration `configuration.list.*` (13);
  users `users.create.idp-draft`, `-required`, `users.create.idp`, `users.delete.idp-confirm`,
  `users.delete.idp`, `users.delete.idp-person`, `users.edit.company-plan`,
  `-account-manager`, `-domain-refused`, `-parent-refused`, `users.delete.company-refused`,
  `users.delete.proposal-confirm`, `users.delete.proposal`, `users.edit.proposal-owner`,
  `-company`, `users.view.proposal-sent-no-controls`. `test/deletes.js`: 14 TABLE rows (lists with
  a scoped scan `listRefs`, idp, company ×3, proposal ×2); rows may name their record (`record`)
  and scanner (`refs`); the renderer adds Users' three menus and the Companies and Proposals pages.
  `test/engines.js`: a lists block (11 checks) and an identity-provider block (8, with server
  renders of the person card and Users › internal and › sync).
- **Next:** to merge, take `w17/crud` at its wrap commit. Remaining audit gaps, all out of scope
  by the brief: no ticket delete, no person delete; a contact's organization cannot change and a
  contact cannot be deleted, so a company is never deletable in practice.
- **Held/blocked:** none. Commit `06a789d` also carried D's delete kind, TABLE rows and paths.

## 2026-12-12 — r5-roles, W17.10.15: a directory never sets a role
- **Changed:** Phil's ruling of 2026-12-12 ("Role and Perm assignments stay in our platform only")
  built on `w17/crud`, code tip `c980df8` (commits `1dc416c`, `bdb30d2`, `9d2347d`, `c980df8`).
  `src/lib/identity.js`: `roleForGroups`, `roleOrigin`, `mappedRoleGuess` and `mappingRoleIn` are
  gone; `planSync` no longer reads the groups a change carries (no role change, no "Role: … → …",
  no role line among the ignored); `applySync` creates every person as a Requester (no `role`,
  not added to `agents`) and its "created" line names no role; `setRoleIn` stores only
  `role`, `roleSetAt`, `roleSetById` and logs `Role: Agent → Manager` under a run whose trigger is
  `role` (shown as "Role changed"). Seed: the Northwind provider's `scim.groups` and `defaultRole`
  are removed, the joiner's empty `groups` field too, and Sam Whitfield's seeded "created" log
  line drops "role Agent from service-desk"; every seeded person keeps their role.
  `src/views/Users.jsx`: the Group → role section and its editor, the draft provider's
  `groups`/`defaultRole`, the person card's origin label ("From service-desk", "Set by hand",
  "Kept from …") and the "Use the mapping" menu item are gone; the SCIM panel says in one line that
  roles are never taken from the directory. Comments in `schema.js`, `deleteRecord.js`, `roles.js`
  and the identity seed no longer say a group gives a role. Kept: the attribute mapping (it never
  carried the role), the sync log's "left alone: …" note for non-role fields RelayHQ keeps (Phone,
  Location), and the delete line "roles unchanged" on removing a provider (still true). No
  membership-scope group list was kept: nothing used one.
- **Gates** (on `c980df8`, outputs in `/private/tmp/claude-501/s/096756303256/scratchpad/r5-roles/gates/`):
  smoke 0 (3043 passed), engines 0 (402 passed), build 0, render-check 0 (49 routes),
  width-check 0 (19 routes, 4 widths), card-check 0 (27 passed, 0 owed),
  `nav-check users configuration` 0 (165 of 165 reached). `test/deletes.js` also run: 0, 38 kinds clean.
- **Not verified:** the full `nav-check` over every map (only users and configuration, the maps
  edited or touched); a merge with any other branch. The landing-page shots in `public/shots/`
  were NOT regenerated, though the Users person card they show has lost its role-origin label —
  better done once after the merge than on each branch.
- **Tests changed:** `test/engines.js` — crud2's "a role set by hand" block rewritten: removed
  "a synced agent's role is said to come from the mapping", "the card says Set by hand and offers
  the way back", "a later sync leaves a hand-set role alone … and says why", "…and remembers what
  the mapping now gives", "a sync moves a role the mapping gave, and says so", both "the way back"
  cases; rewritten "role by hand: the role changes …" (now: no source or mapping stored), the log
  line case (now `Role: Agent → Manager`, trigger `role`), "a person nobody syncs" (no `back`), and
  the two card-render cases (no "From service-desk" for either reader); added "the mapping helpers
  are gone", the attack case (a sync carrying `relayhq-admins`/`administrators`/`Domain Admins`
  leaves an admin-set and an untouched role alone and takes the title), "a person a sync creates
  from an administrators group is a Requester, and is not offered work", and "the preview and the
  log say nothing about roles". crud3's idp-delete case "a mapped role says where it came from"
  replaced by "the card says nothing about the removed directory giving the role".
  `test/smoke.js` — the two vocabulary checks on `scim.groups` roles and `scim.defaultRole` are
  replaced by the guard "no identity provider carries a role mapping or a default role"; the
  provider check is renamed "maps real fields and stores no token"; a new check that every
  person's role is one of the four. `test/deletes.js` — the idp row compares `role` only
  (`roleSource` no longer exists). `test/nav/users.json` — `users.view.role-origin` →
  `users.view.role` (opens the menu; no "mapping" in it); `users.edit.role` rewritten (reopens the
  menu on Manager, nothing says "set by hand"); `users.edit.role-back` removed;
  `users.edit.role-logged` expects "Role changed"; `users.delete.idp-person` expects "Agent" and
  no "Kept from Northwind directory"; `users.sync.groups.read` → `users.sync.roles-kept-here`;
  `users.sync.groups.add` removed; `users.sync.waiting.joiner` drops "· role Requester".
- **Next:** merge `w17/crud` at the wrap commit; after the merge run every gate and regenerate the
  landing-page shots (`bun run build && bun scripts/chrome-lock.js bun scripts/gen-shots.js`).
  Pictures for the review page: `E5-idp-before.png`, `E5-idp-after.png`, `E5-person-before.png`,
  `E5-person-after.png` in `/private/tmp/claude-501/s/096756303256/scratchpad/r5-roles/shots/`.
- **Held/blocked:** none. Redesigning roles or permissions is the later item waiting on Phil; untouched.

## 2026-12-12 — r5-small, W17.10.16: four small follow-ups from the owner's review (time entry on one line, a contact moves company, a hand-made department, the draft proposal in the product's style)
- **Changed:** branch `w17/crud` in `~/Developer/relayhq-wt/crud`, from `17144ac`; code tip `e2ea805`.
  **E3** (`daf76c9`): ticket card › Time — editing an entry is ONE line (Duration, Note, a
  Chargeable switch, Save entry, Cancel); the Reason field takes a second line only when required,
  a refusal sentence shows under the line only when there is one. The new-entry composer is one line
  too (Duration, When, Who did it, Note, Chargeable, Log) at 1440 and at 1024 (the card is
  `max-w-4xl` at both, so it does not wrap; the Note field is the one that narrows, to ~97px with
  "Log 1h 30m"). The composer's "default · <why>" line became the switch's tooltip; the agreement is
  named in the Time line ("under Halcyon Clinical — Premium support"); the Log button says "Log
  time" / "Log 1h 30m". DS `Toggle` takes `ariaLabel` and `title`. **K2** (`c51ef47`, `e2ea805`):
  on a customer contact's card the Organization value is an Administrator's dropdown of companies
  (the operator left out), in read and in Edit details; a pick is one write,
  `src/lib/identity.js` `moveContactIn` (orgId, editedAt/By, an activity line "Moved from X to Y.
  Past requests stay with X."), and the card says the same under Details. Tickets, enrollments and
  approvals are not touched. `companyHolds` counts enrollments and marks tickets and enrollments
  `kept`; the refusal says "Move or delete them first." only when everything left can move or be
  deleted, otherwise "Tickets and enrollments stay with the company they were raised under, so it is
  kept." The company link under Linked records carries the title "Open <company>". **L3**
  (`4412307`): `settings.lists.department: ['Field Services']` in the seed. **Q1** (`14aad8e`): the
  proposal card body is `CardBlock`s (`bodyClassName="p-0"`); "Facts" → "Details"; Company, Sent to,
  Owner are `ValueField`s in `EditGrid`; quantities are `Stepper`; remove a line is the named
  `IconButton` (X); "Add a line" is the neutral outline; the draft footer has Close; facts
  `font-medium`, three across. `ValueField` and `Stepper` moved from Assets.jsx to
  `src/service/recordCard.jsx`.
- **Gates** on `e2ea805` (outputs and exit codes in
  `/private/tmp/claude-501/s/096756303256/scratchpad/r5-small/gates/`): smoke 0 (3044 passed; was
  3043), engines 0 (421 passed; was 402 — 17 move checks and 2 delete-table rows, 40 kinds clean),
  build 0, `chrome-lock render-check` 0 (49 routes), `chrome-lock width-check` 0 (19 routes, 2
  pop-ups), `chrome-lock card-check` 0 (27 passed, 0 owed), `nav-check workspace` 0 (128/128),
  `nav-check users` 0 (138/138), `nav-check configuration` 0 (30/30), `nav-check assets` 0
  (136/136, run because Assets.jsx changed). On the earlier tip `14aad8e` users failed once VOID
  (display off, `nav-users-void1.txt`) and once 137/138 (`nav-users-14aad8e-fail.txt`:
  `users.link.customer.company-mc`, fixed in `e2ea805`).
- **Not verified:** the full `nav-check` (only the four maps above). No merge with `main` or other
  branches. Dark theme not looked at. The move as a non-administrator was not seen in Chrome (the
  demo signs in as an Administrator); the read-only branch is code only. A company delete that goes
  through after its contact moved is proven in engines and the delete table, not by a click (no
  seeded company is free of tickets). Pictures (light, 1440, PNG) in
  `/private/tmp/claude-501/s/096756303256/scratchpad/r5-small/shots/`: `E3-before`, `E3-after`,
  `E3-after-typed`, `E3-after-reason`, `E3-after-1024`, `E3-after-typed-1024`, `K2-before`,
  `K2-after` (control open), `K2-after-moved` (the line), `K2-delete` (the refusal naming what is
  left), `L3-after`, `L3-after-locked` (Field Services mid-delete), `Q1-before`, `Q1-before-lines`,
  `Q1-after`, `Q1-after-lines`. Before pictures from a build of `17144ac`. I looked at each; Phil
  has not. Landing-page shots not regenerated.
- **Tests changed:** `test/nav/workspace.json` `workspace.edit.time-entry-chargeable` presses
  `aria:Entry chargeable` (was `aria:Entry chargeable: No`; Yes/No became a switch).
  `test/nav/users.json` `users.delete.company-refused` expects the new sentence (the old one was
  untrue while tickets stay); `users.edit.proposal-owner` / `-company` press `aria:Owner:` /
  `aria:Company:` and the name (were `select:`; four clicks, unchanged);
  `users.link.customer.company-mc` presses `aria:Open Lumen Retail Group` (the words now first match
  the move control; the path was wrong, not the card); new `users.edit.contact-company-open` and
  `users.edit.contact-company-move`. `test/nav/configuration.json` new
  `configuration.list.department-seeded-free`. `test/deletes.js` two company rows (its one contact
  moved away: deletes; no contacts and an enrollment: refused). `test/engines.js` the move block.
  `test/smoke.js` "at least one seeded department is not supplied by a directory". No guard
  weakened or recounted.
- **Next:** merge `w17/crud` at its wrap commit; after the merge run every gate and regenerate the
  landing-page shots (the person card shows the new Organization control). Locked department rows
  look the same as Field Services until pressed (the refusal is said on Rename/Delete) — if Phil
  wants the locks visible, that is a small follow-up on Configuration's list.
- **Held/blocked:** none.
## 2026-12-11 — dark-theme, W17.10.14: the dark theme's neutrals re-based on VS Code's default dark — a proposal, nothing merged
- **Changed:** branch `w17/dark-theme` (off `design/after` at `07971c7`), code commit `f7db7b3`.
  `src/index.css` declares a `night-100…950` ramp in a Tailwind v4 `@theme` block; `DARK` in
  `src/ds/tokens.js` and `HEAD_WASH.dark` point at it (LIGHT, accents and `gen-accents.js` untouched —
  the generator bakes no dark neutral). Mapping: bg #1E1E1E; bgSidebar / bgCard / modal / canvasBg
  #252526 (opaque); bgSubtle / floatBg #2D2D30; bgInput #3C3C3C; bgHover / bgActive #2A2D2E solid;
  border / divide / divideSoft #333333; borderLight / floatBorder / rule / trackOff #454545; ringOnBg
  and textInverse #1E1E1E; text #D4D4D4; textSecondary #BBBBBB; textMuted #A6A6A6; overlay black 60%;
  portalCard #252526 + #333333 border + #2A2D2E hover; portalInput #3C3C3C + #454545 border; portalBg
  gradient on #1E1E1E (purple kept); canvasGrid #454545; canvasEdge #858585; head wash #252526 at 40%.
  New `test/contrast.js` (in `test` and `check` scripts); smoke guard 2 now also forbids `night-*`
  outside tokens.js.
- **Source:** github.com/microsoft/vscode at commit `b761d86e2cfb74b72d397567fe525000887c1e76`, read
  2026-12-11 with `gh api`. Dark+ (`dark_plus.json`) sets no workbench colours of its own — it
  `include`s `dark_vs.json` — so every value is from **dark_vs** or the colour registry it falls back
  on; **Dark Modern** (`dark_modern.json`) was fetched and not used. From `dark_vs.json`: #1E1E1E
  `editor.background`, #D4D4D4 `editor.foreground`, #252526 `menu.background`, #454545
  `menu.border`, #A6A6A6 `input.placeholderForeground`, #BBBBBB `sideBarTitle.foreground`. From the
  registry (dark defaults): #252526 `sideBar.background` / `editorWidget.background`, #333333
  `activityBar.background`, #2A2D2E `list.hoverBackground`, #3C3C3C `input.background`, #CCCCCC
  `foreground`, #858585 `editorLineNumber.foreground`. **#2D2D30 is in none of them** (it is Visual
  Studio's); kept from the brief. `widget.border` at that commit is #303031, not the published #454545.
- **Gates (on `f7db7b3`, scratch `…/scratchpad/dark-theme/`):** smoke exit 0, 3019 passed
  (`gate-smoke.txt`); engines exit 0, 280 (`gate-engines.txt`); contrast exit 0, 17/17
  (`gate-contrast.txt`); build exit 0 (`build.txt`); render-check exit 0, 49 routes
  (`gate-render.txt`); card-check exit 0, 26 passed 0 owed (`gate-card.txt`); width-check exit 0,
  19 routes × 4 widths + 2 pop-ups (`gate-width.txt`). All Chrome runs under chrome-lock, no
  sleep/display-off. nav-check not run (nothing clickable moved).
- **Pictures:** `shots/before|after` (eleven gen-shots screens) and `shots/before-extra|after-extra`
  (portal home, a Get Help topic card, Configuration), both themes, 1100×739. gen-shots' dark-darker
  guard passed on all eleven. Read: cards read as surfaces on the page; borders visible; muted text
  is clearly easier to read; pills sit fine. Cards inside a modal now share its fill and are carried
  by their border alone; the portal hero wash reads slightly muddier on grey; Configuration's grey
  "fixed" pills (#2D2D30 on #252526) are low-contrast as fills (their text is fine).
- **Not verified:** a merge with any other W17.10 branch; nav-check; light theme (untouched, and
  contrast.js reports light muted on bgSubtle at 4.41:1 — pre-existing, not enforced).
  `public/shots/` was not regenerated, so the landing page's dark pictures are now stale if this merges.
  `src/views/Landing.jsx` (held) bypasses tokens and was left: `bg-[#0a0812]` section (l.638),
  `bg-white/10` (l.643), `border-white/10 bg-white/[0.04]` (l.675), a dark-only gradient (l.353).
  Theme-independent literals left as they are: the image-carousel `bg-black/55` controls in Portal.jsx
  (l.4396–4409), `ring-stone-400/30` in forms.jsx:185, `hover:border-stone-400` in primitives.jsx:313.
- **Tests changed:** `test/contrast.js` added; `test/smoke.js` RAW_GREY gains `night` (stricter).
  No expectation repointed.
- **Next:** Phil reads the before/after pictures. If he takes it, merge `w17/dark-theme`, regenerate
  `public/shots/` (`bun run build && bun scripts/chrome-lock.js bun scripts/gen-shots.js`), and decide
  the portal hero wash strength for the lighter page.
- **Held/blocked:** the whole item is a proposal to photograph — not merged until Phil says so.
## 2026-12-12 — mc-audit, W20.1: what the multi-company layer does today, at 20201f5
- **Changed:** one document, `docs/design/2026-12-12-multi-company-audit.md`, on branch
  `docs/mc-audit` (worktree `relayhq-wt/mc-audit`, based on `20201f5`). No product code, no tests.
  Counts come from `/private/tmp/claude-501/s/096756303256/scratchpad/mc-audit/count.js` (output
  in `count.out` beside it); citations are `file:line` at `20201f5`.
- **Gates:** `bun test/smoke.js` on `aaf9e46`: exit 0, 3042 passed (output in the scratch folder,
  `smoke.out`). No other gate run; nothing in `src/` changed.
- **Not verified:** nothing was clicked in a browser; the document's "Not checked" list names
  six open points (company card by `?card=` with the switch off, guard 6, the agreement link on
  the Time section, among others).
- **Tests changed:** none.
- **Next:** the lead reads sections 1, 7 and 8 and writes the questions page. The findings most
  likely to shape it: a customer and a client company are the same `organizations` row with no
  field to tell them apart; the grant is read in two opposite directions (desk vs estate); the
  projects grant and chargeable time both run with the switch off; `?mc=1` persists.

## 2026-12-12 — msp-research, W20.2: MSP billing and access research synthesis
- **Changed:** `docs/research/2026-12-12-msp-billing-access.md` (new) on branch
  `docs/msp-research`, synthesis commit `8d844e6`. Twelve findings; one section each on where
  "billable" is decided, paid seat versus permissions, and directory-assigned access; a half-page
  on per-client versus global configuration; what could not be verified; sources with V/R marks.
- **Gates:** none apply — docs-only, no code touched. No product gate was run.
- **Not verified:** ConnectWise (login wall), HaloPSA (guide URLs 404 after the move to
  usehalo.com), Atera and Harvest (403) — all Reported only, listed in the document's "What could
  not be verified". Pages were opened through a fetching agent returning verbatim extracts; parts
  it flagged as summarized are not marked Verified.
- **Tests changed:** none.
- **Next:** the lead reads the Findings and writes the recommendation for E20; the open
  sub-question under Phil's IdP ruling is whether the seat itself (Agent versus Requester) may
  come from the directory (Freshservice lets it; see Q3 "Middle positions").
- **Held/blocked:** none.

## 2026-12-12 — integrate, W21.1: the approved branches merged on `w17/integrate`, every gate green on `c826b94`
- **Changed:** branch `w17/integrate` (worktree `~/Developer/relayhq-wt/integrate`), cut from `main`
  at `62341ba`. Not pushed; `main` untouched. Merges, in order, each `--no-ff`:
  `design/after` `f1afa96` → `d19af78`; `w17/portal-home` `532d6aa` → `b92c48d`;
  `w17/crud` `c344d83` → `5763f16`; `w17/dark-theme` `7baf063` → `833efe2`; `docs/mc-audit`
  `7572734` → `7049603`; `docs/msp-research` `3704867` → `5f3f03a`. `w17/admin-nav` and
  `r3/spelling` not merged.
  - **Conflicts and how each was resolved:**
    - `src/views/Portal.jsx` (portal-home): only the `react` import line; union of both
      (`useLayoutEffect` from design/after, `createContext`/`useContext` from portal-home). Every
      portal-home hunk (look context, logo, backdrop variants, D15/D16/D17 edits) auto-applied onto
      design/after's rewrite; checked by reading portal-home's whole diff against the merged file.
    - `src/views/Configuration.jsx` (crud): two import blocks; union (portal-home's
      `LayoutTemplate`, `portalLook`, `NewRecordModal`; crud's `Check`, `choiceLists`, `deleteRecord`).
    - `src/views/Forms.jsx` (crud): the store import; portal-home's `patchInDurably` and
      `imageUpload` kept, crud's `deleteRecord` added, `removeFrom` dropped because crud had replaced
      both of its calls (subform and portal delete) with `deleteRecord`.
    - `test/engines.js` (crud): both sides appended a block at the same place (portal-home's
      image-upload tests, crud's delete/identity/move tests); both kept, nothing dropped.
    - `src/ds/tokens.js` (dark-theme): the `DARK` object. dark-theme's night ramp taken, plus the one
      key portal-home added, `heroScrim`, repointed from `stone-950` to `night-950` so the picture
      scrim fades into the new page color. No other key differed between the two sides.
    - No conflict in `src/index.css`, `test/smoke.js`, `test/nav/*.json`, `package.json` or the
      journals (union).
  - **Counts recounted on the merged tree:** smoke 3073 (3019 after design/after, 3048 after
    portal-home, 3073 after crud; dark-theme and the documents add none); engines 432 (429 after the merges + 3 schema tests added here).
- **Fixes and owed items, one commit each:**
  - `61ab47e` — the portal's expanding section (design/after) passed `inert=''` when closed; React
    19 reads `''` as false, so collapsed rows stayed focusable. Found because crud's page-render test
    made React warn after the merge. Now `inert={!open}`.
  - `2086bd5` — **saved demo data:** `SCHEMA_VERSION` 7 → 8 in `src/store/store.js`, with the reason
    in its comment (D40 slide addresses, portal look fields, delete clean-up, role fields removed).
    `loadPersisted` returns null for any other version and `main.jsx` then loads `buildSeed()`.
    **Proved by a test**: three engines checks stub `localStorage`, put a v7 blob with picsum slides
    and mapped roles, assert it is refused, and assert a current-version blob loads.
  - `a124ca2` — **the portal card's two explainer hints removed**: the muted line under Background
    picture ("Drawn behind the headline…" / "No picture yet…") and under Logo ("Shown on the brand
    tile…" / "No logo…") in `Forms.jsx › MediaField`. Identified as the only explainer sentences
    portal-home added to the card; a refusal still prints in red there.
  - `1c36dda` — path repointed (below).
  - `c826b94` — `public/shots/` regenerated (22 pictures, power log clean); looked at portal dark,
    ticket light, desk dark — gray dark theme, value dropdowns, no external pictures.
  - `src/views/Landing.jsx` untouched (`git diff 62341ba c826b94 -- src/views/Landing.jsx` empty).
- **Gates:** final tested sha `c826b94`; files in
  `/private/tmp/claude-501/s/096756303256/scratchpad/integrate/gates/`, each alone, foreground.
  | Gate | Exit | Count | File | Sha |
  |---|---|---|---|---|
  | smoke | 0 | 3073 passed | `smoke.txt` | c826b94 |
  | engines | 0 | 432 passed | `engines.txt` | c826b94 |
  | build | 0 | clean | `build.txt` | c826b94 |
  | render-check | 0 | 49 routes | `render-check.txt` | c826b94 |
  | width-check | 0 | 19 routes, 2 pop-ups | `width-check.txt` | c826b94 |
  | card-check | 0 | 27 passed, 0 owed | `card-check.txt` | c826b94 |
  | nav-check, 14 maps | 0 each | 1297 / 1297 replayable (1301 mapped) | `nav-*.txt`, `nav-summary.txt` | a124ca2 / 1c36dda |
  | search, portal-addresses, contrast, deletes, catalog-guards | 0 | 275, 76, 17/17, 40 kinds, 38 | `extra-*.txt` | c826b94 |
  No Chrome run was VOID. `record-rule.js` is a data module read by smoke and card-check; run alone it
  prints nothing and exits 0. `package.json` names no other test script.
  The nav replay ran as one `bun test/nav-check.js <map>` per map, not one no-argument run: the agent's
  shell caps a foreground command at 10 minutes. Seven maps ran on `a124ca2`, seven on `1c36dda`;
  `a124ca2..c826b94` changes only `test/nav/service.json` (one expectation) and `public/shots/`
  (only `Landing.jsx` reads them, and no map visits it), so the results stand for `c826b94`.
- **Tests changed:**
  - Repointed: `problems.facet.header-controls` (service map). D25 had set `expect_text` to
    `Priority:`, which is only the dropdown's aria-label; the replay reads `innerText`, so the path
    could not reach on `design/after` either. It now expects the owner's visible "Reassign" beside the
    two value dropdowns, and its eval records both aria names (`status: true, priority: true`).
    First service run on `a124ca2`: 152/153, exit 1 (`nav-service-run1-a124ca2.txt`); after: 153/153.
  - Added: three engines checks for the schema version. No path deleted, no guard weakened.
- **Not verified:** a single no-argument `nav-check` run (pieces only, see above); the upload of a real
  picture or logo on the merged tree (not drivable by the replay); the portal hero wash on gray (Phil's
  call, T-items); the 57-address count in the schema comment is taken from `plan.md`, not recounted.
  Slips: one inline `bun -p` to print the temp dir, and a `chrome-lock` wrapper around `nav-replay`
  that deadlocked on the lock nav-replay takes itself (stopped after 5 minutes; rerun bare). `git
  config merge.conflictstyle diff3` was set on the shared repo for one step and unset straight after.
- **Next:** the lead reads the gate files; then fast-forward `main` to the wrap commit and push.
  W21.2 (the two left-side menus) starts from that `main`.
- **Held/blocked:** none. Landing page still held.

## 2026-12-12 — journey (scout), W21.5: fact-finding for the request ↔ asset walkthrough
- **Changed:** no product code. Added `docs/design/2026-12-12-request-asset-journey-findings.md`:
  the three runs (employee asks for a laptop, for an Adobe seat, reports a fault on a laptop they
  hold), each step with who acts, the control's words, the record written and what it links to; the
  other brief points (external contact, changes, asset card, search, offboarding); every link field
  with file:line; 14 gaps; seed counts. Branch `w21/journey`.
- **Gates:** none run — no product change. Seed counts: `bun count.js`, exit 0, output in
  `/private/tmp/claude-501/s/096756303256/scratchpad/journey/count-output.txt`. Capture run 1
  (`capture.js` under `chrome-lock`): 34 pictures, 0 faults, **exit 4 VOID** — the screen was locked
  with the display off; kept in `…/journey/shots-run1-void/`.
- **Not verified:** every picture is to be retaken with the display on (the findings say so at the
  top); five pictures (07b, 25b, 25c, 30b, 36-*) and the dump of the written records exist only after
  the retake. Approving and completing a request end to end was not walked. Multi-company mode, the
  Technology and Onboarding portals not walked.
- **Tests changed:** none.
- **Next:** when the display is on, rerun `bun scripts/chrome-lock.js bun …/journey/capture.js` from
  this worktree, open every picture, fix any path in the findings, recopy them to scratch, then
  `done.txt`. The lead writes the walkthrough page's wording from the findings.
- **Held/blocked:** the retake waits on the screen being unlocked.

## 2026-12-12 — Lead: rounds three, four and five answered and LIVE at `1762b25`; round six out; three branches parked behind a locked screen
- **Changed:**
  - Phil answered round five (11 approved, `E4` change, `E5` not now), round three (7 of 7) and
    round four (12 approved, `N2` change); each is in `docs/decisions.md` with his notes verbatim.
    His `E5` ruling: roles and permissions are assigned in the platform only, never by a directory.
  - Built on `w17/crud` and read by the lead: W17.10.15 (a directory never sets a role) and
    W17.10.16 (time entry on one line, a contact moves company, a hand-made department, the draft
    proposal restyled).
  - E20 reopened: the multi-company audit (`docs/design/2026-12-12-multi-company-audit.md`) and
    the MSP research (`docs/research/2026-12-12-msp-billing-access.md`) written; round six
    published privately (25 decisions; wording `docs/design/2026-12-12-round-six-questions.md`).
  - **W21.1 done and LIVE.** Six approved branches merged on `w17/integrate`; the lead read every
    gate file (smoke 3073, engines 432, build, render 49, width 19 + 2, card 27/0, 1297 of 1297
    click paths, five extras — all exit 0); pushed as `1762b25` at 13:34; CI run 49016911151
    green at 14:25; the live page serves the same bundle names as the local build.
  - W21.5 fact-finding done (`w21/journey` `7e62395`): the portal asks which machine and writes
    no link. The lead wrote the walkthrough's wording
    (`docs/design/2026-12-12-request-asset-journey-walkthrough.md`: `F1`, `R1`–`R7`).
  - W21.10 built and wrapped (`w21/asset-link`, tested `1a5dfe4`, wrap `0fc3d6a`): non-Chrome
    gates read by the lead, all exit 0 (smoke 3084, engines 452). W21.2 built on `w21/menus`,
    not yet gated.
  - `plan.md`: E20, E21 (W21.1–W21.10), W17.10.15–17, W19.20 (CI's actions off Node.js 20).
- **Not verified:** nobody has looked at the live product by eye; no Chrome gate has run on
  `w21/menus` or `w21/asset-link`; every walkthrough picture is from a run taken with the screen
  locked; round six has not been opened on claude.ai by anyone but (perhaps) Phil.
- **Next:** when the Mac is unlocked with the display on (check `ioreg -n Root -d1 -a` for
  `IOConsoleLocked` and the last "Display is turned" line of `pmset -g log`), message agents
  `menus`, `assetlink` and `journey` to run what each owes — or, in a new session, brief one
  fresh Opus agent per branch from its last worklog entry. Read each one's gate files in
  `scratchpad/<name>/gates/` (scratch does not survive a reboot; if it is gone the gates are
  rerun). Then: have the walkthrough page built from the wording and the retaken pictures,
  publish it privately, declare `responses` and `changes`; send `w21/menus` to an integrator and
  push when green; read round six's answers (slug `90431ff4-3c6a-4ea3-a424-530e3a07bb46`) when
  Phil says it is done and write W20.4+ and W17.10.17's acceptance criteria.
- **Held/blocked:** see `plan.md` Held — the locked screen; the walkthrough page; round six
  awaiting answers; `w21/asset-link` not merged before `F1`; `main` is docs-only commits ahead
  of `origin/main` (`1762b25`) and is not pushed on its own. Open readings Phil has not
  confirmed: `E1` (the system line counts as "shows as a note"), `A3` (retire; delete only for
  never-used units), `E5` (a synced person arrives as a Requester).

## 2026-12-12 — journey (scout), W21.5: pictures retaken with the display on
- **Changed:** `docs/design/2026-12-12-request-asset-journey-findings.md` updated from capture run 2:
  provisional banner replaced, approval cards (1.6), license-field pictures (2.6, gap 5 rewritten:
  David is offered two licenses as a bare "undefined"), the seeded TKT-4814 lists its approval while a
  new request's does not (gap 9), desk search with filters cleared, global search "Figma", records
  read back from the saved store (`records` in `capture-facts.json`). Branch `w21/journey`.
- **Gates:** none (no product change). Capture run 2: 40 pictures, 0 faults, exit 0, `chrome-lock`
  "no sleep and no display-off during this run" — `…/journey/capture-run2.txt`. Every picture opened
  and checked against its step.
- **Not verified:** approving/completing a request end to end; multi-company mode; the Technology and
  Onboarding portals; the Return equipment and VPN forms (read from the seed).
- **Tests changed:** none.
- **Next:** the lead writes the walkthrough page's wording from the findings; pictures are in
  `/private/tmp/claude-501/s/096756303256/scratchpad/journey/shots/`.
- **Held/blocked:** none.

## 2026-12-13 — journey, W21.5: the walkthrough page built (not published)
- **Changed:** no repo code. Built `/private/tmp/claude-501/s/096756303256/scratchpad/journey/page/`
  (index.html + 37 pictures) with `build-page.py` from the lead's wording
  (`docs/design/2026-12-12-request-asset-journey-walkthrough.md` at `c5d592d`), head and storage
  script taken from review-page6's page; items F1, R1–R7 in collection `responses`, the free-text
  list in `changes`. The lead publishes it.
- **Gates (page checks):** `bun check-page.js --final` exit 0, all held — eight ids in order, 38 files,
  none unused, 20 of 20 carried sentences verbatim, 0 pending (`…/journey/check-page.txt`). Chrome
  capture under `chrome-lock`, light and dark at 1280 and 390: "capture: all checks held", exit 0,
  no sleep or display-off, no page errors (`…/journey/capture-page-final-run.txt`, slices in
  `…/journey/page-slices/`); five slices opened.
- **Not verified:** saving answers on the published page (this view cannot reach the store).
- **Tests changed:** none.
- **Next:** the lead publishes the page; Phil answers F1 and R1–R7.
- **Held/blocked:** the page is held until Phil's go-ahead, like every outward-facing page.
- **Rebuilt 2026-12-13:** three sentences corrected in the wording (`c57c91e`: the six forms' question, R2's Check in / Check out, the ticket numbers under the Today / After table); only index.html changed (sha256 `2dba5874abd5…`), pictures byte-identical; check-page 23 of 23 sentences, capture "all checks held", exit 0, clean power window (`capture-page-final-run2.txt`).

## 2026-12-13 — menus, W21.2: Configuration and Administration as two left-side menus, on the merged tree
- **Changed:** branch `w21/menus` from `main` `1762b25`, build tip `573be02`.
  - `ced3f21` — `3b2b1b5`'s source change reapplied on today's files. `src/App.jsx` and
    `src/components/TopBar.jsx` had not changed since `3b2b1b5`'s base (`526805c`), so their hunks
    were applied as they were (`git apply --check` clean). `src/views/Configuration.jsx` and
    `src/views/Users.jsx` were edited by hand: the header tab strips are gone (Configuration's
    `useMenu` reads `configurationEntries()` from App.jsx; Users' `menu` is `null`), nothing else in
    them changed. Main sidebar: Work, Service, Content, then a rule and two entries,
    Configuration and Administration. An area page shows Back, the area's name, then its pages:
    Configuration has Portals, Business Rules, Automations, then "Cards and fields" (one entry per
    module); Administration has Internal people, External people, Identity sync. Addresses are
    unchanged.
  - `54e4b3c` — `scripts/nav-replay.js` gains an optional `expect_eval: true`. With it, a path fails
    `eval-not-true` unless the eval result is deeply true (`true`, or a non-empty object or array
    whose values are all deeply true). `problems.facet.header-controls` uses it, and no other path does.
  - `8dd186b` — click paths rewritten (see Tests changed).
  - `573be02` — `public/shots/` regenerated (20 of 22 pictures changed; the portal's two have no
    sidebar).
- **Gates:** all files are in `scratchpad/menus/gates/`.
  - On `573be02` (`sha.txt`): smoke 3081, engines 432, build clean, search 275, portal-addresses 76,
    contrast 17/17, deletes 40 kinds clean, catalog-guards 38. Every one exited 0.
  - On `8dd186b`, the last commit before the shots: render-check 49 routes, width-check 19 routes
    plus 2 pop-ups, card-check 27 passed / 0 owed, each exit 0 with a clean power window.
  - The 14 maps, one run each on `8dd186b`: 1297 of 1297 replayable paths reached (1301 mapped),
    every map exit 0 (`nav-summary.txt`).
  - `git diff --stat 8dd186b 573be02` lists only `public/shots/*.png` (`chrome-gates-stand.txt`),
    so the Chrome results stand for `573be02`.
  - The proof that `expect_eval` bites: the path with a deliberately wrong "Priority-WRONG:" label
    failed `eval-not-true` with exit 1 in a clean window (`nav-evalproof-fail.txt`). The real path
    passes on its own with `{status: true, priority: true}`, exit 0 (`nav-evalproof-pass.txt`).
  - Two VOID runs are kept under their own names: `nav-evalproof-fail-void1.*` and
    `nav-users-void1.*`. The screen was locked and the display off from 13:33 to 23:06 on 12-12.
- **Not verified:** a single no-argument `nav-check` run (14 pieces instead). Collapsed-sidebar
  mode of the area menus (no gate looks at it; read in code only). A click-through of Back by eye:
  the replay drives it in 50 paths, but nobody has looked at it. The crumb "Configuration ›
  Cards and fields" is cut off by the search box at 1280 px. The old crumb "Administration ›
  Configuration" was cut off the same way, so this is not new, and it is not fixed.
- **Tests changed:**
  - Smoke: "Configuration is under Administration, after Users" (a regex that assumed the old
    shape) is replaced by `3b2b1b5`'s two area-shape checks, plus five new ones:
    - Configuration's menu is Portals, Business Rules, Automations, then Cards and fields.
    - Administration's menu is Internal people, External people, Identity sync.
    - An area menu has a Back row and the area's name as a heading.
    - The area menus navigate only to configuration, rules, automations and users, and the
      `AREA_HOME` addresses are fixed.
    - Neither header carries a tab strip.
  - Smoke went from 3073 on `1762b25` to 3081 (one check replaced by seven; the other two are the record rule's per-module check run twice more, because the two area `entry` objects repeat the ids `configuration` and `users` in `NAV_GROUPS` — worked out from the code, since smoke prints only failures).
  - Click paths: 50 repointed, all because of the approved menu change. Each run log
    (`scratchpad/menus/navfix-list.txt`) gives every path with its before and after.
    - 47 by `scratchpad/menus/navfix.js`, a port of `navfix.py`:
      - a `nav:` step taken from an area page gets `nav:Back` before it;
      - `nav:Users` becomes `nav:Administration`;
      - `nav:Business Rules` / `nav:Automations` from the main menu go through
        `nav:Configuration`.
      - By map: assets 7, automations 4, configuration 6, learning 4, library 3, portal 1,
        projects 6, rules 3, service 5, workspace 8.
    - 3 by hand (`navfix-users.js`): `users.r3.company.marker`, `users.r3.company.picker` and
      `users.r3.proposal.marker` get `nav:Back` before Companies / Proposals. These are the
      W17.10.11 note's three.
    - Claimed click counts follow the added steps.
  - `problems.facet.header-controls` now asserts its eval (`expect_eval`).
  - No path was deleted and no guard was weakened. The record rule still reads the same modules
    from `NAV_GROUPS` (the area groups keep them as `items`).
- **Next:** the integrator merges `w21/menus` at its wrap commit into `main` and pushes. If `main`
  has moved, rerun the maps whose files changed. W21.3 (naming the Cards and fields entries, titling
  the people page) branches from here.
- **Held/blocked:** none. Landing page still held.

## 2026-12-13 — menus, W21.2 follow-up: the breadcrumb is never under the search box
- **Changed:** `w21/menus`, tip `50e4a09`.
  - `adbb3ec` — `test/width-check.js` checks every route at all four widths. The breadcrumb's
    painted right edge must be left of the search box's left edge, and the last crumb must not
    be truncated. A Configuration card page (`#/configuration/assets`) and Administration ›
    Internal people (`#/users`) are among the routes.
  - `f675a03` — `src/components/TopBar.jsx`. The search box was centered on the screen by
    `translateX(-rail/2)`, which the grid cannot see, so it was painted over the breadcrumb.
    Now a fourth grid track as wide as the rail does the centering.
    - The breadcrumb is a grid of its own: the first crumb shortens with an ellipsis, while the
      separator and the last crumb are never cut.
    - The Configuration trail is two crumbs: "Configuration › My Workspace" (or Portals).
  - `8b7b2e8` — refinements to that fix:
    - The fourth track applies from xl (1280px) up. Below that the search box is centered in the
      bar, because at 1024px centering on the screen left the first crumb no room at all.
    - The account controls stay on one line (`whitespace-nowrap`), and the right track's floor
      is their width.
    - The first try at centering in the bar ran the search box under "Open portal" at 1024px.
      `width-check` now also fails when the search box ends right of the first account control.
  - `50e4a09` — landing shots regenerated (15 changed; the users page's breadcrumb changed).
- **Gates:** in `scratchpad/menus/gates/`, suffix `-b`, all on `50e4a09`.
  - smoke 3081, engines 432, build clean.
  - render-check 49 routes, width-check 19 routes plus 2 pop-ups, card-check 27 / 0.
  - nav maps: configuration 33/33, users 138/138, workspace 128/128.
  - Every gate exited 0.
  - The guard bites: `width-breadcrumb-fail.txt` (on `adbb3ec`, before the fix) exited 1 with 19
    failures. At 1024px every route had its crumbs under the search box; at 1280px the two area
    pages were also cut. `width-actions-fail.txt` (the build that overlapped "Open portal")
    exited 1 with 19 failures.
  - At 1280px, measured: the search box is centered at 640 of 1280, and the crumbs end at 404px
    with the search box starting at 416px.
- **Not verified:** the other eleven maps on `50e4a09` (the integrator reruns them on the merged
  tree). The collapsed sidebar (rail 4rem) is not measured by any gate.
- **Tests changed:** `width-check` gained the two checks above (stricter, every route). No path was
  repointed: no map asserted the old breadcrumb text.
- **Next:** the integrator merges `w21/menus` at this wrap commit.
- **Held/blocked:** none.

## 2026-12-13 — integrate2, W21.2: `w21/menus` and `w21/journey` merged on `w21/integrate`, every gate green on `31bca87`
- **Changed:** branch `w21/integrate` from `main` at `eb724aa`, worktree
  `~/Developer/relayhq-wt/integrate2`. `81ce46f` merges `w21/menus` at `80f1c7e`; `414c861` merges
  `w21/journey` at `791c4ad` (documents only); `31bca87` puts the merged worklog entries in time
  order. Nothing else merged (`w21/asset-link`, `w17/admin-nav`, `r3/spelling` untouched). `main`
  not touched, nothing pushed, `public/shots/` and `src/views/Landing.jsx` not touched.
- **Conflicts:** none reported by git — `.gitattributes` sets `merge=union` on both journals. The
  union put journey's three W21.5 entries after menus' two W21.2 entries. `31bca87` reorders the
  tail of `docs/worklog.md` by commit time: journey scout (12-12 14:29) before the lead's entry
  (12-12 15:31), then journey retake (23:36), journey page (12-13 00:22/00:26), menus W21.2
  (00:33), menus follow-up (01:02). `docs/decisions.md` needed nothing (menus' two 12-13 entries
  already last; journey added none). A script (scratch `verify-journal.js`) checked that every
  `## ` section from `main`, `80f1c7e` and `791c4ad` is in the merged file byte-identical, with no
  duplicates and nothing extra: worklog 39 sections, decisions 40, 0 problems each. The only
  byte change beyond order is one blank line between entries. The merged code tree equals
  `80f1c7e` outside `docs/` and `plan.md` (from `main`).
- **Gates** (scratch `/private/tmp/claude-501/s/096756303256/scratchpad/integrate2/gates/`, each
  with `.txt`, `.exit`, `.sha`):

  | Gate | sha | exit | result |
  |---|---|---|---|
  | after merge 1: smoke / engines / build | `81ce46f` | 0 / 0 / 0 | 3081 / 432 / clean |
  | after merge 2 + reorder: smoke / engines / build | `31bca87` | 0 / 0 / 0 | 3081 / 432 / clean |
  | smoke | `31bca87` | 0 | 3081 passed |
  | engines | `31bca87` | 0 | 432 passed |
  | build | `31bca87` | 0 | clean |
  | render-check (chrome-lock) | `31bca87` | 0 | 49 routes, power log clean |
  | width-check (chrome-lock) | `31bca87` | 0 | 19 routes × 4 widths, 2 pop-ups, power log clean |
  | card-check (chrome-lock) | `31bca87` | 0 | 27 passed, 0 owed, power log clean |
  | nav-check, 14 maps one per run | `31bca87` | all 0 | 1297 of 1297 replayable (1301 mapped), none VOID (`nav-summary.txt`) |
  | search / portal-addresses / contrast / deletes / catalog-guards | `31bca87` | 0 each | 275 / 76 / 17 of 17 / 40 kinds / 38 |

  Before the first Chrome gate: last `Display is turned on` at 12-12 23:06, `IOConsoleLocked`
  false. No VOID runs, no failed runs, nothing rerun.
- **Not verified:** CI (nothing pushed). The five extras ran one after another in one shell call
  (each with its own output and exit file), not each in its own call. This wrap commit is
  documents only; smoke is rerun on it (`smoke-wrap.txt`), the Chrome gates are not.
- **Tests changed:** none.
- **Slips:** the first `nav-summary.txt` labelled every map "power-unstated" because nav-check
  prints nothing about power on a clean run; relabelled "not-void" — the first version is kept as
  `nav-summary-v1.txt`.
- **Next:** on the lead's word, merge any newer `main`, re-gate smoke/engines/build,
  fast-forward `main`, push, watch CI.
- **Held/blocked:** none.

## 2026-12-13 — importer, W21.7: bulk CSV import of hardware on Assets
- **Changed:** branch `w21/hw-import`, code tip `a32d821` (commits `e85bc95`, `dd18189`,
  `a32d821`). `src/lib/csv.js` is now the one CSV reader (`splitRows`, `readTable`); the people
  import's `parseCsv` (`src/lib/identity.js`) calls it with its own headings and keeps its
  behaviour and wording. `src/lib/hardwareImport.js`: columns, template, `parseHardwareCsv`,
  `planHardwareImport` (add or skip, every problem on a row in words), `applyHardwareImport`
  (writes the planned units, a `hardwareImports` record and `fieldSources` stamps; nothing when
  no row is good), `importOf`. `src/components/HardwareImport.jsx`: the dialog (paste, choose a
  file, download or copy the template, sample rows, preview table, result linking each unit with
  `openCard`) and `UnitImportLine` for the unit card. `src/views/Assets.jsx` gains only the
  Import CSV control in the hardware header, the dialog mount and the card line. `schema.js` adds
  `hardwareImports` and its typedefs; `store.js` goes to stored-data version 9 with a `MIGRATE[8]`
  step, so a v8 blob loads with its edits instead of being dropped. Decisions: the 12-13 importer
  entry in `docs/decisions.md`.
- **Gates** on `a32d821`, each alone, output and exit in
  `scratchpad/importer/gates/`: smoke 0 (3113), engines 0 (481), build 0, render-check 0 (49
  routes), width-check 0 (19 routes, 2 pop-ups), card-check 0 (27 passed, 0 owed), nav-check
  assets 0 (141 of 141), nav-check users 0 (138 of 138), search 0 (275), deletes 0 (40 kinds),
  contrast 0 (17/17). One failed run, on `dd18189`: width-check 1, `#/assets` band 1 went to 3
  control rows at 1280 and 1440 under `?mc=1` with the labelled button; kept as
  `try-width-1.txt`; fixed in `a32d821` (icon below 1600px). No VOID runs. Pictures in
  `scratchpad/importer/shots/` (preview with two good rows and one problem, result, imported unit
  card), taken on `a32d821` and checked by eye.
- **Not verified:** dark theme; the multi-company build by hand (width-check and render-check
  run with `?mc=1`; the unit takes `settings.selfOrgId` exactly as New unit does); a real file
  through Choose a CSV file and the template download in a headed browser (only paste was driven);
  Copy the template (headless has no clipboard); the `eval` values of the new click paths (the
  nav-check summary does not print them, and none is `expect_eval`); any merge with
  `w21/asset-link`, which also edits `Assets.jsx` and `test/nav/assets.json` (both of mine are
  small: an `actions` prop, one state line, one mount, one card line; five paths appended at the
  end of the assets destinations).
- **Tests changed:** engines gained 29 checks (W21.7 block, the v8 migration, delete of an
  imported unit); no expectation repointed. `test/nav/assets.json` gained five paths
  (`assets.import.open`, `.preview`, `.bad-header`, `.run`, `.created-card`); none deleted or
  weakened.
- **Next:** merge `w21/hw-import` (expect a conflict near the hardware header in `Assets.jsx` and
  at the end of `test/nav/assets.json` if `w21/asset-link` lands first); W21.6 reads
  `unit.fieldSources.serial` / `.cost` for its locks.
- **Held/blocked:** none.

## 2026-12-13 — importer, W21.7 follow-up: only supplied fields are stamped
- **Changed:** `6b4b216` on `w21/hw-import`. The lead saw "8 values came from the file" on the
  imported-unit card for a row that filled seven columns. The eighth stamp was `assignmentType`,
  which `planHardwareImport` added whenever `assigned_to` was given. It is worked out (always
  'person'), not supplied, so it is no longer stamped. `status` was never stamped when empty.
  W21.6 reads `fieldSources.serial` / `.cost` and is unaffected.
- **Gates** on `6b4b216`, each alone in the foreground, `-b` files in `scratchpad/importer/gates/`:
  smoke 0 (3113), engines 0 (482), build 0, nav-check assets 0 (141 of 141). The other gates
  were not rerun; their last run is on `a32d821` and this change touches only
  `src/lib/hardwareImport.js` and `test/engines.js`. `shots/imported-unit-card.png` was retaken on
  `6b4b216` and now reads "7 values came from the file".
- **Not verified:** render, width and card checks, nav users, search, deletes and contrast on
  `6b4b216` (not rerun).
- **Tests changed:** the engines check "a stamp for each value the file supplied" no longer
  expects `assignmentType` among the stamps. That was the bug, written into the test. A new check
  counts exactly seven stamps for the pictured row and none for `status` or `assignmentType`.
- **Next:** as in the entry above: merge `w21/hw-import`.
- **Held/blocked:** none.

## 2026-12-13 — integrate3, W21.7: `w21/hw-import` merged on `w21/integrate-import`, every gate green on the merge
- **Changed:** `git merge --no-ff w21/hw-import` at `59edb8e` (tested code `6b4b216`) onto `main` at
  `f14dc32`, giving merge `1138c9a` on `w21/integrate-import`. No other branch merged. No code conflict.
  Both journals merged by union. A script (`scratchpad/integrate3/check-journals.js`) found every entry
  from `main` and the branch exactly once and unchanged (worklog 41 of 41, decisions 42 of 42). It also found
  six 12-11 entries in each journal sitting after 12-12 entries. That order is already on `main`, in the
  same places, and was not caused by this merge, so nothing was reordered.
- **Gates** on `1138c9a`, each alone in the foreground, full output, exit code and sha in
  `scratchpad/integrate3/gates/`: smoke 0 (3113), engines 0 (482), build 0, render-check 0 (49 routes),
  width-check 0 (19 routes, 2 pop-ups), card-check 0 (27 passed, 0 owed), nav-check 0 on all 14 maps,
  1302 of 1302 replayable reached (1306 mapped; assets 141 of 141), no VOID (`nav-summary.txt`). Extras:
  search 0 (275), portal-addresses 0 (76), contrast 0 (17/17), deletes 0 (40 kinds), catalog-guards 0 (38).
  Assets, learning, portal and projects each passed the 10-minute shell limit and finished in the
  background. Each was waited on through its exit file before the next Chrome command started.
- **Not verified:** CI, and the live bundle (not pushed). `public/shots/` not regenerated.
- **Tests changed:** none.
- **Next:** the lead reads the gate files. If they are accepted, fast-forward `main` to this branch and push.
- **Held/blocked:** push waits on the lead.

## 2026-12-13 — Lead: the menus and the hardware import LIVE; the walkthrough and round seven out; three branches wait on answers
- **Changed (this entry covers 2026-12-12 15:30 to 2026-12-13 06:25; the entry of 12-12 above is
  the first half of the same session).** Phil unlocked the Mac at 23:06 and sent no message all
  night; everything below is work he had already asked for.
  - **LIVE at `f9a2f6e` (02:02, CI run 49084936235 success):** W21.2, the two left-side menus,
    merged with W21.5's findings document by `integrator2`. Sent back once before the merge: the
    breadcrumb ran under the search box at 1280 px (seen in a picture, by no gate); fixed and
    guarded in `width-check`.
  - **LIVE at `450e2a2` (05:28, CI run 49103904780 success):** W21.7, CSV bulk import of
    hardware, built by `importer`, merged alone by `integrator3`. Sent back once: a worked-out
    field was stamped as "came from the file".
  - **Published privately, not answered:** the request-and-asset walkthrough (W21.5; `F1`,
    `R1`–`R7`; slug `44316a3b-…`) and round seven (fifteen items; slug `500e7274-…`; wording
    `docs/design/2026-12-13-round-seven-questions.md`). Round six (slug `90431ff4-…`) is still
    unanswered. All three stores were empty at 06:22.
  - **Built, gated, read, NOT merged (each waits on an answer):** `w21/asset-link` `b20ed68`
    (W21.10, his `F1`); `w21/names` `fa3494d` (W21.3, round seven `M1`–`M3`); `w21/preview`
    `2b681b0` (W21.4, round seven `P1`).
  - `docs/playbooks/agent-wrap.md` gained the rule for a Chrome command queued past the shell's
    ten minutes. `plan.md`, `docs/decisions.md` and the two wording files are the lead's; every
    gate result quoted in `plan.md` was read from the agents' files, not from their summaries.
- **Gates:** the lead ran none (by rule). Read from files, all exit 0: on `31bca87` (menus
  merged) smoke 3081, engines 432, build, render 49, width 19 + 2, card 27/0, 1297 of 1297 paths,
  five extras; on `1138c9a` (import merged) smoke 3113, engines 482, build, render 49, width
  19 + 2, card 27/0, 1302 of 1302 paths, five extras. Both live bundles match the local builds.
- **Not verified:** the live product by eye after either push; either new page opened on
  claude.ai; saving on either; the top bar with the sidebar collapsed (no gate measures it);
  the import's file picker, template download and copy; `w21/names` and `w21/asset-link` on the
  maps they did not replay; any merge among the three waiting branches (`w21/asset-link` and
  `w21/hw-import` both touch `Assets.jsx`; `w21/asset-link` and `w21/preview` both touch
  `Portal.jsx`).
- **Mistakes of the lead's, caught by agents:** a brief said the portal card had a Save (it saves
  as you type); a label rule that produced "Automation run cards"; three sentences on round
  seven and three on the walkthrough that a picture or the code contradicted; three clock times
  in `plan.md` written from a wrong reading. Each is corrected where it stood.
- **Next:** read `responses` and `changes` on the three slugs (`db_list`). On the walkthrough's
  `F1` approve: brief an integrator to merge `w21/asset-link` onto `main` (expect a conflict
  with the import in `src/views/Assets.jsx` and `test/nav/assets.json`), every gate, push when
  green. On round seven's `M1`–`M3` and `P1`: the same for `w21/names` and `w21/preview`, one
  integrator, one push. On round six: write W20.4+ and W17.10.17's acceptance criteria. With no
  answers yet, the next buildable item that needs none is W19.20 (CI's actions off Node.js 20),
  then W19.12 (roll `plan.md`, now past 1,900 lines).
- **Held/blocked:** local `main` is docs-only commits ahead of `origin/main` (`450e2a2`); they
  ride with the next code push (a push costs a 50-minute replay). The three pages' links are not
  to be sent onward. W21.6 waits on his reading of `A3` (round seven `C2`); W21.8 and W21.9 on
  `D1` and `D2`. Scratch under `/private/tmp/claude-501/s/096756303256/scratchpad/` holds every
  gate file and picture named in `plan.md` and does not survive a reboot.

## 2026-12-13 — ci-node, W19.20: CI's actions off Node.js 20
- **Changed:** `.github/workflows/deploy.yml` only — `actions/checkout@v4` → `@v7` (both jobs),
  `actions/configure-pages@v5` → `@v6`, `actions/upload-pages-artifact@v3` → `@v5` (which calls
  `upload-artifact` v7.0.0 by SHA instead of `@v4`), `actions/deploy-pages@v4` → `@v5`. Each new
  major tag resolves to that action's newest release, and its `action.yml` says `node24` (read
  with `gh api` at the tag, not from memory). `oven-sh/setup-bun@v2` is unchanged: the `v2` tag is
  v2.2.0 and already runs node24. No workflow input, permission, job or step changed. Branch
  `w19/ci-actions`, code commit `9c4c9f8`.
- **Gates:** run on `9c4c9f8`, all exit 0: smoke 3113 passed, engines 482 passed, build clean.
  Outputs at `/private/tmp/claude-501/s/096756303256/scratchpad/ci-node/gates/`; the version
  lookup and the release notes read against the workflow are in `ci-node/versions.txt` beside it.
- **Not verified:** a CI run on the new pins, the only proof that the Pages deploy still works and
  that the Node.js 20 warning is gone (the lead triggers it after the push); actionlint (not
  installed, not run); Chrome gates (not run: the change cannot reach them locally).
  The one breaking note that could change the deployed bundle, upload-pages-artifact v4 leaving
  out dotfiles, was checked locally: `dist/` and `public/` hold no dotfiles after `bun run build`.
- **Tests changed:** none.
- **Next:** merge `w19/ci-actions` onto `main` (one file, no conflict expected unless another branch
  touches `deploy.yml`), push, and read the run: the build, deploy and nav-replay jobs green, no
  "Node.js 20 is deprecated" annotation, and the live bundle hash the same as a local build.
- **Held/blocked:** none.

## 2026-12-28 — soft, W22.1: soft controls through the whole platform
- **Changed:** branch `w22/soft-controls`, code tip `96d3dad`. Two control surfaces, raised (pressed)
  and well (typed in, segmented track), are tokens in `src/ds/tokens.js` (`raised`, `press`, `well`,
  `field`, `segment`, `drop`, `focus`, `placeholder`) with their shadows in `src/index.css`; the
  primitives, forms, nav, header and overlays draw from them and every module's hand-built controls
  were moved onto them. New: `src/components/AssigneeControl.jsx` (one name-and-arrow control on
  ticket, task, project, change, problem and knowledge cards), a portalled `Tooltip`, the ticket's
  working-time stepper. Upload is gone from ticket replies. The In Progress ring comes from the
  status definition. Filters show values, never a bare count, with a clear button of 28×30px.
  `#/design`, its Rules tab and `docs/playbooks/design-system.md` say the rule. `Landing.jsx` untouched.
- **Gates:** on `96d3dad`, all exit 0: smoke 3347, engines 482, contrast 29/29, build clean,
  render-check 49 routes, width-check 19 routes and 2 pop-ups, card-check 27, nav-replay of
  workspace 128/128. One commit earlier in the working-time field only: nav-replay of library 90/90,
  assets 141/141, projects 104 of 105 (one is marked not replayable by clicking), service 153/153.
  Outputs in `/tmp/scratch/soft/gates/`, pictures in `/tmp/scratch/soft/shots/`.
- **Not verified:** the replay of the other eight maps (automations, catalog, configuration,
  learning, portal, rules, search, users); any browser but Chromium; a merge with another branch.
  This container runs as root, where Chromium refuses to start without `--no-sandbox`, a switch
  `card-check` and `nav-replay` do not pass: both ran through a two-line launcher in scratch
  (`/tmp/scratch/soft/tools/chromium-root`) that adds it. Neither script was changed.
- **Tests changed:** smoke gained GUARD 2b (no outlined control or hand-made shadow outside `src/ds`);
  contrast gained the two surfaces. `test/nav/`: `Reassign` and `Change owner` are found by label
  (they are the arrow's label now, no longer words), the unassigned ticket is assigned by pressing
  `Unassigned`, Log time follows the stepper; two paths that proved themselves by the word Reassign
  now require the name in the card and the arrow. `width-check`'s in-card pop-up is probed from the
  knowledge card's owner: the ticket's assignee moved left, so no name there is near the edge.
- **Next:** run the full `nav-check` on this branch, then merge. Regenerate the landing shots (W22.2).
- **Held/blocked:** the landing page and its pictures still show the old controls.

## 2026-12-28 — integrator, W22.2: soft controls merged, finished and gated
- **Changed:** `w22/soft-controls` (`e838261`) merged by fast-forward into `claude/project-thread-7qce8c`.
  `067c99a`: every quick-add field in Projects ("Add a subtask…", "Add a task…", "Add an item…",
  "Add an option…") is a well; subtask rows are a card with the field under it; the assignee control
  finds the person among everyone (a project owner who is not a member drew as "Unknown") and gives
  the keyboard back to its trigger after a pick or Escape; arrow-down on a time of 15 minutes or less
  no longer raises it; the Problem card's figures lost their box. `0d49596`: the 22 landing pictures.
- **Gates:** on `067c99a`, all exit 0: smoke 3462, engines 482, contrast 29/29, build, render-check
  49 routes, width-check 19 routes and 2 pop-ups, card-check 27, search 275, portal-addresses 76,
  deletes 40 kinds, catalog-guards 38, and all 13 nav maps: 1,295 destinations, 1,291 reached, 0
  failed, 4 marked not replayable by clicking. On `0d49596` (pictures only): smoke 3462, build,
  render-check 49. Outputs in `/tmp/scratch/integrator/gates/`; before/after pictures in
  `/tmp/scratch/integrator/compare/`.
- **Not verified:** any browser but Chromium; macOS. The landing pictures were taken on Linux, where
  the system font is Inter and not San Francisco: text is a little wider, and the desk picture's title
  reads "My Workspa…". The build before this change does the same here, so it is the font.
- **Tests changed:** smoke's GUARD 2b also fails a bare input with a placeholder whose box is no well.
  No click path was changed.
- **Next:** open the pull request. Retake the landing shots on a Mac (`CLAUDE.md`, Landing-page shots).
- **Held/blocked:** none.

## 2027-01-01 — specialist, W23.1: support staff are called Specialist
- **Changed:** branch `w23/specialist`, from `31a9fbb`. Words in the seed, nine views, `README.md` and
  the landing page; `ROLE_LABEL` in `src/lib/roles.js`; schema 10 with `MIGRATE[9]`
  (`src/store/staffWords.js`); one rule in the design-system playbook; the eight landing pictures that
  showed the old words (users, person, course, atom, both themes).
- **Gates:** exit 0 each: smoke 3476, engines 488, contrast 29/29, search 275, portal-addresses 76,
  deletes 40 kinds, catalog-guards 38, build, render-check 49 routes. Replayed the five edited maps:
  users 138/138, configuration 33/33, learning 85 of 86, automations 59 of 61, portal 88/88; the three
  short are marked not replayable by clicking. After the portal's desk link was reworded, its paths were
  replayed again. Outputs in `/tmp/scratch/specialist/gates/`, pictures in `/tmp/scratch/specialist/pics/`.
  The old words fail the new guard with 81 hits.
- **Not verified:** width-check, card-check and the eight unedited maps were not run. The landing
  pictures were taken on Linux, as the last set was.
- **Tests changed:** words only, in five maps, `record-rule.js` and three engine checks. Added: the
  staff-words guard in smoke; the v9 copy and the role's name in an approval step in engines, with
  `test/fixtures/staff-words-v9.json`.
- **Next:** run width-check, card-check and the full `nav-check`, then merge. New text about software
  agents is allowed in `AGENT_ALLOW` in `test/smoke.js`.
- **Held/blocked:** none.

## 2027-01-01 — integrator, W23.1: Specialist merged, reviewed and gated
- **Changed:** `w23/specialist` (`e9faf45`) merged by fast-forward into `claude/project-thread-7qce8c`.
  `4d3f8ad`: in `src/store/staffWords.js`, a saved condition or ticket answer that holds the option
  "Support Agent" on the two hire forms follows it to "Support Specialist". The option's text is its
  stored value, so a field shown only for that answer would have stopped showing.
- **Gates:** on `4d3f8ad`, all exit 0: smoke 3476, engines 489, contrast 29/29, build, render-check 49
  routes, width-check 19 routes and 2 pop-ups, card-check 27, search 275, portal-addresses 76, deletes
  40 kinds, catalog-guards 38, and all 13 nav maps: 1,295 destinations, 1,291 reached, 0 failed, 4
  marked not replayable by clicking. Outputs in `/tmp/scratch/int23/gates/`.
- **Not verified:** any browser but Chromium; macOS. The landing pictures were not retaken: no screen
  changed after they were.
- **Tests changed:** one engine check added for the option's condition and answer.
- **Next:** push and open the pull request.
- **Held/blocked:** none.
