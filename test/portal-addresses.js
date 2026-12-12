/**
 * The portal's addresses, checked without a browser.   bun test/portal-addresses.js
 *
 * NOT YET IN THE GATE COMMAND. It is here so it can be: wiring it into
 * CLAUDE.md's list and CI is the lead's call (phase 3 hand-over, 2026-11-27).
 *
 * WHAT IT IS FOR. Until phase 3 only `#/portal/<brand>` was read; the tab, the
 * drill and every open record were component state. The address is the state
 * now (`#/portal/<brand>/<tab>?node=…&answer=…`, see THE ADDRESS in
 * src/views/Portal.jsx), which makes "this address shows this screen" a fact
 * that can be asserted — and one that can silently stop being true, because a
 * link nobody clicks in a demo is a link nobody notices breaking.
 *
 * So: for each address below, render the portal to a string against the seed
 * and assert what is on it. A leading `!` asserts the text is NOT there, which
 * is how the gates are checked — an address is not a way round a published
 * flag, an audience, or whose request it is.
 *
 * WHAT IT CANNOT SEE. Layout, a click, a real mouse, anything that happens
 * after an effect runs. `scripts/nav-replay.js` over `test/nav/portal.json`
 * does those. This is the fast half: it runs in about a second and needs no
 * Chrome, so it does not wait on the machine-wide browser lock.
 *
 * HOW. The app resolves `@/…` through Vite, so the portal is bundled first with
 * the same alias; `createPortal` is swapped for a pass-through inside Portal.jsx
 * only, because the server renderer has no portals and the card is one.
 */
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'src');

