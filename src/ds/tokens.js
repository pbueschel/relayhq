// RelayHQ design tokens.
//
// This file is the single source of truth for surface, text, border and entity
// colour. It is a direct extraction of the visual language already established in
// the v1 prototype — not a redesign. If a value here differs from v1 it is because
// v1 had two spellings of the same intent and this file picked one.
//
// THE RULE: no component hardcodes a grey, and no component builds a colour class
// by interpolation. Surfaces come from `theme()`, accents come from `accents.js`.

import { Flame, AlertTriangle } from 'lucide-react';
import { ACCENTS, ACCENT_HUES, accent, accentSet } from './accents.js';
import { BurstGlyph, BangGlyph, UnderWayGlyph } from './glyphs.jsx';

export { ACCENTS, ACCENT_HUES, accent, accentSet };

/* ------------------------------------------------------------------ *
 * Surfaces
 * ------------------------------------------------------------------ */

const LIGHT = {
  // page + chrome
  bg: 'bg-stone-50',
  bgSidebar: 'bg-white',
  bgCard: 'bg-white',
  bgInput: 'bg-white',
  bgSubtle: 'bg-stone-100',
  bgHover: 'hover:bg-stone-100',
  bgActive: 'bg-stone-100',

  /* CONTROLS (W22.1, Phil 2026-12-28). Two surfaces, and depth instead of a 1px outline:
   *   RAISED — a thing you press. `press` is the whole recipe for a button; `raised` is the
   *            surface alone, for a box that holds buttons (a filter with its clear, a toolbar)
   *            and for the active segment.
   *   WELL   — a thing you type in, or the track a segmented set sits in. `field` is the well
   *            with its hover, for an input; its focus is the accent's `ring`.
   * `drop` is the dashed target for a real file pick. `segment` is a segment at rest.
   * `focus` is the keyboard outline on anything pressed. A border WIDTH is the caller's; these
   * set its colour. Always pair with `border` where the control must not change size. */
  raised: 'bg-white border-transparent shadow-raised',
  press: 'bg-white border-transparent shadow-raised hover:bg-stone-50 hover:shadow-raised-hover focus-visible:outline-2 focus-visible:outline-purple-600',
  well: 'bg-stone-200/80 border-transparent',
  field: 'bg-stone-200/80 border-transparent hover:bg-stone-200 placeholder:text-stone-600/85',
  placeholder: 'placeholder:text-stone-600/85',   // an input with no surface of its own, inside a well
  segment: 'hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-purple-600',
  drop: 'border-[1.5px] border-dashed border-stone-400 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-purple-600',
  focus: 'focus-visible:outline-2 focus-visible:outline-purple-600',

  // text
  text: 'text-stone-900',
  textSecondary: 'text-stone-600',
  textMuted: 'text-stone-500',
  textInverse: 'text-white',

  // lines
  border: 'border-stone-200',
  borderLight: 'border-stone-300',
  divide: 'divide-stone-200',
  /* Row separators sit SOFTER than the container that holds them: the card keeps
   * its edge, the rows inside it barely whisper. Always pair `divide-y` with one
   * of the divide-* tokens and NEVER with a border-* one — Tailwind v4's preflight
   * is `border: 0 solid` with no colour, and `divide-y` sets width and style only,
   * so a border-* class on the parent leaves the divider at `currentColor` and it
   * renders in the TEXT colour. 22 call sites shipped that way until 2026-08-25.
   * `test/smoke.js` now fails the build if it happens again. */
  divideSoft: 'divide-stone-200/60',
  rule: 'bg-stone-300',            // a drawn divider line
  ringOnBg: 'border-white',       // avatar/badge ring that matches the page behind it

  // floating chrome that sits above the page (collapse handles, popovers)
  floatBg: 'bg-white',
  floatBorder: 'border-stone-200',
  trackOff: 'bg-stone-300',        // switch track, unchecked

  // overlays
  modal: 'bg-white',
  overlay: 'bg-black/50',

  // end-user portal surfaces (deliberately softer than the admin app)
  portalBg: 'bg-gradient-to-br from-stone-100/95 via-purple-100/80 to-stone-100/95 backdrop-blur-xl',
  portalCard: 'bg-white border-stone-200 hover:bg-stone-50',
  portalInput: 'bg-white border-stone-300',
  /* W17.10.10: laid over a portal's uploaded hero picture so the headline and the
   * search bar keep their contrast, and fading into the page at the bottom. */
  heroScrim: 'bg-gradient-to-b from-stone-50/75 via-stone-50/65 to-stone-50',

  // canvas (automation workspace)
  canvasBg: 'bg-stone-100',
  canvasGrid: '#d4d4d8',
  canvasEdge: '#a1a1aa',
};

