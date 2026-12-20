# 3D muscle model and web 3D tools

Checked on 2026-12-20. This is research, not legal advice.

How to read the evidence:

- A URL beside a claim means the page or file was read, unless the claim says otherwise.
- **(excerpt)** means only a search-engine summary of that page was seen. Re-read the page before relying on it.
- **(measured)** means it was counted for this report from public name lists, or from the header of a GLB file (the binary form of glTF, the standard web 3D format). No large archive was downloaded.
- **(judgement)** means an engineering opinion, not a sourced fact.
- **Unverified** means it could not be confirmed.

## 1. Short answer

| Choice           | Recommended                                                                                            | Fallback                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Model            | Z-Anatomy `.blend`, pinned to one commit, CC BY-SA 4.0. Fill some gaps from BodyParts3D 4.0, CC BY 4.0 | BodyParts3D 4.0 alone. It has no share-alike on its current licence page, but it lacks several major muscles |
| Viewer           | three.js `WebGLRenderer` with React Three Fiber and drei                                               | Babylon.js                                                                                                   |
| Pipeline         | Headless Blender → glTF-Transform → meshopt GLB files split by region and layer                        | Z-Anatomy's FBX files as input, or Draco as the compressor                                                   |
| Our code licence | Publish the whole app, with the viewer code under GPL-3.0                                              | Ask Z-Anatomy for written permission for another licence                                                     |

Three things to know before starting:

1. **Z-Anatomy changes licence on 1 January 2027.** Content published before 2027 is CC BY-SA 4.0. Content from 2027 on is CC BY-NC-SA 4.0 ([licence document](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit)). Save the archive and the licence page now, and do not take later updates without a new licence check.
2. **Z-Anatomy says an app built to read its model must share its code too.** This is broader than Creative Commons' own general guidance. See section 3.
3. **No open set contains every muscle.** "Whole body, full detail" will need some extra modelling. See section 2.2.

## 2. Model sources

### 2.1 Comparison

