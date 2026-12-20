// Builds the web files of the left upper limb from the pinned Z-Anatomy model: public/models/.
// Usage: node scripts/model-build.mjs [--check]
//   (none)   reads the .blend with Blender as a Python module, builds, and writes the files and the manifest
//   --check  builds in memory and fails if the committed files differ
// Two runs on the same inputs give the same files. See docs/specs/6-arm-export.md.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAll } from "../src/data/load.mjs";
import { findPinned } from "./lib/find-ta2.mjs";
import {
  PIECE_LIMITS,
  pieceFailures,
  pieceStats,
  publicStats,
  REACH_TOLERANCE_MM,
  reachGap,
} from "./lib/model-attach.mjs";
import {
  allowlistObjects,
  areaId,
  areaKind,
  assertAllowed,
  attachmentProblem,
  BONE_MEAN_LIMIT_MM,
  BUDGET,
  boneId,
  checkAllowlist,
  coverageOf,
  DENY,
  judgeRepair,
  LAYERS,
  LICENCE,
  limitMm,
  MUSCLE_MIN_LIMIT_MM,
  materialKind,
  muscleMeshId,
  nameOverrideProblems,
  REGION,
  reachMeasured,
  SIDE_TOLERANCE_M,
  SOURCE,
  sideProblem,
} from "./lib/model-export.mjs";
import {
  blenderToGltf,
  bounds,
  buildTree,
  componentSizes,
  flipAll,
  isClosed,
  longestSide,
  maxDeviation,
  mixedTriangles,
  signedVolume,
  simplifierReady,
  simplifyByFlag,
  smoothNormals,
  splitByFlag,
  surfaceDistance,
  weld,
  windForDeterminant,
} from "./lib/model-geometry.mjs";
import { COMPRESSION, readGlb, writeGlb } from "./lib/model-gltf.mjs";
import {
  anatomyShapeProblems,
  reachAccountProblems,
} from "./lib/model-shape.mjs";
import { specNumbers, withNumbers } from "./lib/model-spec.mjs";
import { PINS } from "./model-report.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "public/models");
const packageVersion = (name) =>
  JSON.parse(
    readFileSync(join(root, "node_modules", name, "package.json"), "utf8"),
  ).version;
const SIDE = "l";

function sha256File(path) {
  return new Promise((resolve, reject) => {
    const h = createHash("sha256");
    createReadStream(path)
      .on("data", (d) => h.update(d))
      .on("end", () => resolve(h.digest("hex")))
      .on("error", reject);
  });
}
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const round = (x, digits) => Number(x.toFixed(digits));

// ---- the inputs --------------------------------------------------------------------------------------------

function readTa2Csv(path) {
  const rows = readFileSync(path, "utf8")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => l.replace(/^"|"$/g, "").split(";"));
  return {
    byId: new Map(rows.slice(1).map((r) => [r[0], r[1]])),
    byName: new Map(rows.slice(1).map((r) => [r[1], r[0]])),
  };
}

export function loadInputs() {
  const allow = JSON.parse(
    readFileSync(join(root, "scripts/model-export/allowlist.json"), "utf8"),
  );
  const { muscles, rowIndex, ta2: chapter } = loadAll();
  const anatomy = JSON.parse(
    readFileSync(
      join(root, "scripts/model-export/attachment-sources.json"),
      "utf8",
    ),
  );
  const report = JSON.parse(
    readFileSync(join(root, "docs/model-report/report.json"), "utf8"),
  );
  const reportMeshes = new Map(
    report.muscles
      .filter((m) => m.region === allow.region)
      .map((m) => [
        m.id,
        m.meshes.filter((x) => x.side === allow.side).map((x) => x.name),
      ]),
  );
  // The guard first, on the names alone: an excluded object stops the build before anything else is looked at.
  for (const o of allowlistObjects(allow)) assertAllowed({ name: o.name });
  const problems = checkAllowlist(allow, {
    muscles,
    reportMeshes,
    officialRanges: rowIndex.official,
    chapter,
  });
  if (problems.length)
    throw new Error(`The allowlist is wrong:\n  ${problems.join("\n  ")}`);
  // The table of the sources must be whole, and every present muscle must account for both of its ends.
  const anatomyProblems = [
    ...anatomyShapeProblems(anatomy),
    ...reachAccountProblems(allow, anatomy),
  ];
  if (anatomyProblems.length)
    throw new Error(
      `The table of the sources is wrong:\n  ${anatomyProblems.join("\n  ")}`,
    );
  return { allow, muscles, rowIndex, chapter, anatomy };
}

