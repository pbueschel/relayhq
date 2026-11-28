# Navigation audit evidence — 2026-11-27

The findings and recommendations are in `docs/design/2026-11-27-navigation-audit.md`. This folder
holds what they were derived from.

| File | What it is |
|---|---|
| `mapping-brief.md` | The brief the eight code mappers worked to: the yardstick, how clicks are counted, the JSON contract |
| `maps/<cluster>.json` | One map per cluster. Per module: its levels, controls, routes, exits, dead ends, and a list of **destinations**, each with a click path that can be replayed |
| `maps/extras.json` | Follow-up probes written after the first replay (CAB vote, client-catalog company switch, sidebar fit) |
| `maps/hold.json` | The two dialog faults replayed with the button held 120 ms, as a person holds it, plus a control |
| `rulings.md` | The standing rulings on navigation, where they are in tension with the restated rule, open questions, and record-keeping gaps |
| `replay-2026-11-27.json` | The replay result for every path: verdict, clicks, what was open at the end, any console error |

Clusters: `work` (My Workspace, Approvals) · `clients` (Projects, Proposals, Companies) · `service`
(Changes, Problems, Business Rules) · `catalog` (Products & Services, Service Catalog, Forms) ·
`library` (Knowledge, Learning) · `estate` (Assets, Automations) · `portal` · `shell` (sidebar, search,
addresses, cross-module links).

## Re-running it

```
bun run build
bun scripts/nav-replay.js --out /tmp/work.json docs/design/nav-audit/maps/work.json   # RUN ALONE — drives Chrome
bun scripts/nav-aggregate.js                                                          # the table in the audit, from replay-2026-11-27.json
bun scripts/nav-aggregate.js /tmp/work.json                                           # or from a fresh run
```

`nav-replay` starts each path from a fresh page load with storage cleared, at 1440×900, and presses
with real mouse events at the control's on-screen position. That is the difference from
`test/card-check.js`, which calls `element.click()` and so never fires the `mousedown` that the
dialog-dismiss faults depend on. Like the other Chrome gates it must run alone.

Path steps: plain text clicks the smallest visible control whose text starts with it (the open
dialog first, then `main`, then the page); `aria:` matches an aria-label, title or placeholder;
`nav:` forces the sidebar; `type:` inserts text; `key:` presses a key; `select:` chooses a native
select option and counts as two clicks.

## Reading a map honestly

- A path marked `probe: false` could not be replayed by clicking (a drag, or a control with no name).
- Some paths assert a fault **as it behaves** — the `shell.search.broken.*` set, for example. "Reached"
  there means the wrong landing was confirmed, not that the feature works.
- Counts quoted inside a map's notes came from importing the seed on 2026-11-27. They go stale;
  re-measure before citing (`docs/decisions.md`, 2026-08-27).
- It is not a gate. Making it one is W16.1 and waits for Phil.
