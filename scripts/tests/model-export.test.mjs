// The model export: the guard against excluded parts, IDs, sides, the repair rule, the geometry steps, and the
// checks of the committed files, each shown to fail on a bad example. No Blender is needed.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadAll } from "../../src/data/load.mjs";
import { diskIo, loadContext } from "../check-models.mjs";
import {
  meshPieces,
  PIECE_LIMITS,
  pieceFailures,
  pieceStats,
  REACH_TOLERANCE_MM,
  reachGap,
} from "../lib/model-attach.mjs";
import { checkModels } from "../lib/model-check.mjs";
import {
  AREA_REVIEW,
  allowlistObjects,
  areaId,
  assertAllowed,
  attachmentProblem,
  boneId,
  checkAllowlist,
  coverageOf,
  creditProblems,
  DENY,
  denyHits,
  deriveOwner,
  GEOMETRY_REASONS,
  judgeRepair,
  limitMm,
  materialKind,
  muscleMeshId,
  NAME_OVERRIDES,
  parseAreaName,
  sideOfBounds,
  sideProblem,
  slug,
} from "../lib/model-export.mjs";
import {
  blenderToGltf,
  buildTree,
  compact,
  flipAll,
  isClosed,
  maxDeviation,
  mixedTriangles,
  nearestDistance,
  signedVolume,
  simplifierReady,
  simplifyByFlag,
  smoothNormals,
  splitByFlag,
  weld,
  windForDeterminant,
} from "../lib/model-geometry.mjs";
import { makeIo, readGlb, writeGlb } from "../lib/model-gltf.mjs";
import {
  anatomyShapeProblems,
  reachAccountProblems,
} from "../lib/model-shape.mjs";
import { specNumbers, withNumbers } from "../lib/model-spec.mjs";
import {
  checkBoneRows,
  ownedFile,
  stringifyManifest,
  writeOutput,
} from "../model-build.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const clone = (x) => JSON.parse(JSON.stringify(x));

// ---- the guard ----------------------------------------------------------------------------------------------

test("the guard refuses the inner ear, the kidney, Brainder and white matter, by name, material and collection", () => {
  const cases = [
    [{ name: "Cochlea.l" }, "inner ear"],
    [{ name: "Anterior semicircular canal.l" }, "inner ear"],
    [{ name: "Kidney.l", materials: ["Organ"] }, "kidney"],
    [{ name: "Left renal vein" }, "kidney"],
    [{ name: "Medial lemniscus", materials: ["White matter"] }, "white matter"],
    [
      { name: "Some tract", collections: ["White matter of telencephalon"] },
      "white matter",
    ],
    [{ name: "Cortex", materials: ["Brainder surface"] }, "Brainder"],
    [{ name: "Anything", collections: ["Brainder"] }, "Brainder"],
    [{ name: "Malleus.l", materials: ["Bone-1"] }, "middle ear"],
    [{ name: "Bone", collections: ["Auditory ossicles"] }, "middle ear"],
    [{ name: "Inner ear bone", collections: ["Internal ear"] }, "inner ear"],
  ];
  for (const [record, group] of cases) {
    const hits = denyHits(record);
    assert.ok(
      hits.some((h) => h.group === group),
      `${JSON.stringify(record)} should hit ${group}`,
    );
    assert.throws(() => assertAllowed(record), /Excluded part/);
  }
});

test("the guard lets the exported objects through, and also refuses when the allowlist names an excluded object", () => {
  for (const name of [
    "Humerus.l",
    "Short head of biceps brachii.l",
    "Scapula.l",
    "Vertebra T1",
    "Abductor pollicis longus.ol",
  ]) {
    assert.deepEqual(
      denyHits({
        name,
        materials: ["Bone", "Cartilage"],
        collections: ["Left upper limb", "Skeleton of upper limbs"],
      }),
      [],
    );
  }
  const allow = read("scripts/model-export/allowlist.json");
  const bad = clone(allow);
  bad.bones.push({
    name: "Kidney.l",
    layer: "bones",
    side: "l",
    slug: "kidney",
    ta2Row: 1180,
    ta2Exact: true,
    ta2Term: "Humerus",
  });
  // the allowlist check passes it (it only checks form) ...
  const { muscles, rowIndex } = loadAll();
  const problems = checkAllowlist(bad, {
    muscles,
    officialRanges: rowIndex.official,
  });
  assert.deepEqual(
    problems.filter((p) => /Kidney/.test(p)),
    [],
  );
  // ... and the guard that runs on every object read from the model stops it.
  const record = {
    name: "Kidney.l",
    materials: ["Organ"],
    collections: ["8: Visceral systems"],
  };
  assert.throws(
    () => assertAllowed(record),
    /Excluded part: "Kidney.l" matches the kidney rule/,
  );
  assert.ok(allowlistObjects(bad).some((o) => o.name === "Kidney.l"));
});

test("no object of the committed allowlist and no mesh of the manifest hits a deny rule", () => {
  const allow = read("scripts/model-export/allowlist.json");
  for (const o of allowlistObjects(allow))
    assert.deepEqual(denyHits({ name: o.name }), [], o.name);
  const manifest = read("public/models/manifest.json");
  for (const m of manifest.meshes)
    assert.deepEqual(denyHits({ name: m.originalName }), [], m.id);
  assert.ok(DENY.length >= 5);
});

// ---- names, IDs, sides -------------------------------------------------------------------------------------

test("IDs follow from the TA2 row, side, part and kind", () => {
  assert.equal(
    slug("Short head of biceps brachii"),
    "short-head-of-biceps-brachii",
  );
  assert.equal(muscleMeshId("ta2-2457", "l", null), "ta2-2457-l");
  assert.equal(
    muscleMeshId("ta2-2464", "l", "short-head-of-biceps-brachii"),
    "ta2-2464-l-short-head-of-biceps-brachii",
  );
  assert.equal(boneId(1180, true, "l"), "ta2-1180-l");
  assert.equal(
    boneId(1265, false, "l", "first-metacarpal-bone"),
    "ta2-1265-l-first-metacarpal-bone",
  );
  assert.equal(
    areaId("ta2-2464", "l", "short-head-of-biceps-brachii", "o", ""),
    "ta2-2464-l-short-head-of-biceps-brachii-o",
  );
  assert.equal(areaId("ta2-2500", "l", null, "e", "3"), "ta2-2500-l-e3");
  assert.deepEqual(parseAreaName("Extensor digitorum.e3l"), {
    base: "Extensor digitorum",
    kind: "e",
    index: "3",
    side: "l",
  });
  assert.equal(parseAreaName("Humerus.l"), null);
  assert.equal(materialKind(["Origin-Flexion", null]), "origin");
  assert.equal(materialKind(["End-Extension"]), "end");
  assert.equal(materialKind(["Muscular origin"]), null);
});

test("sides: left is +X, 2 mm from the midline decides, a midline mesh must be on the midline", () => {
  const at = (x0, x1) => ({ min: [x0, 0, 0], max: [x1, 1, 1] });
  assert.equal(sideOfBounds(at(0.1, 0.2)), "left");
  assert.equal(sideOfBounds(at(-0.2, -0.1)), "right");
  assert.equal(sideOfBounds(at(-0.001, 0.001)), "midline");
  assert.equal(sideProblem("l", at(0.1, 0.2)), null);
  assert.match(
    sideProblem("l", at(-0.28, -0.26)),
    /named l but its centre is on the right/,
  );
  assert.match(
    sideProblem("l", at(0.0005, 0.002)),
    /within 2 mm of the midline/,
  );
  assert.match(sideProblem("r", at(0.1, 0.2)), /named r/);
  assert.equal(sideProblem("m", at(-0.03, 0.03)), null);
  assert.match(sideProblem("m", at(0.1, 0.2)), /named m/);
  assert.match(sideProblem("x", at(0.1, 0.2)), /not l, r or m/);
});

test("the repair rule proves a mirrored area by contact, and refuses what it cannot prove", () => {
  const original = { meanMm: 0.29, maxMm: 0.8 };
  assert.equal(
    judgeRepair({ mirrored: { meanMm: 0.29, maxMm: 0.8 }, original }).ok,
    true,
  );
  assert.match(
    judgeRepair({
      mirrored: { meanMm: 0.7, maxMm: 0.9 },
      original: { meanMm: 0.7, maxMm: 0.9 },
    }).reason,
    /mean distance/,
  );
  assert.match(
    judgeRepair({
      mirrored: { meanMm: 0.3, maxMm: 1.5 },
      original: { meanMm: 0.3, maxMm: 1.5 },
    }).reason,
    /largest distance/,
  );
  assert.match(
    judgeRepair({ mirrored: { meanMm: 0.45, maxMm: 0.9 }, original }).reason,
    /does not touch as closely/,
  );
});

test("the error limit grows with the size of the mesh, between its floor and its ceiling", () => {
  assert.equal(limitMm("muscles", 0.04), 0.15);
  assert.equal(limitMm("muscles", 0.5), 0.25);
  assert.equal(limitMm("muscles", 5), 0.4);
  assert.equal(limitMm("context", 0.3), 1);
  assert.equal(limitMm("attachments", 0.3), 0.15);
});

// ---- the allowlist ------------------------------------------------------------------------------------------

test("the committed allowlist is consistent with the muscle records, the model report and the official rows", () => {
  const allow = read("scripts/model-export/allowlist.json");
  const { muscles, rowIndex } = loadAll();
  const report = read("docs/model-report/report.json");
  const reportMeshes = new Map(
    report.muscles
      .filter((m) => m.region === allow.region)
      .map((m) => [
        m.id,
        m.meshes.filter((x) => x.side === "l").map((x) => x.name),
      ]),
  );
  assert.deepEqual(
    checkAllowlist(allow, {
      muscles,
      reportMeshes,
      officialRanges: rowIndex.official,
    }),
    [],
  );
  assert.equal(allow.muscles.length, 40);
  assert.equal(allow.missingMuscles.length, 2);
  // the 54 wrong-side areas of the model report: those of this region are exactly the three repaired ones
  const wrong = new Set(report.attachments.wrong.map((w) => w.name));
  const repaired = allow.areas.filter((a) => a.repair).map((a) => a.name);
  const region = allow.areas
    .filter((a) => wrong.has(a.name))
    .map((a) => a.name);
  assert.deepEqual(region.sort(), repaired.sort());
});

