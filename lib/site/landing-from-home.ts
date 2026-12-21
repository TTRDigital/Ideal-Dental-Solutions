import { SCRIPT, VIDEO, emergencyLandingHtml } from "./landing-emergency.ts";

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
const DESCRIPTION = "Tooth pain, a broken tooth or a dental problem in McLean or Vienna? Call Ideal Dental Solutions at (703) 442-0442 or request an appointment online.";

/** Real Google reviews of Ideal Dental Solutions (TTR OS gbp reviews), word for word, reviewer first name and initial only. */
const REVIEWS: { who: string; text: string }[] = [
 {
  "who": "Danielle D.",
  "text": "I had a crown done on my left front tooth, and I honestly couldn’t be happier with how it turned out. I was really nervous about having a crown on a front tooth because I wanted my smile to still look like my smile and didn’t want the tooth to look different or stand out.\n\nDr. Sepahi took the time to really make sure everything was perfect and matched my other teeth. He was very thorough and paid attention to all the little details, and you can tell he genuinely cares about doing things the right way. He also does a great job of listening to my concerns and taking the time to explain things and address any questions I have.\n\nI’m so happy with the final result. My tooth looks completely natural, and you honestly can’t tell I have a crown. I really appreciate the time and care he put into making sure I was comfortable and happy with it!"
 },
 {
  "who": "Jacob L.",
  "text": "My first visit today and I’m super impressed. Friendly staff, excellent service, and extremely efficient. Thank you!"
 },
 {
  "who": "Anahita H.",
  "text": "I’ve been a patient at this practice for over 16 years and can’t imagine going anywhere else. The team is always warm, friendly, and professional, and truly cares about their patients.\n\nI’ve had everything from cleanings to more complex dental work, and every visit has been excellent. Dr. Adili and his team are knowledgeable, thorough, and always take the time to explain everything clearly.\n\nSpecial shoutout to Kaveh, the best hygienist in the DC metro area—always gentle, thorough, and outstanding.\n\nWhat stands out most is the consistency. After 16 years, they continue to provide the same high level of care, kindness, and professionalism that earned my trust from the start.\n\nHighly recommend this practice for anyone looking for excellent, compassionate dental care."
 },
 {
  "who": "Bella A.",
  "text": "Visiting the dentist has always made me nervous. But the team @ Ideal Dental Solutions makes my experience super easy and seamless! Dr. Saman Sepahi and his whole team are wonderful!  From the front desk staff, my hygienist, Brian,  was gentle and thorough during my procedure.  Dr. Sepahi clearly explained my treatment plan. The office is super clean. I highly recommend Dr. Sepahi to anyone who is looking for a great dentist."
 },
 {
  "who": "Site L.",
  "text": "Ideal Dental Solution is awesome! The staff is incredibly kind and welcoming. Dr. Sepahi is excellent—patient, attentive, and truly takes the time to listen to all concerns, providing the best solutions until you’re completely satisfied. Highly recommend!"
 },
 {
  "who": "Karin D.",
  "text": "I love the entire team receptionist are friendly. Clean and comfortable atmosphere. Highly recommend"
 },
 {
  "who": "Alyssa",
  "text": "I went to Dr. Sepahi for a second opinion, and he helped me get a second chance on one of my teeth! I love everyone in the office, they’re so kind and helpful! Thank you so much, everyone!"
 },
 {
  "who": "Shuo L.",
  "text": "Thank Dr. Hojaeva and nurse Lissette for helping me finally treat a cavity I had been avoiding for years out of fear. The entire procedure was surprisingly comfortable — I didn’t feel any significant discomfort. Both the dentist and the nurse were patient, gentle, and reassuring throughout the process!"
 }
];

/**
 * Facts Dr. Adili gave by email on Dec 17, 2026 (answers to TTR's questions): Invisalign provider; implants from the
 * brands TTR's question named (Straumann, Nobel Biocare) plus BioHorizons and 3i; ADA member. For his review on the page.
 */
