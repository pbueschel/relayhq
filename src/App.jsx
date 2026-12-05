import React, { Suspense, lazy } from 'react';
import {
  LayoutGrid, Briefcase, Package, ShoppingBag, FileText, Filter, Server, BookOpen,
  GraduationCap, Workflow, Globe, Palette, GitBranch, AlertOctagon, Stamp,
  Building2, Receipt, Moon, Sun, ChevronRight, Users as UsersIcon, Settings2,
} from 'lucide-react';
import { useTheme, cx, ICON, GRADIENT, tint } from '@/ds';
import { useRoute, navigate } from '@/lib/router.js';
import { TopBar } from '@/components/TopBar.jsx';
import { CommandPalette } from '@/components/CommandPalette.jsx';
import { ErrorBoundary } from '@/components/ErrorBoundary.jsx';
import { CardHost } from '@/cards/CardHost.jsx';
import { useMultiCompany } from '@/lib/tenancy.js';

/* Views are lazy so the initial paint is not gated on the automation canvas
 * or the course builder, which are the two heaviest screens. */
const Workspace     = lazy(() => import('@/views/Workspace.jsx'));
const Projects      = lazy(() => import('@/views/Projects.jsx'));
const Changes       = lazy(() => import('@/views/Changes.jsx'));
const Problems      = lazy(() => import('@/views/Problems.jsx'));
const Approvals     = lazy(() => import('@/views/Approvals.jsx'));
const Catalog       = lazy(() => import('@/views/Catalog.jsx'));
const ServiceCatalog = lazy(() => import('@/views/ServiceCatalog.jsx'));
const Knowledge     = lazy(() => import('@/views/Knowledge.jsx'));
const Learning      = lazy(() => import('@/views/Learning.jsx'));
const Forms         = lazy(() => import('@/views/Forms.jsx'));
const Library       = lazy(() => import('@/views/Library.jsx'));
const Users         = lazy(() => import('@/views/Users.jsx'));
const Configuration = lazy(() => import('@/views/Configuration.jsx'));
const BusinessRules = lazy(() => import('@/views/BusinessRules.jsx'));
const Automations   = lazy(() => import('@/views/Automations.jsx'));
const Assets        = lazy(() => import('@/views/Assets.jsx'));
const Companies     = lazy(() => import('@/views/Companies.jsx'));
const Proposals     = lazy(() => import('@/views/Proposals.jsx'));
const Portal        = lazy(() => import('@/views/Portal.jsx'));
const DesignSystem  = lazy(() => import('@/views/DesignSystem.jsx'));
const Landing       = lazy(() => import('@/views/Landing.jsx'));

const VIEWS = {
  home: Landing,
  workspace: Workspace,
  projects: Projects,
  changes: Changes,
  problems: Problems,
  approvals: Approvals,
  catalog: Catalog,
  servicecatalog: ServiceCatalog,
  knowledge: Knowledge,
  learning: Learning,
  forms: Forms,
  library: Library,
  users: Users,
  configuration: Configuration,
  rules: BusinessRules,
  automations: Automations,
  assets: Assets,
  companies: Companies,
  proposals: Proposals,
  portal: Portal,
  design: DesignSystem,
};

/**
 * Sidebar structure — every item is a place where things are listed.
 *
 * Phase 3 (audit 2026-11-27, R5) folded seventeen items to nine: Approvals is a
 * menu of My Workspace; Knowledge, Learning and Forms are Library; Service Catalog
 * is the Services menu of Products & Services. Their old sections stay routable
 * (VIEWS below) only as forwarders, so an old link still lands.
 *
 * `when: 'multiCompany'` hides a group in the single-company evaluation build
 * (src/lib/tenancy.js). The modules stay routable for the gates that prove them.
 */
