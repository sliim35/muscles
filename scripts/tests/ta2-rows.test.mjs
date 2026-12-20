// The index of official TA2 Part 2 rows is made by a parser. It must read the tricky lines right
// and refuse input it does not understand.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findVendorFile } from "../lib/find-vendor.mjs";
import { parseOfficialRows, toRanges } from "../lib/ta2-rows.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const script = join(root, "scripts/index-ta2-rows.mjs");
const committed = join(root, "src/data/ta2-row-index.json");
const vendor = (rel) => {
  try {
    return findVendorFile(root, rel);
  } catch {
    return null; // The pinned files are git-ignored: CI does not have them.
  }
};

const FOOT = "FIPAT.library.dal.ca TA2, Part 2";
const text = (...lines) => `${lines.join("\n")}\n`;
const ids = (rows) => rows.map((r) => r.id);

test("rows are read in order, with bracket rows, glued footers and wrapped lines", () => {
  const rows = parseOfficialRows(
    text(
      "cover",
      "10 Alpha Alpha muscle",
      "11 (Musculus beta) (Beta muscle) Endnote 3",
      `12 Gamma wraps over${FOOT} 41`,
      "two lines",
      "13 Delta",
      "14",
      "15 Epsilon",
      "ENDNOTES",
      "56 A note that starts with a number",
    ),
    { first: 10, last: 15, start: 1 },
  );
  assert.deepEqual(ids(rows), [10, 11, 12, 13, 14, 15]);
  // Row 14 prints only its number: it is a row, but nothing can be cited from it.
  assert.deepEqual(
    rows.filter((r) => !r.hasTerm).map((r) => r.id),
    [14],
  );
});

test("a page number or an endnote number is not a row", () => {
  const rows = parseOfficialRows(
    text(
      "10 Alpha",
      `${FOOT} 41`,
      "41 stray page number",
      "11 Beta",
      "300 note number",
      "12 Gamma",
      "ENDNOTES",
      "13 Not a row any more",
    ),
    { first: 10, last: 12, start: 0 },
  );
  assert.deepEqual(ids(rows), [10, 11, 12]);
});

for (const [why, lines, range] of [
  ["a missing row", ["10 A", "12 C", "ENDNOTES"], { first: 10, last: 12 }],
  [
    "rows that end early",
    ["10 A", "11 B", "ENDNOTES"],
    { first: 10, last: 12 },
  ],
  [
    "rows that start late",
    ["11 B", "12 C", "ENDNOTES"],
    { first: 10, last: 12 },
  ],
  ["no ENDNOTES marker", ["10 A", "11 B"], { first: 10, last: 11 }],
]) {
  test(`${why} fails`, () => {
    assert.throws(() =>
      parseOfficialRows(text(...lines), { ...range, start: 0 }),
    );
  });
}

test("ranges join neighbours and leave gaps", () => {
  assert.deepEqual(toRanges([5, 1, 2, 3, 7, 8, 3]), [
    [1, 3],
    [5, 5],
    [7, 8],
  ]);
  assert.deepEqual(toRanges([]), []);
});

test("a file with another checksum is refused and nothing is written", () => {
  const dir = mkdtempSync(join(tmpdir(), "ta2-index-"));
  try {
    const bad = join(dir, "TA2.csv");
    writeFileSync(bad, "not the pinned table");
    const before = readFileSync(committed, "utf8");
    const r = spawnSync("node", [script, bad], { encoding: "utf8" });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /checksum .* differs from the pinned file/);
    assert.equal(readFileSync(committed, "utf8"), before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the script gives the committed index, twice", {
  skip:
    !vendor("vendor-models/ta2-official/part2.txt") &&
    "the pinned files are not on this machine",
}, () => {
  const want = readFileSync(committed, "utf8");
  for (let i = 0; i < 2; i++) {
    execFileSync("node", [script], { stdio: "pipe" });
    assert.equal(readFileSync(committed, "utf8"), want);
  }
});
