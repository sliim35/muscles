# Export the shoulder and arm as small web files (issue 6)

One region, the left upper limb, becomes a few small web files that a browser can load, pick from and frame: bones, the 40 muscles that have a mesh, and the places where those muscles attach. No page changes here. Issue 7 builds the viewer on these files.

The three acceptance lines, as given in the issue:

1. The script gives the same output when run twice. Check: `pnpm model:build` twice, compare hashes.
2. Every mesh has a stable ID, TA2 ID, source, licence and state. Check: `pnpm verify`.
3. No excluded part is present, and attachment areas are on the correct side. Check: `pnpm verify`.

## What is exported

Region `upper-limb` in `src/data/muscles.json`: 42 muscles. 40 have meshes. `ta2-2475` (articular muscle of the elbow) and `ta2-2520` (short palmar muscle) have none in the model (`docs/model-report/report.json`). They go into the manifest as `missing`, so the viewer can say so, and are never drawn.

One side in full detail: the body's left. Left is +X, as the model report showed from 118 pairs of bones. The file names and the manifest carry the region and the side, so the right side and other regions are added later as more files and more manifest entries, with no change of format.

| Layer | What | Source collection |
| --- | --- | --- |
| `muscles` | The 40 muscles, 51 meshes (heads and parts are separate meshes, one muscle record each) | `4: Muscular system` |
| `bones` | The free upper limb and the shoulder girdle: clavicle, scapula, humerus, radius, ulna, 8 carpals, 5 metacarpals, 14 phalanges | `1: Skeletal system` |
| `context` | Light bones of the trunk for orientation: manubrium and body of sternum, left ribs 1 to 12, vertebrae C7 and T1 to T12 | `1: Skeletal system` |
| `attachments` | Origin and end areas of the muscles, one mesh each | `2: Muscular insertions` |

Why these bones. The areas are meshes that lie on the bone surface. The build measures, for every area, the distance from its vertices to every bone of the limb (`bone` and `boneMeanMm` in the manifest). Every shipped area has its nearest bone among the exported limb bones. No area of these muscles touches a rib, the sternum, a vertebra, the hip bone or the skull once the three wrongly placed areas below are repaired. That is why the context layer is only for orientation, and says so. The whole limb skeleton is exported and not only the bones that were touched, because a hand drawn without its lunate looks wrong.

### Left out, and why

- **Non-muscle objects in the muscle collection.** Z-Anatomy marks them by material. The allowlist names meshes one by one, so none of them can enter by accident: `Bursa` (78 meshes in the whole body), `Fascia` (56), `Articular capsule` (68) and `Ligament` (349 in the skeleton, joints and muscle collections). In the upper limb the collection `Muscles of upper limb` holds six meshes with the material `Ligament`, and `Fascia of upper limb` six more. None is exported. Tendon sheaths, retinacula and the palmar aponeurosis are not muscles and are not part of this issue.
- **Areas that no muscle owns.** `Common flexor tendon.ol` and `Common extensor tendon.ol` are origin areas for several forearm muscles. Their name names no muscle, and to say which muscles share them needs a source that has not been opened. Left out, listed here.
- **Attachment areas of the other 17 muscle meshes.** The model has no area for them (the model report found 705 areas for the whole body). They have a muscle and no attachment layer entry.
- **Everything of the excluded groups** (see "No excluded part").
- **The right side**, and all other regions.

## Files

All new output is under `public/models/` and is committed, because CI and the deployment have no source model.

| File | Content |
| --- | --- |
| `public/models/manifest.json` | Generated. Everything below about each mesh and each file |
| `public/models/upper-limb.l.<layer>.<hash>.glb` | One file per layer. The hash is the first 12 hex digits of the SHA-256 of the file, so a browser can cache it for a year |
| `public/models/CREDITS.md` | Licence, credits, what was changed, where the source and the files can be downloaded |
| `public/_headers` | `/models/*.glb` immutable for a year |
| `scripts/model-build.mjs` | `pnpm model:build`: checks the pins, runs Blender, builds, writes |
| `scripts/export-model-source.py` | Reads the allowlisted objects from the `.blend` and writes plain arrays. No judging |
| `scripts/model-export/allowlist.json` | The only list that lets an object into an output |
| `scripts/lib/model-export.mjs` | Pure functions: the guard, side rules, simplification, normals, measuring, manifest |
| `scripts/check-models.mjs` | `pnpm check:models`, a step of `pnpm verify`: checks the committed files |
| `scripts/tests/model-export.test.mjs` | Unit tests, each check shown to fail on a bad example |
| `tests/model-files.spec.ts` | Playwright: loads the built files with three.js in a real browser |

