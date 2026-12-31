/**
 * Photo and word swaps (TTR-6226 for Ideal; the same document and rules as Alpha's TTR-6111, Capital's and Diamond's TTR-6194): the client replaces a photo,
 * or changes body words, on a page from the editing bar in TTR OS. One photoSwaps document per page (sanity/schemaTypes/documents.ts) keeps:
 *   swaps:     { from: the page's own photo address (/wp-content/uploads/...), image: the photo shown instead }
 *   textSwaps: { from: one body paragraph's words exactly as the page has them, text: the words shown instead }
 * This site prints the old site's HTML from templates, so the swaps work on the page's HTML, inside <main> only (never the header, the menu, the footer,
 * the <head>, the SEO tags or the JSON-LD). A photo changes in an <img> tag (its src; its srcset and sizes go, so the browser shows the new one); words
 * change only in a <p> whose whole text is the swap's words (never a heading, a button, a link's own words, a question or an answer). A swap whose photo
 * or words aren't on the page any more changes nothing. Each swapped photo carries its place in the document (data-ttr-field) for the editing bar.
 * TTR OS seeds each page's document with the photos it shows today (content/photo-swaps-plan.json, scripts/photo-swaps-plan.ts).
 * Pure (no fetch, no server-only, no env) so the tests run the exact code the site uses.
 */

export type SwapImage = { src: string; width: number; height: number; alt: string };
export type PhotoSwap = { key: string; from: string; image: SwapImage };
export type TextSwap = { key: string; from: string; text: string };
export type Swaps = { photos: PhotoSwap[]; words: TextSwap[] };
export const NO_SWAPS: Swaps = { photos: [], words: [] };

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose => typeof v === "object" && v !== null && !Array.isArray(v);
export const TEXT_MAX = 4000;
const MIN_WORDS = 3;
export const swappableText = (t: unknown): t is string =>
  typeof t === "string" && t.length <= TEXT_MAX && !/@/.test(t) && t.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length >= MIN_WORDS;
const cleanText = (t: unknown): string | null => {
  if (typeof t !== "string") return null;
  const s = t.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return s && s.length <= TEXT_MAX ? s : null;
};

/** Pure: a Sanity image reference (image-<hash>-<w>x<h>-<format>) as its CDN address and size, or null. */
export function sanityImage(ref: unknown, projectId: string, dataset: string): Omit<SwapImage, "alt"> | null {
  const m = typeof ref === "string" ? /^image-([a-f0-9]+)-(\d+)x(\d+)-(\w+)$/.exec(ref) : null;
  if (!m) return null;
  return { src: `https://cdn.sanity.io/images/${projectId}/${dataset}/${m[1]}-${m[2]}x${m[3]}.${m[4]}`, width: Number(m[2]), height: Number(m[3]) };
}

/** Pure: the photoSwaps document as the page reads it: swaps[]{_key, from, ref, alt}, textSwaps[]{_key, from, text}. Anything unusable is left out. */
export function swapsFromCms(raw: unknown, image: { projectId: string; dataset: string }): Swaps {
  if (!isObj(raw)) return NO_SWAPS;
  const photos: PhotoSwap[] = [], words: TextSwap[] = [];
  for (const s of Array.isArray(raw.swaps) ? raw.swaps : []) {
    if (!isObj(s) || typeof s._key !== "string" || typeof s.from !== "string" || !s.from.startsWith("/")) continue;
    const img = sanityImage(s.ref, image.projectId, image.dataset);
    if (img) photos.push({ key: s._key, from: s.from, image: { ...img, alt: typeof s.alt === "string" ? s.alt : "" } });
  }
  for (const s of Array.isArray(raw.textSwaps) ? raw.textSwaps : []) {
    if (!isObj(s) || typeof s._key !== "string" || !swappableText(s.from)) continue;
    const text = cleanText(s.text);
    if (text) words.push({ key: s._key, from: cleanText(s.from)!, text });
  }
  return { photos, words };
}