| Source                                          | Licence read from the source                                                                                                                                                           | Separate muscle meshes              | Coverage                                                                                                              | Formats and size                                                                                                                                                                                              | Maintained                                                                                                                                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Z-Anatomy**                                   | CC BY-SA 4.0 before 2027, CC BY-NC-SA 4.0 from 2027 ([document](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit))                                 | Yes, named, with `.l` / `.r` sides  | 231 distinct muscle or muscle-part names (measured)                                                                   | `.blend` in an 86.7 MB zip ([repo](https://github.com/Z-Anatomy/Models-of-human-anatomy)); FBX per system, muscles 37.3 MB ([repo](https://github.com/LluisV/Z-Anatomy/tree/PC-Version/Resources/Models/FBX)) | Owner answers issues in December 2026. The model archive itself has not changed since 2024-06-07 ([history](https://github.com/Z-Anatomy/Models-of-human-anatomy/commits/master/Z-Anatomy.zip)) |
| **BodyParts3D 4.0**                             | CC BY 4.0, page updated 2025-02-27 ([licence](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html))                                                                             | Yes, one OBJ per part, with FMA IDs | 2,234 meshes for the whole body ([count](https://github.com/ashemag/human-atlas)); several major muscles absent       | OBJ zips, 136 MB and 62 MB ([downloads](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html))                                                                                                     | 3D data last updated 2013-06-19 ([history](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html))                                                                           |
| **Open3DModel / AnatomyTOOL**                   | CC BY-SA ([about](https://anatomytool.org/open3dmodel-about), excerpt). A third-party copy states version 4.0 ([repo](https://github.com/raaj-love-to-code/3d-human-anatomy-learning)) | Yes                                 | Trunk and limb muscles "roughly finished" in July 2025; non-skeletal head and neck planned later (excerpt, same page) | `.blend`, `.obj`, `.glb` ([create](https://anatomytool.org/open3dmodel-create), excerpt); 30 GLBs total 67.7 MB ([copy](https://github.com/yasameenmsa/3danatomy))                                            | Releases through March 2026 ([page](https://anatomytool.org/open3dmodel), excerpt)                                                                                                              |
| **Écorché** (new, October 2026)                 | Model CC BY-SA 4.0, code MIT ([repo](https://github.com/Charleeh/ecorche))                                                                                                             | Yes, 634 named meshes               | 362 muscle-layer meshes. Its name list has no diaphragm, digastric, tongue, throat or pelvic-floor muscles (measured) | GLB, 984,688 triangles, 13.7 MB or 5.7 MB with meshopt                                                                                                                                                        | One published commit, 2026-10-07                                                                                                                                                                |
| **Visible Human lower limbs** (Univ. of Denver) | CC BY 4.0 ([page](https://digitalcommons.du.edu/visiblehuman/)). A search excerpt of the same site mentioned CC BY-NC, so check the individual record                                  | Yes                                 | 76 muscles per body, pelvis to ankle only                                                                             | STL                                                                                                                                                                                                           | Finished dataset                                                                                                                                                                                |
| **NIH 3D**                                      | Set per entry. Example: a Visible Human right arm, CC BY ([entry](https://3d.nih.gov/entries/3DPX-012629/2))                                                                           | Unverified for that entry           | No whole-body muscle set found                                                                                        | Mesh files; sizes not stated                                                                                                                                                                                  | Repository is live                                                                                                                                                                              |
| **Human Reference Atlas, female**               | CC BY 4.0 ([notes](https://github.com/ashemag/human-atlas/blob/HEAD/public/ATTRIBUTION.md))                                                                                            | Yes                                 | Only sixteen muscles, in the eye and knee ([report](https://github.com/slorksmo/Human-Atlas))                         | GLB                                                                                                                                                                                                           | Not checked                                                                                                                                                                                     |
| **virtual-body.org**                            | CC BY ([announcement](https://www.virtual-body.org/news/3d-anatomy-model-published-under-cc-license/))                                                                                 | No, it is voxel data                | Torso and organs, 200+ objects                                                                                        | TIFF images                                                                                                                                                                                                   | Announced August 2025                                                                                                                                                                           |

Commercial options do not fit a free app that ships open GLB files:

| Option                      | Why not                                                                                                                                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BioDigital                  | Content "may not be distributed outside the application", and derivative works are barred ([terms](https://www.biodigital.com/terms)). Developer pricing is by quote ([pricing](https://pricing.biodigital.com/business.html), excerpt) |
| Zygote                      | Models may ship inside software, usually for royalties, and must be reasonably protected from extraction ([help](https://www.zygote.com/help), excerpt)                                                                                 |
| TurboSquid-type assets      | Models may not be in open formats in a public app. Browser WebGL use is listed only for Unity, Unreal and Lumberyard ([licence guide](https://blog.turbosquid.com/turbosquid-3d-model-license/))                                        |
| Complete Anatomy (Elsevier) | No public terms for embedding or an API were found. Unverified                                                                                                                                                                          |

### 2.2 How complete is Z-Anatomy?

The muscle names were taken from a [2,827-structure web export](https://github.com/nqwrc/3d-anatomy/blob/HEAD/public/data/systems.json). Fascia, bursae, tendon sheaths and similar entries were filtered out by name. That leaves 231 names, which include separate heads and parts. A [second export](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/src/data/generated/body-manifest.json), made from the currently published archive, was searched for the gaps below and gave the same result.

No mesh with a matching name was found for:

- **Head:** stapedius, tensor tympani, auricular muscles, styloglossus, palatoglossus, the intrinsic tongue muscles, levator and tensor veli palatini, salpingopharyngeus.
- **Back and trunk:** semispinalis capitis, subcostales, cremaster, sternalis.
- **Pelvis and perineum:** puborectalis, bulbospongiosus, ischiocavernosus, transverse perineal muscles, external urethral sphincter.
- **Limbs:** palmaris brevis, articularis genus.

This is a name search. A muscle could be merged into another mesh or named differently, so the spike must confirm it in the source file.

The BodyParts3D [parts list](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_parts_list_e.txt) names semispinalis capitis, salpingopharyngeus, both veli palatini muscles and puborectalis. They are candidates to fill gaps. The others on the list need modelling, or an honest "no 3D shape yet" state.

BodyParts3D alone is a weaker base. Its parts list has no entry for masseter, latissimus dorsi or rectus abdominis (measured). Écorché also had to add the internal oblique, transversus abdominis, quadratus lumborum, multifidus and the face and jaw muscles from Z-Anatomy ([how it was made](https://github.com/Charleeh/ecorche)).

### 2.3 Triangle counts and sizes

All rows are measured from GLB headers, except where noted.

| File                                                                                                                                  | Meshes drawn | Triangles drawn |            Size |
| ------------------------------------------------------------------------------------------------------------------------------------- | -----------: | --------------: | --------------: |
| [Z-Anatomy muscular system, light reduction](https://github.com/nqwrc/3d-anatomy/tree/HEAD/public/models) (fascia included)           |          669 |       2,308,283 |   4.5 MB, Draco |
| [Z-Anatomy muscles, simplified](https://github.com/musi27/live-anatomy-atlas/tree/HEAD/public/models/body-rest), without the left arm |          432 |         463,961 |   1.9 MB, Draco |
| Bones from the same project, without the left arm                                                                                     |          245 |         183,792 |   0.9 MB, Draco |
| [Écorché](https://github.com/Charleeh/ecorche/tree/HEAD/model), muscles and skeleton                                                  |          634 |         984,688 | 6.0 MB, meshopt |

None of these files contains a texture. The original `.blend` triangle count was not found.

### 2.4 Quality and known errors

- The body is one adult male. It began as MRI scans at 2 mm intervals and was refined by hand ([known issues](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/KNOWN_MODEL_ISSUES.md)).
- Chewing muscles are far too small. The masseter is 9 cm³ against a published 30 cm³, and the lateral pterygoid is 1.4 cm³ against 10 cm³ (same page).
- The wrist flexor retinaculum sits too far up the arm. The palmar aponeurosis covers the hand like a glove (same page).
- 52 of 705 muscle attachment areas are on the wrong side of the body. The report includes a script and a full list ([issue 20](https://github.com/Z-Anatomy/Models-of-human-anatomy/issues/20)).
- Écorché reports that Z-Anatomy meshes are wound inside out, and that some muscles cross when mixed with BodyParts3D ([notes](https://github.com/Charleeh/ecorche)). Mixing the two sources needs fitting work.
- Z-Anatomy's own to-do list still includes "FINAL VALIDATION" of the male model ([list](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/master/TO%20DO%20List)). A qualified anatomist should review what students see.

### 2.5 Exact source to pin

- Repository: [Z-Anatomy/Models-of-human-anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy)
- Commit: `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97` (2026-12-16)
- File: `Z-Anatomy.zip`, 86,734,957 bytes, containing `Startup.blend`
- SHA-256: `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`, as published by [a downstream project](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/LICENSES/CREDITS.md). We have not computed it ourselves.

## 3. Licences in plain words

### 3.1 Layers inside the model

| Layer                                   | Licence                                                                                                                                                                                                                                                                                                                                  | What to do                                                                                                                                                                                                                       |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Z-Anatomy's own work                    | CC BY-SA 4.0 (before 2027)                                                                                                                                                                                                                                                                                                               | Credit, state changes, share alike                                                                                                                                                                                               |
| BodyParts3D underneath                  | CC BY 4.0 on the [current page](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). The older [project site](https://lifesciencedb.jp/bp3d/info/license/index.html) and the [licence file beside the FBX models](https://github.com/LluisV/Z-Anatomy/blob/PC-Version/Resources/Models/License.txt) still say CC BY-SA 2.1 Japan | Credit it, and release our meshes as CC BY-SA 4.0. Two derivative projects reason that this satisfies both ([one](https://github.com/Charleeh/ecorche/blob/HEAD/ATTRIBUTION.md), [two](https://github.com/Campvs/z-anatomy-glb)) |
| Cranial nerves (Univ. of Dundee, CAHID) | CC BY 4.0                                                                                                                                                                                                                                                                                                                                | Credit if nerves are shipped                                                                                                                                                                                                     |
| Inner ear (Dundee)                      | CC BY-NC-SA 4.0                                                                                                                                                                                                                                                                                                                          | **Exclude**                                                                                                                                                                                                                      |
| Kidney (Lissie Cowley)                  | CC BY-NC 4.0                                                                                                                                                                                                                                                                                                                             | **Exclude**                                                                                                                                                                                                                      |
| "Brainder" and "White matter"           | No licence stated                                                                                                                                                                                                                                                                                                                        | **Exclude**                                                                                                                                                                                                                      |
| Definitions from Wikipedia              | CC BY-SA 4.0                                                                                                                                                                                                                                                                                                                             | Do not import. Write our own text                                                                                                                                                                                                |

The component list comes from the [Z-Anatomy licence document](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit). The owner says they have no further information on the unclear parts ([issue 13](https://github.com/Z-Anatomy/Models-of-human-anatomy/issues/13)). Exporting only muscles, bones, attachment areas and chosen nerves avoids the excluded parts. The middle-ear bones need a separate check.

### 3.2 What share-alike means for our GLB files

Renaming, simplifying, mirroring, fixing or merging the meshes makes a modified version. When we publish it, we must:

- release the modified files under CC BY-SA 4.0 or a compatible licence;
- credit the authors, link the source and the licence, and say what we changed;
- add no terms or technical locks that stop others from reusing the files.

These duties are in the [licence text](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en), sections 2(a)(5), 3(a) and 3(b). In practice: do not encrypt the GLBs, and offer a plain download link with a credits file.

The licence is irrevocable for a copy already received under it (section 2(a)(1)). The 2027 change should therefore not affect the pinned 2024 model. Keep dated proof.

### 3.3 What it means for our app code

Two sources disagree.

- **Creative Commons:** share-alike reaches a larger work only if that work is itself an adaptation. Including an unmodified work beside unrelated material does not create one ([guidance](http://wiki.creativecommons.org/ShareAlike_interpretation)). The page does not discuss software.
- **Z-Anatomy:** code that depends on the model and no longer works without it "is a derivative and must be shared" under the same licence. An independent website around it is not ([usage guide](https://docs.google.com/document/d/1vEr0rKQdBe8EoU-WrbZ06LeP9Zig0FhvkxwH-zSGHoM/edit)). The owner gave the same answer to a free medical education app ([issue 8](https://github.com/Z-Anatomy/Models-of-human-anatomy/issues/8)).

**Recommendation:** accept the stricter reading. Publish the app's source and license the viewer code under GPL-3.0. Creative Commons recommends against using its licences for software ([FAQ](https://creativecommons.org/faq/)) and lists GPLv3 as one-way compatible with CC BY-SA 4.0 ([list](https://creativecommons.org/share-your-work/licensing-considerations/compatible-licenses/)). MIT would be fine under the Creative Commons reading but may not satisfy Z-Anatomy's. This is the user's decision.

### 3.4 Questions for a lawyer

1. Does GPL-3.0 viewer code meet Z-Anatomy's demand for "the same licence"?
2. Do our own lessons, quiz questions and translations stay separate from the model? Z-Anatomy also treats exported pictures and videos as derivative works.
3. Is CC BY-SA 4.0 on our files enough, given the two BodyParts3D licence statements?
4. May we build a name table from TA2, whose publication is "no derivatives"? See section 5.
5. What happens if the project later takes money or wants an app-store version?

## 4. Origins, insertions, nerves and vessels

**Open attachment areas do exist.** Z-Anatomy has a collection called "2: Muscular insertions" with 705 areas. Names ending in `.o` mark origins and `.e` mark insertions, followed by the side ([issue 20](https://github.com/Z-Anatomy/Models-of-human-anatomy/issues/20)). One project already ships [96 of them for the left upper limb](https://github.com/musi27/live-anatomy-atlas) in a 0.45 MB file. We did not check which muscles lack an area.

| Data                  | Status                                                                                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attachment areas      | Available, with known side errors. Fix them in the pipeline                                                                                                                                                                                 |
| Nerves                | 580 nervous-system entries in the [web export](https://github.com/nqwrc/3d-anatomy/blob/HEAD/public/data/systems.json) (measured). Open3DModel newly modelled all limb nerves ([about](https://anatomytool.org/open3dmodel-about), excerpt) |
| Vessels               | 676 cardiovascular entries in the same export (measured)                                                                                                                                                                                    |
| Muscle-to-nerve links | Not found as a property of the meshes. Wikidata has a nerve link for 149 of the 231 names (measured)                                                                                                                                        |

Fallback when an area is missing or wrong:

1. Mirror the area from the other side.
2. Paint the area on the bone in Blender, based on a textbook description, and have it reviewed.
3. Until then, highlight the whole bone and show the attachment as text. Never show a guessed area as exact.

## 5. Names and facts

| Source                                                                                             | Licence                                                                                                                                                                                                                                          | Use                                                                                                     |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| **TA2** (Terminologia Anatomica, 2nd edition)                                                      | Publication is CC BY-ND 4.0, while individual terms are stated to be public domain ([FIPAT TA2, part 2](https://cdn.dal.ca/content/dam/dalhousie/pdf/library/FIPAT/TA2/FIPAT-TA2-Part-2.pdf), excerpt; the PDF text could not be extracted here) | TA2 number as our main ID. English and Latin names                                                      |
| [`TA2.csv`](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/master/TA2.csv) in Z-Anatomy | Under the Z-Anatomy repository licence                                                                                                                                                                                                           | Join table. It has English, Latin, French, Spanish, Portuguese, Italian and Persian, but **no Russian** |
| **Wikidata**                                                                                       | CC0, public domain ([licensing](https://www.wikidata.org/wiki/Wikidata:Licensing))                                                                                                                                                               | Russian labels, FMA IDs and draft facts                                                                 |
| **FMA** (Foundational Model of Anatomy)                                                            | Third parties report CC BY 3.0 ([example](https://ontospm.univ-rennes1.fr/doku.php?id=license), excerpt). No official page was confirmed                                                                                                         | Store IDs only                                                                                          |
| **Wikipedia**                                                                                      | CC BY-SA 4.0 ([reuse rules](https://en.wikipedia.org/wiki/Wikipedia:Reusing_Wikipedia_content))                                                                                                                                                  | Link out. Copied text would bring share-alike into our content                                          |
| **Russian TA98 lists**                                                                             | The page says the translations are in the public domain and only partly available ([IFAA](https://ifaa.unifr.ch/Public/TNAEntryPage/prop/ViewTA98RU.html))                                                                                       | Second source for Russian                                                                               |
| **Russian TA2 edition, 2024** (ed. Никитюк, ГЭОТАР-Медиа)                                          | Commercial book ([preview](https://www.litres.ru/get_pdf_trial/74800692.pdf), excerpt)                                                                                                                                                           | Reference for checking. Do not copy it in bulk                                                          |

**The mapping works well** (measured on 2026-12-20 through the [Wikidata query service](https://query.wikidata.org/)):

| Step                                                  | Result for the 231 muscle names |
| ----------------------------------------------------- | ------------------------------: |
| Exact English match in `TA2.csv`, giving a TA2 number |                             231 |
| Found in Wikidata by TA2 number                       |                             231 |
| Has an FMA ID                                         |                             226 |
| Has a Russian label                                   |                             145 |
| Has an origin statement                               |                             134 |
| Has a nerve statement                                 |                             149 |

So 86 names need Russian written and checked by hand. Most are heads and parts of muscles, but whole muscles such as rectus femoris and vastus lateralis are also missing. Treat Wikidata facts as drafts until checked against a textbook.

## 6. Web tools

Versions come from the npm registry on 2026-12-20.

| Tool                                                                 | Version                                           | Fit                                                     |
| -------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------- |
| [three.js](https://registry.npmjs.org/three)                         | 0.187.0, MIT                                      | Full control and a batching class. **Use**              |
| [React Three Fiber](https://registry.npmjs.org/@react-three%2ffiber) | 9.8.2, MIT, React 19 up to but not including 19.4 | React components for three.js. **Use**                  |
| [drei](https://registry.npmjs.org/@react-three%2fdrei)               | 10.7.9, MIT                                       | Controls, labels and helpers. **Use selectively**       |
| [Babylon.js](https://registry.npmjs.org/@babylonjs%2fcore)           | 9.40.0, Apache-2.0                                | Complete engine with built-in GPU picking. **Fallback** |
| [model-viewer](https://registry.npmjs.org/@google%2fmodel-viewer)    | 4.4.0, Apache-2.0                                 | Good for showing one object. Not suited here            |
| Sketchfab, BioDigital                                                | Hosted                                            | We would not control the model, offline use or terms    |

| Need                                    | three.js + R3F                                                                                                                                                                                                                                       | Babylon.js                                                                                                                          | model-viewer                                                                                                                                         |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pick among hundreds of meshes           | `BatchedMesh` ray hits return a `batchId` ([source](https://github.com/mrdoob/three.js/blob/r187/src/objects/BatchedMesh.js)). [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) adds a search tree for speed and supports `BatchedMesh` | `GPUPicker` handles meshes and thin instances ([API](https://doc.babylonjs.com/typedoc/classes/_babylonjs_core.GPUPicker), excerpt) | Returns a material at a point, not a muscle ([source](https://cdn.jsdelivr.net/npm/@google/model-viewer@4.2.0/src/features/scene-graph.ts), excerpt) |
| WebGPU (the newer browser graphics API) | `WebGPURenderer` is still called **experimental**. `WebGLRenderer` is maintained and recommended for WebGL 2 apps ([manual](https://threejs.org/manual/pages/webgpurenderer.html))                                                                   | Not checked                                                                                                                         | Not checked                                                                                                                                          |
| Accessibility                           | Build it in HTML. [`@react-three/a11y`](https://registry.npmjs.org/@react-three%2fa11y) was last released in May 2022, so do not depend on it                                                                                                        | Not confirmed                                                                                                                       | Offers an `a11y` attribute ([examples](https://modelviewer.dev/examples/loading/), excerpt)                                                          |
| Testing                                 | [`@react-three/test-renderer`](https://registry.npmjs.org/@react-three%2ftest-renderer) 9.1.1, plus Playwright in a real browser                                                                                                                     | Playwright                                                                                                                          | Playwright                                                                                                                                           |
| Work by coding agents (judgement)       | Strong. Components are plain text, and many open anatomy viewers use this stack                                                                                                                                                                      | Good, with fewer comparable anatomy examples                                                                                        | Easy but too limited                                                                                                                                 |

Notes:

- **WebGPU reach:** Safari 26 on iOS and Chrome 121+ on Android 12+ with Qualcomm or ARM graphics. Firefox for Android was still in progress in November 2025 ([web.dev](https://web.dev/blog/webgpu-supported-major-browsers)). Start with WebGL 2.
- **Do not mix in model-viewer.** Version 4.4.0 asks for three.js `^0.183.0`, which does not match 0.187.
- **Accessibility plan:** a searchable HTML muscle list is the main keyboard and screen-reader route. Choosing a list item selects the mesh, and the selected name is announced. Do not rely on colour alone.
- **Agent testing plan:** expose a small test interface such as `selectMuscle(id)` and `getVisibleIds()`. Tests can then check state as well as screenshots.

## 7. Asset pipeline

### 7.1 Steps

1. **Store the source** outside git, with its commit, SHA-256, licence copy and date.
2. **Export with headless Blender.** Two projects processed this archive with Blender 5.2.3 LTS ([one](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/src/data/generated/body-manifest.json), [two](https://github.com/pitfa19/anatomed-mcp/blob/HEAD/docs/model-audit-2026-10-24.md)). Keep scripts embedded in the file disabled.
3. **Export by allowlist,** so non-commercial and unlicensed parts can never slip in.
4. **Give each mesh a stable ID.** Suggested form: `ta2-2598-l` for the left gluteus maximus, plus a suffix for attachment areas. Keep the original name in glTF `extras`. The exporter rewrites object names, so [another project](https://github.com/nqwrc/3d-anatomy) also relies on `extras`.
5. **Repair:** attachment sides, face direction, mirrored transforms and duplicates.
6. **Simplify** each mesh by an error limit rather than one fixed ratio, so small muscles survive.
7. **Split** by region and layer, then compress.
8. **Validate:** every ID is unique, every mesh has names in three languages, left and right are on the correct side, and no excluded object is present.

### 7.2 Choices

| Topic                    | Recommendation                                         | Reason                                                                                                                                                                                                                                                                             |
| ------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compression              | Meshopt, with gzip or Brotli on top                    | three.js and Babylon.js both support it ([gltfpack docs](https://meshoptimizer.org/gltf/)). One project found Draco smaller on dense anatomy meshes: 3.42 MB against 4.6–5.4 MB ([test](https://github.com/yasameenmsa/3danatomy)). Compare download plus decode time in the spike |
| Main tool                | [glTF-Transform](https://gltf-transform.dev/cli) 4.5.1 | Scriptable steps for `weld`, `simplify`, `meshopt`, `draco` and `inspect`                                                                                                                                                                                                          |
| gltfpack 1.3.0           | Optional                                               | It merges meshes and drops `extras` by default. Use `-kn` and `-ke` to keep identity ([docs](https://meshoptimizer.org/gltf/)). It does not support Draco                                                                                                                          |
| `join` in glTF-Transform | Avoid, or set `keepNamed`                              | `keepNamed` is **false** by default ([source](https://github.com/donmccurdy/glTF-Transform/blob/main/packages/functions/src/join.ts)), so muscles could be merged                                                                                                                  |
| KTX2 textures            | Skip for now                                           | The measured exports have no textures. Colour and tendon tint can use vertex colours                                                                                                                                                                                               |
| Open3DModel textures     | Avoid                                                  | Based on a CC BY-NC-SA 4.0 source ([create page](https://anatomytool.org/open3dmodel-create), excerpt)                                                                                                                                                                             |
| Detail levels            | Two: a light whole body and a detailed region          | Load the detailed region only when the learner opens it                                                                                                                                                                                                                            |

### 7.3 Fewer draw calls, still one muscle per tap

A draw call is one instruction to the graphics chip. Hundreds per frame can slow a phone.

**First choice: `BatchedMesh`.** It draws many different shapes that share one material and keeps separate visibility and colour, including alpha, for each one ([docs](https://threejs.org/docs/pages/BatchedMesh.html)). Use one batch for solid structures and one for see-through structures.

Limits to plan for:

- Negatively scaled (mirrored) objects are not supported ([docs](https://threejs.org/docs/pages/BatchedMesh.html)). Bake mirrored geometry before export.
- It relies on the `WEBGL_multi_draw` browser extension. iOS 15+ and Chrome for Android have it, but Firefox does not ([caniuse](https://caniuse.com/wf-webgl-multi-draw), excerpt). Without it, three.js draws the items one by one ([source](https://github.com/mrdoob/three.js/blob/r187/src/renderers/WebGLRenderer.js)). It still works, but slower.

**Second choice: merged geometry with an ID for each structure.** [Human Atlas](https://github.com/ashemag/human-atlas) uses this idea for 2,234 selectable meshes, with small GPU textures controlling visibility and selection. It needs custom shader code.

### 7.4 Proposed phone budget

These are targets to test, not published limits (judgement).

| Item                                         | Target                                |
| -------------------------------------------- | ------------------------------------- |
| First view: skeleton and superficial muscles | ≤ 3 MB downloaded                     |
| All muscles and bones                        | ≤ 8 MB downloaded                     |
| Attachments and nerves                       | Loaded on demand, ≤ 2 MB per region   |
| Triangles on screen                          | ≤ 700,000 whole body                  |
| Draw calls                                   | ≤ 50 where multi-draw is available    |
| Frame rate while rotating                    | ≥ 30 fps on a mid-range Android phone |
| Tap to highlight                             | ≤ 100 ms                              |
| Pixel ratio                                  | Capped at 2                           |
| Rendering                                    | Only when something changes           |

The measured files suggest the size targets are realistic: simplified muscles and bones total about 2.8 MB before the left arm is added.

**Hosting:** Cloudflare Workers static assets allow 25 MiB per file and 20,000 files on the free plan ([limits](https://developers.cloudflare.com/workers/platform/limits/)). Asset requests are free and unlimited ([billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)). The split GLBs fit, so R2 storage is not needed at first.

## 8. Spike: prove it on one region and one whole body

**Needs the user's approval first:** downloading the 87 MB archive, installing Blender, and the code licence choice.

### Steps

1. Save the pinned archive, the licence document and the usage guide, all dated. Compute the SHA-256.
2. Export the left shoulder and arm in full: bones, muscles, attachment areas and main nerves.
3. Export all muscles and bones at the light detail level.
4. Produce a gap report: TA2 muscles against meshes, and muscles against attachment areas.
5. Run the 52-area side check from issue 20 and apply the fixes.
6. Build meshopt and Draco versions of the same files.
7. Build one page with rotate, zoom, tap, isolate, hide, peel, x-ray, labels in three languages, and the HTML muscle list.
8. Test on a real mid-range Android phone, an iPhone, and Firefox. Run performance tests with nothing else active.
9. Ask an anatomist or a textbook-based reviewer to check 20 muscles.

### Pass or fail

| Check            | Pass                                                                                  | If it fails                                             |
| ---------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Source hash      | Matches section 2.5                                                                   | Stop and find out why                                   |
| Licence check    | No excluded part in any output file                                                   | Fix the allowlist before publishing                     |
| Identity         | Every exported muscle has one stable ID and EN + Latin names; Russian gaps are listed | Fix the mapping                                         |
| Attachment sides | 0 areas on the wrong side                                                             | Repair, or hide those areas                             |
| Picking          | 50 of 50 scripted taps select the expected muscle                                     | Try merged geometry with IDs                            |
| Speed            | Meets section 7.4 on the Android phone                                                | Lower detail, then try merged geometry, then Babylon.js |
| Memory           | 5 minutes of region switching with no crash or page reload                            | Load one detailed region at a time                      |
| Firefox          | Usable at ≥ 20 fps                                                                    | Show fewer layers at once                               |
| Keyboard         | Every muscle can be found, selected and read without the canvas                       | Fix before adding features                              |
| Anatomy          | No serious error in the 20 reviewed muscles, apart from listed known issues           | Correct the meshes, or compare with Open3DModel         |

## 9. Main risks

1. **Licence reach.** Z-Anatomy expects dependent app code to be shared. Keeping the project open avoids most of the conflict.
2. **The 2027 change.** Later Z-Anatomy fixes will be non-commercial and cannot simply be merged into CC BY-SA 4.0 files.
3. **Missing muscles.** "Every muscle" is not true on day one. Publish a visible coverage list.
4. **Wrong anatomy.** Some muscles have the wrong size and some attachments the wrong side. Expert review is needed.
5. **Russian names.** 86 of 231 need manual work and checking.
6. **Phones.** No test on a real device has been done yet.

## 10. Not verified

- AnatomyTOOL pages returned error 503 each time they were tried. Everything about Open3DModel comes from search excerpts or third-party copies.
- The TA2 licence wording comes from search excerpts.
- The official FMA licence page was not found.
- The contents of `Startup.blend` were not inspected directly. Names come from public exports of it.
- Prices and terms for Zygote, BioDigital developer access and Complete Anatomy need a sales enquiry.
- No model was rendered, and no performance was measured.