test("the allowlist check fails on a bad example", () => {
  const allow = read("scripts/model-export/allowlist.json");
  const { muscles, rowIndex } = loadAll();
  const ctx = { muscles, officialRanges: rowIndex.official };
  const run = (mutate) => {
    const a = clone(allow);
    mutate(a);
    return checkAllowlist(a, ctx);
  };
  assert.deepEqual(checkAllowlist(allow, ctx), []);
  assert.ok(
    run((a) => a.muscles[0].objects.push(a.muscles[0].objects[0])).some((p) =>
      /listed twice/.test(p),
    ),
  );
  assert.ok(
    run((a) => a.muscles.pop()).some((p) =>
      /neither listed nor missing/.test(p),
    ),
  );
  assert.ok(
    run((a) =>
      a.missingMuscles.push({ muscleId: "ta2-9999", reason: "x" }),
    ).some((p) => /not a record/.test(p)),
  );
  assert.ok(
    run((a) => {
      a.bones[0].ta2Row = 5;
    }).some((p) => /not a row of the official Part 2/.test(p)),
  );
  assert.ok(
    run((a) => {
      a.bones[0].ta2Row = 2259;
    }).some((p) => /not a row of the official Part 2/.test(p)),
  );
  assert.ok(
    run((a) => {
      a.areas[0].muscleId = "ta2-2475";
    }).some((p) => /has no mesh/.test(p)),
  );
  assert.ok(
    run((a) => {
      a.muscles[0].objects[0].name = "Clavicular part of deltoid muscle.r";
    }).some((p) => /side l/.test(p)),
  );
  assert.ok(
    run((a) => {
      a.bones[0].layer = "muscles";
    }).some((p) => /not a bone layer/.test(p)),
  );
});

// ---- geometry -----------------------------------------------------------------------------------------------

// A cube of side 1 with 12 triangles facing outwards, and a sphere for normals.
function cube() {
  const pos = Float32Array.from([
    0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1,
  ]);
  const tri = Uint32Array.from([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2,
    3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7,
  ]);
  return { pos, tri };
}
function sphere(n = 24) {
  const s = sphereRaw(n);
  return signedVolume(s.pos, s.tri) < 0 ? { ...s, tri: flipAll(s.tri) } : s;
}
function sphereRaw(n) {
  const pos = [];
  const tri = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < n * 2; j++) {
      const a = (Math.PI * i) / n;
      const b = (Math.PI * j) / n;
      pos.push(
        Math.sin(a) * Math.cos(b),
        Math.cos(a),
        Math.sin(a) * Math.sin(b),
      );
    }
  const at = (i, j) => i * n * 2 + (j % (n * 2));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n * 2; j++) {
      if (i > 0) tri.push(at(i, j), at(i + 1, j), at(i, j + 1));
      if (i < n - 1) tri.push(at(i, j + 1), at(i + 1, j), at(i + 1, j + 1));
    }
  return weld(Float32Array.from(pos), Uint32Array.from(tri), null);
}

test("coordinates: Blender (x, y, z) becomes (x, z, -y), which keeps the face direction", () => {
  assert.deepEqual(
    Array.from(blenderToGltf(Float32Array.from([1, 2, 3]))),
    [1, 3, -2],
  );
  const c = cube();
  const v = signedVolume(c.pos, c.tri);
  assert.ok(Math.abs(Math.abs(v) - 1) < 1e-6);
  const g = blenderToGltf(c.pos);
  assert.ok(
    Math.abs(signedVolume(g, c.tri) - v) < 1e-6,
    "a proper rotation keeps the sign of the volume",
  );
});

test("a negative scale turns the faces; baking the transform must turn them back", () => {
  const c = cube();
  const mirroredPos = Float32Array.from(c.pos, (x, i) =>
    i % 3 === 0 ? -x : x,
  );
  const asBaked = signedVolume(mirroredPos, c.tri);
  assert.ok(
    asBaked < 0,
    "mirroring the vertices without fixing the order gives an inside-out cube",
  );
  const fixed = windForDeterminant(c.tri, -1);
  assert.ok(signedVolume(mirroredPos, fixed) > 0.999);
  assert.deepEqual(windForDeterminant(c.tri, 1), c.tri);
  assert.deepEqual(flipAll(flipAll(c.tri)), c.tri);
  assert.ok(isClosed(c.tri));
  assert.ok(!isClosed(c.tri.subarray(0, 33)), "a cube without a face is open");
});

test("weld merges vertices at one position and drops the triangles that collapse", () => {
  const pos = Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]);
  const w = weld(
    pos,
    Uint32Array.from([0, 1, 2, 3, 4, 2, 0, 3, 1]),
    Uint8Array.from([0, 1, 0]),
  );
  assert.equal(w.pos.length / 3, 3);
  assert.equal(w.tri.length / 3, 2);
  assert.equal(w.dropped, 1);
  assert.deepEqual(Array.from(w.flags), [0, 1]);
});

test("the measured deviation is exact on cases with a known answer", () => {
  const c = cube();
  const moved = {
    pos: Float32Array.from(c.pos, (x, i) => (i % 3 === 0 ? x + 0.001 : x)),
    tri: c.tri,
  };
  assert.ok(
    Math.abs(maxDeviation(c, moved) - 0.001) < 1e-6,
    "a cube moved 1 mm along X is 1 mm away",
  );
  // one vertex pulled out 0.5 mm: the farthest vertex of one mesh is 0.5 mm / sqrt(3)-ish from the other's surface
  const pulled = Float32Array.from(c.pos);
  pulled[0] = -0.0005;
  const d = maxDeviation(c, { pos: pulled, tri: c.tri });
  assert.ok(d > 0.0002 && d <= 0.0005 + 1e-9, `pulled corner ${d}`);
  assert.equal(maxDeviation(c, c), 0);
  const tree = buildTree(c.pos, c.tri);
  assert.ok(
    Math.abs(nearestDistance(tree, [0.5, 0.5, 2]) - 1) < 1e-9,
    "1 m above the top face",
  );
  assert.ok(
    Math.abs(nearestDistance(tree, [0.5, 0.5, 0.5]) - 0.5) < 1e-9,
    "inside: the nearest face",
  );
});

test("simplifying by an error limit keeps the shape within the limit and removes triangles on flat parts", async () => {
  await simplifierReady();
  // a flat sheet of 40 x 40 squares with a bump in the middle
  const n = 40;
  const pos = [];
  const tri = [];
  for (let y = 0; y <= n; y++)
    for (let x = 0; x <= n; x++)
      pos.push(x / n, y / n, x === 20 && y === 20 ? 0.05 : 0);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = y * (n + 1) + x;
      tri.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  const mesh = {
    pos: Float32Array.from(pos),
    tri: Uint32Array.from(tri),
    flags: new Uint8Array(tri.length / 3),
  };
  const out = simplifyByFlag(mesh, 0.001, true);
  assert.ok(
    out.tri.length < mesh.tri.length / 4,
    `${out.tri.length} of ${mesh.tri.length}`,
  );
  assert.ok(
    maxDeviation(mesh, out) <= 0.001 + 1e-9,
    "the bump of 5 cm is kept",
  );
  const bumped = out.pos.some((v, i) => i % 3 === 2 && v > 0.04);
  assert.ok(bumped);
});

test("normals follow a sphere, and a flag border has no mixed triangle and no seam", async () => {
  await simplifierReady();
  const s = sphere();
  const normals = smoothNormals(s.pos, s.tri);
  let worst = 1;
  for (let i = 0; i < s.pos.length; i += 3) {
    const l = Math.hypot(s.pos[i], s.pos[i + 1], s.pos[i + 2]);
    worst = Math.min(
      worst,
      (normals[i] * s.pos[i] +
        normals[i + 1] * s.pos[i + 1] +
        normals[i + 2] * s.pos[i + 2]) /
        l,
    );
  }
  assert.ok(worst > 0.99, `smallest cosine ${worst}`);
  // flag the upper half
  const flags = new Uint8Array(s.tri.length / 3);
  for (let t = 0; t < flags.length; t++) {
    const y =
      (s.pos[s.tri[t * 3] * 3 + 1] +
        s.pos[s.tri[t * 3 + 1] * 3 + 1] +
        s.pos[s.tri[t * 3 + 2] * 3 + 1]) /
      3;
    flags[t] = y > 0.05 ? 1 : 0;
  }
  const simple = simplifyByFlag({ pos: s.pos, tri: s.tri, flags }, 0.01, true);
  assert.ok(simple.tri.length < s.tri.length);
  const n2 = smoothNormals(simple.pos, simple.tri);
  const split = splitByFlag(simple.pos, n2, simple.tri, simple.flags);
  assert.equal(
    mixedTriangles(split.flag, split.tri),
    0,
    "every triangle has one value at its three corners",
  );
  assert.ok(split.flag.some((v) => v === 1) && split.flag.some((v) => v === 0));
  // duplicated border vertices have the same position and the same normal
  const seen = new Map();
  let pairs = 0;
  for (let v = 0; v < split.flag.length; v++) {
    const key = `${split.pos[v * 3]},${split.pos[v * 3 + 1]},${split.pos[v * 3 + 2]}`;
    if (seen.has(key)) {
      const o = seen.get(key);
      pairs++;
      assert.notEqual(split.flag[v], split.flag[o]);
      for (let k = 0; k < 3; k++)
        assert.equal(split.normal[v * 3 + k], split.normal[o * 3 + k]);
    } else seen.set(key, v);
  }
  assert.ok(pairs > 10, `${pairs} duplicated border vertices`);
  // the border does not move: every vertex shared by both flags is a vertex of the source
  const sourceKeys = new Set();
  for (let i = 0; i < s.pos.length; i += 3)
    sourceKeys.add(`${s.pos[i]},${s.pos[i + 1]},${s.pos[i + 2]}`);
  for (const key of seen.keys()) assert.ok(sourceKeys.has(key));
  // compact keeps flags in step with triangles
  const c = compact(s.pos, s.tri.subarray(0, 30), flags.subarray(0, 10));
  assert.equal(c.flags.length, 10);
});

// ---- the files ----------------------------------------------------------------------------------------------

test("a file written twice from the same meshes is byte-identical", async () => {
  const c = cube();
  const mesh = {
    id: "ta2-1-l",
    extras: { id: "ta2-1-l" },
    pos: c.pos,
    normal: smoothNormals(c.pos, c.tri),
    tri: c.tri,
    attribute: { name: "_TENDON", values: new Uint8Array(8).fill(1) },
  };
  const args = {
    sceneName: "t",
    meshes: [mesh],
    material: { name: "muscle", baseColor: [1, 0, 0, 1], doubleSided: false },
    copyright: "x",
  };
  const a = await writeGlb(args);
  const b = await writeGlb(args);
  assert.equal(
    createHash("sha256").update(a).digest("hex"),
    createHash("sha256").update(b).digest("hex"),
  );
  const back = await readGlb(a);
  assert.equal(back.nodes[0].name, "ta2-1-l");
  assert.equal(back.nodes[0].tri.length, 36);
  assert.deepEqual(
    Array.from(back.nodes[0].attributes._TENDON),
    new Array(8).fill(1),
  );
  assert.ok(
    maxDeviation(
      { pos: c.pos, tri: c.tri },
      { pos: back.nodes[0].pos, tri: back.nodes[0].tri },
    ) < 1e-3,
  );
});

