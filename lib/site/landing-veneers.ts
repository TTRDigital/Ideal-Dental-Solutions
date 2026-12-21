import { PHONE, TEL, ADDRESS, MAPS, U, HOURS, CARDS, BA, STEPS, REVIEWS, FAQ, CSS, SCRIPT, esc, emergencyLandingHtml } from "./landing-emergency.ts";

/**
 * Landing page version 4 for the Google Ads veneers campaign (Kia, Dec 21; TTR-4679): laid out like the campaign page the client likes
 * (start.idealdentalsolutions.com, from Kia's screenshot): dark hero with the doctor, before and after photos, how it works, how we craft, the doctor,
 * Google reviews, location with map and hours, questions. Our own design and code, not a copy of that page's files.
 * Words only from what the practice has approved (home page text, Dr. Adili's bio word for word, footer hours, real Google reviews, the four questions).
 * Left out on purpose until the practice confirms them (brain rules, Dec 2026): the reference's "50+ years", "#1 choice", clinical claims about veneers
 * (stain resistance, minimal tooth alteration, how long they last), financing and "special offer", its own phone number, and its three process steps beyond the
 * site's own (Book Your Consultation, Transform Your Smile, Feel the Difference). Standalone, noindex, not in the sitemap.
 */
const TITLE = "Custom Porcelain Veneers in McLean, VA | Ideal Dental Solutions";
const DESCRIPTION = "Porcelain veneers from Dr. Adili at Ideal Dental Solutions in McLean, near Tysons. See before and after photos, how it works, and call (703) 442-0442.";
const MAP_EMBED = "https://www.google.com/maps?q=Ideal+Dental+Solutions+8280+Greensboro+Drive+Unit+105+McLean+VA+22102&output=embed";

export const VENEERS_CSS = `
.v4top{background:#fef8f3}
.v4h{position:relative;background:#111;color:#fff;overflow:hidden;padding:40px 0 90px;clip-path:polygon(0 0,100% 0,100% 94%,96% 97%,92% 94%,88% 98%,83% 95%,78% 98%,72% 95%,66% 98%,60% 95%,54% 98%,48% 95%,42% 98%,36% 95%,30% 98%,24% 95%,18% 98%,12% 95%,6% 98%,0 95%)}
.v4h .w{display:grid;gap:24px;align-items:center}
.v4h h1{font-size:34px;line-height:1.12;font-weight:700;margin:0 0 20px}.v4h h1 em{font-style:normal;color:#ff7a1a}
.v4h .row{display:flex;flex-wrap:wrap;gap:12px}
.v4h .ph{border-radius:18px;overflow:hidden;max-width:460px;margin:0 auto}.v4h .ph img{display:block;width:100%;height:auto}
.v4s h2.t,.v4 h2.t{margin-bottom:8px}.eyebrow{display:block;color:#e06c33;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;margin-bottom:6px}
.nums{display:grid;gap:22px;margin-top:28px;text-align:left}.nums div{position:relative;padding-top:6px}.nums i{font-style:normal;display:block;font-size:46px;font-weight:700;color:#ff6310;line-height:1}
.nums b{display:block;font-size:20px;margin:6px 0}.nums span{color:#333;line-height:1.6}
.craft{display:grid;gap:24px;align-items:center;text-align:left}.craft img{display:block;width:100%;height:auto;border-radius:18px;aspect-ratio:4/3;object-fit:cover}
.craft .li{border-bottom:2px solid #f0d9bf;padding:14px 0}.craft .li b{display:block;font-size:19px;margin-bottom:4px}.craft .li span{color:#333;line-height:1.6}
.dr{display:grid;gap:22px;align-items:center;text-align:left}.dr img{display:block;width:100%;max-width:360px;height:auto;border-radius:18px;margin:0 auto}
.orange3{display:grid;gap:14px;margin-top:18px}.orange3 div{background:linear-gradient(135deg,#ff8a2a,#ff5a0a);color:#fff;border-radius:14px;padding:18px;font-weight:600;line-height:1.45}
.loc{display:grid;gap:22px;text-align:left}.loc iframe{width:100%;height:320px;border:0;border-radius:14px}
.loc table{width:100%;max-width:420px}.loc td{padding:3px 0}
@media(min-width:860px){.v4h{padding:60px 0 120px}.v4h .w{grid-template-columns:1.1fr .9fr}.v4h h1{font-size:50px}.nums{grid-template-columns:repeat(3,1fr)}.craft,.dr{grid-template-columns:1fr 1fr;gap:48px}.dr{grid-template-columns:.8fr 1.2fr}.orange3{grid-template-columns:repeat(3,1fr)}.loc{grid-template-columns:1.4fr 1fr}}
`;