/* DARK — re-based on VS Code's default dark theme (W17.10.14, 2026-12-11).
 *
 * Phil, 12-11: "the dark theme … is nearly black; we should look to VS Code for
 * their standard dark color palette." The neutrals below are the night ramp
 * declared once in src/index.css (`@theme`); nothing else names them.
 *
 * Source, read 2026-12-11 at microsoft/vscode commit
 * b761d86e2cfb74b72d397567fe525000887c1e76 (github.com/microsoft/vscode):
 *   extensions/theme-defaults/themes/dark_vs.json (dark_plus.json includes it)
 *     editor.background #1E1E1E · editor.foreground #D4D4D4 · menu.background #252526
 *     menu.border / menu.separatorBackground #454545 · input.placeholderForeground #A6A6A6
 *     tab.inactiveForeground #A6A6A6 · sideBarTitle.foreground #BBBBBB
 *   src/vs/workbench/common/theme.ts
 *     sideBar.background #252526 · activityBar.background #333333
 *   src/vs/platform/theme/common/colors/editorColors.ts   editorWidget.background #252526
 *   src/vs/platform/theme/common/colors/listColors.ts     list.hoverBackground #2A2D2E
 *   src/vs/platform/theme/common/colors/inputColors.ts    input.background / dropdown.background #3C3C3C
 *   src/vs/platform/theme/common/colors/baseColors.ts     foreground #CCCCCC
 *   src/vs/editor/common/core/editorColorRegistry.ts      editorLineNumber.foreground #858585
 *   NOT in those sources: #2D2D30 (raised surface). It is Visual Studio's, not
 *   VS Code's — kept from the brief because it sits between card and input.
 *   Note: dark_vs.json at this commit sets widget.border #303031, not #454545;
 *   #454545 here is the menu border.
 *
 * Adjusted from the brief's mapping, by test/contrast.js (WCAG 4.5:1):
 *   textMuted #858585 → #A6A6A6 (fails 2.99:1 on the input, 4.15:1 on a card).
 *   textSecondary #CCCCCC → #BBBBBB (#CCCCCC is not visibly distinct from #D4D4D4).
 */
const DARK = {
  bg: 'bg-night-950',
  bgSidebar: 'bg-night-900',
  bgCard: 'bg-night-900',
  bgInput: 'bg-night-600',
  bgSubtle: 'bg-night-800',
  bgHover: 'hover:bg-night-850',
  bgActive: 'bg-night-850',

  /* Controls — see LIGHT. Raised is the lightest neutral a control takes at night and the well
   * sits a step above the card with a hairline round it, so it reads on every surface. */
  raised: 'bg-night-600 border-transparent shadow-raised-night',
  press: 'bg-night-600 border-transparent shadow-raised-night hover:bg-night-500 focus-visible:outline-2 focus-visible:outline-purple-400',
  well: 'bg-night-800 border-transparent shadow-well-night',
  field: 'bg-night-800 border-transparent shadow-well-night hover:bg-night-700 placeholder:text-night-300',
  placeholder: 'placeholder:text-night-300',
  segment: 'hover:bg-night-700 focus-visible:outline-2 focus-visible:outline-purple-400',
  drop: 'border-[1.5px] border-dashed border-night-400 hover:bg-night-850 focus-visible:outline-2 focus-visible:outline-purple-400',
  focus: 'focus-visible:outline-2 focus-visible:outline-purple-400',

  text: 'text-night-100',
  textSecondary: 'text-night-200',
  textMuted: 'text-night-300',
  textInverse: 'text-night-950',

  border: 'border-night-700',
  borderLight: 'border-night-500',
  divide: 'divide-night-700',
  divideSoft: 'divide-night-700',
  rule: 'bg-night-500',
  ringOnBg: 'border-night-950',

  floatBg: 'bg-night-800',
  floatBorder: 'border-night-500',
  trackOff: 'bg-night-500',

  modal: 'bg-night-900',
  overlay: 'bg-black/60',

  portalBg: 'bg-gradient-to-br from-night-950/95 via-purple-950/80 to-night-950/95 backdrop-blur-xl',
  portalCard: 'bg-night-900 border-night-700 hover:bg-night-850',
  portalInput: 'bg-night-600 border-night-500',
  heroScrim: 'bg-gradient-to-b from-night-950/70 via-night-950/60 to-night-950',

  canvasBg: 'bg-night-900',
  canvasGrid: '#454545',   // night-500 — a CSS variable, so the hex, not a class
  canvasEdge: '#858585',   // night-400
};

