import { escapeAttr } from "../render/html.ts";
import { renderTpl, type Fields, type RenderContext } from "../render/template.ts";
import tonesJson from "../generated/section-tones.json" with { type: "json" };
import { PhotoPicker, photoBySrc, type Photo } from "./ttr-photos.ts";
import { contentPage } from "./ttr-page.ts";

/** New pages use the content page template (TTR-3659); false falls back to the TTR-3311 layout below. */
const TEMPLATE = true;

/**
 * Design for everything TTR OS writes (TTR-3311, Kia Dec 1: "it can't just be plain text").
 *
 * TTR OS writes two shapes into the CMS:
 * - New pages (ttr-portal migration 0685): page-929's hero container (the H1 over a photo), then one body container
 *   holding a flat run of heading widgets (H2, H3) and text widgets (Portable Text: paragraphs, lists, links).
 *   Older drafts print the run as loose nodes after the hero.
 * - Sections the page fixer adds to an existing page: an `elRichText` node (Portable Text, an H2 and its text)
 *   placed between or after the page's Elementor sections.
 * Printed as stored, both are bare text, edge to edge.
 *
 * Here the words are laid out in the components of the site's own service pages (/services/cosmetic-dentistry/
 * dental-bonding/ is the model), whatever the writer sent:
 * - every section is a full-width band (the site's cream #fafaf4 or dark #1a1a1a, alternating like the service
 *   pages, starting opposite the section above) with the boxed column (90% of the window up to 1320px, 88% on
 *   phones) and the site's heading style (Urbanist 24px/600, black; white upper case on dark bands);
 * - an H2 section of text is a two-column block, text beside one of the site's real photos (lib/site/ttr-photos.ts),
 *   the photo side alternating; lists are check lists, numbered lists numbered circles;
 * - an H2 section made of H3 parts (steps, benefits) is the "Why choose" block: heading and lead on the left, the
 *   parts as cards with the site's own icons on the right, on a dark band;
 * - a FAQ (an H2 with H3 or bold questions) is the site's FAQ section: centred upper-case heading and accordion;
 * - a closing "book / schedule / call" section is the call to action band (a real photo behind white text) with
 *   the "Schedule Appointment" button and the (703) 442-0442 tap-to-call. A new page always ends with the band
 *   (the home page line "The Art of Exceptional Smiles" when the writer sent none), and so does a run of sections
 *   added to an existing page.
 * New pages: the hero, the opening text as an intro in the boxed column, the sections, the FAQ, the band, then the
 * site's footer. The header and footer are the site's, as on every page.
 *
 * The words are the writer's, unchanged and in order (inline colours are dropped so text stays readable). The only
 * words added are ones the site already shows: the button label, the phone number and the home page line.
 * Every page the site already has keeps its exact HTML (tests/ttr-design.test.ts checks all of them).
 */

const tones = tonesJson as Record<string, "dark" | "light">;

export type Tone = "dark" | "light";
export type Block = { tag: string; html: string; inner: string };

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const UNWRAP = new Set(["div", "section", "article", "main", "header", "footer"]);

/** Top-level elements of an HTML fragment, wrapper divs opened. null when the markup does not balance. */
export function blocks(html: string): Block[] | null {
  const out: Block[] = [];
  const TAG = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g;
  let depth = 0;
  let start = 0;
  let openTag = "";
  let openEnd = 0;
  let last = 0;
  const text = (s: string) => {
    if (s.trim()) out.push({ tag: "p", html: `<p>${s.trim()}</p>`, inner: s.trim() });
  };
  for (const m of html.matchAll(TAG)) {
    if (m[0].startsWith("<!--")) continue;
    const name = m[2].toLowerCase();
    const closing = m[1] === "/";
    const selfClosing = m[3] === "/" || VOID.has(name);
    const at = m.index ?? 0;
    if (depth === 0) {
      if (closing) return null;
      text(html.slice(last, at));
      if (selfClosing) {
        out.push({ tag: name, html: m[0], inner: "" });
        last = at + m[0].length;
        continue;
      }
      start = at;
      openTag = name;
      openEnd = at + m[0].length;
      depth = 1;
      continue;
    }
    if (selfClosing) continue;
    if (closing) depth--;
    else depth++;
    if (depth < 0) return null;
    if (depth === 0) {
      if (name !== openTag) return null;
      const end = at + m[0].length;
      const inner = html.slice(openEnd, at);
      if (UNWRAP.has(openTag)) {
        const sub = blocks(inner);
        if (!sub) return null;
        out.push(...sub);
      } else out.push({ tag: openTag, html: html.slice(start, end), inner });
      last = end;
    }
  }
  if (depth !== 0) return null;
  text(html.slice(last));
  return out;
}

