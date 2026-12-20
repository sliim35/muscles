// The model report: the name and side rules, the judging of meshes, the attachment check, and that the
// committed report is what the committed facts give. No Blender is needed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  checkAttachmentSides,
  describeSizes,
  factsDigest,
  judgeMeshes,
  judgeMuscles,
  nearestNames,
  parseAreaName,
  parseFacts,
  parseMeshName,
  sideOfX,
  symmetrySummary,
  validateFacts,
  validatePublished,
} from "../lib/model-report.mjs";
import { renderMarkdown } from "../lib/model-report-render.mjs";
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

// ---- repair round 1 ----

test("an empty mesh without a side and without bounds is wrong, not a crash", () => {
  const empty = {
    type: "mesh",
    name: "Diaphragm",
    collection: "4: Muscular system",
    modifiers: [],
    evaluated: { verts: 0, faces: 0, closed: false, volumeCm3: 0 },
  };
  const j = judgeMeshes(["Diaphragm"], index([empty]));
  assert.match(j.reasons.join(), /Diaphragm is empty or has no size/);
});

test("a missing side is not a measured size, and both sides' values are printed", () => {
  const idx = index([mesh("Masseter.l", 0.1, { vol: 9 })]);
  const j = judgeMeshes(["Masseter"], idx, {
    published: { left: 29.5, right: 29.6 },
  });
  assert.equal(j.sizes[0].status, "undersized");
  assert.equal(j.sizes[1].status, "not measurable");
  assert.doesNotMatch(j.reasons.join(), /right volume/);
  const both = judgeMeshes(
    ["Masseter"],
    index([
      mesh("Masseter.l", 0.1, { vol: 9 }),
      mesh("Masseter.r", -0.1, { vol: 12 }),
    ]),
    { published: { left: 29.5, right: 29.6 } },
  );
  assert.equal(describeSizes(both.sizes), "left 9 cm3, right 12 cm3");
  assert.equal(describeSizes(j.sizes), "left 9 cm3, right not measurable");
});

test("a muscle marked 'none' whose exact name exists in another collection needs a decision", () => {
  const records = [record("ta2-1", "Stapedius muscle")];
  const facts = {
    ...factsOf([]),
    others: {
      "8: Visceral systems": ["Stapedius muscle.l", "Stapedius muscle.r"],
    },
  };
  const entry = { match: "none", judgement: false, reason: "No mesh." };
  assert.throws(
    () =>
      judgeMuscles(
        records,
        facts,
        { entries: { "ta2-1": entry } },
        noPublished,
      ),
    /exists in 8: Visceral systems/,
  );
  const ok = judgeMuscles(
    records,
    facts,
    {
      entries: {
        "ta2-1": {
          ...entry,
          elsewhere: "It is the ear bone muscle of another model.",
        },
      },
    },
    noPublished,
  );
  assert.equal(ok.muscles[0].status, "missing");
});

test("an unclaimed mesh that names one of our muscles needs a recorded reason", () => {
  const records = [record("ta2-1", "Alpha muscle")];
  const facts = factsOf([
    ...pair("Alpha muscle"),
    ...pair("(Alpha extra part)"),
  ]);
  const mapping = { entries: {}, unclaimedNotes: {} };
  assert.throws(
    () => judgeMuscles(records, facts, mapping, noPublished),
    /names one of the 242 muscles/,
  );
  mapping.unclaimedNotes["(Alpha extra part)"] =
    "A variant left out on purpose.";
  assert.equal(
    judgeMuscles(records, facts, mapping, noPublished).unclaimed.length,
    1,
  );
});

test("fascia, bursae, sheaths and tendons stay unclaimed only with a reason for their kind", () => {
  const records = [record("ta2-1", "Alpha muscle")];
  const facts = factsOf([...pair("Alpha muscle"), ...pair("Alpha fascia")]);
  assert.throws(
    () => judgeMuscles(records, facts, { entries: {} }, noPublished),
    /no category reason/,
  );
  const ok = judgeMuscles(
    records,
    facts,
    {
      entries: {},
      categoryReasons: {
        "fascia, aponeurosis, septum, tract":
          "Connective tissue, not a muscle.",
      },
    },
    noPublished,
  );
  assert.equal(
    ok.categoryReasons["fascia, aponeurosis, septum, tract"],
    "Connective tissue, not a muscle.",
  );
});

