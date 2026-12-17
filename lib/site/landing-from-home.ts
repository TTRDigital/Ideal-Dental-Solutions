import { REVIEWS, SCRIPT, VIDEO, emergencyLandingHtml } from "./landing-emergency.ts";

/**
 * The Google Ads landing page is the real home page, rendered by the same code as the home page, with a few
 * changes on top (Kia, Dec 17: "just clone the homepage and optimize it like a landing page"): menu removed,
 * address and phone bar and a "Request an appointment" button that opens the form pop-up, an emergency
 * headline, a Google reviews section, a phone bar on mobile. Not indexed. Everything else is the home page.
 */

const PHONE = "(703) 442-0442";
const TEL = "tel:+17034420442";
const ADDRESS = "8280 Greensboro Drive, Unit 105, McLean, VA 22102";
const MAPS = "https://www.google.com/maps/search/?api=1&query=Ideal+Dental+Solutions+8280+Greensboro+Drive+Unit+105+McLean+VA+22102";
const LOGO = "/wp-content/uploads/2026/07/image__4_-removebg-preview-300x108.png.webp";
const TITLE = "Tooth Pain or a Broken Tooth in McLean, VA | Ideal Dental Solutions";
const DESCRIPTION = "Tooth pain, a broken tooth or a dental problem in McLean or Tysons? Call Ideal Dental Solutions at (703) 442-0442 or request an appointment online.";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CSS = `<style id="lp-home">
.elementor-element-34be884 .elementor-background-video-container{display:none!important}
.lp-vid{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity 1.2s;z-index:0;background:#000}.lp-vid.on{opacity:1}.lp-vid::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.35)}
.lp-vid iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border:0;pointer-events:none;max-width:none!important;max-height:none!important}
.elementor-element-34be884>.e-con-inner>.elementor-element{position:relative;z-index:1}
section.ttr-split-sec,section.ttr-cta{display:none!important}
.lp-bar{background:#1a1a1a;color:#fff;font:600 14px/1.4 Inter,system-ui,sans-serif;text-align:center;padding:7px 12px}.lp-bar a{color:#fff;text-decoration:none;margin:0 8px}.elementor-element-34be884{background:linear-gradient(rgba(0,0,0,.4),rgba(0,0,0,.4)),url(/wp-content/uploads/2026/07/treatment-room-web.jpg) center/cover no-repeat!important}
.lp-head{background:#fef8f3;border-bottom:1px solid #f0e6dc;font-family:Inter,system-ui,sans-serif}
.lp-head .in{max-width:1180px;margin:0 auto;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.lp-head img{width:130px;height:auto;display:block}.lp-head .r{display:flex;align-items:center;gap:14px}
.lp-head .ph{color:#1a1a1a;font-weight:700;text-decoration:none;white-space:nowrap;font-size:15px}
.lp-btn{background:#ff6310;color:#fff!important;border:0;border-radius:999px;padding:11px 20px;font:700 15px Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap}
.lp-rv{background:#fff;padding:56px 20px;font-family:Urbanist,sans-serif;text-align:center;color:#333}.lp-rv h2{margin:0 0 8px;font:600 24px/1.3 Urbanist,sans-serif;color:#111518}
.lp-rv .st{color:#f5a623;letter-spacing:2px;font-size:16px}.lp-rv p.s{font:400 16px/1.65 Urbanist,sans-serif;color:#333;margin:6px 0 28px}
.lp-rv .g{max-width:1120px;margin:0 auto;display:grid;gap:20px;grid-template-columns:1fr;text-align:left}
.lp-rv figure{margin:0;background:#fff;border:0;border-radius:0;padding:22px;box-shadow:0 2px 18px rgba(17,21,24,.09)}
.lp-rv blockquote{margin:8px 0 14px!important;padding:0!important;border:0!important;background:none!important;font:400 16px/1.65 Urbanist,sans-serif!important;font-style:normal!important;color:#3f444b!important}
.lp-rv blockquote::before,.lp-rv blockquote::after{content:none!important}
.lp-rv figcaption{font:600 16px Urbanist,sans-serif;color:#111518}.lp-rv small{display:block;color:#777;font:400 14px Urbanist,sans-serif}
.lp-sticky{display:none}
#req{border:0;border-radius:16px;padding:0;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.45);font-family:Inter,system-ui,sans-serif;color:#333}
#req::backdrop{background:rgba(10,8,10,.7)}
#req .card{padding:28px;position:relative}#req h2{margin:0 0 4px;font-size:24px;color:#1a1a1a}#req p.s{margin:0 0 12px;font-size:15px;color:#555}
#req .x{position:absolute;top:10px;right:12px;width:40px;height:40px;border:0;background:transparent;font-size:28px;line-height:1;cursor:pointer;color:#1a1a1a}
#req label{display:block;font-weight:600;font-size:15px;margin:12px 0 4px;color:#1a1a1a}
#req input[type=text],#req input[type=tel],#req input[type=email],#req textarea{width:100%;font:inherit;padding:12px;border:1px solid #bdb9ab;border-radius:8px;background:#fff;min-height:48px}
#req textarea{min-height:84px;resize:vertical}
#req button.go{margin-top:16px;width:100%;border:0;cursor:pointer;background:#ff6310;color:#fff;font-weight:700;font-size:18px;border-radius:999px;min-height:50px}#req button.go:disabled{opacity:.6}
#req .msg{margin-top:12px;font-size:15px}#req .msg.ok{color:#1b6b2f;font-weight:600}#req .msg.err{color:#a32020}
@media(min-width:860px){.lp-head img{width:170px}.lp-head .ph{font-size:17px}.lp-rv .g{grid-template-columns:repeat(2,1fr)}}
@media(max-width:859px){.lp-bar a{display:block;margin:0}.lp-sticky{display:block;position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#fff;border-top:1px solid #e7e4d8;padding:10px 16px}.lp-sticky .lp-btn{display:block;text-align:center}body{padding-bottom:72px}.lp-head .lp-btn{padding:9px 12px;font-size:13px}.lp-head .in{padding:8px 12px;gap:6px}.lp-head img{width:92px}.lp-head .r{gap:8px}.lp-head .ph{font-size:13px}}
</style>`;

