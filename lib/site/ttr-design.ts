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
 * Kia's rule (Nov 30): a TTR OS page must look like the client's own best service pages. These pages match
 * /dental-fillings-in-mclean-va/ (page-929), whose frame and stylesheet (post-929.css) they already use: the
 * article is printed in that page's own Elementor sections, so post-929.css styles it exactly as there.
 * - the banner (aa10001) is kept as TTR OS wrote it
 * - the opening text (before the first H2) is the light intro section (aa20001, text aa20003)
 * - each H2 section alternates the dark (aa30001: uppercase white heading aa30002, text aa30003) and light
 *   (aa20001: heading aa20002, text aa20003) sections, with a calm reading width for the text
 * - related services (a "related / other services" section of links) as quiet text cards, no images
 * - then, in that page's order: the call to action band (aa60001: the article's closing "book / schedule"
 *   section, else the home page's line, with the site's buttons), the FAQ section (aa70001 > aa70002, heading
 *   aa70003, intro aa70004, accordion 08f4373) and the contact row (address, phone and hours from the footer)
 * - no photos in the body (the band keeps its dark colour without page-929's stock photo)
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

/**
 * A section with page-929's own Elementor container, so post-929.css styles it exactly as on
 * /dental-fillings-in-mclean-va/ (aa20001 light, aa30001 dark, aa60001 call to action, aa70001 FAQ).
 */
function container(elId: string, cls: string, inner: string) {
  return `<div class="elementor-element elementor-element-${elId} e-flex e-con-boxed e-con e-parent ttr-sec ${cls}" data-id="${elId}" data-element_type="container" data-e-type="container" data-settings="{&quot;background_background&quot;:&quot;classic&quot;}"><div class="e-con-inner">${inner}</div></div>`;
}

/** A child container of page-929 (aa70002 holds the FAQ). */
function child(elId: string, inner: string) {
  return `<div class="elementor-element elementor-element-${elId} e-flex e-con-boxed e-con e-child" data-id="${elId}" data-element_type="container" data-e-type="container"><div class="e-con-inner">${inner}</div></div>`;
}

/** A heading widget; with page-929's widget id it takes that page's heading style. */
function heading(tag: string, html: string, cls = "", elId = id()) {
  return `<div class="elementor-element elementor-element-${elId} elementor-widget elementor-widget-heading ${cls}" data-id="${elId}" data-element_type="widget" data-e-type="widget" data-widget_type="heading.default"><${tag} class="elementor-heading-title elementor-size-default">${html}</${tag}></div>`;
}

/** A text widget; with page-929's widget id it takes that page's text style. */
function text(html: string, cls = "", elId = id()) {
  if (!html.trim()) return "";
  return `<div class="elementor-element elementor-element-${elId} elementor-widget elementor-widget-text-editor ttr-text ${cls}" data-id="${elId}" data-element_type="widget" data-e-type="widget" data-widget_type="text-editor.default">${html}</div>`;
}

const MINUS =
  '<svg aria-hidden="true" class="e-font-icon-svg e-fas-minus" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M416 208H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h384c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z"></path></svg>';
const PLUS =
  '<svg aria-hidden="true" class="e-font-icon-svg e-fas-plus" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M416 208H272V64c0-17.67-14.33-32-32-32h-32c-17.67 0-32 14.33-32 32v144H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h144v144c0 17.67 14.33 32 32 32h32c17.67 0 32-14.33 32-32V304h144c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z"></path></svg>';

/** The site's FAQ accordion (Elementor nested accordion, as on page-929), first item open. */
function accordion(items: Sub[]) {
  const w = "08f4373";
  const list = items
    .map((it, n) => {
      const item = `e-n-accordion-item-ttr${n}`;
      const region = "c1775d2";
      return `<details id="${item}" class="e-n-accordion-item"${n === 0 ? ' open=""' : ""}><summary class="e-n-accordion-item-title" data-accordion-index="${n + 1}" tabindex="0" aria-expanded="${n === 0}" aria-controls="${item}"><span class="e-n-accordion-item-title-header"><div class="e-n-accordion-item-title-text"> ${it.title} </div></span><span class="e-n-accordion-item-title-icon"><span class="e-opened">${MINUS}</span><span class="e-closed">${PLUS}</span></span></summary><div role="region" aria-labelledby="${item}" class="elementor-element elementor-element-${region} e-con-full e-flex e-con e-child" data-id="${region}" data-element_type="container" data-e-type="container">${text(join(it.body), "", "81390b7")}</div></details>`;
    })
    .join("");
  return `<div class="elementor-element elementor-element-${w} elementor-widget__width-inherit elementor-widget elementor-widget-n-accordion ttr-acc" data-id="${w}" data-element_type="widget" data-e-type="widget" data-settings="{&quot;default_state&quot;:&quot;expanded&quot;,&quot;max_items_expended&quot;:&quot;one&quot;,&quot;n_accordion_animation_duration&quot;:{&quot;unit&quot;:&quot;ms&quot;,&quot;size&quot;:400,&quot;sizes&quot;:[]}}" data-widget_type="nested-accordion.default"><div class="e-n-accordion" aria-label="Accordion. Open links with Enter or Space, close with Escape, and navigate with Arrow Keys">${list}</div></div>`;
}

const BUTTONS = `<p class="ttr-actions"><a class="ttr-btn ttr-btn-solid" href="/appointment/">Schedule Appointment</a><a class="ttr-btn" href="tel:+17034420442">(703) 442-0442</a></p>`;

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
  return container("aa20001", "ttr-contact", `<div class="ttr-contact-row">${cols.join("")}</div>`);
}

