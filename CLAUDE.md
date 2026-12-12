# RelayHQ — rules for Claude Code

<!-- Hard rules only. Context and narrative belong in README/plan/docs. -->

## What this is

RelayHQ is **three products on one substrate**, and every decision must hold for all three:

1. **Internal service management** — ITSM-shaped: tickets, approvals, change, problems, assets
2. **External customer service** — a company supporting its own customers (contacts, orgs, SLA, CSAT)
3. **A training platform** — knowledge atoms compose into courses that teach a job function

A change that only makes sense for internal IT is wrong. Check it against external CS and training too.

## Rule 0 — the content-atom rule

**A knowledge atom is authored once and referenced everywhere. It is never copied.**

`knowledge` and `subforms` are top-level collections. Catalog items reference them by id
(`item.knowledgeIds`, `item.subformIds`); course modules reference the same atoms by id
(`module.lessonIds`). One atom therefore serves deflection, agent enablement and training
simultaneously — that reuse is the product, not an optimisation.

If a feature needs to duplicate an atom to work, it does not belong here. Bring it to Phil.

`test/smoke.js` enforces referential integrity and asserts `ENTITIES.lesson.hue === ENTITIES.article.hue`,
because the colour map encodes this rule. Do not weaken those guards to land a feature.

## Hard rules

1. **bun, not node/npm.** `bun install`, `bun run build`, `bun test/smoke.js`. The version is the
   one in `.bun-version`; CI installs from the same file and smoke fails when the running bun
   differs. Change the version there, on purpose, and nowhere else. Every vite call carries `--bun`
   (`bun --bun vite build`): without it CI runs Vite under Node and ships a different bundle (W17.19).
2. **Never build a Tailwind colour class by interpolation.** `` `bg-${hue}-500` `` compiles to nothing
   and renders unstyled — v1 shipped this bug. Go through `accentSet` / `useTheme().a(hue)`.
   `src/ds/accents.js` is generated; regenerate with `bun scripts/gen-accents.js`, never hand-edit.
3. **Never hardcode a grey.** Everything themes through `t` from `useTheme()`. A surface `t` lacks
   is a token gap — add it to `src/ds/tokens.js`, do not inline it.
4. **No `<form>` elements.** Use `onClick`/`onChange`.
5. **Components are defined at module scope**, never inside another component's body. Inner
   components remount on every parent render — that was v1's performance ceiling.
6. **Cross-domain seed ids come from `src/store/seed/ids.js`.** Never write another domain's id
   as a string literal.
7. **Public URL back-compat**: the site is served from `/relayhq/`. `vite.config.js` `base` must
   match, and routing is hash-based so deep links survive on Pages.

## The record is a pop-up card. Never a three-panel page.

**Phil's standing rule, 2026-08-25, and it overrides every screen spec that predates it.**

A ticket, a task, a request — any record — is delivered as **list → pop-up card → scroll as
needed**, and the same card serves **both the issuer and the agent**. One card carries everything.

