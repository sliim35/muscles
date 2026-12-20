# Export the shoulder and arm as small web files (issue 6)

One region, the left upper limb, becomes four small web files that a browser can load, pick from and frame: the muscles, the bones, a light set of trunk bones, and the places where the muscles attach. The only page this issue adds is the credits page (both languages, linked from the footer); the licence requires it. Issue 7 builds the viewer on these files.

**Every number in this spec that the build produces is in the block "Numbers of the build", which `pnpm model:build` writes, and a unit test fails when it is out of date.** The prose says what a number means and does not repeat it.

**No attachment area is called correct.** Two independent reviews in a row found new mistakes in the areas, so geometry and a nearest-bone check cannot prove an area right, and the data does not claim it. Every area carries `review: "unreviewed"`, in the manifest and in the node's `extras`. A viewer must not show an area to a learner until the value is `reviewed`, set in a later issue against an opened source by someone who looked; `pnpm check:models` refuses any other value until then. Everything below about areas is about what is known to be wrong, not about what is right.

The three acceptance lines, as given in the issue:

1. The script gives the same output when run twice. Check: `pnpm model:build` twice, compare hashes.
2. Every mesh has a stable ID, TA2 ID, source, licence and state. Check: `pnpm verify`.
3. No excluded part is present, and attachment areas are on the correct side. Check: `pnpm verify`.

## What is exported

Region `upper-limb` in `src/data/muscles.json`. The manifest lists every muscle of it and gives each a `coverage` (see "Coverage and what is withheld"): `complete`, `partial` or `missing`; the counts are in the numbers block. `ta2-2475` (articular muscle of the elbow) and `ta2-2520` (short palmar muscle) have none in the model (`docs/model-report/report.json`). They go into the manifest as `missing`, so the viewer can say so, and are never drawn.

One side in full detail: the body's left. Left is +X, as the model report showed from 118 pairs of bones. The file names and the manifest carry the region and the side, so the right side and other regions are added later as more files and more manifest entries, with no change of format.

| Layer | What | Source collection | Meshes |
| --- | --- | --- | ---: |
| `muscles` | The muscles that have meshes, less one withheld head. Heads and parts are separate meshes with one muscle record each | `4: Muscular system` | see numbers |
| `bones` | The free upper limb and the shoulder girdle: clavicle, scapula, humerus, radius, ulna, 8 carpals, 5 metacarpals, 14 phalanges | `1: Skeletal system` | see numbers |
| `context` | Light trunk bones for orientation: manubrium and body of sternum, left ribs 1 to 12, vertebrae C7 and T1 to T12 | `1: Skeletal system` | see numbers |
| `attachments` | Origin and end areas of the muscles that passed the tests, one mesh each, all `unreviewed` | `2: Muscular insertions` | see numbers |

**Why these bones.** The areas are meshes that lie on the bone surface. For every area the build measures the distance from its vertices to every bone of the limb and the context bones, and records the nearest bone and the mean distance (`bone`, `boneMeanMm`). It stops if the nearest bone of any area is not a limb bone. None of the areas read from the model has a rib, the sternum or a vertebra as its nearest bone, so the context layer is only for orientation, and no muscle of this region attaches to the trunk in the model. A one-off check against all 159 bones of the model on the left side or the midline (Blender, not part of the build) found the same, once the three misplaced areas below were mirrored. The whole limb skeleton is exported, not only the bones that were touched, because a hand drawn without its lunate looks wrong. The hip bone and the skull are not exported: no muscle here attaches to them.

Some areas lie close to a bone but do not touch it as the others do (mean distance above 1 mm; the ones that are shipped are listed at the end of the numbers block). Each is an origin that Gray (1918) places on an aponeurosis or on the interosseous membrane between radius and ulna, which no bone surface touches. They are kept as exceptions with a quote (`scripts/model-export/attachment-sources.json`), and the manifest says `boneException`. An exception is not a review: the area stays `unreviewed`.

### Left out, and why

- **Non-muscle objects in the muscle collection.** Z-Anatomy marks them by material. The allowlist names meshes one by one, so none of them can enter by accident. Not exported: material `Bursa` (78 meshes in the whole body), `Fascia` (56), `Articular capsule` (68), `Ligament` (349 in the skeleton, joints and muscle collections). In the upper limb the collection `Muscles of upper limb` holds six meshes with the material `Ligament`, and `Fascia of upper limb` six more (counted in the model, none exported). Tendon sheaths, retinacula and the palmar aponeurosis are not muscles and are not part of this issue.
- **Areas that no muscle owns.** `Common flexor tendon.ol` and `Common extensor tendon.ol` are origin areas for several forearm muscles. Their names do not name a muscle, and saying which muscles share them needs a source that has not been opened. Left out, and not listed in `withheld` because they never entered the allowlist.
- **Withheld.** Objects that were read from the model, measured and are not exported (the list is in the numbers block): see "Coverage and what is withheld".
- **Muscles with no area in the export.** Some muscles have no area in the model, and some lost theirs to the tests. They have a muscle mesh and no attachment entry. This is not an error of the export; the manifest lists each muscle's `attachments`.
- **Everything of the excluded groups** (see "No excluded part").
- **The right side**, and all other regions.
- **Tendon sheaths and bursae of the limb**, as above.

## Files

All new output is under `public/models/` and is committed, because CI and the deployment have no source model.

| File | Content |
| --- | --- |
| `public/models/manifest.json` | Generated, never edited by hand. Everything below about each mesh and each file |
| `public/models/upper-limb.l.<layer>.<hash>.glb` | One file per layer. The hash is the first 12 hex digits of the SHA-256 of the file, so a browser can cache it for a year |
| `src/pages/[lang]/credits.astro`, `src/locales/*.ts` | The credits page in Russian and English, linked from the footer of every page. Text in the locales, the download links from the manifest |
| `public/_headers` | `/models/*.glb` is immutable for a year |
| `scripts/model-build.mjs` | `pnpm model:build`: checks the pins, runs Blender, builds, writes. `--check` rebuilds in memory and compares |
| `scripts/export-model-source.py` | Reads the allowlisted objects from the `.blend` and writes plain arrays and measurements. No judging |
| `scripts/model-export/allowlist.json` | The only list that lets an object into an output. Also the withheld objects and the grouped muscles |
| `scripts/model-export/attachment-sources.json` | Where each end of each muscle should lie, from Gray (1918): the bones, the page and the quote; the bones the model's muscle must reach (`reach`) and the tolerance; and the exceptions |
| `scripts/lib/model-export.mjs` | Rules: the guard, IDs, sides, the repair rule, limits, the allowlist check, the fixed list of name overrides, owners from names, coverage, credits rules |
| `scripts/lib/model-attach.mjs` | The three tests on the pieces of an area, and the reach of a muscle to its bones. The build and `check:models` use the same functions |
| `scripts/lib/model-shape.mjs` | The strict shape of the manifest and of the table of sources: types, finite and ordered numbers, no negative distance, evidence present, no empty text |
| `scripts/lib/model-spec.mjs` | The numbers block of this spec, generated from the committed files |
| `scripts/lib/model-geometry.mjs` | Weld, face direction, simplify, exact distance, normals, the split of vertices along a border |
| `scripts/lib/model-gltf.mjs` | Writes and reads the GLB files (glTF-Transform, meshopt) |
| `scripts/lib/model-check.mjs`, `scripts/check-models.mjs` | `pnpm check:models`, a step of `pnpm verify`: checks the committed files |
| `scripts/tests/model-export.test.mjs` | Unit tests, each check shown to fail on a bad example |
| `tests/model-files.spec.ts` | Playwright: loads the built files with three.js in a real browser |
| `tests/credits.spec.ts` | Playwright: the credits page in both languages, from the footer, with the notice, licence links and downloads |
| `scripts/model-compare-draco.mjs`, `scripts/model-compare-crossing.mjs` | One-off measurements behind "Results". Not steps of verify |

The `.blend` and everything in `vendor-models/` are untrusted downloads and the only copy. Python runs with `-I` and a minimal environment, scripts in the file stay off, the file is opened read only and never saved. The hashes of the zip and of `Startup.blend` are the pins of `docs/specs/5-model-report.md`, checked first, and the model is looked for where that spec says (this checkout, then the main checkout). Temporary files live in the operating system's temporary folder and are removed. CI and `pnpm verify` need none of this: they read the committed files.

Packages added at exact versions (install scripts stay blocked): `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions` 4.5.1, `meshoptimizer` 1.3.0, and `draco3dgltf` 1.5.9 (only for the Draco comparison).

## The pipeline

