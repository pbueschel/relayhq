# Record cleanup — navigation audit R13

Written 2026-11-28 on branch `p3/docs` (cut from `main` at `12e5a7a`). It answers `rulings.md` §6, gap
by gap: what was done on this branch, or the text the lead should paste into the three files this
branch may not edit (`plan.md`, `docs/decisions.md`, `docs/worklog.md`) and into `CLAUDE.md`.

- **Dates.** Every note and draft is dated 2026-11-28, the date `docs/decisions.md` gives this
  night's entry. The commit timestamp says when it was typed.
- **Line numbers** are `plan.md` and `docs/decisions.md` at `main` `2f7429f`. `plan.md` is identical
  there and on this branch (`diff`, 2026-11-28). `main` gained `ef03c0a` (the 2026-11-28 decisions
  entry) after this branch was cut; the notes cite that entry, which this branch does not contain.
- **"Measured"** means a command run on 2026-11-27/28 in this worktree. Anything else is as written
  on the date shown and was not re-measured.
- **Quotations of Phil** are copied from the file and line or the commit named beside them.

## 1. The twenty gaps

| Gap | State | What was done, or what is owed |
|---|---|---|
| G1 | **Open — not mine** | `main` is now **10** commits ahead of `origin/main` (`git rev-list --count origin/main..main`, measured). Pushing deploys; `docs/decisions.md` 2026-11-28 ("Publishing") records the reading that it may go once the gates are green. Draft §3 B10 corrects the Held line. |
| G2 | Closed 2026-11-27 | The 10-26 worklog entry was backfilled in `8a6d9b6` (`docs/worklog.md`, "2026-10-26 — … (backfilled 2026-11-27)"). Nothing to do. |
| G3 | **Draft** | Nine commits, 2026-08-17 18:38 to 08-18 10:44, still have no worklog entry. Entry drafted from the nine commit messages: §4. |
| G4 | **Draft** | R11 and R12 lived only in `b964f44` and `f40f79e`. Two decisions entries drafted: §2 A1, A2. |
| G5 | **Draft** | The contained-card drill had no decisions entry. Drafted: §2 A3. No quotation of Phil exists for it in the record — the draft says so. |
| G6 | **Draft** | The cut of "What we already know" had no decisions entry. Drafted: §2 A4. It collides with R7 — see question 1. |
| G7 | **Closed here** | `docs/playbooks/user-journeys.md`: the hard constraint now states the pop-up card (2026-08-25) and three clicks from the nav bar, never off the page (2026-11-27), and names `CLAUDE.md` as the authority. The two passages that called the 2026-08-23 direction "settled" now call it the dated design record, to be followed except where a passage is marked superseded. |
| G8 | **Closed here** | Eight spec files carry a dated note at the top and beside each affected passage — §5. |
| G9 | **Closed here** | `src/views/DesignSystem.jsx`: rules 16 and 17 added to the Rules tab. Rules 1–15 keep their numbers (decisions 2026-08-17 cites "rule 8"). Seen in Chrome — §7. |
| G10 | Mostly closed 2026-11-27; **draft** for the rest | W9.2, W9.7 and W12.5 were ticked in `8a6d9b6`. W9.0 still prints "`grep productIds test/smoke.js` returns nothing"; it returns 6 (measured). Draft §3 B6. `ServiceCatalog.jsx:76` still labels the audience "Customers" on this branch (measured) — carried in E16, as `plan.md` already says. |
| G11 | **Draft** | W13.1 and W12.9: §3 B7, B8. |
| G12 | **Draft** | The three epic headers: §3 B4, B5, B6. Ticked today: E9 7 of 13, E12 1 of 9, E13 9 of 16 (`grep -c '^- \[x\] W13\.' plan.md`, measured). |
| G13 | **Draft**, and a question | The Held question the portal spec answered: §3 B11, question 3. The spec's own answer (three tabs, no Service Catalog tab) is now marked superseded by the approved module map. |
| G14 | Closed by the lead; **draft** for Held | `docs/decisions.md` 2026-11-28 closes the name. Held still lists it: §3 B11. |
| G15 | **Draft** | The Clients group never had a decisions entry: §2 A5. |
| G16 | Closed by the lead; **draft** for the plan | `docs/decisions.md` 2026-11-28 closes "brand as a root". W6.3's tick predates that: §3 B9. The other "must" rows of the two research files were **not** re-audited. |
| G17 | **Open — source lost** | "D3" is defined in no committed file (`grep -rn '\bD3\b'`: `plan.md:359` and `rulings.md` only). The 26-artboard spec is not in the repo, and a search of `/private/tmp/claude-501` for Markdown containing "artboard" finds only copies of `plan.md` and `rulings.md`. `src/views/Proposals.jsx:53` also cites its "§0.19". Draft note: §3 B9. |
| G18 | **Closed here** | `docs/playbooks/design-system.md`: six gates, with `CLAUDE.md` named as the authority; the example opens with `ModuleHeader`; a new section, "The record card". |
| G19 | Half closed here; **draft**, and a question | The playbook path is corrected to `~/Developer/relayhq`. `CLAUDE.md` still describes the repo as under `~/Documents`: §3 C, question 2. `ls ~/Documents/GitHub/relayhq` → no such directory (measured). |
| G20 | **Closed here** | Journey findings a later ruling inverted carry a dated note — §5. There are more than the four `rulings.md` lists. |

