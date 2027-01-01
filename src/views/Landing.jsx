import React, { useMemo, useState, useEffect } from 'react';
import { ArrowRight, CircleCheck, Inbox, LifeBuoy, GraduationCap } from 'lucide-react';
import { useTheme, cx, GRADIENT, ICON } from '@/ds';
import { useStore } from '@/store/store.js';
import { navigate } from '@/lib/router.js';
import { useMultiCompany } from '@/lib/tenancy.js';
/* The nav bar itself. Landing is one of App's lazy views, so App has finished
 * evaluating long before this module loads — the import is safe in that
 * direction, and it is the only way the pitch can say how many places the nav
 * bar has without somebody typing the number. */
import { navGroups, TOP_ITEMS } from '@/App.jsx';

/**
 * The landing page — the empty hash route, so the bare URL is the pitch and the
 * app starts one click away.
 *
 * WHAT IT ARGUES, since phase 3 (2026-11-28). Phil's rule first, because it is
 * what a visitor will feel before they read anything: three clicks from the nav
 * bar to anything, and whatever opens is a card over the page you were on. Then
 * the three products that rule runs through — internal service, external
 * customer service, training — and the one idea underneath them: an atom is
 * written once and read three ways.
 *
 * It is a WALKTHROUGH rather than a feature grid, and every step carries real
 * captures of the screen it is describing (`bun scripts/gen-shots.js`).
 *
 * EVERY NUMBER HERE IS COUNTED. From the seed, or — for the nav bar — from the
 * app's own nav table. Not a flourish: four research passes found no
 * trustworthy third-party deflection statistic anywhere, so this product only
 * shows figures a reader can go and check a minute later. A sentence that names
 * a quantity takes it from `useCounts`; if the data cannot support the
 * sentence, the sentence changes, not the number.
 *
 * WHAT IT MUST NOT SAY. No customer logos, no testimonials, no performance
 * claims, and nothing that implies a server: this is a prototype that lives in
 * one browser, and the foot of the page says so.
 */

/* The rotating word. The category has a different name depending on who is
 * asking — customer service, HR service management, ITSM — and the argument of
 * the product is that they are one system. The headline makes that argument
 * before the copy does. */
const AUDIENCES = ['Customer', 'HR', 'IT', 'Finance', 'Everything'];
/* One second a word, run once, and STOP on "Everything" — the word that covers
 * the rest. A headline that cycles forever is a thing the eye keeps returning
 * to; one that resolves makes its point and then lets the page be read. It also
 * means the page carries no perpetually-updating text, which is the WCAG 2.2.2
 * concern rather than the animation itself. */
const ROTATE_MS = 1000;

const NAV = [
  { label: 'Portal', to: ['portal'] },
  { label: 'Products & Services', to: ['catalog'] },
  { label: 'Library', to: ['library'] },
];

/* ==================================================================== */

