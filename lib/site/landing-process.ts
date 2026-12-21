import { PHONE, TEL, ADDRESS, MAPS, U, HOURS, CARDS, BA, STEPS, REVIEWS, CSS, SCRIPT, esc, emergencyLandingHtml } from "./landing-emergency.ts";

/**
 * Landing page version 3 for the Google Ads campaigns (Kia, Dec 21; TTR-4679): the client asked for a different kind of landing page that shows how it
 * works and converts, not a copy of the home page. Standalone, built for one action (call or request a consultation), noindex, not in the sitemap.
 * Words come only from the practice's approved site text: the home page's own three steps (Book Your Consultation, Transform Your Smile, Feel the Difference),
 * the home page's cards and sentences, Dr. Adili's bio, the footer hours and real Google reviews. Nothing about timing, prices, insurance or same-day care
 * (brain rules): the process is the practice's own three steps, no invented booking process.
 */
const TITLE = "Veneers and Implants in McLean, VA | Ideal Dental Solutions";
const DESCRIPTION = "Dr. Adili and the team at Ideal Dental Solutions in McLean, near Tysons. See how it works, then call (703) 442-0442 or request a consultation online.";

export const PROCESS_CSS = `
.hero3{background:#fef8f3;padding:34px 0 40px}.hero3 .w{display:grid;gap:26px;align-items:center}
.hero3 h1{font-size:34px;line-height:1.12;font-weight:600;margin:0 0 14px;color:#1a1a1a}.hero3 p{font-size:18px;margin:0 0 22px;color:#333;max-width:560px}
.hero3 .ph3{border-radius:18px;overflow:hidden;box-shadow:0 12px 40px rgba(26,26,26,.18)}.hero3 .ph3 img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover}
.hero3 .row{display:flex;flex-wrap:wrap;gap:12px}.hero3 .btn.line{border-color:#1a1a1a}
.facts{background:#1a1a1a;color:#fff}.facts .w{display:grid;grid-template-columns:1fr;gap:6px;padding-top:16px;padding-bottom:16px;text-align:center;font-weight:600;font-size:15px}
.how{counter-reset:s}.how .line3{display:grid;gap:22px;margin-top:30px;text-align:left}
.how .st{position:relative;background:#fff;border:1px solid #e7e4d8;border-radius:16px;padding:26px 24px 24px 24px}
.how .st i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:#ff6310;color:#fff;font-weight:700;font-size:20px;margin-bottom:12px}
.how .st b{display:block;font-size:21px;margin-bottom:8px;color:#1a1a1a}.how .st span{display:block;color:#333;line-height:1.6;font-size:17px}
.cta3{background:#ff6310;color:#fff}.cta3 .btn{background:#fff;color:#c94a06;border-color:#fff}.cta3 .btn.alt{background:transparent;color:#fff}
@media(min-width:860px){.hero3{padding:56px 0}.hero3 .w{grid-template-columns:1.05fr 1fr;gap:48px}.hero3 h1{font-size:48px}.facts .w{grid-template-columns:repeat(3,1fr)}.how .line3{grid-template-columns:repeat(3,1fr)}
.how .line3 .st:not(:last-child):after{content:"";position:absolute;top:48px;right:-23px;width:22px;border-top:3px dotted #ff6310}}
`;