The `.blend` and everything in `vendor-models/` are untrusted downloads and the only copy. Python runs with `-I`, scripts in the file stay off, the file is opened read only and never saved. The hash of the zip and of `Startup.blend` are the pins of `docs/specs/5-model-report.md`, checked first. Temporary files live in the operating system's temporary folder and are removed.

## The pipeline

1. `model-build.mjs` checks the pins and the allowlist, then starts Blender as a Python module (`export-model-source.py`, `python -I`) with the list of object names.
2. The Python side opens the file with scripts off, shows every object in memory so that modifiers of hidden objects are evaluated, and for each listed object writes the evaluated mesh (Subsurf at its viewport level, as in the model report) in world space, triangulated, with the material slot of every triangle. It also measures, with Blender's own distance code, which bone every area touches and how close the left body is to a mirror of the right one (see "Sides").
3. Node does the rest, with `@gltf-transform` and `meshoptimizer`: weld, orient, simplify, normals, compress, hash, write, manifest.

### Transforms and face direction

Blender is Z up, front towards -Y, metres. glTF is Y up, front towards +Z, metres. The conversion is `(x, y, z)` to `(x, z, -y)`. It turns the model's left (+X) into glTF's +X, which is the left of a body that faces +Z. The origin stays where the model has it: X = 0 on the midline, Y = 0 at the sole of the foot, Z = 0 at the plane between front and back that the model uses. Nothing is re-centred, so region files and later body-wide files line up with no offset. The manifest says this in `coordinates`.

World matrices are baked into the vertices. All `.l` objects in the model have a mirrored (negative) scale. A negative scale reverses the face direction when the transform is baked, so the triangle order is reversed for these objects. After that, every closed mesh must have a positive signed volume. If a closed mesh still has a negative volume, it is turned and the manifest says `flipped`. No node in the output has a scale or a transform.

### Simplifying

Each mesh is simplified by an error limit and not by a fixed ratio, so a small hand muscle keeps its shape and a long forearm muscle loses triangles where it is flat. The limit is in millimetres and depends on the layer and the size of the mesh (table below). The simplifier is meshoptimizer's. Its own error is only an estimate, so after simplifying the build measures the real deviation as the larger of two numbers: the farthest source vertex from the simplified surface, and the farthest simplified vertex from the source surface. It uses a bounding-volume tree and exact point-to-triangle distance, on the mesh after compression and decoding, so quantisation is included. If the measured deviation is above the limit, the build tries again with a smaller estimate. The manifest keeps the source triangle count, the output count and the measured deviation of every mesh. A mesh that cannot meet its limit stops the build.

| Layer | Limit |
| --- | --- |
| `muscles` | 0.15 mm, or 0.05 % of the longest side if that is larger, at most 0.4 mm |
| `bones` | the same |
| `attachments` | 0.15 mm, and the outline of a patch is kept in place |
| `context` | 1.0 mm |

Neighbouring muscles. The model's muscles already touch and overlap each other. The build does not move any vertex by more than the limit, so it cannot make two muscles cross more than they do in the source. The test compares crossing depth source against output (the number is in "Results").

### Tendon

The model marks tendon by face: a muscle mesh has two material slots and the second is called `Tendon`. The export keeps this exactly as the model has it:

