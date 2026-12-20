# Model report (issue 5)

Which of the 242 muscles does the Z-Anatomy file really contain? This feature reads the `.blend` once, writes plain facts about its meshes, and compares them with the muscle records. Nothing a learner sees changes. Fixing what it finds, and exporting web files, belong to later issues.

The research numbers (39 muscles with no mesh, 3 undersized chewing muscles, 52 attachment areas on the wrong side) came from name lists and a converted file. They are expectations to test. If the model says otherwise, the report shows the real number and the evidence. A rule is never changed until a number matches.

## Files

| File | Content |
| --- | --- |
| `scripts/model-report.mjs` | The command `pnpm model:report`: checks the pins, runs Blender, builds and writes the report |
| `scripts/extract-model-facts.py` | Reads the `.blend` with Blender as a Python module and writes the facts. No judging |
| `scripts/lib/model-report.mjs` | The rules and the comparison. Pure functions, no Blender |
| `scripts/lib/model-report-render.mjs` | The Markdown page |
| `scripts/lib/find-ta2.mjs` | `findPinned` finds a git-ignored file in this checkout or the main checkout; `findTa2Csv` uses it |
| `scripts/tests/model-report.test.mjs` | Unit tests, and a test that the committed report is what the committed facts give |
| `docs/model-report/facts.jsonl` | Facts about 1,494 meshes, one JSON object per line (about 0.8 MB). No geometry. Checked on every read (see "The facts") and pinned by SHA-256 in the unit test |
| `docs/model-report/mapping.json` | The reviewed link from muscle to meshes where the name is not exact |
| `docs/model-report/published-values.json` | The published volumes, with the source that was opened |
| `docs/model-report/research-numbers.json` | The numbers the research expected, to be tested |
| `docs/model-report/report.md` | The report for people, with the totals first |
| `docs/model-report/report.json` | The same result for later issues (6 and 17 to 20) |

`facts.jsonl` is not formatted by Biome on purpose: one mesh per line makes a change in the model show up as a changed line.

## Before you run it

The model and the Python environment are git-ignored downloads kept in `vendor-models/` of the main checkout. A worktree finds them there.

