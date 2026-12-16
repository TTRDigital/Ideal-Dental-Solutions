/**
 * What a seed run creates (scripts/seed.ts, .github/workflows/seed-sanity.yml). Pure, so the tests can check it.
 *
 * - add-missing: creates the published document where neither it nor a draft of it exists.
 * - drafts-only (TTR-4330, the only mode TTR OS starts): creates `drafts.<id>` where neither the published document nor
 *   its draft exists. It never publishes: every mutation is a createIfNotExists on a drafts. id, checked here.
 * Neither mode ever replaces a document: an existing published document or draft is always skipped.
 */
export type SeedDoc = Record<string, unknown> & { _id: string; _type: string };
export type SeedMode = "add-missing" | "drafts-only";
export type SeedPlan = {
  mode: SeedMode;
  /** The documents to create, with the _id they get (drafts.<id> in drafts-only). */
  create: SeedDoc[];
  /** Already in Sanity: published, or with a draft. */
  skipped: { id: string; reason: "published" | "draft" }[];
  mutations: { createIfNotExists: SeedDoc }[];
};

const DRAFT = "drafts.";

/** `existing` holds every _id Sanity has among the seed's ids and their drafts.<id> (perspective raw). */
export function planSeed(docs: SeedDoc[], existing: Iterable<string>, mode: SeedMode): SeedPlan {
  const have = new Set(existing);
  const create: SeedDoc[] = [];
  const skipped: SeedPlan["skipped"] = [];
  for (const doc of docs) {
    const id = doc._id.startsWith(DRAFT) ? doc._id.slice(DRAFT.length) : doc._id;
    if (have.has(id)) skipped.push({ id, reason: "published" });
    else if (have.has(`${DRAFT}${id}`)) skipped.push({ id, reason: "draft" });
    else create.push(mode === "drafts-only" ? { ...doc, _id: `${DRAFT}${id}` } : { ...doc, _id: id });
  }
  const mutations = create.map((doc) => ({ createIfNotExists: doc }));
  if (mode === "drafts-only") assertDraftsOnly(mutations);
  return { mode, create, skipped, mutations };
}

/** Throws unless every mutation creates a draft, so a drafts-only run can never publish. */
export function assertDraftsOnly(mutations: Record<string, unknown>[]) {
  for (const m of mutations) {
    const keys = Object.keys(m);
    const doc = (m as { createIfNotExists?: { _id?: unknown } }).createIfNotExists;
    if (keys.length !== 1 || keys[0] !== "createIfNotExists" || typeof doc?._id !== "string" || !doc._id.startsWith(DRAFT)) {
      throw new Error(`drafts-only: refusing a mutation that is not a draft create: ${JSON.stringify(m).slice(0, 120)}`);
    }
  }
}