/** The call to action band, page-929's aa60001 (heading aa60002, text aa60003), with the site's two buttons. */
function ctaBand(title: string, body: Block[]) {
  return container("aa60001", "ttr-cta", `${heading("h2", title, "", "aa60002")}${text(join(body), "", "aa60003")}${BUTTONS}`);
}

/* ---------------- styles ---------------- */

/**
 * Only what post-929.css does not already give these sections: a calm reading width for the text, readable
 * text whatever inline colour the article carries, lists, H3s inside the text, the related-service cards, the
 * contact row, the buttons (the home page's "Schedule Appointment" button style) and the call to action band
 * without its photo (no photos in the body).
 */
const STYLE = `<style id="ttr-design">
.ttr-sec .ttr-text{max-width:760px}
.ttr-sec .ttr-text [style*="color"],.ttr-sec .elementor-heading-title [style*="color"],.ttr-sec .elementor-heading-title *{color:inherit!important}
.ttr-light .ttr-text{color:#111518}.ttr-dark .ttr-text{color:rgba(255,255,255,.88)}
.ttr-text p{margin:0 0 16px}.ttr-text p:last-child,.ttr-text ul:last-child{margin-bottom:0}
.ttr-text h3,.ttr-text h4{font-size:20px;font-weight:700;line-height:1.3em;margin:28px 0 8px;color:inherit;letter-spacing:0}
.ttr-dark .ttr-text h3,.ttr-dark .ttr-text h4{color:#fff;text-transform:uppercase;font-size:18px}
.ttr-text a{color:inherit;text-decoration:underline;font-weight:700}
.ttr-light .ttr-text a{color:#c2410c}
.ttr-text ul,.ttr-text ol{margin:0 0 16px;padding-left:1.3em}.ttr-text li{margin-bottom:8px}
.ttr-text svg{width:1em;height:1em}
.ttr-cards{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-top:6px;max-width:760px}
.ttr-card{border-top:3px solid var(--theme-palette-color-1,#ff6310);padding-top:14px}
.ttr-card .ttr-text{font-size:16px}
.elementor-929 .elementor-element.elementor-element-08f4373.ttr-acc{--n-accordion-icon-normal-color:#111518;--n-accordion-icon-active-color:#111518}
.ttr-acc .ttr-text{max-width:none}
.ttr-faq-intro{max-width:760px;margin:0 auto}
.ttr-contact{--padding-top:40px;--padding-bottom:40px;border-top:1px solid #e6e3da}
.ttr-contact-row{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;align-items:start;width:100%}
.ttr-contact-item{font-size:16px;line-height:1.6em;color:#111518}
.ttr-contact-item p{margin:0}.ttr-contact-item a{color:#111518;text-decoration:none;font-weight:700}
.ttr-contact-title{font-weight:700}
.elementor-929 .elementor-element.ttr-cta{--min-height:0px;--padding-top:90px;--padding-bottom:90px;background-image:none!important;background-color:#1a1a1a}
.elementor-929 .elementor-element.ttr-cta::before{display:none}
.ttr-cta .ttr-text{color:#fff;max-width:728px}
.ttr-actions{display:flex;flex-wrap:wrap;gap:14px;margin:12px 0 0}
.ttr-btn{display:inline-block;background:#FFFFFF30;color:#fff;border:2px solid #fff;border-radius:18px;padding:12px 28px;font-size:15px;font-weight:600;text-decoration:none;line-height:1.3}
.ttr-btn:hover{background:#fff;color:#111518}
.ttr-btn-solid{background:var(--theme-palette-color-1,#ff6310);border-color:var(--theme-palette-color-1,#ff6310)}
@media(max-width:1024px){.ttr-sec{--padding-left:20px;--padding-right:20px}}
@media(max-width:767px){.ttr-contact-row,.ttr-cards{grid-template-columns:1fr;gap:18px}.elementor-929 .elementor-element.ttr-cta{--padding-top:60px;--padding-bottom:60px}}
</style>`;

