import { PHONE, TEL, ADDRESS, MAPS, U, HOURS, CARDS, BA, STEPS, REVIEWS, FAQ, CSS, SCRIPT, esc, emergencyLandingHtml } from "./landing-emergency.ts";
import { EMERGENCY } from "./emergency-words.ts";

/**
 * Landing page version 4 for the Google Ads veneers campaign (Kia, Dec 21; TTR-4679): laid out like the campaign page the client likes
 * (start.idealdentalsolutions.com, from Kia's screenshot): dark hero with the doctor, before and after photos, how it works, how we craft, the doctor,
 * Google reviews, location with map and hours, questions. Our own design and code, not a copy of that page's files.
 * Words only from what the practice has approved (home page text, Dr. Adili's bio word for word, footer hours, real Google reviews, the four questions).
 * Left out on purpose until the practice confirms them (brain rules, Dec 2026): the reference's "50+ years", "#1 choice", clinical claims about veneers
 * (stain resistance, minimal tooth alteration, how long they last), financing and "special offer", its own phone number, and its three process steps beyond the
 * site's own (Book Your Consultation, Transform Your Smile, Feel the Difference). Standalone, noindex, not in the sitemap.
 */
export type VeneersVariant = { title: string; description: string; h1: string; sub?: string; steps?: [string, string][];
  /** When to go to an emergency room instead: under the headline, and with the answer to "What should I do first?" */
  emergency?: string };
/** The three campaign versions of this layout (Kia, Dec 21: "make it for our campaign, emergency dentist and general dentist one"). */
export const VENEERS_VARIANT: VeneersVariant = { title: "Custom Porcelain Veneers in McLean, VA | Ideal Dental Solutions",
  description: "Porcelain veneers from Dr. Adili at Ideal Dental Solutions in McLean, near Tysons. See before and after photos, how it works, and call (703) 442-0442.",
  h1: "Custom <em>Porcelain Veneers</em> for a Radiant Smile in <em>McLean, VA</em>" };
/** Emergency dentist: the steps are the practice's own wording from the first landing page (call, tell us what is going on, we tell you the next step). No same-day, 24/7 or walk-in wording. */
export const EMERGENCY_VARIANT: VeneersVariant = { title: "Emergency Dentist in McLean, VA | Ideal Dental Solutions",
  description: "Need an emergency dentist in McLean or Tysons? Call Ideal Dental Solutions at (703) 442-0442 and tell us what is going on, or request an appointment online.",
  h1: "Need an <em>Emergency Dentist</em> in <em>McLean, VA</em>?", sub: "Call (703) 442-0442 and tell us what is going on. Our McLean office is near Tysons.",
  steps: [["1. Call us", "Call (703) 442-0442 and tell us what is going on. Or ask for an appointment online."], ["2. Tell us what is going on", "Tooth pain, a broken tooth or another dental problem: tell us in your own words."], ["3. We tell you the next step", "We will tell you the next step."]],
  emergency: EMERGENCY };
export const GENERAL_VARIANT: VeneersVariant = { title: "General Dentist in McLean, VA | Ideal Dental Solutions",
  description: "Looking for a general dentist in McLean or Tysons? Ideal Dental Solutions, Dr. Adili and the team. Call (703) 442-0442 or request an appointment online.",
  h1: "<em>General Dentistry</em> for You and Your Family in <em>McLean, VA</em>", sub: "Dr. Adili and the team at Ideal Dental Solutions are here to give you a smile you're genuinely proud of, done right the first time." };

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