/** Resolve the surface token set for a mode. `t` throughout the app is this object. */
export function theme(dark) {
  return dark ? DARK : LIGHT;
}

/* ------------------------------------------------------------------ *
 * Entity colour language
 *
 * This is the load-bearing convention of the product: every entity type has
 * exactly one hue, used everywhere it appears — sidebar, list row rail, chip,
 * modal border, icon tile. A reader learns the colour once and it never lies.
 *
 * v1 established: ticket=rose, personal task=teal, project task/project=violet,
 * KB=blue, form/subform=purple, product=amber, subcategory=purple, item=emerald,
 * hardware=cyan, software=purple/pink, location=emerald.
 *
 * New in v2 (chosen to stay distinct from every hue already spoken for):
 *   problem=fuchsia, change=orange, approval=amber, automation=sky,
 *   release=indigo, software resolved to pink (its v1 gradient partner).
 * ------------------------------------------------------------------ */

export const ENTITIES = {
  // --- service management ---
  ticket:       { hue: 'rose',    label: 'Ticket',        icon: 'Inbox' },
  incident:     { hue: 'rose',    label: 'Incident',      icon: 'Inbox' },
  conversation: { hue: 'rose',    label: 'Conversation',  icon: 'MessageSquare' },
  problem:      { hue: 'fuchsia', label: 'Problem',       icon: 'AlertOctagon' },
  change:       { hue: 'orange',  label: 'Change',        icon: 'GitBranch' },
  release:      { hue: 'slate',   label: 'Release',       icon: 'Rocket' },
  approval:     { hue: 'amber',   label: 'Approval',      icon: 'Stamp' },

  // --- external customer service ---
  // RelayHQ serves an internal helpdesk AND a company supporting its own
  // customers. These are the records the external mode needs that the
  // internal mode gets from a corporate directory.
  contact:      { hue: 'green',   label: 'Contact',       icon: 'User' },
  organization: { hue: 'slate',   label: 'Organization',  icon: 'Building2' },

  // --- work management ---
  task:         { hue: 'teal',    label: 'Task',          icon: 'CheckSquare' },
  projectTask:  { hue: 'violet',  label: 'Project task',  icon: 'CheckSquare' },
  project:      { hue: 'violet',  label: 'Project',       icon: 'Briefcase' },
  milestone:    { hue: 'amber',   label: 'Milestone',     icon: 'Flag' },

  // --- catalog ---
  product:      { hue: 'amber',   label: 'Product',       icon: 'Folder' },
  subcategory:  { hue: 'purple',  label: 'Subcategory',   icon: 'Layers' },
  item:         { hue: 'emerald', label: 'Item',          icon: 'Circle' },

  // --- content + intake ---
  // Knowledge atoms are blue. This hue is deliberately reused by `lesson`
  // below: a lesson IS a knowledge atom, and the colour says so.
  article:      { hue: 'blue',    label: 'Article',       icon: 'BookOpen' },
  guide:        { hue: 'purple',  label: 'Guide',         icon: 'LayoutGrid' },
  form:         { hue: 'purple',  label: 'Form',          icon: 'FileText' },
  subform:      { hue: 'purple',  label: 'Request form',  icon: 'FileQuestion' },

  // --- learning ---
  // The whole learning domain is indigo, EXCEPT `lesson`, which stays blue
  // because a lesson is the same knowledge atom that serves the help centre.
  // The colour scheme is the product thesis made visible: author once, and
  // the atom keeps its identity wherever it is used.
  curriculum:   { hue: 'indigo',  label: 'Curriculum',    icon: 'GraduationCap' },
  course:       { hue: 'indigo',  label: 'Course',        icon: 'BookMarked' },
  courseModule: { hue: 'indigo',  label: 'Module',        icon: 'Layers' },
  lesson:       { hue: 'blue',    label: 'Lesson',        icon: 'BookOpen' },
  quiz:         { hue: 'amber',   label: 'Check',         icon: 'ListChecks' },
  enrollment:   { hue: 'indigo',  label: 'Enrollment',    icon: 'UserCheck' },
  certificate:  { hue: 'amber',   label: 'Certificate',   icon: 'Award' },

  // --- assets ---
  hardware:     { hue: 'cyan',    label: 'Hardware',      icon: 'Monitor' },
  software:     { hue: 'pink',    label: 'Software',      icon: 'Key' },
  location:     { hue: 'emerald', label: 'Location',      icon: 'MapPin' },
  contract:     { hue: 'lime',    label: 'Contract',      icon: 'FileSignature' },

  // --- rules + automation ---
  queue:        { hue: 'gray',    label: 'Queue',         icon: 'Inbox' },
  rule:         { hue: 'rose',    label: 'Business rule', icon: 'Filter' },
  automation:   { hue: 'sky',     label: 'Automation',    icon: 'Workflow' },
};

