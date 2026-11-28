# RelayHQ navigation audit — shared brief (2026-11-27)

You are one member of a team auditing **how you get to things** in RelayHQ. Each member maps one
cluster of modules. Your map is a set of claims; every click path you write down will afterwards be
replayed in headless Chrome by the lead, so write paths that are literally true, not plausible.

Repo: `/Users/philbueschel/Developer/relayhq` (Vite + React + Tailwind, bun, hash-routed, client-side
only, seed data in `src/store/seed/`). Read `CLAUDE.md` in the repo root first — it is short.

## Why this audit exists

The owner (Phil) wants the demo's navigation settled before any backend is built. His words:

> The overarching goal is to make everything as simple as possible to navigate to. For example, as we
> have in Products and Services — Category, Sub-category, Item, then the Form and Knowledge atoms — I
> want to make sure that as we navigate through the entire platform, we are following a method that
> matches this simplicity. Everything should be accessible within three clicks.

## The yardstick — "the Products & Services method"

`src/views/Catalog.jsx` opens with: *"Three levels, always: Product › Subcategory › Item. Items are
leaves and the only nodes that carry content, and even then they carry it BY REFERENCE."* Phil calls
those tiers Category › Sub-category › Item. Abstracted, the method is:

1. **At most three narrowing steps** from a module's landing screen to the thing you came for.
2. **One kind of step.** Each step narrows a list to a smaller list, or a list to one object. The
   user never has to learn a second way of moving.
3. **The terminal object shows what is attached to it** (its form and knowledge atoms) on arrival —
   attachments are not a further hunt.
4. You always know where you are and can step back one level.

Already-settled rules you must not re-litigate (see `CLAUDE.md`, `test/record-rule.js`):
- A record opens as a **pop-up card over its list** (`[role=dialog]`), never a page that replaces
  the list, never three panels. Granted exceptions: Products & Services (tree editor), Automations
  (canvas), Design System (no records).
- Known, already-owed violations: Knowledge (W15.2), Learning (W15.3), Forms (W15.4). Still map
  them — measure how deep things are today — but they are not news.
- RelayHQ is **three products on one substrate**: internal ITSM, external customer service, and a
  training platform. A recommendation that only makes sense for internal IT is wrong.
- A knowledge atom is authored once and referenced everywhere (Rule 0). Never recommend a copy.

## How to count clicks

- **Start state:** a fresh load of the module's landing route (e.g. `#/workspace`) with pristine
  seed data, 1440×900, sidebar expanded, nothing open. This is what one sidebar click produces.
- **A click** is one press on a visible control: a row, tab, lens, button, chip, tree node, menu
  item, link, close/back. Opening a menu is a click; choosing from it is another.
- Typing, scrolling, hovering and keyboard shortcuts are **not** clicks, but note when a destination
  *requires* one of them (a hover-only control, a thing below the fold of a long card, a search box).
- Count the **minimum** path. If the landing screen already shows the thing, that is 0 clicks.
- Report clicks **from the module landing**. (The lead adds +1 for the sidebar to get "from anywhere".)

## What to map

For each module in your cluster, enumerate every **kind** of destination a user can reach — not
every instance. One representative ticket, not all 23. Kinds:

| kind | meaning |
|---|---|
| `view` | a tab, lens, sub-view, board/list/calendar switch, grouping of the module |
| `record` | one record opened (ticket, change, asset, course…) |
| `facet` | a section, tab or panel inside an open record |
| `child` | a nested record (task in a ticket, lesson in a course, allocation on a licence) |
| `atom` | a knowledge atom or form reached from another record |
| `create` | the "new X" flow |
| `edit` | an editor or edit mode for something that exists |
| `config` | settings: custom fields, statuses, policies, templates |
| `action` | a consequential action (approve, resolve, publish, check out) |
| `exit` | a control that navigates to a different module |

Aim for completeness of kinds: typically 15–45 destinations per module. Anything a user could be
asked to "go show me X" in a demo should be in the list.

## Output — one JSON file, exactly this shape

Write **only** to the output path given in your task. Do not create any other file.

