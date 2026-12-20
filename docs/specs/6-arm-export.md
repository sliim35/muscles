# Export the shoulder and arm as small web files (issue 6)

One region, the left upper limb, becomes four small web files that a browser can load, pick from and frame: the muscles, the bones, a light set of trunk bones, and the places where the muscles attach. No page changes here. Issue 7 builds the viewer on these files.

The three acceptance lines, as given in the issue:

1. The script gives the same output when run twice. Check: `pnpm model:build` twice, compare hashes.
2. Every mesh has a stable ID, TA2 ID, source, licence and state. Check: `pnpm verify`.
3. No excluded part is present, and attachment areas are on the correct side. Check: `pnpm verify`.

## What is exported

Region `upper-limb` in `src/data/muscles.json`: 42 muscles. 40 have meshes. The manifest gives each of them a `coverage` (see "Coverage and what is withheld"): `complete`, `partial` (two muscles) or `missing` (two). `ta2-2475` (articular muscle of the elbow) and `ta2-2520` (short palmar muscle) have none in the model (`docs/model-report/report.json`). They go into the manifest as `missing`, so the viewer can say so, and are never drawn.

One side in full detail: the body's left. Left is +X, as the model report showed from 118 pairs of bones. The file names and the manifest carry the region and the side, so the right side and other regions are added later as more files and more manifest entries, with no change of format.

| Layer | What | Source collection | Meshes |
| --- | --- | --- | ---: |
| `muscles` | The 40 muscles, less one withheld head. Heads and parts are separate meshes with one muscle record each | `4: Muscular system` | 50 |
| `bones` | The free upper limb and the shoulder girdle: clavicle, scapula, humerus, radius, ulna, 8 carpals, 5 metacarpals, 14 phalanges | `1: Skeletal system` | 32 |
| `context` | Light trunk bones for orientation: manubrium and body of sternum, left ribs 1 to 12, vertebrae C7 and T1 to T12 | `1: Skeletal system` | 27 |
| `attachments` | Origin and end areas of the muscles, one mesh each | `2: Muscular insertions` | 78 |

**Why these bones.** The areas are meshes that lie on the bone surface. For every area the build measures the distance from its vertices to every bone of the limb and the context bones, and records the nearest bone and the mean distance (`bone`, `boneMeanMm`). It stops if the nearest bone of any area is not a limb bone. None of the 82 areas read from the model has a rib, the sternum or a vertebra as its nearest bone, so the context layer is only for orientation, and no muscle of this region attaches to the trunk in the model. A one-off check against all 159 bones of the model on the left side or the midline (Blender, not part of the build) found the same, once the three misplaced areas below were mirrored. The whole limb skeleton is exported, not only the bones that were touched, because a hand drawn without its lunate looks wrong. The hip bone and the skull are not exported: no muscle here attaches to them.

Four areas lie close to a bone but do not touch it as the others do (mean distance above 1 mm: `ta2-2483-l-ulnar-head-of-flexor-carpi-ulnaris-o` 1.9 mm, `ta2-2516-l-o` 1.2 mm, `ta2-2518-l-o` 3.7 mm, `ta2-2517-l-o` 4.5 mm). Each is an origin that Gray (1918) places on an aponeurosis or on the interosseous membrane between radius and ulna, which no bone surface touches. They are kept as reviewed exceptions (`scripts/model-export/attachment-sources.json`, each with its quote), and the manifest says `boneException`. The other 74 are at 0.26 mm on average, and none is above 0.8 mm.

### Left out, and why