/* [address, …text that must be on screen; `!text` must not be] */
const CASES = [
  /* --- the brand and the tab --- */
  /* P3: one page — the bar keeps Get Help and Academy; requests and approvals are listed under the doors. */
  ['#/portal', 'Something is wrong, or I have a question', 'Devices & Hardware', 'I want something', 'Back to RelayHQ', '1 approval waiting on you', '1 request on the go', 'Closed · 1', '!My requests (', '!Approvals (', 'Academy (7)'],
  ['#/portal/support', 'Storefront support', 'Problems & feedback', 'Additional Storefront seats', 'Dana Whitmore', 'Lumen Retail Group', 'Academy (2)', '!Approvals'],
  ['#/portal/technology', 'Something wrong with your kit'],
  ['#/portal/onboarding', 'Bringing someone new in?'],
  ['#/portal/nonsense', 'How can we help?'],
  /* P3: the old tab addresses land on the one page. */
  ['#/portal/help/services', 'I want something', 'Hardware', '!Everything you can order'],
  ['#/portal/support/services', 'Storefront support', 'Additional Storefront seats', '!Everything you can order'],
  ['#/portal/help/requests', '1 request on the go', 'Cannot sign in to the reporting console', 'Closed'],
  ['#/portal/support/requests', '2 requests on the go', 'Also open at Lumen Retail Group', 'Store 214 register'],
  ['#/portal/help/approvals', '1 approval waiting on you', 'TKT-4823'],
  ['#/portal/support/approvals', 'Storefront support', '!waiting on you'],

  /* --- who the portal is read as: every approver can be shown --- */
  ['#/portal/help?as=usr-jen', '2 approvals waiting on you', 'Jennifer Lopez'],
  ['#/portal/help/approvals?as=usr-admin', '2 approvals waiting on you', 'TKT-4814', 'CHG-1045'],
  ['#/portal/help/approvals?as=usr-michael', '2 approvals waiting on you'],
  ['#/portal/help/approvals?as=usr-emma', '1 approval waiting on you', 'CHG-1044'],
  ['#/portal/help/approvals?as=usr-tom', '!approval waiting on you', '!approvals waiting on you'],

  /* --- Get Help: Category › Sub-category › Item --- */
  ['#/portal/help?node=cat-p-netsec', 'Network & Security', 'Getting in, staying in', 'Sign-in & passwords'],
  ['#/portal/help?node=cat-s-signin', 'Sign-in & passwords', 'Cannot sign in'],
  ['#/portal/help?node=cat-i-cannot-sign-in', 'Try these before you raise anything', 'Report a sign-in problem', 'Get Help'],
  ['#/portal/help?node=cat-i-cannot-sign-in&answer=kb-reset-password', 'Did this resolve your issue?'],
  ['#/portal/help?node=cat-i-cannot-sign-in&answer=kb-account-locked', 'A locked account is almost never a deleted account'],
  ['#/portal/help?node=cat-i-cannot-sign-in&answer=kb-reset-password&sorted=1', 'Glad that sorted it.'],
  ['#/portal/help?node=cat-i-cannot-sign-in&subform=sf-report-signin', 'This goes to IT Support', 'Which system?'],
  ['#/portal/help?answer=kb-reset-password', 'Did this resolve your issue?'],
  ['#/portal/help?node=cat-i-devices-not-listed', 'Laptop repair or replacement'],

  /* --- the customer portal: one product, so its sub-categories are the tier --- */
  ['#/portal/support?node=cat-s-problems-feedback', 'Problems & feedback', 'Checkout failing for shoppers'],
  ['#/portal/support?node=cat-i-checkout-failing', 'Try these before you raise anything', 'Report a Storefront bug', '!Northwind Storefront ›'],
  ['#/portal/support?node=cat-i-checkout-failing&answer=kb-connect-payments', 'Did this resolve your issue?'],
  ['#/portal/support?node=cat-i-checkout-failing&subform=sf-storefront-bug', 'This goes to Customer Support'],
  ['#/portal/support?svc=svc-extra-seats', 'Add Storefront seats'],

  /* --- no item is a dead end (W9.1): the general request, routed by the item --- */
  ['#/portal/help?node=cat-i-apps-not-listed', 'Nothing written up for this yet', 'Raise a request', 'Tell us what is happening', 'IT Support', '!No request form attached'],
  ['#/portal/help?node=cat-i-apps-not-listed&subform=sf-not-listed', 'This goes to IT Support', 'One-line summary'],
  ['#/portal/help?node=cat-i-working-a-queue', 'Raise a request', 'Tell us what is happening', 'Facilities'],
  ['#/portal/technology?node=cat-i-apps-not-listed', 'Nothing written up for this yet'],

  /* --- Service Catalog --- */
  ['#/portal/help?cat=svc-cat-hardware', 'Hardware', 'Choose what to order'],
  ['#/portal/help?svc=svc-headset', 'Order a headset', 'Request this', 'Hardware'],
  ['#/portal/help?svc=svc-headset&subform=sf-svc-headset', 'This goes to IT Support'],
  /* What to read before ordering does not ask whether it fixed a fault. */
  ['#/portal/help?svc=svc-new-laptop&answer=kb-laptop-setup', 'Check the box contents first', 'Request this', '!Did this resolve your issue?'],

  /* --- my requests, my approvals, and only mine --- */
  ['#/portal/help/requests?request=tkt-4812', 'Send reply', 'TKT-4812', 'My requests'],
  ['#/portal/help/requests?request=TKT-4812', 'Send reply'],
  ['#/portal/help/requests?request=tkt-4821', 'Reply and reopen'],
  ['#/portal/support/requests?request=tkt-4802', 'Ravi Menon', 'Send reply'],
  ['#/portal/help/requests?request=tkt-4801', 'That request is not here', '!Send reply'],
  ['#/portal/help?node=cat-i-mfa&receipt=tkt-4812', 'We have it.', 'TKT-4812', 'Open this request'],
  ['#/portal/help?receipt=tkt-4801', 'That is not available here', '!We have it.'],
  ['#/portal/help/approvals?approval=apr-7', 'You are being asked to approve this', 'Approve'],
  ['#/portal/help/approvals?as=usr-jen&approval=apr-3', 'You are being asked to approve this'],
  ['#/portal/help/approvals?as=usr-admin&approval=apr-2', 'You are being asked to approve this', 'What it costs', '$6,400'],
  ['#/portal/help/approvals?as=usr-david&approval=apr-5', 'You approved this', 'Approved — the request goes ahead.'],
  ['#/portal/help/approvals?approval=apr-3', 'That decision is not waiting on you', '!You are being asked'],

  /* --- the Academy: the courses of whoever is signed in --- */
  ['#/portal/help/academy', '7 courses are open to you.', 'Change management at Northwind', '!Storefront Administrator certification'],
  ['#/portal/onboarding/academy', '7 courses are open to you.'],
  ['#/portal/help/academy?as=usr-sam', 'Your courses', 'Assigned to you, or begun by you.', 'Complete'],
  ['#/portal/support/academy', 'Assigned to you, or begun by you.', 'Storefront Administrator certification', 'Certificate earned', '!Change management at Northwind'],
  ['#/portal/support/academy?as=con-6', 'Northwind Storefront: launch in a week', 'lessons read'],
  ['#/portal/support/academy?course=crs-customer-admin', 'The integration surface', 'Integration check', 'Not available in this portal', 'lessons read'],
  ['#/portal/support/academy?course=crs-customer-admin&lesson=kb-reset-password', 'Lesson 1 of 6', 'Next lesson', 'Up next: Set up multi-factor authentication'],
  ['#/portal/support/academy?course=crs-customer-admin&lesson=kb-mfa-setup', 'Lesson 2 of 6', 'Check yourself'],
  ['#/portal/support/academy?course=crs-customer-admin&lesson=kb-webhook-setup', 'That lesson is not available here'],
  ['#/portal/support/academy?course=crs-customer-admin&check=quiz-ca-integrations', 'Check my answers', 'pass at'],
  ['#/portal/support/academy?course=crs-customer-onboarding', 'Complete', 'Certificate earned'],
  ['#/portal/support/academy?as=con-6&course=crs-customer-onboarding', 'Stand up the storefront', 'Launch check', 'Carry on'],
  ['#/portal/support/academy?as=con-6&course=crs-customer-onboarding&check=quiz-co-standup', 'Carry on building', 'Check my answers'],
  ['#/portal/help/academy?course=crs-change-management', 'Who has to say yes', 'Start the course', 'Process check'],
  ['#/portal/help/academy?course=crs-change-management&lesson=kb-change-process', 'Lesson 1 of 5', 'Knowledge check'],
  ['#/portal/help/academy?as=usr-sam&course=crs-support-tooling', 'Carry on', 'Access check'],
  ['#/portal/help/academy?course=crs-customer-admin', 'That course is not offered here'],

  /* --- "Preview in portal" (W9.9): ?form= and ?subform= --- */
  ['#/portal?form=form-partner-portal', 'Partner support', 'Draft — not published'],
  /* A slug never opens a draft. */
  ['#/portal/partners', 'How can we help?', '!Partner support'],
  ['#/portal?subform=sf-storefront-bug', 'This goes to Customer Support', 'Storefront support'],
  ['#/portal?subform=sf-report-signin', 'This goes to IT Support'],
  ['#/portal?subform=sf-svc-headset', 'This goes to IT Support', 'Headset'],
  ['#/portal?subform=sf-not-listed', 'One-line summary'],

  /* --- an address is not a way round a gate --- */
  ['#/portal/help?node=cat-i-cannot-sign-in&subform=sf-storefront-bug', 'That is not available here', '!Where in Storefront?'],
  ['#/portal/help?node=cat-i-checkout-failing', 'That is not available here', '!Report a Storefront bug'],
  ['#/portal/help?node=cat-nope', 'That is not available here'],
];

