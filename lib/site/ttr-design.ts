import { escapeHtml } from "../render/html.ts";
import { renderTpl, type Fields, type RenderContext } from "../render/template.ts";

/**
 * Design for pages TTR OS writes (TTR-3311).
 *
 * TTR OS builds a new page from the node template of /dental-fillings-in-mclean-va/ (page-929): the site's
 * banner (H1 and photo), then the article. v2 pages (ttr-portal migration 0685) hold the whole article as rich
 * text in one widget (aa20003 in container aa20001); older ones print it as plain nodes outside any Elementor
 * container. Printed as is, it is bare text, and the hero's inline white made the headings unreadable.
 *
 * Kia's direction for TTR OS pages (Nov 30): the site's banner on top, then a calm, content-first layout:
 * - one centered reading column (about 700px) with dark, clear headings and generous spacing
 * - the opening answer (the text before the first H2) as a subtle card; H2 sections split by quiet dividers
 * - related services (a "related / other services" section of links) as quiet text cards, no images
 * - near the end: the trust strip (address, phone and hours, read from the footer), the FAQ (a questions
 *   heading, or H3 questions) as the site's accordion (Elementor nested accordion), and ONE appointment band:
 *   the article's own closing "book / schedule" section when it has one, else the home page's line
 * - no photos in the body
 *
 * Only the article's words are printed, plus words the site already shows: the header's "Schedule Appointment"
 * button, the home page's "The Art of Exceptional Smiles" and the footer's address, phone and hours. Nothing is
 * added to the structured data here (an accordion of questions gets the FAQPage that lib/site/seo-pass.ts gives
 * every accordion on the site). Inline text colours in the article follow the layout, so text stays readable.
 *
 * Every page the site already has keeps its exact HTML (tests/ttr-design.test.ts checks every page of
 * content/seed.json): no Elementor page has a plain top-level node or the two-container v2 shape.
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
  return container("ttr-contact", `<div class="ttr-contact-row">${cols.join("")}</div>`);
}

/** The one appointment band: a quiet dark band with the site's two booking buttons, no photo. */
function ctaBand(title: string, body: Block[]) {
  return container("ttr-cta", `<div class="ttr-read">${heading("h2", title)}${text(join(body))}${BUTTONS}</div>`);
}

/* ---------------- styles ---------------- */