/* ---------------- page ---------------- */

/** A top-level node TTR OS printed as plain text: anything that is not an Elementor container. */
export function isPlainNode(n: Fields) {
  return n._type !== "elContainer" && !/^\s*<div class="elementor-element[^"]*\be-con\b/.test(n.tpl || "");
}

/**
 * TTR OS v2 pages (newPage template, ttr-portal migration 0685): page-929's hero container (aa10001), then its
 * body container (aa20001) holding the article as a flat run of widgets: text widgets (aa20003: paragraphs and
 * lists) and heading widgets (all reusing aa10002, printed as H2 or H3), the FAQ as an H2 followed by H3
 * question and text answer pairs. Some drafts hold the whole article in one text widget. page-929 itself has
 * nine top-level sections, so no page made in Elementor has this two-container shape.
 */
/** True when a node is page-929's element `elId`, by its elId field or its template's class. */
const isElement = (n: Fields | undefined, elId: string) => !!n && (n.elId === elId || new RegExp(`\\belementor-element-${elId}\\b`).test(String(n.tpl || "")));

/** The child nodes of a container: the array its template prints with [[@nodes:...]] (children on page-929). */
function childNodes(n: Fields | undefined): Fields[] | undefined {
  const field = /\[\[@nodes:(\w+)\]\]/.exec(String(n?.tpl || ""))?.[1] || "children";
  const kids = n?.[field];
  return Array.isArray(kids) ? (kids as Fields[]) : undefined;
}

/** A text or heading widget, by its type or by its template. */
const isTextOrHeading = (k: Fields) =>
  k._type === "elText" || k._type === "elHeading" || /\belementor-widget-(text-editor|heading)\b/.test(String(k.tpl || ""));

function v2Body(content: Fields[]): Fields[] | null {
  if (content.length !== 2) return null;
  const [hero, body] = content;
  const kids = childNodes(body);
  if (!isElement(hero, "aa10001") || !isElement(body, "aa20001") || !kids?.length) return null;
  // The article: one text widget, or a flat run of text (aa20003) and heading (aa10002, H2 and H3) widgets.
  if (!kids.every(isTextOrHeading)) return null;
  return kids;
}

/**
 * Temporary (TTR-3311): what the matcher sees on a draft, printed as an HTML comment by /api/preview only
 * (private, noindex), so the real draft's stored shape can be read. Remove once the real drafts match.
 */
