// The rules of the model export: what may enter, how things are named, which side is which, how much a mesh may
// change. Pure functions, no Blender. Written down in docs/specs/6-arm-export.md.

export const LICENCE = "CC-BY-SA-4.0";
export const STATES = ["from-model", "reconstructed", "schematic"];
export const SIDE_TOLERANCE_M = 0.002;
export const REGION = "upper-limb";
export const MODEL_DIR = "public/models";

export const SOURCE = {
  name: "Z-Anatomy",
  repository: "https://github.com/Z-Anatomy/Models-of-human-anatomy",
  commit: "4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97",
  zipSha256: "e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736",
  blendSha256:
    "9f08a17ea0115fed80b2a73ecdf0a1bc2ab2f6956f37c593ce23d513ea35afcd",
  licence: LICENCE,
};

// The layers. `collection` is the top collection of the model the objects must come from. `flagSlot` is the name
// of the second material slot whose faces are marked in the vertex attribute `attribute`. `limitMm` is the
// allowed deviation from the source; `scaled` lets it grow with the size of the mesh.
export const LAYERS = {
  muscles: {
    order: 1,
    collection: "4: Muscular system",
    flagSlot: "Tendon",
    attribute: "_TENDON",
    countKey: "tendonTriangles",
    material: {
      name: "muscle",
      baseColor: [0.72, 0.27, 0.22, 1],
      doubleSided: false,
    },
    limitMm: { base: 0.15, perLongestSide: 0.0005, max: 0.4 },
  },
  bones: {
    order: 2,
    collection: "1: Skeletal system",
    flagSlot: "Cartilage",
    attribute: "_CARTILAGE",
    countKey: "cartilageTriangles",
    material: {
      name: "bone",
      baseColor: [0.9, 0.87, 0.8, 1],
      doubleSided: false,
    },
    limitMm: { base: 0.15, perLongestSide: 0.0005, max: 0.4 },
  },
  context: {
    order: 3,
    collection: "1: Skeletal system",
    flagSlot: null,
    attribute: null,
    material: {
      name: "context",
      baseColor: [0.62, 0.62, 0.64, 1],
      doubleSided: false,
    },
    limitMm: { base: 1.0, perLongestSide: 0, max: 1.0 },
  },
  attachments: {
    order: 4,
    collection: "2: Muscular insertions",
    flagSlot: null,
    attribute: null,
    material: {
      name: "attachment",
      baseColor: [0.95, 0.75, 0.2, 1],
      doubleSided: true,
    },
    limitMm: { base: 0.15, perLongestSide: 0, max: 0.15 },
  },
};
export const LAYER_NAMES = Object.keys(LAYERS);

// The first view is the muscles, the bones and the context. Sizes in bytes of the files as they are stored.
export const BUDGET = {
  firstView: 3 * 1024 * 1024,
  attachments: 2 * 1024 * 1024,
};

export function limitMm(layer, longestSideM) {
  const l = LAYERS[layer].limitMm;
  return Math.min(
    l.max,
    Math.max(l.base, l.perLongestSide * longestSideM * 1000),
  );
}

// ---- what may never enter -----------------------------------------------------------------------------------

// Decision 0003: the inner ear, the kidney, "Brainder" and the white matter have another licence or none. The
// middle-ear bones need a separate check (research 03, section 3.1). Each pattern is tried on the object's name, on
// the names of its materials and on the names of every collection that holds it, at any level.
export const DENY = [
  {
    group: "inner ear",
    pattern:
      /cochle|semicircular|vestibul|labyrinth|utricle|saccule|inner ear|internal ear/i,
  },
  {
    group: "middle ear",
    pattern: /middle ear|ossicle|\b(malleus|incus|stapes)\b/i,
  },
  { group: "kidney", pattern: /kidney|\brenal\b/i },
  { group: "Brainder", pattern: /brainder/i },
  { group: "white matter", pattern: /white matter/i },
];

