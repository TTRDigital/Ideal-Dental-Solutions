import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { redirects } from "@/redirects";
import { apiVersion, dataset, projectId } from "@/sanity/env";
import { blogPaths, POST_FIELDS, postFromSanity, type BlogPost, type PostDraft } from "./blog";
import { PAGE_ADDITION_QUERY, type PageAdditionDoc } from "../content-page.ts";
import { buildSiteData, normalizePath, resolvePath, resolveSearch, resolveSearchFrom, type SeedDoc } from "./local";
import type { ArchiveDoc, PageDoc, Resolved, SearchPageDoc, SiteData } from "./render";
import type { Seo } from "../render/seo";
import { swapsFromCms, NO_SWAPS, type Swaps } from "./photo-swaps.ts";

/** Pages that answer a 301 (redirects.ts) stay out of the sitemap and /llms.txt. */
const redirected = new Set(redirects.flatMap((r) => [r.source, `${r.source}/`]));

/** ISR window for CMS content, in seconds. Publishing also refreshes via /api/revalidate. */
export const REVALIDATE_SECONDS = 300;

async function sanity<T>(query: string, params: Record<string, unknown> = {}): Promise<T | null> {
  const search = new URLSearchParams({ query, perspective: "published" });
  for (const [k, v] of Object.entries(params)) search.set(`$${k}`, JSON.stringify(v));
  const url = `https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}?${search}`;
  try {
    const res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS, tags: ["sanity"] } });
    if (!res.ok) {
      console.warn(`[sanity] ${res.status} for ${query.slice(0, 60)}`);
      return null;
    }
    return ((await res.json()) as { result?: T }).result ?? null;
  } catch (err) {
    console.warn("[sanity] fetch failed", err);
    return null;
  }
}

/* ---------------- local fallback (content/seed.json) ---------------- */

let seedCache: SeedDoc[] | null = null;
function seed(): SeedDoc[] {
  if (!seedCache) seedCache = JSON.parse(readFileSync(join(process.cwd(), "content/seed.json"), "utf8")) as SeedDoc[];
  return seedCache;
}

/** The reviewed SEO fields of a page in the built-in copy (lib/site/seo-lengths.ts). */
export function reviewedSeoFor(path: string): Seo | undefined {
  return seed().find((d) => d._type === "page" && d.path === path)?.seo as Seo | undefined;
}

/**
 * Pages in the built-in copy that the CMS does not have yet, or has only as an
 * empty page (/locations/ was blank on WordPress): served from
 * content/seed.json until `npm run seed` publishes them. As soon as the CMS
 * page has content, the CMS wins. Only the paths listed here are ever served
 * this way (TTR-2470: the Areas We Serve page and the five town pages), so a
 * page the CMS lacks for any other reason never comes back from the built-in
 * copy.
 */
const BUILT_IN_PATHS = new Set([
  "/locations/",
  "/locations/tysons/",
  "/locations/vienna/",
  "/locations/falls-church/",
  "/locations/great-falls/",
  "/locations/potomac/",
]);

const hasContent = (d: Record<string, unknown> | null | undefined) => Boolean(d && (d.content || d.body));

function builtInPage(path: string) {
  if (!BUILT_IN_PATHS.has(path)) return undefined;
  return seed().find((d) => d._type === "page" && d.path === path && hasContent(d));
}

/** Built-in pages that replace a missing or empty CMS page. */
function builtInPages(cmsPages: { path?: string; empty?: boolean }[]) {
  const filled = new Set(cmsPages.filter((p) => p.path && !p.empty).map((p) => p.path));
  return seed().filter((d) => d._type === "page" && typeof d.path === "string" && BUILT_IN_PATHS.has(d.path) && hasContent(d) && !filled.has(d.path));
}

/* ---------------- queries ---------------- */

const SETTINGS = `*[_id == "siteSettings"][0]{..., header->, footer->}`;
const BY_PATH = `*[_type in ["page", "archivePage"] && path == $path][0]`;

type Settings = { siteUrl?: string; forms?: FormSetting[] } & SiteData["settings"];
export type FormSetting = { name?: string; formKey?: string; redirect?: string; message?: string; tag?: string };

