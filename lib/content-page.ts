/**
 * Page additions (Sanity type "pageAddition", sanity/schemas in sanity/schemaTypes/pageAddition.ts; TTR-3983, ported
 * from the Alpha Hardscapes site). TTR OS fixes a page it cannot edit as text, such as the 16 pages whose H1 or
 * opening words are built in code (the blog, its nine posts, the Areas We Serve page and the five town pages), by
 * saving an addition for its address. The site applies it on top of the page's own copy:
 * - the H1 text replaced (`h1`);
 * - the opening words under the banner replaced (`intro`), one sentence in them changed (`firstSentence`, matched
 *   across bold and link spans; not found: nothing changes, so a stale draft never garbles the page), or a sentence
 *   put in front of them (`leadSentence`, after any italic byline or leading H2);
 * - sections added before the page's closing questions and call to action (on a post: joined into the article
 *   text, before its closing call to action).
 * Nothing changes on the live site until an addition is published. Pure (no Next.js imports) so the tests load it.
 */
import type { BlogPost } from "../content/blog/posts.ts";
import { escapeHtml } from "./render/html.ts";
import { renderPortableText, type PtBlock, type PtSpan, type PtTextBlock } from "./render/portableText.ts";
import type { Fields } from "./render/template.ts";

type RichText = PtBlock[];

type SectionDoc = {
  _key?: string;
  heading?: string | null;
  body?: RichText | null;
  bullets?: (string | null)[] | null;
  image?: unknown;
  cards?: { _key?: string; title?: string | null; text?: string | null; href?: string | null }[] | null;
};

/** An addition to an existing page (Sanity type "pageAddition"). */
export type PageAdditionDoc = {
  _id: string;
  path?: string | null;
  h1?: string | null;
  /** Replaces the opening words under the banner (whole text). */
  intro?: RichText | null;
  /** In the page's opening words, the exact text `from` becomes `to`. Not found: nothing changes. */
  firstSentence?: { from?: string | null; to?: string | null } | null;
  /** A new sentence shown in front of the page's opening words, which stay. */
  leadSentence?: string | null;
  sections?: SectionDoc[] | null;
};

/** GROQ projection for a page addition. `$path` is the page address. Newest first; drafts first in a preview. */
export const PAGE_ADDITION_FIELDS = `{_id, path, h1, intro, firstSentence{from, to}, leadSentence, sections[]{_key, heading, body, bullets, cards[]{_key, title, text, href}}}`;
export const PAGE_ADDITION_QUERY = `*[_type == "pageAddition" && path == $path] | order(_updatedAt desc)[0]${PAGE_ADDITION_FIELDS}`;

/* ---------------- helpers ---------------- */

const isTextBlock = (b: unknown): b is PtTextBlock => !!b && typeof b === "object" && (b as PtBlock)._type === "block";

const hasText = (body: RichText | null | undefined): body is RichText =>
  Array.isArray(body) &&
  body.some((b) => (isTextBlock(b) ? (b.children || []).some((c) => (c.text || "").trim()) : b?._type === "htmlBlock" && stripTags(b.html || "").trim() !== ""));

const stripTags = (html: string) => html.replace(/<[^>]+>/g, "");

const span = (key: string, text: string, marks: string[] = []): PtSpan => ({ _type: "span", _key: key, text, marks });
const block = (key: string, text: string, style = "normal", listItem?: "bullet"): PtTextBlock => ({
  _type: "block",
  _key: key,
  style,
  markDefs: [],
  children: [span(`${key}s`, text)],
  ...(listItem ? { listItem, level: 1 } : {}),
});

/** An added section, as Portable Text: the H2, its text, bullets, and cards as an H3 with a line each. */
export type MappedSection = { key: string; heading: string; blocks: PtBlock[] };

