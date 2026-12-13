# W21.5 — A request tied to the hardware or software it is about: findings (2026-12-12)

Fact-finding for the W21.5 walkthrough page. No product code was changed. Walked in the built
product (`w21/journey` at `1762b25`, `bun run build`) in headless Chrome at 1280×860, light theme,
from a cleared store, as seeded people only. The three requests the walk raised were raised through
the portal's own screens.

The 40 pictures in `shots/` come from capture run 2 (2026-12-12 23:08–23:09, exit 0, 0 faults; `chrome-lock`: "no sleep and no display-off during this run" — `capture-run2.txt`); each was opened and checked against its step. An earlier run taken under a locked screen is kept, void, in `shots-run1-void/`.

Scratch folder (absolute): `/private/tmp/claude-501/s/096756303256/scratchpad/journey/`

- `shots/NN-*.png` pictures; `shots/capture-log.json` (each step: address, cards open, checks,
  the clicks made); `shots/capture-facts.json` (dropdown contents and ticket ids read off the screen,
  and under `records` the three tickets, their approvals and the touched assets as the store saved
  them after the walk)
- `capture.js` the capture script (run as `bun scripts/chrome-lock.js bun <path>` from the worktree)
- `count.js` → `count-output.txt` (the seed counts); `people.js` → `people-output.txt` (who holds what)

Words. The estate is one collection, `assets`, with `kind: 'hardware'` (a **unit**: tag, serial,
held by a person or a place) or `kind: 'software'` (a **license**: seats allocated to people or
places) — `src/store/seed/assets.js:11-15`. The Assets module's menus call them **Hardware** and
**Software**; the cards say "unit" and "license".

