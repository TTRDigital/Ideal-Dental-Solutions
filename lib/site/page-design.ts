/**
 * Design for pages that were plain text (Dr. Adili's profile) and a photo section for the town pages
 * (TTR-4646 follow-up, Dec 17). The page's own approved wording is kept word for word: the profile page's
 * paragraphs are moved into the new layout, the town pages get extra sections after their own content.
 * Only photos already in the site's media library; before and after photos are the ones the site already shows.
 */

const U = "/wp-content/uploads/";
const PHONE = "(703) 442-0442";
const TEL = "tel:+17034420442";
const BOOK = "/appointment/";
const DOC_PHOTO = `${U}2026/05/img-2364234-269x300.png.webp`;
const MAPS = "https://www.google.com/maps/search/?api=1&query=Ideal+Dental+Solutions+8280+Greensboro+Drive+Unit+105+McLean+VA+22102";

const ba = (n: number) => ({ src: `${U}2026/07/ba-${n}.png.webp`, alt: `Before and after photo of a patient's smile, case ${n}` });
const TOWN_CASES: Record<string, number[]> = {
  "/locations/tysons/": [21, 20, 19, 18, 17, 16],
  "/locations/vienna/": [15, 13, 12, 11, 21, 20],
  "/locations/falls-church/": [19, 18, 17, 16, 15, 13],
  "/locations/great-falls/": [12, 11, 21, 19, 17, 15],
  "/locations/potomac/": [20, 18, 16, 13, 11, 12],
};
const PROFILE_CASES = [21, 20, 19, 18, 17, 16, 15, 13];

const CSS = `<style id="ttr-pd">
.pd{--p:#f26b21;--ink:#1d1d1f;--mut:#5b5b62;--bg:#faf8f3;font-family:Inter,system-ui,sans-serif;color:var(--ink);line-height:1.6}
.pd *{box-sizing:border-box}.pd img{max-width:100%;height:auto;display:block}
.pd-w{max-width:1120px;margin:0 auto;padding:0 20px}
.pd h2{font-size:clamp(24px,3.2vw,34px);line-height:1.2;margin:0 0 10px;text-align:center}
.pd-sec{padding:56px 0}.pd-alt{background:var(--bg)}
.pd-sub{text-align:center;color:var(--mut);max-width:640px;margin:0 auto 28px}
.pd-hero{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:40px;align-items:center;padding:48px 0}
.pd-hero img{border-radius:18px;width:100%;box-shadow:0 12px 36px rgba(0,0,0,.14);background:#eee}
.pd-tag{display:inline-block;background:#fff1e8;color:#b8470f;font-weight:600;font-size:13px;border-radius:99px;padding:4px 12px;margin-bottom:10px}
.pd-hero h1{font-size:clamp(28px,4.4vw,44px);line-height:1.15;margin:0 0 14px}
.pd-text p{margin:0 0 12px}
.pd-btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.pd-btn{display:inline-block;border-radius:99px;padding:12px 22px;font-weight:600;text-decoration:none;border:2px solid var(--p);background:var(--p);color:#fff}
.pd-btn.o{background:#fff;color:var(--p)}
.pd-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.pd-fact{background:#fff;border:1px solid #eee;border-radius:14px;padding:18px;text-align:center;font-weight:600}
.pd-car{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px}
.pd-car figure{margin:0;flex:0 0 min(420px,82%);scroll-snap-align:start}
.pd-car img{border-radius:14px;width:100%;aspect-ratio:1/1;object-fit:cover}
.pd-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.pd-grid img{border-radius:14px;width:100%;aspect-ratio:1/1;object-fit:cover}
.pd-cta{background:#1d1d1f;color:#fff;text-align:center;padding:48px 20px;border-radius:20px}
.pd-cta h2{color:#fff}.pd-cta p{margin:0 0 6px;color:#ddd}
.pd-cta .pd-btn.o{background:transparent;color:#fff;border-color:#fff}
.pd-note{text-align:center;color:var(--mut);font-size:13px;margin-top:10px}
@media(max-width:760px){.pd-hero{grid-template-columns:1fr;gap:20px;padding:28px 0}.pd-hero img{max-width:260px}.pd-facts{grid-template-columns:1fr}.pd-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pd-sec{padding:36px 0}}
</style>`;

const btns = `<div class="pd-btns"><a class="pd-btn" href="${TEL}">Call ${PHONE}</a><a class="pd-btn o" href="${BOOK}">Request an appointment</a></div>`;

