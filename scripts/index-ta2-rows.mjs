// Writes src/data/ta2-row-index.json: which TA2 row numbers exist, as ranges, in the official Part 2
// and in the Z-Anatomy table. Numbers only; no term of either table is copied.
// Usage: node scripts/index-ta2-rows.mjs [TA2.csv [part2.txt]] [--out file]   Same input gives the same file.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findTa2Csv } from "./lib/find-ta2.mjs";
import { findVendorFile } from "./lib/find-vendor.mjs";
import { parseOfficialRows, toRanges } from "./lib/ta2-rows.mjs";

const args = process.argv.slice(2);
const at = args.indexOf("--out");
const outPath = at >= 0 ? args.splice(at, 2)[1] : null;
if (at >= 0 && (!outPath || outPath.startsWith("--")))
  throw new Error("--out needs a file name");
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

const csvPath = findTa2Csv(root, args[0]);
const csvBuf = readFileSync(csvPath);
const csv = check(csvBuf, CSV_SHA, "TA2.csv");
const textPath = findVendorFile(
  root,
  "vendor-models/ta2-official/part2.txt",
  args[1],
);
const pdfPath = join(dirname(textPath), "FIPAT-TA2-Part-2.pdf");
check(readFileSync(pdfPath), PDF_SHA, "FIPAT-TA2-Part-2.pdf");
const textBuf = readFileSync(textPath);
check(textBuf, TEXT_SHA, "part2.txt");

// Z-Anatomy table: only rows with a plain numeric ID and a name, and not row 0, which is the
// table's own label "Added terms". Rows with a compound ID (such as "911*18") or none are not indexed.
const zRows = [];
let compound = 0;
let noId = 0;
for (const line of csvBuf.toString("utf8").split(/\r?\n/)) {
  const [id, en, la] = line
    .replace(/^\uFEFF/, "")
    .replace(/"/g, "")
    .split(";");
  if (!(en?.trim() || la?.trim())) continue;
  if (/^[1-9]\d*$/.test(id)) zRows.push(Number(id));
  else if (/^\d+\*\d+$/.test(id)) compound++;
  else if (id !== "0" && id !== "TA2ID") noId++;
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
    covers: `rows with a plain numeric ID from 1 up and a name. Not indexed: row 0 (the label "Added terms"), ${compound} rows with a compound ID such as "911*18", and ${noId} named row(s) without an ID. The table also holds rows that are not in the official TA2 (Z-Anatomy's own additions), so a row outside Part 2's range is not necessarily from another official part.`,
    ranges: toRanges(zRows),
  },
  differences: {
    note: "Within rows 351 to 2771. Outside it the Z-Anatomy table has rows 1 to 350 and 2772 onward, which are not in Part 2; they may come from other parts of the official TA2 or be Z-Anatomy's own additions.",
    inOfficialNotInZAnatomy: notInZ,
    inZAnatomyNotInOfficial: inPart2NotOfficial,
  },
};
writeFileSync(
  outPath ?? join(root, "src/data/ta2-row-index.json"),
  `${JSON.stringify(out, null, 2)}\n`,
);
console.log(
  `official Part 2: ${withTerm.length} rows with a term in ${out.official.ranges.length} ranges, ${empty.length} empty (${empty}); Z-Anatomy: ${zRows.length} rows in ${out.zAnatomy.ranges.length} ranges; only in official: ${notInZ}`,
);
