// Checks the committed model files against their manifest. No Blender and no source model: only what is in
// public/models/. `pnpm check:models` runs it, and the unit tests run it on bad examples.
// The rules are written down in docs/specs/6-arm-export.md ("the checks of pnpm verify").
import { createHash } from "node:crypto";
import {
  areaId,
  areaKind,
  attachmentProblem,
  BONE_MEAN_LIMIT_MM,
  BUDGET,
  baseName,
  boneId,
  COVERAGE,
  COVERAGE_REASONS,
  coverageOf,
  creditProblems,
  DENY,
  denyHits,
  ID_PATTERN,
  inRanges,
  LAYERS,
  LICENCE,
  MUSCLE_MIN_LIMIT_MM,
  muscleMeshId,
  REGION,
  SOURCE,
  STATES,
  sideProblem,
  slug,
  WITHHELD_REASONS,
} from "./model-export.mjs";
import { buildTree, surfaceDistance } from "./model-geometry.mjs";
import { readGlb } from "./model-gltf.mjs";

const FILE_NAME = /^([a-z-]+)\.([lrm])\.([a-z]+)\.([0-9a-f]{12})\.glb$/;
const BOUNDS_TOLERANCE_M = 2e-5;
const AREA_ID = /-(o|e)\d*$/;

const finite = (x) => typeof x === "number" && Number.isFinite(x);
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// What the allowlist says every mesh must be, keyed by ID. This is the reference the manifest is held to: the
// allowlist is itself checked against the model report, the TA2 table and the names (checkAllowlist).
export function expectedMeshes(allow, musclesById) {
  const rows = new Map();
  const put = (id, row) => {
    if (rows.has(id)) throw new Error(`the allowlist gives the ID ${id} twice`);
    rows.set(id, row);
  };
  for (const m of allow.muscles)
    for (const o of m.objects)
      put(muscleMeshId(m.muscleId, allow.side, o.part), {
        layer: "muscles",
        side: allow.side,
        originalName: o.name,
        ta2Id: o.ta2Row,
        ta2Exact: true,
        muscleId: m.muscleId,
        muscleTa2Id: musclesById.get(m.muscleId)?.ta2Id,
        part: o.part,
      });
  for (const b of allow.bones)
    put(boneId(b.ta2Row, b.ta2Exact, b.side, b.slug), {
      layer: b.layer,
      side: b.side,
      originalName: b.name,
      ta2Id: b.ta2Row,
      ta2Exact: b.ta2Exact,
      ta2Term: b.ta2Term,
    });
  for (const a of allow.areas) {
    const kind = areaKind(a);
    const owner =
      a.part === null
        ? musclesById.get(a.muscleId)?.ta2Id
        : allow.muscles
            .find((m) => m.muscleId === a.muscleId)
            ?.objects.find((o) => o.part === a.part)?.ta2Row;
    put(areaId(a.muscleId, allow.side, a.part, kind, a.index), {
      layer: "attachments",
      side: allow.side,
      originalName: a.name,
      ta2Id: owner,
      ta2Exact: false,
      muscleId: a.muscleId,
      muscleTa2Id: musclesById.get(a.muscleId)?.ta2Id,
      part: a.part,
      kind: kind === "o" ? "origin" : "end",
      ...(a.repair ? { repair: "mirrored-from-right" } : {}),
    });
  }
  return rows;
}

