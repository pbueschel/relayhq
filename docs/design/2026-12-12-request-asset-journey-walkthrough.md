# A request and the device or license it is about — walkthrough wording (2026-12-12)

*The lead's wording for the private walkthrough page (W21.5). Facts come from
`docs/design/2026-12-12-request-asset-journey-findings.md` (branch `w21/journey`); pictures are
named by their file in the fact-finding agent's `shots/` folder and W21.10's `shots/` folder. The
page builder sets this out; it does not rewrite it. Response items: `F1`, `R1`–`R7`, each
approve / change / not now with a note, stored in `responses`; the free-text list at the end is
stored in `changes`. American English.*

---

## Title

**A request and the device or license it is about**
How it works today, what is being fixed, and seven decisions for you

## The short answer

You asked to be walked through how a service request is tied to hardware and software. I walked
three requests through the product as it stands on the demo today, and the honest answer is: **the
link exists, and it works well when it is there — but the portal never makes it.**

- Six of the portal's forms ask which device or license a request is about ("Which machine?" on
  the repair form). The answer is kept as text inside the request and the link is thrown away.
- So the agent's ticket says "Nothing is linked to this ticket yet," the laptop's own card does not
  know a request was raised about it, and search cannot find the request from the laptop's tag.
- The only tickets in the demo that show a linked laptop or license are four that were linked by
  hand in the demo data.

One fix is already being built, because it needs no decision from you: the portal keeps the link.
Everything past that is a design choice, and those are the seven questions at the end.

---

## Journey 1 — "My laptop screen is flickering"

*An employee reports a fault on a device they hold. This is the journey that should work best, and
it is where the break shows most clearly.*

**Step 1 — Sarah opens the Employee Help Center.**
Picture: `01-portal-home-employee.png`

**Step 2 — She finds her problem.** Get Help → Devices & Hardware → Laptops & desktops →
"Laptop screen flickering or black." The item shows its answer and the form "Laptop repair or
replacement."
Picture: `02-portal-item-laptop-screen.png`

**Step 3 — The form asks "Which machine?"** It offers the two laptops recorded as hers.
Picture: `03-portal-form-which-machine.png`

> **Broken today.** Both choices read "undefined · NW-LT-0138" and "undefined · NW-LT-0190." The
> form is looking for a name the laptops do not have. *(Being fixed — see "Being fixed now.")*

**Step 4 — She picks one, fills in the rest and presses "Book a repair."**
Picture: `04-portal-form-filled.png`

**Step 5 — She gets a receipt: TKT-4824, routed to IT Support.**
Picture: `05-portal-receipt.png`
*What was written:* one ticket, with Sarah as the requester, the form she filled in, and her
answers. **No link to the laptop.** Nothing is written on the laptop's record.

**Step 6 — She opens her request under "My requests."**
Picture: `06-portal-my-request-card.png`

> **Broken today.** Her own request reads "Which machine? ast-lt-0138" — the product's internal
> id, not the laptop's name or tag. *(Being fixed.)*

**Step 7 — The agent opens TKT-4824 on the desk.** The description repeats the same internal id.
Pictures: `07-desk-new-ticket-card-top.png`, `07b-desk-new-ticket-description.png`

**Step 8 — Linked items: "Nothing is linked to this ticket yet."** The only thing the agent can do
there is create a linked task. There is no way to attach the laptop by hand.
Picture: `08-desk-new-ticket-linked-items.png`

**Step 9 — The laptop's own card knows nothing about it.** NW-LT-0138 has no "Work about this
record" section, because that section reads links and none was written.
Picture: `15-asset-card-sarah-laptop-no-ticket.png`

### What it looks like when the link is there

One ticket in the demo data, TKT-4813, was linked to Tom's MacBook by hand. This is the journey the
product is built to give:

**The ticket names the laptop.** Linked items shows "NW-LT-0171 · Apple MacBook Pro 14″ (M3 Pro) ·
Hardware · Deployed," beside the problem and the change that came out of it.
Picture: `09-desk-tkt4813-linked-hardware.png`

**One press opens the laptop's card over the desk** — who holds it, who manages it, its contract
and warranty — with a way back to the ticket.
Picture: `10-desk-asset-card-over-ticket.png`

**The laptop's card lists the work about it:** "1 ticket · 1 change," each one press away.
Picture: `11-asset-card-work-about-this-record.png`

**Software works the same way.** TKT-4814 is linked to the Figma license; the license's card lists
that ticket.
Pictures: `12-desk-tkt4814-linked-software.png`, `13-license-card-figma-work.png`

---

## Journey 2 — "I need an Adobe seat"

*An employee asks for software.*

**Step 1 — Sarah opens Service Catalog → Software & Licenses → "Adobe Creative Cloud seat."** The
form asks which applications, what she is producing, the cost, and "Machine it will be activated
on."
Picture: `21-portal-adobe-seat-form.png`

> **Missing today.** Sarah already holds an Adobe seat. Nothing on the form says so.

