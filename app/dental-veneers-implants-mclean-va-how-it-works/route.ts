import { processLandingHtml } from "@/lib/site/landing-process";
import { withFormGuard } from "@/lib/site/form-guard-html";
import { withTracking } from "@/lib/site/tracking";
import { isPreviewDeployment, withReviewBar } from "@/lib/site/review-bar";

/** Google Ads landing page, version 3 (how it works; TTR-4679). Not indexed, not in the sitemap. */
export const dynamic = "force-static";
export const revalidate = 300;

export async function GET() {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://idealdentalsolutions.com").replace(/\/$/, "");
  const html = withReviewBar(withFormGuard(withTracking(processLandingHtml(origin))), isPreviewDeployment());
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=UTF-8", "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" },
  });
}
