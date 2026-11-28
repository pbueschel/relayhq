/**
 * An address inside Products & Services, spelled the way the router spells one.
 *
 *   #/catalog/<products|services|release>[/<nodeId>]   names the PAGE
 *   ?card=kind:id                                      names the CARD over it
 *
 * `buildHref` in src/lib/router.js escapes a card's colon (`serviceitem%3Asvc-…`),
 * which still reads back correctly but is not the spelling `openCard` writes. An
 * old address that is REPLACED by its new one carries its query across, so the
 * redirects in this module build the hash here and get the same spelling every
 * other link has.
 */
export function catalogHref(sub, id, params) {
  const path = '#/' + ['catalog', sub, id].filter(Boolean).map(encodeURIComponent).join('/');
  const query = Object.entries(params || {})
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v).replace(/%3A/gi, ':'))
    .join('&');
  return query ? `${path}?${query}` : path;
}