**Step 2 — She presses "Request seat" and gets TKT-4826:** routed to Procurement, waiting on
approval from David Wong (spend over $500).
Picture: `22-portal-adobe-receipt.png`
*What was written:* a ticket and an approval that points at the ticket. **No link to the Adobe
license, and none to the machine she named.**

**Step 3 — The agent opens the ticket.** The description ends "Machine it will be activated on:
ast-lt-0190." Linked items is empty.
Pictures: `23-desk-adobe-request-card.png`, `24-desk-adobe-request-linked.png`

**Step 4 — The Adobe license's card does not show the request.** It lists only the renewal ticket
from the demo data. Its seat list already shows "Sarah Johnson — 1 seat." Seats are given by hand
on this card, and nothing ties a seat to the request that asked for it.
Picture: `25-license-card-adobe-after-request.png`

> **Missing today.** Approving and closing this request changes nothing on the license. Someone has
> to remember to give the seat.

---

## Journey 3 — "I need a new laptop"

*An employee asks for hardware.*

**Step 1 — Sarah opens Service Catalog → Hardware → "New laptop":** $1,749, needs approval over
$500, fulfilled by IT Support. She presses "Request this."
Picture: `16-portal-service-new-laptop.png`

**Step 2 — The form "Order a laptop"** asks which build, when it is needed, where to deliver, and
whether it replaces a machine she has.
Picture: `17-portal-order-laptop-form.png`

**Step 3 — Receipt: TKT-4825, waiting on David Wong's approval, available in 5 days.**
Picture: `18-portal-laptop-receipt.png`
*What was written:* a ticket and an approval. **Nothing ties the request to a laptop model or to a
unit in stock.**

**Step 4 — The agent's ticket.** Linked items is empty; the approval that is holding the request is
not listed there either.
Pictures: `19-desk-laptop-request-card.png`, `20-desk-laptop-request-linked.png`

**Step 5 — David's approval names the ticket** ("What this decides — Ticket · TKT-4825") and why
it exists ("Spend over $500"). Nothing on it names a laptop.
Picture: `36-approval-card-apr-mxldvetb2y6vk.png`

> **Missing today.** There is no fulfilment step. Two Latitude 7440s sit in stock (NW-LT-0185 and
> NW-LT-0186), and after this request they are still in stock with no holder: checking a laptop
> out is done on the laptop's own card, to a person, with no mention of the request. The catalog
> does record that this service "provisions Dell Latitude 7440," but today that is only a label.

---

## Being fixed now — no decision needed, but you approve the result

Three of the breaks above are plain defects. They are being fixed on their own branch and are not
on the demo until you have seen this page.

1. **The portal keeps the link.** When a form asks which device or license a request is about, the
   ticket is linked to it — the same link the product already reads everywhere.
2. **A device is named, never shown as an id.** Its model and tag, the way the rest of the
   product names it, not "ast-lt-0138."
3. **The picker names each device.** No more "undefined."

With that one fix, Journey 1 works end to end:

| | Today | After the fix |
|---|---|---|
| The form's device picker | `03-portal-form-which-machine.png` | `after-picker.png` |
| Sarah's own request | `06-portal-my-request-card.png` | `after-request-card.png` |
| The agent's ticket, Linked items | `08-desk-new-ticket-linked-items.png` | `after-ticket-linked.png` |
| The laptop's card | `15-asset-card-sarah-laptop-no-ticket.png` | `after-asset-work.png` |
| The Adobe request, Linked items | `24-desk-adobe-request-linked.png` | `after-adobe-ticket-linked.png` |

The Adobe request is now linked to the machine Sarah named on the form. It is still not linked to
the Adobe license itself: the form never asks which license, and tying a request to the seat it
hands out is decision R4 below. (The ticket numbers differ between the two columns because the
pictures come from two separate walks of the same journey.)

### F1 — Put this fix on the demo

**Recommendation: approve.** It changes nothing about how any screen is laid out; it makes the
existing "Which machine?" answer do what it always appeared to do.

---

## Seven decisions

Each is a gap the walk found that the fix above does not close. My recommendation is first in
each.

### R1 — An agent can attach a device or license to any ticket

*Today:* an agent can add an asset to a change, but not to a ticket. A request that came in by
email or phone, or through a form that did not ask, can never be tied to anything.
Picture: `08-desk-new-ticket-linked-items.png` (ticket: only "Create a linked task") beside
`34-change-card-add-an-asset.png` (change: "Add an asset").

**Recommendation:** "Link an asset" beside "Create a linked task" on the ticket. It searches
hardware and software together, offers what the requester holds first, allows more than one, and
each link can be removed. Adding or removing writes a line in the ticket's history. Problems get
the same control; today a problem cannot name a device at all.

### R2 — Raise a ticket from a device's or license's own card

*Today:* a unit's card offers Check in (or Check out, for a unit in stock) and Delete. If you are looking at a laptop and
want to open a ticket about it, you leave, start a ticket and describe the laptop in words.
Picture: `10-desk-asset-card-over-ticket.png`

**Recommendation:** "Raise a ticket about this" on the unit's and the license's card. The new
ticket opens with the asset already linked and the person who holds it as the requester, both
changeable before saving.

