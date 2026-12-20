# Model report: which muscles the Z-Anatomy file really contains

Made by `pnpm model:report`. Do not edit it. The method and the rules are in [`docs/specs/5-model-report.md`](../specs/5-model-report.md).

Model: Z-Anatomy/Startup.blend from the pinned Z-Anatomy archive, read with Blender 5.3.1 as a Python module, scripts off. SHA-256 of the extracted file: `9f08a17ea0115fed80b2a73ecdf0a1bc2ab2f6956f37c593ce23d513ea35afcd`. Muscles are counted on one side, as in the 242-muscle list.

## Totals

| Status | Muscles | Meaning |
| --- | --- | --- |
| present | 198 | the mapped meshes exist on both sides and pass the automatic checks (not empty, on the right side) |
| missing | 39 | no mesh with the muscle's name in any collection |
| wrong | 5 | a mesh exists but breaks a rule (see below) |
| total | 242 |  |

Present does not mean complete or right. Anatomical completeness, shape and placement were not checked, and size was checked only for muscles that have a published value (see "Size check").

| How it was matched | Muscles |
| --- | --- |
| exact English name | 179 |
| only as named parts (reviewed mapping) | 24 |
| no mesh (reviewed mapping) | 39 |

| Region | Total | Present | Missing | Wrong |
| --- | --- | --- | --- | --- |
| head-eye | 7 | 7 | 0 | 0 |
| head-face-scalp | 24 | 19 | 5 | 0 |
| head-middle-ear | 2 | 0 | 2 | 0 |
| head-chewing | 4 | 1 | 0 | 3 |
| head-tongue | 7 | 2 | 5 | 0 |
| head-soft-palate | 5 | 1 | 4 | 0 |
| neck | 21 | 21 | 0 | 0 |
| pharynx | 5 | 4 | 1 | 0 |
| larynx | 7 | 5 | 1 | 1 |
| back | 34 | 27 | 6 | 1 |
| thorax | 12 | 10 | 2 | 0 |
| abdominal-wall | 7 | 6 | 1 | 0 |
| pelvic-floor-perineum | 13 | 5 | 8 | 0 |
| upper-limb | 42 | 40 | 2 | 0 |
| lower-limb | 52 | 50 | 2 | 0 |

## The research numbers, tested

The research took its numbers from name lists and a converted file. Each row tests one of them against the `.blend` file.

| What | Research said | Measured here | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| Mesh objects in 4: Muscular system | 789 | 789 | confirmed | counted from the file |
| ... of them without modifiers | 652 | 652 | confirmed | counted from the file |
| ... of them with a Skin modifier | 14 | 14 | confirmed | counted from the file |
| Mesh objects in 2: Muscular insertions | 705 | 705 | confirmed | counted from the file |
| Muscles with a mesh of exactly their name | 179 | 179 | confirmed | exact English name of the record equals a mesh name (.l, .r or no suffix); .g and .j helper objects do not count |
| Muscles present only as parts | 24 | 24 | confirmed | reviewed mapping entries of kind 'parts' |
| Muscles with no mesh | 39 | 39 | confirmed | the same 39 ids as research 05 section 3.3 |
| Undersized chewing muscles | 3 | 3 | confirmed | Masseter: left 9.449 cm3, right 9.449 cm3 (research said 9 per side); Medial pterygoid muscle: left 2.794 cm3, right 2.794 cm3 (research said 3 per side); Lateral pterygoid muscle: left 1.346 cm3, right 1.346 cm3 (research said 1.4 per side) |
| Attachment areas on the wrong side | 52 | 54 | corrected | found here but not in issue 20: Rectus posterior minor capitis muscle.el, Rectus posterior minor capitis muscle.er; in issue 20 but not found here: none |
| ... of them in swapped left/right pairs | 15 | 16 | corrected | pairs where both areas lie on the other side |
| ... of them named left, on the right, with no right-side partner | 22 | 22 | confirmed | wrong areas named left whose group has no right-named area at all. Other single wrong areas: 0 |

## Wrong (5)

| ID | Muscle | Why | Meshes |
| --- | --- | --- | --- |
| ta2-2105 | Masseter | left volume 9.4 cm3 is 32% of the published mean 29.54 cm3 (rule: below 50%); right volume 9.4 cm3 is 32% of the published mean 29.65 cm3 (rule: below 50%) | `Superficial part of masseter` (l r); `Deep part of masseter` (l r) |
| ta2-2109 | Lateral pterygoid muscle | left volume 1.3 cm3 is 14% of the published mean 9.47 cm3 (rule: below 50%); right volume 1.3 cm3 is 13% of the published mean 10.23 cm3 (rule: below 50%) | `Superior head of lateral pterygoid muscle` (l r); `Inferior head of lateral pterygoid muscle` (l r) |
| ta2-2113 | Medial pterygoid muscle | left volume 2.8 cm3 is 32% of the published mean 8.69 cm3 (rule: below 50%); right volume 2.8 cm3 is 31% of the published mean 8.92 cm3 (rule: below 50%) | `Medial pterygoid muscle` (l r) |
| ta2-2203 | Oblique arytenoid muscle | incomplete: the model has only the ary-epiglottic part (TA2 row 2204) and no mesh for the rest of the muscle (TA2 row 2203). Research 05 section 3.1 reports the same. Judgement: not checked against a second source. | `Ary-epiglottic part of oblique arytenoid muscle` (l r) |
| ta2-2261 | Iliocostalis colli muscle | Iliocostalis colli muscle has no side in its name but lies on the left side (a muscle mesh must say its side) | `Iliocostalis colli muscle` (no side r) |

### Size check