test("an optional variant part is judged with the muscle and is not left unclaimed", () => {
  const records = [record("ta2-1", "Beta muscle")];
  const facts = factsOf([
    ...pair("Long part of beta muscle"),
    ...pair("(Extra part of beta muscle)"),
  ]);
  const entry = {
    match: "parts",
    meshes: ["Long part of beta muscle"],
    optionalMeshes: ["(Extra part of beta muscle)"],
    judgement: false,
    reason: "Parts.",
  };
  const r = judgeMuscles(
    records,
    facts,
    { entries: { "ta2-1": entry } },
    noPublished,
  );
  assert.equal(r.muscles[0].meshes.length, 4);
  assert.equal(r.unclaimed.length, 0);
  const bad = { ...entry, optionalMeshes: ["(Not there)"] };
  assert.throws(
    () =>
      judgeMuscles(records, facts, { entries: { "ta2-1": bad } }, noPublished),
    /is not in the muscle system/,
  );
});

const factLines = (rows) =>
  `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`;
const goodHeader = {
  type: "header",
  counts: {
    "4: Muscular system": { meshObjects: 2, withoutModifiers: 2 },
    "2: Muscular insertions": { meshObjects: 1, withoutModifiers: 0 },
  },
};
const goodRows = () =>
  [
    goodHeader,
    mesh("Alpha.l", 0.1),
    mesh("Alpha.r", -0.1),
    mesh("Alpha muscle.ol", 0.05, { collection: "2: Muscular insertions" }),
    { type: "others", names: { "1: Skeletal system": ["Femur.l", "Femur.r"] } },
  ].map((r, i) =>
    i > 0 && r.type === "mesh"
      ? {
          ...r,
          base: { verts: 1, faces: 1, closed: true, volumeCm3: 1 },
          evaluated: {
            ...r.evaluated,
            boundaryEdges: 0,
            nonManifoldEdges: 0,
            inconsistentEdges: 0,
            looseVerts: 0,
          },
          groups: [],
          otherCollections: [],
          scale: [1, 1, 1],
        }
      : r,
  );

test("facts: a good file passes; a duplicated, a missing and a malformed row fail", () => {
  const good = goodRows();
  good[3].modifiers = ["SOLIDIFY"];
  assert.doesNotThrow(() => validateFacts(parseFacts(factLines(good))));
  const dup = goodRows();
  dup[2] = { ...dup[1] };
  dup[3].modifiers = ["SOLIDIFY"];
  assert.throws(() => validateFacts(parseFacts(factLines(dup))), /twice/);
  const missing = goodRows();
  missing[3].modifiers = ["SOLIDIFY"];
  missing.splice(2, 1);
  assert.throws(
    () => validateFacts(parseFacts(factLines(missing))),
    /4: Muscular system has 1 mesh/,
  );
  const broken = goodRows();
  broken[3].modifiers = ["SOLIDIFY"];
  delete broken[1].evaluated.closed;
  assert.throws(() => validateFacts(parseFacts(factLines(broken))), /closed/);
  const others = goodRows();
  others[3].modifiers = ["SOLIDIFY"];
  others[4].names["1: Skeletal system"].push("Femur.l");
  assert.throws(() => validateFacts(parseFacts(factLines(others))), /twice/);
});

const FACTS_SHA256 =
  "193a262e100b99b1de3befab5165471c88632dff3dd9425f4624aed6907bb447";
test("the committed facts are exactly the reviewed file; a new extraction needs this pin changed", () => {
  const text = readFileSync(
    join(root, "docs/model-report/facts.jsonl"),
    "utf8",
  );
  assert.equal(factsDigest(text), FACTS_SHA256);
  validateFacts(parseFacts(text));
  const lines = text.split("\n");
  const changed = lines
    .map((l, i) =>
      i === 5
        ? l.replace(/"verts":(\d+)/, (_, v) => `"verts":${Number(v) + 1}`)
        : l,
    )
    .join("\n");
  assert.notEqual(factsDigest(changed), FACTS_SHA256);
  assert.notEqual(
    factsDigest(lines.filter((_, i) => i !== 5).join("\n")),
    FACTS_SHA256,
  );
});

test("left-named wrong areas without a right partner are counted as such", () => {
  const facts = factsOf([
    area("Alone muscle.el", -0.05),
    area("Paired muscle.el", -0.05),
    area("Paired muscle.er", -0.05),
    area("Rightalone muscle.er", 0.05),
  ]);
  const r = checkAttachmentSides(facts);
  assert.equal(r.single.length, 3);
  assert.equal(r.leftNoPartner, 1);
});