// ---- the checks of pnpm verify ------------------------------------------------------------------------------

let manifest;
let io;
let ctx;
before(async () => {
  manifest = read("public/models/manifest.json");
  io = diskIo();
  ctx = await loadContext();
});

// mutate changes a copy of the manifest, mutateCtx a copy of the allowlist, the sources table and the credits.
const run = async (mutate, { content = false, wrapIo, mutateCtx } = {}) => {
  const m = clone(manifest);
  mutate(m);
  const c = {
    ...ctx,
    allowlist: clone(ctx.allowlist),
    anatomy: clone(ctx.anatomy),
    credits: clone(ctx.credits),
  };
  mutateCtx?.(c);
  return checkModels(m, wrapIo ? wrapIo(io) : io, c, { content });
};
const has = (problems, re) => problems.some((p) => re.test(p));

test("the committed files pass every check, and the manifest is the generated text", async () => {
  assert.deepEqual(await checkModels(manifest, io, ctx), []);
  assert.equal(
    readFileSync(join(root, "public/models/manifest.json"), "utf8"),
    stringifyManifest(manifest),
  );
});

test("check: a changed or missing file, a file that is not listed, a name that is not the hash", async () => {
  const flip = (io0) => ({
    ...io0,
    read: (n) => {
      const b = io0.read(n);
      if (n.includes(".bones.")) {
        const c = Uint8Array.from(b);
        c[c.length - 1] ^= 1;
        return c;
      }
      return b;
    },
  });
  assert.ok(
    has(await run(() => {}, { wrapIo: flip }), /bones.*SHA-256 differs/),
  );
  const hide = (io0) => ({
    ...io0,
    read: (n) => (n.includes(".bones.") ? null : io0.read(n)),
  });
  assert.ok(
    has(
      await run(() => {}, { wrapIo: hide }),
      /in the manifest and not on disk/,
    ),
  );
  const extra = (io0) => ({
    ...io0,
    list: () => [...io0.list(), "upper-limb.l.muscles.aaaaaaaaaaaa.glb"],
  });
  assert.ok(
    has(
      await run(() => {}, { wrapIo: extra }),
      /on disk and not in the manifest/,
    ),
  );
  const renamed = manifest.files[0].path.replace(
    /\.[0-9a-f]{12}\.glb/,
    ".000000000000.glb",
  );
  const alias = (io0) => ({
    ...io0,
    read: (n) => io0.read(n === renamed ? manifest.files[0].path : n),
  });
  assert.ok(
    has(
      await run(
        (m) => {
          m.files[0].path = renamed;
        },
        { wrapIo: alias },
      ),
      /hash in the name/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.files[0].bytes += 1;
      }),
      /bytes on disk/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.files[0].path = "x.glb";
      }),
      /is not <region>/,
    ),
  );
});

test("check: ID, TA2 ID, source, licence and state of every mesh", async () => {
  assert.ok(
    has(
      await run((m) => {
        m.meshes[1].id = m.meshes[0].id;
      }),
      /ID is used twice/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[0].id = "Bad ID";
      }),
      /not a valid ID/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        delete m.meshes[0].ta2Id;
      }),
      /no TA2 ID/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[0].licence = "CC-BY-NC-4.0";
      }),
      /licence is "CC-BY-NC-4.0"/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        delete m.meshes[0].licence;
      }),
      /no licence/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        delete m.meshes[0].source;
      }),
      /no source/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[0].source = "somewhere";
      }),
      /is not z-anatomy@/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[0].state = "guessed";
      }),
      /not one of from-model/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        delete m.meshes[0].state;
      }),
      /no state/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[0].maxDeviationMm = 9;
      }),
      /above its limit/,
    ),
  );
  const muscleIndex = manifest.meshes.findIndex((x) => x.layer === "muscles");
  assert.ok(
    has(
      await run((m) => {
        m.meshes[muscleIndex].ta2Id += 1;
      }),
      /ta2Id is .*the allowlist gives/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[muscleIndex].muscleId = "ta2-1";
      }),
      /not a muscle record/,
    ),
  );
  const boneIndex = manifest.meshes.findIndex((x) => x.layer === "bones");
  assert.ok(
    has(
      await run((m) => {
        m.meshes[boneIndex].ta2Id = 5;
      }),
      /not a row of the official Part 2/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[boneIndex].ta2Id = 1181;
      }),
      /ID does not follow/,
    ),
  );
});

test("check: excluded parts in a name, a material or a collection", async () => {
  assert.ok(
    has(
      await run((m) => {
        m.meshes[0].originalName = "Kidney.l";
      }),
      /excluded part \(kidney\)/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[0].originalName = "Cochlea.l";
      }),
      /excluded part \(inner ear\)/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.exclusions.materialsSeen.push("White matter");
      }),
      /excluded part \(white matter\): material/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.exclusions.collectionsSeen.push("Brainder");
      }),
      /excluded part \(Brainder\): collection/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.exclusions.hits = 1;
      }),
      /deny hits/,
    ),
  );
});

test("check: sides, repaired areas", async () => {
  const left = manifest.meshes.findIndex(
    (x) => x.layer === "bones" && x.side === "l",
  );
  assert.ok(
    has(
      await run((m) => {
        const b = m.meshes[left].bounds;
        b.min[0] = -0.3;
        b.max[0] = -0.2;
      }),
      /named l but its centre is on the right/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[left].side = "r";
      }),
      /named r/,
    ),
  );
  const area = manifest.meshes.findIndex(
    (x) => x.layer === "attachments" && x.repair,
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[area].state = "from-model";
      }),
      /repaired area must say/,
    ),
  );
  const plain = manifest.meshes.findIndex(
    (x) => x.layer === "attachments" && !x.repair,
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[plain].state = "reconstructed";
      }),
      /reconstructed with no repair/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[plain].bone = "ta2-1-l";
      }),
      /not a mesh of the bones layer/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[plain].kind = "insertion";
      }),
      /kind is "insertion"/,
    ),
  );
  assert.ok(manifest.meshes.filter((x) => x.repair).length === 3);
});

test("check: the muscles of the region, missing muscles, size limits, credits, paths", async () => {
  assert.ok(
    has(
      await run((m) => {
        m.muscles.pop();
      }),
      /does not list/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.muscles.push({ ...m.muscles[0] });
      }),
      /listed twice/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.muscles.find((x) => x.state === "from-model").meshes.pop();
      }),
      /list of meshes differs/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        const x = m.muscles.find((y) => y.state === "from-model");
        x.state = "missing";
        x.reason = "r";
      }),
      /missing, but it has a mesh/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.muscles.find((x) => x.state === "missing").state = "from-model";
      }),
      /from-model with no mesh/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.files.find((f) => f.layer === "muscles").bytes = 4 * 1024 * 1024;
      }),
      /the first view/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.files.find((f) => f.layer === "attachments").bytes = 3 * 1024 * 1024;
      }),
      /the attachments are/,
    ),
  );
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => {
          c.credits.en.creditsNotice = "BodyParts3D";
        },
      }),
      /BodyParts3D notice/,
    ),
  );
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => {
          delete c.credits.ru.creditsAuthors;
        },
      }),
      /credits \(ru\): creditsAuthors is missing/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.generator.script = "/home/example/x.mjs";
      }),
      /path of a computer/,
    ),
  );
  assert.equal(manifest.muscles.length, 42);
  assert.equal(manifest.muscles.filter((m) => m.state === "missing").length, 2);
});

test("check: what is inside a file differs from the manifest", async () => {
  const some = manifest.meshes.findIndex(
    (x) => x.layer === "muscles" && x.tendonTriangles > 0,
  );
  const slow = { content: true };
  assert.ok(
    has(
      await run((m) => {
        m.meshes[some].triangles += 1;
      }, slow),
      /triangles in the file/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[some].tendonTriangles += 1;
      }, slow),
      /tendonTriangles in the file/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[some].bounds.min[1] += 0.01;
      }, slow),
      /bounds of the file differ/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[some].originalName = "Something else.l";
      }, slow),
      /extras.originalName/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.meshes[some].side = "l";
        m.meshes[some].state = "reconstructed";
      }, slow),
      /extras.state/,
    ),
  );
  assert.ok(
    has(
      await run((m) => {
        m.files[0].nodes += 1;
      }, slow),
      /nodes/,
    ),
  );
});

// ---- the repair round: each thing the independent review found must now fail ------------------------------

const meshOf = (id) => manifest.meshes.findIndex((m) => m.id === id);

test("the capitate patch of the adductor pollicis is withheld: a detached piece on cartilage, and the rest too near other muscles", async () => {
  const w = manifest.withheld.find((x) => x.name === "Adductor pollicis.el");
  // the name says "end" (.el); the kind is derived from the name, as for every area
  assert.equal(w.kind, "end");
  assert.equal(w.reason, "nearer-another-muscle");
  assert.equal(w.pieces.length, 2);
  const detached = w.pieces.find((p) => p.cartilageShare === 1);
  assert.ok(detached.minOwnMm > 14 && detached.minOwnMm < 16);
  assert.ok(detached.triangles < 100);
  assert.equal(meshOf("ta2-2526-l-o"), -1);
  assert.equal(meshOf("ta2-2526-l-e"), -1);
  assert.match(
    attachmentProblem(
      { id: "x", muscleId: "ta2-2526", part: null, kind: "end" },
      "Capitate bone",
      ctx.anatomy,
    ),
    /lies on "Capitate bone"/,
  );
  assert.equal(
    attachmentProblem(
      { id: "x", muscleId: "ta2-2526", part: null, kind: "origin" },
      "Capitate bone",
      ctx.anatomy,
    ),
    null,
  );
  assert.ok(
    has(
      await run((x) => {
        const i = meshOf("ta2-2526-l-e1");
        x.meshes[i].kind = "origin";
        x.meshes[i].id = "ta2-2526-l-o1";
        x.meshes[i].node = "ta2-2526-l-o1";
      }),
      /lies on "Proximal phalanx of hand"/,
    ),
  );
});