Rule: A closed mesh is undersized when its volume (sum of the muscle's parts) is below 50 % of the published mean for that side. Source: Ng HP, Foong KW, Ong SH, Goh PS, Huang S, Liu J, Nowinski WL, Dentomaxillofac Radiol. 2009;38(4):224-231, doi 10.1259/dmfr/75198413, PMID 19372110. Abstract on PubMed, read in full. Mean volumes of 12 adults aged 20 to 25, from 1 mm MR scans. The abstract lists left masseter, right masseter, left lateral pterygoid, right lateral pterygoid, left medial pterygoid and right medial pterygoid in that order.

| Muscle | Side | Model (cm3) | Published mean (cm3) | Share | Verdict |
| --- | --- | --- | --- | --- | --- |
| Masseter | left | 9.449 | 29.54 | 32% | undersized |
| Masseter | right | 9.449 | 29.65 | 32% | undersized |
| Lateral pterygoid muscle | left | 1.346 | 9.47 | 14% | undersized |
| Lateral pterygoid muscle | right | 1.346 | 10.23 | 13% | undersized |
| Medial pterygoid muscle | left | 2.794 | 8.69 | 32% | undersized |
| Medial pterygoid muscle | right | 2.794 | 8.92 | 31% | undersized |

Only 3 of the 242 muscles have a published value in this report, and 3 of them could be measured. The other 239 were not checked for size.

## Missing (39)

Nearest names are computed by a script from every mesh name in the file, as a prompt for a reviewer. A mesh named under 'Candidate mesh' might be this muscle under another name, or might contain it. The facts cannot show which, and a muscle merged into another mesh cannot be shown or picked alone.

| ID | Muscle | Region | Nearest mesh names | Candidate mesh | Judgement |
| --- | --- | --- | --- | --- | --- |
| ta2-2072 | Depressor supercilii | head-face-scalp | none | - | no |
| ta2-2077 | Transversus menti muscle | head-face-scalp | none | - | no |
| ta2-2089 | Auricularis anterior muscle | head-face-scalp | none | - | no |
| ta2-2090 | Auricularis superior muscle | head-face-scalp | none | - | no |
| ta2-2091 | Auricularis posterior muscle | head-face-scalp | `Posterior auricular groove` | - | no |
| ta2-2102 | Tensor tympani | head-middle-ear | none | - | no |
| ta2-2103 | Stapedius muscle | head-middle-ear | none | - | no |
| ta2-2121 | Styloglossus muscle | head-tongue | none | `Tongue` | yes |
| ta2-2122 | Superior longitudinal lingual muscle | head-tongue | none | `Tongue` | yes |
| ta2-2123 | Inferior longitudinal lingual muscle | head-tongue | none | `Tongue` | yes |
| ta2-2124 | Transversus linguae muscle | head-tongue | none | `Tongue` | yes |
| ta2-2125 | Verticalis linguae muscle | head-tongue | none | `Tongue` | yes |
| ta2-2128 | Levator veli palatini | head-soft-palate | none | `Soft palate` | yes |
| ta2-2129 | Tensor veli palatini | head-soft-palate | none | `Soft palate` | yes |
| ta2-2130 | Musculus uvulae | head-soft-palate | none | `Uvula of palate` | yes |
| ta2-2131 | Palatoglossus muscle | head-soft-palate | `Palatopharyngeus muscle` | `Soft palate`, `Tongue` | yes |
| ta2-2191 | Salpingopharyngeus muscle | pharynx | none | `Nasopharynx`, `Oropharynx` | yes |
| ta2-2202 | Vocalis muscle | larynx | none | - | no |
| ta2-2237 | Anterior intertransversarii colli muscles | back | none | - | no |
| ta2-2238 | Lateral posterior intertransversarii colli muscles | back | none | - | no |
| ta2-2283 | Semispinalis capitis muscle | back | none | - | no |
| ta2-2295 | Medial intertransversarii lumborum muscles | back | none | - | no |
| ta2-2296 | Thoracic intertransversarii muscles | back | none | - | no |
| ta2-2297 | Medial posterior intertransversarii colli muscles | back | none | - | no |
| ta2-2300 | (Sternalis muscle) | thorax | `Sternal line` | - | no |
| ta2-2314 | Subcostal muscles | thorax | none | - | no |
| ta2-2374 | Cremaster | abdominal-wall | none | - | no |
| ta2-2416 | Superficial transverse perineal muscle | pelvic-floor-perineum | `Superficial transverse metacarpal ligament`, `Superficial transverse metatarsal ligament` | - | no |
| ta2-2417 | Ischiocavernosus muscle | pelvic-floor-perineum | `Ischiofemoral ligament` | `Corpus cavernosum of penis` | yes |
| ta2-2418 | Bulbospongiosus muscle | pelvic-floor-perineum | none | `Corpus spongiosum of penis` | yes |
| ta2-2420 | Deep transverse perineal muscle | pelvic-floor-perineum | `Deep transverse metacarpal ligament`, `Deep transverse metatarsal ligament` | - | no |
| ta2-2421 | Male external urethral sphincter | pelvic-floor-perineum | `External anal sphincter` | - | no |
| ta2-2423 | Compressor urethrae | pelvic-floor-perineum | none | - | no |
| ta2-2424 | Sphincter urethrovaginalis | pelvic-floor-perineum | none | - | no |
| added-puborectalis | Puborectalis | pelvic-floor-perineum | none | `Pubo-analis muscle` | yes |
| ta2-2475 | Articularis cubiti muscle | upper-limb | none | - | no |
| ta2-2520 | Palmaris brevis muscle | upper-limb | `Palmar` | - | no |
| ta2-2596 | (Psoas minor) | lower-limb | none | - | no |
| ta2-2625 | Articularis genus muscle | lower-limb | `Articularis genus muscle.ol`, `Articularis genus muscle.or` | - | no |

## Present only as parts (24)

| ID | Muscle | Status | Parts (sides) | Judgement |
| --- | --- | --- | --- | --- |
| ta2-2066 | Orbicularis oculi muscle | present | `Orbital part of orbicularis oculi` (l r); `Palpebral part of orbicularis oculi` (l r) | no |
| ta2-2105 | Masseter | wrong | `Superficial part of masseter` (l r); `Deep part of masseter` (l r) | no |
| ta2-2109 | Lateral pterygoid muscle | wrong | `Superior head of lateral pterygoid muscle` (l r); `Inferior head of lateral pterygoid muscle` (l r) | no |
| ta2-2160 | Digastric muscle | present | `Anterior belly of digastric muscle` (l r); `Posterior belly of digastric muscle` (l r); `Intermediate tendon of digastric muscle` (l r) | no |
| ta2-2193 | Cricothyroid muscle | present | `Straight part of cricothyroid muscle` (l r); `Oblique part of cricothyroid muscle` (l r) | no |
| ta2-2199 | Thyro-arytenoid muscle | present | `External part of thyro-arytenoid muscle` (l r); `Thyro-epiglottic part of thyro-arytenoid muscle` (l r) | no |
| ta2-2203 | Oblique arytenoid muscle | wrong | `Ary-epiglottic part of oblique arytenoid muscle` (l r) | yes |
| ta2-2226 | Trapezius muscle | present | `Descending part of trapezius muscle` (l r); `Transverse part of trapezius muscle` (l r); `Ascending part of trapezius muscle` (l r) | no |
| ta2-2239 | Lateral intertransversarii lumborum muscles | present | `Dorsal parts of lateral intertransversarii lumborum muscles` (l r); `Ventral parts of lateral intertransversarii lumborum muscles` (l r) | no |
| ta2-2301 | Pectoralis major muscle | present | `Clavicular head of pectoralis major muscle` (l r); `Sternocostal head of pectoralis major muscle` (l r); `(Abdominal part of pectoralis major muscle)` (l r) | no |
| ta2-2308 | Levatores costarum | present | `Levatores breves costarum` (l r); `Levatores longi costarum` (l r) | yes |
| ta2-2452 | Deltoid muscle | present | `Clavicular part of deltoid muscle` (l r); `Acromial part of deltoid muscle` (l r); `Scapular spinal part of deltoid muscle` (l r) | no |
| ta2-2464 | Biceps brachii muscle | present | `Long head of biceps brachii` (l r); `Short head of biceps brachii` (l r) | no |
| ta2-2471 | Triceps brachii muscle | present | `Long head of triceps brachii` (l r); `Lateral head of triceps brachii` (l r); `Medial head of triceps brachii` (l r) | no |
| ta2-2478 | Pronator teres | present | `Superficial head of pronator teres` (l r); `Deep head of pronator teres` (l r) | no |
| ta2-2483 | Flexor carpi ulnaris | present | `Humeral head of flexor carpi ulnaris` (l r); `Ulnar head of flexor carpi ulnaris` (l r) | no |
| ta2-2486 | Flexor digitorum superficialis | present | `Humero-ulnar head of flexor digitorum superficialis` (l r); `Radial head of flexor digitorum superficialis` (l r) | no |
| ta2-2507 | Extensor carpi ulnaris | present | `Humeral head of extensor carpi ulnaris` (l r); `Ulnar head of extensor carpi ulnaris` (l r) | no |
| ta2-2522 | Flexor pollicis brevis | present | `Superficial head of flexor pollicis brevis` (l r); `Deep head of flexor pollicis brevis` (l r) | no |
| ta2-2526 | Adductor pollicis | present | `Oblique head of adductor pollicis` (l r); `Transverse head of adductor pollicis` (l r) | no |
| ta2-2638 | Biceps femoris muscle | present | `Long head of biceps femoris` (l r); `Short head of biceps femoris` (l r) | no |
| ta2-2657 | Gastrocnemius muscle | present | `Medial head of gastrocnemius` (l r); `Lateral head of gastrocnemius` (l r) | no |
| ta2-2673 | Flexor hallucis brevis | present | `Medial head of flexor hallucis brevis` (l r); `Lateral head of flexor hallucis brevis` (l r) | no |
| ta2-2676 | Adductor hallucis | present | `Oblique head of adductor hallucis` (l r); `Transverse head of adductor hallucis` (l r) | no |

## Matches that were judgement (15)

Every other match is an exact name, or a part whose name contains the muscle's name. The reason for each is recorded in `docs/model-report/mapping.json`.

| ID | Muscle | Match | Reason |
| --- | --- | --- | --- |
| ta2-2121 | Styloglossus muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2122 | Superior longitudinal lingual muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2123 | Inferior longitudinal lingual muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2124 | Transversus linguae muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2125 | Verticalis linguae muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2128 | Levator veli palatini | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2129 | Tensor veli palatini | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2130 | Musculus uvulae | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2131 | Palatoglossus muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2191 | Salpingopharyngeus muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2203 | Oblique arytenoid muscle | parts | The only mesh with this muscle's name is its ary-epiglottic part. The official TA2 (Part 2) lists that part as a child of row 2203. |
| ta2-2308 | Levatores costarum | parts | Z-Anatomy models the short and the long levatores costarum. The official TA2 (Part 2) lists both as children of row 2308 (rows 2309 and 2310). Their names do not contain 'levatores costarum', so this match is judgement. |
| ta2-2417 | Ischiocavernosus muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| ta2-2418 | Bulbospongiosus muscle | none | No mesh in the muscle system or in any other collection has this muscle's name. A muscle could be merged into the organ mesh named in candidates. Nothing in the facts can show that, and a merged muscle cannot be shown or picked on its own, so it counts as missing. |
| added-puborectalis | Puborectalis | none | No mesh is named Puborectalis. The official TA2 (Part 2) prints row 2406 as 'Musculus puboanalis' with the Latin synonym 'Musculus puborectalis' and the English synonym 'Puborectalis muscle', so TA2 treats the two as one muscle, and the model has 'Pubo-analis muscle', which record ta2-2406 claims. The Russian TA98 list (Kolesnikov, PDF page 51) prints both as separate entries, A04.5.04.006 and A04.5.04.007. The record is kept and the status stays missing, but whether this is a real gap needs an anatomist. |

## Attachment areas on the wrong side

Side convention: the body's left is +X. It was read from the file, not assumed. In 118 of 118 paired bones the `.l` bone lies at larger X than its `.r` partner. The organs agree (X in cm from the midline): lower lobe of the left lung 7.4, lower lobe of the right lung -6.7, spleen 8.5, stomach 3.8, left ventricle 4.2, gallbladder -4.5, appendix -5.4. The midline is at X = 0 m (median of the bone pairs' midpoints, spread -0.00048 to 0 m).

