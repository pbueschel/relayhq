import { useState, useMemo, useEffect, useRef, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, BookOpen, Layers,
  Folder, Circle, Inbox, FileQuestion, CircleCheck, CircleAlert, AlignLeft,
  Sparkles, GraduationCap, BookMarked, Clock, Stamp, Send, ThumbsUp, ThumbsDown, Info,
  Moon, Sun, Building2, Users, User, Route, Award, Paperclip,
  LayoutGrid, MessageSquare, ShieldCheck, Video, Search, X,
  KeyRound, Mail, Laptop, AppWindow, Store, LifeBuoy,
  DollarSign, Truck, ShoppingCart, CalendarClock, Monitor, Headphones, Smartphone,
  Package, Boxes, Shield, UserPlus, UserMinus, DoorOpen, CreditCard, Rocket, Wrench,
  BadgeCheck, Briefcase, Server, Cloud, Printer, Keyboard, Armchair, MapPin, Ticket,
  HardDrive, Database, Globe, Wifi, Phone,
  PackageOpen, Palette, PenTool, ShieldAlert, UserCog, Presentation, FlaskConical,
  Eye, ListChecks, Check, RotateCcw,
} from 'lucide-react';
import {
  useTheme, cx, useDismiss, ICON, DENSITY, LAYOUT, GRADIENT, FLAT, entityHue,
  tint, statusMeta,
  Button, IconButton, IconTile, Chip, ChipGroup, StatusPill, PriorityFlag, EntityTag,
  Avatar, EmptyState, Panel, GroupLabel, Banner,
  Field, Input, Textarea, Select, Checkbox,
  Menu, MenuItem, MenuLabel,
  SubTabs,
} from '@/ds';
import { useStore, getState, addTo, patchIn, uid, nowISO, NOW } from '@/store/store.js';
import { evaluate } from '@/lib/conditions.js';
import { serviceRequestContext, annualCost, nextTicketKey } from '@/lib/servicerequest.js';
import { startApproval, matchingPolicies, progress, canDecide, decide, stageOutcome, eligibleApprovers } from '@/lib/approvals.js';
import { createTicket } from '@/lib/rules.js';
import { offerable, statusLabel } from '@/lib/people.js';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';
import { resolveSlaPolicy } from '@/lib/sla.js';
import { creditOf, readsBy } from '@/lib/reads.js';
import { useRoute, navigate, buildHref } from '@/lib/router.js';
import { portalLook } from '@/lib/portalLook.js';
import { Q, USR, CON, CAT } from '@/store/seed/ids.js';

/**
 * The customer portal — the end-user surface, and the screen that has to argue
 * for RelayHQ's model rather than merely implement it.
 *
 * It is the only surface an employee, a customer or a learner ever opens, so it
 * renders with no admin shell around it — and therefore without the admin
 * card host. Everything here opens in the portal's own contained card.
 *
 * ============================================================================
 * ONE HOME PAGE, TWO FRONT DOORS, AND ONE CARD THAT HOLDS EVERYTHING
 * ============================================================================
 * The portal's primary switch is two doors that answer different questions, and
 * the page says which is which BEFORE anybody has to guess at a tab:
 *
 *   GET HELP        "Something is wrong / I have a question" — the
 *                   Product › Subcategory › Item drill over `catalog`, knowledge
 *                   first and a report-a-problem form second. Deflection is the
 *                   mechanic.
 *
 *   SERVICE CATALOG "I want something" — a Category › ServiceItem browse over
 *                   `serviceCategories` + `serviceItems`, where an item carries a
 *                   price, a delivery time, an approval and a fulfilment queue.
 *
 * They are TWO LARGE ENTRY CARDS under the hero search — each with its own
 * entity accent, its own glyph, its own plain-words statement of what it is FOR,
 * a live fact counted off the seed rather than typed in, and (since phase 3) ITS
 * OWN FIRST TIER listed on it. The first click on this page therefore already
 * narrows: Category › Sub-category › Item is three clicks, where it was four.
 *
 * THE PAGE NEVER MOVES. Home is one stable screen — hero, search, the two doors,
 * the requester's own work — and every level of every journey happens inside a
 * contained card over it:
 *
 *     product → subcategory → item → article / guide → request → receipt
 *     category → service item → request → receipt
 *     a request   ·   an approval   ·   a course → lesson → knowledge check
 *
 * Back moves up ONE level inside the card, every crumb in the card header steps
 * to a level above, and Close dismisses to a page that never re-rendered and
 * never lost its scroll position.
 *
 * EVERY STEP HAS AN ADDRESS. The tab, the level of the drill and whatever
 * record is open are read off the hash — `#/portal/<brand>/<tab>?…` — and held
 * nowhere else, so the browser's Back steps up a level instead of leaving the
 * portal, a reload keeps the place, and anything on screen can be sent as a
 * link. See THE ADDRESS, below.
 *
 * THE CARD IS A REAL DIALOG. Escape closes it, focus is trapped inside it,
 * background scroll is locked, and focus returns to whatever opened it. It
 * scales and fades in with the backdrop blurring up behind it, exits the same
 * distance in reverse, and swaps each level's CONTENT with a small slide while
 * the frame itself stays perfectly still — all of it suppressed under
 * prefers-reduced-motion. It is composed here rather than taken from <Modal>
 * only because the header is the v1 shape (close left, title optically centred,
 * the trail beneath) and the guide viewer wants more width than the standard
 * body — the accessibility contract is the DS shell's.
 *
 * THE THINGS IT PROVES
 *  1. DRILL-DOWN — Product › Subcategory › Item, not a flat list of every form.
 *  2. KB BEFORE FORM — at an item, help is always rendered above the request
 *     forms. Ordering is the deflection mechanic and is not configurable here.
 *     The service catalog obeys the same rule with "before you order" knowledge.
 *  3. NO ITEM IS A DEAD END — an item with no request form of its own offers the
 *     portal's general one, routed to the queue its neighbours use.
 *  4. THE SUBMISSION REALLY LANDS — a request creates a ticket in the store,
 *     routed by the service item's fulfilment queue (or the form's, falling
 *     back to General, said out loud), and starts a real approval. A service
 *     order builds that approval's context with serviceRequestContext() from
 *     '@/lib/servicerequest.js' — the same function test/smoke.js uses — so the
 *     portal and the gate can never disagree about what an order costs. The
 *     receipt names the ticket key and, when an approval started, who it waits on.
 *  5. ONE ATOM, THREE USES — the answer a customer reads in the help drill is
 *     the lesson a learner plays in the Academy, by reference, and a read on
 *     either side is one LessonRecord.
 *
 * Everything on screen is computed from state. There are no invented industry
 * statistics anywhere in this file — only facts about the data on screen.
 */

/* ==================================================================== *
 * Measures
 *
 * Two widths, deliberately. The grid gets the full viewport it deserves; prose
 * stays near 70 characters because that is what a person can actually read.
 * ==================================================================== */

const WIDE = 'max-w-6xl mx-auto px-6';
const MID = 'max-w-4xl mx-auto px-6';
const READ = 'max-w-3xl mx-auto px-6';
const PROSE = 'max-w-[70ch]';

/* THE OPTION LIST'S RHYTHM.
 *
 * v1 rendered every list of choices as full-width rows stacked one per line —
 * long pills — and that is what a choice list is again. It is a deliberately
 * looser rhythm than DENSITY.rowGap, which paces an agent's dense record list;
 * this is an end user picking ONE thing from a short list, and the extra air is
 * what stops it reading as a table. The row's own padding is DENSITY.cardPad. */
const OPTION_STACK = 'space-y-3';
/* The reading column the home page's option list shares with the search box. */
const OPTION_COL = 'max-w-2xl mx-auto';

/* The hero wash. One gradient moment on the page, tuned per mode rather than
 * inverted: light gets a whisper, dark gets a glow that lifts the page off
 * near-black. Values are literal strings so Tailwind compiles them. */
const WASH = {
  sheet: { light: 'opacity-[0.10]', dark: 'opacity-[0.16]' },
  glow: { light: 'opacity-20', dark: 'opacity-30' },
};

/* THE PORTAL'S OWN LOOK (W17.10.3). Which backdrop the hero draws, the brand
 * mark's color and whether the supporting line is printed are fields on the
 * portal record, resolved once by `portalLook` (src/lib/portalLook.js) and
 * handed down here so the backdrop, the bar, the footer and the slideshow read
 * the same answer. Outside a portal (the Knowledge card's slideshow) the
 * default look applies — today's purple. */
const PortalLookContext = createContext(portalLook(null));
const usePortalLook = () => useContext(PortalLookContext);

/* ==================================================================== *
 * Catalog helpers
 * ==================================================================== */

/* Icons are components, so they cannot live in tokens.js — but the HUE must.
 * A second colour map here would be a second source of truth and would drift
 * away from ENTITIES the first time a hue changes. Ask the registry instead.
 * Only the GLYPH varies per product, and those keys come from the canonical
 * id module so nothing here is a loose string. */
const NODE_ICON = { product: Folder, subcategory: Layers, item: Circle };

const PRODUCT_ICON = {
  [CAT.P_DEVICES]: Laptop,
  [CAT.P_APPLICATIONS]: AppWindow,
  [CAT.P_M365]: Mail,
  [CAT.P_NETSEC]: KeyRound,
  [CAT.P_WORKPLACE]: Building2,
  [CAT.P_STOREFRONT]: Store,
};

function nodeIcon(node) {
  if (!node) return Circle;
  if (node.type === 'product') return PRODUCT_ICON[node.id] || Folder;
  return NODE_ICON[node.type] || Circle;
}

function walkCatalog(nodes, trail = [], out = []) {
  for (const n of nodes || []) {
    out.push({ node: n, trail });
    if (n.children) walkCatalog(n.children, [...trail, n], out);
  }
  return out;
}

/**
 * COUNTS FOR A CARD FOOTER LINE — OF WHAT THE ROW WILL ACTUALLY OPEN.
 *
 * It used to count `node.knowledgeIds.length` raw while the list below it
 * filtered by publishedAtom() and audienceMatch(), so a row promised "2 answers"
 * and opened one, or none: 22 nodes overstated on the internal help centre and
 * 7 of them delivered nothing at all. The count and the list now run the SAME
 * two gates, which is why the gates are an argument rather than something this
 * function is trusted to remember.
 *
 * `children` and `items` need no gate here because the tree they walk is already
 * pruned to this audience — see visibleTree(). `fallback` is the portal's general
 * request, already gated by the caller.
 */
function nodeStats(node, { byKb, bySf, audience, fallback }) {
  const kids = node.children || [];
  const deep = walkCatalog(kids);
  const own = (node.subformIds || [])
    .map(id => bySf?.get(id))
    .filter(f => !!f && f.enabled !== false && audienceMatch(f.audience, audience)).length;
  return {
    children: kids.length,
    items: deep.filter(x => x.node.type === 'item').length,
    help: (node.knowledgeIds || [])
      .map(id => byKb?.get(id))
      .filter(k => readableAtom(k, audience)).length,
    /* An item with no form of its own opens on the portal's general one, so the
     * row counts it — the count is of what the row will actually open. */
    intakes: own || (node.type === 'item' && fallback ? 1 : 0),
  };
}

/**
 * A record is visible on a form when their audiences are compatible.
 *
 * AN UNDECLARED AUDIENCE IS HIDDEN, NOT SHOWN. This line returned `true`, which
 * made a record that never said who it was for visible to EVERY audience —
 * including external customers — while the catalog editor and its filter both
 * rendered the same record as Internal. Whichever an author trusted, one of the
 * other two was wrong, and the one that was wrong leaked. The seed now declares
 * an audience on every node and test/smoke.js keeps it that way; this is the
 * runtime half, and it fails toward hidden.
 */
function audienceMatch(recordAudience, formAudience) {
  if (!formAudience || formAudience === 'both') return true;
  if (!recordAudience) return false;
  return recordAudience === formAudience || recordAudience === 'both';
}

/**
 * THE CATALOG TREE THIS AUDIENCE MAY SEE, PRUNED AT EVERY LEVEL.
 *
 * The drill filtered ROOTS by audience and then rendered every descendant
 * unfiltered — and the root filter was itself bypassed whenever a form set
 * `productIds`, which all four published forms do. Adding `cat-p-devices` to the
 * storefront support form would therefore have published all 32 internal
 * Devices & Hardware items to customers.
 *
 * Pruning once, here, is what makes every consumer right at the same time: the
 * browse levels render `node.children`, the breadcrumb map is built by walking
 * this tree, and nodeStats() counts off it. A node whose parent is hidden is
 * unreachable rather than merely unrendered.
 */
function visibleTree(nodes, audience) {
  const out = [];
  for (const n of nodes || []) {
    if (!audienceMatch(n.audience, audience)) continue;
    out.push(n.children ? { ...n, children: visibleTree(n.children, audience) } : n);
  }
  return out;
}

function publishedAtom(k) {
  return !!k && k.status !== 'draft' && k.status !== 'archived';
}

/**
 * THE TWO GATES, AS ONE PREDICATE.
 *
 * The help drill applied both and the Academy applied neither, so the customer
 * being TRAINED on a fix read a draft in full while the customer REPORTING that
 * fault got a blank card. Same atom, same portal, two answers. One predicate is
 * how the two surfaces stay in step.
 */
function readableAtom(k, audience) {
  return publishedAtom(k) && audienceMatch(k.audience, audience);
}
/* A course and a curriculum carry the same two fields an atom does — `status`
 * and `audience` — so the Academy's own lists run through this predicate too.
 * One gate for an answer, a lesson and the course that sequences it. */

function lessonIdsOf(course) {
  const out = [];
  for (const m of course?.modules || []) {
    for (const l of m.lessonIds || m.lessons || []) {
      const id = typeof l === 'string' ? l : l?.knowledgeId;
      if (id) out.push(id);
    }
  }
  return out;
}

function courseMinutes(course, byId) {
  return lessonIdsOf(course).reduce((n, id) => n + (byId.get(id)?.minutes || 0), 0);
}

/* ==================================================================== *
 * Service catalog helpers
 *
 * A ServiceItem names its icon as a lucide icon name. Components cannot live in
 * tokens.js, so the NAME → GLYPH map lives here; the HUE still comes from the
 * entity registry, exactly as it does for the help tree. An unrecognised name
 * falls back rather than throwing, because seed data should never blank a page.
 * ==================================================================== */

const SERVICE_GLYPH = {
  Laptop, Monitor, Headphones, Smartphone, Package, Boxes, AppWindow, KeyRound,
  Shield, ShieldCheck, Users, UserPlus, UserMinus, Building2, DoorOpen, Video,
  CreditCard, Rocket, LifeBuoy, Store, Wrench, BadgeCheck, Briefcase, Server,
  Cloud, Printer, Keyboard, Armchair, MapPin, Ticket, HardDrive, Database,
  Globe, Wifi, Phone, Mail, BookOpen, GraduationCap, Truck, ShoppingCart,
  CalendarClock, Sparkles, Circle, Folder, Layers, Award, Clock, Send, Route,
  Inbox, PackageOpen, Palette, PenTool, ShieldAlert, UserCog, Presentation, FlaskConical,
};

function serviceGlyph(name, fallback = Package) {
  if (!name) return fallback;
  const camel = String(name).trim().replace(/[-_\s]+(\w)/g, (_, ch) => ch.toUpperCase());
  const pascal = camel.charAt(0).toUpperCase() + camel.slice(1);
  return SERVICE_GLYPH[pascal] || fallback;
}

/** Money, or the honest word for free. `null` means "this item has no price". */
function fmtMoney(n) {
  if (n === null || n === undefined) return null;
  if (!Number(n)) return 'No charge';
  return Number(n).toLocaleString(undefined, {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0,
  });
}

/** The recurring half of a price, when there is one. */
function fmtRecurring(item) {
  const amount = fmtMoney(item?.recurringPrice);
  if (!amount || amount === 'No charge') return null;
  const period = item.recurrence === 'annual' ? 'year' : 'month';
  return `${amount} per ${period}`;
}

function fmtDelivery(days) {
  const n = Number(days);
  if (!Number.isFinite(n)) return null;
  if (n <= 0) return 'Available same day';
  if (n === 1) return 'Available in 1 day';
  return `Available in ${n} days`;
}

/* ==================================================================== *
 * Formatting
 * ==================================================================== */