test("withheld: the listed parts are not exported, and each has a reason with its evidence", async () => {
  const names = manifest.withheld.map((w) => w.name).sort();
  assert.deepEqual(names, [
    "Adductor pollicis.el",
    "Anconeus muscle.ol",
    "Brachioradialis muscle.ol",
    "Deep head of flexor pollicis brevis.l",
    "Deep head of flexor pollicis brevis.o1l",
    "Deep head of flexor pollicis brevis.ol",
    "Extensor carpi radialis longus.ol",
    "Extensor carpi ulnaris.el",
    "Extensor carpi ulnaris.ol",
    "Extensor digitorum.e1l",
    "Extensor digitorum.e2l",
    "Extensor digitorum.e3l",
    "Extensor digitorum.el",
    "Extensor indicis.el",
    "Extensor pollicis brevis.el",
    "Extensor pollicis brevis.ol",
    "Flexor digiti minimi of hand.el",
    "Flexor digiti minimi of hand.ol",
    "Flexor pollicis longus.ol",
    "Pronator teres.ol",
    "Supraspinatus muscle.el",
    "Ulnar head of flexor carpi ulnaris.ol",
  ]);
  const exported = new Set(manifest.meshes.map((m) => m.originalName));
  for (const n of names) assert.ok(!exported.has(n), n);
  for (const w of manifest.withheld)
    assert.ok(
      w.source ||
        GEOMETRY_REASONS.includes(w.reason) ||
        w.reason === "head-withheld",
      w.name,
    );
  assert.match(
    attachmentProblem(
      { id: "x", muscleId: "ta2-2507", part: null, kind: "end" },
      "Triquetrum bone",
      ctx.anatomy,
    ),
    /Metacarpal bone/,
  );
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf("ta2-2492-l-o1")].muscleMinMm = 39.1;
      }),
      /from its muscle, above/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf("ta2-2492-l-e")].originalName =
          "Extensor carpi ulnaris.el";
      }),
      /withheld and exported/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.withheld.pop();
      }),
      /withheld list differs/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.withheld[0].reason = "because";
      }),
      /not a reason code/,
    ),
  );
  const fpl = manifest.withheld.find(
    (w) => w.name === "Flexor pollicis longus.ol",
  );
  assert.ok(fpl.evidence.muscleMinMm > 30);
});

test("coverage: a muscle is complete, partial with a reason, or missing", async () => {
  const cover = (id) => manifest.muscles.find((m) => m.id === id);
  assert.deepEqual(
    [cover("ta2-2522").coverage, cover("ta2-2522").coverageReason],
    ["partial", "part-withheld"],
  );
  assert.deepEqual(
    [cover("ta2-2534").coverage, cover("ta2-2534").coverageReason],
    ["partial", "parts-missing-in-model"],
  );
  assert.equal(cover("ta2-2534").partsExpected, 3);
  assert.equal(cover("ta2-2534").partsFound, 1);
  assert.equal(cover("ta2-2532").coverage, "complete");
  assert.equal(cover("ta2-2533").partsFound, 4);
  assert.deepEqual(
    [cover("ta2-2475").coverage, cover("ta2-2475").coverageReason],
    ["missing", "no-mesh-in-model"],
  );
  assert.deepEqual(coverageOf({ meshes: 1, withheld: 0, foundParts: 1 }), {
    coverage: "complete",
    reason: null,
  });
  assert.deepEqual(
    coverageOf({ meshes: 1, withheld: 0, foundParts: 1, stopsShort: true }),
    { coverage: "partial", reason: "stops-short-of-insertion" },
  );
  for (const id of ["ta2-2500", "ta2-2521"])
    assert.deepEqual(
      [cover(id).coverage, cover(id).coverageReason],
      ["partial", "stops-short-of-insertion"],
      id,
    );
  assert.equal(
    cover("ta2-2500").reach.find((r) => r.kind === "end").gapMm > 20,
    true,
  );
  // a muscle that stops short cannot be called complete, and a complete one cannot hide a gap
  assert.ok(
    has(
      await run((x) => {
        const m = x.muscles.find((y) => y.id === "ta2-2500");
        m.coverage = "complete";
        m.coverageReason = null;
      }),
      /ta2-2500: coverage complete/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.muscles.find((y) => y.id === "ta2-2452").reach[0].ok = false;
      }),
      /ta2-2452: .*ok=false/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        const m = x.muscles.find((y) => y.id === "ta2-2534");
        m.coverage = "complete";
        m.coverageReason = null;
      }),
      /ta2-2534: coverage complete/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.muscles.find((y) => y.id === "ta2-2522").coverage = "good";
      }),
      /coverage "good"/,
    ),
  );
});

test("exact TA2 rows for heads and for C7, apart from the muscle", async () => {
  const head =
    manifest.meshes[meshOf("ta2-2464-l-short-head-of-biceps-brachii")];
  assert.equal(head.ta2Id, 2466);
  assert.equal(head.muscleTa2Id, 2464);
  assert.equal(head.ta2Exact, true);
  assert.equal(
    manifest.meshes[meshOf("ta2-2452-l-acromial-part-of-deltoid-muscle")].ta2Id,
    2454,
  );
  const c7 = manifest.meshes[meshOf("ta2-1057-m")];
  assert.equal(c7.ta2Exact, true);
  assert.equal(c7.originalName, "Vertebra C7");
  assert.equal(meshOf("ta2-1032-m-vertebra-c7"), -1);
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf("ta2-2464-l-short-head-of-biceps-brachii")].ta2Id =
          2464;
      }),
      /ta2Id is 2464, the allowlist gives 2466/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf("ta2-1057-m")].ta2Id = 1032;
      }),
      /ta2Id is 1032/,
    ),
  );
  const rows = new Set(ctx.muscles.map((m) => m.ta2Id));
  assert.deepEqual(
    deriveOwner("Short head of biceps brachii", ctx.chapter, rows),
    { row: 2466, muscleRow: 2464, part: "short-head-of-biceps-brachii" },
  );
  assert.deepEqual(deriveOwner("Brachialis muscle", ctx.chapter, rows), {
    row: 2469,
    muscleRow: 2469,
    part: null,
  });
  assert.equal(deriveOwner("Not a muscle", ctx.chapter, rows), null);
});

test("allowlist: swapped heads, swapped owners and wrong rows are found from the names", () => {
  const allow = read("scripts/model-export/allowlist.json");
  const report = read("docs/model-report/report.json");
  const reportMeshes = new Map(
    report.muscles
      .filter((m) => m.region === allow.region)
      .map((m) => [
        m.id,
        m.meshes.filter((x) => x.side === "l").map((x) => x.name),
      ]),
  );
  const c = {
    muscles: ctx.muscles,
    reportMeshes,
    officialRanges: ctx.officialRanges,
    chapter: ctx.chapter,
  };
  assert.deepEqual(checkAllowlist(allow, c), []);
  const mutate = (f) => {
    const a = clone(allow);
    f(a);
    return checkAllowlist(a, c);
  };
  const triceps = (a) =>
    a.muscles.find((m) => m.muscleId === "ta2-2471").objects;
  assert.ok(
    mutate((a) => {
      const [long, lateral] = triceps(a);
      [long.part, lateral.part] = [lateral.part, long.part];
    }).some((p) => /the name gives/.test(p)),
  );
  assert.ok(
    mutate((a) => {
      triceps(a)[0].ta2Row = 2473;
    }).some((p) => /TA2 row 2473, the table has 2472/.test(p)),
  );
  const area = (a, name) => a.areas.find((x) => x.name === name);
  assert.ok(
    mutate((a) => {
      const x = area(a, "Supraspinatus muscle.ol");
      const y = area(a, "Infraspinatus muscle.ol");
      [x.muscleId, y.muscleId] = [y.muscleId, x.muscleId];
    }).some((p) => /its name belongs to/.test(p)),
  );
  assert.ok(
    mutate((a) => {
      area(a, "Long head of triceps brachii.ol").part =
        "lateral-head-of-triceps-brachii";
    }).some((p) => /the name gives part/.test(p)),
  );
  assert.ok(
    mutate((a) => {
      a.areas[0].name = "Unknown thing.el";
    }).some((p) => /not a TA2 muscle or head/.test(p)),
  );
  assert.ok(
    mutate((a) => {
      a.withheld[0].reason = "tired";
    }).some((p) => /no reason/.test(p)),
  );
  assert.ok(
    mutate((a) => {
      a.withheld.shift();
    }).some((p) => /the model report has/.test(p)),
  );
});

test("check: attachment lists both ways, bones from the source table and from the shapes", async () => {
  assert.ok(
    has(
      await run((x) => {
        x.muscles.find((y) => y.id === "ta2-2452").attachments.pop();
      }),
      /ta2-2452: its list of attachments differs/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.muscles.find((y) => y.id === "ta2-2452").attachments[0] =
          "ta2-2493-l-o";
      }),
      /ta2-2452: its list of attachments differs/,
    ),
  );
  const short = "ta2-2464-l-short-head-of-biceps-brachii-o";
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf(short)].bone = "ta2-1230-l";
      }),
      /lies on "Ulna"/,
    ),
  );
  assert.ok(
    has(
      await run(
        (x) => {
          x.meshes[meshOf(short)].bone = "ta2-1168-l";
        },
        { content: true },
      ),
      /lies on ta2-1143-l|lies on "Clavicle"/,
    ),
  );
  assert.ok(
    has(
      await run(
        (x) => {
          x.meshes[meshOf(short)].kind = "end";
        },
        { content: true },
      ),
      /extras.kind/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf("ta2-2457-l-o")].boneMeanMm = 2.5;
      }),
      /no reviewed exception/,
    ),
  );
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => {
          c.anatomy.exceptions = c.anatomy.exceptions.filter(
            (x) => x.id !== "ta2-2517-l-o",
          );
        },
      }),
      /no reviewed exception/,
    ),
  );
});

test("check: provenance, exclusion evidence, and the invariants of the manifest", async () => {
  const cases = [
    [
      (x) => (x.meshes[0].source = "z-anatomy@deadbeef"),
      /is not z-anatomy@4a317a3b/,
    ],
    [
      (x) => (x.source.licence = "CC-BY-NC-4.0"),
      /source licence is "CC-BY-NC-4.0"/,
    ],
    [(x) => (x.source.commit = "deadbeef"), /source commit/],
    [(x) => (x.exclusions = { hits: 0 }), /exclusion rules/],
    [(x) => x.exclusions.rules.pop(), /exclusion rules are not/],
    [(x) => (x.exclusions.objectsChecked = 3), /fewer than/],
    [(x) => (x.exclusions.collectionsSeen = []), /no collections seen/],
    [
      (x) => (x.anatomySources["gray-1918"].sha256 = "0".repeat(64)),
      /anatomy source gray-1918/,
    ],
    [(x) => (x.files[0].side = "r"), /another region or side/],
    [(x) => (x.meshes[0].region = "lower-limb"), /region "lower-limb"/],
    [
      (x) => (x.meshes[meshOf("ta2-1143-l")].ta2Term = "Humerus"),
      /ta2Term is "Humerus"/,
    ],
    [(x) => delete x.meshes[0].maxDeviationMm, /maxDeviationMm is missing/],
    [(x) => (x.meshes[0].limitMm = 5), /above the .* mm of its layer/],
  ];
  for (const [mutate, re] of cases)
    assert.ok(has(await run(mutate), re), String(re));
  for (const name of ["Example.GLB", "CREDITS.md", "notes.txt"])
    assert.ok(
      has(
        await run(() => {}, {
          wrapIo: (io0) => ({ ...io0, list: () => [...io0.list(), name] }),
        }),
        new RegExp(`${name} is on disk and not in the manifest`),
      ),
      name,
    );
});

