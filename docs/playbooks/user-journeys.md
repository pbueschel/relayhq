# Playbook — building user journeys for every module

*Written 2026-08-23, after the mockup and lifecycle-plan work. Use this prompt to start a
fresh session on journeys. Read it end to end before running it.*

## Paste this into a fresh session to start

```
Work in ~/Documents/GitHub/relayhq. Read CLAUDE.md, plan.md, docs/decisions.md, then
docs/playbooks/user-journeys.md — that playbook is your instruction set for this session.
Follow the prompt inside it exactly.

Context so you do not rediscover it: RelayHQ is three products on one substrate — internal
service management, external customer service, and a training platform — and every decision
must hold for all three. The design direction is settled and recorded in docs/design/2026-08-23-*
(20 drawn screens, six lifecycle plans, 42 screen specs, two critiques). Design inside it; do
not relitigate it. Rule 0 — an atom is authored once and referenced everywhere, never copied —
cannot be traded away. The mockup artifact is HELD: do not send its URL to anyone.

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

The repo already has two of the three layers:

| Layer | Answers | Lives in |
|---|---|---|
| **Lifecycle plan** | What stages does a *thing* pass through? | `docs/design/2026-08-23-lifecycle-plans.md` |
| **Screen spec** | What is on this one screen? | `docs/design/specs/` |
| **User journey** ← missing | What does *one named person* do, across modules, to get one thing done? | not yet written |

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
> settled direction; design inside them and do not relitigate them.
>
> **Build the user-journey layer for RelayHQ: every part of every module.**
>
> ### Coverage
> A journey set is complete when every module below is entered by at least two journeys and *left*
> by at least one — Workspace, Projects, Changes, Problems, Products (catalog + forms), Library,
> Studio, Business Rules, Automations, Assets, and the Portal. A module only ever entered and never
> exited is a dead end in the product, and saying so is a finding, not a gap in the work.
>
> ### Personas — use the real directory, invent nobody
> `src/store/seed/people.js` and `service.js` carry them. At minimum: **Alex Rivera** (Service
> Operations Lead), **Emma Williams** (IT Manager, owns Technology), **Sam Whitfield** (Support Team
> Lead, the creator in Studio), **Priya Raman** (approver), **Devon Okafor** (agent), **Lisa Park**
> (employee requester), **Mei Tanaka** (Vireo Health — external contact on an Enterprise plan),
> **Cole Brennan** (Fernbrook Studios — external, Starter plan), and a **new hire** on day one.
> Every journey names one of them and uses their real org, plan and job function.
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
> - **Records are pages, not modals.** Modals are for destructive confirms and the attach sheet.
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

- Expect ~14 agents and 2–3M subagent tokens for full coverage; the lifecycle pass over six areas
  cost 2.29M. Run it as one workflow, not several.
- The drawn screens are in a private artifact
  (`https://claude.ai/code/artifact/12949b78-e9e0-41f9-81e3-846079e11a93`) — **held, do not share.**
  Every screen's argument is also recorded in `docs/design/2026-08-23-mockups.md`, so the artifact
  is not required to do this work.
- Propose visually before writing any view. Every design this project has shipped came from Phil
  reacting to something concrete.
