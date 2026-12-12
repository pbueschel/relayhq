/**
 * The look of a portal's home page (W17.10.3, approved by Phil 2026-12-11).
 *
 * Three optional fields on a portal record (`forms`, kind `portalform`):
 *
 *   homeBackground  'wash' (default — the purple-to-amber backdrop, as before),
 *                   'plain' (no backdrop: the page color), or
 *                   'tint' (the brand hue's soft fill fading downward, no glow).
 *   brandHue        null (default) or one of PORTAL_HUES. Colors the portal's
 *                   brand mark in its header and footer, the slideshow's current
 *                   mark, and the 'tint' wash. Never the doors, record kinds or
 *                   buttons — those keep their entity colors.
 *   showSubhead     false when absent: the supporting line under the headline
 *                   is not printed (Phil, 2026-12-11). True prints it.
 *
 * W17.10.10 adds two pictures, stored on the record as data URLs:
 *   homeImage       the hero's picture when homeBackground is 'image'. A portal
 *                   set to 'image' with no picture draws the default wash.
 *   brandLogo       a logo drawn inside the brand tile, on its brand color.
 *
 * The palette and the allowed values live here only; Portal.jsx, the portal card
 * and Configuration › Portals all read them through `portalLook(form)`.
 */
import { ACCENTS } from '../ds/accents.js';
import { FLAT } from '../ds/tokens.js';

export const HOME_BACKGROUNDS = [
  { value: 'wash', label: 'Default wash', hint: 'Purple to amber' },
  { value: 'plain', label: 'Plain', hint: 'The page color' },
  { value: 'tint', label: 'Color wash', hint: 'The brand color' },
  { value: 'image', label: 'Picture', hint: 'One you upload' },
];
export const DEFAULT_BACKGROUND = 'wash';

/** The fixed palette: eight hues that already exist in src/ds/accents.js. */
export const PORTAL_HUES = ['blue', 'teal', 'emerald', 'amber', 'orange', 'rose', 'purple', 'slate'];
export const HUE_LABEL = {
  blue: 'Blue', teal: 'Teal', emerald: 'Emerald', amber: 'Amber',
  orange: 'Orange', rose: 'Rose', purple: 'Purple', slate: 'Slate',
};
/** With 'tint' and no brand hue, the wash is purple — the default brand's first hue. */
export const TINT_FALLBACK = 'purple';

const BACKGROUND_LABEL = Object.fromEntries(HOME_BACKGROUNDS.map(b => [b.value, b.label]));

/** The solid fill of a palette hue — the same shade FLAT uses for the default brand. */
export function hueFill(hue) {
  return ACCENTS[hue]?.solid.light || FLAT.brand;
}

/** A portal's look, every field resolved to a value Portal.jsx can draw. */
export function portalLook(form) {
  const image = typeof form?.homeImage === 'string' && form.homeImage ? form.homeImage : null;
  const logo = typeof form?.brandLogo === 'string' && form.brandLogo ? form.brandLogo : null;
  const chosen = HOME_BACKGROUNDS.some(b => b.value === form?.homeBackground)
    ? form.homeBackground : DEFAULT_BACKGROUND;
  /* 'image' with nothing uploaded is the default wash, not an empty hero. */
  const background = chosen === 'image' && !image ? DEFAULT_BACKGROUND : chosen;
  const brandHue = PORTAL_HUES.includes(form?.brandHue) ? form.brandHue : null;
  const showSubhead = form?.showSubhead === true;
  return {
    background,
    chosen,
    image,
    logo,
    brandHue,
    showSubhead,
    tintHue: brandHue || TINT_FALLBACK,
    brandFill: brandHue ? hueFill(brandHue) : FLAT.brand,
    backgroundLabel: chosen === 'image' && !image ? 'Picture not uploaded — default wash' : BACKGROUND_LABEL[background],
    brandLabel: brandHue ? HUE_LABEL[brandHue] : 'Default color',
    subheadLabel: showSubhead ? 'supporting line shown' : 'supporting line hidden',
  };
}

/** "Default wash · Default color · supporting line hidden" — Configuration › Portals reads this. */
export function lookSummary(form) {
  const l = portalLook(form);
  return [l.backgroundLabel, l.brandLabel, l.subheadLabel].join(' · ');
}