/** The addition's sections (heading, text, bullets, cards) as Portable Text. Sections without a heading are left out. */
export function mapSections(list: SectionDoc[] | null | undefined, prefix = ""): MappedSection[] {
  const out: MappedSection[] = [];
  (list || []).forEach((s, i) => {
    const heading = s?.heading?.trim();
    if (!heading) return;
    const k = `${prefix}${s._key || `s${i}`}`;
    const blocks: PtBlock[] = [block(`${k}h`, heading, "h2")];
    if (hasText(s.body)) blocks.push(...s.body);
    (s.bullets || []).map((b) => (b || "").trim()).filter(Boolean).forEach((b, j) => blocks.push(block(`${k}l${j}`, b, "normal", "bullet")));
    (s.cards || []).forEach((c, j) => {
      const title = c?.title?.trim();
      if (!title) return;
      const ck = `${k}c${j}`;
      const href = c.href?.trim();
      blocks.push(
        href && /^\/([a-z0-9-]+\/)*$/.test(href)
          ? { _type: "block", _key: `${ck}h`, style: "h3", markDefs: [{ _type: "link", _key: `${ck}a`, href }], children: [span(`${ck}hs`, title, [`${ck}a`])] }
          : block(`${ck}h`, title, "h3"),
      );
      if (c.text?.trim()) blocks.push(block(`${ck}t`, c.text.trim()));
    });
    if (blocks.length > 1) out.push({ key: k, heading, blocks });
  });
  return out;
}

/** Does this addition change anything? */
export function hasAddition(doc: PageAdditionDoc | null | undefined): doc is PageAdditionDoc {
  return Boolean(
    doc &&
      (doc.h1?.trim() ||
        hasText(doc.intro) ||
        doc.leadSentence?.trim() ||
        (doc.firstSentence?.from?.trim() && doc.firstSentence.to?.trim()) ||
        mapSections(doc.sections).length),
  );
}

/* ---------------- text replacement (Portable Text) ---------------- */

/**
 * How the opening words are compared (TTR-5654). TTR OS reads the sentence off the live page, so it arrives with the page's entities
 * decoded, its spaces collapsed and its quotes as the page printed them, while the stored words may differ in those ways only.
 * Both sides are compared as: entities decoded, any run of spaces (non-breaking ones too) as one space, curly quotes and apostrophes
 * straight, and nothing else changed. Letters, words and punctuation must still match exactly, so only that one sentence is replaced.
 */
const QUOTES: Record<string, string> = { "\u2018": "'", "\u2019": "'", "\u201A": "'", "\u2032": "'", "\u201C": '"', "\u201D": '"', "\u201E": '"', "\u2033": '"' };
export function looseChar(ch: string): string {
  if (/\s/.test(ch) || ch === "\u00a0") return " ";
  return QUOTES[ch] ?? ch;
}
/** The loose form of some text, each loose character mapped to where it starts and ends in the original. */
function looseMap(text: string): { s: string; start: number[]; end: number[] } {
  let s = "";
  const start: number[] = [];
  const end: number[] = [];
  for (const m of text.matchAll(/&#?[a-zA-Z0-9]+;|[\s\S]/gu)) {
    const raw = m[0];
    const ch = looseChar(raw.length > 1 && raw.startsWith("&") ? (decodeEntity(raw) ?? raw) : raw);
    for (const c of raw.length > 1 && !raw.startsWith("&") ? [...raw] : [ch]) {
      if (c === " " && s.endsWith(" ")) { end[end.length - 1] = m.index! + raw.length; continue; }
      s += c;
      start.push(m.index!);
      end.push(m.index! + raw.length);
    }
  }
  return { s, start, end };
}
/** The loose form of a sentence to look for. */
export const looseText = (t: string) => looseMap(t).s.trim();
/** Pure: where `from` is in `text`, compared loosely (above), as offsets in the original text. Null when it isn't there. */
export function findLoose(text: string, from: string): { at: number; end: number } | null {
  const want = looseText(from);
  if (!want) return null;
  const m = looseMap(text);
  const i = m.s.indexOf(want);
  if (i < 0) return null;
  return { at: m.start[i], end: m.end[i + want.length - 1] };
}

/**
 * Replaces the first `from` in a paragraph's spans, also when it crosses bold or link spans. Inside one span: replaced
 * in place, keeping that span's marks. Across spans: the text before and after keeps its marks and the new words go
 * between them as plain text. Returns null when `from` is not in the paragraph.
 */
export function replaceAcrossSpans<S extends { _type: string; _key?: string; text?: string; marks?: string[] }>(kids: S[], from: string, to: string): S[] | null {
  const texts = kids.map((c) => (typeof c.text === "string" ? c.text : ""));
  const hit = findLoose(texts.join(""), from);
  if (!hit) return null;
  const { at, end } = hit;
  const starts: number[] = [];
  texts.reduce((n, t) => (starts.push(n), n + t.length), 0);
  const si = starts.findIndex((st, k) => at >= st && at < st + texts[k].length);
  const ei = starts.findIndex((st, k) => end > st && end <= st + texts[k].length);
  if (si < 0 || ei < 0) return null;
  if (si === ei) return kids.map((c, k) => (k === si ? { ...c, text: texts[k].slice(0, at - starts[k]) + to + texts[k].slice(end - starts[k]) } : c));
  const before = texts[si].slice(0, at - starts[si]);
  const after = texts[ei].slice(end - starts[ei]);
  const out: S[] = [...kids.slice(0, si)];
  if (before) out.push({ ...kids[si], text: before });
  out.push({ _type: "span", _key: `${kids[si]._key || "s"}-new`, text: to, marks: [] } as unknown as S);
  if (after) out.push({ ...kids[ei], text: after });
  return [...out, ...kids.slice(ei + 1)];
}

/* ---------------- text replacement (HTML) ---------------- */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "\u2013", mdash: "\u2014", hellip: "…" };

