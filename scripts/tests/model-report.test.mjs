// The model report: the name and side rules, the judging of meshes, the attachment check, and that the
// committed report is what the committed facts give. No Blender is needed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  checkAttachmentSides,
  judgeMeshes,
  judgeMuscles,
  nearestNames,
  parseAreaName,
  parseFacts,
  parseMeshName,
  sideOfX,
} from "../lib/model-report.mjs";
import { makeReport, PINS } from "../model-report.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// A mesh of 10 cm around x (in metres). Left is +X.
const mesh = (name, x, o = {}) => ({
  type: "mesh",
  name,
  collection: o.collection ?? "4: Muscular system",
  modifiers: [],
  evaluated: {
    verts: o.verts ?? 8,
    faces: o.faces ?? 12,
    closed: o.closed ?? true,
    volumeCm3: o.vol ?? 10,
    boundsMin: [x - (o.half ?? 0.05), 0, 0],
    boundsMax: [x + (o.half ?? 0.05), 0.1, 0.1],
  },
});
const pair = (base, o = {}) => [
  mesh(`${base}.l`, 0.1, o.l ?? o),
  mesh(`${base}.r`, -0.1, o.r ?? o),
];
const index = (...lists) => {
  const map = new Map();
  for (const m of lists.flat()) {
    const p = parseMeshName(m.name);
    if (!map.has(p.base)) map.set(p.base, {});
    map.get(p.base)[p.side ?? "u"] = m;
  }
  return map;
};

test("mesh names: side, helper objects and dots inside the name", () => {
  assert.deepEqual(parseMeshName("Sartorius muscle.l"), {
    base: "Sartorius muscle",
    side: "l",
    helper: false,
  });
  assert.equal(parseMeshName("Deltoid muscle.j").helper, true);
  assert.equal(parseMeshName("Muscular system.g").helper, true);
  assert.deepEqual(parseMeshName("Diaphragm"), {
    base: "Diaphragm",
    side: null,
    helper: false,
  });
  assert.equal(
    parseMeshName("Tendon sheath - abd. pollicis longus.r").base,
    "Tendon sheath - abd. pollicis longus",
  );
});

test("attachment area names: origin or insertion, number and side", () => {
  assert.deepEqual(parseAreaName("Piriformis muscle.e1l"), {
    base: "Piriformis muscle",
    kind: "e",
    index: "1",
    side: "l",
    group: "Piriformis muscle.e1",
  });
  assert.equal(parseAreaName("Masseter.or").side, "r");
  assert.equal(parseAreaName("Masseter.l"), null);
});

test("side of an X value: left is +X, and the middle 2 mm is not judged", () => {
  assert.equal(sideOfX(0.05), "left");
  assert.equal(sideOfX(-0.05), "right");
  assert.equal(sideOfX(0.002), "midline");
  assert.equal(sideOfX(0.0021), "left");
  assert.equal(sideOfX(0.1, 0.1), "midline");
});

test("a muscle with both sides, a sound shape and the right size is fine", () => {
  const idx = index(pair("Biceps"));
  const j = judgeMeshes(["Biceps"], idx, {
    published: { left: 12, right: 12 },
  });
  assert.deepEqual(j.reasons, []);
  assert.equal(j.sizes[0].status, "ok");
});

test("bad example: a left mesh that lies on the right is wrong", () => {
  const idx = index([mesh("Biceps.l", -0.1), mesh("Biceps.r", -0.1)]);
  const j = judgeMeshes(["Biceps"], idx);
  assert.match(j.reasons.join(), /Biceps\.l lies on the right side/);
});

test("bad example: a muscle with one side only is wrong", () => {
  const idx = index([mesh("Biceps.l", 0.1)]);
  const j = judgeMeshes(["Biceps"], idx);
  assert.match(j.reasons.join(), /no mesh for the right side/);
});

test("a mesh without a side suffix stands in for its side but is still wrong", () => {
  const idx = index([mesh("Iliocostalis", 0.1), mesh("Iliocostalis.r", -0.1)]);
  const j = judgeMeshes(["Iliocostalis"], idx);
  assert.equal(j.reasons.length, 1);
  assert.match(j.reasons[0], /no side in its name but lies on the left/);
});