/** True once the CMS has been loaded (npm run seed). Until then the built-in copy is used. */
async function cmsSettings(): Promise<Settings | null> {
  return sanity<Settings>(SETTINGS);
}

export async function getSite(): Promise<{ data: SiteData; settings: Settings; fromCms: boolean }> {
  // SITE_CONTENT=local forces the built-in copy (e.g. to compare with the CMS).
  const settings = process.env.SITE_CONTENT === "local" ? null : await cmsSettings();
  // Only trust settings that point at this site's header.
  if (settings?.header?.tpl) return { data: { settings }, settings, fromCms: true };
  const docs = seed();
  const data = buildSiteData(docs);
  const raw = docs.find((d) => d._id === "siteSettings") as Settings | undefined;
  return { data, settings: { ...data.settings, forms: raw?.forms }, fromCms: false };
}

export async function resolve(rawPath: string, fromCms: boolean): Promise<Resolved | null> {
  if (!fromCms) return resolvePath(seed(), rawPath);
  const path = normalizePath(rawPath);
  const doc = await sanity<SeedDoc>(BY_PATH, { path });
  if (!hasContent(doc)) {
    const local = builtInPage(path);
    if (local) return { kind: "page", doc: local as PageDoc, ancestors: (local.ancestorPaths as string[]) || [] };
  }
  if (doc?._type === "archivePage") return { kind: "archive", doc: doc as unknown as ArchiveDoc };
  if (doc?._type === "page") return { kind: "page", doc: doc as PageDoc, ancestors: (doc.ancestorPaths as string[]) || [] };
  const nf = await sanity<SeedDoc>(`*[_id == "notFound"][0]`);
  return nf ? { kind: "notFound", doc: nf as never } : null;
}

/**
 * The published addition to the page at `path` (TTR OS approved page changes, TTR-3983; lib/content-page.ts), or
 * null. Read like every other CMS query: published only, cached, refreshed by the publish webhook. A draft shows
 * only in a signed preview (app/api/preview).
 */
export async function pageAddition(path: string): Promise<PageAdditionDoc | null> {
  if (process.env.SITE_CONTENT === "local") return null;
  return sanity<PageAdditionDoc>(PAGE_ADDITION_QUERY, { path: normalizePath(path) });
}

/**
 * Published Sanity "post" documents (TTR OS v2 posts), for the blog list, post pages and post-sitemap.xml. Read
 * like every other CMS query: published perspective only, so drafts never appear; cached and refreshed by the
 * publish webhook. Repo posts (content/blog/posts.ts) win over a Sanity post with the same slug (lib/site/blog.ts).
 */
export async function publishedPosts(): Promise<BlogPost[]> {
  if (process.env.SITE_CONTENT === "local") return [];
  const rows = (await sanity<PostDraft[]>(`*[_type == "post" && defined(slug.current)]${POST_FIELDS}`)) || [];
  return rows.map(postFromSanity).filter((p): p is BlogPost => p !== null);
}

/** Every routed path, for static generation and the sitemaps. */
export async function allPaths(fromCms: boolean): Promise<{ path: string; type: string; modified?: string; noindex?: boolean }[]> {
  const q = `*[_type in ["page", "archivePage"] && defined(path)]{path, _type, "modified": coalesce(modified, seo.modifiedTime, _updatedAt), "robots": seo.robots, "canonical": seo.canonical, "empty": _type == "page" && !defined(content) && !defined(body)}`;
  type Row = { path: string; _type: string; modified?: string; robots?: string; canonical?: string; empty?: boolean };
  const local = (d: SeedDoc): Row => {
    const seo = (d.seo || {}) as { modifiedTime?: string; robots?: string; canonical?: string };
    return { path: d.path as string, _type: d._type, modified: (d.modified as string) || seo.modifiedTime, robots: seo.robots, canonical: seo.canonical };
  };
  let rows: Row[];
  if (fromCms) {
    const cms = (await sanity<Row[]>(q)) || [];
    const extra = builtInPages(cms).map(local);
    rows = [...cms.filter((r) => !extra.some((e) => e.path === r.path)), ...extra];
  } else rows = seed().filter((d) => ["page", "archivePage"].includes(d._type) && d.path).map(local);
  // Pages whose canonical is another page stay out of the sitemap too.
  const elsewhere = (r: Row) => Boolean(r.canonical) && new URL(r.canonical!, "https://idealdentalsolutions.com").pathname !== r.path;
  // The Patient Guides blog: repo posts (lib/site/blog.ts) plus published Sanity posts.
  return [...rows.map((r) => ({ path: r.path, type: r._type, modified: r.modified, noindex: /noindex/.test(r.robots || "") || elsewhere(r) || redirected.has(r.path) })), ...blogPaths(await publishedPosts())];
}