// Returns the deny hits of an object: [{ field, value, group }].
export function denyHits({ name, materials = [], collections = [] }) {
  const hits = [];
  const test = (field, value) => {
    if (typeof value !== "string") return;
    for (const rule of DENY)
      if (rule.pattern.test(value))
        hits.push({ field, value, group: rule.group });
  };
  test("name", name);
  for (const m of materials) test("material", m);
  for (const c of collections) test("collection", c);
  return hits;
}

// Stops the build if the object hits a deny rule, whatever the allowlist says.
export function assertAllowed(record) {
  const hits = denyHits({
    name: record.name,
    materials: record.materials,
    collections: record.collections,
  });
  if (hits.length) {
    const h = hits[0];
    throw new Error(
      `Excluded part: "${record.name}" matches the ${h.group} rule through its ${h.field} "${h.value}". It must not be exported.`,
    );
  }
}

// ---- names and IDs ------------------------------------------------------------------------------------------

export function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function muscleMeshId(muscleId, side, part) {
  return part ? `${muscleId}-${side}-${part}` : `${muscleId}-${side}`;
}

export function boneId(row, exact, side, boneSlug) {
  return exact ? `ta2-${row}-${side}` : `ta2-${row}-${side}-${boneSlug}`;
}

// The area of a part is named after the mesh of that part. `kind` is "o" (origin) or "e" (end).
export function areaId(muscleId, side, part, kind, index) {
  return `${muscleMeshId(muscleId, side, part)}-${kind}${index}`;
}

// "Pronator quadratus.el" -> { base, kind: "e", index: "", side: "l" }
export function parseAreaName(name) {
  const m = /^(.*)\.([oe])(\d*)([lr])$/.exec(name);
  return m ? { base: m[1], kind: m[2], index: m[3], side: m[4] } : null;
}

// The model colours an origin area with a material "Origin-..." and an end area with "End-...". In 20 of the 675
// areas of the model the name and the material disagree. The name decides `kind`; a disagreement is kept in the
// manifest as `kindConflict` (the kind the material says), because only an anatomist can say which one is right.
export function materialKind(materials) {
  const names = materials.filter((m) => m);
  if (names.length && names.every((m) => /^Origin-/.test(m))) return "origin";
  if (names.length && names.every((m) => /^End-/.test(m))) return "end";
  return null;
}

// ---- sides --------------------------------------------------------------------------------------------------

// Left is +X. Returns "left", "right" or "midline" for the centre of a bounding box, with the 2 mm tolerance.
export function sideOfBounds(bounds) {
  const x = (bounds.min[0] + bounds.max[0]) / 2;
  if (Math.abs(x) <= SIDE_TOLERANCE_M) return "midline";
  return x > 0 ? "left" : "right";
}

// A mesh named `l` must be on the left, `r` on the right, `m` on the midline. Returns a problem or null.
export function sideProblem(side, bounds) {
  const where = sideOfBounds(bounds);
  const wanted = { l: "left", r: "right", m: "midline" }[side];
  if (!wanted) return `side "${side}" is not l, r or m`;
  if (side === "m") {
    // A midline mesh may be wide, but its centre must be on the midline.
    return where === "midline"
      ? null
      : `named m but its centre is on the ${where}`;
  }
  return where === wanted
    ? null
    : `named ${side} but its centre is ${where === "midline" ? "within 2 mm of the midline" : `on the ${where}`}`;
}

// The repair of an area that is named left but lies on the right. The build proves it by contact: the mirrored
// area must touch the left bone as closely as the original touches the right bone. Returns { ok, reason }.
export const REPAIR_LIMITS = { meanMm: 0.5, maxMm: 1.0, differenceMm: 0.05 };
export function judgeRepair({ mirrored, original }) {
  const n = mirrored;
  if (n.meanMm > REPAIR_LIMITS.meanMm)
    return { ok: false, reason: `mean distance to the bone is ${n.meanMm} mm` };
  if (n.maxMm > REPAIR_LIMITS.maxMm)
    return {
      ok: false,
      reason: `largest distance to the bone is ${n.maxMm} mm`,
    };
  if (Math.abs(n.meanMm - original.meanMm) > REPAIR_LIMITS.differenceMm)
    return {
      ok: false,
      reason: "the mirrored area does not touch as closely as the original",
    };
  return { ok: true, reason: null };
}

