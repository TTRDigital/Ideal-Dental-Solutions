import { escapeAttr, escapeHtml } from "../render/html.ts";
import {
  clean,
  faqItems,
  isFaq,
  isHeading,
  join,
  MINUS,
  outline,
  parts,
  PLUS,
  plainText,
  type Block,
  type PageInfo,
  type Part,
  type Section,
} from "./ttr-design.ts";
import { PhotoPicker, type Photo } from "./ttr-photos.ts";
import { REVIEWS } from "./landing-emergency.ts";

/**
 * The content page template for new pages TTR OS writes (TTR-3659, Kia Dec 7: every engine page still looked bad;
 * fix it at the template). Built to match the site's own designed service pages:
 *
 * - a hero on one of the practice's own photos (the office, the treatment rooms), the H1, and the two booking
 *   actions the whole site uses: Schedule Appointment (/appointment/, the site's booking form) and (703) 442-0442;
 * - the practice's principal dentist, Dr. Mehdi S. Adili, DDS, with his About Us photo and a link to his profile;
 * - the writer's sections with clear headings and photos from the site's media library (lib/site/ttr-photos.ts);
 * - the FAQ as the site's accordion (FAQPage data comes from lib/site/seo-pass.ts);
 * - three related service pages with their photos;
 * - a closing booking band with the address and opening hours from the footer.
 *
 * Kia, Dec 7: no new design. The page uses the same layout and styling as the site's live service pages
 * (/services/dental-implants-dentistry/ is the model): the photo hero with the white title and subtitle, cream
 * (#fafaf4) and dark (#1a1a1a) bands in the boxed column, 24px/600 Urbanist headings (upper case on dark bands),
 * 16px body text, square photos beside the text, the line-icon cards, the centred FAQ, and the home page's
 * photo band with the white outline buttons. Every page is marked data-ttr-design="ideal-v2".
 *
 * The writer's words are printed unchanged and in order. The words added are the site's own: the button label,
 * phone, address, hours, the dentist's name and title (About Us), and service page titles.
 */

const PHONE = "(703) 442-0442";
const TEL = "tel:+17034420442";
const BOOK = "/appointment/";
const ADDRESS = "8280 Greensboro Drive, Unit 105, McLean, VA 22102";
const MAPS = "https://www.google.com/maps/search/?api=1&query=Ideal+Dental+Solutions+8280+Greensboro+Drive+Unit+105+McLean+VA+22102";
const HOURS: [string, string][] = [
  ["Monday–Thursday", "9am – 5pm"],
  ["Friday", "8:30am – 3pm"],
  ["Every other Saturday", "8am – 2pm"],
  ["Sunday", "Closed"],
];

const U = "/wp-content/uploads/";

/** Dr. Adili as About Us shows him (photo and wording), and his profile page. */
const DENTIST = {
  name: "Dr. Mehdi S. Adili, DDS",
  // His profile page's title and the About Us bio, word for word (the brain: approved wording only).
  role: "Prosthodontist at Ideal Dental Solutions",
  bio: "Dr. Adili, our principal dentist, received his DDS from Georgetown University and completed advanced training in TMJ disorders and restorative treatments. With over 20 years of clinical experience and a specialization in prosthodontics, he excels in transforming challenging cosmetic problems into beautiful smiles.",
  href: "/dr-mehdi-adili/",
  photo: `${U}2026/05/img-2364234-269x300.png.webp`,
  width: 269,
  height: 300,
};

/** Trust: Dr. Adili's credentials as About Us states them, and the town pages the site already has (one office, in McLean). */
const CREDENTIALS = ["DDS, Georgetown University", "Over 20 years of clinical experience", "Specialization in prosthodontics"];
const AREAS: [string, string][] = [
  ["Tysons", "/locations/tysons/"],
  ["Vienna", "/locations/vienna/"],
  ["Falls Church", "/locations/falls-church/"],
  ["Great Falls", "/locations/great-falls/"],
  ["Potomac", "/locations/potomac/"],
];
const SITE = "https://idealdentalsolutions.com";