function decodeEntity(e: string): string | null {
  if (e[1] === "#") {
    const n = /^&#x/i.test(e) ? parseInt(e.slice(3, -1), 16) : parseInt(e.slice(2, -1), 10);
    return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : null;
  }
  return ENTITIES[e.slice(1, -1)] ?? null;
}

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
type Tok = { raw: string; at: number; tag?: string; close?: boolean; open?: boolean };

function tokenize(html: string): Tok[] {
  const out: Tok[] = [];
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+|</g)) {
    const raw = m[0];
    const t: Tok = { raw, at: m.index! };
    const tm = /^<(\/?)([a-zA-Z][\w-]*)/.exec(raw);
    if (tm) {
      t.tag = tm[2].toLowerCase();
      t.close = tm[1] === "/";
      t.open = !t.close && !VOID.has(t.tag) && !/\/>$/.test(raw);
    } else if (raw.startsWith("<!--")) t.tag = "!";
    out.push(t);
  }
  return out;
}

/** The visible characters of some HTML (entities decoded, whitespace runs as one space), each mapped to its source. */
function visibleChars(toks: Tok[], fromOffset: number) {
  const chars: { ch: string; tok: number; start: number; end: number }[] = [];
  toks.forEach((t, ti) => {
    if (t.tag || t.at < fromOffset) return;
    for (const m of t.raw.matchAll(/&#?[a-zA-Z0-9]+;|[\s\S]/g)) {
      const ch = m[0].length > 1 ? (decodeEntity(m[0]) ?? m[0]) : m[0];
      const norm = looseChar(ch);
      if (norm === " " && chars.length && chars[chars.length - 1].ch === " ") continue;
      chars.push({ ch: norm, tok: ti, start: m.index!, end: m.index! + m[0].length });
    }
  });
  return chars;
}


/**
 * Replaces the first `from` (visible text) at or after `fromOffset` in some HTML, also across tags (bold, links).
 * Inside one text run: replaced in place. Across tags: the text before and after keeps its tags, and the new words go
 * between them, outside any tag that opened or closed inside the match. Returns null when `from` is not there.
 */
export function replaceInHtml(html: string, from: string, to: string, fromOffset = 0): string | null {
  const toks = tokenize(html);
  const chars = visibleChars(toks, fromOffset);
  const want = looseText(from);
  const at = want ? chars.map((c) => c.ch).join("").indexOf(want) : -1;
  if (at < 0) return null;
  const a = chars[at];
  const b = chars[at + want.length - 1];
  const esc = escapeHtml(to);
  if (a.tok === b.tok) {
    const t = toks[a.tok];
    return html.slice(0, t.at) + t.raw.slice(0, a.start) + esc + t.raw.slice(b.end) + html.slice(t.at + t.raw.length);
  }
  const stack: Tok[] = [];
  const closers: Tok[] = [];
  for (const t of toks.slice(a.tok + 1, b.tok)) {
    if (!t.tag || t.tag === "!") continue;
    if (t.close) {
      if (stack.length && stack[stack.length - 1].tag === t.tag) stack.pop();
      else closers.push(t);
    } else if (t.open) stack.push(t);
  }
  const ta = toks[a.tok];
  const tb = toks[b.tok];
  return (
    html.slice(0, ta.at) +
    ta.raw.slice(0, a.start) +
    closers.map((t) => t.raw).join("") +
    esc +
    stack.map((t) => t.raw).join("") +
    tb.raw.slice(b.end) +
    html.slice(tb.at + tb.raw.length)
  );
}

/**
 * The opening paragraph of some HTML: the first <p> with words, not inside a <nav> (breadcrumbs) and not an italic
 * byline ("By …"). Returns where its content starts and ends, or null.
 */
export function openingParagraph(html: string): { open: string; start: number; end: number } | null {
  const navs = [...html.matchAll(/<nav\b[\s\S]*?<\/nav>/gi)].map((m) => [m.index!, m.index! + m[0].length]);
  for (const m of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const at = m.index!;
    if (navs.some(([s, e]) => at >= s && at < e)) continue;
    const inner = m[1];
    const text = stripTags(inner).replace(/&nbsp;/g, " ").trim();
    if (!text) continue;
    if (/^By\s/.test(text) && stripTags(inner.replace(/<(em|i)\b[^>]*>[\s\S]*?<\/\1>/gi, "")).trim() === "") continue;
    const open = /^<p\b[^>]*>/i.exec(m[0])![0];
    return { open, start: at + open.length, end: at + open.length + inner.length };
  }
  return null;
}

/** The first-sentence change and the lead sentence on HTML opening words. Null when nothing applied. */
function openingHtml(html: string, add: PageAdditionDoc): string | null {
  const p = openingParagraph(html);
  if (!p) return null;
  let out = html;
  let changed = false;
  const from = add.firstSentence?.from?.trim();
  const to = add.firstSentence?.to?.trim();
  if (from && to) {
    const next = replaceInHtml(out, from, to, p.start);
    if (next !== null) {
      out = next;
      changed = true;
    }
  }
  const lead = add.leadSentence?.trim();
  if (lead) {
    const q = openingParagraph(out)!;
    out = out.slice(0, q.start) + `${escapeHtml(lead)} ` + out.slice(q.start);
    changed = true;
  }
  return changed ? out : null;
}

/** The first-sentence change and the lead sentence on Portable Text opening words. Null when there are none. */
function openingPt(body: RichText, add: PageAdditionDoc): RichText | null {
  const byline = (b: PtTextBlock) =>
    (b.children || []).every((c) => !(c.text || "").trim() || (c.marks || []).some((m) => m === "em" || m === "i")) && /^\s*By\s/.test((b.children || []).map((c) => c.text || "").join(""));
  const para = (b: PtBlock): b is PtTextBlock => isTextBlock(b) && (!b.style || b.style === "normal" || b.style === "wp-p") && !b.listItem;
  const bi = body.findIndex((b) => para(b) && b.children?.some((c) => (c.text || "").trim()) && !byline(b));
  if (bi < 0) {
    // HTML kept from WordPress (an htmlBlock): its first paragraph.
    const hi = body.findIndex((b) => b?._type === "htmlBlock" && openingParagraph(b.html || ""));
    if (hi < 0) return null;
    const html = openingHtml((body[hi] as { html: string }).html, add);
    return html === null ? null : body.map((b, i) => (i === hi ? { ...b, html } : b)) as RichText;
  }
  let out = body;
  const from = add.firstSentence?.from?.trim();
  const to = add.firstSentence?.to?.trim();
  if (from && to) {
    let done = false;
    out = out.map((b, i) => {
      if (done || i < bi || !isTextBlock(b)) return b;
      const kids = replaceAcrossSpans(b.children || [], from, to);
      if (!kids) return b;
      done = true;
      return { ...b, children: kids };
    });
  }
  const lead = add.leadSentence?.trim();
  if (lead) out = out.map((b, i) => (i === bi && isTextBlock(b) ? { ...b, children: [span("addition-lead", `${lead} `), ...(b.children || [])] } : b));
  return out;
}

/* ---------------- Elementor pages (CMS pages and the built-in town pages) ---------------- */

/** The child nodes of a node: the array its template prints with [[@nodes:...]] (default "children"). */
function kidsField(n: Fields): string | null {
  const field = /\[\[@nodes:(\w+)\]\]/.exec(String(n.tpl || ""))?.[1] || "children";
  return Array.isArray(n[field]) ? field : null;
}

const isH1 = (n: Fields) => typeof n.title === "string" && /<h1\b[^>]*>\s*\[\[@\w+:title\]\]\s*<\/h1>/.test(String(n.tpl || ""));
const isText = (n: Fields) => Array.isArray(n.body) && /\[\[@rich:body\]\]/.test(String(n.tpl || ""));

/** Maps the nodes of a tree depth first (children before the next sibling). `fn` returns the node to keep. */
function mapTree(list: Fields[], fn: (n: Fields) => Fields): Fields[] {
  return list.map((n) => {
    const m = fn(n);
    const field = kidsField(m);
    return field ? { ...m, [field]: mapTree(m[field] as Fields[], fn) } : m;
  });
}

const isContainer = (n: Fields) => n._type === "elContainer" || /^\s*<div class="elementor-element[^"]*\be-con\b/.test(String(n.tpl || ""));
const json = (n: Fields) => JSON.stringify(n);
const isFaqBlock = (n: Fields) => isContainer(n) && /"_type":"elAccordion"|elementor-widget-(n-accordion|accordion|toggle)/.test(json(n));
const small = (n: Fields) => (json(n).match(/"elId"/g) || []).length <= 10;
/** A call-to-action section: its heading asks to book or call. */
const isCtaHeading = (n: Fields) => isContainer(n) && !isFaqBlock(n) && small(n) && /"_type":"elHeading"[^{}]*?"title":"(Schedule|Book|Let.s Discuss|Ready|Call|Contact)\b/i.test(json(n));
/** The page's last section as a call to action: a button or a booking or phone link. */
const isCtaLast = (n: Fields) => isContainer(n) && !isFaqBlock(n) && small(n) && /elementor-widget-button|href=\\"(\/appointment\/|tel:)/.test(json(n));

