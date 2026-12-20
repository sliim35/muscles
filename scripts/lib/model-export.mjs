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

export const inRanges = (n, ranges) =>
  ranges.some(([a, b]) => n >= a && n <= b);

// The kind of an area: the one in its name, unless the allowlist overrides it with a source.
// For each end of a muscle: were its bones measured (every row of it), only some of them, or not at all?
// A viewer reads this to know whether "complete" says anything about the far end.
export const REACH_MEASURED = ["measured", "partly", "not-measured"];
export function reachMeasured(reachRows, notMeasuredRows) {
  const out = {};
  for (const kind of ["origin", "end"]) {
    const m = reachRows.filter((r) => r.kind === kind).length;
    const n = notMeasuredRows.filter((r) => r.kind === kind).length;
    out[kind] =
      m > 0 && n === 0 ? "measured" : m > 0 ? "partly" : "not-measured";
  }
  return out;
}

export const areaKind = (a) => a.kindOverride?.kind ?? a.kind;

// The reasons a part can be withheld, and the coverage states of a muscle. They are codes for a viewer, not text.
export const WITHHELD_REASONS = [
  "wrong-bone",
  "detached-from-muscle",
  "identity-unverified",
  "head-withheld",
  "no-single-owner",
  // found by the tests on every area (scripts/lib/model-attach.mjs); they need no source
  "nearer-another-muscle",
  "not-touching-owner",
  "on-cartilage",
];
export const GEOMETRY_REASONS = [
  "nearer-another-muscle",
  "not-touching-owner",
  "on-cartilage",
];

// A viewer must not show an area to a learner until it is "reviewed" against an opened source. Nothing is
// reviewed yet, so this is the only value `check:models` accepts for now.
export const AREA_REVIEW = ["unreviewed"];

// The names the build may look up in the TA2 table under another term, each checked against the official Part 2:
// the object name of the model is a synonym of the term in the row. Nothing else may override a name.
export const NAME_OVERRIDES = [
  { object: "Vertebra C7", ta2Name: "Vertebra prominens", row: 1057 },
  { object: "Vertebra T1", ta2Name: "First thoracic vertebra", row: 1063 },
];
export const COVERAGE = ["complete", "partial", "missing"];
export const COVERAGE_REASONS = [
  "no-mesh-in-model",
  "part-withheld",
  "parts-missing-in-model",
  "stops-short-of-insertion",
];

// The name of an object without its side: "Long head of biceps brachii.l" -> "Long head of biceps brachii".
export const baseName = (name) => name.replace(/\.[lrm]$/, "");

// Looks a muscle or head up by its English TA2 name: the row, the muscle it belongs to, and the part slug (null
// for the muscle itself). `chapter` is the rows of the TA2 muscle chapter in order, `muscleRows` the TA2 rows of
// the muscle records. A head follows its muscle in the chapter, so the muscle is the nearest record above it.
export function deriveOwner(name, chapter, muscleRows) {
  const lower = name.toLowerCase();
  const at = chapter.findIndex(
    (r) =>
      r.en.toLowerCase() === lower || r.en.toLowerCase() === `${lower} muscle`,
  );
  if (at < 0) return null;
  const row = chapter[at].id;
  if (muscleRows.has(row)) return { row, muscleRow: row, part: null };
  for (let i = at - 1; i >= 0; i--)
    if (muscleRows.has(chapter[i].id))
      return { row, muscleRow: chapter[i].id, part: slug(name) };
  return null;
}