- **Non-muscle objects in the muscle collection.** Z-Anatomy marks them by material. The allowlist names meshes one by one, so none of them can enter by accident. Not exported: material `Bursa` (78 meshes in the whole body), `Fascia` (56), `Articular capsule` (68), `Ligament` (349 in the skeleton, joints and muscle collections). In the upper limb the collection `Muscles of upper limb` holds six meshes with the material `Ligament`, and `Fascia of upper limb` six more (counted in the model, none exported). Tendon sheaths, retinacula and the palmar aponeurosis are not muscles and are not part of this issue.
- **Areas that no muscle owns.** `Common flexor tendon.ol` and `Common extensor tendon.ol` are origin areas for several forearm muscles. Their names do not name a muscle, and saying which muscles share them needs a source that has not been opened. Left out, and not listed in `withheld` because they never entered the allowlist.
- **Withheld.** Five objects were read from the model and measured, and are not exported: see "Coverage and what is withheld".
- **Muscles with no area in the model.** 8 of the 40 muscles have no attachment area in the export: `ta2-2481`, `ta2-2482`, `ta2-2506`, `ta2-2521`, `ta2-2525`, `ta2-2532`, `ta2-2534`, and `ta2-2522` (the model's only areas for it belong to the withheld deep head). They have a muscle mesh and no attachment entry. This is not an error of the export.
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
| `scripts/model-export/attachment-sources.json` | Where each area should lie, from Gray (1918): the bones, the page and the quote, and the reviewed exceptions |
| `scripts/lib/model-export.mjs` | Rules: the guard, IDs, sides, the repair rule, limits, the allowlist check, owners from names, coverage, credits rules |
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

Side is `l`, or `m` for a single mesh on the midline (sternum, vertebrae). `r` is reserved for the right side. `o` is an origin area and `e` is an end area. This is how Z-Anatomy names them (`Biceps brachii muscle.el`), and `kind` in the manifest says `origin` or `end`. TA2 and our texts call the end an insertion; the viewer may use either word. The model also colours these areas with materials named `Origin-...` and `End-...`. In 3 of the 82 areas read from the model the material disagrees with the name; the model has 20 such areas in the whole body. The name decides `kind` unless the bone and an opened source say otherwise. Each case: `Long head of triceps brachii.ol` (named origin, material says end): the area lies on the scapula, where Gray puts the long head's origin, so the name is right and the manifest keeps `kindConflict: "end"`. `Deep head of flexor pollicis brevis.ol` is withheld with its head. `Adductor pollicis.el` (named end, material says origin) lies on the capitate bone, which Gray lists as an origin of the adductor pollicis and not as an end, so it is an origin: the ID is `ta2-2526-l-o`, the original name stays in `originalName`, and the manifest records `correction` (from `end` to `origin`, the reason `bone-agrees-with-material`, and the source with page and quote). The old ID `ta2-2526-l-e` is gone. No other ID changed because of a kind.

**TA2 IDs of bones** come from the Z-Anatomy table (`TA2.csv`) by exact English name, and the row must be in the official TA2 Part 2 (rows 351 to 2771 except 2259, `src/data/ta2-row-index.json`). A bone that Z-Anatomy adds with a compound number such as `1265*1` has no row of its own. The manifest records the row before the asterisk, with `ta2Exact: false` and the term of that row, for example the first metacarpal bone gets row 1265 "Metacarpal bone", the third to seventh ribs row 1106 "True ribs", the finger bones rows 1277, 1278 and 1279. This is the parent's number, not the bone's. The build compares each recorded row and term with the file. Vertebra C7 has the exact row 1057 "Vertebra prominens": the official Part 2 lists "Vertebra C7" under it (`vendor-models/ta2-official/part2.txt`, row 1057, lines 1343 to 1345; Z-Anatomy's table has no row of that name, so the allowlist gives `ta2Name` for the lookup). Its ID is `ta2-1057-m`, not `ta2-1032-m-vertebra-c7`.

**TA2 IDs of muscle meshes are exact.** Every muscle, head and part is a term of the TA2 muscle chapter, and the build derives the row from the object name (the English term, with or without the word "muscle") and stops if it differs from the allowlist. `ta2Id` is that row, for example 2466 for the short head of the biceps and 2454 for the acromial part of the deltoid, with `ta2Exact: true`. `muscleId` and `muscleTa2Id` stay the muscle's (`ta2-2464`, 2464), for grouping. The mesh ID keeps the muscle ID, so no mesh ID changed. An attachment area has no row of its own: its `ta2Id` is the row of its owner, the head or the muscle that its name gives, with `ta2Exact: false`. The earlier version of this spec said that heads have no rows; that was wrong.

**Owners are derived, not trusted.** The part slug, the row and the owner of every allowlist object and area are derived from the object's name and the TA2 chapter, and `pnpm check:models` runs the same derivation, so swapping two head slugs or the owners of two areas is found.

**Muscle IDs** come from `src/data/muscles.json`. Names are left there: the manifest has no learner-visible text. For bones it keeps `ta2Term`, the English term of the TA2 row, only so that the row can be checked.

## The manifest

`public/models/manifest.json`, schema 1, one line for each mesh, file and muscle. About 121 KB (17 KB gzip). Top level:

- `generator` (script and tool versions), `source` (repository, commit, SHA-256 of the zip and of `Startup.blend`, licence), `coordinates` (units `m`, up `+Y`, front `+Z`, left `+X`, origin, conversion from the model, side tolerance), `compression`, `budget` (limits and actual sizes).
- `files`: for each file its `path`, `layer`, `region`, `side`, `bytes`, `sha256`, `nodes`, `triangles`.
- `muscles`: for each of the 42 muscles of the region: `id`, `ta2Id`, `state` (`from-model` or `missing`), `coverage` (`complete`, `partial`, `missing`), `coverageReason` (a code or null), `meshes`, `attachments` (the IDs), `partsExpected`, `partsFound` and `partsSource` for the three grouped muscles, and `reason` for a missing one.
- `withheld`: the objects read and measured and not exported, each with `name`, `layer`, `muscleId`, `part`, `reason` (a code), `source` (id, page, quote), a short `note` for a reader of the file, and the numbers that show why (`evidence`). No text for a learner.
- `anatomySources`: the opened texts the sources point to, with their SHA-256.
- `meshes`: for each mesh: `id`, `layer`, `region`, `side`, `file` (index into `files`), `node` (the node name in the file, equal to `id`), `ta2Id`, `ta2Exact`, `ta2Term` (bones), `muscleId` and `muscleTa2Id` (muscles and areas), `part` (slug or null), `source` (`z-anatomy@4a317a3b`), `licence` (`CC-BY-SA-4.0`), `state`, `originalName` (the object name in the model), `bounds` (world min and max, metres), `triangles`, `sourceTriangles`, `limitMm`, `maxDeviationMm`, `closed`, `simplified: false` where it applies, `tendonTriangles` and `components` (muscles) or `cartilageTriangles` (bones), and for areas `kind`, `kindConflict`, `correction`, `bone`, `boneMeanMm`, `boneException`, `muscleMinMm`, `muscleMeanMm` and `repair`.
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

## Coverage and what is withheld

An independent review of the first version found that the model itself has mistakes in this region, and that the export carried them on. For each of the 82 areas the build now measures its distance to the surface of its owner (the muscle, or the head its name gives): `muscleMinMm`, `muscleMeanMm`. It also measures the bone the area touches (`bone`, `boneMeanMm`), and compares that bone with the opened source in `scripts/model-export/attachment-sources.json` (Gray, *Anatomy of the Human Body*, 1918, public domain, SHA-256 in the file; each entry has the printed page and the words of the book). The build stops, and `pnpm check:models` fails, if an area

- lies on a bone that the source does not name for that muscle (or head) and kind;
- has its nearest point more than 3 mm from its owner;
- lies on average more than 1 mm from its bone and has no reviewed exception with a quote.

Each of the five objects below was checked on the geometry first. Where an opened source and the geometry disagree with the model, the object is **withheld**: it is read, measured and listed in `manifest.withheld` with a reason code and the source, and not exported.

| Object | Code | What was measured | Source |
| --- | --- | --- | --- |
| `Extensor carpi ulnaris.el` (the only end area of the muscle) | `wrong-bone` | The patch lies on the triquetrum (0.25 mm). The ulnar head of the muscle reaches the fifth metacarpal (0.03 mm), and the patch is 8.8 mm from that bone. | Gray p. 454: inserted into the tubercle at the base of the fifth metacarpal. No replacement is built. |
| `Flexor pollicis longus.ol` | `detached-from-muscle` | The patch lies on the ulna (0.22 mm) and its nearest point is 39 mm from the exported muscle. The other origin patch (`.o1l`, radius) touches the muscle. | Gray p. 449: the muscle arises from the radius and the interosseous membrane, "and generally by a fleshy slip from the medial border of the coronoid process". Whether the model means that variable slip is not decided here. |
| `Deep head of flexor pollicis brevis.l` and its patches `.ol`, `.o1l` | `identity-unverified`, `head-withheld` | The head has two origin patches and no end patch. One (`.o1l`) lies on the first metacarpal (0.24 mm), where Gray places the origin. The other (`.ol`) lies on the trapezium (0.26 mm), which Gray does not name. The head stops 7.7 mm from the proximal phalanx of the thumb, where Gray ends it; the superficial head stops 3.4 mm short. The reviewer found the head's landmarks like those of the opponens pollicis; the measurement does not show that (the two meshes are 0.4 mm apart at the nearest point and 7.9 mm on average), so the head is not proved wrong. The sources and the model disagree and no anatomist has looked at it. | Gray p. 461 (origin and end). Withheld by decision, until an anatomist has looked. The muscle keeps its superficial head and is `partial` with reason `part-withheld`. |

**Coverage.** Every muscle has `coverage`: `complete`, `partial` or `missing`, and `coverageReason`, a code. A viewer decides the words.

| Muscle | Coverage | Code |
| --- | --- | --- |
| `ta2-2475` (articular muscle of the elbow), `ta2-2520` (short palmar muscle) | `missing` | `no-mesh-in-model` |
| `ta2-2522` (flexor pollicis brevis) | `partial` | `part-withheld`: the deep head |
| `ta2-2534` (palmar interossei) | `partial` | `parts-missing-in-model`: the model has one of the three muscles of the group (76 vertices at the fifth metacarpal), where Gray p. 465 says "three in number". The geometry is exported as it is, `from-model` |
| the other 38 | `complete` | |

The grouped muscles are counted in the allowlist (`partsExpected`, each with its quote) against the connected parts of the mesh (`components`, found on the welded source): the lumbricals have 4 of 4, the dorsal interossei 4 of 4, the palmar interossei 1 of 3. The check recomputes the coverage from the meshes and the withheld list and fails if the manifest says something else.

**Suspicious, and kept.** Nothing else fails a rule, and an anatomist should still look at these:

- `ta2-2500-l-e3` (extensor digitorum, end on the proximal phalanx of the index finger): its nearest point is 1.7 mm from the muscle, because the index tendon of the mesh stops short. The bone agrees with the source.
- Four origins on an aponeurosis or the interosseous membrane lie more than 1 mm from their bone (reviewed exceptions above).
- `Long head of triceps brachii.ol`: the material says end, the name and the bone say origin.
- Small separate pieces in muscle meshes (`components`): the flexor digitorum profundus has four (6,476 triangles and three pieces of 78, 30 and 16), the extensor carpi radialis longus two (the second has 2 triangles), the oblique head of the adductor pollicis two (the second has 2 triangles). They are in the model. They are exported as they are, and an anatomist or a mesh repair should decide.
- Eight muscles have no area in the export (above), and 8 of the 32 that have areas have only an origin or only an end (`ta2-2462`, `2468`, `2507`, `2531`, `2533`: origin only; `2491`, `2499`, `2500`: end only). The export does not add what the model lacks.
- Where Gray names more than the model has (for example the humeral head of the flexor carpi ulnaris has no origin area), nothing is added.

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
- the credits text of either language lacks the authors, the BodyParts3D notice word for word, the licence or the list of changes;
- the manifest contains the path of a computer.

And since the review, each of these too:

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

- `scripts/tests/model-export.test.mjs` (in `pnpm test:unit`): the guard and the allowlist (a deny hit stops the build, also when the allowlist names the object); names and IDs; side rules; the repair rule on good and bad examples; weld, face direction and negative scale on a cube; simplification and the exact measuring of deviation on cases with a known answer; normals on a sphere; the tendon border (no mixed triangle, duplicated border vertices with equal position and normal, border vertices unmoved); a file written twice is byte-identical; each check of `pnpm check:models` failing on a bad example, including each mutation the review found (adductor kind, withheld objects, coverage, exact rows, swapped heads and owners, bones and kinds against the source, provenance, exclusion evidence, glTF mesh names, loose accessors, stray files); a build that keeps every file it does not own; and that every quote of the source table is in the opened text, when that text is on the computer; and that the committed manifest is the generated text.
- `tests/credits.spec.ts`: in Russian and English, the credits page is reached from the footer, shows the authors, the BodyParts3D notice word for word, the two licence links and the changes, links to the four files and the manifest, each of which downloads at the size the manifest gives, and the language switch keeps the page.
- `tests/model-files.spec.ts` (desktop and phone, against the built site). It adds no page to the site: a document made by the test loads three.js from `node_modules` and the files from `/models/`. It checks that the nodes are the manifest's meshes and the files are cached as immutable, that the manifest bounds equal the loaded boxes and a camera framed from the manifest sees a head whole, that a ray from 1 cm outside picks every one of the 50 muscle meshes first and gives its muscle ID, that each layer has one material and a highlight on one mesh leaves another unchanged, that the short head of the biceps has `_tendon` values of 0 and 1 with no mixed triangle and the supraspinatus has zeros, and that all 78 areas are on the left, each with a bone of the limb, with no withheld object in any file. Run against a manifest with one bound and one ID changed, it fails.
- The same output twice: `pnpm model:build` run twice, then the hashes of the five files compared. The result is below.

## Results

Measured on the pinned model (Blender 5.3.1, glTF-Transform 4.5.1, meshoptimizer 1.3.0), after the repair round.

| File | Meshes | Triangles (source to output) | Bytes | gzip | Brotli | Largest deviation (limit) |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| `muscles` | 50 | 122,000 to 116,632 | 648,356 | 453,856 | 422,014 | 0.165 mm (0.15 to 0.197) |
| `bones` | 32 | 46,856 to 24,774 | 192,260 | 114,691 | 106,669 | 0.148 mm (0.15 to 0.4) |
| `context` | 27 | 121,413 to 13,977 | 111,912 | 67,894 | 63,003 | 0.962 mm (1.0) |
| `attachments` | 78 | 124,036 to 25,658 | 243,528 | 122,786 | 113,698 | 0.147 mm (0.15) |
| First view (first three) | 109 | 155,383 | 952,528 | 636,441 | 591,686 | |
| `manifest.json` | | | 121,020 | 16,867 | 12,071 | |

The first view is 0.91 MB against a limit of 3 MB, the attachments 0.23 MB against 2 MB. The muscles keep almost all their triangles because the limit of 0.15 to 0.2 mm is tight against meshes that are already coarse; the bones, the context and the areas lose most.

- **Deviation.** Largest deviation of any mesh from its source, measured on the decoded files: 0.165 mm for a muscle, 0.962 mm for the trunk context. Every mesh is within its limit.
- **Output twice.** `pnpm model:build` run twice, and `shasum -a 256` of all five files was identical both times (first 12 digits: manifest `d29d1c5eab54`, muscles `7d32556c39e3`, bones `dbd6e98dfaa6`, context `4333d37b167e`, attachments `565ea3650f2c`). The hashes in this section were generated from that build. The earlier hash `385337ef` was from the first version, before the repair round.
- **Meshopt against Draco** (`node scripts/model-compare-draco.mjs`). The first comparison encoded both codecs into one file and was wrong (reviewer's finding). The script now makes one float document from the committed files (dequantised, every extension removed), encodes it once with meshopt and twice with Draco (both with 14-bit positions; normals at 8 bits like the shipped files, and at 10), stops if an output uses the wrong codec, and decodes each in Node. Size in KB, raw / gzip / Brotli; decode time in Node for one file, so only the order counts:

  | Layer | meshopt (8-bit normals) | decode | Draco (8-bit normals) | decode | Draco (10-bit normals) | decode |
  | --- | --- | ---: | --- | ---: | --- | ---: |
  | muscles | 633 / 442 / 412 | 4.4 ms | 405 / 357 / 345 | 36 ms | 443 / 395 / 381 | 34 ms |
  | bones | 188 / 112 / 104 | 2.8 ms | 116 / 84 / 81 | 7.3 ms | 123 / 91 / 88 | 9.8 ms |
  | context | 109 / 66 / 62 | 0.8 ms | 76 / 55 / 53 | 3.0 ms | 79 / 58 / 56 | 3.7 ms |
  | attachments | 238 / 120 / 111 | 4.3 ms | 168 / 103 / 97 | 7.5 ms | 175 / 110 / 104 | 9.9 ms |

  **Draco is smaller on every layer.** For the first view it is 479 KB in Brotli (345 + 81 + 53) against 578 KB for meshopt, 99 KB or 17 % less; raw, 597 against 930. It decodes 2 to 8 times slower in Node (46 ms against 8 ms for the first view). What the first, wrong table said (about half the size, Draco twice as large) was not true.

  **Is meshopt still the right choice?** Yes, for now, and the reasons are not the size. (1) The first view is 0.91 MB against a limit of 3 MB, and a gain of about 100 KB on the wire is small. (2) Draco needs its decoder in the page: three.js ships a 63 KB gzip (49 KB Brotli) wasm plus a wrapper, against 8 KB for the meshopt decoder, which takes back about half of the gain on the first visit and all of it for a learner who loads only the muscles. (3) Decoding is 40 ms or more on a fast computer and has to run in a worker on a phone, where it may be several times slower (not measured); meshopt decodes in a few milliseconds on the main thread. (4) The tendon border (duplicated border vertices and a normalised 8-bit attribute) has been proved to survive only with meshopt; Draco reorders and may re-merge vertices, and that has not been tested. (5) The pipeline, the checks and the browser tests are built on meshopt. This should be looked at again when the whole body (242 muscles, four to five times the muscles file) approaches the budget: Draco would then save about 270 KB in Brotli on the muscles alone (four times 67 KB).
- **Crossing** (`node scripts/model-compare-crossing.mjs`): of 1,098 ordered pairs of muscle meshes with overlapping boxes, 237 have vertices inside another muscle in the source. Vertices inside another muscle: 6,796 in the source and 6,891 in the output. Deepest crossing: 7.322 mm in the source and 7.325 mm in the output. Largest increase in depth for any pair: 0.063 mm (oblique head of the adductor pollicis inside the opponens pollicis). So the output crosses no more than the source.
- **Pictures** (source on the left, output on the right, three.js with studio light on a dark stage, tendon in pale, drawn with a one-off page that is not in the repository): made with the first version of the export; the meshes shown are unchanged by the repair round except for the withheld head. Front, back and both sides at region level, and close-ups of the short head of the biceps, the flexor digitorum superficialis, the supraspinatus, the abductor pollicis brevis and the opponens digiti minimi. The silhouettes and the tendon borders are the same. The tendon border is sharp and has no seam. The abductor pollicis brevis and the other small hand muscles are coarse in the model itself (300 to 700 vertices), and the output is as coarse as the source and no coarser.
- **Sides.** 187 of 187 meshes are on the correct side by the 2 mm rule. Three areas were repaired (above).
- **Browser.** The Playwright runs of `model-files.spec.ts` (6 tests) and `credits.spec.ts` (4 tests), each on desktop and phone, pass. Loading all four files and decoding them took under a second in headless Chromium here.

## Limits and open questions

- Names, shapes and placement of the muscles are the model's. The model report says that nobody has checked them against an anatomy source, and this issue does not change that. The meshes are `from-model`, not reviewed by an anatomist.
- The anatomist's list: the one area whose material disagrees with its name (`ta2-2471-l-long-head-of-triceps-brachii-o`), the four reviewed exceptions, the withheld objects and the palmar interossei (one of three), the small separate pieces of three muscle meshes, and the two areas named "Common ..." that belong to no muscle. Withheld objects need a decision before they return.
- The table of expected attachments lists bones by TA2 term from one text (Gray, 1918), whose terms are older than TA2. It does not say which metacarpal or which finger. A second text should confirm what the first says before the teaching texts rely on it.
- The measure of deviation uses vertices, not interior points. One mesh is kept unsimplified because the simplifier's estimate missed a spike.
- The `.blend` has two open meshes in this region (humerus, vertebra T8). They are exported as they are.
- The five placeholder colours in the files are not a design.
- Z-Anatomy content from 2027 is non-commercial only (decision 0003). The pinned file is from before; do not update the pin without a new licence check.
- Decision 0002 says model files go on R2 because static assets are limited to 25 MiB per file. These files are far below that (the largest is 0.6 MB), so they are served as static assets for now. The address of the manifest is the only thing a viewer needs to configure if that changes.
