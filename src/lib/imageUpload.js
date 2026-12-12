/**
 * A picture chosen in the browser, made small enough to keep on a record (W17.10.10).
 *
 * The portal's background picture and its logo are stored on the portal record
 * as data URLs, and the whole state is persisted to localStorage — so a picture
 * has to be scaled down and re-encoded before it is kept, and anything still too
 * large afterwards is refused with a sentence rather than written.
 *
 * The decisions (which types, what size to scale to, whether the result fits)
 * are pure functions below, tested in test/engines.js. `prepareImage` is the
 * browser half: decode, draw on a canvas, encode.
 */

export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const ACCEPT_ATTR = ACCEPTED_TYPES.join(',');

/** The two pipelines. Sizes are of the stored data URL — what localStorage actually holds. */
export const IMAGE_KINDS = {
  /* A hero picture: at most 1920 px wide, JPEG at 0.8, at most ~400 KB. */
  picture: { maxWidth: 1920, maxHeight: Infinity, type: 'image/jpeg', quality: 0.8, maxBytes: 400 * 1024, noun: 'picture' },
  /* A logo: fits 256 × 256, PNG so a transparent logo stays transparent on its brand tile, at most ~60 KB. */
  logo: { maxWidth: 256, maxHeight: 256, type: 'image/png', quality: undefined, maxBytes: 60 * 1024, noun: 'logo' },
};

/** Why a file cannot be used at all, or null. */
export function typeProblem(file) {
  if (!file) return 'No file was chosen.';
  if (!ACCEPTED_TYPES.includes(file.type)) return 'That file is not a PNG, JPEG or WebP picture.';
  return null;
}

/** The size to draw at: scaled down (never up) to fit, aspect kept, whole pixels. */
export function fitWithin(width, height, maxWidth, maxHeight = Infinity) {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Bytes a data URL takes as stored text. */
export function dataUrlBytes(dataUrl) {
  return typeof dataUrl === 'string' ? dataUrl.length : 0;
}

/** "312 KB" */
export function kb(bytes) {
  return `${Math.round(bytes / 1024)} KB`;
}

/** Why an encoded result may not be kept, or null when it fits. */
export function sizeProblem(dataUrl, kind) {
  const k = IMAGE_KINDS[kind];
  const bytes = dataUrlBytes(dataUrl);
  if (bytes > k.maxBytes) {
    return `That ${k.noun} is ${kb(bytes)} even after it was made smaller — the limit is ${kb(k.maxBytes)}. Try a simpler or smaller picture.`;
  }
  return null;
}

/**
 * Browser only. Decode the file, scale it down, re-encode it.
 * Resolves `{ ok: true, dataUrl, width, height }` or `{ ok: false, why }` — never throws.
 */
export async function prepareImage(file, kind) {
  const k = IMAGE_KINDS[kind];
  const bad = typeProblem(file);
  if (bad) return { ok: false, why: bad };
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { ok: false, why: 'That picture could not be read. It may be damaged.' };
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, k.maxWidth, k.maxHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { ok: false, why: 'This browser cannot resize pictures.' };
  ctx.drawImage(bitmap, 0, 0, width, height);
  if (bitmap.close) bitmap.close();
  const dataUrl = canvas.toDataURL(k.type, k.quality);
  const tooBig = sizeProblem(dataUrl, kind);
  if (tooBig) return { ok: false, why: tooBig };
  return { ok: true, dataUrl, width, height };
}