export function veneersLandingHtml(origin: string): string {
  const open = (label: string, cls = "btn") => `<button type="button" class="${cls}" data-open>${label}</button>`;
  const dialog = emergencyLandingHtml(origin).match(/<dialog id="req"[\s\S]*?<\/dialog>/)?.[0] ?? "";
  const faq = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  const faqLd = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  return `<!DOCTYPE html><html lang="en-US"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(TITLE)}</title><meta name="description" content="${esc(DESCRIPTION)}"><meta name="robots" content="noindex,nofollow">
<link rel="icon" href="/favicon.ico"><link rel="preload" as="image" href="${U}2026/05/img-2364234.png.webp">
<style>${CSS}${VENEERS_CSS}</style></head><body>
<header class="top v4top"><div class="w"><img src="${U}2026/07/image__4_-removebg-preview-300x108.png.webp" width="150" height="54" alt="Ideal Dental Solutions"><div class="r"><a class="ph" href="${TEL}">${PHONE}</a><a class="btn" href="${TEL}">Call ${PHONE}</a></div></div></header>
<section class="v4h"><div class="w"><div><h1>Custom <em>Porcelain Veneers</em> for a Radiant Smile in <em>McLean, VA</em></h1>
<div class="row"><a class="btn" href="${TEL}">Call ${PHONE}</a>${open("Schedule a Consultation", "btn alt")}</div></div>
<div class="ph"><img src="${U}2026/05/img-2364234.png.webp" width="710" height="791" alt="Dr. Mehdi S. Adili, DDS, Prosthodontist at Ideal Dental Solutions"></div></div></section>
<section class="sec cream c"><div class="w ba"><span class="eyebrow">Before &amp; after gallery</span><h2 class="t">See the Smiles We've Transformed</h2>
<div class="track">${BA.map((p) => `<img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" width="540" height="540">`).join("")}</div>
<div class="nav"><button type="button" data-dir="-1" aria-label="Previous photos">&#8592;</button><button type="button" data-dir="1" aria-label="Next photos">&#8594;</button></div></div></section>
<section class="sec c"><div class="w"><span class="eyebrow">Process</span><h2 class="t">How it Works</h2><p class="lead">Three simple steps with Dr. Adili and the team.</p>
<div class="nums">${STEPS.map(([t, x], i) => `<div><i>0${i + 1}</i><b>${esc(t.replace(/^\d+\.\s*/, ""))}</b><span>${esc(x)}</span></div>`).join("")}</div></div></section>
<section class="sec cream"><div class="w craft"><img src="${CARDS[0].photo}" alt="${esc(CARDS[0].alt)}" loading="lazy"><div><h2 class="t" style="text-align:left">How We Craft Your Smile</h2>
${CARDS.map((c) => `<div class="li"><b>${esc(c.title)}</b><span>${esc(c.line)}</span></div>`).join("")}<p style="margin:22px 0 0">${open("Schedule a Consultation")}</p></div></div></section>
<section class="sec"><div class="w dr"><img src="${U}2026/05/img-2364234.png.webp" width="710" height="791" alt="Dr. Mehdi S. Adili, DDS, Prosthodontist" loading="lazy"><div><span class="eyebrow">Meet your dentist</span><h2 class="t" style="text-align:left">Dr. Mehdi S. Adili, DDS</h2>
<p style="margin:0 0 8px;font-weight:700">Prosthodontist at Ideal Dental Solutions</p><p style="margin:0">Dr. Adili, our principal dentist, received his DDS from Georgetown University and completed advanced training in TMJ disorders and restorative treatments. With over 20 years of clinical experience and a specialization in prosthodontics, he excels in transforming challenging cosmetic problems into beautiful smiles.</p>
<div class="orange3"><div>Specialization in prosthodontics</div><div>DDS from Georgetown University</div><div>Over 20 years of clinical experience</div></div></div></div></section>
<section class="sec cream c"><div class="w"><h2 class="t">See Why Northern Virginia Loves Us</h2><p class="stars" aria-label="5 stars">★★★★★</p><p class="lead">Real Google reviews from patients of Ideal Dental Solutions.</p>
<div class="rv">${REVIEWS.map((r) => `<figure><div class="stars" aria-label="5 stars">★★★★★</div><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.who)}<small>Google review</small></figcaption></figure>`).join("")}</div></div></section>
<section class="sec"><div class="w"><h2 class="t c">Convenient Location</h2><div class="loc"><iframe src="${MAP_EMBED}" title="Map of Ideal Dental Solutions" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><div>
<p style="margin:0 0 6px"><strong>Ideal Dental Solutions</strong></p><p style="margin:0 0 6px"><a href="${MAPS}" target="_blank" rel="noopener">${ADDRESS}</a></p><p style="margin:0 0 14px"><a href="${TEL}">${PHONE}</a></p>
<table>${HOURS.map(([a, h]) => `<tr><td>${esc(a)}</td><td>${esc(h)}</td></tr>`).join("")}</table><p class="row" style="margin:18px 0 0;display:flex;gap:12px;flex-wrap:wrap"><a class="btn" href="${TEL}">Call ${PHONE}</a>${open("Request an appointment", "btn line")}</p></div></div></div></section>
<section class="sec cream"><div class="w faq"><h2 class="t c">Frequently Asked Questions</h2>${faq}</div></section>
<footer class="foot"><div class="w"><strong>Ideal Dental Solutions</strong> · ${ADDRESS} · <a href="${TEL}">${PHONE}</a><br><a href="/">idealdentalsolutions.com</a></div></footer>
<div class="sticky"><a class="btn" href="${TEL}">Call ${PHONE}</a></div>
${dialog}
<script type="application/ld+json">${faqLd}</script>
<script async src="https://www.google.com/recaptcha/api.js"></script>
${SCRIPT}
</body></html>`;
}