Rule: an area is on the wrong side when the centre of its bounding box (modifiers applied) is more than 2 mm on the other side of the midline from the side in its name. Areas within 2 mm of the midline are not judged and are listed separately.

| Measure | Count |
| --- | --- |
| areas checked | 705 |
| areas on the wrong side | 54 |
| ... in swapped left/right pairs (both areas wrong) | 16 pairs, 32 areas |
| ... wrong areas that are not part of a swapped pair | 22 |
| ... of those, named left with no right-named area in the group | 22 |
| ... of all wrong areas, whole bounding box on the wrong side | 54 |
| too near the midline to judge | 5 |
| names that do not look like an area name | 0 |

Method difference: the upstream issue (number 20 of the Z-Anatomy repository) uses the mean X of the vertices of the base mesh and skips areas within 2 mm. This report uses the centre of the bounding box of the mesh with modifiers applied. Only in this report: `Rectus posterior minor capitis muscle.el` at -2.04 mm, `Rectus posterior minor capitis muscle.er` at 2.04 mm. Only in the issue: none. The spec records a separate check of the base meshes of the first group.

All areas on the wrong side:

| Area | Named | X from midline (mm) | Lies on |
| --- | --- | --- | --- |
| Pectineus muscle.el | left | -95.8 | right |
| Piriformis muscle.el | left | -125.74 | right |
| Piriformis muscle.ol | left | -34.75 | right |
| Piriformis muscle.or | right | 34.76 | left |
| Plantar interossei muscles.e1l | left | -115.44 | right |
| Plantar interossei muscles.e2l | left | -128.54 | right |
| Plantar interossei muscles.el | left | -102.95 | right |
| Plantar interossei muscles.o1l | left | -106.03 | right |
| Plantar interossei muscles.o2l | left | -113.63 | right |
| Plantar interossei muscles.ol | left | -97.13 | right |
| Procerus muscle.ol | left | -10.9 | right |
| Procerus muscle.or | right | 10.9 | left |
| Pronator quadratus.el | left | -269.78 | right |
| Pronator quadratus.ol | left | -238.88 | right |
| Rectus anterior capitis muscle.el | left | -20.28 | right |
| Rectus anterior capitis muscle.er | right | 20.28 | left |
| Rectus anterior capitis muscle.ol | left | -6.43 | right |
| Rectus anterior capitis muscle.or | right | 6.44 | left |
| Rectus lateralis capitis muscle.ol | left | -36.73 | right |
| Rectus lateralis capitis muscle.or | right | 36.73 | left |
| Rectus posterior major capitis muscle.el | left | -2.04 | right |
| Rectus posterior major capitis muscle.er | right | 2.04 | left |
| Rectus posterior major capitis muscle.ol | left | -31.36 | right |
| Rectus posterior major capitis muscle.or | right | 31.36 | left |
| Rectus posterior minor capitis muscle.el | left | -2.04 | right |
| Rectus posterior minor capitis muscle.er | right | 2.04 | left |
| Rectus posterior minor capitis muscle.ol | left | -13.52 | right |
| Rectus posterior minor capitis muscle.or | right | 13.52 | left |
| Scalenus anterior muscle.e1l | left | -23.48 | right |
| Scalenus anterior muscle.e1r | right | 23.48 | left |
| Scalenus anterior muscle.e2l | left | -25.24 | right |
| Scalenus anterior muscle.e2r | right | 25.25 | left |
| Scalenus anterior muscle.el | left | -22.59 | right |
| Scalenus anterior muscle.er | right | 22.59 | left |
| Scalenus medius muscle.e1l | left | -33.52 | right |
| Scalenus medius muscle.e1r | right | 33.53 | left |
| Scalenus medius muscle.el | left | -28.51 | right |
| Scalenus medius muscle.er | right | 28.52 | left |
| Scalenus posterior muscle.el | left | -29.19 | right |
| Scalenus posterior muscle.er | right | 29.2 | left |
| Serratus anterior muscle.e1l | left | -97.82 | right |
| Serratus anterior muscle.e2l | left | -109.67 | right |
| Serratus anterior muscle.e2r | right | 109.67 | left |
| Serratus anterior muscle.e8l | left | -127.38 | right |
| Serratus posterior inferior muscle.e1l | left | -95.59 | right |
| Serratus posterior inferior muscle.e2l | left | -87.41 | right |
| Serratus posterior inferior muscle.e3l | left | -71.65 | right |
| Serratus posterior inferior muscle.el | left | -102.57 | right |
| Serratus posterior superior muscle.e1l | left | -84.05 | right |
| Serratus posterior superior muscle.e2l | left | -92.31 | right |
| Serratus posterior superior muscle.e3l | left | -91.65 | right |
| Serratus posterior superior muscle.el | left | -70.88 | right |
| Short head of biceps brachii.ol | left | -140.29 | right |
| Short head of biceps femoris.el | left | -96.21 | right |

Areas too near the midline to judge:

| Area | Named | X from midline (mm) |
| --- | --- | --- |
| Geniohyoid muscle.ol | left | 1.37 |
| Geniohyoid muscle.or | right | -1.36 |
| Longissimus thoracis muscle.el | left | 1.6 |
| Longissimus thoracis muscle.er | right | -1.6 |
| Procerus muscle.el | left | -1.76 |

## Meshes in the muscle system that no muscle claims

These meshes of `4: Muscular system` belong to none of the 242 muscles. They are listed so that a missing muscle can be checked against them.

### bursa (38)

Synovial bursae, not muscles. Named after a muscle in many cases, but a bursa is not part of the muscle.