- `vendor-models/z-anatomy/4a317a3b/Z-Anatomy.zip`, SHA-256 `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`, from Z-Anatomy commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`. The command checks the hash first and stops with a message if the file is missing or different.
- `Startup.blend` extracted from the zip (only that file) into the `unpacked` folder beside it. The command does this itself with `unzip` if the file is not there, and then checks its size and SHA-256 (`9f08a17ea0115fed80b2a73ecdf0a1bc2ab2f6956f37c593ce23d513ea35afcd`, computed by us from the pinned zip).
- `vendor-models/tools/bpy/bin/python`: Python 3.13 with the `bpy` 5.3.1 module, made with `uv venv --python 3.13 vendor-models/tools/bpy` and `uv pip install --python vendor-models/tools/bpy/bin/python -r vendor-models/tools/requirements.txt` (the pinned list has hashes and was made from `requirements.in`, which holds `bpy==5.3.1`). No full Blender is installed.

CI has none of these. `pnpm verify` runs the unit tests, and one of them rebuilds the report from the committed facts and fails if it differs from the committed report.

## How it runs

```
pnpm model:report                    # reads the .blend, then rewrites facts, report.json and report.md
pnpm model:report -- --from-facts    # no Blender: rebuild the report from the committed facts
pnpm model:report -- --check         # write nothing, fail if the committed report differs (CI)
```

Two runs give identical files. The Python side was run twice and gave byte-identical facts; the report has no dates and no paths.

## Safety

The `.blend` and the zip are untrusted downloads. Python runs with `-I` and a minimal environment, from a script that is not in the download. The file is opened with `bpy.ops.wm.open_mainfile(filepath=..., load_ui=False, use_scripts=False)` after automatic script running is turned off in the preferences. No script, text block or driver from the file runs: Blender prints `scripts disabled` for its own `z-anatomy.py`, and the file has no drivers on any object. Objects and collections are shown in memory so that modifiers of hidden objects are evaluated. The file is never saved. Only `Startup.blend` is taken from the zip; the `.py` files in the zip are not run.

## The facts

For each mesh object in `2: Muscular insertions` and `4: Muscular system`: name, collection, the other collections and groups it is in, modifiers, world scale, and, for the mesh with modifiers applied (as shown in the viewport, Subsurf at its viewport level): vertex and face count, boundary edges (one face), non-manifold edges (more than two faces), edges with inconsistent winding, loose vertices, a `closed` flag, the world bounding box and the signed volume in cm3. For the base mesh (before modifiers) only four fields are kept: `verts`, `faces`, `closed` and `volumeCm3`. The `closed` flag is true only when there are faces and none of those three edge counts is above zero. Only the evaluated mesh is used by the rules; the base fields show what the modifiers change. For every other collection only the mesh names are kept, so that a muscle hiding under another name can be searched for.

Every read of the facts checks them: each mesh has the required fields, a mesh name appears once, the count of mesh rows and of rows without modifiers in each collection equals the header, and a name in the list of other meshes is unique. The test also pins the SHA-256 of `facts.jsonl`, so a new extraction needs a deliberate change of that pin in the same pull request.

Checks of the facts themselves:

- **Units.** `scale_length` is 1.0 and the unit system is metric, so one Blender unit is one metre. The skeleton spans Z 0.007 to 1.714 m, a 1.7 m adult. Volumes are m3 times 1,000,000.
- **Volume code.** Tested on a 10 cm cube (1,000 cm3), the same cube mirrored with negative scale (1,000), scaled and rotated (8,000 for a 20 cm cube), with its faces turned (minus 8,000) and with a face removed (not closed). A negative world scale flips the sign and is corrected.
- **Counts.** `4: Muscular system` has 789 mesh objects, 652 of them without modifiers, and 105 text labels. `2: Muscular insertions` has 705. The report recounts these.

## Mapping a muscle to its meshes

Z-Anatomy names its meshes with the English TA2 name and a side suffix: `Sartorius muscle.l` and `.r`. `.g` (group labels) and `.j` (two-vertex leader lines) are helper objects and never count as muscles. A mesh with no suffix is a single mesh, such as the diaphragm.

1. **Exact.** A muscle matches when its English name in `muscles.json` equals a mesh name (without the side suffix), character for character. No reason is needed.
2. **Reviewed.** Every other muscle has an entry in `docs/model-report/mapping.json` with a `match` of `parts` (named parts such as heads, bellies or parts) or `none`, a `reason`, and a `judgement` flag. A `parts` entry lists the mesh names. When the muscle's name (without the word "muscle") is not inside every part's name, the entry must say `judgement: true`, and the check fails otherwise. A `none` entry may list `candidates`: organ meshes that might contain the muscle. An entry may carry `incomplete`, a reason why the parts do not make the whole muscle, and `optionalMeshes`, variant parts that TA2 prints in brackets (checked for emptiness and side, not for size or completeness). A `none` entry fails while a mesh with the muscle's exact name exists in another collection, unless `elsewhere` says whether that mesh is the muscle.
3. **Unclaimed meshes.** Every mesh of the muscle system that no muscle uses is listed in the report, grouped by kind (bursa, fascia, tendon sheath, tendon or ligament, bracketed TA2 variant). Fascia, bursae and sheaths stay unclaimed with a reason for their kind (`categoryReasons`). A bracketed variant, a mesh that fits no group, and a tendon or ligament whose name contains the name of one of the 242 muscles each need their own note in `unclaimedNotes`, or the build fails. This is how the abdominal part of pectoralis major (TA2 row 2304) and the intermediate tendon of digastric (TA2 row 2162) were found and claimed.
4. **Nearest names.** For each missing muscle a script lists the mesh names with shared words, taken from every collection. This is only a prompt for the reviewer, never a match.

The check fails if an exact name also has a mapping entry, a muscle with no exact name has none, a mesh is claimed twice, a listed mesh does not exist, or an entry has no reason.

Synonyms: the other 38 missing muscles were compared with the synonyms printed in the official TA2 Part 2 (single terms only; the table is CC BY-ND) against every mesh name in every collection. The only synonym that hits a mesh is the puborectalis one: TA2 row 2406 prints it as a synonym of the pubo-analis muscle, and the model has `Pubo-analis muscle`, which record ta2-2406 claims. It stays missing, as a judgement with that candidate named, because whether it is a gap needs an anatomist.

Which matches were judgement: the 24 muscles present as parts were matched by name alone, except the levatores costarum (its parts' names lack the muscle's name; the official TA2, Part 2, rows 2308 to 2310, gives the parts) and the oblique arytenoid. Every `none` entry that names a candidate mesh is judgement. The report lists them all.

## What "wrong" means

Stated before looking at the result. A muscle with meshes is wrong if any of these holds. Otherwise it is present, which means only that the mapped meshes exist on both sides and pass the automatic checks. Anatomical completeness, shape and placement were not checked, and size only for the three muscles with a published value. A muscle with no meshes is missing.

1. **Empty.** A mesh has no faces or vertices, or its bounding box is under 1 mm in every direction.
2. **Wrong side.** A mesh named `.l` has the centre of its bounding box more than 2 mm on the right of the midline, or a mesh named `.r` more than 2 mm on the left. 2 mm is the slice interval of the MRI scans the body started from (Z-Anatomy's body is built on BodyParts3D, per the known-issues page of a downstream project).
3. **Side missing.** One side has no mesh. A mesh without a side in its name counts for the side it lies on, but is still wrong, because a muscle mesh must say its side. A mesh without a side that spans the midline (diaphragm, transverse arytenoid) is fine.
4. **Undersized.** Only where a published volume was found and opened: a closed mesh (the sum of the muscle's parts) is below 50% of the published mean for that side. An open, inside-out, empty or absent mesh on a side has no reliable volume, so that side gets no size verdict (an absent side is never a measured zero) and a warning.
5. **Incomplete.** The mapping says so, with a reason. Used once, for the oblique arytenoid, as a judgement.

Not counted as wrong, but listed as warnings: a mesh that is not closed, or has its faces turned inside out. Left and right muscle meshes have nearly the same volume (most are equal at the recorded precision, a few differ slightly: the report gives the count and the largest difference), so a left against right size check was left out. Geometry was not compared.

The 50% limit is a choice, not a published value. It is far from normal variation: the study below found left and right means within 8% of each other, and the three chewing muscles fall to 13% to 32%.

### Published values

Only the three chewing muscles have one, from Ng HP et al., "Quantitative analysis of human masticatory muscles using magnetic resonance imaging", Dentomaxillofac Radiol 2009;38(4):224-231, doi 10.1259/dmfr/75198413, PMID 19372110. The abstract (read on PubMed) gives mean volumes of 12 adults aged 20 to 25 from 1 mm MR scans: masseter 29.54 (left) and 29.65 (right) cm3, lateral pterygoid 9.47 and 10.23, medial pterygoid 8.69 and 8.92. The report says plainly that the other 239 muscles were not checked for size.

## Attachment areas on the wrong side

Areas are the meshes of `2: Muscular insertions`. A name is `<muscle>.<o or e><number><l or r>`, for example `Piriformis muscle.e1l`.

- **Which side is left.** Left is +X. The report shows how this was read from the file and not assumed: in every one of the 118 paired bones the `.l` bone has the larger X; the lower lobes of the lungs, the spleen, the stomach and the ventricles agree.
- **Midline.** X = 0, the median of the bone pairs' midpoints (spread under 0.5 mm).
- **Rule.** The area's side is the sign of the centre of its bounding box, with modifiers applied. It is wrong when this centre is more than 2 mm on the other side. Areas within 2 mm are too near the midline to judge and are listed, not counted. The report also counts the areas whose whole bounding box is on the wrong side.
- **Pairs.** A swapped pair is a `.l` and `.r` area of the same muscle and number that are both wrong. The others are reported as single, and the ones named left whose group has no right-named area at all are counted separately, because that is what the research claims.
- **Precision.** Coordinates are kept and shown in millimetres to 0.01 mm, because several areas lie within 0.1 mm of the 2 mm limit.
- **Why 54 and not 52.** The upstream issue uses the mean X of the base mesh's vertices. This report uses the centre of the bounding box of the mesh with modifiers applied. The two extra areas, `Rectus posterior minor capitis muscle.el` and `.er`, are at -2.04 and +2.04 mm by this report. A separate one-off Blender check of their base meshes (not in the facts) gave a bounding-box centre of 2.02 mm and a vertex mean of 1.90 mm, which is inside the issue's 2 mm limit. Neither number is wrong; the method decides the count, and the whole bounding boxes of both areas lie on the wrong side.

The method was written by us. We read the issue text for the research claim and the list of 52 names; we did not run its script.

## Testing

`scripts/tests/model-report.test.mjs`, with a bad example for each way to be wrong and for each way the mapping can fail: the name and side parsers, the 2 mm limit on both sides, each status, size at the limit, the open-mesh case, the attachment check (swapped pair, lone area, midline), and the committed report against the committed facts. The Blender side is checked by recounting the file, by the cube test above, and by two runs with identical output. No Playwright test, as nothing visible changes.

## Limits

- Names, volumes and positions only. No one looked at a mesh, so a mesh with the right name may still have the wrong shape.
- Muscles merged into an organ mesh (tongue, soft palate, uvula, pharynx, penis) cannot be seen from names and count as missing. Someone must open those meshes in Blender to know.
- A mesh could contain several muscles as separate islands of faces. Islands are not counted.
- For parts-only muscles we did not check that all anatomical parts are present, except the oblique arytenoid, which is judgement.
- The facts are from one pinned file. Z-Anatomy content from 2027 is non-commercial only (decision 0003), so do not update the pin without a new licence check.
