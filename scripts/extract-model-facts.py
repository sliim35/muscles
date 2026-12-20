# Reads the pinned Z-Anatomy Startup.blend and writes plain facts about its meshes as JSON.
# Usage: python -I extract-model-facts.py <Startup.blend> <out.json>
# Needs the bpy module (see docs/specs/5-model-report.md). It never saves the .blend and
# never runs anything stored in it: scripts, text blocks and drivers stay off.
# Judging the facts is not done here; scripts/model-report.mjs does that.
import hashlib
import json
import re
import statistics
import sys

import bpy  # noqa: E402  must come first: it registers bmesh and mathutils

import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

BLEND, OUT = sys.argv[-2], sys.argv[-1]
MUSCLES = "4: Muscular system"
INSERTIONS = "2: Muscular insertions"
SKELETON = "1: Skeletal system"
DETAILED = (MUSCLES, INSERTIONS)

bpy.context.preferences.filepaths.use_scripts_auto_execute = False
bpy.ops.wm.open_mainfile(filepath=BLEND, load_ui=False, use_scripts=False)

scene = bpy.context.scene
view_layer = bpy.context.view_layer

# Show everything in memory (never saved) so that the modifiers of hidden objects are evaluated.
def show_all(layer):
    for child in layer.children:
        show_all(child)
    layer.hide_viewport = False
    layer.collection.hide_viewport = False


show_all(view_layer.layer_collection)
for obj in bpy.data.objects:
    obj.hide_viewport = False
    try:
        obj.hide_set(False)
    except RuntimeError:
        pass  # not in this view layer

top = {c.name: c for c in scene.collection.children}
depsgraph = bpy.context.evaluated_depsgraph_get()


def r(x, n=5):
    return round(float(x), n)


