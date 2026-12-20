# Muscle coverage gaps and how to fill them

Checked on 2026-12-20. This is research, not legal advice. It extends section 2.2 of [03-3d-model-and-tools.md](03-3d-model-and-tools.md).

How to read the evidence:

- A URL beside a claim means the page, file or public API record was read, unless marked otherwise.
- **(excerpt)** means only a search-engine summary was seen.
- **(measured)** means counted for this report from name lists or from the header of a GLB file (the binary form of glTF).
- **(judgement)** means an engineering opinion.
- **Unverified** means it could not be confirmed.

All 50 links were tested. Four did not open for the script: AnatomyTOOL (503), Cults3D and the Visible Korean record (403), and Antwerp (no answer). No model was opened or rendered. "Has a shape" below means that a mesh with the right name exists, not that its anatomy was checked.

## 1. Short answer

| Question                                         | Answer                  |
| ------------------------------------------------ | ----------------------- |
| Target list, one side                            | **242 muscles**         |
| Z-Anatomy alone                                  | **203 of 242 (83.9%)**  |
| Plus replacement sources                         | **224 of 242 (92.6%)**  |
| Plus shapes we make                              | **242 of 242 (100%)**   |
| Of these, shapes we make ourselves               | 18, of which 8 schematic |

- Of the 21 muscles gained from replacement sources, 16 have their own named mesh or element file. The other 5 need cutting apart or a check in the file. Counting only the 16 gives 219 of 242 (90.5%).
- Three of the 203 Z-Anatomy muscles are far too small: masseter, medial pterygoid and lateral pterygoid. Without them, Z-Anatomy alone covers 200 of 242 (82.6%).
- The two best sources are BodyParts3D and Open3DModel. Both have licences that can be combined with Z-Anatomy, so CC BY-NC-SA files are not needed for any of these figures.

## 2. Target list

### 2.1 Rules

The list uses the muscle chapter of [`TA2.csv`](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/master/TA2.csv), IDs 2040 to 2687, and the rules in section 5 of [01-learning-strategies.md](01-learning-strategies.md):

1. One entry per named muscle. Heads and parts are children.
2. Segmental muscles (intercostals, lumbricals, rotatores) are one entry with numbered children.
3. Four variants are included: sternalis, psoas minor, palmaris longus, fibularis tertius.
4. Smooth and cardiac muscle are excluded.

Three more decisions were needed:

- **Regional names count separately** where TA2 gives each region its own row, for example multifidus lumborum, thoracis and colli. Rotatores stay as one entry, because TA2 marks two of the three regional rows as variants.
- **Other TA2 variants are left out** (TA2 prints them in brackets): for example scalenus minimus, levator glandulae thyroideae, transversus nuchae, adductor minimus, ceratocricoid and opponens digiti minimi of the foot.
- **Puborectalis is added by hand.** This copy of `TA2.csv` has no row for it and lists pubo-analis instead (measured), but it is commonly taught as [one of the three parts of levator ani](https://en.wikipedia.org/wiki/Levator_ani). An anatomist should confirm that it and pubo-analis should both stay.

### 2.2 Count by region

| Region                        | Doc 01 estimate | Target | Why it differs                                                                        |
| ----------------------------- | --------------: | -----: | ------------------------------------------------------------------------------------- |
| Head                          |              50 | **49** | Eye 7, face and scalp 24, middle ear 2, chewing 4, tongue 7, soft palate 5            |
| Neck, pharynx, larynx         |              35 | **33** | 21 + 5 + 7. Bracketed variants are left out                                           |
| Back                          |              27 | **34** | TA2 lists regional parts as separate muscles, and six groups of intertransversarii    |
| Thorax                        |              13 | **12** | Small difference in counting; doc 01 gives no name list to compare                    |
| Abdominal wall                |               7 |  **7** | Same                                                                                  |
| Pelvic floor and perineum     |              10 | **13** | Adds pubo-analis, compressor urethrae and sphincter urethrovaginalis as own entries   |
| Upper limb                    |              42 | **42** | Same                                                                                  |
| Lower limb                    |              55 | **52** | Iliacus and psoas major are entries; iliopsoas and quadriceps are groups              |
| **Total**                     |       **~239**  | **242** | 241 TA2 rows + puborectalis                                                          |

The total is close to the estimate, but the mix differs: more back and pelvic muscles, fewer in the lower limb.

Details to show in the interface:

- The six intrinsic muscles of the outer ear (such as helicis major) are excluded, as in doc 01. The three extrinsic auricular muscles are included.
- Male and female external urethral sphincters are one entry. Compressor urethrae and sphincter urethrovaginalis are mainly described in females.
- The status of two entries is disputed. [Depressor supercilii](https://en.wikipedia.org/wiki/Depressor_supercilii_muscle) is treated by many authorities as part of orbicularis oculi. The deep transverse perineal muscle was found to be partly smooth muscle in [a 2021 study of seven male donors](https://pmc.ncbi.nlm.nih.gov/articles/PMC8373982/) (abstract read).
- Suggested wording: "242 named muscles, counted on one side".

## 3. Coverage table

### 3.1 How the gaps were found

The 242 entries were compared with two lists of Z-Anatomy structure names: a [2,827-structure web export](https://github.com/nqwrc/3d-anatomy/blob/HEAD/public/data/systems.json) and a [second export from the published archive](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/src/data/generated/body-manifest.json). Both gave the same result (measured):

- 179 entries have a mesh with exactly the same name.
- 24 are present only as their parts, for example deltoid or masseter.
- 39 have no mesh.

One of the 24 is incomplete: only the ary-epiglottic part of oblique arytenoid is present. BodyParts3D lists a full [oblique arytenoid](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_parts_list_e.txt).

A muscle could still be merged into another mesh in the `.blend` file. Check this before making any replacement.

### 3.2 Sources that fill gaps

| Code    | Source                                                                                                                                                 | Licence                                                                                                                                                                                                                                                                                             | Format      |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| **BP**  | [BodyParts3D 4.0](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html), [element list](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_element_parts.txt) | [CC BY 4.0](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)                                                                                                                                                                                                                               | OBJ         |
| **O3D** | [Open3DModel](https://anatomytool.org/open3dmodel) by AnatomyTOOL. Names read from a [GitHub copy](https://github.com/yasameenmsa/3danatomy/tree/HEAD/public/models/open3d) | CC BY-SA 4.0 according to a [third-party notice](https://github.com/raaj-love-to-code/3d-human-anatomy-learning/blob/HEAD/NOTICE.md). **The official site returned an error, so the licence was not read at the source.** Download from the official site and save its licence page                        | GLB         |
| **VHF** | Tongue muscles cut from the Visible Human Female, user awrench: [hyoglossus and superior longitudinal](https://sketchfab.com/3d-models/hyoglossus-and-superior-longitudinalis-nmcs-591d6b6bac26425780df88b5861fbcef), [genioglossus and inferior longitudinal](https://sketchfab.com/3d-models/compartmental-tongue-gg-il-d34560d04da34e358ab9f6dd65447621) | CC BY, download allowed (read in the Sketchfab API)                                                                                                                                                                                                                                                 | Sketchfab download |

### 3.3 The 39 muscles with no Z-Anatomy mesh

Confidence that it is a separate mesh:

- **High:** it has its own element file or named mesh.
- **Medium:** the shape exists, but must be cut out or checked.
- **None:** make it ourselves (section 4).

| Muscle (TA2 ID)                              | Best source | Mesh or file                                                                          | Separate mesh?                                         |
| -------------------------------------------- | ----------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Levator veli palatini (2128)                 | BP          | FJ2741, FJ2753                                                                        | High                                                   |
| Tensor veli palatini (2129)                  | BP          | FJ2748, FJ2760                                                                        | High                                                   |
| Musculus uvulae (2130)                       | BP          | FJ2762                                                                                | High                                                   |
| Salpingopharyngeus (2191)                    | BP          | FJ2745, FJ2757                                                                        | High                                                   |
| Vocalis (2202)                               | BP          | FJ2788, FJ2806                                                                        | High                                                   |
| Semispinalis capitis (2283)                  | BP          | FJ1538, FJ1538M                                                                       | High                                                   |
| Anterior intertransversarii colli (2237)     | BP or O3D   | FJ1549, FJ1549M, or "Anterior cervical intertransversarii"                            | High, as one group                                     |
| Medial intertransversarii lumborum (2295)    | BP          | FJ1548, FJ1548M                                                                       | High                                                   |
| Puborectalis (added)                         | BP          | FJ2546, FJ2551, FJ1458M                                                               | High. O3D has only a thin overlay and a merged mesh    |
| Subcostales (2314)                           | O3D         | `muscles-thorax-abdomen.glb`, "Subcostales.r", 4,536 triangles                        | High                                                   |
| Psoas minor (2596)                           | O3D         | `lower-limb.glb`, "Psoas minor.r", 2,096 triangles                                    | High                                                   |
| Articularis genus (2625)                     | O3D         | `lower-limb.glb`, "Articularis genus.r", 384 triangles                                | High, but low detail                                   |
| Palmaris brevis (2520)                       | O3D         | `upper-limb.glb`, "Palmaris brevis muscle.r", 2,890 triangles                         | High                                                   |
| Bulbospongiosus (2418)                       | O3D         | `pelvicfloor.glb`, 3,300 triangles                                                    | High                                                   |
| Ischiocavernosus (2417)                      | O3D         | `pelvicfloor.glb`, 1,704 triangles                                                    | High                                                   |
| Superficial transverse perineal (2416)       | O3D         | `pelvicfloor.glb`, 1,216 triangles                                                    | High                                                   |
| Lateral posterior intertransversarii colli (2238) | BP     | FJ1553, FJ1553M                                                                       | Medium: one mesh holds lateral and medial parts        |
| Medial posterior intertransversarii colli (2297)  | BP     | Same files                                                                            | Medium: same mesh                                      |
| Cremaster (2374)                             | O3D         | `inguinal-canal.glb`, "Cremaster muscle and fascia.r", 30,848 triangles               | Medium: merged with fascia                             |
| Superior longitudinal, tongue (2122)         | VHF         | Named in the description; 61 materials                                                | Medium: not opened                                     |
| Inferior longitudinal, tongue (2123)         | VHF         | Named in the description; 51 materials                                                | Medium: not opened                                     |
| Styloglossus (2121)                          | Make        | Dundee models may contain it (section 3.5)                                            | None confirmed                                         |
| Palatoglossus (2131)                         | Make        | Dundee models may contain it                                                          | None confirmed                                         |
| Transversus linguae (2124)                   | Make        | G-OBIM has it only as elements in one mesh, with no stated model licence (section 3.6) | None                                                   |
| Verticalis linguae (2125)                    | Make        | As above                                                                              | None                                                   |
| Stapedius (2103)                             | Make        | Antwerp files are a lead (section 3.5)                                                | None confirmed                                         |
| Tensor tympani (2102)                        | Make        | Antwerp files are a lead                                                              | None confirmed                                         |
| Auricularis anterior, superior, posterior (2089–2091) | Make | Nothing found                                                                        | None                                                   |
| Depressor supercilii (2072)                  | Make        | Nothing found                                                                         | None                                                   |
| Transversus menti (2077)                     | Make        | Nothing found                                                                         | None                                                   |
| Thoracic intertransversarii (2296)           | Make        | Nothing found                                                                         | None                                                   |
| Sternalis (2300)                             | Make        | Nothing found                                                                         | None                                                   |
| Articularis cubiti (2475)                    | Make        | Nothing found                                                                         | None                                                   |
| Deep transverse perineal (2420)              | Make        | One Cults3D file set is a lead                                                        | None confirmed                                         |
| External urethral sphincter (2421)           | Make        | One Cults3D file set is a lead                                                        | None confirmed                                         |
| Compressor urethrae (2423)                   | Make        | Nothing found                                                                         | None                                                   |
| Sphincter urethrovaginalis (2424)            | Make        | Nothing found                                                                         | None                                                   |

### 3.4 Muscles with a seriously wrong mesh

Volumes, each side, from the [known issues list of another Z-Anatomy project](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/KNOWN_MODEL_ISSUES.md). It takes the averages from 12 young adults.

| Muscle            | Z-Anatomy | Published average |
| ----------------- | --------: | ----------------: |
| Masseter          |     9 cm³ |            30 cm³ |
| Medial pterygoid  |     3 cm³ |             9 cm³ |
| Lateral pterygoid |   1.4 cm³ |            10 cm³ |

Temporalis is not on that list. BodyParts3D has no element for any chewing muscle (measured).

| Option                                                                                                                                                                                                                                               | Licence                                                                                                                                                                                                                                                                                          | Separate mesh?                                                                                              | View                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Segment an open head CT** with the TotalSegmentator `head_muscles` task                                                                                                                                                                             | Task is in the Apache-2.0 group of the [README](https://github.com/wasserth/TotalSegmentator/blob/master/README.md). Its [public CT set](https://zenodo.org/records/10047292) is CC BY 4.0. Whether that set has a suitable full-head scan is unverified                                                          | High: masseter, temporalis, lateral and medial pterygoid are separate left and right labels                 | **First choice** for realistic size. Needs smoothing and fitting. Not tested        |
| [Muscles of mastication and skull bones](https://sketchfab.com/3d-models/musculos-de-la-masticacion-y-huesos-del-craneo-84dd424918834ab7b7ad8c8b10e150f6), user Maca1327                                                                                | CC BY, download allowed                                                                                                                                                                                                                                                                          | Unverified; 19 materials, 3.8 million faces                                                                 | Second choice. It comes with its own skull, which helps fitting. Accuracy unverified |
| [Lateral Pterygoids](https://sketchfab.com/3d-models/lateral-pterygoids-b240c9decbc9424e848a1eccb7ea0e90), Dundee School of Dentistry                                                                                                                 | CC BY, download allowed                                                                                                                                                                                                                                                                          | Probable from the title; 42 materials, not opened                                                           | Good for this muscle only                                                            |
| Inflate the Z-Anatomy mesh while its attachment areas stay fixed                                                                                                                                                                                     | CC BY-SA 4.0                                                                                                                                                                                                                                                                                     | Yes                                                                                                         | Fallback. It must not cut into the mandible                                          |

### 3.5 Leads that could replace hand-made shapes

Not counted in the figures. If all six worked, sources alone would reach 230 of 242 (95.0%).

| Lead                                                                                                                                                                                                                                                                                      | Could cover                             | What is missing                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dundee CAHID [Pharynx and Floor of Mouth](https://sketchfab.com/3d-models/pharynx-and-floor-of-mouth-b262c70bf9bd49c2a5428581b754f24b) and [Parapharyngeal Space](https://sketchfab.com/3d-models/parapharyngeal-space-f3920981522d4f4d9aef59f48b2c8fed)                                    | Styloglossus, palatoglossus             | Download allowed, CC BY-NC-SA 4.0. The muscle list and mesh separation are unverified. The models have 25 and 20 materials. Keep in a separate GLB (section 6)                                                                                                          |
| University of Antwerp [human middle ear geometry](https://www.uantwerpen.be/en/research-groups/bimef/downloads/middle----inner--ear/human--homo-sapiens-/)                                                                                                                                  | Stapedius, tensor tympani               | The site did not answer, so nothing was read there. Excerpts mention STL files, a tensor tympani tendon and terms that must be accepted. **Do not use until the terms are read and allow redistribution**                                                               |
| [Cults3D design 2483980](https://cults3d.com/:2483980)                                                                                                                                                                                                                                     | Deep transverse perineal, external urethral sphincter | The page refused access. An excerpt lists separate STL files for both. Licence unknown, so it is ruled out for now                                                                                                                                         |

### 3.6 Other sources checked

| Source                                                                                                                                                                                                                                                                                                        | Result                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dundee [Larynx with Muscles and Ligaments](https://sketchfab.com/3d-models/larynx-with-muscles-and-ligaments-3b247ff11b104e24acbb1c453f5bad46), CC BY-NC-SA                                                                                                                                                      | Useful as a visual reference. Only vocalis is missing in Z-Anatomy, and BodyParts3D has it                                                                    |
| Dundee [Female Pelvic Floor](https://sketchfab.com/3d-models/female-pelvic-floor-46ad109760144930a5fc5e4289b2f81e)                                                                                                                                                                                            | No licence shown and not downloadable. Ruled out                                                                                                              |
| NIH 3D [Female Pelvis with Perineal Structures and Musculature](https://3d.nih.gov/entries/3DPX-017321), CC BY                                                                                                                                                                                                 | One output file and no muscle list. Visual reference at most                                                                                                  |
| NIH 3D [Perineum by F. J. Steger](https://3d.nih.gov/entries/3DPX-020530), CC BY-NC-SA                                                                                                                                                                                                                         | Scan of an old plaster model. No separate muscles are listed. Useful reference for the perineum                                                               |
| NIH 3D [female](https://3d.nih.gov/entries/3DPX-015843) and [male](https://3d.nih.gov/entries/3DPX-015682) pelvis sets, CC BY-NC-SA                                                                                                                                                                             | Pages name bones only                                                                                                                                         |
| [Visible Human lower limbs](https://digitalcommons.du.edu/visiblehuman/), University of Denver, CC BY 4.0                                                                                                                                                                                                      | 76 muscles from pelvis to ankle. Does not fill the head or perineum gaps                                                                                      |
| Visible Korean whole-body and head surface models                                                                                                                                                                                                                                                         | Offered free as PDF files ([record](https://search.bvsalud.org/gim/resource/en/wpr-159032), excerpt). The project site refused the connection; terms and muscle list unverified |
| [G-OBIM tongue model](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1013378)                                                                                                                                                                                                          | The article is CC BY 4.0, but the model has no stated licence. Ruled out unless the authors clarify                                                           |
| [OpenEar](https://zenodo.org/records/1473724), CC BY 4.0                                                                                                                                                                                                                                                  | The page does not name either middle-ear muscle. 59 GB                                                                                                        |

Sketchfab searches limited to downloadable models found nothing usable for stapedius, tensor tympani, soft palate, pelvic floor, urethral sphincter, styloglossus or palatoglossus. The one model called ["Perineum"](https://sketchfab.com/3d-models/perineum-a2f823ec64d1470b9819cc935e1b1370) has a single material and no muscle names.

## 4. Shapes we would make

### 4.1 Method in scripted Blender

1. **Mark attachments.** Store origin and insertion as named vertex groups or small curves on the Z-Anatomy bones. Open3DModel's `insertions-and-origins.glb` has 341 attachment meshes, including styloglossus and the chewing muscles (measured), and can guide placement.
2. **Draw the path.** Add curves from origin to insertion, with extra points where the muscle bends around another structure.
3. **Build the body.** Use a tapered tube for round muscles. For flat muscles, build a strip between two edge curves, project it on the surface below and give it thickness.
4. **Clean up.** Remesh, smooth, limit triangles, and push the shape out of neighbouring bones and muscles.
5. **Label it.** Store `source: reconstructed`, the references used and a `schematic` flag in the model data.

Keep each recipe as a small data file plus a shared script, so every shape can be rebuilt and corrected.

Effort (judgement):

- **S:** one strip or tube between clear landmarks.
- **M:** curved or multi-part shape, or a landmark that must be added.
- **L:** several muscles woven together, or new organs needed around it.

### 4.2 Recipes for the 18 muscles

**Attachments without a link are research gaps, not facts.** They are a first guess from general knowledge. Do not build a shape from them or show them to a learner until someone has opened a source and cited it here.

| Muscle                         | Recipe                                                                                                                                                                                                                                                             | Effort | Schematic? |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------- |
| Styloglossus                   | Tapered tube from [near the tip of the styloid process to the side of the tongue](https://en.wikipedia.org/wiki/Styloglossus), fanning out at the end                                                                                                            | S      | No         |
| Palatoglossus                  | Thin curved strip from the [palatine aponeurosis, in front of the tonsil, to the side of the tongue](https://en.wikipedia.org/wiki/Palatoglossus_muscle)                                                                                                        | S      | No         |
| Auricularis anterior           | Thin fan on the temporal fascia to the front of the ear. The exports have no outer-ear mesh, so an ear must be added first                                                                                                                                        | M      | No         |
| Auricularis superior           | As above, from the epicranial aponeurosis to the top of the ear                                                                                                                                                                                                   | M      | No         |
| Auricularis posterior          | Two or three short strips from the mastoid to the back of the ear                                                                                                                                                                                                 | S once the ear exists | No |
| Depressor supercilii           | Small strip from the [medial orbital rim to the inner eyebrow](https://en.wikipedia.org/wiki/Depressor_supercilii_muscle)                                                                                                                                       | S      | No         |
| Transversus menti              | Thin band under the chin joining both [depressor anguli oris muscles](https://en.wikipedia.org/wiki/Transverse_muscle_of_the_chin)                                                                                                                              | S      | No         |
| Stapedius                      | Small cone and tendon to the neck of the stapes. Micro-CT of 16 bones gives a [belly of 2.98 × 1.26 mm and a tendon about 1.3 mm long](https://pmc.ncbi.nlm.nih.gov/articles/PMC6942563/) (abstract read)                                                         | M      | No         |
| Tensor tympani                 | Thin tube from the [auditory tube and sphenoid, through its canal, to the handle of the malleus](https://en.wikipedia.org/wiki/Tensor_tympani_muscle), with a sharp bend before the malleus. Size source not found                                                  | M      | No         |
| Thoracic intertransversarii    | Short strips between neighbouring transverse processes. One source shows them only from [T10 to L1](https://www.elsevier.com/resources/anatomy/muscular-system/muscles-of-back/intertransversarii-thoracis-muscles-right/16628) (excerpt)                           | S      | No         |
| Sternalis                      | Flat vertical strip over pectoralis major. [Average prevalence about 7.8%, attachments vary](https://en.wikipedia.org/wiki/Sternalis_muscle)                                                                                                                    | S      | **Yes**: one example of a variant |
| Articularis cubiti             | Few short strips from the [deep medial head of triceps to the back of the elbow capsule](https://en.wikipedia.org/wiki/Articularis_cubiti_muscle)                                                                                                               | S      | **Yes**    |
| Transversus linguae            | Repeated thin bands from the [midline septum to the sides of the tongue](https://en.wikipedia.org/wiki/Transverse_muscle_of_tongue)                                                                                                                             | L      | **Yes**    |
| Verticalis linguae             | Repeated thin bands from the [upper to the lower surface, crossing the transverse fibres](https://en.wikipedia.org/wiki/Vertical_muscle_of_tongue)                                                                                                              | L, made together with transversus | **Yes** |
| Deep transverse perineal       | Thin sheet from the ischiopubic ramus to the midline, behind the urethra                                                                                                                                                                                          | M      | **Yes**: its make-up is disputed |
| External urethral sphincter    | Sleeve around the [membranous urethra](https://en.wikipedia.org/wiki/External_sphincter_muscle_of_male_urethra), open or thin at the back                                                                                                                         | M      | **Yes**    |
| Compressor urethrae            | Arch from the ischial ramus across the [front of the female urethra](https://www.elsevier.com/resources/anatomy/muscular-system/perineal-muscles/compressor-urethrae/20197) (excerpt)                                                                              | L, with female organs | **Yes** |
| Sphincter urethrovaginalis     | Flat ring around the female urethra and vagina                                                                                                                                                                                                                    | L, with female organs | **Yes** |

Z-Anatomy is a [male model](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/KNOWN_MODEL_ISSUES.md). The last two muscles therefore need a small separate female pelvis scene. A [study of the urogenital triangle](https://pmc.ncbi.nlm.nih.gov/articles/PMC6131961/), based on Visible Human sections and fetal specimens, calls the structure of this area "contentious" (abstract read, article licence CC BY-NC). Treat it as a reference only.

### 4.3 Labels

Use three visible states: **from a model**, **reconstructed by us** and **schematic**. A schematic shape should look different, for example with a striped material, and carry a note such as "Simplified shape: shows position and direction, not true form".

The 10 other hand-made shapes are "reconstructed" until an anatomist reviews them.

## 5. Resulting coverage

| Region                                       | Target | Z-Anatomy alone | Plus sources    | Made by us |
| -------------------------------------------- | -----: | --------------: | --------------: | ---------: |
| Head: eye                                    |      7 |               7 |               7 |          0 |
| Head: face and scalp                         |     24 |              19 |              19 |          5 |
| Head: middle ear                             |      2 |               0 |               0 |          2 |
| Head: chewing                                |      4 | 4 (3 undersized) |              4 |          0 |
| Head: tongue                                 |      7 |               2 |               4 |          3 |
| Head: soft palate                            |      5 |               1 |               4 |          1 |
| Neck                                         |     21 |              21 |              21 |          0 |
| Pharynx                                      |      5 |               4 |               5 |          0 |
| Larynx                                       |      7 |               6 |               7 |          0 |
| Back                                         |     34 |              28 |              33 |          1 |
| Thorax                                       |     12 |              10 |              11 |          1 |
| Abdomen                                      |      7 |               6 |               7 |          0 |
| Pelvic floor and perineum                    |     13 |               5 |               9 |          4 |
| Upper limb                                   |     42 |              40 |              41 |          1 |
| Lower limb                                   |     52 |              50 |              52 |          0 |
| **Total**                                    | **242** | **203 (83.9%)** | **224 (92.6%)** | **18**     |

After the last step, all 242 have a shape: 224 from a source model, 10 reconstructed by us and 8 schematic. The three undersized chewing muscles count as having a shape, but they still need replacing.

## 6. Licences: what may share a file

| Combination                                                             | One adapted GLB? | Result                                                                                       |
| ----------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------- |
| Z-Anatomy (BY-SA) + BodyParts3D or VHF tongue (BY)                      | Yes              | Publish as CC BY-SA 4.0 and credit all sources                                               |
| Z-Anatomy (BY-SA) + Open3DModel (BY-SA)                                 | Yes              | Publish as CC BY-SA 4.0, once its licence is confirmed at the source                         |
| Z-Anatomy or Open3DModel (BY-SA) + Dundee CAHID (BY-NC-SA)              | **No**           | Each licence requires its own terms for an adapted work ([BY-SA](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en), [BY-NC-SA](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.en)) |
| Any source with no licence, no-derivatives terms or no redistribution   | **No**           | Do not use                                                                                   |

Keep any Dundee mesh in its own GLB, such as `head-nc.glb`, with its own licence and credits. Two cautions (judgement, not legal advice):

- Bending a Dundee muscle to fit a Z-Anatomy bone may itself mix the two works. Simple moving, turning and scaling is the lower-risk choice.
- The recommended plan avoids this question, because it uses no NC-SA file.

## 7. Fitting risks and checks

### 7.1 Risk by source

| Source            | Risk                                                                                                                                                                                                                                                                                                              | Level (judgement)  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| BodyParts3D       | Z-Anatomy [builds on BodyParts3D](https://github.com/musi27/live-anatomy-atlas/blob/HEAD/KNOWN_MODEL_ISSUES.md), so it should need one shared move, turn and scale. Z-Anatomy may have edited nearby shapes, so overlaps are possible                                                                                                                    | Low                |
| Open3DModel       | Pose and scale against Z-Anatomy were not checked. Meshes read were mostly right side only and need mirroring. Midline muscles must not be doubled                                                                                                                                                                | Low to medium      |
| VHF tongue        | Different person, female, tongue shape of a cadaver. The Z-Anatomy tongue, genioglossus and hyoglossus may not match it. Taking all four tongue muscles from this source may look better than mixing                                                                                                                  | High               |
| CT chewing muscles | Different skull and perhaps a different jaw opening. The muscle must reach our mandible and skull                                                                                                                                                                                                                  | Medium to high     |
| Dundee            | Different skull and a sculpted surface. Higher detail than its neighbours                                                                                                                                                                                                                                         | High               |

### 7.2 Fitting steps

1. Choose Z-Anatomy as the one reference body. Convert every source to metres, the same axes and the same side names.
2. Import the source's **bones together with its muscles**. Align bones first, using at least six landmarks near the muscle.
3. Start with move, turn and one scale. Use a bending fit only if attachments still miss, and only where the licence allows it.
4. Snap attachment areas to our bones, then push the muscle out of its neighbours.
5. Mirror right to left only after the fit is approved.

### 7.3 Checks

Starting limits are judgement. Tune them on ten muscles that already fit well.

| Check                          | How                                                                  | Starting limit                                                                   |
| ------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Attachment gap                 | Distance from attachment area to the target bone                     | Under 2 mm; under 0.3 mm in the middle ear                                       |
| Cutting into bone              | Share of the muscle volume inside bone                               | Under 1%                                                                         |
| Overlap with other muscles     | Share of volume inside neighbours                                    | Under 5%. Not used for tongue and perineum, where fibres interweave              |
| Size                           | Volume against a published value                                     | Within the published range, or within 30% of the average                         |
| Left and right                 | Compare volume and mirrored centre                                   | Under 1% difference for mirrored meshes                                          |
| Mesh health                    | Closed surface, normals outward, no loose pieces                     | No errors                                                                        |
| Identity                       | One stable ID, TA2 ID, source, licence and state for every muscle    | 242 of 242                                                                       |
| View                           | Automatic pictures from front, back, side and a cut view             | A person compares each with two atlases                                          |
| Anatomy                        | Review by an anatomist                                               | Required for all 18 made shapes, the 3 chewing muscles and every fitted muscle   |

Run the first seven checks in the model build. A failure should stop the build.

## 8. Order of work

1. Open the pinned `.blend` file and confirm the 39 gaps and the three undersized muscles.
2. Add the 8 high-confidence entries from BodyParts3D alone, then anterior intertransversarii colli. This is the cheapest gain.
3. Confirm the Open3DModel licence at its official site, then add its 7 high-confidence muscles and cremaster.
4. Replace the three chewing muscles.
5. Make the simple shapes: styloglossus, palatoglossus, depressor supercilii, transversus menti, thoracic intertransversarii, sternalis, articularis cubiti.
6. Build small separate scenes for the middle ear, the tongue and the female pelvis. They need their own zoom or section view anyway.

## 9. Open points

- Does the Z-Anatomy source file hide any of the 39 muscles under another name?
- What licence text does the official Open3DModel site show? It returned an error on the check date.
- What are the Antwerp terms for the middle-ear files?
- Which muscles do the two Dundee throat models contain, and are they separate meshes?
- Do the two VHF tongue files keep each muscle as its own mesh?
- Who will review the made shapes? A subject expert is needed before any shape is called accurate.
