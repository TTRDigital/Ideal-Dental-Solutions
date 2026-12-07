import type { Fields } from "../../lib/render/template.ts";
import type { SeedDoc } from "../../lib/site/local.ts";

/**
 * Stand-in TTR OS drafts for tests and screenshots (TTR-3311), in the exact shapes TTR OS saves:
 * - a section the page fixer adds to an existing page: `{ _type: "elRichText", _key: "ttrsec…", tpl: "[[@rich:body]]",
 *   body: Portable Text }` placed among the page's sections;
 * - a new page (migration 0685): page-929's hero container holding the H1 widget, then page-929's body container
 *   holding a flat run of heading widgets (H2, H3: page-929's aa10002 template with the tag changed) and text widgets
 *   (aa20003, Portable Text), random element ids.
 * The words are not TTR OS's (the drafts are being rewritten in TTR-3473): they are taken from the site's own
 * service pages, so no new claim appears in a screenshot.
 */

type Pt = Record<string, unknown>;
let k = 0;
const key = () => `k${(++k).toString(36).padStart(4, "0")}`;

export function ptBlock(text: string, style = "normal", listItem?: "bullet" | "number"): Pt {
  return { _type: "block", _key: key(), style, markDefs: [], ...(listItem ? { listItem, level: 1 } : {}), children: [{ _type: "span", _key: key(), marks: [], text }] };
}

