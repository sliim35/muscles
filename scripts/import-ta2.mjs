// Writes src/data/ta2-muscle-chapter.json from the pinned, git-ignored TA2.csv.
// Usage: node scripts/import-ta2.mjs [path/to/TA2.csv]   Same input gives the same file.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const csvPath =
  process.argv[2] ??
  join(root, "../../vendor-models/z-anatomy/4a317a3b/TA2.csv");
const EXPECTED_SHA256 =
  "0f9092a328b27dcd15d696d9f9a4087deb229a1aad21b75876657622de835974";
const FIRST = 2040; // "Muscles of head"
const LAST = 2687; // "Plantar interossei muscles", last row of the muscle chapter

const buf = readFileSync(csvPath);
const sha = createHash("sha256").update(buf).digest("hex");
if (sha !== EXPECTED_SHA256)
  throw new Error(`TA2.csv checksum ${sha} differs from the pinned file`);

const rows = [];
for (const line of buf.toString("utf8").split(/\r?\n/)) {
  const [id, en, la] = line
    .replace(/^\uFEFF/, "")
    .replace(/"/g, "")
    .split(";");
  const n = Number(id);
  if (!Number.isInteger(n) || n < FIRST || n > LAST) continue;
  rows.push({ id: n, en: en.trim(), la: la.trim() });
}
rows.sort((a, b) => a.id - b.id);

const out = {
  source: {
    name: "Terminologia Anatomica 2 table (TA2.csv), Z-Anatomy",
    url: "https://github.com/Z-Anatomy/Models-of-human-anatomy",
    commit: "4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97",
    sha256: sha,
    licence: "CC BY-SA 4.0",
    rows: `IDs ${FIRST} to ${LAST}, the muscle chapter, English and Latin columns only`,
  },
  rows,
};
writeFileSync(
  join(root, "src/data/ta2-muscle-chapter.json"),
  `${JSON.stringify(out, null, 2)}\n`,
);
console.log(`wrote ${rows.length} TA2 rows`);
