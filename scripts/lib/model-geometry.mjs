// Geometry for the model export: welding, face direction, simplifying by an error limit, measuring the real
// deviation, normals and the split of vertices along a border. Pure functions on typed arrays; no Blender.
// Written down in docs/specs/6-arm-export.md. Units are metres unless a name says Mm.

import { MeshoptSimplifier } from "meshoptimizer";

// Blender is Z up with the front towards -Y. glTF is Y up with the front towards +Z. (x, y, z) -> (x, z, -y)
// is a proper rotation (determinant +1), so it does not turn the face direction.
export function blenderToGltf(pos) {
  const out = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    out[i] = pos[i];
    out[i + 1] = pos[i + 2];
    out[i + 2] = -pos[i + 1];
  }
  return out;
}

// Triangles of an object with a negative scale come out turned when the transform is baked into the vertices.
export function windForDeterminant(tri, determinant) {
  if (determinant >= 0) return tri;
  const out = new Uint32Array(tri.length);
  for (let i = 0; i < tri.length; i += 3) {
    out[i] = tri[i];
    out[i + 1] = tri[i + 2];
    out[i + 2] = tri[i + 1];
  }
  return out;
}

// Merges vertices at the same position. Removes triangles that lose an edge. flags (one per triangle) follow.
export function weld(pos, tri, flags) {
  const map = new Map();
  const remap = new Uint32Array(pos.length / 3);
  const kept = [];
  for (let v = 0; v < remap.length; v++) {
    const key = `${pos[v * 3]},${pos[v * 3 + 1]},${pos[v * 3 + 2]}`;
    let id = map.get(key);
    if (id === undefined) {
      id = kept.length;
      map.set(key, id);
      kept.push(v);
    }
    remap[v] = id;
  }
  const outPos = new Float32Array(kept.length * 3);
  kept.forEach((v, i) => {
    outPos.set(pos.subarray(v * 3, v * 3 + 3), i * 3);
  });
  const outTri = [];
  const outFlags = [];
  let dropped = 0;
  for (let t = 0; t < tri.length / 3; t++) {
    const a = remap[tri[t * 3]];
    const b = remap[tri[t * 3 + 1]];
    const c = remap[tri[t * 3 + 2]];
    if (a === b || b === c || a === c) {
      dropped++;
      continue;
    }
    outTri.push(a, b, c);
    outFlags.push(flags ? flags[t] : 0);
  }
  return {
    pos: outPos,
    tri: Uint32Array.from(outTri),
    flags: Uint8Array.from(outFlags),
    dropped,
  };
}