// Checks the allowlist against itself, the muscle records, the TA2 chapter and the model report. Returns problems.
export function checkAllowlist(
  allow,
  { muscles, reportMeshes, officialRanges, chapter },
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
  const muscleRows = new Set(region.map((m) => m.ta2Id));
  const idOfRow = new Map(region.map((m) => [m.ta2Id, m.id]));
  const listed = new Set();
  const owner = (name, where) => {
    if (!chapter) return null;
    const o = deriveOwner(baseName(name), chapter, muscleRows);
    if (!o) problems.push(`${where}: "${name}" is not a TA2 muscle or head`);
    return o;
  };
  for (const m of allow.muscles) {
    if (!byId.has(m.muscleId))
      problems.push(`muscle ${m.muscleId} is not a record of ${allow.region}`);
    listed.add(m.muscleId);
    for (const o of m.objects) {
      take(o.name, m.muscleId);
      if (!o.name.endsWith(`.${allow.side}`))
        problems.push(`${o.name} is not a mesh of side ${allow.side}`);
      const d = owner(o.name, m.muscleId);
      if (d) {
        if (idOfRow.get(d.muscleRow) !== m.muscleId)
          problems.push(
            `${o.name} is a part of ${idOfRow.get(d.muscleRow)}, not of ${m.muscleId}`,
          );
        if (d.row !== o.ta2Row)
          problems.push(
            `${o.name}: TA2 row ${o.ta2Row}, the table has ${d.row}`,
          );
        if (d.part !== o.part)
          problems.push(
            `${o.name}: part "${o.part}", the name gives "${d.part}"`,
          );
      }
      const expected = reportMeshes?.get(m.muscleId);
      if (expected && !expected.includes(o.name))
        problems.push(
          `${o.name} is not a mesh of ${m.muscleId} in the model report`,
        );
    }
    const kept = m.objects.length;
    const held = (allow.withheld ?? []).filter(
      (w) => w.layer === "muscles" && w.muscleId === m.muscleId,
    ).length;
    const expected = reportMeshes?.get(m.muscleId);
    if (expected && expected.length !== kept + held)
      problems.push(
        `${m.muscleId} lists ${kept + held} meshes (${held} withheld), the model report has ${expected.length}`,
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
  problems.push(...nameOverrideProblems(allow));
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
  for (const w of allow.withheld ?? []) {
    take(w.name, "withheld");
    if (!WITHHELD_REASONS.includes(w.reason))
      problems.push(
        `${w.name}: withheld for "${w.reason}", which is no reason`,
      );
    if (!["muscles", "attachments"].includes(w.layer))
      problems.push(`${w.name}: withheld from layer "${w.layer}"`);
    if (!byId.has(w.muscleId))
      problems.push(`${w.name}: ${w.muscleId} is not a muscle record`);
    if (
      w.reason !== "head-withheld" &&
      !w.source &&
      w.reason !== "no-single-owner" &&
      !GEOMETRY_REASONS.includes(w.reason)
    )
      problems.push(`${w.name}: a withheld object needs a source`);
    // The row, the owner and the part of a withheld object come from its name, as for every exported object.
    if (w.layer === "muscles") {
      const d = owner(w.name, `withheld ${w.muscleId}`);
      if (d) {
        if (idOfRow.get(d.muscleRow) !== w.muscleId)
          problems.push(
            `${w.name} is a part of ${idOfRow.get(d.muscleRow)}, not of ${w.muscleId}`,
          );
        if (d.row !== w.ta2Row)
          problems.push(
            `${w.name}: TA2 row ${w.ta2Row}, the table has ${d.row}`,
          );
        if (d.part !== (w.part ?? null))
          problems.push(
            `${w.name}: part "${w.part ?? null}", the name gives "${d.part}"`,
          );
      }
    } else if (w.layer === "attachments") {
      const p = parseAreaName(w.name);
      if (!p || p.side !== allow.side)
        problems.push(`${w.name} is not an area of side ${allow.side}`);
      // The kind and the index come from the name; a deliberate correction needs a sourced exception.
      if (p && (p.kind !== w.kind || p.index !== (w.index ?? "")))
        problems.push(`${w.name} does not match its kind and index`);
      if (w.kindOverride && !w.kindOverride.source)
        problems.push(`${w.name}: a changed kind needs a source`);
      const d = p ? owner(p.base, `withheld ${w.muscleId}`) : null;
      if (d) {
        if (idOfRow.get(d.muscleRow) !== w.muscleId)
          problems.push(
            `${w.name}: its name belongs to ${idOfRow.get(d.muscleRow)}, the allowlist gives ${w.muscleId}`,
          );
        if (d.part !== (w.part ?? null))
          problems.push(
            `${w.name}: the name gives part "${d.part}", the allowlist "${w.part ?? null}"`,
          );
      }
    }
  }
  for (const a of allow.areas) {
    take(a.name, "areas");
    const p = parseAreaName(a.name);
    if (!p || p.side !== allow.side)
      problems.push(`${a.name} is not an area of side ${allow.side}`);
    else if (p.kind !== a.kind || p.index !== a.index)
      problems.push(`${a.name} does not match its kind and index`);
    if (a.kindOverride && !a.kindOverride.source)
      problems.push(`${a.name}: a changed kind needs a source`);
    if (!partsOf.has(a.muscleId))
      problems.push(`${a.name}: muscle ${a.muscleId} has no mesh`);
    else if (a.part !== null && !partsOf.get(a.muscleId).has(a.part))
      problems.push(`${a.name}: part ${a.part} is not a mesh of ${a.muscleId}`);
    const d = p ? owner(p.base, a.name) : null;
    if (d) {
      if (idOfRow.get(d.muscleRow) !== a.muscleId)
        problems.push(
          `${a.name}: its name belongs to ${idOfRow.get(d.muscleRow)}, the allowlist gives ${a.muscleId}`,
        );
      if (d.part !== a.part)
        problems.push(
          `${a.name}: the name gives part "${d.part}", the allowlist "${a.part}"`,
        );
    }
  }
  for (const p of allow.partsExpected ?? [])
    if (!byId.has(p.muscleId))
      problems.push(`parts expected of ${p.muscleId}, which is not a muscle`);
  return problems;
}

// The bones whose TA2 term is looked up under another name must be in the fixed list above.
export function nameOverrideProblems(allow) {
  const problems = [];
  for (const b of allow.bones)
    if (
      b.ta2Name !== undefined &&
      !NAME_OVERRIDES.some(
        (o) =>
          o.object === b.name && o.ta2Name === b.ta2Name && o.row === b.ta2Row,
      )
    )
      problems.push(
        `${b.name}: the TA2 name "${b.ta2Name}" with row ${b.ta2Row} is not in the list of verified name overrides`,
      );
  return problems;
}

// All object names of an allowlist with the layer each belongs to, sorted by name. Withheld objects are listed
// with `withheld: true`: the build reads them and measures them, and never writes them.
export function allowlistObjects(allow) {
  const rows = [];
  for (const m of allow.muscles)
    for (const o of m.objects) rows.push({ name: o.name, layer: "muscles" });
  for (const b of allow.bones) rows.push({ name: b.name, layer: b.layer });
  for (const a of allow.areas)
    rows.push({ name: a.name, layer: "attachments" });
  for (const w of allow.withheld ?? [])
    rows.push({ name: w.name, layer: w.layer, withheld: true });
  return rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

// ---- attachment sources -------------------------------------------------------------------------------------

// Key of the table of expected attachments: the muscle, or the muscle and its part.
export const ownerKey = (muscleId, part) =>
  part ? `${muscleId}/${part}` : muscleId;

// An area farther than this from its bone (mean, in mm) needs a reviewed exception. A muscle that attaches to a
// membrane or an aponeurosis between bones does not touch a bone.
export const BONE_MEAN_LIMIT_MM = 1.0;
// The nearest vertex of an area must be this near its muscle or head (mm).
export const MUSCLE_MIN_LIMIT_MM = 3.0;

// Does the bone of an area agree with the opened source? Returns a problem or null.
export function attachmentProblem(area, boneTerm, anatomy) {
  const key = ownerKey(area.muscleId, area.part ?? null);
  const row = anatomy.expected[key]?.[area.kind];
  if (!row)
    return `${area.id}: no source says where the ${area.kind} of ${key} is`;
  if (!row.bones.includes(boneTerm))
    return `${area.id}: the ${area.kind} of ${key} lies on "${boneTerm}", the source (${row.source.id} p. ${row.source.page}) says ${row.bones.join(", ")}`;
  return null;
}

// The coverage of a muscle describes its shape in the model and nothing else: complete means every named part is
// present and the far ends reach the bones the opened source names (within REACH_TOLERANCE_MM). It says nothing
// about attachment areas. Partial: a part is withheld, the model has fewer parts, or an end stops short of its
// bone. Missing: no mesh. Returns { coverage, reason }.
export function coverageOf({
  meshes,
  withheld,
  expectedParts,
  foundParts,
  missing,
  stopsShort = false,
}) {
  if (missing) return { coverage: "missing", reason: "no-mesh-in-model" };
  if (withheld > 0) return { coverage: "partial", reason: "part-withheld" };
  if (expectedParts !== undefined && foundParts < expectedParts)
    return { coverage: "partial", reason: "parts-missing-in-model" };
  if (stopsShort)
    return { coverage: "partial", reason: "stops-short-of-insertion" };
  if (meshes === 0) return { coverage: "missing", reason: "no-mesh-in-model" };
  return { coverage: "complete", reason: null };
}

// ---- credits ------------------------------------------------------------------------------------------------

// The notice the BodyParts3D licence page asks users to show, word for word
// (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html, read 2026-12-20).
export const BODYPARTS3D_NOTICE =
  "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International";

export const CREDIT_LINKS = {
  licence: "https://creativecommons.org/licenses/by-sa/4.0/",
  licenceDeed: "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
  bodyparts3dLicence: "https://creativecommons.org/licenses/by/4.0/deed.en",
  bodyparts3d: "https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html",
  zAnatomy: "https://github.com/Z-Anatomy/Models-of-human-anatomy",
};

// What the credits text of each language must hold. `texts` is { en: messages, ru: messages }. Returns problems.
export function creditProblems(texts) {
  const problems = [];
  for (const [lang, t] of Object.entries(texts)) {
    const bad = (m) => problems.push(`credits (${lang}): ${m}`);
    for (const key of [
      "navCredits",
      "creditsTitle",
      "creditsIntro",
      "creditsConditions",
      "creditsSourcesTitle",
      "creditsZAnatomy",
      "creditsZAnatomyLink",
      "creditsBodyPartsLicenceLink",
      "creditsAuthors",
      "creditsBodyParts",
      "creditsNotice",
      "creditsLicenceTitle",
      "creditsLicence",
      "creditsChangesTitle",
      "creditsDownloadsTitle",
      "creditsDownloadsIntro",
      "creditsManifest",
      "creditsSizeUnit",
    ])
      if (typeof t[key] !== "string" || t[key].trim() === "")
        bad(`${key} is missing`);
    if (
      !Array.isArray(t.creditsChanges) ||
      t.creditsChanges.length < 4 ||
      !t.creditsChanges.every((x) => typeof x === "string" && x.trim() !== "")
    )
      bad("creditsChanges must list what was changed, with no empty entry");
    // The intro must not give half of the licence conditions: it says the files can be reused under the licence
    // and leaves the conditions to the licence page.
    if (!String(t.creditsIntro).includes("CC BY-SA 4.0"))
      bad("the intro does not name CC BY-SA 4.0");
    if (
      /\b(may|can) (copy|change|modify|share)\b|можно (копировать|изменять|передавать)/i.test(
        String(t.creditsIntro),
      )
    )
      bad("the intro lists some licence conditions and not all of them");
    if (t.creditsNotice !== BODYPARTS3D_NOTICE)
      bad(
        "the BodyParts3D notice is not the wording its licence page asks for",
      );
    for (const name of ["Kousaku Okubo", "Gauthier Kervyn"])
      if (!String(t.creditsAuthors).includes(name)) bad(`no author ${name}`);
    if (!String(t.creditsZAnatomy).includes("Z-Anatomy")) bad("no Z-Anatomy");
    if (!String(t.creditsLicence).includes("CC BY-SA 4.0"))
      bad("no CC BY-SA 4.0 in the licence text");
    if (!String(t.creditsBodyParts).includes("BodyParts3D"))
      bad("no BodyParts3D");
  }
  return problems;
}
