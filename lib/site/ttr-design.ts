import { escapeHtml } from "../render/html.ts";
import { renderTpl, type Fields, type RenderContext } from "../render/template.ts";

/**
 * Design for pages TTR OS writes (TTR-3311).
 *
 * TTR OS builds a new page from the node template of /dental-fillings-in-mclean-va/ (page-929): the
 * site's hero container (H1 and photo), then the body as plain text nodes (heading and text widgets,
 * or raw HTML) straight under the page, outside any Elementor container. Printed as is they are bare
 * paragraphs on white. This lays that body out with the site's own section design, the one the
 * service pages use (page-929's sections and stylesheet values):
 *
 * - each H2 starts a section; sections alternate the light (#fafaf4) and dark (#1a1a1a) bands
 * - a section made of H3 sub-parts, or of a list of "Label: text" items, becomes a row of columns
 * - a section titled as questions (FAQ) becomes the site's FAQ accordion (Elementor nested accordion)
 * - a closing "book / schedule / call" section becomes the call to action band with the photo
 * - the book-an-appointment band (when the body has none) and the contact row (address, phone and
 *   hours, read from the footer) close the page
 *
 * Only the body's own words are printed, plus words the site already shows on every page: the header's
 * "Schedule Appointment" button, the home page's "The Art of Exceptional Smiles" and the footer's
 * address, phone and working hours. Nothing is added to the structured data here (an accordion of
 * questions gets the FAQPage that lib/site/seo-pass.ts gives every accordion on the site).
 *
 * Every page the site already has keeps its exact HTML: Elementor never prints a widget outside a
 * container, so no existing page has a plain node at the top level (tests/ttr-design.test.ts renders
 * every page of content/seed.json both ways).
 */

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const UNWRAP = new Set(["div", "section", "article", "main", "header", "footer"]);

type Block = { tag: string; html: string; inner: string };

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

const plainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const isHeading = (b: Block, levels: string) => new RegExp(`^h[${levels}]$`).test(b.tag);

type Sub = { title: string; body: Block[] };
type Section = { title?: string; titleTag?: string; body: Block[] };

/** H2 sections; anything before the first H2 is the intro. */
function sections(list: Block[]): Section[] {
  const out: Section[] = [{ body: [] }];
  for (const b of list) {
    if (isHeading(b, "12")) out.push({ title: b.inner.trim(), titleTag: b.tag, body: [] });
    else out[out.length - 1].body.push(b);
  }
  return out.filter((s) => s.title || s.body.length);
}

/** H3/H4 parts of a section: the lead before the first one, then each part. */
function subs(body: Block[]): { lead: Block[]; parts: Sub[] } {
  const lead: Block[] = [];
  const parts: Sub[] = [];
  for (const b of body) {
    if (isHeading(b, "3456")) parts.push({ title: b.inner.trim(), body: [] });
    else if (parts.length) parts[parts.length - 1].body.push(b);
    else lead.push(b);
  }
  return { lead, parts };
}

const FAQ_TITLE = /\b(faqs?|frequently asked|questions)\b/i;
const CTA_TITLE = /\b(book|schedule|appointment|call us|contact us|request|get started|visit us)\b/i;
const isQuestion = (html: string) => plainText(html).endsWith("?");

/** A paragraph that is only a question in bold ("<p><strong>How long ...?</strong></p>"). */
const boldQuestion = (b: Block) =>
  b.tag === "p" && /^\s*<(strong|b)>[\s\S]*<\/\1>\s*$/.test(b.inner) && isQuestion(b.inner) && plainText(b.inner).length <= 200;

/** Question and answer pairs, from H3 questions or bold question paragraphs. */
function faqItems(body: Block[]): { lead: Block[]; items: Sub[] } | null {
  const { lead, parts } = subs(body);
  if (parts.length >= 2) return { lead, items: parts };
  const items: Sub[] = [];
  const intro: Block[] = [];
  for (const b of body) {
    if (boldQuestion(b)) items.push({ title: b.inner.replace(/<\/?(strong|b)>/g, "").trim(), body: [] });
    else if (items.length) items[items.length - 1].body.push(b);
    else intro.push(b);
  }
  return items.length >= 2 ? { lead: intro, items } : null;
}

