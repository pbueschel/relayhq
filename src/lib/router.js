import { useSyncExternalStore, useCallback, useMemo } from 'react';

/**
 * Hash router.
 *
 * GitHub Pages has no server-side rewrite, so a path router would 404 on any
 * deep link or refresh. Hash routing costs nothing here and makes every screen
 * linkable — which matters because this prototype gets demoed by sending
 * someone a URL.
 *
 * Route shape: #/section/sub?k=v — and `?card=kind:id` for the card open over
 * that page (see below).
 */

function read() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const params = {};
  if (queryPart) {
    for (const [k, v] of new URLSearchParams(queryPart)) params[k] = v;
  }
  return {
    // The empty hash is the LANDING page. The bare URL is the pitch; the app
    // starts one click away at #/workspace. No second site, no deploy change.
    section: segments[0] || 'home',
    sub: segments[1] || null,
    id: segments[2] || null,
    segments,
    params,
    href: raw,
  };
}

let current = read();
const listeners = new Set();

/* ------------------------------------------------------------------ *
 * The card — the second half of the address.
 *
 *   #/module/menu          names the PAGE
 *   ?card=kind:id          names the CARD open over it
 *
 * Phil's rule of 2026-11-27: nothing you open takes you off the page you are
 * on. So opening a record never changes the path — it only sets `card`. The
 * page behind stays exactly where it was, and closing the card returns to it.
 *
 * A card opened from a card REPLACES it (one card on screen), and the stack
 * below remembers what it replaced so the frame can offer one step back. The
 * stack is in memory: a reloaded or pasted link opens its card with nothing
 * beneath, which is correct — there is nothing to go back to.
 * ------------------------------------------------------------------ */
const CARD = 'card';
let cardStack = [];

function syncCardStack() {
  const c = current.params[CARD] || null;
  if (!c) { cardStack = []; return; }
  const at = cardStack.lastIndexOf(c);
  if (at === -1) cardStack.push(c);            // opened from the card beneath, or from the page
  else cardStack.length = at + 1;              // browser Back, or the frame's own back link
}
syncCardStack();

function onHash() {
  current = read();
  syncCardStack();
  for (const l of Array.from(listeners)) l();
}

function parseCard(value) {
  if (!value) return null;
  const cut = value.indexOf(':');
  if (cut < 1) return null;
  return { kind: value.slice(0, cut), id: value.slice(cut + 1), key: value };
}

function hrefWithCard(value) {
  const params = { ...current.params };
  if (value) params[CARD] = value; else delete params[CARD];
  const path = '#/' + current.segments.map(encodeURIComponent).join('/');
  const query = Object.entries(params)
    .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v).replace(/%3A/gi, ':'))
    .join('&');
  return query ? `${path}?${query}` : path;
}

function go(next) {
  if (window.location.hash !== next) window.location.hash = next;
  else onHash();
}

/** The address of a record's card over the CURRENT page. Use for real links. */
export function cardHref(kind, id) { return hrefWithCard(`${kind}:${id}`); }

/** Open a record's card over the page the user is on. The one way to show a record. */
export function openCard(kind, id) { go(hrefWithCard(`${kind}:${id}`)); }

/** Close the card and return to the page beneath it. */
export function closeCard() { cardStack = []; go(hrefWithCard(null)); }

/** Step back to the card this one was opened from, or close if there is none. */
export function backCard() {
  cardStack.pop();
  go(hrefWithCard(cardStack[cardStack.length - 1] || null));
}

/** The card this one was opened from, if any — what the frame's back link names. */
export function cardBeneath() {
  return cardStack.length > 1 ? parseCard(cardStack[cardStack.length - 2]) : null;
}

/** The open card as `{ kind, id, key }`, or null. */
export function useCard() {
  const route = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const value = route.params[CARD] || null;
  return useMemo(() => parseCard(value), [value]);
}

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', onHash);
}

function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  return current;
}

export function useRoute() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function buildHref(section, sub, id, params) {
  let out = '#/' + [section, sub, id].filter(Boolean).map(encodeURIComponent).join('/');
  if (params && Object.keys(params).length) {
    out += '?' + new URLSearchParams(params).toString();
  }
  return out;
}

export function navigate(section, sub, id, params) {
  const next = buildHref(section, sub, id, params);
  if (window.location.hash !== next) window.location.hash = next;
  else onHash();
}

export function useNavigate() {
  return useCallback((section, sub, id, params) => navigate(section, sub, id, params), []);
}