export const plainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

/** The writer's markup without inline styles (the hero's white text colour comes along in some drafts). */
export const clean = (html: string) => html.replace(/\s(?:style|class)="[^"]*"/g, "");

export const isHeading = (b: Block, levels: string) => new RegExp(`^h[${levels}]$`).test(b.tag);

export type Part = { title: string; body: Block[] };
export type Section = { title?: string; body: Block[] };

/** H2 sections (an H1 in the body counts as one); anything before the first is the lead. */
export function sections(list: Block[]): Section[] {
  const out: Section[] = [{ body: [] }];
  for (const b of list) {
    if (isHeading(b, "12")) out.push({ title: b.inner.trim(), body: [] });
    else out[out.length - 1].body.push(b);
  }
  return out.filter((s) => s.title || s.body.length);
}

/** H3 to H6 parts of a section: the lead before the first one, then each part. */
export function parts(body: Block[]): { lead: Block[]; parts: Part[] } {
  const lead: Block[] = [];
  const list: Part[] = [];
  for (const b of body) {
    if (isHeading(b, "3456")) list.push({ title: b.inner.trim(), body: [] });
    else if (list.length) list[list.length - 1].body.push(b);
    else lead.push(b);
  }
  return { lead, parts: list };
}

export const FAQ_TITLE = /\b(faqs?|frequently asked|questions)\b/i;
export const CTA_TITLE = /\b(book|schedule|appointment|call us|contact us|request|get started|visit us|next step|next steps|ready to)\b/i;
export const isQuestion = (html: string) => plainText(html).endsWith("?");

/** A paragraph that is only a question in bold ("<p><strong>How long ...?</strong></p>"). */
const boldQuestion = (b: Block) =>
  b.tag === "p" && /^\s*<(strong|b)>[\s\S]*<\/\1>\s*$/.test(b.inner) && isQuestion(b.inner) && plainText(b.inner).length <= 200;

/** Question and answer pairs, from H3 questions or bold question paragraphs. */
export function faqItems(body: Block[]): { lead: Block[]; items: Part[] } | null {
  const p = parts(body);
  if (p.parts.length >= 2 && p.parts.every((x) => isQuestion(x.title))) return { lead: p.lead, items: p.parts };
  const items: Part[] = [];
  const intro: Block[] = [];
  for (const b of body) {
    if (boldQuestion(b)) items.push({ title: b.inner.replace(/<\/?(strong|b)>/g, "").trim(), body: [] });
    else if (items.length) items[items.length - 1].body.push(b);
    else intro.push(b);
  }
  return items.length >= 2 ? { lead: intro, items } : null;
}

export const isFaq = (s: Section) => {
  const title = plainText(s.title || "");
  const p = parts(s.body).parts;
  const questions = p.length >= 2 && p.every((x) => isQuestion(x.title));
  return Boolean((title && FAQ_TITLE.test(title)) || questions) && faqItems(s.body) !== null;
};

/* ---------------- components ---------------- */

export const join = (list: Block[]) => clean(list.map((b) => b.html).join(""));
export const h2 = (html: string, cls = "") => `<h2 class="ttr-h${cls ? ` ${cls}` : ""}">${clean(html)}</h2>`;
export const textCol = (html: string, cls = "") => (html.trim() ? `<div class="ttr-text${cls ? ` ${cls}` : ""}">${html}</div>` : "");

export function band(tone: Tone, cls: string, inner: string) {
  return `<section class="ttr-sec ttr-${tone} ${cls}"><div class="ttr-in">${inner}</div></section>`;
}

export function photoTag(p: Photo, cls: string, sizes: string) {
  const focus = p.focus ? ` style="object-position:${escapeAttr(p.focus)}"` : "";
  return `<img class="${cls}" src="${escapeAttr(p.src)}" width="${p.width}" height="${p.height}" alt="${escapeAttr(p.alt)}"${focus} loading="lazy" decoding="async" sizes="${sizes}">`;
}

