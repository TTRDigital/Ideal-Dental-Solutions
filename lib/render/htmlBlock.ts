import { escapeAttr, escapeHtml } from "./html.ts";

/**
 * The HTML kept from WordPress in rich text (`htmlBlock`, TTR-6111): read on the server and printed again with allowed parts only, the same
 * allow-list as Alpha Hardscapes (#56). Render only: the HTML in Sanity is never changed.
 *
 * Kept tags: p, br, strong, em, a, ul, ol, li and the table tags (b and i become strong and em). Every other tag is dropped and its words kept
 * (Elementor's div wrappers, span, section); script, style, iframe, form and the like are dropped with what is inside them.
 * Attributes: a link keeps only its address, which must be same-site (made relative), https, tel or mailto, else the words stay without the link.
 * Classes and data attributes go. Two narrow exceptions keep the page looking the same, both from fixed lists so nothing unsafe can get through:
 * - style: only color (a hex value), font-size, line-height, letter-spacing, max-width, margins, font-weight, text-decoration and text-align,
 *   with plain values (no url(), no parentheses). WordPress set the intro words to white on the hero photos this way.
 * - Elementor's "hidden on phone / tablet / desktop" classes on a dropped wrapper move onto the parts inside it, so text WordPress showed only
 *   on a computer (the team bios on About us have a phone copy too) still shows only there.
 * Pure (no imports at run time beyond the escaping helpers) so the tests can load it.
 */

const TAGS = new Set(["p", "br", "strong", "em", "a", "ul", "ol", "li", "table", "thead", "tbody", "tfoot", "tr", "th", "td"]);
const RENAME: Record<string, string> = { b: "strong", i: "em" };
const VOID = new Set(["br", "img", "hr", "input", "meta", "link", "source", "wbr", "area", "col", "embed", "param", "track"]);
const DROP = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math", "form", "button", "select", "textarea", "video", "audio", "canvas", "head", "title"]);
const HIDE = new Set(["elementor-hidden-mobile", "elementor-hidden-tablet", "elementor-hidden-desktop"]);

const LENGTH = /^-?\d+(\.\d+)?(px|em|rem|%)?$/;
const STYLE: Record<string, RegExp> = {
  color: /^#[0-9a-f]{3,8}$/i,
  "font-size": LENGTH,
  "line-height": LENGTH,
  "letter-spacing": LENGTH,
  "max-width": LENGTH,
  "margin-top": LENGTH,
  "margin-bottom": LENGTH,
  "font-weight": /^(normal|bold|[1-9]00)$/,
  "text-decoration": /^(none|underline)$/,
  "text-align": /^(left|right|center|justify)$/,
};

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201D", ldquo: "\u201C", ndash: "\u2013", mdash: "\u2014", hellip: "\u2026", copy: "\u00a9", reg: "\u00ae", trade: "\u2122" };
export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") { const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
    return ENT[e.toLowerCase()] ?? m;
  });
}

const SITE = /^(https?:)?\/\/(www\.)?idealdentalsolutions\.com(?=[/?#]|$)/i;
/** Pure: a link's address as the site may use it, or null. Same-site links become relative; otherwise only https, tel and mailto. */
export function cleanHref(raw: string | undefined): string | null {
  const h = decode(String(raw ?? "")).replace(/[\u0000-\u0020\u007f]+/g, (m) => (m === " " ? " " : "")).trim();
  if (!h) return null;
  if (SITE.test(h)) { const local = h.replace(SITE, ""); return local.startsWith("/") ? local : `/${local}`; }
  if (h.startsWith("/") && !h.startsWith("//")) return h;
  if (h.startsWith("#") || h.startsWith("?")) return h;
  if (/^(https:\/\/[^\s"'<>]+|tel:\+?[0-9() .-]+|mailto:[^\s"'<>@]+@[^\s"'<>]+)$/i.test(h)) return h;
  return null;
}

/** Pure: the allowed declarations of a style attribute, or "" when none is left. */
export function cleanStyle(raw: string | undefined): string {
  const out: string[] = [];
  const text = decode(String(raw ?? ""));
  for (const decl of text.split(";")) {
    const at = decl.indexOf(":");
    if (at < 0) continue;
    const prop = decl.slice(0, at).trim().toLowerCase();
    const value = decl.slice(at + 1).trim();
    // kept as written (spacing and all), once the property and its value pass the list
    if (STYLE[prop]?.test(value) && /^[a-z-]+\s*:\s*[#a-z0-9.%-]+$/i.test(decl.trim())) out.push(decl.trim());
  }
  return out.length ? `${out.join(/;\s/.test(text) ? "; " : ";")};` : "";
}

type Raw = { tag: string; attrs: Record<string, string>; children: (Raw | string)[] };
/** A small, strict HTML reader: tags, attributes and text. Anything it doesn't understand stays text (and is escaped on the way out). */
function read(html: string): Raw {
  const root: Raw = { tag: "#root", attrs: {}, children: [] };
  const stack: Raw[] = [root];
  const re = /<!--[\s\S]*?(?:-->|$)|<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+|<)/g;
  for (const m of html.matchAll(re)) {
    const top = stack[stack.length - 1];
    if (m[0].startsWith("<!--")) continue;
    if (m[1]) { const tag = m[1].toLowerCase(); const at = stack.map((s) => s.tag).lastIndexOf(tag); if (at > 0) stack.length = at; continue; }
    if (m[2]) {
      const tag = m[2].toLowerCase(), attrs: Record<string, string> = {};
      for (const a of (m[3] || "").matchAll(/([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? "";
      const el: Raw = { tag, attrs, children: [] };
      top.children.push(el);
      if (!m[4] && !VOID.has(tag)) stack.push(el);
      continue;
    }
    top.children.push(m[5]);
  }
  return root;
}

const hideOf = (r: Raw) => (r.attrs.class || "").split(/\s+/).filter((c) => HIDE.has(c));

function print(r: Raw | string, hide: string[]): string {
  if (typeof r === "string") {
    const text = escapeHtml(decode(r));
    // words straight inside a hidden wrapper keep the wrapper's hiding (none in Ideal's blocks today)
    return hide.length && text.trim() ? `<p class="${hide.join(" ")}">${text}</p>` : text;
  }
  if (DROP.has(r.tag)) return "";
  const tag = RENAME[r.tag] ?? r.tag;
  if (!TAGS.has(tag)) {
    const more = [...new Set([...hide, ...hideOf(r)])];
    return r.children.map((c) => print(c, more)).join("");
  }
  if (tag === "br") return "<br>";
  const inner = r.children.map((c) => print(c, [])).join("");
  if (tag === "a") {
    const href = cleanHref(r.attrs.href);
    if (!href) return inner;
    const style = cleanStyle(r.attrs.style);
    const a = `<a href="${escapeAttr(href)}"${style ? ` style="${escapeAttr(style)}"` : ""}>${inner}</a>`;
    return hide.length ? `<p class="${hide.join(" ")}">${a}</p>` : a;
  }
  const style = cleanStyle(r.attrs.style);
  const cls = hide.length && ["p", "ul", "ol", "table"].includes(tag) ? ` class="${hide.join(" ")}"` : "";
  return `<${tag}${cls}${style ? ` style="${escapeAttr(style)}"` : ""}>${inner}</${tag}>`;
}

/** Pure: an htmlBlock's HTML with allowed parts only (above). */
export function sanitizeHtmlBlock(html: string): string {
  return read(String(html ?? "").slice(0, 100_000)).children.map((c) => print(c, [])).join("");
}
