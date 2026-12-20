// The shape of the manifest and of the anatomy table, checked in one place: types, finite and ordered numbers,
// no negative distances, evidence present, no empty texts. `check:models` runs this before anything else, so a
// later check can rely on the types.

import { PIECE_LIMITS, REACH_TOLERANCE_MM } from "./model-attach.mjs";
import {
  AREA_REVIEW,
  COVERAGE,
  COVERAGE_REASONS,
  GEOMETRY_REASONS,
  LAYERS,
  WITHHELD_REASONS,
} from "./model-export.mjs";

const isStr = (x) => typeof x === "string" && x.trim() !== "";
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const isNonNeg = (x) => isNum(x) && x >= 0;
const isInt = (x) => Number.isInteger(x);
const isPosInt = (x) => isInt(x) && x > 0;
const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isStrList = (x) => Array.isArray(x) && x.every(isStr);
const isSource = (s) =>
  isObj(s) && isStr(s.id) && isStr(s.page) && isStr(s.quote);

export function manifestShapeProblems(m) {
  const out = [];
  const need = (ok, at, what) => {
    if (!ok) out.push(`${at}: ${what}`);
  };
  need(isObj(m), "the manifest", "is not an object");
  if (!isObj(m)) return out;
  need(m.schema === 1, "schema", "is not 1");
  for (const k of ["region", "side"]) need(isStr(m[k]), k, "is empty");
  need(
    isObj(m.generator) &&
      ["script", "blender", "gltfTransform", "meshoptimizer"].every((k) =>
        isStr(m.generator[k]),
      ),
    "generator",
    "needs script, blender, gltfTransform and meshoptimizer as texts",
  );
  need(
    isObj(m.source) &&
      [
        "name",
        "repository",
        "commit",
        "zipSha256",
        "blendSha256",
        "licence",
      ].every((k) => isStr(m.source[k])),
    "source",
    "is incomplete",
  );
  const c = m.coordinates;
  need(
    isObj(c) &&
      c.units === "m" &&
      c.up === "+Y" &&
      c.front === "+Z" &&
      c.left === "+X" &&
      isStr(c.origin) &&
      isStr(c.fromModel) &&
      isNonNeg(c.sideToleranceM),
    "coordinates",
    "must say metres, up +Y, front +Z, left +X, with the origin, the conversion and a side tolerance",
  );
  need(
    isObj(m.limits) &&
      isObj(m.limits.piece) &&
      Object.keys(PIECE_LIMITS).every(
        (k) => m.limits.piece[k] === PIECE_LIMITS[k],
      ) &&
      m.limits.reachToleranceMm === REACH_TOLERANCE_MM,
    "limits",
    "are not the limits of the build",
  );
  need(
    isObj(m.budget) && Object.values(m.budget).every(isNonNeg),
    "budget",
    "has a value that is not a number of at least 0",
  );
  need(isObj(m.compression), "compression", "is missing");
  need(
    isObj(m.anatomySources) &&
      Object.values(m.anatomySources).every(
        (s) =>
          isObj(s) &&
          ["title", "url", "licence", "sha256"].every((k) => isStr(s[k])),
      ),
    "anatomySources",
    "is incomplete",
  );

  need(Array.isArray(m.files), "files", "is not a list");
  for (const [i, f] of (Array.isArray(m.files) ? m.files : []).entries()) {
    const at = `files[${i}]`;
    need(
      isStr(f.path) && isStr(f.layer) && LAYERS[f.layer],
      at,
      "no path or layer",
    );
    need(isPosInt(f.bytes), at, "bytes is not a positive whole number");
    need(/^[0-9a-f]{64}$/.test(f.sha256 ?? ""), at, "no SHA-256");
    need(
      isPosInt(f.nodes) && isPosInt(f.triangles),
      at,
      "nodes or triangles is not a positive whole number",
    );
  }

  need(Array.isArray(m.meshes), "meshes", "is not a list");
  for (const x of Array.isArray(m.meshes) ? m.meshes : []) {
    const at = isStr(x?.id) ? x.id : "(a mesh)";
    for (const k of [
      "id",
      "layer",
      "region",
      "side",
      "node",
      "source",
      "licence",
      "state",
      "originalName",
    ])
      need(isStr(x[k]), at, `${k} is empty`);
    need(isPosInt(x.ta2Id), at, "ta2Id is not a positive whole number");
    need(typeof x.ta2Exact === "boolean", at, "ta2Exact is not true or false");
    need(isInt(x.file) && x.file >= 0, at, "file is not an index");
    need(
      isPosInt(x.triangles) && isPosInt(x.sourceTriangles),
      at,
      "triangle counts are not positive whole numbers",
    );
    need(
      isNum(x.limitMm) && x.limitMm > 0,
      at,
      "limitMm is not a positive number",
    );
    need(
      isNonNeg(x.maxDeviationMm),
      at,
      "maxDeviationMm is negative or not a number",
    );
    need(typeof x.closed === "boolean", at, "closed is not true or false");
    const b = x.bounds;
    const triple = (t) => Array.isArray(t) && t.length === 3 && t.every(isNum);
    need(
      isObj(b) &&
        triple(b.min) &&
        triple(b.max) &&
        b.min.every((v, i) => v <= b.max[i]),
      at,
      "bounds are not finite and ordered",
    );
    if (x.layer === "muscles") {
      need(
        isPosInt(x.components),
        at,
        "components is not a positive whole number",
      );
      need(
        isNonNeg(x.tendonTriangles) && isInt(x.tendonTriangles),
        at,
        "tendonTriangles is not a count",
      );
      need(isStr(x.muscleId) && isPosInt(x.muscleTa2Id), at, "no muscle");
    }
    if (x.layer === "bones")
      need(
        isInt(x.cartilageTriangles) && x.cartilageTriangles >= 0,
        at,
        "cartilageTriangles is not a count",
      );
    if (x.layer === "bones" || x.layer === "context")
      need(isStr(x.ta2Term), at, "ta2Term is empty");
    if (x.layer === "attachments") {
      need(isStr(x.muscleId) && isPosInt(x.muscleTa2Id), at, "no muscle");
      need(["origin", "end"].includes(x.kind), at, "kind is not origin or end");
      need(isStr(x.bone), at, "no bone");
      for (const k of ["boneMeanMm", "muscleMinMm", "muscleMeanMm"])
        need(isNonNeg(x[k]), at, `${k} is negative or not a number`);
      need(
        AREA_REVIEW.includes(x.review),
        at,
        `review must be one of ${AREA_REVIEW.join(", ")}`,
      );
      need(
        Array.isArray(x.pieces) &&
          x.pieces.length > 0 &&
          x.pieces.every(pieceShape),
        at,
        "pieces are missing or malformed",
      );
      if (x.correction !== undefined)
        need(
          isObj(x.correction) &&
            ["field", "from", "to", "reason"].every((k) =>
              isStr(x.correction[k]),
            ) &&
            isSource(x.correction.source),
          at,
          "its correction has no complete evidence",
        );
      if (x.boneException !== undefined)
        need(isStr(x.boneException), at, "boneException is empty");
      if (x.repair !== undefined) need(isStr(x.repair), at, "repair is empty");
    }
  }

  need(Array.isArray(m.muscles), "muscles", "is not a list");
  for (const x of Array.isArray(m.muscles) ? m.muscles : []) {
    const at = isStr(x?.id) ? x.id : "(a muscle)";
    need(isPosInt(x.ta2Id), at, "ta2Id is not a positive whole number");
    need(COVERAGE.includes(x.coverage), at, "coverage is not a code");
    need(
      x.coverageReason === null || COVERAGE_REASONS.includes(x.coverageReason),
      at,
      "coverageReason is not a code",
    );
    need(
      isStrList(x.meshes) && isStrList(x.attachments),
      at,
      "meshes or attachments is not a list of IDs",
    );
    if (x.state === "missing") continue;
    need(Array.isArray(x.reach), at, "reach is missing");
    for (const r of Array.isArray(x.reach) ? x.reach : []) {
      need(
        isStr(r.key) &&
          ["origin", "end"].includes(r.kind) &&
          ["all", "any"].includes(r.mode) &&
          isNonNeg(r.gapMm) &&
          typeof r.ok === "boolean" &&
          Array.isArray(r.bones) &&
          r.bones.length > 0 &&
          r.bones.every((b) => isStr(b.id) && isNonNeg(b.gapMm)) &&
          Array.isArray(r.inferred) &&
          r.inferred.every((id) => r.bones.some((b) => b.id === id)),
        at,
        "a reach row is malformed",
      );
    }
    need(
      Array.isArray(x.reachNotMeasured) &&
        x.reachNotMeasured.every(
          (n) => isStr(n.key) && ["origin", "end"].includes(n.kind),
        ),
      at,
      "reachNotMeasured is malformed",
    );
    if (x.partsExpected !== undefined)
      need(
        isPosInt(x.partsExpected) &&
          isInt(x.partsFound) &&
          x.partsFound >= 0 &&
          isSource(x.partsSource),
        at,
        "its parts are malformed",
      );
  }

  need(Array.isArray(m.withheld), "withheld", "is not a list");
  for (const w of Array.isArray(m.withheld) ? m.withheld : []) {
    const at = isStr(w?.name) ? w.name : "(a withheld object)";
    need(isStr(w.muscleId), at, "no muscle");
    need(
      ["muscles", "attachments"].includes(w.layer),
      at,
      "layer is not muscles or attachments",
    );
    need(WITHHELD_REASONS.includes(w.reason), at, "reason is not a code");
    if (w.source !== undefined)
      need(isSource(w.source), at, "its source is incomplete");
    if (w.note !== undefined) need(isStr(w.note), at, "note is empty");
    if (w.layer === "attachments") {
      need(["origin", "end"].includes(w.kind), at, "kind is not origin or end");
      need(
        isObj(w.evidence) &&
          isStr(w.evidence.bone) &&
          ["boneMeanMm", "muscleMinMm", "muscleMeanMm"].every((k) =>
            isNonNeg(w.evidence[k]),
          ),
        at,
        "its evidence is missing or has a negative distance",
      );
      need(
        Array.isArray(w.pieces) &&
          w.pieces.length > 0 &&
          w.pieces.every(pieceShape),
        at,
        "pieces are missing or malformed",
      );
      if (GEOMETRY_REASONS.includes(w.reason))
        need(
          Array.isArray(w.pieces) &&
            w.pieces.some((p) => failsFor(p, w.reason)),
          at,
          `no piece fails the test for "${w.reason}"`,
        );
    } else
      need(
        isPosInt(w.ta2Id) && isPosInt(w.triangles),
        at,
        "ta2Id or triangles is missing",
      );
  }

  const ex = m.exclusions;
  need(isObj(ex), "exclusions", "is missing");
  if (isObj(ex)) {
    need(
      Array.isArray(ex.rules) &&
        ex.rules.length > 0 &&
        ex.rules.every(
          (r) =>
            isStr(r.group) && isStr(r.pattern) && typeof r.flags === "string",
        ),
      "exclusions",
      "rules are malformed",
    );
    need(
      isPosInt(ex.objectsChecked) && ex.hits === 0,
      "exclusions",
      "objectsChecked or hits is wrong",
    );
    for (const k of ["collectionsSeen", "materialsSeen"])
      need(
        isStrList(ex[k]) && ex[k].length > 0,
        "exclusions",
        `${k} is empty or has an empty name`,
      );
  }
  const ev = m.evidence;
  need(
    isObj(ev) &&
      isObj(ev.mirror) &&
      isPosInt(ev.mirror.pairs) &&
      isNonNeg(ev.mirror.maxMm) &&
      isStr(ev.mirror.worst),
    "evidence",
    "the mirror evidence is incomplete",
  );
  if (isObj(ev)) {
    need(Array.isArray(ev.repairs), "evidence", "repairs is not a list");
    for (const r of Array.isArray(ev.repairs) ? ev.repairs : [])
      need(
        isStr(r.area) &&
          isStr(r.id) &&
          isObj(r.mirrored) &&
          isObj(r.original) &&
          isStr(r.mirrored.bone) &&
          ["meanMm", "maxMm", "minMm"].every((k) => isNonNeg(r.mirrored[k])) &&
          isStr(r.original.bone) &&
          ["meanMm", "maxMm"].every((k) => isNonNeg(r.original[k])),
        "evidence",
        `the repair of ${r.area ?? "an area"} has no evidence`,
      );
    need(
      isInt(ev.areasShipped) && ev.areasShipped >= 0,
      "evidence",
      "areasShipped is not a count",
    );
  }
  return out;
}

