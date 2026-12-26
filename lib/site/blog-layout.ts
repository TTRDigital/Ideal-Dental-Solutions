import { blocks, clean, faqItems, isFaq, plainText, type Block } from "./ttr-design.ts";

/**
 * Lays out an article that arrives as one run of text with its headings inside it: every post TTR OS writes in
 * Sanity (lib/site/blog.ts, postFromSanity). The posts in content/blog/posts.ts come in parts (short answer,
 * sections, questions), so they get the whole blog design; printed as one run, the same words had an empty contents
 * list, headings tight against the text above, and questions as plain paragraphs. This finds the parts:
 *
 * - each H2 starts a section, so it gets the heading style, its space and a line in the contents list;
 * - the opening paragraph is the short answer card ("In short"), when the post has no excerpt of its own;
 * - an H2 with question headings under it is the accordion;
 * - a numbered list is the numbered steps card.
 *
 * The words, their links and their order are the writer's. Only the page's look comes from here: the structured
 * data, reading time, title and description are still made from the post as saved.
 */

/** A section as printed. `title` is HTML ("" for text without a heading). */
export type ArticleSection = { title: string; html: string };
export type ArticleLayout = { answer: string; sections: ArticleSection[] };

type Element = { tag: string; start: number; openEnd: number; closeStart: number; end: number };

const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;

/** The outermost elements of an HTML fragment with their positions, or null when its tags do not balance. */
function outerElements(html: string): Element[] | null {
  const out: Element[] = [];
  const open: { tag: string; start: number; openEnd: number }[] = [];
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)\b[^>]*?(\/?)>/gi)) {
    const tag = m[2]?.toLowerCase();
    if (!tag || m[3] || VOID.test(tag)) continue;
    const end = m.index + m[0].length;
    if (!m[1]) {
      open.push({ tag, start: m.index, openEnd: end });
      continue;
    }
    const from = open.pop();
    if (from?.tag !== tag) return null;
    if (!open.length) out.push({ ...from, closeStart: m.index, end });
  }
  return open.length ? null : out;
}

/** A question heading or bold question as the accordion prints it; the first answer is open. */
export type FaqItem = { q: string; a: string };

const joined = (list: Block[]) => list.map((b) => b.html).join("");

/** Numbered lists of the section itself (not one inside another list) become the steps card. */
function withSteps(html: string): string {
  const lists = (outerElements(html) || []).filter((e) => e.tag === "ol" && html.slice(e.start, e.openEnd) === "<ol>");
  return lists.reduceRight((out, e) => `${out.slice(0, e.start)}<ol class="ib-steps">${out.slice(e.openEnd)}`, html);
}

/**
 * The parts of an article saved as one run of text, or null when it has no H2 to divide it (it then prints as it is).
 * `answer` is the post's own short answer, if any; `byline` is the author line the page already prints at the top;
 * `accordion` prints question and answer pairs.
 */
export function layoutArticle(html: string, opts: { answer: string; byline: string; accordion: (items: FaqItem[]) => string }): ArticleLayout | null {
  const elements = outerElements(html);
  const heads = elements?.filter((e) => /^h[12]$/.test(e.tag)) || [];
  if (!elements || !heads.length) return null;

  const sections = heads.map((h, i) => {
    const title = clean(html.slice(h.openEnd, h.closeStart)).trim();
    const body = html.slice(h.end, heads[i + 1]?.start ?? html.length);
    const list = blocks(body);
    const faq = list && isFaq({ title, body: list }) ? faqItems(list) : null;
    if (!faq) return { title, html: withSteps(body) };
    return { title, html: joined(faq.lead) + opts.accordion(faq.items.map((x) => ({ q: x.title, a: joined(x.body) }))) };
  });

  // The text before the first heading: its first paragraph is the short answer.
  let lead = html.slice(0, heads[0].start);
  let answer = opts.answer;
  const opening = () => outerElements(lead)?.[0];
  const first = opening();
  if (first && plainText(lead.slice(0, first.end)) === opts.byline) lead = lead.slice(first.end);
  const p = opening();
  if (p?.tag === "p") {
    const words = plainText(lead.slice(0, p.end));
    if (words && (!answer || plainText(answer) === words)) {
      answer = lead.slice(0, p.end);
      lead = lead.slice(p.end);
    }
  }
  return { answer, sections: [...(plainText(lead) || /<img\b/i.test(lead) ? [{ title: "", html: withSteps(lead) }] : []), ...sections] };
}
