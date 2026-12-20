// Writes src/data/ta2-row-index.json: which TA2 row numbers exist, as ranges, in the official Part 2
// and in the Z-Anatomy table. Numbers only; no term of either table is copied.
// Usage: node scripts/index-ta2-rows.mjs [TA2.csv [part2.txt]]   Same input gives the same file.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findTa2Csv } from "./lib/find-ta2.mjs";
import { findVendorFile } from "./lib/find-vendor.mjs";
import { parseOfficialRows, toRanges } from "./lib/ta2-rows.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const CSV_SHA =
  "0f9092a328b27dcd15d696d9f9a4087deb229a1aad21b75876657622de835974";
const PDF_SHA =
  "d30ce0d578b266ce4c47a6ff911e007a0cc440d65e9acaeb0680ec3eafa2231b";
const TEXT_SHA =
  "db64b0bf9a2150d6e1529559c63d368a4494a5a7cc465a66aa06f17bada97059";
const FIRST = 351; // "Systemata musculoskeletalia", the first row of Part 2
const LAST = 2771; // "Vincula tendinum pedis", the last row of Part 2

const check = (buf, want, what) => {
  const got = sha(buf);
  if (got !== want)
    throw new Error(`${what} checksum ${got} differs from the pinned file`);
  return got;
};

const csvPath = findTa2Csv(root, process.argv[2]);
const csvBuf = readFileSync(csvPath);
const csv = check(csvBuf, CSV_SHA, "TA2.csv");
const textPath = findVendorFile(
  root,
  "vendor-models/ta2-official/part2.txt",
  process.argv[3],
);
const pdfPath = join(dirname(textPath), "FIPAT-TA2-Part-2.pdf");
check(readFileSync(pdfPath), PDF_SHA, "FIPAT-TA2-Part-2.pdf");
const textBuf = readFileSync(textPath);
check(textBuf, TEXT_SHA, "part2.txt");

// Z-Anatomy table: a row exists when it has an ID and a name.
const zRows = [];
for (const line of csvBuf.toString("utf8").split(/\r?\n/)) {
  const [id, en, la] = line
    .replace(/^\uFEFF/, "")
    .replace(/"/g, "")
    .split(";");
  if (/^\d+$/.test(id) && (en?.trim() || la?.trim())) zRows.push(Number(id));
}

const official = parseOfficialRows(textBuf.toString("utf8"), {
  first: FIRST,
  last: LAST,
});
const withTerm = official.filter((r) => r.hasTerm).map((r) => r.id);
const empty = official.filter((r) => !r.hasTerm).map((r) => r.id);
const z = new Set(zRows);
const notInZ = withTerm.filter((n) => !z.has(n));
const inPart2NotOfficial = zRows.filter(
  (n) => n >= FIRST && n <= LAST && !withTerm.includes(n),
);
if (inPart2NotOfficial.length)
  throw new Error(
    `Z-Anatomy rows in Part 2's range that Part 2 does not print: ${inPart2NotOfficial}`,
  );

const out = {
  official: {
    name: "FIPAT, Terminologia Anatomica 2nd ed., Part 2 (chapters 2 to 4: bones, joints, muscular system)",
    pdfSha256: PDF_SHA,
    textLayerSha256: TEXT_SHA,
    licence: "CC BY-ND 4.0",
    covers: `rows ${FIRST} to ${LAST}; a row that prints only its number is left out`,
    ranges: toRanges(withTerm),
    emptyRows: empty,
  },
  zAnatomy: {
    commit: "4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97",
    sha256: csv,
    licence: "CC BY-SA 4.0",
    covers: "every row that has an ID and a name",
    ranges: toRanges(zRows),
  },
  differences: {
    note: "Within rows 351 to 2771. The Z-Anatomy table also holds the rows before 351 and after 2771, which belong to other parts of TA2 and not to Part 2.",
    inOfficialNotInZAnatomy: notInZ,
    inZAnatomyNotInOfficial: inPart2NotOfficial,
  },
};
writeFileSync(
  join(root, "src/data/ta2-row-index.json"),
  `${JSON.stringify(out, null, 2)}\n`,
);
console.log(
  `official Part 2: ${withTerm.length} rows with a term in ${out.official.ranges.length} ranges, ${empty.length} empty (${empty}); Z-Anatomy: ${zRows.length} rows in ${out.zAnatomy.ranges.length} ranges; only in official: ${notInZ}`,
);
