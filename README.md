# Ideal Dental Solutions website

An exact copy of the WordPress site idealdentalsolutions.com (Blocksy theme + Elementor Pro, Yoast SEO), rebuilt on Next.js 16 with all content in Sanity (embedded Studio at `/cms`). Built by TTR Digital Marketing, on the same architecture as the Alpha Hardscapes site.

- **Identical output:** every page prints the same HTML, CSS and scripts as the WordPress site, so it looks and behaves the same (header and mobile menu, carousels, FAQ accordions, before/after galleries, the appointment form, site search). URLs are unchanged and the old redirects are kept.
- **Editable:** all text, links, images, menus, FAQs and SEO fields are in Sanity. The layout of each block stays fixed (it is stored with the block), so edits never break the design.
- **Proven:** `npm run verify` re-renders all 57 crawled URLs (51 pages, 2 category and 3 author archives, the 404 page) and 20 live search result pages, and compares them with the WordPress HTML tag by tag, head included: **77/77 identical** before the review fixes. Screenshots of every page at 1440px and 390px (lazy images forced in) match the live site pixel for pixel. The review fixes below are then applied on top by `npm run fixes`.

## Review fixes (scripts/fixes.ts)

Applied to the migrated content (idempotent; re-run after every extract):

- **Hidden content:** removed elements that were hidden on desktop, tablet and mobile: a before/after carousel section on the home and thank-you pages, and a "Digital X-Rays" technology switcher on the home page. The six "View Transformation" lightbox buttons on the home page were inside that section: they are in WordPress' HTML but never displayed (the section computes to `display: none` at every width; only the mobile, tablet and desktop breakpoints are enabled), so nothing visible was lost. The 21 before/after photos are unchanged.
- **About Us on tablets:** the bios of Dr. Sepahi, Fozia Mohamed and Tiana Norris exist in a desktop and a mobile version. WordPress hid the mobile versions only on desktop, so at 768–1024px each of them (and both of Fozia's photos) appeared twice, the second time squeezed into a narrow column. The mobile versions are now hidden on tablets too: every team member appears exactly once at every width (desktop version on desktop and tablet, mobile version on phones).
- **Saturday hours:** the Appointment page said "Sat: 8:00 – 2:00" while the footer says "Every Other Saturday: 8am – 2pm". The Appointment page now reads "Sat: 8:00 – 2:00 (every other week)". *Please confirm with the practice which is right*; if Saturdays are every week, change the footer and the business schema instead.
- **Copy-paste errors:** the McLean TMJ page said "TMJ Care in Northern VA" (now "in McLean, VA"); "Mclean" is spelled "McLean" in all headings. Other mentions were checked and are correct (the office is in McLean, which is in Northern Virginia).
- **H1s:** one H1 per page. The About pages had 12 H1s (each team member's name); the extra ones are H2s now and look exactly the same. The Dr. Adili profile had no heading and now starts with "Dr. Mehdi S. Adili, DDS, Prosthodontist".
- **Titles:** every title tag follows the page's H1 and ends with "| Ideal Dental Solutions" instead of "- idealdental". Page titles that were slugs or lower case are fixed ("tmj-tmd-treatments", "locations", "Mclean", "Before/After Page").
- **Meta descriptions:** written for all 46 indexable pages (none had one).
- **Not indexed** (still online, removed from the sitemap): the published draft "About us draft" and the duplicate "Dental Fillings in McLean, VA" (`-2`), both with a canonical to the real page; `/locations/` and `/locations/mclean/`, which are blank on the live site; the thank-you page; the two empty category archives.
- **Alt text** on all 90 content photos: doctors and hygienists by name and credential, before/after cases, and a description of each stock photo. Logos say "Ideal Dental Solutions". Icons next to their own title and divider graphics keep `alt=""` on purpose. The call-to-action background images have a description instead of the file name.
- **Menus** already pointed at the final URLs (every header, footer and in-page link answers 200 directly; `npm run audit` checks this).
- **Copyright year:** the live footer has no copyright line, so there was nothing to fix. If one is added, `{year}` in any text field prints the current year.
- **Structured data:** Yoast's graph is kept (WebPage, BreadcrumbList, WebSite) and its Organization is replaced with a **Dentist** (LocalBusiness): name, phone, address, map coordinates, opening hours, areas served (Northern Virginia, McLean, Tysons Corner, Vienna, Falls Church, Fairfax, Alexandria), logo, Facebook and Instagram, medical specialties and the 24 services. It is editable in **Site settings > Business schema**. The site search action was removed from the WebSite node. Every page's JSON-LD is validated by `npm run audit`.
  - Saturday hours are listed as 8:00–14:00 with the note "Every other Saturday" (schema.org has no alternate-week rule). The coordinates are approximate for 8280 Greensboro Drive; adjust them in Site settings if needed.
- **Favicons** at the site root (favicon.ico with 16/32/48 px, 32/192/512 px PNGs, apple-touch-icon, web manifest), rendered from the orange logo mark of the 831px header logo (`npm run favicons`). The site has no vector logo, and WordPress' site icon was an upscaled low-resolution image.
- **Social images:** a 1200x630 photo per page in `public/og/` (most pages had none).
- `<html lang="en-US">` and `<meta charset="UTF-8">` (first in the head) on every page, checked by the audit.
- **Root-relative URLs everywhere:** HTML widgets (e.g. the homepage technology section) and other HTML fields kept absolute `https://idealdentalsolutions.com/wp-content/...` image URLs; they are now root-relative like the rest of the site, so images load from this deployment before and after the domain moves. No absolute site URL is left in any content field (only canonical/Open Graph/schema URLs, which are absolute on purpose).

### TTR-900 (Oct 2026): on-page fixes

In scripts/fixes.ts (content):
- **Titles** are 60 characters or less and unique (26 were longer; two pages shared one).
- **Internal links:** 20 pages had no link from any other page. Each Northern Virginia service page and its McLean page now link to each other under the intro at the top ("In McLean? See …" / "Serving all of Northern Virginia: …"), with the location in the link text. The two McLean implant pages also link to the McLean dental implants page. The **Services** menu item opens /services/ (it was "#"), Root Canal Therapy and Night Guards are in the menu, and Dr. Adili's name on About Us links to his profile.
- **Competing pages:** /preventive-dentistry-in-northern-virginia/ (same title and H1 as /services/preventive-dentistry/, about half the same text) has a canonical to /services/preventive-dentistry/. Pages whose canonical is another page are left out of the sitemap. Merging or removing pages is the client's decision. The Search Console list is in `docs/ttr-900/competing-searches.md`.
- These content changes are in `content/seed.json`; the live CMS gets them with `npm run seed -- --force` (Editor token; done together with the team, after checking nobody has edited in /cms since).

In lib/site/seo-pass.ts (computed from each page, so it follows CMS edits):
- **FAQ structured data:** accordion items whose title is a question and that have an answer become a FAQPage in the page's JSON-LD (40 pages).
- **Default alt text** for images printed with an empty alt: the title next to the icon, or the page's H1.

### TTR-2515 (Nov 2026): titles and descriptions on the live site

The CMS has not been seeded since PR #4, so the live pages still print the old WordPress titles (29 over 65 characters in the Nov 20 sweep) although `content/seed.json` has the reviewed ones. Until the seed runs, `lib/site/seo-lengths.ts` uses the reviewed title for a page whose CMS title is over 60 characters, and the reviewed description where the CMS one is missing or outside 120 to 160 characters (og, twitter and schema copies follow). A CMS value in range always wins. Once `POST /api/admin/seed/?apply=1` has run it changes nothing and can be removed, like `lib/site/arlington.ts`. Blog titles (`content/blog/posts.ts`) and the Areas We Serve, Tysons and Dentures titles are 50 to 60 characters too.

### TTR-3311 (Dec 2026): design for everything TTR OS writes

TTR OS writes two shapes into the CMS: **new pages** (page-929's hero with the H1 over a photo, then one body container holding a flat run of heading and text widgets) and **sections the page fixer adds to existing pages** (an `elRichText` node, Portable Text, placed among the page's sections). Printed as stored, both are bare text. `lib/site/ttr-design.ts` lays them out at render time in the components of the site's service pages, so every writer's output gets the design without anyone touching it:

| Writer sends | Printed as |
| --- | --- |
| H2 and paragraphs | a band (cream #fafaf4 or dark #1a1a1a, alternating, starting opposite the section above: `lib/generated/section-tones.json`, `npm run section-tones`) with the boxed column, the site's heading style, and the text beside a real photo, sides alternating |
| bulleted / numbered list | check list / numbered circles in the site's orange |
| H2 with H3 parts (steps, benefits) | the "Why choose" block: heading and lead beside cards with the site's own icons |
| FAQ (H2 with H3 or bold questions) | the site's FAQ section: centred upper-case heading and +/- accordion, with FAQPage data (`lib/site/seo-pass.ts`) |
| closing "book / schedule / ready to" section | the call to action band (a real photo behind white text) with Schedule Appointment and the (703) 442-0442 tap-to-call |
| text before the first H2 (new pages) | the intro in the boxed column |

A new page ends with the FAQ and then the band; a run of sections added to an existing page ends with the band. When the writer sends no closing section, the band uses the home page line "The Art of Exceptional Smiles". No other words are added.

**Photos** (`lib/site/ttr-photos.ts`): only photos already in the site's media library, picked by topic words (the bonding photo on the bonding page, the aligner photo for Invisalign), never twice on a page; the practice's own office photos are the fallback. Generated images, before and after cases, team portraits and logos are excluded.

Every page the site already has renders byte for byte the same (`tests/ttr-design.test.ts`). The tests and screenshots use stand-in drafts in the exact stored shapes (`tests/fixtures/ttr-os.ts`), with words from the site's own pages. Before, after and a site service page side by side: `docs/ttr-3311/`.

### TTR-3983 (Dec 2026): page additions (TTR OS fixes for pages built in code)

16 pages have their H1 or opening words in code, not in the CMS: the blog list and its nine posts (`content/blog/posts.ts`, `lib/site/blog.ts`), Areas We Serve and the five town pages (`content/seed.json`, served while the CMS has no copy). TTR OS fixes them by saving a **Page addition** (`sanity/schemaTypes/pageAddition.ts`, in /cms under "Page additions (TTR OS)") for the page's address, as on the Alpha site:

| Field | What the page shows |
| --- | --- |
| `h1` | the new H1 text (on a post: its title) |
| `intro` | new opening words in place of the page's own (the paragraph style is kept) |
| `firstSentence` `{from, to}` | the exact visible text `from` becomes `to` in the opening words, also across bold and link tags; not found: nothing changes |
| `leadSentence` | a sentence in front of the opening words, after any breadcrumb, italic byline or leading H2 |
| `sections` | H2 sections (text, bullets, cards) before the page's closing FAQ or call to action, in the TTR-3311 design; on a post, in the article and its contents list |

`lib/content-page.ts` applies it (`withAddition` in the page route, `resolveBlog` for posts), and it works the same on every CMS page. Only a **published** addition is read (`*[_type == "pageAddition" && path == $path]`, cached and refreshed on publish like the rest); a signed TTR OS preview (`/api/preview`) shows the draft, also on the built-in pages. Until one is published, no page changes (`tests/content-page.test.ts`). The site reads project `ncba5cqx` from `sanity/env.ts`, never from a shared environment variable, so it always reads this dataset.

### TTR-5955 (Dec 2026): SEO fields outside the CMS

`seo/overrides.json` can hold a page's title, description, canonical, structured data and missing alt text, by page address (with or without the slash at the end). TTR OS writes it by pull request (back-end SEO only). `lib/seo-overrides.ts` applies it to the rendered page in `app/[[...path]]/route.ts`: the title and description exactly as written (with their Open Graph and Twitter copies), the canonical (a path is made absolute like the site's own), the entry's structured data as the page's only JSON-LD (invalid JSON, no `@type`, or ratings or reviews: ignored, the page keeps its own), and alt text only on pictures with none (before `lib/site/seo-pass.ts` fills in its own). It wins over the CMS. To go back to the page's own fields, take its entry out. With the file empty every page is byte for byte the same (`tests/seo-overrides.test.ts`). The Google Ads landing pages (their own routes) do not read it.

### TTR-4469 (Dec 2026): home page layout

On the home page only (Kia's review): the sections TTR OS adds show at the end of the page, after "Smile Reimagined", whatever their place in the CMS (the CMS order is unchanged); the first one shows the front desk photo (`office-lobby-web.jpg`); and no "The Art of Exceptional Smiles" call to action band is added after them (the header keeps the booking button and the phone number). The words are unchanged. `HOME` in `lib/site/ttr-design.ts`. The "Technology and Innovation" photos are at most 620px wide and 620px tall, whole and at their own proportions (`TECH_PHOTOS` in `lib/site/optimize.ts`).

## Speed (lib/site/optimize.ts)

Every page is rendered as WordPress printed it, then sped up on the way out (the CMS content and `npm run verify` are not affected):

- **One stylesheet per page:** the 20 or so theme and Elementor stylesheets of a page are replaced by one file with only the rules the page uses (`public/assets/page-css/`, built by `npm run optimize` from the content). Fail-safe: if the page uses a class or id whose rules were left out (for example a new kind of block added in /cms), it gets its original stylesheets back. Re-run `npm run optimize` after layout changes in the CMS.
- **Images:** WebP copies of every uploaded PNG/JPEG next to the original (`<file>.webp`, plus `<file>-768w.webp` for phones; `npm run images`): 112 MB of uploads became 6.3 MB. Every image gets its width and height and loads lazily below the first section. The first section's background (or the first slide of a slideshow) is preloaded, with the phone copy on phones. Images uploaded as WebP get a `-768w.webp` phone copy too, and a WebP upload over 300 KB is re-encoded in place at the same size (TTR-2515: six uploads of 380 KB to 1.1 MB became 22 to 111 KB). Base64 images pasted into the content (PNG photos inside SVG icons, about 94 KB of HTML per service page) are served from `public/assets/inline/` instead (`lib/generated/inline-images.json`, same bytes). The footer logo keeps its proportions in its 144x75 box (`object-fit: contain`).
- **Fonts:** Urbanist is served from this site (`public/assets/fonts`, OFL) and preloaded, instead of two Google Fonts stylesheets.
- **Scripts:** the theme and Elementor scripts run exactly in WordPress' order, never deferred (deferring them broke the form handler on fast connections); only jQuery and jQuery Migrate move from the head to just before the footer scripts, so they no longer block the first paint. Google's GA4 script loads on the first scroll, tap, click or key press (no timer), so Google's cookies are not set on page open. Google's reCAPTCHA script loads when the visitor first focuses or taps the appointment form; Elementor Pro draws the checkbox as soon as it is there.
- **Caching:** page stylesheets, fonts and `/assets/` files for a year (immutable, the file name is the content hash); theme, plugin and WordPress files for a year (their URLs carry `?ver=`); uploads for a month.
- `html{overflow-x:clip}`: nothing can make the page scroll sideways.

## Location pages (scripts/locations.ts)

`/locations/` (Areas We Serve) and one page per nearby town: `/locations/tysons/`, `/locations/vienna/`, `/locations/falls-church/`, `/locations/great-falls/` and `/locations/potomac/` (published Nov 2026, TTR-2470). The practice has one office (McLean, 8280 Greensboro Drive, in Tysons); every page says so and none claims an office in its town.

- **Content:** the text is in `scripts/locations-content.ts`, with the source of every local fact in `docs/locations/sources.md`. `npm run locations` builds the pages into `content/seed.json` from the blocks of the McLean gum graft page and writes the town social images to `public/og/`. Photos are the practice's own.
- **Serving:** until the CMS has them, the site serves these six pages from the built-in copy (`lib/site/data.ts`, `BUILT_IN_PATHS`: only those paths, and only while the CMS page is missing or empty). They are indexable and in the sitemap and `/llms.txt`. To make them editable in /cms: `npm run seed -- --only=page-868,page-location-tysons,page-location-vienna,page-location-falls-church,page-location-great-falls,page-location-potomac`.
- **Not published:** `/locations/mclean/` stays the blank, noindexed WordPress page in the CMS (`npm run locations` leaves it alone; `npm run locations -- --mclean` builds it as the McLean office page, text in `MCLEAN_PAGE`). "Our office" links on these pages go to `/appointment/` (`OFFICE_PATH` in `scripts/locations-content.ts`) until the McLean page is published.

## Redirects

- `content/redirects.json` (loaded by `next.config.ts`, all 301): every redirect the live WordPress site answered when probed with ~3,400 old and alternative URLs (dental service slugs under 15 possible parents, existing slugs under other parents, common practice pages, feeds, `/sitemap.xml`, `/index.php`). 483 path rules, each pointing straight at the final page, all tested on a production build.
- 125 shortlinks (`/?p=ID`, `/?page_id=ID`, `/?author=ID`, `/?cat=ID`) are answered in `proxy.ts` (config redirects would carry the query string over).
- Any other unknown URL whose last part matches a page is 301'd at request time (`lib/site/guess.ts`), exactly as WordPress did: the rules plus the guessing agree with the live site on all 2,855 probed URLs that were not real pages (including the 404s, e.g. WordPress does not guess below an existing page like `/locations/mclean/<anything>/`).
- `/<page>/page/2/` (WordPress showed the page again) now 301s to the page; `/<page>/feed/` returns an empty feed like WordPress. Upper-case URLs 301 to the lower-case page (WordPress showed a duplicate). URLs without the trailing slash get a permanent redirect (308) from `proxy.ts` (`skipTrailingSlashRedirect` in next.config.ts). The redirect rules are written without the slash and match either form, and they run before `proxy.ts`, so an old address typed without the slash (e.g. `/contact-us`, which Google still shows) reaches its page in one 301 instead of two hops (TTR-2515).
- `content/redirects-search-console.json`: addresses Google showed in the 90 days to Oct 25, 2026 that answered 404 (old blog posts, contact, legal and pricing pages, McLean service URLs, a draft), each sent to its closest page, plus old upload addresses whose image is in the site under a newer path. `/sitemap.xml` lists the pages directly (no redirect).
- The redirect plugin's own list could not be exported without a WordPress login. If you have one, export it and add any rule missing from `content/redirects.json`.

## Forms

The appointment form (Elementor Pro, `/appointment/`) posts to `/wp-admin/admin-ajax.php`, which is now this site's route (`app/wp-admin/admin-ajax.php/route.ts`), not WordPress. The lead is sent with readable field names (Full Name, Email Address, Phone Number, Preferred Callback Time, Comments) to GoHighLevel and/or by email, and the visitor is sent to the form's thank-you page (**Site settings > Forms**: `314:4c3fd22` → `/thank-you/`). It was submitted end to end in a browser at 1440px and 390px against a local webhook: lead delivered with labels, phone in E.164, visitor on /thank-you/.

- **reCAPTCHA "I'm not a robot" checkbox on the appointment form** (`lib/recaptcha.ts`, v2 checkbox): visitors tick the box (Google may show an image challenge) and the server checks the token with Google; the lead is delivered only if Google confirms it for idealdentalsolutions.com / www. Otherwise the visitor is asked to tick the box and try again (or call (703) 442-0442), and the refusal is logged as `[recaptcha] refused reason=...` (search the Vercel logs). The practice's checkbox site key is built in (it is public by design); the **secret is not in the code: set `RECAPTCHA_SECRET_KEY` in Vercel** (Settings → Environment Variables, then redeploy). Until it is set, the checkbox shows but the server does not check it. `RECAPTCHA_SITE_KEY` overrides the site key and `RECAPTCHA_SITE_KEY=off` turns reCAPTCHA off. The server accepts ticks from idealdentalsolutions.com, www and ideal-dental-solutions.vercel.app (`RECAPTCHA_HOSTNAMES`); each must also be listed under the key's domains in the reCAPTCHA admin console (google.com/recaptcha/admin → the key → Settings → Domains), or the box shows "Invalid domain" there.
- WordPress kept the thank-you page in Elementor's form settings, which are not visible without a login; `/thank-you/` is the site's only thank-you page.

## Site search

The search box (404 page and archives) works as on WordPress: `/?s=words`, `/page/2/?s=words` and `/search/words/` show Blocksy's results page with the same results in the same order (title matches first, then newest), the same cards, pagination and no-results page, and Yoast's (noindex) tags. The search reads the pages from the CMS, so edits are searchable right away. **Search results** in /cms holds the heading, results per page and SEO template.

## How it works

| Part | Where |
|---|---|
| Every public URL | `app/[[...path]]/route.ts`: loads the document for the path and renders it with `lib/site/render.ts` |
| Shortlinks and search URLs | `proxy.ts` (301s, and rewrites to `app/search-results/[[...args]]/route.ts`) |
| Page skeletons (head, stylesheets, scripts) | `lib/generated/shells.json` |
| Block templates and renderer | `lib/render/template.ts` (slots like `[[@text:title]]` are filled from the CMS fields) |
| Header and mobile menu (Blocksy) | one **Header & menu** document: logo and menu items, rendered into the desktop header and the mobile panel, with WordPress' current-page classes |
| Footer and shared sections (Elementor) | **Footer & shared sections** documents |
| Search cards and pagination | `lib/render/blocksy.ts`, `lib/site/search.ts` |
| Forms | `app/wp-admin/admin-ajax.php/route.ts` and `lib/lead.ts` |
| Sitemaps, feed, robots | `/sitemap_index.xml`, `/page-sitemap.xml` (same Yoast URLs), `/feed/`, `/robots.txt` |
| Images, fonts, theme scripts | `public/wp-content/...` and `public/wp-includes/...` at the original URLs (including the scripts the theme and Elementor load on demand); inline head styles in `public/assets/css` |
| Built-in copy | `content/seed.json`: used when the CMS is empty or unreachable, and the source for `npm run seed` |

The WordPress site did not combine its stylesheets, so every theme and plugin stylesheet is served as its own original file.

## Setup

1. **Sanity project:** `ncba5cqx`, dataset `production`. The project ID is pinned in `sanity/env.ts` on purpose (a `NEXT_PUBLIC_SANITY_PROJECT_ID` meant for another site cannot redirect this one).
2. **Content (done):** all 61 documents are in Sanity (51 pages, 5 archive pages, header & menu, footer, search results, 404 page, site settings); the site reads them from the CMS (response header `X-Content-Source: cms`). To reload: put an Editor token in `.env.local` as `SANITY_WRITE_TOKEN`, then `npm run seed` (adds missing documents) or `npm run seed -- --force` (overwrites the CMS with the built-in copy; editors' changes are lost). The seed writes through the global API host (`api.sanity.io/.../projects/ncba5cqx/...`). If the CMS is empty or unreachable, the site serves the built-in copy (`X-Content-Source: built-in`).
3. **CORS (done):** `http://localhost:3000`, `https://ideal-dental-solutions.vercel.app`, `https://idealdentalsolutions.com` and `https://www.idealdentalsolutions.com` are allowed with credentials (plus Sanity's default `http://localhost:3333`). Add any new preview or hosting domain in sanity.io/manage > API > CORS origins.
4. **Run locally:** `npm install`, `npm run dev`, open http://localhost:3000 and http://localhost:3000/cms.
5. **Hosting: Vercel** (production host; the SiteGround FTPS deploy was retired in TTR-900). Vercel builds every push; production builds come from the default branch. Add the variables from `.env.example` in Vercel (not `SANITY_WRITE_TOKEN`). The domain's web records point at Vercel; mail stays at SiteGround. Set `RECAPTCHA_SITE_KEY`/`RECAPTCHA_SECRET_KEY` if the form should get its checkbox back. Every page carries the TTR tracker and GA4 (`lib/site/tracking.ts`); `/llms.txt` lists the pages for AI assistants.
5b. **Seeding from Vercel (no token on anyone's machine):** with `SANITY_WRITE_TOKEN` (Editor) set in Vercel, `POST /api/admin/seed/` with `Authorization: Bearer ttr_ak_...` (a TTR portal key of an owner or build lead, checked with the portal's `/api/v1/me`) compares `content/seed.json` with the CMS and answers with what would be created and updated (dry run). `?apply=1` writes those documents and refreshes the site. It refuses (409) if a document was edited in /cms since the last seed or has an unpublished draft (`content/seed-base.json` holds the fingerprints of the last seeded content). After applying, run `npm run seed-base` and commit `content/seed-base.json`.
5c. **Seeding from GitHub (TTR-4170):** Actions > "Load content into Sanity" > Run workflow (`.github/workflows/seed-sanity.yml`, repository secret `SANITY_WRITE_TOKEN`, an Editor token). `dry-run` (the default, no token needed) lists the documents of `content/seed.json` that Sanity does not have; `add-missing` creates only those (`createIfNotExists`). It never overwrites a document that exists and skips one with an unpublished draft in /cms, so live text is never replaced. In Dec 2026 that is the five town pages (`page-location-tysons`, `-vienna`, `-falls-church`, `-great-falls`, `-potomac`), served from the built-in copy until then with the same content. After a real run, `npm run seed-base -- --add=<ids>` (the run summary prints it) and commit `content/seed-base.json`.
6. **Publish webhook:** in Sanity, API > Webhooks: URL `https://idealdentalsolutions.com/api/revalidate`, triggers create/update/delete, secret = `SANITY_REVALIDATE_SECRET`. Changes then go live within seconds (otherwise within 5 minutes).
7. **Form leads:** every submission is sent to the practice's GoHighLevel inbound webhook in the `GHL_WEBHOOK_URL` env var (Vercel, production and preview). It is never written in the code: the repository is public, and `tests/lead.test.ts` fails on any webhook address. Without it the server logs an error. Email notifications are optional (`RESEND_API_KEY` + `LEAD_EMAIL_TO`). If delivery fails, the visitor is asked to call (703) 442-0442 instead of seeing a thank-you page. Note: this also applies to the preview, so test submissions there become leads in GoHighLevel.

## Editing in /cms

- **Pages:** open a page, then its sections. Each block shows its text, link and image fields. To add a block like an existing one, duplicate it (the copy keeps the design). The Dr. Adili profile is a plain text page (block editor styles).
- **Images:** use *Replace image* on any image field. The new image is shown at the same size and crop as the old one. Fill in the alt text.
- **Header & menu:** logo and the main menu (shown in the desktop header and the mobile menu). **Footer & shared sections:** address, phone, hours, social links.
- **Site settings:** forms (thank-you pages) and the business schema.
- **SEO** tab on every page: title, description, canonical, robots, social image, schema, and the excerpt shown in search results.
- **Search results** and **404 page:** headings and SEO.
- The *Developer* sections hold the layout templates and are read-only.

## Development

```bash
npm run dev        # local site
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm run build      # production build
npm run verify -- <crawl-dir> [--server=http://localhost:3000] [--fixed]  # compare with the WordPress HTML
npm run fixes      # apply the review fixes to content/seed.json (after extract)
npm run seed -- --force  # publish content/seed.json to Sanity
npm run audit -- https://<site>  # launch checks on a running site
npm run favicons   # re-render the favicon set from the logo
npm run images     # WebP copies of new uploads (lib/generated/images.json)
npm run optimize   # one stylesheet per page (public/assets/page-css, lib/generated/page-css.json)
```

### Migration tools

- `scripts/crawl.mjs`: crawls the live site (raw HTML of every URL, every asset referenced by HTML/CSS or requested by a browser at 1440px and 390px). It uses curl, because the host (SiteGround) answers Node's TLS fingerprint with a 202 captcha page.
- `scripts/extract.ts`: converts the crawl into `content/seed.json`, `content/form-fields.json` and `lib/generated/shells.json`.
- `scripts/verify.ts`: proves the CMS renders what WordPress printed (`--fixed` after `npm run fixes`: alt text, image labels and demoted H1s are ignored, so only the deliberate content fixes remain).

Order: `extract` → `verify` (must be identical) → `fixes` → `verify --fixed` → `seed -- --force`. The crawl itself is not in the repo.

## Notes from the review

- WordPress had no published blog posts. The Patient Guides blog (`/blog/` and nine posts, published Nov 2026, TTR-2470) lives in the repo: posts in `content/blog/posts.ts`, rendered by `lib/site/blog.ts`, listed in `post-sitemap.xml`, under the practice's name as author. The category and author archives are kept at their URLs.
- `/locations/mclean/` is a blank page on the live site; it is kept (it is a parent in the URL structure) but not indexed. `/locations/` is the Areas We Serve page (see Location pages).

## Form spam protection (TTR-2337)

Server-side (`lib/form-guard.ts`, used by `app/wp-admin/admin-ajax.php/route.ts`), and invisible unless a message is stopped: hidden honeypot (`website_url`), signed form token from `/api/form-token/` (3 s minimum), content checks (any language or script is accepted) and 10 submissions per IP per hour (per server instance; a family, an office or a phone network shares an address). No message disappears without a trace:

- **Almost surely spam or a bot** (several phrases of a sales pitch, link markup, no token, a filled honeypot ...): not delivered. The sender reads "Sorry, your message was not sent" with the phone number, in case it was a patient.
- **Might be spam** (a web link or a word such as "digital marketing" from someone who does not write about their own teeth, family or appointment, an odd phone number, a page left open for over 3 hours): delivered as usual, with `possible-spam` among the `tags` sent to GoHighLevel and "[Possible spam]" in the email's subject.

Both are logged as `[form-guard] blocked reason=... form=... ip=<hash>` or `[form-guard] marked ...` (no message text or contact details); search the Vercel logs for `[form-guard]`. `FORM_TOKEN_SECRET` is optional: the signing key is derived from `PREVIEW_SECRET` or `SANITY_REVALIDATE_SECRET` (or `RECAPTCHA_SECRET_KEY`) when the site has one. With none of them, the token and 3-second checks are off; honeypot, content checks and the IP limit still run. Tests: `npm test`.
