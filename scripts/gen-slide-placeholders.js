/**
 * gen-slide-placeholders — the pictures behind the seeded slideshows (D40).
 *
 *     bun scripts/gen-slide-placeholders.js
 *
 * The seeds used to point every image slide at a third-party photo service, so
 * a guide about resetting a password showed palm trees and depended on someone
 * else's server. Each image slide now names a file under public/slides/, and
 * this script draws it: a plain landscape (16:10) placeholder "screen" in the app's neutral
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

/** A 1280 × 800 (16:10) placeholder screen — landscape, so it fills the
 *  slideshow frame's width instead of standing as a narrow column (D39). */
function screen({ step, of, heading, guide }) {
  const lines = wrap(heading || `Step ${step}`, 30);
  const top = 420 - (lines.length - 1) * 34;
  const F = 'font-family="-apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif"';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800" role="img" aria-label="${esc(`Placeholder for step ${step} of ${of}: ${heading}`)}">
  <rect width="1280" height="800" fill="${STONE[100]}"/>
  <rect x="40" y="40" width="1200" height="720" rx="24" fill="${STONE[50]}" stroke="${STONE[300]}" stroke-width="2"/>
  <path d="M40 64a24 24 0 0 1 24-24h1152a24 24 0 0 1 24 24v36H40z" fill="${STONE[200]}"/>
  <circle cx="76" cy="70" r="9" fill="${STONE[400]}"/><circle cx="106" cy="70" r="9" fill="${STONE[300]}"/><circle cx="136" cy="70" r="9" fill="${STONE[300]}"/>
  <rect x="200" y="58" width="560" height="24" rx="12" fill="${STONE[50]}"/>
  <text x="640" y="${top - 90}" text-anchor="middle" ${F} font-size="34" font-weight="600" fill="${STONE[500]}">Step ${step} of ${of}</text>
  ${lines.map((l, i) => `<text x="640" y="${top + i * 68}" text-anchor="middle" ${F} font-size="56" font-weight="700" fill="${STONE[900]}">${esc(l)}</text>`).join('\n  ')}
  <rect x="400" y="${top + lines.length * 68 + 10}" width="480" height="20" rx="10" fill="${STONE[200]}"/>
  <rect x="460" y="${top + lines.length * 68 + 46}" width="360" height="20" rx="10" fill="${STONE[200]}"/>
  <text x="640" y="716" text-anchor="middle" ${F} font-size="26" fill="${STONE[500]}">Placeholder screen · ${esc(guide)}</text>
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
