# Export the shoulder and arm as small web files (issue 6)

One region, the left upper limb, becomes four small web files that a browser can load, pick from and frame: the muscles, the bones, a light set of trunk bones, and the places where the muscles attach. No page changes here. Issue 7 builds the viewer on these files.

The three acceptance lines, as given in the issue:

1. The script gives the same output when run twice. Check: `pnpm model:build` twice, compare hashes.
2. Every mesh has a stable ID, TA2 ID, source, licence and state. Check: `pnpm verify`.
3. No excluded part is present, and attachment areas are on the correct side. Check: `pnpm verify`.

## What is exported

Region `upper-limb` in `src/data/muscles.json`: 42 muscles. 40 have meshes. `ta2-2475` (articular muscle of the elbow) and `ta2-2520` (short palmar muscle) have none in the model (`docs/model-report/report.json`). They go into the manifest as `missing`, so the viewer can say so, and are never drawn.

One side in full detail: the body's left. Left is +X, as the model report showed from 118 pairs of bones. The file names and the manifest carry the region and the side, so the right side and other regions are added later as more files and more manifest entries, with no change of format.

| Layer | What | Source collection | Meshes |
| --- | --- | --- | ---: |
| `muscles` | The 40 muscles. Heads and parts are separate meshes with one muscle record each | `4: Muscular system` | 51 |
| `bones` | The free upper limb and the shoulder girdle: clavicle, scapula, humerus, radius, ulna, 8 carpals, 5 metacarpals, 14 phalanges | `1: Skeletal system` | 32 |
| `context` | Light trunk bones for orientation: manubrium and body of sternum, left ribs 1 to 12, vertebrae C7 and T1 to T12 | `1: Skeletal system` | 27 |
| `attachments` | Origin and end areas of the muscles, one mesh each | `2: Muscular insertions` | 82 |

**Why these bones.** The areas are meshes that lie on the bone surface. For every area the build measures the distance from its vertices to every bone of the limb and the context bones, and records the nearest bone and the mean distance (`bone`, `boneMeanMm`). It stops if the nearest bone of any area is not a limb bone. None of the 82 areas has a rib, the sternum or a vertebra as its nearest bone, so the context layer is only for orientation, and no muscle of this region attaches to the trunk in the model. A one-off check against all 159 bones of the model on the left side or the midline (Blender, not part of the build) found the same, once the three misplaced areas below were mirrored. The whole limb skeleton is exported, not only the bones that were touched, because a hand drawn without its lunate looks wrong. The hip bone and the skull are not exported: no muscle here attaches to them.

Four areas lie close to a bone but do not touch it as the others do (mean distance above 1 mm: `ta2-2483-l-ulnar-head-of-flexor-carpi-ulnaris-o` 1.9 mm, `ta2-2516-l-o` 1.2 mm, `ta2-2518-l-o` 3.7 mm, `ta2-2517-l-o` 4.5 mm). Their `bone` is the nearest one and may not be the bone the muscle really arises from. Only an anatomist can say. The other 75 are at 0.26 mm on average, and none is above 0.8 mm.

### Left out, and why

- **Non-muscle objects in the muscle collection.** Z-Anatomy marks them by material. The allowlist names meshes one by one, so none of them can enter by accident. Not exported: material `Bursa` (78 meshes in the whole body), `Fascia` (56), `Articular capsule` (68), `Ligament` (349 in the skeleton, joints and muscle collections). In the upper limb the collection `Muscles of upper limb` holds six meshes with the material `Ligament`, and `Fascia of upper limb` six more (counted in the model, none exported). Tendon sheaths, retinacula and the palmar aponeurosis are not muscles and are not part of this issue.
- **Areas that no muscle owns.** `Common flexor tendon.ol` and `Common extensor tendon.ol` are origin areas for several forearm muscles. Their names do not name a muscle, and saying which muscles share them needs a source that has not been opened. Left out.
- **Muscles with no area in the model.** 7 of the 40 muscles have no attachment area: `ta2-2481`, `ta2-2482`, `ta2-2506`, `ta2-2521`, `ta2-2525`, `ta2-2532`, `ta2-2534`. They have a muscle mesh and no attachment entry. This is not an error of the export.
- **Everything of the excluded groups** (see "No excluded part").
- **The right side**, and all other regions.
- **Tendon sheaths and bursae of the limb**, as above.

## Files

All new output is under `public/models/` and is committed, because CI and the deployment have no source model.