export function ttrDebug(kind: string, content: unknown): string {
  const list = Array.isArray(content) ? (content as Fields[]) : [];
  const desc = (n: Fields) => {
    const cls = /elementor-element-([a-z0-9]+)/.exec(String(n?.tpl || ""))?.[1] || "";
    const w = /elementor-widget-([a-z-]+)/.exec(String(n?.tpl || ""))?.[1] || "";
    const kids = childNodes(n);
    return `${n?._type ?? "?"}#${n?.elId ?? "-"}/${cls || "-"}${w ? `(${w})` : ""}${kids ? `[${kids.length}:${kids.slice(0, 12).map((k) => `${k?._type ?? "?"}#${k?.elId ?? "-"}`).join(",")}]` : ""}`;
  };
  const text = `ttr-design: kind=${kind} isArray=${Array.isArray(content)} nodes=${list.length} matched=${ttrNodes(content) !== null} v2=${v2Body(list) !== null} top=${list.map(desc).join(" | ")}`;
  return `<!-- ${text.replace(/--/g, "- -").replace(/>/g, "&gt;")} -->`;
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

/** A light (aa20001) or dark (aa30001) section of page-929, with that page's heading and text widgets. */
function section(dark: boolean, inner: (h: (tag: string, html: string) => string, t: (html: string) => string) => string) {
  const [box, head, body] = dark ? ["aa30001", "aa30002", "aa30003"] : ["aa20001", "aa20002", "aa20003"];
  return container(box, dark ? "ttr-dark" : "ttr-light", inner((tag, html) => heading(tag, html, "", head), (html) => text(html, "", body)));
}

/**
 * page-929's sections for a run of plain nodes, or null when its markup cannot be read (printed as before).
 * The article's closing "book / schedule" section and its FAQ are handed back for the end of the page.
 */
function designRun(html: string): { sections: string; closing: Closing; faq: string } | null {
  const list = blocks(html);
  if (!list) return null;
  // A heading with no text of its own opens the next section instead of standing alone.
  const all: (Section & { kicker?: string })[] = [];
  let kicker = "";
  for (const sec of sections(list)) {
    if (sec.title && !sec.body.length) {
      kicker += sec.title.trim() ? `<${sec.titleTag || "h2"}>${sec.title}</${sec.titleTag || "h2"}>` : "";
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
  let faq = "";
  let n = 0;
  all.forEach((s, i) => {
    const title = s.title ?? "";
    // A heading that had no text of its own is printed with the next section, as its first heading.
    const lead = (k: string) => (k ? blocks(k)?.map((b) => heading(b.tag, b.inner)).join("") ?? "" : "");
    if (i === ctaAt) {
      closing = { title, body: s.body };
      if (s.kicker) out.push(section(n++ % 2 === 1, () => lead(s.kicker!)));
      return;
    }
    const heads = subs(s.body).parts;
    const qa = title && (FAQ_TITLE.test(plainText(title)) || (heads.length >= 2 && heads.every((p) => isQuestion(p.title)))) && faqItems(s.body);
    if (qa) {
      // page-929's FAQ section: aa70001 > aa70002 with the heading aa70003, the intro aa70004 and the accordion.
      faq = container(
        "aa70001",
        "ttr-light ttr-faq",
        child("aa70002", `${heading(s.titleTag || "h2", title, "", "aa70003")}${text(join(qa.lead), "ttr-faq-intro", "aa70004")}${accordion(qa.items)}`),
      );
      return;
    }
    const dark = n++ % 2 === 1;
    const related = title && RELATED_TITLE.test(plainText(title)) && s.body.some((b) => linkList(b));
    out.push(
      section(dark, (h, t) => {
        const head = `${lead(s.kicker ?? "")}${title ? h(s.titleTag || "h2", title) : ""}`;
        return related ? `${head}${textCards(s.body)}` : `${head}${t(join(s.body))}`;
      }),
    );
  });
  return { sections: out.join(""), closing, faq };
}

/**
 * The page's content nodes with the article laid out in page-929's sections, then, as on that page, the call to
 * action band, the FAQ and (from the footer) the contact row. Containers (the banner) are kept as they are.
 * Returns the content unchanged for any page that is not a TTR OS page.
 */
export function designTtrContent(content: Fields[] | undefined, ctx: RenderContext, footer?: Fields | null): Fields[] | undefined {
  const nodes = ttrNodes(content);
  if (!nodes) return content;
  uid = 0;
  const out: Fields[] = [];
  let closing: Closing = null;
  let faq = "";
  let run: Fields[] = [];
  const flush = () => {
    if (!run.length) return;
    const html = run.map((n) => renderTpl(n.tpl, n, ctx)).join("");
    const designed = designRun(html);
    if (designed == null) out.push(...run);
    else {
      out.push(raw(designed.sections));
      closing = designed.closing ?? closing;
      faq = designed.faq || faq;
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
  out.push(raw(STYLE + (band ? ctaBand(band.title, band.body) : ctaBand("The Art of Exceptional Smiles", [])) + faq + contactRow(footerContact(footer))));
  return out;
}

/** A node that prints finished HTML (no slots are read in it). */
function raw(html: string): Fields {
  return { _type: "ttrDesigned", tpl: "[[@html:html]]", html };
}