## 2. `docs/decisions.md` — five entries to append

Append after the 2026-11-28 entry, in this order. The journal runs oldest-first.

### A1

```markdown
## 2026-11-28 — Technology has four roots, and seven roots became six (backfilled; ruled 2026-08-17)

**Backfilled from commit `b964f44` (2026-08-17 21:01). No entry was written at the time; the ruling
lived only in that commit message.**

**Context.** Phil, as the commit message quotes him: "your products for Technology are badly
structured... Devices and Hardware, Applications and Software, Microsoft 365, Network & Security
should be the categories".

**Decision.** Technology's roots are those four. Seven root products became six: Accounts & Access,
Email & Calendar and Software & Licensing stopped being top-level and their items were re-filed. This
replaces the "7 products" of the entry "2026-08-17 — Catalog items are faults, not topics".

**What did not survive.** The same commit let one item sit under several parents by reference,
quoting Phil: "this platform is designed to allow the same item to be stored in multiple locations,
as they are applicable in multiple areas." That half was reversed six minutes later — next entry.

**The word "categories".** Phil's word for the four roots here is "categories"; the code's `type` for
them is `product`. The 2026-08-23 entry that reserved "category" for a new middle tier was reversed
on 2026-11-28, so the two agree again: the roots are the Category tier of Category › Sub-category ›
Item.

**Counts.** The commit message's counts are as of 2026-08-17. Re-measure before citing (2026-08-27).
```

### A2

```markdown
## 2026-11-28 — A catalog leaf sits in one place and has one breadcrumb; where it belongs in two, it is copied (backfilled; ruled 2026-08-17)

**Backfilled from commit `f40f79e` (2026-08-17 21:07). No entry was written at the time.**

**Context.** `b964f44`, six minutes earlier, had placed items by reference so that one item could sit
under several parents. The portal keys its trail by item id, so a multi-placed item resolved to one
breadcrumb and the last walk won. Phil, on the trail being wrong, as the commit message quotes him:
"we can't have that. It has to follow the appropriate breadcrumb. Instead of multi-placing it, it may
be better to just copy it to that location. this would allow us to add new forms that may be specific
to that particular location."

**Decision.** A leaf sits in exactly one place. Where a symptom belongs in two, the leaf is copied and
the copy names its original with `copyOf`. The two records may then carry different intakes.

**Not a Rule 0 breach.** Rule 0 governs knowledge atoms and subforms. Both copies reference the same
atoms by id; what is duplicated is a navigational leaf.

**Enforced by.** `test/smoke.js`, "GUARD — one leaf, one parent, one breadcrumb": every catalog item
has one breadcrumb, and every `copyOf` resolves to a real item that is not itself.

**Supersedes.** The multi-placement half of `b964f44`, and with it the quotation that commit carried:
"this platform is designed to allow the same item to be stored in multiple locations, as they are
applicable in multiple areas."

**Not taken.** Keeping multi-placement and building the trail from the door the reader came through,
which `b964f44` had named as the fix it owed.
```