- `Anserine bursa` (lr)
- `Bicipitoradial bursa` (lr)
- `Bursa of piriformis muscle` (lr)
- `Coracobrachial bursa` (lr)
- `Deep infrapatellar bursa` (lr)
- `Inferior subtendinous bursa of biceps femoris muscle` (lr)
- `Intermuscular gluteal bursae` (lr)
- `Lateral subtendinous bursa of gastrocnemius muscle` (lr)
- `Medial subtendinous bursa of gastrocnemius muscle` (lr)
- `Sciatic bursa of gluteus maximus muscle` (lr)
- `Sciatic bursa of obturator internus` (lr)
- `Semimembranosus bursa` (lr)
- `Subacromial bursa` (lr)
- `Subcutaneous acromial bursa` (lr)
- `Subcutaneous bursa of lateral malleolus` (lr)
- `Subcutaneous bursa of medial malleolus` (lr)
- `Subcutaneous bursa of tuberosity of tibia` (lr)
- `Subcutaneous calcaneal bursa` (lr)
- `Subcutaneous infrapatellar bursa` (lr)
- `Subcutaneous prepatellar bursa` (lr)
- `Subcutaneous trochanteric bursa` (lr)
- `Subdeltoid bursa` (lr)
- `Subfacial prepatellar bursa` (lr)
- `Subtendinous bursa of iliacus muscle` (lr)
- `Subtendinous bursa of infraspinatus muscle` (lr)
- `Subtendinous bursa of obturator internus` (lr)
- `Subtendinous bursa of sartorius muscle` (lr)
- `Subtendinous bursa of teres major muscle` (lr)
- `Subtendinous bursa of tibialis anterior` (lr)
- `Subtendinous bursa of trapezius muscle` (lr)
- `Subtendinous bursa of triceps brachii muscle` (lr)
- `Subtendinous calcaneal bursa` (lr)
- `Subtendinous prepatellar bursa` (lr)
- `Superior bursa of biceps femoris muscle` (lr)
- `Suprapatellar bursa` (lr)
- `Trochanteric bursa of gluteus maximus muscle` (lr)
- `Trochanteric bursa of gluteus medius muscle` (lr)
- `Trochanteric bursa of gluteus minimus muscle` (lr)

### fascia, aponeurosis, septum, tract (32)

Connective tissue sheets, not muscles. TA2 lists most of them in its muscle chapter as accessory structures, and none is one of the 242.

- `Antebrachial fascia` (lr)
- `Anterior intermuscular septum of leg` (lr)
- `Anterior layer of thoracolumbar fascia` (lr)
- `Brachial fascia` (lr)
- `Clavipectoral fascia` (lr)
- `Crural fascia` (lr)
- `Deltoid fascia` (lr)
- `Diaphragmatic fascia` (u)
- `Dorsal fascia of hand` (lr)
- `Epicranial aponeurosis` (lr)
- `Fascia lata` (lr)
- `Iliopsoas fascia` (lr)
- `Iliotibial tract` (lr)
- `Investing abdominal fascia` (lr)
- `Lateral femoral intermuscular septum` (lr)
- `Lateral intermuscular septum of arm` (lr)
- `Linea alba` (u)
- `Masseteric fascia` (lr)
- `Medial femoral intermuscular septum` (lr)
- `Medial intermuscular septum of arm` (lr)
- `Middle layer of thoracolumbar fascia` (lr)
- `Palmar aponeurosis` (lr)
- `Pectoral fascia` (lr)
- `Piriformis fascia` (lr)
- `Plantar aponeurosis` (lr)
- `Popliteal fascia` (lr)
- `Posterior intermuscular septum of leg` (lr)
- `Posterior layer of thoracolumbar fascia` (lr)
- `Superficial investing cervical fascia` (lr)
- `Superficial layer of temporal fascia` (lr)
- `Transversalis fascia` (u)
- `Transverse intermuscular septum of leg` (lr)

### tendon sheath (20)

Synovial sheaths around tendons, not muscles.

- `Common flexor tendon sheath` (lr)
- `Common tendon sheath of fibularis muscles` (lr)
- `Cruciform part of fibrous sheath of digit of hand` (lr)
- `Intertubercular tendon sheath` (lr)
- `Plantar tendon sheath of fibularis longus muscle` (lr)
- `Synovial sheaths of digits of hand` (lr)
- `Tendon sheath - abd. pollicis longus - ext. pollicis brevis` (lr)
- `Tendon sheath of extensor carpi ulnaris` (lr)
- `Tendon sheath of extensor digiti minimi manus` (lr)
- `Tendon sheath of extensor digitorum and extensor indicis` (lr)
- `Tendon sheath of extensor digitorum longus` (lr)
- `Tendon sheath of extensor hallucis longus` (lr)
- `Tendon sheath of extensor pollicis longus` (lr)
- `Tendon sheath of extensors carpi radialis` (lr)
- `Tendon sheath of flexor carpi radialis` (lr)
- `Tendon sheath of flexor digitorum longus` (lr)
- `Tendon sheath of flexor hallucis longus` (lr)
- `Tendon sheath of flexor pollicis longus` (lr)
- `Tendon sheath of tibialis anterior` (lr)
- `Tendon sheath of tibialis posterior muscle` (lr)

### tendon, ligament, retinaculum, tendinous ring, tarsal plate, trochlea (20)

Tendons, ligaments, retinacula and similar fibrous structures, not muscles. A tendon whose name contains a muscle's name has its own note.

- `Calcaneal tendon` (lr)
- `Common tendinous ring` (lr)
- `Extensor retinaculum of wrist` (lr)
- `Flexor retinaculum of ankle` (lr)
- `Flexor retinaculum of wrist` (lr)
- `Iliopectineal arch` (lr)
- `Inferior extensor retinaculum of ankle` (lr)
- `Inferior fibular retinaculum` (lr)
- `Inferior tarsus` (lr)
- `Inguinal ligament` (lr)
- `Lateral patellar retinaculum` (lr)
- `Medial patellar retinaculum` (lr)
- `Superficial transverse metacarpal ligament` (lr)
- `Superficial transverse metatarsal ligament` (lr)
- `Superior extensor retinaculum of ankle` (lr)
- `Superior fibular retinaculum` (lr)
- `Superior tarsus` (lr)
- `Tendinous arch of levator ani` (lr)
- `Tendon of extensor digitorum longus` (lr): A tendon of a muscle that has its own mesh. TA2's muscle chapter has no row for it, so it is not one of the 242.
- `Trochlea of superior oblique muscle` (lr): TA2 row 2049, the fibrous pulley that the tendon of the superior oblique passes through, not a muscle.

### variant left out of the 242 (TA2 prints it in brackets) (3)

- `(Adductor minimus)` (lr): TA2 row 2632, printed in brackets as a variant. Research 05 section 2.1 leaves such variants out of the 242.
- `(Iliopectineal bursa)` (lr): A bracketed variant bursa, not a muscle.
- `(Opponens digiti minimi muscle of foot)` (lr): TA2 row 2681, printed in brackets as a variant. Research 05 section 2.1 leaves it out of the 242.

## Warnings: shapes whose volume cannot be trusted (7 muscles)

Not counted as wrong. A shape that is not closed has no reliable volume, and a closed shape with a negative volume has its faces turned inside out.

| ID | Muscle | Warnings |
| --- | --- | --- |
| ta2-2152 | Scalenus anterior muscle | Scalenus anterior muscle.l is not a closed shape, so its volume is not reliable; Scalenus anterior muscle.r is not a closed shape, so its volume is not reliable |
| ta2-2198 | Lateral crico-arytenoid muscle | Lateral crico-arytenoid muscle.l is not a closed shape, so its volume is not reliable; Lateral crico-arytenoid muscle.r is not a closed shape, so its volume is not reliable |
| ta2-2311 | External intercostal muscles | External intercostal muscles.l is not a closed shape, so its volume is not reliable; External intercostal muscles.r is not a closed shape, so its volume is not reliable |
| ta2-2312 | Internal intercostal muscles | Internal intercostal muscles.l is not a closed shape, so its volume is not reliable; Internal intercostal muscles.r is not a closed shape, so its volume is not reliable |
| ta2-2327 | Diaphragm | Diaphragm is not a closed shape, so its volume is not reliable |
| ta2-2373 | Internal abdominal oblique muscle | Internal abdominal oblique muscle.l is not a closed shape, so its volume is not reliable; Internal abdominal oblique muscle.r is not a closed shape, so its volume is not reliable |
| ta2-2645 | Extensor digitorum longus | Extensor digitorum longus.l is not a closed shape, so its volume is not reliable; Extensor digitorum longus.r is not a closed shape, so its volume is not reliable |