The people used: **Sarah Johnson** (the employee portal's default requester; holds NW-LT-0138, a
ThinkPad recorded as *lost*, and NW-LT-0190, a MacBook Pro *in transit*; has a Figma and an Adobe
seat), **Tom Alvarez** (holds NW-LT-0171; requester of the seeded TKT-4813), **David Wong** (Sarah's
manager; holds no hardware), **Alex Rivera** (the signed-in agent), **Dana Whitmore** (the customer
portal's default contact, Lumen Retail Group).

---

## Run 1 — an employee asks for hardware (a new laptop)

| # | Who | What they do, the words on the control | Record written / what links to what | Picture |
|---|---|---|---|---|
| 1.1 | Requester (Sarah) | Portal → Service Catalog → Hardware → **New laptop**. The card shows Cost $1,749, "Approval: Spend over $500", "Fulfilled by IT Support". Presses **Request this**. | nothing yet | `shots/16-portal-service-new-laptop.png` |
| 1.2 | Requester | Form **Order a laptop**: "Which build?" (Dell Latitude 7440 — standard Windows), cost, "This replaces a machine I already have" (unticked, so "Machine being replaced" stays hidden), needed by, deliver to. Presses **Order laptop**. | — | `shots/17-portal-order-laptop-form.png` |
| 1.3 | Requester | Receipt **Request received**, TKT-4825, "Waiting on approval · Spend over $500 · Sign-off sits with David Wong", "Available in 5 days". | **Ticket** TKT-4825: `requesterId` Sarah, `serviceItemId` svc-new-laptop, `subformId` sf-svc-new-laptop, `answers` = the form, `links: []` (`src/views/Portal.jsx:1858`). **Approval** with `targetType: 'ticket', targetId` = the ticket (`src/lib/approvals.js:220-258`), stage approver David Wong. **No unit, no model link** on either. | `shots/18-portal-laptop-receipt.png` |
| 1.4 | Agent (Alex) | Opens TKT-4825 on the desk. Title "New laptop — Dell Latitude 7440 — standard Windows"; description is the answers as text. | — | `shots/19-desk-laptop-request-card.png` |
| 1.5 | Agent | **Linked items: "Nothing is linked to this ticket yet"**, the only action **Create a linked task**. The approval waiting on David is not listed here; nor is the Latitude 7440 model the service item provisions. | — | `shots/20-desk-laptop-request-linked.png` |
| 1.6 | Approver (David) | The approval card "TKT-4825 · New laptop — Dell Latitude 7440 — standard Windows": **What this decides — Ticket · TKT-4825** (opens the ticket), stage "Manager sign-off", David Wong waiting, "Why this approval exists: Spend over $500 (actual: 1749)". Nothing on it names a unit or the model. | approval → ticket only (`records.approvals` in `capture-facts.json`) | `shots/36-approval-card-apr-mxldvetb2y6vk.png` |
| 1.7 | Agent / asset admin | Fulfilling: there is no step. Nothing on the ticket picks a unit from stock or creates one; the unit card's **Check out** menu (`src/views/Assets.jsx:1921-1930`) assigns a unit to a *person*, not to a request. Closing the ticket changes no asset. After the walk the two Latitude 7440s in stock (NW-LT-0185, NW-LT-0186) are still in stock with no holder (`records.stock7440` in `capture-facts.json`). | The Latitude in stock and TKT-4825 never meet. The service item declares `fulfils: { kind: 'hardware', modelId: 'mdl-lat7440' }` (`src/store/seed/servicecatalog.js`; schema `src/store/schema.js:109-114`), and the only code that reads `fulfils` draws a label: "Provisions Dell Latitude 7440" in the desk's **New Service Request** dialog (`src/views/Workspace.jsx:4085-4094`) and filters/labels in Service Catalog and Forms admin (`src/views/ServiceCatalog.jsx:372,563`, `src/views/Forms.jsx:1073`). | `shots/10-desk-asset-card-over-ticket.png` (the Check in / Check out footer on a unit) |
| 1.8 | Agent (desk route) | **New ▾ → New Service Request**: Service, For, Quantity, Priority, Note, and "Provisions Dell Latitude 7440" under the service. Presses **Raise request**. | Ticket written by `raiseServiceRequest` (`src/lib/servicerequest.js:116-170`) with `links: []` (`:162`) and `answers: { quantity, priority, __description }` (`src/views/Workspace.jsx:4007`) — the service item's own form, including "Machine being replaced", is never shown on this route. | `shots/26-desk-new-menu.png`, `shots/27-desk-new-service-request-modal.png` |

Where the link is missing in this run: request ↔ unit (none, ever); request ↔ model (only implied,
through the service item's form's `fulfils`, shown as a label to agents raising by hand); request ↔
approval (the approval points at the ticket; the ticket card does not show it in Linked items);
replaced machine ↔ request (asked when ticked, stored as a raw id in the answers — see Run 3).

## Run 2 — an employee asks for software (an Adobe Creative Cloud seat)

| # | Who | What they do, the words on the control | Record written / what links to what | Picture |
|---|---|---|---|---|
| 2.1 | Requester (Sarah) | Portal → Service Catalog → Software & Licenses → **Adobe Creative Cloud seat** → form **Request an Adobe seat**: applications, "What are you producing?", annual cost, **"Machine it will be activated on"** (a device picker), "I need it before the October renewal". Nothing on the form or the card says Sarah already holds an Adobe seat (she does: `src/store/seed/assets.js:906`). | — | `shots/21-portal-adobe-seat-form.png` |
| 2.2 | Requester | Picks the machine. The dropdown offers **"undefined · NW-LT-0138"** and **"undefined · NW-LT-0190"** (`shots/capture-facts.json` `adobeMachineOptions`). Presses **Request seat**. | — | (dropdown contents recorded in `capture-facts.json`; a native dropdown does not draw open in a screenshot) |
| 2.3 | Requester | Receipt TKT-4826: "Routed to Procurement", "Waiting on approval · Spend over $500 · David Wong". | **Ticket** TKT-4826, `serviceItemId` svc-adobe-seat, `answers['ad-machine'] = 'ast-lt-0190'` (an id string), `links: []`. **Approval** targeting the ticket. **No link to the Adobe license**, although the form declares `fulfils: { kind: 'software', licenceId: 'lic-adobe-cc' }`. | `shots/22-portal-adobe-receipt.png` |
| 2.4 | Agent | Opens TKT-4826. The description ends "**Machine it will be activated on: ast-lt-0190**" — the raw record id, not the tag, not a link. Linked items: **"Nothing is linked to this ticket yet"**. | — | `shots/23-desk-adobe-request-card.png`, `shots/24-desk-adobe-request-linked.png` |
| 2.5 | Agent / asset admin | Opens the Creative Cloud All Apps license. Its seat list shows **Sarah Johnson — 1 seat** already. **Work about this record** lists only the seeded TKT-4817 (the renewal); TKT-4826 is absent. The seat list does not change; a seat is given by hand on the license card (seat steppers, **Release**, **Add N seats**), and nothing ties that seat to the request. | License allocations untouched; nothing written by fulfilment code (no code path writes `allocations` from a ticket: `allocations` is written only in `src/views/Assets.jsx` and `src/lib/renewals.js:310`). | `shots/25-license-card-adobe-after-request.png` |
| 2.6 | Requester (help catalog route) | Help items under Licensing ("No Adobe Creative Cloud seat yet", "Renewal or true-up due", …) use the form **Renew a software license**, whose asset field is **"License or contract"**. Read as Sarah, the field's hint says "**Devices currently assigned to you.**" and it offers her two laptops ("undefined · NW-LT-0138", "undefined · NW-LT-0190") — no license. Read as David Wong (holds no hardware) it offers 40 entries: 38 Northwind units, then two entries labelled only "**undefined**" — the first two licenses in the list, with neither name nor tag (`capture-facts.json` `renewalOptionsSarah`, `renewalOptionsDavid`). | — | `shots/25b-portal-license-field-sarah.png`, `shots/25c-portal-license-field-david.png` |

Where the link is missing: request ↔ license (none; only implied by the service item's `fulfils`);
request ↔ the machine named (raw id in answers); seat ↔ request (none); the requester's existing
seat is not consulted.

## Run 3 — an employee reports a fault on a device they hold

| # | Who | What they do, the words on the control | Record written / what links to what | Picture |
|---|---|---|---|---|
| 3.1 | Requester (Sarah) | Opens the Employee Help Center ("Reading as Sarah Johnson"). | — | `shots/01-portal-home-employee.png` |
| 3.2 | Requester | Get Help → Devices & Hardware → Laptops & desktops → **Laptop screen flickering or black**: the item card, its answer, its form row **Laptop repair or replacement**. | — | `shots/02-portal-item-laptop-screen.png` |
| 3.3 | Requester | The form: **"Which machine?"** (required; help "Pick from the devices assigned to you. The serial and warranty come with it."), Symptom, How urgent?, loaner, hand-over site, What happened?, photo. | — | `shots/03-portal-form-which-machine.png` |
| 3.4 | Requester | The device dropdown offers exactly her two units, each labelled **"undefined · NW-LT-0138"**, **"undefined · NW-LT-0190"**. One is recorded *lost* (stolen 28 Jul), the other *in transit*; both are offered. Picks NW-LT-0138, fills the rest, presses **Book a repair**. | — | `shots/04-portal-form-filled.png` |
| 3.5 | Requester | Receipt **Request received**, TKT-4824, "Routed to IT Support". | **Ticket** TKT-4824: `requesterId` Sarah, `subformId` sf-laptop-repair, `catalogItemId` cat-i-laptop-screen, `answers['repair-asset'] = 'ast-lt-0138'`, description "Which machine?: ast-lt-0138 …" (`src/views/Portal.jsx:444-453`), **`links: []`** (`src/views/Portal.jsx:1858`). Nothing written on the unit. | `shots/05-portal-receipt.png` |
| 3.6 | Requester | **My requests** → the request card. "Your answers: **Which machine? ast-lt-0138**" — the id, not the laptop, and not a link (`src/views/Portal.jsx:5116-5122`). | — | `shots/06-portal-my-request-card.png` |
| 3.7 | Agent | Opens TKT-4824 on the desk. The requester strip names Sarah; the description reads "**Which machine?: ast-lt-0138**". | — | `shots/07-desk-new-ticket-card-top.png`, `shots/07b-desk-new-ticket-description.png` |
| 3.8 | Agent | **Linked items: "Nothing is linked to this ticket yet"**. The block's only action is **Create a linked task** (`src/views/Workspace.jsx:3849-3866`). There is no control to add, change or remove an asset on an existing ticket. | — | `shots/08-desk-new-ticket-linked-items.png` |
| 3.9 | Asset admin | Opens NW-LT-0138's card. No **Work about this record** block: the card lists work only through `ticket.links` (`src/views/Assets.jsx:2189-2245`), and the portal wrote none. | — | `shots/14-asset-card-sarah-laptop-top.png`, `shots/15-asset-card-sarah-laptop-no-ticket.png` |
| 3.10 | Agent — how it looks when the link *does* exist (seeded TKT-4813, Tom's NW-LT-0171) | Linked items: "**NW-LT-0171 · Apple MacBook Pro 14" (M3 Pro)** · Hardware · NW-LT-0171 · Deployed", beside problem PRB-205 and change CHG-1049. | `ticket.links: [{ type: 'asset', id: 'ast-lt-0171' }, …]` (`src/store/seed/service.js:455`) — written by hand in the seed. | `shots/09-desk-tkt4813-linked-hardware.png` |
| 3.11 | Agent | Presses the unit row: the unit's card opens **over the desk** (`#/workspace?card=asset:ast-lt-0171`, one card, back link "‹ TKT-4813"). It shows **Held by Tom Alvarez**, managed by, support group, contract, warranty. | `openCard('asset', id)` (`src/views/Workspace.jsx:3036-3101`, row click at `:3101`) | `shots/10-desk-asset-card-over-ticket.png` |
| 3.12 | Agent | Lower on the same card, **Work about this record — 1 ticket · 1 change**: TKT-4813 (Open) and CHG-1048. Each row opens its card over the page. | `WorkAboutAsset` reads tickets' and tasks' `links` and changes' `assetIds` (`src/views/Assets.jsx:2189-2245`) | `shots/11-asset-card-work-about-this-record.png` |
| 3.13 | Agent — software alike (seeded TKT-4814 → Figma) | The license row "Figma Organization · Figma · Software", beside its approval row "TKT-4814 · Figma Enterprise — 8 seats, $6,400 annual · Approval · stage 2 of 3" (the seed writes both links); on the license card **Work about this record — 1 ticket**. Same `{ type: 'asset' }` link, same block. | `src/store/seed/service.js:489`; `src/views/Assets.jsx:2733` | `shots/12-desk-tkt4814-linked-software.png`, `shots/13-license-card-figma-work.png` |
| 3.14 | Anyone | **Tom's person card** → "Holds: NW-LT-0171 · MacBook Pro 14" (M3 Pro), Sales Cloud Enterprise" and "Raised by them: TKT-4813, TKT-4822" — two separate lists; nothing says which ticket is about which holding. | `attachedTo()` (`src/lib/identity.js:195-215`) | `shots/33-person-card-tom-holdings.png` |

Where the link is missing: the portal captures the device and stores it as a string in `answers`,
never as a link, so the ticket card, the unit card, search and the requester's own card all lose it.
The seeded linked tickets exist only because the seed writes `links` by hand.

---

## After the runs — the other points of the brief

**External customer contact (point 1).** Read as Dana Whitmore on **Northwind Storefront Support**,
the form **Report a Storefront bug** asks where, what happened, URL, browser, first seen — no asset
question. None of the six forms with an asset field is external (all `audience: 'internal'`,
`count-output.txt`). Yet the estate holds eight customer-owned units (Lumen 3, Halcyon 3, Parkway 2:
`assets by orgId`), and the portal's picker is already scoped to the requester's company
(`src/views/Portal.jsx:1095-1112`), so a customer form with an asset field would offer only that
company's kit — no such form exists. Pictures: `shots/28-portal-home-external.png`,
`shots/29-portal-external-form.png`.

**Changes do it; tickets do not (point 2).** A change card's **Affected** block has **Add a service**
and **Add an asset** (`src/views/Changes.jsx:1880-1968`), writing `assetIds`, many per change.
`shots/34-change-card-add-an-asset.png`. Problems carry no asset field at all (seed keys in
`count-output.txt`: `affectedServices`, `affectedLocationIds`, `linkedTicketIds`, no asset).

**Raising a ticket from an asset card (point 3).** The unit card's footer offers **Delete**, **Check
in** / **Check out** (`src/views/Assets.jsx:1908-1931`); its sections are Details, Needs/Carries,
Catalog items it answers for (**Link an item**), Work about this record, Chain of custody, Comments
(`:1989-2059`). There is no "raise a ticket about this" control. The only pre-filled ticket raised
from the Assets module is an agreement's exit ticket (`src/views/Assets.jsx:3948`, via
`PrefilledTicketModal`, which does accept `links`: `src/views/Workspace.jsx:4252`).

**Finding it again (point 5).**
- Desk search (`src/views/Workspace.jsx:930`) matches key, title, description, requester, queue,
  labels — not links. "NW-LT-0171" finds nothing on the desk although TKT-4813 links that unit:
  Tickets tab, **Clear all** pressed first, "0 of 125 shown", "Nothing matches that search":
  `shots/30-desk-search-asset-tag.png`. Searching the raw id "ast-lt-0138" does find TKT-4824, because
  the portal wrote the id into the description: `shots/30b-desk-search-raw-asset-id.png`.
- No desk filter by asset: with every filter cleared the row is Queue, Status, Priority, SLA,
  Assignment, Due, Group (`shots/30-desk-search-asset-tag.png`); the predicates are at
  `src/views/Workspace.jsx:1073-1150`.
- Global search indexes a ticket by title, key, requester, queue, company (`src/lib/search.js:251-258`)
  and an asset by tag, serial, vendor, holder (`:375-386`). "NW-LT-0171" returns one row, the unit
  ("NW-LT-0171 · Apple MacBook Pro 14" (M3 Pro) · Deployed · Tom Alvarez · Hardware"), not TKT-4813:
  `shots/31-global-search-asset-tag.png`. "Figma" returns the service, the license, TKT-4814, its
  approval and the request form — TKT-4814 is found because its *title* says Figma, not through its
  link: `shots/32-global-search-figma.png`.

**Offboarding / return (point 4).** A leaver's consequences list "units still held" and "software
seats still theirs" (`src/lib/identity.js:222-238`), counted from `assignedToId` and `allocations`;
deprovisioning moves nothing. The help items "Someone is leaving" and "Equipment to return" use
**Return equipment** with "Equipment being returned" (`src/store/seed/forms.js:275`) — same picker,
same raw-id answer, no check-in written. (W21.6 retire-not-delete would sit on this path; W21.9
consumables — mice, headsets — have no unit to pick here at all.)

---

## The data model — every field that carries a request ↔ asset link

| Where | Field | Shape | Hardware / software | Read by |
|---|---|---|---|---|
| Ticket | `links: [{ type: 'asset', id }]` | many per ticket (seed max 1) | **both**, same type | ticket card `LinkedItems` `src/views/Workspace.jsx:3036-3101`; unit/license card `src/views/Assets.jsx:2194`; written only by the seed (`src/store/seed/service.js:38-43,455,489,581,731`), by `PrefilledTicketModal` prefill (`src/views/Workspace.jsx:4252`) and the renewal task builder (`src/views/Assets.jsx:2511`, `src/lib/renewals.js:246`) — **never by the portal (`src/views/Portal.jsx:1858`), the desk's New Ticket or New Service Request (`src/lib/servicerequest.js:162`, `src/views/Workspace.jsx:4312`), or any ticket edit** |
| Ticket | `answers[<fieldId>]` from a form field of `type: 'asset'` | one string id per field | both in principle; picker offers held hardware | printed raw in description (`src/views/Portal.jsx:444-453`) and the requester's card (`:5116-5122`) |
| Task | `links: [{ type: 'asset', id }]` | many | both | `src/views/Assets.jsx:2194` (seed: 0 of 53 tasks) |
| Change | `assetIds: string[]` (+ legacy `affectedAssetIds`) | many | units (picker lists the estate) | `src/views/Changes.jsx:1880-1968`; `src/views/Assets.jsx:2198` |
| Problem | — | — | — | no asset field |
| Form field | `type: 'asset'` | one | one picker for both | schema `src/store/schema.js:119`; portal `src/views/Portal.jsx:4628-4639`; builder `src/views/Forms.jsx:86,1709` |
| Subform | `fulfils: { kind: 'hardware', modelId } \| { kind: 'software', licenceId }` | one | both, distinguished by `kind` | labels only (`src/views/Workspace.jsx:4085-4094`, `src/views/ServiceCatalog.jsx:372`, `src/views/Forms.jsx:1073`); schema `src/store/schema.js:109-114` |
| Service item | `assetModelId` | one | hardware | `src/views/ServiceCatalog.jsx` (mismatch warning with `fulfils` at `:1698`); schema `src/store/schema.js:189` |
| Help catalog item | `assetIds` | many | — | declared in schema `src/store/schema.js:41`; **0 of 227 items carry it** |
| Asset | `catalogItemIds` | many | both | "Catalog items it answers for" `src/views/Assets.jsx:2097-2135`; Catalog `src/views/Catalog.jsx:265,1309,1422` — the asset → help item direction, not asset → request |
| Asset | `assignedToId` (unit), `allocations[]` (license) | one holder / many seats | split by kind | person card, leaver list `src/lib/identity.js:195-215`; portal picker filter `src/views/Portal.jsx:4629` |
| Contract | `assetIds`, `licenseIds` | many | split by kind | renewals |

## Where the chain breaks

1. **The portal captures the device and throws the link away.** Six forms ask for an asset; the
   answer lands in `answers` as an id string and `links` is written empty (`src/views/Portal.jsx:1858`).
   Every downstream reader (ticket Linked items, the unit's Work block, search, the person card) reads
   `links`. Evidence: shots 05, 08, 15. Matters for internal service now; for external CS the moment a
   customer form asks for a device; for training, a course on triage would teach a link the product
   does not make.
2. **The device is shown as a raw id.** "Which machine? ast-lt-0138" on the requester's card and the
   agent's description (`src/views/Portal.jsx:444-453,5116-5122`). Shots 06, 07b, 24. All three products.
3. **The picker labels every device "undefined".** The label is `${x.name} · ${x.assetTag}`
   (`src/views/Portal.jsx:4636`) and no asset has a `name` (count: 0 of 46 units, 0 of 15 licenses).
   Shot 04; `capture-facts.json`. All three.
4. **The picker offers lost and in-transit units**, filtering only on `assignedToId`
   (`src/views/Portal.jsx:4629`): Sarah is offered NW-LT-0138, recorded stolen. Shot 04, 15. Internal and
   external alike.
5. **The "License or contract" field cannot offer a license usefully.** "Mine" is hardware assigned to
   the requester; licenses have no `assignedToId`, so on **Renew a software license** (7 help items)
   Sarah is offered her two laptops under the hint "Devices currently assigned to you."; David, who
   holds nothing, falls through to the first 40 company assets — 38 units and two licenses shown as a
   bare "undefined" (`src/views/Portal.jsx:4629-4636`). Shots 25b, 25c; `capture-facts.json`.
6. **An agent cannot attach, change or remove an asset on a ticket.** Linked items offers only
   **Create a linked task** (`src/views/Workspace.jsx:3861`); changes have **Add an asset**
   (`src/views/Changes.jsx:1925`). Shots 08, 34. All three (an external CS desk most of all).
7. **Fulfilment does not touch the estate.** `fulfils` (10 forms, 8 service items) is a label; no code
   checks out a unit, creates one, or allocates a seat from a request. Shots 18–20, 22–25. Internal;
   external if a provider ships kit to customers.
8. **The desk's own New Service Request skips the item's form**, so its asset questions (e.g. "Machine
   being replaced") are never asked on that route (`src/views/Workspace.jsx:3977-4010`). Shot 27.
9. **A new request's approval is not on its ticket's Linked items**, though the approval names the
   ticket ("What this decides — Ticket · TKT-4825", shot 36-…vk). The seeded TKT-4814 does list its
   approval there (shot 12) because the seed writes that link by hand; the portal writes `links: []`.
   Shots 20, 24, 36-*. (Included because the AC names the approval in the chain.)
10. **No route from an asset to a new ticket about it** — no control on the unit or license card.
    Shots 10, 11, 15.
11. **Search and filters do not follow the link.** Desk search and global search do not match a
    ticket by its linked asset's tag or license name; no asset filter on the desk
    (`src/views/Workspace.jsx:930`, `src/lib/search.js:251-258`). Shots 30, 30b, 31, 32.
12. **No external form asks for an asset** though 8 customer-owned units exist. Shot 29. External CS.
13. **Problems cannot name an asset**; a known error about a laptop model reaches the unit only
    through a ticket's links. Seed keys in `count-output.txt`.
14. **The requester's existing holdings are not consulted**: Sarah can request an Adobe seat she
    already has (her seat is on the license card, shot 25). Shots 21, 25.

## Counts (from the seed — `count-output.txt`)

- Assets: 61 — 46 hardware, 15 software. 19 units are assigned to a person; all 15 licenses have allocations.
- Tickets: 23 (12 internal, 11 external). **4 carry an asset link** — TKT-4813 → NW-LT-0171 (hardware),
  TKT-4814 → Figma, TKT-4817 → Creative Cloud, TKT-4822 → Sales Cloud (software); all internal; at
  most 1 asset link per ticket. **0 tickets** hold an asset id in their answers.
- **Assets with at least one ticket: 4** (1 unit, 3 licenses). With any ticket, task or change: 14
  (CHG-1048 names 11 units). Tasks with an asset link: 0 of 53. Problems with an asset field: 0 of 5.
- Forms (subforms) with an asset field: **6 of 40**, all internal — Laptop repair or replacement
  ("Which machine?"), Return equipment, Renew a software license, Order a laptop ("Machine being
  replaced", shown only when ticked), Request an Adobe seat, Request VPN access.
- **Help-catalog items whose form asks for an asset: 34 of 227**, all internal. Help items carrying
  `assetIds`: 0. **Service items whose form asks for an asset: 3 of 23** (New laptop, Adobe Creative
  Cloud seat, VPN access). Forms declaring `fulfils`: 10 (4 hardware, 6 software); service items whose
  form declares it: 8; service items with `assetModelId`: 4.
- Assets carrying `catalogItemIds`: 61 of 61. Assets by company: Northwind 53, Lumen 3, Halcyon 3, Parkway 2.

## What I could not verify

- The open dropdown itself is not photographed (a native select draws outside the page); its
  contents are read from the page into `capture-facts.json`.
- The records each run wrote were read back from the store's saved copy in the browser
  (`capture-facts.json` → `records`), not from an export; the approvals were matched by the ticket id
  appearing in them (they carry `targetType`/`targetId`), and the approval card confirms the target.
- The "Return equipment" and "Request VPN access" forms were not opened; their asset fields are
  read from the seed (`src/store/seed/forms.js:275`, `src/store/seed/servicecatalog.js:977`).
- Approving and completing a request end to end (to prove nothing changes on the estate) was not
  walked; the claim rests on there being no code that writes `assignedToId`/`allocations` from a ticket.
- Multi-company mode (`?mc=1`) was not walked; it changes which assets search and the picker can see.
- The Technology and Onboarding portals were not walked; the forms with asset fields are listed from
  the seed, not from each portal's screens.