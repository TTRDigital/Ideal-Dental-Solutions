import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * One added section (TTR OS). Deliberately flat so TTR OS can write it in one go. The site prints it as an H2 with
 * its text, bullets and cards (H3 with a line each) in the design of its service pages (lib/site/ttr-design.ts),
 * with a photo from the site's own library. On a blog post it joins the article text.
 */
export const contentSection = defineType({
  name: "contentSection",
  title: "Section",
  type: "object",
  fields: [
    defineField({ name: "heading", title: "Heading (H2)", type: "string", validation: (r) => r.required() }),
    defineField({ name: "body", title: "Text", type: "richText" }),
    defineField({ name: "bullets", title: "Bullet points (optional)", type: "array", of: [defineArrayMember({ type: "string" })] }),
    defineField({
      name: "image",
      title: "Photo (optional)",
      type: "wpImage",
      description: "Not printed yet: the site picks a fitting photo from its own library for each section.",
    }),
    defineField({
      name: "cards",
      title: "Cards (optional, 2 to 6)",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "contentCard",
          title: "Card",
          fields: [
            defineField({ name: "title", type: "string", validation: (r) => r.required() }),
            defineField({ name: "text", type: "text", rows: 3 }),
            defineField({ name: "href", title: "Link (optional)", type: "string", description: "A page on this site, e.g. /services/dental-implants-dentistry/" }),
          ],
          preview: { select: { title: "title", subtitle: "text" } },
        }),
      ],
    }),
  ],
  preview: { select: { title: "heading" } },
});

/**
 * An addition to one of the site's pages, keyed by its address (TTR OS approved page changes, TTR-3983). Made for
 * the pages whose H1 and opening words are built in code (the blog and its posts, the town pages), and it works on
 * every other page too. The page keeps its own copy; the addition can replace its H1 and the opening words under
 * the banner, and adds sections before the page's closing questions and call to action (lib/content-page.ts).
 * Nothing on the live page changes until the addition is published; a signed TTR OS preview shows the draft.
 */
export const pageAddition = defineType({
  name: "pageAddition",
  title: "Page addition",
  type: "document",
  fields: [
    defineField({
      name: "path",
      title: "Page address",
      type: "string",
      description: "The existing page this adds to, e.g. /locations/tysons/ or /blog/cost-of-dental-implants/. It never creates a page.",
      validation: (r) => r.required().regex(/^\/([a-z0-9-]+\/)*$/, { name: "lowercase address with slashes" }),
    }),
    defineField({ name: "h1", title: "New main heading (optional)", type: "string", description: "Replaces the page's H1 text. Leave empty to keep it." }),
    defineField({ name: "intro", title: "New opening words (optional)", type: "richText", description: "Replaces the opening words under the banner (added there if the page has none)." }),
    defineField({
      name: "firstSentence",
      title: "Change one sentence in the opening words (optional)",
      type: "object",
      description: "The exact text in “From” becomes “To”. If “From” is not found on the page, nothing changes.",
      fields: [defineField({ name: "from", title: "From", type: "text", rows: 2 }), defineField({ name: "to", title: "To", type: "text", rows: 2 })],
    }),
    defineField({ name: "leadSentence", title: "New first sentence (optional)", type: "text", rows: 2, description: "Shown in front of the page's opening words, which stay." }),
    defineField({ name: "sections", title: "Added sections", type: "array", of: [defineArrayMember({ type: "contentSection" })], description: "Shown before the page's questions and closing call to action." }),
  ],
  orderings: [{ title: "Address", name: "path", by: [{ field: "path", direction: "asc" }] }],
  preview: { select: { title: "path", subtitle: "h1" } },
});
