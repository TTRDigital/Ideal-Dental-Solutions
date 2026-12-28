/**
 * SEO fields kept in this repo instead of the CMS (seo/overrides.json): title, description, canonical, structured data
 * and missing alt text, by page address. TTR OS writes the file by pull request (back-end SEO only); an empty file
 * changes nothing. Never the words, pictures or layout on a page.
 *
 * Applied to the rendered page in app/[[...path]]/route.ts, so it covers every page the site prints there (CMS pages,
 * blog posts, archives) whatever made its head: `fillMissingAlt` before lib/site/seo-pass.ts (so the file's alt text
 * comes before the site's computed one) and `withSeoOverride` after it (so the file's structured data is the page's only one).
 */
import file from "../seo/overrides.json" with { type: "json" };
import { escapeAttr, escapeHtml } from "./render/html.ts";

type Node = Record<string, unknown>;
export type SeoOverride = {
  title?: string;
  description?: string;
  canonical?: string;
  /** All of the page's structured data as one JSON text: printed in place of every block the site prints on that page. */
  jsonLd?: string;
  /** Alt text by picture address, as the page prints it (or as the CMS stores it). */
  alt?: Record<string, string>;
};
export type SeoOverrides = { version: number; note?: string; pages: Record<string, SeoOverride> };

export const overrides: SeoOverrides = file;

/** One form for "/about-us", "/about-us/" and the home page "/". */
export const pageKey = (path: string) => `/${path.replace(/^\/+|\/+$/g, "")}`;

/** The page's entry, with or without the slash at the end of its address. */
export function overrideFor(path: string, from: SeoOverrides = overrides): SeoOverride {
  const key = pageKey(path);
  return Object.entries(from.pages).find(([p]) => pageKey(p) === key)?.[1] ?? {};
}

const isNode = (v: unknown): v is Node => !!v && typeof v === "object" && !Array.isArray(v);
/** No ratings or reviews in this site's structured data. */
const RATING = /^(aggregateRating|review|reviews)$/;
const hasRating = (v: unknown): boolean =>
  Array.isArray(v) ? v.some(hasRating) : isNode(v) && Object.entries(v).some(([k, x]) => RATING.test(k) || x === "AggregateRating" || x === "Review" || hasRating(x));
/** One block: a typed node, or an @graph of typed nodes. */
const validBlock = (b: unknown): boolean =>
  isNode(b) && (Array.isArray(b["@graph"]) ? b["@graph"].length > 0 && b["@graph"].every((n) => isNode(n) && !!n["@type"]) : !!b["@type"]);

/** The structured data an entry holds, or null when it has none or it isn't valid: the page then keeps its own. */
export function overrideSchema(entry: SeoOverride): Node | Node[] | null {
  if (!entry.jsonLd) return null;
  try {
    const v: unknown = JSON.parse(entry.jsonLd);
    const blocks = Array.isArray(v) ? v : [v];
    return blocks.length && blocks.every(validBlock) && !hasRating(v) ? (v as Node | Node[]) : null;
  } catch {
    return null;
  }
}

const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/**
 * The same photo under any of its addresses: with or without the host, its query, and the WebP copies the site
 * makes of an upload ("photo.jpg.webp", the phone copy "photo.jpg-768w.webp"; lib/site/optimize.ts).
 */