async function locateSource() {
  const zip = findPinned(root, PINS.zipRel, "Z-Anatomy.zip");
  if ((await sha256File(zip)) !== PINS.zipSha256)
    throw new Error("Z-Anatomy.zip is not the pinned file. Not reading it.");
  const python = findPinned(root, PINS.pythonRel, "Python with bpy");
  const blend = join(dirname(zip), "unpacked", "Startup.blend");
  if (!existsSync(blend))
    throw new Error(
      "Startup.blend is not unpacked. Run pnpm model:report once; it unpacks it.",
    );
  if (
    statSync(blend).size !== PINS.blendBytes ||
    (await sha256File(blend)) !== PINS.blendSha256
  )
    throw new Error("Startup.blend is not the pinned file. Not reading it.");
  const csv = findPinned(
    root,
    "vendor-models/z-anatomy/4a317a3b/TA2.csv",
    "TA2.csv",
  );
  return { python, blend, csv };
}

// Checks the bone rows of the allowlist against the Z-Anatomy table.
export function checkBoneRows(allow, ta2) {
  const problems = nameOverrideProblems(allow);
  for (const b of allow.bones) {
    const base = b.ta2Name ?? (b.side === "m" ? b.name : b.name.slice(0, -2));
    const id = ta2.byName.get(base);
    if (!id) {
      problems.push(`${b.name}: "${base}" is not a term of the TA2 table`);
      continue;
    }
    const row = Number(id.split("*")[0]);
    const exact = !id.includes("*");
    if (row !== b.ta2Row || exact !== b.ta2Exact)
      problems.push(
        `${b.name}: the table has ${id}, the allowlist ${b.ta2Row}${b.ta2Exact ? "" : " (parent)"}`,
      );
    if (ta2.byId.get(String(row)) !== b.ta2Term)
      problems.push(
        `${b.name}: row ${row} is "${ta2.byId.get(String(row))}" in the table, not "${b.ta2Term}"`,
      );
  }
  return problems;
}

// ---- reading the model --------------------------------------------------------------------------------------

function runBlender({ python, blend }, plan, dir) {
  const planPath = join(dir, "plan.json");
  writeFileSync(planPath, JSON.stringify(plan));
  // -I: the Python of the environment only, no user site, no PYTHONPATH, no script directory on the path.
  const r = spawnSync(
    python,
    ["-I", join(root, "scripts/export-model-source.py"), blend, planPath, dir],
    {
      encoding: "utf8",
      maxBuffer: 1 << 28,
      env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "" },
    },
  );
  if (r.error || r.status !== 0)
    throw new Error(
      `Blender could not read the model:\n${r.error?.message ?? ""}${r.stderr?.slice(-2000) ?? ""}`,
    );
  const raw = JSON.parse(readFileSync(join(dir, "raw.json"), "utf8"));
  const bin = readFileSync(join(dir, "raw.bin"));
  const buf = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
  for (const o of raw.objects) {
    o.pos = new Float32Array(buf, o.posOffset, o.vertices * 3);
    o.tri = new Uint32Array(buf, o.triOffset, o.triangles * 3);
    o.mat = new Uint8Array(buf, o.matOffset, o.triangles);
  }
  return raw;
}

// ---- one mesh ----------------------------------------------------------------------------------------------