const TRUST = "ADA member dentist · Invisalign provider · Dental implants: Straumann, Nobel Biocare, BioHorizons and 3i";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CSS = `<style id="lp-home">
.elementor-element-34be884 .elementor-background-video-container{display:none!important}
.lp-vid{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity 1.2s;z-index:0;background:#000}.lp-vid.on{opacity:1}.lp-vid::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.35)}
.lp-vid iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border:0;pointer-events:none;max-width:none!important;max-height:none!important}
.elementor-element-34be884>.e-con-inner>.elementor-element{position:relative;z-index:1}
section.ttr-split-sec,section.ttr-cta{display:none!important}
.lp-top{position:fixed;top:0;left:0;right:0;z-index:99990}.lp-sp{height:100px}.lp-bar{background:#1a1a1a;color:#fff;font:600 14px/1.4 Inter,system-ui,sans-serif;text-align:center;padding:7px 12px}.lp-bar a{color:#fff;text-decoration:none;margin:0 8px}.elementor-element-34be884{background:linear-gradient(rgba(0,0,0,.4),rgba(0,0,0,.4)),url(/wp-content/uploads/2026/07/treatment-room-web.jpg) center/cover no-repeat!important}
.lp-head{background:#fef8f3;border-bottom:1px solid #f0e6dc;font-family:Inter,system-ui,sans-serif}
.lp-head .in{max-width:1180px;margin:0 auto;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.lp-head img{width:130px;height:auto;display:block}.lp-head .r{display:flex;align-items:center;gap:14px}
.lp-head .ph{color:#1a1a1a;font-weight:700;text-decoration:none;white-space:nowrap;font-size:15px}
.lp-btn{background:#ff6310;color:#fff!important;border:0;border-radius:999px;padding:11px 20px;font:700 15px Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap}
.lp-rv{background:#fff;padding:56px 0;font-family:Urbanist,sans-serif;text-align:center;color:#333}.lp-rv h2{margin:0 0 6px;font:600 24px/1.3 Urbanist,sans-serif;color:#111518}
.lp-rv p.s{font:400 16px/1.65 Urbanist,sans-serif;color:#333;margin:0 0 24px}
.lp-rv .wrap{max-width:1180px;margin:0 auto;position:relative;padding:0 20px}
.lp-rv .track{display:flex;align-items:flex-start;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:4px 2px 14px;text-align:left}.lp-rv .track::-webkit-scrollbar{display:none}
.lp-rv figure{margin:0;flex:0 0 min(320px,82%);scroll-snap-align:start;background:#fff;border:1px solid #e6e8eb;border-radius:12px;padding:18px;display:flex;flex-direction:column;box-shadow:0 1px 6px rgba(17,21,24,.06)}
.lp-rv .top{display:flex;align-items:center;gap:10px;margin-bottom:8px}.lp-rv .av{width:38px;height:38px;border-radius:50%;background:#4285f4;color:#fff;font:600 17px/38px Urbanist,sans-serif;text-align:center;flex:none}
.lp-rv .nm{font:600 15px/1.2 Urbanist,sans-serif;color:#111518}.lp-rv .nm small{display:block;color:#70757a;font:400 13px Urbanist,sans-serif;margin-top:2px}.lp-rv .g{margin-left:auto;flex:none}
.lp-rv .st{color:#fbbc04;letter-spacing:1px;font-size:17px;margin-bottom:6px}
.lp-rv blockquote{margin:0!important;padding:0!important;border:0!important;background:none!important;font:400 15px/1.55 Urbanist,sans-serif!important;font-style:normal!important;color:#3c4043!important;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}
.lp-rv blockquote::before,.lp-rv blockquote::after{content:none!important}.lp-rv blockquote p{margin:0 0 8px}
.lp-rv figure.open blockquote{display:block;-webkit-line-clamp:unset}
.lp-rv .more{align-self:flex-start;margin-top:6px;border:0;background:none;color:#70757a;font:400 14px Urbanist,sans-serif;cursor:pointer;padding:0;text-decoration:underline}
.lp-rv .arr{position:absolute;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;border:1px solid #dadce0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.15);font-size:20px;cursor:pointer;display:none;z-index:2}.lp-rv .arr.l{left:4px}.lp-rv .arr.r{right:4px}
@media(min-width:860px){.lp-rv .arr{display:block}}
.lp-sticky{display:none}
.lp-trust{margin:10px 0 0;font:500 14px/1.45 Urbanist,sans-serif;color:#fff;opacity:.92}@media(min-width:860px){.lp-trust{font-size:16px}}
#req{border:0;border-radius:6px;padding:0;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.6);font-family:Urbanist,sans-serif;background:#1c1c1c;color:#fff}
#req::backdrop{background:rgba(10,8,10,.75)}
#req .card{padding:28px 26px;position:relative}#req h2{margin:0 0 18px;font:600 24px/1.2 Urbanist,sans-serif;color:#fff;text-transform:uppercase;padding-right:36px}
#req .x{position:absolute;top:10px;right:12px;width:40px;height:40px;border:0;background:transparent;font-size:30px;line-height:1;cursor:pointer;color:#fff}
#req label{display:block;font:600 16px Urbanist,sans-serif;margin:14px 0 8px;color:#fff}#req label b{color:#e53935;font-weight:400}
#req input[type=text],#req input[type=tel],#req input[type=email],#req select,#req textarea{width:100%;font:400 16px Urbanist,sans-serif;padding:14px;border:0;border-radius:4px;background:#faf9f4;color:#1c1c1c;min-height:52px}
#req textarea{min-height:120px;resize:vertical}
#req button.go{margin-top:20px;width:100%;border:0;cursor:pointer;background:#e06c33;color:#fff;font:600 16px Urbanist,sans-serif;letter-spacing:.14em;text-transform:uppercase;border-radius:4px;min-height:54px}#req button.go:disabled{opacity:.6}
#req .msg{margin-top:12px;font-size:15px}#req .msg.ok{color:#7ee08f;font-weight:600}#req .msg.err{color:#ff8a80}
@media(min-width:860px){.lp-head img{width:170px}.lp-head .ph{font-size:17px}.lp-rv .g{grid-template-columns:repeat(2,1fr)}}
@media(max-width:859px){.lp-bar a{display:block;margin:0}.lp-sticky{display:block;position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#fff;border-top:1px solid #e7e4d8;padding:10px 16px}.lp-sticky .lp-btn{display:block;text-align:center}body{padding-bottom:72px}.lp-head .lp-btn{padding:9px 12px;font-size:13px}.lp-head .in{padding:8px 12px;gap:6px}.lp-head img{width:92px}.lp-head .r{gap:8px}.lp-head .ph{font-size:13px}}
</style>`;