### A3

```markdown
## 2026-11-28 — The portal drill happens inside one contained card, and the page behind never moves (backfilled; built 2026-08-17)

**Backfilled from commit `70d88f2` (2026-08-17 01:17), `plan.md` W8.4 and the 2026-08-17 worklog
entry. No decisions entry was written at the time.**

**Context.** The first rebuild opened only the last step — the article or the form — in a card;
picking a product replaced the whole page. The worklog records the change as made "on Phil's note
that full-page navigation was jarring". **No quotation of Phil survives for this ruling**: the commit
message, the plan and the worklog all paraphrase him.

**Decision.** The card opens on the first selection and holds the whole journey — product,
subcategory, item, then the article, guide, form or receipt — with the breadcrumb in its header and
Back popping one level. One stack of frames is the drill. W8.4's criterion: "the page behind never
moves; every level from door to receipt is in the card".

**Enforced by.** Prose only. The commit message reports a check over CDP at the time ("the page
behind is byte-identical before and after opening and drilling"); it has not been re-run.

**Related.** The rule Phil set for the whole product on 2026-11-27 — nothing opened from where you
are takes you off the page. R9 of that audit changes what the portal home shows; it does not mention
the card.
```

### A4

```markdown
## 2026-11-28 — "What we already know" is off the ticket card (backfilled; ruled 2026-08-26)

**Backfilled from commit `10e6b92` (2026-08-26 17:02), `plan.md` W14.1 and the 2026-08-25/27 worklog
entry.** That worklog entry sends the reader to "`docs/decisions.md` 2026-08-26" for this; neither
entry of that date mentions the block.

**Context.** Phil, on the live v2, as the commit message quotes him: "Why are we showing 'What we
already know' and Time spent on other tickets for this user... We're again seeing a lot of duplicate
information. If you refer back to the v1, all of this ticket information was condensed into the top
of the ticket." (The entry "2026-08-26 — The monthly contract allowance is a company fact, not a ticket
fact" quotes the same remark in different words. The record holds both; which is verbatim is not
known.)

**Decision.** The block that listed the atoms a ticket's catalog item points at is off the ticket
card. The allowance half of the same remark is the 2026-08-26 entry named above.

**What it left open — W14.1, still open.** `test/smoke.js` asserts that Workspace reads `knowledgeIds`
("GUARD — the agent can reach the ticket's catalog address"), so the read was kept behind a closed
pill by the composer, and W13.14's criterion still describes the block that was cut.

**In tension with 2026-11-27.** R7, approved, has "the same two cards" — the knowledge card and the
request-form card — "open from a service item, a ticket, a lesson and a portal form" (`plan.md`
W16.7), and the phase-3 card contract says what is attached to a record "is visible on arrival and
every one of them is a link". Whether the ticket card names its item's atoms again is Phil's to say;
it is asked in the morning list.
```

### A5