// Writes the bytes of a GLB again with one change, and returns a manifest and an io that agree with the new file.
async function withEditedFile(layer, edit) {
  const { MeshoptEncoder } = await import("meshoptimizer");
  await MeshoptEncoder.ready;
  await (await import("meshoptimizer")).MeshoptDecoder.ready;
  const f = manifest.files.find((x) => x.layer === layer);
  const io0 = diskIo();
  const doc = await makeIo().readBinary(io0.read(f.path));
  edit(doc);
  const bytes = new Uint8Array(await makeIo().writeBinary(doc));
  const sha = createHash("sha256").update(bytes).digest("hex");
  const path = f.path.replace(
    /\.[0-9a-f]{12}\.glb$/,
    `.${sha.slice(0, 12)}.glb`,
  );
  const m = clone(manifest);
  Object.assign(
    m.files.find((x) => x.layer === layer),
    { path, sha256: sha, bytes: bytes.length },
  );
  return {
    m,
    wrapped: {
      read: (n) => (n === path ? bytes : io0.read(n)),
      list: () => [...io0.list().filter((n) => n !== f.path), path],
    },
  };
}

test("check: a glTF mesh name that differs from its node or names an excluded part, and loose geometry", async () => {
  const rename = await withEditedFile("attachments", (doc) => {
    doc.getRoot().listMeshes()[0].setName("Kidney.l");
  });
  const a = await checkModels(rename.m, rename.wrapped, ctx);
  assert.ok(has(a, /its glTF mesh is called "Kidney.l"/), a.join("\n"));
  assert.ok(has(a, /excluded part \(kidney\) as glTF mesh name/));
  const loose = await withEditedFile("attachments", (doc) => {
    doc
      .createAccessor("loose")
      .setType("SCALAR")
      .setArray(new Float32Array(3))
      .setBuffer(doc.getRoot().listBuffers()[0]);
  });
  const b = await checkModels(loose.m, loose.wrapped, ctx);
  assert.ok(has(b, /accessors that no mesh uses/), b.join("\n"));
  const extra = await withEditedFile("attachments", (doc) => {
    doc.getRoot().listScenes()[0].addChild(doc.createNode("empty"));
  });
  const c = await checkModels(extra.m, extra.wrapped, ctx);
  assert.ok(has(c, /nodes without a mesh/), c.join("\n"));
  // a NORMAL that points at an accessor of the same size leaves the real one unused
  const swapped = await withEditedFile("attachments", (doc) => {
    const prims = doc
      .getRoot()
      .listMeshes()
      .flatMap((m) => m.listPrimitives());
    prims[0].setAttribute("NORMAL", prims[1].getAttribute("NORMAL"));
  });
  const d = await checkModels(swapped.m, swapped.wrapped, ctx);
  assert.ok(
    has(d, /accessors that no mesh uses|different accessors/),
    d.join("\n"),
  );
  // a line primitive
  const line = await withEditedFile("attachments", (doc) => {
    doc.getRoot().listMeshes()[0].listPrimitives()[0].setMode(1);
  });
  const e = await checkModels(line.m, line.wrapped, ctx);
  assert.ok(has(e, /primitive mode is 1, not triangles/), e.join("\n"));
  // a scene that holds no node
  const empty = await withEditedFile("attachments", (doc) => {
    const scene = doc.getRoot().listScenes()[0];
    for (const n of scene.listChildren()) scene.removeChild(n);
  });
  const g = await checkModels(empty.m, empty.wrapped, ctx);
  assert.ok(has(g, /scene holds other nodes/), g.join("\n"));
  // a material that is not the one of the layer
  const mat = await withEditedFile("attachments", (doc) => {
    const prims = doc
      .getRoot()
      .listMeshes()
      .flatMap((m) => m.listPrimitives());
    prims[0].setMaterial(doc.createMaterial("Other"));
  });
  const h = await checkModels(mat.m, mat.wrapped, ctx);
  assert.ok(has(h, /its material is "Other"|one material/), h.join("\n"));
});

test("a build removes only the files it made, and keeps every other file", () => {
  const dir = mkdtempSync(join(tmpdir(), "model-out-"));
  try {
    const keep = [
      "example.glb",
      "Other.GLB",
      "lower-limb.l.muscles.aaaaaaaaaaaa.glb",
      "upper-limb.r.muscles.aaaaaaaaaaaa.glb",
      "upper-limb.l.muscles.notahash.glb",
      "notes.txt",
      "CREDITS.md",
    ];
    for (const n of keep) writeFileSync(join(dir, n), n);
    mkdirSync(join(dir, "sub"));
    const old = "upper-limb.l.muscles.000000000000.glb";
    writeFileSync(join(dir, old), "old");
    const fresh = "upper-limb.l.muscles.111111111111.glb";
    writeOutput(
      {
        manifest: { schema: 1 },
        fileBytes: new Map([[fresh, Buffer.from("new")]]),
      },
      dir,
    );
    const left = readdirSync(dir).sort();
    assert.ok(!left.includes(old), "the old file of this build is removed");
    for (const n of [...keep, "sub", fresh, "manifest.json"])
      assert.ok(left.includes(n), `${n} must stay`);
    assert.ok(ownedFile(fresh) && ownedFile(old));
    for (const n of keep) assert.ok(!ownedFile(n), n);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("every quote of the source table is in the opened text (when the text is on this computer)", async (t) => {
  const { findPinned } = await import("../lib/find-ta2.mjs");
  let path;
  try {
    path = findPinned(
      root,
      "vendor-models/anatomy-sources/gray-1918/anatomyofhumanbo1918gray_djvu.txt",
      "Gray 1918 text",
    );
  } catch {
    t.skip("the text is not on this computer");
    return;
  }
  const bytes = readFileSync(path);
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    ctx.anatomy.sources["gray-1918"].sha256,
  );
  const norm = (x) => x.replace(/\s+/g, " ").replace(/(?<=\w)- (?=\w)/g, "");
  const text = norm(bytes.toString("utf8"));
  const quotes = [
    ...Object.values(ctx.anatomy.expected).flatMap((o) =>
      Object.values(o).flatMap((k) => [k.source, ...(k.moreSources ?? [])]),
    ),
    ...ctx.anatomy.exceptions.map((e) => e.source),
    ...ctx.allowlist.withheld.filter((w) => w.source).map((w) => w.source),
    ...ctx.allowlist.partsExpected.map((p) => p.source),
    ...Object.values(ctx.anatomy.reach).flatMap((o) =>
      Object.values(o).map((r) => r.source),
    ),
    ...ctx.anatomy.notMeasured.filter((n) => n.source).map((n) => n.source),
  ];
  assert.ok(quotes.length > 140);
  for (const q of quotes) {
    assert.equal(q.id, "gray-1918");
    // a quote may join passages with " [...] "; each passage is in the text as written
    for (const part of q.quote.split(" [...] "))
      assert.ok(text.includes(norm(part)), `not in the text: ${part}`);
  }
});

test("the table of expected attachments covers every exported area", () => {
  for (const m of manifest.meshes.filter((x) => x.layer === "attachments")) {
    const key = m.part ? `${m.muscleId}/${m.part}` : m.muscleId;
    assert.ok(
      ctx.anatomy.expected[key]?.[m.kind],
      `${m.id}: no source for ${key} ${m.kind}`,
    );
  }
  assert.ok(
    existsSync(join(root, "scripts/model-export/attachment-sources.json")),
  );
});

// ---- repair round 2 -----------------------------------------------------------------------------------------

test("every area is unreviewed, and only that value is accepted for now", async () => {
  const areas = manifest.meshes.filter((m) => m.layer === "attachments");
  assert.ok(areas.length > 0);
  for (const a of areas) assert.equal(a.review, "unreviewed", a.id);
  assert.deepEqual(AREA_REVIEW, ["unreviewed"]);
  const id = areas[0].id;
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf(id)].review = "reviewed";
      }),
      /review must be one of unreviewed/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        delete x.meshes[meshOf(id)].review;
      }),
      /review must be one of/,
    ),
  );
});

test("T1 is an exact row through the official synonym, and a name override must be in the fixed list", async () => {
  const t1 = manifest.meshes.find((m) => m.originalName === "Vertebra T1");
  assert.equal(t1.id, "ta2-1063-m");
  assert.equal(t1.ta2Exact, true);
  assert.equal(t1.ta2Term, "First thoracic vertebra");
  const t2 = manifest.meshes.find((m) => m.originalName === "Vertebra T2");
  assert.equal(t2.ta2Exact, false);
  // T2 given the row of T1 is refused by the list, in the allowlist check and in check:models
  const mutateT2 = (c) => {
    const b = c.allowlist.bones.find((x) => x.name === "Vertebra T2");
    b.ta2Row = 1063;
    b.ta2Exact = true;
    b.ta2Term = "First thoracic vertebra";
    b.ta2Name = "First thoracic vertebra";
  };
  assert.ok(
    has(
      await run(() => {}, { mutateCtx: mutateT2 }),
      /Vertebra T2: the TA2 name "First thoracic vertebra" with row 1063 is not in the list of verified name overrides/,
    ),
  );
  const allow = clone(ctx.allowlist);
  mutateT2({ allowlist: allow });
  assert.ok(
    has(
      checkBoneRows(allow, { byName: new Map(), byId: new Map() }),
      /not in the list of verified/,
    ),
  );
  // the list itself is two pairs, each a synonym in the official Part 2 (when the text is on this computer)
  assert.deepEqual(
    NAME_OVERRIDES.map((o) => [o.object, o.row]),
    [
      ["Vertebra C7", 1057],
      ["Vertebra T1", 1063],
    ],
  );
});

test("the table of sources: the extensor digitorum ends on the middle and distal phalanges, never on the proximal", () => {
  const end = ctx.anatomy.expected["ta2-2500"].end;
  assert.deepEqual(end.bones, [
    "Middle phalanx of hand",
    "Distal phalanx of hand",
  ]);
  assert.match(
    attachmentProblem(
      { id: "x", muscleId: "ta2-2500", part: null, kind: "end" },
      "Proximal phalanx of hand",
      ctx.anatomy,
    ),
    /lies on "Proximal phalanx of hand"/,
  );
  assert.equal(
    attachmentProblem(
      { id: "x", muscleId: "ta2-2500", part: null, kind: "end" },
      "Distal phalanx of hand",
      ctx.anatomy,
    ),
    null,
  );
  // the four withheld patches are the ones on the proximal phalanges
  const held = manifest.withheld
    .filter((w) => w.muscleId === "ta2-2500")
    .map((w) => w.name)
    .sort();
  assert.deepEqual(held, [
    "Extensor digitorum.e1l",
    "Extensor digitorum.e2l",
    "Extensor digitorum.e3l",
    "Extensor digitorum.el",
  ]);
  for (const w of manifest.withheld.filter((x) => x.muscleId === "ta2-2500"))
    assert.equal(w.reason, "wrong-bone");
});

