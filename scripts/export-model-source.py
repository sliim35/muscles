# Reads the listed objects of the pinned Z-Anatomy Startup.blend and writes plain arrays for the web export.
# Usage: python -I export-model-source.py <Startup.blend> <plan.json> <out-dir>
# Needs the bpy module (see docs/specs/5-model-report.md). It never saves the .blend and never runs anything
# stored in it: scripts, text blocks and drivers stay off. It judges nothing: scripts/lib/model-export.mjs does.
#
# Output in <out-dir>:
#   raw.json  one record per object, and the measurements below
#   raw.bin   positions (float32 xyz, Blender world space, metres), triangle corners (uint32) and the material
#             slot of every triangle (uint8) of every object, in the order of raw.json
import json
import sys

import bpy  # noqa: E402  must come first: it registers bmesh and mathutils

import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

BLEND, PLAN, OUT = sys.argv[-3], sys.argv[-2], sys.argv[-1]
plan = json.load(open(PLAN, encoding="utf8"))

bpy.context.preferences.filepaths.use_scripts_auto_execute = False
bpy.ops.wm.open_mainfile(filepath=BLEND, load_ui=False, use_scripts=False)

scene = bpy.context.scene


# Show everything in memory (never saved) so that the modifiers of hidden objects are evaluated.
def show_all(layer):
    for child in layer.children:
        show_all(child)
    layer.hide_viewport = False
    layer.collection.hide_viewport = False


show_all(bpy.context.view_layer.layer_collection)
for obj in bpy.data.objects:
    obj.hide_viewport = False
    try:
        obj.hide_set(False)
    except RuntimeError:
        pass  # not in this view layer

depsgraph = bpy.context.evaluated_depsgraph_get()
top = {c.name: c for c in scene.collection.children}

# Which collections hold an object, at any level: the collection itself and every parent of it.
parents = {}
for c in bpy.data.collections:
    for ch in c.children:
        parents.setdefault(ch.name, set()).add(c.name)


def ancestors(name, seen=None):
    seen = seen if seen is not None else set()
    for p in parents.get(name, ()):
        if p not in seen:
            seen.add(p)
            ancestors(p, seen)
    return seen


holders = {}
for c in bpy.data.collections:
    for o in c.objects:
        holders.setdefault(o.name, set()).add(c.name)
for c in scene.collection.children:
    for o in c.all_objects:
        holders.setdefault(o.name, set()).add(c.name)


def collections_of(o):
    names = set(holders.get(o.name, ()))
    for n in list(names):
        names |= ancestors(n)
    return sorted(names)


def top_of(o):
    return sorted(n for n, c in top.items() if o.name in c.all_objects)


def evaluated(o):
    """World-space positions, triangles and the material slot of each triangle, with modifiers applied."""
    ev = o.evaluated_get(depsgraph)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    n = len(me.vertices)
    co = np.empty(n * 3, dtype=np.float64)
    me.vertices.foreach_get("co", co)
    co = co.reshape(n, 3)
    m = np.array(o.matrix_world, dtype=np.float64)
    pos = co @ m[:3, :3].T + m[:3, 3]
    t = len(me.loop_triangles)
    tri = np.empty(t * 3, dtype=np.uint32)
    me.loop_triangles.foreach_get("vertices", tri)
    mat = np.empty(t, dtype=np.int32)
    me.loop_triangles.foreach_get("material_index", mat)
    ev.to_mesh_clear()
    return pos, tri.reshape(t, 3), mat, float(np.linalg.det(m[:3, :3]))


cache = {}


def get(name):
    if name not in cache:
        o = bpy.data.objects.get(name)
        if o is None or o.type != "MESH":
            raise SystemExit(f"object not found or not a mesh: {name}")
        cache[name] = (o, *evaluated(o))
    return cache[name]


def bvh(name, mirror=False):
    _, pos, tri, _, _ = get(name)
    p = pos.copy()
    if mirror:
        p[:, 0] = -p[:, 0]
    return BVHTree.FromPolygons([Vector(v) for v in p], [tuple(int(i) for i in t) for t in tri])


