// How far muscles cross each other, in the source and in the committed files. Needs the source model (it builds
// in memory and writes nothing). Not a step of verify. Usage: node scripts/model-compare-crossing.mjs
// A vertex of one muscle that lies inside another muscle (ray parity) is a crossing; its depth is its distance to the
// surface of the other muscle. The numbers are in docs/specs/6-arm-export.md.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bounds, buildTree, nearestDistance } from "./lib/model-geometry.mjs";
import { readGlb } from "./lib/model-gltf.mjs";
import { build } from "./model-build.mjs";

const WT = join(dirname(fileURLToPath(import.meta.url)), "..");
const g = { buildTree, bounds, nearestDistance };
const fs = { readFileSync };
const man = JSON.parse(
  fs.readFileSync(join(WT, "public/models/manifest.json"), "utf8"),
);
const src = new Map();
await build({
  sourceSink: (e, s) => {
    if (e.layer === "muscles") src.set(e.id, s);
  },
  log: () => {},
});
const out = new Map();
const f = man.files.find((f) => f.layer === "muscles");
const glb = await readGlb(
  new Uint8Array(fs.readFileSync(join(WT, "public/models", f.path))),
);
for (const n of glb.nodes) out.set(n.name, { pos: n.pos, tri: n.tri });
// ray parity along +Y-ish irrational direction
function rayHits(tree, o, d) {
  let hits = 0;
  const { pos, tri, order, nodes } = tree;
  const st = [0];
  while (st.length) {
    const n = nodes[st.pop()];
    // slab test
    let t0 = 0,
      t1 = Infinity,
      ok = true;
    for (let k = 0; k < 3; k++) {
      const inv = 1 / d[k];
      let a = (n.lo[k] - o[k]) * inv,
        b = (n.hi[k] - o[k]) * inv;
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
      if (t0 > t1) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (n.left < 0) {
      for (let i = n.start; i < n.start + n.count; i++) {
        const t = order[i];
        const a = tri[t * 3] * 3,
          b = tri[t * 3 + 1] * 3,
          c = tri[t * 3 + 2] * 3;
        const e1 = [
            pos[b] - pos[a],
            pos[b + 1] - pos[a + 1],
            pos[b + 2] - pos[a + 2],
          ],
          e2 = [
            pos[c] - pos[a],
            pos[c + 1] - pos[a + 1],
            pos[c + 2] - pos[a + 2],
          ];
        const p = [
          d[1] * e2[2] - d[2] * e2[1],
          d[2] * e2[0] - d[0] * e2[2],
          d[0] * e2[1] - d[1] * e2[0],
        ];
        const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
        if (Math.abs(det) < 1e-18) continue;
        const inv = 1 / det;
        const s = [o[0] - pos[a], o[1] - pos[a + 1], o[2] - pos[a + 2]];
        const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) * inv;
        if (u < 0 || u > 1) continue;
        const q = [
          s[1] * e1[2] - s[2] * e1[1],
          s[2] * e1[0] - s[0] * e1[2],
          s[0] * e1[1] - s[1] * e1[0],
        ];
        const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * inv;
        if (v < 0 || u + v > 1) continue;
        const tt = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * inv;
        if (tt > 0) hits++;
      }
    } else st.push(n.left, n.right);
  }
  return hits;
}
const D = [0.3713, 0.8123, 0.4491];
const dl = Math.hypot(...D);
const dir = D.map((x) => x / dl);
function inside(tree, p) {
  return rayHits(tree, p, dir) % 2 === 1;
}
function used(m) {
  const s = new Uint8Array(m.pos.length / 3);
  for (const i of m.tri) s[i] = 1;
  return s;
}
function depth(A, treeB, bboxB) {
  let worst = 0,
    count = 0;
  const u = used(A);
  for (let i = 0; i < u.length; i++) {
    if (!u[i]) continue;
    const p = [A.pos[i * 3], A.pos[i * 3 + 1], A.pos[i * 3 + 2]];
    if (
      p[0] < bboxB.min[0] ||
      p[0] > bboxB.max[0] ||
      p[1] < bboxB.min[1] ||
      p[1] > bboxB.max[1] ||
      p[2] < bboxB.min[2] ||
      p[2] > bboxB.max[2]
    )
      continue;
    if (inside(treeB, p)) {
      count++;
      worst = Math.max(worst, g.nearestDistance(treeB, p));
    }
  }
  return { worst, count };
}
const ids = [...src.keys()].sort();
const ts = new Map(),
  to = new Map(),
  bs = new Map();
for (const id of ids) {
  ts.set(id, g.buildTree(src.get(id).pos, src.get(id).tri));
  to.set(id, g.buildTree(out.get(id).pos, out.get(id).tri));
  bs.set(id, g.bounds(src.get(id).pos));
}
let pairs = 0,
  withCross = 0,
  maxSrc = 0,
  maxOut = 0,
  maxIncrease = 0,
  incWhere = "",
  vs = 0,
  vo = 0;
const over = (a, b) =>
  [0, 1, 2].every((k) => a.min[k] <= b.max[k] && b.min[k] <= a.max[k]);
for (let i = 0; i < ids.length; i++)
  for (let j = 0; j < ids.length; j++) {
    if (i === j) continue;
    const A = ids[i],
      B = ids[j];
    if (!over(bs.get(A), bs.get(B))) continue;
    pairs++;
    const s = depth(src.get(A), ts.get(B), bs.get(B)),
      o = depth(out.get(A), to.get(B), bs.get(B));
    if (s.count || o.count) withCross++;
    vs += s.count;
    vo += o.count;
    maxSrc = Math.max(maxSrc, s.worst);
    maxOut = Math.max(maxOut, o.worst);
    const inc = o.worst - s.worst;
    if (inc > maxIncrease) {
      maxIncrease = inc;
      incWhere = A + " in " + B;
    }
  }
console.log(
  JSON.stringify({
    orderedPairsWithOverlappingBoxes: pairs,
    pairsWithAnyVertexInside: withCross,
    verticesInsideSource: vs,
    verticesInsideOutput: vo,
    deepestSourceMm: +(maxSrc * 1000).toFixed(3),
    deepestOutputMm: +(maxOut * 1000).toFixed(3),
    largestIncreaseMm: +(maxIncrease * 1000).toFixed(3),
    where: incWhere,
  }),
);