test("pieces: each connected piece is tested on its own against its owner, other muscles and cartilage", () => {
  const sheet = (x0, z0) => ({
    pos: Float32Array.from([x0, 0, z0, x0 + 0.01, 0, z0, x0, 0.01, z0]),
    tri: Uint32Array.from([0, 1, 2]),
  });
  const join2 = (a, b) => ({
    pos: Float32Array.from([...a.pos, ...b.pos]),
    tri: Uint32Array.from([...a.tri, ...[...b.tri].map((i) => i + 3)]),
  });
  const owner = sheet(0, 0);
  const far = sheet(0, 0.05);
  const two = join2(sheet(0, 0), far);
  assert.equal(meshPieces(two.pos, two.tri).length, 2);
  const ctxOf = (cartilageFlag) => ({
    owners: [buildTree(owner.pos, owner.tri)],
    others: [],
    bones: [
      {
        tree: buildTree(far.pos, far.tri),
        cartilage: () => cartilageFlag,
      },
    ],
  });
  const stats = pieceStats(two.pos, two.tri, ctxOf(true));
  assert.equal(stats.length, 2);
  const detached = stats.find((p) => p.minOwnMm > 40);
  assert.deepEqual(pieceFailures(detached), [
    "not-touching-owner",
    "on-cartilage",
  ]);
  const plain = pieceStats(two.pos, two.tri, ctxOf(false));
  assert.deepEqual(pieceFailures(plain.find((p) => p.minOwnMm < 1)), []);
  assert.deepEqual(pieceFailures(plain.find((p) => p.minOwnMm > 40)), [
    "not-touching-owner",
  ]);
  // a piece nearer to another muscle than to its owner
  const near = {
    owners: [buildTree(sheet(0, 0.02).pos, sheet(0, 0.02).tri)],
    others: [buildTree(owner.pos, owner.tri)],
    bones: [],
  };
  const mine = pieceStats(owner.pos, owner.tri, near);
  assert.equal(mine[0].otherShare, 1);
  assert.deepEqual(pieceFailures(mine[0]), [
    "not-touching-owner",
    "nearer-another-muscle",
  ]);
  assert.equal(PIECE_LIMITS.otherShare, 0.3);
});

test("reach: the gap between a muscle and the bone is the largest over the bones of an 'all' row and the smallest of an 'any' row", () => {
  const muscle = {
    pos: Float32Array.from([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0]),
    tri: Uint32Array.from([0, 1, 2]),
  };
  const bone = (z) =>
    buildTree(
      Float32Array.from([0, 0, z, 0.01, 0, z, 0, 0.01, z]),
      Uint32Array.from([0, 1, 2]),
    );
  const near = reachGap([muscle], [bone(0.001), bone(0.02)], "all");
  assert.deepEqual(near.gaps, [1, 20]);
  assert.equal(near.gapMm, 20);
  assert.equal(reachGap([muscle], [bone(0.001), bone(0.02)], "any").gapMm, 1);
  assert.equal(REACH_TOLERANCE_MM, 2);
});

test("the gap table: the muscles that stop short are the ones named, and the tolerance sits in the gap of the data", () => {
  const rows = manifest.muscles.flatMap((m) =>
    (m.reach ?? []).map((r) => ({ id: m.id, ...r })),
  );
  const short = rows
    .filter((r) => !r.ok)
    .map((r) => `${r.key} ${r.kind}`)
    .sort();
  assert.deepEqual(short, [
    "ta2-2481 end",
    "ta2-2500 end",
    "ta2-2521 end",
    "ta2-2522 end",
    "ta2-2522/superficial-head-of-flexor-pollicis-brevis origin",
  ]);
  const okMax = Math.max(...rows.filter((r) => r.ok).map((r) => r.gapMm));
  const shortMin = Math.min(...rows.filter((r) => !r.ok).map((r) => r.gapMm));
  assert.ok(
    okMax < REACH_TOLERANCE_MM && REACH_TOLERANCE_MM < shortMin,
    `${okMax} ${shortMin}`,
  );
  assert.ok(okMax < 1.2 && shortMin > 3.3);
});

test("check: the shape of the manifest and of the table of sources is strict", async () => {
  const cases = [
    [
      (x) => {
        x.coordinates.left = "-X";
      },
      /coordinates/,
    ],
    [
      (x) => {
        x.meshes[0].bounds.min[0] = "far";
      },
      /bounds are not finite/,
    ],
    [
      (x) => {
        x.meshes[0].bounds.min[0] = x.meshes[0].bounds.max[0] + 1;
      },
      /bounds are not finite and ordered/,
    ],
    [
      (x) => {
        delete x.meshes[meshOf("ta2-2452-l-e")].muscleMeanMm;
      },
      /muscleMeanMm is negative or not a number/,
    ],
    [
      (x) => {
        x.meshes[meshOf("ta2-2452-l-e")].muscleMinMm = -1;
      },
      /muscleMinMm is negative/,
    ],
    [
      (x) => {
        x.evidence.repairs[0].original = {};
      },
      /has no evidence/,
    ],
    [
      (x) => {
        delete x.evidence.repairs[0].mirrored;
      },
      /has no evidence/,
    ],
    [
      (x) => {
        x.exclusions.materialsSeen = [""];
      },
      /materialsSeen is empty or has an empty name/,
    ],
    [
      (x) => {
        x.exclusions.materialsSeen = [];
      },
      /materialsSeen is empty/,
    ],
    [
      (x) => {
        x.withheld[0].note = "";
      },
      /note is empty/,
    ],
    [
      (x) => {
        x.withheld[0].source = { id: "gray-1918", page: "", quote: "" };
      },
      /source is incomplete/,
    ],
    [
      (x) => {
        x.meshes[meshOf("ta2-2452-l-e")].pieces = [];
      },
      /pieces are missing/,
    ],
    [
      (x) => {
        x.meshes[meshOf("ta2-2452-l-e")].pieces[0].otherShare = 2;
      },
      /pieces are missing or malformed/,
    ],
    [
      (x) => {
        x.muscles.find((y) => y.id === "ta2-2500").reach[0].bones[0].gapMm = -3;
      },
      /reach row is malformed/,
    ],
    [
      (x) => {
        x.limits.piece.otherShare = 0.9;
      },
      /limits/,
    ],
    [
      (x) => {
        x.meshes[0].components = 0;
        x.meshes.find((m) => m.layer === "muscles").components = 0;
      },
      /components is not a positive/,
    ],
  ];
  for (const [mutate, re] of cases) {
    const found = await run(mutate);
    assert.ok(has(found, re), `${re}: ${found.slice(0, 3).join(" | ")}`);
  }
  // the table of sources: an unknown source with an empty quote, an exception with no source
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => {
          c.anatomy.expected["ta2-2457"].origin.source = {
            id: "nobody",
            page: "1",
            quote: "",
          };
        },
      }),
      /no known source with page and quote/,
    ),
  );
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => {
          delete c.anatomy.exceptions[0].source;
        },
      }),
      /exception .* has no known source/,
    ),
  );
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => {
          c.anatomy.expected["ta2-2457"].origin.bones = [];
        },
      }),
      /has no bones/,
    ),
  );
});

test("check: a withheld object carries the numbers that show why, and the row of the allowlist", async () => {
  assert.ok(
    has(
      await run((x) => {
        x.withheld.find((w) => w.name === "Pronator teres.ol").reason =
          "on-cartilage";
      }),
      /no piece fails the test for "on-cartilage"/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        delete x.withheld.find((w) => w.name === "Pronator teres.ol").pieces;
      }),
      /pieces are missing/,
    ),
  );
  // the withheld thumb head with the row of C7
  assert.ok(
    has(
      await run((x) => {
        x.withheld.find(
          (w) => w.name === "Deep head of flexor pollicis brevis.l",
        ).ta2Id = 1057;
      }),
      /the manifest says something else than the allowlist/,
    ),
  );
});

test("check: distances, pieces and reach are measured again from the decoded files", async () => {
  // the manifest claims a distance the file does not show
  const area = "ta2-2452-l-e";
  assert.ok(
    has(
      await run(
        (x) => {
          x.meshes[meshOf(area)].muscleMinMm = 2.5;
          x.meshes[meshOf(area)].muscleMeanMm = 5;
        },
        { content: true },
      ),
      /from its muscle in the file, the manifest says|mean distance to its muscle/,
    ),
  );
  // more pieces than the file has
  assert.ok(
    has(
      await run(
        (x) => {
          const m = x.meshes[meshOf(area)];
          m.pieces = [m.pieces[0], m.pieces[0]];
        },
        { content: true },
      ),
      /connected pieces in the file/,
    ),
  );
  // a muscle with the wrong number of welded parts: the lumbricals are four, the manifest says five
  assert.ok(
    has(
      await run(
        (x) => {
          const m = x.meshes.find(
            (y) => y.layer === "muscles" && y.muscleId === "ta2-2533",
          );
          m.components = 5;
        },
        { content: true },
      ),
      /connected parts in the file/,
    ),
  );
  // a gap the file does not show: the extensor digitorum is said to touch the distal phalanges
  assert.ok(
    has(
      await run(
        (x) => {
          const r = x.muscles
            .find((y) => y.id === "ta2-2500")
            .reach.find((y) => y.kind === "end");
          for (const b of r.bones) b.gapMm = 0;
          r.gapMm = 0;
          r.ok = true;
        },
        { content: true },
      ),
      /stops \d+\.\d+ mm from/,
    ),
  );
  // a muscle moved 50 mm sideways in the file (the node of the flexor digitorum profundus)
  const moved = await withEditedFile("muscles", (doc) => {
    const n = doc
      .getRoot()
      .listNodes()
      .find((x) => x.getName() === "ta2-2491-l");
    const t = n.getTranslation();
    n.setTranslation([t[0] + 0.05, t[1], t[2]]);
  });
  const found = await checkModels(moved.m, moved.wrapped, ctx);
  assert.ok(
    has(found, /ta2-2491-l: the bounds of the file differ/) ||
      has(found, /stops|from its muscle/),
    found.slice(0, 5).join("\n"),
  );
  assert.ok(
    has(found, /stops \d+\.\d+ mm from|from its muscle in the file|piece lies/),
    found.slice(0, 8).join("\n"),
  );
});