/** Site search (?s=): the results page, or null when `page` is past the last one. */
export async function resolveSearchPage(query: string, page: number, fromCms: boolean): Promise<Resolved | null> {
  if (!fromCms) return resolveSearch(seed(), query, page);
  const [searchPage, pages] = await Promise.all([
    sanity<SearchPageDoc>(`*[_id == "searchPage"][0]`),
    // Whole pages: WordPress searched the page content (see lib/site/search.ts).
    sanity<SeedDoc[]>(`*[_type == "page" && defined(path)]`),
  ]);
  const extra = builtInPages((pages || []).map((p) => ({ path: p.path as string, empty: !hasContent(p) })));
  const all = [...(pages || []).filter((p) => !extra.some((e) => e.path === p.path)), ...extra];
  return resolveSearchFrom(searchPage || undefined, all, query, page);
}

/** The 404 page document, for search pages past the end. */
export async function notFoundDoc(fromCms: boolean): Promise<Resolved | null> {
  if (!fromCms) return resolvePath(seed(), "/this-page-does-not-exist/");
  const nf = await sanity<SeedDoc>(`*[_id == "notFound"][0]`);
  return nf ? { kind: "notFound", doc: nf as never } : null;
}
export type PageSummary = { path: string; title: string; description: string };

/** Indexable pages with their title tag and meta description (for /llms.txt). */
export async function pageSummaries(fromCms: boolean): Promise<PageSummary[]> {
  type Row = { path: string; title?: string; description?: string; robots?: string; canonical?: string };
  const q = `*[_type == "page" && defined(path)]{path, "title": coalesce(seo.title, title), "description": seo.description, "robots": seo.robots, "canonical": seo.canonical, "empty": !defined(content) && !defined(body)}`;
  const local = (d: SeedDoc): Row => {
    const seo = (d.seo || {}) as { title?: string; description?: string; robots?: string; canonical?: string };
    return { path: d.path as string, title: seo.title || (d.title as string), description: seo.description, robots: seo.robots, canonical: seo.canonical };
  };
  let rows: Row[];
  if (fromCms) {
    const cms = (await sanity<(Row & { empty?: boolean })[]>(q)) || [];
    const extra = builtInPages(cms).map(local);
    rows = [...cms.filter((r) => !extra.some((e) => e.path === r.path)), ...extra];
  } else rows = seed().filter((d) => d._type === "page" && d.path).map(local);
  return rows
    .filter((r) => !redirected.has(r.path) && !/noindex/.test(r.robots || "") && (!r.canonical || new URL(r.canonical, "https://idealdentalsolutions.com").pathname === r.path))
    .map((r) => ({ path: r.path, title: r.title || r.path, description: r.description || "" }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * A page's photo and word swaps (lib/site/photo-swaps.ts; TTR-6226), published only, read like every other CMS query. None when the CMS has none, can't
 * be reached, or the site runs on the built-in copy: then the page shows as it is.
 */
export async function pageSwaps(path: string): Promise<Swaps> {
  if (process.env.SITE_CONTENT === "local") return NO_SWAPS;
  const raw = await sanity<unknown>(`*[_type == "photoSwaps" && path == $path][0]{"swaps": swaps[]{_key, from, "ref": image.asset._ref, "alt": image.alt}, textSwaps}`, { path: normalizePath(path) });
  return raw ? swapsFromCms(raw, { projectId, dataset }) : NO_SWAPS;
}