test("attachment coordinates keep 0.01 mm so values near 2 mm can be told apart", () => {
  const r = checkAttachmentSides(
    factsOf([area("A muscle.ol", -0.00204, 0.0001)]),
  );
  assert.equal(r.wrong[0].xMm, -2.04);
});

test("left and right volumes: how many muscles differ, and by how much", () => {
  const m = (id, l, r) => ({
    id,
    meshes: [
      { side: "l", closed: true, volumeCm3: l },
      { side: "r", closed: true, volumeCm3: r },
    ],
  });
  const s = symmetrySummary([
    m("a", 10, 10),
    m("b", 20, 19),
    {
      id: "c",
      meshes: [
        { side: "l", closed: false, volumeCm3: 3 },
        { side: "r", closed: true, volumeCm3: 1 },
      ],
    },
  ]);
  assert.deepEqual(s, {
    compared: 2,
    differing: 1,
    largestDifferencePercent: 5,
  });
});

test("puborectalis stays missing but is a judgement that names the Pubo-analis mesh", () => {
  const { report } = makeReport();
  const p = report.muscles.find((x) => x.id === "added-puborectalis");
  assert.equal(p.status, "missing");
  assert.equal(p.judgement, true);
  assert.deepEqual(p.candidates, ["Pubo-analis muscle"]);
});

// ---- after the second review ----

test("facts: one name in two collections, and a missing base or edge value, fail", () => {
  const rows = () => {
    const g = goodRows();
    g[3].modifiers = ["SOLIDIFY"];
    return g;
  };
  const check = (g) => validateFacts(parseFacts(factLines(g)));
  assert.doesNotThrow(() => check(rows()));
  const twice = rows();
  twice[4].names["3: Joints"] = ["Femur.l"];
  assert.throws(() => check(twice), /"Femur\.l" appears twice/);
  const base = rows();
  delete base[1].base.faces;
  assert.throws(() => check(base), /base mesh lacks faces/);
  const edge = rows();
  delete edge[1].evaluated.inconsistentEdges;
  assert.throws(() => check(edge), /evaluated mesh lacks inconsistentEdges/);
});

test("published volumes: a missing or zero value, a wrong name or a repeated ID fails", () => {
  const records = [record("ta2-1", "Masseter")];
  const item = { id: "ta2-1", muscle: "Masseter", left: 29.5, right: 29.6 };
  const check = (...items) => validatePublished({ items }, records);
  assert.doesNotThrow(() => check(item));
  for (const bad of [
    { ...item, right: undefined },
    { ...item, left: 0 },
    { ...item, left: "29" },
    { ...item, muscle: "Temporalis" },
    { ...item, id: "ta2-9" },
  ])
    assert.throws(() => check(bad), /published/);
  assert.throws(() => check(item, item), /twice/);
});

test("a partner too near the midline is not called correctly placed", () => {
  const r = checkAttachmentSides(
    factsOf([area("A muscle.el", -0.05), area("A muscle.er", -0.001, 0.0001)]),
  );
  assert.match(r.single[0].partner, /too near the midline/);
});

test("the reviewed judgements on pectoralis major and the oblique arytenoid hold", () => {
  const { report } = makeReport();
  const mapping = JSON.parse(
    readFileSync(join(root, "docs/model-report/mapping.json"), "utf8"),
  );
  assert.deepEqual(mapping.entries["ta2-2301"].optionalMeshes, [
    "(Abdominal part of pectoralis major muscle)",
  ]);
  const oblique = report.muscles.find((m) => m.id === "ta2-2203");
  assert.equal(oblique.status, "wrong");
  assert.match(oblique.reasons.join(), /^incomplete: /);
});

test("the page counts published values, measured muscles and differences from issue 20 apart", () => {
  const { report } = makeReport();
  const r = structuredClone(report);
  r.sizeChecked = r.sizeChecked.slice(0, 2);
  r.attachments.notInIssue20 = [];
  r.attachments.onlyInIssue20 = ["Pectineus muscle.el"];
  const page = renderMarkdown(r);
  assert.match(page, /3 of the 242 muscles have a published value/);
  assert.match(page, /2 of them could be measured/);
  assert.match(page, /Only in the issue: `Pectineus muscle\.el`/);
  assert.doesNotMatch(page, /just outside the 2 mm limit/);
});
