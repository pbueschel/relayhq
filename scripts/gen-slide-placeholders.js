/**
 * gen-slide-placeholders — the pictures behind the seeded slideshows (D40).
 *
 *     bun scripts/gen-slide-placeholders.js
 *
 * The seeds used to point every image slide at a third-party photo service, so
 * a guide about resetting a password showed palm trees and depended on someone
 * else's server. Each image slide now names a file under public/slides/, and
 * this script draws it: a plain placeholder "screen" in the app's neutral
 * stone tones carrying the step number and the slide's heading. It says it is a
 * placeholder, because it is one — a real screenshot replaces the file.
 *
 * Run it after adding or renaming a seeded image slide; smoke fails when a
 * seeded slide names a file that is not there, or any source names an
 * http(s) image host.
 */
import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KNOWLEDGE } from '../src/store/seed/knowledge.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'public', 'slides');
mkdirSync(OUT, { recursive: true });

/* The stone tokens of src/ds/tokens.js, as the hex Tailwind v4 gives them —
 * a static picture cannot read a class. */
const STONE = { 50: '#fafaf9', 100: '#f5f5f4', 200: '#e7e5e4', 300: '#d6d3d1', 400: '#a8a29e', 500: '#78716c', 700: '#44403c', 900: '#1c1917' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Break a heading into lines of at most `max` characters, on word boundaries. */
function wrap(text, max) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if ((line + ' ' + word).trim().length > max && line) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

/** A 540 × 960 phone-shaped placeholder screen. */
function screen({ step, of, heading, guide }) {
  const lines = wrap(heading || `Step ${step}`, 18);
  const top = 430 - (lines.length - 1) * 26;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960" role="img" aria-label="${esc(`Placeholder for step ${step} of ${of}: ${heading}`)}">
  <rect width="540" height="960" fill="${STONE[100]}"/>
  <rect x="24" y="24" width="492" height="912" rx="28" fill="${STONE[50]}" stroke="${STONE[300]}" stroke-width="2"/>
  <rect x="24" y="24" width="492" height="72" rx="28" fill="${STONE[200]}"/>
  <rect x="24" y="68" width="492" height="28" fill="${STONE[200]}"/>
  <circle cx="64" cy="60" r="8" fill="${STONE[400]}"/><circle cx="90" cy="60" r="8" fill="${STONE[300]}"/><circle cx="116" cy="60" r="8" fill="${STONE[300]}"/>
  <text x="270" y="250" text-anchor="middle" font-family="-apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif" font-size="30" font-weight="600" fill="${STONE[500]}">Step ${step} of ${of}</text>
  ${lines.map((l, i) => `<text x="270" y="${top + i * 52}" text-anchor="middle" font-family="-apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif" font-size="42" font-weight="700" fill="${STONE[900]}">${esc(l)}</text>`).join('\n  ')}
  <rect x="96" y="640" width="348" height="18" rx="9" fill="${STONE[200]}"/>
  <rect x="136" y="676" width="268" height="18" rx="9" fill="${STONE[200]}"/>
  <text x="270" y="860" text-anchor="middle" font-family="-apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif" font-size="22" fill="${STONE[500]}">Placeholder screen · ${esc(guide)}</text>
</svg>
`;
}

const LOCAL = /^slides\/([a-z0-9-]+)\.svg$/;
const written = new Set();
for (const atom of KNOWLEDGE) {
  const slides = atom.slides || [];
  slides.forEach((slide, i) => {
    const m = LOCAL.exec(slide.url || '');
    if (slide.type !== 'image' || !m) return;
    writeFileSync(join(OUT, `${m[1]}.svg`), screen({ step: i + 1, of: slides.length, heading: slide.heading, guide: atom.title }));
    written.add(`${m[1]}.svg`);
  });
}
/* The picture a newly added slide starts on (src/views/Knowledge.jsx). */
writeFileSync(join(OUT, 'new-slide.svg'), screen({ step: 1, of: 1, heading: 'New slide', guide: 'replace with a screenshot' }));
written.add('new-slide.svg');

/* The folder is this script's: a picture no slide names any more goes. */
for (const f of readdirSync(OUT)) if (!written.has(f)) rmSync(join(OUT, f));
console.log(`gen-slide-placeholders: ${written.size} pictures in public/slides/`);