/** "Label: text" list items (the label in bold or before a colon), for a row of columns. */
function labelledItems(b: Block): Sub[] | null {
  if (b.tag !== "ul" && b.tag !== "ol") return null;
  const lis = [...b.inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1].trim());
  if (lis.length < 3 || lis.length > 8) return null;
  const out: Sub[] = [];
  for (const li of lis) {
    const bold = /^<(strong|b)>([\s\S]{2,90}?)<\/\1>\s*[:.–—-]?\s*([\s\S]+)$/.exec(li);
    const colon = /^([^<:]{2,70}):\s+([\s\S]+)$/.exec(li);
    if (bold) out.push({ title: bold[2].replace(/[:.]\s*$/, ""), body: [{ tag: "p", html: `<p>${bold[3]}</p>`, inner: bold[3] }] });
    else if (colon) out.push({ title: colon[1], body: [{ tag: "p", html: `<p>${colon[2]}</p>`, inner: colon[2] }] });
    else return null;
  }
  return out;
}

/* ---------------- markup ---------------- */

let uid = 0;
const id = () => `ttr${(++uid).toString(36).padStart(4, "0")}`;

const join = (list: Block[]) => list.map((b) => b.html).join("");

function container(cls: string, inner: string, boxed = true) {
  const i = id();
  return `<div class="elementor-element elementor-element-${i} e-flex e-con-boxed e-con e-parent ttr-sec ${cls}" data-id="${i}" data-element_type="container" data-e-type="container">${
    boxed ? `<div class="e-con-inner">${inner}</div>` : inner
  }</div>`;
}

function heading(tag: string, html: string, cls = "") {
  const i = id();
  return `<div class="elementor-element elementor-element-${i} elementor-widget elementor-widget-heading ${cls}" data-id="${i}" data-element_type="widget" data-e-type="widget" data-widget_type="heading.default"><${tag} class="elementor-heading-title elementor-size-default">${html}</${tag}></div>`;
}

function text(html: string, cls = "") {
  if (!html.trim()) return "";
  const i = id();
  return `<div class="elementor-element elementor-element-${i} elementor-widget elementor-widget-text-editor ttr-text ${cls}" data-id="${i}" data-element_type="widget" data-e-type="widget" data-widget_type="text-editor.default">${html}</div>`;
}

const MINUS =
  '<svg aria-hidden="true" class="e-font-icon-svg e-fas-minus" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M416 208H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h384c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z"></path></svg>';
const PLUS =
  '<svg aria-hidden="true" class="e-font-icon-svg e-fas-plus" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M416 208H272V64c0-17.67-14.33-32-32-32h-32c-17.67 0-32 14.33-32 32v144H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h144v144c0 17.67 14.33 32 32 32h32c17.67 0 32-14.33 32-32V304h144c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z"></path></svg>';

/** The site's FAQ accordion (Elementor nested accordion, as on page-929), first item open. */
function accordion(items: Sub[]) {
  const w = id();
  const list = items
    .map((it, n) => {
      const item = `e-n-accordion-item-${w}${n}`;
      const region = id();
      return `<details id="${item}" class="e-n-accordion-item"${n === 0 ? ' open=""' : ""}><summary class="e-n-accordion-item-title" data-accordion-index="${n + 1}" tabindex="0" aria-expanded="${n === 0}" aria-controls="${item}"><span class="e-n-accordion-item-title-header"><div class="e-n-accordion-item-title-text"> ${it.title} </div></span><span class="e-n-accordion-item-title-icon"><span class="e-opened">${MINUS}</span><span class="e-closed">${PLUS}</span></span></summary><div role="region" aria-labelledby="${item}" class="elementor-element elementor-element-${region} e-con-full e-flex e-con e-child" data-id="${region}" data-element_type="container" data-e-type="container">${text(join(it.body))}</div></details>`;
    })
    .join("");
  return `<div class="elementor-element elementor-element-${w} elementor-widget elementor-widget-n-accordion ttr-acc" data-id="${w}" data-element_type="widget" data-e-type="widget" data-settings="{&quot;default_state&quot;:&quot;expanded&quot;,&quot;max_items_expended&quot;:&quot;one&quot;,&quot;n_accordion_animation_duration&quot;:{&quot;unit&quot;:&quot;ms&quot;,&quot;size&quot;:400,&quot;sizes&quot;:[]}}" data-widget_type="nested-accordion.default"><div class="e-n-accordion" aria-label="Accordion. Open links with Enter or Space, close with Escape, and navigate with Arrow Keys">${list}</div></div>`;
}

