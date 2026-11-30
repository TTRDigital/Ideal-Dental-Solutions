/**
 * TTR OS client editing bar (TTR-3355): the purple chat and "Edit this page" on review links, so clients can
 * edit their pages. Loaded on every draft preview (/api/preview, the review links TTR OS sends, on the
 * production domain) and on Vercel preview deployments. Normal visitors never get it. The script itself only
 * acts with a review token. Same tag as Beverly's components/preview/ReviewBar.tsx.
 */
export const REVIEW_BAR_SRC = "https://ttr-portal.vercel.app/api/site/notes/bar";
const TAG = `<script defer src="${REVIEW_BAR_SRC}"></script>`;

/** True on a Vercel preview deployment (never on production or locally). */
export const isPreviewDeployment = () => process.env.VERCEL_ENV === "preview";

export function withReviewBar(html: string, on: boolean) {
  if (!on || html.includes(REVIEW_BAR_SRC)) return html;
  return html.includes("</body>") ? html.replace("</body>", `${TAG}\n</body>`) : `${html}${TAG}`;
}