function carousel(nums: number[]) {
  return `<div class="pd-car">${nums.map((n) => { const p = ba(n); return `<figure><img src="${p.src}" alt="${p.alt}" loading="lazy" width="800" height="800"></figure>`; }).join("")}</div>`;
}

const cta = (line: string) =>
  `<section class="pd-sec"><div class="pd-w"><div class="pd-cta"><h2>${line}</h2><p>8280 Greensboro Drive, Unit 105, McLean, VA 22102</p><p><a style="color:#fff" href="${MAPS}">Get directions</a></p>${btns.replace('class="pd-btns"', 'class="pd-btns" style="justify-content:center"')}</div></div></section>`;

const ENTRY = /(<div class="entry-content[^"]*">)([\s\S]*?)(\n\s*<\/div>\s*\n\s*(?:\n\s*)*<\/article>)/;

function profile(html: string): string {
  const m = html.match(ENTRY);
  if (!m) return html;
  const inner = m[2];
  const ld = inner.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/)?.[0] ?? "";
  const h1 = inner.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "Dr. Mehdi S. Adili, DDS, Prosthodontist";
  const paras = [...inner.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((x) => x[1]);
  if (paras.length < 3) return html;
  const body = paras.map((p) => `<p>${p}</p>`).join("");
  const out = `${ld}${CSS}<div class="pd">
<section class="pd-w pd-hero"><img src="${DOC_PHOTO}" width="269" height="300" alt="Dr. Mehdi S. Adili, DDS, prosthodontist at Ideal Dental Solutions"><div class="pd-text"><span class="pd-tag">Prosthodontist · McLean, VA</span><h1>${h1}</h1>${body}${btns}</div></section>
<section class="pd-sec pd-alt"><div class="pd-w"><h2>At a glance</h2><div class="pd-facts"><div class="pd-fact">DDS, Georgetown University</div><div class="pd-fact">Specialty training in Prosthodontics, Virginia Commonwealth University</div><div class="pd-fact">English and Farsi spoken</div></div></div></section>
<section class="pd-sec"><div class="pd-w"><h2>Before and after photos</h2><p class="pd-sub">Smiles from Ideal Dental Solutions. Every patient is different, and results vary.</p>${carousel(PROFILE_CASES)}<p class="pd-note"><a href="/before-after/">See more before and after photos</a></p></div></section>
${cta("Ready to meet Dr. Adili?")}
</div>`;
  return html.replace(ENTRY, (_s, a, _b, c) => `${a}${out}${c}`);
}

function town(html: string, path: string): string {
  const nums = TOWN_CASES[path];
  const m = html.match(ENTRY);
  if (!nums || !m) return html;
  const add = `${CSS}<div class="pd">
<section class="pd-sec pd-alt"><div class="pd-w"><h2>Before and after photos</h2><p class="pd-sub">Smiles from patients at our McLean office. Every patient is different, and results vary.</p><div class="pd-grid">${nums.map((n) => { const p = ba(n); return `<img src="${p.src}" alt="${p.alt}" loading="lazy" width="600" height="600">`; }).join("")}</div><p class="pd-note"><a href="/before-after/">See more before and after photos</a></p></div></section>
<section class="pd-sec"><div class="pd-w"><div class="pd-hero" style="padding:0"><img src="${DOC_PHOTO}" width="269" height="300" alt="Dr. Mehdi S. Adili, DDS"><div class="pd-text"><span class="pd-tag">Your dentist</span><h2 style="text-align:left">Dr. Mehdi S. Adili, DDS</h2><p>Dr. Adili, our principal dentist, received his DDS from Georgetown University and completed advanced training in TMJ disorders and restorative treatments. With over 20 years of clinical experience and a specialization in prosthodontics, he excels in transforming challenging cosmetic problems into beautiful smiles.</p><div class="pd-btns"><a class="pd-btn o" href="/dr-mehdi-adili/">Meet Dr. Adili</a></div></div></div></div></section>
${cta("Visit Ideal Dental Solutions in McLean")}
</div>`;
  return html.replace(ENTRY, (_s, a, b, c) => `${a}${b}${add}${c}`);
}

export function designPlainPages(html: string, path: string): string {
  if (html.includes('id="ttr-pd"')) return html;
  if (path === "/dr-mehdi-adili/") return profile(html);
  if (TOWN_CASES[path]) return town(html, path);
  return html;
}
