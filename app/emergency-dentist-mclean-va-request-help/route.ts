import { veneersLandingHtml, EMERGENCY_VARIANT } from "@/lib/site/landing-veneers";
import { withFormGuard } from "@/lib/site/form-guard-html";
import { withTracking } from "@/lib/site/tracking";
import { isPreviewDeployment, withReviewBar } from "@/lib/site/review-bar";

/** Google Ads landing page, version 4, emergency dentist campaign (TTR-4679). Not indexed, not in the sitemap. */
export const dynamic = "force-static";
export const revalidate = 300;

export async function GET() {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://idealdentalsolutions.com").replace(/\/$/, "");
  const html = withReviewBar(withFormGuard(withTracking(veneersLandingHtml(origin, EMERGENCY_VARIANT))), isPreviewDeployment());
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=UTF-8", "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" },
  });
}