- The vertex attribute `_TENDON` (unsigned byte, normalised, 1 for tendon and 0 for muscle) is written for muscle meshes. A mesh whose faces never use the `Tendon` slot (the supraspinatus, for example) has the attribute with all zeros. Nothing is added where the model has none. The manifest says per mesh how many triangles are tendon.
- The border is clean: the muscle faces and the tendon faces of a mesh are simplified separately with their common border fixed, and the border vertices are duplicated, one copy for each side. Every triangle then has the same `_TENDON` value at all three corners, so a shader that uses `step(0.5, tendon)` draws a sharp line along the border. Normals are computed before the vertices are duplicated, so the surface still looks smooth across the border.
- Bones do the same with the model's `Cartilage` slot, in `_CARTILAGE`. This is the articular cartilage as modelled, not an addition.

A glTF has one material per layer: `muscle`, `bone`, `context`, `attachment`. A viewer shows tendon by reading the attribute (see "What issue 7 needs").

### Normals

Normals are made after simplifying: angle-weighted, over the welded mesh, so a simplified surface has no visible facets and the border of tendon and muscle has no seam. Triangles with a collapsed area are removed first. Normals are stored as 8-bit values. The source meshes are smooth-shaded everywhere, and no crease angle is used.

### Compression

`EXT_meshopt_compression` with `KHR_mesh_quantization`: positions at 14 bits relative to each mesh's own box, normals at 8 bits, the tendon attribute at 8 bits. Meshopt was chosen against Draco on the muscle layer, with the numbers in "Results". The viewer needs `MeshoptDecoder` of three.js. One material per layer, no textures.

### The same output every time

Input objects are sorted by name. No date, path, random number or run time is written to the files. Tools are pinned to exact versions in `package.json`, and the manifest names them. The file names carry the hash of the contents. `pnpm model:build` twice gives byte-identical files and manifest, and `--check` rebuilds in memory and fails if the committed files differ.

## IDs

An ID is written once and never reused. IDs are lower-case ASCII with dashes.

| Thing | Form | Example |
| --- | --- | --- |
| Muscle mesh, whole | `<muscle id>-<side>` | `ta2-2457-l` (supraspinatus) |
| Muscle mesh, a head or a part | `<muscle id>-<side>-<slug of the model's part name>` | `ta2-2464-l-short-head-of-biceps-brachii` |
| Bone with its own TA2 row | `ta2-<row>-<side>` | `ta2-1180-l` (humerus) |
| Bone that has no row of its own | `ta2-<parent row>-<side>-<slug of the name>` | `ta2-1265-l-first-metacarpal-bone` |
| Attachment area | `<mesh id of the part, or muscle id>-<o or e><number>` | `ta2-2464-l-short-head-of-biceps-brachii-o` |

Side is `l`, `r`, or `m` for a single mesh on the midline (sternum, vertebrae). `o` is an origin area and `e` is an end area. This is how Z-Anatomy names them: `Biceps brachii muscle.el`. The materials of these areas are `Origin-...` for `o` and `End-...` for `e`, and the build fails if any area breaks that. TA2 and our texts call the end an insertion; the viewer may use either word.

**TA2 IDs of bones** come from the Z-Anatomy table (`TA2.csv`) by exact English name, and the row must be in the range of the official TA2 Part 2 (rows 351 to 2771, `src/data/ta2-row-index.json`). A bone that Z-Anatomy adds with a compound number such as `1265*1` has no row of its own: the manifest records the row before the asterisk, with `ta2Exact: false` and the term of that row, for example the first metacarpal bone gets row 1265 "Metacarpal bone". The fifth rib gets row 1106 "True ribs". This is the parent's number, not the bone's. Rows were read from the file and never from memory; the build compares each recorded row and term with the file.

**Muscle IDs** come from `src/data/muscles.json`. Names are left there: the manifest has no learner-visible text. For bones it keeps `ta2Term`, the English term of the TA2 row, only so that the row can be checked.

## The manifest

`public/models/manifest.json`, version 1, written by the script and never edited by hand. Top level:

