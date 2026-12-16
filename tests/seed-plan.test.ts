import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assertDraftsOnly, planSeed, type SeedDoc } from "../scripts/lib/seed-plan.ts";

// TTR-4330: the seed's drafts-only mode creates drafts.<id> only, and never publishes or replaces anything.
const seed = JSON.parse(readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")) as SeedDoc[];
const docs: SeedDoc[] = [
  { _id: "page-a", _type: "page", path: "/a/" },
  { _id: "page-b", _type: "page", path: "/b/" },
  { _id: "page-c", _type: "page", path: "/c/" },
  { _id: "page-d", _type: "page", path: "/d/" },
];
// page-a published, page-b has only a draft, page-c has both, page-d has neither.
const existing = ["page-a", "drafts.page-b", "page-c", "drafts.page-c"];

test("drafts-only: a document whose draft exists is skipped, and so is a published one", () => {
  const plan = planSeed(docs, existing, "drafts-only");
  assert.deepEqual(plan.skipped, [
    { id: "page-a", reason: "published" },
    { id: "page-b", reason: "draft" },
    { id: "page-c", reason: "published" },
  ]);
  assert.deepEqual(plan.create.map((d) => d._id), ["drafts.page-d"]);
});

test("drafts-only: nothing is published, every mutation creates a draft only if it does not exist", () => {
  const plan = planSeed(docs, [], "drafts-only");
  assert.equal(plan.mutations.length, 4);
  for (const m of plan.mutations) {
    assert.deepEqual(Object.keys(m), ["createIfNotExists"]);
    assert.match(m.createIfNotExists._id, /^drafts\./);
  }
  assert.equal(JSON.stringify(plan.mutations).match(/"_id":"(?!drafts\.)/g), null, "no published id anywhere");
  assert.deepEqual(docs.map((d) => d._id), ["page-a", "page-b", "page-c", "page-d"], "the seed documents are not changed");
});

test("the drafts-only guard refuses anything that would publish or replace", () => {
  assert.throws(() => assertDraftsOnly([{ createIfNotExists: { _id: "page-a", _type: "page" } }]));
  assert.throws(() => assertDraftsOnly([{ createOrReplace: { _id: "drafts.page-a", _type: "page" } }]));
  assert.throws(() => assertDraftsOnly([{ createIfNotExists: { _id: "drafts.page-a" }, publish: true }]));
  assert.doesNotThrow(() => assertDraftsOnly([{ createIfNotExists: { _id: "drafts.page-a", _type: "page" } }]));
});

test("add-missing: published only where neither the document nor its draft exists", () => {
  const plan = planSeed(docs, existing, "add-missing");
  assert.deepEqual(plan.create.map((d) => d._id), ["page-d"]);
  assert.deepEqual(plan.skipped.map((s) => s.reason), ["published", "draft", "published"]);
});

test("the real seed: every document has an _id and _type, and drafts-only plans only drafts", () => {
  assert.ok(seed.length > 0 && seed.every((d) => typeof d._id === "string" && d._id && typeof d._type === "string" && d._type));
  const plan = planSeed(seed, [], "drafts-only");
  assert.equal(plan.create.length, seed.length);
  assert.ok(plan.create.every((d) => d._id.startsWith("drafts.") && !d._id.startsWith("drafts.drafts.")));
});