/** Hue for an entity kind, falling back to neutral. */
export function entityHue(kind) {
  return ENTITIES[kind]?.hue || 'gray';
}

/** Full accent class set for an entity kind in a mode. */
export function entityAccent(kind, dark) {
  return accentSet(entityHue(kind), dark);
}

/* ------------------------------------------------------------------ *
 * Status + priority
 *
 * Status hues are shared across ticket / task / change so a colour means the
 * same thing regardless of what record you are looking at.
 * ------------------------------------------------------------------ */

export const STATUS = {
  // generic work states
  todo:         { hue: 'gray',    label: 'To Do',        group: 'open' },
  open:         { hue: 'blue',    label: 'Open',         group: 'open' },
  new:          { hue: 'blue',    label: 'New',          group: 'open' },
  // `mark` replaces the dot on every pill that shows the status (W22.1): a dashed ring, so
  // work under way reads by shape as well as by colour.
  in_progress:  { hue: 'amber',   label: 'In Progress',  group: 'active', mark: UnderWayGlyph },
  blocked:      { hue: 'red',     label: 'Blocked',      group: 'active' },
  on_hold:      { hue: 'slate',   label: 'On Hold',      group: 'active' },
  pending:      { hue: 'amber',   label: 'Pending',      group: 'active' },
  review:       { hue: 'violet',  label: 'In Review',    group: 'active' },
  resolved:     { hue: 'emerald', label: 'Resolved',     group: 'done' },
  completed:    { hue: 'emerald', label: 'Completed',    group: 'done' },
  closed:       { hue: 'gray',    label: 'Closed',       group: 'closed' },
  cancelled:    { hue: 'gray',    label: 'Canceled',     group: 'closed' },

  // approval states
  awaiting:     { hue: 'amber',   label: 'Awaiting',     group: 'active' },
  approved:     { hue: 'emerald', label: 'Approved',     group: 'done' },
  rejected:     { hue: 'red',     label: 'Rejected',     group: 'closed' },
  skipped:      { hue: 'gray',    label: 'Skipped',      group: 'closed' },
  expired:      { hue: 'orange',  label: 'Expired',      group: 'closed' },

  // change states (ITIL-shaped)
  assess:       { hue: 'blue',    label: 'Assess',       group: 'open' },
  authorize:    { hue: 'amber',   label: 'Authorize',    group: 'active' },
  scheduled:    { hue: 'violet',  label: 'Scheduled',    group: 'active' },
  implement:    { hue: 'orange',  label: 'Implement',    group: 'active' },
  // `review` and `closed` reused above

  // problem states
  investigating:{ hue: 'amber',   label: 'Investigating', group: 'active' },
  known_error:  { hue: 'orange',  label: 'Known Error',   group: 'active' },

  // asset lifecycle
  in_stock:     { hue: 'blue',    label: 'In Stock',      group: 'open' },
  deployed:     { hue: 'emerald', label: 'Deployed',      group: 'active' },
  in_repair:    { hue: 'amber',   label: 'In Repair',     group: 'active' },
  in_transit:   { hue: 'violet',  label: 'In Transit',    group: 'active' },
  retired:      { hue: 'gray',    label: 'Retired',       group: 'closed' },
  lost:         { hue: 'red',     label: 'Lost / Stolen', group: 'closed' },

  // automation run states
  success:      { hue: 'emerald', label: 'Success',       group: 'done' },
  error:        { hue: 'red',     label: 'Error',         group: 'closed' },
  running:      { hue: 'sky',     label: 'Running',       group: 'active' },
  waiting:      { hue: 'amber',   label: 'Waiting',       group: 'active' },
  // finished with no error, but a step skipped a person who has left (W17.16);
  // decided by runStatusOf() in src/lib/runstatus.js
  skipped_some: { hue: 'amber',   label: 'Completed with skips', group: 'done' },

  // learning progress states
  not_started:  { hue: 'gray',    label: 'Not started',   group: 'open' },
  enrolled:     { hue: 'blue',    label: 'Enrolled',      group: 'open' },
  in_lesson:    { hue: 'amber',   label: 'In progress',   group: 'active', mark: UnderWayGlyph },
  passed:       { hue: 'emerald', label: 'Passed',        group: 'done' },
  failed:       { hue: 'red',     label: 'Failed',        group: 'closed' },
  certified:    { hue: 'amber',   label: 'Certified',     group: 'done' },
  overdue:      { hue: 'red',     label: 'Overdue',       group: 'active' },

  // publication states shared by knowledge, courses and forms
  draft:        { hue: 'gray',    label: 'Draft',         group: 'open' },
  published:    { hue: 'emerald', label: 'Published',     group: 'done' },
  archived:     { hue: 'slate',   label: 'Archived',      group: 'closed' },
};