```markdown
## 2026-11-28 — The Clients group holds Companies and Proposals (backfilled; built 2026-08-26)

**Backfilled from commit `475f92f` (2026-08-26 00:49) and `src/App.jsx`. No entry was written at the
time, and the commit message gives no reason.**

**Context.** The brief of 2026-08-25 recommended one destination: "Clients enters as one of the 12,
in the Work group beside Projects — it does not enter as a sixteenth"
(`docs/research/2026-08-25-crm-client-space-multi-company.md:993`).

**What was built.** A new sidebar group, "Clients", with two destinations — Companies and
Proposals. The only reason on record is a code comment on the group's position, not its existence:
"Above Content because a proposal is answered before a catalog is published."

**Standing.** The module map Phil approved on 2026-11-27 lists Companies and Proposals as two rows
(`docs/design/2026-11-27-navigation-audit.md` §7). In the single-company evaluation build the group
is hidden and returns with `?mc=1` (`when: 'multiCompany'`, `src/App.jsx`). W12.6's "15 items to 12"
predates the group and is replaced by W16.5's count.
```

## 3. `plan.md` and `CLAUDE.md` — replacement text

Each block replaces the lines named. Where it says *append*, the existing text stays.

**B1 — E16 header, lines 408–409.** Replace the bold sentence and "`R` numbers are the artifact's."

```markdown
**Approved.** Phil answered the review artifact on the night of 2026-11-27: Approve on R1–R13, on
all twelve rows of the module map, and on the build order (`docs/decisions.md` 2026-11-28). Phase 3
builds them on a single-company evaluation build, and "mockup before code" does not apply to this
phase (same entry). The contract each module is built to is `docs/playbooks/phase3-build.md`. `R`
numbers are the artifact's.
```

Lines 410–411 ("Proposed order: …") stay, with "(mockup before code)" struck from line 411.

**B2 — W12.1, lines 201–204.** Replace the item.

```markdown
- [x] W12.1 — **Withdrawn 2026-11-28** (audit R6, approved 2026-11-27; `docs/decisions.md`
  2026-11-28). Products & Services stays Category › Sub-category › Item; `CHILD_TYPE` stays the 1:1
  map it is and no `class` entity is registered. The specs, journeys and mockups that draw the tier
  carry a dated note. ~~**A `class` tier above `product`** — **AC:** `CatalogNode.type` gains
  `'class'`; `CHILD_TYPE` stops being a 1:1 map so a product may hold categories directly and the
  subcategory tier is optional; `ENTITIES.class` registered (proposed hue `slate`, all 18 hues are
  otherwise spoken for); breadcrumbs collapse from the middle past four crumbs.~~
```