test("a midline mesh that spans both sides needs no suffix", () => {
  const idx = index([mesh("Diaphragm", 0, { half: 0.1 })]);
  assert.deepEqual(judgeMeshes(["Diaphragm"], idx).reasons, []);
});

test("bad example: an empty mesh is wrong", () => {
  const idx = index(pair("Biceps", { verts: 0, faces: 0 }));
  assert.match(
    judgeMeshes(["Biceps"], idx).reasons.join(),
    /is empty or has no size/,
  );
});

test("bad example: a mesh far below the published volume is undersized", () => {
  const idx = index(pair("Masseter", { vol: 9 }));
  const j = judgeMeshes(["Masseter"], idx, {
    published: { left: 29.5, right: 29.6 },
  });
  assert.equal(j.sizes[0].status, "undersized");
  assert.match(j.reasons.join(), /left volume 9\.0 cm3 is 31%/);
});

test("the size rule sums the parts and is exactly at the limit", () => {
  const idx = index(pair("A part", { vol: 5 }), pair("B part", { vol: 5 }));
  const ok = judgeMeshes(["A part", "B part"], idx, {
    published: { left: 20, right: 20 },
  });
  assert.equal(ok.sizes[0].status, "ok");
  const bad = judgeMeshes(["A part", "B part"], idx, {
    published: { left: 20.1, right: 20.1 },
  });
  assert.equal(bad.sizes[0].status, "undersized");
});

test("an open mesh has no reliable volume: no verdict, only a warning", () => {
  const idx = index(pair("Masseter", { vol: 9, closed: false }));
  const j = judgeMeshes(["Masseter"], idx, {
    published: { left: 29.5, right: 29.6 },
  });
  assert.equal(j.sizes[0].status, "not measurable");
  assert.deepEqual(j.reasons, []);
  assert.equal(j.warnings.length, 2);
});

const record = (id, en) => ({
  id,
  region: "back",
  names: { en: { text: en }, la: { text: `Musculus ${en}` } },
});
const factsOf = (meshes) => ({
  header: { reference: { midlineX: 0 } },
  meshes,
  others: { "8: Visceral systems": ["Tongue"] },
});
const noPublished = { items: [] };

test("each status: present, missing, wrong", () => {
  const records = [
    record("ta2-1", "Alpha muscle"),
    record("ta2-2", "Beta muscle"),
    record("ta2-3", "Gamma muscle"),
  ];
  const facts = factsOf([
    ...pair("Alpha muscle"),
    mesh("Gamma muscle.l", -0.1),
    mesh("Gamma muscle.r", -0.1),
  ]);
  const mapping = {
    entries: {
      "ta2-2": {
        match: "none",
        judgement: false,
        reason: "No mesh has this name.",
      },
    },
  };
  const { muscles } = judgeMuscles(records, facts, mapping, noPublished);
  assert.deepEqual(
    muscles.map((m) => [m.id, m.status, m.match]),
    [
      ["ta2-1", "present", "exact"],
      ["ta2-2", "missing", "none"],
      ["ta2-3", "wrong", "exact"],
    ],
  );
});

test("a muscle present as parts is found through the reviewed mapping", () => {
  const records = [record("ta2-1", "Alpha muscle")];
  const facts = factsOf([
    ...pair("Long part of alpha muscle"),
    ...pair("Short part of alpha muscle"),
  ]);
  const mapping = {
    entries: {
      "ta2-1": {
        match: "parts",
        meshes: ["Long part of alpha muscle", "Short part of alpha muscle"],
        judgement: false,
        reason: "Named parts.",
      },
    },
  };
  const { muscles, unclaimed } = judgeMuscles(
    records,
    facts,
    mapping,
    noPublished,
  );
  assert.equal(muscles[0].status, "present");
  assert.equal(muscles[0].match, "parts");
  assert.deepEqual(unclaimed, []);
});

test("the mapping must be complete and honest", () => {
  const records = [record("ta2-1", "Alpha muscle")];
  const facts = factsOf([...pair("Part of alpha muscle"), ...pair("Zeta")]);
  const run = (entries) =>
    judgeMuscles(records, facts, { entries }, noPublished);
  assert.throws(() => run({}), /no exact mesh name and no reviewed mapping/);
  assert.throws(
    () =>
      run({
        "ta2-1": {
          match: "parts",
          meshes: ["Missing mesh"],
          judgement: true,
          reason: "x",
        },
      }),
    /is not in the muscle system/,
  );
  assert.throws(
    () =>
      run({
        "ta2-1": {
          match: "parts",
          meshes: ["Zeta"],
          judgement: false,
          reason: "x",
        },
      }),
    /does not contain the muscle's name, so it is a judgement/,
  );
  assert.throws(
    () =>
      run({
        "ta2-1": { match: "none", judgement: false, reason: "" },
      }),
    /needs a reason/,
  );
});

