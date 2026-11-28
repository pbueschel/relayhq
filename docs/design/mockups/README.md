# Mockups — the 166 screens the 48 journeys walk through

*2026-08-25. Built for W13.1 and the journey walkthroughs.* **Superseded on these points — noted 2026-11-28; the fragments stand as the record of 2026-08-25.** (1) These fragments were drawn on 2026-08-25 and are not generated from the app; nothing in this directory has changed since commit `8b0b0a6` of that day, which redrew the record screens as pop-up cards. They therefore predate the navigation rule and the module map of 2026-11-27 (`docs/design/2026-11-27-navigation-audit.md` §7) and were not redrawn for them. (2) *The class tier*, which `catalog.html` draws (a "Classes" count and a "New class" action — `grep`, 2026-11-28): the class tier was withdrawn on 2026-11-27 with `plan.md` W12.1 — Products & Services stays Category › Sub-category › Item (`docs/decisions.md` 2026-11-28; `docs/design/2026-11-27-navigation-audit.md` §6 R6; `plan.md` W16.6). The HTML fragments themselves are not marked.

## What this is

The 48 user journeys in `docs/design/journeys/` take **370 steps**, and those steps land on
**166 distinct screens**. This directory holds every one of them, rendered as HTML fragments in
RelayHQ's own design language, against real seeded records.

They exist because a journey step citing a spec is not something Phil can review. A drawn screen is.

| File | Screens |
|---|---|
| `kit.css` | **The design system, as plain CSS.** Everything composes from it. |
| `portal-a.html` · `portal-b.html` | 35 |
| `library-a.html` · `library-b.html` | 31 |
| `workspace.html` | 21 |
| `assets.html` | 21 |
| `catalog.html` | 15 |
| `projects.html` | 12 |
| `config.html` · `itil.html` | 20 |
| `ships.html` | 11 |

Each fragment is marked `<!-- Sxxx -->` and is a self-contained `<div class="rq" data-screen="Sxxx">`.
`docs/design/journeys/` steps map to these ids; the mapping is regenerable from the `SCREEN` lines.

## Why one kit, and why that mattered twice

Eleven agents rendered these in parallel. Rather than let each invent a look, they all composed from
`kit.css` using **classes, never inline colour**. That decision paid off twice in one evening:

1. Phil asked for softer row separators. One token changed; all 166 screens followed.
2. Phil noticed the set read as wireframes rather than as RelayHQ. The four things that carry the
   product's visual language — the two-colour module gradients (`GRADIENT` in `src/ds/tokens.js`),
   `headWash()` behind band 1, `TINT` on the active row, and lucide iconography — were added to the
   kit in one pass. Only the icons needed a markup change; the rest was CSS.

**Keep that property.** A change to how RelayHQ looks belongs in `kit.css`, not in 166 fragments.

## What is faithful, and what is not

**Faithful:** the stone neutral ramp, the real 91-entry entity hue map, the two-band header with the
view control centred, pane widths, the contained portal card, and every id, name, count and price —
all read out of `src/store/seed/`.

**Not faithful:** these render at roughly 880×560 with a 13px base, so they are denser than the real
1440px app — the proportions are right, the scale is not. And the glyph set is 17 lucide paths mapped
by module rather than the exact per-record icon the app picks.

## The honest bits

The agents drew what the seed says, not what a journey claimed, and flagged the difference — e.g.
Sign-in & passwords holds **8** items, not the 6 one journey reported.

Where a step exists to show a defect, the defect is drawn: the portal receipt still offers
"Open it in the agent workspace" (a hole from an unauthenticated portal into the internal desk), and
the blue "No request form attached" banner is rendered verbatim on the dead-end screen. Those look
wrong because they are wrong.

One genuine seed conflict surfaced and is **not** fixed here: JB4 step 6 places Beatriz Salas
(Parkway) on TKT-4805, but that ticket carries `contactId: con-5` — Mei Tanaka, Halcyon — and its
comment names Owen, who is also Halcyon. Drawn as seeded; the journey text is what needs correcting.