export function processLandingHtml(origin: string): string {
  const open = (label: string, cls = "btn") => `<button type="button" class="${cls}" data-open>${label}</button>`;
  // The pop-up form and its fields are the same ones the other two landing pages use (one copy of the form).
  const dialog = emergencyLandingHtml(origin).match(/<dialog id="req"[\s\S]*?<\/dialog>/)?.[0] ?? "";
  return `<!DOCTYPE html><html lang="en-US"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(TITLE)}</title><meta name="description" content="${esc(DESCRIPTION)}"><meta name="robots" content="noindex,nofollow">
<link rel="icon" href="/favicon.ico"><link rel="preload" as="image" href="${U}2026/07/treatment-room-web.jpg.webp">
<style>${CSS}${PROCESS_CSS}</style></head><body>
<div class="bar"><div class="w"><a href="${MAPS}" target="_blank" rel="noopener">${ADDRESS}</a><a href="${TEL}">Call ${PHONE}</a></div></div>
<header class="top"><div class="w"><img src="${U}2026/07/image__4_-removebg-preview-300x108.png.webp" width="150" height="54" alt="Ideal Dental Solutions"><div class="r"><a class="ph" href="${TEL}">${PHONE}</a>${open("Request help")}</div></div></header>
<section class="hero3"><div class="w"><div><h1>Veneers and implants in McLean, VA</h1>
<p>Dr. Adili and the team at Ideal Dental Solutions are here to give you a smile you're genuinely proud of, done right the first time.</p>
<div class="row">${open("Schedule a Consultation")}<a class="btn line" href="${TEL}">Call ${PHONE}</a></div></div>
<div class="ph3"><img src="${U}2026/07/treatment-room-web.jpg.webp" width="900" height="675" alt="A treatment room at Ideal Dental Solutions in McLean"></div></div></section>
<section class="facts"><div class="w"><span>Dr. Adili, Prosthodontist</span><span>McLean office, near Tysons</span><span>Real Google reviews from patients</span></div></section>
<section class="sec cream c how"><div class="w"><h2 class="t">How it works</h2><p class="lead">Three simple steps with Dr. Adili and the team.</p>
<div class="line3">${STEPS.map(([t, x], i) => `<div class="st"><i>${i + 1}</i><b>${esc(t.replace(/^\d+\.\s*/, ""))}</b><span>${esc(x)}</span></div>`).join("")}</div>
<p style="margin:30px 0 0">${open("Schedule a Consultation")}</p></div></section>
<section class="sec c"><div class="w"><h2 class="t">Exceptional Smiles. Only at Ideal Dental Solutions.</h2>
<div class="cards">${CARDS.map((c) => `<div class="pc"><img src="${c.photo}" alt="${esc(c.alt)}" loading="lazy"><div><b>${esc(c.title)}</b>${esc(c.line)}</div></div>`).join("")}</div></div></section>
<section class="sec cream c"><div class="w ba"><h2 class="t">Before and After Photos</h2>
<div class="track">${BA.map((p) => `<img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" width="540" height="540">`).join("")}</div>
<div class="nav"><button type="button" data-dir="-1" aria-label="Previous photos">&#8592;</button><button type="button" data-dir="1" aria-label="Next photos">&#8594;</button></div>
<p style="margin:22px 0 0">${open("Schedule a Consultation", "btn line")}</p></div></section>
<section class="sec c"><div class="w"><h2 class="t">What patients say on Google</h2><p class="stars" aria-label="5 stars">★★★★★</p><p class="lead">Real reviews from patients of Ideal Dental Solutions.</p>
<div class="rv">${REVIEWS.map((r) => `<figure><div class="stars" aria-label="5 stars">★★★★★</div><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.who)}<small>Google review</small></figcaption></figure>`).join("")}</div></div></section>
<section class="sec cta3 c"><div class="w"><h2 class="t" style="color:#fff">Ready to take the first step?</h2><p class="lead" style="color:#fff">Call ${PHONE} or request a consultation online.</p>
<p class="row" style="justify-content:center;display:flex;gap:12px;flex-wrap:wrap;margin:18px 0 0"><a class="btn" href="${TEL}">Call ${PHONE}</a>${open("Request an appointment", "btn alt")}</p></div></section>
<section class="sec dark"><div class="w visit"><div><h2 class="t">Visit us in McLean</h2><p style="margin:0 0 6px"><a href="${MAPS}" target="_blank" rel="noopener" style="color:#fff">${ADDRESS}</a></p><p style="margin:0 0 16px"><a href="${TEL}" style="color:#fff">${PHONE}</a></p>
<table>${HOURS.map(([a, h]) => `<tr><td>${esc(a)}</td><td>${esc(h)}</td></tr>`).join("")}</table></div>
<img src="${U}2026/07/office-lobby-web-768x579.jpg.webp" width="768" height="579" alt="The Ideal Dental Solutions reception area in McLean" loading="lazy"></div></section>
<footer class="foot"><div class="w"><strong>Ideal Dental Solutions</strong> · ${ADDRESS} · <a href="${TEL}">${PHONE}</a><br><a href="/">idealdentalsolutions.com</a></div></footer>
<div class="sticky"><a class="btn" href="${TEL}">Call ${PHONE}</a></div>
${dialog}
<script async src="https://www.google.com/recaptcha/api.js"></script>
${SCRIPT}
</body></html>`;
}