/** The hero: the practice's own treatment room, with the view over Tysons. */
const HERO = { src: `${U}2026/07/treatment-room-web.jpg`, width: 2000, height: 1725, alt: "A treatment room with a view over Tysons at Ideal Dental Solutions", position: "center 55%" };

/** The site's service pages, for "Related services". Photos are the ones those pages show. */
type Service = { title: string; path: string; group: string; words: string[]; photo: string };
const SERVICES: Service[] = [
  { title: "Dental Implants", path: "/services/dental-implants-dentistry/", group: "Dental Implants Dentistry", words: ["implant", "implants", "missing", "replace", "gap", "tooth replacement"], photo: `${U}2026/06/idealdentalsolutions-image-9-1024x682-1.webp` },
  { title: "Single Tooth Implants", path: "/services/dental-implants-dentistry/single-tooth-implants/", group: "Dental Implants Dentistry", words: ["implant", "single", "one tooth", "missing", "extraction", "gap", "replace"], photo: `${U}2026/06/2-1-1024x1024-1.webp` },
  { title: "Full Arch Implants", path: "/services/dental-implants-dentistry/full-arch-implants/", group: "Dental Implants Dentistry", words: ["full arch", "all on", "denture", "dentures", "implants", "missing teeth"], photo: `${U}2026/05/f882c745-32bf-499e-b44d-ee6f186e85ab.png` },
  { title: "Dentures", path: "/services/restorative-dentistry/dentures/", group: "Restorative Dentistry", words: ["denture", "dentures", "same day", "partial", "missing teeth", "replace"], photo: `${U}2026/06/idealdentalsolutions-image-8-1024x682-1.webp` },
  { title: "Tooth Extractions", path: "/services/restorative-dentistry/tooth-extractions/", group: "Restorative Dentistry", words: ["extraction", "extractions", "pulled", "removed", "wisdom"], photo: `${U}2026/06/tooth-extrach-image-1024x1024-1.webp` },
  { title: "Dental Bridges", path: "/services/restorative-dentistry/dental-bridges/", group: "Restorative Dentistry", words: ["bridge", "bridges", "gap", "missing", "replace"], photo: `${U}2026/06/4-1-1024x1024-1.webp` },
  { title: "Root Canal Therapy", path: "/services/restorative-dentistry/root-canal-therapy/", group: "Restorative Dentistry", words: ["root canal", "infection", "pain", "save the tooth"], photo: `${U}2026/06/1-1-1024x1024-1.webp` },
  { title: "Dental Checkups & Exams", path: "/services/preventive-dentistry/checkups-exams/", group: "Preventive Dentistry", words: ["checkup", "checkups", "exam", "exams", "x-ray", "x-rays", "examination", "routine"], photo: `${U}2026/06/11-1024x1024-1.webp` },
  { title: "Teeth Cleaning", path: "/services/preventive-dentistry/teeth-cleaning/", group: "Preventive Dentistry", words: ["cleaning", "cleanings", "hygiene", "hygienist", "plaque", "tartar", "checkup"], photo: `${U}2026/06/dental-image-1024x1024-1.webp` },
  { title: "Dental Sealants", path: "/services/preventive-dentistry/dental-sealants/", group: "Preventive Dentistry", words: ["sealant", "sealants", "children", "prevent", "decay"], photo: `${U}2026/06/smile-makeover-image.webp` },
  { title: "Gum Disease Treatment", path: "/services/periodontic-dentistry/gum-disease-treatment/", group: "Periodontic Dentistry", words: ["gum", "gums", "gum disease", "periodontal", "bleeding"], photo: `${U}2026/06/idealdentalsolutions-image-13-1024x682-1.webp` },
  { title: "Dental Fillings", path: "/services/restorative-dentistry/dental-fillings/", group: "Restorative Dentistry", words: ["filling", "fillings", "cavity", "cavities", "decay"], photo: `${U}2026/06/4-1-1024x1024-1.webp` },
];