def mesh_stats(me, matrix):
    """Counts and volume of one mesh in world space. Volume is in cm3 (1 Blender unit = 1 m)."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.transform(matrix)
    boundary = nonmanifold = noncontiguous = 0
    for e in bm.edges:
        n = len(e.link_faces)
        if n == 1:
            boundary += 1
        elif n > 2:
            nonmanifold += 1
        elif n == 2 and not e.is_contiguous:
            noncontiguous += 1
    verts = [v.co.copy() for v in bm.verts]
    loose = sum(1 for v in bm.verts if not v.link_edges)
    out = {
        "verts": len(verts),
        "faces": len(bm.faces),
        "boundaryEdges": boundary,
        "nonManifoldEdges": nonmanifold,
        "inconsistentEdges": noncontiguous,
        "looseVerts": loose,
    }
    if verts:
        mn = Vector((min(v.x for v in verts), min(v.y for v in verts), min(v.z for v in verts)))
        mx = Vector((max(v.x for v in verts), max(v.y for v in verts), max(v.z for v in verts)))
        out["boundsMin"] = [r(c) for c in mn]
        out["boundsMax"] = [r(c) for c in mx]
    closed = bool(bm.faces) and boundary == 0 and nonmanifold == 0 and noncontiguous == 0
    out["closed"] = closed
    vol = bm.calc_volume(signed=True) if bm.faces else 0.0
    if matrix.determinant() < 0:
        vol = -vol  # a mirrored object (negative scale) flips the winding in world space
    out["volumeCm3"] = r(vol * 1e6, 3)
    bm.free()
    return out


def modifier_text(o):
    parts = []
    for m in o.modifiers:
        t = m.type
        if t == "SUBSURF":
            t += f":{m.levels}"
        if not m.show_viewport:
            t += ":off"
        parts.append(t)
    return parts


member_of = {}
for name, c in top.items():
    for obj in c.all_objects:
        member_of.setdefault(obj.name, []).append(name)


def top_collections(o):
    return member_of.get(o.name, [])


meshes = []
others = {}
groups_of = {}
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    tops = top_collections(o) or ["(none)"]
    cname = tops[0]
    if cname not in DETAILED:
        others.setdefault(cname, []).append(o.name)
        continue
    ev = o.evaluated_get(depsgraph)
    me_ev = ev.to_mesh()
    base_full = mesh_stats(o.data, o.matrix_world)
    base = {k: base_full[k] for k in ("verts", "faces", "closed", "volumeCm3")}
    after = mesh_stats(me_ev, o.matrix_world)
    ev.to_mesh_clear()
    row = {
        "name": o.name,
        "collection": cname,
        "otherCollections": sorted(set(tops[1:])),
        "groups": sorted(c.name for c in o.users_collection if c.name not in top),
        "modifiers": modifier_text(o),
        "scale": [r(c, 4) for c in o.matrix_world.to_scale()],
        "base": base,
        "evaluated": after,
    }
    meshes.append(row)

meshes.sort(key=lambda m: (m["collection"], m["name"]))
for k in others:
    others[k].sort()

counts = {}
for c in DETAILED:
    objs = [o for o in top[c].all_objects if o.type == "MESH"]
    counts[c] = {
        "meshObjects": len(objs),
        "withoutModifiers": sum(1 for o in objs if not o.modifiers),
        "fontObjects": sum(1 for o in top[c].all_objects if o.type == "FONT"),
        "otherObjects": len([o for o in top[c].all_objects if o.type not in ("MESH", "FONT")]),
    }

# Reference facts for the side convention: bones and paired organs, in world X and Z
def centre_of(o):
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    if not pts:
        return None
    xs = [p.x for p in pts]
    zs = [p.z for p in pts]
    return ((min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2)


pairs = {}
for o in top[SKELETON].all_objects:
    m = re.match(r"(.+)\.([lr])$", o.name)
    if m and o.type == "MESH":
        c = centre_of(o)
        if c:
            pairs.setdefault(m.group(1), {})[m.group(2)] = c[0]
both = {k: v for k, v in pairs.items() if "l" in v and "r" in v}
mids = [(v["l"] + v["r"]) / 2 for v in both.values()]
reference = {
    "skeletonPairs": len(both),
    "skeletonLeftXGreaterThanRight": sum(1 for v in both.values() if v["l"] > v["r"]),
    "skeletonLeftXSmallerThanRight": sum(1 for v in both.values() if v["l"] < v["r"]),
    "midlineX": r(statistics.median(mids)),
    "midlineXSpread": [r(min(mids)), r(max(mids))],
    "organs": {},
}
for name in ("Inferior lobe of left lung", "Inferior lobe of right lung", "Liver", "Spleen", "Stomach", "Heart", "Gallbladder", "Vermiform appendix", "Left kidney", "Right kidney"):
    o = bpy.data.objects.get(name)
    if o is not None and o.type == "MESH":
        c = centre_of(o)
        if c:
            reference["organs"][name] = r(c[0])
for o in bpy.data.objects:
    if o.type == "MESH" and o.name in ("Heart", "Left ventricle", "Right ventricle"):
        c = centre_of(o)
        if c:
            reference["organs"][o.name] = r(c[0])

skel_z = []
for o in top[SKELETON].all_objects:
    if o.type == "MESH":
        for v in o.bound_box:
            skel_z.append((o.matrix_world @ Vector(v)).z)

sha = hashlib.sha256()
with open(BLEND, "rb") as fh:
    blend_header = fh.read(12).decode("ascii", "replace")
    fh.seek(0)
    for chunk in iter(lambda: fh.read(1 << 20), b""):
        sha.update(chunk)

header = {
    "type": "header",
    "schema": 1,
    "source": {
        "file": "Z-Anatomy/Startup.blend",
        "sha256": sha.hexdigest(),
        "blendHeader": blend_header,
        "readWith": f"Blender {bpy.app.version_string} as a Python module, scripts off",
    },
    "scene": {
        "unitSystem": scene.unit_settings.system,
        "scaleLength": r(scene.unit_settings.scale_length, 6),
        "displayLengthUnit": scene.unit_settings.length_unit,
        "skeletonZRangeM": [r(min(skel_z)), r(max(skel_z))],
        "objects": len(bpy.data.objects),
        "libraries": len(bpy.data.libraries),
        "textBlocks": len(bpy.data.texts),
    },
    "counts": counts,
    "reference": reference,
}


def line(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


# One JSON object per line: a change in the model shows up as a changed line in a diff.
with open(OUT, "w", encoding="utf8") as fh:
    fh.write(line(header) + "\n")
    for m in meshes:
        fh.write(line({"type": "mesh", **m}) + "\n")
    fh.write(line({"type": "others", "names": others}) + "\n")
print(f"wrote {len(meshes)} meshes")