test("a mesh in the muscle system that is not a muscle and not understood must be looked at", () => {
  const records = [record("ta2-1", "Alpha muscle")];
  const facts = factsOf([...pair("Alpha muscle"), ...pair("Mystery thing")]);
  assert.throws(
    () => judgeMuscles(records, facts, { entries: {} }, noPublished),
    /nobody has looked at/,
  );
  const ok = judgeMuscles(
    records,
    facts,
    { entries: {}, unclaimedNotes: { "Mystery thing": "A test thing." } },
    noPublished,
  );
  assert.equal(ok.unclaimed[0].note, "A test thing.");
});

test("an exact mesh name must not be overridden by a mapping entry", () => {
  const records = [record("ta2-1", "Alpha muscle")];
  const facts = factsOf(pair("Alpha muscle"));
  assert.throws(
    () =>
      judgeMuscles(
        records,
        facts,
        {
          entries: {
            "ta2-1": { match: "none", judgement: false, reason: "x" },
          },
        },
        noPublished,
      ),
    /must not have a mapping entry/,
  );
});

test("nearest names are only a prompt: names with shared words", () => {
  const near = nearestNames("Stapedius muscle", [
    "Stapedius nerve",
    "Masseter",
  ]);
  assert.deepEqual(near, ["Stapedius nerve"]);
});

const area = (name, x, half = 0.01) =>
  mesh(name, x, { collection: "2: Muscular insertions", half });

test("attachment sides: a swapped pair, a lone wrong area, the midline and a right one", () => {
  const facts = factsOf([
    area("Piriformis muscle.ol", -0.034),
    area("Piriformis muscle.or", 0.034),
    area("Pectineus muscle.el", -0.096),
    area("Pectineus muscle.er", -0.096),
    area("Procerus muscle.ol", 0.001),
    area("Sartorius muscle.ol", 0.05),
    area("Sartorius muscle.or", -0.05),
  ]);
  const r = checkAttachmentSides(facts);
  assert.equal(r.checked, 7);
  assert.deepEqual(
    r.wrong.map((w) => w.name),
    ["Pectineus muscle.el", "Piriformis muscle.ol", "Piriformis muscle.or"],
  );
  assert.equal(r.swappedPairs.length, 1);
  assert.equal(r.single.length, 1);
  assert.equal(r.single[0].name, "Pectineus muscle.el");
  assert.deepEqual(
    r.nearMidline.map((w) => w.name),
    ["Procerus muscle.ol"],
  );
});

test("attachment sides: an area just outside 2 mm counts, just inside does not", () => {
  const facts = factsOf([
    area("A muscle.ol", -0.0021, 0.0005),
    area("B muscle.ol", -0.002, 0.0005),
  ]);
  const r = checkAttachmentSides(facts);
  assert.deepEqual(
    r.wrong.map((w) => w.name),
    ["A muscle.ol"],
  );
  assert.equal(r.nearMidline.length, 1);
});

test("the committed facts come from the pinned file and give the committed report", () => {
  const facts = parseFacts(
    readFileSync(join(root, "docs/model-report/facts.jsonl"), "utf8"),
  );
  assert.equal(facts.header.source.sha256, PINS.blendSha256);
  assert.equal(facts.header.scene.scaleLength, 1);
  assert.equal(facts.header.reference.skeletonLeftXSmallerThanRight, 0);
  const { report, markdown } = makeReport();
  const committed = JSON.parse(
    readFileSync(join(root, "docs/model-report/report.json"), "utf8"),
  );
  assert.deepEqual(committed, JSON.parse(JSON.stringify(report)));
  assert.equal(
    readFileSync(join(root, "docs/model-report/report.md"), "utf8"),
    markdown,
  );
  const t = report.totals;
  assert.equal(t.present + t.missing + t.wrong, 242);
  assert.equal(report.muscles.length, 242);
});