| File | Content |
| --- | --- |
| `public/models/manifest.json` | Generated, never edited by hand. Everything below about each mesh and each file |
| `public/models/upper-limb.l.<layer>.<hash>.glb` | One file per layer. The hash is the first 12 hex digits of the SHA-256 of the file, so a browser can cache it for a year |
| `public/models/CREDITS.md` | Licence, credits, what was changed, where the source and the files can be downloaded |
| `public/_headers` | `/models/*.glb` is immutable for a year |
| `scripts/model-build.mjs` | `pnpm model:build`: checks the pins, runs Blender, builds, writes. `--check` rebuilds in memory and compares |
| `scripts/export-model-source.py` | Reads the allowlisted objects from the `.blend` and writes plain arrays and measurements. No judging |
| `scripts/model-export/allowlist.json` | The only list that lets an object into an output |
| `scripts/lib/model-export.mjs` | Rules: the guard, IDs, sides, the repair rule, limits, the allowlist check |
| `scripts/lib/model-geometry.mjs` | Weld, face direction, simplify, exact distance, normals, the split of vertices along a border |
| `scripts/lib/model-gltf.mjs` | Writes and reads the GLB files (glTF-Transform, meshopt) |
| `scripts/lib/model-check.mjs`, `scripts/check-models.mjs` | `pnpm check:models`, a step of `pnpm verify`: checks the committed files |
| `scripts/tests/model-export.test.mjs` | Unit tests, each check shown to fail on a bad example |
| `tests/model-files.spec.ts` | Playwright: loads the built files with three.js in a real browser |
| `scripts/model-compare-draco.mjs`, `scripts/model-compare-crossing.mjs` | One-off measurements behind "Results". Not steps of verify |

The `.blend` and everything in `vendor-models/` are untrusted downloads and the only copy. Python runs with `-I` and a minimal environment, scripts in the file stay off, the file is opened read only and never saved. The hashes of the zip and of `Startup.blend` are the pins of `docs/specs/5-model-report.md`, checked first, and the model is looked for where that spec says (this checkout, then the main checkout). Temporary files live in the operating system's temporary folder and are removed. CI and `pnpm verify` need none of this: they read the committed files.

Packages added at exact versions (install scripts stay blocked): `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions` 4.5.1, `meshoptimizer` 1.3.0, and `draco3dgltf` 1.5.9 (only for the Draco comparison).

## The pipeline

1. `model-build.mjs` checks the pins, the allowlist (against itself, the muscle records, the model report and the official row ranges) and the bone rows (against `TA2.csv`), then starts Blender as a Python module (`export-model-source.py`, `python -I`) with the list of object names.
2. The Python side opens the file with scripts off, shows every object in memory so that modifiers of hidden objects are evaluated, and for each listed object writes the evaluated mesh (Subsurf at its viewport level, as in the model report) in world space, triangulated, with the material slot of every triangle. It also measures, with Blender's own distance code, which bone every area touches and how close the left body is to a mirror of the right one (see "Sides").
3. Node does the rest: guard, weld, orient, simplify, normals, compress, read back and measure, hash, write, manifest.

### Transforms and face direction

Blender is Z up with the front towards -Y, in metres. glTF is Y up with the front towards +Z. The conversion `(x, y, z)` to `(x, z, -y)` is a rotation; it turns the model's left (+X) into glTF's +X, which is the left of a body that faces +Z. Checked on the files: the sternum is at Z 0.03 to 0.08 m and vertebra T1 at Z -0.08 to -0.01 m. The origin stays where the model has it: X = 0 on the midline, Y = 0 at the sole of the foot. Nothing is re-centred, so region files and later body-wide files line up with no offset. The manifest says this in `coordinates`.

World matrices are baked into the vertices. All `.l` objects in the model have a mirrored (negative) scale (determinant -1; a few others scale by 10), which reverses the face direction when baked, so the triangle order is reversed for them. After that every closed mesh has a positive signed volume, and no mesh needed a second turn (`flipped` is never set). Two meshes are open in the source: the humerus (`ta2-1180-l`) and vertebra T8; their `closed` is `false` and their face direction follows the same rule. The model's own errors are not repaired.

The glTF nodes carry no rotation. Quantisation (below) puts a translation and a scale on each node, which only restore the real size: the world position of every vertex is the model's, and the manifest bounds are world bounds.

### Simplifying

