# Round seven — things built overnight that wait on you, and two designs to settle

Wording by the lead. The page agent lays this out; it does not rewrite it except to fix a fact
it can show is wrong (and it reports each such fix). Every picture named here is in the scratch
folder given beside it; the page agent checks each against its `facts.json` before using it and
reports any sentence here that a picture or the code contradicts.

Page title: RelayHQ — round seven: menus, the portal's look, the hardware import
Intro (top of page, short):

> Fifteen items. Four show something built on a branch, with a picture before and after, and wait
> for your yes before they are merged. Two show the hardware import you asked for. Four are round
> five's small follow-ups, already live, shown so you can see the calls the builder made. Two are
> designs to settle before anything is built. Three are sentences of yours I read a certain way
> and want confirmed.
> Approve takes it as shown or as recommended. Change tells me what to do instead. Not now parks
> it. If you would sooner send changes in a list, "Your changes" at the foot takes them.
>
> If you have limited time, the order that unblocks the most work is: the request-and-asset
> walkthrough's `F1` first, then round six, then this page.

Each item has these parts, in this order, each with its label:
**Before** / **After** (pictures, where given) / **What changed** or **Today** /
**Recommendation** / **Worth knowing** (only where given).

Collections: `responses` (doc id = item id; `decision` approve | change | notnow, `note`,
`title`, `at`) and `changes` (the free-text list), as on every earlier page.

---

## Section 1 — The two menus, asked again with the screens

You told me round four's `N2` could not be answered because the page did not show the change.
Here it is as three separate items, each built on a branch (`w21/names`) and each removable on
its own. Nothing here is merged.

### M1 — In Configuration, each "Cards and fields" entry is named for its cards

