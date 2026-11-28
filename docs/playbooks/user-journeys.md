# Playbook — building user journeys for every module

*Written 2026-08-23, after the mockup and lifecycle-plan work. Use this prompt to start a
fresh session on journeys. Read it end to end before running it.*

*Corrected 2026-11-28 (navigation audit R13). This playbook printed "Records are pages, not modals" as
a hard constraint and called the 2026-08-23 direction settled. That line was superseded on
2026-08-25 and the rule was restated on 2026-11-27; the constraint below now states today's rule
and `CLAUDE.md` is its authority. The repo path was stale and is corrected. The 2026-08-23/24
journey files were written to the old line — each carries a dated "Superseded on this point" note
where a finding rests on it.*

## Paste this into a fresh session to start

```
Work in ~/Developer/relayhq. Read CLAUDE.md, plan.md, docs/decisions.md, then
docs/playbooks/user-journeys.md — that playbook is your instruction set for this session.
Follow the prompt inside it exactly.

Context so you do not rediscover it: RelayHQ is three products on one substrate — internal
service management, external customer service, and a training platform — and every decision
must hold for all three. The rules are in CLAUDE.md and they win over every design document: a
record is a pop-up card, never a three-panel page; three clicks from the nav bar; nothing opened
from where you are takes you off the page. docs/design/2026-08-23-* and docs/design/specs/ are the
dated design record (drawn screens, lifecycle plans, screen specs, critiques) — design inside
them except where a passage is marked "Superseded on this point", and there follow the rule the
note names. Rule 0 — an atom is authored once and referenced everywhere, never copied — cannot be
traded away. The mockup artifact is HELD: do not send its URL to anyone.

Build the user-journey layer: every part of every module. Use a workflow with an agent team —
a planner and a designer per journey cluster, then two adversarial critics over the whole set.
Budget roughly 2–3M subagent tokens. Both critics returned "rework" on the first pass of the
lifecycle work and were right both times; expect the same and do the second pass rather than
shipping the first.

Measure, do not estimate. Every count you write must come from reading the seed and must cite
the file. The last pass corrected plan.md from 29 dead ends to 44 by counting.

Deliver docs/design/journeys/<date>-*.md per cluster, plus <date>-journey-map.md carrying the
coverage matrix (module x journeys in / out), the joins that work, the joins that are missing,
and every BREAKS line collected into one list ordered by how many journeys hit it — that list
is the build backlog and it is the point of the exercise. Then propose the plan.md work items
it implies, with acceptance criteria.

Do not write any application code. Finish with /wrap-session.
```

---

## What a journey is here, and what it is not

The repo has three layers. The third was missing when this playbook was written and now has a first pass:

| Layer | Answers | Lives in |
|---|---|---|
| **Lifecycle plan** | What stages does a *thing* pass through? | `docs/design/2026-08-23-lifecycle-plans.md` |
| **Screen spec** | What is on this one screen? | `docs/design/specs/` |
| **User journey** | What does *one named person* do, across modules, to get one thing done? | `docs/design/journeys/` (first pass 2026-08-23/24) |

A journey is **persona × goal × path**. It crosses module boundaries — that is the whole point.
The coherence critic's standing objection to the lifecycle sets was that the six areas do not
connect: an incident becomes a problem becomes a change; a catalog gap becomes a post becomes a
lesson; a request provisions an asset. Journeys are where those joins are proved or found missing.

A journey is **not** a lifecycle retold from a person's point of view, and it is **not** a list of
screens. If a journey can be written without naming a hand-off between two modules, it is probably
a lifecycle stage wearing a persona.

---

## THE PROMPT