const norm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

/** Three service pages closest to the page's topic (title words count most), never the page itself. */
export function relatedServices(title: string, text: string, path = ""): Service[] {
  const t = norm(title);
  const b = norm(text);
  const scored = SERVICES.filter((s) => s.path !== path).map((s, i) => {
    let n = 0;
    for (const w of s.words) {
      const k = norm(w);
      if (t.includes(k)) n += 6;
      n += Math.min(b.split(k).length - 1, 4);
    }
    return { s, n, i };
  });
  scored.sort((x, y) => y.n - x.n || x.i - y.i);
  const out: Service[] = [];
  const photos = new Set<string>();
  for (const { s } of scored) {
    if (photos.has(s.photo)) continue;
    out.push(s);
    photos.add(s.photo);
    if (out.length === 3) break;
  }
  return out;
}

/** The service group a page belongs to (the hero's kicker), from its closest service. */
const groupOf = (title: string, text: string) => relatedServices(title, text)[0]?.group || "Dentistry";

/* ---------------- pieces ---------------- */

const slug = (s: string) =>
  plainText(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

const text = (html: string, cls = "") => (html.trim() ? `<div class="tp-text${cls ? ` ${cls}` : ""}">${html}</div>` : "");

const img = (p: { src: string; width: number; height: number; alt: string }, cls: string, sizes: string) =>
  `<img class="${cls}" src="${escapeAttr(p.src)}" width="${p.width}" height="${p.height}" alt="${escapeAttr(p.alt)}" sizes="${sizes}" loading="lazy" decoding="async">`;

/** The site's button: white outline, translucent fill, 18px corners (the home page's Schedule Appointment). */
const actions = () =>
  `<div class="tp-actions"><a class="tp-btn" href="${BOOK}">Schedule Appointment</a><a class="tp-btn" href="${TEL}">${PHONE}</a></div>`;

function byline() {
  return `<div class="tp-by"><img class="tp-by-photo" src="${DENTIST.photo}" width="${DENTIST.width}" height="${DENTIST.height}" alt="${escapeAttr(DENTIST.name)}" loading="lazy" decoding="async"><div class="tp-by-words"><span class="tp-by-label">Ideal Dental Solutions, led by</span> <a class="tp-by-name" href="${DENTIST.href}">${DENTIST.name}</a> <span class="tp-by-role">${DENTIST.role}</span></div></div>`;
}

const CHECKMARK = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/** Credentials and the areas served, as a quiet row of facts. */
function trust() {
  const creds = CREDENTIALS.map((c) => `<li>${CHECKMARK}<span>${c}</span></li>`).join("");
  const areas = AREAS.map(([t, h]) => `<a href="${h}">${t}</a>`).join(", ");
  return `<ul class="tp-trust">${creds}<li>${CHECKMARK}<span>One office in McLean, serving ${areas}</span></li></ul>`;
}

/** The writer's opening text as the short answer. */
function answer(intro: Block[]) {
  return intro.length ? `<div class="tp-answer"><p class="tp-label">In short</p>${text(join(intro))}</div>` : "";
}

/** About the author: the practice (the brain: practice as author until Dr. Adili confirms the clinical text), with his bio. */
function aboutBox() {
  return `<aside class="tp-about" aria-label="About the author"><img class="tp-about-photo" src="${DENTIST.photo}" width="${DENTIST.width}" height="${DENTIST.height}" alt="${escapeAttr(DENTIST.name)}" loading="lazy" decoding="async"><div><p class="tp-label">About the author</p><p class="tp-about-name">Ideal Dental Solutions</p><p>${DENTIST.bio}</p><p><a class="tp-more" href="${DENTIST.href}">Meet ${DENTIST.name}</a></p></div></aside>`;
}

/** Article structured data (FAQPage comes from lib/site/seo-pass.ts). */
function articleData(L: Laid, path: string) {
  const url = `${SITE}${path || "/"}`;
  const org = { "@type": "Dentist", "@id": `${SITE}/#organization`, name: "Ideal Dental Solutions", url: `${SITE}/`, telephone: "+1-703-442-0442" };
  const data = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: L.h1,
    mainEntityOfPage: url,
    image: `${SITE}${HERO.src}`,
    author: org,
    publisher: org,
  };
  return `<script type="application/ld+json" id="ttr-article">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function hours() {
  return `<ul class="tp-hours">${HOURS.map(([d, h]) => `<li><span>${d}</span><span>${h}</span></li>`).join("")}</ul>`;
}

/** The site's FAQ accordion: question in 20px/600, plus and minus at the end, first answer open. */
function faqList(items: Part[]) {
  return `<div class="tp-faq-list">${items
    .map(
      (it, n) =>
        `<details class="ttr-q"${n === 0 ? " open" : ""}><summary><span class="ttr-q-title">${clean(it.title)}</span><span class="ttr-q-icon">${PLUS}${MINUS}</span></summary>${text(join(it.body), "ttr-q-a")}</details>`,
    )
    .join("")}</div>`;
}

function relatedCards(list: Service[]) {
  return `<div class="tp-rel">${list
    .map(
      (s) =>
        `<a class="tp-rel-card" href="${s.path}"><img class="tp-rel-img" src="${s.photo}" width="600" height="600" alt="${escapeAttr(s.title)}" loading="lazy" decoding="async"><span class="tp-rel-group">${escapeHtml(s.group)}</span><span class="tp-rel-title">${escapeHtml(s.title)}</span><span class="tp-more">Learn more</span></a>`,
    )
    .join("")}</div>`;
}

/** The site's own line icons (the process and "Why choose" image boxes on every service page). */
const ICONS = ["icon-76234", "icon-7234", "icon-65234", "icon-254123"].map((n) => `/wp-content/uploads/2026/05/${n}.svg`);

/** H3 parts as the service pages' icon cards (the implant process block). */
function partCards(list: Part[]) {
  return `<div class="tp-parts">${list
    .map(
      (p, i) =>
        `<div class="tp-part"><img class="tp-icon" src="${ICONS[i % ICONS.length]}" width="64" height="64" alt="" aria-hidden="true" loading="lazy" decoding="async"><h3 class="tp-part-h">${clean(p.title)}</h3>${text(join(p.body))}</div>`,
    )
    .join("")}</div>`;
}

const isCards = (s: Section) => {
  const p = parts(s.body);
  return p.parts.length >= 2 && p.parts.length <= 8 && p.parts.every((x) => x.body.length > 0 && plainText(x.title).length <= 90);
};

type Laid = { h1: string; intro: Block[]; secs: Section[]; faq: { title?: string; lead: Block[]; items: Part[] } | null; closing: Section | null; related: Service[] };

function lay(list: Block[], page: PageInfo): Laid {
  const firstH2 = list.findIndex((b) => isHeading(b, "12"));
  const intro = firstH2 < 0 ? [] : list.slice(0, firstH2);
  const { merged, ctaAt } = outline(firstH2 < 0 ? list : list.slice(firstH2));
  const secs: Section[] = [];
  let faq: Laid["faq"] = null;
  let closing: Section | null = null;
  merged.forEach((s, i) => {
    if (i === ctaAt && merged.slice(i + 1).every(isFaq)) closing = s;
    else if (isFaq(s) && !faq) faq = { title: s.title, ...faqItems(s.body)! };
    else secs.push(s);
  });
  const h1 = page.h1 || page.title || "";
  const all = plainText(list.map((b) => b.html).join(" "));
  return { h1, intro, secs, faq, closing, related: relatedServices(`${h1} ${page.path || ""}`.replace(/[/-]+/g, " "), all, page.path) };
}

/* ---------------- the page ---------------- */

function heroImg() {
  // The site's image pass adds the WebP copy and the 768px phone copy (srcset); optimize.ts preloads it.
  return `<img class="tp-hero-img" src="${HERO.src}" sizes="100vw" width="${HERO.width}" height="${HERO.height}" alt="${escapeAttr(HERO.alt)}" fetchpriority="high" decoding="async" style="object-position:${HERO.position}">`;
}

function layout(L: Laid, photos: PhotoPicker): string {
  const group = groupOf(L.h1, L.intro.map((b) => b.html).join(" "));
  // Hero: as the service pages, the H1 in white over the photo, the subtitle (the service group) and a line of text.
  let out = `<section class="tp-hero">${heroImg()}<div class="tp-in"><div class="tp-hero-words"><h1 class="tp-h1">${escapeHtml(L.h1)}</h1><p class="tp-sub">${escapeHtml(group)}</p><div class="tp-hero-p">Ideal Dental Solutions, ${ADDRESS}</div>${actions()}</div></div></section>`;
  // Opening: the byline, the short answer and the trust facts on cream (the service pages' first cream band).
  out += `<section class="tp-band tp-light tp-open"><div class="tp-in">${byline()}${answer(L.intro)}${trust()}</div></section>`;
  let tone: "light" | "dark" = "light";
  let flip = false;
  for (const s of L.secs) {
    tone = tone === "light" ? "dark" : "light";
    const head = s.title ? `<h2 class="tp-h2" id="${slug(s.title)}">${clean(s.title)}</h2>` : "";
    if (isCards(s)) {
      const p = parts(s.body);
      out += `<section class="tp-band tp-${tone}"><div class="tp-in tp-cards"><div class="tp-cards-side">${head}${text(join(p.lead))}</div>${partCards(p.parts)}</div></section>`;
      continue;
    }
    const photo = photos.pick(`${s.title || ""} ${plainText(join(s.body)).slice(0, 400)}`);
    const words = `${head}${text(join(s.body))}`;
    const long = plainText(words).length > 1400 ? " tp-long" : "";
    out += photo
      ? `<section class="tp-band tp-${tone}"><div class="tp-in tp-split${flip ? " tp-flip" : ""}${long}"><div class="tp-words">${words}</div><div class="tp-media">${img(photo as Photo, "tp-photo", "(max-width: 767px) 88vw, 600px")}</div></div></section>`
      : `<section class="tp-band tp-${tone}"><div class="tp-in"><div class="tp-narrow">${words}</div></div></section>`;
    flip = !flip;
  }
  if (L.faq) out += `<section class="tp-band tp-light tp-faq"><div class="tp-in">${L.faq.title ? `<h2 class="tp-h2" id="faq">${clean(L.faq.title)}</h2>` : ""}${text(join(L.faq.lead), "tp-faq-intro")}${faqList(L.faq.items)}</div></section>`;
  // The practice's real Google reviews, word for word (the same ones as the emergency landing page; TTR-6238, TTR-5413), before the closing parts.
  out += `<section class="tp-band tp-light tp-reviews" aria-labelledby="tp-reviews-h"><div class="tp-in"><h2 class="tp-h2" id="tp-reviews-h">What patients say on Google</h2><div class="tp-rv">${REVIEWS.map((r) => `<figure><div class="tp-stars" role="img" aria-label="5 out of 5 stars">★★★★★</div><blockquote>\u201c${escapeHtml(r.text)}\u201d</blockquote><figcaption>${escapeHtml(r.who)}<small>Google review</small></figcaption></figure>`).join("")}</div></div></section>`;
  out += `<section class="tp-band tp-light tp-after"><div class="tp-in">${aboutBox()}${L.related.length ? `<h2 class="tp-h2 tp-rel-h">Related services</h2>${relatedCards(L.related)}` : ""}</div></section>`;
  // The closing band: the home page's photo band with the white heading and the two buttons, plus address and hours.
  const cta = photos.pick("treatment room comfort office");
  const c = L.closing;
  const bg = cta ? img(cta, "tp-cta-bg", "100vw").replace(' alt="', ' aria-hidden="true" alt="') : "";
  out += `<section class="tp-cta">${bg}<div class="tp-in tp-cta-in"><div class="tp-cta-words"><h2 class="tp-h2">${c?.title ? clean(c.title) : "The Art of Exceptional Smiles"}</h2>${c ? text(join(c.body)) : ""}${actions()}</div><div class="tp-visit"><p class="tp-label">Visit us</p><p><a href="${MAPS}" rel="noopener" target="_blank">${ADDRESS}</a></p><p><a href="${TEL}">${PHONE}</a></p>${hours()}</div></div></section>`;
  return out;
}

/** The whole page body (hero to closing band) for a new TTR OS page. */
export function contentPage(list: Block[], page: PageInfo): string {
  const topic = `${page.h1 || page.title || ""} ${(page.path || "").replace(/[/-]+/g, " ")}`;
  const photos = new PhotoPicker(topic);
  photos.take(HERO.src);
  const L = lay(list, page);
  return `${STYLE}${articleData(L, page.path || "")}<div class="tp">${layout(L, photos)}</div>`;
}

/* ---------------- styles ---------------- */

const CHECK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='%23fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round' d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E\")";

/** The service pages' computed styles (Elementor kit, post CSS), measured on /services/dental-implants-dentistry/. */
const STYLE = `<style id="ttr-page">
.tp{font-family:"Urbanist",Sans-serif;font-size:16px;font-weight:400;line-height:1.65em;color:#333}
.tp *{box-sizing:border-box}
.tp-in{width:min(1296px,90%);margin:0 auto;position:relative}
.tp-band{padding:90px 0}
.tp-light{background:#fafaf4}
.tp-dark{background:#1a1a1a;color:#fff}
.tp .tp-h1{font-family:"Urbanist",Sans-serif;font-size:34px;font-weight:600;line-height:1.1em;color:#fff;margin:0 0 40px}
.tp .tp-h2{font-family:"Urbanist",Sans-serif;font-size:24px;font-weight:600;line-height:1.3em;letter-spacing:0;color:#000;margin:0 0 20px;scroll-margin-top:110px}
.tp-dark .tp-h2{color:#fff;text-transform:uppercase}
.tp-text>*{margin:0 0 1em}.tp-text>*:last-child{margin-bottom:0}
.tp-text h3,.tp-text h4{font-size:20px;font-weight:600;line-height:1.5em;color:inherit;margin:1.4em 0 .4em}
.tp-light .tp-text h3,.tp-light .tp-text h4{color:#000}
.tp-text a{color:#ff6310;text-decoration:underline;text-underline-offset:2px}
.tp-text strong,.tp-text b{font-weight:600}
.tp-text ul,.tp-text ol{list-style:none;padding:0}
.tp-text li{position:relative;padding-left:34px;margin:0 0 12px}
.tp-text ul>li::before{content:"";position:absolute;left:0;top:3px;width:21px;height:21px;border-radius:50%;background:#ff6310 ${CHECK} center/13px no-repeat}
.tp-text ol{counter-reset:tp}.tp-text ol>li{counter-increment:tp}
.tp-text ol>li::before{content:counter(tp);position:absolute;left:0;top:2px;width:22px;height:22px;border-radius:50%;background:#ff6310;color:#fff;font-size:13px;font-weight:600;line-height:22px;text-align:center}
.tp-label{font-size:13px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#c94a06;margin:0 0 8px}
.tp .tp-more{font-size:15px;font-weight:600;color:#c94a06;text-decoration:underline;text-underline-offset:3px}
.tp-actions{display:flex;flex-wrap:wrap;gap:14px;margin:28px 0 0}
.tp .tp-btn{display:inline-block;background:#FFFFFF30;color:#fff;border:2px solid #fff;border-radius:18px;padding:12px 28px;font-size:15px;font-weight:600;line-height:1.3;text-decoration:none;transition:background .2s,color .2s}
.tp .tp-btn:hover,.tp .tp-btn:focus{background:#fff;color:#111518}
.tp-hero{position:relative;display:flex;align-items:center;min-height:min(810px,90vh);padding:120px 0 90px;overflow:hidden;background:#1a1a1a;color:#fff}
.tp img.tp-hero-img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
.tp-hero::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(17,21,24,.78) 0%,rgba(17,21,24,.5) 45%,rgba(17,21,24,.1) 100%)}
.tp-hero .tp-in{z-index:2}
.tp-hero-words{max-width:560px}
.tp .tp-sub{font-size:24px;font-weight:600;line-height:1.3em;text-transform:capitalize;color:#fff;margin:0 0 16px}
.tp-hero-p{margin:0;color:#fff}
.tp-open{padding:60px 0 70px}
.tp-by{display:flex;align-items:center;gap:14px;padding-bottom:28px;margin-bottom:32px;border-bottom:1px solid #e7e4d8}
.tp img.tp-by-photo{flex:none;width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:center 15%;background:#efece2}
.tp-by-words{display:flex;flex-direction:column;line-height:1.35}
.tp-by-label{font-size:13px;color:#666}
.tp .tp-by-name{font-size:18px;font-weight:600;color:#000;text-decoration:none}
.tp .tp-by-name:hover{text-decoration:underline}
.tp-by-role{font-size:14px;color:#555}
.tp-answer{max-width:900px;border-left:4px solid #ff6310;padding:4px 0 4px 24px}
.tp-answer .tp-text{font-size:18px;line-height:1.6em;color:#000}
.tp-trust{list-style:none;padding:0;margin:32px 0 0;display:flex;flex-wrap:wrap;gap:10px 28px;font-size:15px;color:#000}
.tp-trust li{display:flex;align-items:flex-start;gap:8px;margin:0}
.tp-trust svg{flex:none;color:#ff6310;margin-top:3px}
.tp-trust a{color:#000;text-decoration:underline;text-underline-offset:2px}
.tp-split{display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.tp-flip .tp-media{order:-1}
.tp-long{align-items:start}.tp-long .tp-media{position:sticky;top:110px}
.tp img.tp-photo{display:block;width:100%;height:auto;max-width:100%;aspect-ratio:1/1;object-fit:cover}
.tp-narrow{max-width:80%}
.tp-cards{display:grid;grid-template-columns:5fr 7fr;gap:72px;align-items:center}
.tp-parts{display:grid;grid-template-columns:1fr 1fr;gap:48px 40px}
.tp img.tp-icon{display:block;width:64px;height:64px;margin:0 0 18px}
.tp-light .tp-icon{filter:invert(1)}
.tp .tp-part-h{font-family:"Urbanist",Sans-serif;font-size:20px;font-weight:600;line-height:1.5em;color:#fff;margin:0 0 10px}
.tp-light .tp-part-h{color:#000}
.tp-faq .tp-h2{text-align:center;text-transform:uppercase}
.tp-faq-intro{text-align:center;max-width:1040px;margin:0 auto 40px}
.tp-faq-list{margin-top:40px}.tp-faq-intro+.tp-faq-list{margin-top:0}
.ttr-q{margin:0 0 25px}
.ttr-q summary{display:flex;justify-content:space-between;align-items:center;gap:20px;cursor:pointer;list-style:none;font-size:20px;font-weight:600;line-height:1.5em;color:#000}
.ttr-q summary::-webkit-details-marker{display:none}
.ttr-q-icon{flex:none;width:14px;height:14px;display:flex}.ttr-q-icon svg{width:14px;height:14px;fill:#000}
.ttr-q .ttr-q-minus,.ttr-q[open] .ttr-q-plus{display:none}.ttr-q[open] .ttr-q-minus{display:block}
.ttr-q-a{padding:25px 0 0}
.tp-after{border-top:1px solid #e7e4d8}
.tp-reviews .tp-h2{text-align:center}
.tp-rv{display:grid;gap:18px;grid-template-columns:1fr}
.tp-rv figure{margin:0;background:#fff;border:1px solid #e7e4d8;border-radius:14px;padding:22px}
.tp-stars{color:#e8a317;font-size:18px;letter-spacing:2px}
.tp-rv blockquote{margin:8px 0 12px;font-size:16px;color:#333}
.tp-rv figcaption{font-weight:700;color:#1a1a1a;font-size:15px}
.tp-rv small{display:block;color:#6b6b6b;font-weight:400}
@media(min-width:860px){.tp-rv{grid-template-columns:repeat(2,1fr)}}
.tp-about{display:flex;gap:28px;align-items:flex-start;max-width:900px;margin:0 0 80px}
.tp img.tp-about-photo{flex:none;width:120px;height:134px;object-fit:cover;object-position:center 15%;background:#efece2}
.tp-about p{margin:0 0 10px}.tp .tp-about-name{font-size:20px;font-weight:600;color:#000}
.tp-rel{display:grid;grid-template-columns:repeat(3,1fr);gap:40px}
.tp-rel-card{display:flex;flex-direction:column;text-decoration:none;color:#333}
.tp img.tp-rel-img{width:100%;height:auto;aspect-ratio:1/1;object-fit:cover;display:block;margin-bottom:18px}
.tp-rel-group{font-size:13px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#666}
.tp-rel-title{font-size:20px;font-weight:600;line-height:1.5em;color:#000;margin:2px 0 6px}
.tp-cta{position:relative;overflow:hidden;color:#fff;padding:110px 0;background:#1a1a1a}
.tp img.tp-cta-bg{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:center 60%}
.tp-cta::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(17,21,24,.45) 0%,rgba(17,21,24,.85) 75%)}
.tp-cta-in{z-index:2;display:grid;grid-template-columns:1.4fr 1fr;gap:56px;align-items:end}
.tp-cta .tp-h2{color:#fff;letter-spacing:2px;text-transform:uppercase}
.tp-cta .tp-text{color:#fff;max-width:728px}
.tp-visit{background:#fafaf4;color:#333;padding:30px}
.tp-visit p{margin:0 0 6px}.tp-visit a{color:#000;font-weight:600;text-decoration:none}
.tp-hours{list-style:none;padding:0;margin:12px 0 0;font-size:15px}
.tp-hours li{display:flex;justify-content:space-between;gap:16px;padding:6px 0;border-bottom:1px solid #e7e4d8;margin:0}
@media(max-width:1024px){.tp-split,.tp-cards{gap:48px}.tp-cta-in{grid-template-columns:1fr}}
@media(max-width:767px){.tp-band{padding:64px 0}.tp-in{width:88%}
.tp-hero{min-height:637px;align-items:flex-end;padding:120px 0 48px}
.tp-hero::before{background:linear-gradient(180deg,rgba(17,21,24,.2) 0%,rgba(17,21,24,.85) 55%)}
.tp-open{padding:40px 0 56px}
.tp-split,.tp-cards{grid-template-columns:1fr;gap:32px}.tp-flip .tp-media{order:0}.tp-long .tp-media{position:static}
.tp img.tp-photo{aspect-ratio:4/3}.tp-narrow{max-width:none}
.tp-parts{grid-template-columns:1fr;gap:36px}
.tp-faq .tp-h2{text-align:start}.tp-faq-intro{text-align:start}.ttr-q summary{font-size:18px}
.tp-answer{padding-left:18px}.tp-answer .tp-text{font-size:17px}.tp-trust{flex-direction:column}
.tp-about{flex-direction:column;margin-bottom:56px}
.tp-rel{grid-template-columns:1fr;gap:36px}
.tp-cta{padding:72px 0}.tp .tp-btn{text-align:center;flex:1 1 100%}.tp-visit{padding:22px}}
</style>`;