- `schema`, `generator` (tool versions), `source` (repository, commit, SHA-256 of the zip and of `Startup.blend`, licence), `coordinates` (units `m`, up `+Y`, front `+Z`, left `+X`, origin, Blender-to-glTF conversion), `compression`.
- `files`: for each file its `path`, `layer`, `region`, `side`, `bytes`, `sha256`, `nodes`, `triangles`.
- `muscles`: for each muscle of the region: `id`, `ta2Id`, `state: "from-model"` or `"missing"`, `meshes` (the IDs), `reason` for missing ones.
- `meshes`: for each mesh: `id`, `layer`, `region`, `side`, `file` (index into `files`), `node` (the node name in the file, equal to `id`), `ta2Id`, `ta2Exact`, `ta2Term` (bones), `muscleId` (muscles and attachments), `part` (slug, or null), `source`, `licence`, `state`, `originalName`, `bounds` (min and max, metres), `triangles`, `sourceTriangles`, `maxDeviationMm`, `tendonTriangles` or `cartilageTriangles`, and for areas `kind`, `bone`, `boneMeanMm`, `repair`.
- `exclusions`: the deny rules and what was checked.
- `evidence`: the numbers behind the side repairs.

`state` is one of `from-model`, `reconstructed`, `schematic`. Everything here is `from-model` except the three repaired areas, which are `reconstructed` because we changed their position (see "Sides"). The same word is written into the node's `extras` in the file, with the ID, the TA2 ID, the side and the original name, so a loaded file identifies its meshes even without the manifest.

## No excluded part

Decision 0003 leaves out the inner ear, the kidney, "Brainder" and the white matter. Two things stop them:

1. **The allowlist.** Nothing is read from the model unless `allowlist.json` names its object, and every entry has a layer, an ID source and a reason. There is no wildcard.
2. **The guard.** Before any object is written, `assertAllowed` checks it against deny rules, whatever the allowlist says: the object name (cochlea, semicircular, vestibul, labyrinth, utricle, saccule, ear ossicles, kidney, renal, Brainder, white matter), the materials of the object (`White matter`, anything with `Brainder`), and every collection of the model that holds the object, at any level (the ones whose names contain those words). A deny hit stops the build with the object's name. The committed manifest is checked with the same rules by `pnpm verify`, and the test adds a kidney, a cochlea, a white-matter tract and a Brainder object to the allowlist on purpose and shows the build refuses each. Middle-ear bones are denied too, because their licence needs a separate check (research 03, section 3.1).

## Sides

Left is +X, with a tolerance of 2 mm (the rule of the model report). Every mesh in a file named `l` must have its bounding box centre more than 2 mm on the left. `pnpm verify` checks this against the manifest's bounds for every mesh, and the same check on a bad example fails.

Of the 66 areas of these muscles that are named left, 3 are on the wrong side: `Pronator quadratus.el`, `Pronator quadratus.ol` and `Short head of biceps brachii.ol`. They lie 140 to 270 mm on the right of the midline, and no right-named partner exists. The model report counted them among its 54.

The rule that repairs them, and its proof. The model's left body is a mirror of its right body. The build measures this for every bone and muscle that is exported: the largest distance from a mirrored right mesh to its left twin is below 0.04 mm (`evidence.mirror` in the manifest). An area that is named left, lies wholly on the right, and has no partner is therefore a right area that carries the wrong name. Its mirror image (X to -X, face direction turned) is the left area. The build proves each repair by contact: the repaired area must touch the left bone at the same mean distance as the original touches the right bone, within 0.05 mm, and must be within 0.5 mm of that bone on average and within 1 mm at the farthest. The three repaired areas are 0.25 to 0.29 mm from their bone, and the other 63 areas are about 0.2 mm. If any of this fails, the area is left out and listed. The manifest marks them `repair: "mirrored-from-right"` and `state: "reconstructed"`.

The other 63 areas have their centre more than 2 mm on the left and are shipped as they are. No area of this region is within 2 mm of the midline.

## No excluded part, sides, and everything else: the checks of `pnpm verify`

`pnpm check:models` reads only the committed files (no Blender, no source model). It fails when any of these holds, and `scripts/tests/model-export.test.mjs` shows each failing on a bad example:

- a file's hash is not in its name, or its SHA-256 or size differs from the manifest, or a file in `public/models/` is not in the manifest, or the other way round;
- a node in a file is not in the manifest, or a manifest mesh has no node, or the triangle count, bounds, tendon count or `extras` of a node differ from the manifest;
- a mesh ID is used twice or is not of the documented form; a muscle ID is not in `muscles.json`; a TA2 ID of a muscle differs from its record; a bone row is outside the official Part 2 range;
- a mesh lacks source, licence (must be `CC-BY-SA-4.0`), state (one of the three), side or layer;
- a muscle that the manifest says is `from-model` has no mesh, a missing one has a mesh, or the 42 muscles of the region are not all listed once;
- a deny rule hits a name, a material or a collection recorded in the manifest;
- a mesh named left is not on the left by more than 2 mm;
- the size limits are broken: the first view (muscles, bones and context) at most 3 MB, attachments at most 2 MB;
- `CREDITS.md` is missing.

## What issue 7 needs

To load, pick, highlight and frame one muscle:

- **Load.** `fetch('/models/manifest.json')`, then load the files of the layers wanted with three.js `GLTFLoader` and `MeshoptDecoder` (`three/addons/libs/meshopt_decoder.module.js`). No Draco decoder is needed. Files are immutable by name; only the manifest is fetched fresh.
- **Find.** `scene.getObjectByName(id)` in a loaded file finds a mesh by its manifest ID. The mapping from a muscle to its meshes is `manifest.muscles[i].meshes`. A muscle with `state: "missing"` has no mesh: show it as missing.
- **Pick.** Raycast against the objects of the muscle layer. The name of the hit object is the mesh ID; `object.userData` holds the node `extras` (three.js puts them there), including `muscleId`. A head of a muscle is its own mesh, so the pick returns the head and the muscle's ID is `userData.muscleId`.
- **Highlight.** The material is shared by every mesh of a layer. Clone it for the mesh to highlight, or use a second material and swap, and never change the shared one.
- **Frame.** Take `bounds` of the mesh (or of all meshes of the muscle) from the manifest before the file is loaded, centre the camera on the box and set the distance from its size and the field of view. The test proves the manifest bounds equal the loaded object's box.
- **Tendon.** Reading the attribute `_TENDON` (three.js names it `_tendon`) in a patched `MeshStandardMaterial`: `onBeforeCompile` adds `attribute float _tendon; varying float vTendon;` and mixes `diffuse` with the tendon colour by `step(0.5, vTendon)`. The colours belong to the design, not to the export.
- **Coordinates.** Y up, front +Z, left +X, metres. Muscles and areas of the left side are already in place, with no transform.
- **Areas** overlap the bone surface: draw them with a polygon offset or a tiny scale to avoid z-fighting. Materials of areas are two: origin and end are told apart by `kind` in the manifest and in `extras`.
- **Missing muscles** and **open questions** are in the manifest and in "Open questions" below.

## Testing

- `scripts/tests/model-export.test.mjs`: the guard and the allowlist (a deny hit stops the build, also when the allowlist names the object); names and IDs; side rules, the repair rule on good and bad examples; simplification and the measuring of deviation on a small mesh with a known answer; normals; the tendon border (no triangle with mixed values); winding and negative scale on a cube; the manifest checks, each failing on a bad example; and that the committed files match the committed manifest.
- `tests/model-files.spec.ts`: Playwright on the built site, desktop and phone. It adds no page to the site: a document made by the test itself loads three.js from `node_modules` and the files from `/models/`. It loads the manifest and every file, checks that nodes equal the manifest, that the manifest bounds equal the loaded boxes, that one head (short head of biceps brachii) has `_tendon` values of 0 and 1 and never a mixed triangle, picks every muscle mesh with a ray, highlights one without changing another, and frames one by its bounds.
- The same output twice: `pnpm model:build` is run twice and the hashes are compared (done by hand, with the result in "Results", and by `--check`, which needs the source model).

## Results

(Filled in at the end of the work.)

## Limits and open questions

- Names, shapes and placement of muscles are the model's. The model report says that nobody has checked them against an anatomy source, and this issue does not change that. The 40 meshes are `from-model`, not reviewed.
- Z-Anatomy content from 2027 is non-commercial only (decision 0003). The pinned file is from before.
- The areas are exported as the model has them, apart from the three repaired. The 17 muscle meshes without an area are not a mistake of the export.