1. `model-build.mjs` checks the pins, the allowlist (against itself, the muscle records, the model report, the TA2 muscle chapter, from which it derives the row, the part and the owner of every object and area from its name, and the official row ranges) and the bone rows (against `TA2.csv`), then starts Blender as a Python module (`export-model-source.py`, `python -I`) with the list of object names.
2. The Python side opens the file with scripts off, shows every object in memory so that modifiers of hidden objects are evaluated, and for each listed object writes the evaluated mesh (Subsurf at its viewport level, as in the model report) in world space, triangulated, with the material slot of every triangle. It also measures, with Blender's own distance code, which bone every area touches and how close the left body is to a mirror of the right one (see "Sides").
3. Node does the rest: guard, weld, orient, simplify, normals, compress, read back and measure, hash, write, manifest.

### Transforms and face direction

Blender is Z up with the front towards -Y, in metres. glTF is Y up with the front towards +Z. The conversion `(x, y, z)` to `(x, z, -y)` is a rotation; it turns the model's left (+X) into glTF's +X, which is the left of a body that faces +Z. Checked on the files: the sternum lies at positive Z (in front) and vertebra T1 at negative Z (behind), as for a body that faces +Z; the bounds of every mesh are in the manifest. The origin stays where the model has it: X = 0 on the midline, Y = 0 at the sole of the foot. Nothing is re-centred, so region files and later body-wide files line up with no offset. The manifest says this in `coordinates`.

World matrices are baked into the vertices. All `.l` objects in the model have a mirrored (negative) scale (determinant -1; a few others scale by 10), which reverses the face direction when baked, so the triangle order is reversed for them. After that every closed mesh has a positive signed volume, and no mesh needed a second turn (`flipped` is never set). Two meshes are open in the source: the humerus (`ta2-1180-l`) and vertebra T8; their `closed` is `false` and their face direction follows the same rule. The model's own errors are not repaired.

The glTF nodes carry no rotation. Quantisation (below) puts a translation and a scale on each node, which only restore the real size: the world position of every vertex is the model's, and the manifest bounds are world bounds.

### Simplifying

Each mesh is simplified by an error limit and not by a fixed ratio, so a small hand muscle keeps its shape and a flat area loses triangles. The limit is in millimetres and depends on the layer and the size of the mesh:

| Layer | Limit |
| --- | --- |
| `muscles`, `bones` | 0.15 mm, or 0.05 % of the longest side if that is larger, at most 0.4 mm |
| `attachments` | 0.15 mm, and the outline of a patch stays in place |
| `context` | 1.0 mm |

The simplifier is meshoptimizer's. Its own error is only an estimate, so the build measures the real deviation: the largest of two numbers, the farthest source vertex from the simplified surface and the farthest simplified vertex from the source surface (exact point-to-triangle distance with a bounding-volume tree, in `model-geometry.mjs`). It tries a ladder of settings, from loose to tight, and takes the first whose measured deviation, plus the largest possible movement by quantisation, is within the limit. After the file is written it reads the file back, decodes it and measures again, so the number in the manifest (`maxDeviationMm`) includes quantisation, and the build stops if any mesh is above its limit. If no setting meets the limit, the mesh is kept as it is (`simplified: false`). This happened for one mesh, the oblique head of the adductor pollicis: the simplifier's estimate does not see a thin spike of 0.4 mm in the source and removes it, so the true deviation was above the limit at every setting. The measure uses vertices, so a hole between vertices would not show; the crossing check and the pictures in "Results" cover that.

Neighbouring muscles. The model's muscles already touch and overlap each other. No vertex moves by more than its limit (at most 0.2 mm for muscles), so a crossing can change by at most twice that. Measured over all pairs of muscle meshes, see "Results".

### Tendon

The model marks tendon by face: a muscle mesh has two material slots and the second is called `Tendon`. The export keeps this as the model has it:

- The vertex attribute `_TENDON` (unsigned byte, normalised, 1 for tendon and 0 for muscle) is written for every muscle mesh. A mesh whose faces never use the `Tendon` slot has the attribute with zeros only; six meshes are like that (the supraspinatus, teres minor, subscapularis, teres major, supinator and palmar interossei). Nothing is added where the model has none. The manifest says per mesh how many triangles are tendon (`tendonTriangles`); the totals are in the numbers block.
- The border is clean. The muscle faces and the tendon faces of a mesh are simplified separately with their common border fixed, and the border vertices are duplicated, one copy for each side. Every triangle then has the same `_TENDON` value at all three corners, so a shader that uses `step(0.5, tendon)` draws a sharp line along the border. Normals are computed before the vertices are duplicated, so the surface still looks smooth across it. The check and the browser test count mixed triangles: zero.
- Bones do the same with the model's `Cartilage` slot, in `_CARTILAGE`. This is the articular cartilage as modelled, not an addition. The context and attachment layers have no such attribute.

A glTF has one material per layer: `muscle`, `bone`, `context`, `attachment`. Their colours are placeholders; the design decides. A viewer shows tendon by reading the attribute (see "What issue 7 needs").

### Normals

Normals are made after simplifying: angle-weighted over the welded mesh, so a simplified surface has no visible facets and the border of tendon and muscle has no seam. Triangles with no area add nothing. The normals are stored as 8-bit values. The source meshes are smooth-shaded everywhere, and no crease angle is used.

### Compression

`EXT_meshopt_compression` with `KHR_mesh_quantization`: positions at 14 bits relative to each mesh's own box, normals at 8 bits, the tendon attribute at 8 bits. One material per layer, no textures. The viewer needs `MeshoptDecoder` of three.js; no Draco decoder. Meshopt was chosen against Draco although Draco is smaller on every layer (by about a sixth of the first view in Brotli): Draco decodes several times slower and needs a wasm decoder in the page. The measurement and the reasons are in "Results".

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

Side is `l`, or `m` for a single mesh on the midline (sternum, vertebrae). `r` is reserved for the right side. `o` is an origin area and `e` is an end area. This is how Z-Anatomy names them (`Biceps brachii muscle.el`), and `kind` in the manifest says `origin` or `end`. TA2 and our texts call the end an insertion; the viewer may use either word. The model also colours these areas with materials named `Origin-...` and `End-...`. In a few of the areas read from the model the material disagrees with the name; the model has 20 such areas in the whole body. The name decides `kind` unless the bone and an opened source say otherwise. The cases: `Long head of triceps brachii.ol` (named origin, material says end): the area lies on the scapula, where Gray puts the long head's origin, so the name is right and the manifest keeps `kindConflict: "end"`. `Deep head of flexor pollicis brevis.ol` is withheld with its head. `Adductor pollicis.el` (named end, material says origin) lies on the capitate bone, which Gray lists as an origin of the adductor pollicis; the first round called it an origin with ID `ta2-2526-l-o`. It is now withheld (below), so neither `ta2-2526-l-o` nor `ta2-2526-l-e` is exported.

**TA2 IDs of bones** come from the Z-Anatomy table (`TA2.csv`) by exact English name, and the row must be in the official TA2 Part 2 (rows 351 to 2771 except 2259, `src/data/ta2-row-index.json`). A bone that Z-Anatomy adds with a compound number such as `1265*1` has no row of its own. The manifest records the row before the asterisk, with `ta2Exact: false` and the term of that row, for example the first metacarpal bone gets row 1265 "Metacarpal bone", the third to seventh ribs row 1106 "True ribs", the finger bones rows 1277, 1278 and 1279. This is the parent's number, not the bone's. The build compares each recorded row and term with the file. Two vertebrae have exact rows through a synonym of the official Part 2 (`vendor-models/ta2-official/part2.txt`): C7 is row 1057 "Vertebra prominens", which lists "Vertebra C7" (lines 1343 to 1345), and T1 is row 1063 "First thoracic vertebra", which lists "Vertebra T1". Z-Anatomy's table has no row of those object names, so the allowlist gives `ta2Name` for the lookup. The IDs are `ta2-1057-m` and `ta2-1063-m` (T1 was `ta2-1063-m-vertebra-t1` with `ta2Exact: false` before; that ID is gone). **A name override is allowed only from a fixed list of object and term pairs** (`NAME_OVERRIDES` in `model-export.mjs`: the two above), checked against the allowlist in the build, in `check:models` and in the allowlist check. The review's mutation, T2 given the row of T1 as an exact row, is now refused; a unit test does exactly that. T2 to T12 keep their parent rows with `ta2Exact: false`.

**TA2 IDs of muscle meshes are exact.** Every muscle, head and part is a term of the TA2 muscle chapter, and the build derives the row from the object name (the English term, with or without the word "muscle") and stops if it differs from the allowlist. `ta2Id` is that row, for example 2466 for the short head of the biceps and 2454 for the acromial part of the deltoid, with `ta2Exact: true`. `muscleId` and `muscleTa2Id` stay the muscle's (`ta2-2464`, 2464), for grouping. The mesh ID keeps the muscle ID, so no mesh ID changed. An attachment area has no row of its own: its `ta2Id` is the row of its owner, the head or the muscle that its name gives, with `ta2Exact: false`. The earlier version of this spec said that heads have no rows; that was wrong.