/**
 * Where the page's closing questions and call to action start (added sections go before them): the first FAQ or
 * call-to-action section among the page's last four sections, below the H1's section (service pages end with the
 * call to action, the FAQ and two shared blocks; the town pages with the FAQ and the call to action). None: the end.
 */
export function closingStart(content: Fields[]): number {
  const hero = content.findIndex((n) => /<h1\b/.test(json(n)));
  let at = content.length;
  for (let i = content.length - 1; i > Math.max(hero, content.length - 5); i--) {
    const n = content[i];
    if (!isContainer(n)) break;
    if (isFaqBlock(n) || isCtaHeading(n) || (i === content.length - 1 && isCtaLast(n))) at = i;
  }
  return at;
}

/** An Elementor page's content (its node tree) with the addition applied. Everything else stays as it is. */
export function applyAdditionToContent(content: Fields[], add: PageAdditionDoc): Fields[] {
  const h1 = add.h1?.trim();
  const intro = hasText(add.intro) ? add.intro : null;
  const opening = !intro && (Boolean(add.firstSentence?.from?.trim() && add.firstSentence?.to?.trim()) || Boolean(add.leadSentence?.trim()));
  let seenH1 = false;
  let textDone = false;
  let out = mapTree(content, (n) => {
    if (!seenH1 && isH1(n)) {
      seenH1 = true;
      return h1 ? { ...n, title: h1 } : n;
    }
    // The opening words: the first text with a paragraph after the H1 (in the banner or the section after it).
    if (seenH1 && !textDone && isText(n)) {
      const body = n.body as RichText;
      if (!body.some((b) => (isTextBlock(b) && (!b.style || b.style === "normal" || b.style === "wp-p") && !b.listItem && hasText([b])) || (b?._type === "htmlBlock" && openingParagraph(b.html)))) return n;
      textDone = true;
      if (intro) return { ...n, body: introLike(body, intro) };
      if (opening) {
        const next = openingPt(body, add);
        return next ? { ...n, body: next } : n;
      }
    }
    return n;
  });
  // No opening words after the H1: the new ones go right after it.
  if (intro && seenH1 && !textDone) {
    let placed = false;
    const place = (list: Fields[]): Fields[] =>
      list.flatMap((n) => {
        if (!placed && isH1(n)) {
          placed = true;
          return [n, { _type: "elRichText", _key: "addition-intro", tpl: "[[@rich:body]]", body: intro }];
        }
        const field = kidsField(n);
        return field ? [{ ...n, [field]: place(n[field] as Fields[]) }] : [n];
      });
    out = place(out);
  }
  const extra = mapSections(add.sections, "add-");
  if (extra.length) {
    // One node per section, as the TTR OS page fixer writes them; lib/site/ttr-design.ts lays them out.
    const nodes: Fields[] = extra.map((s) => ({ _type: "elRichText", _key: `ttrsec-${s.key}`, tpl: "[[@rich:body]]", body: s.blocks }));
    const at = closingStart(out);
    out = [...out.slice(0, at), ...nodes, ...out.slice(at)];
  }
  return out;
}