function columns(parts: Sub[]) {
  const n = parts.length;
  const cols = n % 3 === 0 || n >= 5 ? 3 : 2;
  const cards = parts.map((p) => `<div class="ttr-col">${heading("h3", p.title, "ttr-col-title")}${text(join(p.body))}</div>`).join("");
  return `<div class="ttr-cols ttr-cols-${cols}">${cards}</div>`;
}

/** A practice photo (the team in the office), the same photo and words the location pages use. */
const PHOTO =
  '<img class="ttr-photo" src="/wp-content/uploads/2026/07/Edited385-web.jpg" width="2000" height="1333" alt="The Ideal Dental Solutions team in the reception area" decoding="async">';

const BUTTONS = `<p class="ttr-actions"><a class="ttr-btn" href="/appointment/">Schedule Appointment</a><a class="ttr-btn ttr-btn-line" href="tel:+17034420442">(703) 442-0442</a></p>`;

export type Contact = { address?: string; phone?: string; hoursTitle?: string; hours: string[] };

/** Address, phone and working hours as the footer prints them (Site settings > Footer), so the words follow the CMS. */
export function footerContact(footer: Fields | null | undefined): Contact {
  const strings: { key: string; value: string }[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
        if ((k === "text" || k === "title") && typeof x === "string") strings.push({ key: k, value: x });
        else if (typeof x === "object") walk(x);
      }
    }
  };
  walk(footer);
  const values = strings.map((s) => s.value.trim());
  const address = values.find((v) => /\b[A-Z]{2}\s+\d{5}\b/.test(v));
  const phone = values.find((v) => /^\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}$/.test(v));
  const t = values.findIndex((v) => /hours/i.test(v));
  const hours = t >= 0 ? values.slice(t + 1).filter((v) => /(day|closed)/i.test(v) && v.length < 60) : [];
  return { address, phone, hoursTitle: t >= 0 ? values[t] : undefined, hours };
}

const MAP = "https://www.google.com/maps/search/?api=1&query=8280+Greensboro+Drive+Unit+105+McLean+VA+22102";

function contactRow(c: Contact) {
  const cols: string[] = [];
  if (c.address) cols.push(`<div class="ttr-contact-item"><p><a href="${MAP}">${escapeHtml(c.address)}</a></p></div>`);
  if (c.phone) cols.push(`<div class="ttr-contact-item"><p><a href="tel:+1${c.phone.replace(/\D/g, "")}">${escapeHtml(c.phone)}</a></p></div>`);
  if (c.hours.length)
    cols.push(`<div class="ttr-contact-item">${c.hoursTitle ? `<p class="ttr-contact-title">${escapeHtml(c.hoursTitle)}</p>` : ""}<p>${c.hours.map(escapeHtml).join("<br>")}</p></div>`);
  if (!cols.length) return "";
  return container("ttr-light ttr-contact", `<div class="ttr-contact-row">${cols.join("")}</div>`);
}

function ctaBand(title: string, body: Block[], kicker = "") {
  return container("ttr-cta", `${kicker}${heading("h2", title)}${text(join(body))}${BUTTONS}`);
}

/* ---------------- styles ---------------- */

