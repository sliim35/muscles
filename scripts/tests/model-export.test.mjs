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
import { checkModels } from "../lib/model-check.mjs";
import {
  allowlistObjects,
  areaId,
  assertAllowed,
  attachmentProblem,
  boneId,
  checkAllowlist,
  coverageOf,
  DENY,
  denyHits,
  deriveOwner,
  judgeRepair,
  limitMm,
  materialKind,
  muscleMeshId,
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
import { ownedFile, stringifyManifest, writeOutput } from "../model-build.mjs";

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

test("the capitate patch of the adductor pollicis is an origin, with its source", async () => {
  const m = manifest.meshes[meshOf("ta2-2526-l-o")];
  assert.equal(m.originalName, "Adductor pollicis.el");
  assert.equal(m.kind, "origin");
  assert.equal(m.bone, "ta2-1258-l");
  assert.equal(m.correction.from, "end");
  assert.equal(m.correction.source.id, "gray-1918");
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
        const i = meshOf("ta2-2526-l-o");
        x.meshes[i].kind = "end";
        x.meshes[i].id = "ta2-2526-l-e";
        x.meshes[i].node = "ta2-2526-l-e";
      }),
      /lies on "Capitate bone"/,
    ),
  );
});

test("withheld: the ECU patch, the FPL ulna patch and the deep head of the flexor pollicis brevis are not exported", async () => {
  const names = manifest.withheld.map((w) => w.name).sort();
  assert.deepEqual(names, [
    "Deep head of flexor pollicis brevis.l",
    "Deep head of flexor pollicis brevis.o1l",
    "Deep head of flexor pollicis brevis.ol",
    "Extensor carpi ulnaris.el",
    "Flexor pollicis longus.ol",
  ]);
  const exported = new Set(manifest.meshes.map((m) => m.originalName));
  for (const n of names) assert.ok(!exported.has(n), n);
  for (const w of manifest.withheld) assert.ok(w.reason && w.source, w.name);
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
        x.meshes[meshOf("ta2-2507-l-o")].originalName =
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
          c.anatomy.exceptions.pop();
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
  assert.ok(has(b, /accessors, \d+ are used by meshes/), b.join("\n"));
  const extra = await withEditedFile("attachments", (doc) => {
    doc.getRoot().listScenes()[0].addChild(doc.createNode("empty"));
  });
  const c = await checkModels(extra.m, extra.wrapped, ctx);
  assert.ok(has(c, /nodes without a mesh/), c.join("\n"));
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
      Object.values(o).map((k) => k.source),
    ),
    ...ctx.anatomy.exceptions.map((e) => e.source),
    ...ctx.allowlist.withheld.filter((w) => w.source).map((w) => w.source),
    ...ctx.allowlist.areas
      .filter((a) => a.kindOverride)
      .map((a) => a.kindOverride.source),
    ...ctx.allowlist.partsExpected.map((p) => p.source),
  ];
  assert.ok(quotes.length > 60);
  for (const q of quotes) {
    assert.equal(q.id, "gray-1918");
    assert.ok(text.includes(norm(q.quote)), `not in the text: ${q.quote}`);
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