/** The site's palette and type (Blocksy palette, Urbanist), laid out as one reading column. */
const STYLE = `<style id="ttr-design">
.ttr-sec{--display:flex;--flex-direction:column;--padding-top:72px;--padding-bottom:72px;--padding-left:20px;--padding-right:20px;--gap:0px;--row-gap:0px}
.ttr-flow{background-color:#fff;color:#2b2f33}
.ttr-read{width:100%;max-width:700px;margin:0 auto}
.ttr-read .elementor-heading-title,.ttr-read .ttr-text h2,.ttr-read .ttr-text h3,.ttr-read .ttr-text h4{color:#111518;font-weight:600;line-height:1.3em}
/* H2 size and weight come from the site's own heading rule (24px, 600). */
.ttr-read h2.elementor-heading-title{margin:0 0 18px;text-transform:none}
.ttr-read .elementor-widget-heading+.elementor-widget-heading h2{margin-top:0}
.ttr-text h3{font-size:20px;font-weight:600;letter-spacing:0;margin:32px 0 10px}.ttr-text h4{font-size:18px;font-weight:600;letter-spacing:0;margin:24px 0 8px}
.ttr-text{font-size:18px;line-height:1.7em;color:inherit}
.ttr-text p{margin:0 0 18px}.ttr-text p:last-child,.ttr-text ul:last-child,.ttr-text ol:last-child{margin-bottom:0}
.ttr-sec .ttr-text [style*="color"],.ttr-sec .elementor-heading-title [style*="color"],.ttr-sec .elementor-heading-title *{color:inherit!important}
.ttr-text a{color:#c2410c;text-decoration:underline;font-weight:600}
.ttr-text ul,.ttr-text ol{margin:0 0 18px;padding-left:1.3em}
.ttr-text li{margin-bottom:10px}
.ttr-text svg{width:1em;height:1em}
.ttr-text ul{list-style:none;padding-left:0}
.ttr-text ul>li{position:relative;padding-left:30px}
.ttr-text ul>li::before{content:"";position:absolute;left:0;top:.45em;width:16px;height:16px;border-radius:50%;background:var(--theme-palette-color-1,#ff6310) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='%23fff' stroke-width='3' d='M6 12.5l4 4 8-9'/%3E%3C/svg%3E") center/11px no-repeat}
.ttr-answer{background:#fafaf4;border:1px solid #ebe8dd;border-radius:10px;padding:26px 28px;margin:0 0 56px;color:#111518}
.ttr-answer .ttr-text{font-size:19px}
.ttr-part+.ttr-part{border-top:1px solid #e6e3da;margin-top:56px;padding-top:56px}
.ttr-cards{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin:8px 0 0}
.ttr-card{background:#fafaf4;border:1px solid #ebe8dd;border-radius:10px;padding:18px 20px}
.ttr-card .ttr-text{font-size:16px;line-height:1.55em}
.ttr-card .ttr-text a{display:block;margin-bottom:4px}
.ttr-acc{width:100%;margin-top:8px;--n-accordion-title-font-size:19px;--n-accordion-title-justify-content:space-between;--n-accordion-title-flex-grow:1;--n-accordion-title-icon-order:initial;--n-accordion-item-title-space-between:0px;--n-accordion-item-title-distance-from-content:0px;--n-accordion-title-normal-color:#111518;--n-accordion-title-hover-color:#111518;--n-accordion-title-active-color:#111518;--n-accordion-icon-size:14px;--n-accordion-icon-normal-color:#111518;--n-accordion-icon-active-color:#111518;--n-accordion-padding:0px}
.ttr-acc .e-n-accordion-item-title{border-style:none;border-bottom:1px solid #e6e3da;padding:20px 0}
.ttr-acc .e-n-accordion-item-title-text{font-weight:700}
.ttr-acc .e-n-accordion-item>.e-con{border-style:none;padding:16px 0 22px}
.ttr-acc .ttr-text{font-size:17px}
.ttr-contact{background:#fafaf4;--padding-top:40px;--padding-bottom:40px}
.ttr-contact-row{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;align-items:start;max-width:960px;margin:0 auto;width:100%}
.ttr-contact-item{border-left:3px solid var(--theme-palette-color-1,#ff6310);padding-left:16px;font-size:16px;line-height:1.6em;color:#111518}
.ttr-contact-item p{margin:0}.ttr-contact-item a{color:#111518;text-decoration:none;font-weight:600}
.ttr-contact-title{font-weight:700}
.ttr-cta{background:#1a1a1a;color:#fff;text-align:center}
.ttr-cta .ttr-read .elementor-heading-title{color:#fff;margin:0 0 14px}
.ttr-cta .ttr-text{color:rgba(255,255,255,.88)}
.ttr-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin:24px 0 0}
.ttr-btn{display:inline-block;background:var(--theme-palette-color-1,#ff6310);color:#fff;border:2px solid var(--theme-palette-color-1,#ff6310);border-radius:18px;padding:12px 28px;font-size:15px;font-weight:600;text-decoration:none;line-height:1.3}
.ttr-btn:hover{background:#fff;color:#111518;border-color:#fff}
.ttr-btn-line{background:#FFFFFF30;border-color:#fff}
@media(max-width:767px){.ttr-sec{--padding-top:48px;--padding-bottom:48px}.ttr-text{font-size:17px}.ttr-answer{padding:20px;margin-bottom:40px}.ttr-answer .ttr-text{font-size:17px}.ttr-part+.ttr-part{margin-top:40px;padding-top:40px}.ttr-contact-row,.ttr-cards{grid-template-columns:1fr;gap:20px}.ttr-acc{--n-accordion-title-font-size:17px}}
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

type Closing = { title: string; body: Block[] } | null;

const RELATED_TITLE = /\b(related|other services|more services|you may also|explore|see also)\b/i;

/** A list whose items each open with a link (related services, other pages). */
function linkList(b: Block) {
  if (b.tag !== "ul" && b.tag !== "ol") return null;
  const lis = [...b.inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1].trim());
  return lis.length >= 2 && lis.every((li) => /^(<(strong|b)>\s*)?<a\s/i.test(li)) ? lis : null;
}

/** Related services as quiet text cards (no images): one card per list item, the link first. */
function textCards(body: Block[]) {
  return body
    .map((b) => {
      const lis = linkList(b);
      return lis ? `<div class="ttr-cards">${lis.map((li) => `<div class="ttr-card">${text(`<p>${li}</p>`)}</div>`).join("")}</div>` : text(b.html);
    })
    .join("");
}

/**
 * The reading column for a run of plain nodes, or null when its markup cannot be read (printed as before).
 * The article's closing "book / schedule" section, if any, is handed back for the appointment band.
 */
function designRun(html: string): { column: string; closing: Closing; faq: string[] } | null {
  const list = blocks(html);
  if (!list) return null;
  // A heading with no text of its own opens the next section instead of standing alone between dividers.
  const all: (Section & { kicker?: string })[] = [];
  let kicker = "";
  for (const sec of sections(list)) {
    if (sec.title && !sec.body.length) {
      kicker += heading(sec.titleTag || "h2", sec.title);
      continue;
    }
    all.push({ ...sec, kicker });
    kicker = "";
  }
  if (kicker) all.push({ body: [], kicker });
  // The closing call to action: the last section titled "book / schedule / call ...", unless it is long.
  const ctaAt = all
    .map((s, i) => ({ s, i }))
    .reverse()
    .find(({ s }) => s.title && CTA_TITLE.test(plainText(s.title)) && !FAQ_TITLE.test(plainText(s.title)) && s.body.length <= 4)?.i;
  const out: string[] = [];
  let closing: Closing = null;
  const faqs: string[] = [];
  all.forEach((s, i) => {
    const title = s.title ?? "";
    if (i === ctaAt) {
      closing = { title, body: s.body };
      if (s.kicker) out.push(`<section class="ttr-part">${s.kicker}</section>`);
      return;
    }
    const k = s.kicker ?? "";
    if (!title) {
      // The opening answer: the article's text before its first H2.
      if (s.body.length) out.push(`<div class="ttr-answer">${text(join(s.body))}</div>`);
      if (k) out.push(`<section class="ttr-part">${k}</section>`);
      return;
    }
    const head = k + heading(s.titleTag || "h2", title);
    const heads = subs(s.body).parts;
    const faq = (FAQ_TITLE.test(plainText(title)) || (heads.length >= 2 && heads.every((p) => isQuestion(p.title)))) && faqItems(s.body);
    if (faq) {
      // The FAQ goes after the trust strip, near the end of the page.
      faqs.push(`<section class="ttr-part ttr-faq">${head}${text(join(faq.lead))}${accordion(faq.items)}</section>`);
      return;
    }
    if (RELATED_TITLE.test(plainText(title)) && s.body.some((b) => linkList(b))) {
      out.push(`<section class="ttr-part ttr-related">${head}${textCards(s.body)}</section>`);
      return;
    }
    out.push(`<section class="ttr-part">${head}${text(join(s.body))}</section>`);
  });
  // Opening answer first, then the sections with their dividers.
  const answer = out.filter((h) => h.startsWith('<div class="ttr-answer">')).join("");
  const parts = out.filter((h) => !h.startsWith('<div class="ttr-answer">')).join("");
  return { column: container("ttr-flow", `<div class="ttr-read">${answer}${parts}</div>`), closing, faq: faqs };
}

/**
 * The page's content nodes with the article laid out as one reading column, then the contact row and one
 * appointment band. Containers (the banner) are kept as they are. Returns the content unchanged for any page
 * that is not a TTR OS page.
 */
export function designTtrContent(content: Fields[] | undefined, ctx: RenderContext, footer?: Fields | null): Fields[] | undefined {
  const nodes = ttrNodes(content);
  if (!nodes) return content;
  uid = 0;
  const out: Fields[] = [];
  let closing: Closing = null;
  const faqs: string[] = [];
  let run: Fields[] = [];
  const flush = () => {
    if (!run.length) return;
    const html = run.map((n) => renderTpl(n.tpl, n, ctx)).join("");
    const designed = designRun(html);
    if (designed == null) out.push(...run);
    else {
      out.push(raw(designed.column));
      closing = designed.closing ?? closing;
      faqs.push(...designed.faq);
    }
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
  const band = closing as Closing;
  // Near the end: the trust strip, the FAQ, then one appointment band.
  const faqBlock = faqs.length ? container("ttr-flow ttr-faqs", `<div class="ttr-read">${faqs.join("")}</div>`) : "";
  out.push(raw(STYLE + contactRow(footerContact(footer)) + faqBlock + (band ? ctaBand(band.title, band.body) : ctaBand("The Art of Exceptional Smiles", []))));
  return out;
}

/** A node that prints finished HTML (no slots are read in it). */
function raw(html: string): Fields {
  return { _type: "ttrDesigned", tpl: "[[@html:html]]", html };
}