Each mesh is simplified by an error limit and not by a fixed ratio, so a small hand muscle keeps its shape and a flat area loses triangles. The limit is in millimetres and depends on the layer and the size of the mesh:

| Layer | Limit |
| --- | --- |
| `muscles`, `bones` | 0.15 mm, or 0.05 % of the longest side if that is larger, at most 0.4 mm |
| `attachments` | 0.15 mm, and the outline of a patch stays in place |
| `context` | 1.0 mm |

The simplifier is meshoptimizer's. Its own error is only an estimate, so the build measures the real deviation: the largest of two numbers, the farthest source vertex from the simplified surface and the farthest simplified vertex from the source surface (exact point-to-triangle distance with a bounding-volume tree, in `model-geometry.mjs`). It tries a ladder of settings, from loose to tight, and takes the first whose measured deviation, plus the largest possible movement by quantisation, is within the limit. After the file is written it reads the file back, decodes it and measures again, so the number in the manifest (`maxDeviationMm`) includes quantisation, and the build stops if any mesh is above its limit. If no setting meets the limit, the mesh is kept as it is (`simplified: false`). This happened for one mesh, the oblique head of the adductor pollicis (450 triangles): the simplifier's estimate does not see a thin spike of 0.4 mm in the source and removes it, so the true deviation was above the limit at every setting. The measure uses vertices, so a hole between vertices would not show; the crossing check and the pictures in "Results" cover that.

Neighbouring muscles. The model's muscles already touch and overlap each other. No vertex moves by more than its limit (at most 0.2 mm for muscles), so a crossing can change by at most twice that. Measured over all pairs of muscle meshes, see "Results".

### Tendon

The model marks tendon by face: a muscle mesh has two material slots and the second is called `Tendon`. The export keeps this as the model has it:

- The vertex attribute `_TENDON` (unsigned byte, normalised, 1 for tendon and 0 for muscle) is written for every muscle mesh. A mesh whose faces never use the `Tendon` slot has the attribute with zeros only; six meshes are like that (the supraspinatus, teres minor, subscapularis, teres major, supinator and palmar interossei). Nothing is added where the model has none. The manifest says per mesh how many triangles are tendon (`tendonTriangles`): 39,096 triangles in 45 of the 51 meshes.
- The border is clean. The muscle faces and the tendon faces of a mesh are simplified separately with their common border fixed, and the border vertices are duplicated, one copy for each side. Every triangle then has the same `_TENDON` value at all three corners, so a shader that uses `step(0.5, tendon)` draws a sharp line along the border. Normals are computed before the vertices are duplicated, so the surface still looks smooth across it. The check and the browser test count mixed triangles: zero.
- Bones do the same with the model's `Cartilage` slot, in `_CARTILAGE`. This is the articular cartilage as modelled, not an addition. The context and attachment layers have no such attribute.

A glTF has one material per layer: `muscle`, `bone`, `context`, `attachment`. Their colours are placeholders; the design decides. A viewer shows tendon by reading the attribute (see "What issue 7 needs").

### Normals

Normals are made after simplifying: angle-weighted over the welded mesh, so a simplified surface has no visible facets and the border of tendon and muscle has no seam. Triangles with no area add nothing. The normals are stored as 8-bit values. The source meshes are smooth-shaded everywhere, and no crease angle is used.

### Compression

`EXT_meshopt_compression` with `KHR_mesh_quantization`: positions at 14 bits relative to each mesh's own box, normals at 8 bits, the tendon attribute at 8 bits. One material per layer, no textures. The viewer needs `MeshoptDecoder` of three.js; no Draco decoder. Meshopt was chosen against Draco on all four layers: about half the size and about seven times faster to decode (numbers in "Results").

### The same output every time

Input objects are sorted by name. No date, path, random number or run time is written to the files. Tools are pinned to exact versions in `package.json`, and the manifest names them. File names carry the hash of the contents. `pnpm model:build` twice gives byte-identical files and manifest, and `--check` rebuilds in memory and fails if the committed files differ.

## IDs

An ID is written once and never reused. IDs are lower-case ASCII with dashes.