/** Text beside a photo (the site's two-column block); text only, boxed, when no photo is left. */
function split(tone: Tone, title: string | undefined, body: Block[], photo: Photo | null, flip: boolean) {
  const words = `${title ? h2(title) : ""}${textCol(join(body))}`;
  if (!photo) return band(tone, "ttr-plain", `<div class="ttr-narrow">${words}</div>`);
  const media = `<div class="ttr-media">${photoTag(photo, "ttr-photo", "(max-width: 767px) 88vw, 620px")}</div>`;
  // Beside a long text the photo stays in view while the text scrolls.
  const long = plainText(words).length > 1400 ? " ttr-long" : "";
  return band(tone, "ttr-split-sec", `<div class="ttr-split${flip ? " ttr-flip" : ""}${long}"><div class="ttr-words">${words}</div>${media}</div>`);
}

/** The site's own line icons (the "Why choose" image boxes on every service page). */
const ICONS = ["icon-76234", "icon-7234", "icon-65234", "icon-254123"].map((n) => `/wp-content/uploads/2026/05/${n}.svg`);

/** H3 parts as icon cards beside the heading and lead (the "Why choose" block); the white icons turn black on cream. */
let icon = 0;

function cards(tone: Tone, title: string | undefined, lead: Block[], list: Part[]) {
  const items = list
    .map(
      (p) =>
        `<div class="ttr-card"><img class="ttr-icon" src="${ICONS[icon++ % ICONS.length]}" width="64" height="64" alt="" aria-hidden="true" loading="lazy" decoding="async"><h3 class="ttr-card-h">${clean(p.title)}</h3>${textCol(join(p.body))}</div>`,
    )
    .join("");
  const side = `${title ? h2(title) : ""}${textCol(join(lead))}`;
  return band(tone, "ttr-cards-sec", `<div class="ttr-cards-wrap">${side ? `<div class="ttr-cards-side">${side}</div>` : ""}<div class="ttr-cards">${items}</div></div>`);
}

export const MINUS =
  '<svg aria-hidden="true" class="ttr-q-minus" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M416 208H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h384c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z"></path></svg>';
export const PLUS =
  '<svg aria-hidden="true" class="ttr-q-plus" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M416 208H272V64c0-17.67-14.33-32-32-32h-32c-17.67 0-32 14.33-32 32v144H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h144v144c0 17.67 14.33 32 32 32h32c17.67 0 32-14.33 32-32V304h144c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z"></path></svg>';

/** The site's FAQ section: centred upper-case heading, intro and the accordion (first answer open). */
function faq(title: string | undefined, lead: Block[], items: Part[]) {
  const list = items
    .map(
      (it, n) =>
        `<details class="ttr-q"${n === 0 ? " open" : ""}><summary><span class="ttr-q-title">${clean(it.title)}</span><span class="ttr-q-icon">${PLUS}${MINUS}</span></summary>${textCol(join(it.body), "ttr-q-a")}</details>`,
    )
    .join("");
  return band("light", "ttr-faq", `${title ? h2(title) : ""}${textCol(join(lead), "ttr-faq-intro")}<div class="ttr-faq-list">${list}</div>`);
}

export const PHONE = "(703) 442-0442";
const BUTTONS = `<p class="ttr-actions"><a class="ttr-btn" href="/appointment/">Schedule Appointment</a><a class="ttr-btn" href="tel:+17034420442">${PHONE}</a></p>`;

/** The call to action band: a real photo behind the heading, the text and the two buttons. */
function ctaBand(title: string, body: Block[], photo: Photo | null) {
  const bg = photo ? photoTag(photo, "ttr-cta-bg", "100vw").replace(' alt="', ' aria-hidden="true" alt="') : "";
  return `<section class="ttr-sec ttr-dark ttr-cta">${bg}<div class="ttr-in">${h2(title)}${textCol(join(body))}${BUTTONS}</div></section>`;
}

/* ---------------- styles ---------------- */

const CHECK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='%23fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round' d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E\")";