/* SLA / CSAT — external customer service only. */
export const SLA_STATE = {
  ok:       { hue: 'emerald', label: 'Within target' },
  at_risk:  { hue: 'amber',   label: 'At risk' },
  breached: { hue: 'red',     label: 'Breached' },
  paused:   { hue: 'slate',   label: 'Paused' },
};

export const CSAT = {
  great: { hue: 'emerald', label: 'Great',    score: 5 },
  good:  { hue: 'lime',    label: 'Good',     score: 4 },
  ok:    { hue: 'amber',   label: 'OK',       score: 3 },
  bad:   { hue: 'orange',  label: 'Bad',      score: 2 },
  awful: { hue: 'red',     label: 'Awful',    score: 1 },
};

export function statusMeta(key) {
  return STATUS[key] || { hue: 'gray', label: String(key || 'Unknown'), group: 'open' };
}

/**
 * Priority carries its own MARK, on the map, so every surface draws the same
 * one. The four used to render an identical triangle in the filter tiles and an
 * identical flag on the rows, which made the control a colour-matching exercise
 * — the icon said "priority", never WHICH priority. Escalating shapes now do
 * the work the colour was doing alone: a burst, a flame, a warning triangle, a
 * bare exclamation.
 */
export const PRIORITY = {
  urgent: { hue: 'red',    label: 'Urgent', rank: 4, icon: BurstGlyph },
  high:   { hue: 'orange', label: 'High',   rank: 3, icon: Flame },
  medium: { hue: 'amber',  label: 'Medium', rank: 2, icon: AlertTriangle },
  low:    { hue: 'emerald', label: 'Low',   rank: 1, icon: BangGlyph },   // was gray; green→yellow→orange→red (D26)
};

export function priorityMeta(key) {
  return PRIORITY[key] || PRIORITY.medium;
}

/* ------------------------------------------------------------------ *
 * Density
 *
 * v1's standing preference: information density over whitespace. Padding, icon
 * sizes and card heights were tightened repeatedly. These constants freeze the
 * end state of that tightening so new surfaces start dense instead of drifting
 * back to roomy and needing another pass.
 * ------------------------------------------------------------------ */

export const DENSITY = {
  // vertical rhythm between sibling rows in a dense list
  rowGap: 'space-y-1.5',
  // standard interior padding for a card / panel
  cardPad: 'p-4',
  // a dense list row
  rowPad: 'px-3 py-2.5',
  // a section header inside a panel
  sectionPad: 'px-4 py-3',
  // modal regions
  modalHeaderPad: 'p-5',
  modalBodyPad: 'p-5',
  modalFooterPad: 'p-4',
};