**Before.** `names/shots/before-config-menu.png` (the four rows outlined are the problem:
"Business Rules" and "Automations" each appear twice in one menu, once as the module and once as
the page that sets up that module's cards).

**After.** `names/shots/after-config-menu.png`; dark theme: `names/shots/after-config-menu-dark.png`.

**What changed.** The entries under "Cards and fields" now read: My Workspace cards, Project
cards, Change cards, Problem cards, Asset cards, Products & Services cards, Library cards, Rule
cards, Automation cards, Person cards. No label repeats one above the heading. The page's small
line under its title still names the module ("My Workspace · 2 cards · 2 custom fields"). Search
finds these pages under the new names, and the old names still find them.

**Recommendation.** Approve. The duplicates are gone and each entry says what it sets up.

**Worth knowing.** Every entry now ends in "cards" under a heading that already says "Cards and
fields", so the list repeats itself. If that reads as noise to you, the alternative is to drop
the word from all but the two that need it (Rule cards, Automation cards); say so under Change.
"Person cards" is the entry for people, though on that page a Company block is also shown.

### M2 — The people page is titled "People"

**Before.** `names/shots/before-people-title.png` (the page is headed "Users"; its menu says
"Internal people", "External people").

**After.** `names/shots/after-people-title.png`.

**What changed.** The page, the module's name in search and the landing page's list say "People".
Typing "Users" in search still finds it. Addresses do not change.

**Recommendation.** Approve. The menu already calls them people; the title now agrees.

### M3 — Inside Configuration and Administration, the top bar shows only the page's own name

**Before.** `names/shots/before-breadcrumb-1280.png` and `names/shots/before-breadcrumb-users-1280.png`
(at a 1280-pixel window the trail reads "Confi… › My Workspace" and "Admi… › Internal people":
nothing overlaps since the menus went live, but the first word is cut short).

**After.** `names/shots/after-breadcrumb-1280.png`, `names/shots/after-breadcrumb-users-1280.png`;
at 1024 pixels: `names/shots/before-breadcrumb-1024.png` and `names/shots/after-breadcrumb-1024.png`.

**What changed.** On a page inside one of the two areas, the top bar shows the page's name,
whole, and nothing before it. Pages outside the two areas keep their trail.

**Recommendation.** Approve. The left-side menu already names the area in large type directly
beside it; a cut-off copy of the same word in the top bar adds nothing.

---

## Section 2 — The portal's home page look

### P1 — The look is a draft until you save it, and Preview shows the draft

You approved the portal card as built (round four, `U1`) and added: "We should have a preview
page option so that the admin can see what this looks like before saving." When the builder
started, it found there is no "before saving" on that card: every edit to the name, headline,
picture or logo goes live as it is typed or uploaded. So a preview needed the look to be held
back first. That is a change to a card you approved, which is why it is here and not merged.
Branch `w21/preview`.

**Before.** `preview/shots/0-before-main-card-light.png` (the card today; its footer says "Edits
save as you make them").

**After.** `preview/shots/1-after-card-unsaved-headline-light.png` (a changed headline, not yet
saved), `preview/shots/2-preview-light.png` (the preview), `preview/shots/3-unsaved-prompt-light.png`
(closing the card with changes unsaved). Also `preview/shots/4-preview-dark.png`,
`preview/shots/5-preview-customer-light.png` (a customer portal) and
`preview/shots/6-preview-1024-light.png`.

**What changed.**
- The home page look is one block on the card: portal name, headline, supporting line and its
  switch, background, brand color, picture and logo. Changes to these wait. The block says "You
  have unsaved changes. They are not live until you press Save home page." and offers Preview,
  Discard and Save home page.
- Preview opens over the card and draws the real portal home page with the unsaved look, marked
  "Preview" and "Not saved. This is the home page as a visitor would meet it once you save."
  Nothing in it can be clicked and opening it saves nothing. Close preview returns to the card
  with the changes still there.
- Closing the card, or opening another record from it, with changes unsaved asks "Save the home
  page changes?" and lists what changed, with Keep editing, Discard changes and Save and
  continue.
- Everything else on the card (address, audience, products in scope, publish) still saves as you
  make it, and the footer now says which is which.

**Recommendation.** Approve. A published portal's headline should not change for every visitor
one keystroke at a time, and this is the only way "preview before saving" can mean anything.

**Worth knowing.** This makes the portal card the one card where part of it waits for a Save
while the rest saves at once. The block is labeled so, but it is a second way of working on one
card. Two ways out of the card are not caught by the question above: the browser's own Back
button and typing a new address; an unsaved look is lost there without asking. Uploading a
picture into the draft could not be driven by the automatic checks (they cannot use a file
chooser); the draft logic and the drawn preview are tested.

---

## Section 3 — The hardware import

You asked for a bulk import of hardware. It is built on a branch (`w21/hw-import`) and, because
it is something you asked for outright, it goes live as soon as its checks pass on the merged
product; I tell you in chat when it has. These two items are for you to see it and correct it.

### H1 — The import as built

**Pictures.** `importer/shots/import-preview-table.png` (the dialog with a pasted file: two units
to add, one row skipped, and the reason in words), `importer/shots/import-result.png` (after
pressing Import), `importer/shots/imported-unit-card.png` (an imported unit's card: "Imported
from … on … by …. 7 values came from the file.").

**What it does.** On Assets, an Import CSV control opens a dialog. You paste rows or choose a
file; a template can be downloaded or copied. Before anything is written, a table says what will
happen to every row. A row with a problem is skipped and says, in a sentence, which column is
wrong and what to do; the good rows can still be imported. Two columns are required, the asset
tag and the model. Ten are optional: serial number, status, location, who it is assigned to (by
email), purchase date, purchase price, warranty end, vendor, purchase-order number and notes.

**Three rules the builder set, which you may want otherwise.**
- The import only adds. A tag or serial number that is already on a unit, or that appears twice
  in the file, is a problem on that row; it never overwrites a unit. (The people import does
  update a person it already knows. A unit has a custody history, and overwriting it from a
  spreadsheet would rewrite that history unseen.)
- Nothing is created on the way. A model, a site or a person the file names must already exist;
  an unknown one is a problem on that row with the place to add it.
- Retired and Lost are refused as statuses. The import takes In Stock, Deployed, In Repair and
  In Transit.

**Recommendation.** Approve as built.

**Worth knowing.** Not checked by me or by any automatic check: choosing a real file through the
file picker, the template download and the copy button (the checks can only paste), and the dark
theme. Each imported value is marked as having come from the file, which is what will let a later
item lock an imported serial number and price as you asked on round four's `A2`.

### H2 — Who may import

**Today.** Anyone who can see Assets can import, because anyone who can see Assets can already
add a unit by hand; the import follows the same rule.

**Recommendation.** Leave it for now, and make "add or import hardware" one of the named
permissions when permissions are built (round six, section 3). Guarding the import alone, ahead
of that, would be a one-off rule that the permission work then has to undo.

---

## Section 4 — Assets, second pass: two designs to settle before building

Both come from your note on round four's `A1`. Neither is built.

### D1 — Documents on a unit, a license or an agreement (invoices, agreements, contracts)

**Today.** Nothing can be attached to an asset or an agreement. The only files the product keeps
are a portal's picture and logo, and those are small images held in the browser.

**The constraint.** The demo you evaluate runs entirely in the browser, with no server. A
browser's own storage holds a few megabytes in all; one scanned invoice can use that up. Real
file storage arrives with the deployable version (the UAT work, E18).

**Recommendation.** Build the document as a record now, and the file when there is somewhere to
keep it:
- A Documents block on a hardware unit, a license and an agreement: each document has a name, a
  kind (invoice, agreement, contract, warranty, other), a date, who added it and a note, and can
  be added, renamed and removed.
- In the demo, a file up to a small size (about half a megabyte, enough for a one-page PDF) is
  kept and can be opened; a larger one is refused in words, and the record can still be made
  without the file so the paper trail exists.
- One document can be attached to several records (one invoice, twelve laptops), authored once
  and pointed at, never copied.
- In the deployable version the size limit lifts and nothing else changes.

**What it costs.** A new kind of record and a block on three cards. The half-megabyte limit will
feel small in the demo; that is the honest edge of a browser-only build.

### D2 — Consumables (mice, keyboards, headsets, monitors without serial numbers or tags)

**Today.** Every piece of hardware is a unit with its own tag, and usually a serial number. There
is no way to hold forty mice as "forty mice".

**Recommendation.** A consumable is a counted stock line, not a unit:
- A line is an item (for example "USB-C dock"), a site, and a count on hand, with a reorder
  level; when the count falls to the level the line is flagged on Assets.
- Stock goes up by a receipt (how many, when, who, and optionally the purchase document from D1)
  and down by an issue.
- An issue records how many, to which person, and the request it answered when there is one. So
  a person's card shows "issued: headset, Dec 3", and a request for a headset can be fulfilled
  from stock in one step.
- Nothing is expected back: there is no return, no custody trail, no tag. If something must come
  back, it is a unit, not a consumable.
- The same CSV import pattern brings in opening counts.

**The one question in this.** Whether an issue is recorded against the person at all. Recording it
costs the agent one field and gives you "who has had three headsets this year"; not recording it
makes a consumable a pure count. I recommend recording it.

**Worth knowing.** You listed monitors here. A monitor that carries no tag fits this model; a
monitor you want to find again (which desk, which person, under warranty) is a unit. The model
decides: each hardware model is marked as tracked singly or counted.

---

## Section 5 — Round five's small follow-ups, live since December 12

These four are already on the demo. They are here because the builder made a call on each that
you have not seen. The pictures were taken on December 12, before the left-side menus went live,
so where a picture shows the sidebar or the tab strip, those are the old ones.

### S1 — A time entry edits on one line (your `E3`)

**Before.** `r5-small/shots/E3-before.png`. **After.** `r5-small/shots/E3-after.png`;
`r5-small/shots/E3-after-reason.png`.

**The builder's call.** Chargeable is a switch on the line, after the note and before Save entry
and Cancel. The sentence that used to explain why an entry defaults to chargeable or not is now
the switch's tooltip, and the agreement an entry falls under is named in the Time line. Editing
someone else's entry adds a second line for the required reason (the second After picture);
otherwise the edit is one line.

**Recommendation.** Approve.

### S2 — A contact can move to another company (your `K2`)

**Before.** `r5-small/shots/K2-before.png`. **After.** `r5-small/shots/K2-after.png`,
`r5-small/shots/K2-after-moved.png`, `r5-small/shots/K2-delete.png`.

**The builder's call.** When a contact moves, their tickets and course enrollments do not move
with them: they stay with the company they were raised under, and the refusal to delete a company
now says so. The consequence is that no company in the demo data can be emptied by moving its
people, because each has tickets of its own.

**Recommendation.** Approve. A ticket is a record of work done for a company; it should not
change owner because the person who raised it changed employer. Round six's `C4` (a company can
be ended) is the proper way to retire a company that has history.

### S3 — Departments: one made in RelayHQ beside the locked ones (your `L3`)

**After.** `r5-small/shots/L3-after.png` (the Departments list: Field Services is the one made
in RelayHQ, the rest come from the directory, and every row looks the same),
`r5-small/shots/L3-after-locked.png` (Delete pressed on Field Services, the one that can be
deleted).

**The builder's call.** A department the directory supplies looks the same as one made here until
you press Rename or Delete on it; only then is it refused, with the reason. No picture here shows
that refusal.

**Recommendation.** Change: a locked row should show a small lock before you press it, as a
directory-owned field on a person already does. One line of work.

### S4 — The proposal card in the product's style (your `Q1`)

**Before.** `r5-small/shots/Q1-before.png`, `r5-small/shots/Q1-before-lines.png`.
**After.** `r5-small/shots/Q1-after.png`, `r5-small/shots/Q1-after-lines.png`.

**The builder's call.** You approved restyling the editor. The builder restyled the whole card,
reading and editing alike, because the two shared the off-style parts.

**Recommendation.** Approve.

---

## Section 6 — Three sentences of yours, and how I read them

Each of these is built or planned on my reading. Approve confirms the reading; Change corrects it.

### C1 — "As long as the edit shows as a note" (round five, `E1`)

**My reading.** When someone edits a ticket's title or description, a line appears in the
ticket's conversation, in time order, saying who changed what. That is live. I took "shows as a
note" to mean it must be visible on the ticket, which this is. If you meant it must appear under
Notes specifically (the internal notes), say so; it is a small change.

### C2 — "We need to keep track of deallocated hardware" (round four, `A3`)

**My reading.** Hardware that has ever been assigned, linked to a ticket or otherwise used is
never deleted. It is retired, with a date, a reason and who did it; it leaves the everyday lists
and stays findable under a Retired filter with its whole history. Delete remains only for a unit
entered by mistake that nothing has ever pointed at. Not built yet; this is what will be built.

### C3 — "Role and Perm assignments stay in our platform only" (round five, `E5`)

**My reading.** A directory sync never gives anyone a role or a permission. A person the sync
creates arrives as a Requester. The sync still updates name, department and manager, and still
deactivates someone the directory removes, because that direction can only take access away.
That is live (round six's `A7` shows it).

---

## Your changes

The free-text list, as on every page (collection `changes`).

## Where these facts come from

- Section 1: branch `w21/names`, tested commit `383158b`; pictures and `facts.json` in
  `scratchpad/names/shots/` (before pictures from `main` at `f9a2f6e`).
- Section 2: branch `w21/preview`; pictures and `facts.json` in `scratchpad/preview/shots/`.
- Section 3: branch `w21/hw-import`, tested commit `6b4b216`; pictures in
  `scratchpad/importer/shots/`; the builder's decision entry on that branch.
- Section 5: `r5-small`'s pictures in `scratchpad/r5-small/shots/`; `plan.md` W17.10.16.
- Section 6: `docs/decisions.md`, entries of 2026-12-12.
