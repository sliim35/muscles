// Checks the committed model files against their manifest. No Blender and no source model: only what is in
// public/models/. `pnpm check:models` runs it, and the unit tests run it on bad examples.
// The rules are written down in docs/specs/6-arm-export.md ("the checks of pnpm verify").
import { createHash } from "node:crypto";
import {
  BUDGET,
  boneId,
  denyHits,
  ID_PATTERN,
  inRanges,
  LAYERS,
  LICENCE,
  muscleMeshId,
  STATES,
  sideProblem,
  slug,
} from "./model-export.mjs";
import { readGlb } from "./model-gltf.mjs";

const FILE_NAME = /^([a-z-]+)\.([lrm])\.([a-z]+)\.([0-9a-f]{12})\.glb$/;
const BOUNDS_TOLERANCE_M = 2e-5;
const AREA_ID = /-(o|e)\d*$/;

// io: { read(name) -> Uint8Array|null, list() -> names of .glb files, credits: text|null }
// records: the muscle records. officialRanges: the rows of the official TA2 Part 2.
export async function checkModels(
  manifest,
  io,
  { muscles, officialRanges },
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
    "exclusions",
  ])
    if (manifest[key] === undefined) bad(`the manifest has no ${key}`);
  if (problems.length) return problems;
  const text = JSON.stringify(manifest);
  if (/\/Users\/|\/home\/|[A-Za-z]:\\\\|\/private\/|\/tmp\//.test(text))
    bad("the manifest has the path of a computer in it");

  // ---- the files
  const listed = new Set();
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

  // ---- the meshes
  const records = new Map(
    muscles.filter((m) => m.region === manifest.region).map((m) => [m.id, m]),
  );
  const ids = new Set();
  const byId = new Map(manifest.meshes.map((m) => [m.id, m]));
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
    if (m.licence !== LICENCE)
      bad(`${at}: the licence is "${m.licence}", not ${LICENCE}`);
    if (!STATES.includes(m.state))
      bad(`${at}: the state "${m.state}" is not one of ${STATES.join(", ")}`);
    if (!/^z-anatomy@[0-9a-f]{8}$/.test(m.source ?? ""))
      bad(`${at}: the source "${m.source}" is not z-anatomy@<commit>`);
    if (m.node !== m.id) bad(`${at}: the node name differs from the ID`);
    const file = manifest.files[m.file];
    if (!file) bad(`${at}: file ${m.file} does not exist`);
    else if (file.layer !== m.layer)
      bad(`${at}: it is in the file of layer ${file.layer}, not ${m.layer}`);
    if (!LAYERS[m.layer]) bad(`${at}: the layer ${m.layer} is unknown`);
    if (m.maxDeviationMm > m.limitMm)
      bad(
        `${at}: it deviates ${m.maxDeviationMm} mm, above its limit ${m.limitMm} mm`,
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
      else if (rec.ta2Id !== m.ta2Id)
        bad(`${at}: TA2 ID ${m.ta2Id}, the record has ${rec.ta2Id}`);
      if (
        m.muscleId &&
        m.id !== muscleMeshId(m.muscleId, m.side, m.part ?? null)
      )
        bad(`${at}: the ID does not follow from the muscle, side and part`);
      if (typeof m.tendonTriangles !== "number")
        bad(`${at}: no count of tendon triangles`);
    } else if (m.layer === "attachments") {
      const rec = records.get(m.muscleId);
      if (!rec)
        bad(
          `${at}: ${m.muscleId} is not a muscle record of ${manifest.region}`,
        );
      else if (rec.ta2Id !== m.ta2Id)
        bad(`${at}: TA2 ID ${m.ta2Id}, the record has ${rec.ta2Id}`);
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
      if (
        m.repair !== undefined &&
        (m.repair !== "mirrored-from-right" || m.state !== "reconstructed")
      )
        bad(
          `${at}: a repaired area must say mirrored-from-right and be reconstructed`,
        );
      if (m.state === "reconstructed" && m.repair === undefined)
        bad(`${at}: reconstructed with no repair`);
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

  // ---- the exclusions
  const ex = manifest.exclusions;
  for (const [field, list] of [
    ["material", ex.materialsSeen ?? []],
    ["collection", ex.collectionsSeen ?? []],
  ])
    for (const value of list)
      for (const hit of denyHits({
        [field === "material" ? "materials" : "collections"]: [value],
      }))
        bad(
          `excluded part (${hit.group}): ${hit.field} "${hit.value}" is recorded for an exported object`,
        );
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
    if (JSON.stringify(own) !== JSON.stringify([...m.meshes].sort()))
      bad(`${m.id}: its list of meshes differs from the meshes that name it`);
    if (m.state === "from-model" && m.meshes.length === 0)
      bad(`${m.id}: from-model with no mesh`);
    if (m.state === "missing" && (m.meshes.length || !m.reason))
      bad(`${m.id}: missing, but it has a mesh or no reason`);
    if (!["from-model", "missing"].includes(m.state))
      bad(`${m.id}: the state "${m.state}" is not from-model or missing`);
  }
  for (const id of records.keys())
    if (!seenMuscle.has(id))
      bad(
        `${id}: a muscle of ${manifest.region} that the manifest does not list`,
      );
  for (const m of manifest.meshes)
    if (m.layer === "muscles" && !seenMuscle.has(m.muscleId))
      bad(`${m.id}: its muscle is not listed`);

  // ---- credits
  if (!io.credits) bad("CREDITS.md is missing");
  else {
    for (const word of [
      "CC BY-SA 4.0",
      "BodyParts3D",
      "Z-Anatomy",
      manifest.source?.commit ?? "commit",
    ])
      if (!io.credits.includes(word))
        bad(`CREDITS.md does not mention ${word}`);
  }

  // ---- what is inside the files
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
    const expected = manifest.meshes.filter(
      (m) => m.file === manifest.files.indexOf(f),
    );
    const nodes = new Map(glb.nodes.map((n) => [n.name, n]));
    if (glb.nodes.length !== nodes.size)
      bad(`${f.path}: two nodes have the same name`);
    if (nodes.size !== f.nodes || expected.length !== f.nodes)
      bad(
        `${f.path}: ${nodes.size} nodes, ${expected.length} meshes in the manifest, ${f.nodes} in its file entry`,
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
    for (const m of expected) {
      const n = nodes.get(m.id);
      if (!n) {
        bad(`${m.id}: in the manifest and not in ${f.path}`);
        continue;
      }
      nodes.delete(m.id);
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
  return problems;
}
