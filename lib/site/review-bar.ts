/**
 * TTR OS client editing bar (TTR-3355): the purple chat and "Edit this page" on review links, so clients can
 * edit their pages. Loaded on every draft preview (/api/preview, the review links TTR OS sends, on the
 * production domain) and on Vercel preview deployments. Normal visitors never get it. The script itself only
 * acts with a review token. Same tag as Beverly's components/preview/ReviewBar.tsx.
 */
export const REVIEW_BAR_SRC = "https://ttr-portal.vercel.app/api/site/notes/bar";
const TAG = `<script defer src="${REVIEW_BAR_SRC}"></script>`;

/**
 * TTR OS "Edit my website" bar (TTR-3857, TTR-5113): loaded on the drafts preview (/api/preview) only, next to the
 * review bar. It does nothing without a #ttr-edit= token from the portal, and on a drafts link it writes Sanity
 * drafts only, never the live site. It talks to the portal it was loaded from, so the address must stay the portal's.
 */
export const EDIT_BAR_SRC = "https://portal.ttrdigitalmarketing.com/api/site/edit/bar";
const EDIT_TAG = `<script defer src="${EDIT_BAR_SRC}"></script>`;

/** True on a Vercel preview deployment (never on production or locally). */
export const isPreviewDeployment = () => process.env.VERCEL_ENV === "preview";

function beforeBody(html: string, tag: string) {
  return html.includes("</body>") ? html.replace("</body>", `${tag}\n</body>`) : `${html}${tag}`;
}

export function withReviewBar(html: string, on: boolean) {
  if (!on || html.includes(REVIEW_BAR_SRC)) return html;
  return beforeBody(html, TAG);
}

export function withEditBar(html: string, on: boolean) {
  if (!on || html.includes(EDIT_BAR_SRC)) return html;
  return beforeBody(html, EDIT_TAG);
}