**Never build a three-panel page to display ticket or task information.** Not for the agent, not
for the customer, not as a "record page". Several 2026-08-23 screen specs specify three panes
(`docs/design/specs/2026-08-23-workspace.md` says "PageBody, left-aligned, width-capped, three
panes" for the Triage Bench and the Work Record). **Those specs are wrong on this point and are
superseded.** Where a spec calls for three panes on a record, build the card and amend the spec.

**Why**, in Phil's words: three-panel record pages are dated industry-standard convention. RelayHQ
is extracting and boiling every surface down to its bare essence — *simplicity is our gift to the
end user*. A pop-up card that scrolls delivers the whole record without splitting the reader's
attention across three columns and without a layout that only works at 1440px.

This supersedes the earlier "records are pages, not modals" line in the E12 mockup direction, which
was written against the same convention this rule rejects.

**Restated 2026-10-26, and now executable.** Every module: items in a **list**, an item opens as the
**pop-up card** the agent workspace established, everything reachable in **three clicks**. The 08-27
build broke it in Knowledge, Learning and Forms because it lived only here. `test/record-rule.js` is
now the rule: every sidebar module is either held to it (with a click path `card-check` drives in
Chrome) or a named exception Phil granted — today **Products & Services** (a tree editor) and
**Automations** (a canvas). Never add an exception or a `KNOWN_VIOLATIONS` entry without Phil.

**Restated 2026-11-27 — counted from the nav bar, and in place.** Phil: *"three clicks from
navigation bar item, menu selection if required, then selecting an item from the list, which would
show us the atom in the pop-up card style that we have with tickets… We should not bring the user out
of the current page to show them an atom of a menu they have already entered."* Two rules:
(1) nav item → a menu only if the module needs one → item → the card; (2) anything opened from where
you are — an atom, a linked record — opens as a card over the current page, **never by navigating to
another module**.

**How that is built (phase 3, 2026-11-28).** A record opens with `openCard(kind, id)`
(`src/lib/router.js`), which puts `?card=kind:id` on the current page; `src/cards/CardHost.jsx` mounts
the card that `src/cards/registry.js` names for that kind. A card is a named export of its view file,
its outer `Modal` is marked `record`, and everything it names is a link that calls `openCard`.
`navigate()` is for changing page — the sidebar and a module's own menu — and for nothing else. The
second address segment is only ever the menu. `docs/playbooks/phase3-build.md` is the full contract;
each module's click paths are data in `test/nav/`, and `test/nav-check.js` replays all of them.

## Verification gates

All of these must pass before any work is called done, and CI runs all of them:

```
bun test/smoke.js          # content guards, DS invariants, seed referential integrity, header conformance
bun test/engines.js        # condition + approval engine behaviour
bun run build              # must be clean
bun scripts/chrome-lock.js bun test/render-check.js   # headless Chrome over all routes — RUN THIS ALONE
bun scripts/chrome-lock.js bun test/width-check.js    # header shape across four widths — RUN THIS ALONE
bun scripts/chrome-lock.js bun test/card-check.js     # every record opens as a pop-up card in ≤3 clicks — RUN THIS ALONE
bun test/nav-check.js      # EVERY click path in test/nav/, with a real mouse — takes the lock itself (~47 min)
```

`engines.js` was missing from this list for a long time while CI ran it
(`bun test/smoke.js && bun test/engines.js`), so a local "gates pass" was quietly one gate short.

`render-check` and `width-check` each start their own static server and drive headless Chrome.
**Run them alone, and not at the same time as each other** — a second headless Chrome against the
same profile will hang the run. There is no `timeout` binary on macOS; both use explicit kill timers.

**A Chrome gate only counts if the machine stayed awake with the display on.** `nav-replay`,
`nav-check` and `chrome-lock` hold `caffeinate -d -i` themselves and read `pmset -g log` for their own
window; a sleep or a display-off in it makes the run VOID — exit 4 and a last line saying which,
pass or fail — and `nav-check` prints the command to replay only the maps still owed. A gate typed
without `chrome-lock` is neither held awake nor checked. Nothing stops a lid-close sleep on battery;
the check makes it visible (W17.20). CI runs the same scripts bare; off macOS they change nothing.

## Landing-page shots

The landing page shows REAL screenshots of the app, generated into `public/shots/`:

```
bun run build && bun scripts/chrome-lock.js bun scripts/gen-shots.js     # RUN THIS ALONE — drives Chrome
bun scripts/gen-shots.js --list                                          # which screens, at which addresses
```

They used to be hand-built markup that looked like the app, and they drifted every time it moved.
**Regenerate them after any visible change to a screen the pitch shows** — since 2026-11-28 that is
eleven: the desk and a ticket card, a Products & Services item and its knowledge card, Library and a
course card, the portal, Users and a person card, a rule card, an automation. Otherwise the pitch
page depicts a product that no longer exists. Both themes are captured because the page follows the
reader's. The script fails by name if a card did not open or a picture came back blank, and smoke
holds the page's list and the script's to the same eleven — but nothing notices a picture that is
merely out of date. That part is a habit, and the reason it is written down.

`width-check` exists because the other gates are blind to layout: `render-check` never passes
`--window-size`, so it runs at Chrome's 800×600 default and only ever sees one width. The header
reflow bug of 2026-08-17 was invisible to a fully green suite.

## Design system

`src/ds/` is the only source of visual construction. A view that reaches past it is a bug.
The living styleguide at `#/design` renders the real components, so it cannot drift from the app —
read it before extending anything. The standing rules are listed on its **Rules** tab and in
`docs/playbooks/design-system.md`.

## Who does the work

**Phil's standing instruction, 2026-12-04:** *"I want you to orchestrate a team of Opus 5.5 agents to
perform all tasks that are spawned from this project. Your job will be speaking with me and building
the plan. The Opus agents will perform all build operations."*

- **The lead session** talks with Phil and writes the plan: `plan.md`, both journals, this file, the
  agents' briefs, and the wording of any questions page. It writes no product code, runs no gates,
  merges nothing and edits no artifact page, however small the change.
- **Every agent is spawned with `model: "opus"` and `effort: "medium"`** (Phil, 12-04: builds from
  the lead's task list are straightforward) — never as a fork, which inherits the lead's model and
  effort — each in its own worktree under `~/Developer/relayhq-wt/`. As many agents as the work
  requires (Phil, 12-04); every agent commits as it goes, so a usage-limit stop loses nothing.
- **One Opus integrator** merges the branches and runs every gate on the merged tree, each on its
  own, writing each gate's full output and exit code to a file. The lead reads those files, not the
  integrator's summary, before anything is called done. Where `docs/playbooks/phase3-build.md` has
  the lead merging or running gates, read "the integrator".
- **Nobody waits on a notice** (they were lost again and again on 12-04/05). An agent runs a gate
  in the foreground; it marks done with a one-line `done.txt` in its scratch folder, and the lead
  watches those files and the gate files, not messages. A brief that leaves this out will stall.
- **An agent wraps after every work item, and the next item goes to a fresh agent** (Phil,
  12-11, so a filling context loses nothing): commit, a worklog entry and any decision on its own
  branch — never `plan.md`. The procedure is `docs/playbooks/agent-wrap.md`; every brief cites it.
- **Push when merged and green** is Phil's standing go-ahead for this repo (12-04). After a push the
  lead tells him the commit and the gate results. Sharing a link is still held (below).

## Memory

- `plan.md` — epics, work items, acceptance criteria, **Held** deliverables. Read before working.
- `docs/worklog.md` — session journal, append-only. Entry at the end of every session.
- `docs/decisions.md` — decision log, append-only.
- Both journals run **oldest-first (newest last)** — a deliberate exception to the global newest-first rule; never mix orders.
- `docs/research/` — dated, fact-checked syntheses. Don't re-run research that has a current one.
- `docs/playbooks/` — read the relevant playbook before a repeatable task.

## Held deliverables

Outward-facing deliverables are HELD until Phil gives explicit go-ahead. Track them in
plan.md under **Held**. The GitHub Pages deployment itself is *not* held — Phil authorised it
on 2026-08-16.

**Deploying is not the same as sharing.** Something can be live at the public URL and still be
held: the landing page on the empty hash route is exactly that as of 2026-08-17. Read the **Held**
section of plan.md before sending anyone a link, and never send one on your own initiative.

## Environment note

The working copy is at `~/Developer/relayhq`, outside iCloud-synced `~/Documents`; phase-3 worktrees
sit beside it in `~/Developer/relayhq-wt/`. Nothing is at `~/Documents/GitHub/relayhq`, where the
global project-storage rule would put it. Whether that is this repo's standing exception or it moves
back is Phil's to say (asked 2026-11-28, `plan.md` Held). `node_modules/` is gitignored; CI installs
its own.
