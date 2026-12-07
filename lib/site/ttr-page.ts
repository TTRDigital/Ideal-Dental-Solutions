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
 * Two directions are built for Kia to choose from: "a" (service page: full-width bands like the live service pages)
 * and "b" (guide: a reading column beside a sticky booking card). Every page is marked data-ttr-design="ideal-v2".
 *
 * The writer's words are printed unchanged and in order. The words added are the site's own: the button label,
 * phone, address, hours, the dentist's name and title (About Us), and service page titles.
 */
export const DIRECTION: "a" | "b" = "b";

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

/** The practice's own photos used for the hero (each direction has its own). */
const HEROES: Record<"a" | "b", { src: string; width: number; height: number; alt: string; position: string }> = {
  a: {
    src: `${U}2026/07/treatment-room-web.jpg`,
    width: 2000,
    height: 1725,
    alt: "A treatment room with a view over Tysons at Ideal Dental Solutions",
    position: "center 55%",
  },
  b: {
    src: `${U}2026/07/office-lobby-web.jpg`,
    width: 2000,
    height: 1508,
    alt: "The reception and waiting area at Ideal Dental Solutions",
    position: "center",
  },
};

/** The site's service pages, for "Related services". Photos are the ones those pages show. */
type Service = { title: string; path: string; group: string; words: string[]; photo: string };
const SERVICES: Service[] = [
  { title: "Dental Implants", path: "/services/dental-implants-dentistry/", group: "Dental implants", words: ["implant", "implants", "missing", "replace", "gap", "tooth replacement"], photo: `${U}2026/06/idealdentalsolutions-image-9-1024x682-1.webp` },
  { title: "Single Tooth Implants", path: "/services/dental-implants-dentistry/single-tooth-implants/", group: "Dental implants", words: ["implant", "single", "one tooth", "missing", "extraction", "gap", "replace"], photo: `${U}2026/06/2-1-1024x1024-1.webp` },
  { title: "Full Arch Implants", path: "/services/dental-implants-dentistry/full-arch-implants/", group: "Dental implants", words: ["full arch", "all on", "denture", "dentures", "implants", "missing teeth"], photo: `${U}2026/05/f882c745-32bf-499e-b44d-ee6f186e85ab.png` },
  { title: "Dentures", path: "/services/restorative-dentistry/dentures/", group: "Restorative dentistry", words: ["denture", "dentures", "same day", "partial", "missing teeth", "replace"], photo: `${U}2026/06/idealdentalsolutions-image-8-1024x682-1.webp` },
  { title: "Tooth Extractions", path: "/services/restorative-dentistry/tooth-extractions/", group: "Restorative dentistry", words: ["extraction", "extractions", "pulled", "removed", "wisdom"], photo: `${U}2026/06/tooth-extrach-image-1024x1024-1.webp` },
  { title: "Dental Bridges", path: "/services/restorative-dentistry/dental-bridges/", group: "Restorative dentistry", words: ["bridge", "bridges", "gap", "missing", "replace"], photo: `${U}2026/06/4-1-1024x1024-1.webp` },
  { title: "Root Canal Therapy", path: "/services/restorative-dentistry/root-canal-therapy/", group: "Restorative dentistry", words: ["root canal", "infection", "pain", "save the tooth"], photo: `${U}2026/06/1-1-1024x1024-1.webp` },
  { title: "Dental Checkups & Exams", path: "/services/preventive-dentistry/checkups-exams/", group: "Preventive dentistry", words: ["checkup", "checkups", "exam", "exams", "x-ray", "x-rays", "examination", "routine"], photo: `${U}2026/06/11-1024x1024-1.webp` },
  { title: "Teeth Cleaning", path: "/services/preventive-dentistry/teeth-cleaning/", group: "Preventive dentistry", words: ["cleaning", "cleanings", "hygiene", "hygienist", "plaque", "tartar", "checkup"], photo: `${U}2026/06/dental-image-1024x1024-1.webp` },
  { title: "Dental Sealants", path: "/services/preventive-dentistry/dental-sealants/", group: "Preventive dentistry", words: ["sealant", "sealants", "children", "prevent", "decay"], photo: `${U}2026/06/smile-makeover-image.webp` },
  { title: "Gum Disease Treatment", path: "/services/periodontic-dentistry/gum-disease-treatment/", group: "Periodontics", words: ["gum", "gums", "gum disease", "periodontal", "bleeding"], photo: `${U}2026/06/idealdentalsolutions-image-13-1024x682-1.webp` },
  { title: "Dental Fillings", path: "/services/restorative-dentistry/dental-fillings/", group: "Restorative dentistry", words: ["filling", "fillings", "cavity", "cavities", "decay"], photo: `${U}2026/06/4-1-1024x1024-1.webp` },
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

/* ---------------- shared pieces ---------------- */

const slug = (s: string) =>
  plainText(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

const text = (html: string, cls = "") => (html.trim() ? `<div class="tp-text${cls ? ` ${cls}` : ""}">${html}</div>` : "");

const img = (p: { src: string; width: number; height: number; alt: string }, cls: string, sizes: string, extra = "") =>
  `<img class="${cls}" src="${escapeAttr(p.src)}" width="${p.width}" height="${p.height}" alt="${escapeAttr(p.alt)}" sizes="${sizes}"${extra || ' loading="lazy" decoding="async"'}>`;

const sectionPhoto = (p: Photo, cls: string, sizes: string) => img(p, cls, sizes);

function actions(cls = "") {
  return `<div class="tp-actions${cls ? ` ${cls}` : ""}"><a class="tp-btn tp-btn-main" href="${BOOK}">Schedule Appointment</a><a class="tp-btn tp-btn-alt" href="${TEL}">Call ${PHONE}</a></div>`;
}

function byline(cls = "") {
  return `<div class="tp-by${cls ? ` ${cls}` : ""}"><img class="tp-by-photo" src="${DENTIST.photo}" width="${DENTIST.width}" height="${DENTIST.height}" alt="${escapeAttr(DENTIST.name)}" loading="lazy" decoding="async"><div class="tp-by-words"><span class="tp-by-label">Ideal Dental Solutions, led by</span> <a class="tp-by-name" href="${DENTIST.href}">${DENTIST.name}</a> <span class="tp-by-role">${DENTIST.role}</span></div></div>`;
}

const CHECKMARK = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/** Credentials and the areas served, as a quiet row of facts. */
function trust(cls = "") {
  const creds = CREDENTIALS.map((c) => `<li>${CHECKMARK}<span>${c}</span></li>`).join("");
  const areas = AREAS.map(([t, h]) => `<a href="${h}">${t}</a>`).join(", ");
  return `<ul class="tp-trust${cls ? ` ${cls}` : ""}">${creds}<li>${CHECKMARK}<span>One office in McLean, serving ${areas}</span></li></ul>`;
}

/** The writer's opening text as the short answer card. */
function answer(intro: Block[]) {
  return intro.length ? `<div class="tp-answer"><p class="tp-card-h">In short</p>${text(join(intro), "tp-lead")}</div>` : "";
}

/** About the author: the practice (the brain: practice as author until Dr. Adili confirms the clinical text), with his bio. */
function aboutBox() {
  return `<aside class="tp-about" aria-label="About the author"><img class="tp-about-photo" src="${DENTIST.photo}" width="${DENTIST.width}" height="${DENTIST.height}" alt="${escapeAttr(DENTIST.name)}" loading="lazy" decoding="async"><div><p class="tp-card-h">About the author</p><p class="tp-about-name">Ideal Dental Solutions</p><p>${DENTIST.bio}</p><p><a class="tp-about-link" href="${DENTIST.href}">Meet ${DENTIST.name}</a></p></div></aside>`;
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
    image: `${SITE}${DIRECTION === "b" ? HEROES.b.src : HEROES.a.src}`,
    author: org,
    publisher: org,
    about: { "@type": "MedicalBusiness", name: "Ideal Dental Solutions", address: { "@type": "PostalAddress", streetAddress: "8280 Greensboro Drive, Unit 105", addressLocality: "McLean", addressRegion: "VA", postalCode: "22102", addressCountry: "US" } },
  };
  return `<script type="application/ld+json" id="ttr-article">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function hours() {
  return `<ul class="tp-hours">${HOURS.map(([d, h]) => `<li><span>${d}</span><span>${h}</span></li>`).join("")}</ul>`;
}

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
        `<a class="tp-rel-card" href="${s.path}"><img class="tp-rel-img" src="${s.photo}" width="600" height="450" alt="${escapeAttr(s.title)}" loading="lazy" decoding="async"><span class="tp-rel-group">${escapeHtml(s.group)}</span><span class="tp-rel-title">${escapeHtml(s.title)}</span><span class="tp-rel-more">Learn more<span aria-hidden="true"> →</span></span></a>`,
    )
    .join("")}</div>`;
}

/** H3 parts of a section as cards (steps, benefits), numbered. */
function partCards(list: Part[]) {
  return `<div class="tp-parts">${list.map((p, i) => `<div class="tp-part"><span class="tp-part-n">${String(i + 1).padStart(2, "0")}</span><h3 class="tp-part-h">${clean(p.title)}</h3>${text(join(p.body))}</div>`).join("")}</div>`;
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

/* ---------------- direction A: service page ---------------- */

function directionA(L: Laid, photos: PhotoPicker): string {
  const hero = HEROES.a;
  const kicker = groupOf(L.h1, L.intro.map((b) => b.html).join(" "));
  let out = `<section class="tp-hero tp-a-hero">${heroImg(hero)}<div class="tp-in"><p class="tp-kicker">${escapeHtml(kicker)} · McLean &amp; Tysons, VA</p><h1 class="tp-h1">${escapeHtml(L.h1)}</h1><p class="tp-hero-sub">${ADDRESS}</p>${actions()}</div></section>`;
  out += `<div class="tp-a-bybar"><div class="tp-in">${byline()}<a class="tp-a-call" href="${TEL}">Questions? <strong>${PHONE}</strong></a></div></div>`;
  out += `<section class="tp-band tp-light tp-a-intro"><div class="tp-in">${answer(L.intro)}${trust()}</div></section>`;
  let tone: "light" | "dark" = "light";
  let flip = false;
  for (const s of L.secs) {
    tone = tone === "light" ? "dark" : "light";
    const head = s.title ? `<h2 class="tp-h2" id="${slug(s.title)}">${clean(s.title)}</h2>` : "";
    if (isCards(s)) {
      const p = parts(s.body);
      out += `<section class="tp-band tp-${tone} tp-a-cards"><div class="tp-in"><div class="tp-a-cards-head">${head}${text(join(p.lead))}</div>${partCards(p.parts)}</div></section>`;
      continue;
    }
    const photo = photos.pick(`${s.title || ""} ${plainText(join(s.body)).slice(0, 400)}`);
    const words = `${head}${text(join(s.body))}`;
    const long = plainText(words).length > 1400 ? " tp-long" : "";
    out += photo
      ? `<section class="tp-band tp-${tone}"><div class="tp-in tp-split${flip ? " tp-flip" : ""}${long}"><div class="tp-words">${words}</div><div class="tp-media">${sectionPhoto(photo, "tp-photo", "(max-width: 767px) 88vw, 600px")}</div></div></section>`
      : `<section class="tp-band tp-${tone}"><div class="tp-in tp-narrow">${words}</div></section>`;
    flip = !flip;
  }
  if (L.faq) out += `<section class="tp-band tp-light tp-faq"><div class="tp-in tp-faq-in">${L.faq.title ? `<h2 class="tp-h2 tp-center" id="faq">${clean(L.faq.title)}</h2>` : ""}${text(join(L.faq.lead), "tp-center")}${faqList(L.faq.items)}</div></section>`;
  out += `<section class="tp-band tp-light tp-a-about"><div class="tp-in">${aboutBox()}</div></section>`;
  if (L.related.length) out += `<section class="tp-band tp-cream2 tp-related"><div class="tp-in"><h2 class="tp-h2">Related services</h2>${relatedCards(L.related)}</div></section>`;
  const cta = photos.pick("treatment room comfort office");
  const c = L.closing;
  out += `<section class="tp-a-cta">${cta ? sectionPhoto(cta, "tp-a-cta-bg", "100vw").replace(' alt="', ' aria-hidden="true" alt="') : ""}<div class="tp-in tp-a-cta-in"><div class="tp-a-cta-words"><h2 class="tp-h2">${c?.title ? clean(c.title) : "Book your visit at Ideal Dental Solutions"}</h2>${c ? text(join(c.body)) : ""}${actions("tp-on-dark")}</div><div class="tp-a-cta-card"><p class="tp-card-h">Visit us</p><p><a href="${MAPS}" rel="noopener" target="_blank">${ADDRESS}</a></p><p><a href="${TEL}">${PHONE}</a></p>${hours()}</div></div></section>`;
  return out;
}

/* ---------------- direction B: guide ---------------- */

function directionB(L: Laid, photos: PhotoPicker): string {
  const hero = HEROES.b;
  const kicker = groupOf(L.h1, L.intro.map((b) => b.html).join(" "));
  const toc = L.secs.filter((s) => s.title).map((s) => `<li><a href="#${slug(s.title!)}">${escapeHtml(plainText(s.title!))}</a></li>`);
  if (L.faq) toc.push(`<li><a href="#faq">${escapeHtml(plainText(L.faq.title || "Frequently asked questions"))}</a></li>`);
  let out = `<section class="tp-b-hero"><div class="tp-b-hero-words"><p class="tp-kicker">${escapeHtml(kicker)} · McLean &amp; Tysons, VA</p><h1 class="tp-h1">${escapeHtml(L.h1)}</h1>${byline("tp-b-by")}${actions()}</div><div class="tp-b-hero-media">${heroImg(hero)}</div></section>`;
  let body = `${answer(L.intro)}${trust("tp-b-trust")}`;
  let n = 0;
  for (const s of L.secs) {
    n++;
    const head = s.title ? `<h2 class="tp-h2" id="${slug(s.title)}"><span class="tp-b-n">${String(n).padStart(2, "0")}</span>${clean(s.title)}</h2>` : "";
    if (isCards(s)) {
      const p = parts(s.body);
      body += `<section class="tp-b-sec">${head}${text(join(p.lead))}${partCards(p.parts)}</section>`;
      continue;
    }
    // A photo on every other section, wide under the heading.
    const photo = n % 2 === 1 ? photos.pick(`${s.title || ""} ${plainText(join(s.body)).slice(0, 400)}`) : null;
    body += `<section class="tp-b-sec">${head}${photo ? `<figure class="tp-b-fig">${sectionPhoto(photo, "tp-b-photo", "(max-width: 767px) 92vw, 760px")}</figure>` : ""}${text(join(s.body))}</section>`;
  }
  if (L.faq) body += `<section class="tp-b-sec tp-b-faq"><h2 class="tp-h2" id="faq">${clean(L.faq.title || "Frequently asked questions")}</h2>${text(join(L.faq.lead))}${faqList(L.faq.items)}</section>`;
  const c = L.closing;
  body += aboutBox();
  if (c) body += `<section class="tp-b-sec tp-b-close"><h2 class="tp-h2">${clean(c.title || "")}</h2>${text(join(c.body))}${actions()}</section>`;
  const aside = `<aside class="tp-b-aside"><div class="tp-b-sticky">${toc.length ? `<nav class="tp-b-toc" aria-label="On this page"><p class="tp-card-h">On this page</p><ol>${toc.join("")}</ol></nav>` : ""}<div class="tp-b-book"><p class="tp-card-h">Book a visit</p><p class="tp-b-book-addr">${ADDRESS}</p>${hours()}${actions("tp-stack")}</div></div></aside>`;
  out += `<div class="tp-b-main"><div class="tp-in tp-b-grid"><article class="tp-b-article">${body}</article>${aside}</div></div>`;
  if (L.related.length) out += `<section class="tp-band tp-white tp-related"><div class="tp-in"><h2 class="tp-h2">Related services</h2>${relatedCards(L.related)}</div></section>`;
  out += `<section class="tp-b-cta"><div class="tp-in tp-b-cta-in"><div><h2 class="tp-h2">Book your visit at Ideal Dental Solutions</h2><p>${ADDRESS}</p></div>${actions("tp-on-dark")}</div></section>`;
  out += `<div class="tp-b-bar" role="region" aria-label="Book"><a href="${BOOK}">Schedule Appointment</a><a href="${TEL}">Call</a></div>`;
  return out;
}

function heroImg(h: (typeof HEROES)["a"]) {
  // The site's image pass adds the WebP copy and the 768px phone copy (srcset) to an upload address.
  return `<img class="tp-hero-img" src="${h.src}" sizes="(max-width: 767px) 100vw, ${DIRECTION === "b" ? "50vw" : "100vw"}" width="${h.width}" height="${h.height}" alt="${escapeAttr(h.alt)}" fetchpriority="high" decoding="async" style="object-position:${h.position}">`;
}

/** The whole page body (hero to closing band) for a new TTR OS page. */
export function contentPage(list: Block[], page: PageInfo): string {
  const topic = `${page.h1 || page.title || ""} ${(page.path || "").replace(/[/-]+/g, " ")}`;
  const photos = new PhotoPicker(topic);
  photos.take(HEROES.a.src);
  photos.take(HEROES.b.src);
  const L = lay(list, page);
  const html = DIRECTION === "b" ? directionB(L, photos) : directionA(L, photos);
  return `${STYLE_COMMON}${DIRECTION === "b" ? STYLE_B : STYLE_A}${articleData(L, page.path || "")}<div class="tp tp-${DIRECTION}">${html}</div>`;
}

/* ---------------- styles ---------------- */

const CHECK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='%23fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round' d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E\")";

/** Site tokens: Urbanist, ink #1a1a1a, cream #fafaf4, orange #ff6310 (the logo and buttons), dark bands #1a1a1a. */
const STYLE_COMMON = `<style id="ttr-page">
.tp{--ink:#1a1a1a;--body:#3d3d3d;--cream:#fafaf4;--cream2:#f3f1e8;--line:#e6e3d6;--orange:#ff6310;--orange-d:#c94a06;font-family:"Urbanist",Sans-serif;font-size:17px;line-height:1.7;color:var(--body)}
.tp *{box-sizing:border-box}
.tp-in{width:min(1240px,90%);margin:0 auto;position:relative}
.tp-h1{font-family:"Urbanist",Sans-serif;font-weight:700;letter-spacing:-.01em;margin:0 0 16px}
.tp .tp-h2{font-family:"Urbanist",Sans-serif;font-size:32px;font-weight:700;line-height:1.25;letter-spacing:-.01em;color:var(--ink);margin:0 0 20px;scroll-margin-top:110px}
.tp-kicker{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--orange);margin:0 0 14px}
.tp-text>*{margin:0 0 1em}.tp-text>*:last-child{margin-bottom:0}
.tp-text h3,.tp-text h4{font-size:21px;font-weight:700;line-height:1.4;color:inherit;margin:1.4em 0 .4em}
.tp-text a{color:var(--orange-d);text-decoration:underline;text-underline-offset:2px}
.tp-text strong,.tp-text b{font-weight:700;color:inherit}
.tp-text ul,.tp-text ol{list-style:none;padding:0}
.tp-text li{position:relative;padding-left:34px;margin:0 0 12px}
.tp-text ul>li::before{content:"";position:absolute;left:0;top:4px;width:22px;height:22px;border-radius:50%;background:var(--orange) ${CHECK} center/13px no-repeat}
.tp-text ol{counter-reset:tp}.tp-text ol>li{counter-increment:tp}
.tp-text ol>li::before{content:counter(tp);position:absolute;left:0;top:3px;width:24px;height:24px;border-radius:50%;background:var(--orange);color:#fff;font-size:13px;font-weight:700;line-height:24px;text-align:center}
.tp-lead{font-size:20px;line-height:1.65;color:var(--ink)}
.tp-center{text-align:center}
.tp-actions{display:flex;flex-wrap:wrap;gap:12px;margin:28px 0 0}
.tp-btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 28px;border-radius:999px;font-size:16px;font-weight:700;line-height:1.2;text-decoration:none;transition:background .2s,color .2s,border-color .2s}
.tp-btn-main{background:var(--orange);color:#fff;border:2px solid var(--orange)}
.tp-btn-main:hover,.tp-btn-main:focus{background:var(--orange-d);border-color:var(--orange-d);color:#fff}
.tp-btn-alt{background:transparent;color:var(--ink);border:2px solid var(--ink)}
.tp-btn-alt:hover,.tp-btn-alt:focus{background:var(--ink);color:#fff}
.tp-on-dark .tp-btn-alt,.tp-a-hero .tp-btn-alt{color:#fff;border-color:#fff}
.tp-on-dark .tp-btn-alt:hover,.tp-a-hero .tp-btn-alt:hover{background:#fff;color:var(--ink)}
.tp-by{display:flex;align-items:center;gap:14px}
.tp-by-photo{flex:none;width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:center 15%;background:var(--cream2)}
.tp-by-words{display:flex;flex-direction:column;line-height:1.35}
.tp-by-label{font-size:13px;color:#6b6b6b}
.tp .tp-by-name{font-size:17px;font-weight:700;color:var(--ink);text-decoration:none}
.tp .tp-by-name:hover{text-decoration:underline}
.tp-by-role{font-size:14px;color:#555}
.tp-card-h{font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--orange-d);margin:0 0 12px}
.tp-answer{background:#fff;border:1px solid var(--line);border-left:5px solid var(--orange);border-radius:16px;padding:26px 30px;max-width:900px}
.tp-answer .tp-card-h{margin-bottom:8px}
.tp-trust{list-style:none;padding:0;margin:28px 0 0;display:flex;flex-wrap:wrap;gap:10px 28px;font-size:15px;color:var(--ink)}
.tp-trust li{display:flex;align-items:flex-start;gap:8px;margin:0}
.tp-trust svg{flex:none;color:var(--orange);margin-top:3px}
.tp-trust a{color:var(--ink);text-decoration:underline;text-underline-offset:2px}
.tp-about{display:flex;gap:28px;align-items:flex-start;background:#fff;border:1px solid var(--line);border-radius:20px;padding:30px;max-width:900px}
.tp img.tp-about-photo{flex:none;width:120px;height:134px;border-radius:14px;object-fit:cover;object-position:center 15%;background:var(--cream2)}
.tp-about p{margin:0 0 10px}.tp-about-name{font-size:21px;font-weight:700;color:var(--ink)}
.tp .tp-about-link{font-weight:700;color:var(--orange-d)}
.tp-hours{list-style:none;padding:0;margin:12px 0 0;font-size:15px}
.tp-hours li{display:flex;justify-content:space-between;gap:16px;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.08)}
.ttr-q{border-bottom:1px solid var(--line);padding:20px 0}
.ttr-q summary{display:flex;justify-content:space-between;align-items:center;gap:20px;cursor:pointer;list-style:none;font-size:19px;font-weight:700;line-height:1.45;color:var(--ink)}
.ttr-q summary::-webkit-details-marker{display:none}
.ttr-q-icon{flex:none;width:32px;height:32px;border-radius:50%;background:var(--cream2);display:flex;align-items:center;justify-content:center}.ttr-q-icon svg{width:12px;height:12px;fill:var(--ink)}
.ttr-q .ttr-q-minus,.ttr-q[open] .ttr-q-plus{display:none}.ttr-q[open] .ttr-q-minus{display:block}
.ttr-q-a{padding:14px 0 0}
.tp-rel{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:8px}
.tp-rel-card{display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;text-decoration:none;color:var(--ink);transition:box-shadow .2s,transform .2s}
.tp-rel-card:hover{box-shadow:0 12px 32px rgba(0,0,0,.08);transform:translateY(-2px)}
.tp img.tp-rel-img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;display:block}
.tp-rel-group{font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--orange-d);margin:18px 22px 4px}
.tp-rel-title{font-size:21px;font-weight:700;line-height:1.3;margin:0 22px}
.tp-rel-more{font-size:15px;font-weight:700;color:var(--orange-d);margin:12px 22px 22px}
.tp-parts{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;margin-top:28px}
.tp-part{border-radius:16px;padding:26px;background:#fff;border:1px solid var(--line);color:var(--body)}
.tp-part-n{display:inline-block;font-size:13px;font-weight:700;color:var(--orange-d);letter-spacing:.08em;margin-bottom:8px}
.tp .tp-part-h{font-size:20px;font-weight:700;line-height:1.35;color:var(--ink);margin:0 0 8px}
.tp img.tp-hero-img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
@media(max-width:1024px){.tp-rel{gap:18px}.tp .tp-h2{font-size:28px}}
@media(max-width:767px){.tp{font-size:16px}.tp-in{width:auto;margin:0 20px}.tp .tp-h2{font-size:25px}.tp-lead{font-size:18px}
.tp-rel,.tp-parts{grid-template-columns:1fr}.tp-answer{padding:20px}.tp-trust{flex-direction:column}.tp-about{flex-direction:column;padding:22px}.tp-actions .tp-btn{flex:1 1 100%}.ttr-q summary{font-size:17px}}
</style>`;

const STYLE_A = `<style id="ttr-page-a">
.tp-band{padding:88px 0}
.tp-light{background:var(--cream)}.tp-cream2{background:var(--cream2)}
.tp-dark{background:var(--ink);color:#d9d9d9}.tp-dark .tp-h2{color:#fff}.tp-dark .tp-text a{color:#ff9a62}.tp-dark .tp-text h3{color:#fff}
.tp-dark .tp-part{background:#242424;border-color:#333;color:#d0d0d0}.tp-dark .tp-part-h{color:#fff}.tp-dark .tp-part-n{color:#ff9a62}
.tp-a-hero{position:relative;min-height:600px;display:flex;align-items:flex-end;padding:140px 0 96px;overflow:hidden;color:#fff;background:#222}
.tp-a-hero::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(15,15,15,.86) 0%,rgba(15,15,15,.6) 50%,rgba(15,15,15,.15) 100%)}
.tp-a-hero .tp-in{z-index:2}
.tp-a-hero .tp-h1{font-size:54px;line-height:1.1;color:#fff;max-width:760px}
.tp-a-hero .tp-kicker{color:#ff9a62}
.tp-hero-sub{font-size:17px;color:#e8e8e8;margin:0}
.tp-a-bybar{background:#fff;border-bottom:1px solid var(--line)}
.tp-a-bybar .tp-in{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:22px 0}
.tp .tp-a-call{color:var(--ink);text-decoration:none;font-size:16px}.tp-a-call strong{color:var(--orange-d)}
.tp-a-intro{padding:64px 0}.tp-a-about{padding:0 0 88px}.tp-a-about .tp-about{margin:0 auto}
.tp-split{display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.tp-flip .tp-media{order:-1}
.tp-long{align-items:start}.tp-long .tp-media{position:sticky;top:120px}
.tp-photo{display:block;width:100%;height:auto;aspect-ratio:1/1;object-fit:cover;border-radius:20px}
.tp-narrow{max-width:860px}
.tp-a-cards-head{max-width:760px}
.tp-faq-in{max-width:920px}
.tp-a-cta{position:relative;overflow:hidden;color:#fff;padding:110px 0;background:#222}
.tp img.tp-a-cta-bg{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
.tp-a-cta::before{content:"";position:absolute;inset:0;z-index:1;background:rgba(15,15,15,.78)}
.tp-a-cta-in{z-index:2;display:grid;grid-template-columns:1.3fr 1fr;gap:56px;align-items:center}
.tp-a-cta .tp-h2{color:#fff;font-size:38px}
.tp-a-cta .tp-text{color:#e6e6e6}
.tp-a-cta-card{background:#fff;color:var(--body);border-radius:20px;padding:30px}
.tp-a-cta-card p{margin:0 0 6px}.tp-a-cta-card a{color:var(--ink);font-weight:700;text-decoration:none}
@media(max-width:1024px){.tp-split{gap:44px}.tp-a-hero .tp-h1{font-size:44px}.tp-a-cta-in{grid-template-columns:1fr}}
@media(max-width:767px){.tp-band{padding:60px 0}.tp-a-intro{padding:48px 0}
.tp-a-hero{min-height:0;padding:200px 0 44px}.tp-a-hero::before{background:linear-gradient(180deg,rgba(15,15,15,.25) 0%,rgba(15,15,15,.88) 62%)}
.tp-a-hero .tp-h1{font-size:34px}
.tp-a-bybar .tp-in{flex-direction:column;align-items:flex-start;gap:12px;padding:18px 0}
.tp-split{grid-template-columns:1fr;gap:28px}.tp-flip .tp-media{order:0}.tp-long .tp-media{position:static}.tp-photo{aspect-ratio:4/3}
.tp-a-cta{padding:64px 0}.tp-a-cta .tp-h2{font-size:28px}.tp-a-cta-card{padding:22px}}
</style>`;

const STYLE_B = `<style id="ttr-page-b">
.tp-b{background:var(--cream)}
.tp-b-hero{display:grid;grid-template-columns:1.1fr 1fr;min-height:560px;background:var(--cream2)}
.tp-b-hero-words{padding:96px 64px 72px max(5vw,calc((100vw - 1240px)/2));display:flex;flex-direction:column;justify-content:center}
.tp-b-hero .tp-h1{font-size:52px;line-height:1.1;color:var(--ink);max-width:640px}
.tp-b-hero-media{position:relative;min-height:320px;overflow:hidden;background:#ddd}
.tp-b-by{margin:8px 0 0;padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);max-width:520px}
.tp-b-main{padding:80px 0 40px}
.tp-b-grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:72px;align-items:start}
.tp-b-article{max-width:780px}
.tp-b-trust{margin:22px 0 56px;padding-bottom:36px;border-bottom:1px solid var(--line)}
.tp-b-article>.tp-about{margin:0 0 64px}
.tp-b-sec{margin:0 0 64px}
.tp-b-sec .tp-h2{display:flex;gap:16px;align-items:baseline}
.tp-b-n{flex:none;font-size:15px;font-weight:700;color:var(--orange-d);letter-spacing:.06em}
.tp-b-fig{margin:4px 0 28px}
.tp-b-photo{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:18px}
.tp-b-faq{background:#fff;border:1px solid var(--line);border-radius:20px;padding:36px 36px 16px}
.tp-b-faq .ttr-q:last-child{border-bottom:0}
.tp-b-close{background:var(--ink);color:#ddd;border-radius:20px;padding:40px}
.tp-b-close .tp-h2{color:#fff}.tp-b-close .tp-btn-alt{color:#fff;border-color:#fff}
.tp-b-aside{position:sticky;top:110px}
.tp-b-toc{background:#fff;border:1px solid var(--line);border-radius:18px;padding:24px;margin-bottom:20px}
.tp-b-toc ol{list-style:none;padding:0;margin:0;counter-reset:toc}
.tp-b-toc li{counter-increment:toc;margin:0;border-top:1px solid #eeeadf}
.tp-b-toc li:first-child{border-top:0}
.tp-b-toc a{display:flex;gap:10px;padding:9px 0;font-size:15px;line-height:1.4;color:var(--ink);text-decoration:none}
.tp-b-toc a::before{content:counter(toc,decimal-leading-zero);color:var(--orange-d);font-weight:700;font-size:13px;padding-top:1px}
.tp-b-toc a:hover{color:var(--orange-d)}
.tp-b-book{background:var(--ink);color:#ddd;border-radius:18px;padding:26px}
.tp-b-book .tp-card-h{color:#ff9a62}
.tp-b-book-addr{margin:0;font-size:15px;color:#fff}
.tp-b-book .tp-hours li{border-color:rgba(255,255,255,.12)}
.tp-stack{flex-direction:column}.tp-stack .tp-btn{width:100%}
.tp-b-book .tp-btn-alt{color:#fff;border-color:#fff}
.tp-band{padding:80px 0}.tp-white{background:#fff}
.tp-b-cta{background:var(--orange);color:#fff;padding:64px 0}
.tp-b-cta-in{display:flex;align-items:center;justify-content:space-between;gap:32px;flex-wrap:wrap}
.tp-b-cta .tp-h2{color:#fff;margin:0 0 6px}.tp-b-cta p{margin:0}
.tp-b-cta .tp-actions{margin:0}
.tp-b-cta .tp-btn-main{background:#fff;color:var(--ink);border-color:#fff}
.tp-b-cta .tp-btn-alt{color:#fff;border-color:#fff}
.tp-b-bar{display:none}
@media(max-width:1100px){.tp-b-grid{grid-template-columns:1fr}.tp-b-aside{display:none}}
@media(max-width:900px){.tp-b-hero{grid-template-columns:1fr}.tp-b-hero-words{padding:44px 20px 40px}.tp-b-hero-media{min-height:0;aspect-ratio:16/10;order:-1}.tp-b-hero .tp-h1{font-size:34px}}
@media(max-width:767px){.tp-b-main{padding:48px 0 8px}.tp-b-sec{margin-bottom:48px}.tp-b-faq{padding:24px 20px 8px}.tp-b-close{padding:28px 22px}
.tp-band{padding:56px 0}.tp-b-cta{padding:48px 0 96px}
.tp-b-bar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:50;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;box-shadow:0 -4px 18px rgba(0,0,0,.12)}
.tp-b-bar a{flex:1;display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:999px;font-weight:700;text-decoration:none;background:var(--orange);color:#fff}
.tp-b-bar a+a{flex:0 0 34%;background:var(--ink)}}
</style>`;