/** The service pages' tokens (Elementor kit, post-517.css, Blocksy palette), for sections that have no page CSS. */
export const STYLE = `<style id="ttr-design">
.ttr-sec{padding:80px 0;font-family:"Urbanist",Sans-serif;font-size:16px;font-weight:400;line-height:1.65em;color:#333}
.ttr-light{background:#fafaf4}.ttr-dark{background:#1a1a1a;color:#fff}
.ttr-in{width:min(1320px,90%);margin:0 auto;position:relative}
.ttr-sec .ttr-h{font-family:"Urbanist",Sans-serif;font-size:24px;font-weight:600;line-height:1.3em;letter-spacing:0;color:#000;margin:0 0 20px}
.ttr-dark .ttr-h{color:#fff;text-transform:uppercase}
.ttr-text>*{margin:0 0 1em}.ttr-text>*:last-child{margin-bottom:0}
.ttr-text h3,.ttr-text h4,.ttr-text h5,.ttr-text h6{font-size:20px;font-weight:600;line-height:1.5em;color:inherit;margin:1.4em 0 .4em}
.ttr-light .ttr-text h3,.ttr-light .ttr-text h4{color:#000}
.ttr-text a{color:#ff6310;text-decoration:underline;text-underline-offset:2px}
.ttr-dark .ttr-text a{color:#fd7c47}
.ttr-text strong,.ttr-text b{font-weight:600}
.ttr-text ul,.ttr-text ol{list-style:none;padding:0}
.ttr-text li{position:relative;padding-left:34px;margin:0 0 12px}
.ttr-text ul>li::before{content:"";position:absolute;left:0;top:3px;width:21px;height:21px;border-radius:50%;background:#ff6310 ${CHECK} center/13px no-repeat}
.ttr-text ol{counter-reset:ttr}.ttr-text ol>li{counter-increment:ttr}
.ttr-text ol>li::before{content:counter(ttr);position:absolute;left:0;top:2px;width:22px;height:22px;border-radius:50%;background:#ff6310;color:#fff;font-size:13px;font-weight:600;line-height:22px;text-align:center}
.ttr-text li ul,.ttr-text li ol{margin-top:10px}
.ttr-narrow,.ttr-intro .ttr-text{max-width:80%}
.ttr-intro .ttr-text{font-size:18px;line-height:1.6em}
.ttr-split{display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.ttr-flip .ttr-media{order:-1}
.ttr-long{align-items:start}.ttr-long .ttr-media{position:sticky;top:110px}
.ttr-media .ttr-photo{display:block;width:100%;height:auto;max-width:100%;aspect-ratio:1/1;object-fit:cover}
.ttr-cards-wrap{display:grid;grid-template-columns:5fr 7fr;gap:72px;align-items:center}
.ttr-cards{display:grid;grid-template-columns:1fr 1fr;gap:48px 40px}
.ttr-icon{display:block;width:64px;height:64px;margin:0 0 18px}
.ttr-sec .ttr-card-h{font-family:"Urbanist",Sans-serif;font-size:20px;font-weight:600;line-height:1.5em;color:#fff;margin:0 0 10px}
.ttr-light .ttr-card-h{color:#000}.ttr-light .ttr-icon{filter:invert(1)}
.ttr-light+.ttr-light{border-top:1px solid #e7e4d8}
.ttr-cards-wrap:not(:has(.ttr-cards-side)){grid-template-columns:1fr}
.ttr-faq .ttr-h{text-align:center;text-transform:uppercase}
.ttr-faq-intro{text-align:center;max-width:1040px;margin:0 auto 40px}
.ttr-faq-list{margin-top:40px}.ttr-faq-intro+.ttr-faq-list{margin-top:0}
.ttr-q{margin:0 0 25px}
.ttr-q summary{display:flex;justify-content:space-between;align-items:center;gap:20px;cursor:pointer;list-style:none;font-size:20px;font-weight:600;line-height:1.5em;color:#000}
.ttr-q summary::-webkit-details-marker{display:none}
.ttr-q-icon{flex:none;width:14px;height:14px;display:flex}.ttr-q-icon svg{width:14px;height:14px;fill:#000}
.ttr-q .ttr-q-minus,.ttr-q[open] .ttr-q-plus{display:none}.ttr-q[open] .ttr-q-minus{display:block}
.ttr-q-a{padding:25px 0 0}
.ttr-cta{position:relative;display:flex;align-items:flex-end;min-height:560px;overflow:hidden;color:#fff}
.ttr-cta .ttr-cta-bg{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:center 60%}
.ttr-cta::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(17,21,24,.25) 0%,rgba(17,21,24,.82) 75%)}
.ttr-cta .ttr-in{z-index:2}
.ttr-cta .ttr-h{letter-spacing:2px;max-width:900px}
.ttr-cta .ttr-text{max-width:728px}
.ttr-actions{display:flex;flex-wrap:wrap;gap:14px;margin:28px 0 0}
.ttr-btn{display:inline-block;background:#FFFFFF30;color:#fff;border:2px solid #fff;border-radius:18px;padding:12px 28px;font-size:15px;font-weight:600;line-height:1.3;text-decoration:none;transition:background .2s,color .2s}
.ttr-btn:hover,.ttr-btn:focus{background:#fff;color:#111518}
@media(max-width:1024px){.ttr-split,.ttr-cards-wrap{gap:48px}.ttr-sec .ttr-h{font-size:22px}}
@media(max-width:767px){.ttr-sec{padding:64px 0}.ttr-in{width:88%}
.ttr-split,.ttr-cards-wrap{grid-template-columns:1fr;gap:32px}.ttr-flip .ttr-media{order:0}.ttr-long .ttr-media{position:static}
.ttr-media .ttr-photo{aspect-ratio:4/3}.ttr-narrow,.ttr-intro .ttr-text{max-width:none}.ttr-intro .ttr-text{font-size:16px}
.ttr-cards{grid-template-columns:1fr;gap:36px}
.ttr-faq .ttr-h{text-align:start}.ttr-faq-intro{text-align:start}.ttr-q summary{font-size:18px}
.ttr-cta{min-height:460px}.ttr-btn{text-align:center}}
</style>`;

