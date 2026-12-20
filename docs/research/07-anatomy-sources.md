# 07. Sources for anatomy terms and facts

Issue 9, repaired twice on 2026-12-20. This is evidence, not legal advice. "Opened" means I read the file or page named, with line breaks and hyphens removed before searching. The rules are in [decision 0004](../decisions/0004-anatomy-sources.md), the procedure in [spec 9](../specs/9-anatomy-sources.md).

Coverage is not tabulated here. It differs for each assertion and is found out when a fact is written.

## 1. The sources and what each is good for

| ID | Good for | Opened |
| --- | --- | --- |
| `statpearls` | Main source. Origin, insertion, nerve, artery, action, one chapter per muscle or region. Current (chapters updated 2023 to 2026), with references | 24 chapters of the bulk archive, below |
| `openstax-ap2e` | Second source for origin, insertion, action (limbs, jaw). No nerve, no artery | Chapter 11, commit `f273762340768a5f50e833c876e40b5a9c565da1`. Jaw table: section 11.3, Table 11.4 |
| `bgmu-muscle-innervation` | Second source for the nerve. Trilingual table. Covers more than limbs (the digastric is on p. 9) | 44-page PDF, SHA-256 in section 6 |
| `mkgtu-anatomy-helper` | Second source for origin, insertion, action, and Russian wording. Has errors | Whole PDF read for the muscles used |
| `gray-1918` | Historical support and whole-body fallback. Nerves and actions in the muscle entries, arteries in the artery chapters | Full text file, SHA-256 in section 6 |
| `kolesnikov-ta-ru` | Russian terms with TA98 code and PDF page | Both PDFs |
| `fipat-ta2`, `ta2-z-anatomy` | Latin and English terms | Part 2 PDF and `TA2.csv` |
| `paragraph-deep-back-muscles` | One Russian name (TA2 2260) | The saved page |

Wikipedia and Wikidata only help to find a candidate. They are not registered and are never evidence.

**StatPearls archive.** `statpearls_NBK430685.tar.gz`, 2,068,996,965 bytes, SHA-256 in section 6, kept outside Git. It holds 9,535 `article-N.nxml` chapters and 117 `nurse-article-N.nxml` chapters, plus a contributors file and a table of contents. `N` is not the NBK number. Of the 9,652 chapters, 9,651 say CC BY-NC-ND 4.0 and `article-20709` says CC BY 4.0. The NCBI web pages show a robot check, which I did not get past.