/** The plain text of a Portable Text array or of any field holding words. */
function words(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const b of v as Pt[]) {
    if (b?._type === "block") out.push(((b.children as Pt[]) || []).map((c) => String(c.text || "")).join(""));
    else if (b?._type === "htmlBlock") out.push(String(b.html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  }
  // Some old page text carries pasted chat markup; it is left out of the stand-ins.
  return out.filter((s) => s.trim() && !/data-turn|pointer-events/.test(s));
}

type Item = { h?: string; level?: string; text?: Pt[] };

/** A service page's article in reading order (headings, text, cards, FAQ), skipping its hero and phone-only copies. */
export function articleOf(page: SeedDoc): Item[] {
  const out: Item[] = [];
  const walk = (n: Fields) => {
    if (!n || typeof n !== "object") return;
    const tpl = String(n.tpl || "");
    if (/elementor-hidden-desktop/.test(tpl.slice(0, 300))) return;
    if (n._type === "elHeading" && typeof n.title === "string") {
      const tag = /<(h[1-6])\b/.exec(tpl)?.[1] || "h2";
      if (tag !== "h1") out.push({ h: n.title, level: tag === "h2" ? "h2" : "h3" });
      return;
    }
    if (n._type === "elText") {
      const text = words(n.body ?? n.text);
      if (text.length) out.push({ text: text.map((t) => ptBlock(t)) });
      return;
    }
    if (n._type === "elImageBox" && typeof n.title === "string") {
      out.push({ h: n.title, level: "h3" });
      if (typeof n.description === "string") out.push({ text: [ptBlock(n.description)] });
      return;
    }
    if (n._type === "accordionItem" && typeof n.title === "string") {
      out.push({ h: n.title, level: "h3" });
      const answer: string[] = [];
      const grab = (x: Fields) => {
        if (!x || typeof x !== "object") return;
        if (x._type === "elText") answer.push(...words(x.body ?? x.text));
        else if (x._type === "elHeading" && typeof x.title === "string") answer.push(x.title);
        for (const v of Object.values(x)) if (Array.isArray(v)) (v as Fields[]).forEach(grab);
      };
      for (const v of Object.values(n)) if (Array.isArray(v)) (v as Fields[]).forEach(grab);
      if (answer.length) out.push({ text: answer.map((t) => ptBlock(t)) });
      return;
    }
    for (const v of Object.values(n)) if (Array.isArray(v)) (v as Fields[]).forEach(walk);
  };
  ((page.content as Fields[]) || []).slice(1).forEach(walk);
  return out;
}

const rid = () => Math.floor(0x10000000 + Math.random() * 0xefffffff).toString(16);

/** A new TTR OS page (v2 shape) on page-929's frame, from a list of headings and text. */
export function newPage(seed: SeedDoc[], id: string, path: string, title: string, items: Item[]): SeedDoc {
  const base = seed.find((d) => d._id === "page-929")!;
  const content = base.content as Fields[];
  const h1 = (content[0].children as Fields[]).find((c) => c.elId === "aa10002")!;
  const textW = (content[1].children as Fields[]).find((c) => c.elId === "aa20003")!;
  const heading = (tag: string, t: string): Fields => ({ ...h1, _key: key(), elId: rid(), title: t, tpl: String(h1.tpl).replace(/<h1 /, `<${tag} `).replace(/<\/h1>/, `</${tag}>`) });
  const run: Fields[] = items.map((it) => (it.h ? heading(it.level || "h2", it.h) : { ...textW, _key: key(), elId: rid(), body: it.text }));
  const hero = { ...content[0], _key: key(), elId: rid(), children: [heading("h1", title)] };
  const body = { ...content[1], _key: key(), elId: rid(), children: run };
  const rest: SeedDoc = { ...base };
  delete rest.wpId;
  return { ...rest, _id: `drafts.${id}`, title, path, parent: undefined, ancestorPaths: [], content: [hero, body] } as SeedDoc;
}

/** A section the page fixer adds to an existing page. */
export function fixerSection(blocks: Pt[]): Fields {
  return { _type: "elRichText", _key: `ttrsec${key()}`, tpl: "[[@rich:body]]", body: blocks };
}

const pageAt = (seed: SeedDoc[], path: string) => seed.find((d) => d._type === "page" && d.path === path)!;
const textOf = (items: Item[]) => items.flatMap((i) => (i.text || []).map((b) => ((b.children as Pt[])[0].text as string) || ""));

/** The six pages Kia reviews, as TTR OS drafts. Returns a new seed (the original is not changed). */
export function ttrDrafts(seed: SeedDoc[]): SeedDoc[] {
  k = 0;
  const out = seed.map((d) => ({ ...d }));
  const add = (path: string, section: Fields[]) => {
    const page = out.find((d) => d.path === path)!;
    page.content = [...(page.content as Fields[]), ...section];
  };

  // Dental bonding: the cost section is an H2 and four paragraphs (TTR-3206). The heading is TTR OS's; the
  // paragraphs here are the page's own words.
  const bonding = textOf(articleOf(pageAt(seed, "/services/cosmetic-dentistry/dental-bonding/")));
  add("/services/cosmetic-dentistry/dental-bonding/", [
    fixerSection([ptBlock("How much does dental bonding cost at Ideal Dental Solutions?", "h2"), ...bonding.slice(0, 4).map((t) => ptBlock(t))]),
  ]);

  // Invisalign: an H2, a paragraph and a list (TTR-1151).
  const inv = articleOf(pageAt(seed, "/services/cosmetic-dentistry/invisalign/"));
  const invTitles = inv.filter((i) => i.level === "h3").map((i) => i.h!);
  add("/services/cosmetic-dentistry/invisalign/", [
    fixerSection([ptBlock("How long does Invisalign take at Ideal Dental Solutions?", "h2"), ptBlock(textOf(inv)[0]), ...invTitles.slice(0, 5).map((t) => ptBlock(t, "normal", "bullet")), ptBlock(textOf(inv)[1])]),
  ]);

  // Gum disease treatment: a section and an FAQ (TTR-1312).
  const gum = articleOf(pageAt(seed, "/services/periodontic-dentistry/gum-disease-treatment/"));
  const gumText = textOf(gum);
  const qa: Pt[] = [];
  for (let i = 0; i < gum.length; i++) if (gum[i].h?.endsWith("?") && gum[i + 1]?.text) qa.push(ptBlock(gum[i].h!, "h3"), ...gum[i + 1].text!);
  add("/services/periodontic-dentistry/gum-disease-treatment/", [
    fixerSection([ptBlock("What are the signs of gum disease?", "h2"), ptBlock(gumText[0]), ptBlock(gumText[1]), ptBlock("Frequently asked questions about gum disease treatment", "h2"), ...qa.slice(0, 8)]),
  ]);

  // The three new pages: their article is a real service page's, in the v2 shape.
  const fromPage = (path: string) => {
    const items = articleOf(pageAt(seed, path));
    // A FAQ heading over the accordion questions, as TTR OS writes it.
    const firstQ = items.findIndex((i, n) => i.h?.endsWith("?") && items[n - 1]?.h && /question|faq/i.test(items[n - 1].h!));
    return items.map((i, n) => (n === firstQ - 1 ? { ...i, level: "h2" } : i));
  };
  out.push(newPage(seed, "ttr-seo-cosmetic-cost", "/cosmetic-dentistry-cost/", "Cosmetic Dentistry Cost: What Shapes the Price", fromPage("/services/cosmetic-dentistry/")));
  out.push(newPage(seed, "ttr-seo-same-day-dentures", "/same-day-dentures/", "Same Day Dentures Near Me: What to Know", fromPage("/services/restorative-dentistry/dentures/")));
  out.push(newPage(seed, "ttr-seo-implants-tysons", "/dental-implants-tysons/", "Dental Implants in Tysons, VA", fromPage("/services/dental-implants-dentistry/")));
  return out;
}