## Model facts

Units: METRIC, scale length 1, so one Blender unit is one metre. The skeleton spans Z 0.00706 to 1.71354 m, which is a 1.7 m adult. Volumes are in cm3 (m3 times 1,000,000). The file has 7184 objects, 0 linked libraries and 3839 text blocks (none was run).

| Collection number and modifiers | Meshes |
| --- | --- |
| 2: SOLIDIFY+SUBSURF | 702 |
| 2: SUBSURF+SOLIDIFY | 3 |
| 4: HOOK | 3 |
| 4: SKIN+SUBSURF | 14 |
| 4: SOLIDIFY+SUBSURF | 36 |
| 4: SOLIDIFY | 18 |
| 4: SUBSURF+SOLIDIFY | 1 |
| 4: SUBSURF | 63 |
| 4: WIREFRAME | 2 |
| 4: none | 652 |

## What was not checked

- Size: 3 muscles were checked against a published value. The others have no size check.
- Parts: for muscles present as parts, we did not check that every anatomical part is there, except the oblique arytenoid.
- Shape: nothing here says that a mesh with the right name has the right shape or place. No mesh was looked at.
- Muscles merged into an organ mesh (tongue, soft palate, uvula, pharynx, penis) cannot be seen from names. They count as missing.
- A mesh could hold more than one muscle as separate islands of faces. Islands were not counted.
- Left and right size: of 194 muscles with closed meshes on both sides, 11 differ at all in volume, by at most 0.01%. The two sides are nearly the same, so a left/right size comparison shows almost nothing. Geometry was not compared.
- The wrong-side rule was applied to muscle meshes and attachment areas only. Joints and other collections were not checked.

## All 242 muscles

