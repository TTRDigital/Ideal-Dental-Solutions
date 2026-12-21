import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { landingFromHome } from "../lib/site/landing-from-home.ts";

const HOME = `<html><head><title>Home</title><meta name="description" content="x" /><meta name="robots" content="index, follow" /><link rel="canonical" href="https://idealdentalsolutions.com/" /></head><body><header id="header" class="ct-header"><nav>menu</nav></header><main id="main"><h1 class="elementor-heading-title elementor-size-default">The Art of Exceptional Smiles</h1><div class="elementor-heading-title">Designed for the life you’re meant to live.</div><a class="b" href="/appointment/">Schedule Appointment</a></main><footer>f</footer></body></html>`;

test("home page becomes the landing page", () => {
  const h = landingFromHome(HOME);
  assert.match(h, /noindex, nofollow/);
  assert.doesNotMatch(h, /rel="canonical"/);
  assert.doesNotMatch(h, /<nav>menu/);
  assert.match(h, /8280 Greensboro Drive, Unit 105, McLean, VA 22102/);
  assert.match(h, /href="tel:\+17034420442"/);
  assert.match(h, /Tooth pain or a broken tooth\?/);
  assert.match(h, /href="#request" data-open/);
  assert.doesNotMatch(h, /href="\/appointment\/"/);
  assert.match(h, /<dialog id="req"/);
  assert.match(h, /elementor_pro_forms_send_form/);
  assert.match(h, /Google review/);
});

test("no banned wording and McLean only", () => {
  const h = landingFromHome(HOME);
  assert.doesNotMatch(h, /same-day|same day|24\/7|walk-in|insurance|financing|guarantee|painless|Arlington/i);
});

test("reviews come right after the before and after section", () => {
  const home = HOME.replace("<footer>", '<div class="elementor-element e-parent" data-id="x"><div class="in"><h2>Before and After Photos</h2><div>a</div></div></div><div class="elementor-element e-parent" data-id="y">next</div><footer>').replace("</main>", "</main>");
  const h = landingFromHome(home);
  const ba = h.indexOf("Before and After Photos"), rv = h.indexOf('class="lp-rv"'), next = h.indexOf('data-id="y"');
  assert.ok(ba > 0 && rv > ba && next > rv);
});

test("the hero carries the credentials Dr. Adili confirmed, and the description names McLean and Vienna (the campaign's areas)", () => {
  const h = landingFromHome(HOME);
  assert.match(h, /<p class="lp-trust">ADA member dentist · Invisalign provider · Dental implants: Straumann, Nobel Biocare, BioHorizons and 3i<\/p>/);
  assert.equal(h.split(`class="lp-trust"`).length - 1, 1, "one line");
  assert.match(h, /<meta name="description" content="[^"]*McLean or Vienna\?/);
  assert.doesNotMatch(h, /<meta name="description" content="[^"]*Tysons/);
});

test("the emergency dentist version has its own headline and title", async () => {
  const { EMERGENCY_DENTIST_VARIANT } = await import("../lib/site/landing-from-home.ts");
  const h = landingFromHome(HOME, EMERGENCY_DENTIST_VARIANT);
  assert.match(h, /Need an emergency dentist\?/);
  assert.match(h, /<title>Emergency Dentist in McLean, VA/);
  assert.match(h, /noindex, nofollow/);
  assert.doesNotMatch(h, /same-day|same day|24\/7|walk-in|insurance|financing|guarantee|painless|Arlington/i);
});

test("landing page: logo, address, phone and button stay fixed at the top while scrolling", () => {
  const h = landingFromHome(HOME);
  assert.match(h, /\.lp-top\{position:fixed;top:0;left:0;right:0/);
  assert.match(h, /<div class="lp-top" id="lp-top"><div class="lp-bar">/);
  assert.match(h, /id="lp-sp"/);
});

test("both ad landing pages name McLean and Vienna (the campaign's areas) and get the Arlington clean-up", async () => {
  const { EMERGENCY_DENTIST_VARIANT } = await import("../lib/site/landing-from-home.ts");
  for (const h of [landingFromHome(HOME), landingFromHome(HOME, EMERGENCY_DENTIST_VARIANT)]) {
    assert.match(h, /<meta name="description" content="[^"]*McLean or Vienna\?/);
    assert.doesNotMatch(h, /<meta name="description" content="[^"]*Tysons/);
  }
  for (const route of ["emergency-dentist-mclean-va-tooth-pain-broken-tooth", "emergency-dentist-mclean-va-urgent-dental-care"]) {
    const src = readFileSync(new URL(`../app/${route}/route.ts`, import.meta.url), "utf8");
    assert.match(src, /landingFromHome\(withoutArlington\(home\)/, `${route} runs withoutArlington() on the home page first`);
  }
});
