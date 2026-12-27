// A page that tells a patient with swelling or an abscess to contact the office also says when to go to an emergency room (lib/site/emergency-words.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EMERGENCY, EMERGENCY_WORDS, withEmergencyWords } from "../lib/site/emergency-words.ts";
import { posts } from "../content/blog/posts.ts";
import { resolveBlog } from "../lib/site/blog.ts";
import { landingFromHome, EMERGENCY_DENTIST_VARIANT } from "../lib/site/landing-from-home.ts";
import { EMERGENCY_VARIANT, GENERAL_VARIANT, VENEERS_VARIANT, veneersLandingHtml } from "../lib/site/landing-veneers.ts";
import { buildSiteData, resolvePath, type SeedDoc } from "../lib/site/local.ts";
import { optimizeHtml } from "../lib/site/optimize.ts";
import { renderDocument } from "../lib/site/render.ts";
import { faqs, seoPass } from "../lib/site/seo-pass.ts";

const raw = readFileSync(new URL("../content/seed.json", import.meta.url), "utf8");
const docs = JSON.parse(raw) as SeedDoc[];
/** The pages as the CMS still holds them. */
const cms = JSON.parse(EMERGENCY_WORDS.reduce((s, [old, now]) => s.split(now).join(old), raw)) as SeedDoc[];
const html = (from: SeedDoc[], path: string) =>
  seoPass(optimizeHtml(renderDocument(resolvePath(from, path)!, buildSiteData(docs), path, { projectId: "p", dataset: "d", recaptchaSiteKey: "" })));

test("the CMS words become the built-in copy's words, and nothing else changes", () => {
  assert.notDeepEqual(cms, docs);
  assert.deepEqual(withEmergencyWords(cms), docs);
  assert.deepEqual(withEmergencyWords(docs), docs);
});

test("each page says when to go to an emergency room, in its structured data too", () => {
  for (const path of ["/services/", "/services/restorative-dentistry/tooth-extractions/", "/services/restorative-dentistry/root-canal-therapy/", "/locations/mclean/root-canal-therapy/"]) {
    assert.ok(!html(cms, path).includes(EMERGENCY), path);
    assert.ok(html(withEmergencyWords(cms), path).includes(EMERGENCY), path);
  }
  for (const [path, question] of [["/services/", "Do you treat dental emergencies?"], ["/services/restorative-dentistry/tooth-extractions/", "What should I do after a tooth is extracted?"]]) {
    const page = html(withEmergencyWords(cms), path);
    assert.ok(faqs(page).find((f) => f.q === question)?.a.includes(EMERGENCY), path);
    const ld = [...page.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.stringify(JSON.parse(m[1])));
    assert.ok(ld.some((s) => s.includes(EMERGENCY)), `${path} structured data`);
  }
});

test("the words are found with other quotes and dashes, and a text the practice wrote about the emergency room stays", () => {
  assert.ok(withEmergencyWords("If you're experiencing a dental emergency, contact Ideal Dental Solutions right away and we'll get you seen as soon as possible.").includes(EMERGENCY));
  assert.equal(withEmergencyWords("Your dental team would rather hear from you than have you wait and wonder."), `Your dental team would rather hear from you than have you wait and wonder. ${EMERGENCY}`);
  const own = "Contact us right away if you notice severe pain or swelling. If you cannot breathe well, go to an emergency room.";
  assert.equal(withEmergencyWords(own), own);
  assert.deepEqual(withEmergencyWords({ a: null, b: 1, c: [true, "Hello"] }), { a: null, b: 1, c: [true, "Hello"] });
});

test("the two articles say it", () => {
  for (const slug of ["care-for-your-dental-implants", "what-to-expect-root-canal"]) {
    assert.ok(posts.some((p) => p.slug === slug));
    const page = renderDocument(resolveBlog(`/blog/${slug}/`)!, buildSiteData(docs), `/blog/${slug}/`, { projectId: "p", dataset: "d", recaptchaSiteKey: "" });
    assert.ok(page.includes(EMERGENCY), slug);
  }
});

test("the emergency ad pages say it, the other ad pages don't", () => {
  const home = html(docs, "/");
  for (const page of [landingFromHome(home), landingFromHome(home, EMERGENCY_DENTIST_VARIANT)]) assert.equal(page.split(EMERGENCY).length, 2);
  for (const look of ["dark", "light", "photo"] as const) {
    // Under the headline, in the first answer, and in that answer's structured data.
    assert.equal(veneersLandingHtml("", EMERGENCY_VARIANT, look).split(EMERGENCY).length, 4, look);
    for (const other of [VENEERS_VARIANT, GENERAL_VARIANT]) assert.ok(!veneersLandingHtml("", other, look).includes(EMERGENCY));
  }
  // On the photo look the hero grows with the added words, or a narrow phone cuts the headline.
  assert.ok(veneersLandingHtml("", EMERGENCY_VARIANT, "photo").includes('<section class="phero grow"'));
  assert.ok(veneersLandingHtml("", GENERAL_VARIANT, "photo").includes('<section class="phero"'));
});