/** page-929's section values (post-929.css) and the theme palette, for any frame the page is printed in. */
const STYLE = `<style id="ttr-design">
.ttr-sec{--display:flex;--flex-direction:column;--padding-top:80px;--padding-bottom:80px;--padding-left:0px;--padding-right:0px;--gap:20px;--row-gap:20px}
.ttr-sec.ttr-light{background-color:#fafaf4;color:#111518}
.ttr-sec.ttr-dark{background-color:#1a1a1a;color:#fff}
.ttr-sec .elementor-heading-title{font-weight:700;line-height:1.3em;margin:0}
.ttr-sec h2.elementor-heading-title{font-size:28px;text-transform:uppercase;color:inherit}
.ttr-sec h3.elementor-heading-title{font-size:20px;text-transform:uppercase;color:inherit}
.ttr-text{font-size:18px;line-height:1.6em;color:inherit}
.ttr-text p{margin:0 0 14px}.ttr-text p:last-child{margin-bottom:0}
.ttr-light,.ttr-light .elementor-heading-title,.ttr-light .ttr-text h2,.ttr-light .ttr-text h3,.ttr-light .ttr-text h4{color:#111518}
.ttr-dark .elementor-heading-title,.ttr-dark .ttr-text h2,.ttr-dark .ttr-text h3,.ttr-dark .ttr-text h4,.ttr-cta .elementor-heading-title{color:#fff}
.ttr-sec .ttr-text [style*="color"],.ttr-sec .elementor-heading-title [style*="color"]{color:inherit!important}
.ttr-sec .elementor-heading-title *,.ttr-sec .ttr-text h2 *,.ttr-sec .ttr-text h3 *,.ttr-sec .ttr-text h4 *{color:inherit!important}
.ttr-text h2,.ttr-text h3,.ttr-text h4{font-weight:700;line-height:1.3em;margin:18px 0 10px}
.ttr-media{display:grid;grid-template-columns:1fr 1fr;gap:40px 80px;align-items:center}
.ttr-media>div{display:flex;flex-direction:column;gap:20px}
.ttr-photo{width:100%;height:460px;object-fit:cover;border-radius:4px;display:block}
.ttr-text a{color:inherit;text-decoration:underline;font-weight:600}
.ttr-light .ttr-text a{color:#c2410c}
.ttr-text ul,.ttr-text ol{margin:0 0 14px;padding-left:1.3em}
.ttr-text li{margin-bottom:8px}
.ttr-text svg{width:1em;height:1em}
.ttr-text ul{list-style:none;padding-left:0}
.ttr-text ul>li{position:relative;padding-left:32px}
.ttr-text ul>li::before{content:"";position:absolute;left:0;top:.2em;width:20px;height:20px;border-radius:50%;background:var(--theme-palette-color-1,#ff6310) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='%23fff' stroke-width='3' d='M6 12.5l4 4 8-9'/%3E%3C/svg%3E") center/14px no-repeat}
.ttr-narrow{max-width:80%}
.ttr-split{display:grid;grid-template-columns:2fr 3fr;gap:20px 80px;align-items:start}
.ttr-split>.elementor-widget-heading h2{position:relative;padding-top:18px}
.ttr-split>.elementor-widget-heading h2::before{content:"";position:absolute;top:0;left:0;width:48px;height:3px;background:var(--theme-palette-color-1,#ff6310)}
.ttr-cols{display:grid;gap:40px;margin-top:30px}
.ttr-cols-2{grid-template-columns:repeat(2,1fr)}.ttr-cols-3{grid-template-columns:repeat(3,1fr)}
.ttr-col{border-top:3px solid var(--theme-palette-color-1,#ff6310);padding-top:22px}
.ttr-col .ttr-text{font-size:16px;margin-top:10px}
.ttr-dark .ttr-col .ttr-text{color:rgba(255,255,255,.85)}
.ttr-faq{--align-items:center}
.ttr-faq>.e-con-inner>.elementor-widget-heading,.ttr-faq>.e-con-inner>.ttr-text{text-align:center;width:100%}
.ttr-acc{width:100%;margin-top:20px;--n-accordion-title-font-size:20px;--n-accordion-title-justify-content:space-between;--n-accordion-title-flex-grow:1;--n-accordion-title-icon-order:initial;--n-accordion-item-title-space-between:25px;--n-accordion-item-title-distance-from-content:25px;--n-accordion-title-normal-color:#000;--n-accordion-title-hover-color:#000;--n-accordion-title-active-color:#000;--n-accordion-icon-size:15px;--n-accordion-icon-normal-color:#000;--n-accordion-icon-active-color:#000;--n-accordion-padding:0px}
.ttr-acc .e-n-accordion-item-title{border-style:none;border-bottom:1px solid #e3e1d8;padding:20px 0}
.ttr-acc .e-n-accordion-item-title-text{font-weight:700}
.ttr-acc .e-n-accordion-item>.e-con{border-style:none;padding:0 0 22px}
.ttr-acc .ttr-text{font-size:17px}
.ttr-cta{--padding-top:110px;--padding-bottom:110px;color:#fff;background:linear-gradient(270deg,rgba(17,21,24,.45) 0%,rgba(17,21,24,.8) 100%),#1a1a1a url(/wp-content/uploads/2026/07/A7402212-web.jpg-768w.webp) center/cover no-repeat}
.ttr-cta h2.elementor-heading-title{font-size:24px;letter-spacing:2px;color:#fff}
.ttr-cta .ttr-text{max-width:728px}
.ttr-actions{display:flex;flex-wrap:wrap;gap:14px;margin:10px 0 0}
.ttr-btn{display:inline-block;background:var(--theme-palette-color-1,#ff6310);color:#fff;border:2px solid var(--theme-palette-color-1,#ff6310);border-radius:18px;padding:12px 28px;font-size:15px;font-weight:600;text-decoration:none;line-height:1.3}
.ttr-btn:hover{background:#fff;color:#111518;border-color:#fff}
.ttr-btn-line{background:#FFFFFF30;border-color:#fff}
.ttr-contact{--padding-top:40px;--padding-bottom:40px}
.ttr-contact-row{display:grid;grid-template-columns:repeat(3,1fr);gap:30px;align-items:start}
.ttr-contact-item{border-left:3px solid var(--theme-palette-color-1,#ff6310);padding-left:18px;font-size:16px;line-height:1.6em}
.ttr-contact-item p{margin:0}.ttr-contact-item a{color:#111518;text-decoration:none;font-weight:600}
.ttr-contact-title{font-weight:700}
@media(min-width:768px){.ttr-cta{background-image:linear-gradient(270deg,rgba(17,21,24,.45) 0%,rgba(17,21,24,.8) 100%),url(/wp-content/uploads/2026/07/A7402212-web.jpg)}}
@media(max-width:1024px){.ttr-sec{--padding-left:20px;--padding-right:20px}.ttr-cols-3{grid-template-columns:repeat(2,1fr)}.ttr-split,.ttr-media{grid-template-columns:1fr}.ttr-photo{height:320px}}
@media(max-width:767px){.ttr-sec{--padding-top:56px;--padding-bottom:56px}.ttr-cta{--padding-top:70px;--padding-bottom:70px}.ttr-sec h2.elementor-heading-title{font-size:22px}.ttr-narrow{max-width:100%}.ttr-cols-2,.ttr-cols-3,.ttr-contact-row{grid-template-columns:1fr}.ttr-cols{gap:28px}.ttr-text{font-size:16px}.ttr-acc{--n-accordion-title-font-size:18px}}
</style>`;