/* ---------------- detection ---------------- */

/** True when a node is page-929's element `elId`, by its elId field or its template's class. */
const isElement = (n: Fields | undefined, elId: string) => !!n && (n.elId === elId || new RegExp(`\\belementor-element-${elId}\\b`).test(String(n.tpl || "")));

/** An Elementor container (a section the page was built with). */
const isContainer = (n: Fields) => n._type === "elContainer" || /^\s*<div class="elementor-element[^"]*\be-con\b/.test(String(n.tpl || ""));

/** A top-level node TTR OS wrote as text: the page fixer's elRichText, or a loose heading or text node. */
export function isPlainNode(n: Fields) {
  return !!n && typeof n === "object" && !isContainer(n);
}

/** The child nodes of a container: the array its template prints with [[@nodes:...]]. */
function childNodes(n: Fields | undefined): Fields[] | undefined {
  const field = /\[\[@nodes:(\w+)\]\]/.exec(String(n?.tpl || ""))?.[1] || "children";
  const kids = n?.[field];
  return Array.isArray(kids) ? (kids as Fields[]) : undefined;
}

const isTextOrHeading = (k: Fields) =>
  k._type === "elText" || k._type === "elHeading" || k._type === "elRichText" || /\belementor-widget-(text-editor|heading)\b/.test(String(k.tpl || ""));

/**
 * A new TTR OS page: page-929's hero (aa10001), then either one body container (aa20001) holding only heading and
 * text widgets (v2), or loose text nodes. Returns the article's nodes, or null. page-929 itself has nine sections.
 */
export function newPageBody(content: Fields[]): Fields[] | null {
  if (!isElement(content[0], "aa10001") || content.length < 2) return null;
  const rest = content.slice(1);
  if (rest.length === 1 && isElement(rest[0], "aa20001")) {
    const kids = childNodes(rest[0]);
    return kids?.length && kids.every(isTextOrHeading) ? kids : null;
  }
  return rest.every(isPlainNode) ? rest : null;
}

/** True for a new page TTR OS wrote (hero, then its body container or loose text), not an existing page with added sections. */
export function isTtrNewPage(content: unknown): boolean {
  return Array.isArray(content) && content.length > 0 && newPageBody(content as Fields[]) !== null;
}

/**
 * Marks a page laid out by this template, for the TTR OS design check (TTR-3659). Same value as the live branch's
 * guard in optimize.ts, which keys on the body container this template replaces.
 */
export const TTR_DESIGN = "ideal-v2";