// Everything from the raw arrays to the arrays of the file. Returns the source (for measuring) and the output.
async function processMesh(rec, entry, layer) {
  const L = LAYERS[layer];
  let pos = rec.pos;
  let tri = rec.tri;
  if (entry.mirror) {
    // The area is the right one with a left name: mirror it on the midline, which turns the faces too.
    pos = Float32Array.from(pos);
    for (let i = 0; i < pos.length; i += 3) pos[i] = -pos[i];
    tri = flipAll(tri);
  }
  tri = windForDeterminant(tri, rec.determinant);
  pos = blenderToGltf(pos);
  // The material slot of each triangle: slot 0 is the body, the named slot is the flagged part.
  const flagIndex = L.flagSlot ? rec.materials.indexOf(L.flagSlot) : -1;
  const flags = new Uint8Array(rec.triangles);
  for (let t = 0; t < rec.triangles; t++) {
    const slot = rec.mat[t];
    if (slot === 0 || !L.flagSlot) continue;
    if (slot !== flagIndex)
      throw new Error(
        `${rec.name}: triangle ${t} uses material slot ${slot} (${rec.materials[slot]}), not the ${L.flagSlot} slot`,
      );
    flags[t] = 1;
  }
  const welded = weld(pos, tri, flags);
  let src = { pos: welded.pos, tri: welded.tri, flags: welded.flags };
  const closed = isClosed(src.tri);
  let flipped = false;
  if (closed && signedVolume(src.pos, src.tri) < 0) {
    src = { ...src, tri: flipAll(src.tri) };
    flipped = true;
  }
  const box = bounds(src.pos);
  const limit = limitMm(layer, longestSide(box));
  // Quantisation moves a vertex by at most half a step on each axis; keep that out of the limit.
  const range = longestSide(box);
  const stepMm = (range / (2 ** COMPRESSION.positionBits - 1)) * 1000;
  const margin = (stepMm / 2) * Math.sqrt(3);
  const srcTree = buildTree(src.pos, src.tri);
  let out = null;
  let estimated = null;
  for (const k of [1.6, 1.2, 0.9, 0.65, 0.45, 0.3, 0.2, 0.12, 0.06]) {
    const s = simplifyByFlag(src, (limit * k) / 1000, true);
    if (s.tri.length === 0) continue;
    const d =
      maxDeviation({ pos: src.pos, tri: src.tri, tree: srcTree }, s) * 1000;
    if (d <= limit - margin) {
      out = s;
      estimated = d;
      break;
    }
  }
  // The simplifier's own error is an estimate that is blind to a thin spike; when no step meets the limit the mesh
  // is kept as it is, which has no deviation at all.
  let kept = false;
  if (!out) {
    out = { pos: src.pos, tri: src.tri, flags: src.flags };
    kept = true;
  }
  const normals = smoothNormals(out.pos, out.tri);
  let mesh;
  if (L.attribute) {
    const s = splitByFlag(out.pos, normals, out.tri, out.flags);
    if (mixedTriangles(s.flag, s.tri) !== 0)
      throw new Error(
        `${rec.name}: a triangle has mixed ${L.attribute} values`,
      );
    mesh = {
      pos: s.pos,
      normal: s.normal,
      tri: s.tri,
      attribute: { name: L.attribute, values: s.flag },
    };
  } else {
    mesh = { pos: out.pos, normal: normals, tri: out.tri, attribute: null };
  }
  return {
    src,
    srcTree,
    mesh,
    limit,
    estimated,
    closed,
    flipped,
    kept,
    components: componentSizes(src.tri, src.pos.length / 3).length,
    sourceTriangles: src.tri.length / 3,
    dropped: welded.dropped,
  };
}

// ---- the build ---------------------------------------------------------------------------------------------