const BAR = `<div class="lp-bar"><a href="${MAPS}" target="_blank" rel="noopener">${ADDRESS}</a></div>`;
const HEAD = `<div class="lp-head"><div class="in"><a href="/"><img src="${LOGO}" width="170" height="61" alt="Ideal Dental Solutions"></a><div class="r"><a class="ph" href="${TEL}">${PHONE}</a><a class="lp-btn" href="#request" data-open>Request help</a></div></div></div>`;
const G_LOGO = `<svg class="g" width="22" height="22" viewBox="0 0 48 48" aria-label="Google"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>`;
const REVIEWS_HTML = `<section class="lp-rv"><h2>What patients say on Google</h2><p class="s">Real reviews from patients of Ideal Dental Solutions.</p><div class="wrap"><button class="arr l" type="button" aria-label="Previous reviews">&#8249;</button><div class="track">${REVIEWS.map((r) => `<figure><div class="top"><div class="av">${esc(r.who[0])}</div><div class="nm">${esc(r.who)}<small>Google review</small></div>${G_LOGO}</div><div class="st" aria-label="5 stars">★★★★★</div><blockquote>${r.text.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}</blockquote>${r.text.length > 230 ? '<button class="more" type="button">More</button>' : ""}</figure>`).join("")}</div><button class="arr r" type="button" aria-label="Next reviews">&#8250;</button></div></section>`;
const REVIEWS_JS = `<script>(function(){var s=document.querySelector(".lp-rv");if(!s)return;var t=s.querySelector(".track");s.querySelectorAll(".arr").forEach(function(b){b.addEventListener("click",function(){t.scrollBy({left:(b.classList.contains("r")?1:-1)*t.clientWidth*.8,behavior:"smooth"})})});s.querySelectorAll(".more").forEach(function(b){b.addEventListener("click",function(){var f=b.parentElement;var o=f.classList.toggle("open");b.textContent=o?"Less":"More"})})})();</script>`;
const STICKY = `<div class="lp-sticky"><a class="lp-btn" href="${TEL}">Call ${PHONE}</a></div>`;

/** The pop-up form and its script, as the stand-alone landing page defines them (one copy of the form). */
function dialog(): string {
  return emergencyLandingHtml("").match(/<dialog id="req"[\s\S]*?<\/dialog>/)?.[0] ?? "";
}