| Thing | Form | Example |
| --- | --- | --- |
| Muscle mesh, whole | `<muscle id>-<side>` | `ta2-2457-l` (supraspinatus) |
| Muscle mesh, a head or a part | `<muscle id>-<side>-<slug of the model's part name>` | `ta2-2464-l-short-head-of-biceps-brachii` |
| Bone with its own TA2 row | `ta2-<row>-<side>` | `ta2-1180-l` (humerus) |
| Bone that has no row of its own | `ta2-<parent row>-<side>-<slug of the name>` | `ta2-1265-l-first-metacarpal-bone` |
| Attachment area | `<mesh id of the part, or of the whole muscle>-<o or e><number>` | `ta2-2464-l-short-head-of-biceps-brachii-o`, `ta2-2500-l-e3` |

Side is `l`, or `m` for a single mesh on the midline (sternum, vertebrae). `r` is reserved for the right side. `o` is an origin area and `e` is an end area. This is how Z-Anatomy names them (`Biceps brachii muscle.el`), and `kind` in the manifest says `origin` or `end`. TA2 and our texts call the end an insertion; the viewer may use either word. The model also colours these areas with materials named `Origin-...` and `End-...`. In 3 of the 82 areas the material disagrees with the name; the name decides `kind` and the manifest keeps the material's opinion as `kindConflict`: `Long head of triceps brachii.ol` and `Deep head of flexor pollicis brevis.ol` (named origin, material says end), `Adductor pollicis.el` (named end, material says origin). The model has 20 such areas in the whole body. Only an anatomist can say which is right.

**TA2 IDs of bones** come from the Z-Anatomy table (`TA2.csv`) by exact English name, and the row must be in the official TA2 Part 2 (rows 351 to 2771 except 2259, `src/data/ta2-row-index.json`). A bone that Z-Anatomy adds with a compound number such as `1265*1` has no row of its own. The manifest records the row before the asterisk, with `ta2Exact: false` and the term of that row, for example the first metacarpal bone gets row 1265 "Metacarpal bone", the third to seventh ribs row 1106 "True ribs", the finger bones rows 1277, 1278 and 1279. This is the parent's number, not the bone's. The build compares each recorded row and term with the file. `ta2Id` of a muscle mesh is the muscle's. Of a head or part, and of an attachment area, it is the muscle's too, with `ta2Exact: false`, because heads and areas have no row of their own.

**Muscle IDs** come from `src/data/muscles.json`. Names are left there: the manifest has no learner-visible text. For bones it keeps `ta2Term`, the English term of the TA2 row, only so that the row can be checked.

## The manifest

`public/models/manifest.json`, schema 1, one line for each mesh, file and muscle. About 110 KB (15 KB gzip). Top level:

- `generator` (script and tool versions), `source` (repository, commit, SHA-256 of the zip and of `Startup.blend`, licence), `coordinates` (units `m`, up `+Y`, front `+Z`, left `+X`, origin, conversion from the model, side tolerance), `compression`, `budget` (limits and actual sizes).
- `files`: for each file its `path`, `layer`, `region`, `side`, `bytes`, `sha256`, `nodes`, `triangles`.
- `muscles`: for each of the 42 muscles of the region: `id`, `ta2Id`, `state` (`from-model` or `missing`), `meshes`, `attachments` (the IDs), and `reason` for a missing one.
- `meshes`: for each mesh: `id`, `layer`, `region`, `side`, `file` (index into `files`), `node` (the node name in the file, equal to `id`), `ta2Id`, `ta2Exact`, `ta2Term` (bones), `muscleId` (muscles and areas), `part` (slug or null), `source` (`z-anatomy@4a317a3b`), `licence` (`CC-BY-SA-4.0`), `state`, `originalName` (the object name in the model), `bounds` (world min and max, metres), `triangles`, `sourceTriangles`, `limitMm`, `maxDeviationMm`, `closed`, `simplified: false` where it applies, `tendonTriangles` or `cartilageTriangles`, and for areas `kind`, `kindConflict`, `bone`, `boneMeanMm` and `repair`.
- `exclusions`: the deny rules, how many objects were checked, and every material and collection name that an exported object has.
- `evidence`: the numbers behind the side repairs (mirror symmetry, and the contact of each repaired area).

`state` is one of `from-model`, `reconstructed`, `schematic`. Everything is `from-model` except the three repaired areas, which are `reconstructed` because we changed their position (see "Sides"). The same word is written into the node's `extras` in the file, with the ID, the TA2 ID, the muscle ID, the side, the kind and the original name, so a loaded file identifies its meshes even without the manifest.

## No excluded part

Decision 0003 leaves out the inner ear, the kidney, "Brainder" and the white matter. Three things stop them:

1. **The allowlist.** Nothing is read from the model unless `allowlist.json` names its object. There is no wildcard. The allowlist is checked against the muscle records, the model report (each muscle's meshes must be exactly the ones the report lists) and the official TA2 rows.
2. **The guard.** Whatever the allowlist says, `assertAllowed` checks every name before Blender starts, and every object read from the model (its name, its materials, and every collection that holds it, at any level of the model's tree) against deny rules: inner ear (cochlea, semicircular, vestibul, labyrinth, utricle, saccule, inner and internal ear), middle ear (ossicle, malleus, incus, stapes, whose licence needs a separate check, research 03 section 3.1), kidney (kidney, renal), Brainder, white matter. A hit stops the build with the object's name. Tried for real: a kidney, a cochlea and a white-matter tract added to the allowlist each stop the build with `Excluded part: ... matches the ... rule`.
3. **The check of the committed files.** `pnpm verify` runs the same rules on every `originalName` in the manifest and in the files, on every material name and every collection name that the manifest records for the exported objects (`exclusions.materialsSeen`, `collectionsSeen`: 45 materials and 54 collections, none hit), and on the `extras` of every node.

## Sides

Left is +X, with the 2 mm tolerance of the model report. Every mesh named `l` must have its bounding-box centre more than 2 mm to the left, and every `m` mesh within 2 mm of the midline. The build refuses to write otherwise, and `pnpm verify` checks the manifest's bounds of every mesh. A bad example fails (unit test).

Of the 82 areas of these muscles that are named left, 79 are on the left. Three are not: `Pronator quadratus.el`, `Pronator quadratus.ol` and `Short head of biceps brachii.ol`. They lie 140 to 270 mm to the right of the midline, and no right-named partner exists. The model report counted them among its 54.

**The rule that repairs them, and its proof.** The model's left body is a mirror of its right body. The build measures this on 95 pairs, every exported muscle and bone that has a right twin: the largest distance from a mirrored right mesh to its left twin, in both directions, is 0.046 mm (sixth rib; `evidence.mirror`). An area that is named left, lies wholly on the right, and has no right-named partner is therefore a right area that carries the wrong name, and its mirror image (X to -X, with the face direction turned) is the left area. The build proves each repair by contact: the mirrored area must touch the left bone as closely as the original touches the right bone (within 0.05 mm), must be within 0.5 mm of that bone on average and 1 mm at the farthest, and the partner must not exist. All three pass, at a mean distance of 0.24 to 0.29 mm (the 75 areas that touch their bone have 0.26 mm on average). If any condition fails the build stops, and the area has to be left out and listed. The manifest marks them `repair: "mirrored-from-right"` and `state: "reconstructed"`.

No area of this region is within 2 mm of the midline.

## The checks of `pnpm verify`

`pnpm check:models` reads only the committed files (no Blender, no source model). It fails when any of these holds, and `scripts/tests/model-export.test.mjs` shows each failing on a bad example:

- a file's hash is not in its name, or its SHA-256 or size differs from the manifest, or a file in `public/models/` is not in the manifest, or the other way round, or a layer has no file;
- a node in a file is not in the manifest, or a manifest mesh has no node, or the triangle count, bounds, tendon or cartilage count or `extras` of a node differ from the manifest, or a triangle has mixed `_TENDON` values, or a file has a texture, a second material or no meshopt compression;
- a mesh ID is used twice or is not of the documented form; a muscle ID is not in `muscles.json`; a TA2 ID of a muscle differs from its record; a bone row is not in the official Part 2;
- a mesh lacks source, licence (must be `CC-BY-SA-4.0`), state (one of the three), side or layer, or a repaired area is not `reconstructed`;
- a muscle the manifest says is `from-model` has no mesh, a missing one has a mesh, or the 42 muscles of the region are not all listed once;
- a deny rule hits a name, a material or a collection recorded in the manifest;
- a mesh named left is not on the left by more than 2 mm;
- a mesh deviates from its source by more than its limit;
- the size limits are broken: the first view (muscles, bones, context) at most 3 MB, attachments at most 2 MB;
- `CREDITS.md` is missing or does not name the licence, BodyParts3D, Z-Anatomy and the commit;
- the manifest contains the path of a computer.

## What issue 7 needs

To load, pick, highlight and frame one muscle:

- **Load.** `fetch('/models/manifest.json')`, then load the files of the layers wanted with three.js `GLTFLoader` and `MeshoptDecoder` (`three/addons/libs/meshopt_decoder.module.js`). No Draco decoder is needed. Files are immutable by name; only the manifest should be fetched fresh. The muscles file is 654 KB, and the first view (muscles, bones, context) 958 KB. Load the attachments file when the learner asks for it.
- **Find.** `scene.getObjectByName(id)` in a loaded file finds a mesh by its manifest ID. A muscle's meshes are `manifest.muscles[i].meshes`, its areas `manifest.muscles[i].attachments`. A muscle with `state: "missing"` has no mesh: show it as missing.
- **Pick.** Raycast against the objects of the muscle layer. The name of the hit object is the mesh ID, and `object.userData` holds the node `extras` (three.js puts them there), including `muscleId`. A head is its own mesh, so the pick returns the head, and the muscle is `userData.muscleId`.
- **Highlight.** The material is shared by every mesh of a layer. Clone it for the mesh to highlight (`mesh.material = mesh.material.clone()`), or swap in a second material, and never change the shared one.
- **Frame.** Take `bounds` (world, metres) of the mesh, or the union of the meshes of the muscle, from the manifest before the file is loaded; centre the camera on the box and set the distance from its size and the field of view. The browser test proves the manifest bounds equal the loaded objects' boxes to 0.05 mm, and that a camera placed this way sees the whole box.
- **Tendon.** Read the attribute `_TENDON` (three.js names it `_tendon`, values 0 and 1) in a patched `MeshStandardMaterial`: in `onBeforeCompile` add `attribute float _tendon; varying float vTendon;` and mix `diffuseColor.rgb` with the tendon colour by `step(0.5, vTendon)` after `#include <color_fragment>`. The colours belong to the design, not to the export. Bones have `_cartilage` the same way.
- **Coordinates.** Y up, front +Z, left +X, metres. Meshes are in place, with no transform of their own except the lossless one of the quantisation (three.js applies it).
- **Areas.** They overlap the bone surface (0.2 mm from it on average): draw them with a polygon offset to avoid z-fighting. `kind` (`origin` or `end`) is in the manifest and in `extras`; the material is one for the layer. `bone` names the bone the area is nearest to. `kindConflict` and a `boneMeanMm` above 1 are open questions for an anatomist, listed above.
- **State.** Show `reconstructed` differently from `from-model` (decision 0003). Here only three areas are `reconstructed`; no mesh is `schematic`.
- **Right side and other regions.** Add files named `<region>.<side>.<layer>.<hash>.glb` and entries in the same manifest. For the right side, mirror the allowlist: the left body is an exact mirror of the right one in the model, and `evidence.mirror` shows how exact.

## Testing

- `scripts/tests/model-export.test.mjs` (in `pnpm test:unit`): the guard and the allowlist (a deny hit stops the build, also when the allowlist names the object); names and IDs; side rules; the repair rule on good and bad examples; weld, face direction and negative scale on a cube; simplification and the exact measuring of deviation on cases with a known answer; normals on a sphere; the tendon border (no mixed triangle, duplicated border vertices with equal position and normal, border vertices unmoved); a file written twice is byte-identical; each check of `pnpm check:models` failing on a bad example (about 50 of them); and that the committed manifest is the generated text.
- `tests/model-files.spec.ts` (desktop and phone, against the built site). It adds no page to the site: a document made by the test loads three.js from `node_modules` and the files from `/models/`. It checks that the nodes are the manifest's meshes and the files are cached as immutable, that the manifest bounds equal the loaded boxes and a camera framed from the manifest sees a head whole, that a ray from 1 cm outside picks every one of the 51 muscle meshes first and gives its muscle ID, that each layer has one material and a highlight on one mesh leaves another unchanged, that the short head of the biceps has `_tendon` values of 0 and 1 with no mixed triangle and the supraspinatus has zeros, and that all 82 areas are on the left, each with a bone of the limb. Run against a manifest with one bound and one ID changed, it fails.
- The same output twice: `pnpm model:build` run twice, then the hashes of the five files compared. The result is below.

## Results

Measured on the pinned model (Blender 5.3.1, glTF-Transform 4.5.1, meshoptimizer 1.3.0).

| File | Meshes | Triangles (source to output) | Bytes | gzip | Brotli | Largest deviation (limit) |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| `muscles` | 51 | 122,746 to 117,346 | 654,120 | 454,957 | 425,034 | 0.165 mm (0.15 to 0.197) |
| `bones` | 32 | 46,856 to 24,774 | 192,216 | 114,431 | 106,587 | 0.148 mm (0.15 to 0.4) |
| `context` | 27 | 121,413 to 13,977 | 111,940 | 67,832 | 62,890 | 0.962 mm (1.0) |
| `attachments` | 82 | 125,892 to 26,200 | 252,716 | 125,603 | 116,683 | 0.147 mm (0.15) |
| First view (first three) | 110 | 156,097 | 958,276 | 637,220 | 594,511 | |
| `manifest.json` | | | 111,881 | 15,401 | 10,770 | |

The first view is 0.91 MB against a limit of 3 MB, the attachments 0.24 MB against 2 MB. The muscles keep almost all their triangles because the limit of 0.15 to 0.2 mm is tight against meshes that are already coarse; the bones, the context and the areas lose most.

- **Deviation.** Largest deviation of any mesh from its source, measured on the decoded files: 0.165 mm for a muscle, 0.962 mm for the trunk context. Every mesh is within its limit.
- **Output twice.** `pnpm model:build` run twice; `shasum -a 256` of all five files was identical both times (manifest `385337ef…`, muscles `1c935339…`, bones `63d51b0f…`, context `5f2335ea…`, attachments `78db8c63…`).
- **Meshopt against Draco** (`node scripts/model-compare-draco.mjs`, size in KB, decode time in Node for one file, so only the order counts):

  | Layer | meshopt raw / gzip / Brotli | decode | Draco raw / gzip / Brotli | decode |
  | --- | --- | ---: | --- | ---: |
  | muscles | 639 / 445 / 415 | 4 ms | 1,168 / 950 / 898 | 29 ms |
  | bones | 188 / 112 / 104 | 1 ms | 318 / 224 / 211 | 7 ms |
  | context | 109 / 66 / 61 | 1 ms | 189 / 135 / 128 | 4 ms |
  | attachments | 247 / 123 / 114 | 2 ms | 406 / 250 / 236 | 8 ms |

  The research found Draco smaller on dense anatomy; on these meshes, with the same 14-bit positions, meshopt is about half the size and several times faster to decode. Draco needs a second decoder (wasm) on the page as well.
- **Crossing** (`node scripts/model-compare-crossing.mjs`): of 1,132 ordered pairs of muscle meshes with overlapping boxes, 243 have vertices inside another muscle in the source. Vertices inside another muscle: 6,901 in the source and 7,003 in the output. Deepest crossing: 7.322 mm in the source and 7.325 mm in the output. Largest increase in depth for any pair: 0.063 mm (oblique head of the adductor pollicis inside the opponens pollicis). So the output crosses no more than the source.
- **Pictures** (source on the left, output on the right, three.js with studio light on a dark stage, tendon in pale, drawn with a one-off page that is not in the repository): front, back and both sides at region level, and close-ups of the short head of the biceps, the flexor digitorum superficialis, the supraspinatus, the abductor pollicis brevis and the opponens digiti minimi. The silhouettes and the tendon borders are the same. The tendon border is sharp and has no seam. The abductor pollicis brevis and the other small hand muscles are coarse in the model itself (300 to 700 vertices), and the output is as coarse as the source and no coarser.
- **Sides.** 192 of 192 meshes are on the correct side by the 2 mm rule. Three areas were repaired (above).
- **Browser.** The 12 Playwright runs (6 tests, desktop and phone) pass. Loading all four files and decoding them took under a second in headless Chromium here.

## Limits and open questions

- Names, shapes and placement of the muscles are the model's. The model report says that nobody has checked them against an anatomy source, and this issue does not change that. The meshes are `from-model`, not reviewed by an anatomist.
- Three areas have a name and a material that disagree, four lie more than 1 mm from their nearest bone, and the two areas named "Common ..." belong to no muscle. These need an anatomist.
- The measure of deviation uses vertices, not interior points. One mesh is kept unsimplified because the simplifier's estimate missed a spike.
- The `.blend` has two open meshes in this region (humerus, vertebra T8). They are exported as they are.
- The five placeholder colours in the files are not a design.
- Z-Anatomy content from 2027 is non-commercial only (decision 0003). The pinned file is from before; do not update the pin without a new licence check.
- Decision 0002 says model files go on R2 because static assets are limited to 25 MiB per file. These files are far below that (the largest is 0.6 MB), so they are served as static assets for now. The address of the manifest is the only thing a viewer needs to configure if that changes.