.ba3{position:relative}.ba3 .track{display:flex;align-items:flex-start;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin-top:22px}.ba3 .track::-webkit-scrollbar{display:none}
.ba3 .track img{flex:0 0 min(86%,420px);width:min(86%,420px);height:auto;aspect-ratio:1/1;object-fit:cover;border-radius:14px;scroll-snap-align:start}
.ba3 .nav{position:absolute;left:0;right:0;top:55%;display:flex;justify-content:space-between;padding:0 28px;pointer-events:none;margin:0}.ba3 .nav button{pointer-events:auto;width:44px;height:44px;border:0;background:none;color:#fff;font-size:44px;line-height:1;cursor:pointer;text-shadow:0 1px 8px rgba(0,0,0,.6)}
@media(min-width:860px){.ba3 .track img{flex:0 0 calc(33.333% - 11px);width:calc(33.333% - 11px)}}

.v4vid{position:relative;border-radius:18px;overflow:hidden;max-width:560px;margin:0 auto;aspect-ratio:4/3;background:#222 url(${U}2026/07/treatment-room-web.jpg.webp) center/cover no-repeat;box-shadow:0 12px 40px rgba(0,0,0,.5);width:100%}
.v4vid video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
.tour{display:grid;gap:14px;margin-top:24px}.tour figure{margin:0;text-align:left}.tour img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:16px}.tour figcaption{margin-top:8px;font-weight:600;color:#1a1a1a}
@media(min-width:860px){.tour{grid-template-columns:repeat(3,1fr);gap:18px}}

.slides{position:relative;overflow:hidden;height:min(70vh,640px);min-height:380px;background:#222}.slides .strack{display:flex;height:100%;transition:transform .5s ease}.slides .slide{flex:0 0 100%;height:100%}.slides .slide img{display:block;width:100%;height:100%;object-fit:cover}
.slides .sover{position:absolute;left:0;right:0;bottom:0;padding:70px 0 34px;background:linear-gradient(to top,rgba(20,14,18,.78),rgba(20,14,18,0));color:#fff;text-align:left}.slides .sover h2{font-size:28px;line-height:1.15;margin:0 0 10px;font-weight:600}.slides .sover p{margin:0 0 18px;max-width:640px;font-size:17px;line-height:1.55}
@media(min-width:860px){.slides .sover h2{font-size:38px}}

.gr{background:#fff3ec;border-radius:28px;padding:22px 16px;max-width:1180px;margin:0 auto}
.gr .hd{background:#fff;border-radius:20px;padding:16px 20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;text-align:left}
.gr .gl{font:700 24px/1 Arial,sans-serif;letter-spacing:-.5px}.gr .gl span:nth-child(1){color:#4285f4}.gr .gl span:nth-child(2){color:#ea4335}.gr .gl span:nth-child(3){color:#fbbc04}.gr .gl span:nth-child(4){color:#4285f4}.gr .gl span:nth-child(5){color:#34a853}.gr .gl span:nth-child(6){color:#ea4335}
.gr .gl small{font:700 18px Georgia,serif;color:#111;letter-spacing:0;margin-left:6px}.gr .sub{color:#555;font-size:14px;margin-top:6px}.gr .st5{color:#fbbc04;letter-spacing:2px;font-size:20px}
.gr .btn{padding:11px 20px;font-size:15px;min-height:44px}
.gr .wrap{position:relative;margin-top:16px}.gr .track{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:2px 2px 8px;text-align:left}.gr .track::-webkit-scrollbar{display:none}
.gr figure{margin:0;flex:0 0 min(300px,84%);scroll-snap-align:start;background:#fff;border-radius:20px;padding:18px;display:flex;flex-direction:column}
.gr .top2{display:flex;align-items:center;gap:10px;margin-bottom:8px}.gr .av{width:40px;height:40px;border-radius:50%;color:#fff;font:600 18px/40px Arial,sans-serif;text-align:center;flex:none}
.gr .nm{font:700 15px Georgia,serif;color:#111}.gr .nm small{display:block;font:400 12px Arial,sans-serif;color:#777;margin-top:2px}
.gr blockquote{margin:6px 0 0;font:400 14.5px/1.55 Georgia,serif;color:#333;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.gr figure.open blockquote{display:block}.gr .more{align-self:flex-start;margin-top:6px;border:0;background:none;color:#777;font:400 13px Georgia,serif;cursor:pointer;padding:0}
.gr .arr{position:absolute;top:44%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;border:0;background:#8a8a8a;color:#fff;font-size:20px;cursor:pointer;display:none;z-index:2}.gr .arr.r{right:-30px}.gr .arr.l{left:-30px}
@media(min-width:860px){.gr{padding:34px 28px}.gr .arr{display:block}.gr figure{flex:0 0 calc(25% - 11px)}}
`;

export type VeneersLook = "dark" | "light" | "photo";

const DARK_BG_CSS = `
.v4h.bgv{padding:70px 0 120px;min-height:520px;display:flex;align-items:center}.v4h.bgv .w{width:100%}
.v4h.bgv .v4vid{position:absolute;inset:0;z-index:0;max-width:none;width:100%;height:100%;aspect-ratio:auto;border-radius:0;box-shadow:none;margin:0}
.v4h.bgv .v4vid::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,8,10,.82),rgba(10,8,10,.45))}
.v4h.bgv .w>div:first-child{position:relative;z-index:2}
@media(min-width:860px){.v4h.bgv h1{font-size:46px}}
`;

const LOOK_CSS = `
.lite .v4h{background:#fef8f3;color:#1a1a1a;clip-path:none;padding:44px 0 50px}.lite .v4h .sub{color:#444!important}.lite .v4h .btn.alt{background:#fff;color:#1a1a1a;border:2px solid #1a1a1a}
.lite .v4vid{box-shadow:0 12px 40px rgba(0,0,0,.18)}
.phero{position:relative;overflow:hidden;color:#fff;background:#222;height:min(86vh,720px);min-height:520px}.phero .strack{display:flex;height:100%;transition:transform .5s ease}.phero .slide{flex:0 0 100%;height:100%}.phero .slide img{display:block;width:100%;height:100%;object-fit:cover}
.phero .ov{position:absolute;inset:0;background:linear-gradient(to top,rgba(15,10,12,.82),rgba(15,10,12,.35));display:flex;align-items:flex-end}.phero .ov .w{padding-bottom:54px}.phero h1{font-size:34px;line-height:1.12;font-weight:700;margin:0 0 16px;max-width:760px}.phero h1 em{font-style:normal;color:#ff7a1a}.phero .row{display:flex;flex-wrap:wrap;gap:12px;margin-top:6px}
.phero.grow{height:auto;min-height:max(520px,min(86vh,720px))}.phero.grow .strack{position:absolute;inset:0;width:100%}.phero.grow .ov{position:relative;min-height:inherit}.phero.grow .ov .w{padding-top:28px}
@media(min-width:860px){.phero h1{font-size:50px}}
`;

const emergencyNote = (v: VeneersVariant) => (v.emergency ? `<p style="font-size:16px;line-height:1.5;margin:0 0 20px;max-width:560px">${esc(v.emergency)}</p>` : "");

function section(html: string, startMarker: string): { start: number; end: number } {
  const start = html.indexOf(startMarker);
  const end = start < 0 ? -1 : html.indexOf("</section>", start) + "</section>".length;
  return { start, end };
}

/** Rearranges the finished v4 page into another look: the same words, photos and form. */
function applyLook(html: string, look: VeneersLook, v: VeneersVariant, open: (l: string, c?: string) => string): string {
  if (look === "dark") {
    // The video plays as the hero background, full width, under a dark layer so the words stay easy to read (Kia, Dec 22).
    return html.replace("</style>", `${DARK_BG_CSS}</style>`).replace('<section class="v4h">', '<section class="v4h bgv">');
  }
  let out = html.replace("</style>", `${LOOK_CSS}</style>`);
  const hero = section(out, '<section class="v4h">');
  const rev = section(out, '<section class="sec c"><div class="w"><h2 class="t" style="font-size:34px">See Why');
  const ba = section(out, '<section class="sec c"><div class="w ba ba3">');
  if (hero.start < 0 || rev.start < 0 || ba.start < 0) return html;
  const revHtml = out.slice(rev.start, rev.end);
  out = out.slice(0, rev.start) + out.slice(rev.end);
  const insertAt = section(out, '<section class="sec c"><div class="w ba ba3">').start;
  out = out.slice(0, insertAt) + revHtml + "\n" + out.slice(insertAt);
  if (look === "light") {
    // On the bright look the right side is a photo of the office that slides to the next one every second (Kia, Dec 22).
    const pics = ["office-lobby-web", "treatment-room-web", "office-interior-web", "A7402212-web", "Edited385-web-1"];
    const alts = ["The reception area", "A treatment room", "The office interior", "Inside the office", "The Ideal Dental Solutions team"];
    const rail = `<div class="v4vid v4pics" id="v4pics" role="img" aria-label="Photos of Ideal Dental Solutions in McLean"><div class="ptrack">${pics.map((n, i) => `<img src="${U}2026/07/${n}.jpg.webp" width="1200" height="900" alt="${alts[i]} at Ideal Dental Solutions in McLean"${i ? ' loading="lazy"' : ""}>`).join("")}</div></div>`;
    out = out.replace(/<div class="v4vid" id="v4vid"[\s\S]*?<\/video><\/div>/, rail);
    out = out.replace("</style>", ".v4pics{overflow:hidden}.v4pics .ptrack{display:flex;height:100%;transition:transform .45s ease}.v4pics img{flex:0 0 100%;width:100%;height:100%;object-fit:cover;display:block}</style>");
    out = out.replace("</body>", '<script>(function(){var s=document.getElementById("v4pics");if(!s)return;var t=s.firstChild,n=t.children.length,i=0;if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;setInterval(function(){i=(i+1)%n;t.style.transform="translateX(-"+(i*100)+"%)"},2000)})();</script></body>');
    out = out.replace("<body>", '<body class="lite">').replace(/<p style="font-size:19px;margin:0 0 20px;color:#ddd;max-width:520px">/, '<p class="sub" style="font-size:19px;margin:0 0 20px;max-width:520px">');
    return out;
  }
  // "photo": the sliding office photos become the top of the page with the headline over them.
  const slides = section(out, '<section class="slides"');
  const slidesHtml = out.slice(slides.start, slides.end);
  const track = slidesHtml.match(/<div class="strack">[\s\S]*?<\/div><\/div>(?=\s*<div class="sover">)/)?.[0] ?? "";
  if (!track) return html;
  const sub = v.sub ? `<p style="font-size:19px;margin:0 0 18px;max-width:560px">${esc(v.sub)}</p>` : "";
  // With the emergency words the photo grows with its text ("grow"), so a narrow phone never cuts the headline.
  const newHero = `<section class="phero${v.emergency ? " grow" : ""}" id="slides" aria-label="Photos of our McLean office">${track}<div class="ov"><div class="w"><h1>${v.h1}</h1>${sub}${emergencyNote(v)}<div class="row"><a class="btn" href="${TEL}">Call ${PHONE}</a>${open("Schedule a Consultation", "btn alt")}</div></div></div></section>`;
  const h2 = section(out, '<section class="v4h">');
  out = out.slice(0, h2.start) + newHero + out.slice(h2.end);
  const s2 = section(out, '<section class="slides"');
  out = out.slice(0, s2.start) + out.slice(s2.end);
  return out;
}

export function veneersLandingHtml(origin: string, v: VeneersVariant = VENEERS_VARIANT, look: VeneersLook = "dark"): string {
  return applyLook(buildVeneers(origin, v), look, v, (l, c = "btn") => `<button type="button" class="${c}" data-open>${l}</button>`);
}

function buildVeneers(origin: string, v: VeneersVariant): string {
  const TITLE = v.title, DESCRIPTION = v.description, steps = v.steps ?? STEPS;
  const questions = FAQ.map(([q, a]) => [q, v.emergency && q === "What should I do first?" ? `${a} ${v.emergency}` : a]);
  const open = (label: string, cls = "btn") => `<button type="button" class="${cls}" data-open>${label}</button>`;
  const dialog = emergencyLandingHtml(origin).match(/<dialog id="req"[\s\S]*?<\/dialog>/)?.[0] ?? "";
  const faq = questions.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  const faqLd = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: questions.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  return `<!DOCTYPE html><html lang="en-US"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(TITLE)}</title><meta name="description" content="${esc(DESCRIPTION)}"><meta name="robots" content="noindex,nofollow">
<link rel="icon" href="/favicon.ico"><link rel="preload" as="image" href="${U}2026/07/treatment-room-web.jpg.webp">
<style>${CSS}${VENEERS_CSS}</style></head><body>
<header class="top v4top"><div class="w"><img src="${U}2026/07/image__4_-removebg-preview-300x108.png.webp" width="150" height="54" alt="Ideal Dental Solutions"><div class="r"><a class="ph" href="${TEL}">${PHONE}</a><a class="btn" href="${TEL}">Call ${PHONE}</a></div></div></header>
<section class="v4h"><div class="w"><div><h1>${v.h1}</h1>${v.sub ? `<p style="font-size:19px;margin:0 0 20px;color:#ddd;max-width:520px">${esc(v.sub)}</p>` : ""}${emergencyNote(v)}
<div class="row"><a class="btn" href="${TEL}">Call ${PHONE}</a>${open("Schedule a Consultation", "btn alt")}</div></div>
<div class="v4vid" id="v4vid" role="img" aria-label="A look inside Ideal Dental Solutions"><video autoplay muted loop playsinline preload="metadata" poster="/videos/ideal-dental-locations-poster.webp" aria-hidden="true" tabindex="-1"><source src="/videos/ideal-dental-locations.mp4" type="video/mp4"></video></div></div></div></section>
<section class="sec c"><div class="w ba ba3"><h2 class="t">Before and After Photos</h2><p class="lead">Dr. Adili and the team at Ideal Dental Solutions are here to give you a smile you're genuinely proud of, done right the first time.</p>
<div class="track">${BA.map((p) => `<img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" width="540" height="540">`).join("")}</div>
<div class="nav"><button type="button" data-dir="-1" aria-label="Previous photos">&#8249;</button><button type="button" data-dir="1" aria-label="Next photos">&#8250;</button></div></div></section>
<section class="slides" id="slides" aria-label="Photos of our McLean office"><div class="strack">${["office-lobby-web","office-interior-web","treatment-room-web","A7402212-web"].map((n, i) => `<div class="slide"><img src="${U}2026/07/${n}.jpg.webp" width="1600" height="1067" alt="${["The reception area","The office interior","A treatment room","Inside the Ideal Dental Solutions office"][i]} at Ideal Dental Solutions in McLean"${i ? ' loading="lazy"' : ""}></div>`).join("")}</div>
<div class="sover"><div class="w"><h2>Revolutionizing Modern Dentistry</h2><p>Our mission is to enhance the oral health and well-being of our community through comprehensive, compassionate, and cutting-edge dental services.</p>${open("Schedule a Consultation", "btn")}</div></div></section>
<section class="sec cream c"><div class="w"><span class="eyebrow">Process</span><h2 class="t">How it Works</h2><p class="lead">Three simple steps with Dr. Adili and the team.</p>
<div class="nums">${steps.map(([t, x], i) => `<div><i>0${i + 1}</i><b>${esc(t.replace(/^\d+\.\s*/, ""))}</b><span>${esc(x)}</span></div>`).join("")}</div></div></section>
<section class="sec cream"><div class="w craft"><img src="${CARDS[0].photo}" alt="${esc(CARDS[0].alt)}" loading="lazy"><div><h2 class="t" style="text-align:left">How We Craft Your Smile</h2>
${CARDS.map((c) => `<div class="li"><b>${esc(c.title)}</b><span>${esc(c.line)}</span></div>`).join("")}<p style="margin:22px 0 0">${open("Schedule a Consultation")}</p></div></div></section>
<section class="sec"><div class="w dr"><img src="${U}2026/05/img-2364234.png.webp" width="710" height="791" alt="Dr. Mehdi S. Adili, DDS, Prosthodontist" loading="lazy"><div><span class="eyebrow">Meet your dentist</span><h2 class="t" style="text-align:left">Dr. Mehdi S. Adili, DDS</h2>
<p style="margin:0 0 8px;font-weight:700">Prosthodontist at Ideal Dental Solutions</p><p style="margin:0">Dr. Adili, our principal dentist, received his DDS from Georgetown University and completed advanced training in TMJ disorders and restorative treatments. With over 20 years of clinical experience and a specialization in prosthodontics, he excels in transforming challenging cosmetic problems into beautiful smiles.</p>
<div class="orange3"><div>Specialization in prosthodontics</div><div>DDS from Georgetown University</div><div>Over 20 years of clinical experience</div></div></div></div></section>
<section class="sec c"><div class="w"><h2 class="t" style="font-size:34px">See Why Northern Virginia Loves Us</h2><div class="gr"><div class="hd"><div><div class="gl" aria-label="Google"><span>G</span><span>o</span><span>o</span><span>g</span><span>l</span><span>e</span><small>Reviews</small></div><div class="sub"><span class="st5" aria-hidden="true">★★★★★</span> Real reviews from patients</div></div><a class="btn" href="${MAPS}" target="_blank" rel="noopener">See us on Google</a></div>
<div class="wrap"><button class="arr l" type="button" aria-label="Previous reviews">&#8249;</button><div class="track">${REVIEWS.map((r, i) => `<figure><div class="top2"><div class="av" style="background:${["#8d6e63","#5c6bc0","#26a69a","#7e57c2","#ef6c00","#42a5f5"][i % 6]}">${esc(r.who.charAt(0))}</div><div class="nm">${esc(r.who)}<small>Google review</small></div></div><div class="st5" aria-label="5 stars">★★★★★</div><blockquote>${esc(r.text)}</blockquote><button class="more" type="button">Read more</button></figure>`).join("")}</div><button class="arr r" type="button" aria-label="Next reviews">&#8250;</button></div></div></div></section>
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
<script>(function(){var s=document.getElementById("slides");if(!s)return;var t=s.querySelector(".strack"),n=t.children.length,i=0;if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;setInterval(function(){i=(i+1)%n;t.style.transform="translateX(-"+(i*100)+"%)"},3500)})();</script>
<script>(function(){var g=document.querySelector(".gr");if(!g)return;var t=g.querySelector(".track");g.querySelectorAll(".arr").forEach(function(b){b.addEventListener("click",function(){t.scrollBy({left:(b.classList.contains("r")?1:-1)*t.clientWidth*.8,behavior:"smooth"})})});g.querySelectorAll("figure").forEach(function(f){var q=f.querySelector("blockquote"),m=f.querySelector(".more");if(q.scrollHeight<=q.clientHeight+2){m.style.display="none";return}m.addEventListener("click",function(){var o=f.classList.toggle("open");m.textContent=o?"Show less":"Read more"})})})();</script>
</body></html>`;
}