/** New opening words in place of a text's own; WordPress' paragraph styling (white text on a photo) is kept. */
function introLike(body: RichText, intro: RichText): RichText {
  const html = body.find((b): b is { _type: "htmlBlock"; html: string } => b?._type === "htmlBlock" && !!openingParagraph(b.html));
  const open = html ? openingParagraph(html.html)!.open : "";
  if (!open || open === "<p>") return intro;
  return [{ _type: "htmlBlock", _key: "addition-intro", html: renderPortableText(intro).replace(/<p>/g, open) }];
}

/* ---------------- blog posts (content/blog/posts.ts, and Sanity posts) ---------------- */

const CLOSING = /\b(book|schedule|call|contact|appointment|ready to|talk with)\b/i;

/** A blog post with the addition applied: the H1 is the title, the opening words are its short answer ("In short"). */
export function applyAdditionToPost(post: BlogPost, add: PageAdditionDoc): BlogPost {
  const h1 = add.h1?.trim();
  let out: BlogPost = { ...post, title: h1 || post.title, sections: [...post.sections] };
  if (hasText(add.intro)) out.answer = renderPortableText(add.intro);
  else if (out.answer) out.answer = openingHtml(out.answer, add) ?? out.answer;
  else if (out.sections[0] && !out.sections[0].heading) {
    // A Sanity post has no short answer: its opening words are the first paragraph of its text.
    const html = openingHtml(out.sections[0].html, add);
    if (html !== null) out.sections[0] = { ...out.sections[0], html };
  }
  const extra = mapSections(add.sections, "add-");
  if (!extra.length) return out;
  const asSection = (s: MappedSection) => ({ heading: s.heading, html: renderPortableText(s.blocks.slice(1)) });
  const last = out.sections[out.sections.length - 1];
  if (last && !last.heading) {
    // One text with its H2s inside it (a Sanity post): the new sections join it, before its closing call to action
    // (its last H2, when that part is a few lines asking to book or call).
    const html = last.html;
    const h2s = [...html.matchAll(/<h2\b/gi)].map((m) => m.index!);
    const lastH2 = h2s.length ? h2s[h2s.length - 1] : -1;
    const tail = lastH2 >= 0 ? html.slice(lastH2) : "";
    const closing = lastH2 > 0 && (tail.match(/<p\b/gi) || []).length <= 3 && !/<(ul|ol)\b/i.test(tail) && CLOSING.test(stripTags(tail));
    const at = closing ? lastH2 : html.length;
    const added = extra.map((s) => renderPortableText(s.blocks)).join("");
    out.sections[out.sections.length - 1] = { ...last, html: html.slice(0, at) + added + html.slice(at) };
    return out;
  }
  // Sections with their own headings (the repo posts): before a closing call-to-action section, else at the end.
  const closingAt = last && CLOSING.test(last.heading) && stripTags(last.html).length < 600 ? out.sections.length - 1 : out.sections.length;
  out = { ...out, sections: [...out.sections.slice(0, closingAt), ...extra.map(asSection), ...out.sections.slice(closingAt)] };
  return out;
}

