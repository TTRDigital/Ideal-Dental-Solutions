/**
 * Small repairs to the rendered page. The words come from the CMS, which wins over content/seed.json, so they are
 * mended here as they are read. Each repair looks for the exact old words: once the CMS has other words, it does nothing.
 */

const TEL = "tel:+17034420442";
/** The look of the number in the menu (bold, no underline), in the colour of its section. The padding makes it easier to tap, and the margin keeps it from moving anything. */
const CALL_STYLE = "color:inherit;font-weight:700;text-decoration:none;padding:12px 0;margin:-12px 0";

/** Comments, whole elements whose words are never linked, single tags, and the text between them. */
const TOKENS = /<!--[\s\S]*?-->|<(a|button|script|style|noscript|textarea|select|svg)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1>|<(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/gi;
const NUMBER = /\(703\)(?:\s|&nbsp;)*442-0442/g;

/** Pages whose own text shows the number without a link. On every other page only the footer does. */
const WHOLE_PAGE = new Set(["/", "/appointment/"]);

/**
 * The practice's number, where it is plain text, becomes a link that calls. Numbers that are already in a link stay as they are.
 * `path` is the page's address, or "" for search results.
 */
export function linkPhone(html: string, path: string) {
  const start = WHOLE_PAGE.has(path) ? html.indexOf("<body") : html.lastIndexOf('<footer data-elementor-type="footer"');
  if (start < 0) return html;
  const linked = html.slice(start).replace(TOKENS, (token) => (token.startsWith("<") ? token : token.replace(NUMBER, (n) => `<a href="${TEL}" style="${CALL_STYLE}">${n}</a>`)));
  return html.slice(0, start) + linked;
}

/** Notes about what people search for, written for us and not for patients: /locations/tysons/ and /locations/falls-church/. */
const WORDS: [string, string][] = [
  ["These are the services people in Tysons search for most often.", "We provide these services for patients in Tysons."],
  ["Gum graft surgery is one of the services people in Falls Church search for most often. We provide:", "For patients from Falls Church, we provide:"],
];

/** Where the `<div>` that opens at `start` ends. */
function divEnd(html: string, start: number) {
  let depth = 0;
  for (const m of html.slice(start).matchAll(/<div\b|<\/div>/g)) {
    depth += m[0] === "</div>" ? -1 : 1;
    if (!depth) return start + m.index + m[0].length;
  }
  return -1;
}

const BOX = /^\s*<div class="[^"]*\be-child\b/;

/**
 * /locations/mclean/porcelain-dental-veneers/ promises "we have compiled answers", then lists questions with no answers,
 * right below the real questions and answers. Takes out that intro, the heading under it and the list: three boxes in a
 * row. The insurance logos after them stay. If the boxes hold anything else, such as an answer or a link, all of it stays.
 */
export function withoutUnansweredQuestions(html: string) {
  const promise = html.indexOf("we have compiled answers to the most common inquiries to help you make a confident, informed decision");
  if (promise < 0) return html;
  const start = [...html.slice(0, promise).matchAll(/<div class="[^"]*\be-child\b/g)].at(-1)?.index ?? -1;
  if (start < 0) return html;
  const boxes: string[] = [];
  let end = start;
  while (boxes.length < 3) {
    const next = BOX.test(html.slice(end, end + 500)) ? divEnd(html, html.indexOf("<div", end)) : -1;
    if (next < 0) return html;
    boxes.push(html.slice(end, next));
    end = next;
  }
  const [intro, heading, list] = boxes;
  const items = [...list.matchAll(/<span class="elementor-icon-list-text">([^<]*)<\/span>/g)].map((m) => m[1].trim());
  const onlyQuestions = items.length > 0 && items.every((q) => q.endsWith("?")) && items.length === list.split("<li").length - 1;
  const expected = intro.includes("we have compiled answers") && heading.includes("Common Patient Questions") && onlyQuestions;
  if (!expected || /<(a|img|details|form)\b/.test(intro + heading + list) || /<p\b/.test(list)) return html;
  return html.slice(0, start) + html.slice(end);
}

export function mendPage(html: string, path: string) {
  const worded = WORDS.reduce((h, [from, to]) => h.split(from).join(to), html);
  return linkPhone(withoutUnansweredQuestions(worded), path);
}