// ---- the allowlist ------------------------------------------------------------------------------------------

// Checks the allowlist against itself and against the muscle records. Returns a list of problems.
export const inRanges = (n, ranges) =>
  ranges.some(([a, b]) => n >= a && n <= b);

export function checkAllowlist(
  allow,
  { muscles, reportMeshes, officialRanges },
) {
  const problems = [];
  const seen = new Set();
  const take = (name, where) => {
    if (seen.has(name))
      problems.push(`${where}: object "${name}" is listed twice`);
    seen.add(name);
  };
  const region = muscles.filter((m) => m.region === allow.region);
  const byId = new Map(region.map((m) => [m.id, m]));
  const listed = new Set();
  for (const m of allow.muscles) {
    if (!byId.has(m.muscleId))
      problems.push(`muscle ${m.muscleId} is not a record of ${allow.region}`);
    listed.add(m.muscleId);
    for (const o of m.objects) {
      take(o.name, m.muscleId);
      if (!o.name.endsWith(`.${allow.side}`))
        problems.push(`${o.name} is not a mesh of side ${allow.side}`);
      const expected = reportMeshes?.get(m.muscleId);
      if (expected && !expected.includes(o.name))
        problems.push(
          `${o.name} is not a mesh of ${m.muscleId} in the model report`,
        );
    }
    const expected = reportMeshes?.get(m.muscleId);
    if (expected && expected.length !== m.objects.length)
      problems.push(
        `${m.muscleId} lists ${m.objects.length} meshes, the model report has ${expected.length}`,
      );
  }
  for (const m of allow.missingMuscles) {
    if (!byId.has(m.muscleId))
      problems.push(
        `missing muscle ${m.muscleId} is not a record of ${allow.region}`,
      );
    if (listed.has(m.muscleId))
      problems.push(`${m.muscleId} is both listed and missing`);
    listed.add(m.muscleId);
  }
  for (const id of byId.keys())
    if (!listed.has(id))
      problems.push(
        `muscle ${id} of ${allow.region} is neither listed nor missing`,
      );
  for (const b of allow.bones) {
    take(b.name, "bones");
    if (!LAYERS[b.layer] || LAYERS[b.layer].collection !== "1: Skeletal system")
      problems.push(
        `${b.name} has layer ${b.layer}, which is not a bone layer`,
      );
    if (!Number.isInteger(b.ta2Row) || !inRanges(b.ta2Row, officialRanges))
      problems.push(
        `${b.name}: TA2 row ${b.ta2Row} is not a row of the official Part 2`,
      );
    if (!b.ta2Term) problems.push(`${b.name} has no TA2 term`);
  }
  const partsOf = new Map();
  for (const m of allow.muscles)
    partsOf.set(m.muscleId, new Set(m.objects.map((o) => o.part)));
  for (const a of allow.areas) {
    take(a.name, "areas");
    const p = parseAreaName(a.name);
    if (!p || p.side !== allow.side)
      problems.push(`${a.name} is not an area of side ${allow.side}`);
    else if (p.kind !== a.kind || p.index !== a.index)
      problems.push(`${a.name} does not match its kind and index`);
    if (!partsOf.has(a.muscleId))
      problems.push(`${a.name}: muscle ${a.muscleId} has no mesh`);
    else if (a.part !== null && !partsOf.get(a.muscleId).has(a.part))
      problems.push(`${a.name}: part ${a.part} is not a mesh of ${a.muscleId}`);
  }
  return problems;
}

// All object names of an allowlist with the layer each belongs to, sorted by name.
export function allowlistObjects(allow) {
  const rows = [];
  for (const m of allow.muscles)
    for (const o of m.objects) rows.push({ name: o.name, layer: "muscles" });
  for (const b of allow.bones) rows.push({ name: b.name, layer: b.layer });
  for (const a of allow.areas)
    rows.push({ name: a.name, layer: "attachments" });
  return rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
