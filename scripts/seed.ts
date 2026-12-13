/**
 * Loads content/seed.json into Sanity.
 *
 *   SANITY_WRITE_TOKEN=... npm run seed              # add-missing: only creates documents Sanity does not have
 *   SANITY_WRITE_TOKEN=... npm run seed -- --force   # overwrites the CMS with the built-in content
 *   SANITY_WRITE_TOKEN=... npm run seed -- --only=page-868,page-location-vienna  # writes just these documents (replacing them)
 *   npm run seed -- --dry-run                        # lists what add-missing would create, writes nothing
 *
 * add-missing (the default, and the GitHub workflow .github/workflows/seed-sanity.yml) first asks Sanity which
 * documents exist, then creates only the missing ones (createIfNotExists, so even a race never overwrites). A
 * document with an unpublished draft in /cms is skipped: publishing it would go live over an editor's work.
 * Every document is checked for an _id and a _type first. content/seed-base.json (fingerprints of the last seeded
 * content) gets the created documents' fingerprints with `npm run seed-base -- --add=<ids>`.
 *
 * Images stay where they are (public/wp-content/uploads, same URLs as the
 * old site); editors replace an image with the "Replace image" upload.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
import { dataset, projectId } from "../sanity/env.ts";
const token = process.env.SANITY_WRITE_TOKEN?.trim() || undefined;
const force = process.argv.includes("--force");
const dryRun = process.argv.includes("--dry-run");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",").filter(Boolean);

if (!token && !dryRun) {
  console.error("Set SANITY_WRITE_TOKEN (an Editor token from sanity.io/manage > API > Tokens).");
  process.exit(1);
}

const all: { _id: string; _type: string }[] = JSON.parse(readFileSync(join(ROOT, "content/seed.json"), "utf8"));
const base = Object.keys((JSON.parse(readFileSync(join(ROOT, "content/seed-base.json"), "utf8")) as { documents: Record<string, string> }).documents);
const invalid = all.filter((d) => !d || typeof d._id !== "string" || !d._id || d._id.startsWith("drafts.") || typeof d._type !== "string" || !d._type);
const dupes = all.map((d) => d._id).filter((id, i, ids) => ids.indexOf(id) !== i);
if (invalid.length || dupes.length) {
  console.error(`content/seed.json: ${invalid.length} document(s) without a usable _id or _type, duplicate ids: ${dupes.join(", ") || "none"}`);
  process.exit(1);
}
let docs = only ? all.filter((d) => only.includes(d._id)) : all;
if (only && docs.length !== only.length) {
  console.error(`Not in content/seed.json: ${only.filter((id) => !docs.some((d) => d._id === id)).join(", ")}`);
  process.exit(1);
}
const summary = (line: string) => {
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
};

const addMissing = !force && !only;
if (addMissing) {
  // Which documents and drafts Sanity has. With the token: published and drafts (raw). Without (dry run): published only.
  const ids = docs.map((d) => d._id);
  const res = await fetch(`https://${projectId}.api.sanity.io/v2024-01-01/data/query/${dataset}${token ? "?perspective=raw" : ""}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ query: "*[_id in $ids || _id in $drafts]._id", params: { ids, drafts: ids.map((id) => `drafts.${id}`) } }),
  });
  if (!res.ok) {
    console.error(`Sanity answered ${res.status} to the existing-documents check: ${(await res.text()).slice(0, 300)}`);
    process.exit(1);
  }
  const have = new Set(((await res.json()) as { result: string[] }).result);
  const drafted = docs.filter((d) => !have.has(d._id) && have.has(`drafts.${d._id}`));
  const missing = docs.filter((d) => !have.has(d._id) && !have.has(`drafts.${d._id}`));
  summary(`### Load content into Sanity (${projectId}/${dataset}, add-missing${dryRun ? ", dry run" : ""})`);
  summary(`- In content/seed.json: ${docs.length} documents (${base.length} in content/seed-base.json). Already in Sanity: ${docs.length - missing.length - drafted.length}.`);
  if (!token) summary("- Dry run without a token: drafts in /cms are not visible to this check.");
  for (const d of drafted) summary(`- Skipped (unpublished draft in /cms): ${d._id}`);
  summary(`- ${dryRun ? "Would create" : "Creating"} ${missing.length}: ${missing.map((d) => `${d._id} (${d._type}${"path" in d ? ` ${String(d.path)}` : ""})`).join(", ") || "nothing"}`);
  const notInBase = missing.filter((d) => !base.includes(d._id)).map((d) => d._id);
  if (!dryRun && notInBase.length) summary(`- Afterwards, record them: npm run seed-base -- --add=${notInBase.join(",")} and commit content/seed-base.json.`);
  docs = missing;
}

const url = `https://api.sanity.io/v2024-01-01/projects/${projectId}/datasets/${dataset}/mutate${dryRun ? "?dryRun=true" : ""}`;

// Keep each request well under Sanity's payload limit.
const batches: unknown[][] = [];
let current: unknown[] = [];
let size = 0;
for (const doc of docs) {
  const m = force || only ? { createOrReplace: doc } : { createIfNotExists: doc };
  const s = JSON.stringify(m).length;
  if (current.length && size + s > Number(process.env.SEED_BATCH_BYTES || 2_000_000)) {
    batches.push(current);
    current = [];
    size = 0;
  }
  current.push(m);
  size += s;
}
if (current.length) batches.push(current);

let n = 0;
for (const mutations of batches) {
  if (dryRun && !token) {
    n += mutations.length;
    continue;
  }
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ mutations }),
  });
  if (!res.ok) {
    console.error(`Sanity answered ${res.status}: ${(await res.text()).slice(0, 500)}`);
    process.exit(1);
  }
  n += mutations.length;
  console.log(`${dryRun ? "checked" : force || only ? "wrote" : "added (if missing)"} ${n}/${docs.length}`);
}
console.log(`Done: ${docs.length} documents ${dryRun ? (token ? "validated by Sanity (dry run)" : "listed (dry run)") : "sent"} to ${projectId}/${dataset}.`);