export function pictureKey(src: string): string {
  return unescape(src.trim())
    .replace(/^(https?:)?\/\/[^/]+/, "")
    .replace(/[?#].*$/, "")
    .replace(/(\.(?:png|jpe?g))(?:-\d+w)?\.webp$/i, "$1");
}

/**
 * The page with the file's alt text on its pictures that have none (alt empty or missing). A picture's own alt text
 * always stays. By picture, not by page: the text says what the photo shows, wherever it is used.
 */
export function fillMissingAlt(html: string, from: SeoOverrides = overrides): string {
  const texts = new Map(Object.values(from.pages).flatMap((e) => Object.entries(e.alt ?? {}).map(([src, alt]) => [pictureKey(src), alt] as const)));
  if (!texts.size) return html;
  return html.replace(/<img\s[^>]*>/g, (tag) => {
    const own = attr(tag, "alt");
    if (own && own.trim()) return tag;
    const src = attr(tag, "src") || attr(tag, "data-src");
    const alt = src ? texts.get(pictureKey(src)) : undefined;
    if (!alt) return tag;
    return own != null ? tag.replace(/\salt="[^"]*"/, ` alt="${escapeAttr(alt)}"`) : tag.replace(/^<img/, `<img alt="${escapeAttr(alt)}"`);
  });
}

/** Sets a <meta> tag's content (by name or property); adds the tag after `after` when the page has none and `add` is on. */
function setMeta(head: string, key: "name" | "property", name: string, value: string, add: boolean): string {
  const tag = `<meta ${key}="${name}" content="${escapeAttr(value)}" />`;
  const re = new RegExp(`<meta\\s+${key}="${name.replace(/[.:]/g, "\\$&")}"[^>]*>`, "i");
  if (re.test(head)) return head.replace(re, () => tag);
  if (!add) return head;
  // After the page's last Open Graph tag (for one), else its description, else its title.
  const last = (r: RegExp) => [...head.matchAll(r)].at(-1);
  const anchor = (key === "property" ? last(/<meta\s+property="og:[^>]*>/gi) : undefined) ?? last(/<meta\s+name="description"[^>]*>/gi) ?? last(/<\/title>/gi);
  const at = anchor ? (anchor.index ?? 0) + anchor[0].length : -1;
  return at < 0 ? head : `${head.slice(0, at)}\n${tag}${head.slice(at)}`;
}

/**
 * The page's title, description, canonical (and their Open Graph and Twitter copies) and structured data from the
 * file. `origin` makes a canonical written as a path absolute, like the site's own. No entry: the page as it is.
 */
export function withSeoOverride(html: string, path: string, origin: string, from: SeoOverrides = overrides): string {
  const entry = overrideFor(path, from);
  const schema = overrideSchema(entry);
  if (!entry.title && !entry.description && !entry.canonical && !schema) return html;
  const end = html.search(/<\/head>/i);
  if (end < 0) return html;
  let head = html.slice(0, end);
  let body = html.slice(end);

  if (entry.title) {
    const title = `<title>${escapeHtml(entry.title)}</title>`;
    head = /<title>[\s\S]*?<\/title>/i.test(head) ? head.replace(/<title>[\s\S]*?<\/title>/i, () => title) : `${head}${title}\n`;
    head = setMeta(head, "property", "og:title", entry.title, true);
    head = setMeta(head, "name", "twitter:title", entry.title, false);
  }
  if (entry.description) {
    head = setMeta(head, "name", "description", entry.description, true);
    head = setMeta(head, "property", "og:description", entry.description, true);
    head = setMeta(head, "name", "twitter:description", entry.description, false);
  }
  if (entry.canonical) {
    const url = /^https?:\/\//i.test(entry.canonical) ? entry.canonical : `${origin.replace(/\/$/, "")}/${entry.canonical.replace(/^\/+/, "")}`;
    const link = `<link rel="canonical" href="${escapeAttr(url)}" />`;
    head = /<link\s+rel="canonical"[^>]*>/i.test(head) ? head.replace(/<link\s+rel="canonical"[^>]*>/i, () => link) : `${head}${link}\n`;
    head = setMeta(head, "property", "og:url", url, false);
  }
  if (schema) {
    const block = `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>`;
    const LD = /<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\n?/gi;
    let placed = false;
    head = head.replace(LD, () => {
      if (placed) return "";
      placed = true;
      return `${block}\n`;
    });
    body = body.replace(LD, "");
    if (!placed) head = `${head}${block}\n`;
  }
  return head + body;
}
