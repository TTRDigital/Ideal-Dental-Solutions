import { getSite, resolve } from "@/lib/site/data";
import { renderDocument } from "@/lib/site/render";
import { landingFromHome } from "@/lib/site/landing-from-home";
import { withFormGuard } from "@/lib/site/form-guard-html";
import { optimizeHtml } from "@/lib/site/optimize";
import { dataset, projectId } from "@/sanity/env";
import { recaptchaSiteKey } from "@/lib/recaptcha";
import { withTracking } from "@/lib/site/tracking";
import { withoutArlington } from "@/lib/site/arlington";
import { isPreviewDeployment, withReviewBar } from "@/lib/site/review-bar";

/** Google Ads landing page for the emergency and general dentistry campaign (TTR-4646). Not live until Kia and Dr. Adili approve it. */
export const dynamic = "force-static";
export const revalidate = 300;

export async function GET() {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://idealdentalsolutions.com").replace(/\/$/, "");
  const site = await getSite();
  const found = await resolve("/", site.fromCms);
  if (!found || found.kind !== "page") return new Response("Not found", { status: 404 });
  const home = optimizeHtml(renderDocument(found, site.data, "/", { projectId, dataset, origin, recaptchaSiteKey: recaptchaSiteKey() }));
  const html = withReviewBar(withFormGuard(withTracking(landingFromHome(withoutArlington(home)))), isPreviewDeployment());
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=UTF-8", "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" },
  });
}