function fmtWhen(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const mins = (NOW.getTime() - d.getTime()) / 60000;
  if (mins < 2) return 'just now';
  if (mins < 60) return `${Math.round(mins)} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} h ago`;
  const days = Math.round(mins / 1440);
  if (days <= 14) return `${days} d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function fmtMinutes(n) {
  if (!n) return null;
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

function joinParts(parts) {
  return parts.filter(Boolean).join(' · ');
}

function isEmptyAnswer(v) {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (v === false) return true;
  return false;
}

/* ==================================================================== *
 * Intake helpers
 * ==================================================================== */

/** Fields whose `showIf` currently passes. Evaluated with the rules engine. */
function visibleFields(subform, answers) {
  return (subform?.fields || []).filter(f => {
    if (!f.showIf) return true;
    return evaluate(
      { field: `answers.${f.showIf.fieldId}`, op: f.showIf.op, value: f.showIf.value },
      { answers },
    );
  });
}

/**
 * Map raw answers onto the semantic fields the condition engine knows about
 * (`answers.amount`, `answers.quantity`, …). Derived from field TYPE rather than
 * from a field id, so no other domain's ids appear here and a renamed field does
 * not silently stop an approval policy from matching.
 */
function answerContext(subform, answers) {
  const out = {};
  for (const f of subform?.fields || []) {
    const v = answers[f.id];
    if (isEmptyAnswer(v)) continue;
    if (f.type === 'currency' && out.amount === undefined) out.amount = Number(v);
    else if (f.type === 'number' && out.quantity === undefined) out.quantity = Number(v);
    else if (f.type === 'select' && /access level/i.test(f.label || '') && out.accessLevel === undefined) out.accessLevel = v;
    else if (f.type === 'date' && /start/i.test(f.label || '') && out.startDate === undefined) out.startDate = v;
  }
  return out;
}

function deriveTitle(subform, item, answers) {
  const summaryField = (subform?.fields || []).find(f =>
    (f.type === 'text' || f.type === 'textarea') && /summary|subject|one-line/i.test(f.label || ''));
  const summary = summaryField ? answers[summaryField.id] : null;
  if (summary && String(summary).trim()) return String(summary).trim().slice(0, 120);
  const symptom = (subform?.fields || []).find(f => f.type === 'select' && !isEmptyAnswer(answers[f.id]));
  const detail = symptom ? ` — ${answers[symptom.id]}` : '';
  return `${item?.name || subform?.name || 'Request'}${detail}`.slice(0, 120);
}

function composeDescription(subform, answers) {
  const lines = visibleFields(subform, answers)
    .filter(f => !isEmptyAnswer(answers[f.id]) && f.type !== 'file')
    .map(f => {
      const v = answers[f.id];
      const shown = Array.isArray(v) ? v.join(', ') : v === true ? 'Yes' : String(v);
      return `${f.label}: ${shown}`;
    });
  return lines.join('\n');
}

/** Priority the requester implied, read off the urgency vocabulary the forms use. */
function derivePriority(answers) {
  const blob = Object.values(answers || {}).filter(v => typeof v === 'string').join(' | ').toLowerCase();
  if (/blocking my work|cannot complete|orders are failing|safety hazard/.test(blob)) return 'high';
  if (/planning ahead|no impact/.test(blob)) return 'low';
  return 'medium';
}

/* ==================================================================== *
 * Accessibility
 *
 * NOTHING IN THIS FILE MOVES ON ITS OWN ANY MORE, so this hook no longer has a
 * timer to suppress. What is left for it is the card's own entry and exit
 * gesture, which is skipped outright — not shortened — for a reader who asked
 * us not to animate.
 * ==================================================================== */

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  });
  useEffect(() => {
    let mq = null;
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)'); } catch { return undefined; }
    const on = () => setReduced(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', on); else mq.addListener(on);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', on); else mq.removeListener(on);
    };
  }, []);
  return reduced;
}

/**
 * The dialog contract for the leaf card, kept identical to the DS <Modal>:
 * Escape closes, focus is trapped inside, background scroll is locked, and
 * focus returns to whatever opened the card.
 *
 * `onClose` is held in a ref so the effect depends only on `open` — rebinding it
 * every render would re-run the effect and steal focus out of the request form
 * on every keystroke.
 *
 * `fallbackRef` is where focus goes when the OPENER NO LONGER EXISTS. A search
 * suggestion unmounts itself in the same click that opens the card — clearing
 * the query is what dismisses the popover — so by the time this card closes the
 * button that opened it is detached, and `.focus()` on a detached node is a
 * silent no-op that drops the keyboard onto <body>. The next Tab then restarts
 * at the top of the document instead of near where the reader was.
 */
const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(', ');

function useDialogShell(open, onClose, levelKey, fallbackRef) {
  const ref = useRef(null);
  const bodyRef = useRef(null);
  const closeRef = useRef(onClose);

  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (ref.current) ref.current.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const box = ref.current;
      if (!box) return;
      const list = Array.from(box.querySelectorAll(FOCUSABLE)).filter(el => el.getClientRects().length);
      if (!list.length) { e.preventDefault(); box.focus(); return; }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (!box.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
      if (e.shiftKey && (active === first || active === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };

    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      /* `preventScroll` on both branches: this card promises the page never
       * moved, and restoring focus is not allowed to be the thing that moves it. */
      const real = opener && opener !== document.body && opener.isConnected;
      const back = real ? opener : fallbackRef?.current || null;
      if (back && typeof back.focus === 'function') back.focus({ preventScroll: true });
    };
  }, [open]);

  /* Every level inside the card starts at the top, and focus follows the level
   * rather than being stranded on a control that no longer exists. */
  useEffect(() => {
    if (!open) return;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    const box = ref.current;
    if (box && !box.contains(document.activeElement)) box.focus();
  }, [open, levelKey]);

  return { ref, bodyRef };
}

/* ==================================================================== *
 * Portal
 * ==================================================================== */

/* WHAT THE PORTAL IS ALLOWED TO KNOW.
 *
 * The slice carried no problems, no changes, no enrolments and no SLA, so the
 * product could not tell a customer in an outage that a fix is scheduled, and a
 * learner four lessons in saw the same page as one who had never started. The
 * records are selected below; the enrolments and the reads are now drawn (the
 * Academy shows where a learner is), the problems and changes are still Wave 2. */
const STORE_SLICE = (s) => ({
  catalog: s.catalog, knowledge: s.knowledge, subforms: s.subforms, forms: s.forms,
  serviceCategories: s.serviceCategories, serviceItems: s.serviceItems,
  courses: s.courses, curricula: s.curricula, queues: s.queues, tickets: s.tickets,
  approvalPolicies: s.approvalPolicies, approvals: s.approvals, directory: s.directory,
  contacts: s.contacts, organizations: s.organizations, assets: s.assets,
  problems: s.problems, changes: s.changes, slaPolicies: s.slaPolicies,
  enrollments: s.enrollments, lessonRecords: s.lessonRecords,
  currentUser: s.currentUser, settings: s.settings,
});

/* ==================================================================== *
 * THE ADDRESS
 *
 *   #/portal/<brand>/<tab>?<what is open>
 *
 * Only `#/portal/<brand>` used to be read; the tab, every level of the drill,
 * the open answer, the request form, a request, an approval, a course and a
 * lesson were all component state. So the browser's Back from five levels into
 * a card left the portal, a reload returned to the front door, and nothing
 * below the brand could be sent to anybody as a link (audit 2026-11-27, §4.8).
 *
 * Now the address IS the state. Nothing below is stored twice:
 *
 *   segment 2   the brand — a published form's slug. It stays the brand.
 *   segment 3   the tab, absent on Get Help.
 *   node        the catalog node the card stands on; its trail is derived
 *   cat · svc   a service category · a service item
 *   answer      the open article or guide          (+ sorted once it resolved)
 *   subform     the open request form
 *   receipt     the request that was just raised
 *   request     one of my requests
 *   approval    a decision waiting on me
 *   course      a course · lesson, a lesson in it · check, a knowledge check
 *   as          who the portal is being read as, when it is not the default
 *   form        a portal named by id — the only way an unpublished draft shows
 *
 * `?form=` and `?subform=` are what the admin side's "Preview in portal" sends
 * (plan.md W9.9). `?subform=` alone opens that request form on the item that
 * carries it, in a portal that offers it.
 *
 * Every step is a real history entry, so Back steps up one level and Forward
 * steps back down. The one exception is the receipt, which REPLACES the form
 * it came from: Back from "We have it" must not land on an empty copy of the
 * form that was just submitted.
 * ==================================================================== */

const TABS = ['help', 'services', 'requests', 'approvals', 'academy'];

/* What a card can stand on. Closing the card drops all of these and nothing else. */
const CARD_KEYS = ['node', 'cat', 'svc', 'answer', 'sorted', 'subform', 'receipt',
  'request', 'approval', 'course', 'lesson', 'check'];

const NO_DRAFT = { key: null, answers: {}, touched: false };

/** A request form this audience may be offered: switched on, and theirs. */
function usableForm(f, audience) {
  return !!f && f.enabled !== false && audienceMatch(f.audience, audience);
}

/** Does this portal offer that request form anywhere — on an item, or as an order? */
function hostsRequestForm(form, subformId, catalog, serviceItems) {
  const roots = (form.productIds || []).length
    ? (catalog || []).filter(n => form.productIds.includes(n.id))
    : catalog || [];
  const onAnItem = walkCatalog(visibleTree(roots, form.audience))
    .some(x => x.node.type === 'item' && (x.node.subformIds || []).includes(subformId));
  return onAnItem || (serviceItems || []).some(i => i.subformId === subformId
    && i.status !== 'draft' && audienceMatch(i.audience, form.audience));
}

/**
 * WHICH PORTAL THE ADDRESS IS ASKING FOR.
 *
 * In order: a portal named by id (`?form=`, the admin preview — the ONLY route
 * that shows an unpublished draft, and it says so on screen); the brand in the
 * path, published portals only; for a bare `?subform=`, a published portal that
 * offers that request form; and otherwise the first published one.
 *
 * A slug never opens a draft. A draft is shown to somebody who asked for it by
 * name from the admin side, not to anybody who guesses a path.
 */
function resolvePortal({ forms, slug, formParam, subformParam, catalog, serviceItems, subforms }) {
  const all = forms || [];
  const published = all.filter(f => f.published !== false);
  const named = formParam ? all.find(f => f.id === formParam || f.slug === formParam) : null;
  if (named) return { form: named, published, preview: named.published === false };
  const bySlug = slug ? published.find(f => f.slug === slug || f.id === slug) : null;
  if (bySlug) return { form: bySlug, published, preview: false };
  if (subformParam) {
    const sf = (subforms || []).find(x => x.id === subformParam) || null;
    const host = published.find(f => hostsRequestForm(f, subformParam, catalog, serviceItems))
      || (sf ? published.find(f => audienceMatch(sf.audience, f.audience)) : null);
    if (host) return { form: host, published, preview: false };
  }
  return { form: published[0] || null, published, preview: false };
}

/* Opening AT a node opens the whole path DOWN TO it, so the trail and Back
 * behave identically whether you drilled there yourself, arrived from a search
 * suggestion or pasted a link. `skipId` is the tier the home page already
 * spent: where a portal has one product, its sub-categories ARE the first tier
 * and the product is never a level of its own. */
function helpTrail(byNode, id, skipId) {
  const entry = byNode.get(id);
  if (!entry) return [{ type: 'node', id }];
  return [...entry.trail, entry.node]
    .filter(n => n.id !== skipId)
    .map(n => ({ type: 'node', id: n.id }));
}

function serviceTrail(svcItems, id, skipCategoryId) {
  const item = svcItems.find(i => i.id === id);
  return item?.categoryId && item.categoryId !== skipCategoryId
    ? [{ type: 'category', id: item.categoryId }, { type: 'service', id }]
    : [{ type: 'service', id }];
}

/**
 * THE CARD, READ OFF THE ADDRESS.
 *
 * `stack` is the entire journey, and an empty stack is the page with no card
 * over it. Every level is a frame:
 *
 *   { type: 'node',     id }   a catalog product, sub-category or item
 *   { type: 'category', id }   a service category
 *   { type: 'service',  id }   an orderable service item
 *   { type: 'atom',     id }   an article or a guide   | { type: 'resolved', id }
 *   { type: 'form',     id }   a request form          | { type: 'receipt',  id }
 *   { type: 'request',  id }   one of my requests
 *   { type: 'approval', id }   a decision waiting on me
 *   { type: 'course',   id }   a course, then { type: 'lesson' | 'check', id }
 *
 * NOTHING about the page underneath is in here, and the page holds nothing
 * about the card. That separation is why the home page cannot re-render itself
 * away while somebody is three levels into a card.
 */
function stackFromAddress(q, x) {
  if (q.request) return [{ type: 'request', id: q.request }];
  if (q.approval) return [{ type: 'approval', id: q.approval }];
  if (q.course) {
    const out = [{ type: 'course', id: q.course }];
    if (q.lesson) out.push({ type: 'lesson', id: q.lesson });
    else if (q.check) out.push({ type: 'check', id: q.check });
    return out;
  }

  let base = [];
  if (q.node) base = helpTrail(x.byNode, q.node, x.soleProductId);
  else if (q.svc) base = serviceTrail(x.svcItems, q.svc, x.soleCategoryId);
  else if (q.cat) base = q.cat === x.soleCategoryId ? [] : [{ type: 'category', id: q.cat }];
  /* A link that names only the thing — an answer, a request form, a receipt —
   * still opens with its path assembled, on the item that carries it. */
  else if (q.subform) base = x.hostOf('subform', q.subform);
  else if (q.answer) base = x.hostOf('answer', q.answer);
  else if (q.receipt) base = x.hostOf('receipt', q.receipt);

  const out = [...base];
  if (q.receipt) out.push({ type: 'receipt', id: q.receipt });
  else if (q.subform) out.push({ type: 'form', id: q.subform });
  else if (q.answer) out.push({ type: q.sorted ? 'resolved' : 'atom', id: q.answer });
  return out;
}

/** The inverse: the address a stack of frames is written as. */
function addressOfStack(stack) {
  const p = {};
  for (const f of stack) {
    if (f.type === 'node') p.node = f.id;
    else if (f.type === 'category') p.cat = f.id;
    else if (f.type === 'service') { delete p.cat; p.svc = f.id; }
    else if (f.type === 'atom') p.answer = f.id;
    else if (f.type === 'resolved') { p.answer = f.id; p.sorted = '1'; }
    else if (f.type === 'form') p.subform = f.id;
    else if (f.type === 'receipt') p.receipt = f.id;
    else if (f.type === 'request') p.request = f.id;
    else if (f.type === 'approval') p.approval = f.id;
    else if (f.type === 'course') p.course = f.id;
    else if (f.type === 'lesson') p.lesson = f.id;
    else if (f.type === 'check') p.check = f.id;
  }
  return p;
}

/**
 * THE QUEUE AN ITEM'S NEIGHBOURS ALREADY USE.
 *
 * The general request (`routing.byItem`) is offered on items that have no form
 * of their own, so it has no queue of its own to go to either — and a catalog
 * node does not carry one. What the catalog DOES know is where the fault
 * reports filed beside this item go: routing has one source of truth, a request
 * form's `routing.queueId`, and Business Rules derives its Routing table from
 * exactly that. This reads the same source, nearest first:
 *
 *   fault reports on the item's sub-category → on its product →
 *   any request form on the sub-category     → on its product
 *
 * A tie is settled by which queue leads across the whole product. Measured over
 * the seed, every one of the 55 form-less items on the employee portal resolves:
 * the application and Microsoft 365 faults to IT Support, the workplace ones to
 * Facilities, and anything under Storefront to Customer Support.
 *
 * `entry.trail` comes from the tree already pruned to this audience, so a
 * customer's request can never be routed by an internal form's queue.
 */
function neighbourQueueId(entry, bySf, audience) {
  if (!entry) return null;
  const product = entry.trail[0] || null;
  const subcategory = entry.trail[entry.trail.length - 1] || null;
  const tally = (scope, faultsOnly) => {
    const counts = new Map();
    for (const x of walkCatalog(scope ? [scope] : [])) {
      if (x.node.type !== 'item') continue;
      for (const id of x.node.subformIds || []) {
        const sf = bySf.get(id);
        if (!usableForm(sf, audience)) continue;
        if (faultsOnly && sf.raises !== 'incident') continue;
        const queueId = sf.routing?.queueId;
        if (queueId) counts.set(queueId, (counts.get(queueId) || 0) + 1);
      }
    }
    return counts;
  };
  for (const faultsOnly of [true, false]) {
    const wide = tally(product, faultsOnly);
    for (const scope of [subcategory, product]) {
      const near = scope === product ? wide : tally(scope, faultsOnly);
      const best = [...near.entries()].sort((x, y) =>
        (y[1] - x[1]) || ((wide.get(y[0]) || 0) - (wide.get(x[0]) || 0)))[0];
      if (best) return best[0];
    }
  }
  return null;
}

/**
 * WHERE THE READER WAS BEFORE THEY ENTERED THE PORTAL.
 *
 * The way out always went to My Workspace, whichever module the demo came
 * from. The browser already knows the answer: its session history lists every
 * address this tab has been on, so the nearest one that is not a portal address
 * is where "back" means. Read once, when the portal opens. Where the browser
 * does not expose its history the way out is the workspace, as it was.
 */
function cameFrom() {
  try {
    const nav = window.navigation;
    if (!nav || !nav.currentEntry || typeof nav.entries !== 'function') return null;
    const list = nav.entries();
    for (let i = nav.currentEntry.index - 1; i >= 0; i--) {
      /* An entry from another site has no address we are allowed to read. */
      if (!list[i]?.url) continue;
      const hash = new URL(list[i].url).hash || '';
      const section = hash.replace(/^#\/?/, '').split(/[/?]/)[0];
      /* The empty hash is the pitch page, not the app. Keep looking. */
      if (section && section !== 'portal') return hash;
    }
  } catch { /* an opaque history is not an error */ }
  return null;
}

/* ==================================================================== *
 * The learner
 *
 * A course is an ORDERING of atoms somebody already wrote, and a learner's
 * place in it is counted in one place: '@/lib/reads.js', the same derivation
 * Learning and the desk use. Nothing here re-derives credit.
 * ==================================================================== */

/** The run a learner steps through: each module's lessons, then its check. */
function courseSteps(course) {
  const out = [];
  for (const m of course?.modules || []) {
    for (const id of m.lessonIds || []) out.push({ kind: 'lesson', id, moduleId: m.id });
    if (m.quiz) out.push({ kind: 'check', id: m.quiz.id, moduleId: m.id });
  }
  return out;
}

/**
 * Where this person stands in this course, as the portal can show it.
 *
 * `lessons` counts only what this portal can actually open — a lesson that is
 * gated out stays on the card as an inert row, and promising it in a total
 * would be the count disagreeing with the list again. `closed` is the stricter
 * question the enrolment asks: every lesson the course carries, readable here
 * or not, and every check.
 */
function courseStanding(course, enrollment, personId, reads, byKb, audience) {
  const all = lessonIdsOf(course);
  const open = all.filter(id => readableAtom(byKb.get(id), audience));
  const credit = creditOf(enrollment || { learnerId: personId }, course, reads);
  const checks = (course?.modules || []).filter(m => m.quiz).map(m => m.quiz.id);
  const passed = checks.filter(id => (enrollment?.passedQuizIds || []).includes(id));
  const read = open.filter(id => credit.credited.has(id));
  const total = open.length + checks.length;
  const done = read.length + passed.length;
  const steps = courseSteps(course);
  const next = steps.find(st => st.kind === 'lesson'
    ? open.includes(st.id) && !credit.credited.has(st.id)
    : !passed.includes(st.id)) || null;
  return {
    credited: credit.credited,
    lessons: open.length, read: read.length,
    checks: checks.length, passed: passed.length, passedIds: new Set(passed),
    total, done, pct: total ? Math.round((done / total) * 100) : 0,
    started: done > 0 || !!enrollment?.startedAt,
    finished: total > 0 && done === total,
    withheld: all.length - open.length,
    next,
  };
}

/** Mark a set of answers. A question is right only when the picks match exactly. */
function gradeCheck(questions, answers, bar) {
  let correct = 0;
  for (const question of questions || []) {
    const picked = (answers[question.id] || []).slice().sort().join(',');
    const right = (question.options || []).filter(o => o.correct).map(o => o.id).sort().join(',');
    if (picked === right) correct += 1;
  }
  const total = (questions || []).length;
  const score = total ? Math.round((correct / total) * 100) : 100;
  return { correct, total, score, bar, passed: score >= bar };
}

/**
 * WHAT AN ENROLMENT BECOMES ONCE THE LEARNER HAS DONE ONE MORE THING.
 *
 * The customer academy can only ever be finished HERE — a customer has no
 * other surface — so the portal has to be able to close an enrolment, and it
 * closes on the rule Learning closes on: every lesson the course carries is
 * read (on any surface) and every check is passed. The score is the mean of
 * the checks actually taken, never a default, and a certificate is issued only
 * at or above the course's pass mark.
 *
 * A PASSED ENROLMENT IS NEVER REOPENED. Re-reading a lesson of a course already
 * closed must not move its completion date or its score, so only the fields
 * this event could have earned are returned.
 *
 * Pure: returns a patch.
 */
function enrolmentAfter(enrollment, course, credited, pass, today) {
  const passedQuizIds = pass
    ? Array.from(new Set([...(enrollment.passedQuizIds || []), pass.quizId]))
    : (enrollment.passedQuizIds || []);
  const quizScores = pass
    ? { ...(enrollment.quizScores || {}), [pass.quizId]: pass.score }
    : (enrollment.quizScores || {});
  if (enrollment.status === 'passed') return pass ? { passedQuizIds, quizScores } : {};

  const marked = new Set(enrollment.completedLessonIds || []);
  const remaining = lessonIdsOf(course).filter(id => !marked.has(id) && !credited.has(id));
  const checks = (course.modules || []).filter(m => m.quiz).map(m => m.quiz.id);
  const measured = checks.map(id => quizScores[id]).filter(n => typeof n === 'number');
  const earned = measured.length
    ? Math.round(measured.reduce((n, v) => n + v, 0) / measured.length)
    : null;
  const finished = remaining.length === 0 && checks.every(id => passedQuizIds.includes(id));
  const certifies = finished && !!course.certificate
    && (earned == null || earned >= (course.passingScore ?? 0));
  return {
    passedQuizIds,
    quizScores,
    currentLessonId: remaining[0] || null,
    status: finished ? 'passed' : 'in_lesson',
    startedAt: enrollment.startedAt || today,
    completedAt: finished ? today : null,
    score: finished ? (earned ?? enrollment.score ?? null) : enrollment.score ?? null,
    certified: finished ? certifies : !!enrollment.certified,
    certificateId: certifies ? (enrollment.certificateId || uid('cert')) : enrollment.certificateId || null,
  };
}

/* The step copy for a browse level inside the card. The home page is step one —
 * it shows each door's first tier — so the card never has a step one of its own. */
const TIER_HINT = {
  subcategory: 'Narrow it down.',
  item: 'Choose the thing you need.',
};

/* The two front doors, and the vocabulary each one uses.
 *
 * Hues come from the entity registry rather than being picked to look nice: Get
 * Help is fronted by knowledge, the service catalog by orderable items. `question`
 * is the thing the whole redesign turns on — it is the sentence a person arrives
 * holding, said back to them, so choosing a door is recognition rather than a
 * guess between two similarly-sized pills. `tierTitle` heads the door's first
 * tier, which the door now shows on the home page. */
const DOOR = {
  help: {
    kind: 'help',
    hue: entityHue('guide'),
    icon: LifeBuoy,
    factIcon: BookOpen,
    label: 'Get Help',
    question: 'Something is wrong, or I have a question',
    headline: 'How can we help?',
    search: 'Search help articles and problems…',
    scope: 'help',
    tierTitle: 'Where do you need help?',
    pageTitle: 'Every area we support',
    browseHint: 'Pick the area your question belongs to.',
  },
  services: {
    kind: 'service',
    hue: entityHue('item'),
    icon: ShoppingCart,
    factIcon: Truck,
    label: 'Service Catalog',
    question: 'I want something',
    headline: 'What do you need?',
    search: 'Search services you can order…',
    scope: 'the service catalog',
    tierTitle: 'What kind of thing do you need?',
    pageTitle: 'Everything you can order',
    browseHint: 'Pick the kind of thing you need.',
  },
};

/* Motion.
 *
 * ENTRY IS CSS, EXIT IS JS, AND THAT ASYMMETRY IS DELIBERATE. The entry states
 * are declared with `starting:` — @starting-style — so the RESTING state is the
 * visible one and the animation is the thing that is optional. Driving it the
 * other way (mount hidden, reveal on a frame) fails catastrophically when the
 * frame does not arrive: an open, focused, scroll-locked, invisible card. The
 * exit has to be held in JS because the card must finish leaving before the
 * address that renders it is rewritten, and `exitMs` is what that costs.
 *
 * Under prefers-reduced-motion both are skipped outright — not shortened. */
const MOTION = { exitMs: 160 };

/* THE PREVIEW STRIP'S HEIGHT, AND WHERE A CARD THEREFORE STARTS.
 *
 * Two literal classes that have to agree: the strip is `h-10`, and the card's
 * overlay begins at `top-10` so it covers the portal and never the strip. That
 * is what keeps the way back to the app reachable while a card is open. */
const STRIP = { height: 'h-10', below: 'top-10' };

export default function Portal({ route }) {
  const { t, dark, toggle } = useTheme();
  const liveRoute = useRoute();
  const r = route || liveRoute;
  const s = useStore(STORE_SLICE);
  const q = r.params || {};

  /* WHICH PORTAL, AND WHICH TAB OF IT — both read off the address, neither
   * stored. A portal reached by id that is not published is a PREVIEW, and the
   * strip above the bar says so. */
  const { form, published, preview } = useMemo(
    () => resolvePortal({
      forms: s.forms, slug: r.sub, formParam: q.form, subformParam: q.subform,
      catalog: s.catalog, serviceItems: s.serviceItems, subforms: s.subforms,
    }),
    [s.forms, r.sub, q.form, q.subform, s.catalog, s.serviceItems, s.subforms]);

  const tab = TABS.includes(r.id) ? r.id : 'help';

  const [query, setQuery] = useState('');
  /* The half-filled request form. Keyed by the item and the form it belongs to,
   * so stepping Back to re-read the answer and returning does not empty it — it
   * is dropped when a DIFFERENT form is started, and when this one is sent. */
  const [draft, setDraft] = useState(NO_DRAFT);
  /* Which item "No, I need help" was pressed on, so its request forms are
   * called out when the reader lands back on it. */
  const [stuckOn, setStuckOn] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [personOpen, setPersonOpen] = useState(false);

  const scroller = useRef(null);
  const origin = useMemo(() => cameFrom(), []);

  const external = form?.audience === 'external';

  /* Lookups */
  const byKb = useMemo(() => new Map((s.knowledge || []).map(k => [k.id, k])), [s.knowledge]);
  const bySf = useMemo(() => new Map((s.subforms || []).map(f => [f.id, f])), [s.subforms]);
  const byQueue = useMemo(() => new Map((s.queues || []).map(x => [x.id, x])), [s.queues]);
  /* Every service category, not only the ones the browse grid shows: a frame in
   * the card has to resolve its own title even when its category was filtered
   * out of the grid, or the header renders an empty string. */
  const byCat = useMemo(() => new Map((s.serviceCategories || []).map(c => [c.id, c])), [s.serviceCategories]);
  const defaultQueue = useMemo(
    () => (s.queues || []).find(x => x.isDefault) || (s.queues || []).find(x => x.id === Q.GENERAL) || null,
    [s.queues]);

  /* WHO IS LOOKING, AND IT IS NOT A CONSTANT ANY MORE.
   *
   * The requester was hardcoded — Dana Whitmore externally, Sarah Johnson
   * internally — so a Starter founder's ticket was filed against an Enterprise
   * org and got an Enterprise clock, and no plan-derived behaviour could be
   * demonstrated at all. There is no auth in this prototype and none is wanted;
   * the person is simply who the portal is being read AS, and everything
   * downstream — org, plan, VIP, SLA, my requests, my approvals, my courses,
   * the reads recorded against a person — follows from it.
   *
   * The address carries it (`?as=`) whenever it is not the default, so a link
   * to an approval opens as the person it is waiting on; `personId` holds the
   * choice for an address that does not say. Internal forms resolve against
   * the corporate directory, external forms against the contact roster — the
   * two people models RelayHQ keeps side by side. An id that does not resolve
   * in the current portal's roster falls back to the seeded default, which is
   * what makes switching brands safe without a reset. */
  const [personId, setPersonId] = useState(null);

  const people = useMemo(
    () => (external ? s.contacts || [] : s.directory || []),
    [external, s.contacts, s.directory]);

  const defaultPerson = useMemo(() => {
    if (external) return people.find(c => c.id === CON.DANA) || people[0] || null;
    return people.find(p => p.id === USR.SARAH) || people.find(p => p.id === s.currentUser?.id)
      || s.currentUser || people[0] || null;
  }, [external, people, s.currentUser]);

  const requester = useMemo(
    () => people.find(p => p.id === q.as) || people.find(p => p.id === personId) || defaultPerson,
    [people, q.as, personId, defaultPerson]);

  const org = external && requester?.orgId
    ? (s.organizations || []).find(o => o.id === requester.orgId) || null
    : null;

  /* THE INTAKE PICKER NEVER REACHES ACROSS THE COMPANY BOUNDARY.
   *
   * An `asset` field offers the requester's own devices and falls back to a
   * slice of the estate when they hold none. That fallback was written when
   * every asset belonged to Northwind; the estate now holds four companies'
   * kit, so index 38 of `assets` is a Lumen server and a requester with no
   * assigned device could read another company's asset tags out of a dropdown.
   * Scoping the pool HERE, at the boundary, rather than inside the leaf means
   * no field type added later can reintroduce the leak. An internal
   * requester's company is the operator's own; an external one's is the
   * company on their contact row. */
  const requesterOrgId = external
    ? requester?.orgId || null
    : s.settings?.selfOrgId || null;
  const intakeAssets = useMemo(
    () => (s.assets || []).filter(x => x.orgId === requesterOrgId),
    [s.assets, requesterOrgId],
  );
  /* W17.10.3: this portal's own look — the backdrop, brand color and supporting line. */
  const look = useMemo(() => portalLook(form), [form]);

  /* WHO THE PORTAL CAN BE READ AS: EVERYONE WHO HAS SOMETHING HERE.
   *
   * It listed only people who had raised a request, on the reasoning that a
   * person with no history proves nothing. But a decision waiting on somebody
   * IS history, and three of the six people with an approval to decide had
   * never raised anything — including the admin app's own signed-in user — so
   * two of the five waiting approvals could not be shown in the portal at all
   * (audit 2026-11-27). The list is now anyone with a request, a decision
   * waiting on them, or a course they are enrolled on. How many decisions are
   * waiting rides along, so the switcher can say who to pick. */
  const personChoices = useMemo(() => {
    const seen = new Set();
    for (const tk of s.tickets || []) {
      if (!!tk.isExternal !== external) continue;
      const id = external ? tk.contactId : tk.requesterId;
      if (id) seen.add(id);
    }
    for (const e of s.enrollments || []) if (e.learnerId) seen.add(e.learnerId);
    const waiting = new Map();
    for (const p of people) {
      const n = (s.approvals || []).filter(ap => canDecide(ap, p.id, s.directory || [])).length;
      if (n) { waiting.set(p.id, n); seen.add(p.id); }
    }
    if (requester?.id) seen.add(requester.id);
    /* Whoever has something to decide leads the list, in roster order, so
     * finding an approver never means scrolling a menu for one. Somebody who is
     * not active cannot sign in to read a portal, so they are not offered —
     * unless they are who the portal is being read as already (W17.2). */
    return offerable(people, [requester?.id]).filter(p => seen.has(p.id))
      .map(p => ({ person: p, waiting: waiting.get(p.id) || 0 }))
      .sort((x, y) => (y.waiting > 0 ? 1 : 0) - (x.waiting > 0 ? 1 : 0));
  }, [s.tickets, s.enrollments, s.approvals, s.directory, external, people, requester]);

  /* ---------------- Get Help: the help tree ---------------- */

  /* The form scopes WHICH products this door opens on; the audience decides
   * what is visible inside every one of them. Scoping used to REPLACE the
   * audience filter rather than sit in front of it, and all four published
   * forms scope — so the audience filter was bypassed in every real case. */
  const products = useMemo(() => {
    const roots = s.catalog || [];
    const scoped = (form?.productIds || []).length
      ? roots.filter(n => form.productIds.includes(n.id))
      : roots;
    return visibleTree(scoped, form?.audience);
  }, [s.catalog, form]);

  /* The request this portal offers on any item with no form of its own. Run
   * through the same gate as every other form, so it fails toward hidden. */
  const fallbackForm = useMemo(() => {
    const f = form?.fallbackSubformId ? bySf.get(form.fallbackSubformId) || null : null;
    return usableForm(f, form?.audience) ? f : null;
  }, [form, bySf]);

  /* The gates a count has to run to agree with the list under it, bound once and
   * handed to every row that prints a number. */
  const statsFor = useMemo(
    () => (node) => nodeStats(node, { byKb, bySf, audience: form?.audience, fallback: fallbackForm }),
    [byKb, bySf, form, fallbackForm]);

  /* The whole tree walked once. `byNode` answers "what is this id, and what sits
   * above it" in one lookup, which is what lets a link or a search suggestion
   * open the card with its full trail already assembled. */
  const flatHelp = useMemo(() => walkCatalog(products), [products]);
  const byNode = useMemo(() => new Map(flatHelp.map(x => [x.node.id, x])), [flatHelp]);
  const helpItems = useMemo(() => flatHelp.filter(x => x.node.type === 'item'), [flatHelp]);

  /* THE FIRST TIER, WHICH THE DOOR NOW SHOWS (R9, approved 2026-11-27).
   *
   * An item was four clicks from this page: the door was a click spent before
   * the first tier, and on the customer portal the first tier then had a single
   * option. So each door lists its own first tier on the home page — its
   * products; where a portal has only one, that one's sub-categories — and the
   * first click already narrows. Category › Sub-category › Item is three. */
  const soleProduct = products.length === 1 ? products[0] : null;
  const helpTier = soleProduct ? (soleProduct.children || []) : products;

  /* ---------------- Service catalog: orderable things ---------------- */

  const svcItems = useMemo(() => (s.serviceItems || [])
    .filter(i => i.status !== 'draft' && audienceMatch(i.audience, form?.audience)),
  [s.serviceItems, form]);

  const svcCategories = useMemo(() => (s.serviceCategories || [])
    .filter(c => audienceMatch(c.audience, form?.audience))
    .filter(c => svcItems.some(i => i.categoryId === c.id))
    .slice()
    .sort((x, y) => (x.order ?? 99) - (y.order ?? 99)),
  [s.serviceCategories, svcItems, form]);

  /* The same rule on the other door: one category means its items are the tier. */
  const soleCategory = svcCategories.length === 1 ? svcCategories[0] : null;

  /* Where an answer lives, so a search hit or a bare link can open it on the
   * item that carries it — preferring an item that also has a way to raise it. */
  const helpHost = useMemo(() => {
    const m = new Map();
    for (const entry of helpItems) {
      for (const id of entry.node.knowledgeIds || []) {
        const prev = m.get(id);
        const better = !prev
          || (!(prev.node.subformIds || []).length && (entry.node.subformIds || []).length);
        if (better) m.set(id, entry);
      }
    }
    return m;
  }, [helpItems]);

  const svcHost = useMemo(() => {
    const m = new Map();
    for (const it of svcItems) {
      for (const id of it.knowledgeIds || []) if (!m.has(id)) m.set(id, it);
    }
    return m;
  }, [svcItems]);

  /* ---------------- where the card is standing ---------------- */

  const cardKey = CARD_KEYS.map(k => q[k] || '').join('|');
  const stack = useMemo(() => {
    const skipProduct = soleProduct?.id || null;
    const skipCategory = soleCategory?.id || null;
    return stackFromAddress(q, {
      byNode, svcItems, soleProductId: skipProduct, soleCategoryId: skipCategory,
      hostOf: (kind, id) => {
        let nodeId = null;
        let serviceId = null;
        if (kind === 'answer') {
          nodeId = helpHost.get(id)?.node.id || null;
          serviceId = svcHost.get(id)?.id || null;
        } else if (kind === 'subform') {
          nodeId = helpItems.find(x => (x.node.subformIds || []).includes(id))?.node.id || null;
          serviceId = svcItems.find(i => i.subformId === id)?.id || null;
        } else {
          const tk = (s.tickets || []).find(x => x.id === id) || null;
          nodeId = tk?.catalogItemId || null;
          serviceId = tk?.serviceItemId || null;
        }
        if (serviceId && kind === 'receipt') return serviceTrail(svcItems, serviceId, skipCategory);
        if (nodeId && byNode.has(nodeId)) return helpTrail(byNode, nodeId, skipProduct);
        if (serviceId) return serviceTrail(svcItems, serviceId, skipCategory);
        return [];
      },
    });
    /* `q` is a fresh object on every hash change; `cardKey` is the part of it
     * this depends on. */
  }, [cardKey, byNode, svcItems, soleProduct, soleCategory, helpHost, svcHost, helpItems, s.tickets]);

  const frame = stack[stack.length - 1] || null;
  const frameKind = frame?.type || null;
  /* Which kind of card this is, read off its first frame rather than stored
   * twice. A card opened from a link knows what it is for free. */
  const first = stack[0] || null;
  const cardKind = !first ? null
    : first.type === 'request' || first.type === 'approval' ? first.type
    : first.type === 'course' ? 'academy'
    : first.type === 'node' ? 'help'
    : first.type === 'category' || first.type === 'service' ? 'service'
    /* A form, an answer or a receipt with nothing beneath it. */
    : tab === 'services' ? 'service' : 'help';
  const drilling = cardKind === 'help' || cardKind === 'service';

  /* The ITEM the card is standing on — the deepest frame that is a catalog item
   * or a service item. Articles, request forms and receipts all hang off it, and
   * finding it by walking down means an article never loses its parent. */
  const itemIndex = useMemo(() => {
    for (let i = stack.length - 1; i >= 0; i--) {
      const f = stack[i];
      if (f.type === 'service') return i;
      if (f.type === 'node' && byNode.get(f.id)?.node.type === 'item') return i;
    }
    return -1;
  }, [stack, byNode]);

  const itemFrame = itemIndex >= 0 ? stack[itemIndex] : null;
  const leafHelp = itemFrame?.type === 'node' ? byNode.get(itemFrame.id) || null : null;
  const leafService = itemFrame?.type === 'service'
    ? svcItems.find(i => i.id === itemFrame.id) || null
    : null;

  const frameNode = frameKind === 'node' ? byNode.get(frame.id) || null : null;
  const frameCategory = frameKind === 'category' ? byCat.get(frame.id) || null : null;

  const leafName = leafHelp?.node.name || leafService?.name || '';
  /* The path above the item, in the item's own words — less the tier this
   * portal never shows as a level, so it reads the way the card's trail does. */
  const leafTrail = leafHelp
    ? leafHelp.trail.filter(n => n.id !== soleProduct?.id).map(n => n.name).join(' › ')
    : leafService
      ? (byCat.get(leafService.categoryId)?.name || 'Service catalog')
      : '';

  const leafAtoms = useMemo(() => {
    const ids = leafHelp?.node.knowledgeIds || leafService?.knowledgeIds || [];
    return ids.map(id => byKb.get(id))
      .filter(k => readableAtom(k, form?.audience));
  }, [leafHelp, leafService, byKb, form]);

  const ownForms = useMemo(() => {
    const ids = leafHelp
      ? (leafHelp.node.subformIds || [])
      : leafService?.subformId ? [leafService.subformId] : [];
    return ids.map(id => bySf.get(id)).filter(f => usableForm(f, form?.audience));
  }, [leafHelp, leafService, bySf, form]);

  /* NO ITEM IS A DEAD END (plan.md W9.1). An item with no request form of its
   * own offers the portal's general one, so "No, I need help" always has
   * somewhere to go — and it goes to the queue the item's neighbours use. */
  const leafGeneral = !!leafHelp && !ownForms.length && !!fallbackForm;
  const leafForms = leafGeneral ? [fallbackForm] : ownForms;

  /* Where a help request form lands when it is raised from THIS item. */
  const queueOfHelpForm = (sf) => {
    const id = (sf?.routing?.byItem ? neighbourQueueId(leafHelp, bySf, form?.audience) : null)
      || sf?.routing?.queueId || null;
    return id ? byQueue.get(id) || null : null;
  };

  /* An answer or a form named in an address goes through the same gates the
   * lists that normally lead to it run — an address is not a way round them. */
  const frameAtom = frameKind === 'atom' && readableAtom(byKb.get(frame.id), form?.audience)
    ? byKb.get(frame.id) : null;
  const frameResolved = frameKind === 'resolved' && readableAtom(byKb.get(frame.id), form?.audience)
    ? byKb.get(frame.id) : null;
  const frameIntake = frameKind === 'form' && usableForm(bySf.get(frame.id), form?.audience)
    && (!itemFrame || leafForms.some(f => f.id === frame.id))
    ? bySf.get(frame.id) : null;

  const svcPolicy = leafService
    ? (s.approvalPolicies || []).find(p => p.id === leafService.approvalPolicyId) || null
    : null;
  const svcQueue = leafService?.fulfilmentQueueId ? byQueue.get(leafService.fulfilmentQueueId) || null : null;

  const intakeKey = frameIntake ? `${itemFrame?.id || ''}:${frameIntake.id}` : null;
  const answers = draft.key === intakeKey && intakeKey ? draft.answers : NO_DRAFT.answers;
  const touched = draft.key === intakeKey && intakeKey ? draft.touched : false;
  const emphasise = !!leafHelp && stuckOn === leafHelp.node.id;

  /* Where an atom ALSO shows up — which courses teach it — is deliberately not
   * computed here any more. It is a true and useful fact about the atom, and it
   * belongs to the Knowledge and Learning modules where somebody is authoring or
   * being taught. In the portal it is one more thing between a person and their
   * answer. */

  /* ---------------- search, scoped to the active tab ---------------- */

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return null;
    const hit = (...vals) => vals.some(v => String(v ?? '').toLowerCase().includes(needle));
    const readable = (k) => readableAtom(k, form?.audience);

    if (tab === 'services') {
      const things = svcItems
        .filter(i => hit(i.name, i.shortDescription, i.description))
        .slice(0, 5)
        .map(i => ({
          id: i.id, kind: 'service', name: i.name,
          path: svcCategories.find(c => c.id === i.categoryId)?.name || 'Service catalog',
          icon: serviceGlyph(i.icon),
        }));
      const atoms = [...svcHost.entries()]
        .map(([id, host]) => ({ k: byKb.get(id), host }))
        .filter(x => readable(x.k) && hit(x.k.title, x.k.summary, ...(x.k.tags || [])))
        .slice(0, 5)
        .map(x => ({ ...x.k, leaf: { kind: 'service', id: x.host.id } }));
      return { atoms, things, thingLabel: 'Services you can order' };
    }

    const things = helpItems
      .filter(x => hit(x.node.name, x.node.description))
      .slice(0, 5)
      .map(x => ({
        id: x.node.id, kind: 'help', name: x.node.name,
        path: x.trail.filter(n => n.id !== soleProduct?.id).map(n => n.name).join(' › '), icon: Circle,
      }));
    const atoms = [...helpHost.entries()]
      .map(([id, host]) => ({ k: byKb.get(id), host }))
      .filter(x => readable(x.k) && hit(x.k.title, x.k.summary, ...(x.k.tags || [])))
      .slice(0, 6)
      .map(x => ({ ...x.k, leaf: { kind: 'help', id: x.host.node.id } }));
    return { atoms, things, thingLabel: 'Where to report it' };
  }, [query, tab, svcItems, svcCategories, svcHost, helpItems, helpHost, byKb, form, soleProduct]);

  /* ---------------- my requests ---------------- */

  const myTickets = useMemo(() => {
    const mine = (s.tickets || []).filter(tk => external
      ? tk.contactId === requester?.id
      : tk.requesterId === requester?.id);
    return mine.slice().sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  }, [s.tickets, external, requester]);

  /* canDecide() is the same predicate the Approvals module uses, so the portal
     can never disagree with the agent view about whose turn it is. */
  const myApprovals = useMemo(
    () => !requester?.id ? []
      : (s.approvals || []).filter(ap => canDecide(ap, requester.id, s.directory || [])),
    [s.approvals, s.directory, requester]);

  /* ...and what this person has ALREADY decided. Approving used to close the
     card and remove the row, with nothing anywhere to say what had been
     decided; a decision is a thing you did, and it stays findable. */
  const myDecided = useMemo(
    () => !requester?.id ? []
      : (s.approvals || []).filter(ap => (ap.stages || [])
        .some(stg => (stg.decisions || []).some(d => d.approverId === requester.id))),
    [s.approvals, requester]);

  /* The OTHER sense of "my approvals": not one waiting on me, but one holding
     up something I asked for. It belongs on the ticket row, not in a second
     list — the requester's question is "is my thing moving", not "which record
     type is it stuck in". */
  const blockedTickets = useMemo(() => new Set(
    (s.approvals || [])
      .filter(ap => ap.state === 'awaiting' && ap.targetType === 'ticket' && ap.targetId)
      .map(ap => ap.targetId)),
  [s.approvals]);

  const orgTickets = useMemo(() => {
    if (!external || !org) return [];
    return (s.tickets || []).filter(tk => tk.orgId === org.id && tk.contactId !== requester?.id);
  }, [s.tickets, external, org, requester]);

  /* The clock each of my requests is on, resolved by the same order the desk
   * resolves by. Portal submissions stamp `slaPolicyId`, so for anything
   * raised here this reads the record rather than re-deriving it. */
  const mySla = useMemo(() => {
    const m = new Map();
    for (const tk of [...myTickets, ...orgTickets]) {
      const resolved = resolveSlaPolicy(tk, s.slaPolicies || [], s.organizations || []);
      if (resolved?.policy) m.set(tk.id, resolved);
    }
    return m;
  }, [myTickets, orgTickets, s.slaPolicies, s.organizations]);

  /* ...and it is SAID. The clock was selected here and rendered nowhere,
     so a list of open requests answered "when did I raise this" — a question
     nobody has — and never "when will somebody get back to me", which is the
     only one they came with. One line per row, in the same words the card
     uses, so opening the record confirms the list rather than restating it. */
  const clocks = useMemo(() => {
    const m = new Map();
    for (const [id, resolved] of mySla) {
      const tk = (s.tickets || []).find(x => x.id === id);
      const note = tk ? clockNote(tk, resolved, NOW) : null;
      if (note) m.set(id, note);
    }
    return m;
  }, [mySla, s.tickets]);

  /* WHOSE WORDS ARE ON A MESSAGE. A ticket's comments are authored by contacts
     and by staff, and the portal keeps those two people models side by side —
     one lookup over both, so a reply from Lisa Park and a reply from Dana
     Whitmore both render with a name instead of an id. */
  const nameOf = useMemo(() => {
    const m = new Map();
    for (const p of s.directory || []) m.set(p.id, p.name);
    for (const c of s.contacts || []) m.set(c.id, c.name);
    return (id) => m.get(id) || null;
  }, [s.directory, s.contacts]);

  /* THE RECORD A CARD IS OPEN ON, AND ONLY IF IT IS THIS PERSON'S TO OPEN.
     An address can name any request or approval; the card shows one only when
     it is in the lists this person is already shown — their own requests and
     their colleagues' on the same account, the approvals waiting on them and
     the ones they decided. Anything else is "not here", never a peek. */
  const openTicket = frameKind === 'request'
    ? [...myTickets, ...orgTickets].find(tk => tk.id === frame.id || tk.key === frame.id) || null
    : null;
  const receiptTicket = frameKind === 'receipt'
    ? myTickets.find(tk => tk.id === frame.id) || null
    : null;
  const openApproval = frameKind === 'approval'
    ? [...myApprovals, ...myDecided].find(ap => ap.id === frame.id) || null
    : null;

  const openSla = useMemo(
    () => (openTicket ? resolveSlaPolicy(openTicket, s.slaPolicies || [], s.organizations || []) : null),
    [openTicket, s.slaPolicies, s.organizations]);

  /* The known fault behind my request. A problem is the honest answer to "is
   * anyone actually looking at this" when six tickets share one cause. Selected
   * here; the screen that says it is Wave 2 and is not drawn yet. */
  const myProblems = useMemo(() => {
    const mine = new Set([...myTickets, ...orgTickets].map(tk => tk.id));
    if (!mine.size) return [];
    return (s.problems || []).filter(pr => (pr.linkedTicketIds || []).some(id => mine.has(id)));
  }, [s.problems, myTickets, orgTickets]);

  /* The fix, and when it lands. A change reaches me either because it resolves
   * the problem behind my request or because it touches the catalog item I
   * raised it against. Already-closed work is history, not news. */
  const myChanges = useMemo(() => {
    const problemIds = new Set(myProblems.map(pr => pr.id));
    const itemIds = new Set([...myTickets, ...orgTickets].map(tk => tk.catalogItemId).filter(Boolean));
    if (!problemIds.size && !itemIds.size) return [];
    return (s.changes || []).filter(ch =>
      ch.status !== 'closed' && ch.status !== 'cancelled'
      && ((ch.linkedProblemIds || []).some(id => problemIds.has(id))
        || (ch.affectedCatalogItemIds || []).some(id => itemIds.has(id))));
  }, [s.changes, myProblems, myTickets, orgTickets]);

  /* ---------------- the Academy ---------------- */

  /* THE ACADEMY LISTS THE COURSES OF WHOEVER IS SIGNED IN.
   *
   * It listed courses whose audience was `external`, on every portal — so an
   * employee was offered one customer course with three of its seven lessons
   * greyed out, and seven of the nine published courses could not be reached
   * from the one surface a learner ever sees (audit 2026-11-27, §4.8). A course
   * now runs the SAME two gates everything else in the portal runs: published,
   * and for this audience. An employee is offered the staff courses, a customer
   * the customer ones, and an undeclared audience is offered to nobody.
   *
   * A COURSE THIS PORTAL CANNOT OPEN A SINGLE LESSON OF IS STILL NOT OFFERED.
   * A card promising four lessons and delivering none is the same lie a help
   * node telling its reader it has answers it cannot show was telling one level
   * down. A course with SOME readable lessons is offered whole, gated rows
   * included: there the count and the list agree, and dropping the rows
   * silently would leave the reader unable to tell a short course from an
   * authoring gap. */
  const academyCourses = useMemo(
    () => (s.courses || [])
      .filter(c => readableAtom(c, form?.audience))
      .filter(c => lessonIdsOf(c).some(id => readableAtom(byKb.get(id), form?.audience))),
    [s.courses, byKb, form]);
  const academyCurricula = useMemo(
    () => (s.curricula || []).filter(c => readableAtom(c, form?.audience)),
    [s.curricula, form]);

  /* WHERE THIS READER IS IN THE COURSES OPEN TO THEM — the enrolment they were
   * given, and the reads that have actually happened against it. It was
   * computed here and drawn nowhere; the Academy now shows it. Both halves are
   * needed: an enrolment says what was asked of them, a LessonRecord says what
   * they did, and a customer who read four atoms in the help centre has
   * genuinely done four lessons of the course those atoms belong to. */
  const reads = useMemo(() => readsBy(s.lessonRecords), [s.lessonRecords]);
  const myLearning = useMemo(() => {
    const m = new Map();
    if (!requester?.id) return m;
    for (const c of academyCourses) {
      const enrollment = (s.enrollments || [])
        .find(e => e.learnerId === requester.id && e.courseId === c.id) || null;
      m.set(c.id, {
        enrollment,
        standing: courseStanding(c, enrollment, requester.id, reads, byKb, form?.audience),
      });
    }
    return m;
  }, [requester, s.enrollments, academyCourses, reads, byKb, form]);

  const openCourse = cardKind === 'academy'
    ? academyCourses.find(c => c.id === first.id) || null
    : null;

  /* ---------------- navigation ---------------- */

  /* THE ONE WRITER OF THE PORTAL'S ADDRESS.
   *
   * Everything that moves — a tab, a level of the drill, a card opening or
   * closing, a change of person or of portal — goes through here and nowhere
   * else, so the address can never fall out of step with the screen. Whatever
   * is not named in `next` is kept: the tab, and who the portal is read as. */
  const go = (next = {}, how) => {
    const target = next.portal || form;
    if (!target) return;
    const params = {};
    /* A draft is only ever shown to someone who asked for it by name. */
    if (target.published === false) params.form = target.id;
    const who = 'as' in next ? next.as
      : requester && requester.id !== defaultPerson?.id ? requester.id : null;
    if (who) params.as = who;
    Object.assign(params, next.card || {});
    const tabNext = next.tab || tab;
    const href = buildHref('portal', target.slug || target.id, tabNext === 'help' ? null : tabNext, params);
    if (how === 'replace') window.location.replace(href);
    else if (window.location.hash !== href) window.location.hash = href;
  };

  const openFrames = (frames, how) => go({ card: addressOfStack(frames) }, how);
  const closeCard = () => go({ card: {} });
  const pushFrame = (next) => openFrames([...stack, next]);

  const openHelpNode = (id) => {
    setQuery('');
    openFrames(helpTrail(byNode, id, soleProduct?.id));
  };
  const openCategory = (id) => { setQuery(''); openFrames([{ type: 'category', id }]); };
  const openService = (id) => {
    setQuery('');
    openFrames(serviceTrail(svcItems, id, soleCategory?.id));
  };
  const openRequest = (id) => go({ card: { request: id } });
  const openApprovalCard = (id) => go({ card: { approval: id } });
  const goTab = (value) => { setQuery(''); go({ tab: value, card: {} }); };

  /* READING IS RECORDED. IT IS NOT ANNOUNCED.
   *
   * A customer reads the guide that answers their question and, until now,
   * nothing counted it — not toward deflection and not toward the course the
   * same atom is a lesson in. One atom serves both, so the read has to land
   * somewhere; it lands as a LessonRecord carrying the atom's ID, never a copy
   * of it, which is Rule 0 holding at runtime.
   *
   * WHAT THIS DELIBERATELY DOES NOT DO is tell the reader of an ANSWER.
   * docs/decisions.md settled it on 2026-08-23: the reader arrived holding a
   * problem, so the help drill drops the view count, the objective and the
   * banner naming the courses an answer is also taught in. The Academy is the
   * other case — somebody there chose to be taught, and where they have got to
   * is the thing they came to see.
   *
   * It is called where the atom is OPENED rather than in an effect, so a
   * re-render is not a second read. */
  const recordRead = (knowledgeId, source, courseId = null) => {
    if (!knowledgeId || !requester?.id) return;
    addTo('lessonRecords', {
      id: uid('lrec'),
      knowledgeId,
      personId: requester.id,
      source,
      /* Only a course read carries a course. Attributing a deflection read to
       * one would credit a course the reader never opened. */
      courseId: source === 'course' ? courseId || null : null,
      at: nowISO(),
    });
  };

  const openAtomFrame = (id) => { recordRead(id, 'deflection'); pushFrame({ type: 'atom', id }); };
  const openIntakeFrame = (id) => pushFrame({ type: 'form', id });

  /* Back moves up ONE level inside the card. At the base level there is nothing
   * above it but the page, so it dismisses — which is the same gesture, one step
   * further out. A crumb in the trail jumps straight to any level above. */
  const cardBack = () => openFrames(stack.slice(0, -1));
  const goToLevel = (i) => openFrames(stack.slice(0, i + 1));

  /* A different portal is a different catalog and a different search. */
  useEffect(() => { setQuery(''); setStuckOn(null); }, [form?.id]);

  /* The call-out belongs to one visit to one item. */
  useEffect(() => { if (!stack.length) setStuckOn(null); }, [stack.length]);

  /* A page navigation starts at the top of the page, the way a real one would.
   * The CARD is deliberately absent from this list — opening it, drilling inside
   * it and closing it must all leave the page's scroll position exactly alone. */
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [tab, form?.id]);

  /* "No, I need help" promises to land you on the request forms for this thing.
   * Inside the card that is a jump back down to its item, with the forms
   * called out — never a dismissal, which would throw away the drill. */
  const onArticleNo = () => {
    if (leafHelp) setStuckOn(leafHelp.node.id);
    if (itemIndex >= 0) openFrames(stack.slice(0, itemIndex + 1));
    else cardBack();
  };
  const onArticleYes = (id) => openFrames([...stack.slice(0, -1), { type: 'resolved', id }]);

  /* ---------------- the learner's moves ---------------- */

  const enrolmentOf = (courseId) => (getState().enrollments || [])
    .find(e => e.learnerId === requester?.id && e.courseId === courseId) || null;

  /* STARTING A COURSE IS OPENING SOMETHING IN IT.
   *
   * The Academy offers every course open to this audience, not only the ones
   * somebody assigned — so a learner can begin one nobody put them on. When
   * they do, the enrolment is written here, by them: without it the checks
   * they pass would have nowhere to be kept and the Learners list would not
   * know they had started. Nobody assigned it, so `assignedById` says nobody. */
  const ensureEnrolment = (course) => {
    const have = enrolmentOf(course.id);
    if (have || !requester?.id) return have;
    const today = nowISO().slice(0, 10);
    return addTo('enrollments', {
      id: uid('enr'),
      learnerId: requester.id,
      learnerKind: external ? 'contact' : 'employee',
      courseId: course.id,
      curriculumId: null,
      assignedById: null,
      status: 'in_lesson',
      assignedAt: today,
      startedAt: today,
      dueAt: null,
      completedAt: null,
      completedLessonIds: [],
      passedQuizIds: [],
      currentLessonId: null,
      score: null,
      attempts: 0,
      certified: false,
      certificateId: null,
      orgId: (external ? requester.orgId : null) || s.settings?.selfOrgId || null,
    });
  };

  /* One more thing done on a course: close the enrolment if that was the last. */
  const settleEnrolment = (course, justRead, pass) => {
    const enrollment = ensureEnrolment(course);
    if (!enrollment) return;
    const credit = creditOf(enrollment, course, readsBy(getState().lessonRecords));
    const credited = new Set(credit.credited);
    if (justRead) credited.add(justRead);
    patchIn('enrollments', enrollment.id,
      enrolmentAfter(enrollment, course, credited, pass, nowISO().slice(0, 10)));
  };

  const openCourseCard = (id) => go({ card: { course: id } });
  const openLesson = (course, id) => {
    recordRead(id, 'course', course.id);
    settleEnrolment(course, id, null);
    go({ card: { course: course.id, lesson: id } });
  };
  const openCheck = (course, quizId) => go({ card: { course: course.id, check: quizId } });
  /* An attempt is counted whether it passed or not: "1 attempt" on a record
   * that took three is the same kind of lie as a score nobody earned. */
  const onCheckMarked = (course, quizId, result) => {
    const enrollment = ensureEnrolment(course);
    if (enrollment) patchIn('enrollments', enrollment.id, (cur) => ({ attempts: (cur.attempts || 0) + 1 }));
    if (result.passed) settleEnrolment(course, null, { quizId, score: result.score });
  };

  /* ---------------- submission ---------------- */

  const submit = () => {
    const intake = frameIntake;
    if (!intake || !form) return;
    const shown = visibleFields(intake, answers);
    const missing = shown.filter(f => f.required && isEmptyAnswer(answers[f.id]));
    if (missing.length) { setDraft({ key: intakeKey, answers, touched: true }); return; }

    const st = getState();
    const svc = leafService;
    const helpNode = leafHelp?.node || null;

    /* A service item owns its fulfilment queue; a help request form owns its
     * routing; the general form goes where the item's neighbours go. Whichever
     * it is, an unrouted request falls to the catch-all and the receipt says so
     * out loud rather than letting it disappear into a default. */
    const itemQueueId = intake.routing?.byItem ? neighbourQueueId(leafHelp, bySf, form.audience) : null;
    const wantedQueueId = svc?.fulfilmentQueueId || itemQueueId || intake.routing?.queueId || null;
    const routed = wantedQueueId ? (st.queues || []).find(x => x.id === wantedQueueId) || null : null;
    const queue = routed || defaultQueue;

    /* The DEMO's clock, not the wall clock. A record stamped with the wall
     * clock landed nine days after the clock every surface measures against, so
     * a ticket raised in the portal rendered as created "in 9 days" with an SLA
     * that had not started. nowISO() is anchored to NOW. */
    const now = nowISO();
    const key = nextTicketKey(st.tickets);
    const answerCtx = answerContext(intake, answers);

    /* The record as the requester submitted it, before any rule has touched it.
     * The rule pass needs something to evaluate and the trace needs a BEFORE, so
     * the draft is built first and the ticket is assembled from it. */
    const record = {
      title: deriveTitle(intake, svc || helpNode, answers),
      description: composeDescription(intake, answers),
      status: 'open',
      priority: derivePriority(answers),
      queueId: queue?.id || null,
      assigneeId: null,
      labels: [],
      source: 'portal',
      subformId: intake.id,
      catalogItemId: helpNode?.id || null,
      serviceItemId: svc?.id || null,
    };

    /* WHO the rules and the policies see. One description of the person, built
     * once, so a rule and an approval can never disagree about whether this
     * requester is a customer or which plan their org is on. */
    const who = {
      id: requester?.id,
      department: external ? null : requester?.department || null,
      isExternal: !!external,
      vip: !!requester?.vip,
      org: { plan: org?.plan || null },
    };

    /* THE RULE PASS, ON A REAL SUBMISSION.
     *
     * Eleven enabled rules with 47 actions had never touched a record: runRules
     * had exactly one caller and it was the tester. This is the same executor
     * the tester runs — '@/lib/rules.js', imported by both — so what the tester
     * previews is what intake does.
     *
     * SCOPED TO NEW SUBMISSIONS. Nothing reclassifies the tickets already in the
     * store; a rule pass over those would change every number the journeys and
     * the screen specs were written against.
     *
     * Only `on_create` runs here. `on_status_change` belongs to whatever moves a
     * status, and the two `scheduled` rules have nothing to run them at all. */
    const ruleCtx = {
      requesterId: requester?.id,
      directory: st.directory || [],
      queues: st.queues || [],
      answers: answerCtx,
      /* The service provenance a rule can key on — the CATEGORY rather than one
       * hard-coded form id, and whether ordering this grants somebody access.
       * They describe the request, not the ticket, so they stay in the context
       * the way serviceRequestContext() supplies them to a policy. */
      ticket: { ...record, serviceCategoryId: svc?.categoryId || null, grantsAccess: !!svc?.grantsAccess },
      requester: { department: who.department, isExternal: who.isExternal, vip: who.vip },
      org: who.org,
      __now: now,
    };

    /* Which clock this request is on, resolved before the record is built. */
    const slaPolicy = resolveSlaPolicy(
      { orgId: external ? org?.id || null : null },
      st.slaPolicies || [], st.organizations || [],
    )?.policy || null;

    const draft = {
      id: uid('tkt'),
      key,
      ...record,
      isExternal: !!external,
      requesterId: external ? null : requester?.id || null,
      contactId: external ? requester?.id || null : null,
      /* EVERY RECORD LANDS IN EXACTLY ONE COMPANY. A customer's request is
       * their company's; a staff request is the operator's own. Writing null
       * for staff is the `isExternal` flag coming back as an absence, and it
       * would drop the record out of every company-scoped count on the desk. */
      orgId: (external ? org?.id : null) || st.settings?.selfOrgId || null,
      formId: form.id,
      answers: { ...answers },
      cc: [],
      comments: [],
      links: [],
      /* THE CLOCK STARTS AT INTAKE. This wrote `null`, so the clock a customer
       * was promised by their plan never started and the desk re-derived one on
       * every render instead. resolveSlaPolicy() is the same order slaFor() in
       * the workspace resolves by — record, then the org's plan, then internal —
       * so stamping it here cannot disagree with what the desk would have shown.
       * Same shape the seed and the agent workspace write: an absent field and a
       * null one read differently in the SLA panel. */
      slaPolicyId: slaPolicy?.id || null,
      firstResponseAt: null,
      /* Written even though it is empty: an absent key and "not resolved yet"
       * are different claims, and the SLA reads this field. */
      resolvedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    /* THE ONE PLACE A NEW TICKET MEETS THE RULES (W17.15) — the desk's New
     * ticket form and the pre-filled ticket call the same helper. It applies
     * whatever the rules changed, and only that, so a pass that fired nothing
     * leaves the requester's record exactly as they submitted it; it freezes
     * the explain() trace that produced the queue onto the record as `ruleRun`
     * (the rule itself is live configuration and will have been edited by the
     * time anybody asks); and it writes one history line per leaver a rule
     * named and did not assign (W17.3). The requester picks no queue or
     * assignee by hand here, so `chosen` is empty and every action applies. */
    const { ticket } = createTicket({
      draft, rules: st.rules || [], ctx: ruleCtx, chosen: {}, now, write: { addTo, uid },
    });

    /* Approval — run it for real so it turns up in the Approvals module.
     *
     * The two catalogs differ here on purpose. A request form ATTACHES a policy
     * whose conditions decide whether it applies, so the help path asks the
     * engine first. A service item DECLARES that it needs sign-off — that is
     * what the named-policy chip on the card promised — so naming a policy is
     * the condition, and it starts. */
    const policyId = svc?.approvalPolicyId || intake.approvalPolicyId || null;
    const policy = policyId ? (st.approvalPolicies || []).find(p => p.id === policyId) || null : null;

    if (policy) {
      /* A SERVICE ORDER BUILDS ITS CONTEXT WITH THE SHARED FUNCTION.
       *
       * test/smoke.js asserts that every service item declaring an approval
       * actually fires one, and it builds the context with serviceRequestContext.
       * If the portal hand-rolled a second version — as it used to, deriving a
       * one-off `amount` from `item.price` — the gate would pass on the annual
       * figure while the portal ordered a $55/month seat against a $500 threshold
       * and nobody signed off. One function, both callers, no daylight. */
      const ordered = svc
        ? serviceRequestContext(svc, answerCtx, who,
          { directory: st.directory || [], queues: st.queues || [] })
        : null;

      const ctx = ordered
        ? {
          ...ordered,
          ticket: {
            ...ordered.ticket,
            /* The ticket really landed, so the policy sees the destination it
             * landed in rather than the one the item merely asked for — and the
             * priority and labels the rule pass gave it, not the ones the
             * requester submitted. */
            title: ticket.title, priority: ticket.priority, status: ticket.status,
            queueId: ticket.queueId, labels: ticket.labels,
          },
          __now: now,
        }
        : {
          requesterId: requester?.id,
          directory: st.directory || [],
          queues: st.queues || [],
          answers: answerCtx,
          ticket: {
            title: ticket.title, priority: ticket.priority, status: ticket.status,
            queueId: ticket.queueId, source: 'portal', labels: ticket.labels,
            subformId: intake.id, catalogItemId: helpNode?.id || null,
          },
          requester: { department: who.department, isExternal: who.isExternal, vip: who.vip },
          org: who.org,
          __now: now,
        };
      const declared = !!svc?.approvalPolicyId;
      if (declared || matchingPolicies([policy], ctx).length) {
        addTo('approvals', startApproval(policy, ctx, {
          id: uid('apr'),
          subject: `${ticket.key} · ${ticket.title}`,
          targetType: 'ticket',
          targetId: ticket.id,
          now,
        }));
      }
    }

    /* The receipt REPLACES the form it came from, in the card and in the
     * browser's history: the levels above it are still the path you took, so
     * the trail still reads Product › Item › Submitted, Done still closes to the
     * same page, and Back does not return to a blank copy of the form. It is
     * named by the request it is for, so it can be reloaded or sent on. */
    setStuckOn(null);
    openFrames([...stack.slice(0, -1), { type: 'receipt', id: ticket.id }], 'replace');
  };

  /* The form is emptied once its receipt is on screen, not before — clearing it
   * in the same breath as the submit would flash an empty form under the card. */
  useEffect(() => { if (frameKind === 'receipt') setDraft(NO_DRAFT); }, [frameKind]);

  /* WHAT THE RECEIPT SAYS, READ OFF THE RECORD IT IS FOR.
   *
   * Everything here was held in component state, so the receipt existed only
   * until the card closed. Every fact it states is on the ticket, the approval
   * that ticket started and the form it came from — which is also what makes it
   * true after a reload, when there is no state left to disagree with. */
  const receipt = useMemo(() => {
    const tk = receiptTicket;
    if (!tk) return null;
    const intake = bySf.get(tk.subformId) || null;
    const svc = tk.serviceItemId ? (s.serviceItems || []).find(i => i.id === tk.serviceItemId) || null : null;
    const entry = tk.catalogItemId ? byNode.get(tk.catalogItemId) || null : null;
    const wanted = svc?.fulfilmentQueueId
      || (intake?.routing?.byItem ? neighbourQueueId(entry, bySf, form?.audience) : null)
      || intake?.routing?.queueId || null;
    const approval = (s.approvals || [])
      .find(ap => ap.targetType === 'ticket' && ap.targetId === tk.id) || null;
    const policyId = svc?.approvalPolicyId || intake?.approvalPolicyId || null;
    const policy = policyId ? (s.approvalPolicies || []).find(p => p.id === policyId) || null : null;
    return {
      ticketId: tk.id,
      key: tk.key,
      title: tk.title,
      /* Where it ACTUALLY landed — a rule may have moved it out of the queue
       * the form asked for, and the receipt cannot name a queue the ticket is
       * not in. "No routing on that form" is only true when nothing routed
       * it: not the form, not its neighbours, and not a rule either. */
      queueId: tk.queueId,
      fellBack: !(wanted && byQueue.has(wanted)) && !tk.ruleRun?.queueBy,
      approval,
      policyName: policy?.name || null,
      confirmation: intake?.confirmation || null,
      serviceName: svc?.name || null,
      delivery: svc ? fmtDelivery(svc.deliveryDays) : null,
      /* The same annualised figure the approval was tested against, so the
       * receipt cannot quote a number the sign-off never saw. */
      price: svc ? fmtMoney(annualCost(svc, answerContext(intake, tk.answers || {}).quantity)) : null,
    };
  }, [receiptTicket, bySf, byNode, byQueue, s.serviceItems, s.approvals, s.approvalPolicies, form]);

  /* ---------------- facts for the argument ---------------- */

  const orgName = s.settings?.orgName || 'Northwind Systems';

  /* The line under each door. COUNTED, never typed: a door that promises "answers
   * on everything" has to be able to prove it from the catalog it is standing on,
   * and the delivery claim is a median with the population that beats it named,
   * rather than the vaguest true thing we could have said. */
  const doorFacts = useMemo(() => {
    const topics = helpItems.length;
    /* Counted through the same gates the item page renders through — a door
     * that promises answers has to be able to open them. */
    const answered = helpItems.filter(x => statsFor(x.node).help > 0).length;
    const help = topics
      ? `${plural(topics, 'topic', 'topics')} · ${answered === topics
        ? 'answers attached to every one'
        : `${answered} with answers attached`}`
      : 'Nothing published for you here yet';

    const days = svcItems.map(i => Number(i.deliveryDays)).filter(Number.isFinite).sort((x, y) => x - y);
    const median = days.length ? days[Math.floor(days.length / 2)] : null;
    const quick = median === null ? 0 : svcItems.filter(i => Number(i.deliveryDays) <= median).length;
    const speed = median === null ? null
      : median <= 0 ? 'the same day'
      : `${plural(median, 'day', 'days')} or less`;
    const services = svcItems.length
      ? `${plural(svcItems.length, 'thing', 'things')} you can order${speed
        ? ` · ${quick} of them arrive in ${speed}`
        : ''}`
      : 'Nothing published for you here yet';

    return { help, services };
  }, [helpItems, svcItems, statsFor]);

  /* The way back to the app, and the one cross-over a demo needs: the request
   * on screen, as the agent who will work it sees it. */
  const exit = () => {
    if (origin) window.location.hash = origin;
    else navigate('workspace');
  };
  const deskTicket = openTicket || receiptTicket;

  if (!form) {
    return (
      <div className={cx('h-screen flex flex-col overflow-hidden', t.bg, t.text)}>
        <PreviewStrip onExit={exit} />
        <div className="flex-1 overflow-auto">
          <section className="relative">
            <HeroBackdrop />
            <div className={cx('relative text-center', WIDE, 'pt-20 pb-16')}>
              <h1 className={cx('text-4xl sm:text-5xl font-semibold tracking-tight text-balance', t.text)}>
                Nothing published yet
              </h1>
              <p className={cx('mt-4 text-base sm:text-lg max-w-xl mx-auto leading-relaxed', t.textSecondary)}>
                Publish a form in the Library and the help center appears here.
              </p>
              <div className="mt-8 flex justify-center">
                <Button variant="grad" module="portal" size="lg" icon={ArrowRight} onClick={() => navigate('library', 'forms')}>
                  Open Forms
                </Button>
              </div>
            </div>
          </section>
          <div className={cx(MID, 'pb-16')}>
            <EmptyState icon={FileQuestion} title="No published portal form" />
          </div>
        </div>
      </div>
    );
  }

  const brandIcon = external ? Building2 : Users;
  const tabs = [
    { value: 'help', label: DOOR.help.label, icon: DOOR.help.icon, accent: DOOR.help.hue },
    { value: 'services', label: DOOR.services.label, icon: DOOR.services.icon, accent: DOOR.services.hue },
    { value: 'requests', label: 'My requests', icon: Inbox, accent: entityHue('ticket'), count: myTickets.length },
  ];
  /* APPROVALS HAVE A PLACE. "Waiting on you" was a block on the Get Help home
   * only, at the fold of a 900px screen and counted nowhere. It is a tab now,
   * with its count in the bar on every screen — shown to anyone with a decision
   * to make or one already made, and to nobody else. */
  if (myApprovals.length || myDecided.length || tab === 'approvals') {
    tabs.push({
      value: 'approvals', label: 'Approvals', icon: Stamp,
      accent: entityHue('approval'), count: myApprovals.length,
    });
  }
  if (academyCourses.length || tab === 'academy') {
    tabs.push({
      value: 'academy', label: 'Academy', icon: GraduationCap,
      accent: entityHue('curriculum'), count: academyCourses.length,
    });
  }

  /* ---------------- the doors' first tier ---------------- */

  const helpDoor = {
    title: soleProduct ? soleProduct.name : DOOR.help.tierTitle,
    rows: helpTier.map(n => ({
      id: n.id, name: n.name, icon: nodeIcon(n), hue: entityHue(n.type),
      note: plural(statsFor(n).items, 'topic', 'topics'),
      onOpen: () => openHelpNode(n.id),
    })),
  };
  const servicesDoor = soleCategory
    ? {
      title: soleCategory.name,
      rows: svcItems.filter(i => i.categoryId === soleCategory.id).map(i => ({
        id: i.id, name: i.name, icon: serviceGlyph(i.icon), hue: entityHue('item'),
        note: fmtMoney(i.price) || 'No charge',
        onOpen: () => openService(i.id),
      })),
    }
    : {
      title: DOOR.services.tierTitle,
      rows: svcCategories.map(c => ({
        id: c.id, name: c.name, icon: serviceGlyph(c.icon, Boxes), hue: entityHue('product'),
        note: plural(svcItems.filter(i => i.categoryId === c.id).length, 'service', 'services'),
        onOpen: () => openCategory(c.id),
      })),
    };

  /* ---------------- what the drill card is showing ---------------- */

  const cardDoor = cardKind === 'service' ? DOOR.services : DOOR.help;
  const browsing = frameKind === 'category'
    || (frameKind === 'node' && frameNode?.node.type !== 'item');
  /* How many tiers the browse runs to in this portal, and which one this level
   * is. The home page is step one, so a card never opens on it. */
  const tierCount = cardKind === 'service' || soleProduct ? 2 : 3;
  const tierStep = frameKind === 'category' ? 2
    : frameNode ? frameNode.trail.length + (soleProduct ? 1 : 2)
    : null;

  /* The card's frame decides its own accent, eyebrow and title, so the border
   * tells you what you are standing on without a second label. */
  const cardAccent = frameKind === 'atom'
    ? entityHue(frameAtom?.format === 'guide' ? 'guide' : 'article')
    : frameKind === 'form' ? entityHue('subform')
    : frameKind === 'receipt' ? entityHue('ticket')
    : frameKind === 'resolved' ? statusMeta('resolved').hue
    : frameKind === 'category' ? entityHue('product')
    : frameKind === 'node' ? entityHue(frameNode?.node.type || 'product')
    : entityHue('item');
  const cardEyebrow = frameKind === 'atom' ? (frameAtom?.format === 'guide' ? 'Guide' : 'Article')
    : frameKind === 'form' ? 'Request'
    : frameKind === 'receipt' ? 'Submitted'
    : frameKind === 'resolved' ? 'Sorted'
    : browsing && tierStep ? `Step ${tierStep} of ${tierCount}`
    : cardKind === 'service' ? 'Service' : 'Help';
  const cardTitle = frameKind === 'atom' ? (frameAtom?.title || 'Article')
    : frameKind === 'form' ? (frameIntake?.name || 'Request')
    : frameKind === 'receipt' ? 'Request received'
    : frameKind === 'resolved' ? 'Glad that sorted it'
    : frameKind === 'category' ? (frameCategory?.name || 'Service catalog')
    : frameKind === 'node' ? (frameNode?.node.name || 'Browse')
    : leafName || cardDoor.label;

  /* THE TRAIL IS THE STACK, WITH THE DOOR IN FRONT OF IT — there is no second
   * copy of where you are to fall out of step with it. The door is a real step:
   * it is the level above the first one in the card, and it lives on the page,
   * so taking it closes the card onto that door. The card prints every crumb
   * but the last, which is the level you are on and is already the title. */
  const crumbs = [
    { name: cardDoor.label, go: closeCard },
    ...stack.map((f, i) => ({
      name: f.type === 'node' ? (byNode.get(f.id)?.node.name || 'Topic')
        : f.type === 'category' ? (byCat.get(f.id)?.name || 'Category')
        : f.type === 'service' ? (svcItems.find(x => x.id === f.id)?.name || 'Service')
        : f.type === 'atom' ? (byKb.get(f.id)?.title || 'Article')
        : f.type === 'form' ? (bySf.get(f.id)?.name || 'Request')
        : f.type === 'receipt' ? 'Submitted'
        : 'Sorted',
      go: () => goToLevel(i),
    })),
  ];

  /* One primary action per screen, and only where there is genuinely one thing
   * to do next. A browse level has none — it says what to do instead. */
  const ordering = cardKind === 'service' && !!leafService;
  const cardPrimary = frameKind === 'form' && frameIntake
    ? { label: frameIntake.submitLabel || 'Submit request', icon: Send, onClick: submit }
    /* On the ordering side the next step after the item — and after reading
     * what it says to read first — is the order itself, raised from the item. */
    : ordering && (frameKind === 'service' || frameKind === 'atom') && leafForms[0]
      ? {
        label: 'Request this', icon: ShoppingCart,
        onClick: () => openFrames([...stack.slice(0, itemIndex + 1), { type: 'form', id: leafForms[0].id }]),
      }
    : frameKind === 'node' && !browsing && leafForms.length === 1
      ? { label: leafForms[0].submitLabel || 'Raise a request', icon: ArrowRight, onClick: () => openIntakeFrame(leafForms[0].id) }
    : null;

  return (
    <PortalLookContext.Provider value={look}>
    <div className={cx('h-screen flex flex-col overflow-hidden', t.bg, t.text)}>
      <PreviewStrip
        form={form}
        forms={preview ? [...published, form] : published}
        draft={preview}
        external={external}
        requester={requester}
        people={personChoices}
        orgs={s.organizations || []}
        pickerOpen={pickerOpen}
        onPickerOpen={() => setPickerOpen(v => !v)}
        onPickerClose={() => setPickerOpen(false)}
        /* Switching portal switches audience, catalog scope and roster, so it
         * lands on the new portal's front door as that portal's default reader. */
        onPick={(f) => { setPickerOpen(false); go({ portal: f, tab: 'help', as: null, card: {} }); }}
        personOpen={personOpen}
        onPersonOpen={() => setPersonOpen(v => !v)}
        onPersonClose={() => setPersonOpen(false)}
        /* Reading the portal as somebody else changes whose requests, approvals
         * and courses these are, so it closes whatever card the last person had
         * open and stays on the tab. */
        onPerson={(id) => {
          setPersonOpen(false);
          setPersonId(id);
          go({ as: id === defaultPerson?.id ? null : id, card: {} });
        }}
        deskKey={deskTicket?.key || null}
        onDesk={() => deskTicket
          && navigate('workspace', 'tickets', null, { card: `ticket:${deskTicket.id}` })}
        onExit={exit}
      />

      <PortalBar
        form={form}
        brandIcon={brandIcon}
        orgName={orgName}
        tabs={tabs}
        tab={tab}
        requester={requester}
        org={org}
        dark={dark}
        onHome={() => goTab('help')}
        onTab={goTab}
        onToggleTheme={toggle}
      />

      {/* `tabIndex={-1}` is not for tabbing to — it is so the card has somewhere
          real to hand focus back to when the control that opened it has since
          been unmounted (a search suggestion opens the card and dismisses
          itself in the same click). Focus lands on the page's own content
          container, so the next Tab resumes in the page rather than at the very
          top of the document. */}
      <div ref={scroller} tabIndex={-1} className="flex-1 overflow-auto outline-none">
        {/* THE HOME PAGE. One screen per tab, and each one is STABLE: nothing
            below re-renders when the card opens, drills or closes, which is why
            closing puts you back on the same page at the same scroll offset. */}
        {tab === 'help' && (
          <>
            <PortalHero
              door={DOOR.help}
              form={form}
              external={external}
              orgName={orgName}
              query={query}
              onQuery={setQuery}
              results={results}
              onAtom={(hit) => {
                recordRead(hit.id, 'deflection');
                setQuery('');
                openFrames([...helpTrail(byNode, hit.leaf.id, soleProduct?.id), { type: 'atom', id: hit.id }]);
              }}
              onThing={(hit) => openHelpNode(hit.id)}
              doors={<DoorCards facts={doorFacts} help={helpDoor} services={servicesDoor} />}
            />

            {/* The space under the doors belongs to the person, not the catalog
                (docs/decisions.md, 2026-08-17) — and it still does. The doors
                grew their own first tier; nothing was added here. */}
            <MyWork
              tickets={myTickets}
              approvals={myApprovals}
              blocked={blockedTickets}
              queues={byQueue}
              clocks={clocks}
              onTicket={openRequest}
              onApproval={openApprovalCard}
            />
          </>
        )}

        {tab === 'services' && (
          <>
            <PortalHero
              door={DOOR.services}
              form={form}
              external={external}
              orgName={orgName}
              query={query}
              onQuery={setQuery}
              results={results}
              onAtom={(hit) => {
                recordRead(hit.id, 'deflection');
                setQuery('');
                openFrames([...serviceTrail(svcItems, hit.leaf.id, soleCategory?.id), { type: 'atom', id: hit.id }]);
              }}
              onThing={(hit) => openService(hit.id)}
            />
            <ServiceCategoriesScreen
              categories={svcCategories}
              items={svcItems}
              sole={soleCategory}
              policies={s.approvalPolicies || []}
              onPick={openCategory}
              onItem={openService}
            />
          </>
        )}

        {tab === 'requests' && (
          <RequestsScreen
            tickets={myTickets}
            orgTickets={orgTickets}
            org={org}
            queues={byQueue}
            clocks={clocks}
            blocked={blockedTickets}
            requester={requester}
            onOpen={openRequest}
            onBrowse={() => goTab('help')}
          />
        )}

        {tab === 'approvals' && (
          <ApprovalsScreen
            waiting={myApprovals}
            decided={myDecided.filter(ap => !myApprovals.includes(ap))}
            meId={requester?.id || null}
            requester={requester}
            nameOf={nameOf}
            onOpen={openApprovalCard}
          />
        )}

        {tab === 'academy' && (
          <AcademyScreen
            orgName={orgName}
            external={external}
            requester={requester}
            curricula={academyCurricula}
            courses={academyCourses}
            learning={myLearning}
            byKb={byKb}
            onCourse={openCourseCard}
          />
        )}

        <PortalFooter
          form={form}
          orgName={orgName}
          external={external}
          requester={requester}
          hasApprovals={tabs.some(x => x.value === 'approvals')}
          hasAcademy={tabs.some(x => x.value === 'academy')}
          onTab={goTab}
        />
      </div>

      {/* THE CONTAINED CARD. Every level of the drill happens in here, over a
          page that never moved — the browse levels, the item, the reading, the
          request and the receipt. */}
      {drilling && (
        <LeafCard
          accent={cardAccent}
          eyebrow={cardEyebrow}
          title={cardTitle}
          crumbs={crumbs}
          /* Browse levels and the guide player both want the wider measure; prose
             stays near 70 characters where it belongs. */
          wide={browsing || (frameKind === 'atom' && frameAtom?.format === 'guide')}
          levelKey={`${cardKind}:${stack.length}:${frameKind}:${frame?.id || ''}`}
          onClose={closeCard}
          returnFocusTo={scroller}
          footer={
            <LeafFooter
              frame={frame}
              onBack={cardBack}
              onClose={closeCard}
              backLabel={stack.length > 1 ? 'Back' : 'Back to browse'}
              primary={cardPrimary}
              /* "Did this resolve your issue?" is the help drill's question.
                 Under a thing somebody is about to ORDER it asked whether a
                 buying guide had fixed a fault, and "Yes" ended on "Glad that
                 sorted it" with the order left behind. */
              resolve={frameAtom && !ordering ? {
                onYes: () => onArticleYes(frameAtom.id),
                onNo: onArticleNo,
              } : null}
              onRequests={() => goTab('requests')}
            />
          }
        >
          {frameKind === 'atom' && frameAtom ? (
            <LeafReading atom={frameAtom} />
          ) : frameKind === 'form' && frameIntake ? (
            <LeafIntake
              subform={frameIntake}
              answers={answers}
              touched={touched}
              queue={svcQueue || queueOfHelpForm(frameIntake)}
              defaultQueue={defaultQueue}
              policy={svcPolicy || (s.approvalPolicies || []).find(p => p.id === frameIntake.approvalPolicyId) || null}
              declaredApproval={!!svcPolicy}
              people={people}
              assets={intakeAssets}
              requesterId={requester?.id}
              onChange={(id, v) => setDraft(d => ({
                key: intakeKey,
                answers: { ...(d.key === intakeKey ? d.answers : {}), [id]: v },
                touched: d.key === intakeKey ? d.touched : false,
              }))}
            />
          ) : frameKind === 'receipt' && receipt ? (
            <LeafReceipt
              receipt={receipt}
              queue={receipt.queueId ? byQueue.get(receipt.queueId) : null}
              approval={receipt.approval}
              directory={s.directory || []}
              onOpen={() => openRequest(receipt.ticketId)}
            />
          ) : frameKind === 'resolved' && frameResolved ? (
            <LeafResolved atom={frameResolved} />
          ) : frameKind === 'category' && frameCategory ? (
            <LeafServiceItems
              category={frameCategory}
              items={svcItems.filter(i => i.categoryId === frame.id)}
              policies={s.approvalPolicies || []}
              onPick={(id) => pushFrame({ type: 'service', id })}
            />
          ) : frameKind === 'service' && leafService ? (
            <LeafServiceItem
              item={leafService}
              categoryName={leafTrail}
              atoms={leafAtoms}
              subform={leafForms[0] || null}
              queue={svcQueue}
              policy={svcPolicy}
              onAtom={openAtomFrame}
              onIntake={openIntakeFrame}
            />
          ) : frameKind === 'node' && frameNode && frameNode.node.type !== 'item' ? (
            <LeafHelpBrowse
              node={frameNode.node}
              nodes={frameNode.node.children || []}
              stats={statsFor}
              onPick={(n) => pushFrame({ type: 'node', id: n.id })}
            />
          ) : frameKind === 'node' && leafHelp ? (
            <LeafHelpItem
              item={leafHelp.node}
              trailText={leafTrail}
              atoms={leafAtoms}
              forms={leafForms}
              general={leafGeneral}
              queueOf={queueOfHelpForm}
              policies={s.approvalPolicies || []}
              emphasise={emphasise}
              onAtom={openAtomFrame}
              onIntake={openIntakeFrame}
            />
          ) : (
            /* A frame whose record is not here — an address from another portal,
               something unpublished since, or a thing this reader may not see.
               Say so rather than rendering an empty card. */
            <EmptyState icon={FileQuestion} title="That is not available here"
              hint="It is not published in this portal, or the link is for a different one. Close this and pick again." />
          )}
        </LeafCard>
      )}

      {/* THE RECORD IS A POP-UP CARD — the same contained card the drill uses,
          so a request, an approval and a course open the way everything else in
          the portal does. Keyed on the record so a reply box or a note empties
          when a different one is opened rather than carrying half a sentence
          across records. */}
      {cardKind === 'request' && (openTicket ? (
        <RequestCard
          key={openTicket.id}
          ticket={openTicket}
          queue={byQueue.get(openTicket.queueId) || null}
          subform={bySf.get(openTicket.subformId) || null}
          requester={requester}
          blocked={blockedTickets.has(openTicket.id)}
          sla={openSla}
          businessHours={s.settings?.businessHours || null}
          nameOf={nameOf}
          now={NOW}
          onList={() => goTab('requests')}
          onClose={closeCard}
          returnFocusTo={scroller}
        />
      ) : (
        <MissingCard accent={entityHue('ticket')} title="That request is not here"
          hint={`It is not one of ${requester?.name || 'your'}’s requests. It may belong to somebody else, or the link is wrong.`}
          onClose={closeCard} returnFocusTo={scroller} />
      ))}

      {cardKind === 'approval' && (openApproval ? (
        <ApprovalCard
          key={openApproval.id}
          approval={openApproval}
          meId={requester?.id || null}
          nameOf={nameOf}
          onList={() => goTab('approvals')}
          onClose={closeCard}
          returnFocusTo={scroller}
        />
      ) : (
        <MissingCard accent={entityHue('approval')} title="That decision is not waiting on you"
          hint={`Nothing by that name is waiting on ${requester?.name || 'you'}, and it is not one they decided.`}
          onClose={closeCard} returnFocusTo={scroller} />
      ))}

      {cardKind === 'academy' && (openCourse ? (
        <AcademyCard
          course={openCourse}
          lessonId={stack[1]?.type === 'lesson' ? stack[1].id : null}
          checkId={stack[1]?.type === 'check' ? stack[1].id : null}
          byKb={byKb}
          audience={form.audience}
          enrollment={myLearning.get(openCourse.id)?.enrollment || null}
          standing={myLearning.get(openCourse.id)?.standing || null}
          onList={() => goTab('academy')}
          onCourse={() => openCourseCard(openCourse.id)}
          onLesson={(id) => openLesson(openCourse, id)}
          onCheck={(quizId) => openCheck(openCourse, quizId)}
          onMarked={(quizId, result) => onCheckMarked(openCourse, quizId, result)}
          onClose={closeCard}
          returnFocusTo={scroller}
        />
      ) : (
        <MissingCard accent={entityHue('course')} title="That course is not offered here"
          hint="It is not published for this portal. Close this and choose from the Academy."
          onClose={closeCard} returnFocusTo={scroller} />
      ))}
    </div>
    </PortalLookContext.Provider>
  );
}