const BAR = `<div class="lp-bar"><a href="${MAPS}" target="_blank" rel="noopener">${ADDRESS}</a></div>`;
const HEAD = `<div class="lp-head"><div class="in"><a href="/"><img src="${LOGO}" width="170" height="61" alt="Ideal Dental Solutions"></a><div class="r"><a class="ph" href="${TEL}">${PHONE}</a><a class="lp-btn" href="#request" data-open>Request help</a></div></div></div>`;
const REVIEWS_HTML = `<section class="lp-rv"><h2>What patients say on Google</h2><div class="st" aria-hidden="true">★★★★★</div><p class="s">Real reviews from patients of Ideal Dental Solutions.</p><div class="g">${REVIEWS.map((r) => `<figure><div class="st" aria-label="5 stars">★★★★★</div><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.who)}<small>Google review</small></figcaption></figure>`).join("")}</div></section>`;
const STICKY = `<div class="lp-sticky"><a class="lp-btn" href="${TEL}">Call ${PHONE}</a></div>`;

/** The pop-up form and its script, as the stand-alone landing page defines them (one copy of the form). */
function dialog(): string {
  return emergencyLandingHtml("").match(/<dialog id="req"[\s\S]*?<\/dialog>/)?.[0] ?? "";
}

export function landingFromHome(home: string): string {
  let h = home;
  h = h.replace(/<meta name="robots"[^>]*>/i, '<meta name="robots" content="noindex, nofollow" />');
  h = h.replace(/<link rel="canonical"[^>]*>\s*/i, "");
  h = h.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(TITLE)}</title>`);
  h = h.replace(/<meta name="description"[^>]*>/i, `<meta name="description" content="${esc(DESCRIPTION)}" />`);
  // Menu out: the page's own header is replaced with the logo, phone and the request button.
  h = h.replace(/<header id="header"[\s\S]*?<\/header>/, "");
  h = h.replace(/(<main id="main")/, `${BAR}${HEAD}$1`);
  // Hero words.
  h = h.replace(/(<h1 class="elementor-heading-title[^"]*">)The Art of Exceptional Smiles(<\/h1>)/, "$1Tooth pain or a broken tooth?$2");
  h = h.replace("Designed for the life you’re meant to live.", `Call ${PHONE} and tell us what is going on.`);
  // Every "Schedule Appointment" button opens the form pop-up.
  h = h.replace(/<a([^>]*?) href="\/appointment\/"/g, '<a$1 href="#request" data-open');
  // The home page's background video, put in so it plays on phones too and never shows a black box or a play button.
  h = h.replace('<div class="elementor-background-video-container">', '<div class="lp-vid" id="vid" data-id="bgo-jxA1cKY"></div><div class="elementor-background-video-container">');
  // The technology photos only appear when a tab is picked: load them right away so none is missing on phones.
  h = h.replace(/(<img[^>]*class="[^"]*vyr-image-switch[^"]*"[^>]*?)\sloading="lazy"/g, "$1").replace(/(<img[^>]*?)\sloading="lazy"([^>]*vyr-image-switch)/g, "$1$2");
  h = h.replace(/(<footer)/, `${REVIEWS_HTML}$1`);
  h = h.replace("</head>", `${CSS}</head>`);
  h = h.replace(/<\/body>/, `${STICKY}${dialog()}${VIDEO.replace('v.className="vid on"','v.className="lp-vid on"').replace('v.appendChild(f)','function fit(){var W=Math.max(v.clientWidth,v.clientHeight*16/9);f.style.width=W+"px";f.style.height=W*9/16+"px"}fit();addEventListener("resize",fit);v.appendChild(f);fit()')}<script async src="https://www.google.com/recaptcha/api.js"></script>${SCRIPT}</body>`);
  return h;
}