/* ---------------- page ---------------- */

/** A top-level node TTR OS printed as plain text: anything that is not an Elementor container. */
export function isPlainNode(n: Fields) {
  return n._type !== "elContainer" && !/^\s*<div class="elementor-element[^"]*\be-con\b/.test(n.tpl || "");
}

/**
 * TTR OS v2 pages (newPage template, ttr-portal migration 0685): page-929's hero container (aa10001) and its
 * body container (aa20001) holding one text widget (aa20003) with the whole article as rich text. page-929
 * itself has nine sections and a heading beside that widget, so no page made in Elementor looks like this.
 */
function v2Body(content: Fields[]): Fields[] | null {
  if (content.length !== 2) return null;
  const [hero, body] = content;
  const kids = body?.children as Fields[] | undefined;
  if (hero?.elId !== "aa10001" || body?.elId !== "aa20001" || kids?.length !== 1 || kids[0]._type !== "elText") return null;
  return kids;
}

/** The page's content with a v2 body opened into its plain text widget, or null for a page that is not from TTR OS. */
function ttrNodes(content: unknown): Fields[] | null {
  if (!Array.isArray(content)) return null;
  const list = content as Fields[];
  const v2 = v2Body(list);
  if (v2) return [list[0], ...v2];
  return list.some((n) => n && typeof n === "object" && isPlainNode(n)) ? list : null;
}

/** True for a TTR OS page: a v2 page, or some top-level node is plain text (never true for a page made in Elementor). */
export function isTtrBody(content: unknown): content is Fields[] {
  return ttrNodes(content) !== null;
}