**Owners are derived, not trusted.** The part slug, the row and the owner of every allowlist object and area are derived from the object's name and the TA2 chapter, and `pnpm check:models` runs the same derivation, so swapping two head slugs or the owners of two areas is found.

**Muscle IDs** come from `src/data/muscles.json`. Names are left there: the manifest has no learner-visible text. For bones it keeps `ta2Term`, the English term of the TA2 row, only so that the row can be checked.

## The manifest

`public/models/manifest.json`, schema 1, one line for each mesh, file and muscle. Its size is in the numbers block. Top level:

- `generator` (script and tool versions), `source` (repository, commit, SHA-256 of the zip and of `Startup.blend`, licence), `coordinates` (units `m`, up `+Y`, front `+Z`, left `+X`, origin, conversion from the model, side tolerance), `compression`, `budget` (limits and actual sizes).
- `files`: for each file its `path`, `layer`, `region`, `side`, `bytes`, `sha256`, `nodes`, `triangles`.
- `muscles`: for each muscle of the region: `id`, `ta2Id`, `state` (`from-model` or `missing`), `coverage` (`complete`, `partial`, `missing`), `coverageReason` (a code or null), `reach` (the gap of each end to the bones the source names), `meshes`, `attachments` (the IDs), `partsExpected`, `partsFound` and `partsSource` for the three grouped muscles, and `reason` for a missing one.
- `limits`: the limits of the three tests on pieces and the reach tolerance, so a reader of the manifest sees what "passes" meant.
- `withheld`: the objects read and measured and not exported, each with `name`, `layer`, `muscleId`, `part`, `reason` (a code), `source` (id, page, quote) where a source is the reason, a short `note` for a reader of the file, the numbers that show why (`evidence`) and, for areas, the `pieces`. No text for a learner.
- `anatomySources`: the opened texts the sources point to, with their SHA-256.
- `meshes`: for each mesh: `id`, `layer`, `region`, `side`, `file` (index into `files`), `node` (the node name in the file, equal to `id`), `ta2Id`, `ta2Exact`, `ta2Term` (bones), `muscleId` and `muscleTa2Id` (muscles and areas), `part` (slug or null), `source` (`z-anatomy@4a317a3b`), `licence` (`CC-BY-SA-4.0`), `state`, `originalName` (the object name in the model), `bounds` (world min and max, metres), `triangles`, `sourceTriangles`, `limitMm`, `maxDeviationMm`, `closed`, `simplified: false` where it applies, `tendonTriangles` and `components` (muscles) or `cartilageTriangles` (bones), and for areas `review` (always `unreviewed` for now), `kind`, `kindConflict`, `correction`, `bone`, `boneMeanMm`, `boneException`, `muscleMinMm`, `muscleMeanMm`, `pieces` (the three tests on each connected piece) and `repair`.
- `exclusions`: the deny rules, how many objects were checked, and every material and collection name that an exported object has.
- `evidence`: the numbers behind the side repairs (mirror symmetry, and the contact of each repaired area).

`state` is one of `from-model`, `reconstructed`, `schematic`. Everything is `from-model` except the three repaired areas, which are `reconstructed` because we changed their position (see "Sides"). The same word is written into the node's `extras` in the file, with the ID, the TA2 ID, the muscle ID, the side, the kind, the review value of an area and the original name, so a loaded file identifies its meshes even without the manifest.

## No excluded part

Decision 0003 leaves out the inner ear, the kidney, "Brainder" and the white matter. Three things stop them:

1. **The allowlist.** Nothing is read from the model unless `allowlist.json` names its object. There is no wildcard. The allowlist is checked against the muscle records, the model report (each muscle's meshes must be exactly the ones the report lists) and the official TA2 rows.
2. **The guard.** Whatever the allowlist says, `assertAllowed` checks every name before Blender starts, and every object read from the model (its name, its materials, and every collection that holds it, at any level of the model's tree) against deny rules: inner ear (cochlea, semicircular, vestibul, labyrinth, utricle, saccule, inner and internal ear), middle ear (ossicle, malleus, incus, stapes, whose licence needs a separate check, research 03 section 3.1), kidney (kidney, renal), Brainder, white matter. A hit stops the build with the object's name. Tried for real: a kidney, a cochlea and a white-matter tract added to the allowlist each stop the build with `Excluded part: ... matches the ... rule`.
3. **The check of the committed files.** `pnpm verify` runs the same rules on every `originalName` in the manifest and in the files, on every material name and every collection name that the manifest records for the exported objects (`exclusions.materialsSeen`, `collectionsSeen`, none hit), and on the `extras` of every node.

## Sides

Left is +X, with the 2 mm tolerance of the model report. Every mesh named `l` must have its bounding-box centre more than 2 mm to the left, and every `m` mesh within 2 mm of the midline. The build refuses to write otherwise, and `pnpm verify` checks the manifest's bounds of every mesh. A bad example fails (unit test).

Of the areas of these muscles that are named left, all but three are on the left. The three that are not: `Pronator quadratus.el`, `Pronator quadratus.ol` and `Short head of biceps brachii.ol`. They lie 140 to 270 mm to the right of the midline, and no right-named partner exists. The model report counted them among its 54.

**The rule that repairs them, and its proof.** The model's left body is a mirror of its right body. The build measures this on every exported muscle and bone that has a right twin (the count and the largest distance, in both directions, are in the numbers block and in `evidence.mirror`). An area that is named left, lies wholly on the right, and has no right-named partner is therefore a right area that carries the wrong name, and its mirror image (X to -X, with the face direction turned) is the left area. The build proves each repair by contact: the mirrored area must touch the left bone as closely as the original touches the right bone (within 0.05 mm), must be within 0.5 mm of that bone on average and 1 mm at the farthest, and the partner must not exist. All three pass, at a mean distance of 0.24 to 0.29 mm from the bone, which is what the areas that touch their bone have. If any condition fails the build stops, and the area has to be left out and listed. The manifest marks them `repair: "mirrored-from-right"` and `state: "reconstructed"`.

No area of this region is within 2 mm of the midline.

## Coverage and what is withheld

Two reviews of the first versions found mistakes in the model's attachment areas, and the second review found new ones after the first had been fixed. The lesson is that geometry cannot prove an area right, so the data makes two separate statements, and the first is only a list of known faults.

### Tests on every area

For every area the build measures its distance to the surface of its owner (the muscle, or the head its name gives): `muscleMinMm`, `muscleMeanMm`. It measures the bone it touches (`bone`, `boneMeanMm`) and compares that bone with the opened source in `scripts/model-export/attachment-sources.json` (Gray, *Anatomy of the Human Body*, 1918, public domain, SHA-256 in the file; each entry has the printed page and the words of the book). It then cuts every area into its connected pieces and runs three tests on **each piece on its own** (`scripts/lib/model-attach.mjs`; the measured values are `pieces` in the manifest):

1. **Nearest point to the owner**, closer than `limits.piece.ownerMinMm`. The second review found a detached piece of 22 vertices on cartilage that a minimum over the whole area hid.
2. **Share of the piece's vertices that are nearer to another muscle than to the owner**, below `otherShare`. The minimum alone passes an area that touches its owner at one edge and lies on a neighbour (the ulnar head of the flexor carpi ulnaris: nearly all of its vertices are nearer to the deep flexor; the shares are in the `pieces` of its withheld record).
3. **Share of the piece's vertices whose nearest bone surface is cartilage**, below `cartilageShare`.

The build stops, and `pnpm check:models` fails, if an area lies on a bone that the source does not name for that muscle (or head) and kind, if a piece fails a test, or if it lies on average more than 1 mm from its bone and has no exception with a quote. A failing area is **withheld**: read, measured and listed in `manifest.withheld` with a reason code and its numbers, and not exported.

**Where the limits come from.** The limits are read from the distribution of the measured pieces (the last table of the numbers block): nearly every piece of the shipped areas touches its owner within a hair of a millimetre, has a small share nearer to another muscle, and none lies on cartilage. The nearest-point limit sits above that bulk. The share limit sits where the first area that the review found wrong lies below it and the shipped areas lie under it. The first test on the source is stricter in places than on the decoded files, because the files are simplified; `check:models` measures them again with a tolerance (1 mm, and 0.15 for a share) and compares with the manifest. **Borderline cases are withheld and not argued**: an area with a piece at or above a limit is withheld. This costs some areas that may be right; they are `unreviewed` either way, and a later review can bring them back.

| Code | Meaning |
| --- | --- |
| `wrong-bone` | The patch lies on a bone the opened source does not name for that end, or on the covering expansion and not on an insertion. Needs a source |
| `detached-from-muscle` | The patch is far from its muscle. Needs a source |
| `nearer-another-muscle` | A piece has more than the share limit of its vertices nearer to another muscle than to its owner |
| `not-touching-owner` | A piece is farther from its owner than the limit |
| `on-cartilage` | More than the share limit of a piece lies on cartilage |
| `identity-unverified`, `head-withheld` | A whole muscle head is withheld (below) |

### Withheld

The numbers block lists every withheld object with its code. The cases that need a word:

| Object | Code | What was measured | Source |
| --- | --- | --- | --- |
| `Extensor digitorum.el`, `.e1l`, `.e2l`, `.e3l` | `wrong-bone` | The four patches lie on the proximal phalanges of fingers 5 to 2. Gray p. 452 separates the expansion that covers the first phalanx from the insertions: "the former is inserted into the base of the second phalanx" and the other slips "are inserted into the dorsal surface of the last phalanx". The table of expected bones for the end of the muscle is now the middle and distal phalanges, and a proximal-phalanx patch is refused (unit test). | Gray p. 452. The patches `e4` to `e7` stay: each lies on the middle phalanx of one finger, fifth to second (the table of shipped areas in the numbers block). The muscle reaches those four bones and stops short of the four distal ones (reach table), so it is partial. The patches are unreviewed |
| `Ulnar head of flexor carpi ulnaris.ol` | `nearer-another-muscle` | Nearly all of its vertices lie in front of the ulna's centre and are nearer to the deep flexor of the fingers than to the head, and the distribution of distances (not only the nearest vertex) is far from the head. The counts are in the `pieces` and `evidence` of the withheld record. | Gray p. 448: the ulnar head arises from the medial margin of the olecranon and the upper two-thirds of the dorsal border of the ulna, by an aponeurosis |
| `Adductor pollicis.el` | `nearer-another-muscle` | The area has two pieces. The small one is detached from both heads and lies on the capitate cartilage; it fails all three tests. The piece that touches the muscle has more of its vertices nearer to another muscle than the limit allows. The first round exported this area as an origin with ID `ta2-2526-l-o`. The name says end (`.el`) and the allowlist derives the kind from the name, so that ID and the correction are gone | Gray p. 462 lists the capitate bone among the origins of the muscle, and says nothing about this patch |
| `Extensor carpi ulnaris.el` | `wrong-bone` | The patch lies on the triquetrum, close to it (`evidence`). The muscle itself reaches the fifth metacarpal (reach table), and the patch lies several millimetres from that bone. | Gray p. 454: inserted into the tubercle at the base of the fifth metacarpal. No replacement is built |
| `Flexor pollicis longus.ol` | `detached-from-muscle` | The patch lies on the ulna, and its nearest point is far from the exported muscle (`evidence`). The other origin patch (`.o1l`, radius) touches the muscle | Gray p. 449: the muscle arises from the radius and the interosseous membrane, "and generally by a fleshy slip from the medial border of the coronoid process". Whether the model means that variable slip is not decided here. The reach table records the slip as variable and not required, and measures its bones (numbers block) |
| `Extensor indicis.el` | `identity-unverified` | The patch lies on the distal phalanx of the index finger, and no opened source gives that bone for this end. | Gray p. 456: the tendon "joins the ulnar side of the tendon of the Extensor digitorum communis which belongs to the index finger"; no bone is named. It stays withheld until separate evidence names the bone |
| `Deep head of flexor pollicis brevis.l` and its patches `.ol`, `.o1l` | `identity-unverified`, `head-withheld` | The head has two origin patches and no end patch. One (`.o1l`) lies on the first metacarpal, where Gray places the origin. The other (`.ol`) lies on the trapezium, which Gray does not name. The head stops short of the proximal phalanx of the thumb, where Gray ends it. A reviewer found the head's landmarks like those of the opponens pollicis; the measurement does not show that, so the head is not proved wrong, but no anatomist has looked at it | Gray p. 461. Withheld by decision until an anatomist has looked |

### Coverage of the muscle's shape

`coverage` speaks only about the shape of the muscle in the model, and says nothing about attachment areas. **`complete`** means that every named part is present (the grouped muscles are counted against their expected parts: `partsExpected`, each with its quote, against the connected parts of the mesh) **and** that each far end reaches the bone that the opened source names for it. **`partial`** has a code in `coverageReason`: `part-withheld` (a head is withheld), `parts-missing-in-model` (fewer parts than the muscle has) or `stops-short-of-insertion`. **`missing`**: `no-mesh-in-model`. A viewer decides the words. The check recomputes the coverage from the meshes, the withheld list and the reach rows and fails if the manifest says something else.

### Reach: the gap to the bones the source names

For every muscle mesh, including those with no area, the build measures the gap between the muscle (the nearest vertex of its meshes) and each bone that the opened source names for that end. The table is `reach` in `attachment-sources.json`; `muscles[].reach` in the manifest has the measured rows. Each row of the table has:

- the **targets** (`bones`, ids of the bones of the model) and a **mode**. `all` is the rule: when the book names several bones for one end together (the second and third metacarpals for the flexor carpi radialis, the capitate and two metacarpals for the oblique head of the adductor pollicis, humerus and ulna for the supinator), every one is required. `any` is allowed only where the book itself gives alternatives, and the row must then carry `anyWords`, the words of the book that say so. No row uses `any` now;
- the **source**: the page and the whole passage of Gray (1918) about that end, one or more complete sentences joined by `[...]` where a figure caption or a running head cuts the text. A unit test finds every part in the opened text;
- **`inferred`**: the targets that the book does not name for that part. They happen where the TA2 chapter names a head or a portion that Gray describes differently (the deltoid parts, the heads of the pronator teres, the extensor carpi ulnaris, the superficial head of the flexor pollicis brevis) or where the book says "the adjacent sides of the metacarpal bones" and names only some (the dorsal interossei). Each carries its reason. They are measured and counted all the same, and the manifest row repeats `inferred`.

- **`variable`**: bones of a slip that the book calls occasional or variable ("generally", "occasionally"), with `variableWords` that stand in the quote. They are measured and listed, and never change `ok`, so a muscle is not partial because it lacks a slip that many bodies lack;
- **`sameSentence`**: set on both rows when one passage of the book gives the origin and the end of a muscle. A row that quotes the same passage for both ends without it fails the check;
- **`reachRequired`**: the bones of each row written a second time, apart from the rows. The two must agree, so a target that is dropped from a row is seen.

Every present muscle, and each of its exported parts that has a row of its own, must account for **both ends**: a measured row, or an entry of `notMeasured` with a source and a reason. A muscle with neither fails the build (`reachAccountProblems`, run on the inputs of the build and again by `check:models`). A row that the book does not settle is not measured, with the reason: **`notMeasured`** in the table and `reachNotMeasured` in the manifest. They are the ends where Gray gives a fascia or a common tendon and no bone (the origin of the extensor digiti minimi, the end of the palmaris longus), where the tendon joins another tendon (the extensor digiti minimi and the extensor indicis, which join the expansion of the extensor digitorum), the lumbricals (Gray gives the tendons of the deep flexor as the origin and the extensor expansion as the insertion), the end of the palmaris longus (a fascia), and the palmar interossei, of which the model has one of the three and the book describes each separately. The patch for the end of the extensor indicis is withheld for the same reason. `check:models` measures the gaps again from the decoded meshes and bones and finds each part of every quote in the opened text.

The table, the tolerance and what stops short are in the numbers block. **The tolerance is 2 mm, chosen from the data**: the gaps of the rows that reach are all about a millimetre or less (the model's muscles touch their bone, or stop a hair from it), and the gaps of those that stop short start above 3 mm, so a tolerance anywhere between them gives the same result; 2 mm is in the middle of that empty stretch. The extensor digitorum reaches the four middle phalanges and stops 11 to 23 mm short of the four distal ones, where the book says the collateral slips end; the flexor carpi radialis reaches the second metacarpal and stops about 6 mm short of the third, to which the book says it sends a slip; the abductor pollicis brevis and the superficial head of the flexor pollicis brevis stop short of the proximal phalanx of the thumb, and the superficial head also stops short of the trapezium at its origin.

**What `complete` still does not say.** It says nothing about the colour, the smoothness or the anatomy of the mesh, only the two facts above. A mesh that reaches the bone can still be the wrong shape. And "each far end reaches the bone" holds only for the ends that were measured: `reachMeasured` in the manifest says, for the origin and for the end of every muscle, `measured`, `partly` (some of its parts are not measured) or `not-measured`. A muscle whose far end is `not-measured` can be `complete` and say nothing about that end. A viewer must not turn `complete` into "the whole muscle is checked" for such a muscle.

**Suspicious, and kept.** Nothing else fails a rule, and an anatomist should still look at these:

- Small separate pieces in muscle meshes (`components`): the flexor digitorum profundus, the extensor carpi radialis longus and the oblique head of the adductor pollicis have several, some of two triangles. They are in the model. `check:models` counts the welded pieces of every decoded muscle mesh and compares with `components`.
- Muscles with an origin only or an end only in the area list. The export does not add what the model lacks, and where Gray names more than the model has (the humeral head of the flexor carpi ulnaris has no origin area), nothing is added.
- `Long head of triceps brachii.ol`: the material says end, the name and the bone say origin.

### Numbers of the build

<!-- numbers:start (generated by pnpm model:build) -->

**Counts**

| What | Number |
| --- | ---: |
| Meshes in the four files | 170 |
| Meshes of the layer `muscles` | 50 |
| Meshes of the layer `bones` | 32 |
| Meshes of the layer `context` | 27 |
| Meshes of the layer `attachments` | 61 |
| Muscles of the region in the manifest | 42 |
| Muscles with a mesh | 40 |
| Coverage `complete` | 35 |
| Coverage `partial` | 5 |
| Coverage `missing` | 2 |
| Withheld objects (muscle heads, areas) | 1, 21 |
| Areas that are `unreviewed` | 61 |
| Areas mirrored from the right | 3 |
| Tendon triangles, in how many muscle meshes | 39,023 in 44 of 50 |
| Mirror evidence: pairs, largest distance | 94, 0.0455 mm |
| Source model commit | `4a317a3b` |

**Files** (raw bytes, which do not depend on the machine; compressed sizes are a hand-run measurement in the section Results; deviation is the largest of the layer, with its limit)

| File (hash) | Meshes | Triangles (source to output) | Bytes | Largest deviation (limit) |
| --- | ---: | ---: | ---: | ---: |
| `muscles` (`7d32556c39e3`) | 50 | 122,000 to 116,632 | 648,356 | 0.165 mm (0.197) |
| `bones` (`dbd6e98dfaa6`) | 32 | 46,856 to 24,774 | 192,260 | 0.148 mm (0.15) |
| `context` (`59ca7e776efe`) | 27 | 121,413 to 13,977 | 111,840 | 0.962 mm (1) |
| `attachments` (`aac11f490dfa`) | 61 | 111,896 to 21,944 | 201,044 | 0.147 mm (0.15) |
| First view (muscles, bones, context) | 109 | 155,383 | 952,456 |  |

Manifest: 142,758 bytes. Budget: first view at most 3,145,728 bytes, attachments at most 2,097,152.

**How far the end of every muscle stops short of the bone the opened source names** (millimetres, from the source meshes; tolerance 2 mm; "all" means every listed bone, "any" the nearest of them)

| Muscle or part | End | Mode | Gap (mm) | Result |
| --- | ---: | ---: | ---: | ---: |
| `ta2-2500` | end | all | 23.15 | **stops short** |
| `ta2-2481` | end | all | 6.10 | **stops short** |
| `ta2-2522/superficial-head-of-flexor-pollicis-brevis` | origin | all | 5.63 | **stops short** |
| `ta2-2521` | end | all | 4.85 | **stops short** |
| `ta2-2522` | end | all | 3.35 | **stops short** |
| `ta2-2481` | origin | all | 1.07 | reaches |
| `ta2-2482` | origin | all | 1.07 | reaches |
| `ta2-2486/humero-ulnar-head-of-flexor-digitorum-superficialis` | origin | all | 0.74 | reaches |
| `ta2-2478/superficial-head-of-pronator-teres` | origin | all | 0.53 | reaches |
| `ta2-2478/deep-head-of-pronator-teres` | origin | all | 0.20 | reaches |
| `ta2-2464/long-head-of-biceps-brachii` | origin | all | 0.11 | reaches |
| `ta2-2530` | origin | all | 0.09 | reaches |
| `ta2-2533` | end | all | 0.07 | reaches |
| `ta2-2493` | origin | all | 0.06 | reaches |
| `ta2-2496` | origin | all | 0.05 | reaches |
| `ta2-2483/ulnar-head-of-flexor-carpi-ulnaris` | origin | all | 0.03 | reaches |
| `ta2-2531` | origin | all | 0.03 | reaches |
| `ta2-2497` | end | all | 0.03 | reaches |
| `ta2-2521` | origin | all | 0.03 | reaches |
| `ta2-2486` | end | all | 0.03 | reaches |
| `ta2-2491` | end | all | 0.03 | reaches |
| `ta2-2471/long-head-of-triceps-brachii` | origin | all | 0.03 | reaches |
| `ta2-2507` | end | all | 0.02 | reaches |
| `ta2-2510` | origin | all | 0.02 | reaches |
| `ta2-2517` | origin | all | 0.02 | reaches |
| `ta2-2464` | end | all | 0.01 | reaches |
| `ta2-2515` | origin | all | 0.01 | reaches |
| `ta2-2491` | origin | all | 0.01 | reaches |
| `ta2-2507/humeral-head-of-extensor-carpi-ulnaris` | origin | all | 0.01 | reaches |
| `ta2-2512` | origin | all | 0.01 | reaches |
| `ta2-2452/clavicular-part-of-deltoid-muscle` | origin | all | 0.01 | reaches |
| `ta2-2530` | end | all | 0.01 | reaches |
| `ta2-2483` | end | all | 0.01 | reaches |
| `ta2-2492` | origin | all | 0.01 | reaches |
| `ta2-2518` | end | all | 0.01 | reaches |
| `ta2-2533` | origin | all | 0.01 | reaches |
| `ta2-2468` | origin | all | 0.01 | reaches |
| `ta2-2500` | origin | all | 0.01 | reaches |
| `ta2-2526/oblique-head-of-adductor-pollicis` | origin | all | 0.01 | reaches |
| `ta2-2469` | end | all | 0.01 | reaches |
| `ta2-2496` | end | all | 0.01 | reaches |
| `ta2-2518` | origin | all | 0.01 | reaches |
| `ta2-2529` | end | all | 0.01 | reaches |
| `ta2-2457` | end | all | 0.01 | reaches |
| `ta2-2510` | end | all | 0.01 | reaches |
| `ta2-2462` | origin | all | 0.01 | reaches |
| `ta2-2471` | end | all | 0.01 | reaches |
| `ta2-2499` | end | all | 0.01 | reaches |
| `ta2-2516` | end | all | 0.01 | reaches |
| `ta2-2526` | end | all | 0.01 | reaches |
| `ta2-2529` | origin | all | 0.01 | reaches |
| `ta2-2457` | origin | all | 0.00 | reaches |
| `ta2-2459` | end | all | 0.00 | reaches |
| `ta2-2464/short-head-of-biceps-brachii` | origin | all | 0.00 | reaches |
| `ta2-2469` | origin | all | 0.00 | reaches |
| `ta2-2452/acromial-part-of-deltoid-muscle` | origin | all | 0.00 | reaches |
| `ta2-2452` | end | all | 0.00 | reaches |
| `ta2-2458` | end | all | 0.00 | reaches |
| `ta2-2468` | end | all | 0.00 | reaches |
| `ta2-2478` | end | all | 0.00 | reaches |
| `ta2-2486/radial-head-of-flexor-digitorum-superficialis` | origin | all | 0.00 | reaches |
| `ta2-2492` | end | all | 0.00 | reaches |
| `ta2-2493` | end | all | 0.00 | reaches |
| `ta2-2517` | end | all | 0.00 | reaches |
| `ta2-2525` | origin | all | 0.00 | reaches |
| `ta2-2459` | origin | all | 0.00 | reaches |
| `ta2-2462` | end | all | 0.00 | reaches |
| `ta2-2471/lateral-head-of-triceps-brachii` | origin | all | 0.00 | reaches |
| `ta2-2507/ulnar-head-of-extensor-carpi-ulnaris` | origin | all | 0.00 | reaches |
| `ta2-2526/transverse-head-of-adductor-pollicis` | origin | all | 0.00 | reaches |
| `ta2-2460` | origin | all | 0.00 | reaches |
| `ta2-2471/medial-head-of-triceps-brachii` | origin | all | 0.00 | reaches |
| `ta2-2483/humeral-head-of-flexor-carpi-ulnaris` | origin | all | 0.00 | reaches |
| `ta2-2499` | origin | all | 0.00 | reaches |
| `ta2-2512` | end | all | 0.00 | reaches |
| `ta2-2525` | end | all | 0.00 | reaches |
| `ta2-2531` | end | all | 0.00 | reaches |
| `ta2-2452/scapular-spinal-part-of-deltoid-muscle` | origin | all | 0.00 | reaches |
| `ta2-2458` | origin | all | 0.00 | reaches |
| `ta2-2460` | end | all | 0.00 | reaches |
| `ta2-2497` | origin | all | 0.00 | reaches |
| `ta2-2516` | origin | all | 0.00 | reaches |

**Occasional slips that the book names** (measured, not required; they never change `ok`)

| Muscle or part | End | Bone | Gap (mm) |
| --- | ---: | ---: | ---: |
| `ta2-2492` | origin | `ta2-1230-l` | 9.80 |
| `ta2-2492` | origin | `ta2-1180-l` | 77.44 |
| `ta2-2517` | end | `ta2-1255-l` | 4.37 |

**Muscles with an end that is not measured or only partly** (`reachMeasured` in the manifest)

| Muscle | Origin | End |
| --- | ---: | ---: |
| `ta2-2482` | measured | not-measured |
| `ta2-2506` | not-measured | not-measured |
| `ta2-2515` | measured | not-measured |
| `ta2-2532` | not-measured | not-measured |
| `ta2-2534` | not-measured | not-measured |

The largest gap that reaches is 1.07 mm and the smallest that stops short is 3.35 mm. The tolerance of 2 mm lies in that gap of the data: the muscles that reach do so within about a millimetre of surface (the model's meshes touch the bone or stop a hair from it), and nothing lies between a hair and 3 mm.

**Partial muscles**

| Muscle | Code | Why |
| --- | ---: | ---: |
| `ta2-2481` | `stops-short-of-insertion` | stops short: ta2-2481 end 6.1 mm |
| `ta2-2500` | `stops-short-of-insertion` | stops short: ta2-2500 end 23.2 mm |
| `ta2-2521` | `stops-short-of-insertion` | stops short: ta2-2521 end 4.8 mm |
| `ta2-2522` | `part-withheld` | stops short: ta2-2522/superficial-head-of-flexor-pollicis-brevis origin 5.6 mm; ta2-2522 end 3.4 mm |
| `ta2-2534` | `parts-missing-in-model` | 1 of 3 parts |

**Withheld**

| Object | Layer | Code |
| --- | ---: | ---: |
| `Deep head of flexor pollicis brevis.l` | muscles | `identity-unverified` |
| `Deep head of flexor pollicis brevis.ol` | attachments | `head-withheld` |
| `Deep head of flexor pollicis brevis.o1l` | attachments | `head-withheld` |
| `Extensor carpi ulnaris.el` | attachments | `wrong-bone` |
| `Flexor pollicis longus.ol` | attachments | `detached-from-muscle` |
| `Extensor digitorum.el` | attachments | `wrong-bone` |
| `Extensor digitorum.e1l` | attachments | `wrong-bone` |
| `Extensor digitorum.e2l` | attachments | `wrong-bone` |
| `Extensor digitorum.e3l` | attachments | `wrong-bone` |
| `Ulnar head of flexor carpi ulnaris.ol` | attachments | `nearer-another-muscle` |
| `Supraspinatus muscle.el` | attachments | `nearer-another-muscle` |
| `Anconeus muscle.ol` | attachments | `nearer-another-muscle` |
| `Extensor pollicis brevis.el` | attachments | `nearer-another-muscle` |
| `Flexor digiti minimi of hand.el` | attachments | `nearer-another-muscle` |
| `Extensor carpi ulnaris.ol` | attachments | `nearer-another-muscle` |
| `Flexor digiti minimi of hand.ol` | attachments | `nearer-another-muscle` |
| `Brachioradialis muscle.ol` | attachments | `nearer-another-muscle` |
| `Pronator teres.ol` | attachments | `not-touching-owner` |
| `Adductor pollicis.el` | attachments | `nearer-another-muscle` |
| `Extensor carpi radialis longus.ol` | attachments | `nearer-another-muscle` |
| `Extensor pollicis brevis.ol` | attachments | `nearer-another-muscle` |
| `Extensor indicis.el` | attachments | `identity-unverified` |

**The three tests on every piece of an area** (a piece passes with its nearest point closer than 0.5 mm to the owner, less than 0.3 of its vertices nearer to another muscle and less than 0.5 on cartilage; at a limit exactly it is withheld). 68 pieces of the shipped areas and 22 of the withheld ones were measured on the source.

| Test | Largest of the shipped pieces | Largest of the withheld pieces |
| --- | ---: | ---: |
| Nearest point to the owner (mm) | 0.228 | 39.128 |
| Share nearer to another muscle | 0.234 | 1.000 |
| Share on cartilage | 0.000 | 1.000 |

**The areas that are shipped, and the bone each lies on** (all `unreviewed`)

| Area | Kind | Bone it lies on | Mean distance (mm) |
| --- | ---: | ---: | ---: |
| `ta2-2452-l-acromial-part-of-deltoid-muscle-o` | origin | Scapula | 0.25 |
| `ta2-2452-l-clavicular-part-of-deltoid-muscle-o` | origin | Clavicle | 0.25 |
| `ta2-2452-l-e` | end | Humerus | 0.23 |
| `ta2-2452-l-scapular-spinal-part-of-deltoid-muscle-o` | origin | Scapula | 0.25 |
| `ta2-2457-l-o` | origin | Scapula | 0.26 |
| `ta2-2458-l-e` | end | Humerus | 0.24 |
| `ta2-2458-l-o` | origin | Scapula | 0.25 |
| `ta2-2459-l-e` | end | Humerus | 0.25 |
| `ta2-2459-l-o` | origin | Scapula | 0.25 |
| `ta2-2460-l-e` | end | Humerus | 0.24 |
| `ta2-2460-l-o` | origin | Scapula | 0.26 |
| `ta2-2462-l-o` | origin | Scapula | 0.25 |
| `ta2-2464-l-e` | end | Radius | 0.26 |
| `ta2-2464-l-long-head-of-biceps-brachii-o` | origin | Scapula | 0.25 |
| `ta2-2464-l-short-head-of-biceps-brachii-o` | origin | Scapula | 0.25 |
| `ta2-2468-l-o` | origin | Scapula | 0.25 |
| `ta2-2469-l-e` | end | Ulna | 0.25 |
| `ta2-2469-l-o` | origin | Humerus | 0.25 |
| `ta2-2471-l-e` | end | Ulna | 0.44 |
| `ta2-2471-l-lateral-head-of-triceps-brachii-o` | origin | Humerus | 0.24 |
| `ta2-2471-l-long-head-of-triceps-brachii-o` | origin | Scapula | 0.25 |
| `ta2-2471-l-medial-head-of-triceps-brachii-o` | origin | Humerus | 0.25 |
| `ta2-2478-l-e` | end | Radius | 0.23 |
| `ta2-2483-l-e` | end | Pisiform bone | 0.25 |
| `ta2-2486-l-e` | end | Middle phalanx of fifth finger of hand | 0.25 |
| `ta2-2486-l-e1` | end | Middle phalanx of fourth finger of hand | 0.25 |
| `ta2-2486-l-e2` | end | Middle phalanx of third finger of hand | 0.25 |
| `ta2-2486-l-e3` | end | Middle phalanx of second finger of hand | 0.25 |
| `ta2-2486-l-o` | origin | Radius | 0.24 |
| `ta2-2491-l-e` | end | Distal phalanx of fifth finger of hand | 0.24 |
| `ta2-2491-l-e1` | end | Distal phalanx of fourth finger of hand | 0.24 |
| `ta2-2491-l-e2` | end | Distal phalanx of third finger of hand | 0.24 |
| `ta2-2491-l-e3` | end | Distal phalanx of second finger of hand | 0.24 |
| `ta2-2492-l-e` | end | Distal phalanx of first finger of hand | 0.25 |
| `ta2-2492-l-o1` | origin | Radius | 0.38 |
| `ta2-2493-l-e` | end | Radius | 0.29 |
| `ta2-2493-l-o` | origin | Ulna | 0.24 |
| `ta2-2496-l-e` | end | Radius | 0.24 |
| `ta2-2497-l-e` | end | Second metacarpal bone | 0.23 |
| `ta2-2499-l-e` | end | Third metacarpal bone | 0.24 |
| `ta2-2500-l-e4` | end | Middle phalanx of fifth finger of hand | 0.23 |
| `ta2-2500-l-e5` | end | Middle phalanx of fourth finger of hand | 0.24 |
| `ta2-2500-l-e6` | end | Middle phalanx of third finger of hand | 0.25 |
| `ta2-2500-l-e7` | end | Middle phalanx of second finger of hand | 0.24 |
| `ta2-2510-l-e` | end | Ulna | 0.23 |
| `ta2-2512-l-e` | end | Radius | 0.26 |
| `ta2-2512-l-o` | origin | Ulna | 0.25 |
| `ta2-2515-l-o` | origin | Ulna | 0.79 |
| `ta2-2516-l-e` | end | Distal phalanx of first finger of hand | 0.24 |
| `ta2-2516-l-o` | origin | Ulna | 1.17 |
| `ta2-2517-l-e` | end | First metacarpal bone | 0.24 |
| `ta2-2517-l-o` | origin | Radius | 4.48 |
| `ta2-2526-l-e1` | end | Proximal phalanx of first finger of hand | 0.23 |
| `ta2-2529-l-e` | end | Proximal phalanx of fifth finger of hand | 0.24 |
| `ta2-2529-l-o` | origin | Pisiform bone | 0.25 |
| `ta2-2531-l-o` | origin | Hamate bone | 0.24 |
| `ta2-2533-l-o` | origin | Fifth metacarpal bone | 0.23 |
| `ta2-2533-l-o1` | origin | Fourth metacarpal bone | 0.24 |
| `ta2-2533-l-o2` | origin | Third metacarpal bone | 0.24 |
| `ta2-2533-l-o3` | origin | Second metacarpal bone | 0.24 |
| `ta2-2533-l-o4` | origin | First metacarpal bone | 0.24 |

Areas with a reviewed exception for the distance to their bone: `ta2-2516-l-o` (1.17 mm), `ta2-2517-l-o` (4.481 mm).

<!-- numbers:end -->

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
- an accessor does not belong to its own mesh (the builder names each accessor after its mesh, so two meshes that swap their normals are found though each accessor is still used once);
- a muscle does not account for both ends in the table of sources (neither a measured row nor a `notMeasured` entry), a row has other targets than `reachRequired`, one passage stands for the origin and the end without `sameSentence`, or the manifest's `inferred`, `variable` or `reachMeasured` differ from the table;
- the evidence of a repair is wrong: not exactly one record for each mirrored area, a distance that is missing or negative, a record that `judgeRepair` refuses again, a record that names another area or other bones than the repaired mesh and its bone, or a `boneException` that differs from the entry of the table of sources;
- a withheld object has a row, an owner, a part, a kind or an index that its name does not give (a deliberate change of kind needs a sourced `kindOverride`), or the manifest says another part or kind than the allowlist (derived from the TA2 chapter as for an exported object);
- a piece of an area lies at a limit exactly (a limit is a withheld value: a piece passes only below `ownerMinMm`, `otherShare` and `cartilageShare`);
- the size limits are broken: the first view (muscles, bones, context) at most 3 MB, attachments at most 2 MB;
- the credits text of either language lacks the authors, the BodyParts3D notice word for word, the licence, the link to its conditions or the list of changes;
- the manifest contains the path of a computer.

And since the reviews, each of these too:

- **the shape of the manifest and of the table of sources** is wrong, tested in one place (`model-shape.mjs`): a type, a non-finite or unordered bound, `coordinates` that are not metres, up +Y, front +Z, left +X, a negative or missing distance, a repair, correction or exception with no evidence, an empty text, an empty list of materials seen, a source with an empty page or quote, a limit that is not the build's;
- an area is not `unreviewed`, or a piece of a shipped area fails a test, or a withheld area shows no piece that fails the test of its reason;
- the manifest measures something that the decoded files do not show (tolerance 1 mm, and 0.15 for a share): the distance of an area to its owner, the pieces of an area, the number of welded pieces of a muscle mesh, the gap of a muscle to a bone; or the coverage differs from what the reach rows, the parts and the withheld list give;
- a name override is not in the fixed list of object and term pairs;
- a file has an accessor that no mesh uses (the set of accessors is compared, not the count), a mesh that does not use its own accessors, a primitive that is not triangles, a material that is not the layer's, or a scene that does not hold exactly the mesh nodes;
- the credits text has an empty change entry, or an intro that lists some licence conditions and not all of them;

- the manifest differs from the allowlist in any of: ID, layer, side, region, original name, `ta2Id`, `ta2Exact`, muscle, part, kind, bone term; or the allowlist differs from the names (owners, part slugs and rows are derived from the TA2 chapter); or the model report; or a mesh is not in both;
- the source differs from the approved pin (name, repository, commit, both hashes, licence), a mesh names another source, or the recorded anatomy sources differ from the table;
- the exclusion evidence is incomplete: other rules than the build's, fewer objects checked than handled, no materials or collections seen, or the collections of the four layers missing;
- an area lies on a bone the opened source does not name, is more than 3 mm from its owner, or more than 1 mm from its bone with no exception; or its bone differs from the nearest bone found again on the decoded shapes;
- an attachment list differs from the areas that name the muscle, a withheld object is exported, or the withheld list, a reason code or a coverage differs from what the meshes and the allowlist give;
- a file has a glTF mesh whose name differs from its node, a node without a mesh, an accessor that no mesh uses, or an excluded name in a mesh name; or the folder holds a file that the manifest does not list, whatever its name or type (it is reported, never deleted);
- a number the manifest needs (limit, deviation, triangles) is missing or not finite, or a limit is above its layer's.

A build removes only an older file of the form `upper-limb.l.<layer>.<12 hex>.glb`. It never deletes another file; the stray file is reported by the check.

## What issue 7 needs

To load, pick, highlight and frame one muscle:

- **Load.** `fetch('/models/manifest.json')`, then load the files of the layers wanted with three.js `GLTFLoader` and `MeshoptDecoder` (`three/addons/libs/meshopt_decoder.module.js`). No Draco decoder is needed. Files are immutable by name; only the manifest should be fetched fresh. The sizes are in the numbers block. Load the attachments file only when areas may be shown, which is not yet (see Areas).
- **Find.** `scene.getObjectByName(id)` in a loaded file finds a mesh by its manifest ID. A muscle's meshes are `manifest.muscles[i].meshes`, its areas `manifest.muscles[i].attachments`. A muscle with `state: "missing"` has no mesh: show it as missing.
- **Pick.** Raycast against the objects of the muscle layer. The name of the hit object is the mesh ID, and `object.userData` holds the node `extras` (three.js puts them there), including `muscleId`. A head is its own mesh, so the pick returns the head, and the muscle is `userData.muscleId`.
- **Highlight.** The material is shared by every mesh of a layer. Clone it for the mesh to highlight (`mesh.material = mesh.material.clone()`), or swap in a second material, and never change the shared one.
- **Frame.** Take `bounds` (world, metres) of the mesh, or the union of the meshes of the muscle, from the manifest before the file is loaded; centre the camera on the box and set the distance from its size and the field of view. The browser test proves the manifest bounds equal the loaded objects' boxes to 0.05 mm, and that a camera placed this way sees the whole box.
- **Tendon.** Read the attribute `_TENDON` (three.js names it `_tendon`, values 0 and 1) in a patched `MeshStandardMaterial`: in `onBeforeCompile` add `attribute float _tendon; varying float vTendon;` and mix `diffuseColor.rgb` with the tendon colour by `step(0.5, vTendon)` after `#include <color_fragment>`. The colours belong to the design, not to the export. Bones have `_cartilage` the same way.
- **Coordinates.** Y up, front +Z, left +X, metres. Meshes are in place, with no transform of their own except the lossless one of the quantisation (three.js applies it).
- **Areas.** **Do not show an area to a learner while `review` is `unreviewed`**, which is every area for now: the data does not claim any of them is right. When one is `reviewed` in a later issue, they overlap the bone surface (a fraction of a millimetre from it on average): draw them with a polygon offset to avoid z-fighting. `kind` (`origin` or `end`) is in the manifest and in `extras`; the material is one for the layer. `bone` names the bone the area is nearest to. `kindConflict` and a `boneMeanMm` above 1 are open questions for an anatomist.
- **Coverage.** Show a muscle whose `coverage` is `partial` as incomplete, with the code in `coverageReason`: a head withheld, a part missing, or an end that stops short of its bone (`reach` says by how much).
- **State.** Show `reconstructed` differently from `from-model` (decision 0003). Only the three mirrored areas are `reconstructed`; no mesh is `schematic`.
- **Right side and other regions.** Add files named `<region>.<side>.<layer>.<hash>.glb` and entries in the same manifest. For the right side, mirror the allowlist: the left body is an exact mirror of the right one in the model, and `evidence.mirror` shows how exact.

## Testing

- `scripts/tests/model-export.test.mjs` (in `pnpm test:unit`): the guard and the allowlist (a deny hit stops the build, also when the allowlist names the object); names, IDs and the fixed list of name overrides (T2 with the row of T1 is refused); side rules; the repair rule on good and bad examples; weld, face direction and negative scale on a cube; simplification and the exact measuring of deviation on cases with a known answer; normals on a sphere; the tendon border; a file written twice is byte-identical; the three tests on pieces and the reach on small meshes with a known answer; each check of `pnpm check:models` failing on a bad example, including each mutation the reviews found and the further ones the build's author tried (see the test names: shape, withheld evidence, decoded geometry, the glTF inventory); a build that keeps every file it does not own; that every quote of the source table is in the opened text, when that text is on the computer; that the numbers block of this spec is the generated text; and that the committed manifest is the generated text.
- `tests/credits.spec.ts`: in Russian and English, the credits page is reached from the footer, shows the authors, the BodyParts3D notice word for word, the two licence links and the changes, links to the four files and the manifest, each of which downloads at the size the manifest gives, the language switch keeps the page, and at 320 px wide the page has no sideways scroll with the commit hash wrapped and no two sentences run together.
- `tests/model-files.spec.ts` (desktop and phone, against the built site). It adds no page to the site: a document made by the test loads three.js from `node_modules` and the files from `/models/`. It checks that the nodes are the manifest's meshes and the files are cached as immutable, that the manifest bounds equal the loaded boxes and a camera framed from the manifest sees a head whole, that a ray from 1 cm outside picks every muscle mesh first and gives its muscle ID, that each layer has one material and a highlight on one mesh leaves another unchanged, that the short head of the biceps has `_tendon` values of 0 and 1 with no mixed triangle and the supraspinatus has zeros, and that every area is on the left, each with a bone of the limb, each `unreviewed`, with no withheld object in any file. Run against a manifest with one bound and one ID changed, it fails.
- The same output twice: `pnpm model:build` run twice, then the hashes of the files compared.

## Results

Measured on the pinned model (Blender 5.3.1, glTF-Transform 4.5.1, meshoptimizer 1.3.0). The sizes, counts, hashes and deviations of the files are in "Numbers of the build" and are not repeated here.

- **Budget.** The first view is far below its limit and the attachments are far below theirs (numbers block). The muscles keep almost all their triangles because the limit of 0.15 to 0.2 mm is tight against meshes that are already coarse; the bones, the context and the areas lose most.
- **Deviation.** Every mesh is within its limit, measured on the decoded files; the largest of each layer is in the numbers block.
- **Compressed sizes** (hand-run on 2026-12-20, Node 24.14.1 with zlib 1.3.1, on the three files of the first view; they depend on the zlib of the Node that runs them, so the numbers block does not generate them): gzip level 9 gives 634,027 bytes and Brotli 591,664 bytes.
- **Output twice.** `pnpm model:build` run twice, and `shasum -a 256` of the four files and the manifest identical both times; the file names carry the first 12 digits (numbers block). `node scripts/model-build.mjs --check` rebuilds in memory and agrees.
- **Meshopt against Draco** (`node scripts/model-compare-draco.mjs`, run on the files of this build). The script makes one float document from the committed files (dequantised, every extension removed), encodes it once with meshopt and twice with Draco (both with 14-bit positions; normals at 8 bits like the shipped files, and at 10), stops if an output uses the wrong codec, and decodes each in Node. Size in KB, raw / gzip / Brotli; decode time in Node for one file on one computer, so only the order counts:

  | Layer | meshopt (8-bit normals) | decode | Draco (8-bit normals) | decode | Draco (10-bit normals) | decode |
  | --- | --- | ---: | --- | ---: | --- | ---: |
  | muscles | 633 / 442 / 412 | 3.7 ms | 405 / 357 / 345 | 25.8 ms | 443 / 395 / 381 | 26.8 ms |
  | bones | 188 / 112 / 104 | 1.2 ms | 116 / 84 / 81 | 6.5 ms | 123 / 91 / 88 | 6.3 ms |
  | context | 109 / 66 / 61 | 0.8 ms | 76 / 55 / 52 | 3.5 ms | 79 / 58 / 56 | 2.9 ms |
  | attachments | 198 / 103 / 95 | 1.8 ms | 140 / 87 / 82 | 5.0 ms | 146 / 94 / 88 | 6.0 ms |

  **Draco is smaller on every layer.** For the first view it is 478 KB in Brotli (345 + 81 + 52) against 577 KB for meshopt, 99 KB or 17 % less. It decodes about 3 to 7 times slower in Node (36 ms against 6 ms for the first view).

  **Is meshopt still the right choice?** Yes, for now, and the reasons are not the size. (1) The first view is a third of its budget, and a gain of about 100 KB on the wire is small. (2) Draco needs its decoder in the page: three.js ships a wasm decoder of about 63 KB gzip (49 KB Brotli) plus a wrapper, against 8 KB for the meshopt decoder, which takes back about half of the gain on the first visit and all of it for a learner who loads only the muscles. (3) Decoding Draco is tens of milliseconds on a fast computer and has to run in a worker on a phone, where it may be several times slower (not measured); meshopt decodes in a few milliseconds on the main thread. (4) The tendon border (duplicated border vertices and a normalised 8-bit attribute) has been proved to survive only with meshopt; Draco reorders and may re-merge vertices, and that has not been tested. (5) The pipeline, the checks and the browser tests are built on meshopt. This should be looked at again when the whole body (242 muscles, four to five times the muscles file) approaches the budget: Draco would then save about 270 KB in Brotli on the muscles alone.
- **Crossing** (`node scripts/model-compare-crossing.mjs`, on the muscles file, which this round did not change): of 1,098 ordered pairs of muscle meshes with overlapping boxes, 237 have vertices inside another muscle in the source. The output crosses a little more than the source: 6,891 vertices inside another muscle against 6,796 (95 more), and the deepest crossing is 7.325 mm against 7.322 mm. The largest increase in depth for any pair is 0.063 mm (oblique head of the adductor pollicis inside the opponens pollicis). Simplifying moves vertices, so a small increase is expected; nothing in the build removes crossings.
- **Pictures** (source on the left, output on the right, three.js with studio light on a dark stage, tendon in pale, drawn with a one-off page that is not in the repository): made with the first version of the export; the muscle meshes are the same bytes now. Front, back and both sides at region level, and close-ups of the short head of the biceps, the flexor digitorum superficialis, the supraspinatus, the abductor pollicis brevis and the opponens digiti minimi. The silhouettes and the tendon borders are the same. The tendon border is sharp and has no seam. The abductor pollicis brevis and the other small hand muscles are coarse in the model itself (300 to 700 vertices), and the output is as coarse as the source and no coarser. Pictures of the muscles that stop short of their bone were drawn for the review of this round (not in the repository): the extensor digitorum ends on the middle phalanges and its tendons stop before the distal ones, and the abductor and the flexor of the thumb end in the air before the proximal phalanx.
- **Sides.** Every mesh is on the correct side by the 2 mm rule. Three areas were repaired (above).
- **Browser.** The Playwright runs of `model-files.spec.ts` and `credits.spec.ts`, each on desktop and phone, pass. Loading all four files and decoding them took under a second in headless Chromium here.

## Limits and open questions

- Names, shapes and placement of the muscles are the model's. The model report says that nobody has checked them against an anatomy source, and this issue does not change that. The meshes are `from-model`, not reviewed by an anatomist.
- **No area is reviewed.** All areas are `unreviewed`; the review that turns one into `reviewed` is a later issue, against an opened source, by someone who looked at the area on the bone. Until then a viewer shows none.
- The anatomist's list: the one area whose material disagrees with its name (`ta2-2471-l-long-head-of-triceps-brachii-o`), the exceptions for the distance to the bone, the withheld objects, the muscles that stop short of their bone, the palmar interossei (one of three), the small separate pieces of three muscle meshes, and the two areas named "Common ..." that belong to no muscle. Withheld objects need a decision before they return.
- **Ends not measured.** The reach is measured only where the opened text names a bone for the end, and `inferred` targets rest on a match of names that no anatomist has checked. The ends listed under `notMeasured` have no measure, so the extent of those muscles is as the model has it.
- **Tests on areas are a screen, not a proof.** A piece can pass all three tests and still be on the wrong spot of the right bone. The tolerances were chosen from this model's measurements and may need a second look when the right side is added.
- The table of expected attachments lists bones by TA2 term from one text (Gray, 1918), whose terms are older than TA2. It does not say which metacarpal or which finger. A second text should confirm what the first says before the teaching texts rely on it.
- The measure of deviation uses vertices, not interior points. One mesh is kept unsimplified because the simplifier's estimate missed a spike.
- The `.blend` has two open meshes in this region (humerus, vertebra T8). They are exported as they are.
- The five placeholder colours in the files are not a design.
- Z-Anatomy content from 2027 is non-commercial only (decision 0003). The pinned file is from before; do not update the pin without a new licence check.
- Decision 0002 says model files go on R2 because static assets are limited to 25 MiB per file. These files are far below that (the largest is under 1 MB), so they are served as static assets for now. The address of the manifest is the only thing a viewer needs to configure if that changes.