| ID | Muscle | Region | Status | Match | Meshes (sides) |
| --- | --- | --- | --- | --- | --- |
| ta2-2042 | Superior rectus muscle | head-eye | present | exact | `Superior rectus muscle` (l r) |
| ta2-2043 | Inferior rectus muscle | head-eye | present | exact | `Inferior rectus muscle` (l r) |
| ta2-2044 | Medial rectus muscle | head-eye | present | exact | `Medial rectus muscle` (l r) |
| ta2-2045 | Lateral rectus muscle | head-eye | present | exact | `Lateral rectus muscle` (l r) |
| ta2-2048 | Superior oblique muscle | head-eye | present | exact | `Superior oblique muscle` (l r) |
| ta2-2051 | Inferior oblique muscle | head-eye | present | exact | `Inferior oblique muscle` (l r) |
| ta2-2052 | Levator palpebrae superioris | head-eye | present | exact | `Levator palpebrae superioris` (l r) |
| ta2-2056 | Frontalis muscle | head-face-scalp | present | exact | `Frontalis muscle` (l r) |
| ta2-2057 | Occipitalis muscle | head-face-scalp | present | exact | `Occipitalis muscle` (l r) |
| ta2-2058 | Temporoparietalis muscle | head-face-scalp | present | exact | `Temporoparietalis muscle` (l r) |
| ta2-2061 | Procerus muscle | head-face-scalp | present | exact | `Procerus muscle` (l r) |
| ta2-2062 | Nasalis muscle | head-face-scalp | present | exact | `Nasalis muscle` (l r) |
| ta2-2065 | Depressor septi nasi | head-face-scalp | present | exact | `Depressor septi nasi` (l r) |
| ta2-2066 | Orbicularis oculi muscle | head-face-scalp | present | parts | `Orbital part of orbicularis oculi` (l r); `Palpebral part of orbicularis oculi` (l r) |
| ta2-2071 | Corrugator supercilii | head-face-scalp | present | exact | `Corrugator supercilii` (l r) |
| ta2-2072 | Depressor supercilii | head-face-scalp | missing | none | - |
| ta2-2073 | Orbicularis oris muscle | head-face-scalp | present | exact | `Orbicularis oris muscle` (l r) |
| ta2-2076 | Depressor anguli oris | head-face-scalp | present | exact | `Depressor anguli oris` (l r) |
| ta2-2077 | Transversus menti muscle | head-face-scalp | missing | none | - |
| ta2-2078 | Risorius muscle | head-face-scalp | present | exact | `Risorius muscle` (l r) |
| ta2-2079 | Zygomaticus major muscle | head-face-scalp | present | exact | `Zygomaticus major muscle` (l r) |
| ta2-2080 | Zygomaticus minor muscle | head-face-scalp | present | exact | `Zygomaticus minor muscle` (l r) |
| ta2-2081 | Levator labii superioris | head-face-scalp | present | exact | `Levator labii superioris` (l r) |
| ta2-2082 | Levator nasolabialis | head-face-scalp | present | exact | `Levator nasolabialis` (l r) |
| ta2-2083 | Depressor labii inferioris | head-face-scalp | present | exact | `Depressor labii inferioris` (l r) |
| ta2-2084 | Levator anguli oris | head-face-scalp | present | exact | `Levator anguli oris` (l r) |
| ta2-2086 | Bucinator | head-face-scalp | present | exact | `Bucinator` (l r) |
| ta2-2087 | Mentalis muscle | head-face-scalp | present | exact | `Mentalis muscle` (l r) |
| ta2-2089 | Auricularis anterior muscle | head-face-scalp | missing | none | - |
| ta2-2090 | Auricularis superior muscle | head-face-scalp | missing | none | - |
| ta2-2091 | Auricularis posterior muscle | head-face-scalp | missing | none | - |
| ta2-2102 | Tensor tympani | head-middle-ear | missing | none | - |
| ta2-2103 | Stapedius muscle | head-middle-ear | missing | none | - |
| ta2-2105 | Masseter | head-chewing | wrong | parts | `Superficial part of masseter` (l r); `Deep part of masseter` (l r) |
| ta2-2108 | Temporalis muscle | head-chewing | present | exact | `Temporalis muscle` (l r) |
| ta2-2109 | Lateral pterygoid muscle | head-chewing | wrong | parts | `Superior head of lateral pterygoid muscle` (l r); `Inferior head of lateral pterygoid muscle` (l r) |
| ta2-2113 | Medial pterygoid muscle | head-chewing | wrong | exact | `Medial pterygoid muscle` (l r) |
| ta2-2117 | Genioglossus muscle | head-tongue | present | exact | `Genioglossus muscle` (l r) |
| ta2-2118 | Hyoglossus muscle | head-tongue | present | exact | `Hyoglossus muscle` (l r) |
| ta2-2121 | Styloglossus muscle | head-tongue | missing | none | - |
| ta2-2122 | Superior longitudinal lingual muscle | head-tongue | missing | none | - |
| ta2-2123 | Inferior longitudinal lingual muscle | head-tongue | missing | none | - |
| ta2-2124 | Transversus linguae muscle | head-tongue | missing | none | - |
| ta2-2125 | Verticalis linguae muscle | head-tongue | missing | none | - |
| ta2-2128 | Levator veli palatini | head-soft-palate | missing | none | - |
| ta2-2129 | Tensor veli palatini | head-soft-palate | missing | none | - |
| ta2-2130 | Musculus uvulae | head-soft-palate | missing | none | - |
| ta2-2131 | Palatoglossus muscle | head-soft-palate | missing | none | - |
| ta2-2132 | Palatopharyngeus muscle | head-soft-palate | present | exact | `Palatopharyngeus muscle` (l r) |
| ta2-2147 | Platysma | neck | present | exact | `Platysma` (l r) |
| ta2-2148 | Longus colli muscle | neck | present | exact | `Longus colli muscle` (l r) |
| ta2-2149 | Longus capitis muscle | neck | present | exact | `Longus capitis muscle` (l r) |
| ta2-2150 | Rectus anterior capitis muscle | neck | present | exact | `Rectus anterior capitis muscle` (l r) |
| ta2-2151 | Rectus lateralis capitis muscle | neck | present | exact | `Rectus lateralis capitis muscle` (l r) |
| ta2-2152 | Scalenus anterior muscle | neck | present | exact | `Scalenus anterior muscle` (l r) |
| ta2-2153 | Scalenus medius muscle | neck | present | exact | `Scalenus medius muscle` (l r) |
| ta2-2154 | Scalenus posterior muscle | neck | present | exact | `Scalenus posterior muscle` (l r) |
| ta2-2156 | Sternocleidomastoid muscle | neck | present | exact | `Sternocleidomastoid muscle` (l r) |
| ta2-2160 | Digastric muscle | neck | present | parts | `Anterior belly of digastric muscle` (l r); `Posterior belly of digastric muscle` (l r); `Intermediate tendon of digastric muscle` (l r) |
| ta2-2164 | Stylohyoid muscle | neck | present | exact | `Stylohyoid muscle` (l r) |
| ta2-2165 | Mylohyoid muscle | neck | present | exact | `Mylohyoid muscle` (l r) |
| ta2-2166 | Geniohyoid muscle | neck | present | exact | `Geniohyoid muscle` (l r) |
| ta2-2168 | Sternohyoid muscle | neck | present | exact | `Sternohyoid muscle` (l r) |
| ta2-2169 | Omohyoid muscle | neck | present | exact | `Omohyoid muscle` (l r) |
| ta2-2173 | Sternothyroid muscle | neck | present | exact | `Sternothyroid muscle` (l r) |
| ta2-2174 | Thyrohyoid muscle | neck | present | exact | `Thyrohyoid muscle` (l r) |
| ta2-2249 | Rectus posterior major capitis muscle | neck | present | exact | `Rectus posterior major capitis muscle` (l r) |
| ta2-2250 | Rectus posterior minor capitis muscle | neck | present | exact | `Rectus posterior minor capitis muscle` (l r) |
| ta2-2251 | Obliquus superior capitis muscle | neck | present | exact | `Obliquus superior capitis muscle` (l r) |
| ta2-2252 | Obliquus inferior capitis muscle | neck | present | exact | `Obliquus inferior capitis muscle` (l r) |
| ta2-2179 | Superior pharyngeal constrictor | pharynx | present | exact | `Superior pharyngeal constrictor` (l r) |
| ta2-2184 | Middle pharyngeal constrictor | pharynx | present | exact | `Middle pharyngeal constrictor` (l r) |
| ta2-2187 | Inferior pharyngeal constrictor | pharynx | present | exact | `Inferior pharyngeal constrictor` (l r) |
| ta2-2190 | Stylopharyngeus muscle | pharynx | present | exact | `Stylopharyngeus muscle` (l r) |
| ta2-2191 | Salpingopharyngeus muscle | pharynx | missing | none | - |
| ta2-2193 | Cricothyroid muscle | larynx | present | parts | `Straight part of cricothyroid muscle` (l r); `Oblique part of cricothyroid muscle` (l r) |
| ta2-2196 | Posterior crico-arytenoid muscle | larynx | present | exact | `Posterior crico-arytenoid muscle` (l r) |
| ta2-2198 | Lateral crico-arytenoid muscle | larynx | present | exact | `Lateral crico-arytenoid muscle` (l r) |
| ta2-2199 | Thyro-arytenoid muscle | larynx | present | parts | `External part of thyro-arytenoid muscle` (l r); `Thyro-epiglottic part of thyro-arytenoid muscle` (l r) |
| ta2-2202 | Vocalis muscle | larynx | missing | none | - |
| ta2-2203 | Oblique arytenoid muscle | larynx | wrong | parts | `Ary-epiglottic part of oblique arytenoid muscle` (l r) |
| ta2-2205 | Transverse arytenoid muscle | larynx | present | exact | `Transverse arytenoid muscle` (no side) |
| ta2-2226 | Trapezius muscle | back | present | parts | `Descending part of trapezius muscle` (l r); `Transverse part of trapezius muscle` (l r); `Ascending part of trapezius muscle` (l r) |
| ta2-2231 | Latissimus dorsi muscle | back | present | exact | `Latissimus dorsi muscle` (l r) |
| ta2-2232 | Rhomboid major muscle | back | present | exact | `Rhomboid major muscle` (l r) |
| ta2-2233 | Rhomboid minor muscle | back | present | exact | `Rhomboid minor muscle` (l r) |
| ta2-2234 | Levator scapulae | back | present | exact | `Levator scapulae` (l r) |
| ta2-2235 | Serratus posterior inferior muscle | back | present | exact | `Serratus posterior inferior muscle` (l r) |
| ta2-2236 | Serratus posterior superior muscle | back | present | exact | `Serratus posterior superior muscle` (l r) |
| ta2-2237 | Anterior intertransversarii colli muscles | back | missing | none | - |
| ta2-2238 | Lateral posterior intertransversarii colli muscles | back | missing | none | - |
| ta2-2239 | Lateral intertransversarii lumborum muscles | back | present | parts | `Dorsal parts of lateral intertransversarii lumborum muscles` (l r); `Ventral parts of lateral intertransversarii lumborum muscles` (l r) |
| ta2-2258 | Iliocostalis lumborum muscle | back | present | exact | `Iliocostalis lumborum muscle` (l r) |
| ta2-2260 | Iliocostalis thoracis muscle | back | present | exact | `Iliocostalis thoracis muscle` (l r) |
| ta2-2261 | Iliocostalis colli muscle | back | wrong | exact | `Iliocostalis colli muscle` (no side r) |
| ta2-2263 | Longissimus thoracis muscle | back | present | exact | `Longissimus thoracis muscle` (l r) |
| ta2-2265 | Longissimus colli muscle | back | present | exact | `Longissimus colli muscle` (l r) |
| ta2-2266 | Longissimus capitis muscle | back | present | exact | `Longissimus capitis muscle` (l r) |
| ta2-2268 | Spinalis thoracis muscle | back | present | exact | `Spinalis thoracis muscle` (l r) |
| ta2-2269 | Spinalis colli muscle | back | present | exact | `Spinalis colli muscle` (l r) |
| ta2-2270 | Spinalis capitis muscle | back | present | exact | `Spinalis capitis muscle` (l r) |
| ta2-2273 | Splenius capitis muscle | back | present | exact | `Splenius capitis muscle` (l r) |
| ta2-2274 | Splenius colli muscle | back | present | exact | `Splenius colli muscle` (l r) |
| ta2-2277 | Multifidus lumborum muscle | back | present | exact | `Multifidus lumborum muscle` (l r) |
| ta2-2278 | Multifidus thoracis muscle | back | present | exact | `Multifidus thoracis muscle` (l r) |
| ta2-2279 | Multifidus colli muscle | back | present | exact | `Multifidus colli muscle` (l r) |
| ta2-2281 | Semispinalis thoracis muscle | back | present | exact | `Semispinalis thoracis muscle` (l r) |
| ta2-2282 | Semispinalis colli muscle | back | present | exact | `Semispinalis colli muscle` (l r) |
| ta2-2283 | Semispinalis capitis muscle | back | missing | none | - |
| ta2-2284 | Rotatores | back | present | exact | `Rotatores` (l r) |
| ta2-2291 | Interspinales lumborum muscles | back | present | exact | `Interspinales lumborum muscles` (l r) |
| ta2-2292 | Interspinales thoracis muscles | back | present | exact | `Interspinales thoracis muscles` (l r) |
| ta2-2293 | Interspinales colli muscles | back | present | exact | `Interspinales colli muscles` (l r) |
| ta2-2295 | Medial intertransversarii lumborum muscles | back | missing | none | - |
| ta2-2296 | Thoracic intertransversarii muscles | back | missing | none | - |
| ta2-2297 | Medial posterior intertransversarii colli muscles | back | missing | none | - |
| ta2-2300 | (Sternalis muscle) | thorax | missing | none | - |
| ta2-2301 | Pectoralis major muscle | thorax | present | parts | `Clavicular head of pectoralis major muscle` (l r); `Sternocostal head of pectoralis major muscle` (l r); `(Abdominal part of pectoralis major muscle)` (l r) |
| ta2-2305 | Pectoralis minor muscle | thorax | present | exact | `Pectoralis minor muscle` (l r) |
| ta2-2306 | Subclavius muscle | thorax | present | exact | `Subclavius muscle` (l r) |
| ta2-2307 | Serratus anterior muscle | thorax | present | exact | `Serratus anterior muscle` (l r) |
| ta2-2308 | Levatores costarum | thorax | present | parts | `Levatores breves costarum` (l r); `Levatores longi costarum` (l r) |
| ta2-2311 | External intercostal muscles | thorax | present | exact | `External intercostal muscles` (l r) |
| ta2-2312 | Internal intercostal muscles | thorax | present | exact | `Internal intercostal muscles` (l r) |
| ta2-2313 | Innermost intercostal muscles | thorax | present | exact | `Innermost intercostal muscles` (l r) |
| ta2-2314 | Subcostal muscles | thorax | missing | none | - |
| ta2-2315 | Transversus thoracis muscle | thorax | present | exact | `Transversus thoracis muscle` (l r) |
| ta2-2327 | Diaphragm | thorax | present | exact | `Diaphragm` (no side) |
| ta2-2357 | Rectus abdominis muscle | abdominal-wall | present | exact | `Rectus abdominis muscle` (l r) |
| ta2-2363 | Pyramidalis muscle | abdominal-wall | present | exact | `Pyramidalis muscle` (l r) |
| ta2-2364 | External abdominal oblique muscle | abdominal-wall | present | exact | `External abdominal oblique muscle` (l r) |
| ta2-2373 | Internal abdominal oblique muscle | abdominal-wall | present | exact | `Internal abdominal oblique muscle` (l r) |
| ta2-2374 | Cremaster | abdominal-wall | missing | none | - |
| ta2-2375 | Transversus abdominis muscle | abdominal-wall | present | exact | `Transversus abdominis muscle` (l r) |
| ta2-2382 | Quadratus lumborum muscle | abdominal-wall | present | exact | `Quadratus lumborum muscle` (l r) |
| ta2-2404 | Iliococcygeus muscle | pelvic-floor-perineum | present | exact | `Iliococcygeus muscle` (l r) |
| ta2-2405 | Pubococcygeus muscle | pelvic-floor-perineum | present | exact | `Pubococcygeus muscle` (l r) |
| ta2-2406 | Pubo-analis muscle | pelvic-floor-perineum | present | exact | `Pubo-analis muscle` (l r) |
| ta2-2412 | Coccygeus muscle | pelvic-floor-perineum | present | exact | `Coccygeus muscle` (l r) |
| ta2-2416 | Superficial transverse perineal muscle | pelvic-floor-perineum | missing | none | - |
| ta2-2417 | Ischiocavernosus muscle | pelvic-floor-perineum | missing | none | - |
| ta2-2418 | Bulbospongiosus muscle | pelvic-floor-perineum | missing | none | - |
| ta2-2420 | Deep transverse perineal muscle | pelvic-floor-perineum | missing | none | - |
| ta2-2421 | Male external urethral sphincter | pelvic-floor-perineum | missing | none | - |
| ta2-2423 | Compressor urethrae | pelvic-floor-perineum | missing | none | - |
| ta2-2424 | Sphincter urethrovaginalis | pelvic-floor-perineum | missing | none | - |
| ta2-2426 | External anal sphincter | pelvic-floor-perineum | present | exact | `External anal sphincter` (l r) |
| added-puborectalis | Puborectalis | pelvic-floor-perineum | missing | none | - |
| ta2-2452 | Deltoid muscle | upper-limb | present | parts | `Clavicular part of deltoid muscle` (l r); `Acromial part of deltoid muscle` (l r); `Scapular spinal part of deltoid muscle` (l r) |
| ta2-2457 | Supraspinatus muscle | upper-limb | present | exact | `Supraspinatus muscle` (l r) |
| ta2-2458 | Infraspinatus muscle | upper-limb | present | exact | `Infraspinatus muscle` (l r) |
| ta2-2459 | Teres minor muscle | upper-limb | present | exact | `Teres minor muscle` (l r) |
| ta2-2460 | Subscapularis muscle | upper-limb | present | exact | `Subscapularis muscle` (l r) |
| ta2-2462 | Teres major muscle | upper-limb | present | exact | `Teres major muscle` (l r) |
| ta2-2464 | Biceps brachii muscle | upper-limb | present | parts | `Long head of biceps brachii` (l r); `Short head of biceps brachii` (l r) |
| ta2-2468 | Coracobrachialis muscle | upper-limb | present | exact | `Coracobrachialis muscle` (l r) |
| ta2-2469 | Brachialis muscle | upper-limb | present | exact | `Brachialis muscle` (l r) |
| ta2-2471 | Triceps brachii muscle | upper-limb | present | parts | `Long head of triceps brachii` (l r); `Lateral head of triceps brachii` (l r); `Medial head of triceps brachii` (l r) |
| ta2-2475 | Articularis cubiti muscle | upper-limb | missing | none | - |
| ta2-2478 | Pronator teres | upper-limb | present | parts | `Superficial head of pronator teres` (l r); `Deep head of pronator teres` (l r) |
| ta2-2481 | Flexor carpi radialis | upper-limb | present | exact | `Flexor carpi radialis` (l r) |
| ta2-2482 | Palmaris longus muscle | upper-limb | present | exact | `Palmaris longus muscle` (l r) |
| ta2-2483 | Flexor carpi ulnaris | upper-limb | present | parts | `Humeral head of flexor carpi ulnaris` (l r); `Ulnar head of flexor carpi ulnaris` (l r) |
| ta2-2486 | Flexor digitorum superficialis | upper-limb | present | parts | `Humero-ulnar head of flexor digitorum superficialis` (l r); `Radial head of flexor digitorum superficialis` (l r) |
| ta2-2491 | Flexor digitorum profundus | upper-limb | present | exact | `Flexor digitorum profundus` (l r) |
| ta2-2492 | Flexor pollicis longus | upper-limb | present | exact | `Flexor pollicis longus` (l r) |
| ta2-2493 | Pronator quadratus | upper-limb | present | exact | `Pronator quadratus` (l r) |
| ta2-2496 | Brachioradialis muscle | upper-limb | present | exact | `Brachioradialis muscle` (l r) |
| ta2-2497 | Extensor carpi radialis longus | upper-limb | present | exact | `Extensor carpi radialis longus` (l r) |
| ta2-2499 | Extensor carpi radialis brevis | upper-limb | present | exact | `Extensor carpi radialis brevis` (l r) |
| ta2-2500 | Extensor digitorum | upper-limb | present | exact | `Extensor digitorum` (l r) |
| ta2-2506 | Extensor digiti minimi | upper-limb | present | exact | `Extensor digiti minimi` (l r) |
| ta2-2507 | Extensor carpi ulnaris | upper-limb | present | parts | `Humeral head of extensor carpi ulnaris` (l r); `Ulnar head of extensor carpi ulnaris` (l r) |
| ta2-2510 | Anconeus muscle | upper-limb | present | exact | `Anconeus muscle` (l r) |
| ta2-2512 | Supinator | upper-limb | present | exact | `Supinator` (l r) |
| ta2-2515 | Extensor indicis | upper-limb | present | exact | `Extensor indicis` (l r) |
| ta2-2516 | Extensor pollicis longus | upper-limb | present | exact | `Extensor pollicis longus` (l r) |
| ta2-2517 | Abductor pollicis longus | upper-limb | present | exact | `Abductor pollicis longus` (l r) |
| ta2-2518 | Extensor pollicis brevis | upper-limb | present | exact | `Extensor pollicis brevis` (l r) |
| ta2-2520 | Palmaris brevis muscle | upper-limb | missing | none | - |
| ta2-2521 | Abductor pollicis brevis | upper-limb | present | exact | `Abductor pollicis brevis` (l r) |
| ta2-2522 | Flexor pollicis brevis | upper-limb | present | parts | `Superficial head of flexor pollicis brevis` (l r); `Deep head of flexor pollicis brevis` (l r) |
| ta2-2525 | Opponens pollicis muscle | upper-limb | present | exact | `Opponens pollicis muscle` (l r) |
| ta2-2526 | Adductor pollicis | upper-limb | present | parts | `Oblique head of adductor pollicis` (l r); `Transverse head of adductor pollicis` (l r) |
| ta2-2529 | Abductor digiti minimi of hand | upper-limb | present | exact | `Abductor digiti minimi of hand` (l r) |
| ta2-2530 | Flexor digiti minimi of hand | upper-limb | present | exact | `Flexor digiti minimi of hand` (l r) |
| ta2-2531 | Opponens digiti minimi muscle of hand | upper-limb | present | exact | `Opponens digiti minimi muscle of hand` (l r) |
| ta2-2532 | Lumbrical muscles of hand | upper-limb | present | exact | `Lumbrical muscles of hand` (l r) |
| ta2-2533 | Dorsal interossei muscles of hand | upper-limb | present | exact | `Dorsal interossei muscles of hand` (l r) |
| ta2-2534 | Palmar interossei muscles | upper-limb | present | exact | `Palmar interossei muscles` (l r) |
| ta2-2594 | Iliacus muscle | lower-limb | present | exact | `Iliacus muscle` (l r) |
| ta2-2595 | Psoas major | lower-limb | present | exact | `Psoas major` (l r) |
| ta2-2596 | (Psoas minor) | lower-limb | missing | none | - |
| ta2-2598 | Gluteus maximus muscle | lower-limb | present | exact | `Gluteus maximus muscle` (l r) |
| ta2-2599 | Gluteus medius muscle | lower-limb | present | exact | `Gluteus medius muscle` (l r) |
| ta2-2600 | Gluteus minimus muscle | lower-limb | present | exact | `Gluteus minimus muscle` (l r) |
| ta2-2602 | Tensor fasciae latae | lower-limb | present | exact | `Tensor fasciae latae` (l r) |
| ta2-2604 | Piriformis muscle | lower-limb | present | exact | `Piriformis muscle` (l r) |
| ta2-2605 | Obturator internus | lower-limb | present | exact | `Obturator internus` (l r) |
| ta2-2606 | Superior gemellus muscle | lower-limb | present | exact | `Superior gemellus muscle` (l r) |
| ta2-2607 | Inferior gemellus muscle | lower-limb | present | exact | `Inferior gemellus muscle` (l r) |
| ta2-2608 | Quadratus femoris muscle | lower-limb | present | exact | `Quadratus femoris muscle` (l r) |
| ta2-2610 | Sartorius muscle | lower-limb | present | exact | `Sartorius muscle` (l r) |
| ta2-2614 | Rectus femoris muscle | lower-limb | present | exact | `Rectus femoris muscle` (l r) |
| ta2-2618 | Vastus lateralis muscle | lower-limb | present | exact | `Vastus lateralis muscle` (l r) |
| ta2-2619 | Vastus intermedius muscle | lower-limb | present | exact | `Vastus intermedius muscle` (l r) |
| ta2-2620 | Vastus medialis muscle | lower-limb | present | exact | `Vastus medialis muscle` (l r) |
| ta2-2625 | Articularis genus muscle | lower-limb | missing | none | - |
| ta2-2627 | Pectineus muscle | lower-limb | present | exact | `Pectineus muscle` (l r) |
| ta2-2628 | Adductor longus | lower-limb | present | exact | `Adductor longus` (l r) |
| ta2-2629 | Adductor brevis | lower-limb | present | exact | `Adductor brevis` (l r) |
| ta2-2630 | Adductor magnus | lower-limb | present | exact | `Adductor magnus` (l r) |
| ta2-2635 | Gracilis muscle | lower-limb | present | exact | `Gracilis muscle` (l r) |
| ta2-2636 | Obturator externus | lower-limb | present | exact | `Obturator externus` (l r) |
| ta2-2638 | Biceps femoris muscle | lower-limb | present | parts | `Long head of biceps femoris` (l r); `Short head of biceps femoris` (l r) |
| ta2-2641 | Semitendinosus muscle | lower-limb | present | exact | `Semitendinosus muscle` (l r) |
| ta2-2642 | Semimembranosus muscle | lower-limb | present | exact | `Semimembranosus muscle` (l r) |
| ta2-2644 | Tibialis anterior muscle | lower-limb | present | exact | `Tibialis anterior muscle` (l r) |
| ta2-2645 | Extensor digitorum longus | lower-limb | present | exact | `Extensor digitorum longus` (l r) |
| ta2-2649 | Fibularis tertius muscle | lower-limb | present | exact | `Fibularis tertius muscle` (l r) |
| ta2-2650 | Extensor hallucis longus | lower-limb | present | exact | `Extensor hallucis longus` (l r) |
| ta2-2652 | Fibularis longus muscle | lower-limb | present | exact | `Fibularis longus muscle` (l r) |
| ta2-2653 | Fibularis brevis muscle | lower-limb | present | exact | `Fibularis brevis muscle` (l r) |
| ta2-2657 | Gastrocnemius muscle | lower-limb | present | parts | `Medial head of gastrocnemius` (l r); `Lateral head of gastrocnemius` (l r) |
| ta2-2660 | Soleus muscle | lower-limb | present | exact | `Soleus muscle` (l r) |
| ta2-2663 | Plantaris muscle | lower-limb | present | exact | `Plantaris muscle` (l r) |
| ta2-2665 | Popliteus muscle | lower-limb | present | exact | `Popliteus muscle` (l r) |
| ta2-2666 | Tibialis posterior muscle | lower-limb | present | exact | `Tibialis posterior muscle` (l r) |
| ta2-2667 | Flexor digitorum longus | lower-limb | present | exact | `Flexor digitorum longus` (l r) |
| ta2-2668 | Flexor hallucis longus | lower-limb | present | exact | `Flexor hallucis longus` (l r) |
| ta2-2670 | Extensor hallucis brevis | lower-limb | present | exact | `Extensor hallucis brevis` (l r) |
| ta2-2671 | Extensor digitorum brevis | lower-limb | present | exact | `Extensor digitorum brevis` (l r) |
| ta2-2672 | Abductor hallucis | lower-limb | present | exact | `Abductor hallucis` (l r) |
| ta2-2673 | Flexor hallucis brevis | lower-limb | present | parts | `Medial head of flexor hallucis brevis` (l r); `Lateral head of flexor hallucis brevis` (l r) |
| ta2-2676 | Adductor hallucis | lower-limb | present | parts | `Oblique head of adductor hallucis` (l r); `Transverse head of adductor hallucis` (l r) |
| ta2-2679 | Abductor digiti minimi of foot | lower-limb | present | exact | `Abductor digiti minimi of foot` (l r) |
| ta2-2682 | Flexor digiti minimi of foot | lower-limb | present | exact | `Flexor digiti minimi of foot` (l r) |
| ta2-2683 | Flexor digitorum brevis | lower-limb | present | exact | `Flexor digitorum brevis` (l r) |
| ta2-2684 | Quadratus plantae muscle | lower-limb | present | exact | `Quadratus plantae muscle` (l r) |
| ta2-2685 | Lumbrical muscles of foot | lower-limb | present | exact | `Lumbrical muscles of foot` (l r) |
| ta2-2686 | Dorsal interossei muscles of foot | lower-limb | present | exact | `Dorsal interossei muscles of foot` (l r) |
| ta2-2687 | Plantar interossei muscles | lower-limb | present | exact | `Plantar interossei muscles` (l r) |