def distances(points, tree):
    out = np.empty(len(points))
    for i, v in enumerate(points):
        loc = tree.find_nearest(Vector(v))
        out[i] = loc[3] if loc and loc[3] is not None else 9.0
    return out


records = []
chunks = []
offset = 0
for item in plan["objects"]:
    o, pos, tri, mat, det = get(item["name"])
    p32 = pos.astype("<f4")
    t32 = tri.astype("<u4")
    m8 = mat.astype("u1")
    for a in (p32, t32, m8):
        chunks.append(a.tobytes())
    records.append(
        {
            "name": o.name,
            "layer": item["layer"],
            "topCollections": top_of(o),
            "collections": collections_of(o),
            "materials": [s.material.name if s.material else None for s in o.material_slots],
            "modifiers": [m.type for m in o.modifiers],
            "determinant": round(det, 6),
            "vertices": int(len(p32)),
            "triangles": int(len(t32)),
            "posOffset": offset,
            "triOffset": offset + p32.nbytes,
            "matOffset": offset + p32.nbytes + t32.nbytes,
        }
    )
    offset += p32.nbytes + t32.nbytes + m8.nbytes
    # chunks stay 4-byte aligned: pad the material bytes to a multiple of 4
    pad = (-m8.nbytes) % 4
    if pad:
        chunks.append(b"\0" * pad)
        offset += pad

# How closely is the left body a mirror of the right one? Largest distance in mm, both directions.
symmetry = []
for pair in plan.get("symmetry", []):
    left, right = pair["left"], pair["right"]
    lt, rt = bvh(left), bvh(right, mirror=True)
    lpos, rpos = get(left)[1], get(right)[1].copy()
    rpos[:, 0] = -rpos[:, 0]
    d = max(distances(rpos, lt).max(), distances(lpos, rt).max())
    symmetry.append({"left": left, "right": right, "maxMm": round(float(d) * 1000, 4)})

# Which bone does each area touch? Mean, smallest and largest distance of its vertices to every bone, in mm.
contact = []
bone_trees = {b: bvh(b) for b in plan.get("contactBones", [])}
for area in plan.get("areas", []):
    pos = get(area["name"])[1].copy()
    if area.get("mirror"):
        pos[:, 0] = -pos[:, 0]
    rows = []
    for b, tree in bone_trees.items():
        d = distances(pos, tree)
        rows.append({"bone": b, "meanMm": round(float(d.mean()) * 1000, 4), "minMm": round(float(d.min()) * 1000, 4), "maxMm": round(float(d.max()) * 1000, 4)})
    rows.sort(key=lambda r: (r["meanMm"], r["bone"]))
    entry = {"name": area["name"], "mirrored": bool(area.get("mirror")), "nearest": rows[:3]}
    if area.get("partner"):
        entry["partnerExists"] = bpy.data.objects.get(area["partner"]) is not None
    if area.get("mirror"):
        # The original, unmirrored, against the right twin of the nearest bone: what the area touches in the model.
        twin = rows[0]["bone"][:-2] + ".r"
        d = distances(get(area["name"])[1], bvh(twin))
        entry["original"] = {"bone": twin, "meanMm": round(float(d.mean()) * 1000, 4), "maxMm": round(float(d.max()) * 1000, 4)}
    contact.append(entry)

header = {
    "readWith": f"Blender {bpy.app.version_string} as a Python module, scripts off",
    "unitSystem": scene.unit_settings.system,
    "scaleLength": round(scene.unit_settings.scale_length, 6),
    "symmetry": symmetry,
    "contact": contact,
}
with open(OUT + "/raw.bin", "wb") as fh:
    for c in chunks:
        fh.write(c)
with open(OUT + "/raw.json", "w", encoding="utf8") as fh:
    json.dump({"header": header, "objects": records}, fh, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
print(f"wrote {len(records)} objects")