/** Puts data-ttr-design on <body> once. */
export function withDesignMark(html: string): string {
  if (/<body\b[^>]*\bdata-ttr-design=/.test(html)) return html;
  return html.replace(/<body\b/, `<body data-ttr-design="${TTR_DESIGN}"`);
}

/** True for content TTR OS wrote: a new page, or an existing page with sections the page fixer added. */
export function isTtrBody(content: unknown): content is Fields[] {
  if (!Array.isArray(content) || !content.length) return false;
  const list = content as Fields[];
  return newPageBody(list) !== null || list.some(isPlainNode);
}

/* ---------------- layout ---------------- */

export type PageInfo = { title?: string; path?: string; h1?: string };

type Laid = { html: string; last: Tone; closing: { title: string; body: Block[] } | null; faq: string };

/**
 * Lays out a run of the writer's sections. `start` is the tone of the section above. The FAQ and the closing call
 * to action are handed back so a new page can print them at its end, in the service pages' order.
 */
/** The writer's H2 sections with kicker headings folded in, and the index of the closing call to action (-1: none). */
export function outline(list: Block[]): { merged: Section[]; ctaAt: number } {
  const all = sections(list);
  // A FAQ heading followed by question headings of the same level: the questions are its items.
  // Any other heading with no words of its own (a kicker) opens the next section.
  const merged: Section[] = [];
  for (let i = 0; i < all.length; i++) {
    const s = all[i];
    if (s.title && !s.body.length && FAQ_TITLE.test(plainText(s.title))) {
      const body: Block[] = [];
      while (i + 1 < all.length && all[i + 1].title && isQuestion(all[i + 1].title!)) {
        const q = all[++i];
        body.push({ tag: "h3", html: `<h3>${q.title}</h3>`, inner: q.title! }, ...q.body);
      }
      merged.push({ title: s.title, body });
      continue;
    }
    if (s.title && !s.body.length && i + 1 < all.length && all[i + 1].title) {
      const next = all[i + 1];
      all[i + 1] = { title: s.title, body: [{ tag: "h3", html: `<h3>${next.title}</h3>`, inner: next.title! }, ...next.body] };
      continue;
    }
    merged.push(s);
  }
  // The closing call to action: the last section titled "book / schedule / call ...", when it is short.
  const ctaAt = merged.findLastIndex((s) => s.title && CTA_TITLE.test(plainText(s.title)) && !FAQ_TITLE.test(plainText(s.title)) && s.body.length <= 4);
  return { merged, ctaAt };
}

function layRun(list: Block[], start: Tone, photos: PhotoPicker, holdFaq: boolean): Laid {
  const { merged, ctaAt } = outline(list);
  let tone: Tone = start;
  let flip = false;
  let closing: Laid["closing"] = null;
  let faqHtml = "";
  const out: string[] = [];
  merged.forEach((s, i) => {
    // Only a closing section: nothing but FAQs may follow it.
    if (i === ctaAt && merged.slice(i + 1).every(isFaq)) {
      closing = { title: s.title!, body: s.body };
      return;
    }
    if (isFaq(s)) {
      const qa = faqItems(s.body)!;
      const html = faq(s.title, qa.lead, qa.items);
      if (holdFaq) faqHtml += html;
      else {
        out.push(html);
        tone = "light";
      }
      return;
    }
    const p = parts(s.body);
    if (p.parts.length >= 2 && p.parts.length <= 8 && p.parts.every((x) => x.body.length > 0 && plainText(x.title).length <= 90)) {
      tone = tone === "dark" ? "light" : "dark";
      out.push(cards(tone, s.title, p.lead, p.parts));
      return;
    }
    tone = tone === "dark" ? "light" : "dark";
    out.push(split(tone, s.title, s.body, photos.pick(`${s.title || ""} ${plainText(join(s.body)).slice(0, 400)}`), flip));
    flip = !flip;
  });
  return { html: out.join(""), last: tone, closing, faq: faqHtml };
}

const render = (nodes: Fields[], ctx: RenderContext) => nodes.map((n) => renderTpl(n.tpl, n, ctx)).join("");