// io: { read(name) -> Uint8Array|null, list() -> every file name in the folder }
// ctx: { muscles, officialRanges, chapter, allowlist, anatomy, credits }
//   muscles: the muscle records. officialRanges: the rows of the official TA2 Part 2. chapter: the TA2 muscle
//   chapter. allowlist and anatomy: scripts/model-export/*.json. credits: { en, ru } messages.
export async function checkModels(
  manifest,
  io,
  { muscles, officialRanges, allowlist, anatomy, credits },
  { content = true } = {},
) {
  const problems = [];
  const bad = (msg) => problems.push(msg);

  // ---- the manifest itself
  if (manifest.schema !== 1) bad("the manifest schema is not 1");
  for (const key of [
    "generator",
    "source",
    "coordinates",
    "files",
    "muscles",
    "meshes",
    "withheld",
    "exclusions",
    "anatomySources",
  ])
    if (manifest[key] === undefined) bad(`the manifest has no ${key}`);
  if (problems.length) return problems;
  const text = JSON.stringify(manifest);
  if (/\/Users\/|\/home\/|[A-Za-z]:\\|\/private\/|\/tmp\//.test(text))
    bad("the manifest has the path of a computer in it");
  if (manifest.region !== allowlist.region || manifest.region !== REGION)
    bad(`the manifest region is "${manifest.region}", not ${REGION}`);
  if (manifest.side !== allowlist.side)
    bad(`the manifest side is "${manifest.side}", not ${allowlist.side}`);

  // ---- where the model comes from: the approved pin and licence, nothing else
  for (const key of [
    "name",
    "repository",
    "commit",
    "zipSha256",
    "blendSha256",
    "licence",
  ])
    if (manifest.source[key] !== SOURCE[key])
      bad(
        `the source ${key} is ${JSON.stringify(manifest.source[key])}, the approved pin has ${JSON.stringify(SOURCE[key])}`,
      );
  const sourceTag = `z-anatomy@${SOURCE.commit.slice(0, 8)}`;
  for (const [id, want] of Object.entries(anatomy.sources)) {
    const got = manifest.anatomySources[id];
    if (
      !got ||
      got.title !== want.title ||
      got.url !== want.url ||
      got.licence !== want.licence ||
      got.sha256 !== want.sha256
    )
      bad(`the manifest does not describe the anatomy source ${id} as it is`);
  }
  const knownSource = (src) =>
    src && anatomy.sources[src.id] && typeof src.quote === "string" && src.page;

  // ---- the files
  const listed = new Set(["manifest.json"]);
  const layersSeen = new Set();
  for (const [i, f] of manifest.files.entries()) {
    const m = FILE_NAME.exec(f.path);
    if (!m) {
      bad(`file ${i}: "${f.path}" is not <region>.<side>.<layer>.<hash>.glb`);
      continue;
    }
    if (m[1] !== manifest.region || m[2] !== manifest.side)
      bad(
        `${f.path}: the region or side in the name differs from the manifest`,
      );
    if (f.region !== manifest.region || f.side !== manifest.side)
      bad(`${f.path}: its file record has another region or side`);
    if (m[3] !== f.layer)
      bad(`${f.path}: the layer in the name differs from the manifest`);
    if (!LAYERS[f.layer]) bad(`${f.path}: layer ${f.layer} is unknown`);
    if (layersSeen.has(f.layer)) bad(`two files for the layer ${f.layer}`);
    layersSeen.add(f.layer);
    listed.add(f.path);
    const bytes = io.read(f.path);
    if (!bytes) {
      bad(`${f.path} is in the manifest and not on disk`);
      continue;
    }
    const sha = createHash("sha256").update(bytes).digest("hex");
    if (sha !== f.sha256)
      bad(`${f.path}: the SHA-256 differs from the manifest`);
    if (!sha.startsWith(m[4]))
      bad(
        `${f.path}: the hash in the name is not the start of the SHA-256 of the content`,
      );
    if (bytes.length !== f.bytes)
      bad(
        `${f.path}: ${bytes.length} bytes on disk, ${f.bytes} in the manifest`,
      );
  }
  // Every file of the folder, whatever its name or type, is listed or reported. Nothing is deleted here.
  for (const name of io.list())
    if (!listed.has(name)) bad(`${name} is on disk and not in the manifest`);
  for (const layer of Object.keys(LAYERS))
    if (!layersSeen.has(layer)) bad(`no file for the layer ${layer}`);

  const size = (pred) =>
    manifest.files.filter(pred).reduce((s, f) => s + f.bytes, 0);
  if (size((f) => f.layer !== "attachments") > BUDGET.firstView)
    bad(
      `the first view (muscles, bones, context) is ${size((f) => f.layer !== "attachments")} bytes, above ${BUDGET.firstView}`,
    );
  if (size((f) => f.layer === "attachments") > BUDGET.attachments)
    bad(
      `the attachments are ${size((f) => f.layer === "attachments")} bytes, above ${BUDGET.attachments}`,
    );

  // ---- the meshes against the allowlist
  const records = new Map(
    muscles.filter((m) => m.region === manifest.region).map((m) => [m.id, m]),
  );
  const expected = expectedMeshes(allowlist, records);
  const ids = new Set();
  const byId = new Map(manifest.meshes.map((m) => [m.id, m]));
  for (const id of expected.keys())
    if (!byId.has(id)) bad(`${id}: in the allowlist and not in the manifest`);
  for (const m of manifest.meshes) {
    const at = m.id ?? "(a mesh with no id)";
    if (ids.has(m.id)) bad(`${at}: the ID is used twice`);
    ids.add(m.id);
    if (typeof m.id !== "string" || !ID_PATTERN.test(m.id))
      bad(`${at}: not a valid ID`);
    for (const key of [
      "layer",
      "region",
      "side",
      "source",
      "licence",
      "state",
      "originalName",
      "node",
    ])
      if (typeof m[key] !== "string" || m[key] === "") bad(`${at}: no ${key}`);
    if (!Number.isInteger(m.ta2Id)) bad(`${at}: no TA2 ID`);
    if (m.region !== manifest.region)
      bad(`${at}: region "${m.region}", the manifest has ${manifest.region}`);
    if (m.licence !== LICENCE)
      bad(`${at}: the licence is "${m.licence}", not ${LICENCE}`);
    if (!STATES.includes(m.state))
      bad(`${at}: the state "${m.state}" is not one of ${STATES.join(", ")}`);
    if (m.source !== sourceTag)
      bad(`${at}: the source "${m.source}" is not ${sourceTag}`);
    if (m.node !== m.id) bad(`${at}: the node name differs from the ID`);
    const want = expected.get(m.id);
    if (!want) bad(`${at}: not in the allowlist`);
    else
      for (const [key, value] of Object.entries(want))
        if (!sameJson(m[key], value))
          bad(
            `${at}: ${key} is ${JSON.stringify(m[key])}, the allowlist gives ${JSON.stringify(value)}`,
          );
    const file = manifest.files[m.file];
    if (!file) bad(`${at}: file ${m.file} does not exist`);
    else if (file.layer !== m.layer)
      bad(`${at}: it is in the file of layer ${file.layer}, not ${m.layer}`);
    if (!LAYERS[m.layer]) bad(`${at}: the layer ${m.layer} is unknown`);
    for (const key of ["limitMm", "maxDeviationMm", "triangles"])
      if (!finite(m[key])) bad(`${at}: ${key} is missing or not a number`);
    if (m.maxDeviationMm > m.limitMm)
      bad(
        `${at}: it deviates ${m.maxDeviationMm} mm, above its limit ${m.limitMm} mm`,
      );
    if (LAYERS[m.layer] && m.limitMm > LAYERS[m.layer].limitMm.max)
      bad(
        `${at}: its limit ${m.limitMm} mm is above the ${LAYERS[m.layer].limitMm.max} mm of its layer`,
      );
    if (m.bounds?.min?.length !== 3 || m.bounds?.max?.length !== 3)
      bad(`${at}: no bounds`);
    else {
      const p = sideProblem(m.side, m.bounds);
      if (p) bad(`${at}: ${p}`);
    }
    for (const hit of denyHits({ name: m.originalName }))
      bad(`${at}: excluded part (${hit.group}): ${hit.field} "${hit.value}"`);
    if (m.layer === "muscles") {
      const rec = records.get(m.muscleId);
      if (!rec)
        bad(
          `${at}: ${m.muscleId} is not a muscle record of ${manifest.region}`,
        );
      else if (rec.ta2Id !== m.muscleTa2Id)
        bad(
          `${at}: muscle TA2 ID ${m.muscleTa2Id}, the record has ${rec.ta2Id}`,
        );
      if (
        m.muscleId &&
        m.id !== muscleMeshId(m.muscleId, m.side, m.part ?? null)
      )
        bad(`${at}: the ID does not follow from the muscle, side and part`);
      if (typeof m.tendonTriangles !== "number")
        bad(`${at}: no count of tendon triangles`);
      if (!Number.isInteger(m.components))
        bad(`${at}: no count of connected parts`);
    } else if (m.layer === "attachments") {
      const rec = records.get(m.muscleId);
      if (!rec)
        bad(
          `${at}: ${m.muscleId} is not a muscle record of ${manifest.region}`,
        );
      else if (rec.ta2Id !== m.muscleTa2Id)
        bad(
          `${at}: muscle TA2 ID ${m.muscleTa2Id}, the record has ${rec.ta2Id}`,
        );
      if (
        !AREA_ID.test(m.id) ||
        (m.muscleId &&
          !m.id.startsWith(muscleMeshId(m.muscleId, m.side, m.part ?? null)))
      )
        bad(
          `${at}: the ID does not follow from the muscle, side, part and kind`,
        );
      if (!["origin", "end"].includes(m.kind))
        bad(`${at}: kind is "${m.kind}"`);
      else if (m.id.match(AREA_ID)?.[1] !== m.kind[0])
        bad(
          `${at}: the ID says ${m.id.match(AREA_ID)?.[1]} and the kind is ${m.kind}`,
        );
      const bone = byId.get(m.bone);
      if (bone?.layer !== "bones")
        bad(`${at}: the bone "${m.bone}" is not a mesh of the bones layer`);
      else {
        const problem = attachmentProblem(m, bone.ta2Term, anatomy);
        if (problem) bad(problem);
      }
      if (!finite(m.boneMeanMm) || !finite(m.muscleMinMm))
        bad(`${at}: no distances to its bone and its muscle`);
      else {
        if (m.muscleMinMm > MUSCLE_MIN_LIMIT_MM)
          bad(
            `${at}: it lies ${m.muscleMinMm} mm from its muscle, above ${MUSCLE_MIN_LIMIT_MM} mm`,
          );
        if (m.boneMeanMm > BONE_MEAN_LIMIT_MM) {
          const ex = anatomy.exceptions.find((x) => x.id === m.id);
          if (!ex || m.boneMeanMm > ex.maxBoneMeanMm || !knownSource(ex.source))
            bad(
              `${at}: it lies ${m.boneMeanMm} mm from its bone on average with no reviewed exception`,
            );
        }
      }
      if (
        m.repair !== undefined &&
        (m.repair !== "mirrored-from-right" || m.state !== "reconstructed")
      )
        bad(
          `${at}: a repaired area must say mirrored-from-right and be reconstructed`,
        );
      if (m.state === "reconstructed" && m.repair === undefined)
        bad(`${at}: reconstructed with no repair`);
      if (m.correction) {
        const c = m.correction;
        if (c.to !== m.kind || c.from === c.to || !knownSource(c.source))
          bad(
            `${at}: its correction does not end at its kind or has no source`,
          );
      }
      if (m.kindConflict && m.kindConflict === m.kind)
        bad(`${at}: kindConflict equals its kind`);
    } else if (m.layer === "bones" || m.layer === "context") {
      if (!inRanges(m.ta2Id, officialRanges))
        bad(`${at}: TA2 row ${m.ta2Id} is not a row of the official Part 2`);
      if (typeof m.ta2Term !== "string") bad(`${at}: no TA2 term`);
      if (typeof m.ta2Exact !== "boolean") bad(`${at}: no ta2Exact`);
      else if (
        m.id !==
        (m.ta2Exact
          ? boneId(m.ta2Id, true, m.side)
          : boneId(
              m.ta2Id,
              false,
              m.side,
              slug(m.originalName.replace(/\.[lr]$/, "")),
            ))
      )
        bad(`${at}: the ID does not follow from the TA2 row, side and name`);
      if (m.layer === "bones" && typeof m.cartilageTriangles !== "number")
        bad(`${at}: no count of cartilage triangles`);
    }
  }
  const exportedNames = new Set(manifest.meshes.map((m) => m.originalName));

  // ---- what is withheld
  const heldNames = new Set();
  for (const w of manifest.withheld) {
    const at = w.name ?? "(a withheld object)";
    if (heldNames.has(w.name)) bad(`${at}: withheld twice`);
    heldNames.add(w.name);
    if (exportedNames.has(w.name)) bad(`${at}: withheld and exported`);
    if (!WITHHELD_REASONS.includes(w.reason))
      bad(`${at}: the reason "${w.reason}" is not a reason code`);
    if (w.source && !knownSource(w.source))
      bad(`${at}: its source is not a source of the table`);
    if (!w.source && w.reason !== "head-withheld")
      bad(`${at}: withheld with no source`);
    if (!records.has(w.muscleId)) bad(`${at}: ${w.muscleId} is not a muscle`);
    for (const hit of denyHits({ name: w.name }))
      bad(`${at}: excluded part (${hit.group}) in the withheld list`);
  }
  const wantHeld = (allowlist.withheld ?? []).map((w) => w.name).sort();
  if (!sameJson([...heldNames].sort(), wantHeld))
    bad("the withheld list differs from the allowlist");
  for (const w of allowlist.withheld ?? []) {
    const got = manifest.withheld.find((x) => x.name === w.name);
    if (
      got &&
      (got.reason !== w.reason ||
        got.muscleId !== w.muscleId ||
        got.layer !== w.layer)
    )
      bad(`${w.name}: the manifest says something else than the allowlist`);
  }

  // ---- the exclusions
  const ex = manifest.exclusions;
  if (
    !sameJson(
      ex.rules,
      DENY.map((r) => ({
        group: r.group,
        pattern: r.pattern.source,
        flags: r.pattern.flags,
      })),
    )
  )
    bad("the exclusion rules are not the rules of the build");
  const objectsNeeded = manifest.meshes.length + manifest.withheld.length;
  if (!Number.isInteger(ex.objectsChecked) || ex.objectsChecked < objectsNeeded)
    bad(
      `the build checked ${ex.objectsChecked} objects, fewer than the ${objectsNeeded} it handled`,
    );
  for (const [field, list] of [
    ["material", ex.materialsSeen],
    ["collection", ex.collectionsSeen],
  ]) {
    if (!Array.isArray(list) || list.length === 0)
      bad(`the exclusion evidence has no ${field}s seen`);
    for (const value of list ?? [])
      for (const hit of denyHits({
        [field === "material" ? "materials" : "collections"]: [value],
      }))
        bad(
          `excluded part (${hit.group}): ${hit.field} "${hit.value}" is recorded for an exported object`,
        );
  }
  for (const layer of Object.values(LAYERS))
    if (!(ex.collectionsSeen ?? []).includes(layer.collection))
      bad(`the collection "${layer.collection}" is not in the evidence`);
  if (ex.hits !== 0) bad("the manifest records deny hits");

  // ---- the muscles
  const seenMuscle = new Set();
  for (const m of manifest.muscles) {
    if (seenMuscle.has(m.id)) bad(`${m.id}: listed twice`);
    seenMuscle.add(m.id);
    const rec = records.get(m.id);
    if (!rec) {
      bad(`${m.id}: not a muscle record of ${manifest.region}`);
      continue;
    }
    if (rec.ta2Id !== m.ta2Id)
      bad(`${m.id}: TA2 ID ${m.ta2Id}, the record has ${rec.ta2Id}`);
    const own = manifest.meshes
      .filter((x) => x.layer === "muscles" && x.muscleId === m.id)
      .map((x) => x.id)
      .sort();
    if (!sameJson(own, [...m.meshes].sort()))
      bad(`${m.id}: its list of meshes differs from the meshes that name it`);
    // The attachment list, both ways: every area that names the muscle is listed, and nothing else is.
    const areas = manifest.meshes
      .filter((x) => x.layer === "attachments" && x.muscleId === m.id)
      .map((x) => x.id)
      .sort();
    if (!sameJson(areas, [...(m.attachments ?? [])].sort()))
      bad(
        `${m.id}: its list of attachments differs from the areas that name it`,
      );
    if (m.state === "from-model" && m.meshes.length === 0)
      bad(`${m.id}: from-model with no mesh`);
    if (m.state === "missing" && (m.meshes.length || !m.reason))
      bad(`${m.id}: missing, but it has a mesh or no reason`);
    if (!["from-model", "missing"].includes(m.state))
      bad(`${m.id}: the state "${m.state}" is not from-model or missing`);
    if (!COVERAGE.includes(m.coverage))
      bad(`${m.id}: coverage "${m.coverage}" is not ${COVERAGE.join(", ")}`);
    if (
      m.coverageReason !== null &&
      !COVERAGE_REASONS.includes(m.coverageReason)
    )
      bad(`${m.id}: coverage reason "${m.coverageReason}" is not a code`);
    const parts = (allowlist.partsExpected ?? []).find(
      (p) => p.muscleId === m.id,
    );
    const found = manifest.meshes
      .filter((x) => x.layer === "muscles" && x.muscleId === m.id)
      .reduce((n, x) => n + (x.components ?? 0), 0);
    const want = coverageOf({
      meshes: own.length,
      withheld: manifest.withheld.filter(
        (w) => w.layer === "muscles" && w.muscleId === m.id,
      ).length,
      expectedParts: parts?.count,
      foundParts: found,
      missing: m.state === "missing",
    });
    if (m.coverage !== want.coverage || m.coverageReason !== want.reason)
      bad(
        `${m.id}: coverage ${m.coverage}/${m.coverageReason}, the meshes give ${want.coverage}/${want.reason}`,
      );
    if (parts && (m.partsExpected !== parts.count || m.partsFound !== found))
      bad(
        `${m.id}: its parts (${m.partsFound} of ${m.partsExpected}) are wrong`,
      );
  }
  for (const id of records.keys())
    if (!seenMuscle.has(id))
      bad(
        `${id}: a muscle of ${manifest.region} that the manifest does not list`,
      );
  for (const m of manifest.meshes)
    if (
      ["muscles", "attachments"].includes(m.layer) &&
      !seenMuscle.has(m.muscleId)
    )
      bad(`${m.id}: its muscle is not listed`);

  // ---- credits
  for (const p of creditProblems(credits)) bad(p);

  // ---- what is inside the files
  const boneTrees = new Map();
  const decoded = new Map();
  for (const f of content ? manifest.files : []) {
    const bytes = io.read(f.path);
    if (!bytes) continue;
    let glb;
    try {
      glb = await readGlb(bytes);
    } catch (e) {
      bad(`${f.path}: cannot be read (${e.message})`);
      continue;
    }
    const expectedHere = manifest.meshes.filter(
      (m) => m.file === manifest.files.indexOf(f),
    );
    const nodes = new Map(glb.nodes.map((n) => [n.name, n]));
    if (glb.nodes.length !== nodes.size)
      bad(`${f.path}: two nodes have the same name`);
    if (nodes.size !== f.nodes || expectedHere.length !== f.nodes)
      bad(
        `${f.path}: ${nodes.size} nodes, ${expectedHere.length} meshes in the manifest, ${f.nodes} in its file entry`,
      );
    // One scene node, one glTF mesh and one manifest entry for each object, and no geometry that nothing names.
    if (glb.nodeCount !== glb.nodes.length)
      bad(`${f.path}: it has nodes without a mesh`);
    if (glb.meshNames.length !== glb.nodes.length)
      bad(
        `${f.path}: ${glb.meshNames.length} meshes for ${glb.nodes.length} nodes`,
      );
    for (const n of glb.nodes) {
      if (n.meshName !== n.name)
        bad(`${n.name}: its glTF mesh is called "${n.meshName}"`);
      for (const hit of denyHits({ name: n.meshName }))
        bad(`${n.name}: excluded part (${hit.group}) as glTF mesh name`);
      for (const hit of denyHits({ name: n.name }))
        bad(`${n.name}: excluded part (${hit.group}) as node name`);
    }
    const accessors = glb.nodes.reduce(
      (n, x) => n + 3 + Object.keys(x.attributes).length,
      0,
    );
    if (glb.accessorCount !== accessors)
      bad(
        `${f.path}: ${glb.accessorCount} accessors, ${accessors} are used by meshes`,
      );
    if (glb.textures) bad(`${f.path}: it has textures`);
    if (glb.scenes !== 1) bad(`${f.path}: it has ${glb.scenes} scenes`);
    if (
      glb.materials.length !== 1 ||
      glb.materials[0] !== LAYERS[f.layer]?.material.name
    )
      bad(
        `${f.path}: it must have one material, ${LAYERS[f.layer]?.material.name}`,
      );
    if (!glb.extensionsUsed.includes("EXT_meshopt_compression"))
      bad(`${f.path}: it is not meshopt compressed`);
    let triangles = 0;
    for (const m of expectedHere) {
      const n = nodes.get(m.id);
      if (!n) {
        bad(`${m.id}: in the manifest and not in ${f.path}`);
        continue;
      }
      nodes.delete(m.id);
      decoded.set(m.id, n);
      const tris = n.tri.length / 3;
      triangles += tris;
      if (tris !== m.triangles)
        bad(
          `${m.id}: ${tris} triangles in the file, ${m.triangles} in the manifest`,
        );
      if (n.primitives !== 1) bad(`${m.id}: ${n.primitives} primitives`);
      const vertices = n.pos.length / 3;
      if (n.normalCount !== vertices)
        bad(`${m.id}: normals and positions differ in count`);
      if (n.tri.some((i) => i >= vertices))
        bad(`${m.id}: a triangle uses a vertex that does not exist`);
      const box = {
        min: [Infinity, Infinity, Infinity],
        max: [-Infinity, -Infinity, -Infinity],
      };
      for (let i = 0; i < n.pos.length; i += 3)
        for (let k = 0; k < 3; k++) {
          box.min[k] = Math.min(box.min[k], n.pos[i + k]);
          box.max[k] = Math.max(box.max[k], n.pos[i + k]);
        }
      if (
        m.bounds &&
        [...box.min, ...box.max].some(
          (v, i) =>
            Math.abs(v - [...m.bounds.min, ...m.bounds.max][i]) >
            BOUNDS_TOLERANCE_M,
        )
      )
        bad(`${m.id}: the bounds of the file differ from the manifest`);
      const x = n.extras ?? {};
      for (const [key, want] of [
        ["id", m.id],
        ["side", m.side],
        ["layer", m.layer],
        ["state", m.state],
        ["originalName", m.originalName],
        ["ta2Id", m.ta2Id],
        ["muscleId", m.muscleId],
        ["kind", m.kind],
      ])
        if (want !== undefined && x[key] !== want)
          bad(
            `${m.id}: extras.${key} is ${JSON.stringify(x[key])}, the manifest has ${JSON.stringify(want)}`,
          );
      for (const hit of denyHits({ name: x.originalName }))
        bad(`${m.id}: excluded part (${hit.group}) in the file: ${hit.value}`);
      const attr = LAYERS[m.layer].attribute;
      if (attr) {
        const values = n.attributes[attr];
        if (!values) bad(`${m.id}: no ${attr}`);
        else {
          let flagged = 0;
          let mixed = 0;
          for (let t = 0; t < n.tri.length; t += 3) {
            const a = values[n.tri[t]];
            if (a !== values[n.tri[t + 1]] || a !== values[n.tri[t + 2]])
              mixed++;
            if (a) flagged++;
          }
          if (mixed)
            bad(
              `${m.id}: ${mixed} triangles have mixed ${attr} values, so the border is not clean`,
            );
          const key = LAYERS[m.layer].countKey;
          if (m[key] !== flagged)
            bad(
              `${m.id}: ${flagged} ${key} in the file, ${m[key]} in the manifest`,
            );
        }
      } else if (Object.keys(n.attributes).length)
        bad(`${m.id}: it has attributes the layer does not define`);
    }
    for (const left of nodes.keys())
      bad(`${left}: in ${f.path} and not in the manifest`);
    if (triangles !== f.triangles)
      bad(
        `${f.path}: ${triangles} triangles, ${f.triangles} in its file entry`,
      );
  }

  // ---- the bone of every area, found again from the decoded shapes
  if (content) {
    for (const m of manifest.meshes.filter((x) => x.layer === "bones"))
      if (decoded.has(m.id))
        boneTrees.set(
          m.id,
          buildTree(decoded.get(m.id).pos, decoded.get(m.id).tri),
        );
    for (const m of manifest.meshes.filter((x) => x.layer === "attachments")) {
      const area = decoded.get(m.id);
      if (!area || boneTrees.size === 0) continue;
      let best = null;
      for (const [id, tree] of boneTrees) {
        const d = surfaceDistance(area.pos, area.tri, tree).meanMm;
        if (!best || d < best.d) best = { id, d };
      }
      if (best.id !== m.bone)
        bad(`${m.id}: it lies on ${best.id}, the manifest says ${m.bone}`);
      // The mean over the vertices of a simplified area differs a little from the mean over the source vertices.
      else if (best.d > m.boneMeanMm + 1)
        bad(
          `${m.id}: it lies ${best.d.toFixed(2)} mm from its bone, the manifest says ${m.boneMeanMm}`,
        );
    }
  }
  return problems;
}