**B3 — W16.6, lines 430–432.** Replace the last sentence ("**Reverses … needs Phil's explicit
word.**") and append.

```markdown
  Reverses `docs/decisions.md` 2026-08-23 — Phil's word was given 2026-11-27.
  **2026-11-28:** the decision is recorded (`docs/decisions.md` 2026-11-28) and W12.1 is closed as
  withdrawn. Left for the tick: the screen uses the three words — check when `p3/catalog` merges.
```

**B4 — E12 header, line 199.** Replace "**Nothing in this epic is built.**"

```markdown
**Status 2026-11-28: W12.5 is done in Products & Services, W12.1 is withdrawn, W12.6 is superseded
by E16; the rest is unbuilt.** The design record this epic cites is superseded on the points marked
in each file — three panes, the record as a page, the class tier.
```

And *append* to W12.6 (line 221):

```markdown
  **Superseded 2026-11-28 by W16.5 and W16.8** (audit R5, R8; `docs/decisions.md` 2026-11-28): Forms
  joins Library, Approvals is a Workspace menu, and the count is W16.5's, not "15 to 12". The
  approved module map has no separate Studio; the record does not say whether the name survives.
```

**B5 — E13 header, line 239.** Replace "**Nothing in this epic is built.**"

```markdown
**Status 2026-11-28: partly built — nine of the sixteen items below are ticked, all closed
2026-08-25/26** (`grep -c '^- \[x\] W13\.' plan.md`).
```

**B6 — E9, lines 127–132.** Replace "**Investigated 2026-08-17, not started.**" with

```markdown
**Investigated 2026-08-17. Status 2026-11-28: seven of the thirteen items below are ticked**
(`grep -c '^- \[x\] W9\.' plan.md`).
```

and in W9.0 replace "DONE, but the gate half of the AC was never written." with "DONE; the gate half
of the AC was written later, as W9.7.", and its last sentence ("`grep productIds test/smoke.js`
returns nothing, so the bug can return silently — see W9.7.") with

```markdown
  The guard is in `test/smoke.js` ("GUARD — W9.7"); `grep -c productIds test/smoke.js` → 6 on
  2026-11-28.
```

**B7 — W13.1, line 252.** *Append.* Recommendation: tick it.

```markdown
  **Found done 2026-11-28, as written:** the spec is `docs/design/specs/2026-08-25-portal.md` (eight
  screens, headed "W13.1") and 35 portal fragments are drawn in `docs/design/mockups/portal-a.html`
  and `portal-b.html` (2026-08-25; counted, not matched one by one to the seven surfaces this AC
  names). It was never ticked. §7 My requests and §8 the Academy of that spec are superseded on
  layout by the card rule — see the note at its top; building them as cards is W16.9.
```

**B8 — W12.9, line 233.** *Append.* Recommendation: close as overtaken, not ticked.

```markdown
  **2026-11-28: not ticked, and no longer the work as written.** 166 journey screens were drawn on
  2026-08-25 (`docs/design/mockups/`), but they follow journey steps, not the 36 undrawn specs, and
  nobody has matched one set to the other. The specs' three-pane layouts and class-tier breadcrumbs
  are now superseded (a dated note in each), so drawing them as written would draw superseded
  screens. Overtaken by E16.
```

**B9 — three dated notes.** *Append* to W6.3 (line 70), W13.9 (line 289) and W14.6 (line 360).

```markdown
  **W6.3 — re-measured 2026-11-28:** one "must" was neither built nor declined when this was ticked —
  *Brand as a root dimension above Product*
  (`docs/research/2026-08-16-customer-service-and-training.md:367`). It was closed with the tier
  decision (`docs/decisions.md` 2026-11-28). The other "must" rows were not re-audited.
```

```markdown
  **W13.9 — re-read 2026-11-28 against the rule of 2026-11-27.** "An outbound edge that is not the
  sidebar" was written when leaving a module meant navigating. A linked record now opens as a card
  over the current page and never by navigating to another module, so the criterion is W16.2's:
  every reference a module prints to another module's record opens that record's card in place, and
  no replayed path ends in another module. Carried by W16.2.
```

```markdown
  **W14.6 — 2026-11-28:** "D3" is defined in no committed file, and "artboard 14" is in the
  multi-company spec W14.8 says lived in a session scratchpad. That spec is not in the repo and was
  not found on this machine. Until Phil restates the choice, this criterion cannot be checked
  against its source. `src/views/Proposals.jsx:53` cites the same lost file ("ARTBOARDS §0.19").
```

**B10 — Held, lines 459–469.** Replace both bullets.

```markdown
- **The navigation review artifact** (2026-11-27, private, built for Phil at his request). **Answered
  2026-11-27: Approve on all thirteen recommendations, the twelve-row module map and the build
  order** (`docs/decisions.md` 2026-11-28). It no longer blocks E16. Still not cleared for sharing;
  the URL is not to be sent onward: `https://claude.ai/artifact/Ua2eNVrheDKn1B6JkTaRwb`
  The repo copy of the content is `docs/design/2026-11-27-navigation-audit.md`.
- **`main` is ahead of `origin/main`** — ten commits on 2026-11-28 before the phase-3 merges
  (`git rev-list --count origin/main..main`). Pushing `main` deploys to Pages. `docs/decisions.md`
  2026-11-28 ("Publishing") reads Phil's note as his word to push once the gates are green and the
  single-company requirement is met.
```

**B11 — Held, lines 492–495 and 506–508.** Replace both bullets with one.

```markdown
- **Closed 2026-11-28** (`docs/decisions.md` 2026-11-28): the hue for a `class` tier — the tier is
  withdrawn — and "Library" as the name of the merged module, confirmed.
- **One open question for Phil, not a blocker:** whether the portal's argument panel should come back
  (one revert away; open since 2026-08-17).
- **Asked 2026-11-28:** whether the Service Catalog door should regain a view of the requester's
  work. The portal spec proposed deleting the Service Catalog tab instead (2026-08-25, Rule 5); no
  journal records Phil confirming that, and the module map he approved on 2026-11-27 keeps Service
  Catalog as a portal menu entry beside My requests. Recommended reading: closed by the module map —
  the requester's work has its own entry.
```

**B12 — W16.13, line 455.** *Append.* The tick is the lead's, after the pastes above.

```markdown
  **2026-11-28 (`p3/docs`):** the playbook line is struck and replaced with today's rule; eight specs,
  nine journey files and six other documents carry dated notes where a later ruling supersedes them;
  the styleguide lists both rules; README and the design-system playbook are current. Each of the
  twenty gaps is closed, drafted or dated in `docs/design/nav-audit/record-cleanup.md`. **Not done:
  the freeze list** (addresses, card kinds, tiers, module map, portal identity) is not in
  `docs/decisions.md` — it can only be written once the phase-3 branches have merged.
```

**C — `CLAUDE.md`, "Environment note" (last section).** Replace the paragraph. It depends on
question 2.

```markdown
The working copy is at `~/Developer/relayhq`, outside iCloud-synced `~/Documents`; phase-3 worktrees
sit beside it in `~/Developer/relayhq-wt/`. **This is a stated exception to the global rule that work
lives at `~/Documents/GitHub/<repo>`** — nothing is at `~/Documents/GitHub/relayhq`. `node_modules/`
is gitignored; CI installs its own.
```

**D — three one-line corrections in files that are not mine.**

- `docs/design/nav-audit/README.md`, last bullet: "It is not a gate. Making it one is W16.1 and waits
  for Phil." → "It is not a gate yet. Making it one is W16.1, approved 2026-11-27 and not yet wired in."
- `scripts/nav-replay.js`, header comment: "NOT a gate yet: wiring it into the gate command is work
  item W16.1, awaiting Phil." → "…work item W16.1 (approved 2026-11-27, not yet wired in)."
- `package.json`: `bun run check` runs four of the six gates `CLAUDE.md` lists — it stops after
  `render-check` and never runs `width-check` or `card-check`. README now says so. Either add the two,
  or name the gate command in `CLAUDE.md`.

## 4. `docs/worklog.md` — one backfilled entry to append (G3)

```markdown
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
```

## 5. What the dated notes cover

**Method.** Every note is an insertion into an existing line — at its end, after the sentence it
answers, or inside the last cell of a table row. No line was added, removed or reworded, so every
`file:line` citation into these files still lands (the record holds over a hundred of them). Each
inline note begins "Superseded on this point — noted 2026-11-28" and names the rule that replaced the
passage and where it lives.

**Check, from git alone** (run 2026-11-28: 23 files, 102 inline notes, 23 top-of-file notes, every
other line identical to `12e5a7a`):

```
python3 - <<'EOF'
import re, subprocess
BASE = '12e5a7a'
files = subprocess.run(['git','diff','--name-only',BASE,'--','docs/design','docs/research'],capture_output=True,text=True).stdout.split()
inline = re.compile(r' \[Superseded on this point — noted 2026-11-28\. [^\]]*\]')
top = re.compile(r' \*\*(Superseded on (this point|these points|one point)|Status update — 2026-11-28)\b.*?(?=\s*$)')
for f in (x for x in files if not x.endswith('record-cleanup.md')):
    old = subprocess.run(['git','show',f'{BASE}:{f}'],capture_output=True,text=True).stdout.split('\n')
    new = open(f).read().split('\n')
    assert len(old) == len(new), f
    for i,(a,b) in enumerate(zip(old,new),1):
        assert a == b or top.sub('', inline.sub('', b)) == a, (f, i)
print('ok', len(files))
EOF
```

| File | Marked |
|---|---|
| `specs/2026-08-23-workspace.md` | Three panes and the record as a full page: §1, §3, §4, §5. §2 The Day and §6 Lifecycle Under Load are a schedule and a board, not a record, and are **not** marked. |
| `specs/2026-08-23-assets.md` | All six screens (panes A · B · C); the class tier in the thesis. |
| `specs/2026-08-23-library.md` | Three panes: §1, §2, §3, §4, §6. The atom as a page: §5. Two passages that write the address with a class. |
| `specs/2026-08-23-config.md` | Three panes: §3. |
| `specs/2026-08-23-projects.md` | Three panes: §2, §5, §6. |
| `specs/2026-08-23-itil.md` | The record "page (not a modal)": §2, §3, §5, §6. Not one of the six files decisions 2026-08-25 counts — it has no three panes, but it specifies the superseded line. |
| `specs/2026-08-23-catalog.md` | The class tier, which all six screens draw: the 01-class thesis, the class lens in 02, 03 and 05, the five-tier hue ladder. The tree beside the node is untouched — a granted exception. |
| `specs/2026-08-25-portal.md` | §7 My requests and §8 the Academy as pages; "records are pages" in §5; Rule 5's three-item tab strip (the approved map has four entries); the paragraph that argues for W12.1's optional tier. |
| `2026-08-23-critiques.md` | Fixes that prescribe three panes; "records are pages — state it product-wide"; three class-tier passages. |
| `2026-08-23-lifecycle-plans.md` | The problem record "as a page"; the finding that the problem modal is the defect; two addresses written with a class. |
| `2026-08-23-mockups.md` | Screens 1, 2, 3 and 15, which argue for the class tier. |
| `mockups/README.md` | A note at the top only: the fragments predate the 2026-11-27 map, and `catalog.html` draws the class tier. The 166 fragments are not edited. |
| `journeys/*.md` (nine files) | 41 notes, on step lines and on the summary bullets that repeat them: 16 where a record in a modal is called a defect "against the settled records-are-pages rule" (`rulings.md` lists four); 4 that depend on the three-pane Work Record; 20 where the class or category tier is reported missing; and 1, in the journey map, on the finding that modules have "no in-page exit". |
| `2026-11-27-navigation-audit.md` | A dated status update: approved, not proposed. |
| `research/2026-08-25-crm-client-space-multi-company.md` | W12.1 withdrawn (two passages); multi-company mode switched off, not deleted. Outside `docs/design/`; marked because the brief treats W12.1 as shipping. |

**Judgements made, so they can be overruled.**

1. *Append-only.* Decisions 2026-08-27 rejected "correcting the journey doc in place". These notes
   correct nothing in place — the original text of every line is intact and each note is dated — but
   they are inside the files, not at their ends. If that is too close to the line, the notes can be
   moved to a block at the end of each file; the line numbers they would cite are unchanged.
2. *Three panes that are not a record.* Workspace §2 and §6 are unmarked. Commit `8b0b0a6` took the
   same reading for mockup S058 ("The rule allows a decision surface to be a pane") — an agent's
   reading, not a quotation of Phil.
3. *The exit-less modules.* The journey map's finding is marked superseded as a remedy, not as a
   measurement: under the 2026-11-27 rule a module that never navigates out is correct, and the
   defect is a reference that cannot be opened in place.

## 6. Tensions T1–T11 — what the record says now

| | State on 2026-11-28 |
|---|---|
| T1 tier count | Settled: three tiers, W12.1 withdrawn (`docs/decisions.md` 2026-11-28). |
| T2 portal depth | R9 approved: each door shows its first tier on the home. The spec's level numbering is not marked. |
| T3, T4 what the gate measures; the exempt reference module | R1 approved (W16.1); not wired in. |
| T5 tab layers | R4 approved: one menu row (W16.4). |
| T6 module count | W16.5 replaces W12.6's count; the Clients group has a drafted entry (A5). |
| T7 a root above class | Closed with the tier (`docs/decisions.md` 2026-11-28). The brief's question 6 is marked. |
| T8 longer addresses elsewhere | Assets' class crumbs are marked. Projects' "Portfolio › Project › Epic › Work item" is **not ruled on** and is not marked. |
| T9 the portal's records as pages | Marked superseded; W16.9. |
| T10 two hierarchies | R5 approved: the navigation merges, the record types stay separate. |
| T11 "Borrow known patterns" against the card rule | **Open.** Styleguide rule 11 is unchanged; rule 16 now sits beside it. Question 4. |

## 7. Verification

- `bun test/smoke.js` — 2134 passed, exit 0 (2134 before the change).
- `bun test/engines.js` — 136 passed, exit 0.
- `bun run build` — exit 0.
- **The Rules tab, in Chrome.** `bun scripts/nav-replay.js`, three paths in two runs (`#/design` →
  Rules, one real click each): all three reached; the page holds 17 rule titles and the last two are
  the new ones. I read the screenshot at 1440×900, light theme: rules 16 and 17 render in the same
  card as 1–15. Dark theme was not looked at. Two earlier attempts failed for reasons that were not
  the page: on this branch `--strict` is read as a map path and the run dies with `ENOENT` (fixed on
  `main` in `2f7429f`; the runs above omit the flag), and a screenshot folder in the shared scratchpad
  was removed under one run by another agent.
- **Not run by me:** `render-check`, `width-check` and `card-check` — the lead's. No gate mounts the
  Rules tab: `render-check` loads `#/design` and the tab is component state. The probe is one path
  (`start: "#/design"`, `path: ["Rules"]`, `expect_text: "Three clicks from the nav bar, and never off
  the page"`); it could join a map in `test/nav/`.

## 8. Also corrected, outside G1–G20

- `docs/playbooks/design-system.md` told the reader to write `<ListRow accent="ticket">`. `accent`
  takes one of eighteen hues; an entity kind falls back to gray (`accentSet`, `src/ds/accents.js` —
  measured: `'ticket' in ACCENTS` is false). The playbook now resolves the hue first
  (`ENTITIES.ticket.hue`), as the views do.
- `README.md` described the guide viewer as Stories-style with tap-to-advance, hold-to-pause and a
  pause control. The viewer has had no timer since 2026-08-17 (`src/views/Portal.jsx`, "Guide — the
  carousel"). Corrected, and Learning and Problems — absent from the list — added.
- `docs/playbooks/user-journeys.md` said the journey layer was "not yet written". It points at
  `docs/design/journeys/` now, and its module list points at the approved map.

## 9. Questions that are Phil's

1. **The ticket card and its atoms.** On 2026-08-26 you cut "What we already know" from the ticket
   card as duplicate information. R7, which you approved, has a ticket open its item's knowledge and
   request-form cards, and the card contract says a record's atoms are visible on arrival. I recorded
   both and reconciled neither. **Approve:** the ticket card names its catalog item's atoms as links
   (W14.1 and W13.14 close that way). **Change it:** the 2026-08-26 cut stands and the ticket card is
   the exception.
2. **Where the repo lives.** It is at `~/Developer/relayhq`; your global rule says
   `~/Documents/GitHub/<repo>`, and the repo's `CLAUDE.md` still describes the iCloud path.
   **Approve:** `~/Developer` is this repo's stated exception (text C above). **Change it:** move it
   back.
3. **The Service Catalog door** (Held since 2026-08-17): read as closed by the module map you
   approved — My requests has its own entry. **Approve** that reading, or **Change it**.
4. **Styleguide rule 11, "Borrow known patterns".** It stands unchanged beside the card rule, which
   rejects a known pattern by name. **Approve:** leave it. **Change it:** add "except where
   `CLAUDE.md` rules otherwise".