const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201d", ldquo: "\u201c", ndash: "\u2013", mdash: "\u2014", hellip: "\u2026" };
/** Pure: a paragraph's words as the reader sees them (tags out, entities read, spaces joined). */
export const plainText = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e.toLowerCase()] ?? m)
    .replace(/\s+/g, " ").trim();

/** The page's main content: [start, end) of <main ...>...</main>, or null (then nothing is swapped). */
function mainRange(html: string): [number, number] | null {
  const a = html.search(/<main[\s>]/);
  if (a < 0) return null;
  const b = html.indexOf("</main>", a);
  return b < 0 ? null : [a, b];
}
const inMain = (html: string, f: (main: string) => string) => {
  const r = mainRange(html);
  return r ? html.slice(0, r[0]) + f(html.slice(r[0], r[1])) + html.slice(r[1]) : html;
};
const srcOf = (tag: string) => /\ssrc="([^"]*)"/.exec(tag)?.[1] ?? null;
const pathOf = (src: string) => src.split(/[?#]/)[0];

/** Pure: every <img> in <main> whose photo a swap names shows the swap's photo instead (its own size; the page's alt text unless the swap has its own). */
export function applyPhotoSwaps(html: string, photos: PhotoSwap[]): string {
  if (!photos.length) return html;
  const by = new Map(photos.map((p) => [p.from, p]));
  return inMain(html, (main) => main.replace(/<img\s[^>]*>/g, (tag) => {
    const src = srcOf(tag); const s = src ? by.get(pathOf(src)) : undefined;
    if (!s) return tag;
    let out = tag.replace(/\s(srcset|sizes|data-srcset|data-src)="[^"]*"/g, "").replace(/\ssrc="[^"]*"/, ` src="${escAttr(s.image.src)}"`);
    out = /\swidth="/.test(out) ? out.replace(/\swidth="[^"]*"/, ` width="${s.image.width}"`) : out;
    out = /\sheight="/.test(out) ? out.replace(/\sheight="[^"]*"/, ` height="${s.image.height}"`) : out;
    if (s.image.alt) out = /\salt="/.test(out) ? out.replace(/\salt="[^"]*"/, ` alt="${escAttr(s.image.alt)}"`) : out.replace(/^<img/, `<img alt="${escAttr(s.image.alt)}"`);
    return out.replace(/^<img/, `<img data-ttr-field="${escAttr(`swaps[_key=="${s.key}"].image`)}"`);
  }));
}

/** Pure: a <p> in <main> whose whole text is a swap's words shows the swap's words (a paragraph with a heading or a list inside is left alone). */
export function applyTextSwaps(html: string, words: TextSwap[]): string {
  if (!words.length) return html;
  const by = new Map(words.map((w) => [w.from, w]));
  return inMain(html, (main) => main.replace(/(<p(?:\s[^>]*)?>)([\s\S]*?)(<\/p>)/g, (all, open: string, inner: string, close: string) => {
    if (/<(h[1-6]|ul|ol|div|p|button|a\s[^>]*class="[^"]*button)/i.test(inner)) return all;
    const w = by.get(plainText(inner));
    return w ? `${open}${escText(w.text)}${close}` : all;
  }));
}

/** Pure: both, in one go (photos first). */
export const applySwaps = (html: string, s: Swaps): string => applyTextSwaps(applyPhotoSwaps(html, s.photos), s.words);

/** Pure: the page's own photos in <main> (each distinct /wp-content/uploads/ file, in order), for TTR OS's seed. */
export function photosOn(html: string): string[] {
  const r = mainRange(html); if (!r) return [];
  const seen = new Set<string>();
  for (const m of html.slice(r[0], r[1]).matchAll(/<img\s[^>]*>/g)) {
    const src = srcOf(m[0]);
    if (src && pathOf(src).startsWith("/wp-content/uploads/")) seen.add(pathOf(src));
  }
  return [...seen];
}