**Independence.** I read the reference lists of 24 chapters. None cites Gray, OpenStax or Wikipedia. Some cite other StatPearls chapters (the deltoid chapter's list has the clavicle, scapula and humerus chapters), so two StatPearls chapters count as one source. Wikipedia can repeat Gray; this does not matter because it never counts.

## 2. What we may reuse, and what this project does

The licence column is what I read in the text named. The last column is project policy and is narrower. The project uses facts only: a fact restated in our own words, with a credit (the citation with its locator). It copies no sentence, table or picture and translates no passage, even where a licence would allow it.

| Source | The licence, as read | This project |
| --- | --- | --- |
| `statpearls` | Each chapter's XML: "distributed under ... CC BY-NC-ND 4.0, which permits others to distribute the work, provided that the article is not altered or used commercially." Under CC BY-NC-ND 4.0 section 2, adaptations may be made privately but not shared. Pictures differ: some captions say "Contributed by ... CC BY-SA 3.0" (articles 19726, 23611), some say public domain. Rights are checked per picture | Facts and credit only. No pictures. No translation of its wording; the Russian fact is written from the anatomy |
| `gray-1918` | Published 1918, public domain in the United States. The Archive page states no licence. Other countries: unclear (named editor, death dates not looked up) | Facts and credit |
| `openstax-ap2e` | CC BY-NC-SA 4.0 (repository LICENSE, README, collection file). OpenStax's attribution instructions are on its book page; I did not open that page this round | Facts and credit. If anything were ever copied, those instructions and share-alike apply |
| `ta2-z-anatomy` | The licence document in the Z-Anatomy repository, not `TA2.csv`: CC BY-SA 4.0 for versions published before 2027. Needs credit, a licence link, a note of changes, and share-alike. Content first published from 2027 is under another licence (research 03) | Names only, with the TA2 ID |
| `fipat-ta2` | Part 2, first page: "The individual terms in this terminology are within the public domain." "The unaltered PDF files of this terminology may be freely copied and distributed by users." | Names only, with the TA2 ID |
| `kolesnikov-ta-ru` | Part 2, PDF p. 202: publisher Meditsina, Moscow, 2003. "Все права авторов защищены." No part may be stored in a computer or reproduced in any way without the publisher's prior written permission. RSMU hosts the files | Cites single terms with TA98 code and PDF page. Copies no table. Whether this is allowed is not judged here: **question for the owner** |
| `mkgtu-anatomy-helper` | PDF p. 2: "© Майкоп: МГТУ, 2016" | Single facts and terms with the PDF page. No tables |
| `bgmu-muscle-innervation` | "© УО «Белорусский государственный медицинский университет», 2020". The copy is on another university's site | Single facts with the page |
| `paragraph-deep-back-muscles` | No notice seen | One term |

Countries: the Creative Commons 4.0 licences are international. Gray's public-domain status is a United States reading. For all sources with a reserved-rights notice, the limits by country are unclear.

## 3. The 231 model names

Research 03 section 5 counted 86 of 231 Z-Anatomy model names without a Wikidata Russian label. The list of those 86 is not kept, so I do not say which they were. I cover all 231 instead.

Method (repeatable): from `docs/model-report/report.json`, take every `meshes[].base` of the 242 records. There are **231 distinct names**. Records with `match: exact` carry 179 of them. The 24 records with `match: parts` carry **52** part names. Each part name was matched to a TA2 row by its English name in the pinned `TA2.csv`. 2304 is the optional "Abdominal part of pectoralis major" in `mapping.json`.

- **Whole muscles (179 names, 242 records):** every record has a Russian name: 239 from Kolesnikov, 2 from Maikop (2682, 2471), 1 from Paragraph (2260).
- **Parts (52 names):** one table. Kolesnikov part 1, PDF page and TA98 code. "Printed" means the same Latin meaning is printed. I read page text, and the image of p. 52.

| TA2 IDs | Part | Kolesnikov | Status |
| --- | --- | --- | --- |
| 2067, 2070 | orbicularis oculi: palpebral, orbital | A04.1.03.014, .017, p. 43 | printed |
| 2106, 2107 | masseter: superficial, deep | A04.1.04.003, .004, p. 44 | printed |
| 2110, 2111 | lateral pterygoid: superior, inferior head | A04.1.04.007, .008, p. 44 | printed |
| 2161, 2163 | digastric: anterior, posterior belly | A04.2.03.003, .004, p. 45 | printed |
| 2162 | digastric: intermediate tendon | A04.0.00.045 "Промежуточное сухожилие", p. 43 | **gap**: a generic term for any muscle, not tied to the digastric |
| 2194, 2195 | cricothyroid: straight, oblique | A06.2.08.002, .003, p. 77 | printed |
| 2200 | thyro-arytenoid: external part | none (only the thyro-epiglottic part is printed) | **gap** |
| 2201 | thyro-arytenoid: thyro-epiglottic part | A06.2.08.009, p. 77 | printed |
| 2204 | oblique arytenoid: ary-epiglottic part | A06.2.08.011, p. 77 | printed |
| 2227 to 2229 | trapezius: descending, transverse, ascending | A04.3.01.002 to .004, p. 45 | printed |
| 2240, 2241 | lateral intertransversarii lumborum: dorsal, ventral | A04.3.01.015, .016, p. 46 | printed |
| 2302, 2303 | pectoralis major: clavicular, sternocostal | A04.4.01.003, .004, p. 47 | printed |
| 2304 | pectoralis major: abdominal part (a variant, in brackets in TA2) | A04.4.01.005 "Брюшная часть", p. 47 | printed |
| 2309, 2310 | levatores costarum: longi, breves | A04.4.01.010, .011, p. 48 | printed as muscles |
| 2453 to 2455 | deltoid: clavicular, acromial, spinal | A04.6.02.003 to .005, p. 52 | printed |
| 2465, 2466 | biceps brachii: long, short head | A04.6.02.014, .015, p. 52 | printed |
| 2472 to 2474 | triceps brachii: long, lateral, medial head | A04.6.02.020 to .022, p. 52 | printed |
| 2479, 2480 | pronator teres: superficial, deep head | A04.6.02.026, .027, p. 52: humeral, ulnar head | **by TA2 synonym**: Part 2 printed p. 90 pairs superficial with humeral and deep with ulnar |
| 2484, 2485 | flexor carpi ulnaris: humeral, ulnar | A04.6.02.031, .032, p. 52 | printed |
| 2487, 2488 | flexor digitorum superficialis: humero-ulnar, radial | A04.6.02.034, .035, p. 52 | printed |
| 2508, 2509 | extensor carpi ulnaris: humeral, ulnar | A04.6.02.046, .047, p. 53 | printed |
| 2523, 2524 | flexor pollicis brevis: superficial, deep | A04.6.02.056, .057, p. 53 | printed |
| 2527, 2528 | adductor pollicis: oblique, transverse | A04.6.02.060, .061, p. 53 | printed |
| 2639, 2640 | biceps femoris: long, short | A04.7.02.033, .034, p. 55 | printed |
| 2658, 2659 | gastrocnemius: lateral, medial | A04.7.02.045, .046, p. 55 | printed |
| 2674, 2675 | flexor hallucis brevis: medial, lateral | A04.7.02.058, .059, p. 55 | printed |
| 2677, 2678 | adductor hallucis: oblique, transverse | A04.7.02.061, .062, p. 55 | printed |

Count: 47 printed, 2 by TA2 synonym, 1 generic term, 1 gap (2200). Total 51 TA2 parts plus the variant 2304 printed = 52. Rows 2162 and 2200: the reviewers named a North Ossetian university text and the Sinelnikov atlas (volume 2) as Russian sources. I did not open either, so both rows stay gaps until a Russian source naming the same structure at the same scope is opened and registered (decision 0004, rule 8). `muscles.json` has no field for a part name. That is a follow-up for the tool-builder, not a change here.

### The three exceptional whole-muscle names

Each is printed in its present source. I opened each passage.

| TA2 | Name in `muscles.json` | Printed in |
| --- | --- | --- |
| 2260 | Подвздошно-реберная мышца груди | The saved Paragraph page, item б: "Подвздошно-реберная мышца груди, m. iliocostalis thoracis". Kolesnikov p. 46 prints the thoracic part as "Грудная часть" under the lumbar muscle, not this name |
| 2682 | Короткий сгибатель мизинца стопы | Maikop PDF pp. 43 to 44 (the name breaks across a line). Kolesnikov p. 56 prints "Короткий сгибатель большого пальца стопы" for the same row, which is a misprint. BGMU p. 38 prints "сгибатель мизинца стопы" |
| 2471 | Трехглавая мышца плеча | Maikop PDF p. 33 and BGMU p. 22. Kolesnikov p. 52 prints "Трехглавая мышца" |

### Puborectalis and pubo-analis (TA2 2406)

Official TA2 Part 2 (`vendor-models/ta2-official/part2.txt`, line 4664) lists Musculus puboanalis at row 2406 with Musculus puborectalis as a second Latin term. Kolesnikov p. 51 prints two rows: A04.5.04.006 puboanalis and A04.5.04.007 puborectalis. `muscles.json` has both records. Gray p. 424 describes the levator ani as one muscle and names the puborectalis sling inside it. StatPearls article 24225 divides the levator ani into puborectalis, pubococcygeus and iliococcygeus. The naming is settled: both records stay. A fact is written for the record whose structure the passage describes. If the passage does not say, it is a gap.

## 4. Where to look for Russian terms

Kolesnikov part 1, PDF pages: bones 8 to 30 (scapula: A02.4.01.001, p. 22); joints 31 to 41; muscles 42 to 60; arteries 102 to 119; veins 119 to 129; peripheral nerves 174 to 185. The muscle records cite other pages for some regions: eye 193 to 194, middle ear 198, tongue and soft palate 65 to 66, pharynx 66 to 67, larynx 77, pelvic floor 51 and 93. Read the page image: the text layer has slips (`AO4`, spaces inside words).

## 5. Worked examples

Each assertion gets one outcome for each source, then one decision (spec 9). A Russian passage must support the same relation with the same qualifier. All passages below were opened for this round.

**Brachialis.** Sources: StatPearls article-18501 (updated 2023-02-21; sections Structure and Function, Nerves), Gray p. 444, BGMU p. 22, Maikop PDF p. 33, OpenStax 11.5 (table image 1130).

| Assertion | StatPearls | Gray | BGMU | Maikop | OpenStax | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| Nerve: the musculocutaneous nerve | agrees | agrees (p. 444, Nerves) | agrees (p. 22: "n. musculocutaneus (мышечно-кожный нерв)") | silent | silent | **publish** (Russian passage: BGMU p. 22) |
| Insertion: the tuberosity of the ulna | agrees | agrees (p. 444: "the tuberosity of the ulna and the rough depression on the anterior surface of the coronoid process") | silent | agrees (p. 33: "Tuberositas ulnae") | differs (coronoid process only) | **publish with a reason**: OpenStax names one of the two attachments Gray gives and does not mention the tuberosity. Russian passage: Maikop p. 33 |
| Nerve: the radial nerve often also gives a branch | agrees ("often has dual innervation") | agrees ("usually receives an additional filament from the radial") | silent | silent | silent | **gap**: no registered Russian passage states it. Gap in both languages |
| Nerve: a median-nerve variant | agrees | silent | silent | silent | silent | **gap**: one source |

**Popliteus.** StatPearls article-27434 (updated 2023-06-05, Nerves), Gray p. 486, BGMU p. 35.

| Assertion | StatPearls | Gray | BGMU | Decision |
| --- | --- | --- | --- | --- |
| Nerve: the tibial nerve | agrees | agrees (p. 486: the sentence covers the four deep muscles and ends "through the tibial nerve") | agrees (p. 35: "n. tibialis") | **publish** |
| Roots L5 to S1 | agrees | differs (p. 486: "fourth and fifth lumbar and first sacral") | silent | **gap**: one source agrees, one differs |

**Flexor digitorum profundus, insertion on the four medial fingers.** StatPearls article-21818, Gray p. 449 ("four tendons ... inserted into the bases of the last phalanges") agree. Maikop p. 34 prints fingers 2 to 4 and, for the action, 2 to 5, so it differs and contradicts itself. No registered Russian passage supports the assertion: **gap** in both languages.

## 6. Files to keep locally (not in Git)

| File | SHA-256 |
| --- | --- |
| `statpearls_NBK430685.tar.gz` (https://ftp.ncbi.nlm.nih.gov/pub/litarch/3d/12/statpearls_NBK430685.tar.gz) | `ae8a112041ddaba8265fcd16cf4dcf6f4fbfaef779cc4e0e5d709eb3b969166f` |
| `anatomyofhumanbo1918gray_djvu.txt` (https://archive.org/download/anatomyofhumanbo1918gray/anatomyofhumanbo1918gray_djvu.txt) | `0a12f47784dfa17b349dd39bdfa0ac24a6876e9e74c481f1e217e36e3ade07a6` |
| BGMU manual (address in `sources.json`) | `53782ab452d982e8d52a209d1ce49067c540bf75df105ff52b0337b68574af41` |
| Kolesnikov part 1 and part 2 (`vendor-models/terminology-ru/SAVED.txt`) | `4b609072c41f076c88f37d1a9561464d0e1a7b60eb5b97768005556ae20e31b9`, `f3da47f13046e4f8be65d507cdb268d88e556aab86ec99f9b5e1e7615ca278a3` |

To read a StatPearls chapter, stream the archive and take the member `statpearls_NBK430685/article-N.nxml`. Search the text with line breaks and hyphens removed.

## 7. Not opened

StatPearls on the NCBI website (robot check, not bypassed); Bartleby, Physiopedia and Radiopaedia (blocked, not bypassed); the North Ossetian text and the Sinelnikov atlas (the larynx passage for TA2 2200 is in volume 2, not on p. 272, which is about 2260); the Volgograd larynx lesson; Karelina and Kim; the OpenStax book page; PMC8763497; Texas Tech muscle tables.
