/**
 * Contrast — the dark theme's text must be readable on every surface it sits on.
 *
 *     bun test/contrast.js        # plain bun, no Chrome
 *
 * W17.10.14 (2026-12-11) re-based the dark neutrals on VS Code's default dark
 * theme. A lighter page makes muted text easy to lose, so this is a check, not a
 * hope: it reads the theme's own classes from `src/ds/tokens.js`, resolves each
 * to its colour (the night ramp in `src/index.css`, Tailwind's palette for
 * everything else), and asserts WCAG 2 contrast ≥ 4.5:1 for every text level on
 * every surface in DARK. LIGHT is reported, not failed — it was not re-based.
 *
 * It also asserts that the page, card and input backgrounds are three distinct
 * colours, and that the three text levels are three distinct colours — a card
 * that matches the page does not read as a surface.
 *
 * A class this cannot resolve fails by name: an unreadable theme is not a pass.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { theme } from '../src/ds/tokens.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/* ---------------- colour tables ---------------- */

/** `--color-<name>: <value>;` pairs from a CSS file. */
function cssColours(file) {
  const out = {};
  for (const m of readFileSync(file, 'utf8').matchAll(/--color-([a-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

let tailwindTheme;
try {
  tailwindTheme = cssColours(join(ROOT, 'node_modules/tailwindcss/theme.css'));
} catch (e) {
  console.error(`contrast: cannot read Tailwind's palette (node_modules/tailwindcss/theme.css) — run \`bun install\`. ${e.message}`);
  process.exit(2);
}
const appTheme = cssColours(join(ROOT, 'src/index.css'));
const COLOURS = { ...tailwindTheme, ...appTheme };

/** OKLCH (L in %, C, H in degrees) → linear sRGB, clamped. */
function oklchToLinear(L, C, H) {
  const l = L / 100, a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const r = 4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_;
  const g = -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_;
  const bl = -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_;
  return [r, g, bl].map(v => Math.min(1, Math.max(0, v)));
}
const srgbToLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const linearToSrgb = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** A CSS colour value → linear sRGB [r, g, b]. */
function parseColour(value) {
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255));
  }
  m = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value);
  if (m) return oklchToLinear(+m[1], +m[2], +m[3]);
  return null;
}

/** `bg-night-900`, `text-stone-600`, `bg-black/60` → { name, alpha } for the given utility prefix. */
function classColour(tokenValue, prefix) {
  const cls = tokenValue.split(/\s+/).find(c => c.startsWith(prefix + '-'));
  if (!cls) return null;
  const [name, alpha] = cls.slice(prefix.length + 1).split('/');
  return { cls, name, alpha: alpha == null ? 1 : Number(alpha) / 100 };
}

/** Resolve a token to an opaque linear colour, compositing over `under` if it is translucent. */
function resolve(tokenValue, prefix, under) {
  const c = classColour(tokenValue, prefix);
  if (!c) return { why: `no ${prefix}- class in “${tokenValue}”` };
  const raw = COLOURS[c.name];
  const lin = raw && parseColour(raw);
  if (!lin) return { why: `${c.cls}: no colour named “${c.name}” in src/index.css or Tailwind's palette` };
  if (c.alpha >= 1) return { lin, cls: c.cls };
  if (!under) return { why: `${c.cls} is translucent and has nothing to sit on` };
  /* Composite in sRGB space, the way a browser blends. */
  const mix = lin.map((v, i) => srgbToLinear(linearToSrgb(v) * c.alpha + linearToSrgb(under[i]) * (1 - c.alpha)));
  return { lin: mix, cls: c.cls };
}

const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const ratio = (x, y) => { const a = luminance(x), b = luminance(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
const hex = lin => '#' + lin.map(v => Math.round(linearToSrgb(v) * 255).toString(16).padStart(2, '0')).join('');

/* ---------------- the check ---------------- */

const TEXTS = ['text', 'textSecondary', 'textMuted'];
const SURFACES = ['bg', 'bgCard', 'modal', 'bgSubtle', 'bgInput', 'raised', 'well'];   // the last two are the controls (W22.1)
const MIN = 4.5;

let failed = 0, passed = 0;
const fail = (msg) => { failed++; console.log(`FAIL  ${msg}`); };
const pass = (msg) => { passed++; console.log(`ok    ${msg}`); };

function table(mode, enforce) {
  const t = theme(mode === 'dark');
  console.log(`\n${mode.toUpperCase()}${enforce ? '' : '  (reported, not enforced)'}`);
  const page = resolve(t.bg, 'bg');
  if (page.why) { (enforce ? fail : console.log)(`${mode} bg: ${page.why}`); return null; }
  const surf = {};
  for (const s of SURFACES) {
    const r = s === 'bg' ? page : resolve(t[s], 'bg', page.lin);
    if (r.why) { enforce ? fail(`${mode} ${s}: ${r.why}`) : console.log(`      ${mode} ${s}: ${r.why}`); continue; }
    surf[s] = r;
  }
  const text = {};
  for (const k of TEXTS) {
    const r = resolve(t[k], 'text', page.lin);
    if (r.why) { enforce ? fail(`${mode} ${k}: ${r.why}`) : console.log(`      ${mode} ${k}: ${r.why}`); continue; }
    text[k] = r;
  }
  const head = ''.padEnd(24) + SURFACES.map(s => (surf[s] ? `${s} ${hex(surf[s].lin)}` : s).padEnd(20)).join('');
  console.log(head);
  for (const k of TEXTS) {
    if (!text[k]) continue;
    const cells = [];
    for (const s of SURFACES) {
      if (!surf[s]) { cells.push('—'.padEnd(20)); continue; }
      const cr = ratio(text[k].lin, surf[s].lin);
      cells.push(`${cr.toFixed(2)}${cr < MIN ? ' <' : ''}`.padEnd(20));
      if (enforce) {
        const what = `${mode} ${k} ${hex(text[k].lin)} on ${s} ${hex(surf[s].lin)}: ${cr.toFixed(2)}:1`;
        cr >= MIN ? pass(what) : fail(`${what} — below ${MIN}:1`);
      }
    }
    console.log(`${(k + ' ' + hex(text[k].lin)).padEnd(24)}${cells.join('')}`);
  }
  return { surf, text };
}

const dark = table('dark', true);
const light = table('light', false);

/* The light theme as a whole is reported, not enforced (above). Its CONTROLS are new, so they are held:
 * what a control says — its value, its label, its icon — reads at 4.5:1 on both surfaces (W22.1). */
if (light) {
  for (const k of ['text', 'textSecondary']) for (const s of ['raised', 'well']) {
    if (!light.surf[s] || !light.text[k]) { fail(`light ${k} on ${s}: did not resolve`); continue; }
    const cr = ratio(light.text[k].lin, light.surf[s].lin);
    const what = `light ${k} on ${s} ${hex(light.surf[s].lin)}: ${cr.toFixed(2)}:1`;
    cr >= MIN ? pass(what) : fail(`${what} — below ${MIN}:1`);
  }
}
for (const [mode, x] of [['dark', dark], ['light', light]]) {
  const v = x && ['bgCard', 'raised', 'well'].map(s => x.surf[s] && hex(x.surf[s].lin));
  if (!v || v.some(y => !y)) fail(`${mode} raised and well: one did not resolve`);
  else if (v[2] !== v[0] && v[1] !== v[2]) pass(`${mode}: a well differs from the card it sits on and from the raised control in it (${v.join(', ')})`);
  else fail(`${mode}: a well must differ from the card and from a raised control (${v.join(', ')})`);
}

if (dark) {
  const three = ['bg', 'bgCard', 'bgInput'].map(s => dark.surf[s] && hex(dark.surf[s].lin));
  if (three.some(x => !x)) fail('dark page, card and input backgrounds: one did not resolve');
  else if (new Set(three).size === 3) pass(`dark page, card and input are three distinct colours (${three.join(', ')})`);
  else fail(`dark page, card and input are not three distinct colours (${three.join(', ')}) — a card must read as a surface above the page`);

  const levels = TEXTS.map(k => dark.text[k] && hex(dark.text[k].lin));
  if (levels.some(x => !x)) fail('dark text levels: one did not resolve');
  else if (new Set(levels).size === 3) pass(`dark text, secondary and muted are three distinct colours (${levels.join(', ')})`);
  else fail(`dark text levels collapse (${levels.join(', ')}) — the three must stay visibly distinct`);
}

const total = passed + failed;
if (total === 0) { console.log('\ncontrast: nothing was checked — that is not a pass.'); process.exit(1); }
console.log(`\ncontrast: ${passed}/${total} passed${failed ? `, ${failed} FAILED` : ''}.`);
process.exit(failed ? 1 : 0);