/** Icon sizes. v1 settled on 14 for inline, 16-18 for headers, 20 for tiles. */
export const ICON = {
  xs: 11,
  sm: 13,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  tile: 24,
  empty: 40,
};

/* ------------------------------------------------------------------ *
 * Layout
 * ------------------------------------------------------------------ */

export const LAYOUT = {
  /** Centre the content, cap the width — wide viewports get balanced margins. */
  contentWidth: 'max-w-5xl mx-auto',
  contentWide: 'max-w-7xl mx-auto',
  contentNarrow: 'max-w-2xl mx-auto',
  /** Standard modal shell sizes. */
  modalSm: 'max-w-md',
  modalMd: 'max-w-2xl',
  modalLg: 'max-w-3xl',
  modalXl: 'max-w-4xl',
  /** Nested modals sit above their parent's overflow. */
  zModal: 'z-50',
  zNestedModal: 'z-[110]',
  zPalette: 'z-[200]',
  zPortal: 'z-[9999]',
};

/* ------------------------------------------------------------------ *
 * Avatars — deterministic colour per person so the same name is always
 * the same colour across every view.
 * ------------------------------------------------------------------ */

/* Flat since D1 (design/after): one solid per person, same hue family as the
 * gradient it replaced, from accents.js so the classes stay literal. */
const AVATAR_GRADIENTS = [
  ACCENTS.rose.dot.light,
  ACCENTS.amber.dot.light,
  ACCENTS.emerald.dot.light,
  ACCENTS.cyan.dot.light,
  ACCENTS.blue.dot.light,
  ACCENTS.violet.dot.light,
  ACCENTS.purple.dot.light,
  ACCENTS.pink.dot.light,
  ACCENTS.teal.dot.light,
  ACCENTS.lime.dot.light,
];

export function avatarGradient(name) {
  const s = String(name || '?');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
}

export function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ------------------------------------------------------------------ *
 * Signature gradients — used sparingly, only where v1 used them.
 * ------------------------------------------------------------------ */

export const GRADIENT = {
  brand: 'bg-gradient-to-br from-purple-500 to-amber-500',
  brandBar: 'bg-gradient-to-r from-purple-500 to-amber-500',
  workspace: 'bg-gradient-to-br from-teal-500 to-cyan-500',
  workspaceBar: 'bg-gradient-to-r from-teal-500 to-cyan-500',
  projects: 'bg-gradient-to-br from-violet-500 to-purple-500',
  projectsBar: 'bg-gradient-to-r from-violet-500 to-purple-500',
  rules: 'bg-gradient-to-r from-rose-500 to-orange-500',
  rulesBr: 'bg-gradient-to-br from-rose-500 to-orange-500',
  hardware: 'bg-gradient-to-r from-cyan-500 to-blue-500',
  hardwareBr: 'bg-gradient-to-br from-cyan-500 to-blue-500',
  software: 'bg-gradient-to-r from-purple-500 to-pink-500',
  learning: 'bg-gradient-to-br from-indigo-500 to-violet-500',
  learningBar: 'bg-gradient-to-r from-indigo-500 to-violet-500',
  guide: 'bg-gradient-to-r from-purple-500 to-amber-500',
};

/**
 * FLAT — the solid fill that stands in for each signature gradient inside the
 * app (D1, design/after). Each is the `solid` of the gradient's first hue, read
 * from accents.js so Tailwind sees a literal. GRADIENT above stays for the
 * landing page only.
 */
export const FLAT = {
  brand: ACCENTS.purple.solid.light,
  brandBar: ACCENTS.purple.solid.light,
  workspace: ACCENTS.teal.solid.light,
  workspaceBar: ACCENTS.teal.solid.light,
  projects: ACCENTS.violet.solid.light,
  projectsBar: ACCENTS.violet.solid.light,
  rules: ACCENTS.rose.solid.light,
  rulesBr: ACCENTS.rose.solid.light,
  hardware: ACCENTS.cyan.solid.light,
  hardwareBr: ACCENTS.cyan.solid.light,
  software: ACCENTS.purple.solid.light,
  learning: ACCENTS.indigo.solid.light,
  learningBar: ACCENTS.indigo.solid.light,
  guide: ACCENTS.purple.solid.light,
};