// Edge use: a mesh is closed when every directed edge is matched by exactly one opposite edge.
export function isClosed(tri) {
  const edges = new Map();
  for (let i = 0; i < tri.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = tri[i + k];
      const b = tri[i + ((k + 1) % 3)];
      const key = `${a}_${b}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  for (const [key, n] of edges) {
    if (n !== 1) return false;
    const [a, b] = key.split("_");
    if (edges.get(`${b}_${a}`) !== 1) return false;
  }
  return edges.size > 0;
}

// Signed volume in m3 (positive when the triangles face outwards).
export function signedVolume(pos, tri) {
  let v = 0;
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3;
    const b = tri[i + 1] * 3;
    const c = tri[i + 2] * 3;
    v +=
      (pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) -
        pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) +
        pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c])) /
      6;
  }
  return v;
}

export function flipAll(tri) {
  return windForDeterminant(tri, -1);
}

export function bounds(pos) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], pos[i + k]);
      max[k] = Math.max(max[k], pos[i + k]);
    }
  }
  return { min, max };
}

export function longestSide(box) {
  return Math.max(...box.max.map((m, k) => m - box.min[k]));
}

// Removes needle triangles: triangles with an area below minAreaM2. They are slivers of a few hundredths of a
// millimetre across that Blender's modelling leaves behind; the simplifier removes them at once and a measurement
// would count their tips as a deviation. Returns the cleaned mesh, how many were removed and the longest edge among
// them in metres.
export function removeNeedles(mesh, minAreaM2) {
  const tri = [];
  const flags = [];
  let removed = 0;
  let longest = 0;
  const { pos } = mesh;
  for (let t = 0; t < mesh.tri.length; t += 3) {
    const a = mesh.tri[t] * 3;
    const b = mesh.tri[t + 1] * 3;
    const c = mesh.tri[t + 2] * 3;
    const e1 = [
      pos[b] - pos[a],
      pos[b + 1] - pos[a + 1],
      pos[b + 2] - pos[a + 2],
    ];
    const e2 = [
      pos[c] - pos[a],
      pos[c + 1] - pos[a + 1],
      pos[c + 2] - pos[a + 2],
    ];
    const e3 = [
      pos[c] - pos[b],
      pos[c + 1] - pos[b + 1],
      pos[c + 2] - pos[b + 2],
    ];
    const cross = [
      e1[1] * e2[2] - e1[2] * e2[1],
      e1[2] * e2[0] - e1[0] * e2[2],
      e1[0] * e2[1] - e1[1] * e2[0],
    ];
    if (Math.hypot(...cross) / 2 < minAreaM2) {
      removed++;
      longest = Math.max(
        longest,
        Math.hypot(...e1),
        Math.hypot(...e2),
        Math.hypot(...e3),
      );
      continue;
    }
    tri.push(mesh.tri[t], mesh.tri[t + 1], mesh.tri[t + 2]);
    flags.push(mesh.flags[t / 3]);
  }
  const cleaned = compact(pos, Uint32Array.from(tri), Uint8Array.from(flags));
  return { mesh: cleaned, removed, longestEdgeM: longest };
}

// ---- distance between two triangle meshes -------------------------------------------------------------------

// Closest point on a triangle (Ericson, Real-Time Collision Detection 5.1.5). Returns the squared distance.
function pointTriangleSq(p, a, b, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const d1 = dot(ab, ap);
  const d2 = dot(ac, ap);
  let q;
  if (d1 <= 0 && d2 <= 0) q = a;
  else {
    const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]];
    const d3 = dot(ab, bp);
    const d4 = dot(ac, bp);
    if (d3 >= 0 && d4 <= d3) q = b;
    else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) {
        const t = d1 / (d1 - d3);
        q = [a[0] + t * ab[0], a[1] + t * ab[1], a[2] + t * ab[2]];
      } else {
        const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
        const d5 = dot(ab, cp);
        const d6 = dot(ac, cp);
        if (d6 >= 0 && d5 <= d6) q = c;
        else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) {
            const t = d2 / (d2 - d6);
            q = [a[0] + t * ac[0], a[1] + t * ac[1], a[2] + t * ac[2]];
          } else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
              const t = (d4 - d3) / (d4 - d3 + (d5 - d6));
              q = [
                b[0] + t * (c[0] - b[0]),
                b[1] + t * (c[1] - b[1]),
                b[2] + t * (c[2] - b[2]),
              ];
            } else {
              const denom = 1 / (va + vb + vc);
              const v = vb * denom;
              const w = vc * denom;
              q = [
                a[0] + ab[0] * v + ac[0] * w,
                a[1] + ab[1] * v + ac[1] * w,
                a[2] + ab[2] * v + ac[2] * w,
              ];
            }
          }
        }
      }
    }
  }
  const dx = p[0] - q[0];
  const dy = p[1] - q[1];
  const dz = p[2] - q[2];
  return dx * dx + dy * dy + dz * dz;
}

// A bounding-volume tree over triangles, for exact nearest-surface distance.
export function buildTree(pos, tri) {
  const n = tri.length / 3;
  const lo = new Float64Array(n * 3);
  const hi = new Float64Array(n * 3);
  const centre = new Float64Array(n * 3);
  for (let t = 0; t < n; t++) {
    for (let k = 0; k < 3; k++) {
      const x = pos[tri[t * 3] * 3 + k];
      const y = pos[tri[t * 3 + 1] * 3 + k];
      const z = pos[tri[t * 3 + 2] * 3 + k];
      lo[t * 3 + k] = Math.min(x, y, z);
      hi[t * 3 + k] = Math.max(x, y, z);
      centre[t * 3 + k] = (x + y + z) / 3;
    }
  }
  const order = Uint32Array.from({ length: n }, (_, i) => i);
  const nodes = []; // {lo, hi, left, right, start, count}
  const LEAF = 6;
  function build(start, end) {
    const node = {
      lo: [Infinity, Infinity, Infinity],
      hi: [-Infinity, -Infinity, -Infinity],
      left: -1,
      right: -1,
      start,
      count: end - start,
    };
    for (let i = start; i < end; i++) {
      const t = order[i];
      for (let k = 0; k < 3; k++) {
        node.lo[k] = Math.min(node.lo[k], lo[t * 3 + k]);
        node.hi[k] = Math.max(node.hi[k], hi[t * 3 + k]);
      }
    }
    const id = nodes.length;
    nodes.push(node);
    if (end - start <= LEAF) return id;
    let axis = 0;
    for (let k = 1; k < 3; k++)
      if (node.hi[k] - node.lo[k] > node.hi[axis] - node.lo[axis]) axis = k;
    const slice = Array.from(order.subarray(start, end)).sort(
      (a, b) => centre[a * 3 + axis] - centre[b * 3 + axis] || a - b,
    );
    order.set(slice, start);
    const mid = (start + end) >> 1;
    node.left = build(start, mid);
    node.right = build(mid, end);
    node.count = 0;
    return id;
  }
  if (n > 0) build(0, n);
  return { pos, tri, order, nodes };
}

function boxDistSq(p, node) {
  let d = 0;
  for (let k = 0; k < 3; k++) {
    const e = Math.max(node.lo[k] - p[k], 0, p[k] - node.hi[k]);
    d += e * e;
  }
  return d;
}

// Distance from a point to the surface of the tree's mesh.
export function nearestDistance(tree, p) {
  let best = Infinity;
  const { pos, tri, order, nodes } = tree;
  const stack = [0];
  while (stack.length) {
    const node = nodes[stack.pop()];
    if (boxDistSq(p, node) >= best) continue;
    if (node.left < 0) {
      for (let i = node.start; i < node.start + node.count; i++) {
        const t = order[i];
        const a = tri[t * 3] * 3;
        const b = tri[t * 3 + 1] * 3;
        const c = tri[t * 3 + 2] * 3;
        const d = pointTriangleSq(
          p,
          [pos[a], pos[a + 1], pos[a + 2]],
          [pos[b], pos[b + 1], pos[b + 2]],
          [pos[c], pos[c + 1], pos[c + 2]],
        );
        if (d < best) best = d;
      }
    } else {
      const l = nodes[node.left];
      const r = nodes[node.right];
      // nearer child last, so it is searched first
      if (boxDistSq(p, l) < boxDistSq(p, r)) stack.push(node.right, node.left);
      else stack.push(node.left, node.right);
    }
  }
  return Math.sqrt(best);
}

// The nearest triangle to a point: { dist (metres), tri (triangle index) }.
export function nearestTriangle(tree, p) {
  let best = Infinity;
  let bestTri = -1;
  const { pos, tri, order, nodes } = tree;
  const stack = [0];
  while (stack.length) {
    const node = nodes[stack.pop()];
    if (boxDistSq(p, node) >= best) continue;
    if (node.left < 0) {
      for (let i = node.start; i < node.start + node.count; i++) {
        const t = order[i];
        const a = tri[t * 3] * 3;
        const b = tri[t * 3 + 1] * 3;
        const c = tri[t * 3 + 2] * 3;
        const d = pointTriangleSq(
          p,
          [pos[a], pos[a + 1], pos[a + 2]],
          [pos[b], pos[b + 1], pos[b + 2]],
          [pos[c], pos[c + 1], pos[c + 2]],
        );
        if (d < best) {
          best = d;
          bestTri = t;
        }
      }
    } else {
      const l = nodes[node.left];
      const r = nodes[node.right];
      if (boxDistSq(p, l) < boxDistSq(p, r)) stack.push(node.right, node.left);
      else stack.push(node.left, node.right);
    }
  }
  return { dist: Math.sqrt(best), tri: bestTri };
}

// Largest distance in either direction between two meshes, in metres: the farthest vertex of A from the surface
// of B, and the farthest vertex of B from the surface of A. A tree of each mesh may be passed to save time.
export function maxDeviation(a, b) {
  const ta = a.tree ?? buildTree(a.pos, a.tri);
  const tb = b.tree ?? buildTree(b.pos, b.tri);
  let worst = 0;
  const used = (m) => {
    const seen = new Uint8Array(m.pos.length / 3);
    for (const i of m.tri) seen[i] = 1;
    return seen;
  };
  const ua = used(a);
  const ub = used(b);
  for (let i = 0; i < ua.length; i++) {
    if (!ua[i]) continue;
    worst = Math.max(
      worst,
      nearestDistance(tb, [a.pos[i * 3], a.pos[i * 3 + 1], a.pos[i * 3 + 2]]),
    );
  }
  for (let i = 0; i < ub.length; i++) {
    if (!ub[i]) continue;
    worst = Math.max(
      worst,
      nearestDistance(ta, [b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]]),
    );
  }
  return worst;
}

// Distance of the vertices of one mesh from the surface of another (a tree, or the nearest of several), in mm: the nearest and the mean.
export function surfaceDistance(pos, tri, trees) {
  const list = Array.isArray(trees) ? trees : [trees];
  const used = new Uint8Array(pos.length / 3);
  for (const i of tri) used[i] = 1;
  let min = Infinity;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < used.length; i++) {
    if (!used[i]) continue;
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const d = Math.min(...list.map((t) => nearestDistance(t, p)));
    min = Math.min(min, d);
    sum += d;
    n++;
  }
  return { minMm: min * 1000, meanMm: n ? (sum / n) * 1000 : 0 };
}

// The sizes (in triangles) of the connected parts of a welded mesh, the largest first.
export function componentSizes(tri, vertexCount) {
  const parent = new Int32Array(vertexCount).map((_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  for (let t = 0; t < tri.length; t += 3) {
    const a = find(tri[t]);
    parent[find(tri[t + 1])] = a;
    parent[find(tri[t + 2])] = a;
  }
  const count = new Map();
  for (let t = 0; t < tri.length; t += 3) {
    const r = find(tri[t]);
    count.set(r, (count.get(r) ?? 0) + 1);
  }
  return [...count.values()].sort((a, b) => b - a);
}

// ---- simplifying -------------------------------------------------------------------------------------------

let ready;
export async function simplifierReady() {
  ready ??= MeshoptSimplifier.ready;
  await ready;
}

// Keeps only the vertices that triangles use. flags follow the triangles.
export function compact(pos, tri, flags) {
  const map = new Int32Array(pos.length / 3).fill(-1);
  const kept = [];
  const outTri = new Uint32Array(tri.length);
  for (let i = 0; i < tri.length; i++) {
    const v = tri[i];
    if (map[v] < 0) {
      map[v] = kept.length;
      kept.push(v);
    }
    outTri[i] = map[v];
  }
  const outPos = new Float32Array(kept.length * 3);
  kept.forEach((v, i) => {
    outPos.set(pos.subarray(v * 3, v * 3 + 3), i * 3);
  });
  return { pos: outPos, tri: outTri, flags };
}

// Simplifies each flag value (0 or 1) on its own with its border fixed, so that the border between two flags
// does not move and the two parts still fit. maxErrorM is the limit passed to the simplifier, in metres.
export function simplifyByFlag(mesh, maxErrorM, lockBorder = true) {
  const parts = [0, 1].map((f) => {
    const idx = [];
    for (let t = 0; t < mesh.flags.length; t++)
      if (mesh.flags[t] === f) idx.push(...mesh.tri.subarray(t * 3, t * 3 + 3));
    return Uint32Array.from(idx);
  });
  const tri = [];
  const flags = [];
  parts.forEach((indices, f) => {
    if (indices.length === 0) return;
    const [out] = MeshoptSimplifier.simplify(
      indices,
      mesh.pos,
      3,
      0,
      maxErrorM,
      lockBorder ? ["LockBorder", "ErrorAbsolute"] : ["ErrorAbsolute"],
    );
    for (let i = 0; i < out.length; i += 3) {
      const a = out[i];
      const b = out[i + 1];
      const c = out[i + 2];
      if (a === b || b === c || a === c) continue;
      tri.push(a, b, c);
      flags.push(f);
    }
  });
  return compact(mesh.pos, Uint32Array.from(tri), Uint8Array.from(flags));
}

// ---- normals ----------------------------------------------------------------------------------------------

// Smooth vertex normals, each corner weighted by its angle. The mesh is welded, so a tendon border has none.
export function smoothNormals(pos, tri) {
  const n = new Float64Array(pos.length);
  const sub = (a, b) => [
    pos[a * 3] - pos[b * 3],
    pos[a * 3 + 1] - pos[b * 3 + 1],
    pos[a * 3 + 2] - pos[b * 3 + 2],
  ];
  for (let i = 0; i < tri.length; i += 3) {
    const idx = [tri[i], tri[i + 1], tri[i + 2]];
    const e01 = sub(idx[1], idx[0]);
    const e02 = sub(idx[2], idx[0]);
    const f = [
      e01[1] * e02[2] - e01[2] * e02[1],
      e01[2] * e02[0] - e01[0] * e02[2],
      e01[0] * e02[1] - e01[1] * e02[0],
    ];
    const fl = Math.hypot(...f);
    if (fl === 0) continue;
    const fn = f.map((x) => x / fl);
    for (let k = 0; k < 3; k++) {
      const a = sub(idx[(k + 1) % 3], idx[k]);
      const b = sub(idx[(k + 2) % 3], idx[k]);
      const la = Math.hypot(...a);
      const lb = Math.hypot(...b);
      if (la === 0 || lb === 0) continue;
      const cos = Math.min(
        1,
        Math.max(-1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb)),
      );
      const w = Math.acos(cos);
      for (let j = 0; j < 3; j++) n[idx[k] * 3 + j] += fn[j] * w;
    }
  }
  const out = new Float32Array(pos.length);
  for (let v = 0; v < pos.length; v += 3) {
    const l = Math.hypot(n[v], n[v + 1], n[v + 2]);
    if (l === 0) out.set([0, 1, 0], v);
    else out.set([n[v] / l, n[v + 1] / l, n[v + 2] / l], v);
  }
  return out;
}

// One copy of a vertex for each flag value that uses it. Where a border runs, the vertex is duplicated, one
// copy for each side, with the same position and normal. Every triangle then has one flag at all its corners.
export function splitByFlag(pos, normals, tri, flags) {
  const map = new Map();
  const outPos = [];
  const outNormal = [];
  const outFlag = [];
  const outTri = new Uint32Array(tri.length);
  for (let t = 0; t < tri.length / 3; t++) {
    for (let k = 0; k < 3; k++) {
      const v = tri[t * 3 + k];
      const key = v * 2 + flags[t];
      let id = map.get(key);
      if (id === undefined) {
        id = outFlag.length;
        map.set(key, id);
        outPos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
        outNormal.push(normals[v * 3], normals[v * 3 + 1], normals[v * 3 + 2]);
        outFlag.push(flags[t]);
      }
      outTri[t * 3 + k] = id;
    }
  }
  return {
    pos: Float32Array.from(outPos),
    normal: Float32Array.from(outNormal),
    flag: Uint8Array.from(outFlag),
    tri: outTri,
  };
}

// The number of triangles whose three corners do not share one flag value. Must be 0.
export function mixedTriangles(flag, tri) {
  let mixed = 0;
  for (let t = 0; t < tri.length; t += 3)
    if (flag[tri[t]] !== flag[tri[t + 1]] || flag[tri[t]] !== flag[tri[t + 2]])
      mixed++;
  return mixed;
}