/* ---------------- bundle the portal with the app's own alias ---------------- */

const work = mkdtempSync(join(tmpdir(), 'relayhq-portal-addresses-'));
const fail = (msg) => { console.error(msg); rmSync(work, { recursive: true, force: true }); process.exit(2); };

writeFileSync(join(work, 'passthrough.js'), 'export function createPortal(children) { return children; }\n');
writeFileSync(join(work, 'entry.js'), [
  "import React from 'react';",
  "import { renderToString } from 'react-dom/server';",
  "import { initStore } from '@/store/store.js';",
  "import { buildSeed } from '@/store/seed/index.js';",
  "import { ThemeProvider } from '@/ds/ThemeContext.jsx';",
  "import Portal from '@/views/Portal.jsx';",
  'export { React, renderToString, initStore, buildSeed, ThemeProvider, Portal };',
].join('\n'));

const built = await Bun.build({
  entrypoints: [join(work, 'entry.js')], outdir: join(work, 'out'), target: 'bun', format: 'esm',
  plugins: [{
    name: 'relayhq-alias',
    setup(build) {
      build.onResolve({ filter: /^@\// }, (args) => {
        const base = resolve(SRC, args.path.slice(2));
        for (const c of [base, `${base}.js`, `${base}.jsx`, join(base, 'index.js')]) {
          if (/\.[a-z]+$/.test(c) && existsSync(c)) return { path: c };
        }
        return { path: base };
      });
      /* Bare packages are resolved from the repo, not from the temp directory. */
      build.onResolve({ filter: /^[a-z][^:]*$/ }, (args) => {
        if (args.path === 'react-dom' && /views\/Portal\.jsx$/.test(args.importer)) return { path: join(work, 'passthrough.js') };
        return { path: Bun.resolveSync(args.path, ROOT) };
      });
    },
  }],
});
if (!built.success) fail(`portal-addresses: could not bundle the portal (infrastructure, not a finding)\n${built.logs.map(String).join('\n')}`);