```json
{
  "cluster": "service",
  "modules": [
    {
      "module": "changes",
      "file": "src/views/Changes.jsx",
      "landing": "#/changes",
      "levels": [
        {"n": 1, "what": "lifecycle lens", "control": "LensBar", "optional": true},
        {"n": 2, "what": "change row", "control": "list row"},
        {"n": 3, "what": "card section", "control": "scroll within card"}
      ],
      "control_types": ["LensBar", "ViewSwitcher", "FilterBar", "list row", "card", "nested modal"],
      "routes": [
        {"shape": "#/changes/<id>", "opens": "change card", "evidence": "src/views/Changes.jsx:210"}
      ],
      "not_addressable": ["CAB vote modal has no URL"],
      "destinations": [
        {
          "id": "changes.record",
          "name": "A change record",
          "kind": "record",
          "start": "#/changes",
          "path": ["CHG-1046"],
          "clicks": 1,
          "lands_in": "card",
          "expect_text": "Rotate the payment gateway keys",
          "requires": [],
          "probe": true,
          "evidence": "src/views/Changes.jsx:612",
          "notes": ""
        }
      ],
      "exits": [{"to": "problems", "from_where": "linked problem chip in the card", "evidence": "…:901"}],
      "dead_ends": [{"what": "…", "evidence": "…"}],
      "over_three": ["changes.child.pir-action"],
      "inconsistencies": ["Back is a breadcrumb here but an X in Problems"],
      "fit": {
        "matches_method": "partly",
        "why": "one sentence",
        "recommendation": "ONE concrete change that would make this module follow the method — a recommendation, not options",
        "holds_for_three_products": "one sentence checking ITSM / external CS / training"
      }
    }
  ],
  "top_findings": [
    {"severity": "high|medium|low", "title": "…", "detail": "…", "evidence": "file:line"}
  ]
}
```

Field rules:

- `path` — the click labels in order. Each is the **leading visible text** of the control to
  click, copied exactly from what renders (seed values, not variable names). The replayer clicks the
  smallest visible element whose text *starts with* the label, looking inside the open card first.
  Pick labels that are unambiguous on that screen at that moment.
  - Icon-only control: write `aria:<its aria-label or title>`, e.g. `aria:Close`.
  - Typing into the focused field: `type:<text>` (not a click). A key press: `key:Enter`,
    `key:Escape`, `key:Meta+k` (not a click).
- `clicks` — the number of click steps in `path` (exclude `type:` / `key:` steps).
- `lands_in` — one of `list`, `page` (replaced the list), `card`, `nested-card` (a dialog on a
  dialog), `inline` (expanded in place), `menu`, `tree-pane`, `canvas`, `other-module`.
- `expect_text` — a short string visible **only once the destination is reached** (a heading inside
  the card, not the row label you just clicked). The replayer asserts it.
- `requires` — any of `hover`, `scroll`, `typing`, `keyboard`, `drag`, `specific-record-state`.
- `probe` — `false` only if the path cannot be replayed by clicking (drag, hover-only); say why in
  `notes`. Everything else `true`.
- `evidence` — `path:line` of the handler or render that proves it.
- `over_three` — ids of destinations whose `clicks` > 3.

## Rules of engagement

- **The repo is read-only for you.** No edits, no `git` writes, no `bun run build`, no dev server,
  no headless Chrome (the lead runs the browser, one instance at a time — a second one hangs it).
- You may run read-only commands: `grep`, `sed -n`, `wc`, and `bun -e` to import seed modules and
  print real names/ids. Use them — labels must come from the seed, not from memory.
- **Measure, do not estimate.** If you cite a count, show the command. Numbers in `docs/design/`
  are known to be stale; re-measure before repeating one.
- Read the actual render code for each path. Rows that only open from a pencil icon, tabs that are
  conditionally hidden, cards whose sections sit behind a toggle — those are the findings.
- State what you could not determine rather than guessing.
- Your final message to the lead: ≤ 25 lines — each module's level structure in one line, the
  count of destinations and how many exceed 3 clicks, and your three most important findings.