/* ==================================================================== *
 * THE PREVIEW STRIP — everything on screen that a customer would NOT see.
 *
 * The portal is the only surface an end user ever opens, and it is shown here
 * with no admin shell so that it reads as theirs. But three controls on it are
 * for whoever is demonstrating the product, not for the person it is built
 * for: which portal is being shown, who it is being read as, and the way back
 * to the app. They sat in the customer's own bar — two unlabelled dropdowns and
 * a log-out glyph — with nothing to mark them as scaffolding, and the way back
 * was covered whenever a card was open (audit 2026-11-27).
 *
 * They live here now: one slim strip above the bar, named for what it is, with
 * every control labelled in words. A card's overlay starts BELOW it (STRIP), so
 * the way back is never covered — and when a request is on screen the strip
 * offers the one cross-over a demo needs, that same request on the agent's
 * desk. That link used to be a button on the customer's own receipt.
 *
 * Nothing here is part of the product a requester is given. In a deployment
 * the strip is not rendered at all.
 * ==================================================================== */

function PreviewStrip({
  form, forms, draft, external, requester, people, orgs,
  pickerOpen, onPickerOpen, onPickerClose, onPick,
  personOpen, onPersonOpen, onPersonClose, onPerson,
  deskKey, onDesk, onExit,
}) {
  const { t } = useTheme();
  return (
    <div className={cx('flex-shrink-0 border-b relative', STRIP.height, LAYOUT.zNestedModal, t.border, t.bgSubtle)}>
      <div className="w-full h-full px-5 flex items-center gap-2">
        <span className={cx('flex items-center gap-1.5 text-xs font-medium flex-shrink-0', t.textMuted)}>
          <Eye size={ICON.sm} />
          <span className="hidden md:inline">Preview</span>
        </span>

        {form && (forms || []).length > 1 && (
          <BrandPicker forms={forms} form={form} open={pickerOpen}
            onOpen={onPickerOpen} onClose={onPickerClose} onPick={onPick} />
        )}
        {requester && (
          <PersonPicker
            requester={requester} people={people} orgs={orgs}
            open={personOpen} onOpen={onPersonOpen} onClose={onPersonClose} onPick={onPerson}
          />
        )}
        {draft && <Chip accent="amber" icon={CircleAlert}>Draft — not published</Chip>}

        <span className="flex-1" />

        {deskKey && (
          <Button variant="ghost" size="xs" iconRight={ArrowRight} onClick={onDesk} className="flex-shrink-0">
            {deskKey} on the agent’s desk
          </Button>
        )}
        <Button variant="outline" size="xs" icon={ArrowLeft} onClick={onExit} className="flex-shrink-0">
          Back to RelayHQ
        </Button>
      </div>
    </div>
  );
}

