import { allPaths, getSite, pageAddition, pageSwaps, publishedPosts, resolve, reviewedSeoFor, REVALIDATE_SECONDS } from "@/lib/site/data";
import { applySwaps } from "@/lib/site/photo-swaps";
import { reviewedSeo } from "@/lib/site/seo-lengths";
import { resolveBlog } from "@/lib/site/blog";
import { withAddition } from "@/lib/content-page";
import { feedXml, sitemapIndex, sitemapXml } from "@/lib/site/sitemaps";
import { guessRedirect } from "@/lib/site/guess";
import { renderDocument } from "@/lib/site/render";
import { withTracking } from "@/lib/site/tracking";
import { isPreviewDeployment, withReviewBar } from "@/lib/site/review-bar";
import { withFormGuard } from "@/lib/site/form-guard-html";
import { optimizeHtml } from "@/lib/site/optimize";
import { seoPass } from "@/lib/site/seo-pass";
import { fillMissingAlt, withSeoOverride } from "@/lib/seo-overrides";
import { withoutArlington } from "@/lib/site/arlington";
import { dataset, projectId } from "@/sanity/env";
import { recaptchaSiteKey } from "@/lib/recaptcha";

/**
 * The whole public site: every URL is rendered from the CMS into the same
 * HTML the WordPress site printed (see lib/site/render.ts). Pages are
 * static and refresh every 5 minutes or right after publishing.
 */

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const { fromCms } = await getSite();
  const paths = await allPaths(fromCms);
  return paths.map((p) => ({ path: p.path.split("/").filter(Boolean) }));
}

const SITEMAPS = new Set(["page-sitemap.xml", "post-sitemap.xml"]);

export async function GET(_req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path: segments = [] } = await ctx.params;
  const site = await getSite();
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || site.settings.siteUrl || "https://idealdentalsolutions.com").replace(/\/$/, "");

  if (segments.length === 1 && segments[0] === "sitemap_index.xml") return xml(sitemapIndex(origin, await allPaths(site.fromCms)));
  if (segments.length === 1 && SITEMAPS.has(segments[0])) return xml(sitemapXml(segments[0], origin, await allPaths(site.fromCms)));
  // /sitemap.xml (the address most tools try first) lists the pages itself.
  if (segments.length === 1 && segments[0] === "sitemap.xml") return xml(sitemapXml("page-sitemap.xml", origin, await allPaths(site.fromCms)));
  // Site feed and WordPress' per-page comment feeds (/about-us/feed/): valid, empty RSS.
  if (segments[segments.length - 1] === "feed" && (segments.length === 1 || (await resolve(`/${segments.slice(0, -1).join("/")}/`, site.fromCms))?.kind === "page")) {
    return xml(feedXml(origin), "application/rss+xml; charset=UTF-8");
  }
  // WordPress ignored /page/N/ on normal pages and showed the page again; send it to the page.
  if (segments.length >= 3 && segments[segments.length - 2] === "page" && /^\d+$/.test(segments[segments.length - 1])) {
    const base = `/${segments.slice(0, -2).join("/")}/`;
    if ((await resolve(base, site.fromCms))?.kind === "page") return new Response(null, { status: 301, headers: { Location: base } });
  }

  const path = `/${segments.map((s) => decodeURIComponent(s)).join("/")}${segments.length ? "/" : ""}`;
  // An approved TTR OS change to this page (lib/content-page.ts, TTR-3983): none until one is published.
  const addition = site.fromCms ? await pageAddition(path) : null;
  // Blog: repo posts plus published Sanity posts (only fetched for /blog/ addresses).
  const blog = resolveBlog(path, path.startsWith("/blog/") ? await publishedPosts() : [], addition);
  const cms = blog ? null : await resolve(path, site.fromCms);
  const found = blog ?? (cms && withAddition(cms, addition));
  if (!found) return new Response("Not found", { status: 404 });
  // CMS titles and descriptions out of range get the reviewed ones until the CMS is seeded (lib/site/seo-lengths.ts).
  const resolved = found.kind === "page" ? { ...found, doc: { ...found.doc, seo: reviewedSeo(found.doc.seo, reviewedSeoFor(path)) } } : found;
  if (resolved.kind === "notFound") {
    // Old WordPress blog posts (the blog was removed): any address under /blog/ that is not a page goes to the services page.
    // Real pages under /blog/ are answered above, so new posts are never redirected.
    if (path.startsWith("/blog/")) return new Response(null, { status: 301, headers: { Location: "/services/" } });
    const target = guessRedirect(path, await allPaths(site.fromCms));
    if (target) return new Response(null, { status: 301, headers: { Location: target } });
  }
  // The client's photo and word swaps from Edit your website (lib/site/photo-swaps.ts, TTR-6226): inside <main> only, before the image pass, so a swap names
  // the page's own photo address. None until the client swaps one: the page prints as it always has.
  const swaps = site.fromCms && resolved.kind === "page" ? await pageSwaps(path) : null;
  const rendered = renderDocument(resolved, site.data, path, { projectId, dataset, origin, recaptchaSiteKey: recaptchaSiteKey() });
  const page = optimizeHtml(swaps ? applySwaps(rendered, swaps) : rendered);
  // SEO fields from seo/overrides.json (lib/seo-overrides.ts): none until TTR OS adds an entry for this page.
  const seo = withSeoOverride(seoPass(fillMissingAlt(page)), path, origin);
  const html = withReviewBar(withFormGuard(withTracking(withoutArlington(seo))), isPreviewDeployment());
  return new Response(html, {
    status: resolved.kind === "notFound" ? 404 : 200,
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "X-Content-Source": site.fromCms ? "cms" : "built-in",
      "Cache-Control": `public, s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
    },
  });
}

function xml(body: string, type = "application/xml; charset=UTF-8") {
  return new Response(body, { headers: { "Content-Type": type } });
}
