import { emergencyLandingHtml } from "@/lib/site/landing-emergency";
import { withTracking } from "@/lib/site/tracking";
import { isPreviewDeployment, withReviewBar } from "@/lib/site/review-bar";

/** Google Ads landing page for the emergency and general dentistry campaign (TTR-4646). Not live until Kia and Dr. Adili approve it. */
export const dynamic = "force-static";
export const revalidate = 300;

export async function GET() {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://idealdentalsolutions.com").replace(/\/$/, "");
  const html = withReviewBar(withTracking(emergencyLandingHtml(origin)), isPreviewDeployment());
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=UTF-8", "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" },
  });
}