test("credits: the notice gives no half of the licence conditions, and an empty change is refused", () => {
  const texts = clone({ en: ctx.credits.en, ru: ctx.credits.ru });
  assert.deepEqual(creditProblems(texts), []);
  for (const lang of ["en", "ru"]) {
    const bad = clone(texts);
    bad[lang].creditsChanges[1] = "  ";
    assert.ok(
      creditProblems(bad).some((p) => /change/.test(p)),
      lang,
    );
    // an incomplete redistribution statement in the intro: it says what may be done and leaves out the conditions
    const half = clone(texts);
    half[lang].creditsIntro = `${half[lang].creditsIntro} ${
      lang === "en"
        ? "You may copy and change the models."
        : "Модели можно копировать и изменять."
    }`;
    assert.ok(
      creditProblems(half).length > 0,
      `${lang}: an incomplete statement of the licence is accepted`,
    );
    const noLink = clone(texts);
    noLink[lang].creditsConditions = "";
    assert.ok(creditProblems(noLink).length > 0, `${lang}: no conditions text`);
  }
});

test("the numbers block of the spec is the one generated from the committed files", () => {
  const spec = readFileSync(join(root, "docs/specs/6-arm-export.md"), "utf8");
  const block = specNumbers(
    manifest,
    (p) => readFileSync(join(root, "public/models", p)),
    readFileSync(join(root, "public/models/manifest.json"), "utf8"),
  );
  assert.equal(withNumbers(spec, block), spec, "run pnpm model:build");
  // no other place of the spec repeats a number of the build that has gone stale
  const stale = [
    /39,096/,
    /\b45 of the 51\b/,
    /\b95 pairs\b/,
    /654 KB/,
    /958 KB/,
    /about half the size/,
    /No page changes/,
    /\b621 vertices\b/,
    /618 of 621/,
    /Z 0\.03 to 0\.08/,
    /\(22 vertices\)/,
    /0\.25 mm\)\. The ulnar head/,
    /So the output crosses no more than the source/,
  ];
  // the machine's zlib does not decide a generated number
  assert.ok(!/gzip|brotli/i.test(block));
  for (const re of stale) assert.ok(!re.test(spec), String(re));
});

// ---- repair round 3 -----------------------------------------------------------------------------------------

test("reach: a lost required target changes the coverage, and the table of sources is checked against the manifest", async () => {
  // the flexor carpi radialis: the book names the second and the third metacarpal together
  const fcr = manifest.muscles.find((m) => m.id === "ta2-2481");
  const end = fcr.reach.find((r) => r.kind === "end");
  assert.equal(end.mode, "all");
  assert.equal(end.bones.length, 2);
  assert.equal(fcr.coverage, "partial");
  assert.equal(fcr.coverageReason, "stops-short-of-insertion");
  const third = end.bones.find((b) => /1269/.test(b.id));
  assert.ok(third.gapMm > REACH_TOLERANCE_MM, String(third.gapMm));
  // without the third metacarpal the same muscle would be complete
  const without = end.bones.filter((b) => b !== third);
  assert.ok(without.every((b) => b.gapMm <= REACH_TOLERANCE_MM));
  assert.equal(
    coverageOf({
      stopsShort: false,
      meshes: fcr.meshes.length,
      withheld: 0,
      expectedParts: undefined,
      foundParts: 0,
      missing: false,
    }).coverage,
    "complete",
  );
  // the table of sources loses that target: the check finds the manifest and the table apart
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => {
          c.anatomy.reach["ta2-2481"].end.bones = [end.bones[0].id];
        },
      }),
      /ta2-2481/,
    ),
  );
  // a row may not say 'any' without the words of the book, an inferred target needs a reason,
  // and a row cannot be both measured and not measured
  const problems = (edit) => {
    const a = clone(ctx.anatomy);
    edit(a);
    return anatomyShapeProblems(a);
  };
  assert.deepEqual(
    problems(() => {}),
    [],
  );
  assert.ok(
    has(
      problems((a) => {
        a.reach["ta2-2526/oblique-head-of-adductor-pollicis"].origin.mode =
          "any";
      }),
      /any/,
    ),
  );
  assert.ok(
    has(
      problems((a) => {
        delete a.reach["ta2-2452/acromial-part-of-deltoid-muscle"].origin
          .inferredReason;
      }),
      /inferred/,
    ),
  );
  assert.ok(
    has(
      problems((a) => {
        a.notMeasured.push({
          key: "ta2-2481",
          kind: "end",
          reason: "x",
        });
      }),
      /also measured/,
    ),
  );
  assert.ok(
    has(
      problems((a) => {
        a.reach["ta2-2481"].end.source = {
          id: "gray-1918",
          page: "446",
          quote: "",
        };
      }),
      /source/,
    ),
  );
  // no row of the table uses 'any' without words of the book
  for (const kinds of Object.values(ctx.anatomy.reach))
    for (const r of Object.values(kinds))
      if (r.mode === "any") assert.ok(r.anyWords);
});

test("allowlist: the row, the owner and the part of a withheld object come from its name", () => {
  const allow = read("scripts/model-export/allowlist.json");
  const report = read("docs/model-report/report.json");
  const c = {
    muscles: ctx.muscles,
    reportMeshes: new Map(
      report.muscles
        .filter((m) => m.region === allow.region)
        .map((m) => [
          m.id,
          m.meshes.filter((x) => x.side === "l").map((x) => x.name),
        ]),
    ),
    officialRanges: ctx.officialRanges,
    chapter: ctx.chapter,
  };
  assert.deepEqual(checkAllowlist(allow, c), []);
  const held = "Deep head of flexor pollicis brevis.l";
  const mutate = (f) => {
    const a = clone(allow);
    f(a.withheld.find((w) => w.name === held));
    return checkAllowlist(a, c);
  };
  assert.ok(
    has(
      mutate((w) => {
        w.ta2Row = 1057;
      }),
      /TA2 row 1057/,
    ),
  );
  assert.ok(
    has(
      mutate((w) => {
        w.muscleId = "ta2-2471";
      }),
      /is a part of ta2-2522/,
    ),
  );
  assert.ok(
    has(
      mutate((w) => {
        w.part = "superficial-head-of-flexor-pollicis-brevis";
      }),
      /the name gives/,
    ),
  );
  // a withheld area whose owner is changed
  const a = clone(allow);
  const area = a.withheld.find((w) => w.layer === "attachments");
  area.muscleId = area.muscleId === "ta2-2471" ? "ta2-2464" : "ta2-2471";
  assert.ok(has(checkAllowlist(a, c), /its name belongs to/));
});

test("check: the evidence of a repair is complete, valid, judged again and agrees with the exception table", async () => {
  const repaired = manifest.meshes.filter((m) => m.repair !== undefined);
  assert.ok(repaired.length > 0);
  assert.ok(
    has(
      await run((x) => {
        x.evidence.repairs = [];
      }),
      /repair records|repair record/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.evidence.repairs[0].original.meanMm = -1;
      }),
      /negative|has no evidence/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.evidence.repairs[0].mirrored.meanMm = 2;
      }),
      /repair rule refuses|has no evidence|differs/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.evidence.repairs.push(clone(x.evidence.repairs[0]));
      }),
      /repair records/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        delete x.meshes[meshOf("ta2-2516-l-o")].boneException;
      }),
      /exception/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.meshes[meshOf("ta2-2516-l-o")].boneException = "elsewhere";
      }),
      /exception/,
    ),
  );
});

test("check: two meshes of the same size cannot swap their normals", async () => {
  const a = "ta2-2464-l-long-head-of-biceps-brachii-o";
  const b = "ta2-2464-l-short-head-of-biceps-brachii-o";
  const swapped = await withEditedFile("attachments", (doc) => {
    const prim = (id) =>
      doc
        .getRoot()
        .listMeshes()
        .find((m) => m.getName() === id)
        .listPrimitives()[0];
    const pa = prim(a);
    const pb = prim(b);
    const na = pa.getAttribute("NORMAL");
    const nb = pb.getAttribute("NORMAL");
    assert.equal(na.getCount(), nb.getCount());
    pa.setAttribute("NORMAL", nb);
    pb.setAttribute("NORMAL", na);
  });
  const problems = await checkModels(swapped.m, swapped.wrapped, ctx);
  assert.ok(has(problems, /accessor/), `[${problems.join(" | ")}]`);
});

test("pieces: at a limit exactly a piece is withheld, below it passes", () => {
  const at = (s) =>
    pieceFailures({ minOwnMm: 0, otherShare: 0, cartilageShare: 0, ...s });
  for (const [key, code, limit] of [
    ["minOwnMm", "not-touching-owner", PIECE_LIMITS.ownerMinMm],
    ["otherShare", "nearer-another-muscle", PIECE_LIMITS.otherShare],
    ["cartilageShare", "on-cartilage", PIECE_LIMITS.cartilageShare],
  ]) {
    assert.deepEqual(at({ [key]: limit - 0.001 }), [], `${key} below`);
    assert.deepEqual(at({ [key]: limit }), [code], `${key} at the limit`);
    assert.deepEqual(at({ [key]: limit + 0.001 }), [code], `${key} above`);
  }
  // every shipped piece is below every limit
  for (const m of manifest.meshes.filter((x) => x.layer === "attachments"))
    for (const p of m.pieces ?? [])
      assert.deepEqual(pieceFailures(p), [], m.id);
});

// ---- repair round 4 -----------------------------------------------------------------------------------------

// The build reads these two tables and refuses a gap; the same functions run on mutated copies here.
const tablesProblems = (edit) => {
  const allow = clone(ctx.allowlist);
  const a = clone(ctx.anatomy);
  edit(a, allow);
  return [...anatomyShapeProblems(a), ...reachAccountProblems(allow, a)];
};