/** Puts html right after the "Before and After Photos" section (the container with that heading); before the footer if it can't be found. */
function insertAfterBeforeAfter(h: string, html: string): string {
  const heading = h.indexOf("Before and After Photos");
  const start = heading < 0 ? -1 : h.lastIndexOf('<div class="elementor-element', h.lastIndexOf("e-parent", heading));
  if (start >= 0) {
    const re = /<div\b|<\/div>/g;
    re.lastIndex = start;
    let depth = 0, m: RegExpExecArray | null;
    while ((m = re.exec(h))) {
      depth += m[0] === "</div>" ? -1 : 1;
      if (depth === 0) return h.slice(0, re.lastIndex) + html + h.slice(re.lastIndex);
    }
  }
  return h.replace(/(<footer)/, `${html}$1`);
}

export type LandingVariant = { title: string; description: string; headline: string };
/** The second version, for people searching "emergency dentist" (Kia, Dec 17). Same page, its own title, description and headline. */
export const EMERGENCY_DENTIST_VARIANT: LandingVariant = {
  title: "Emergency Dentist in McLean, VA | Ideal Dental Solutions",
  description: "Need an emergency dentist in McLean or Tysons? Call Ideal Dental Solutions at (703) 442-0442 and tell us what is going on, or request an appointment online.",
  headline: "Need an emergency dentist?",
};
const FIRST_VARIANT: LandingVariant = { title: TITLE, description: DESCRIPTION, headline: "Tooth pain or a broken tooth?" };

export function landingFromHome(home: string, variant: LandingVariant = FIRST_VARIANT): string {
  let h = home;
  h = h.replace(/<meta name="robots"[^>]*>/i, '<meta name="robots" content="noindex, nofollow" />');
  h = h.replace(/<link rel="canonical"[^>]*>\s*/i, "");
  h = h.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(variant.title)}</title>`);
  h = h.replace(/<meta name="description"[^>]*>/i, `<meta name="description" content="${esc(variant.description)}" />`);
  // Menu out: the page's own header is replaced with the logo, phone and the request button.
  h = h.replace(/<header id="header"[\s\S]*?<\/header>/, "");
  h = h.replace(/(<main id="main")/, `<div class="lp-top" id="lp-top">${BAR}${HEAD}</div><div class="lp-sp" id="lp-sp"></div><script>(function(){var t=document.getElementById('lp-top'),s=document.getElementById('lp-sp');function f(){if(t&&s)s.style.height=t.offsetHeight+'px'}f();addEventListener('resize',f);addEventListener('load',f);if(window.ResizeObserver&&t)new ResizeObserver(f).observe(t)})();</script>$1`);
  // Hero words.
  h = h.replace(/(<h1 class="elementor-heading-title[^"]*">)The Art of Exceptional Smiles(<\/h1>)/, `$1${esc(variant.headline)}$2`);
  h = h.replace("Designed for the life you’re meant to live.", `Call ${PHONE} and tell us what is going on.`);
  // The practice's own credentials, under the hero line.
  h = h.replace(`Call ${PHONE} and tell us what is going on.</div>`, `$&<p class="lp-trust">${esc(TRUST)}</p>`);
  // Every "Schedule Appointment" button opens the form pop-up.
  h = h.replace(/<a([^>]*?) href="\/appointment\/"/g, '<a$1 href="#request" data-open');
  // The home page's background video, put in so it plays on phones too and never shows a black box or a play button.
  h = h.replace('<div class="elementor-background-video-container">', '<div class="lp-vid" id="vid" data-id="bgo-jxA1cKY"></div><div class="elementor-background-video-container">');
  // The technology photos only appear when a tab is picked: load them right away so none is missing on phones.
  h = h.replace(/(<img[^>]*class="[^"]*vyr-image-switch[^"]*"[^>]*?)\sloading="lazy"/g, "$1").replace(/(<img[^>]*?)\sloading="lazy"([^>]*vyr-image-switch)/g, "$1$2");
  h = insertAfterBeforeAfter(h, REVIEWS_HTML);
  h = h.replace("</head>", `${CSS}</head>`);
  h = h.replace(/<\/body>/, `${STICKY}${dialog()}${REVIEWS_JS}${VIDEO.replace('v.className="vid on"','v.className="lp-vid on"').replace('v.appendChild(f)','function fit(){var W=Math.max(v.clientWidth,v.clientHeight*16/9);f.style.width=W+"px";f.style.height=W*9/16+"px"}fit();addEventListener("resize",fit);v.appendChild(f);fit()')}<script async src="https://www.google.com/recaptcha/api.js"></script>${SCRIPT}</body>`);
  return h;
}