const pieceShape = (p) =>
  isObj(p) &&
  isPosInt(p.triangles) &&
  isNonNeg(p.minOwnMm) &&
  isNonNeg(p.otherShare) &&
  p.otherShare <= 1 &&
  isNonNeg(p.cartilageShare) &&
  p.cartilageShare <= 1;

const failsFor = (p, reason) =>
  (reason === "not-touching-owner" && p.minOwnMm >= PIECE_LIMITS.ownerMinMm) ||
  (reason === "nearer-another-muscle" &&
    p.otherShare >= PIECE_LIMITS.otherShare) ||
  (reason === "on-cartilage" &&
    p.cartilageShare >= PIECE_LIMITS.cartilageShare);

// Do the words stand in the quote? A quote may have parts joined by " [...] ".
const quoteHas = (source, words) =>
  source.quote.split(" [...] ").some((part) => part.includes(words));

// The anatomy table: every record names a known source with a page and a quote, and every list is filled.
export function anatomyShapeProblems(a) {
  const out = [];
  const need = (ok, at, what) => {
    if (!ok) out.push(`anatomy ${at}: ${what}`);
  };
  need(
    isObj(a?.sources) && Object.keys(a.sources).length > 0,
    "sources",
    "are missing",
  );
  const known = (s) =>
    isSource(s) && isObj(a.sources) && a.sources[s.id] !== undefined;
  for (const [key, kinds] of Object.entries(a?.expected ?? {}))
    for (const [kind, row] of Object.entries(kinds)) {
      const at = `${key} ${kind}`;
      need(["origin", "end"].includes(kind), at, "is not origin or end");
      need(isStrList(row.bones) && row.bones.length > 0, at, "has no bones");
      need(known(row.source), at, "has no known source with page and quote");
      for (const s of row.moreSources ?? [])
        need(known(s), at, "a further source is incomplete");
    }
  for (const x of a?.exceptions ?? []) {
    need(
      isStr(x.id) && isNonNeg(x.maxBoneMeanMm) && isStr(x.reason),
      `exception ${x.id}`,
      "is incomplete",
    );
    need(
      known(x.source),
      `exception ${x.id}`,
      "has no known source with page and quote",
    );
  }
  need(
    a?.reachToleranceMm === REACH_TOLERANCE_MM,
    "reachToleranceMm",
    "is not the tolerance of the build",
  );
  for (const [key, kinds] of Object.entries(a?.reach ?? {}))
    for (const [kind, r] of Object.entries(kinds)) {
      const at = `reach ${key} ${kind}`;
      need(
        isStrList(r.bones) &&
          r.bones.length > 0 &&
          ["all", "any"].includes(r.mode),
        at,
        "is malformed",
      );
      need(known(r.source), at, "has no known source with page and quote");
      if (r.mode === "any")
        need(
          isStr(r.anyWords) && quoteHas(r.source, r.anyWords),
          at,
          "is 'any' without the words of the source that give the alternatives",
        );
      const inferred = r.inferred ?? [];
      need(
        isStrList(inferred) &&
          inferred.every((id) => r.bones?.includes(id)) &&
          (inferred.length === 0 || isStr(r.inferredReason)),
        at,
        "its inferred targets are not bones of the row or have no reason",
      );
    }
  for (const n of a?.notMeasured ?? []) {
    const at = `notMeasured ${n.key} ${n.kind}`;
    need(
      isStr(n.key) && ["origin", "end"].includes(n.kind) && isStr(n.reason),
      at,
      "is incomplete",
    );
    if (n.source !== undefined)
      need(known(n.source), at, "its source is incomplete");
    need(!a.reach?.[n.key]?.[n.kind], at, "is also measured");
  }
  return out;
}