/* ==================================================================== *
 * Chrome — one slim bar, so the page can open with help rather than UI.
 * ==================================================================== */

function PortalBar({
  form, brandIcon, orgName, tabs, tab, requester, org, dark,
  onHome, onTab, onToggleTheme,
}) {
  const { t } = useTheme();
  const look = usePortalLook();
  const Brand = brandIcon;
  return (
    <header className={cx('flex-shrink-0 border-b relative z-30', t.border, t.bgSidebar)}>
      {/* Chrome is NOT constrained to the reading width. Capping the header at
          the content measure squeezed four tabs, a brand picker and an account
          block into 1152px and clipped the tab row on a 1440px screen. The bar
          spans the viewport; only the content below it is capped. */}
      <div className="w-full px-5 h-16 flex items-center gap-3">
        {/* The brand block must be allowed to SHRINK. Marking it flex-shrink-0
            meant that once the tab row grew to four items the words could not
            give way, so they ran underneath the tabs instead of truncating.
            It shrinks and truncates now, and the mark never does. */}
        <button onClick={onHome}
          className="flex items-center gap-3 min-w-0 shrink basis-auto max-w-[15rem] mr-1"
          aria-label="Back to the help center">
          <span className={cx('w-9 h-9 rounded-xl flex items-center justify-center shadow-md flex-shrink-0',
            look.brandFill)}>
            {look.logo
              ? <img src={look.logo} alt="" className="w-7 h-7 object-contain" />
              : <Brand size={ICON.lg} className="text-white" />}
          </span>
          {/* The mark alone carries the brand until there is room for the words. */}
          <span className="min-w-0 text-left hidden xl:block">
            <span className={cx('block text-sm font-semibold leading-tight truncate', t.text)}>{orgName}</span>
            <span className={cx('block text-[11px] leading-tight truncate', t.textMuted)}>{form.name}</span>
          </span>
        </button>

        {/* THE ONE MENU ROW. This strip is the only thing that changes which
            page is showing; the doors on the home page open a card and never
            move it. */}
        <div className="flex-1 flex justify-center min-w-0 overflow-x-auto">
          <SubTabs items={tabs} value={tab} onChange={onTab} className="flex-shrink-0" />
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <IconButton icon={dark ? Moon : Sun} label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={onToggleTheme} />
          {/* Who is signed in, as the customer's own chrome would say it — a
              label. Changing who that is belongs to the preview strip. */}
          {requester && (
            <span className="hidden lg:flex items-center gap-2 pl-1 min-w-0 max-w-[14rem]">
              <Avatar name={requester.name} size="lg" />
              <span className="min-w-0 text-left">
                <span className={cx('block text-xs font-medium leading-tight truncate', t.text)}>{requester.name}</span>
                {org && <span className={cx('block text-[11px] leading-tight truncate', t.textMuted)}>{org.name}</span>}
              </span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * A MENU'S TRIGGER, PRESSED WHILE THE MENU IS OPEN, CLOSES IT.
 *
 * The menu dismisses on a press outside itself, and its own trigger is outside
 * it — so pressing the trigger of an open menu closed it on mousedown and the
 * click that followed toggled it straight back open. The press remembers
 * whether the menu was open when it began; if it was, the dismissal has
 * already done the closing and the click does nothing. A keyboard press has no
 * mousedown, so it simply toggles.
 */
function useMenuTrigger(open, onToggle) {
  const wasOpen = useRef(false);
  return {
    onMouseDown: () => { wasOpen.current = open; },
    onClick: () => {
      const skip = wasOpen.current;
      wasOpen.current = false;
      if (!skip) onToggle();
    },
  };
}

/**
 * WHO THE PORTAL IS BEING READ AS.
 *
 * That is the whole mechanism W13.10 needs — the requester stops being a
 * constant, so a Starter founder's ticket is filed against Fernbrook and gets
 * the Starter clock, and the SLA derived at intake has something to derive
 * FROM. It is deliberately NOT a sign-in: there is no auth in this prototype
 * and none is wanted.
 *
 * The hint line carries the fact the switch exists to demonstrate — the plan a
 * customer's clock comes from, the role an internal policy routes on, and, when
 * somebody has a decision waiting, that they do: an approver who cannot be
 * found in this list cannot be shown approving anything.
 */
function PersonPicker({ requester, people, orgs, open, onOpen, onClose, onPick }) {
  const { t } = useTheme();
  const trigger = useMenuTrigger(open, onOpen);
  const list = people || [];
  const byOrg = new Map((orgs || []).map(o => [o.id, o]));

  const hintFor = ({ person, waiting }) => {
    const home = person.orgId ? byOrg.get(person.orgId) : null;
    if (home) return joinParts([home.name, home.plan, person.vip ? 'VIP' : null]);
    return joinParts([
      waiting ? `${plural(waiting, 'approval', 'approvals')} waiting` : null,
      person.title,
      waiting ? null : person.department,
    ]);
  };

  /* One person in the roster is not a choice, so it stays a label. */
  if (list.length < 2) {
    return (
      <span className={cx('text-xs truncate min-w-0', t.textSecondary)}>
        Reading as <strong className={t.text}>{requester.name}</strong> <PersonStatusMark person={requester} />
      </span>
    );
  }

  return (
    <div className="relative min-w-0">
      <button
        {...trigger}
        aria-expanded={open}
        aria-label={`Reading as ${requester.name}. Change who is reading this portal.`}
        className={cx('flex items-center gap-1.5 pl-2 pr-1.5 h-7 rounded-lg border text-xs min-w-0 max-w-[16rem] transition-colors',
          t.bgCard, t.borderLight, t.bgHover)}
      >
        <span className={cx('flex-shrink-0', t.textMuted)}>Reading as</span>
        <span className={cx('font-medium truncate', t.text)}>{requester.name}</span>
        <PersonStatusMark person={requester} className="flex-shrink-0" />
        <ChevronDown size={ICON.sm}
          className={cx('flex-shrink-0 transition-transform', t.textMuted, open && 'rotate-180')} />
      </button>
      <Menu open={open} onClose={onClose} align="left" width="w-80" className="max-h-[70vh] overflow-y-auto">
        <MenuLabel>Read the portal as</MenuLabel>
        {list.map(row => (
          <MenuItem
            key={row.person.id}
            icon={row.waiting ? Stamp : row.person.orgId ? Building2 : User}
            label={row.person.name}
            hint={hintFor(row)}
            selected={row.person.id === requester.id}
            onClick={() => onPick(row.person.id)}
          />
        ))}
      </Menu>
    </div>
  );
}

/**
 * WHICH PORTAL IS BEING SHOWN.
 *
 * The trigger used to print only the current portal's name — identical to the
 * brand block beside the logo — so two different controls read the same and
 * neither said what it did. It names itself now.
 */
function BrandPicker({ forms, form, open, onOpen, onClose, onPick }) {
  const { t } = useTheme();
  const trigger = useMenuTrigger(open, onOpen);
  return (
    <div className="relative min-w-0">
      <button
        {...trigger}
        aria-expanded={open}
        aria-label={`Portal: ${form.name}. Show a different portal.`}
        className={cx('flex items-center gap-1.5 pl-2 pr-1.5 h-7 rounded-lg border text-xs min-w-0 max-w-[18rem] transition-colors',
          t.bgCard, t.borderLight, t.bgHover)}
      >
        <span className={cx('flex-shrink-0', t.textMuted)}>Portal</span>
        <span className={cx('font-medium truncate', t.text)}>{form.name}</span>
        <ChevronDown size={ICON.sm}
          className={cx('flex-shrink-0 transition-transform', t.textMuted, open && 'rotate-180')} />
      </button>
      <Menu open={open} onClose={onClose} align="left" width="w-72">
        <MenuLabel>Show the portal for</MenuLabel>
        {forms.map(f => (
          <MenuItem
            key={f.id}
            icon={f.audience === 'external' ? Building2 : Users}
            label={f.name}
            hint={joinParts([
              f.audience === 'external' ? 'Customer-facing' : 'Employees only',
              f.published === false ? 'draft' : null,
            ])}
            selected={f.id === form.id}
            onClick={() => onPick(f)}
          />
        ))}
      </Menu>
    </div>
  );
}

/* ==================================================================== *
 * The hero
 *
 * One gradient moment: a brand sheet that fades downward into the page and a
 * blurred brand glow behind the headline. Everything below this band is flat on
 * purpose — restraint is what makes the one gradient read as deliberate.
 * ==================================================================== */

/**
 * The wash clips ITSELF rather than being clipped by the section.
 *
 * The glow is wider than a narrow viewport, so it has to be clipped or the page
 * scrolls sideways — but putting `overflow-hidden` on the section also truncates
 * the search suggestions that hang below the input. So the backdrop carries its
 * own clipping box and the section stays open.
 */
function HeroBackdrop({ compact }) {
  const { t, dark, a } = useTheme();
  const look = usePortalLook();
  /* 'image' (W17.10.10): the portal's own picture, as a cover, under a scrim
   * from the tokens so the headline and the search bar keep their contrast. */
  if (look.background === 'image') {
    return (
      <span aria-hidden data-relayhq-backdrop="image" className="absolute inset-0 overflow-hidden pointer-events-none">
        <img src={look.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <span className={cx('absolute inset-0', t.heroScrim)} />
      </span>
    );
  }
  /* 'plain': no backdrop at all — the hero sits on the page color. */
  if (look.background === 'plain') return null;
  /* 'tint': one hue, its soft fill fading downward into the page. No glow —
   * the glow is what makes the default wash a "moment"; a brand tint is quieter. */
  if (look.background === 'tint') {
    return (
      <span aria-hidden data-relayhq-backdrop="tint" className="absolute inset-0 overflow-hidden pointer-events-none">
        <span
          className={cx('absolute inset-0', a(look.tintHue).wash,
            '[mask-image:linear-gradient(to_bottom,rgba(0,0,0,1),rgba(0,0,0,0))]')}
        />
      </span>
    );
  }
  return (
    <span aria-hidden data-relayhq-backdrop="wash" className="absolute inset-0 overflow-hidden pointer-events-none">
      <span
        className={cx('absolute inset-0', GRADIENT.brandBar,
          dark ? WASH.sheet.dark : WASH.sheet.light,
          '[mask-image:linear-gradient(to_bottom,rgba(0,0,0,1),rgba(0,0,0,0))]')}
      />
      <span
        className={cx('absolute left-1/2 -translate-x-1/2 rounded-full blur-3xl',
          GRADIENT.brand,
          compact ? '-top-40 w-[54rem] h-[24rem]' : '-top-48 w-[72rem] h-[38rem]',
          dark ? WASH.glow.dark : WASH.glow.light)}
      />
    </span>
  );
}

/** "3 days ago" / "today" — enough to know whether a request is moving. */
function relDays(iso) {
  if (!iso) return 'recently';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 'recently';
  const days = Math.round((Date.now() - then) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return 'a while ago';
}

function MyWork({ tickets, approvals, blocked, queues, clocks, onTicket, onApproval }) {
  const { t } = useTheme();
  const done = ['resolved', 'closed', 'cancelled'];
  const open = tickets.filter(tk => !done.includes(tk.status));
  const closed = tickets.filter(tk => done.includes(tk.status));

  if (!tickets.length && !approvals.length) {
    return (
      <section className={cx(WIDE, 'pb-16')}>
        <EmptyState icon={Inbox} title="Nothing open"
          hint="Anything you raise here will show up with its status and the team working it." />
      </section>
    );
  }

  return (
    <section className={cx(WIDE, 'pb-16 space-y-10')}>
      {/* Approvals lead: something waiting on YOU outranks something you are
          waiting on. */}
      {approvals.length > 0 && (
        <div>
          <SectionHead eyebrow="Waiting on you" title={plural(approvals.length, 'approval', 'approvals')} />
          <div className={DENSITY.rowGap}>
            {approvals.map(ap => (
              <ApprovalRow key={ap.id} approval={ap} onOpen={() => onApproval(ap.id)} />
            ))}
          </div>
        </div>
      )}

      {open.length > 0 && (
        <div>
          <SectionHead eyebrow="Your requests" title={`${plural(open.length, 'request', 'requests')} on the go`} />
          <div className={DENSITY.rowGap}>
            {open.map(tk => (
              <RequestRow key={tk.id} ticket={tk} queue={queues.get(tk.queueId)}
                clock={clocks?.get(tk.id)} blocked={blocked.has(tk.id)} onOpen={() => onTicket(tk.id)} />
            ))}
          </div>
        </div>
      )}

      {closed.length > 0 && (
        <div>
          <SectionHead eyebrow="Closed" title={plural(closed.length, 'request', 'requests')} />
          <div className={DENSITY.rowGap}>
            {closed.map(tk => (
              <RequestRow key={tk.id} ticket={tk} queue={queues.get(tk.queueId)} muted
                onOpen={() => onTicket(tk.id)} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * THE APPROVAL, AS THE PERSON BEING ASKED SEES IT.
 *
 * Clicking an approval in the portal used to call `navigate('approvals')`,
 * which threw a requester — possibly an unauthenticated customer — into the
 * internal Approvals module. It answered "here is the record" when the question
 * was "what do you need from me". (Phil, 2026-08-26.)
 *
 * So: the contained card, like every other record in the portal. It says what
 * is being asked, what it costs, who asked, where the request has got to, and
 * it carries the two buttons that are the entire point. The engine is the one
 * that already runs — `canDecide` and `decide` from src/lib/approvals.js — so a
 * decision made here is the same decision made anywhere else.
 *
 * DECIDING IS ANSWERED. Approve and Decline used to close the card and remove
 * the row, with no confirmation and no record anywhere of what had been
 * decided. The card now stays on the decision it just took and says what
 * happens next, and the Approvals tab keeps it under "Decided by you".
 */
function ApprovalCard({ approval, meId, nameOf, onList, onClose, returnFocusTo }) {
  const { t } = useTheme();
  /* The live directory, so somebody who left after this request started is no
   * longer asked, counted or waited on (W17.3). */
  const directory = useStore(selectPortalDirectory);
  const [note, setNote] = useState('');
  const hue = entityHue('approval');

  const stage = approval.stages?.[approval.currentStage] || null;
  const mine = meId ? canDecide(approval, meId, directory || []) : false;
  const verdict = myVerdict(approval, meId);
  const prog = progress(approval, directory || []);
  const ctx = approval.context || {};
  const askedBy = nameOf ? nameOf(approval.requesterId) : null;
  const waitingOn = eligibleApprovers(stage, approval.requesterId, directory || [])
    .filter(id => !(stage.decisions || []).some(d => d.approverId === id))
    .map(id => nameOf(id))
    .filter(Boolean);

  /* The money, when there is money — it is the fact a person decides on. It
     lives where the policy that asked for sign-off read it: among the answers,
     annualised. This looked for it one level up, so the figure a spend approval
     exists to decide on was never shown. */
  const figures = [ctx.answers?.annualAmount, ctx.answers?.amount, ctx.annualAmount, ctx.amount];
  const amount = figures.find(n => typeof n === 'number' && n > 0) ?? null;

  const settle = (answer) => {
    patchIn('approvals', approval.id,
      decide(approval, { approverId: meId, verdict: answer, comment: note.trim() || null, now: nowISO(), directory: directory || [] }));
  };

  /* Where the whole request stands now, in the words of somebody waiting on it. */
  const outcome = approval.state === 'approved' ? 'Approved — the request goes ahead.'
    : approval.state === 'rejected' ? 'Declined — the request stops here.'
    : approval.state === 'cancelled' ? 'Withdrawn before it was decided.'
    : waitingOn.length ? `Still waiting on ${waitingOn.join(', ')}.`
    : 'Still being decided.';

  return (
    <LeafCard
      accent={hue}
      eyebrow="Approval"
      title={approval.subject || 'A decision is waiting on you'}
      subtitle={askedBy ? `${askedBy} asked for this` : null}
      crumbs={[{ name: 'Approvals', go: onList }, { name: approval.subject || 'Approval' }]}
      levelKey={`approval:${approval.id}:${mine ? 'open' : 'decided'}`}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      footer={mine ? (
        <>
          <Button variant="outline" onClick={onClose}>Not now</Button>
          <span className="flex items-center gap-2">
            <Button variant="outline" accent="red" icon={ThumbsDown} onClick={() => settle('rejected')}>
              Decline
            </Button>
            <Button variant="grad" module="portal" icon={ThumbsUp} onClick={() => settle('approved')}>
              Approve
            </Button>
          </span>
        </>
      ) : (
        <>
          <Button variant="ghost" icon={Stamp} onClick={onList}>See my approvals</Button>
          <Button variant="grad" module="portal" onClick={onClose}>Done</Button>
        </>
      )}
    >
      <div className={DENSITY.rowGap}>
        {/* What is actually being asked — or what was answered — said in one
            line before anything else. */}
        {mine ? (
          <Banner accent={hue} icon={Stamp} title="You are being asked to approve this" />
        ) : verdict ? (
          <Banner
            accent={verdict.verdict === 'approved' ? statusMeta('resolved').hue : 'red'}
            icon={verdict.verdict === 'approved' ? ThumbsUp : ThumbsDown}
            title={verdict.verdict === 'approved' ? 'You approved this' : 'You declined this'}
          >
            {outcome}
          </Banner>
        ) : (
          <Banner accent={hue} icon={Stamp} title="Waiting on somebody else">{outcome}</Banner>
        )}

        {amount != null && (
          <div className={cx('rounded-xl border', DENSITY.cardPad, t.bgCard, t.border)}>
            <p className={cx('text-xs', t.textMuted)}>What it costs</p>
            <p className={cx('text-2xl font-semibold tabular-nums mt-0.5', t.text)}>
              {'$' + amount.toLocaleString()}
            </p>
          </div>
        )}

        <div className={cx('rounded-xl border', DENSITY.cardPad, t.bgCard, t.border)}>
          <p className={cx('text-xs mb-2', t.textMuted)}>{mine ? 'What you are deciding on' : 'What was decided on'}</p>
          <p className={cx('text-sm font-medium', t.text)}>{approval.subject}</p>
          {approval.policyName && (
            <p className={cx('text-xs mt-1', t.textMuted)}>{approval.policyName}</p>
          )}
        </div>

        {/* Where it has got to — one line, not a ladder. The person needs to know
            whether theirs is the last signature, not the shape of the policy. */}
        <p className={cx('text-xs', t.textMuted)}>
          {stage ? `${stage.name} · ` : ''}
          {prog ? `${prog.approvals} of ${prog.need} approved` : 'Awaiting a decision'}
          {approval.stages?.length > 1 ? ` · step ${approval.currentStage + 1} of ${approval.stages.length}` : ''}
        </p>

        {verdict?.comment && (
          <div className={cx('rounded-xl border', DENSITY.cardPad, t.bgCard, t.border)}>
            <p className={cx('text-xs mb-1', t.textMuted)}>What you added</p>
            <p className={cx('text-sm whitespace-pre-line', t.textSecondary)}>{verdict.comment}</p>
          </div>
        )}

        {mine && (
          <Field label="Anything to add?" hint="Optional. Whoever raised this will see it.">
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="A reason, a condition, or nothing at all" />
          </Field>
        )}
      </div>
    </LeafCard>
  );
}

/** What this person answered on a request, at whichever stage they answered it. */
/* Collection only, never a selector that builds something new on each read. */
const selectPortalDirectory = s => s.directory;

function myVerdict(approval, meId) {
  if (!meId) return null;
  for (const stg of approval.stages || []) {
    const mine = (stg.decisions || []).find(d => d.approverId === meId);
    if (mine) return mine;
  }
  return null;
}

function ApprovalRow({ approval, verdict, onOpen }) {
  const { t, a } = useTheme();
  const hue = entityHue('approval');
  const c = a(hue);
  return (
    <button
      onClick={onOpen}
      className={cx('group w-full text-left rounded-xl border flex items-center gap-3 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg',
        DENSITY.rowPad, t.portalCard)}
    >
      <IconTile icon={Stamp} accent={verdict ? 'slate' : hue} size="sm" />
      <span className="min-w-0 flex-1">
        <span className={cx('block text-sm font-medium truncate', t.text)}>{approval.subject || 'Approval request'}</span>
        <span className={cx('block text-xs truncate', t.textMuted)}>
          {verdict
            ? joinParts([verdict.verdict === 'approved' ? 'You approved this' : 'You declined this', fmtWhen(verdict.at)])
            : 'Waiting on your decision'}
        </span>
      </span>
      <span className="flex items-center gap-2.5 flex-shrink-0">
        {verdict
          ? <StatusPill status={approval.state} />
          : <Chip accent={hue}>Needs you</Chip>}
        <ChevronRight size={ICON.md} className={cx('opacity-0 group-hover:opacity-100 transition-opacity', c.fg)} />
      </span>
    </button>
  );
}

/* ==================================================================== *
 * Approvals — the place a decision waits, and stays once it is made.
 * ==================================================================== */

function ApprovalsScreen({ waiting, decided, meId, requester, onOpen }) {
  return (
    <>
      <PageBand
        icon={Stamp}
        hue={entityHue('approval')}
        eyebrow="Approvals"
        title={waiting.length
          ? `${plural(waiting.length, 'approval', 'approvals')} waiting on you`
          : 'Nothing is waiting on you'}
        sub={requester ? `Decisions other people need from ${requester.name}.` : null}
      />

      <div className={cx(WIDE, 'pb-16 space-y-10')}>
        <section>
          {waiting.length === 0 ? (
            <EmptyState icon={Stamp} title="Nothing to decide"
              hint="When something needs your sign-off it appears here, and on the home page." />
          ) : (
            <div className={DENSITY.rowGap}>
              {waiting.map(ap => (
                <ApprovalRow key={ap.id} approval={ap} onOpen={() => onOpen(ap.id)} />
              ))}
            </div>
          )}
        </section>

        {decided.length > 0 && (
          <section>
            <SectionHead eyebrow="Decided by you" title={plural(decided.length, 'decision', 'decisions')} />
            <div className={DENSITY.rowGap}>
              {decided.map(ap => (
                <ApprovalRow key={ap.id} approval={ap} verdict={myVerdict(ap, meId)} onOpen={() => onOpen(ap.id)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

/**
 * THE HERO — the same shape behind both doors.
 *
 * The help centre leads with the form's own headline; the service catalog asks
 * the ordering question instead, and the search says which of the two it is
 * about to look through. `doors` sits directly under the search: search first
 * for the person who knows the words for their problem, the two doors
 * immediately after for the person who does not.
 *
 * It carries no list of its own any more. A summary of the requester's open
 * work used to hang below the doors, but the full list now owns the space under
 * the hero — a four-row teaser above a complete list is the same rows twice.
 *
 * It is a little shorter than it was. The doors beneath it grew their first
 * tier, and the air came out of the hero rather than out of the requester's
 * own work underneath: this band is the one place on the page with room to
 * give.
 */
function PortalHero({
  door, form, external, orgName, query, onQuery, results,
  onAtom, onThing, doors,
}) {
  const { t, dark } = useTheme();
  const services = door.scope !== 'help';
  const headline = services ? door.headline : (form.headline || form.name || door.headline);
  /* D17 extended (2026-12-11): the supporting line is not printed unless the
   * portal turns it on (`showSubhead`, W17.10.3). The services door never had one. */
  const look = usePortalLook();
  const sub = !services && look.showSubhead ? (form.subhead || form.description || null) : null;

  return (
    <section className="relative">
      <HeroBackdrop />
      <div className={cx('relative text-center', WIDE, 'pt-10 pb-10 sm:pt-12 sm:pb-12')}>
        {/* D15: no pill naming the help center above the headline — the
            portal header already carries the company and the portal's name. */}
        <h1 className={cx('text-4xl sm:text-5xl font-semibold tracking-tight text-balance', t.text)}>
          {headline}
        </h1>

        {sub && (
          <p className={cx('mt-3 text-base leading-relaxed max-w-3xl mx-auto text-pretty', t.textSecondary)}>
            {sub}
          </p>
        )}

        <div className="mt-6 max-w-2xl mx-auto">
          <PortalSearch
            size="lg"
            value={query}
            onChange={onQuery}
            results={results}
            placeholder={door.search}
            onAtom={onAtom}
            onThing={onThing}
          />
        </div>

        {doors}
      </div>
    </section>
  );
}

/* ==================================================================== *
 * THE TWO FRONT DOORS
 *
 * The fix for the complaint that started this: two identically-sized pills in a
 * tab strip cannot tell anybody which one they want. These can, because each one
 * says the sentence its person arrived holding —
 *
 *     "Something is wrong, or I have a question"   → Get Help
 *     "I want something"                           → Service Catalog
 *
 * — and then proves it is worth clicking with a fact counted off the seed rather
 * than a promise.
 *
 * EACH DOOR NOW SHOWS ITS OWN FIRST TIER (R9, approved 2026-11-27). The door
 * used to be a button that opened a card listing these same rows, which made it
 * a click spent before the catalog had narrowed at all: an item was four clicks
 * from this page and a submitted request ten. The rows are on the door, so the
 * first click is already a choice — Category › Sub-category › Item is three.
 * Where a portal has a single product or a single category, the door shows that
 * one's children instead, because a list of one is not a choice either.
 *
 * This touches the ruling of 2026-08-17, which took first-tier names off this
 * page as a THIRD route into a drill both doors already opened. They are not a
 * third route here: they are the two doors themselves, and the requester's own
 * work keeps the whole space under them.
 *
 * A door is therefore no longer a control. It is a heading with a list under
 * it, and every row in the list opens the card on that row.
 * ==================================================================== */

function DoorCards({ facts, help, services }) {
  return (
    <div className="mt-7 max-w-4xl mx-auto grid gap-4 sm:grid-cols-2 text-left items-start">
      {/* D17: neither door carries a footer count. */}
      <DoorCard door={DOOR.help} fact={null} tier={help} />
      <DoorCard door={DOOR.services} fact={null} tier={services} />
    </div>
  );
}

/**
 * One door. The accent is the entity hue of what lies behind it — knowledge for
 * Get Help, orderable items for the catalog — so the colour has already told you
 * which world you are entering before you read the words. Since D16 the hue
 * sits on the icon tile only: no bar along the top edge, rows split by hairlines
 * instead of each in its own box, and the tagline in muted text without quotes.
 */
function DoorCard({ door, fact, tier }) {
  const { t, a } = useTheme();
  const c = a(door.hue);
  const Glyph = door.icon;
  const FactGlyph = door.factIcon;

  return (
    <section
      aria-label={door.label}
      className={cx('relative rounded-3xl border overflow-hidden text-left flex flex-col p-5 shadow-sm', t.bgCard, t.border)}
    >
      <div className="flex items-center gap-3.5">
        <span className={cx('w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0', c.softStrong)}>
          <Glyph size={ICON.tile} className={c.fg} />
        </span>
        <div className="min-w-0">
          <h2 className={cx('text-lg font-semibold tracking-tight leading-tight', t.text)}>{door.label}</h2>
          <p className={cx('text-sm leading-snug', t.textMuted)}>{door.question}</p>
        </div>
      </div>

      {/* D17 extended: no question line ("Where do you need help?") — the
          title and tagline above already say it. A door narrowed to one
          product still names that product. */}
      {tier.title && tier.title !== door.tierTitle
        ? <p className={cx('mt-4 mb-1.5 text-xs font-medium', t.textMuted)}>{tier.title}</p>
        : <span className="block mt-3" aria-hidden />}
      {tier.rows.length === 0 ? (
        <p className={cx('text-sm py-2', t.textMuted)}>Nothing has been made available to you here yet.</p>
      ) : (
        <ul className={cx('divide-y', t.divide)}>
          {tier.rows.map(row => (
            <li key={row.id}><DoorTierRow row={row} /></li>
          ))}
        </ul>
      )}

      {fact && (
        <p className={cx('mt-4 pt-3 flex items-center gap-2 text-xs border-t', t.textMuted, t.border)}>
          <FactGlyph size={ICON.xs} className="flex-shrink-0" />
          {fact}
        </p>
      )}
    </section>
  );
}

/**
 * ONE FIRST-TIER OPTION ON A DOOR.
 *
 * A compact cousin of the long pill the card uses: same anatomy — tinted glyph,
 * name, one quiet fact, a chevron — at a height that lets a door carry five of
 * them without pushing the requester's own work off the page. The chevron is
 * drawn twice and cross-faded, for the reason OptionRow gives: an accent class
 * cannot be put behind `group-hover:` without interpolating it.
 */
function DoorTierRow({ row }) {
  const { t, a } = useTheme();
  const c = a(row.hue);
  const Glyph = row.icon;
  return (
    <button
      onClick={row.onOpen}
      className={cx('group w-full flex items-center gap-3 px-2.5 py-2 text-left transition-colors', t.bgHover)}
    >
      <span className={cx('p-1.5 rounded-lg flex-shrink-0', c.softStrong)}>
        <Glyph size={ICON.md} className={c.fg} />
      </span>
      <span className={cx('flex-1 min-w-0 text-sm font-medium truncate', t.text)}>{row.name}</span>
      {row.note && <span className={cx('text-[11px] flex-shrink-0 tabular-nums', t.textMuted)}>{row.note}</span>}
      <span aria-hidden className="relative flex-shrink-0 w-4 h-4">
        <ChevronRight size={ICON.md}
          className={cx('absolute inset-0 transition-opacity group-hover:opacity-0', t.textMuted)} />
        <ChevronRight size={ICON.md}
          className={cx('absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100', c.fg)} />
      </span>
    </button>
  );
}

/** The compact hero every deeper page opens with, so the language holds. */
function PageBand({ icon: Glyph, hue = 'purple', eyebrow, title, sub, meta, actions }) {
  const { t } = useTheme();
  return (
    <section className="relative">
      <HeroBackdrop compact />
      <div className={cx('relative', WIDE, 'pt-10 pb-9')}>
        <div className="flex items-start gap-4">
          {Glyph && <IconTile icon={Glyph} accent={hue} size="lg" className="mt-1" />}
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <p className={cx('text-xs font-medium mb-2', t.textMuted)}>{eyebrow}</p>
            )}
            <h1 className={cx('text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-balance', t.text)}>
              {title}
            </h1>
            {sub && (
              <p className={cx('mt-3 text-base leading-relaxed max-w-2xl text-pretty', t.textSecondary)}>{sub}</p>
            )}
            {meta && <div className="mt-4 flex items-center gap-2 flex-wrap">{meta}</div>}
          </div>
          {actions && <div className="flex-shrink-0 flex items-center gap-2">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

function SectionHead({ eyebrow, title, hint, action, className }) {
  const { t } = useTheme();
  return (
    <div className={cx('flex items-end justify-between gap-4 flex-wrap mb-6', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className={cx('text-xs font-medium mb-2', t.textMuted)}>{eyebrow}</p>
        )}
        <h2 className={cx('text-2xl font-semibold tracking-tight', t.text)}>{title}</h2>
        {hint && <p className={cx('mt-2 text-sm leading-relaxed max-w-2xl', t.textSecondary)}>{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/** The same head, sized for the inside of the card. */
function LeafSectionHead({ eyebrow, title, hint }) {
  const { t } = useTheme();
  return (
    <div className="mb-3">
      {eyebrow && (
        <p className={cx('text-xs font-medium mb-1', t.textMuted)}>{eyebrow}</p>
      )}
      <h3 className={cx('text-lg font-semibold tracking-tight', t.text)}>{title}</h3>
      {hint && <p className={cx('mt-1 text-sm leading-relaxed', t.textSecondary)}>{hint}</p>}
    </div>
  );
}

/* ==================================================================== *
 * Search — the primary action on a help centre, sized like it.
 * ==================================================================== */

const SEARCH_SIZE = {
  lg: { box: 'rounded-2xl px-5 py-4 gap-3 shadow-xl', input: 'text-base sm:text-lg', icon: ICON.xl },
  sm: { box: 'rounded-xl px-3.5 py-2 gap-2.5 shadow-sm', input: 'text-sm', icon: ICON.md },
};

function PortalSearch({ size = 'lg', value, onChange, results, placeholder, onAtom, onThing }) {
  const { t, a } = useTheme();
  const c = a('purple');
  const [focused, setFocused] = useState(false);
  const dims = SEARCH_SIZE[size] || SEARCH_SIZE.lg;

  /* The suggestion popover is a real popover, so it dismisses on Escape and on a
   * click outside — the DS hook, not a bespoke listener. The ref goes on the
   * wrapper rather than the panel so clicking back into the input is "inside". */
  const wrap = useDismiss(!!results, () => onChange(''));
  const live = focused || !!value;

  return (
    <div ref={wrap} className="relative">
      <div className={cx('flex items-center border transition-colors', dims.box, t.bgInput,
        live ? c.borderStrong : t.borderLight)}>
        <Search size={dims.icon} className={cx('flex-shrink-0', live ? c.fg : t.textMuted)} />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          aria-label={placeholder}
          className={cx('flex-1 min-w-0 bg-transparent outline-none', dims.input, t.text)}
        />
        {value && (
          <button onClick={() => onChange('')} aria-label="Clear search"
            className={cx('p-1 rounded-full flex-shrink-0', t.textMuted, t.bgHover)}>
            <X size={ICON.md} />
          </button>
        )}
      </div>
      {results && (
        <SearchSuggestions
          results={results}
          onAtom={onAtom}
          onThing={onThing}
          onDismiss={() => onChange('')}
        />
      )}
    </div>
  );
}

function SearchSuggestions({ results, onAtom, onThing, onDismiss }) {
  const { t, a } = useTheme();
  /* Ask the registry, don't name the hue: an article is whatever colour knowledge
   * is, and an orderable thing is whatever colour an item is. */
  const atomTone = a(entityHue('article'));
  const itemTone = a(entityHue('item'));
  const empty = !results.atoms.length && !results.things.length;

  return (
    <div className={cx('absolute left-0 right-0 top-full mt-2 z-40 rounded-2xl border shadow-2xl overflow-hidden text-left',
      t.modal, t.borderLight)}>
      {empty ? (
        <div className={cx('px-4 py-5 text-sm text-center', t.textMuted)}>
          Nothing matched here. Try the other tab, or browse the areas below.
        </div>
      ) : (
        <div className="max-h-[24rem] overflow-auto py-1">
          {results.atoms.length > 0 && (
            <>
              <div className={cx('px-4 py-2 flex items-center justify-between border-b', t.borderLight)}>
                <GroupLabel>Suggested answers</GroupLabel>
                <span className={cx('text-[10px]', t.textMuted)}>{results.atoms.length} shown</span>
              </div>
              {results.atoms.map(k => (
                <button key={k.id} onClick={() => onAtom(k)}
                  className={cx('w-full text-left flex items-start gap-3 px-4 py-3', t.bgHover)}>
                  <BookOpen size={ICON.md} className={cx('flex-shrink-0 mt-0.5', atomTone.fg)} />
                  <span className="min-w-0 flex-1">
                    <span className={cx('block text-sm font-medium truncate', t.text)}>{k.title}</span>
                    <span className={cx('block text-xs truncate mt-0.5', t.textMuted)}>{k.summary}</span>
                  </span>
                  <span className="flex items-center gap-1.5 flex-shrink-0">
                    <EntityTag kind={k.format === 'guide' ? 'guide' : 'article'} />
                    {k.minutes ? <span className={cx('text-[10px] tabular-nums', t.textMuted)}>{k.minutes}m</span> : null}
                  </span>
                </button>
              ))}
            </>
          )}
          {results.things.length > 0 && (
            <>
              <div className={cx('px-4 py-2 border-b border-t', t.borderLight)}>
                <GroupLabel>{results.thingLabel}</GroupLabel>
              </div>
              {results.things.map(thing => (
                <SearchThingRow key={thing.id} thing={thing} tone={itemTone} onOpen={onThing} />
              ))}
            </>
          )}
        </div>
      )}
      <button onClick={onDismiss}
        className={cx('w-full px-4 py-2 text-[11px] border-t', t.borderLight, t.textMuted, t.bgHover)}>
        Clear search
      </button>
    </div>
  );
}

function SearchThingRow({ thing, tone, onOpen }) {
  const { t } = useTheme();
  const Glyph = thing.icon || Circle;
  return (
    <button onClick={() => onOpen(thing)}
      className={cx('w-full text-left flex items-center gap-3 px-4 py-3', t.bgHover)}>
      <Glyph size={ICON.md} className={cx('flex-shrink-0', tone.fg)} />
      <span className="min-w-0 flex-1">
        <span className={cx('block text-sm font-medium truncate', t.text)}>{thing.name}</span>
        <span className={cx('block text-xs truncate mt-0.5', t.textMuted)}>{thing.path}</span>
      </span>
      <ChevronRight size={ICON.base} className={cx('flex-shrink-0', t.textMuted)} />
    </button>
  );
}

/* ==================================================================== *
 * THE LONG PILL — one option, one full-width row.
 *
 * v1's option list, restored: every choice in this portal is a row spanning the
 * reading column, stacked one per line, never a grid of boxes. A grid asks you
 * to scan in two dimensions and sizes every option identically whatever it
 * carries; a stack of rows is read top to bottom in one pass, which is the
 * shape of "pick one of these".
 *
 * The anatomy is fixed so every list in the portal is the same object: a tinted
 * icon tile, a name, a quiet secondary line, an optional meta line of facts, an
 * optional trailing group of VALUE chips, and a chevron.
 *
 * The chevron is muted at rest and accent on hover. It is drawn twice and
 * cross-faded rather than given a `group-hover:` colour, because the accent
 * class comes from a(hue) at runtime and interpolating one would compile to
 * nothing at all.
 * ==================================================================== */

function OptionRow({ icon: Glyph, hue = 'gray', name, secondary, meta, trailing, emphasise, onClick }) {
  const { t, a } = useTheme();
  const c = a(hue);
  return (
    <button
      onClick={onClick}
      className={cx('group w-full flex items-center gap-4 rounded-2xl border text-left shadow-sm',
        'transition-all duration-200 hover:shadow-lg', DENSITY.cardPad, t.portalCard,
        emphasise && c.borderStrong)}
    >
      <span className={cx('p-3 rounded-xl flex-shrink-0', c.softStrong)}>
        <Glyph size={ICON.lg} className={c.fg} />
      </span>

      <span className="flex-1 min-w-0">
        <span className={cx('block font-medium leading-snug', t.text)}>{name}</span>
        {secondary && (
          <span className={cx('block text-xs mt-0.5 leading-relaxed line-clamp-2', t.textMuted)}>{secondary}</span>
        )}
        {meta && (
          <span className={cx('mt-1.5 flex items-center gap-x-3 gap-y-1 flex-wrap text-[11px]', t.textMuted)}>
            {meta}
          </span>
        )}
      </span>

      {trailing && (
        <span className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end max-w-[45%]">{trailing}</span>
      )}

      <span aria-hidden className="relative flex-shrink-0 w-4 h-4">
        <ChevronRight size={ICON.md}
          className={cx('absolute inset-0 transition-opacity group-hover:opacity-0', t.textMuted)} />
        <ChevronRight size={ICON.md}
          className={cx('absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100', c.fg)} />
      </span>
    </button>
  );
}

/** One fact on a row's meta line — an icon and a value, never a bare number. */
function OptionFact({ icon: Glyph, children, className }) {
  return (
    <span className={cx('flex items-center gap-1.5', className)}>
      {Glyph && <Glyph size={ICON.xs} className="flex-shrink-0" />}
      {children}
    </span>
  );
}

/**
 * ONE CATALOG NODE AS A ROW — product, subcategory or item.
 *
 * It carries everything the card version carried: the description, the counts
 * that say how much sits under it, and the Popular flag. The counts are plain
 * facts on the meta line rather than chips, because a chip carries a VALUE and
 * "3 categories" is a number.
 */
function NodeOptionRow({ node, stats: statsFor, onPick }) {
  const stats = statsFor(node);
  return (
    <OptionRow
      icon={nodeIcon(node)}
      hue={entityHue(node.type)}
      name={node.name}
      secondary={node.description}
      meta={<>
        {node.type === 'product' && stats.children > 0 && (
          <OptionFact icon={Layers}>{plural(stats.children, 'category', 'categories')}</OptionFact>
        )}
        {node.type === 'product' && stats.items > 0 && (
          <OptionFact icon={Circle}>{plural(stats.items, 'service', 'services')}</OptionFact>
        )}
        {node.type === 'subcategory' && stats.children > 0 && (
          <OptionFact icon={Circle}>{plural(stats.children, 'service', 'services')}</OptionFact>
        )}
        {stats.help > 0 && <OptionFact icon={BookOpen}>{plural(stats.help, 'answer', 'answers')}</OptionFact>}
        {stats.intakes > 0 && <OptionFact icon={FileQuestion}>{plural(stats.intakes, 'form', 'forms')}</OptionFact>}
        {node.fulfillment && <OptionFact icon={Clock}>{node.fulfillment}</OptionFact>}
      </>}
      trailing={node.popular ? <Chip accent="amber" icon={Sparkles}>Popular</Chip> : null}
      onClick={() => onPick(node)}
    />
  );
}

/**
 * A HELP BROWSE LEVEL, INSIDE THE CARD.
 *
 * A LIST OF CHOICES, SO IT IS A LIST — full-width rows stacked one per line,
 * not a two-up grid of boxes: this is "pick one", and it reads top to bottom in
 * a single pass. The step label lives in the card header, so the body only has
 * to say what to do — and what it says depends on what it is listing.
 */
function LeafHelpBrowse({ node, nodes, stats, onPick }) {
  const { t } = useTheme();
  const hint = TIER_HINT[nodes[0]?.type] || TIER_HINT.item;
  return (
    <div className="space-y-5">
      {node?.description && (
        <p className={cx('text-[15px] leading-relaxed', t.textSecondary)}>{node.description}</p>
      )}
      <div>
        <LeafSectionHead
          title={nodes.length ? 'Choose one' : 'Nothing here yet'}
          hint={nodes.length ? hint : undefined}
        />
        {nodes.length === 0 ? (
          <EmptyState icon={Folder} title="Nothing here yet"
            hint="Try another section, or go back and search." />
        ) : (
          <div className={OPTION_STACK}>
            {nodes.map(n => <NodeOptionRow key={n.id} node={n} stats={stats} onPick={onPick} />)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================================================================== *
 * Browse — Service Catalog
 *
 * A different shape from the help tree because it answers a different question.
 * Two levels only, and the item carries a price, a delivery time and a sign-off
 * rather than an article and a symptom picker.
 * ==================================================================== */

/**
 * ONE SERVICE CATEGORY AS A ROW.
 *
 * A category groups orderable things, so it is coloured like the grouping level
 * of the other catalog. The registry decides, not this file.
 */
function ServiceCategoryOptionRow({ category, items, onPick }) {
  const free = items.filter(i => !Number(i.price)).length;
  const approvals = items.filter(i => i.approvalPolicyId).length;
  return (
    <OptionRow
      icon={serviceGlyph(category.icon, Boxes)}
      hue={entityHue('product')}
      name={category.name}
      secondary={category.description}
      meta={<>
        <OptionFact icon={Package}>{plural(items.length, 'service', 'services')}</OptionFact>
        {free > 0 && <OptionFact icon={DollarSign}>{free} at no charge</OptionFact>}
        {approvals > 0 && <OptionFact icon={Stamp}>{approvals} need sign-off</OptionFact>}
      </>}
      onClick={() => onPick(category.id)}
    />
  );
}

/**
 * ONE ORDERABLE SERVICE AS A ROW.
 *
 * Price, recurrence and delivery sit on the meta line; the named approval and
 * the Popular flag are trailing chips. Every fact the card carried is still
 * here — a person choosing between two laptops still sees what each costs and
 * when it turns up, without opening either.
 */
function ServiceItemOptionRow({ item, policy, onPick }) {
  const { a } = useTheme();
  const c = a(entityHue('item'));
  const price = fmtMoney(item.price) || 'No charge';
  const recurring = fmtRecurring(item);
  const delivery = fmtDelivery(item.deliveryDays);

  return (
    <OptionRow
      icon={serviceGlyph(item.icon)}
      hue={entityHue('item')}
      name={item.name}
      secondary={item.shortDescription}
      meta={<>
        <OptionFact icon={DollarSign} className={cx('font-semibold', c.fg)}>{price}</OptionFact>
        {recurring && <OptionFact>then {recurring}</OptionFact>}
        {delivery && <OptionFact icon={Truck}>{delivery}</OptionFact>}
      </>}
      trailing={<>
        {item.popular && <Chip accent="amber" icon={Sparkles}>Popular</Chip>}
        {/* The chip carries the VALUE — the policy that will run — not a count
            and not a generic label, and it appears BEFORE the form so nobody
            fills one in to discover it needs their director. The name only
            falls back to the generic wording when the policy is missing. */}
        {item.approvalPolicyId && (
          <Chip
            accent={entityHue('approval')}
            icon={Stamp}
            title={policy ? `Approval required — ${policy.name}` : 'Approval required'}
          >
            {policy?.name || 'Approval required'}
          </Chip>
        )}
      </>}
      onClick={() => onPick(item.id)}
    />
  );
}

/** The things in one category, inside the card. */
function LeafServiceItems({ category, items, policies, onPick }) {
  const { t } = useTheme();
  return (
    <div className="space-y-5">
      {category?.description && (
        <p className={cx('text-[15px] leading-relaxed', t.textSecondary)}>{category.description}</p>
      )}
      <div>
        <LeafSectionHead title={items.length ? 'Choose what to order' : 'Nothing here yet'} />
        {items.length === 0 ? (
          <EmptyState icon={Package} title="Nothing published in this category" />
        ) : (
          <div className={OPTION_STACK}>
            {items.map(item => (
              <ServiceItemOptionRow
                key={item.id}
                item={item}
                policy={policies.find(p => p.id === item.approvalPolicyId) || null}
                onPick={onPick}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * THE SERVICE CATALOG TAB — everything that can be ordered, by category.
 *
 * Where a portal offers a single category its items ARE the first tier, here as
 * on the door: a grid of one card is a click that narrows nothing.
 */
function ServiceCategoriesScreen({ categories, items, sole, policies, onPick, onItem }) {
  return (
    <section className={cx(WIDE, 'pt-8 pb-16')}>
      <SectionHead
        eyebrow={sole ? sole.name : 'Browse'}
        title={DOOR.services.pageTitle}
        hint={sole ? sole.description : DOOR.services.browseHint}
      />
      {categories.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Nothing to order yet"
          hint="Nothing has been made available to you here." />
      ) : sole ? (
        <div className={cx(OPTION_COL, OPTION_STACK)}>
          {items.filter(i => i.categoryId === sole.id).map(item => (
            <ServiceItemOptionRow
              key={item.id}
              item={item}
              policy={(policies || []).find(p => p.id === item.approvalPolicyId) || null}
              onPick={onItem}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-4 items-stretch">
          {categories.map(cat => (
            <ServiceCategoryCard
              key={cat.id}
              category={cat}
              items={items.filter(i => i.categoryId === cat.id)}
              onPick={onPick}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ServiceCategoryCard({ category, items, onPick }) {
  const { t, a } = useTheme();
  /* A category groups orderable things, so it is coloured like the grouping
     level of the other catalog. The registry decides, not this file. */
  const hue = entityHue('product');
  const c = a(hue);
  const Glyph = serviceGlyph(category.icon, Boxes);
  const free = items.filter(i => !Number(i.price)).length;
  const approvals = items.filter(i => i.approvalPolicyId).length;

  return (
    <button
      onClick={() => onPick(category.id)}
      className={cx('group relative text-left rounded-2xl border overflow-hidden p-5 flex flex-col',
        'flex-1 basis-[18rem] min-w-[16rem] shadow-sm',
        'transition-transform duration-200 hover:-translate-y-1 hover:shadow-xl', t.portalCard)}
    >
      <span aria-hidden className={cx('absolute inset-x-0 top-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity', c.rail)} />
      <span aria-hidden className={cx('absolute inset-0 rounded-2xl border-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity', c.borderStrong)} />

      <span className="flex items-start justify-between gap-3">
        <IconTile icon={Glyph} accent={hue} size="lg" />
        <ChevronRight size={ICON.lg}
          className={cx('mt-2 flex-shrink-0 -translate-x-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all', c.fg)} />
      </span>

      <span className={cx('mt-4 block text-base font-semibold leading-snug text-balance', t.text)}>{category.name}</span>
      <span className={cx('mt-2 block text-sm leading-relaxed line-clamp-2 min-h-[2.75rem]', t.textSecondary)}>
        {category.description}
      </span>

      <span className={cx('mt-auto pt-4 flex items-center gap-x-4 gap-y-1 flex-wrap text-xs border-t', t.textMuted, t.border)}>
        <span className="flex items-center gap-1.5">
          <Package size={ICON.xs} />{plural(items.length, 'service', 'services')}
        </span>
        {free > 0 && (
          <span className="flex items-center gap-1.5"><DollarSign size={ICON.xs} />{free} at no charge</span>
        )}
        {approvals > 0 && (
          <span className="flex items-center gap-1.5"><Stamp size={ICON.xs} />{approvals} need sign-off</span>
        )}
      </span>
    </button>
  );
}

/* ==================================================================== *
 * THE CONTAINED CARD
 *
 * v1's shape, in the new language: a blurred overlay; a centred card with a
 * pinned header (close left, title optically centred, spacer right, and the
 * trail beneath), a scrolling body whose reading column stays near 70
 * characters inside the wider card, and a pinned footer carrying Back and the
 * one primary action.
 *
 * IT HOLDS A WHOLE DRILL, not just a leaf, so the frame must stay perfectly
 * still while its CONTENT changes. The card is therefore mounted for the life of
 * the journey and only <LeafLevel> is keyed — one continuous surface rather than
 * a stack of dialogs. Motion is per MOTION above: declared entry, held exit,
 * nothing at all under prefers-reduced-motion.
 *
 * EVERY RECORD IN THE PORTAL OPENS IN THIS CARD — a request, an approval, a
 * course and its lessons as well as the drill. They used to open three other
 * ways (a second kind of dialog with its close on the other side, and a page
 * with its own Back bar), which was four ways of moving in one module.
 *
 * IT STARTS BELOW THE PREVIEW STRIP (STRIP.below). The strip is not part of the
 * portal, and the way back to the app that lives on it has to stay reachable
 * while a card is open.
 *
 * It composes rather than reuses <Modal> for two reasons — the header is the v1
 * arrangement rather than the admin one, and the guide viewer wants the full
 * width of the card while prose does not. The dialog contract is the DS shell's,
 * implemented by useDialogShell: Escape closes, Tab is trapped, background
 * scroll is locked, focus returns to the opener.
 * ==================================================================== */

function LeafCard({ accent, eyebrow, title, subtitle, crumbs, wide, levelKey, onClose, returnFocusTo, footer, children }) {
  const { t, a } = useTheme();
  const c = a(accent);
  const trail = (crumbs || []).slice(0, -1);
  const reduced = usePrefersReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const exitTimer = useRef(null);

  useEffect(() => () => { if (exitTimer.current) clearTimeout(exitTimer.current); }, []);

  /* Exit is the entry gesture reversed, and it has to FINISH before the address
   * that renders this card is rewritten — hence the timer. It is cleared on
   * unmount so a card closed some other way (the browser's Back, a link) never
   * calls into a dead component. */
  const requestClose = () => {
    /* Reduced motion means NO motion: close immediately rather than running the
     * same animation faster. */
    if (reduced) { onClose(); return; }
    if (leaving) return;
    setLeaving(true);
    exitTimer.current = setTimeout(onClose, MOTION.exitMs);
  };

  const shell = useDialogShell(true, requestClose, levelKey, returnFocusTo);

  return createPortal(
    <div
      /* Clicking the backdrop dismisses, the way every modal in the app does.
         Guarded on the target so a drag that ends outside the card does not.
         Fading the overlay fades the blur with it, which is what makes the page
         behind appear to soften rather than to snap out of focus. */
      onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}
      className={cx('fixed inset-x-0 bottom-0 flex items-center justify-center p-4 backdrop-blur-sm overscroll-contain',
        STRIP.below, t.overlay, LAYOUT.zModal,
        /* A card that is on its way out must not still take clicks. Without
           this the 160ms exit is a window in which Back, a crumb or the footer
           action can still fire into a card that is about to be thrown away. */
        !reduced && cx('transition-opacity duration-200 ease-out',
          leaving ? 'opacity-0 pointer-events-none' : 'opacity-100 starting:opacity-0'))}
    >
      <div
        ref={shell.ref}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        tabIndex={-1}
        className={cx('w-full max-w-4xl h-full max-h-[90vh] rounded-3xl border-2 shadow-2xl',
          'flex flex-col overflow-hidden outline-none', t.modal, c.borderStrong,
          !reduced && cx('transition-transform duration-200 ease-out',
            leaving ? 'scale-[0.97]' : 'scale-[1] starting:scale-[0.97]'))}
      >
        {/* PINNED HEADER. The close control sits left and a spacer of equal width
            sits right, so the title is optically centred rather than merely
            centred in whatever space is left over. The trail sits under it —
            this card holds a whole drill, so where you are has to be legible
            without leaving it. */}
        <header className={cx(DENSITY.modalHeaderPad, 'flex-shrink-0 border-b', t.border, c.soft)}>
          <div className="flex items-center gap-3">
            <span className="w-20 flex-shrink-0 flex justify-start">
              <IconButton icon={X} label="Close" onClick={requestClose} />
            </span>
            <span className="min-w-0 flex-1 text-center">
              {eyebrow && (
                <span className={cx('block text-xs font-medium', t.textMuted)}>
                  {eyebrow}
                </span>
              )}
              <h2 className={cx('text-base sm:text-lg font-semibold leading-tight truncate', t.text)}>{title}</h2>
              {subtitle && <span className={cx('block text-xs truncate mt-0.5', t.textMuted)}>{subtitle}</span>}
            </span>
            <span aria-hidden className="w-20 flex-shrink-0" />
          </div>
          {trail.length > 0 && (
            <div className="mt-2.5 flex justify-center">
              <CardTrail crumbs={trail} />
            </div>
          )}
        </header>

        <div ref={shell.bodyRef}
          className={cx('flex-1 min-h-0 overflow-auto overscroll-contain', DENSITY.modalBodyPad)}>
          <div className={cx('mx-auto w-full', wide ? 'max-w-3xl' : 'max-w-2xl')}>
            <LeafLevel key={levelKey} reduced={reduced}>{children}</LeafLevel>
          </div>
        </div>

        {footer && (
          <footer className={cx(DENSITY.modalFooterPad, 'flex-shrink-0 border-t flex items-center justify-between gap-3 flex-wrap',
            t.border)}>
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * THE CARD'S TRAIL — EVERY CRUMB IS A WAY UP.
 *
 * The trail stops one short of where you are: the last crumb is always the level
 * you are on, which the <h2> above already says, and printing both put the same
 * words twice in the same header.
 *
 * It used to be handed to the shared <Breadcrumbs>, which treats the LAST crumb
 * it is given as the current page — plain text, aria-current, click ignored. So
 * the one level the trail could not reach was the one directly above, and at the
 * first level of a drill its only crumb was dead (audit 2026-11-27). Every crumb
 * here is above the current level, so every one of them is a control.
 */
function CardTrail({ crumbs }) {
  const { t, a } = useTheme();
  const c = a('purple');
  return (
    <nav className="flex items-center justify-center gap-1.5 flex-wrap text-sm" aria-label="Breadcrumb">
      {crumbs.map((crumb, i) => (
        <span key={i} className="flex items-center gap-1.5 min-w-0">
          {i > 0 && <ChevronRight size={ICON.xs} aria-hidden className={cx('flex-shrink-0', t.textMuted)} />}
          <button onClick={crumb.go} className={cx('truncate max-w-[16rem] hover:underline', c.fg)}>
            {crumb.name}
          </button>
        </span>
      ))}
    </nav>
  );
}

/** A card whose record is not this reader's to open, or is not there at all. */
function MissingCard({ accent, title, hint, onClose, returnFocusTo }) {
  return (
    <LeafCard
      accent={accent}
      title={title}
      levelKey="missing"
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      footer={<><span /><Button variant="grad" module="portal" onClick={onClose}>Close</Button></>}
    >
      <EmptyState icon={FileQuestion} title={title} hint={hint} />
    </LeafCard>
  );
}

/**
 * ONE LEVEL'S CONTENT.
 *
 * Keyed by the level, so it mounts fresh and slides in while the frame around it
 * — border, header, footer — does not move at all. That is the difference
 * between drilling through one continuous surface and opening a stack of
 * dialogs, and it is the whole reason the card can hold the entire journey.
 *
 * THE ENTRY IS DECLARED, NOT DRIVEN. Its resting state is the VISIBLE one and
 * `starting:` supplies the frame to animate from, so a browser that never runs
 * the transition — an older engine, a throttled tab — still shows the content.
 * The obvious alternative, flipping a class on requestAnimationFrame, fails
 * exactly the wrong way: a frame that never arrives leaves a card that is open,
 * focused, scroll-locked and completely invisible.
 */
function LeafLevel({ reduced, children }) {
  if (reduced) return <div>{children}</div>;
  return (
    <div className="transition duration-200 ease-out opacity-100 translate-y-0 starting:opacity-0 starting:translate-y-2">
      {children}
    </div>
  );
}

/**
 * The footer is contextual, but its grammar never changes: a way back on the
 * left, the ONE primary action on the right. The gradient lives on that primary
 * action and nowhere else inside the card.
 */
function LeafFooter({ frame, onBack, onClose, backLabel, primary, resolve, onRequests }) {
  const { t } = useTheme();

  /* Reading an atom: the resolve question rides the footer bar rather than
   * sitting in a card of its own above it. It is the one decision the reader has
   * to make, and it belongs with the other controls, not stacked on top of them. */
  if (frame?.type === 'atom' && resolve) {
    return (
      <>
        <Button variant="outline" icon={ArrowLeft} onClick={onBack}>{backLabel}</Button>
        <div className="flex items-center gap-3 min-w-0">
          <span className={cx('text-sm font-medium truncate', t.text)}>Did this resolve your issue?</span>
          <Button variant="solid" accent={statusMeta('resolved').hue} icon={ThumbsUp} onClick={resolve.onYes}>
            Yes, all done
          </Button>
          <Button variant="soft" accent={entityHue('ticket')} icon={ThumbsDown} onClick={resolve.onNo}>
            No, I need help
          </Button>
        </div>
      </>
    );
  }

  /* The receipt's footer is the requester's own: where their requests live,
   * and Done. The button that opened the internal desk from here — on a
   * customer's receipt as well as an employee's — is on the preview strip now,
   * where a demo control belongs. */
  if (frame?.type === 'receipt') {
    return (
      <>
        <Button variant="ghost" icon={Inbox} onClick={onRequests}>See my requests</Button>
        <Button variant="grad" module="portal" onClick={onClose}>Done</Button>
      </>
    );
  }

  if (frame?.type === 'resolved') {
    return (
      <>
        <Button variant="outline" icon={ArrowLeft} onClick={onBack}>Back</Button>
        <Button variant="grad" module="portal" onClick={onClose}>Done</Button>
      </>
    );
  }

  return (
    <>
      <Button variant="outline" icon={ArrowLeft} onClick={onBack}>{backLabel}</Button>
      {primary && (
        <Button variant="grad" module="portal" size="lg" icon={primary.icon} onClick={primary.onClick}>
          {primary.label}
        </Button>
      )}
    </>
  );
}

/* ==================================================================== *
 * Level 1 — the item, help above forms
 * ==================================================================== */

function LeafHelpItem({ item, trailText, atoms, forms, general, queueOf, policies, emphasise, onAtom, onIntake }) {
  const { t } = useTheme();

  return (
    <div className="space-y-7">
      <div>
        {trailText && (
          <p className={cx('text-xs', t.textMuted)}>{trailText}</p>
        )}
        {item.description && (
          <p className={cx('mt-2 text-[15px] leading-relaxed', t.textSecondary)}>{item.description}</p>
        )}
        {(item.popular || item.fulfillment) && (
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            {item.popular && <Chip accent="amber" icon={Sparkles}>Most requested</Chip>}
            {item.fulfillment && <Chip accent="slate" icon={Clock}>{item.fulfillment}</Chip>}
          </div>
        )}
      </div>

      {/* HELP FIRST. This ordering is the deflection mechanic: the answers are
          rendered above the request forms on every item, every time, and nothing
          in the portal can reorder it. Do not move the forms block above this. */}
      {atoms.length > 0 && (
        <section>
          <LeafSectionHead
            eyebrow="Answers first"
            title="Try these before you raise anything"
          />
          <div className={OPTION_STACK}>
            {atoms.map(k => <LeafAtomRow key={k.id} atom={k} onOpen={() => onAtom(k.id)} />)}
          </div>
        </section>
      )}

      {/* AN ITEM ALWAYS HAS A NEXT STEP. 47 of the 197 items an employee could
          reach ended here on a blue banner and a Back button (plan.md W9.1).
          Where an item has no request form of its own, `forms` is the portal's
          general one — named for what it is, "Tell us what is happening" —
          and where there is no answer above it either, the heading says that
          nothing has been written up rather than asking if you are still
          stuck. */}
      {forms.length > 0 ? (
        <section>
          <LeafSectionHead
            eyebrow={general && !atoms.length ? 'Nothing written up for this yet' : 'Still stuck?'}
            title={forms.length > 1 ? 'Tell us what you need' : 'Raise a request'}
          />
          {emphasise && (
            <Banner accent={entityHue('ticket')} icon={MessageSquare}
              title={forms.length > 1 ? 'Pick the one that fits' : 'This is the way to raise it'} className="mb-3" />
          )}
          <div className={OPTION_STACK}>
            {forms.map(f => (
              <LeafIntakeRow
                key={f.id}
                subform={f}
                queue={queueOf(f)}
                policy={policies.find(p => p.id === f.approvalPolicyId) || null}
                emphasise={emphasise}
                onStart={() => onIntake(f.id)}
              />
            ))}
          </div>
        </section>
      ) : (
        <Banner accent="blue" icon={Info} title="No request form attached" />
      )}
    </div>
  );
}

/** A help resource, as a row. Format and read time both survive the revert. */
function LeafAtomRow({ atom, onOpen }) {
  const { a } = useTheme();
  const guide = atom.format === 'guide';
  const hue = entityHue(guide ? 'guide' : 'article');
  const c = a(hue);
  const slides = (atom.slides || []).length;

  return (
    <OptionRow
      icon={guide ? LayoutGrid : BookOpen}
      hue={hue}
      name={atom.title}
      secondary={atom.summary}
      meta={<>
        {guide && slides > 0 && <OptionFact icon={LayoutGrid}>{plural(slides, 'screen', 'screens')}</OptionFact>}
        {atom.minutes ? <OptionFact icon={Clock}>{atom.minutes} min read</OptionFact> : null}
        {atom.helpfulYes ? (
          <OptionFact icon={ThumbsUp} className={c.fg}>
            {atom.helpfulYes.toLocaleString()} found this helpful
          </OptionFact>
        ) : null}
      </>}
      trailing={<EntityTag kind={guide ? 'guide' : 'article'} />}
      onClick={onOpen}
    />
  );
}

/**
 * A request intake, as a row.
 *
 * The whole row is the control now — there is no separate Start button to aim
 * at — but the intake's own submit wording is kept as the trailing label, so
 * the row still says what pressing it will do. The queue and the policy stay
 * as VALUE chips: nobody should fill a form in to discover where it lands or
 * who has to sign it off.
 */
function LeafIntakeRow({ subform, queue, policy, emphasise, onStart }) {
  const { a } = useTheme();
  const c = a(entityHue('subform'));
  const fields = (subform.fields || []).length;
  const conditional = (subform.fields || []).filter(f => f.showIf).length;

  return (
    <OptionRow
      icon={FileQuestion}
      hue={entityHue('subform')}
      name={subform.name}
      secondary={subform.description}
      emphasise={emphasise}
      meta={<>
        {queue
          ? <Chip accent={queue.hue || entityHue('queue')} icon={Inbox} title={queue.description}>{queue.name}</Chip>
          : <Chip accent="amber" icon={Route}>Unrouted → General</Chip>}
        {policy && <Chip accent={entityHue('approval')} icon={Stamp} title={policy.description}>{policy.name}</Chip>}
        <span>{plural(fields, 'question', 'questions')}{conditional ? ` · ${conditional} conditional` : ''}</span>
      </>}
      trailing={<span className={cx('text-xs font-medium', c.fg)}>{subform.submitLabel || 'Start'}</span>}
      onClick={onStart}
    />
  );
}

/* ==================================================================== *
 * Level 1 — the service item
 *
 * Same card, different question. An orderable thing has to say what it costs,
 * when it turns up and who signs it off BEFORE the form, which is the service
 * catalog's version of putting the answer above the intake.
 * ==================================================================== */

function LeafServiceItem({ item, categoryName, atoms, subform, queue, policy, onAtom, onIntake }) {
  const { t } = useTheme();
  const price = fmtMoney(item.price) || 'No charge';
  const recurring = fmtRecurring(item);
  const delivery = fmtDelivery(item.deliveryDays);
  const fields = (subform?.fields || []).length;
  const conditional = (subform?.fields || []).filter(f => f.showIf).length;
  /* The figure a spend policy will actually test — annualised, one-off plus
   * recurring — computed by the same function the approval and the smoke gate
   * use. Shown here because a $45 seat that trips a $500 sign-off is a surprise
   * only if we never said it was $540 a year. */
  const firstYear = Number(item.recurringPrice) ? fmtMoney(annualCost(item)) : null;

  return (
    <div className="space-y-7">
      <div>
        {categoryName && <p className={cx('text-xs', t.textMuted)}>{categoryName}</p>}
        <p className={cx('mt-2 text-[15px] leading-relaxed', t.textSecondary)}>
          {item.description || item.shortDescription}
        </p>
      </div>

      {/* The commercial facts, before anything is filled in. */}
      <div className={cx('rounded-2xl border p-4 grid gap-3 sm:grid-cols-2', t.portalCard)}>
        <ServiceFact icon={DollarSign} hue={entityHue('item')} label="Cost" value={price}
          note={recurring
            ? `then ${recurring}${firstYear ? ` · ${firstYear} across the first year` : ''}`
            : undefined} />
        <ServiceFact icon={Truck} hue={entityHue('item')} label="Delivery" value={delivery || 'Timing agreed after you order'} />
        <ServiceFact
          icon={Stamp}
          hue={entityHue('approval')}
          label="Approval"
          value={policy ? policy.name : item.approvalPolicyId ? 'Approval required' : 'No approval needed'}
          note={policy?.description}
        />
        <ServiceFact icon={Inbox} hue={entityHue('queue')} label="Fulfilled by"
          value={queue?.name || 'Triaged from the general queue'} note={queue?.description} />
      </div>

      {/* KNOWLEDGE STILL COMES FIRST. On this side of the portal it is not
          deflection — it is the reading that stops somebody ordering the wrong
          size, the wrong licence or a thing they already have. */}
      {atoms.length > 0 && (
        <section>
          <LeafSectionHead
            eyebrow="Before you order"
            title="Worth reading first"
          />
          <div className={OPTION_STACK}>
            {atoms.map(k => <LeafAtomRow key={k.id} atom={k} onOpen={() => onAtom(k.id)} />)}
          </div>
        </section>
      )}

      {subform ? (
        <section>
          <LeafSectionHead
            eyebrow="The request"
            title={subform.name}
            hint={subform.description}
          />
          {/* It looked like a row and was not one: the form opened only from the
              footer. A thing drawn as a control is a control. */}
          <button onClick={() => onIntake(subform.id)}
            className={cx('group w-full text-left rounded-xl border flex items-center gap-3', DENSITY.rowPad, t.portalCard)}>
            <IconTile icon={FileQuestion} accent={entityHue('subform')} size="sm" />
            <span className={cx('text-xs flex-1 min-w-0', t.textSecondary)}>
              {plural(fields, 'question', 'questions')}
              {conditional ? ` · ${conditional} conditional` : ''}
            </span>
            <ChevronRight size={ICON.md} className={cx('flex-shrink-0', t.textMuted)} />
          </button>
        </section>
      ) : (
        <Banner accent="amber" icon={CircleAlert} title="No request form attached — nothing to submit yet" />
      )}

      {item.assetModelId && (
        <Banner accent={entityHue('hardware')} icon={Laptop} title="Fulfillment creates an asset record in your name" />
      )}
    </div>
  );
}

function ServiceFact({ icon: Glyph, hue, label, value, note }) {
  const { t, a } = useTheme();
  const c = a(hue);
  return (
    <div className="flex items-start gap-2.5 min-w-0">
      <Glyph size={ICON.md} className={cx('flex-shrink-0 mt-0.5', c.fg)} />
      <div className="min-w-0">
        <p className={cx('text-xs font-medium', t.textMuted)}>{label}</p>
        <p className={cx('text-sm font-medium leading-snug', t.text)}>{value}</p>
        {note && <p className={cx('text-[11px] mt-0.5 leading-relaxed', t.textMuted)}>{note}</p>}
      </div>
    </div>
  );
}

/* ==================================================================== *
 * Level 2 — reading, inside the card
 * ==================================================================== */

/**
 * THE CUSTOMER-FACING READER SHOWS CUSTOMER-FACING THINGS.
 *
 * Three things that used to frame the article are gone from the portal: the
 * view count, the "what you will be able to do" objective, and the banner
 * naming the courses this atom is also a lesson in. All three are true and all
 * three are useful — to an author or to a learner. The person reading this is
 * neither: they arrived holding a problem and they are looking for the fix.
 * Those facts still live in the Knowledge and Learning modules, which is where
 * somebody is actually authoring or being taught.
 *
 * What stays is what helps a reader judge the answer in front of them: how long
 * it takes to read, when it was last touched, and how many people it worked for.
 */
function LeafReading({ atom }) {
  const { t } = useTheme();
  const guide = atom.format === 'guide';

  return (
    <div className="space-y-5">
      <div>
        <p className={cx('text-[15px] leading-relaxed', t.textSecondary)}>{atom.summary}</p>
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          {atom.minutes ? <Chip accent="slate" icon={Clock}>{atom.minutes} min read</Chip> : null}
          {atom.helpfulYes ? (
            <Chip accent={statusMeta('resolved').hue} icon={ThumbsUp}>
              {atom.helpfulYes.toLocaleString()} found this helpful
            </Chip>
          ) : null}
          {atom.updatedAt && <span className={cx('text-xs', t.textMuted)}>Updated {fmtWhen(atom.updatedAt)}</span>}
        </div>
      </div>

      {guide ? <GuideBody atom={atom} /> : <ArticleBody atom={atom} />}
    </div>
  );
}

function ArticleBody({ atom }) {
  const { t } = useTheme();
  return (
    <div className={cx('rounded-2xl border p-5 sm:p-7', t.portalCard)}>
      <article
        className={cx('rhq-prose text-[15px] leading-7 space-y-4', PROSE, t.text)}
        dangerouslySetInnerHTML={{ __html: atom.body || '<p>This article has no body yet.</p>' }}
      />
    </div>
  );
}

/* ==================================================================== *
 * Guide — the carousel, and nobody's clock but the reader's.
 *
 * THE READER MOVES THEMSELVES. There is no timer here: no setTimeout, no
 * interval, no animation that advances anything, no armed or running state and
 * no reading of a slide's duration. A screen changes when a person asks for the
 * next one — an arrow, a dot, a click on either half of the media, or the
 * keyboard — and never otherwise.
 *
 * WHY THERE IS NO PAUSE CONTROL. WCAG 2.2.2 (pause, stop, hide) obliges any
 * automatically moving content to offer a way to stop it. That obligation was
 * real when this player advanced on its own, and it is why the old version
 * carried a pause button, a segmented progress bar and a press-and-hold
 * gesture. With the timer gone the success criterion does not apply — there is
 * nothing to pause — so the control is REMOVED rather than left on screen as
 * chrome that stops nothing. Leaving a dead pause button would be the worse
 * outcome of the two: a control that lies about what it does.
 *
 * WHAT WAS NEVER ABOUT THE TIMER, AND SO STAYS: alt text on every image,
 * full keyboard control (Left/Right step, Home/End jump) with a visible focus
 * state, an aria-live announcement of the position, and "Read as text", which
 * renders the same slides as a static captioned sequence with the alt text
 * written out — the accessible equivalent, not a lesser version.
 *
 * `seconds` is still on the slide model and still in the seed. This viewer
 * simply never reads it.
 * ==================================================================== */

function GuideBody({ atom }) {
  const { t } = useTheme();
  const [asText, setAsText] = useState(false);
  const slides = atom.slides || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className={cx('text-sm', t.textMuted)}>
          {plural(slides.length, 'screen', 'screens')}
        </span>
        <Button
          variant={asText ? 'solid' : 'soft'}
          accent={entityHue('guide')}
          size="sm"
          icon={asText ? LayoutGrid : AlignLeft}
          onClick={() => setAsText(v => !v)}
        >
          {asText ? 'Back to the screens' : 'Read as text'}
        </Button>
      </div>

      {asText ? <GuideAsText atom={atom} /> : <CarouselViewer atom={atom} />}
    </div>
  );
}

function GuideAsText({ atom }) {
  const { t } = useTheme();
  return (
    <div className={cx('rounded-2xl border p-5 sm:p-6', t.portalCard)}>
      <ol className={cx('space-y-5', PROSE)}>
        {(atom.slides || []).map((sl, i) => (
          <li key={sl.id} className="flex gap-3">
            <span className={cx('text-sm font-semibold tabular-nums pt-0.5 flex-shrink-0', t.textMuted)}>{i + 1}.</span>
            <div className="min-w-0 flex-1">
              {sl.heading && <p className={cx('text-sm font-semibold', t.text)}>{sl.heading}</p>}
              {sl.type === 'image' && sl.url && (
                <img src={sl.url} alt={sl.alt || ''} loading="lazy"
                  className={cx('mt-2 rounded-xl border w-44 object-cover', t.borderLight)} />
              )}
              {sl.type === 'image' && sl.alt && (
                <p className={cx('text-[11px] mt-1.5 italic', t.textMuted)}>Image: {sl.alt}</p>
              )}
              {sl.type === 'video' && (
                <p className={cx('text-[11px] mt-1.5 flex items-center gap-1', t.textMuted)}>
                  <Video size={ICON.xs} /> Video screen
                </p>
              )}
              {sl.caption && (
                <div className={cx('rhq-prose text-sm mt-1.5 leading-relaxed', t.textSecondary)}
                  dangerouslySetInnerHTML={{ __html: sl.caption }} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * THE CAROUSEL. v1's shape, restored whole.
 *
 * A 16:9 media box, one screen at a time, with round chevrons at the edges, a
 * "3 / 5" counter, the caption underneath and dots below that. Either half of
 * the media is also a click target, which is the one Stories habit worth
 * keeping — it costs nothing and it is what a thumb reaches for.
 *
 * Moving is the reader's job in every mode: `step` is called from the arrows,
 * the dots, the half-clicks and the keyboard, and from nowhere else. There is
 * no effect in this component and no timer anywhere in this file.
 *
 * Stepping wraps, as v1 did, so neither arrow is ever a dead control.
 */
export function CarouselViewer({ atom }) {
  const { t, a } = useTheme();
  const look = usePortalLook();
  const c = a(entityHue('guide'));
  const slides = atom.slides || [];
  const [index, setIndex] = useState(0);

  if (!slides.length) {
    return (
      <div className={cx('rounded-2xl border aspect-video flex items-center justify-center text-sm text-center p-6',
        t.bgSubtle, t.borderLight, t.textMuted)}>
        This guide has no screens yet.
      </div>
    );
  }

  const at = Math.min(index, slides.length - 1);
  const slide = slides[at];
  const many = slides.length > 1;
  const step = (dir) => setIndex(i => (i + dir + slides.length) % slides.length);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Home') { e.preventDefault(); setIndex(0); }
    else if (e.key === 'End') { e.preventDefault(); setIndex(slides.length - 1); }
  };

  return (
    <div className="space-y-3">
      {/* THE MEDIA. `object-contain` rather than cover: a guide screenshot that
          has been cropped to fit a box is a guide screenshot with the thing it
          was pointing at cut off. */}
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={`${atom.title} — screen ${at + 1} of ${slides.length}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className={cx('relative rounded-2xl overflow-hidden border-2 aspect-video focus:outline-none',
          t.bgSubtle, t.borderLight, c.ring)}
      >
        {slide.type === 'image' && slide.url && (
          <img src={slide.url} alt={slide.alt || ''} className="absolute inset-0 w-full h-full object-contain" />
        )}

        {/* A TEXT SCREEN IS STILL A SCREEN, and every guide in this catalog
            ends on one — “You are back in”, “Add a backup method”. With no
            media to show, the frame would otherwise be a blank rectangle, so
            the screen renders as a tinted card carrying its own heading. That
            is why the heading is not repeated in the caption below. The same
            branch catches an image screen whose file is missing, because seed
            data must never blank the frame. */}
        {(slide.type === 'text' || (slide.type === 'image' && !slide.url)) && (
          <div className={cx('absolute inset-0 flex items-center justify-center text-center p-6 sm:p-10', c.softStrong)}>
            <p className={cx('text-xl sm:text-2xl font-semibold tracking-tight text-balance', t.text)}>
              {slide.heading || `Screen ${at + 1}`}
            </p>
          </div>
        )}

        {/* A VIDEO SCREEN IS A PLACEHOLDER NAMING WHAT THE CLIP SHOWS, which
            is how Knowledge and Learning render one too. A real <video> here
            would be a control that cannot be operated: the two half-width
            click targets sit above it, so its own play button is unreachable,
            and the seeded clips point at a domain that does not resolve. The
            description is the slide's alt text, so the screen still says what
            it contains rather than showing a dead player. */}
        {slide.type === 'video' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-center p-6">
            <IconTile icon={Video} accent={entityHue('guide')} size="lg" />
            <p className={cx('text-xs max-w-sm leading-relaxed', t.textMuted)}>
              {slide.alt || 'This screen is a video clip.'}
            </p>
          </div>
        )}

        {many && (
          <>
            {/* The halves are the convenience target; the round buttons below
                are the real, labelled, tabbable controls. The halves are hidden
                from assistive tech so the same two actions are not announced
                twice. */}
            <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => step(-1)}
              className="absolute inset-y-0 left-0 w-1/2 z-10 cursor-w-resize" />
            <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => step(1)}
              className="absolute inset-y-0 right-0 w-1/2 z-10 cursor-e-resize" />

            <button
              onClick={() => step(-1)}
              aria-label="Previous screen"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/55 text-white shadow-lg transition-colors hover:bg-black/75 focus:outline-none focus-visible:bg-black/85"
            >
              <ChevronLeft size={ICON.lg} />
            </button>
            <button
              onClick={() => step(1)}
              aria-label="Next screen"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/55 text-white shadow-lg transition-colors hover:bg-black/75 focus:outline-none focus-visible:bg-black/85"
            >
              <ChevronRight size={ICON.lg} />
            </button>

            <span aria-hidden
              className="absolute top-3 right-3 z-20 px-2 py-0.5 rounded-full bg-black/55 text-white text-[11px] font-medium tabular-nums">
              {at + 1} / {slides.length}
            </span>
          </>
        )}
      </div>

      {/* THE CAPTION SITS UNDER THE MEDIA, where it can be read at full size in
          the page's own colours rather than laid over an image in white. */}
      {((slide.heading && slide.type !== 'text') || slide.caption) && (
        <div className={cx('text-center mx-auto', PROSE)}>
          {slide.heading && slide.type !== 'text' && (
            <p className={cx('text-base font-semibold leading-snug', t.text)}>{slide.heading}</p>
          )}
          {slide.caption && (
            <div
              className={cx('rhq-prose text-sm mt-1 leading-relaxed', t.textSecondary)}
              dangerouslySetInnerHTML={{ __html: slide.caption }}
            />
          )}
        </div>
      )}

      {many && (
        <div className="flex items-center justify-center gap-2 pt-1">
          {slides.map((sl, i) => (
            <button
              key={sl.id}
              onClick={() => setIndex(i)}
              aria-label={`Screen ${i + 1}${sl.heading ? ` — ${sl.heading}` : ''}`}
              aria-current={i === at ? 'true' : undefined}
              /* A dot is six pixels wide, so its focus state has to sit
                 OUTSIDE it. The outline takes its colour from currentColor —
                 `c.fg` here — which is how an accent gets onto an outline
                 without interpolating a class name that would compile to
                 nothing. Suppressing focus without replacing it, which is
                 what a bare `focus:outline-none` does, would leave the dots
                 keyboard-reachable and invisible. */
              className={cx('h-1.5 rounded-full transition-all',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current', c.fg,
                i === at ? cx('w-6', look.brandFill) : cx('w-1.5', t.trackOff, 'hover:opacity-70'))}
            />
          ))}
        </div>
      )}

      {many && (
        <p className={cx('text-[11px] text-center', t.textMuted)}>
          Use the arrows, the dots, either half of the picture, or your arrow keys.
        </p>
      )}

      {/* The position, the heading and — for any screen carrying media — its
          description, so a screen reader hears the same thing a sighted
          reader sees. Video screens describe themselves here too; only a text
          screen has nothing beyond its heading to add. */}
      <span className="sr-only" aria-live="polite">
        Screen {at + 1} of {slides.length}. {slide.heading || ''} {slide.type === 'text' ? '' : slide.alt || ''}
      </span>
    </div>
  );
}

/* ==================================================================== *
 * Did this resolve it?
 * ==================================================================== */

function LeafResolved({ atom }) {
  const { t, a } = useTheme();
  const c = a(statusMeta('resolved').hue);
  return (
    <div className="py-6 text-center">
      <span className={cx('inline-flex w-16 h-16 rounded-full items-center justify-center mb-5', c.softStrong)}>
        <CircleCheck size={32} className={c.fg} />
      </span>
      <h3 className={cx('text-2xl font-semibold tracking-tight', t.text)}>Glad that sorted it.</h3>
      {atom.helpfulYes ? (
        <p className={cx('text-sm mt-4', t.textMuted)}>
          {atom.helpfulYes.toLocaleString()} other people have marked this article helpful.
        </p>
      ) : null}
    </div>
  );
}

/* ==================================================================== *
 * Level 3 — the request form, with conditional fields actually evaluating.
 *
 * There is no <form> element here on purpose: a stray submit navigates the page
 * away, and on GitHub Pages that means a blank screen. Submission is the card's
 * footer action.
 * ==================================================================== */

function LeafIntake({
  subform, answers, touched, queue, defaultQueue, policy, declaredApproval,
  people, assets, requesterId, onChange,
}) {
  const { t } = useTheme();
  const shown = visibleFields(subform, answers);
  const hidden = (subform.fields || []).length - shown.length;
  const missing = shown.filter(f => f.required && isEmptyAnswer(answers[f.id]));

  return (
    <div className="space-y-4">
      {queue ? (
        <Banner accent="blue" icon={Route} title={`This goes to ${queue.name}`}>
          {queue.description}
          {policy && (declaredApproval
            ? <> Approval required: <strong className={t.text}>{policy.name}</strong>.</>
            : <> May need approval: <strong className={t.text}>{policy.name}</strong>.</>)}
        </Banner>
      ) : (
        <Banner accent="amber" icon={CircleAlert} title="No routing configured on this form">
          Requests from here land in the <strong className={t.text}>{defaultQueue?.name || 'General'}</strong> queue.
        </Banner>
      )}

      <div className={cx('rounded-2xl border p-5 space-y-5 shadow-sm', t.portalCard)}>
        {shown.map(f => (
          <IntakeField
            key={f.id}
            field={f}
            value={answers[f.id]}
            error={touched && f.required && isEmptyAnswer(answers[f.id]) ? 'This one is required.' : undefined}
            people={people}
            assets={assets}
            requesterId={requesterId}
            onChange={(v) => onChange(f.id, v)}
          />
        ))}

        {hidden > 0 && (
          <p className={cx('text-xs flex items-center gap-1.5', t.textMuted)}>
            <Info size={ICON.xs} />
            {hidden} further {hidden === 1 ? 'question is' : 'questions are'} hidden until your answers call for {hidden === 1 ? 'it' : 'them'}.
          </p>
        )}
      </div>

      <p className={cx('text-xs', t.textMuted)}>
        {touched && missing.length
          ? `Still needed: ${missing.map(f => f.label).join(', ')}`
          : `${plural(shown.length, 'question', 'questions')} · ${shown.filter(f => f.required).length} required`}
      </p>
    </div>
  );
}

function IntakeField({ field, value, error, people, assets, requesterId, onChange }) {
  const { t } = useTheme();
  const common = { accent: entityHue('subform') };

  if (field.type === 'checkbox') {
    return (
      <Field error={error}>
        <Checkbox
          label={field.label}
          hint={field.help}
          checked={value === true}
          onChange={(v) => onChange(v)}
        />
      </Field>
    );
  }

  if (field.type === 'file') {
    return (
      <Field label={field.label} hint={field.help} required={field.required} error={error}>
        <div className={cx('rounded-lg border border-dashed px-3 py-3 flex items-center gap-2 text-xs', t.bgInput, t.borderLight, t.textMuted)}>
          <Paperclip size={ICON.base} />
          Attachments are collected here.
        </div>
      </Field>
    );
  }

  if (field.type === 'multiselect') {
    const picked = Array.isArray(value) ? value : [];
    return (
      <Field label={field.label} hint={field.help} required={field.required} error={error}>
        <div className={cx('rounded-lg border p-2 flex flex-wrap gap-1.5', t.bgInput, t.borderLight)}>
          {(field.options || []).map(o => (
            <MultiOption
              key={o}
              label={o}
              selected={picked.includes(o)}
              onToggle={() => onChange(picked.includes(o) ? picked.filter(x => x !== o) : [...picked, o])}
            />
          ))}
        </div>
      </Field>
    );
  }

  if (field.type === 'select') {
    return (
      <Field label={field.label} hint={field.help} required={field.required} error={error}>
        <Select {...common} value={value || ''} placeholder="Choose one…"
          options={field.options || []} onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  }

  if (field.type === 'user') {
    return (
      <Field label={field.label} hint={field.help} required={field.required} error={error}>
        <Select {...common} value={value || ''} placeholder="Choose a person…"
          options={offerable(people, [value]).map(p => ({ value: p.id, label: p.name + (p.title ? ` — ${p.title}` : '') + (statusLabel(p) ? ` (${statusLabel(p).toLowerCase()})` : '') }))}
          onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  }

  if (field.type === 'asset') {
    const mine = (assets || []).filter(x => x.assignedToId && x.assignedToId === requesterId);
    const pool = mine.length ? mine : (assets || []).slice(0, 40);
    return (
      <Field label={field.label}
        hint={field.help || (mine.length ? 'Devices currently assigned to you.' : undefined)}
        required={field.required} error={error}>
        <Select {...common} value={value || ''} placeholder="Choose equipment…"
          options={pool.map(x => ({ value: x.id, label: `${x.name}${x.assetTag ? ` · ${x.assetTag}` : ''}` }))}
          onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  }

  if (field.type === 'textarea') {
    return (
      <Field label={field.label} hint={field.help} required={field.required} error={error}>
        <Textarea {...common} rows={3} value={value || ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  }

  const inputType = field.type === 'email' ? 'email'
    : field.type === 'phone' ? 'tel'
    : field.type === 'date' ? 'date'
    : field.type === 'number' || field.type === 'currency' ? 'number'
    : 'text';

  return (
    <Field label={field.label} hint={field.help} required={field.required} error={error}>
      <Input {...common} type={inputType} value={value ?? ''} placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function MultiOption({ label, selected, onToggle }) {
  const { t, a } = useTheme();
  const c = a(entityHue('subform'));
  return (
    <button
      onClick={onToggle}
      aria-pressed={selected}
      className={cx('px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
        selected ? cx(c.soft, c.fgOnSoft, c.borderStrong) : cx(t.bgCard, t.borderLight, t.textSecondary, t.bgHover))}
    >
      {label}
    </button>
  );
}

/* ==================================================================== *
 * Level 4 — the receipt. Proof the submission really landed, and — the part
 * that makes an order different from a help request — who it now waits on.
 * ==================================================================== */

function LeafReceipt({ receipt, queue, approval, directory, onOpen }) {
  const { t, a } = useTheme();
  const c = a(statusMeta('resolved').hue);
  const prog = approval ? progress(approval, directory) : null;
  const stage = approval?.stages?.[approval.currentStage] || null;
  const approverNames = (stage ? eligibleApprovers(stage, approval.requesterId, directory) : [])
    .map(id => (directory.find(p => p.id === id) || {}).name)
    .filter(Boolean);
  /* The sentence has to survive one approver and five, unanimous and
   * first-response — so the clause is chosen, not concatenated. */
  const clearance = approverNames.length === 1 ? 'they approve it'
    : stage?.rule === 'any' ? 'one of them approves it'
    : stage?.rule === 'quorum' ? `${prog?.need || 1} of them approve it`
    : 'all of them approve it';

  return (
    <div className="space-y-4">
      <div className="text-center py-4">
        <span className={cx('inline-flex w-16 h-16 rounded-full items-center justify-center mb-4', c.softStrong)}>
          <CircleCheck size={32} className={c.fg} />
        </span>
        <h3 className={cx('text-2xl font-semibold tracking-tight', t.text)}>We have it.</h3>
        <p className={cx('text-base mt-3 leading-relaxed', t.textSecondary)}>
          {receipt.confirmation
            || (receipt.serviceName
              ? `Your order for ${receipt.serviceName} has been logged and is on its way to the team that fulfills it.`
              : 'Your request has been logged and is on its way to the right team.')}
        </p>
        <p className={cx('mt-6 text-4xl font-semibold tracking-tight tabular-nums', t.text)}>{receipt.key}</p>
        <p className={cx('text-sm mt-1.5', t.textMuted)}>{receipt.title}</p>
        {/* The reference was a number to copy down and go looking for. The
            request it names is one press from here — one control, in words. */}
        <p className="mt-3">
          <Button variant="soft" accent={entityHue('ticket')} size="sm" icon={Inbox} onClick={onOpen}>
            Open this request
          </Button>
        </p>
      </div>

      {receipt.fellBack ? (
        <Banner accent="amber" icon={CircleAlert} title="No routing on that form">
          It went to <strong className={t.text}>{queue?.name || 'General'}</strong> and will be triaged from there.
        </Banner>
      ) : (
        <Banner accent="blue" icon={Route} title={`Routed to ${queue?.name || 'a queue'}`}>
          {queue?.description}
        </Banner>
      )}

      {approval && (
        <Banner accent={entityHue('approval')} icon={Stamp} title={`Waiting on approval · ${receipt.policyName}`}>
          {approverNames.length > 0 ? (
            <span className="flex items-center gap-1.5 flex-wrap">
              Sign-off sits with
              <ChipGroup accent={entityHue('approval')} icon={User} max={3} items={approverNames} />
              <span>
                — {receipt.serviceName ? 'nothing is ordered' : 'nothing moves'} until {clearance}.
                {' '}Stage {prog.stageNumber} of {prog.totalStages}, {prog.approvals} of {prog.need} approved.
              </span>
            </span>
          ) : (
            <>This stage resolved to nobody, so it is flagged in the Approvals module.</>
          )}
        </Banner>
      )}

      {!approval && receipt.policyName && (
        <Banner accent="slate" icon={Info} title="No approval needed">
          The <strong className={t.text}>{receipt.policyName}</strong> policy is attached, but your answers did not
          meet its conditions.
        </Banner>
      )}

      {receipt.delivery && (
        <Banner accent={entityHue('item')} icon={Truck} title={receipt.delivery}>
          {receipt.price && receipt.price !== 'No charge'
            ? `${receipt.price} for the first year, charged to your cost center on fulfillment.`
            : null}
          {approval && ' The clock starts when the approval clears.'}
        </Banner>
      )}
    </div>
  );
}

/* ==================================================================== *
 * My requests
 * ==================================================================== */

function RequestsScreen({ tickets, orgTickets, org, queues, clocks, blocked, requester, onOpen, onBrowse }) {
  /* THE SAME COUNT AND THE SAME SPLIT AS THE HOME PAGE. This tab said "2
     requests on the go" where the home page said "1" for the same person,
     because it counted closed ones and listed them mixed in; and its rows never
     said a request was waiting on an approval, where the home page's did. One
     person, one answer, on both screens. */
  const done = ['resolved', 'closed', 'cancelled'];
  const open = tickets.filter(tk => !done.includes(tk.status));
  const closed = tickets.filter(tk => done.includes(tk.status));

  return (
    <>
      <PageBand
        icon={Inbox}
        hue={entityHue('ticket')}
        eyebrow="My requests"
        title={open.length ? `${plural(open.length, 'request', 'requests')} on the go` : 'Nothing on the go'}
        sub={requester
          ? `Everything ${requester.name} has raised through this portal.`
          : 'Everything you have raised through this portal.'}
      />

      <div className={cx(WIDE, 'pb-16 space-y-10')}>
        <section>
          {tickets.length === 0 ? (
            <EmptyState icon={Inbox} title="Nothing raised yet"
              action={<Button variant="grad" module="portal" onClick={onBrowse}>Browse the help center</Button>} />
          ) : open.length === 0 ? (
            <EmptyState icon={Inbox} title="Nothing on the go"
              hint="Everything you raised has been closed. It is listed below." />
          ) : (
            <div className={DENSITY.rowGap}>
              {open.map(tk => (
                <RequestRow key={tk.id} ticket={tk} queue={queues.get(tk.queueId)}
                  clock={clocks?.get(tk.id)} blocked={blocked?.has(tk.id)} onOpen={() => onOpen(tk.id)} />
              ))}
            </div>
          )}
        </section>

        {closed.length > 0 && (
          <section>
            <SectionHead eyebrow="Closed" title={plural(closed.length, 'request', 'requests')} />
            <div className={DENSITY.rowGap}>
              {closed.map(tk => (
                <RequestRow key={tk.id} ticket={tk} queue={queues.get(tk.queueId)} muted
                  onOpen={() => onOpen(tk.id)} />
              ))}
            </div>
          </section>
        )}

        {orgTickets.length > 0 && (
          <section>
            <SectionHead
              eyebrow="Shared visibility"
              title={`Also open at ${org.name}`}
              hint="Colleagues on the same account."
            />
            <div className={DENSITY.rowGap}>
              {orgTickets.map(tk => (
                <RequestRow key={tk.id} ticket={tk} queue={queues.get(tk.queueId)} muted
                  clock={clocks?.get(tk.id)} onOpen={() => onOpen(tk.id)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function RequestRow({ ticket, queue, muted, blocked, clock, onOpen }) {
  const { t, a } = useTheme();
  const hue = muted ? 'slate' : entityHue('ticket');
  const c = a(hue);
  /* The clock gets the second line whenever there is one, because "when will
     somebody get back to me" is the question the row is opened with. "Raised
     three days ago" is a fact about the past and it lives in the card. */
  const clockTone = clock && (clock.hue === 'red' || clock.hue === 'amber') ? a(clock.hue).fg : t.textMuted;
  return (
    <button
      onClick={onOpen}
      className={cx('group w-full text-left rounded-xl border flex items-center gap-3 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg',
        DENSITY.rowPad, t.portalCard)}
    >
      <IconTile icon={ticket.serviceItemId ? ShoppingCart : Inbox} accent={hue} size="sm" />
      <span className="min-w-0 flex-1">
        <span className={cx('block text-sm font-medium truncate', t.text)}>{ticket.title}</span>
        {/* The other sense of "my approvals": not one waiting on me, but one
            holding up something I asked for. It belongs on the ticket row, not
            in a second list — the question is "is my thing moving". */}
        <span className={cx('block text-xs truncate', blocked || !clock ? t.textMuted : clockTone)}>
          {blocked
            ? `${ticket.key} · waiting on an approval`
            : clock
              ? `${ticket.key} · ${clock.text}`
              : `${ticket.key} · ${queue?.name || 'Unrouted'} · raised ${fmtWhen(ticket.createdAt)}`}
        </span>
      </span>
      <span className="flex items-center gap-2.5 flex-shrink-0">
        <PriorityFlag priority={ticket.priority} withLabel={false} />
        <StatusPill status={ticket.status} />
        <ChevronRight size={ICON.md} className={cx('opacity-0 group-hover:opacity-100 transition-opacity', c.fg)} />
      </span>
    </button>
  );
}

/* ==================================================================== *
 * THE CUSTOMER'S CLOCK
 *
 * The desk resolves a policy and buckets it — breached, at risk, paused.
 * None of those are words a customer is owed. What a customer is owed is an
 * INSTANT and a REASON: when will somebody reply, and why that time and not
 * another. `slaPolicyId` is stamped on the record at submission now, so both
 * halves are facts on the ticket rather than something re-derived per render.
 *
 * The instant is computed the same way `Workspace.slaFor()` computes it —
 * same target off `policy.targets[priority]`, same hours added to
 * `createdAt` — because a customer reading a different deadline from the
 * agent working their request is the one failure mode this screen cannot
 * have. The WORDS differ; the arithmetic must not.
 *
 * And it reads differently per plan, which is the whole external-customer-
 * service product becoming visible on the one screen a customer opens:
 * Lumen on Enterprise is told "any hour of any day", Fernbrook on Starter is
 * told "one working day" and given the working hours that phrase depends on.
 * Neither sentence is written down anywhere — both are derived from the
 * policy the plan resolved to.
 * ==================================================================== */

const MS_HOUR = 3600000;

const DAY_WORDS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const COUNT_WORDS = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' };
const TZ_WORDS = {
  'America/Chicago': 'Central time',
  'America/New_York': 'Eastern time',
  'America/Denver': 'Mountain time',
  'America/Los_Angeles': 'Pacific time',
};

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** A span in the words a person uses, never the desk's "2d 3h". */
function fmtSpanWords(ms) {
  const mins = Math.abs(Math.round(Number(ms) / 60000));
  if (!Number.isFinite(mins)) return '';
  if (mins < 60) return plural(Math.max(mins, 1), 'minute', 'minutes');
  const hours = Math.round(mins / 60);
  if (hours < 48) return plural(hours, 'hour', 'hours');
  return plural(Math.round(hours / 24), 'day', 'days');
}

/** A deadline said the way somebody would say it out loud. */
function fmtDue(d, now) {
  if (!d) return '';
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const days = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000);
  if (days === 0) return `today at ${time}`;
  if (days === 1) return `tomorrow at ${time}`;
  if (days === -1) return `yesterday at ${time}`;
  if (days > 1 && days < 7) return `${DAY_WORDS[d.getDay()]} at ${time}`;
  return `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} at ${time}`;
}

function fmtDay(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
}

function fmtClock(hhmm) {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  if (!Number.isFinite(h)) return hhmm || '';
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hour}:${String(m).padStart(2, '0')}${suffix}` : `${hour}${suffix}`;
}

/**
 * The promised window, in the unit the policy actually counts in. A calendar
 * clock counts every hour; a business clock counts only the hours in
 * `settings.businessHours`, which is eight of them — so eight is one working
 * day and sixteen is two, and saying "16 hours" to a Starter customer whose
 * request landed on a Friday evening would be a lie by rounding.
 */
function slaWindow(hours, clock) {
  const h = Number(hours);
  if (!Number.isFinite(h) || h <= 0) return null;
  if (clock === 'business') {
    if (h >= 8 && h % 8 === 0) {
      const d = h / 8;
      return d === 1 ? 'one working day' : `${COUNT_WORDS[d] || d} working days`;
    }
    if (h < 1) return `${Math.round(h * 60)} working minutes`;
    return h === 1 ? 'one working hour' : `${h} working hours`;
  }
  if (h < 1) return `${Math.round(h * 60)} minutes`;
  return h === 1 ? 'one hour' : `${h} hours`;
}

/** What "working time" means here, read off settings rather than assumed. */
function coverSentence(policy, businessHours) {
  if (policy?.clock === 'calendar') return 'Counted around the clock — nights, weekends and public holidays included.';
  const bh = businessHours || {};
  if (!bh.start || !bh.end) return 'Counted during working hours only.';
  const days = Array.isArray(bh.days) ? bh.days : [];
  const span = days.length === 5 && days[0] === 1 && days[4] === 5
    ? 'Monday to Friday'
    : days.map(d => DAY_WORDS[d]).filter(Boolean).join(', ');
  const tz = TZ_WORDS[bh.tz] || bh.tz || null;
  return `Counted ${fmtClock(bh.start)} to ${fmtClock(bh.end)}${span ? `, ${span}` : ''}${tz ? `, ${tz}` : ''}.`;
}

/**
 * Where this request stands against the promise, said in the second person.
 * Returns null when no policy resolved — a request with no clock says nothing
 * rather than inventing one.
 */
function customerClock(ticket, resolved, businessHours, now) {
  if (!ticket || !resolved?.policy) return null;
  const { policy, org } = resolved;
  const target = policy.targets?.[ticket.priority]
    || { first: policy.firstResponseHours, resolve: policy.resolutionHours };
  const created = new Date(ticket.createdAt);
  if (Number.isNaN(created.getTime())) return null;

  const group = statusMeta(ticket.status).group;
  const finished = group === 'done' || group === 'closed';
  const replyDue = new Date(created.getTime() + Number(target.first) * MS_HOUR);
  const fixDue = new Date(created.getTime() + Number(target.resolve) * MS_HOUR);
  const repliedAt = ticket.firstResponseAt ? new Date(ticket.firstResponseAt) : null;
  const closedAt = finished && ticket.resolvedAt ? new Date(ticket.resolvedAt) : null;

  const replyWindow = slaWindow(target.first, policy.clock);
  const fixWindow = slaWindow(target.resolve, policy.clock);

  /* A CALENDAR CLOCK CAN NAME AN INSTANT. A BUSINESS CLOCK CANNOT.
   *
   * Both deadlines are the SAME arithmetic the desk uses — hours added to
   * `createdAt` — because a customer reading a different deadline from the
   * agent working their request is the one failure mode this screen cannot
   * have. But that arithmetic only lands on a real instant when every hour
   * counts. On a business clock it walks straight through a Friday night and
   * says "by 11:52 PM" under a policy that stops at 5pm, so a business clock
   * is told its WINDOW and the working hours that window is counted in, and
   * never a wall-clock time it does not mean.
   *
   * The difference is the product, not a compromise: Enterprise is quoted an
   * instant because Enterprise bought one; Starter is quoted a working day. */
  const precise = policy.clock === 'calendar';

  /* The operator's own row carries no plan, because a plan is what a customer
     buys. A staff request says so instead of printing "Your null plan". */
  const planLine = org?.plan
    ? `Your ${org.plan} plan promises a first reply within ${replyWindow}.`
    : `Staff requests get a first reply within ${replyWindow}.`;

  let hue = 'emerald';
  let headline = '';
  let detail = null;

  if (finished) {
    if (closedAt) {
      const took = closedAt.getTime() - created.getTime();
      const over = closedAt.getTime() - fixDue.getTime();
      headline = `Sorted ${fmtWhen(ticket.resolvedAt)}`;
      detail = over <= 0
        ? `Closed ${fmtSpanWords(took)} after you raised it, inside the ${fixWindow} we aim for.`
        : `Closed ${fmtSpanWords(took)} after you raised it — ${fmtSpanWords(over)} longer than the ${fixWindow} we aim for. That one is on us.`;
      hue = over <= 0 ? 'emerald' : 'amber';
    } else {
      headline = 'This request is closed';
      detail = 'Reply below if it is not actually sorted and it comes straight back to us.';
    }
  } else if (repliedAt) {
    const spare = replyDue.getTime() - repliedAt.getTime();
    hue = spare >= 0 ? 'emerald' : 'red';
    headline = `We first replied ${fmtWhen(ticket.firstResponseAt)}`;
    /* How long it ACTUALLY took, measured against the promise — rather than
       how much of the promise was left over, which is a number about the
       policy and not about the person waiting. */
    const took = fmtSpanWords(repliedAt.getTime() - created.getTime());
    detail = spare >= 0
      ? `That took ${took}, against the ${replyWindow} you were promised.`
      : `That took ${took} — longer than the ${replyWindow} you were promised. Sorry about that.`;
  } else if (now.getTime() >= replyDue.getTime()) {
    hue = 'red';
    headline = precise
      ? `We are ${fmtSpanWords(now.getTime() - replyDue.getTime())} late replying`
      : 'We still owe you a first reply';
    detail = precise
      ? `A first reply was due ${fmtDue(replyDue, now)} and has not gone out. Your request is still open and still ours.`
      : `You raised this ${fmtSpanWords(now.getTime() - created.getTime())} ago and were promised a reply within ${replyWindow}. Your request is still open and still ours.`;
  } else {
    const span = replyDue.getTime() - created.getTime();
    const used = span > 0 ? (now.getTime() - created.getTime()) / span : 0;
    hue = used >= 0.75 ? 'amber' : 'blue';
    headline = precise
      ? `Someone will reply by ${fmtDue(replyDue, now)}`
      : `Someone will reply within ${replyWindow}`;
    detail = precise
      ? `That is ${fmtSpanWords(replyDue.getTime() - now.getTime())} from now.`
      : `You raised this ${fmtSpanWords(now.getTime() - created.getTime())} ago.`;
  }

  /* The second clock, and it is muted on purpose: the question a person opens
     this card with is "has anyone answered me", not "when is it fixed". */
  let repair = null;
  if (!finished && fixWindow) {
    repair = now.getTime() >= fixDue.getTime()
      ? `Still open, and past the ${fixWindow} we aim to fix it in.`
      : precise
        ? `We aim to have it sorted by ${fmtDue(fixDue, now)}.`
        : `We aim to have it sorted within ${fixWindow} of you raising it.`;
  }

  return { hue, headline, detail, planLine, cover: coverSentence(policy, businessHours), repair, finished };
}

/** The one line a list row can carry without becoming a card. */
function clockNote(ticket, resolved, now) {
  const c = customerClock(ticket, resolved, null, now);
  if (!c || c.finished) return null;
  return { hue: c.hue, text: c.headline };
}

/**
 * ONE OF MY REQUESTS, IN THE CONTAINED CARD.
 *
 * It opened in the admin app's dialog — close on the other side, a different
 * footer, a second way of moving in a portal that already had a card. It is the
 * portal's own card now, like the drill it was raised from.
 *
 * THE REPLY BOX IS THE FOOTER. Writing back is the one thing a person does on
 * this card, and it sat at the very bottom of a scroll, under the facts and
 * every message: the action was the last thing on the page. Pinned, it is there
 * on arrival however long the conversation has become.
 */
function RequestCard({
  ticket, queue, subform, requester, blocked, sla, businessHours, nameOf, now,
  onList, onClose, returnFocusTo,
}) {
  const { t, a } = useTheme();
  const [reply, setReply] = useState('');
  /* A REPLY THAT WAS SENT IS SHOWN LANDING. The conversation is the last thing
     on the card, so a reply appended to it arrived below the fold: the box
     emptied and nothing else on screen changed. The newest message is brought
     into view when — and only when — this reader has just sent one. */
  const [sent, setSent] = useState(0);
  const lastMessage = useRef(null);
  useEffect(() => {
    if (sent && lastMessage.current) lastMessage.current.scrollIntoView({ block: 'end' });
  }, [sent]);

  const clock = customerClock(ticket, sla, businessHours, now);
  const clockAccent = a(clock?.hue || 'gray');
  const finished = ['done', 'closed'].includes(statusMeta(ticket.status).group);
  const answers = ticket.answers || null;
  const answered = answers && subform
    ? (subform.fields || []).filter(f => !isEmptyAnswer(answers[f.id]))
    : [];

  /* PUBLIC ONLY, AND THAT IS THE WHOLE DIFFERENCE BETWEEN THE TWO CARDS.
     The agent's card and this one show the same record; an internal note is the
     one thing this reader does not get. Everything else on screen — the
     clock, the facts, the conversation, the reply — is identical. */
  const messages = (ticket.comments || [])
    .filter(c => !c.internal)
    .slice()
    .sort((x, y) => String(x.at || '').localeCompare(String(y.at || '')));

  /* THE REQUESTER CAN WRITE BACK, WHICH UNTIL NOW THEY COULD NOT.
     A customer reply is never a first response — that stamp belongs to the
     people who owe the answer, and letting an inbound message set it would
     have every clock stopping itself. Replying to a closed request reopens
     it, because the alternative is a person typing into a record nobody
     will ever route. */
  const send = () => {
    const body = reply.trim();
    if (!body || !requester?.id) return;
    const at = nowISO();
    patchIn('tickets', ticket.id, (current) => ({
      comments: [
        ...(current.comments || []),
        { id: uid('cmt'), authorId: requester.id, body, internal: false, at },
      ],
      ...(finished ? { status: 'open', resolvedAt: null } : null),
      updatedAt: at,
    }));
    setReply('');
    setSent(n => n + 1);
  };

  /* THE DESCRIPTION AND THE ANSWERS ARE THE SAME SENTENCE WHEN THE REQUEST
     CAME FROM THIS PORTAL. `composeDescription()` builds the description out
     of "label: value" pairs off the very answers a facts block would list, so
     drawing both printed every answer twice — the exact opposite of a boiled-
     down card. One account, once: the long-form answer leads as the person's
     own words, everything else that merely describes drops into the facts, and
     a record typed straight into the desk falls back to its prose because
     there the description is the only account there is. */
  const narrativeField = answered.find(f => f.type === 'textarea') || null;
  const narrative = narrativeField ? String(answers[narrativeField.id]) : (answered.length ? null : ticket.description);

  const facts = [
    ['Reference', ticket.key || ticket.id],
    ['Raised', joinParts([fmtDay(ticket.createdAt), fmtWhen(ticket.createdAt)])],
    ['With', queue?.name || 'Waiting to be routed'],
    ticket.contactId && requester && ticket.contactId !== requester.id
      ? ['Raised by', nameOf(ticket.contactId) || 'A colleague']
      : null,
    ...answered.filter(f => f !== narrativeField).map(f => [f.label, Array.isArray(answers[f.id])
      ? answers[f.id].join(', ')
      : answers[f.id] === true ? 'Yes' : String(answers[f.id])]),
  ].filter(Boolean);

  return (
    <LeafCard
      accent={entityHue('ticket')}
      eyebrow={ticket.key || 'Request'}
      title={ticket.title}
      subtitle={joinParts([
        `raised ${fmtWhen(ticket.createdAt)}`,
        ticket.updatedAt ? `updated ${fmtWhen(ticket.updatedAt)}` : null,
      ])}
      crumbs={[{ name: 'My requests', go: onList }, { name: ticket.key || 'Request' }]}
      levelKey={`request:${ticket.id}`}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      footer={
        <div className="w-full flex items-end gap-3">
          <Textarea
            accent={entityHue('ticket')}
            rows={2}
            className="flex-1 min-w-0"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            aria-label="Reply"
            placeholder="Anything that helps — what changed, what you have already tried."
          />
          <Button variant="grad" module="portal" icon={Send} disabled={!reply.trim()} onClick={send}
            className="flex-shrink-0">
            {finished ? 'Reply and reopen' : 'Send reply'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <StatusPill status={ticket.status} />
          <PriorityFlag priority={ticket.priority} />
          {queue && <Chip accent="gray" icon={Users}>{queue.name}</Chip>}
          {blocked && <Chip accent={entityHue('approval')} icon={Stamp}>Waiting on an approval</Chip>}
        </div>

        {/* ONE LINE, and it is a state rather than a policy (Phil, 2026-08-26).
          * This carried four lines: the state, how long the reply actually took
          * against the promise, the plan's reply window with the hours it is
          * counted in, and the repair window. Three of those four explain how the
          * clock works to somebody who only wants to know whether anyone has
          * answered them — the exact category W11.4 removed 629 instances of.
          * The headline stays because it is the one thing a waiting person opened
          * the card for, and it carries its own colour when we are late. */}
        {clock && (
          <p className={cx('flex items-start gap-2 rounded-xl border p-3 text-sm font-semibold',
            clockAccent.soft, clockAccent.border, clockAccent.fgOnSoft)}>
            <Clock size={ICON.md} className="mt-0.5 flex-shrink-0" />
            <span>{clock.headline}</span>
          </p>
        )}

        {narrative && (
          <div>
            <GroupLabel>What you told us</GroupLabel>
            <p className={cx('text-sm mt-1.5 whitespace-pre-line leading-relaxed', t.textSecondary)}>
              {narrative}
            </p>
          </div>
        )}

        {facts.length > 0 && (
          <div>
            <GroupLabel>Facts</GroupLabel>
            <dl className={cx('mt-1.5 rounded-xl border divide-y', t.portalCard, t.divideSoft)}>
              {facts.map(([label, value], i) => (
                <div key={`${label}-${i}`} className="flex items-baseline gap-3 px-3 py-2">
                  <dt className={cx('flex-shrink-0 w-36 text-xs truncate', t.textMuted)}>{label}</dt>
                  <dd className={cx('text-sm min-w-0 flex-1', t.text)}>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div>
          <GroupLabel>Messages</GroupLabel>
          {messages.length === 0 ? (
            <p className={cx('text-sm mt-1.5', t.textMuted)}>
              Nothing yet — the first reply from the team shows up here.
            </p>
          ) : (
            <div className="mt-1.5 space-y-2">
              {messages.map(c => (
                <MessageBubble
                  key={c.id}
                  message={c}
                  who={nameOf(c.authorId)}
                  mine={!!requester && c.authorId === requester.id}
                />
              ))}
              <span ref={lastMessage} aria-hidden className="block h-px" />
            </div>
          )}
          {finished && (
            <p className={cx('text-xs mt-3', t.textMuted)}>
              This request is closed. Replying opens it again and puts it back in front of the team.
            </p>
          )}
        </div>
      </div>
    </LeafCard>
  );
}

function MessageBubble({ message, who, mine }) {
  const { t } = useTheme();
  return (
    <div className={cx('rounded-xl border p-3', t.portalCard)}>
      <div className="flex items-center gap-2 mb-1.5">
        <Avatar name={who || 'Support'} size="sm" />
        <span className={cx('text-xs font-medium truncate', t.text)}>{mine ? 'You' : (who || 'Support')}</span>
        <span className={cx('text-[11px] ml-auto flex-shrink-0', t.textMuted)}>{fmtWhen(message.at)}</span>
      </div>
      <p className={cx('text-sm leading-relaxed whitespace-pre-line', t.textSecondary)}>{message.body}</p>
    </div>
  );
}

/* ==================================================================== *
 * Academy — the same atoms, sequenced, for whoever is signed in
 *
 * A course is a list, and a course opens as the contained card: it lists its
 * lessons, a lesson plays in the same card with the next one a press away, and
 * a knowledge check is taken there too. It used to be the one part of the
 * portal that replaced the page — a course page, then a lesson page, each with
 * its own Back bar and no way from one lesson to the next but back and down
 * again (plan.md W15.6).
 *
 * WHERE A LEARNER HAS GOT TO IS SHOWN. That is not the announcement the help
 * drill deliberately leaves out (docs/decisions.md, 2026-08-23): there the
 * reader arrived holding a problem and is not told an answer is taught
 * somewhere. Here they came to be taught, and how far they are is the first
 * thing they are looking for. It was computed and drawn nowhere.
 * ==================================================================== */

function AcademyScreen({ orgName, external, requester, curricula, courses, learning, byKb, onCourse }) {
  const { t } = useTheme();
  /* What is on this person's plate — a course somebody assigned them or one
     they have begun, which is to say one they are enrolled on — ahead of
     everything else that is merely open to them. A course in the second list
     can still show lessons read: an answer read in the help centre IS the
     lesson, and the learner is owed the credit for it wherever they see the
     course. */
  const mine = courses.filter(c => !!learning.get(c.id)?.enrollment);
  const rest = courses.filter(c => !mine.includes(c));

  return (
    <>
      <PageBand
        icon={GraduationCap}
        hue={entityHue('curriculum')}
        eyebrow="Academy"
        title={`${orgName} Academy`}
        sub={requester ? `The courses open to ${requester.name}.` : null}
      />

      <div className={cx(WIDE, 'pb-16 space-y-10')}>
        {courses.length === 0 && (
          <EmptyState icon={GraduationCap} title="No courses here yet"
            hint="Nothing has been published for you in this portal." />
        )}

        {mine.length > 0 && (
          <section>
            <SectionHead
              eyebrow="Your courses"
              title={plural(mine.length, 'course', 'courses')}
              hint="Assigned to you, or begun by you."
            />
            <div className="flex flex-wrap gap-4 items-stretch">
              {mine.map(c => (
                <CourseTile key={c.id} course={c} byKb={byKb} row={learning.get(c.id)} onOpen={() => onCourse(c.id)} />
              ))}
            </div>
          </section>
        )}

        {rest.length > 0 && (
          <section>
            <SectionHead
              eyebrow={mine.length ? 'Also open to you' : 'Courses'}
              title="Learn it end to end"
              hint={`${plural(rest.length, 'course is', 'courses are')} open to ${external ? 'customers' : 'you'}.`}
            />
            <div className="flex flex-wrap gap-4 items-stretch">
              {rest.map(c => (
                <CourseTile key={c.id} course={c} byKb={byKb} row={learning.get(c.id)} onOpen={() => onCourse(c.id)} />
              ))}
            </div>
          </section>
        )}

        {curricula.length > 0 && courses.length > 0 && (
          <section className="space-y-4">
            <SectionHead eyebrow="Learning paths" title="Courses that belong together" className="mb-0" />
            {curricula.map(cur => {
              /* The courses this portal actually offers, not every course the
                 curriculum names — a link to a card that cannot open is the same
                 broken promise the card itself would be. */
              const offered = (cur.courseIds || []).map(id => courses.find(c => c.id === id)).filter(Boolean);
              if (!offered.length) return null;
              return (
                <Panel
                  key={cur.id}
                  icon={Award}
                  accent={entityHue('curriculum')}
                  title={cur.name}
                  subtitle={cur.certificateName ? `Certificate: ${cur.certificateName}` : undefined}
                  action={cur.targetDays ? <Chip accent={entityHue('curriculum')} icon={Clock}>{cur.targetDays} days</Chip> : null}
                >
                  <div className="p-5 space-y-3">
                    <p className={cx('text-sm leading-relaxed', t.textSecondary)}>{cur.summary}</p>
                    {/* They were chips that could not be pressed, naming cards
                        that could. A course named here opens here. */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {offered.map(c => (
                        <Button key={c.id} variant="soft" accent={entityHue('course')} size="xs" icon={BookMarked}
                          onClick={() => onCourse(c.id)}>
                          {c.title}
                        </Button>
                      ))}
                    </div>
                  </div>
                </Panel>
              );
            })}
          </section>
        )}
      </div>
    </>
  );
}

/** How far through a course somebody is — a bar, and the count it stands for. */
function CourseProgress({ standing, enrollment, className }) {
  const { t, a } = useTheme();
  const done = a(statusMeta('resolved').hue);
  const live = a(entityHue('course'));
  if (!standing) return null;
  const closed = enrollment?.status === 'passed';
  const line = closed ? 'Complete'
    : !standing.done ? (enrollment ? 'Not started' : 'Open to you')
    : joinParts([
      `${standing.read} of ${plural(standing.lessons, 'lesson', 'lessons')} read`,
      standing.checks ? `${standing.passed} of ${plural(standing.checks, 'check', 'checks')} passed` : null,
    ]);
  const pct = closed ? 100 : standing.pct;
  return (
    <span className={cx('block', className)}>
      <span className={cx('block h-1.5 rounded-full overflow-hidden', t.trackOff)}
        role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Course completion">
        <span className={cx('block h-full rounded-full', closed ? done.solid : live.solid)}
          style={{ width: `${pct}%` }} />
      </span>
      <span className={cx('mt-1.5 flex items-center justify-between gap-2 text-xs', t.textMuted)}>
        <span className="truncate">{line}</span>
        <span className="tabular-nums flex-shrink-0">{pct}%</span>
      </span>
    </span>
  );
}

function CourseTile({ course, byKb, row, onOpen }) {
  const { t, a } = useTheme();
  const c = a(entityHue('course'));
  const lessons = lessonIdsOf(course);
  const minutes = courseMinutes(course, byKb);
  const enrollment = row?.enrollment || null;

  return (
    <button
      onClick={onOpen}
      className={cx('group relative text-left rounded-2xl border overflow-hidden p-5 flex flex-col',
        'flex-1 basis-[20rem] min-w-[17rem] shadow-sm',
        'transition-transform duration-200 hover:-translate-y-1 hover:shadow-xl', t.portalCard)}
    >
      <span aria-hidden className={cx('absolute inset-x-0 top-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity', c.rail)} />
      <span aria-hidden className={cx('absolute inset-0 rounded-2xl border-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity', c.borderStrong)} />

      <span className="flex items-start justify-between gap-3">
        <IconTile icon={BookMarked} accent={entityHue('course')} size="lg" />
        <span className="flex items-center gap-1.5 flex-wrap justify-end">
          {enrollment?.certified && <Chip accent={entityHue('certificate')} icon={Award}>Certificate earned</Chip>}
          {!enrollment?.certified && course.certificate && <Chip accent={entityHue('certificate')} icon={Award}>Certificate</Chip>}
          {enrollment && enrollment.status !== 'passed' && enrollment.dueAt && (
            <Chip accent="slate" icon={CalendarClock}>Due {fmtDay(enrollment.dueAt)}</Chip>
          )}
        </span>
      </span>

      <span className={cx('mt-4 block text-base font-semibold leading-snug text-balance', t.text)}>{course.title}</span>
      <span className={cx('mt-2 block text-sm leading-relaxed line-clamp-2 min-h-[2.75rem]', t.textSecondary)}>
        {course.summary}
      </span>

      <CourseProgress standing={row?.standing} enrollment={enrollment} className="mt-4 mb-4" />

      <span className={cx('mt-auto pt-4 flex items-center gap-x-4 gap-y-1 flex-wrap text-xs border-t', t.textMuted, t.border)}>
        <span className="flex items-center gap-1.5"><BookOpen size={ICON.xs} />{plural(lessons.length, 'lesson', 'lessons')}</span>
        {minutes ? <span className="flex items-center gap-1.5"><Clock size={ICON.xs} />{fmtMinutes(minutes)}</span> : null}
        <span className="flex items-center gap-1.5"><Layers size={ICON.xs} />{plural((course.modules || []).length, 'module', 'modules')}</span>
      </span>
    </button>
  );
}

/**
 * A COURSE, ITS LESSONS AND ITS CHECKS — ONE CARD, THREE LEVELS.
 *
 *   the course   its modules, every lesson and check in them, and how far in
 *   a lesson     the atom, read exactly as the help centre shows it, with the
 *                next step a press away
 *   a check      the module's knowledge check, marked on the spot
 *
 * The frame is mounted once for all three, so moving from lesson to lesson
 * changes the content and never the card.
 *
 * THE SAME TWO GATES THE HELP CENTRE APPLIES. A lesson this portal may not show
 * stays on the course as an inert row that says so: dropping it silently is its
 * own lie — the module would claim four lessons and list three, and the reader
 * could not tell an authoring gap from a short course. The row names a state,
 * not an explanation, and it says nothing about WHY (draft or wrong reader is
 * editorial state, and a learner is not who that is for).
 */
function AcademyCard({
  course, lessonId, checkId, byKb, audience, enrollment, standing,
  onList, onCourse, onLesson, onCheck, onMarked, onClose, returnFocusTo,
}) {
  const { t } = useTheme();
  /* The check being taken. Held here because the footer marks it; treated as
     empty the moment it belongs to a different check. */
  const [sitting, setSitting] = useState({ id: null, answers: {}, result: null });
  const taken = sitting.id === checkId ? sitting : { id: checkId, answers: {}, result: null };

  const steps = courseSteps(course);
  const openLessons = lessonIdsOf(course).filter(id => readableAtom(byKb.get(id), audience));
  const lesson = lessonId && openLessons.includes(lessonId) ? byKb.get(lessonId) : null;
  const quiz = checkId ? (course.modules || []).find(m => m.quiz?.id === checkId)?.quiz || null : null;
  const level = lessonId ? 'lesson' : checkId ? 'check' : 'course';
  const guide = lesson?.format === 'guide';

  /* What comes after the level on screen: the next thing in the course's own
     order that this portal can actually open. */
  const here = steps.findIndex(st => (level === 'lesson' ? st.kind === 'lesson' && st.id === lessonId
    : st.kind === 'check' && st.id === checkId));
  const after = here < 0 ? null
    : steps.slice(here + 1).find(st => st.kind === 'check' || openLessons.includes(st.id)) || null;
  const take = (st) => (st.kind === 'lesson' ? onLesson(st.id) : onCheck(st.id));
  const afterLabel = !after ? null : after.kind === 'lesson' ? 'Next lesson' : 'Knowledge check';
  const afterName = !after ? null
    : after.kind === 'lesson' ? byKb.get(after.id)?.title
    : (course.modules || []).find(m => m.quiz?.id === after.id)?.quiz?.title || 'Knowledge check';

  const bar = quiz?.passingScore ?? course.passingScore ?? 80;
  const questions = quiz?.questions || [];
  const mark = () => {
    const result = gradeCheck(questions, taken.answers, bar);
    setSitting({ id: checkId, answers: taken.answers, result });
    onMarked(checkId, result);
  };

  const crumbs = level === 'course'
    ? [{ name: 'Academy', go: onList }, { name: course.title }]
    : [{ name: 'Academy', go: onList }, { name: course.title, go: onCourse }, { name: lesson?.title || quiz?.title || 'Lesson' }];

  const minutes = courseMinutes(course, byKb);
  /* "Carry on" is for a course somebody is on. A course nobody has opened can
     still show lessons read — answers read in the help centre — and it is
     still theirs to START. */
  const begun = !!enrollment && !!standing?.started;

  const footer = level === 'course' ? (
    <>
      <Button variant="outline" icon={ArrowLeft} onClick={onList}>Back to the Academy</Button>
      {standing?.next ? (
        <Button variant="grad" module="portal" size="lg" iconRight={ArrowRight} onClick={() => take(standing.next)}>
          {begun ? 'Carry on' : 'Start the course'}
        </Button>
      ) : (
        <Button variant="grad" module="portal" onClick={onClose}>Done</Button>
      )}
    </>
  ) : level === 'lesson' ? (
    <>
      <Button variant="outline" icon={ArrowLeft} onClick={onCourse}>Back to the course</Button>
      <span className="flex items-center gap-3 min-w-0">
        {afterName && <span className={cx('hidden sm:block text-xs truncate max-w-[18rem]', t.textMuted)}>Up next: {afterName}</span>}
        {after ? (
          <Button variant="grad" module="portal" size="lg" iconRight={ArrowRight} onClick={() => take(after)}
            className="flex-shrink-0">
            {afterLabel}
          </Button>
        ) : (
          <Button variant="grad" module="portal" size="lg" icon={Check} onClick={onCourse} className="flex-shrink-0">
            Finish
          </Button>
        )}
      </span>
    </>
  ) : (
    <>
      <Button variant="outline" icon={ArrowLeft} onClick={onCourse}>Back to the course</Button>
      {!taken.result ? (
        <Button variant="grad" module="portal" size="lg" icon={ListChecks}
          disabled={!questions.length || questions.some(question => !(taken.answers[question.id] || []).length)}
          onClick={mark}>
          Check my answers
        </Button>
      ) : !taken.result.passed ? (
        <Button variant="solid" accent={entityHue('quiz')} size="lg" icon={RotateCcw}
          onClick={() => setSitting({ id: checkId, answers: {}, result: null })}>
          Try again
        </Button>
      ) : after ? (
        <Button variant="grad" module="portal" size="lg" iconRight={ArrowRight} onClick={() => take(after)}>
          {afterLabel}
        </Button>
      ) : (
        <Button variant="grad" module="portal" size="lg" icon={Check} onClick={onCourse}>Finish</Button>
      )}
    </>
  );

  return (
    <LeafCard
      accent={level === 'check' ? entityHue('quiz') : level === 'lesson' ? entityHue(guide ? 'guide' : 'lesson') : entityHue('course')}
      eyebrow={level === 'course' ? 'Course'
        : level === 'check' ? 'Knowledge check'
        : lesson ? `Lesson ${openLessons.indexOf(lessonId) + 1} of ${openLessons.length}` : 'Lesson'}
      title={level === 'course' ? course.title : level === 'check' ? (quiz?.title || 'Knowledge check') : (lesson?.title || 'Lesson')}
      crumbs={crumbs}
      wide={guide}
      levelKey={`academy:${course.id}:${level}:${lessonId || checkId || ''}`}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      footer={footer}
    >
      {level === 'lesson' ? (
        lesson ? (
          <div className="space-y-7">
            <LeafReading atom={lesson} />
            {(lesson.check || []).length > 0 && <SelfCheck key={lesson.id} questions={lesson.check} />}
          </div>
        ) : (
          <EmptyState icon={FileQuestion} title="That lesson is not available here"
            hint="It is not published in this portal. Go back to the course and pick another." />
        )
      ) : level === 'check' ? (
        quiz ? (
          <div className="space-y-5">
            {!taken.result ? (
              <Banner accent={entityHue('quiz')} icon={ListChecks}
                title={`${plural(questions.length, 'question', 'questions')} · pass at ${bar}%`} />
            ) : taken.result.passed ? (
              <Banner accent={statusMeta('resolved').hue} icon={CircleCheck}
                title={`Passed — ${taken.result.correct} of ${taken.result.total} right`}>
                {enrollment || begun ? 'Kept against your course.' : null}
              </Banner>
            ) : (
              <Banner accent="amber" icon={CircleAlert}
                title={`${taken.result.correct} of ${taken.result.total} right — ${bar}% is the pass mark`}>
                Read what was missed below, then have another go.
              </Banner>
            )}
            <CheckQuestions
              questions={questions}
              answers={taken.answers}
              marked={!!taken.result}
              onAnswer={(id, picks) => setSitting({ id: checkId, answers: { ...taken.answers, [id]: picks }, result: null })}
            />
          </div>
        ) : (
          <EmptyState icon={FileQuestion} title="That check is not part of this course" />
        )
      ) : (
        <div className="space-y-7">
          <div>
            <p className={cx('text-[15px] leading-relaxed', t.textSecondary)}>{course.summary}</p>
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {course.certificate && (
                <Chip accent={entityHue('certificate')} icon={Award}>
                  {enrollment?.certified ? 'Certificate earned' : course.certificateName || 'Certificate'}
                </Chip>
              )}
              <Chip accent="slate" icon={Clock}>{fmtMinutes(minutes) || 'Self-paced'}</Chip>
              {enrollment && enrollment.status !== 'passed' && enrollment.dueAt && (
                <Chip accent="slate" icon={CalendarClock}>Due {fmtDay(enrollment.dueAt)}</Chip>
              )}
            </div>
            <CourseProgress standing={standing} enrollment={enrollment} className="mt-4" />
            {/* A COURSE CLOSES ON EVERY LESSON IT CARRIES, the rule Learning
                closes on — including one this portal cannot show yet. So a
                learner can do everything on this card and still not be done,
                and that has to be said: 100% with no certificate and no
                reason is the count disagreeing with the outcome. */}
            {standing?.finished && enrollment?.status !== 'passed' && standing.withheld > 0 && (
              <Banner accent="amber" icon={Info} title="Everything you can open here is done" className="mt-4">
                {plural(standing.withheld, 'lesson has', 'lessons have')} not been published here yet.
                The course is marked complete once {standing.withheld === 1 ? 'it is' : 'they are'} and you have read {standing.withheld === 1 ? 'it' : 'them'}.
              </Banner>
            )}
          </div>

          {(course.modules || []).map((m, mi) => (
            <section key={m.id}>
              <LeafSectionHead eyebrow={`Module ${mi + 1}`} title={m.title} hint={m.summary} />
              <div className={DENSITY.rowGap}>
                {(m.lessonIds || []).map(id => {
                  const k = byKb.get(id);
                  if (!k) return null;
                  return (
                    <LessonRow
                      key={id}
                      atom={k}
                      readable={readableAtom(k, audience)}
                      read={!!standing?.credited.has(id)}
                      onOpen={() => onLesson(id)}
                    />
                  );
                })}
                {m.quiz && (
                  <CheckRow
                    quiz={m.quiz}
                    bar={m.quiz.passingScore || course.passingScore || 80}
                    passed={!!standing?.passedIds.has(m.quiz.id)}
                    onOpen={() => onCheck(m.quiz.id)}
                  />
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </LeafCard>
  );
}

function LessonRow({ atom, readable, read, onOpen }) {
  const { t, a } = useTheme();
  const guide = atom.format === 'guide';
  const c = a(entityHue('lesson'));
  const done = a(statusMeta('resolved').hue);
  const Glyph = guide ? LayoutGrid : BookOpen;

  const body = (
    <>
      <IconTile icon={Glyph} accent={entityHue(guide ? 'guide' : 'lesson')} size="sm" />
      <span className="min-w-0 flex-1">
        <span className={cx('block text-sm font-medium truncate', readable ? t.text : t.textMuted)}>{atom.title}</span>
        <span className={cx('block text-xs truncate', t.textMuted)}>
          {readable ? (atom.objective || atom.summary) : 'Not available in this portal'}
        </span>
      </span>
    </>
  );

  /* Not a button, because there is nothing to press. It keeps its place in the
   * sequence so the module's count and its list agree. */
  if (!readable) {
    return (
      <div className={cx('w-full rounded-xl border border-dashed flex items-center gap-3', DENSITY.rowPad, t.portalCard)}>
        {body}
      </div>
    );
  }

  return (
    <button
      onClick={onOpen}
      className={cx('group w-full text-left rounded-xl border flex items-center gap-3 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg',
        DENSITY.rowPad, t.portalCard)}
    >
      {body}
      <span className="flex items-center gap-2.5 flex-shrink-0">
        {read && (
          <span className={cx('flex items-center gap-1 text-xs font-medium', done.fg)}>
            <CircleCheck size={ICON.base} />Read
          </span>
        )}
        <EntityTag kind={guide ? 'guide' : 'article'} />
        {atom.minutes ? <span className={cx('text-xs tabular-nums', t.textMuted)}>{atom.minutes} min</span> : null}
        <ChevronRight size={ICON.md} className={cx('opacity-0 group-hover:opacity-100 transition-opacity', c.fg)} />
      </span>
    </button>
  );
}

/** A module's knowledge check, as a row. It was drawn as one and could not be pressed. */
function CheckRow({ quiz, bar, passed, onOpen }) {
  const { t, a } = useTheme();
  const c = a(entityHue('quiz'));
  const done = a(statusMeta('resolved').hue);
  return (
    <button
      onClick={onOpen}
      className={cx('group w-full text-left rounded-xl border flex items-center gap-3 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg',
        DENSITY.rowPad, t.portalCard)}
    >
      <IconTile icon={ShieldCheck} accent={entityHue('quiz')} size="sm" />
      <span className="min-w-0 flex-1">
        <span className={cx('block text-sm font-medium truncate', t.text)}>{quiz.title || 'Knowledge check'}</span>
        <span className={cx('block text-xs', t.textMuted)}>
          {plural((quiz.questions || []).length, 'question', 'questions')} · pass at {bar}%
        </span>
      </span>
      <span className="flex items-center gap-2.5 flex-shrink-0">
        {passed && (
          <span className={cx('flex items-center gap-1 text-xs font-medium', done.fg)}>
            <CircleCheck size={ICON.base} />Passed
          </span>
        )}
        <EntityTag kind="quiz" />
        <ChevronRight size={ICON.md} className={cx('opacity-0 group-hover:opacity-100 transition-opacity', c.fg)} />
      </span>
    </button>
  );
}

/* ==================================================================== *
 * Knowledge checks
 *
 * Two of them, and they are different things. A LESSON carries its own — the
 * atom's built-in questions, there so a reader can tell whether it landed; it
 * is for them, and nothing is kept. A MODULE carries the course's assessment,
 * which is marked against a pass mark and kept on the enrolment.
 * ==================================================================== */

function CheckQuestions({ questions, answers, marked, onAnswer }) {
  return (
    <ol className="space-y-5">
      {questions.map((question, i) => (
        <li key={question.id}>
          <CheckQuestion
            index={i}
            question={question}
            picked={answers[question.id] || []}
            marked={marked}
            onPick={(picks) => onAnswer(question.id, picks)}
          />
        </li>
      ))}
    </ol>
  );
}

function CheckQuestion({ index, question, picked, marked, onPick }) {
  const { t, a } = useTheme();
  const chosen = a(entityHue('quiz'));
  const good = a(statusMeta('resolved').hue);
  const bad = a('red');
  const multi = question.type === 'multi';
  const rightIds = (question.options || []).filter(o => o.correct).map(o => o.id);
  const right = picked.slice().sort().join(',') === rightIds.slice().sort().join(',');

  const toggle = (id) => {
    if (marked) return;
    onPick(multi ? (picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id]) : [id]);
  };

  return (
    <div>
      <p className={cx('text-sm font-medium leading-snug', t.text)}>
        <span className={cx('tabular-nums mr-1.5', t.textMuted)}>{index + 1}.</span>{question.prompt}
      </p>
      {multi && <p className={cx('text-xs mt-0.5', t.textMuted)}>Choose every one that applies.</p>}
      <div className="mt-2 space-y-1.5">
        {(question.options || []).map(o => {
          const on = picked.includes(o.id);
          const tone = marked
            ? o.correct ? cx(good.soft, good.borderStrong, good.fgOnSoft)
              : on ? cx(bad.soft, bad.borderStrong, bad.fgOnSoft)
              : cx(t.bgCard, t.border, t.textMuted)
            : on ? cx(chosen.soft, chosen.borderStrong, chosen.fgOnSoft)
              : cx(t.portalCard, t.textSecondary);
          return (
            <button
              key={o.id}
              onClick={() => toggle(o.id)}
              aria-pressed={on}
              disabled={marked}
              className={cx('w-full text-left rounded-xl border px-3 py-2 text-sm flex items-center gap-2.5 transition-colors', tone)}
            >
              <span className={cx('w-4 h-4 flex-shrink-0 border flex items-center justify-center',
                multi ? 'rounded' : 'rounded-full', on || (marked && o.correct) ? 'border-current' : t.borderLight)}>
                {(on || (marked && o.correct)) && <Check size={ICON.xs} />}
              </span>
              <span className="min-w-0 flex-1">{o.label}</span>
            </button>
          );
        })}
      </div>
      {marked && question.explanation && (
        <p className={cx('mt-2 text-xs leading-relaxed', right ? good.fg : t.textSecondary)}>
          <strong className="font-semibold">{right ? 'Right. ' : 'Not quite. '}</strong>{question.explanation}
        </p>
      )}
    </div>
  );
}

/**
 * THE LESSON'S OWN CHECK, UNDER THE LESSON.
 *
 * It sits BELOW the reading, never through it: the guide carousel is settled
 * (docs/decisions.md, 2026-08-23) and anything new goes underneath. It is the
 * reader's own check — answered, marked, and not kept anywhere, which the
 * heading says.
 */
function SelfCheck({ questions }) {
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState(false);
  const ready = questions.every(question => (answers[question.id] || []).length);

  return (
    <section>
      <LeafSectionHead
        eyebrow="Check yourself"
        title={questions.length > 1 ? 'A few quick questions' : 'One quick question'}
        hint="For you — nothing here is marked against your course."
      />
      <CheckQuestions
        questions={questions}
        answers={answers}
        marked={marked}
        onAnswer={(id, picks) => setAnswers(prev => ({ ...prev, [id]: picks }))}
      />
      <div className="mt-4">
        {marked ? (
          <Button variant="soft" accent={entityHue('quiz')} size="sm" icon={RotateCcw}
            onClick={() => { setAnswers({}); setMarked(false); }}>
            Clear my answers
          </Button>
        ) : (
          <Button variant="soft" accent={entityHue('quiz')} size="sm" icon={ListChecks}
            disabled={!ready} onClick={() => setMarked(true)}>
            Show me how I did
          </Button>
        )}
      </div>
    </section>
  );
}

/* ==================================================================== *
 * Footer — brand, the quiet links, and the sign-in note that used to be a
 * full-width banner competing with the hero.
 * ==================================================================== */

function PortalFooter({
  form, orgName, external, requester, hasApprovals, hasAcademy, onTab,
}) {
  const { t } = useTheme();
  const look = usePortalLook();
  return (
    <footer className={cx('border-t mt-4', t.border)}>
      <div className={cx(WIDE, 'py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.2fr]')}>
        <div>
          <span className="flex items-center gap-2.5">
            <span className={cx('w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center', look.brandFill)}>
              {look.logo && <img src={look.logo} alt="" className="w-6 h-6 object-contain" />}
            </span>
            <span className={cx('text-base font-semibold', t.text)}>{orgName}</span>
          </span>
          {form.description && (
            <p className={cx('mt-4 text-sm leading-relaxed max-w-sm', t.textSecondary)}>{form.description}</p>
          )}
        </div>

        <nav aria-label="Portal">
          <p className={cx('text-xs font-medium mb-3', t.textMuted)}>This portal</p>
          <ul className="space-y-2.5">
            {/* The same places the bar names, in the same order, going to the
                same addresses. Worded as destinations — "Help centre", not a
                second control called Get Help. */}
            <li>
              <button onClick={() => onTab('help')} className={cx('text-sm hover:underline', t.textSecondary)}>Help center home</button>
            </li>
            <li>
              <button onClick={() => onTab('services')} className={cx('text-sm hover:underline', t.textSecondary)}>Everything you can order</button>
            </li>
            <li>
              <button onClick={() => onTab('requests')} className={cx('text-sm hover:underline', t.textSecondary)}>Requests you have raised</button>
            </li>
            {hasApprovals && (
              <li>
                <button onClick={() => onTab('approvals')} className={cx('text-sm hover:underline', t.textSecondary)}>Decisions waiting on you</button>
              </li>
            )}
            {hasAcademy && (
              <li>
                <button onClick={() => onTab('academy')} className={cx('text-sm hover:underline', t.textSecondary)}>Courses</button>
              </li>
            )}
          </ul>
        </nav>

        <div>
          <p className={cx('text-xs font-medium mb-3', t.textMuted)}>Signing in</p>
          <p className={cx('text-sm leading-relaxed', t.textSecondary)}>
            {form.requireSignIn ? (
              <>
                This portal requires an {external ? 'account' : `${orgName}`} sign-in.
                {requester && <> You are signed in as <strong className={t.text}>{requester.name}</strong>.</>}
              </>
            ) : (
              <>
                Anyone can read and search without signing in. A sign-in is only asked for when you raise a request.
              </>
            )}
          </p>
        </div>
      </div>

      <div className={cx('border-t', t.border)}>
        <div className={cx(WIDE, 'py-5 flex items-center justify-between gap-3 flex-wrap text-xs')}>
          <span className={t.textMuted}>{orgName} · {form.name}</span>
          <span className={cx('flex items-center gap-1.5', t.textMuted)}>
            Powered by
            <span className={cx('inline-flex items-center gap-1.5 font-medium', t.textSecondary)}>
              <span className={cx('w-3.5 h-3.5 rounded-[4px] flex-shrink-0', FLAT.brand)} />
              RelayHQ
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ==================================================================== *
 * The argument
 *
 * Everything below is computed from state. No industry statistics, no outside
 * research — only what is true of the data on this screen. It lives behind a
 * quiet footer link now, because a customer came here for help, not for a
 * pitch — but a viewer evaluating the product can still open it in one click.
 * ==================================================================== */