/* The router and the theme read these at import; nothing here draws anything. */
const noop = () => {};
globalThis.window = globalThis;
globalThis.location = { hash: '#/portal', search: '', replace: noop };
globalThis.addEventListener = noop;
globalThis.removeEventListener = noop;
globalThis.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.document = { body: {}, documentElement: { style: {} }, addEventListener: noop, removeEventListener: noop, activeElement: null };

let app;
try { app = await import(join(work, 'out', 'entry.js')); }
catch (e) { fail(`portal-addresses: the bundle did not load (infrastructure, not a finding)\n${e.stack || e}`); }
const { React, renderToString, initStore, buildSeed, ThemeProvider, Portal } = app;
initStore(buildSeed());

/* The same reading src/lib/router.js gives the hash. */
function routeOf(hash) {
  const raw = hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const params = {};
  if (queryPart) for (const [k, v] of new URLSearchParams(queryPart)) params[k] = v;
  return { section: segments[0] || 'home', sub: segments[1] || null, id: segments[2] || null, segments, params, href: raw };
}

const ENTITY = { '&amp;': '&', '&#x27;': "'", '&quot;': '"', '&lt;': '<', '&gt;': '>' };
const visibleText = (html) => html
  .replace(/<!-- -->/g, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&(amp|#x27|quot|lt|gt);/g, (m) => ENTITY[m])
  .replace(/\s+/g, ' ');

/* Junk that means a render went wrong — the same list render-check uses. */
const JUNK = /undefined|NaN|\[object Object\]|\$\{/g;

let pass = 0;
const failures = [];
for (const [address, ...wants] of CASES) {
  let text;
  try {
    text = visibleText(renderToString(
      React.createElement(ThemeProvider, null, React.createElement(Portal, { route: routeOf(address) }))));
  } catch (e) {
    failures.push(`${address}  → threw: ${String(e.message || e).split('\n')[0]}`);
    continue;
  }
  const wrong = wants.filter(w => (w.startsWith('!') ? text.includes(w.slice(1)) : !text.includes(w)));
  const junk = [...new Set(text.match(JUNK) || [])];
  if (wrong.length || junk.length) {
    failures.push(`${address}  → ${[
      ...wrong.map(w => (w.startsWith('!') ? `shows "${w.slice(1)}"` : `missing "${w}"`)),
      ...junk.map(j => `renders "${j}"`),
    ].join(' · ')}`);
  } else pass++;
}

rmSync(work, { recursive: true, force: true });

if (failures.length) {
  console.error(`\n${failures.length} FAILED:\n`);
  for (const f of failures) console.error('  FAIL  ' + f);
  console.error(`\nportal-addresses: ${pass} passed, ${failures.length} failed\n`);
  process.exit(1);
}
console.log(`portal-addresses: ${pass} passed`);