> Read `CLAUDE.md`, `plan.md`, `docs/decisions.md`, then `docs/design/2026-08-23-mockups.md`,
> `docs/design/2026-08-23-lifecycle-plans.md` and everything in `docs/design/specs/`. Those are the
> dated design record: design inside them and do not relitigate them, **except** where a passage
> carries a "Superseded on this point" note — there the rule the note names governs. `CLAUDE.md`
> wins over all of them, and the module map is `docs/design/2026-11-27-navigation-audit.md` §7.
>
> **Build the user-journey layer for RelayHQ: every part of every module.**
>
> ### Coverage
> A journey set is complete when every module is entered by at least two journeys and *left* by at
> least one. The modules are the ones in the module map (`docs/design/2026-11-27-navigation-audit.md`
> §7, approved 2026-11-27); read `NAV_GROUPS` in `src/App.jsx` for what is built on the day you run
> this, and say where the two differ. A module only ever entered and never exited is a dead end in
> the product, and saying so is a finding, not a gap in the work. **Leaving is a hand-off, not a
> navigation:** since 2026-11-27 a linked record opens as its card over the page the person is on,
> so a journey leaves a module when the next step works a record that belongs to another one — not
> when the screen changes.
>
> ### Personas — use the real directory, invent nobody
> `src/store/seed/people.js` and `service.js` carry them. **Verify every role in the seed before
> using it — the list below was corrected on 2026-08-24, because three roles in the original
> version of this playbook were wrong and eight agents would have inherited them.**
>
> | Persona | Verified from `src/store/seed/people.js` |
> |---|---|
> | **Alex Rivera** `usr-admin` | Service Operations Lead · Operations · `admin`. Also `CURRENT_USER`. |
> | **Emma Williams** `usr-emma` | IT Manager · IT · `agent` / `it-support` |
> | **Sam Whitfield** `usr-sam` | **Support Agent (new)** — *not* a Support Team Lead and not the Studio creator. He is the seeded **new hire**, so he is the right persona for every day-one journey and there is no need to invent one. |
> | **Lisa Park** `usr-lisa` | **Support Team Lead** — *not* an employee requester. CSM for `org-lumen` and `org-halcyon`. |
> | **Priya Raman** `usr-priya` | **Engineer** · Product · directory-only, **not in `AGENTS`** — *not* an approver. That is exactly what makes her the right internal *requester*: her manager approves. |
> | **Devon Okafor** `usr-devon` | Support Agent · reports to Lisa Park · CSM for `org-parkway` |
> | **Mei Tanaka** `con-5` | Clinical Systems · Halcyon Clinical · Enterprise · 1,200 seats |
> | **Cole Brennan** `con-6` | Founder · Fernbrook Studios · **Starter** · 12 seats · no CSM |
> | **Dana Whitmore** `con-1` | IT Director · Lumen Retail Group · Enterprise · 420 seats · VIP |
>
> Every journey names one of them and uses their real org, plan and job function. If a journey needs
> a role no seeded person holds, **that absence is a finding** — name the nearest real person and
> record what the seed lacks.
>
> ### The three-product rule
> RelayHQ is internal service management, external customer service, and a training platform on one
> substrate. **Every journey set must contain at least one journey that is the same job done by an
> internal user, an external customer and a learner** — same screens, different address, different
> clock, different audience. A set where the external and training journeys are afterthoughts has
> failed the brief.
>
> ### Shape of one journey
> ```
> JOURNEY: <verb phrase — what the person is trying to get done>
> PERSONA: <name · role · org · plan or job function>
> TRIGGER: <what starts it — a portal submit, a rule firing, a due date, a renewal window>
> STEP n
>   MODULE   <which>
>   SCREEN   <drawn screen number, or a spec name in docs/design/specs/, or NONE — this screen
>             does not exist>
>   DOES     <what the person does, in their words>
>   SYSTEM   <what RelayHQ does in response, including what it derives and what it writes>
>   SEES     <the state that tells them it worked>
>   BREAKS   <what fails today, cited to a file and line, or "nothing">
> HAND-OFF  <the module boundary crossed, and the record that carries the context across>
> ENDS      <the observable end state, and how the person knows>
> ```
>
> ### Method
> Use an agent team, the way the lifecycle work was done: a planner and a designer per journey
> cluster, then **two adversarial critics** over the whole set — one for rules compliance, one for
> coherence. Both critics returned `rework` on the first pass of the lifecycle work and were right
> both times; expect the same and budget for a second pass.
>
> **Measure, do not estimate.** Every count in the output must come from reading the seed. The last
> pass corrected `plan.md` from 29 dead ends to 44 by counting, found 37 items with no `audience`
> key, and found that every "Preview in portal" button navigates with params `Portal.jsx` never
> reads. Numbers that came from a file are the most valuable thing these sessions produce.
>
> ### Hard constraints
> - **Rule 0.** A knowledge atom is authored once and referenced everywhere, never copied. If a
>   journey step needs a copy to work, the journey is wrong.
> - **Copy discipline.** Every on-screen string reports a real current state or names the next
>   action. Explanations go in annotations, never on the screen.
> - **The header.** Two bands of fixed height, 52px and 44px, neither wraps; scoped search first on
>   the filter row; `Clear all` pinned right. Page body width-capped and left aligned.
> - **Audience is Internal / External / Both.** *Customer* is derived from a purchase, never a field.
> - **The record is a pop-up card. Never a three-panel page.** (Phil, 2026-08-25.) A ticket, a task,
>   a request — any record — is list → pop-up card → scroll as needed, and the same card serves the
>   issuer and the agent. A step whose `SCREEN` is a record laid out in panes, or a record as a page,
>   is wrong. This replaces the constraint this playbook printed here until 2026-11-28 — see the
>   note at the top.
> - **Three clicks from the nav bar, and never off the page.** (Phil, 2026-11-27.) Nav bar item →
>   menu selection if the module needs one → item from the list → the card. Anything opened from
>   where the person is — an atom, a linked record — opens as a card over the current page, never
>   by navigating to another module. Count a journey step's clicks from the nav bar.
> - **`CLAUDE.md` is the authority for both** ("The record is a pop-up card. Never a three-panel
>   page."). Read it before writing a step; if this playbook and `CLAUDE.md` disagree, `CLAUDE.md`
>   is right and this file is stale.
> - **Shared DS components first** (`plan.md` W12.7). `NodeCard`, `ReadinessStrip`, `AttachDrawer`,
>   `DeltaPanel`, `SelectionBar`, `TraceRail` do not exist in `src/ds` yet. A journey may assume
>   them; a build plan may not.
>
> ### Traps this project has already fallen into
> - **Do not redesign the guide carousel.** It is settled — 16:9 media, round chevrons, a "3 / 6"
>   counter, caption underneath, dots, no timer. New capability goes below it.
> - **Do not surface "this is also a lesson" in the portal.** The reader arrived holding a problem.
>   Reading is recorded as `LessonRecord{ source: 'deflection' }` and not announced.
> - **Do not put completeness only at the end.** The readiness strip is the spine: derived counts on
>   the record, each a filter, and the gate is those same counts with verbs.
> - **Do not let six areas invent six versions of one component.** One spelling each.
>
> ### Output
> One file per journey cluster in `docs/design/journeys/`, dated, plus a
> `<date>-journey-map.md` index carrying: the coverage matrix (module × journeys in / out), the
> joins that work, the joins that are missing, and every `BREAKS` line collected into one list
> ordered by how many journeys hit it. That last list is the build backlog, and it is the point of
> the exercise.
>
> Then propose the `plan.md` work items it implies, with acceptance criteria, and stop before
> writing any code.

---

## Notes for whoever runs it

- **Actual cost, 2026-08-23/24: ~7.5M subagent tokens over 4 workflow invocations, not the 2–3M
  estimated above.** The measurement pass alone was 1.31M over 7 agents; the authoring pass was 5.6M
  over 30. Most of the overrun was **re-running work lost to API 529s**, not extra scope — two whole
  phases died mid-run and one resume lost agents that had already succeeded. Budget 4M for a clean
  run and expect more if the API is busy.
- **Write the files to disk, not just into agent return values.** That is what made the 529s
  survivable: every cluster file was already committed to `docs/design/journeys/` when the workflow
  died, so nothing had to be regenerated. Back the directory up to the scratchpad before any resume.
- **A resume can lose cached agents.** `resumeFromRunId` replayed 9 of 30 and then failed the rest.
  Prefer a fresh, smaller workflow over resuming a large failed one.
- **Do the aggregation as a separate step, and give it a vocabulary first.** Both critics' top
  findings were the same: eight parallel authors named one defect up to five ways, filed 22 module
  pairs in contradictory join buckets, and used three different definitions of "LEFT". Dedup on the
  primary `file:line` citation — it is objective and it collapsed 469 bullets to 369 distinct
  defects without judgement calls. Compute the coverage matrix from the `MODULE` lines themselves,
  never from the authors' own coverage tables.
- **Split the backlog into `defect` and `unbuilt`.** A leak that exists today and a screen that was
  never drawn cannot be ranked against each other.
- Run it as one workflow, not several — but keep each phase small enough to survive a retry.
- The drawn screens are in a private artifact
  (`https://claude.ai/code/artifact/12949b78-e9e0-41f9-81e3-846079e11a93`) — **held, do not share.**
  Every screen's argument is also recorded in `docs/design/2026-08-23-mockups.md`, so the artifact
  is not required to do this work.
- Propose visually before writing any view. Every design this project has shipped came from Phil
  reacting to something concrete.