test("reach: every present muscle accounts for both ends, and the required bones of a row are complete", async () => {
  assert.deepEqual(
    tablesProblems(() => {}),
    [],
  );
  // the supraspinatus insertion row is removed (and its second list, as a careful editor would)
  const noSupra = (a) => {
    delete a.reach["ta2-2457"].end;
    delete a.reachRequired["ta2-2457 end"];
  };
  assert.ok(
    has(tablesProblems(noSupra), /ta2-2457: the end is neither measured/),
  );
  // the fifth distal phalanx is removed from the extensor digitorum targets: the two lists disagree
  const noFifth = (a) => {
    a.reach["ta2-2500"].end.bones = a.reach["ta2-2500"].end.bones.filter(
      (b) => !/distal-phalanx-of-fifth/.test(b),
    );
  };
  assert.equal(
    ctx.anatomy.reach["ta2-2500"].end.bones.length -
      clone(ctx.anatomy).reach["ta2-2500"].end.bones.filter(
        (b) => !/distal-phalanx-of-fifth/.test(b),
      ).length,
    1,
  );
  assert.ok(has(tablesProblems(noFifth), /ta2-2500 end.*other targets/));
  // the lumbricals lose their entries: both ends are silent
  const noLumbricals = (a) => {
    a.notMeasured = a.notMeasured.filter((n) => n.key !== "ta2-2532");
  };
  const gaps = tablesProblems(noLumbricals);
  assert.ok(has(gaps, /ta2-2532: the origin is neither/));
  assert.ok(has(gaps, /ta2-2532: the end is neither/));
  // a part with no row of its own
  assert.ok(
    has(
      tablesProblems((a) => {
        delete a.reach["ta2-2471/lateral-head-of-triceps-brachii"];
        delete a.reachRequired[
          "ta2-2471/lateral-head-of-triceps-brachii origin"
        ];
      }),
      /ta2-2471: the origin is neither .*lateral-head/,
    ),
  );
  // an entry that is not measured needs a source and a reason
  assert.ok(
    has(
      tablesProblems((a) => {
        delete a.notMeasured.find((n) => n.key === "ta2-2532").source;
      }),
      /notMeasured ta2-2532.*source/,
    ),
  );
  assert.ok(
    has(
      tablesProblems((a) => {
        a.notMeasured.find((n) => n.key === "ta2-2532").reason = " ";
      }),
      /notMeasured ta2-2532/,
    ),
  );
  // the same through the full check of the files, with the tables as an input of the check
  assert.ok(
    has(
      await run(() => {}, {
        mutateCtx: (c) => noSupra(c.anatomy),
      }),
      /ta2-2457: the end is neither/,
    ),
  );
  assert.ok(
    has(
      await run(() => {}, { mutateCtx: (c) => noFifth(c.anatomy) }),
      /ta2-2500 end.*other targets/,
    ),
  );
  // the manifest tells a viewer which ends were measured
  const by = (id) => manifest.muscles.find((m) => m.id === id);
  assert.deepEqual(by("ta2-2532").reachMeasured, {
    origin: "not-measured",
    end: "not-measured",
  });
  assert.deepEqual(by("ta2-2457").reachMeasured, {
    origin: "measured",
    end: "measured",
  });
  assert.equal(by("ta2-2532").coverage, "complete");
  assert.ok(
    has(
      await run((x) => {
        x.muscles.find((m) => m.id === "ta2-2532").reachMeasured.end =
          "measured";
      }),
      /reachMeasured does not follow/,
    ),
  );
});

test("reach: the passage of a row is the passage of its own end, a variable slip is not required, and a combined head says so", async () => {
  // one passage for both ends needs a reason on both rows
  assert.ok(
    has(
      tablesProblems((a) => {
        delete a.reach["ta2-2529"].end.sameSentence;
      }),
      /ta2-2529: the origin and the end quote the same passage/,
    ),
  );
  // the abductor pollicis brevis insertion is no longer its origin
  const apb = ctx.anatomy.reach["ta2-2521"];
  assert.notEqual(apb.origin.source.quote, apb.end.source.quote);
  assert.match(apb.end.source.quote, /inserted by a thin, flat tendon/);
  assert.equal(apb.end.source.page, "461");
  // every row that quotes one passage for both ends says why
  for (const [key, kinds] of Object.entries(ctx.anatomy.reach)) {
    const id = key.split("/")[0];
    const ends = Object.entries(ctx.anatomy.reach)
      .filter(([k]) => k.split("/")[0] === id)
      .flatMap(([, v]) => (v.end ? [v.end] : []));
    if (
      kinds.origin &&
      ends.some((e) => e.source.quote === kinds.origin.source.quote)
    )
      assert.ok(kinds.origin.sameSentence, key);
  }
  // the flexor pollicis longus: the slip from the coronoid process or the medial epicondyle is variable
  const fpl = ctx.anatomy.reach["ta2-2492"].origin;
  assert.equal(fpl.variable.length, 2);
  assert.match(
    fpl.source.quote,
    /generally by a fleshy slip from the medial border of the coronoid process/,
  );
  const row = by492(manifest);
  assert.ok(row.variable.every((v) => v.gapMm > 5));
  assert.equal(row.ok, true, "a variable slip never makes the muscle partial");
  assert.equal(
    manifest.muscles.find((m) => m.id === "ta2-2492").coverage,
    "complete",
  );
  // a variable target may not be a required one, and its words must stand in the quote
  assert.ok(
    has(
      tablesProblems((a) => {
        a.reach["ta2-2492"].origin.variable.push(
          a.reach["ta2-2492"].origin.bones[0],
        );
      }),
      /variable targets/,
    ),
  );
  assert.ok(
    has(
      tablesProblems((a) => {
        a.reach["ta2-2492"].origin.variableWords =
          "words that are not in the passage";
      }),
      /variable targets/,
    ),
  );
  // the manifest and the table agree on variable targets and on inferred targets
  assert.ok(
    has(
      await run((x) => {
        x.muscles.find((m) => m.id === "ta2-2492").reach[0].variable = [];
        delete x.muscles.find((m) => m.id === "ta2-2492").reach[0].variable;
      }),
      /other bones, inferred or variable targets/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.muscles.find((m) => m.id === "ta2-2452").reach[0].inferred = [];
      }),
      /other bones, inferred or variable targets/,
    ),
  );
  // the combined head of the flexor digitorum superficialis carries its inference
  const fds =
    ctx.anatomy.reach[
      "ta2-2486/humero-ulnar-head-of-flexor-digitorum-superficialis"
    ].origin;
  assert.deepEqual(fds.inferred, fds.bones);
  assert.match(fds.inferredReason, /humeral head and an ulnar head/);
});
const by492 = (m) =>
  m.muscles
    .find((x) => x.id === "ta2-2492")
    .reach.find((r) => r.kind === "origin");

test("allowlist: the kind and the index of a withheld area come from its name, and the manifest agrees", async () => {
  const allow = read("scripts/model-export/allowlist.json");
  const report = read("docs/model-report/report.json");
  const c = {
    muscles: ctx.muscles,
    reportMeshes: new Map(
      report.muscles
        .filter((m) => m.region === allow.region)
        .map((m) => [
          m.id,
          m.meshes.filter((x) => x.side === "l").map((x) => x.name),
        ]),
    ),
    officialRanges: ctx.officialRanges,
    chapter: ctx.chapter,
  };
  assert.deepEqual(checkAllowlist(allow, c), []);
  const mutate = (name, f) => {
    const a = clone(allow);
    f(a.withheld.find((w) => w.name === name));
    return checkAllowlist(a, c);
  };
  // the supraspinatus patch is an end (.el); changing it to an origin is refused
  assert.ok(
    has(
      mutate("Supraspinatus muscle.el", (w) => {
        w.kind = "o";
      }),
      /does not match its kind and index/,
    ),
  );
  assert.ok(
    has(
      mutate("Extensor digitorum.e1l", (w) => {
        w.index = "2";
      }),
      /does not match its kind and index/,
    ),
  );
  assert.ok(
    has(
      mutate("Adductor pollicis.el", (w) => {
        w.kind = "o";
      }),
      /does not match its kind and index/,
    ),
  );
  // there is no way to change a kind on purpose, with or without a source
  const source = { id: "gray-1918", page: "440", quote: "x" };
  for (const [name, kindOverride] of [
    ["Supraspinatus muscle.el", { kind: "o", reason: "x" }],
    ["Supraspinatus muscle.el", { kind: "o", source: {} }],
    ["Anconeus muscle.ol", { kind: "e", source: {} }],
    ["Supraspinatus muscle.el", { kind: "o", reason: "x", source }],
  ])
    assert.ok(
      has(
        mutate(name, (w) => {
          w.kindOverride = kindOverride;
        }),
        /the kind comes from the name/,
      ),
      name,
    );
  const exported = clone(allow);
  exported.areas[0].kindOverride = { kind: "o", reason: "x", source };
  assert.ok(
    has(checkAllowlist(exported, c), /the kind comes from the name/),
    "an exported area",
  );
  assert.ok(
    has(
      await run((x) => {
        x.meshes.find((m) => m.layer === "attachments").correction = {
          field: "kind",
          from: "end",
          to: "origin",
          source,
        };
      }),
      /has no correction/,
    ),
  );
  // the committed record says end, and the manifest is compared with the allowlist (kind and part)
  assert.equal(
    manifest.withheld.find((w) => w.name === "Adductor pollicis.el").kind,
    "end",
  );
  assert.ok(
    has(
      await run((x) => {
        x.withheld.find((w) => w.name === "Supraspinatus muscle.el").kind =
          "origin";
      }),
      /says something else than the allowlist/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.withheld.find(
          (w) => w.name === "Deep head of flexor pollicis brevis.ol",
        ).part = "superficial-head-of-flexor-pollicis-brevis";
      }),
      /says something else than the allowlist/,
    ),
  );
  // the extensor indicis end patch needs separate evidence of its bone: it is withheld, not exported
  const w = manifest.withheld.find((x) => x.name === "Extensor indicis.el");
  assert.equal(w.reason, "identity-unverified");
  assert.ok(w.source);
  assert.equal(meshOf("ta2-2515-l-e"), -1);
  assert.ok(meshOf("ta2-2515-l-o") >= 0);
});

test("check: repair identities, withheld parts and the credits labels are compared with their tables", async () => {
  assert.ok(
    has(
      await run((x) => {
        x.evidence.repairs[0].area = "Pronator quadratus.ol";
      }),
      /its repair record is for/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.evidence.repairs[0].mirrored.bone = "Radius.l";
        x.evidence.repairs[0].original.bone = "Radius.r";
      }),
      /names the bones/,
    ),
  );
  assert.ok(
    has(
      await run((x) => {
        x.evidence.repairs[1].original.bone = "Radius.l";
      }),
      /names the bones/,
    ),
  );
  // the labels of the two links of the credits page are in the locale files, in both languages
  const page = readFileSync(
    join(root, "src/pages/[lang]/credits.astro"),
    "utf8",
  );
  assert.ok(!/>\s*Z-Anatomy\s*</.test(page));
  assert.ok(!/>\s*CC BY 4\.0\s*</.test(page));
  for (const lang of ["en", "ru"]) {
    assert.equal(ctx.credits[lang].creditsZAnatomyLink, "Z-Anatomy");
    assert.equal(ctx.credits[lang].creditsBodyPartsLicenceLink, "CC BY 4.0");
  }
  const broken = clone({ en: ctx.credits.en, ru: ctx.credits.ru });
  delete broken.ru.creditsZAnatomyLink;
  assert.ok(creditProblems(broken).some((p) => /creditsZAnatomyLink/.test(p)));
});