/**
 * MODULE GRADIENT — which signature gradient a module owns.
 *
 * v1 assigned a gradient per area and used it for the module's header tile and
 * its primary action. The rebuild kept the hue assignments but flattened the
 * treatment, so this map exists to make the gradient a first-class role rather
 * than something each view remembers to pass. `Button variant="grad"` and
 * `PageHeader` both read it.
 */
export const MODULE_GRADIENT = {
  workspace:   { tile: FLAT.workspace,  bar: FLAT.workspaceBar },
  projects:    { tile: FLAT.projects,   bar: FLAT.projectsBar },
  approvals:   { tile: FLAT.rulesBr,    bar: FLAT.rules },
  changes:     { tile: FLAT.rulesBr,    bar: FLAT.rules },
  problems:    { tile: FLAT.rulesBr,    bar: FLAT.rules },
  catalog:     { tile: FLAT.brand,      bar: FLAT.brandBar },
  knowledge:   { tile: FLAT.brand,      bar: FLAT.brandBar },
  learning:    { tile: FLAT.learning,   bar: FLAT.learningBar },
  forms:       { tile: FLAT.brand,      bar: FLAT.brandBar },
  rules:       { tile: FLAT.rulesBr,    bar: FLAT.rules },
  automations: { tile: FLAT.hardwareBr, bar: FLAT.hardware },
  assets:      { tile: FLAT.hardwareBr, bar: FLAT.hardware },
  portal:      { tile: FLAT.brand,      bar: FLAT.brandBar },
  design:      { tile: FLAT.brand,      bar: FLAT.brandBar },
};

export function moduleGradient(key, role = 'tile') {
  return (MODULE_GRADIENT[key] || MODULE_GRADIENT.catalog)[role];
}

/**
 * ACTIVE TINT — the soft fill behind a selected nav item or tree row (flat since D1).
 *
 * v1 used the `-100` pair in light mode and a `/20` alpha pair in dark, always
 * with a matching border. Both spellings are literal here so Tailwind sees them.
 */
const cx2 = (...xs) => xs.join(' ');

export const TINT = {
  workspace: {
    light: cx2(ACCENTS.teal.softStrong.light, ACCENTS.teal.border.light),
    dark:  cx2(ACCENTS.teal.softStrong.dark, ACCENTS.teal.border.dark),
  },
  projects: {
    light: cx2(ACCENTS.violet.softStrong.light, ACCENTS.violet.border.light),
    dark:  cx2(ACCENTS.violet.softStrong.dark, ACCENTS.violet.border.dark),
  },
  catalog: {
    light: cx2(ACCENTS.purple.softStrong.light, ACCENTS.purple.border.light),
    dark:  cx2(ACCENTS.purple.softStrong.dark, ACCENTS.purple.border.dark),
  },
  rules: {
    light: cx2(ACCENTS.rose.softStrong.light, ACCENTS.rose.border.light),
    dark:  cx2(ACCENTS.rose.softStrong.dark, ACCENTS.rose.border.dark),
  },
  assets: {
    light: cx2(ACCENTS.cyan.softStrong.light, ACCENTS.cyan.border.light),
    dark:  cx2(ACCENTS.cyan.softStrong.dark, ACCENTS.cyan.border.dark),
  },
  learning: {
    light: cx2(ACCENTS.indigo.softStrong.light, ACCENTS.indigo.border.light),
    dark:  cx2(ACCENTS.indigo.softStrong.dark, ACCENTS.indigo.border.dark),
  },
  knowledge: {
    light: cx2(ACCENTS.blue.softStrong.light, ACCENTS.blue.border.light),
    dark:  cx2(ACCENTS.blue.softStrong.dark, ACCENTS.blue.border.dark),
  },
};

export function tint(key, dark) {
  const spec = TINT[key] || TINT.catalog;
  return dark ? spec.dark : spec.light;
}

/**
 * HEADER WASH — the vertical fade v1 laid under every module header.
 * Subtle in light; in dark a faint lift of the night-900 card colour over the page.
 */
export const HEAD_WASH = {
  /* Flat since D1: no fade. Light sits on the page colour; dark keeps a flat lift. */
  light: '',
  dark:  'bg-night-900/40',
};

export function headWash(dark) {
  return dark ? HEAD_WASH.dark : HEAD_WASH.light;
}
