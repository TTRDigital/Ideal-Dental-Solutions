/**
 * Tracking on every page: the TTR tracker and Google Analytics 4. The GA4
 * config is queued at once; Google's script (the heaviest on the page; with
 * Google Ads linked it also brings the Ads tag and its third-party cookies)
 * loads on the visitor's first scroll, tap, click or key press, so it does not
 * slow the page down or set cookies on page open. Page views are sent then. Visitors
 * who leave without any interaction are not counted in GA4 (the TTR tracker
 * still counts them). Conversions always follow an interaction (a form
 * submit, a tap on the phone number), so they still fire.
 */
export const GA4_ID = "G-55S3P7PW3V";
export const TTR_SITE_ID = "H1QeRbEKxfQo2axph4VByw";

/**
 * Conversion events (TTR-3566). The old WordPress site sent them; the rebuilt site sent none, so Google Analytics saw no
 * phone taps or form leads after Sep 9. The names are the ones TTR OS counts: phone_call_click (a tap on a phone number)
 * and generate_lead (a form sent and accepted: Elementor's own submit_success, which fires only on the success answer from
 * /wp-admin/admin-ajax.php, so a blocked or failed form is not counted). One event per tap and one per accepted form.
 * Events go into the gtag queue, so they are sent once Google's script has loaded (it starts on the first touch or click).
 */
export const CONVERSION_SCRIPT =
  `<script>(function(){function ev(n,p){try{p.transport_type="beacon";window.gtag("event",n,p)}catch(e){}}` +
  `document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href^="tel:"]');` +
  `if(a)ev("phone_call_click",{link_url:a.getAttribute("href"),page_path:location.pathname})},true);` +
  `var n=0,t=setInterval(function(){var j=window.jQuery;if(j){clearInterval(t);` +
  `j(document).on("submit_success",".elementor-form",function(){ev("generate_lead",{form_name:this.getAttribute("name")||"",page_path:location.pathname})})}` +
  `else if(++n>100)clearInterval(t)},200)})();</script>`;

const TAGS = [
  // Versioned address, cached for a year (TTR-2524); page views go to the same host.
  `<script async src="https://portal.ttrdigitalmarketing.com/api/site/script/5a23a7758595" data-site="${TTR_SITE_ID}"></script>`,
  `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${GA4_ID}");` +
    `(function(){var d=0;function l(){if(d)return;d=1;var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id=${GA4_ID}";document.head.appendChild(s)}` +
    `["pointerdown","keydown","scroll","touchstart"].forEach(function(e){addEventListener(e,l,{once:true,passive:true})})})();</script>`,
  CONVERSION_SCRIPT,
].join("\n");

// TTR OS's "Suggest a change" bar (TTR-585): on Vercel previews only, never on the live site, so it is never in a production page. It does
// nothing unless the page was opened from the client's private review link (a review token after #).
const REVIEW_BAR = "https://ttr-portal.vercel.app/api/site/notes/bar";

export function withTracking(html: string) {
  const bar = process.env.VERCEL_ENV === "preview" && !html.includes(REVIEW_BAR) ? `<script defer src="${REVIEW_BAR}"></script>\n` : "";
  if (html.includes(TTR_SITE_ID)) return bar ? html.replace("</head>", `${bar}</head>`) : html;
  return html.replace("</head>", `${TAGS}\n${bar}</head>`);
}