/* ---------------- pages printed as one block of HTML (the blog list) ---------------- */

/** HTML page (the blog list) with the addition's H1 and opening words. Added sections go before its closing band. */
export function applyAdditionToHtml(html: string, add: PageAdditionDoc): string {
  let out = html;
  const h1 = add.h1?.trim();
  if (h1) out = out.replace(/(<h1\b[^>]*>)[\s\S]*?(<\/h1>)/i, (_m, a: string, b: string) => `${a}${escapeHtml(h1)}${b}`);
  const h1End = out.search(/<\/h1>/i);
  if (h1End >= 0) {
    const head = out.slice(0, h1End);
    const rest = out.slice(h1End);
    if (hasText(add.intro)) {
      const p = openingParagraph(rest);
      if (p) {
        const open = p.open;
        out = head + rest.slice(0, p.start - open.length) + renderPortableText(add.intro).replace(/<p>/g, open) + rest.slice(p.end + 4);
      }
    } else {
      const next = openingHtml(rest, add);
      if (next !== null) out = head + next;
    }
  }
  const extra = mapSections(add.sections, "add-");
  if (extra.length) {
    const added = extra.map((s) => `<section class="ib-group">${renderPortableText(s.blocks).replace(/<h2>/g, '<h2 class="ib-h2">')}</section>`).join("\n");
    // Before the closing "Have a question" band, in the page's boxed column.
    const band = out.search(/<(aside|section)\b[^>]*class="[^"]*\bib-(ask|band)\b/);
    const at = band >= 0 ? band : out.length;
    out = out.slice(0, at) + `<div class="ib-paper">\n\t<div class="ib-box">\n${added}\n\t</div>\n</div>\n` + out.slice(at);
  }
  return out;
}

/* ---------------- the hook ---------------- */

type Doc = Record<string, unknown> & { content?: unknown; blogHtml?: unknown };

/**
 * A resolved page with its addition (route and preview). Elementor pages get it in their node tree; pages printed as
 * one block of HTML (the blog list) in their HTML. Blog posts get it earlier, in lib/site/blog.ts resolveBlog.
 */
export function withAddition<R extends { kind: string; doc: Doc }>(resolved: R, add: PageAdditionDoc | null | undefined): R {
  if (resolved.kind !== "page" || !hasAddition(add)) return resolved;
  const doc = resolved.doc;
  if (Array.isArray(doc.content) && doc.content.length) return { ...resolved, doc: { ...doc, content: applyAdditionToContent(doc.content as Fields[], add) } };
  if (typeof doc.blogHtml === "string") return { ...resolved, doc: { ...doc, blogHtml: applyAdditionToHtml(doc.blogHtml, add) } };
  return resolved;
}