/** The designed HTML for a run of plain nodes, or null when its markup cannot be read (printed as before). */
function designRun(html: string, tone: { n: number }, closing: { cta: boolean }): string | null {
  const list = blocks(html);
  if (!list) return null;
  const out: string[] = [];
  let photoUsed = false;
  const all: (Section & { kicker?: string })[] = [];
  // A heading with no text of its own opens the next section instead of taking a band of its own.
  let kicker = "";
  for (const s of sections(list)) {
    if (s.title && !s.body.length) {
      kicker += heading(s.titleTag || "h2", s.title);
      continue;
    }
    all.push({ ...s, kicker });
    kicker = "";
  }
  if (kicker) all.push({ body: [], kicker });
  // The closing call to action: the last section titled "book / schedule / call ...", unless it is long.
  const ctaAt = all.map((s, i) => ({ s, i })).reverse().find(({ s }) => s.title && CTA_TITLE.test(plainText(s.title)) && !FAQ_TITLE.test(plainText(s.title)) && s.body.length <= 4)?.i;
  all.forEach((s, i) => {
    const title = s.title ?? "";
    const k = s.kicker ?? "";
    const titleText = plainText(title);
    if (i === ctaAt) {
      out.push(ctaBand(title, s.body, k));
      closing.cta = true;
      return;
    }
    const heads = subs(s.body).parts;
    const faq = (FAQ_TITLE.test(titleText) || (heads.length >= 2 && heads.every((p) => isQuestion(p.title)))) && faqItems(s.body);
    if (faq) {
      out.push(container("ttr-light ttr-faq", `${k}${title ? heading(s.titleTag || "h2", title) : ""}${text(join(faq.lead))}${accordion(faq.items)}`));
      tone.n = 0;
      return;
    }
    const dark = tone.n++ % 2 === 1;
    const cls = dark ? "ttr-dark" : "ttr-light";
    const { lead, parts } = subs(s.body);
    if (parts.length >= 2 && parts.length <= 9 && lead.length <= 3) {
      out.push(container(cls, `${k}${title ? heading(s.titleTag || "h2", title) : ""}${text(join(lead), "ttr-narrow")}${columns(parts)}`));
      return;
    }
    const listAt = s.body.findIndex((b) => labelledItems(b));
    if (listAt >= 0 && s.body.length - 1 <= 3) {
      const items = labelledItems(s.body[listAt])!;
      const before = s.body.slice(0, listAt);
      const after = s.body.slice(listAt + 1);
      out.push(container(cls, `${k}${title ? heading(s.titleTag || "h2", title) : ""}${text(join(before), "ttr-narrow")}${columns(items)}${text(join(after), "ttr-narrow")}`));
      return;
    }
    if (!title) {
      out.push(container(`${cls} ttr-intro`, `${k}${text(join(s.body), "ttr-narrow")}`));
      return;
    }
    if (dark && !photoUsed && s.body.length >= 1) {
      photoUsed = true;
      out.push(container(cls, `${k}<div class="ttr-media">${PHOTO}<div>${heading(s.titleTag || "h2", title)}${text(join(s.body))}</div></div>`));
      return;
    }
    if (!dark && s.body.length >= 2) {
      out.push(container(cls, `${k}<div class="ttr-split">${heading(s.titleTag || "h2", title)}${text(join(s.body))}</div>`));
      return;
    }
    out.push(container(cls, `${k}${heading(s.titleTag || "h2", title)}${text(join(s.body), "ttr-narrow")}`));
  });
  return out.join("");
}

/**
 * The page's content nodes with every run of plain nodes replaced by one designed node, plus the
 * appointment band and contact row at the end. Containers (the hero) are kept as they are. Returns
 * the content unchanged for any page that is not a TTR OS page.
 */
export function designTtrContent(content: Fields[] | undefined, ctx: RenderContext, footer?: Fields | null): Fields[] | undefined {
  const nodes = ttrNodes(content);
  if (!nodes) return content;
  uid = 0;
  const out: Fields[] = [];
  const tone = { n: 0 };
  const closing = { cta: false };
  let run: Fields[] = [];
  const flush = () => {
    if (!run.length) return;
    const html = run.map((n) => renderTpl(n.tpl, n, ctx)).join("");
    const designed = designRun(html, tone, closing);
    if (designed == null) out.push(...run);
    else out.push(raw(designed));
    run = [];
  };
  for (const n of nodes) {
    if (isPlainNode(n)) run.push(n);
    else {
      flush();
      out.push(n);
    }
  }
  flush();
  const end = (closing.cta ? "" : ctaBand("The Art of Exceptional Smiles", [])) + contactRow(footerContact(footer));
  out.push(raw(STYLE + end));
  return out;
}

/** A node that prints finished HTML (no slots are read in it). */
function raw(html: string): Fields {
  return { _type: "ttrDesigned", tpl: "[[@html:html]]", html };
}

