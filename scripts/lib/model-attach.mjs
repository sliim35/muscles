// What the model's attachment areas and muscle ends are measured with. The same functions run in the build on the
// source and in `check:models` on the decoded files, so a number in the manifest can be found again from the files.
import {
  buildTree,
  nearestDistance,
  nearestTriangle,
} from "./model-geometry.mjs";

// The limits are chosen from the measured distribution (docs/specs/6-arm-export.md, "Tests on every area").
export const PIECE_LIMITS = {
  // each connected piece must touch its owner closer than this distance (mm); at the limit it is withheld
  ownerMinMm: 0.5,
  // less than this share of a piece's vertices may be nearer to another muscle than to the owner
  otherShare: 0.3,
  // less than this share of a piece's vertices may lie on bone cartilage
  cartilageShare: 0.5,
};

// How far the end of a muscle may stop short of the bone the source names (mm).
export const REACH_TOLERANCE_MM = 2.0;

const KEY_SCALE = 1e5;

// The connected pieces of a mesh, joined where vertices share a position. Each is { triangles, vertices }.
export function meshPieces(pos, tri) {
  const ids = new Map();
  const parent = [];
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const vertexNode = new Int32Array(pos.length / 3).fill(-1);
  for (const i of tri) {
    if (vertexNode[i] >= 0) continue;
    const key = `${Math.round(pos[i * 3] * KEY_SCALE)},${Math.round(pos[i * 3 + 1] * KEY_SCALE)},${Math.round(pos[i * 3 + 2] * KEY_SCALE)}`;
    if (!ids.has(key)) {
      ids.set(key, parent.length);
      parent.push(parent.length);
    }
    vertexNode[i] = ids.get(key);
  }
  for (let t = 0; t < tri.length; t += 3) {
    const a = find(vertexNode[tri[t]]);
    parent[find(vertexNode[tri[t + 1]])] = a;
    parent[find(vertexNode[tri[t + 2]])] = a;
  }
  const groups = new Map();
  for (let t = 0; t < tri.length; t += 3) {
    const r = find(vertexNode[tri[t]]);
    if (!groups.has(r)) groups.set(r, { triangles: [], vertices: new Set() });
    const g = groups.get(r);
    g.triangles.push(t / 3);
    for (let k = 0; k < 3; k++) g.vertices.add(tri[t + k]);
  }
  return [...groups.values()]
    .map((g) => ({ triangles: g.triangles, vertices: [...g.vertices] }))
    .sort(
      (a, b) =>
        b.triangles.length - a.triangles.length ||
        a.triangles[0] - b.triangles[0],
    );
}

const round3 = (x) => Math.round(x * 1000) / 1000;

// The three tests on every connected piece of an area.
// owners / others: lists of trees from buildTree (the muscle of the area, and every other muscle).
// bones: [{ tree, cartilage: (triangleIndex) => boolean }].
export function pieceStats(pos, tri, { owners, others, bones }) {
  return meshPieces(pos, tri).map((piece) => {
    let minOwn = Infinity;
    let nearerOther = 0;
    let cartilage = 0;
    for (const i of piece.vertices) {
      const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
      const dOwn = Math.min(...owners.map((t) => nearestDistance(t, p)));
      let dOther = Infinity;
      for (const t of others) dOther = Math.min(dOther, nearestDistance(t, p));
      minOwn = Math.min(minOwn, dOwn);
      if (dOther < dOwn) nearerOther++;
      let best = { dist: Infinity, tri: -1, bone: null };
      for (const b of bones) {
        const r = nearestTriangle(b.tree, p);
        if (r.dist < best.dist) best = { ...r, bone: b };
      }
      if (best.bone?.cartilage(best.tri)) cartilage++;
    }
    const n = piece.vertices.length;
    return {
      triangles: piece.triangles.length,
      minOwnMm: round3(minOwn * 1000),
      otherShare: round3(nearerOther / n),
      cartilageShare: round3(cartilage / n),
      _piece: piece,
    };
  });
}

// Why a piece fails, as reason codes (empty when it passes).
export function pieceFailures(s, limits = PIECE_LIMITS) {
  const out = [];
  // At a limit exactly the piece is withheld: borderline cases are not argued.
  if (s.minOwnMm >= limits.ownerMinMm) out.push("not-touching-owner");
  if (s.otherShare >= limits.otherShare) out.push("nearer-another-muscle");
  if (s.cartilageShare >= limits.cartilageShare) out.push("on-cartilage");
  return out;
}

// The public form of the stats (no triangle lists).
export const publicStats = (stats) => stats.map(({ _piece, ...rest }) => rest);

// The gap between the ends of a muscle and the bones the source names for them.
// spec: { bones: [tree...], mode: "all" | "any" }; muscleShapes: [{ pos, tri }]. Returns millimetres.
export function reachGap(muscleShapes, boneTrees, mode) {
  const gaps = boneTrees.map((tree) => {
    let min = Infinity;
    for (const m of muscleShapes) {
      const used = new Uint8Array(m.pos.length / 3);
      for (const i of m.tri) used[i] = 1;
      for (let i = 0; i < used.length; i++) {
        if (!used[i]) continue;
        min = Math.min(
          min,
          nearestDistance(tree, [
            m.pos[i * 3],
            m.pos[i * 3 + 1],
            m.pos[i * 3 + 2],
          ]),
        );
      }
    }
    return round3(min * 1000);
  });
  const gapMm = mode === "any" ? Math.min(...gaps) : Math.max(...gaps);
  return { gaps, gapMm };
}

export { buildTree };