export const NAV_GROUPS = [
  {
    label: 'Work',
    items: [
      { id: 'workspace', label: 'My Workspace', icon: LayoutGrid, accent: 'teal', tint: 'workspace' },
      { id: 'projects',  label: 'Projects',     icon: Briefcase,  accent: 'violet', tint: 'projects' },
    ],
  },
  {
    label: 'Service',
    items: [
      { id: 'changes',   label: 'Changes',   icon: GitBranch,     accent: 'orange', tint: 'rules' },
      { id: 'problems',  label: 'Problems',  icon: AlertOctagon,  accent: 'fuchsia', tint: 'rules' },
      { id: 'assets',    label: 'Assets',    icon: Server,        accent: 'cyan', tint: 'assets' },
    ],
  },
  /* The client space. A company is an `organizations` row with a nullable
   * `parentId`, so these two modules read the same collection everything else
   * does — there is no separate tenant store behind them. */
  {
    label: 'Clients',
    when: 'multiCompany',
    items: [
      { id: 'companies', label: 'Companies', icon: Building2, accent: 'emerald', tint: 'workspace' },
      { id: 'proposals', label: 'Proposals', icon: Receipt,   accent: 'green',   tint: 'workspace' },
    ],
  },
  {
    label: 'Content',
    items: [
      { id: 'catalog', label: 'Products & Services', icon: Package,  accent: 'amber', tint: 'catalog' },
      { id: 'library', label: 'Library',             icon: BookOpen, accent: 'blue',  tint: 'knowledge' },
    ],
  },
  {
    label: 'Configure',
    items: [
      { id: 'rules',       label: 'Business Rules', icon: Filter,   accent: 'rose', tint: 'rules' },
      { id: 'automations', label: 'Automations',    icon: Workflow, accent: 'sky', tint: 'assets' },
    ],
  },
  /* People are records (Phil, 2026-11-28): internal and external users, where each
   * one's information came from, and the identity sync that keeps them current. */
  {
    label: 'Administration',
    items: [
      { id: 'users', label: 'Users', icon: UsersIcon, accent: 'violet', tint: 'learning' },
      /* What each module's cards let people edit, and the custom fields placed on them
       * (Phil, 2026-12-04, F1). Administrators change it; everyone else reads it. */
      { id: 'configuration', label: 'Configuration', icon: Settings2, accent: 'slate', tint: 'rules' },
    ],
  },
];

/**
 * Destinations that are not modules, so they are not in the sidebar. The portal
 * is the other side of the product and opens from the top bar; the styleguide is
 * a builder's reference and opens from the account menu.
 */
export const TOP_ITEMS = [
  { id: 'portal', label: 'Customer Portal', icon: Globe,   accent: 'purple' },
  { id: 'design', label: 'Design System',   icon: Palette, accent: 'pink' },
];

/** The sidebar groups this build shows. */
export function navGroups(multiCompany) {
  return NAV_GROUPS.filter(g => !g.when || (g.when === 'multiCompany' && multiCompany));
}