### R3 — Which devices and licenses the form offers

*Today:* the picker offers every unit recorded against the requester, whatever its state — Sarah
is offered a laptop recorded as stolen. And a field that asks for a *license* ("Renew a software
license," used by seven help items) offers Sarah her two laptops under the hint "Devices currently
assigned to you," because the picker only knows about hardware held by a person. David, who holds
no device, is offered the company's first forty assets instead: thirty-eight units and two
licenses.
Pictures: `04-portal-form-filled.png`, `25b-portal-license-field-sarah.png`,
`25c-portal-license-field-david.png`

**Recommendation:**
- Keep offering everything the person holds, and **show each one's state** beside it ("Lost,"
  "In transit"). A lost laptop is exactly what someone may need to report; hiding it would be
  worse than labeling it.
- The person who builds the form says what the question is asking for: **hardware, software, or
  either.** A software question offers the licenses the person has a seat on.
- Every picker ends with **"It's not listed,"** which lets the request through without a link
  rather than forcing a wrong choice.

### R4 — Fulfilling a request assigns the laptop or the seat

*Today:* nothing. The catalog knows which model or license a service provides, but closing the
request changes nothing in Assets. This is the largest gap, and the one that turns "tied to" from a
reference into a record of what was actually handed over.
Pictures: `20-desk-laptop-request-linked.png`, `25-license-card-adobe-after-request.png`

**Recommendation:**
- A hardware request's ticket carries a step, **"Assign a unit."** It offers units of the requested
  model that are in stock; choosing one checks it out to the requester, links it to the ticket and
  writes the handover in the unit's chain of custody.
- A software request's ticket carries **"Give a seat."** It allocates a seat on that license to the
  requester and links the license. When no seat is free it says so and offers to raise the
  purchase.
- The step appears once the approval is granted, not before.
- Resolving the ticket without doing it is allowed, but the card says "No unit assigned" or "No
  seat given" and asks for a reason. It warns; it does not block.
- On the way in, the form tells a requester when they **already hold** what they are asking for
  ("You already have an Adobe Creative Cloud seat") and lets them continue.

### R5 — The approval shows on the ticket

*Today:* the approval points at the ticket, but a new request's Linked items does not list it. The
agent sees "Nothing is linked" on a request that is in fact waiting on a manager. One ticket in the
demo data, TKT-4814, does show its approval there — like the linked laptops, because the demo data
links it by hand.
Pictures: `20-desk-laptop-request-linked.png` (a new request), `12-desk-tkt4814-linked-software.png`
(the demo ticket, with its approval listed)

**Recommendation:** the approval appears under Linked items with who it is waiting on and its
state, and opens as a card over the ticket.

### R6 — Search follows the link

*Today:* typing a laptop's tag on the desk finds nothing ("0 of 125 shown"), and the search at the
top of the product finds the laptop but not the ticket linked to it. A ticket is found only when
its own title happens to contain the word.
Pictures: `30-desk-search-asset-tag.png`, `31-global-search-asset-tag.png`

**Recommendation:** a tag, serial number or license name finds the tickets linked to that asset,
on the desk and in the top search. No separate "filter by asset" on the desk: the asset's own card
already is that list.

### R7 — The agent's "New Service Request" asks the same questions as the portal

*Today:* when an agent raises a service request on someone's behalf, the product asks for service,
person, quantity, priority and a note. The service's own form — including "Machine being replaced"
— is never shown, so a request raised by the desk carries less than one raised by the employee.
Picture: `27-desk-new-service-request-modal.png`

**Recommendation:** the agent's dialog shows the service's own form, the same one the portal
shows, so both routes write the same request.

---

## Not asked here, and why

- **Customer contacts.** No customer-facing form asks which device a request is about, although
  the demo holds eight customer-owned units, and the picker would already limit a customer to
  their own company's equipment. Whether a customer can see their company's equipment at all is
  one of the round-six questions, so this waits for that answer.
- **Returning equipment and leavers.** "Return equipment" asks which unit and, like the forms
  above, will keep the link once the fix lands — but it still does not check the unit back in.
  That belongs with retiring hardware (your note on A3) and is planned there.
- **Mice, keyboards, headsets.** A request for one has no unit to point at. That is the
  consumables question from your A1 note, coming on the next questions page.

## Your changes

*(Free-text list, as on every questions page.)*

## Where these facts come from

Walked in the product as merged and pushed on 2026-12-12 (`1762b25`), as the demo's own people —
Sarah Johnson, Tom Alvarez, David Wong, Alex Rivera. The three requests were raised through the
portal's own screens. Counts from the demo data: 61 assets (46 hardware, 15 software); 23 tickets,
of which 4 carry an asset link, all written by hand in the demo data; 6 of 40 forms ask for an
asset, reached from 34 of 227 help items and 3 of 23 services; none of the 6 is customer-facing.
Not walked: approving and completing a request to the end (the claim that nothing changes in
Assets rests on reading the code); the multi-company switch; the Technology and Onboarding
portals.