// sourceSink(entry, source): called for every mesh with the welded source mesh before simplifying; used to draw
// source against output.
export async function build({ log = () => {}, sourceSink } = {}) {
  const { allow, muscles, anatomy } = loadInputs();
  const source = await locateSource();
  const ta2 = readTa2Csv(source.csv);
  const rowProblems = checkBoneRows(allow, ta2);
  if (rowProblems.length)
    throw new Error(
      `Bone rows differ from the table:\n  ${rowProblems.join("\n  ")}`,
    );
  await simplifierReady();

  const objects = allowlistObjects(allow);
  const boneNames = allow.bones
    .filter((b) => b.layer === "bones")
    .map((b) => b.name);
  // Areas are measured against the context bones as well, to show that none of them touches a rib or a vertebra.
  const contactNames = allow.bones.map((b) => b.name);
  const pairs = [
    ...allow.muscles.flatMap((m) => m.objects.map((o) => o.name)),
    ...allow.bones.filter((b) => b.side === "l").map((b) => b.name),
  ]
    .sort()
    .map((left) => ({ left, right: `${left.slice(0, -2)}.r` }));
  const areas = [
    ...allow.areas.map((a) => ({
      name: a.name,
      mirror: a.repair === "mirror-of-misnamed-right",
      partner: `${a.name.slice(0, -1)}r`,
    })),
    ...(allow.withheld ?? [])
      .filter((w) => w.layer === "attachments")
      .map((w) => ({
        name: w.name,
        mirror: false,
        partner: `${w.name.slice(0, -1)}r`,
      })),
  ];
  const plan = { objects, symmetry: pairs, contactBones: contactNames, areas };
  const tmp = mkdtempSync(join(tmpdir(), "model-export-"));
  let raw;
  try {
    log("reading the .blend with Blender (about a minute) ...");
    raw = runBlender(source, plan, tmp);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  if (raw.header.unitSystem !== "METRIC" || raw.header.scaleLength !== 1)
    throw new Error("The scene units are not metres.");

  // The guard first: nothing is processed if any object hits a deny rule.
  const byName = new Map(raw.objects.map((o) => [o.name, o]));
  for (const o of raw.objects) assertAllowed(o);
  for (const [name, layer] of objects.map((o) => [o.name, o.layer])) {
    const rec = byName.get(name);
    if (!rec) throw new Error(`${name} was not read`);
    if (!rec.topCollections.includes(LAYERS[layer].collection))
      throw new Error(`${name} is not in ${LAYERS[layer].collection}`);
  }

  // Entries by name, with the ID of each mesh.
  const musclesById = new Map(muscles.map((m) => [m.id, m]));
  const entries = [];
  for (const m of allow.muscles) {
    for (const o of m.objects)
      entries.push({
        name: o.name,
        layer: "muscles",
        id: muscleMeshId(m.muscleId, SIDE, o.part),
        side: SIDE,
        muscleId: m.muscleId,
        ta2Id: o.ta2Row,
        ta2Exact: true,
        muscleTa2Id: musclesById.get(m.muscleId).ta2Id,
        part: o.part,
      });
  }
  for (const b of allow.bones)
    entries.push({
      name: b.name,
      layer: b.layer,
      id: boneId(b.ta2Row, b.ta2Exact, b.side, b.slug),
      side: b.side,
      ta2Id: b.ta2Row,
      ta2Exact: b.ta2Exact,
      ta2Term: b.ta2Term,
    });
  const ownerRow = (muscleId, part) =>
    part
      ? allow.muscles
          .find((m) => m.muscleId === muscleId)
          .objects.find((o) => o.part === part).ta2Row
      : musclesById.get(muscleId).ta2Id;
  for (const a of allow.areas) {
    const kind = areaKind(a);
    entries.push({
      name: a.name,
      layer: "attachments",
      id: areaId(a.muscleId, SIDE, a.part, kind, a.index),
      side: SIDE,
      muscleId: a.muscleId,
      ta2Id: ownerRow(a.muscleId, a.part),
      ta2Exact: false,
      muscleTa2Id: musclesById.get(a.muscleId).ta2Id,
      part: a.part,
      kind: kind === "o" ? "origin" : "end",
      nameKind: a.kind === "o" ? "origin" : "end",
      ...(a.kindOverride
        ? {
            correction: {
              field: "kind",
              from: a.kind === "o" ? "origin" : "end",
              to: kind === "o" ? "origin" : "end",
              reason: a.kindOverride.reason,
              source: a.kindOverride.source,
            },
          }
        : {}),
      mirror: a.repair === "mirror-of-misnamed-right",
    });
  }
  entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const ids = new Set();
  for (const e of entries) {
    if (ids.has(e.id)) throw new Error(`Two meshes get the ID ${e.id}`);
    ids.add(e.id);
  }

  // The areas: which bone, how far from the muscle, whether an opened source agrees, and the repairs with proof.
  const contactOf = new Map(raw.header.contact.map((c) => [c.name, c]));
  const repairs = [];
  const boneTerm = (objectName) =>
    allow.bones.find((x) => x.name === objectName).ta2Term;
  const exceptionOf = (id) => anatomy.exceptions.find((x) => x.id === id);
  const treeCache = new Map();
  const treeOf = (name) => {
    if (!treeCache.has(name)) {
      const r = byName.get(name);
      treeCache.set(name, buildTree(r.pos, r.tri));
    }
    return treeCache.get(name);
  };
  const ownerNames = (muscleId, part) =>
    [
      ...allow.muscles
        .filter((m) => m.muscleId === muscleId)
        .flatMap((m) => m.objects),
      ...(allow.withheld ?? []).filter(
        (w) => w.layer === "muscles" && w.muscleId === muscleId,
      ),
    ]
      .filter((o) => !part || o.part === part)
      .map((o) => o.name);
  const shapeOf = (rec, mirror) => {
    let pos = rec.pos;
    if (mirror) {
      pos = Float32Array.from(pos);
      for (let i = 0; i < pos.length; i += 3) pos[i] = -pos[i];
    }
    return { pos, tri: rec.tri };
  };
  const measureShape = (shape, muscleId, part) =>
    surfaceDistance(
      shape.pos,
      shape.tri,
      ownerNames(muscleId, part).map(treeOf),
    );
  const measureArea = (name, muscleId, part, mirror) =>
    measureShape(shapeOf(byName.get(name), mirror), muscleId, part);
  // The tests on every connected piece: against the owner, against the other muscles, against cartilage.
  const limbBones = allow.bones.filter((b) => b.layer === "bones");
  const boneContext = limbBones.map((b) => {
    const rec = byName.get(b.name);
    const slot = rec.materials.indexOf(LAYERS.bones.flagSlot);
    return {
      tree: treeOf(b.name),
      cartilage: (t) => slot >= 0 && rec.mat[t] === slot,
    };
  });
  const allMuscleNames = [
    ...allow.muscles.flatMap((m) => m.objects),
    ...(allow.withheld ?? []).filter((w) => w.layer === "muscles"),
  ].map((o) => o.name);
  const testsOf = (shape, muscleId, part) => {
    const own = ownerNames(muscleId, part);
    return pieceStats(shape.pos, shape.tri, {
      owners: own.map(treeOf),
      others: allMuscleNames.filter((n) => !own.includes(n)).map(treeOf),
      bones: boneContext,
    });
  };
  for (const e of entries.filter((x) => x.layer === "attachments")) {
    const rec = byName.get(e.name);
    const c = contactOf.get(e.name);
    const said = materialKind(rec.materials);
    if (said && said !== e.kind) e.kindConflict = said;
    if (!boneNames.includes(c.nearest[0].bone))
      throw new Error(
        `${e.name}: the nearest bone is ${c.nearest[0].bone}, which is not a bone of the limb. The context layer is only for orientation.`,
      );
    e.bone = c.nearest[0].bone;
    e.boneMeanMm = c.nearest[0].meanMm;
    const problem = attachmentProblem(
      { id: e.id, muscleId: e.muscleId, part: e.part, kind: e.kind },
      boneTerm(e.bone),
      anatomy,
    );
    if (problem)
      throw new Error(
        `${problem}. Withhold the area in the allowlist, with its reason, or correct it from a source.`,
      );
    // The three tests on each piece. A piece that fails means the area is withheld in the allowlist.
    const shape = shapeOf(rec, e.mirror);
    const tested = testsOf(shape, e.muscleId, e.part);
    for (const p of tested) {
      const reasons = pieceFailures(p);
      if (reasons.length)
        throw new Error(
          `${e.id}: a piece of ${p.triangles} triangles fails (${reasons.join(", ")}). Withhold the area, with the reason, in the allowlist.`,
        );
    }
    e.pieces = publicStats(tested);
    const near = measureShape(shape, e.muscleId, e.part);
    e.muscleMinMm = near.minMm;
    e.muscleMeanMm = near.meanMm;
    if (near.minMm > MUSCLE_MIN_LIMIT_MM)
      throw new Error(
        `${e.id}: the nearest point is ${near.minMm.toFixed(1)} mm from its muscle (limit ${MUSCLE_MIN_LIMIT_MM} mm). Withhold it.`,
      );
    if (e.boneMeanMm > BONE_MEAN_LIMIT_MM) {
      const ex = exceptionOf(e.id);
      if (!ex || e.boneMeanMm > ex.maxBoneMeanMm)
        throw new Error(
          `${e.id}: it lies ${e.boneMeanMm} mm from its bone on average (limit ${BONE_MEAN_LIMIT_MM} mm) and has no reviewed exception.`,
        );
      e.boneException = ex.reason;
    }
    if (e.mirror) {
      if (c.partnerExists)
        throw new Error(
          `${e.name}: a right-named partner exists, so this is not a lone misnamed area`,
        );
      const verdict = judgeRepair({
        mirrored: c.nearest[0],
        original: c.original,
      });
      if (!verdict.ok)
        throw new Error(
          `${e.name}: the repair cannot be proved (${verdict.reason}). Leave the area out and list it.`,
        );
      repairs.push({
        name: e.name,
        id: e.id,
        mirrored: c.nearest[0],
        original: c.original,
      });
    }
  }

  // What is withheld, with the numbers that show why.
  const withheldOut = (allow.withheld ?? []).map((w) => {
    const rec = byName.get(w.name);
    if (!rec) throw new Error(`${w.name} was not read`);
    const base = {
      name: w.name,
      layer: w.layer,
      muscleId: w.muscleId,
      part: w.part ?? null,
      reason: w.reason,
      ...(w.source ? { source: w.source } : {}),
      ...(w.note ? { note: w.note } : {}),
    };
    if (w.layer === "attachments") {
      const c = contactOf.get(w.name);
      const near = measureArea(w.name, w.muscleId, w.part ?? null, false);
      const tested = testsOf(shapeOf(rec, false), w.muscleId, w.part ?? null);
      return {
        ...base,
        kind: areaKind(w) === "o" ? "origin" : "end",
        pieces: publicStats(tested),
        evidence: {
          bone: c.nearest[0].bone,
          boneMeanMm: round(c.nearest[0].meanMm, 3),
          muscleMinMm: round(near.minMm, 3),
          muscleMeanMm: round(near.meanMm, 3),
        },
      };
    }
    return { ...base, ta2Id: w.ta2Row, triangles: rec.triangles };
  });

  // Process every mesh.
  const results = new Map();
  let n = 0;
  for (const e of entries) {
    const done = await processMesh(byName.get(e.name), e, e.layer);
    results.set(e.id, done);
    sourceSink?.(e, done.src);
    n++;
    if (n % 20 === 0) log(`  ${n} of ${entries.length} meshes`);
  }

  // Write the files, read them back, measure what the files really hold.
  const meshesOut = [];
  const files = [];
  const fileBytes = new Map();
  const copyright = `Modified from Z-Anatomy (CC BY-SA 4.0) and BodyParts3D (CC BY 4.0). Credits and licence: /en/credits/ and /ru/credits/ on the site that serves this file. Source commit ${SOURCE.commit}.`;
  for (const layer of Object.keys(LAYERS).sort(
    (a, b) => LAYERS[a].order - LAYERS[b].order,
  )) {
    const list = entries.filter((e) => e.layer === layer);
    const nodes = list.map((e) => ({
      id: e.id,
      extras: {
        id: e.id,
        layer,
        side: e.side,
        ta2Id: e.ta2Id,
        ...(e.muscleId ? { muscleId: e.muscleId } : {}),
        ...(e.kind ? { kind: e.kind, review: "unreviewed" } : {}),
        state: e.mirror ? "reconstructed" : "from-model",
        originalName: e.name,
      },
      ...results.get(e.id).mesh,
    }));
    const bytes = Buffer.from(
      await writeGlb({
        sceneName: `${REGION}.${SIDE}.${layer}`,
        meshes: nodes,
        material: LAYERS[layer].material,
        copyright,
      }),
    );
    const hash = sha256(bytes);
    const path = `${REGION}.${SIDE}.${layer}.${hash.slice(0, 12)}.glb`;
    fileBytes.set(path, bytes);
    const decoded = await readGlb(bytes);
    const byNode = new Map(decoded.nodes.map((d) => [d.name, d]));
    let triangles = 0;
    for (const e of list) {
      const d = byNode.get(e.id);
      if (!d) throw new Error(`${e.id} is not in the written file`);
      const r = results.get(e.id);
      const dev =
        maxDeviation(
          { pos: r.src.pos, tri: r.src.tri, tree: r.srcTree },
          { pos: d.pos, tri: d.tri },
        ) * 1000;
      if (dev > r.limit)
        throw new Error(
          `${e.id}: the file deviates ${dev.toFixed(3)} mm from the source, above the limit ${r.limit} mm`,
        );
      const attr = LAYERS[layer].attribute
        ? d.attributes[LAYERS[layer].attribute]
        : null;
      const tris = d.tri.length / 3;
      triangles += tris;
      let flagged = 0;
      if (attr)
        for (let t = 0; t < d.tri.length; t += 3) if (attr[d.tri[t]]) flagged++;
      const box = bounds(d.pos);
      const mesh = {
        id: e.id,
        layer,
        region: REGION,
        side: e.side,
        file: files.length,
        node: e.id,
        ta2Id: e.ta2Id,
        ta2Exact: e.ta2Exact,
        ...(e.ta2Term ? { ta2Term: e.ta2Term } : {}),
        ...(e.muscleId ? { muscleId: e.muscleId } : {}),
        ...(e.muscleTa2Id ? { muscleTa2Id: e.muscleTa2Id } : {}),
        ...(e.part !== undefined ? { part: e.part } : {}),
        source: `z-anatomy@${SOURCE.commit.slice(0, 8)}`,
        licence: LICENCE,
        state: e.mirror ? "reconstructed" : "from-model",
        originalName: e.name,
        bounds: {
          min: box.min.map((v) => round(v, 5)),
          max: box.max.map((v) => round(v, 5)),
        },
        triangles: tris,
        sourceTriangles: r.sourceTriangles,
        limitMm: round(r.limit, 3),
        maxDeviationMm: round(dev, 3),
        closed: r.closed,
        ...(r.kept ? { simplified: false } : {}),
        ...(r.flipped ? { flipped: true } : {}),
        ...(layer === "muscles" ? { components: r.components } : {}),
        ...(LAYERS[layer].countKey
          ? { [LAYERS[layer].countKey]: flagged }
          : {}),
        ...(e.kind
          ? {
              kind: e.kind,
              bone: byName.has(e.bone) ? boneIdOf(allow, e.bone) : e.bone,
              boneMeanMm: round(e.boneMeanMm, 3),
              muscleMinMm: round(e.muscleMinMm, 3),
              muscleMeanMm: round(e.muscleMeanMm, 3),
            }
          : {}),
        ...(e.kind
          ? {
              review: "unreviewed",
              pieces: e.pieces,
            }
          : {}),
        ...(e.boneException ? { boneException: e.boneException } : {}),
        ...(e.correction ? { correction: e.correction } : {}),
        ...(e.kindConflict ? { kindConflict: e.kindConflict } : {}),
        ...(e.mirror ? { repair: "mirrored-from-right" } : {}),
      };
      const problem = sideProblem(e.side, box);
      if (problem) throw new Error(`${e.id}: ${problem}`);
      meshesOut.push(mesh);
    }
    files.push({
      path,
      layer,
      region: REGION,
      side: SIDE,
      bytes: bytes.length,
      sha256: hash,
      nodes: list.length,
      triangles,
    });
    log(
      `  ${path}: ${bytes.length} bytes, ${list.length} meshes, ${triangles} triangles`,
    );
  }

  const firstView = files
    .filter((f) => f.layer !== "attachments")
    .reduce((s, f) => s + f.bytes, 0);
  const attachmentsBytes = files
    .filter((f) => f.layer === "attachments")
    .reduce((s, f) => s + f.bytes, 0);
  if (firstView > BUDGET.firstView)
    throw new Error(
      `The first view is ${firstView} bytes, above ${BUDGET.firstView}`,
    );
  if (attachmentsBytes > BUDGET.attachments)
    throw new Error(
      `The attachments are ${attachmentsBytes} bytes, above ${BUDGET.attachments}`,
    );

  // How far the ends of every muscle stop short of the bones the opened source names for them.
  const boneObjectOfId = new Map(
    entries.filter((x) => x.layer === "bones").map((x) => [x.id, x.name]),
  );
  const reachOf = (muscleId) => {
    const rows = [];
    for (const [key, kinds] of Object.entries(anatomy.reach ?? {})) {
      const [id, part] = key.split("/");
      if (id !== muscleId) continue;
      for (const [kind, spec] of Object.entries(kinds)) {
        const shapes = allow.muscles
          .filter((m) => m.muscleId === id)
          .flatMap((m) => m.objects)
          .filter((o) => !part || o.part === part)
          .map((o) => byName.get(o.name));
        if (!shapes.length) continue;
        const names = spec.bones.map((b) => boneObjectOfId.get(b));
        if (names.some((n) => !n))
          throw new Error(
            `${key}: ${spec.bones.join(", ")} is no bone of the limb`,
          );
        const r = reachGap(shapes, names.map(treeOf), spec.mode);
        const variable = (spec.variable ?? []).map((id) => {
          const n = boneObjectOfId.get(id);
          if (!n) throw new Error(`${key}: ${id} is no bone of the limb`);
          return { id, gapMm: reachGap(shapes, [treeOf(n)], "all").gapMm };
        });
        rows.push({
          key,
          kind,
          mode: spec.mode,
          bones: spec.bones.map((b, i) => ({ id: b, gapMm: r.gaps[i] })),
          inferred: spec.inferred ?? [],
          ...(variable.length ? { variable } : {}),
          gapMm: r.gapMm,
          ok: r.gapMm <= REACH_TOLERANCE_MM,
        });
      }
    }
    return rows;
  };

  // The muscles of the region, with their meshes.
  const regionMuscles = muscles.filter((m) => m.region === REGION);
  const musclesOut = regionMuscles.map((m) => {
    const miss = allow.missingMuscles.find((x) => x.muscleId === m.id);
    const meshes = meshesOut
      .filter((x) => x.layer === "muscles" && x.muscleId === m.id)
      .map((x) => x.id);
    const attachments = meshesOut
      .filter((x) => x.layer === "attachments" && x.muscleId === m.id)
      .map((x) => x.id);
    const parts = allow.partsExpected?.find((p) => p.muscleId === m.id);
    const found = meshesOut
      .filter((x) => x.layer === "muscles" && x.muscleId === m.id)
      .reduce((n, x) => n + x.components, 0);
    const reach = reachOf(m.id);
    const reachNotMeasured = (anatomy.notMeasured ?? [])
      .filter((x) => x.key.split("/")[0] === m.id)
      .map((x) => ({ key: x.key, kind: x.kind }));
    const cover = coverageOf({
      stopsShort: reach.some((r) => !r.ok),
      meshes: meshes.length,
      withheld: (allow.withheld ?? []).filter(
        (w) => w.layer === "muscles" && w.muscleId === m.id,
      ).length,
      expectedParts: parts?.count,
      foundParts: found,
      missing: Boolean(miss),
    });
    return miss
      ? {
          id: m.id,
          ta2Id: m.ta2Id,
          state: "missing",
          coverage: cover.coverage,
          coverageReason: cover.reason,
          reason: miss.reason,
          meshes: [],
          attachments: [],
        }
      : {
          id: m.id,
          ta2Id: m.ta2Id,
          state: "from-model",
          coverage: cover.coverage,
          coverageReason: cover.reason,
          ...(parts
            ? {
                partsExpected: parts.count,
                partsFound: found,
                partsSource: parts.source,
              }
            : {}),
          reach,
          reachNotMeasured,
          reachMeasured: reachMeasured(reach, reachNotMeasured),
          meshes,
          attachments,
        };
  });

  const seen = (field) =>
    [...new Set(raw.objects.flatMap((o) => o[field]).filter(Boolean))].sort();
  const symmetryMax = raw.header.symmetry.reduce((a, b) =>
    b.maxMm > a.maxMm ? b : a,
  );
  const manifest = {
    schema: 1,
    region: REGION,
    side: SIDE,
    generator: {
      script: "scripts/model-build.mjs",
      blender: raw.header.readWith,
      gltfTransform: packageVersion("@gltf-transform/core"),
      meshoptimizer: packageVersion("meshoptimizer"),
    },
    source: { ...SOURCE, file: PINS.blendMember },
    anatomySources: Object.fromEntries(
      Object.entries(anatomy.sources).map(([id, x]) => [
        id,
        { title: x.title, url: x.url, licence: x.licence, sha256: x.sha256 },
      ]),
    ),
    coordinates: {
      units: "m",
      up: "+Y",
      front: "+Z",
      left: "+X",
      origin:
        "X = 0 on the midline, Y = 0 at the sole of the foot, Z as in the model; nothing is re-centred",
      fromModel: "(x, y, z) -> (x, z, -y)",
      sideToleranceM: SIDE_TOLERANCE_M,
    },
    limits: { piece: PIECE_LIMITS, reachToleranceMm: REACH_TOLERANCE_MM },
    compression: { ...COMPRESSION, textures: 0, materialPerLayer: true },
    budget: {
      firstViewBytes: BUDGET.firstView,
      attachmentsBytes: BUDGET.attachments,
      firstViewActual: firstView,
      attachmentsActual: attachmentsBytes,
    },
    files,
    muscles: musclesOut,
    withheld: withheldOut,
    meshes: meshesOut.sort(
      (a, b) =>
        LAYERS[a.layer].order - LAYERS[b.layer].order ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    ),
    exclusions: {
      rules: DENY.map((r) => ({
        group: r.group,
        pattern: r.pattern.source,
        flags: r.pattern.flags,
      })),
      objectsChecked: raw.objects.length,
      hits: 0,
      collectionsSeen: seen("collections"),
      materialsSeen: seen("materials"),
    },
    evidence: {
      mirror: {
        pairs: raw.header.symmetry.length,
        maxMm: symmetryMax.maxMm,
        worst: symmetryMax.left,
      },
      repairs: repairs.map((r) => ({
        area: r.name,
        id: r.id,
        mirrored: r.mirrored,
        original: r.original,
      })),
      areasShipped: allow.areas.length,
    },
  };
  // meshes refer to files by index; the file list is in layer order
  return { manifest, fileBytes };
}

function boneIdOf(allow, objectName) {
  const b = allow.bones.find((x) => x.name === objectName);
  return boneId(b.ta2Row, b.ta2Exact, b.side, b.slug);
}

// One line for each mesh, file and muscle, so the file stays readable and a change shows up as a changed line.
export function stringifyManifest(manifest) {
  const lines = Object.entries(manifest).map(([key, value]) => {
    if (Array.isArray(value))
      return `  ${JSON.stringify(key)}: [\n${value.map((v) => `    ${JSON.stringify(v)}`).join(",\n")}\n  ]`;
    return `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`;
  });
  return `{\n${lines.join(",\n")}\n}\n`;
}

// The files this build owns: <region>.<side>.<layer>.<12 hex>.glb of the region and side it builds. A build removes
// an older file of that kind and nothing else. It never touches another name, whatever its type.
export function ownedFile(name) {
  return new RegExp(
    `^${REGION}\\.${SIDE}\\.(${Object.keys(LAYERS).join("|")})\\.[0-9a-f]{12}\\.glb$`,
  ).test(name);
}

export function writeOutput({ manifest, fileBytes }, dir = OUT) {
  mkdirSync(dir, { recursive: true });
  for (const [path, bytes] of fileBytes) writeFileSync(join(dir, path), bytes);
  for (const f of readdirSync(dir))
    if (ownedFile(f) && !fileBytes.has(f)) unlinkSync(join(dir, f));
  writeFileSync(join(dir, "manifest.json"), stringifyManifest(manifest));
}

// The generated numbers of the spec (scripts/lib/model-spec.mjs).
function updateSpec({ manifest, fileBytes }) {
  const path = join(root, "docs/specs/6-arm-export.md");
  const spec = readFileSync(path, "utf8");
  const block = specNumbers(
    manifest,
    (p) => fileBytes.get(p),
    stringifyManifest(manifest),
  );
  writeFileSync(path, withNumbers(spec, block));
}

async function main() {
  const check = process.argv.includes("--check");
  const made = await build({ log: (m) => console.log(m) });
  if (check) {
    const committed = readFileSync(join(OUT, "manifest.json"), "utf8");
    const now = stringifyManifest(made.manifest);
    const filesOk = made.manifest.files.every(
      (f) =>
        existsSync(join(OUT, f.path)) &&
        sha256(readFileSync(join(OUT, f.path))) === f.sha256,
    );
    if (committed !== now || !filesOk) {
      console.error(
        "The committed files differ from a rebuild. Run: pnpm model:build",
      );
      process.exit(1);
    }
    console.log("the committed files are what the source model gives");
    return;
  }
  writeOutput(made);
  updateSpec(made);
  console.log(
    `wrote ${made.manifest.files.length} files and the manifest to public/models/`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