export default function Landing() {
  const { t } = useTheme();
  const s = useStore(st => st);
  const n = useCounts(s);
  const nav = useNav();

  return (
    <div className={cx('flex-1 overflow-auto', t.bg)}>
      <TopNav />
      <Hero />
      <Thesis n={n} />
      <StepRule nav={nav} />
      <StepDesk n={n} />
      <StepCatalog n={n} />
      <StepAtom n={n} />
      <StepLibrary n={n} />
      <StepPortal n={n} />
      <StepUsers n={n} />
      <StepBehind n={n} />
      <ModuleGrid nav={nav} />
      <Foot />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Counts — nothing on this page is typed in
 * ------------------------------------------------------------------ */

const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
/** A count as a word where a sentence opens with it, and as digits past twelve. */
function countWord(k) {
  return NUMBER_WORDS[k] || String(k);
}
function plural(k, one, many) {
  return `${k} ${k === 1 ? one : many}`;
}

/** The nav bar as this build shows it — the single-company build hides the client group. */
function useNav() {
  const multiCompany = useMultiCompany();
  return useMemo(() => {
    const items = navGroups(multiCompany).flatMap(g => g.items);
    return { items, count: items.length };
  }, [multiCompany]);
}

function useCounts(s) {
  return useMemo(() => {
    const knowledge = s.knowledge || [];
    const courses = s.courses || [];
    const subforms = s.subforms || [];
    const services = s.serviceItems || [];
    const portals = s.forms || [];
    const reads = s.lessonRecords || [];

    /* The catalog, by tier, and how many places cite each atom. */
    const tiers = { product: 0, subcategory: 0, item: 0 };
    const citedOn = new Map();
    let itemsWithKnowledge = 0;
    let itemsWithForm = 0;
    const walk = (nodes) => {
      for (const node of nodes || []) {
        if (tiers[node.type] !== undefined) tiers[node.type] += 1;
        if (node.type === 'item') {
          if ((node.knowledgeIds || []).length) itemsWithKnowledge += 1;
          if ((node.subformIds || []).length) itemsWithForm += 1;
        }
        for (const id of node.knowledgeIds || []) citedOn.set(id, (citedOn.get(id) || 0) + 1);
        walk(node.children);
      }
    };
    walk(s.catalog);

    /* Lessons. A lesson is an id in a module — the question is whether every
     * one of them is an atom, and in how many courses each atom is taught. */
    const atomIds = new Set(knowledge.map(k => k.id));
    const taughtIn = new Map();
    let lessons = 0;
    let lessonsThatAreAtoms = 0;
    for (const c of courses) {
      const inThisCourse = new Set();
      for (const m of c.modules || []) {
        for (const l of m.lessonIds || []) {
          lessons += 1;
          if (atomIds.has(l)) lessonsThatAreAtoms += 1;
          inThisCourse.add(l);
        }
      }
      for (const id of inThisCourse) taughtIn.set(id, (taughtIn.get(id) || 0) + 1);
    }

    /* Reads, by where they happened. */
    const readsOf = new Map();
    const bySource = { course: 0, deflection: 0, agent_context: 0 };
    for (const r of reads) {
      if (bySource[r.source] !== undefined) bySource[r.source] += 1;
      const mine = readsOf.get(r.knowledgeId) || { course: 0, deflection: 0, agent_context: 0 };
      if (mine[r.source] !== undefined) mine[r.source] += 1;
      readsOf.set(r.knowledgeId, mine);
    }
    const readAllThreeWays = (id) => {
      const r = readsOf.get(id);
      return !!r && r.course > 0 && r.deflection > 0 && r.agent_context > 0;
    };

    /* The atom the dark band holds up: one the demo's own records show doing
     * all three jobs — cited by the catalog, taught in a course, and read in a
     * course, in the help centre and on a ticket. The most-read such atom, so
     * the choice is the data's and not an author's. */
    const dual = knowledge.filter(k => citedOn.has(k.id) && taughtIn.has(k.id));
    const total = (id) => { const r = readsOf.get(id); return r ? r.course + r.deflection + r.agent_context : 0; };
    const candidates = dual.filter(k => readAllThreeWays(k.id)).sort((a, b) => total(b.id) - total(a.id));
    const pick = candidates[0] || dual[0] || null;
    const atom = pick && {
      title: pick.title,
      items: citedOn.get(pick.id) || 0,
      courses: taughtIn.get(pick.id) || 0,
      reads: readsOf.get(pick.id) || { course: 0, deflection: 0, agent_context: 0 },
    };

    const selfOrgId = s.settings?.selfOrgId;
    return {
      /* the three products */
      tickets: (s.tickets || []).length,
      changes: (s.changes || []).length,
      problems: (s.problems || []).length,
      contacts: (s.contacts || []).length,
      customerOrgs: (s.organizations || []).filter(o => o.id !== selfOrgId).length,
      slas: (s.slaPolicies || []).length,
      /* the desk */
      tasks: (s.tasks || []).length,
      approvals: (s.approvals || []).length,
      enrollments: (s.enrollments || []).length,
      /* the catalog */
      categories: tiers.product,
      subcategories: tiers.subcategory,
      items: tiers.item,
      itemsWithKnowledge,
      itemsWithForm,
      services: services.length,
      servicesWithSignOff: services.filter(x => x.approvalPolicyId).length,
      /* the atom */
      atoms: knowledge.length,
      dual: dual.length,
      threeWay: knowledge.filter(k => readAllThreeWays(k.id)).length,
      atom,
      reads: reads.length,
      readsCourse: bySource.course,
      readsHelp: bySource.deflection,
      readsDesk: bySource.agent_context,
      /* the library */
      forms: subforms.length,
      courses: courses.length,
      curricula: (s.curricula || []).length,
      learners: new Set((s.enrollments || []).map(e => e.learnerId)).size,
      lessons,
      lessonsThatAreAtoms,
      /* the portal */
      portals: portals.filter(f => f.published).length,
      /* people */
      staff: (s.directory || []).length,
      /* behind it */
      queues: (s.queues || []).length,
      routed: subforms.filter(f => f.routing?.queueId).length,
      rules: (s.rules || []).length,
      policies: (s.approvalPolicies || []).length,
      automations: (s.automations || []).length,
      runs: (s.automationRuns || []).length,
    };
  }, [s]);
}

/* ------------------------------------------------------------------ *
 * Chrome
 * ------------------------------------------------------------------ */

function TopNav() {
  const { t } = useTheme();
  return (
    <header className={cx('sticky top-0 z-30 border-b backdrop-blur-xl', t.border, t.bgSidebar)}>
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center gap-6">
        <button onClick={() => navigate('')} className="flex items-center gap-2.5 flex-shrink-0">
          <span className={cx('w-8 h-8 rounded-xl flex items-center justify-center shadow-md', GRADIENT.brand)}>
            <Mark />
          </span>
          <span className={cx('font-semibold tracking-tight', t.text)}>RelayHQ</span>
        </button>
        <nav className="hidden md:flex items-center gap-5 ml-4">
          {NAV.map(item => (
            <button key={item.label} onClick={() => navigate(...item.to)}
              className={cx('text-sm hover:underline', t.textSecondary)}>{item.label}</button>
          ))}
        </nav>
        <div className="flex-1" />
        <button onClick={() => navigate('workspace')}
          className={cx('inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-lg transition motion-reduce:transition-none hover:brightness-105',
            GRADIENT.brandBar)}>
          Open the demo <ArrowRight size={ICON.base} />
        </button>
      </div>
    </header>
  );
}

function Mark() {
  return (
    <svg width="17" height="17" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M28 72V30h24a13 13 0 010 26H38l18 16" stroke="#fff" strokeWidth="10"
        fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * Hero
 * ------------------------------------------------------------------ */

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  });
  useEffect(() => {
    let mq;
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)'); } catch { return undefined; }
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/**
 * The rotating audience word — the biggest thing on the page.
 *
 * It runs ONCE, a second a word, and settles on "Everything". Resolving rather
 * than looping is the whole point: the cycle says the category has four names,
 * and the last word says they are one product. A permanent loop would keep
 * pulling the eye back and would leave auto-updating text on the page forever,
 * which is the actual WCAG 2.2.2 concern.
 *
 * ACCESSIBILITY, deliberately:
 *   - under prefers-reduced-motion it never animates at all: "Everything" is
 *     there from the first paint
 *   - the cycling span is aria-hidden and the list is exposed once as a static
 *     label, because a live region would re-announce five times in four seconds
 *   - the longest word reserves the width, so the headline never reflows
 *     mid-sentence
 */
function RotatingWord() {
  const reduced = usePrefersReducedMotion();
  const [i, setI] = useState(0);
  const settled = i >= AUDIENCES.length - 1;

  useEffect(() => {
    if (reduced || settled) return undefined;
    const id = setTimeout(() => setI(x => x + 1), ROTATE_MS);
    return () => clearTimeout(id);
  }, [reduced, settled, i]);

  const word = reduced ? 'Everything' : AUDIENCES[i];
  const animate = !reduced && !settled;

  return (
    <span
      className="relative inline-block align-baseline leading-[0.95]"
      aria-label="Customer, HR, IT, Finance — everything"
    >
      {/* Reserves the width of the longest word so the line never jumps. */}
      <span aria-hidden="true" className="invisible">Everything</span>
      {/* The box extends BELOW the line box on purpose. `bg-clip-text` paints the
          gradient only where the element's own background reaches, and this line
          is set at 0.95 leading — tighter than the glyphs. With `inset-0` the
          descender of the y in "Everything" fell outside the painted area and
          read as clipped by the line beneath it. Nothing moves: the extra depth
          is background only. */}
      <span
        key={word}
        aria-hidden="true"
        className={cx('absolute inset-x-0 top-0 -bottom-[0.16em] whitespace-nowrap bg-clip-text text-transparent',
          GRADIENT.brandBar, animate && 'animate-[rhqWordIn_.34s_ease-out]')}
      >
        {word}
      </span>
    </span>
  );
}

function Hero() {
  const { t, dark } = useTheme();
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true"
        className={cx('absolute inset-x-0 top-0 h-[520px] pointer-events-none',
          dark ? 'bg-gradient-to-b from-purple-500/20 via-amber-500/[0.06] to-transparent'
               : 'bg-gradient-to-b from-purple-200/60 via-amber-100/45 to-transparent')} />

      <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-14 text-center">
        {/* The audience word is the headline; "Service Management" is what it
            qualifies, so it sits a full step smaller. */}
        {/* No ch-based max-width here. The font-size now lives on the CHILDREN,
            so `ch` would resolve against this element's inherited 16px and clamp
            the headline to ~144px — the line wrapped and the big word overflowed
            its own centred box. The two lines size themselves. */}
        <h1 className={cx('font-bold tracking-[-0.04em]', t.text)}>
          <span className="block text-[clamp(3rem,8.4vw,6.5rem)] leading-[0.98]">
            <RotatingWord />
          </span>
          <span className="block text-[clamp(1.7rem,4.2vw,3rem)] leading-[1.08] mt-1 whitespace-nowrap">
            Service Management
          </span>
        </h1>

        {/* The rule leads, because it is the thing a visitor will feel first. */}
        <p className={cx('mt-6 mx-auto max-w-[54ch] text-[15.5px] leading-relaxed', t.textSecondary)}>
          One desk for every team that takes requests — and any record on it is{' '}
          <strong className={cx('font-semibold', t.text)}>three clicks from the nav bar</strong>. It opens
          as a card over the page you are on. Nothing you open takes you somewhere else.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <button onClick={() => navigate('workspace')}
            className={cx('inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[15px] font-semibold text-white shadow-xl transition motion-reduce:transition-none hover:brightness-105',
              GRADIENT.brandBar)}>
            Open the desk <ArrowRight size={ICON.lg} />
          </button>
          <button onClick={() => navigate('portal')}
            className={cx('inline-flex items-center gap-1.5 text-sm font-semibold hover:underline', t.textSecondary)}>
            or start where your people do — the portal <ArrowRight size={ICON.base} />
          </button>
        </div>
        <p className={cx('mt-3 text-xs', t.textMuted)}>
          No sign-in. Sample data. Everything on screen is real and clickable.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * The thesis — three products, one system
 * ------------------------------------------------------------------ */

const PRODUCTS = [
  {
    key: 'internal', icon: Inbox, hue: 'rose', to: ['workspace'],
    title: 'Internal service management',
    body: 'Tickets, approvals, changes, problems and assets for the people inside the company.',
    figure: (n) => `${plural(n.tickets, 'ticket', 'tickets')} · ${plural(n.changes, 'change', 'changes')} · ${plural(n.problems, 'problem', 'problems')}`,
  },
  {
    key: 'external', icon: LifeBuoy, hue: 'purple', to: ['portal', 'support'],
    title: 'External customer service',
    body: 'The same desk for the customers you support — their contacts, their organizations, their plan and its clock.',
    figure: (n) => `${plural(n.contacts, 'contact', 'contacts')} · ${plural(n.customerOrgs, 'organization', 'organizations')} · ${plural(n.slas, 'SLA policy', 'SLA policies')}`,
  },
  {
    key: 'training', icon: GraduationCap, hue: 'blue', to: ['library', 'courses'],
    title: 'Training',
    body: 'Courses built from the knowledge the other two already use, so nothing is written a second time.',
    figure: (n) => `${plural(n.courses, 'course', 'courses')} · ${plural(n.curricula, 'curriculum', 'curricula')} · ${plural(n.atoms, 'atom', 'atoms')}`,
  },
];

function Thesis({ n }) {
  const { t, a } = useTheme();
  return (
    <section className={cx('border-t', t.border)}>
      <div className="max-w-6xl mx-auto px-6 py-12">
        <p className={cx('text-[11px] font-bold uppercase tracking-[0.14em] mb-2', t.textMuted)}>Three products, one system</p>
        <h2 className={cx('text-[clamp(1.3rem,2.4vw,1.75rem)] font-bold tracking-[-0.02em] leading-tight mb-6 max-w-[40ch]', t.text)}
          style={{ textWrap: 'balance' }}>
          Service for your staff, support for your customers, and training for both — on the same records.
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {PRODUCTS.map(p => {
            const c = a(p.hue);
            const Icon = p.icon;
            return (
              <button key={p.key} onClick={() => navigate(...p.to)}
                className={cx('group text-left rounded-xl border p-4 transition motion-reduce:transition-none hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 hover:shadow-md', t.bgCard, t.borderLight)}>
                <span className="flex items-center gap-2.5 mb-2">
                  <span className={cx('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', c.softStrong)}>
                    <Icon size={ICON.lg} className={c.fg} />
                  </span>
                  <span className={cx('text-sm font-semibold flex-1', t.text)}>{p.title}</span>
                  <ArrowRight size={ICON.base} className={cx('flex-shrink-0 opacity-0 transition motion-reduce:transition-none group-hover:opacity-100', t.textMuted)} />
                </span>
                <span className={cx('block text-[13px] leading-relaxed mb-2.5', t.textSecondary)}>{p.body}</span>
                <span className={cx('block text-xs font-medium tabular-nums', c.fg)}>{p.figure(n)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * The walkthrough
 * ------------------------------------------------------------------ */

function Step({ num, eyebrow, title, body, accent, points, cta, to, shots, flip }) {
  const { t, a } = useTheme();
  const c = a(accent);
  return (
    <section className={cx('border-t', t.border)}>
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-2 items-center">
          <div className={flip ? 'lg:order-2' : undefined}>
            <div className="flex items-center gap-3 mb-4">
              <span className={cx('font-mono text-xs font-bold px-2 py-1 rounded-md tabular-nums', c.softStrong, c.fgOnSoft)}>
                {num}
              </span>
              <span className={cx('text-[11px] font-bold uppercase tracking-[0.14em]', c.fg)}>{eyebrow}</span>
            </div>
            <h2 className={cx('text-[clamp(1.45rem,2.9vw,2.1rem)] font-bold tracking-[-0.025em] leading-tight mb-4', t.text)}
              style={{ textWrap: 'balance' }}>
              {title}
            </h2>
            <p className={cx('text-[15px] leading-relaxed mb-5 max-w-[52ch]', t.textSecondary)}>{body}</p>
            <ul className="space-y-2.5 mb-6">
              {points.map(p => (
                <li key={p} className="flex gap-2.5">
                  <CircleCheck size={ICON.md} className={cx('flex-shrink-0 mt-0.5', c.fg)} />
                  <span className={cx('text-sm leading-relaxed', t.textSecondary)}>{p}</span>
                </li>
              ))}
            </ul>
            <button onClick={() => navigate(...to)}
              className={cx('inline-flex items-center gap-1.5 text-sm font-semibold transition-[gap] motion-reduce:transition-none hover:gap-2.5', c.fg)}>
              {cta} <ArrowRight size={ICON.base} />
            </button>
          </div>
          {/* One capture, or two: the page, then the card that opens over it.
              The second sits inset so the pair reads as a sequence. */}
          <div className={cx('space-y-4', flip && 'lg:order-1')}>
            {shots.map((shot, i) => (
              <div key={shot.name} className={i > 0 ? 'lg:ml-10' : undefined}>
                <Shot label={shot.label}>
                  <ShotImage name={shot.name} alt={shot.alt} />
                </Shot>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * A REAL screenshot, not a drawing of one.
 *
 * These used to be hand-built markup that looked like the app. It drifted every
 * time the app moved — by the third design pass the mockups showed a header, a
 * list alignment and a portal home the product no longer had, and nothing
 * compared them to anything. They are now generated from the built app by
 * `bun scripts/gen-shots.js`, which is the only way a pitch page stays true.
 * Every `name` below is a shot in that script's table; `test/smoke.js` fails if
 * the two lists differ.
 *
 * Only the theme-matched file is requested, so a visit fetches one image per
 * shot rather than both.
 */
function ShotImage({ name, alt }) {
  const { dark } = useTheme();
  const src = `${import.meta.env.BASE_URL}shots/${name}-${dark ? 'dark' : 'light'}.png`;
  return (
    <img
      src={src}
      alt={alt}
      width="1100"
      height="739"
      loading="lazy"
      decoding="async"
      className="block w-full h-auto"
    />
  );
}

function Shot({ children, label }) {
  const { t } = useTheme();
  return (
    <div className={cx('rounded-2xl border overflow-hidden shadow-xl', t.borderLight, t.bgCard)}>
      <div className={cx('flex items-center gap-1.5 px-3 h-8 border-b', t.border, t.bgSubtle)}>
        <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        {label && <span className={cx('ml-2 text-[10px] font-mono truncate', t.textMuted)}>{label}</span>}
      </div>
      {children}
    </div>
  );
}

/* ---------- 01 · the rule ---------- */

function StepRule({ nav }) {
  return (
    <Step
      num="01" accent="teal" eyebrow="Three clicks, no more"
      title="Three clicks from the nav bar to any record"
      body="Pick a place in the nav bar. Pick from its menu, if it has one. Pick the item. What opens is a card — the whole record, over the page you were already on. Simplicity is our gift to the end user."
      points={[
        `${countWord(nav.count)} places in the nav bar, and a menu only where a module needs one`,
        'A ticket, a task, an atom, a course, a rule, a person — every record opens as the same kind of card',
        'A record opened from a card replaces it, with one step back. Never a stack of windows, never another module',
        'Every page and every card has its own address, so a reload or a pasted link lands exactly where you were',
      ]}
      cta="Open the desk" to={['workspace']}
      shots={[{ name: 'ticket', label: 'relayhq / workspace ? card = ticket', alt: 'A ticket open as a card over My Workspace' }]}
    />
  );
}

/* ---------- 02 · the desk ---------- */

function StepDesk({ n }) {
  return (
    <Step
      num="02" accent="rose" eyebrow="Internal service" flip
      title="One inbox on the desk"
      body="Tickets, tasks, approvals and assigned lessons arrive in one list, grouped by when they are due. Approvals are not a second inbox to remember — they are a menu of the same desk. Open anything and you are reading the whole record in one card: the request, the conversation, the clock."
      points={[
        `${plural(n.tickets, 'ticket', 'tickets')}, ${plural(n.tasks, 'task', 'tasks')}, ${plural(n.approvals, 'approval', 'approvals')} and ${plural(n.enrollments, 'course assignment', 'course assignments')} in the demo — one list`,
        'The menu narrows it: Everything, Tickets, Tasks, Approvals, Learning, Time',
        'A linked change, problem or asset opens in the ticket\'s place, one step back from it. The desk never leaves the screen',
      ]}
      cta="Open My Workspace" to={['workspace']}
      shots={[{ name: 'desk', label: 'relayhq / workspace', alt: 'My Workspace: tickets, tasks, approvals and lessons in one list' }]}
    />
  );
}

/* ---------- 03 · the catalog ---------- */

function StepCatalog({ n }) {
  return (
    <Step
      num="03" accent="amber" eyebrow="Products & Services"
      title="Category › Sub-category › Item — and the two atoms an item carries"
      body="The catalog is three tiers and stops there. An item carries what a person needs when that thing goes wrong: the Knowledge that answers it and the Form that asks for help. Both open as cards, in place, over the catalog — and neither is a copy. The item points at them."
      points={[
        `${plural(n.categories, 'category', 'categories')} › ${plural(n.subcategories, 'sub-category', 'sub-categories')} › ${plural(n.items, 'item', 'items')}`,
        `${n.itemsWithKnowledge} items point at knowledge and ${n.itemsWithForm} at a request form, so one correction reaches every item that cites it`,
        `Things you order sit under the same nav item: ${plural(n.services, 'service', 'services')}, ${n.servicesWithSignOff} of them behind a sign-off`,
      ]}
      cta="Open Products & Services" to={['catalog']}
      shots={[
        { name: 'catalog', label: 'relayhq / catalog / products', alt: 'A catalog item beside its tree, with its knowledge and its request form listed' },
        { name: 'atom', label: 'relayhq / catalog / products ? card = knowledge', alt: 'The knowledge atom open as a card over the catalog item that cites it' },
      ]}
    />
  );
}

/* ---------- 04 · the atom, on the dark band ---------- */

function StepAtom({ n }) {
  /* The one always-dark section. The walkthrough has been light to here, and
     the tonal drop is what makes a reader stop on the argument that actually
     differentiates the product. Its colours are literal because this surface is
     dark in BOTH themes by choice, not by theming. */
  const atom = n.atom;
  /* A read count is printed only where there is one: "read there 0 times" is
     true and says nothing. */
  const readThere = (k) => (k > 0 ? ` Read there ${plural(k, 'time', 'times')}.` : '');
  const rows = atom ? [
    ['The help center', `Offered on ${plural(atom.items, 'catalog item', 'catalog items')}, above the request form.${readThere(atom.reads.deflection)}`],
    ['The desk', `Opened by a specialist while working a ticket, without leaving it.${readThere(atom.reads.agent_context)}`],
    ['The course', `A lesson in ${plural(atom.courses, 'course', 'courses')} — by reference, never a copy.${readThere(atom.reads.course)}`],
  ] : [
    ['The help center', 'The requester reads it above the request form.'],
    ['The desk', 'The specialist opens the same page from the ticket.'],
    ['The course', 'A lesson is that page, by reference and never a copy.'],
  ];
  return (
    <section className="bg-[#0a0812] text-white">
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="font-mono text-xs font-bold px-2 py-1 rounded-md bg-white/10 text-white/80 tabular-nums">04</span>
              <span className={cx('text-[11px] font-bold uppercase tracking-[0.14em] bg-clip-text text-transparent', GRADIENT.brandBar)}>
                What you write once
              </span>
            </div>
            <h2 className="text-[clamp(1.55rem,3.1vw,2.35rem)] font-bold tracking-[-0.03em] leading-[1.12] mb-5"
              style={{ textWrap: 'balance' }}>
              The answer, the crib sheet and the lesson are{' '}
              <span className={cx('bg-clip-text text-transparent', GRADIENT.brandBar)}>the same page</span>.
            </h2>
            <p className="text-[15px] leading-relaxed text-white/65 mb-4 max-w-[52ch]">
              Most companies write it three times — once for the help center, once for the specialist, once
              for onboarding — in three tools that drift apart from the day they are written.
            </p>
            <p className="text-[15px] leading-relaxed text-white/65 mb-6 max-w-[52ch]">
              RelayHQ gives it one identity. A catalog item points at it. A course does not copy it — a
              lesson <em>is</em> it. Fix the atom and every place it is offered, sent or taught is
              already fixed.
            </p>
            <button onClick={() => navigate('library', 'knowledge')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 transition-[gap] motion-reduce:transition-none hover:gap-2.5">
              Open knowledge <ArrowRight size={ICON.base} />
            </button>
          </div>

          <div>
            <div className={cx('rounded-2xl p-5 text-center mb-3 shadow-[0_0_70px_-14px_rgba(168,85,247,0.7)]', GRADIENT.brand)}>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">One atom</p>
              <p className="text-[16px] font-semibold mt-1">{atom ? `“${atom.title}”` : 'Written once'}</p>
            </div>
            <div className="grid gap-2">
              {rows.map(([k, v]) => (
                <div key={k} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                  <CircleCheck size={ICON.md} className="flex-shrink-0 mt-0.5 text-purple-300" />
                  <span>
                    <span className="block text-[13px] font-semibold">{k}</span>
                    <span className="block text-xs text-white/55 leading-relaxed">{v}</span>
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-white/50">
              <strong className="text-white/85">{n.dual} of {n.atoms}</strong> atoms in this demo are both an
              answer on a catalog item and a lesson in a course. Of{' '}
              <strong className="text-white/85">{n.reads}</strong> reads on record, {n.readsCourse} happened
              in a course, {n.readsHelp} in the help center and {n.readsDesk} on a ticket — and each counts
              toward the same atom. Every number on this page is counted from the data you are about to
              look at, not borrowed from anybody's research.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 05 · the library ---------- */

function StepLibrary({ n }) {
  return (
    <Step
      num="05" accent="blue" eyebrow="Training" flip
      title="One Library, and a lesson that is the atom"
      body="Knowledge, Forms, Courses, Curricula and Learners are one place with one menu. A course is a card that lists its lessons; open a lesson and you are reading the atom itself — the page the help center offers and the specialist sends. Read it anywhere and it counts toward the course."
      points={[
        `${plural(n.atoms, 'knowledge atom', 'knowledge atoms')}, ${plural(n.forms, 'request form', 'request forms')}, ${plural(n.courses, 'course', 'courses')}, ${plural(n.curricula, 'curriculum', 'curricula')}, ${plural(n.learners, 'learner', 'learners')}`,
        /* The sentence has to survive its own data: it claims "every" only while that is so. */
        n.lessonsThatAreAtoms === n.lessons
          ? `All ${n.lessons} lessons in the demo are atoms by reference. Not one is a copy`
          : `${n.lessonsThatAreAtoms} of ${n.lessons} lessons in the demo are atoms by reference`,
        `${plural(n.threeWay, 'atom has', 'atoms have')} been read all three ways — in a course, in the help center and on a ticket`,
      ]}
      cta="Open the Library" to={['library']}
      shots={[
        { name: 'library', label: 'relayhq / library / knowledge', alt: 'The Library with its menu: Knowledge, Forms, Courses, Curricula, Learners' },
        { name: 'course', label: 'relayhq / library / courses ? card = course', alt: 'A course open as a card, its lessons listed under their modules' },
      ]}
    />
  );
}

/* ---------- 06 · the portal ---------- */

function StepPortal({ n }) {
  return (
    <Step
      num="06" accent="purple" eyebrow="External customer service"
      title="A front door that answers before it takes a ticket"
      body="Two doors on the front page — Get Help and the Service Catalog — and each already shows its first tier, so an item is two or three clicks away. The answers attached to that item come first. The request form is there if they are still stuck: underneath, never instead of."
      points={[
        `${plural(n.portals, 'portal', 'portals')} published in the demo — staff and customers each get a front door onto the one catalog`,
        'Help renders above the request form, always. That ordering is the mechanic',
        'My requests and the Academy sit beside the doors: what you raised, and the courses open to you',
      ]}
      cta="Open the portal" to={['portal']}
      shots={[{ name: 'portal', label: 'relayhq / portal', alt: 'The portal home: two doors, each showing its first tier' }]}
    />
  );
}

/* ---------- 07 · people ---------- */

function StepUsers({ n }) {
  return (
    <Step
      num="07" accent="green" eyebrow="Administration" flip
      title="People are records too"
      body="Users lists everyone the desk serves — Internal and External — and a person opens as a card like any other record. The card says where each piece of their information came from: entered by hand, imported in bulk, or synced from your identity provider. And because a person is a record, a name anywhere in the product is a link to it."
      points={[
        `${n.staff} staff and ${plural(n.contacts, 'customer contact', 'customer contacts')} in the demo`,
        'Identity sync is modeled for SAML and SCIM: which fields the identity provider owns, what an import overwrites, and what deprovisioning a leaver does to their tickets, kit and enrollments',
        'Simulated, and it says so. This prototype has no server, so a sync runs against sample changes waiting at the identity provider',
      ]}
      cta="Open Users" to={['users', 'internal']}
      shots={[
        { name: 'users', label: 'relayhq / users / internal', alt: 'Users, on its Internal menu, with External and Identity sync beside it' },
        { name: 'person', label: 'relayhq / users / internal ? card = person', alt: 'A person open as a card, showing where their information came from' },
      ]}
    />
  );
}

/* ---------- 08 · what stands behind it ---------- */

function StepBehind({ n }) {
  return (
    <Step
      num="08" accent="sky" eyebrow="What stands behind it"
      title="Rules you can read, automations you can follow"
      body="Each intake names where it lands, so the routing table is derived from the forms rather than authored twice and left to drift. Every queue, rule, approval policy and SLA is a row that opens a card, one scroll long. Approvals are a real engine — ordered stages, quorum, the requester's manager resolved live, escalation when nobody moves. And automations are the one place that is a canvas, because a workflow is a drawing."
      points={[
        /* The sentence has to survive its own data. When every intake is routed
           there is no "rest", and claiming otherwise is the kind of detail that
           tells a reader the numbers are decoration. */
        n.routed === n.forms
          ? `${plural(n.queues, 'queue', 'queues')} · all ${n.forms} intakes name the one they land in`
          : `${plural(n.queues, 'queue', 'queues')} · ${n.routed} of ${n.forms} intakes name their own; the rest fall to General and say so`,
        `${plural(n.policies, 'approval policy', 'approval policies')} with all / any / quorum stages and timeout escalation`,
        `${plural(n.rules, 'business rule', 'business rules')}, with a tester that shows you why one fired`,
        `${plural(n.automations, 'automation', 'automations')} with ${plural(n.runs, 'recorded run', 'recorded runs')} — a run opens as a card, step by step`,
      ]}
      cta="Open business rules" to={['rules']}
      shots={[
        { name: 'rules', label: 'relayhq / rules / rules ? card = rule', alt: 'A business rule open as a card: why it exists, when it runs, what it does' },
        { name: 'automations', label: 'relayhq / automations / flow', alt: 'An automation on its canvas' },
      ]}
    />
  );
}

/* ------------------------------------------------------------------ *
 * What is inside — the nav bar, as the app itself lists it
 * ------------------------------------------------------------------ */

function ModuleGrid({ nav }) {
  const { t, a } = useTheme();
  const places = [...nav.items, ...TOP_ITEMS];
  return (
    <section className={cx('border-t', t.border, t.bgSubtle)}>
      <div className="max-w-6xl mx-auto px-6 py-16">
        <h2 className={cx('text-[clamp(1.4rem,2.6vw,1.9rem)] font-bold tracking-tight mb-2', t.text)}>
          {countWord(nav.count)} places in the nav bar, all of them working
        </h2>
        <p className={cx('text-sm mb-8 max-w-[62ch]', t.textSecondary)}>
          Not screenshots behind a contact form. Click any of them and use it — the customer portal and
          the design system are one click from the top bar.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {places.map(m => {
            const c = a(m.accent);
            const Icon = m.icon;
            return (
              <button key={m.id} onClick={() => navigate(m.id)}
                className={cx('group flex items-center gap-3 rounded-xl border p-3.5 text-left transition motion-reduce:transition-none hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 hover:shadow-md',
                  t.bgCard, t.borderLight)}>
                <span className={cx('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', c.softStrong)}>
                  <Icon size={ICON.lg} className={c.fg} />
                </span>
                <span className={cx('text-sm font-medium flex-1', t.text)}>{m.label}</span>
                <ArrowRight size={ICON.base} className={cx('flex-shrink-0 opacity-0 transition motion-reduce:transition-none group-hover:opacity-100', t.textMuted)} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Foot() {
  const { t } = useTheme();
  return (
    <footer className={cx('border-t', t.border)}>
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex flex-wrap items-center gap-4">
          <span className={cx('w-8 h-8 rounded-xl flex items-center justify-center', GRADIENT.brand)}><Mark /></span>
          <span>
            <span className={cx('block font-semibold', t.text)}>RelayHQ</span>
            <span className={cx('block text-xs', t.textMuted)}>Service · Support · Training</span>
          </span>
          <span className="flex-1" />
          <button onClick={() => navigate('portal')} className={cx('text-sm hover:underline', t.textSecondary)}>Customer portal</button>
          <button onClick={() => navigate('design')} className={cx('text-sm hover:underline', t.textSecondary)}>Design system</button>
          <button onClick={() => navigate('workspace')} className={cx('text-sm hover:underline', t.textSecondary)}>Open the demo</button>
        </div>
        <p className={cx('mt-6 text-xs leading-relaxed max-w-[70ch]', t.textMuted)}>
          A prototype. No authentication, no server, and nothing persists beyond your own browser — use
          “Reset demo data” in the account menu to start over. Identity sync is simulated. Northwind Systems
          and its customers are fictional.
        </p>
      </div>
    </footer>
  );
}