/** The photos an existing page already shows (img src in its templates and image fields). */
function pagePhotos(content: Fields[]) {
  const json = JSON.stringify(content);
  return [...json.matchAll(/\/wp-content\/uploads\/[^"\\\s]+?\.(?:webp|png|jpe?g)/gi)].map((m) => m[0]);
}

/** The tone of the section a node sits under (dark for a photo or dark colour), from lib/generated/section-tones.json. */
function toneAbove(content: Fields[], at: number): Tone {
  for (let i = at - 1; i >= 0; i--) {
    const n = content[i];
    if (!isContainer(n)) continue;
    const id = (typeof n.elId === "string" && tones[n.elId] ? n.elId : /elementor-element-([0-9a-f]+)/.exec(String(n.tpl || ""))?.[1]) || "";
    return tones[id] || "light";
  }
  return "dark"; // the top of a page is its hero photo
}

const HOME_LINE = "The Art of Exceptional Smiles";

/**
 * The home page (Kia, Dec 15, TTR-4469): the sections TTR OS added show at the end of the page, after the page's own
 * sections (the CMS keeps them where they were put); the first one shows the practice's front desk; and no call to
 * action band is added after them (the header keeps the booking button and the phone number). Words are unchanged.
 */
const lobby = photoBySrc("/wp-content/uploads/2026/07/office-lobby-web.jpg");
const HOME = { path: "/", photo: lobby ? { ...lobby, focus: "88% 50%" } : null };

/**
 * The page's content nodes with everything TTR OS wrote laid out in the site's components. Returns the content
 * unchanged (the same array) for a page TTR OS has not touched.
 */
export function designTtrContent(content: Fields[] | undefined, ctx: RenderContext, page: PageInfo = {}): Fields[] | undefined {
  if (!content || !isTtrBody(content)) return content;
  icon = 0;
  const topic = `${page.title || ""} ${(page.path || "").replace(/[/-]+/g, " ")}`;
  const body = newPageBody(content);

  if (body) {
    // A new page: the full content page template (lib/site/ttr-page.ts) replaces page-929's hero and body.
    const list = blocks(render(body, ctx));
    if (!list) return content;
    const h1 = plainText(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(renderTpl(content[0].tpl, content[0], ctx))?.[1] || "") || String(page.title || "");
    if (TEMPLATE) return [raw(contentPage(list, { ...page, h1 }))];
    const photos = new PhotoPicker(topic);
    const firstH2 = list.findIndex((b) => isHeading(b, "12"));
    const intro = firstH2 < 0 ? [] : list.slice(0, firstH2);
    const rest = firstH2 < 0 ? list : list.slice(firstH2);
    const introHtml = intro.length ? band("light", "ttr-intro", textCol(join(intro))) : "";
    const laid = layRun(rest, intro.length ? "light" : "dark", photos, true);
    const closing = laid.closing as Laid["closing"];
    const cta = ctaBand(closing?.title || HOME_LINE, closing?.body || [], photos.pick("treatment room comfort"));
    return [content[0], raw(STYLE + introHtml + laid.html + laid.faq + cta)];
  }

  // An existing page: each run of added nodes becomes the site's sections where TTR OS placed it, and the last run
  // ends with the call to action band.
  const home = page.path === HOME.path;
  if (home) content = [...content.filter((n) => !isPlainNode(n)), ...content.filter(isPlainNode)];
  const photos = new PhotoPicker(topic, pagePhotos(content.filter(isContainer)), home ? HOME.photo : null);
  const lastRun = content.findLastIndex(isPlainNode);
  const out: Fields[] = [];
  let styled = false;
  let i = 0;
  while (i < content.length) {
    if (!isPlainNode(content[i])) {
      out.push(content[i++]);
      continue;
    }
    const from = i;
    while (i < content.length && isPlainNode(content[i])) i++;
    const run = content.slice(from, i);
    const list = blocks(render(run, ctx));
    if (!list) {
      out.push(...run);
      continue;
    }
    const laid = layRun(list, toneAbove(content, from), photos, false);
    const closing = laid.closing as Laid["closing"];
    const cta = closing ? ctaBand(closing.title, closing.body, photos.pick(`${closing.title} treatment room comfort`)) : i - 1 === lastRun && !home ? ctaBand(HOME_LINE, [], photos.pick("treatment room comfort")) : "";
    out.push(raw((styled ? "" : STYLE) + laid.html + cta));
    styled = true;
  }
  return out;
}

/** A node that prints finished HTML (no slots are read in it). */
function raw(html: string): Fields {
  return { _type: "ttrDesigned", tpl: "[[@html:html]]", html };
}