export default function App() {
  const { t, dark, toggle } = useTheme();
  const route = useRoute();
  const [collapsed, setCollapsed] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  /* The palette belongs to the admin shell. The portal and the landing page do
   * not render it, so the shortcut must not arm it there — it used to, and the
   * palette was open on return (audit fault 11). */
  const shell = route.section !== 'portal' && route.section !== 'home';
  React.useEffect(() => {
    if (!shell) { setPaletteOpen(false); return undefined; }
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setPaletteOpen(v => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shell]);

  const View = VIEWS[route.section] || Workspace;

  // The portal is the end-user experience; it takes the whole viewport with no
  // admin chrome, because showing admin navigation around it would misrepresent
  // what a customer sees.
  if (route.section === 'portal') {
    return (
      <ErrorBoundary what="The portal">
        <Suspense fallback={<Loading />}>
          <Portal />
        </Suspense>
      </ErrorBoundary>
    );
  }

  // The landing page is the front door, so it gets the whole viewport with no
  // sidebar and no admin top bar — a visitor should see the pitch, not the desk.
  if (route.section === 'home') {
    return (
      <div className={cx('h-screen flex flex-col overflow-hidden', t.bg, t.text)}>
        <Suspense fallback={<Loading />}>
          <Landing />
        </Suspense>
      </div>
    );
  }

  return (
    /* `--rail` is the sidebar's live width. The top bar renders INSIDE the main
       column, so centring its search on that column leaves it half a rail right
       of the screen's centre — 120px at w-60. The bar reads the variable and
       pulls the search back, and because the value follows `collapsed` the
       search stays centred when the rail folds to w-16. */
    <div className={cx('h-screen flex overflow-hidden', t.bg, t.text)}
      style={{ '--rail': collapsed ? '4rem' : '15rem' }}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} route={route} dark={dark} toggle={toggle} />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <TopBar onOpenPalette={() => setPaletteOpen(true)} />
        <main className="flex-1 flex overflow-hidden min-h-0">
          {/* Keyed by module: leaving a screen that failed recovers on its own. */}
          <ErrorBoundary key={route.section}>
            <Suspense fallback={<Loading />}>
              <View route={route} />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Every record opens here, over whatever page is showing. */}
      <CardHost />

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

function Loading() {
  const { t } = useTheme();
  return (
    /* `data-relayhq-loading` is how a test knows the page's own content is not there yet. The
     * shell (sidebar, top bar) draws first, and it holds words a click path may be looking for —
     * the signed-in user's name, for one. scripts/nav-replay.js waits for this to go. */
    <div data-relayhq-loading="view" className={cx('flex-1 flex items-center justify-center', t.textMuted)}>
      <div className="flex items-center gap-2 text-sm">
        <span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
        Loading…
      </div>
    </div>
  );
}

function Sidebar({ collapsed, setCollapsed, route, dark, toggle }) {
  const { t, a } = useTheme();
  const multiCompany = useMultiCompany();

  return (
    <nav
      className={cx('flex flex-col border-r transition-all duration-200 relative flex-shrink-0',
        collapsed ? 'w-16' : 'w-60', t.bgSidebar, t.border)}
      aria-label="Main"
    >
      {/* Brand */}
      <div className={cx('p-3 border-b flex items-center', t.border, collapsed ? 'justify-center' : 'gap-2.5')}>
        <span className={cx('w-9 h-9 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0', GRADIENT.brand)}>
          <RelayMark />
        </span>
        {!collapsed && (
          <div className="min-w-0">
            <h1 className={cx('font-semibold leading-tight', t.text)}>RelayHQ</h1>
            <p className={cx('text-[11px]', t.textMuted)}>Service · Support · Training</p>
          </div>
        )}
      </div>

      <button
        onClick={() => setCollapsed(c => !c)}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className={cx('absolute top-16 -right-3 w-6 h-6 rounded-full border shadow-sm flex items-center justify-center z-10',
          t.floatBg, t.floatBorder, t.textSecondary)}
      >
        <ChevronRight size={13} className={collapsed ? '' : 'rotate-180'} />
      </button>

      <div className="flex-1 overflow-y-auto overflow-x-hidden py-2">
        {navGroups(multiCompany).map(group => (
          <div key={group.label} className="mb-1">
            {!collapsed && (
              <p className={cx('px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider', t.textMuted)}>
                {group.label}
              </p>
            )}
            {collapsed && <div className={cx('mx-3 my-2 border-t', t.border)} />}
            <div className="px-2 space-y-0.5">
              {group.items.map(item => {
                const active = route.section === item.id;
                const c = a(item.accent);
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    title={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={cx('w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors border',
                      collapsed && 'justify-center',
                      active ? cx(tint(item.tint, dark), t.text, 'font-medium')
                             : cx('border-transparent', t.textSecondary, t.bgHover))}
                  >
                    <Icon size={ICON.lg} className={cx('flex-shrink-0', active ? c.fg : '')} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className={cx('p-2 border-t', t.border)}>
        <button
          onClick={toggle}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          className={cx('w-full flex items-center px-2.5 py-2 rounded-lg', t.bgHover,
            collapsed ? 'justify-center' : 'justify-between')}
        >
          <span className="flex items-center gap-2.5">
            {dark ? <Moon size={ICON.lg} className={t.textSecondary} /> : <Sun size={ICON.lg} className={t.textSecondary} />}
            {!collapsed && <span className={cx('text-sm', t.textSecondary)}>{dark ? 'Dark' : 'Light'}</span>}
          </span>
          {!collapsed && (
            <span className={cx('relative w-9 h-5 rounded-full transition-colors',
              dark ? a('purple').solid : t.trackOff)}>
              <span className={cx('absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform',
                dark ? 'translate-x-[18px]' : 'translate-x-0.5')} />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}

/** The RelayHQ mark — an R whose leg becomes a relay arrow. */
function RelayMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M28 72V30h24a13 13 0 010 26H38l18 16"
        stroke="white" strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
